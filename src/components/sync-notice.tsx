import { useEffect, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Feather from '@expo/vector-icons/Feather';

import { Brand, FontFamily } from '@/constants/theme';
import { acknowledgeRejection, unacknowledgedRejections, type OutboxEntry } from '@/utils/outbox';
import { supabase } from '@/utils/supabase';
import { subscribeSync } from '@/utils/sync';

/**
 * Persistent notice for server-side duplicate rejections (SYNC-5).
 * The acknowledgement is stored in the outbox, so it survives a restart.
 */
export function SyncNotice({ style }: { style?: StyleProp<ViewStyle> }) {
  const [notices, setNotices] = useState<OutboxEntry[]>([]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let cancelled = false;

    const load = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const userId = session?.user.id;
        if (!userId) {
          if (!cancelled) setNotices([]);
          return;
        }
        const rows = await unacknowledgedRejections(userId);
        // Never surface another account's notices if the session changed.
        const current = await supabase.auth.getSession();
        if (current.data.session?.user.id !== userId) return;
        if (!cancelled) setNotices(rows);
      } catch {
        // The DB may still be opening; the next trigger retries.
      }
    };

    void load();
    const unsubscribe = subscribeSync(load);
    const auth = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setNotices([]);
      else if (event === 'SIGNED_IN') {
        setNotices([]);
        void load();
      } else void load();
    });
    const timer = setInterval(load, 20_000);
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') void load();
    });

    return () => {
      cancelled = true;
      unsubscribe();
      auth.data.subscription.unsubscribe();
      clearInterval(timer);
      appState.remove();
    };
  }, []);

  const notice = notices[0];
  if (!notice) return null;

  async function dismiss() {
    if (!notice) return;
    await acknowledgeRejection(notice.id).catch(() => undefined);
    setNotices((current) => current.filter((row) => row.id !== notice.id));
  }

  return (
    <View style={[styles.banner, style]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Feather name="alert-triangle" size={20} color={Brand.secondary} />
      <View style={styles.content}>
        <Text style={styles.title}>Plat {notice.plate} sudah dipindai hari ini.</Text>
        <Text style={styles.copy}>Hitungan motor sudah dikoreksi.</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tutup pemberitahuan"
        onPress={dismiss}
        style={styles.close}>
        <Feather name="x" size={18} color={Brand.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Brand.secondaryTint,
    borderRadius: 12,
    padding: 12,
  },
  content: { flex: 1, gap: 2 },
  title: { fontFamily: FontFamily.semiBold, fontSize: 13, lineHeight: 18, color: Brand.text },
  copy: { fontFamily: FontFamily.regular, fontSize: 12, lineHeight: 16, color: Brand.textPlaceholder },
  close: { padding: 2 },
});
