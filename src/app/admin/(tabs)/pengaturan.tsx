import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogOutIcon } from 'lucide-react-native';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { SheetModal } from '@/components/ui/sheet-modal';
import { ProfileActions } from '@/components/profile-actions';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily } from '@/constants/theme';
import { formatRupiah } from '@/utils/format';
import { supabase, type Profile } from '@/utils/supabase';

/** Pengaturan (SET-1) — Figma `Pengaturan` (node 76-849). */
export default function PengaturanScreen() {
  const [price, setPrice] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [showLogoutSheet, setShowLogoutSheet] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    // The root session bootstrap picks up SIGNED_OUT and routes back to login.
    await supabase.auth.signOut();
    setLoggingOut(false);
    setShowLogoutSheet(false);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [{ data: setting, error: settingError }, { data: session }] = await Promise.all([
        supabase.from('settings').select('value').eq('key', 'price_per_motorcycle').single(),
        supabase.auth.getSession(),
      ]);
      if (cancelled) return;
      if (settingError) {
        setError(settingError.message);
        return;
      }
      setPrice(setting?.value ?? '0');
      setDraft(setting?.value ?? '');
      setEmail(session?.session?.user.email ?? null);
      const uid = session?.session?.user.id;
      if (uid) {
        const { data: p2 } = await supabase.from('profiles').select('*').eq('id', uid).single();
        if (!cancelled) setProfile((p2 ?? null) as Profile | null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSave() {
    const parsed = Number(draft);
    if (!Number.isInteger(parsed) || parsed < 0) {
      setError('Harga harus berupa angka bulat tanpa minus.');
      return;
    }
    setBusy(true);
    const { error: rpcError } = await supabase.rpc('set_price', { p_price: parsed });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setError(null);
    setPrice(String(parsed));
    Alert.alert('Berhasil', `Harga parkir diubah menjadi ${formatRupiah(parsed)}.`);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Pengaturan</Text>

          {profile ? (
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {profile.full_name
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{profile.full_name}</Text>
                <Text style={styles.profileMeta}>{email ?? profile.username}</Text>
                <Text style={styles.profileMeta}>
                  {profile.role === 'admin' ? 'Admin' : 'Petugas Parkir'}
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Harga Parkir</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceValue}>
                {price == null ? '…' : formatRupiah(Number(price))}
              </Text>
              <Text style={styles.priceUnit}>/motor</Text>
            </View>
            <TextInput
              label="Harga Parkir"
              placeholder="3000"
              keyboardType="number-pad"
              value={draft}
              onChangeText={setDraft}
              status={error ? 'error' : 'default'}
              helper={error ?? undefined}
            />
            <Button label="Ubah" loading={busy} onPress={handleSave} style={styles.priceButton} />
          </View>

          <ProfileActions title="Akun" style={styles.actions} />
          <View style={{ marginTop: 16 }}>
            <Button
              label="Keluar"
              leftIcon={<LogOutIcon color={Brand.surface} />}
              onPress={() => setShowLogoutSheet(true)}
            />
          </View>
        </ScrollView>
      </SafeAreaView>

      <SheetModal visible={showLogoutSheet} onClose={() => setShowLogoutSheet(false)} title="Keluar dari Parkirin?">
        <Text style={styles.sheetCopy}>
          Sesi kamu akan diakhiri. Kamu perlu login lagi untuk melanjutkan.
        </Text>
        <View style={styles.sheetActions}>
          <Button
            label={loggingOut ? 'Keluar…' : 'Keluar'}
            loading={loggingOut}
            onPress={handleLogout}
          />
          <Button
            label="Batal"
            variant="secondary"
            disabled={loggingOut}
            onPress={() => setShowLogoutSheet(false)}
          />
        </View>
      </SheetModal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  safe: { flex: 1, paddingHorizontal: 32 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 32 },
  title: {
    marginTop: 8,
    marginBottom: 24,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 40,
    color: Brand.text,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: Brand.surface,
    borderRadius: 16,
    padding: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Brand.avatarTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: FontFamily.bold, fontSize: 28, lineHeight: 36, color: Brand.surface },
  profileInfo: { flex: 1, gap: 2 },
  profileName: { fontFamily: FontFamily.bold, fontSize: 16, lineHeight: 24, color: Brand.text },
  profileMeta: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textPlaceholder,
  },
  card: {
    backgroundColor: Brand.surface,
    borderRadius: 16,
    padding: 16,
    marginTop: 32,
  },
  cardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 16,
    lineHeight: 24,
    color: Brand.text,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
    marginBottom: 16,
  },
  priceValue: { fontFamily: FontFamily.bold, fontSize: 36, lineHeight: 44, color: Brand.text },
  priceUnit: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Brand.textPlaceholder,
  },
  priceButton: {
    height: 60,
    minHeight: 60,
    borderRadius: 30,
    marginTop: 12,
  },
  actions: { marginTop: 32 },
  sheetCopy: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textPlaceholder,
    textAlign: 'center',
  },
  sheetActions: { gap: 8 },
});
