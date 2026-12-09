import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { usePreventRemove, useRouter } from 'expo-router';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily, Radius } from '@/constants/theme';
import { supabase, SYNTHETIC_EMAIL_DOMAIN, syntheticEmail } from '@/utils/supabase';

function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789#$%&';
  let out = '';
  for (let i = 0; i < 3; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `parkir#${out}`;
}

/** Create attendant (USR-1) — Figma "User - Create" bottom sheet.
 *  Generated password shown exactly once. */
export default function PetugasCreateScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ password: string } | null>(null);
  // Set (ref + state) by "Selesai"; the ref is read synchronously inside the
  // prevent-remove callback, the state lets the hook release its hold.
  const acknowledgedRef = useRef(false);
  const [acknowledged, setAcknowledged] = useState(false);

  // Swiping the sheet down mid-request would create the account without ever
  // showing the generated password; swiping on the password view would lose
  // it (shown exactly once). Block dismissal until "Selesai".
  usePreventRemove(busy || (!!created && !acknowledged), ({ repeat }) => {
    if (acknowledgedRef.current) {
      repeat();
      return;
    }
    Alert.alert(
      busy ? 'Sedang memproses' : 'Simpan password dulu',
      busy
        ? 'Tunggu sebentar — akun sedang dibuat.'
        : 'Password hanya ditampilkan sekali. Salin dulu, lalu tekan Selesai.',
    );
  });

  async function handleCreate() {
    if (busy) return;
    if (!name.trim() || !username.trim()) {
      Alert.alert('Lengkapi data', 'Nama dan username wajib diisi.');
      return;
    }
    setBusy(true);
    const password = generatePassword();
    const { data, error: fnError } = await supabase.functions.invoke('admin-create-user', {
      body: { name: name.trim(), username: username.trim(), password },
    });
    setBusy(false);
    if (fnError || (data && data.error)) {
      Alert.alert('Gagal membuat petugas', (data && data.error) || fnError?.message || 'unknown error');
      return;
    }
    setCreated({ password });
  }

  if (created) {
    return (
      <ThemedView style={styles.sheet}>
        <ThemedText type="subtitle">Petugas Dibuat</ThemedText>
        <ThemedText type="small">
          Password berikut hanya ditampilkan sekali — salin dan bagikan ke petugas:
        </ThemedText>
        <Text style={styles.password}>{created.password}</Text>
        <Button
          label="Selesai"
          onPress={() => {
            acknowledgedRef.current = true;
            setAcknowledged(true);
            router.back();
          }}
        />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.sheet}>
      <Text style={styles.title}>Tambah Petugas</Text>
      <View style={styles.form}>
        <TextInput label="Nama" placeholder="Nama lengkap" value={name} onChangeText={setName} />
        <TextInput
          label="Username"
          placeholder="username"
          autoCapitalize="none"
          autoCorrect={false}
          value={username}
          onChangeText={setUsername}
        />
        {/* Figma "Peran sebagai ..." — single option for now; real role
            creation is a non-goal (backend hardcodes penjaga). */}
        <View style={styles.roleContainer}>
          <Text style={styles.roleLabel}>Peran sebagai ...</Text>
          <Pressable accessibilityRole="button" style={styles.roleField}>
            <Text style={styles.roleValue}>Petugas Parkir</Text>
            <ChevronDown size={20} color={Brand.textPlaceholder} />
          </Pressable>
        </View>
        <ThemedText type="small">
          Email login otomatis:{' '}
          {username.trim() ? syntheticEmail(username) : `username${SYNTHETIC_EMAIL_DOMAIN}`}
        </ThemedText>
        <Button label="Tambah" loading={busy} onPress={handleCreate} />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  // fitToContents sheet: intrinsic sizing, no flex: 1
  sheet: {
    backgroundColor: Brand.surface,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    gap: 16,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 24,
    color: Brand.text,
  },
  form: { gap: 16 },
  roleContainer: { gap: 6, alignSelf: 'stretch' },
  roleLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 16,
    color: Brand.text,
  },
  // mirrors TextInput's bordered field (height 48, Radius.input, Brand.border)
  roleField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: Brand.border,
    borderRadius: Radius.input,
    backgroundColor: Brand.surface,
  },
  roleValue: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: Brand.textPlaceholder,
  },
  password: {
    fontFamily: FontFamily.bold,
    fontSize: 24,
    color: Brand.text,
    letterSpacing: 1,
  },
});
