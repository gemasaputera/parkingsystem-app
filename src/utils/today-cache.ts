import { jakartaDateKey } from './jakarta-date';
import { addPlateToTodayCache as addPlateToTodayCacheDb, cacheCutoffDate, readCachedToday as readCachedTodayDb, type DatabaseLike } from './local-db-core';
import { getDatabase } from './local-db';
import { supabase } from './supabase';

export async function addPlateToTodayCache(
  plateKey: string,
  date = jakartaDateKey(),
): Promise<void> {
  return addPlateToTodayCacheDb(await getDatabase(), plateKey, date);
}

export async function readCachedToday(
  userId: string,
  date = jakartaDateKey(),
): Promise<{ myCount: number; plates: string[] }> {
  return readCachedTodayDb(await getDatabase(), userId, date);
}

export type TodaySnapshot = {
  date: string;
  plates: string[];
  /** Non-voided server entries created by the signed-in account today. */
  myCount: number;
};

const PAGE_SIZE = 1000;

/**
 * Refresh the global plate set (for the cross-attendant duplicate rule) and the
 * signed-in account's confirmed count for today, then replace the local cache.
 */
export async function refreshTodayCache(
  userId: string,
  now = new Date(),
): Promise<TodaySnapshot> {
  const date = jakartaDateKey(now);
  const plates: string[] = [];
  let myCount = 0;
  let from = 0;

  for (;;) {
    const { data, error } = await supabase
      .from('entries')
      .select('plate_normalized, created_by')
      .eq('entry_date', date)
      .eq('voided', false)
      .order('created_at')
      .order('id')
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const rows = data ?? [];
    for (const row of rows) {
      if (row.plate_normalized) plates.push(row.plate_normalized);
      if (row.created_by === userId) myCount += 1;
    }
    if (rows.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  const db: DatabaseLike = await getDatabase();
  const cutoff = cacheCutoffDate(now);
  await db.withTransactionAsync(async () => {
    await db.runAsync('delete from today_plates where entry_date = ?', date);
    for (const plate of plates) {
      await db.runAsync(
        'insert or ignore into today_plates (entry_date, plate_normalized) values (?, ?)',
        date,
        plate,
      );
    }
    await db.runAsync(
      `insert or replace into today_meta (entry_date, user_id, my_count, fetched_at) values (?, ?, ?, ?)`,
      date,
      userId,
      myCount,
      new Date().toISOString(),
    );
    // Keep the local cache bounded; only recent dates are useful for duplicates.
    await db.runAsync('delete from today_plates where entry_date < ?', cutoff);
    await db.runAsync('delete from today_meta where entry_date < ?', cutoff);
  });

  return { date, plates, myCount };
}
