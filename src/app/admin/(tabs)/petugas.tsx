import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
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

type RenameResult = { kind: 'success' } | { kind: 'error'; message: string } | null;
type ResetResult = { kind: 'success'; password: string } | { kind: 'error'; message: string } | null;
type ToggleResult = { kind: 'success'; activated: boolean } | { kind: 'error'; message: string } | null;
type DeleteResult = { kind: 'success' } | { kind: 'error'; message: string } | null;

/** Kelola Penjaga (USR-1…4) — Figma `User` screens. Every petugas action
 *  runs through a bottom sheet: a form/confirm sheet, then a ResultSheet. */
export default function PetugasScreen() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Profile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [actionSheetUser, setActionSheetUser] = useState<Profile | null>(null);

  const [renameUser, setRenameUser] = useState<Profile | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [renameResult, setRenameResult] = useState<RenameResult>(null);

  const [resetUser, setResetUser] = useState<Profile | null>(null);
  const [resetResult, setResetResult] = useState<ResetResult>(null);

  const [toggleUser, setToggleUser] = useState<Profile | null>(null);
  const [toggleResult, setToggleResult] = useState<ToggleResult>(null);

  const [deleteConfirmUser, setDeleteConfirmUser] = useState<Profile | null>(null);
  const [deleteResult, setDeleteResult] = useState<DeleteResult>(null);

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
    if (!renameUser) return;
    if (!renameValue.trim()) {
      setRenameError('Nama wajib diisi.');
      return;
    }
    setBusy(true);
    const { error: upError } = await supabase
      .from('profiles')
      .update({ full_name: renameValue.trim() })
      .eq('id', renameUser.id);
    setBusy(false);
    if (upError) {
      setRenameUser(null);
      setRenameResult({ kind: 'error', message: upError.message });
      return;
    }
    setRenameUser(null);
    setRenameResult({ kind: 'success' });
    load();
  }

  async function resetPassword(account: Profile) {
    setBusy(true);
    const password = generatePassword();
    const { data, error: fnError } = await supabase.functions.invoke('admin-reset-password', {
      body: { user_id: account.id, password },
    });
    setBusy(false);
    if (fnError || (data && data.error)) {
      setResetUser(null);
      setResetResult({
        kind: 'error',
        message: (data && data.error) || fnError?.message || 'unknown error',
      });
      return;
    }
    setResetUser(null);
    setResetResult({ kind: 'success', password });
  }

  async function confirmToggle(account: Profile) {
    const activated = !account.active;
    setBusy(true);
    const { data, error: fnError } = await supabase.functions.invoke('admin-set-active', {
      body: { user_id: account.id, active: activated },
    });
    setBusy(false);
    if (fnError || (data && data.error)) {
      setToggleUser(null);
      setToggleResult({
        kind: 'error',
        message: (data && data.error) || fnError?.message || 'unknown error',
      });
      return;
    }
    setToggleUser(null);
    setToggleResult({ kind: 'success', activated });
    load();
  }

  async function deletePetugas(account: Profile) {
    setBusy(true);
    const { data, error: fnError } = await supabase.functions.invoke('admin-delete-user', {
      body: { user_id: account.id },
    });
    setBusy(false);
    if (fnError || (data && data.error)) {
      setDeleteConfirmUser(null);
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

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.headerRow}>
          <ThemedText type="subtitle">Petugas</ThemedText>
        </View>
        <View style={{marginBottom: 16}}>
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

        {/* Action sheet (Figma `38-1710`) — opened from a card's •••.
            Inactive accounts can only be reactivated or deleted. */}
        <SheetModal visible={actionSheetUser !== null} onClose={() => setActionSheetUser(null)}>
          <Text style={styles.sheetAccountName}>{actionSheetUser?.full_name}</Text>
          {actionSheetUser?.active ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              const account = actionSheetUser;
              setActionSheetUser(null);
              if (!account) return;
              setRenameValue(account.full_name);
              setRenameError(null);
              setRenameUser(account);
            }}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed, busy && styles.disabledRow]}>
            <Pencil size={22} color={Brand.textPlaceholder} />
            <View style={styles.actionRowContent}>
              <Text style={styles.actionRowTitle}>Perbaharui Data</Text>
              <Text style={styles.actionRowSubtitle}>Mengubah data petugas</Text>
            </View>
          </Pressable>
          ) : null}
          {actionSheetUser?.active ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              const account = actionSheetUser;
              setActionSheetUser(null);
              if (!account) return;
              setResetUser(account);
            }}
            style={({ pressed }) => [styles.actionRow, pressed && styles.pressed, busy && styles.disabledRow]}>
            <KeyRound size={22} color={Brand.textPlaceholder} />
            <View style={styles.actionRowContent}>
              <Text style={styles.actionRowTitle}>Reset Password</Text>
              <Text style={styles.actionRowSubtitle}>Membuat password baru untuk petugas</Text>
            </View>
          </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              const account = actionSheetUser;
              setActionSheetUser(null);
              if (!account) return;
              setToggleUser(account);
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

        {/* Perbaharui Data form sheet. */}
        <SheetModal
          visible={renameUser !== null}
          onClose={() => {
            setRenameUser(null);
            setRenameError(null);
          }}
          title="Perbaharui Data">
          <Text style={styles.sheetCopy}>
            Mengubah data untuk {renameUser?.full_name}.
          </Text>
          <TextInput
            label="Nama"
            placeholder="Nama lengkap"
            value={renameValue}
            onChangeText={setRenameValue}
            status={renameError ? 'error' : 'default'}
            helper={renameError ?? undefined}
          />
          <View style={styles.sheetActions}>
            <Button
              label="Batal"
              variant="secondary"
              disabled={busy}
              onPress={() => {
                setRenameUser(null);
                setRenameError(null);
              }}
            />
            <Button label="Simpan" loading={busy} onPress={saveRename} />
          </View>
        </SheetModal>

        {/* Reset Password confirm sheet — the password is generated server-side. */}
        <SheetModal
          visible={resetUser !== null}
          onClose={() => setResetUser(null)}
          title="Reset Password">
          <Text style={styles.sheetCopy}>
            Password baru akan dibuat otomatis untuk {resetUser?.full_name}.
          </Text>
          <View style={styles.sheetActions}>
            <Button label="Batal" variant="secondary" disabled={busy} onPress={() => setResetUser(null)} />
            <Button
              label="Reset"
              loading={busy}
              onPress={() => {
                const account = resetUser;
                if (!account) return;
                void resetPassword(account);
              }}
            />
          </View>
        </SheetModal>

        {/* Activate/deactivate confirm sheet. */}
        <SheetModal
          visible={toggleUser !== null}
          onClose={() => setToggleUser(null)}
          title={
            toggleUser?.active ? `Menonaktifkan ${toggleUser.full_name}?` : `Mengaktifkan ${toggleUser?.full_name ?? ''}?`
          }>
          <Text style={styles.sheetCopy}>
            {toggleUser?.active
              ? 'Akun petugas tidak bisa login sampai diaktifkan kembali.'
              : 'Akun petugas akan dapat login kembali.'}
          </Text>
          <View style={styles.sheetActions}>
            <Button label="Batal" variant="secondary" disabled={busy} onPress={() => setToggleUser(null)} />
            <Button
              label={toggleUser?.active ? 'Non-aktifkan' : 'Aktifkan'}
              loading={busy}
              onPress={() => {
                const account = toggleUser;
                if (!account) return;
                void confirmToggle(account);
              }}
            />
          </View>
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

        {/* Outcome sheets — one per flow, all shared ResultSheet. */}
        <ResultSheet
          visible={renameResult !== null}
          onClose={() => setRenameResult(null)}
          kind={renameResult?.kind === 'error' ? 'error' : 'success'}
          title={renameResult?.kind === 'error' ? 'Gagal Memperbaharui Data' : 'Berhasil Memperbaharui Data'}
          message={renameResult?.kind === 'error' ? renameResult.message : 'Data petugas berhasil diperbarui.'}
        />
        <ResultSheet
          visible={resetResult !== null}
          onClose={() => setResetResult(null)}
          kind={resetResult?.kind === 'error' ? 'error' : 'success'}
          title={resetResult?.kind === 'error' ? 'Gagal Reset Password' : 'Berhasil Reset Password'}
          message={
            resetResult?.kind === 'error'
              ? resetResult.message
              : 'Password baru (tampilkan sekali — simpan sekarang):'
          }
          detail={
            resetResult?.kind === 'success' ? (
              <Text style={styles.password}>{resetResult.password}</Text>
            ) : undefined
          }
          copyText={resetResult?.kind === 'success' ? resetResult.password : undefined}
        />
        <ResultSheet
          visible={toggleResult !== null}
          onClose={() => setToggleResult(null)}
          kind={toggleResult?.kind === 'error' ? 'error' : 'success'}
          title={
            toggleResult?.kind === 'success' && toggleResult.activated
              ? 'Berhasil Mengaktifkan'
              : toggleResult?.kind === 'error'
                ? 'Gagal Mengubah Status'
                : 'Berhasil Menonaktifkan'
          }
          message={
            toggleResult?.kind === 'error'
              ? toggleResult.message
              : toggleResult?.activated
                ? 'Akun petugas dapat login kembali.'
                : 'Anda berhasil menon-aktifkan petugas tersebut.'
          }
        />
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
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textPlaceholder,
  },
  sheetActions: { gap: 8 },
  password: {
    fontFamily: FontFamily.bold,
    fontSize: 20,
    color: Brand.text,
    letterSpacing: 1,
    textAlign: 'center',
  },
  pressed: { opacity: 0.6 },
  disabledRow: { opacity: 0.4 },
});
