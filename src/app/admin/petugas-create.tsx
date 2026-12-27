import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Shield, User } from 'lucide-react-native';
import { usePreventRemove, useRouter } from 'expo-router';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { SelectInput } from '@/components/ui/select-input';
import { SheetModal } from '@/components/ui/sheet-modal';
import { ResultSheet } from '@/components/ui/result-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily } from '@/constants/theme';
import { supabase, SYNTHETIC_EMAIL_DOMAIN, syntheticEmail } from '@/utils/supabase';
import type { Database } from '@/types/database.types';

type Role = Database['public']['Enums']['user_role'];

const ROLE_LABELS: Record<Role, string> = {
  penjaga: 'Petugas Parkir',
  admin: 'Admin',
};

function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789#$%&';
  let out = '';
  for (let i = 0; i < 3; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `parkir#${out}`;
}

/** Create attendant/admin (USR-1) — Figma "User - Create" bottom sheet.
 *  Role is selectable; generated password shown exactly once. */
export default function PetugasCreateScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<Role>('penjaga');
  const [showRolePicker, setShowRolePicker] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ password: string; role: Role } | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  // Set (ref + state) by "Selesai"; the ref is read synchronously inside the
  // prevent-remove callback, the state lets the hook release its hold.
  const acknowledgedRef = useRef(false);
  const [acknowledged, setAcknowledged] = useState(false);

  // Swiping the sheet down mid-request would create the account without ever
  // showing the generated password; swiping on the password view would lose
  // it (shown exactly once). Block dismissal until the outcome is handled.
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
      setFormError('Nama dan username wajib diisi.');
      return;
    }
    setBusy(true);
    const password = generatePassword();
    const { data, error: fnError } = await supabase.functions.invoke('admin-create-user', {
      body: { name: name.trim(), username: username.trim(), password, role },
    });
    setBusy(false);
    if (fnError || (data && data.error)) {
      setCreateError((data && data.error) || fnError?.message || 'unknown error');
      return;
    }
    setCreated({ password, role });
  }

  function finishAndClose() {
    acknowledgedRef.current = true;
    setAcknowledged(true);
    router.back();
  }

  return (
    <ThemedView style={styles.sheet}>
      <Text style={styles.title}>Tambah Petugas</Text>
      <View style={styles.form}>
        <TextInput
          label="Nama"
          placeholder="Nama lengkap"
          value={name}
          onChangeText={setName}
          status={formError ? 'error' : 'default'}
          helper={formError ?? undefined}
        />
        <TextInput
          label="Username"
          placeholder="username"
          autoCapitalize="none"
          autoCorrect={false}
          value={username}
          onChangeText={setUsername}
          status={formError ? 'error' : 'default'}
          helper={formError ?? undefined}
        />
        {/* Figma "Peran sebagai ..." — options owned by this screen. */}
        <SelectInput
          label="Peran sebagai ..."
          value={ROLE_LABELS[role]}
          onPress={() => setShowRolePicker(true)}
        />
        <ThemedText type="small">
          Email login otomatis:{' '}
          {username.trim() ? syntheticEmail(username) : `username${SYNTHETIC_EMAIL_DOMAIN}`}
        </ThemedText>
        <Button label="Tambah" loading={busy} onPress={handleCreate} />
      </View>

      {/* Role picker — two options, check marks the selection. */}
      <SheetModal visible={showRolePicker} onClose={() => setShowRolePicker(false)} title="Peran sebagai ...">
        {(Object.keys(ROLE_LABELS) as Role[]).map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => {
              setRole(option);
              setShowRolePicker(false);
            }}
            style={({ pressed }) => [styles.roleOption, pressed && styles.pressed]}>
            {option === 'admin' ? (
              <Shield size={22} color={Brand.textPlaceholder} />
            ) : (
              <User size={22} color={Brand.textPlaceholder} />
            )}
            <Text style={styles.roleOptionLabel}>{ROLE_LABELS[option]}</Text>
            {role === option ? <Check size={20} color={Brand.primary} /> : null}
          </Pressable>
        ))}
      </SheetModal>

      {/* Outcome — the password is shown exactly once, then the sheet closes. */}
      <ResultSheet
        visible={created !== null}
        onClose={finishAndClose}
        kind="success"
        title={created?.role === 'admin' ? 'Berhasil Menambah Admin' : 'Berhasil Menambah Petugas'}
        message="Password berikut hanya ditampilkan sekali — salin dan bagikan:"
        detail={created ? <Text style={styles.password}>{created.password}</Text> : undefined}
        copyText={created?.password}
      />
      <ResultSheet
        visible={createError !== null}
        onClose={() => setCreateError(null)}
        kind="error"
        title="Gagal Menambah Petugas"
        message={createError ?? ''}
      />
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
  roleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 10,
  },
  roleOptionLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    color: Brand.text,
    flex: 1,
  },
  password: {
    fontFamily: FontFamily.bold,
    fontSize: 24,
    color: Brand.text,
    letterSpacing: 1,
    textAlign: 'center',
  },
  pressed: { opacity: 0.6 },
});
