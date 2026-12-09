import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';

import { SyncNotice } from '@/components/sync-notice';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LiveJakartaClock } from '@/components/live-jakarta-clock';
import { Brand, FontFamily, FontPoppins } from '@/constants/theme';
import { useTodayCount } from '@/hooks/use-today-count';

import { ScanSearchIcon } from 'lucide-react-native';

/** Penjaga home — Figma `38-1732` (Home - Empty) / `38-1474` (Home - Scanned). */
export default function PenjagaHomeScreen() {
  const router = useRouter();
  const today = useTodayCount();
  const totalToday = today.mine + today.pending;

  const goToScan = () => router.navigate('/penjaga/scan');

  const images = totalToday > 0 ? require('@/assets/images/user-home-illustration-hands.png') : require('@/assets/images/user-home-illustration-motorcycle.png');

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <SyncNotice />

        <View style={styles.header}>
          <LiveJakartaClock layout="stacked" weekdayStyle={styles.weekday} timeStyle={styles.datetime} />
        </View>

        {today.loading && totalToday === 0 ? (
          <View style={styles.content}>
            <ActivityIndicator color={Brand.primary} />
          </View>
        ) : <View style={styles.content}>
          <Image
            source={images}
            style={styles.illustration}
            resizeMode="contain"
          />
          <View style={styles.detailContent}>
            <ThemedText style={styles.countText}>{totalToday} Motor</ThemedText>
            <ThemedText style={styles.detailText}>Hari ini sudah masuk</ThemedText>
          </View>
          <Button
            label="Scan Plat Nomor"
            onPress={goToScan}
            leftIcon={<ScanSearchIcon size={20} color={Brand.surface} />}
            style={styles.cta}
          />
        </View>}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  safe: { flex: 1, paddingHorizontal: 24, gap: 24 },
  header: { gap: 4, marginTop: 16 },
  weekday: { fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 38, color: Brand.text },
  datetime: { fontFamily: FontPoppins.bold, fontSize: 16, color: Brand.text },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  illustration: { width: 338, height: 226, marginBottom: 8, maxWidth: '100%' },
  // TODO(debug): temporary diagnostics for the blank-gap image bug — remove after fixing.
  emptyTitle: { fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 40 },
  countText: { fontFamily: FontPoppins.bold, fontSize: 32, lineHeight: 40 },
  cta: { alignSelf: 'stretch', marginTop: 16 },
  detailContent: { flexDirection: 'column', alignItems: 'center', gap: 0 },
  detailText: { fontFamily: FontFamily.bold, fontSize: 20, color: Brand.text },
});
