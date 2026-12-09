import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarChart } from 'react-native-gifted-charts';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LiveJakartaClock } from '@/components/live-jakarta-clock';
import { Brand, FontFamily, FontPoppins } from '@/constants/theme';
import { formatRupiah } from '@/utils/format';
import { supabase } from '@/utils/supabase';

const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const RANGES = [7, 30] as const;

/** Last N Jakarta days, oldest first. */
function lastJakartaDays(n: number): { label: string; day: string }[] {
  const out: { label: string; day: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    const jakarta = new Date(d.getTime() + 7 * 3_600_000);
    out.push({
      label: WEEKDAYS[jakarta.getUTCDay()],
      day: jakarta.toISOString().slice(0, 10),
    });
  }
  return out;
}

type DayRow = { day: string; motorcycles: number; earnings: number };

/** Admin home — Figma `38-1485`: date header, today card, ranged bar chart. */
export default function AdminHomeScreen() {
  const router = useRouter();
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const days = useMemo(() => lastJakartaDays(rangeDays), [rangeDays]);
  const [todayCount, setTodayCount] = useState<number | null>(null);
  const [rows, setRows] = useState<DayRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Loads today's summary and the ranged chart data; used by the initial
  // fetch, range switches, and pull-to-refresh.
  const load = useCallback(async () => {
    const [summary, counts] = await Promise.all([
      supabase.rpc('today_summary'),
      supabase.rpc('daily_counts', {
        p_from: days[0].day,
        p_to: days[days.length - 1].day,
      }),
    ]);
    setError(null);
    if (summary.error) {
      setError(summary.error.message);
      return;
    }
    setTodayCount(summary.data ?? 0);
    if (counts.error) {
      setError(counts.error.message);
      return;
    }
    setRows(
      (counts.data ?? []).map((r) => ({
        day: r.day,
        motorcycles: Number(r.motorcycles),
        earnings: Number(r.earnings),
      })),
    );
  }, [days]);

  // Runs on mount, on every refocus (fresh data when returning to the tab),
  // and whenever the range changes (load depends on days).
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const byDay = useMemo(() => {
    const map = new Map<string, DayRow>();
    for (const r of rows ?? []) map.set(r.day, r);
    return map;
  }, [rows]);

  const chartData = useMemo(() => {
    if (!rows) return [];
    return days.map((d) => {
      const row = byDay.get(d.day);
      return {
        value: row?.motorcycles ?? 0,
        label: d.label,
        labelTextMargin: 6,
        frontColor: Brand.primary,
        onPress: () => router.push({ pathname: '/admin/day-detail', params: { date: d.day } }),
      };
    });
  }, [rows, days, byDay, router]);

  // Selected-day readout defaults to today (last bar).
  const selected = useMemo(() => {
    if (!rows) return null;
    const today = days[days.length - 1].day;
    return byDay.get(today) ?? { day: today, motorcycles: 0, earnings: 0 };
  }, [rows, days, byDay]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Brand.primary}
              colors={[Brand.primary]}
              progressBackgroundColor={Brand.surface}
            />
          }>
          {error ? <ThemedText type="small">Gagal memuat data: {error}</ThemedText> : null}
          <View style={styles.header}>
            <LiveJakartaClock layout="stacked" weekdayStyle={styles.weekday} timeStyle={styles.datetime} />
          </View>

          <View style={styles.card}>
            <View style={{ width: '100%', alignItems: 'flex-start' }}>
              <ThemedText type="cardTitle">Hari ini sudah masuk</ThemedText>
            </View>
            <Image
              source={require('@/assets/images/admin-home-illustration.png')}
              style={styles.cardIllustration}
              resizeMode="contain"
            />
            <Text style={styles.count}>{todayCount == null ? '…' : `${todayCount} Motor`}</Text>
          </View>

          <View style={styles.chartSection}>
            <View style={styles.chartHeader}>
              <ThemedText type="cardTitle">
                Analisa Harian
              </ThemedText>
              <View style={styles.rangeRow}>
                {RANGES.map((r) => (
                  <Pressable
                    key={r}
                    accessibilityRole="button"
                    onPress={() => setRangeDays(r)}
                    style={[styles.rangeChip, rangeDays === r && styles.rangeChipActive]}>
                    <Text style={[styles.rangeText, rangeDays === r && styles.rangeTextActive]}>
                      {r} Hari
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            {!rows ? (
              <View style={styles.chartPlaceholder} />
            ) : (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={rangeDays === 30}>
                  <BarChart
                    data={chartData}
                    barWidth={16}
                    barBorderRadius={4}
                    height={200}
                    spacing={rangeDays === 7 ? 24 : 12}
                    noOfSections={4}
                    yAxisThickness={0}
                    xAxisThickness={0}
                    yAxisTextStyle={{ color: Brand.textPlaceholder, fontSize: 11 }}
                    xAxisLabelTextStyle={{ color: Brand.text, fontSize: 12 }}
                    showValuesAsTopLabel
                    topLabelTextStyle={{ color: Brand.text, fontSize: 10, fontFamily: FontPoppins.bold }}
                    isAnimated
                  />
                </ScrollView>
                {selected ? (
                  <View style={styles.readout}>
                    <Text style={styles.readoutText}>
                      Hari ini: {selected.motorcycles} motor · {formatRupiah(selected.earnings)}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  safe: { flex: 1, paddingHorizontal: 24 },
  scrollContent: { gap: 16, flexGrow: 1 },
  header: { marginTop: 16 },
  date: { fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 38, color: Brand.text },
  weekday: { fontFamily: FontFamily.bold, fontSize: 32, lineHeight: 38, color: Brand.text },
  datetime: { fontFamily: FontPoppins.bold, fontSize: 16, color: Brand.text },
  card: {
    backgroundColor: Brand.surface,
    borderRadius: 12,
    padding: 16,
    gap: 16,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  cardIllustration: { width: 200, height: 150, maxWidth: '100%' },
  count: { fontFamily: FontPoppins.bold, fontSize: 32, lineHeight: 40, color: Brand.text },
  chartSection: {
    backgroundColor: Brand.surface,
    borderRadius: 12,
    padding: 16,
    alignSelf: 'stretch',
    flex: 1,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  chartTitle: { marginBottom: 0 },
  rangeRow: { flexDirection: 'row', gap: 8,  },
  rangeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Brand.background,
    alignItems: 'center', 
    justifyContent: 'center',
  },
  rangeChipActive: {
    backgroundColor: Brand.primary,
  },
  rangeText: { fontFamily: FontPoppins.semiBold, fontSize: 12, color: Brand.text },
  rangeTextActive: { color: Brand.surface },
  chartPlaceholder: { height: 200 },
  readout: { marginTop: 8 },
  readoutText: { fontFamily: FontPoppins.semiBold, fontSize: 14, color: Brand.text },
});
