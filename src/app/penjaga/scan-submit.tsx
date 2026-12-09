import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';

import { ScanResultSheet } from '@/components/scan-result-sheet';
import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { Brand, FontFamily, FontPoppins } from '@/constants/theme';
import { jakartaDateFromIso } from '@/utils/jakarta-date';
import { addOutboxEntry, countUnconfirmedForToday, isPlateKnownToday } from '@/utils/outbox';
import { clearScanDraft, getScanDraft } from '@/utils/scan-draft';
import {
  formatPlate,
  isPlateShaped,
  normalizeDisplay,
  normalizeInput,
  normalizeKey,
  type PlateSource,
} from '@/utils/plate';
import { syncOutbox } from '@/utils/sync';
import { readCachedToday } from '@/utils/today-cache';
import { getTodayCountSnapshot, refreshTodayCount } from '@/utils/today-count';

/**
 * Confirm a scan (SCAN-2…5, SCAN-4 manual entry) — Figma `Scan - Submit` 38:1794.
 * Save/duplicate behavior is added in tasks 3.3–3.4.
 */
export default function ScanSubmitScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [draft] = useState(() => getScanDraft());
  const [plate, setPlate] = useState(() => draft?.plate ?? '');
  const [source, setSource] = useState<PlateSource>(draft?.source ?? 'manual');
  const [saving, setSaving] = useState(false);
  const [sheet, setSheet] = useState<'success' | 'duplicate' | null>(null);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => () => clearScanDraft(), []);

  if (!draft) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Tidak ada hasil pindai</Text>
        <Button label="Kembali ke Kamera" onPress={() => router.replace('/penjaga/scan')} />
      </View>
    );
  }

  const shaped = isPlateShaped(plate);

  function handlePlateChange(value: string) {
    const normalized = normalizeInput(value);
    setPlate(normalized);
    if (normalizeKey(normalized) !== normalizeKey(draft?.plate ?? '')) {
      setSource(normalized.trim() ? 'edited' : 'manual');
    }
  }

  function handleBack() {
    clearScanDraft();
    router.navigate('/penjaga/scan');
  }

  async function computeSavedCount(entry: { userId: string; capturedAt: string }): Promise<number> {
    // The saved motorcycle belongs to its own Jakarta day, so the confirmation
    // count uses that day, not "now" (a 23:59 capture submitted at 00:01).
    const entryDay = jakartaDateFromIso(entry.capturedAt);
    let mine = 0;
    const snapshot = getTodayCountSnapshot();
    if (snapshot.userId === entry.userId && snapshot.date === entryDay) {
      mine = snapshot.mine;
    } else {
      try {
        const cached = await readCachedToday(entry.userId, entryDay);
        mine = cached.myCount;
      } catch {
        // No cache for this account/day yet.
      }
    }
    let pending = 0;
    try {
      pending = await countUnconfirmedForToday(entry.userId, entryDay);
    } catch {
      // Best-effort; the sheet still shows success.
    }
    return mine + pending;
  }

  async function handleSubmit() {
    if (!draft || saving || !plate.trim()) return;
    setSaving(true);
    const display = shaped ? formatPlate(normalizeKey(plate)) : normalizeDisplay(plate);

    try {
      const duplicate = await isPlateKnownToday(display);
      if (duplicate) {
        setSheet('duplicate');
        return;
      }

      const entry = await addOutboxEntry({ plate: display, source, capturedAt: draft.capturedAt });
      setPlate(display);
      setSavedCount(await computeSavedCount(entry).catch(() => 0));
      setSheet('success');

      void syncOutbox();
      void refreshTodayCount();
    } catch {
      Alert.alert('Gagal menyimpan', 'Coba lagi sebentar lagi.');
    } finally {
      setSaving(false);
    }
  }

  function handleSheetClose() {
    if (sheet === 'success') {
      setSheet(null);
      clearScanDraft();
      if (router.canGoBack()) router.back();
      else router.replace('/penjaga/scan');
      return;
    }
    setSheet(null);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={handleBack}
            style={styles.back}>
            <Feather name="arrow-left" size={24} color={Brand.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Konfirmasi</Text>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Image source={{ uri: draft.preview }} style={styles.preview} resizeMode="cover" />

          <TextInput
            label="Plat Nomor"
            placeholder="Ketik plat nomor"
            autoCapitalize="characters"
            autoCorrect={false}
            value={plate}
            onChangeText={handlePlateChange}
            style={styles.plateInput}
            containerStyle={styles.plateField}
          />
          {!shaped && plate.trim() ? (
            <Text style={styles.warning}>Format plat tidak biasa, tapi tetap bisa disimpan.</Text>
          ) : null}

          <Text style={styles.sourceHint}>
            {source === 'ocr'
              ? 'Plat diisi dari hasil pindai. Periksa sebelum menyimpan.'
              : source === 'edited'
                ? 'Plat sudah diperiksa dan diperbaiki.'
                : 'Ketik plat nomor secara manual.'}
          </Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Button
            label="Kirim"
            loading={saving}
            disabled={!plate.trim()}
            onPress={handleSubmit}
            style={styles.submitButton}
          />
        </View>
      </KeyboardAvoidingView>

      <ScanResultSheet
        visible={sheet !== null}
        variant={sheet === 'success' ? 'success' : 'duplicate'}
        count={savedCount}
        onClose={handleSheetClose}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 32,
    paddingTop: 8,
    paddingBottom: 16,
  },
  back: { padding: 4 },
  headerTitle: { fontFamily: FontFamily.bold, fontSize: 24, lineHeight: 32, color: Brand.text },
  content: { paddingHorizontal: 32, paddingBottom: 24 },
  preview: { width: '100%', aspectRatio: 4 / 3, backgroundColor: Brand.border },
  plateField: { marginTop: 24 },
  plateInput: { fontFamily: FontPoppins.bold, fontSize: 20 },
  warning: {
    marginTop: 8,
    fontFamily: FontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.secondary,
  },
  sourceHint: {
    marginTop: 12,
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Brand.textPlaceholder,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: Brand.background,
  },
  submitButton: { height: 56, minHeight: 56, borderRadius: 28 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 32,
    backgroundColor: Brand.background,
  },
  emptyTitle: { fontFamily: FontFamily.bold, fontSize: 20, color: Brand.text },
});
