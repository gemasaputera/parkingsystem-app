import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';

import { SyncNotice } from '@/components/sync-notice';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LiveJakartaClock } from '@/components/live-jakarta-clock';
import { Brand, FontFamily } from '@/constants/theme';
import { useTodayCount } from '@/hooks/use-today-count';

import Feather from '@expo/vector-icons/Feather';

/** Penjaga home — Figma `38-1732` (Home - Empty) / `38-1474` (Home - Scanned). */
export default function PenjagaHomeScreen() {
  const router = useRouter();
  const today = useTodayCount();
  const totalToday = today.mine + today.pending;

  const goToScan = () => router.navigate('/penjaga/scan');

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <SyncNotice />

        <View style={styles.header}>
          <LiveJakartaClock layout="stacked" weekdayStyle={styles.weekday} timeStyle={styles.datetime} />
        </View>

        {today.loading && totalToday === 0 ? (
          <View style={styles.empty}>
            <ActivityIndicator color={Brand.primary} />
          </View>
        ) : totalToday === 0 ? (
          <View style={styles.empty}>
            <Image
              source={require('@/assets/images/user-home-illustration-motorcycle.png')}
              style={styles.illustration}
              resizeMode="contain"
            />
            <ThemedText style={styles.emptyTitle}>Masih sepi nih</ThemedText>
            <ThemedText type="small">belum ada motor yang dipindai</ThemedText>
            <Button
              label="Scan Plat Nomor"
              onPress={goToScan}
              leftIcon={<Feather name="search" size={20} color={Brand.surface} />}
              style={styles.cta}
            />
          </View>
        ) : (
          <View style={styles.empty}>
            <ThemedText type="small">Hari ini sudah masuk</ThemedText>
            <ThemedText style={styles.countText}>{totalToday} Motor</ThemedText>
            <Button
              label="Scan Plat Nomor"
              onPress={goToScan}
              leftIcon={<Feather name="search" size={20} color={Brand.surface} />}
              style={styles.cta}
            />
          </View>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  safe: { flex: 1, paddingHorizontal: 24, gap: 24 },
  header: { gap: 4, marginTop: 16 },
  weekday: { fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 38, color: Brand.text },
  datetime: { fontFamily: FontFamily.bold, fontSize: 16, color: Brand.text },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  illustration: { width: 338, height: 226, marginBottom: 8, maxWidth: '100%' },
  emptyTitle: { fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 40 },
  countText: { fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 40 },
  cta: { alignSelf: 'stretch', marginTop: 16 },
});
