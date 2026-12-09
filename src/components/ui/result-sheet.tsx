import { type ReactNode } from 'react';
import { Image, StyleSheet, Text } from 'react-native';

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
};

/** Outcome bottom sheet (Figma `User - Reset Password - Success` /
 *  `38-1657`): centered title, illustration, message, and an Oke button.
 *  Used by password change, price change, and petugas delete flows. */
export function ResultSheet({ visible, onClose, kind, title, message, detail }: ResultSheetProps) {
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
      <Button label="Oke" onPress={onClose} />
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
});
