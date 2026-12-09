import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogOutIcon, TagIcon } from 'lucide-react-native';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { SheetModal } from '@/components/ui/sheet-modal';
import { ProfileActions } from '@/components/profile-actions';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily, FontPoppins } from '@/constants/theme';
import { formatRupiah } from '@/utils/format';
import { supabase, syntheticEmail, type Profile } from '@/utils/supabase';
import ProfileCard from '@/components/profile-card';

/** Pengaturan (SET-1) — Figma `Pengaturan` (node 76-849). */
export default function PengaturanScreen() {
  const [price, setPrice] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  /** The logged-in user's real email from the auth session (auth.users is
   *  not client-readable; this is the authoritative source for own email). */
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [showLogoutSheet, setShowLogoutSheet] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showPriceSheet, setShowPriceSheet] = useState(false);
  const [priceResult, setPriceResult] = useState<
    { kind: 'success'; price: number } | { kind: 'error'; message: string } | null
  >(null);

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
      setAuthEmail(session?.session?.user.email ?? null);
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
      setShowPriceSheet(false);
      setPriceResult({ kind: 'error', message: rpcError.message });
      return;
    }
    setError(null);
    setPrice(String(parsed));
    setShowPriceSheet(false);
    setPriceResult({ kind: 'success', price: parsed });
  }

  function closePriceSheet() {
    setShowPriceSheet(false);
    setError(null);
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
            <ProfileCard
              email={profile.email ?? authEmail ?? syntheticEmail(profile.username)}
              full_name={profile.full_name}
              username={profile.username}
              role={profile.role}
            />

          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Harga Parkir</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceValue}>
                {price == null ? '…' : formatRupiah(Number(price))}
              </Text>
              <Text style={styles.priceUnit}>/motor</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowPriceSheet(true)}
              style={({ pressed }) => [styles.priceRowButton, pressed && styles.pressed]}>
              <TagIcon size={16} color={Brand.textPlaceholder} />
              <View style={styles.rowContent}>
                <Text style={styles.rowTitle}>Ubah Harga</Text>
                <Text style={styles.rowSubtitle}>Mengubah harga parkir per motor</Text>
              </View>
            </Pressable>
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

      {/* Harga Parkir form sheet. */}
      <SheetModal visible={showPriceSheet} onClose={closePriceSheet} title="Ubah Harga Parkir">
        <TextInput
          label="Harga Parkir"
          placeholder="3000"
          keyboardType="number-pad"
          value={draft}
          onChangeText={setDraft}
          status={error ? 'error' : 'default'}
          helper={error ?? undefined}
        />
        <View style={styles.sheetActions}>
          <Button label="Batal" variant="secondary" onPress={closePriceSheet} />
          <Button label="Ubah" loading={busy} onPress={handleSave} />
        </View>
      </SheetModal>

      {/* Harga Parkir result sheet — same pattern as Ubah Password. */}
      <SheetModal visible={priceResult !== null} onClose={() => setPriceResult(null)}>
        <Text style={styles.resultTitle}>
          {priceResult?.kind === 'error' ? 'Gagal Mengubah Harga' : 'Berhasil Mengubah Harga'}
        </Text>
        <Image
          source={
            priceResult?.kind === 'error'
              ? require('@/assets/images/failed-illustration-man-put-hand-on-head.png')
              : require('@/assets/images/success-illustration-ok-hands.png')
          }
          style={styles.resultImage}
          resizeMode="contain"
        />
        <Text style={styles.resultCopy}>
          {priceResult?.kind === 'error'
            ? priceResult.message
            : `Harga parkir diubah menjadi ${formatRupiah(priceResult?.price ?? 0)}.`}
        </Text>
        <Button label="Oke" onPress={() => setPriceResult(null)} />
      </SheetModal>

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
    marginTop: 16,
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
  priceValue: { fontFamily: FontPoppins.bold, fontSize: 32, lineHeight: 44, color: Brand.text },
  priceUnit: {
    fontFamily: FontPoppins.regular,
    fontSize: 14,
    lineHeight: 24,
    color: Brand.textPlaceholder,
  },
  priceButton: {
    height: 60,
    minHeight: 60,
    borderRadius: 30,
    marginTop: 12,
  },
  actions: { marginTop: 16 },
  priceRowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rowContent: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: FontFamily.bold, fontSize: 16, lineHeight: 22, color: Brand.text },
  rowSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textPlaceholder,
  },
  pressed: { opacity: 0.6 },
  resultTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 26,
    lineHeight: 34,
    color: Brand.text,
    textAlign: 'center',
    marginTop: 8,
  },
  resultImage: { width: 200, height: 183, alignSelf: 'center' },
  resultCopy: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.text,
    textAlign: 'center',
  },
  sheetCopy: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textPlaceholder,
    textAlign: 'center',
  },
  sheetActions: { gap: 8 },
});
