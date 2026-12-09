import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { KeyRoundIcon } from 'lucide-react-native';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { SheetModal } from '@/components/ui/sheet-modal';
import { Brand, FontFamily } from '@/constants/theme';
import { supabase } from '@/utils/supabase';

type ProfileActionsProps = {
  /** Optional card heading (the Pengaturan design labels this card "Akun"). */
  title?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Shared profile action (PRF-1 / AUTH-6): change own password in a bottom
 * sheet. Used by the Akun tab (penjaga) and the Pengaturan screen (admin).
 * Logout lives in each screen, not here.
 */
export function ProfileActions({ title, style }: ProfileActionsProps) {
  const [showPasswordSheet, setShowPasswordSheet] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleChangePassword() {
    setError(null);
    if (!current || !next || !confirm) {
      setError('Semua kolom wajib diisi.');
      return;
    }
    if (next !== confirm) {
      setError('Konfirmasi password tidak sama.');
      return;
    }
    if (next.length < 8) {
      setError('Password baru minimal 8 karakter.');
      return;
    }
    setBusy(true);
    // Re-verify the current password (Supabase has no verify-current primitive).
    const { data: session } = await supabase.auth.getSession();
    const email = session?.session?.user.email ?? '';
    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email,
      password: current,
    });
    if (reauthError) {
      setBusy(false);
      setError('Password saat ini salah.');
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password: next });
    if (updateError) {
      setBusy(false);
      setError(updateError.message);
      return;
    }
    const { error: gateError } = await supabase.rpc('complete_password_change');
    if (gateError) {
      // Non-fatal: the gate only matters for the seeded admin's first login.
      console.warn('complete_password_change failed:', gateError.message);
    }
    setBusy(false);
    setCurrent('');
    setNext('');
    setConfirm('');
    setSuccess(true);
    setShowPasswordSheet(false);
  }

  function closeSheet() {
    setShowPasswordSheet(false);
    setError(null);
  }

  return (
    <View style={[styles.card, style]}>
      {title ? <Text style={styles.cardTitle}>{title}</Text> : null}

      {success ? <Text style={styles.success}>Password berhasil diubah.</Text> : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setSuccess(false);
          setShowPasswordSheet(true);
        }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <KeyRoundIcon size={16} color={Brand.textPlaceholder} />
        <View style={styles.rowContent}>
          <Text style={styles.rowTitle}>Ubah Password</Text>
          <Text style={styles.rowSubtitle}>Mengubah data password saat ini</Text>
        </View>
      </Pressable>

      <SheetModal visible={showPasswordSheet} onClose={closeSheet} title="Ubah Password">
        <TextInput
          label="Password Saat Ini"
          placeholder="Password saat ini"
          secureTextEntry
          value={current}
          onChangeText={setCurrent}
          status={error ? 'error' : 'default'}
        />
        <TextInput
          label="Password Baru"
          placeholder="Minimal 8 karakter"
          secureTextEntry
          value={next}
          onChangeText={setNext}
          status={error ? 'error' : 'default'}
        />
        <TextInput
          label="Konfirmasi Password Baru"
          placeholder="Ulangi password baru"
          secureTextEntry
          value={confirm}
          onChangeText={setConfirm}
          status={error ? 'error' : 'default'}
          helper={error ?? undefined}
        />
        <View style={styles.buttonRow}>
          <Button label="Batal" variant="secondary" style={styles.half} onPress={closeSheet} />
          <Button
            label="Simpan"
            loading={busy}
            style={styles.half}
            onPress={handleChangePassword}
          />
        </View>
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Brand.surface,
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  cardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    lineHeight: 24,
    color: Brand.text,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rowContent: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: FontFamily.bold, fontSize: 16, lineHeight: 22, color: Brand.text },
  rowSubtitle: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 20, color: Brand.textPlaceholder },
  buttonRow: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  success: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Brand.success,
    marginBottom: 8,
  },
  pressed: { opacity: 0.6 },
});
