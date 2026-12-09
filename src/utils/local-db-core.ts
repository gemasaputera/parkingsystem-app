import { jakartaDateFromIso, jakartaDateKey } from './jakarta-date.ts';
import {
  CACHE_RETENTION_DAYS,
  CRASH_RESET_SQL,
  LEGACY_DB_RESET_SQL,
  LOCAL_DB_SCHEMA,
  LOCAL_DB_VERSION,
  PURGE_TERMINAL_SQL,
  purgeCutoffIso,
  type OutboxStatus,
} from './local-db-schema.ts';
import { normalizeKey } from './plate.ts';
import type { PlateSource } from './plate.ts';

/**
 * Minimal database surface used by the pure repositories. Satisfied by
 * expo-sqlite in the app and by a thin node:sqlite adapter in tests, so the
 * account-scoping SQL itself is what gets exercised.
 */
export type DatabaseLike = {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: unknown[]): Promise<unknown>;
  getAllAsync<T = unknown>(source: string, ...params: unknown[]): Promise<T[]>;
  getFirstAsync<T = unknown>(source: string, ...params: unknown[]): Promise<T | null>;
  withTransactionAsync(task: () => Promise<unknown>): Promise<void>;
};

export type OutboxEntry = {
  id: string;
  userId: string;
  plate: string;
  plateNormalized: string;
  plateSource: PlateSource;
  capturedAt: string;
  status: OutboxStatus;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  acknowledgedAt: string | null;
};

type OutboxRow = {
  id: string;
  user_id: string;
  plate: string;
  plate_normalized: string;
  plate_source: PlateSource;
  captured_at: string;
  status: OutboxStatus;
  attempts: number;
  last_error: string | null;
  created_at: string;
  acknowledged_at: string | null;
};

function mapRow(row: OutboxRow): OutboxEntry {
  return {
    id: row.id,
    userId: row.user_id,
    plate: row.plate,
    plateNormalized: row.plate_normalized,
    plateSource: row.plate_source,
    capturedAt: row.captured_at,
    status: row.status,
    attempts: Number(row.attempts ?? 0),
    lastError: row.last_error,
    createdAt: row.created_at,
    acknowledgedAt: row.acknowledged_at,
  };
}

