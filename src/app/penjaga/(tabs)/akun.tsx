import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogOutIcon } from 'lucide-react-native';

import { ProfileActions } from '@/components/profile-actions';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily } from '@/constants/theme';
import { supabase, type Profile } from '@/utils/supabase';
import { Button } from '@/components/ui/button';
import { SheetModal } from '@/components/ui/sheet-modal';

/** Penjaga profile (PRF-1) — Figma `Home - Account`. */
export default function AkunScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [showLogoutSheet, setShowLogoutSheet] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return;
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
      setProfile((data ?? null) as Profile | null);
    });
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    // The root session bootstrap picks up SIGNED_OUT and routes back to login.
    await supabase.auth.signOut();
    setLoggingOut(false);
    setShowLogoutSheet(false);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headerRow}>
            <ThemedText type="subtitle">Akun</ThemedText>
          </View>

          {profile ? (
            <>
              <View style={styles.profileBox}>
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
                  <Text style={styles.profileMeta}>Petugas Parkir</Text>
                  <Text style={styles.profileMeta}>@{profile.username}</Text>
                </View>
              </View>
              <ProfileActions />
              <View style={{ marginTop: 16 }}>
                <Button
                  label="Keluar"
                  leftIcon={<LogOutIcon color={Brand.surface} />}
                  onPress={() => setShowLogoutSheet(true)}
                />
              </View>
            </>
          ) : (
            <ThemedText type="small">Memuat profil…</ThemedText>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Logout confirmation — shared bottom sheet. */}
      <SheetModal
        visible={showLogoutSheet}
        onClose={() => setShowLogoutSheet(false)}
        title="Keluar dari Parkirin?">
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
  safe: { flex: 1, paddingHorizontal: 24 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  headerRow: { marginTop: 8, marginBottom: 16 },
  profileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Brand.surface,
    borderRadius: 12,
    padding: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: FontFamily.bold, fontSize: 16, color: Brand.surface },
  profileInfo: { gap: 2 },
  profileName: { fontFamily: FontFamily.bold, fontSize: 16, color: Brand.text },
  profileMeta: { fontFamily: FontFamily.bold, fontSize: 13, color: Brand.textPlaceholder },
  sheetCopy: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textPlaceholder,
    textAlign: 'center',
  },
  sheetActions: { gap: 8 },
});
