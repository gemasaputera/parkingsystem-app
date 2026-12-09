import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UserPlus } from 'lucide-react-native';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily } from '@/constants/theme';
import { supabase, type Profile } from '@/utils/supabase';

type RowAction = 'rename' | 'reset' | null;

/** Kelola Penjaga (USR-1…4) — Figma `User` screens. */
export default function PetugasScreen() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Profile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionUser, setActionUser] = useState<Profile | null>(null);
  const [rowAction, setRowAction] = useState<RowAction>(null);
  const [inputValue, setInputValue] = useState('');
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const { data, error: qError } = await supabase
      .from('profiles')
      .select('*')
      .order('role')
      .order('full_name');
    if (qError) {
      setError(qError.message);
      setAccounts([]);
      return;
    }
    setAccounts((data ?? []) as Profile[]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function saveRename() {
    if (!actionUser) return;
    if (!inputValue.trim()) {
      Alert.alert('Nama wajib diisi');
      return;
    }
    setBusy(true);
    const { error: upError } = await supabase
      .from('profiles')
      .update({ full_name: inputValue.trim() })
      .eq('id', actionUser.id);
    setBusy(false);
    if (upError) {
      Alert.alert('Gagal', upError.message);
      return;
    }
    closePanel();
    load();
  }

  async function resetPassword() {
    if (!actionUser) return;
    setBusy(true);
    const password = generatePassword();
    const { data: session } = await supabase.auth.getSession();
    const token = session?.session?.access_token;
    const { data, error: fnError } = await supabase.functions.invoke('admin-reset-password', {
      body: { user_id: actionUser.id, password },
    });
    setBusy(false);
    if (fnError || (data && data.error)) {
      Alert.alert('Gagal', (data && data.error) || fnError?.message || 'unknown error');
      return;
    }
    closePanel();
    setGeneratedPassword(password);
    void token;
  }

  async function toggleActive(account: Profile) {
    setBusy(true);
    const { data, error: fnError } = await supabase.functions.invoke('admin-set-active', {
      body: { user_id: account.id, active: !account.active },
    });
    setBusy(false);
    if (fnError || (data && data.error)) {
      Alert.alert('Gagal', (data && data.error) || fnError?.message || 'unknown error');
      return;
    }
    load();
  }

  function closePanel() {
    setActionUser(null);
    setRowAction(null);
    setInputValue('');
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.headerRow}>
          <ThemedText type="subtitle">Petugas</ThemedText>
        </View>
        <View>
          <Pressable
            accessibilityRole="button"
            style={styles.addButton}
            onPress={() => router.push('/admin/petugas-create')}
          >
            <UserPlus color={Brand.surface} />
            <Text style={styles.addText}>Tambah Petugas</Text>
          </Pressable>
        </View>

        {error ? <ThemedText type="small">Gagal memuat data: {error}</ThemedText> : null}

        <FlatList
          data={accounts ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.rowMain}>
                <Text style={styles.name}>{item.full_name}</Text>
                <Text style={styles.username}>@{item.username}</Text>
                <View
                  style={[styles.badge, { backgroundColor: item.active ? '#E7F6EE' : '#FDECEC' }]}>
                  <Text style={[styles.badgeText, { color: item.active ? Brand.success : Brand.primary }]}>
                    {item.role === 'admin' ? 'Admin' : item.active ? 'Aktif' : 'Non-aktif'}
                  </Text>
                </View>
              </View>
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setActionUser(item);
                    setRowAction('rename');
                    setInputValue(item.full_name);
                  }}>
                  <Text style={styles.actionText}>Ubah Nama</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setActionUser(item);
                    setRowAction('reset');
                  }}>
                  <Text style={styles.actionText}>Reset Password</Text>
                </Pressable>
                {item.role !== 'admin' ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => toggleActive(item)}>
                    <Text style={[styles.actionText, { color: Brand.primary }]}>
                      {item.active ? 'Non-aktifkan' : 'Aktifkan'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          )}
          ListEmptyComponent={
            accounts ? (
              <ThemedText type="small">Belum ada petugas terdaftar.</ThemedText>
            ) : undefined
          }
          contentContainerStyle={styles.list}
        />

        {/* Rename / reset-password inline panel */}
        {actionUser && rowAction ? (
          <View style={styles.panel}>
            <ThemedText type="small">
              {rowAction === 'rename'
                ? `Ubah nama ${actionUser.full_name}`
                : `Reset password ${actionUser.full_name}? Password baru akan dibuat otomatis.`}
            </ThemedText>
            {rowAction === 'rename' ? (
              <TextInput label="Nama" value={inputValue} onChangeText={setInputValue} />
            ) : null}
            <View style={styles.panelActions}>
              <Button label="Batal" variant="secondary" onPress={closePanel} />
              <Button
                label={rowAction === 'rename' ? 'Simpan' : 'Reset'}
                loading={busy}
                onPress={rowAction === 'rename' ? saveRename : resetPassword}
              />
            </View>
          </View>
        ) : null}

        {/* Generated password shown once */}
        {generatedPassword ? (
          <View style={styles.panel}>
            <ThemedText type="small">
              Password baru (tampilkan sekali — simpan sekarang):
            </ThemedText>
            <Text style={styles.password}>{generatedPassword}</Text>
            <Button label="Saya Sudah Simpan" onPress={() => setGeneratedPassword(null)} />
          </View>
        ) : null}
      </SafeAreaView>
    </ThemedView>
  );
}

function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789#$%&';
  let out = '';
  for (let i = 0; i < 3; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `parkir#${out}`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  safe: { flex: 1, paddingHorizontal: 24 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Brand.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    flex: 1,
    minHeight: 60
  },
  addText: { fontFamily: FontFamily.bold, fontSize: 16, color: Brand.surface },
  list: { gap: 8, paddingBottom: 24 },
  card: {
    backgroundColor: Brand.surface,
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  rowMain: { gap: 2, alignItems: 'flex-start' },
  name: { fontFamily: FontFamily.bold, fontSize: 16, color: Brand.text },
  username: { fontFamily: FontFamily.regular, fontSize: 13, color: Brand.textPlaceholder },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, marginTop: 4 },
  badgeText: { fontFamily: FontFamily.semiBold, fontSize: 11 },
  actions: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  actionText: { fontFamily: FontFamily.semiBold, fontSize: 13, color: Brand.secondary },
  panel: {
    backgroundColor: Brand.surface,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    marginBottom: 8,
  },
  panelActions: { flexDirection: 'row', gap: 12 },
  password: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    color: Brand.text,
    letterSpacing: 1,
  },
});