export function createClientId(): string {
  const cryptoObject = globalThis.crypto as { randomUUID?: () => string } | undefined;
  if (cryptoObject?.randomUUID) return cryptoObject.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    const value = character === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/**
 * Open-time maintenance: legacy v1 reset, schema creation, version stamp,
 * crash reset, and terminal-row purge. Runs on every open; idempotent.
 */
export async function migrateDatabase(db: DatabaseLike): Promise<void> {
  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (Number(version?.user_version ?? 0) < LOCAL_DB_VERSION) {
    // v1 stored no account owner; reset rather than risk cross-account attribution.
    await db.execAsync(LEGACY_DB_RESET_SQL);
  }
  await db.execAsync(LOCAL_DB_SCHEMA);
  await db.execAsync(`PRAGMA user_version = ${LOCAL_DB_VERSION};`);
  await db.runAsync(CRASH_RESET_SQL);
  await db.runAsync(PURGE_TERMINAL_SQL, purgeCutoffIso());
}

export type NewOutboxEntry = {
  userId: string;
  plate: string;
  source: PlateSource;
  capturedAt: string;
};

export async function addOutboxEntry(db: DatabaseLike, input: NewOutboxEntry): Promise<OutboxEntry> {
  const entry: OutboxEntry = {
    id: createClientId(),
    userId: input.userId,
    plate: input.plate,
    plateNormalized: normalizeKey(input.plate),
    plateSource: input.source,
    capturedAt: input.capturedAt,
    status: 'pending',
    attempts: 0,
    lastError: null,
    createdAt: new Date().toISOString(),
    acknowledgedAt: null,
  };

  await db.runAsync(
    `insert into outbox
      (id, user_id, plate, plate_normalized, plate_source, captured_at, status, attempts, last_error, created_at, acknowledged_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    entry.id,
    entry.userId,
    entry.plate,
    entry.plateNormalized,
    entry.plateSource,
    entry.capturedAt,
    entry.status,
    entry.attempts,
    entry.lastError,
    entry.createdAt,
    entry.acknowledgedAt,
  );

  return entry;
}

export async function listOutbox(db: DatabaseLike): Promise<OutboxEntry[]> {
  const rows = await db.getAllAsync<OutboxRow>('select * from outbox order by created_at');
  return rows.map(mapRow);
}

export async function listOutboxForToday(
  db: DatabaseLike,
  today = jakartaDateKey(),
): Promise<OutboxEntry[]> {
  const rows = await listOutbox(db);
  return rows.filter((row) => jakartaDateFromIso(row.capturedAt) === today);
}

/** Pending/syncing/failed rows for one account, captured today. */
export async function countUnconfirmedForToday(
  db: DatabaseLike,
  userId: string,
  today = jakartaDateKey(),
): Promise<number> {
  const rows = await listOutboxForToday(db, today);
  return rows.filter(
    (row) => row.userId === userId && !['synced', 'rejected_duplicate'].includes(row.status),
  ).length;
}

export async function pendingForSync(
  db: DatabaseLike,
  userId: string,
  limit = 50,
): Promise<OutboxEntry[]> {
  const rows = await db.getAllAsync<OutboxRow>(
    `select * from outbox where status = 'pending' and user_id = ? order by created_at limit ?`,
    userId,
    limit,
  );
  return rows.map(mapRow);
}

export async function markSyncing(db: DatabaseLike, id: string): Promise<void> {
  await db.runAsync(
    `update outbox set status = 'syncing', attempts = attempts + 1 where id = ?`,
    id,
  );
}

export async function markSynced(db: DatabaseLike, id: string): Promise<void> {
  await db.runAsync(`update outbox set status = 'synced', last_error = null where id = ?`, id);
}

export async function markRejectedDuplicate(db: DatabaseLike, id: string, error: string): Promise<void> {
  await db.runAsync(
    `update outbox set status = 'rejected_duplicate', last_error = ?, acknowledged_at = null where id = ?`,
    error,
    id,
  );
}

export async function markPending(db: DatabaseLike, id: string, error: string): Promise<void> {
  await db.runAsync(`update outbox set status = 'pending', last_error = ? where id = ?`, error, id);
}

export async function markFailed(db: DatabaseLike, id: string, error: string): Promise<void> {
  await db.runAsync(`update outbox set status = 'failed', last_error = ? where id = ?`, error, id);
}

export async function acknowledgeRejection(db: DatabaseLike, id: string): Promise<void> {
  await db.runAsync(`update outbox set acknowledged_at = ? where id = ?`, new Date().toISOString(), id);
}

export async function unacknowledgedRejections(
  db: DatabaseLike,
  userId: string,
): Promise<OutboxEntry[]> {
  const rows = await db.getAllAsync<OutboxRow>(
    `select * from outbox where status = 'rejected_duplicate' and acknowledged_at is null and user_id = ? order by created_at`,
    userId,
  );
  return rows.map(mapRow);
}

export async function resetSyncingToPending(db: DatabaseLike): Promise<void> {
  await db.runAsync(CRASH_RESET_SQL);
}

/**
 * Duplicate pre-check: the global server plate cache plus every account's local
 * unconfirmed rows for today. Synced/rejected rows are represented by the cache,
 * so a voided plate can return after a refresh.
 */
export async function isPlateKnownToday(
  db: DatabaseLike,
  plate: string,
  today = jakartaDateKey(),
): Promise<boolean> {
  const key = normalizeKey(plate);
  if (!key) return false;

  const local = await listOutboxForToday(db, today);
  const locallyQueued = local.some(
    (row) =>
      row.plateNormalized === key && row.status !== 'synced' && row.status !== 'rejected_duplicate',
  );
  if (locallyQueued) return true;

  const cached = await db.getFirstAsync<{ one: number }>(
    `select 1 as one from today_plates where entry_date = ? and plate_normalized = ? limit 1`,
    today,
    key,
  );
  return Boolean(cached);
}

/** The plate cache is keyed by the entry's own Jakarta date, never "now". */
export async function addPlateToTodayCache(
  db: DatabaseLike,
  plateKey: string,
  date = jakartaDateKey(),
): Promise<void> {
  await db.runAsync(
    'insert or ignore into today_plates (entry_date, plate_normalized) values (?, ?)',
    date,
    plateKey,
  );
}

export async function readCachedToday(
  db: DatabaseLike,
  userId: string,
  date = jakartaDateKey(),
): Promise<{ myCount: number; plates: string[] }> {
  const meta = await db.getFirstAsync<{ my_count: number }>(
    'select my_count from today_meta where entry_date = ? and user_id = ?',
    date,
    userId,
  );
  const rows = await db.getAllAsync<{ plate_normalized: string }>(
    'select plate_normalized from today_plates where entry_date = ?',
    date,
  );
  return {
    myCount: Number(meta?.my_count ?? 0),
    plates: rows.map((row) => row.plate_normalized),
  };
}

export function cacheCutoffDate(now = new Date()): string {
  return jakartaDateKey(new Date(now.getTime() - CACHE_RETENTION_DAYS * 24 * 60 * 60 * 1000));
}
