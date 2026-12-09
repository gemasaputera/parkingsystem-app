import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyRound, Pencil, Trash2, UserCheck, UserPlus, UserX } from 'lucide-react-native';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { SheetModal } from '@/components/ui/sheet-modal';
import { ResultSheet } from '@/components/ui/result-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily } from '@/constants/theme';
import { supabase, type Profile } from '@/utils/supabase';
import PetugasCard from '@/components/petugas-card';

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
  const [actionSheetUser, setActionSheetUser] = useState<Profile | null>(null);
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<Profile | null>(null);
  const [deleteResult, setDeleteResult] = useState<{ kind: 'success' } | { kind: 'error'; message: string } | null>(null);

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

  async function deletePetugas(account: Profile) {
    setBusy(true);
    const { data, error: fnError } = await supabase.functions.invoke('admin-delete-user', {
      body: { user_id: account.id },
    });
    setBusy(false);
    if (fnError || (data && data.error)) {
      setDeleteResult({
        kind: 'error',
        message: (data && data.error) || fnError?.message || 'unknown error',
      });
      return;
    }
    setDeleteConfirmUser(null);
    setDeleteResult({ kind: 'success' });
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
            <PetugasCard account={item} onPressMore={setActionSheetUser} />
          )}
          ItemSeparatorComponent={() => <View style={styles.divider} />}
          ListEmptyComponent={
            accounts ? (
              <ThemedText type="small">Belum ada petugas terdaftar.</ThemedText>
            ) : undefined
          }
          contentContainerStyle={styles.list}
        />

        {/* Action sheet (Figma `38-1710`) — opened from a card's •••. */}
        <SheetModal visible={actionSheetUser !== null} onClose={() => setActionSheetUser(null)}>
          <Text style={styles.sheetAccountName}>{actionSheetUser?.full_name}</Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              const account = actionSheetUser;
              setActionSheetUser(null);
              if (!account) return;
              setActionUser(account);
              setRowAction('rename');
              setInputValue(account.full_name);
            }}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed, busy && styles.disabledRow]}>
            <Pencil size={22} color={Brand.textPlaceholder} />
            <View style={styles.actionRowContent}>
              <Text style={styles.actionRowTitle}>Perbaharui Data</Text>
              <Text style={styles.actionRowSubtitle}>Mengubah data petugas</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              const account = actionSheetUser;
              setActionSheetUser(null);
              if (!account) return;
              setActionUser(account);
              setRowAction('reset');
            }}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed, busy && styles.disabledRow]}>
            <KeyRound size={22} color={Brand.textPlaceholder} />
            <View style={styles.actionRowContent}>
              <Text style={styles.actionRowTitle}>Reset Password</Text>
              <Text style={styles.actionRowSubtitle}>Membuat password baru untuk petugas</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              const account = actionSheetUser;
              setActionSheetUser(null);
              if (!account) return;
              void toggleActive(account);
            }}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed, busy && styles.disabledRow]}>
            {actionSheetUser?.active ? (
              <UserX size={22} color={Brand.textPlaceholder} />
            ) : (
              <UserCheck size={22} color={Brand.textPlaceholder} />
            )}
            <View style={styles.actionRowContent}>
              <Text style={styles.actionRowTitle}>
                {actionSheetUser?.active ? 'Menonaktifkan Petugas' : 'Mengaktifkan Petugas'}
              </Text>
              <Text style={styles.actionRowSubtitle}>
                {actionSheetUser?.active
                  ? 'Membuat akun petugas non-aktif & tidak bisa login'
                  : 'Membuat akun petugas dapat login kembali'}
              </Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              const account = actionSheetUser;
              setActionSheetUser(null);
              if (!account) return;
              setDeleteConfirmUser(account);
            }}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed, busy && styles.disabledRow]}>
            <Trash2 size={22} color={Brand.textPlaceholder} />
            <View style={styles.actionRowContent}>
              <Text style={styles.actionRowTitle}>Menghapus Petugas</Text>
              <Text style={styles.actionRowSubtitle}>Menghapus akun petugas</Text>
            </View>
          </Pressable>
        </SheetModal>

        {/* Delete confirmation — destructive, so it gets its own step. */}
        <SheetModal
          visible={deleteConfirmUser !== null}
          onClose={() => setDeleteConfirmUser(null)}
          title={`Hapus ${deleteConfirmUser?.full_name ?? ''}?`}>
          <Text style={styles.sheetCopy}>
            Akun petugas akan dihapus permanen dan tidak bisa dikembalikan.
          </Text>
          <View style={styles.sheetActions}>
            <Button
              label="Hapus"
              loading={busy}
              onPress={() => {
                const account = deleteConfirmUser;
                if (!account) return;
                void deletePetugas(account);
              }}
            />
            <Button
              label="Batal"
              variant="secondary"
              disabled={busy}
              onPress={() => setDeleteConfirmUser(null)}
            />
          </View>
        </SheetModal>

        {/* Delete result — same outcome sheet as the other admin flows. */}
      <ResultSheet
        visible={deleteResult !== null}
        onClose={() => setDeleteResult(null)}
        kind={deleteResult?.kind === 'error' ? 'error' : 'success'}
        title={deleteResult?.kind === 'error' ? 'Gagal Menghapus' : 'Berhasil Menghapus'}
        message={
          deleteResult?.kind === 'error'
            ? deleteResult.message
            : 'Anda berhasil menghapus petugas tersebut.'
        }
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
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Brand.border },
  sheetAccountName: {
    fontFamily: FontFamily.bold,
    fontSize: 26,
    lineHeight: 34,
    color: Brand.text,
    marginTop: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 10,
  },
  actionRowContent: { flex: 1, gap: 2 },
  actionRowTitle: { fontFamily: FontFamily.bold, fontSize: 16, lineHeight: 22, color: Brand.text },
  actionRowSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textPlaceholder,
  },
  sheetCopy: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textPlaceholder,
    textAlign: 'center',
  },
  sheetActions: { gap: 8 },
  pressed: { opacity: 0.6 },
  disabledRow: { opacity: 0.4 },
});
