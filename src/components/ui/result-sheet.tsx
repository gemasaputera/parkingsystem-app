import { useState, type ReactNode } from 'react';
import { Animated, Image, StyleSheet, Text } from 'react-native';
import * as ExpoClipboard from 'expo-clipboard';

import { Button } from '@/components/ui/button';
import { SheetModal } from '@/components/ui/sheet-modal';
import { Brand, FontFamily } from '@/constants/theme';

type ResultSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Picks the illustration: OK-hands for success, failed-man for error. */
  kind: 'success' | 'error';
  title: string;
  message: string;
  /** Optional extra content under the message (e.g. a generated password). */
  detail?: ReactNode;
  /** When set, pressing Oke copies this text and shows a "Password copied"
   *  toast before closing — used by flows that surface generated passwords. */
  copyText?: string;
};

/** Outcome bottom sheet (Figma `User - Reset Password - Success` /
 *  `38-1657`): centered title, illustration, message, and an Oke button.
 *  Used by password change, price change, and petugas delete flows. */
export function ResultSheet({ visible, onClose, kind, title, message, detail, copyText }: ResultSheetProps) {
  const [showToast, setShowToast] = useState(false);
  const [toastOpacity] = useState(() => new Animated.Value(0));

  async function handleOke() {
    if (!copyText) {
      onClose();
      return;
    }
    await ExpoClipboard.setStringAsync(copyText);
    setShowToast(true);
    Animated.timing(toastOpacity, {
      toValue: 1,
      duration: 150,
      useNativeDriver: true,
    }).start();
    // Give the toast a beat to be read, then dismiss the sheet.
    setTimeout(() => {
      setShowToast(false);
      toastOpacity.setValue(0);
      onClose();
    }, 900);
  }

  return (
    <SheetModal visible={visible} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>
      <Image
        source={
          kind === 'error'
            ? require('@/assets/images/failed-illustration-man-put-hand-on-head.png')
            : require('@/assets/images/success-illustration-ok-hands.png')
        }
        style={styles.image}
        resizeMode="contain"
      />
      <Text style={styles.message}>{message}</Text>
      {detail}
      {showToast ? (
        <Animated.View style={[styles.toast, { opacity: toastOpacity }]} pointerEvents="none">
          <Text style={styles.toastText}>Password copied</Text>
        </Animated.View>
      ) : null}
      <Button label="Oke" onPress={() => void handleOke()} />
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 26,
    lineHeight: 34,
    color: Brand.text,
    textAlign: 'center',
    marginTop: 8,
  },
  image: { width: 200, height: 183, alignSelf: 'center' },
  message: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.text,
    textAlign: 'center',
  },
  toast: {
    position: 'absolute',
    top: 8,
    alignSelf: 'center',
    backgroundColor: Brand.text,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  toastText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
    color: Brand.surface,
  },
});
