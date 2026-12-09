import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand } from '@/constants/theme';
import { supabase } from '@/utils/supabase';

/**
 * Must-change-password gate (AUTH-2). The root session bootstrap routes
 * here while `must_change_password` is true; a successful change clears
 * the flag and releases the user into their role's navigation.
 */
export default function ChangePasswordScreen() {
  const router = useRouter();
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSave() {
    setError(null);
    if (!next || !confirm) {
      setError('Kedua kolom wajib diisi.');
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
    const { error: updateError } = await supabase.auth.updateUser({ password: next });
    if (updateError) {
      setBusy(false);
      setError(updateError.message);
      return;
    }
    const { error: gateError } = await supabase.rpc('complete_password_change');
    setBusy(false);
    if (gateError) {
      setError(gateError.message);
      return;
    }

    const { data: session } = await supabase.auth.getSession();
    const uid = session?.session?.user.id;
    let role: 'admin' | 'penjaga' = 'penjaga';
    if (uid) {
      const { data } = await supabase.from('profiles').select('role').eq('id', uid).single();
      if (data?.role === 'admin') role = 'admin';
    }
    Alert.alert('Berhasil', 'Password berhasil diubah.');
    router.replace(role === 'admin' ? '/admin/home' : '/penjaga/home');
  }

  return (
    <ThemedView style={styles.container}>
      <View style={styles.form}>
        <ThemedText type="subtitle">Ubah Password</ThemedText>
        <ThemedText type="small">Anda harus mengubah password sebelum melanjutkan.</ThemedText>
        <TextInput
          label="Password Baru"
          placeholder="Minimal 8 karakter"
          secureTextEntry
          value={next}
          onChangeText={setNext}
          status={error ? 'error' : 'default'}
        />
        <TextInput
          label="Konfirmasi Password"
          placeholder="Ulangi password baru"
          secureTextEntry
          value={confirm}
          onChangeText={setConfirm}
          status={error ? 'error' : 'default'}
          helper={error ?? undefined}
        />
        <Button label="Simpan" loading={busy} onPress={handleSave} />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  form: { padding: 24, gap: 16, marginTop: 48 },
});
