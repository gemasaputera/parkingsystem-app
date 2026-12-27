import { useCallback, useState } from 'react';
import { Pressable, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { SheetModal } from '@/components/ui/sheet-modal';
import { ResultSheet } from '@/components/ui/result-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily, FontPoppins } from '@/constants/theme';
import { formatRupiah } from '@/utils/format';
import { supabase } from '@/utils/supabase';

type EntryRow = { id: string; plate: string; created_at: string; attendant: string };
type VoidResult =
  | { kind: 'success'; plate: string }
  | { kind: 'error'; message: string }
  | null;

/** Admin day detail (DASH-2) — Figma `Detail Chart`: plate list for one day + void (ADM-1). */
export default function DayDetailScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const day = date ?? new Date().toISOString().slice(0, 10);

  const [rows, setRows] = useState<EntryRow[] | null>(null);
  const [summary, setSummary] = useState<{ motorcycles: number; earnings: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [voidEntry, setVoidEntry] = useState<EntryRow | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidError, setVoidError] = useState<string | null>(null);
  const [voidResult, setVoidResult] = useState<VoidResult>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Loads both the plate list and the day summary; used by the initial
  // fetch, after a void, and by pull-to-refresh.
  const load = useCallback(async () => {
    const [entries, counts] = await Promise.all([
      supabase.rpc('entries_by_day', { p_day: day }),
      supabase.rpc('daily_counts', { p_from: day, p_to: day }),
    ]);
    setError(null);
    if (entries.error) {
      setError(entries.error.message);
      setRows([]);
      return;
    }
    setRows((entries.data ?? []) as EntryRow[]);
    if (!counts.error && counts.data && counts.data.length > 0) {
      setSummary({
        motorcycles: Number(counts.data[0].motorcycles),
        earnings: Number(counts.data[0].earnings),
      });
    } else {
      setSummary({ motorcycles: 0, earnings: 0 });
    }
  }, [day]);

  // Runs on mount, on every refocus, and when the day param changes.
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

  function closeVoidSheet() {
    setVoidEntry(null);
    setVoidError(null);
    setVoidReason('');
  }

  async function handleVoid() {
    if (!voidEntry) return;
    if (!voidReason.trim()) {
      setVoidError('Alasan pembatalan wajib diisi.');
      return;
    }
    setBusy(true);
    const { error: rpcError } = await supabase.rpc('void_entry', {
      p_entry_id: voidEntry.id,
      p_reason: voidReason.trim(),
    });
    setBusy(false);
    if (rpcError) {
      setVoidEntry(null);
      setVoidResult({ kind: 'error', message: rpcError.message });
      return;
    }
    setVoidEntry(null);
    setVoidReason('');
    setVoidError(null);
    setVoidResult({ kind: 'success', plate: voidEntry.plate });
    load();
  }

  const dateText = new Date(`${day}T00:00:00+07:00`).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={styles.back}>
            <Feather name="arrow-left" size={22} color={Brand.text} />
          </Pressable>
          <ThemedText type="subtitle" style={styles.title}>
            Analisa Harian
          </ThemedText>
        </View>

        <ThemedText type="cardTitle" style={{ marginBottom: 16 }}>
          {dateText}
        </ThemedText>

        {error ? <ThemedText type="small">Gagal memuat data: {error}</ThemedText> : null}

        {summary ? (
          <View style={styles.summaryRow}>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryValue}>{summary.motorcycles}</Text>
              <Text style={styles.summaryLabel}>Motor</Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryValue}>{formatRupiah(summary.earnings)}</Text>
              <Text style={styles.summaryLabel}>Estimasi</Text>
            </View>
          </View>
        ) : null}

        <FlatList
          data={rows ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <View style={styles.row}>
              <View style={styles.rowMain}>
                <Text style={styles.index}>#{index + 1}</Text>
                <View style={{ flexDirection: 'column', gap: 0 }}>
                  <Text style={styles.plate}>{item.plate}</Text>
                  <Text style={styles.meta}>
                    {formatTime(item.created_at)} · {item.attendant}
                  </Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setVoidEntry(item);
                  setVoidError(null);
                }}
                style={styles.voidButton}>
                <Text style={styles.voidText}>Batalkan</Text>
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            rows ? (
              <ThemedText type="small">Belum ada motor pada hari ini.</ThemedText>
            ) : undefined
          }
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Brand.primary}
              colors={[Brand.primary]}
              progressBackgroundColor={Brand.surface}
            />
          }
        />

        {/* Void form sheet — shows the plate being cancelled. */}
        <SheetModal visible={voidEntry !== null} onClose={closeVoidSheet} title="Batalkan Entri">
          <Text style={styles.sheetCopy}>Entri yang akan dibatalkan:</Text>
          <Text style={styles.voidPlate}>{voidEntry?.plate}</Text>
          <TextInput
            label="Alasan Pembatalan"
            placeholder="Contoh: salah input"
            value={voidReason}
            onChangeText={setVoidReason}
            status={voidError ? 'error' : 'default'}
            helper={voidError ?? undefined}
          />
          <View style={styles.sheetActions}>
            <Button label="Batal" variant="secondary" disabled={busy} onPress={closeVoidSheet} />
            <Button label="Batalkan Entri" loading={busy} onPress={handleVoid} />
          </View>
        </SheetModal>

        {/* Void outcome. */}
        <ResultSheet
          visible={voidResult !== null}
          onClose={() => setVoidResult(null)}
          kind={voidResult?.kind === 'error' ? 'error' : 'success'}
          title={voidResult?.kind === 'error' ? 'Gagal Membatalkan' : 'Berhasil Membatalkan'}
          message={
            voidResult?.kind === 'error'
              ? voidResult.message
              : `Entri ${voidResult?.plate} berhasil dibatalkan.`
          }
        />
      </SafeAreaView>
    </ThemedView>
  );
}

function formatTime(iso: string): string {
  const wib = new Date(new Date(iso).getTime() + 7 * 3_600_000);
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const mm = String(wib.getUTCMinutes()).padStart(2, '0');
  return `${hh}.${mm}`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  safe: { flex: 1, paddingHorizontal: 24 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  back: { padding: 4 },
  title: { flex: 1 },
  summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  summaryBox: {
    flex: 1,
    backgroundColor: Brand.surface,
    borderRadius: 12,
    padding: 12,
    gap: 2,
  },
  summaryValue: { fontFamily: FontPoppins.bold, fontSize: 16, color: Brand.text },
  summaryLabel: { fontFamily: FontPoppins.semiBold, fontSize: 14, color: Brand.textPlaceholder },
  list: { gap: 8, paddingBottom: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.surface,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  rowMain: { flex: 1, gap: 2 },
  plate: { fontFamily: FontPoppins.bold, fontSize: 16, color: Brand.text },
  meta: { fontFamily: FontPoppins.semiBold, fontSize: 14, color: Brand.textSubtitle },
  index: { fontFamily: FontPoppins.semiBold, fontSize: 16, color: Brand.textSubtitle },
  voidButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: Brand.primary,
    backgroundColor: Brand.surface,
  },
  voidText: { fontFamily: FontFamily.semiBold, fontSize: 13, color: Brand.primary },
  sheetCopy: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 20,
    color: Brand.textSubtitle,
  },
  voidPlate: {
    fontFamily: FontPoppins.bold,
    fontSize: 20,
    color: Brand.text,
    letterSpacing: 1,
    textAlign: 'center',
  },
  sheetActions: { flexDirection: 'column', gap: 12, marginTop: 16, alignSelf: 'stretch' },
});
