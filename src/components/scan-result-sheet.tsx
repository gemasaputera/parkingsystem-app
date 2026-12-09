import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Brand, FontFamily } from '@/constants/theme';

type ScanResultSheetProps = {
  visible: boolean;
  variant: 'success' | 'duplicate';
  count?: number;
  onClose: () => void;
};

/** Figma `Scan - Submit - Success` 38:1803 / `Scan - Submit - Failed` 38:1822. */
export function ScanResultSheet({ visible, variant, count, onClose }: ScanResultSheetProps) {
  const insets = useSafeAreaInsets();
  const success = variant === 'success';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Tutup"
          onPress={onClose}
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
          <Text style={styles.title}>{success ? 'Berhasil Simpan' : 'Waduhh!'}</Text>
          <Image
            source={
              success
                ? require('@/assets/images/success-illustration-ok-hands.png')
                : require('@/assets/images/failed-illustration-man-put-hand-on-head.png')
            }
            style={styles.illustration}
            resizeMode="contain"
          />
          {success ? (
            <>
              <Text style={styles.copy}>Kamu berhasil menyimpan motor ke-</Text>
              <Text style={styles.count}>{count ?? 0}</Text>
            </>
          ) : (
            <>
              <Text style={styles.copy}>Motor ini sudah di scan hari ini.</Text>
              <Text style={styles.copy}>Silakan pindai lagi besok.</Text>
            </>
          )}
          <Button
            label={success ? 'Oke' : 'Tutup'}
            onPress={onClose}
            style={styles.button}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Brand.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 24,
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 24,
    lineHeight: 32,
    color: Brand.text,
  },
  illustration: { width: 220, height: 190 },
  copy: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Brand.text,
    textAlign: 'center',
  },
  count: {
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 40,
    color: Brand.text,
  },
  button: { alignSelf: 'stretch', marginTop: 12, height: 56, minHeight: 56, borderRadius: 28 },
});
