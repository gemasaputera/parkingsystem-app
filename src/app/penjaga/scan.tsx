import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { deleteAsync } from 'expo-file-system/legacy';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';

import { SyncNotice } from '@/components/sync-notice';
import { Button } from '@/components/ui/button';
import { useTodayCount } from '@/hooks/use-today-count';
import { Brand, FontFamily } from '@/constants/theme';
import { pickCandidate, type OcrResult, type PlateSource } from '@/utils/plate';
import { mapGuideRectToPhoto, type Rect, type Size } from '@/utils/scan-image';
import { setScanDraft } from '@/utils/scan-draft';

const ONBOARDING_KEY = 'parkirin.scan.onboarding.v1';

/**
 * Scan tab (SCAN-1/SCAN-7) — Figma `Scan - Capture` 38:1776.
 * Captures, crops to the guide frame, and hands off to OCR in the next step.
 */
export default function ScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const previewSize = useRef<Size>({ width: 0, height: 0 });
  const guideRect = useRef<Rect>({ x: 0, y: 0, width: 0, height: 0 });
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [onboardingSeen, setOnboardingSeen] = useState<boolean | null>(null);
  const [showPrimer, setShowPrimer] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const todayCount = useTodayCount();
  const totalToday = todayCount.mine + todayCount.pending;

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void getPermission();
    });
    return () => sub.remove();
  }, [getPermission]);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(ONBOARDING_KEY).then((value) => {
      if (cancelled) return;
      const seen = value === '1';
      setOnboardingSeen(seen);
      setShowPrimer(!seen && Platform.OS !== 'web');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handlePrimerDone() {
    setShowPrimer(false);
    await AsyncStorage.setItem(ONBOARDING_KEY, '1');
    setOnboardingSeen(true);
    if (!permission?.granted) {
      setRequesting(true);
      await requestPermission();
      setRequesting(false);
    }
  }

  async function handleRequestPermission() {
    setRequesting(true);
    await requestPermission();
    setRequesting(false);
  }

  async function handleCapture() {
    if (capturing || !cameraRef.current) return;
    setCapturing(true);
    const capturedAt = new Date().toISOString();
    const tempUris: string[] = [];

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        skipProcessing: false,
      });
      if (!photo) throw new Error('Kamera tidak mengembalikan foto.');
      tempUris.push(photo.uri);

      const crop = mapGuideRectToPhoto({
        guide: guideRect.current,
        preview: previewSize.current,
        photo: { width: photo.width, height: photo.height },
      });

      const cropped = await manipulateAsync(
        photo.uri,
        crop
          ? [{ crop: { originX: crop.x, originY: crop.y, width: crop.width, height: crop.height } }]
          : [],
        { compress: 0.8, format: SaveFormat.JPEG },
      );
      tempUris.push(cropped.uri);

      let plate = '';
      let source: PlateSource = 'manual';
      try {
        const { default: TextRecognition } = await import(
          '@react-native-ml-kit/text-recognition'
        );
        const result = await TextRecognition.recognize(cropped.uri);
        const picked = pickCandidate(result as OcrResult, {
          width: cropped.width,
          height: cropped.height,
        });
        if (picked) {
          plate = picked;
          source = 'ocr';
        }
      } catch {
        // OCR failure is not fatal: the confirmation screen supports manual entry.
      }

      const preview = await manipulateAsync(
        photo.uri,
        [{ resize: { width: 900 } }],
        { compress: 0.5, format: SaveFormat.JPEG, base64: true },
      );
      tempUris.push(preview.uri);
      if (!preview.base64) throw new Error('Preview tidak tersedia.');

      setScanDraft({
        preview: `data:image/jpeg;base64,${preview.base64}`,
        plate,
        source,
        capturedAt,
      });
      router.push('/penjaga/scan-submit');
    } catch {
      Alert.alert('Gagal memindai', 'Coba arahkan kamera lagi ke plat nomor.');
    } finally {
      // The photo exists only for OCR/preview. Delete every temporary file now.
      await Promise.all(
        tempUris.map((uri) => deleteAsync(uri, { idempotent: true }).catch(() => undefined)),
      );
      setCapturing(false);
    }
  }

  const goHome = () => router.navigate('/penjaga/home');

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Kembali" onPress={goHome} style={styles.back}>
            <Feather name="arrow-left" size={24} color={Brand.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Pindai</Text>
          <View style={styles.headerSpacer} />
          <View style={styles.countChip}>
            <Text style={styles.countText}>
              {todayCount.loading && totalToday === 0 ? '…' : `${totalToday} motor hari ini`}
            </Text>
          </View>
        </View>

        <SyncNotice style={styles.syncNotice} />

        {Platform.OS === 'web' ? (
          <View style={styles.messageArea}>
            <Feather name="camera-off" size={44} color={Brand.textPlaceholder} />
            <Text style={styles.messageTitle}>Pemindaian di aplikasi Android</Text>
            <Text style={styles.messageText}>
              Kamera dan OCR plat nomor hanya tersedia di aplikasi Android.
            </Text>
          </View>
        ) : permission == null || onboardingSeen == null ? (
          <View style={styles.messageArea}>
            <ActivityIndicator color={Brand.primary} />
          </View>
        ) : permission.granted ? (
          <View
            style={styles.cameraArea}
            onLayout={(event) => {
              previewSize.current = {
                width: event.nativeEvent.layout.width,
                height: event.nativeEvent.layout.height,
              };
            }}>
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torchOn}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={torchOn ? 'Matikan lampu flash' : 'Nyalakan lampu flash'}
              onPress={() => setTorchOn((value) => !value)}
              style={[styles.torchButton, { top: 16, right: 16 }]}>
              <Feather name={torchOn ? 'zap-off' : 'zap'} size={22} color={Brand.surface} />
            </Pressable>

            <View pointerEvents="none" style={styles.guideWrap}>
              <Text style={styles.guideHint}>Posisikan plat di dalam kotak</Text>
              <View
                style={styles.guideFrame}
                onLayout={(event) => {
                  guideRect.current = {
                    x: event.nativeEvent.layout.x,
                    y: event.nativeEvent.layout.y,
                    width: event.nativeEvent.layout.width,
                    height: event.nativeEvent.layout.height,
                  };
                }}
              />
            </View>

            <LinearGradient
              colors={['transparent', 'rgba(0, 0, 0, 0.75)']}
              style={styles.bottomFade}
              pointerEvents="none"
            />
            <View style={[styles.captureBar, { paddingBottom: insets.bottom + 16 }]}>
              <Button
                label="Pindai"
                loading={capturing}
                onPress={handleCapture}
                style={styles.captureButton}
              />
            </View>
          </View>
        ) : (
          <View style={styles.messageArea}>
            <Feather name="camera-off" size={44} color={Brand.textPlaceholder} />
            <Text style={styles.messageTitle}>Kamera dibutuhkan</Text>
            <Text style={styles.messageText}>
              E-Parkir Barokah membutuhkan kamera untuk memindai plat nomor motor.
            </Text>
            {permission.canAskAgain ? (
              <Button
                label="Izinkan Kamera"
                loading={requesting}
                onPress={handleRequestPermission}
                style={styles.permissionButton}
              />
            ) : (
              <Button
                label="Buka Pengaturan"
                onPress={() => Linking.openSettings()}
                style={styles.permissionButton}
              />
            )}
          </View>
        )}
      </SafeAreaView>

      <Modal
        visible={showPrimer}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handlePrimerDone}>
        <View style={styles.backdrop}>
          <View style={styles.primerCard}>
            <Text style={styles.primerTitle}>Bagaimana cara{'\n'}memindai motor?</Text>
            <Image
              source={require('@/assets/images/user-scan-illustration-scan-motorcycle.png')}
              style={styles.primerImage}
              resizeMode="contain"
            />
            <Text style={styles.primerCopy}>
              Caranya tinggal arahkan ke bagian depan motor, pastikan plat motor terlihat jelas.
            </Text>
            <Button label="Mengerti" loading={requesting} onPress={handlePrimerDone} style={styles.primerButton} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: Brand.background,
  },
  back: { padding: 4 },
  headerTitle: { fontFamily: FontFamily.bold, fontSize: 24, lineHeight: 32, color: Brand.text },
  headerSpacer: { flex: 1 },
  countChip: {
    backgroundColor: Brand.surface,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  countText: { fontFamily: FontFamily.semiBold, fontSize: 12, lineHeight: 16, color: Brand.text },
  syncNotice: { marginHorizontal: 24, marginBottom: 12 },
  cameraArea: { flex: 1, overflow: 'hidden' },
  torchButton: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  guideHint: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.surface,
    marginBottom: 10,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
  },
  guideFrame: {
    width: '86%',
    aspectRatio: 2.4,
    borderWidth: 2,
    borderColor: Brand.surface,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  bottomFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 220 },
  captureBar: { position: 'absolute', left: 24, right: 24, bottom: 0 },
  captureButton: { height: 56, minHeight: 56, borderRadius: 28 },
  messageArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 32,
    paddingBottom: 48,
  },
  messageTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    lineHeight: 28,
    color: Brand.text,
    textAlign: 'center',
  },
  messageText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textPlaceholder,
    textAlign: 'center',
  },
  permissionButton: { marginTop: 8, alignSelf: 'stretch' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  primerCard: {
    width: '100%',
    maxWidth: 360,
    minHeight: 520,
    backgroundColor: Brand.surface,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  primerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 24,
    lineHeight: 32,
    color: Brand.text,
    textAlign: 'center',
  },
  primerImage: { width: '100%', height: 220 },
  primerCopy: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Brand.text,
    textAlign: 'center',
  },
  primerButton: { alignSelf: 'stretch' },
});
