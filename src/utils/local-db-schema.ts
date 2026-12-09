/**
 * Local SQLite schema and maintenance statements.
 * Kept free of expo-sqlite imports so the SQL can be exercised with node:sqlite.
 */

/** v2: outbox ownership + per-account daily count cache. */
export const LOCAL_DB_VERSION = 2;

export const OUTBOX_STATUSES = [
  'pending',
  'syncing',
  'synced',
  'rejected_duplicate',
  'failed',
] as const;

export type OutboxStatus = (typeof OUTBOX_STATUSES)[number];

export const PLATE_SOURCES = ['ocr', 'edited', 'manual'] as const;

export type LocalPlateSource = (typeof PLATE_SOURCES)[number];

/**
 * v1 shipped without account ownership. The app is unreleased and the existing
 * scans are server-side, so the v2 upgrade resets local queues/caches instead of
 * guessing which legacy row belongs to which account.
 */
export const LEGACY_DB_RESET_SQL = `
drop table if exists outbox;
drop table if exists today_plates;
drop table if exists today_meta;
`;

export const LOCAL_DB_SCHEMA = `
create table if not exists outbox (
  id text primary key not null,
  user_id text not null,
  plate text not null,
  plate_normalized text not null,
  plate_source text not null check (plate_source in ('ocr', 'edited', 'manual')),
  captured_at text not null,
  status text not null default 'pending' check (status in ('pending', 'syncing', 'synced', 'rejected_duplicate', 'failed')),
  attempts integer not null default 0,
  last_error text,
  created_at text not null,
  acknowledged_at text
);
create index if not exists outbox_owner_status_created_idx on outbox (user_id, status, created_at);
create index if not exists outbox_status_created_idx on outbox (status, created_at);
create index if not exists outbox_captured_idx on outbox (captured_at);
create table if not exists today_plates (
  entry_date text not null,
  plate_normalized text not null,
  primary key (entry_date, plate_normalized)
);
create table if not exists today_meta (
  entry_date text not null,
  user_id text not null,
  my_count integer not null default 0,
  fetched_at text not null,
  primary key (entry_date, user_id)
);
`;

export const CRASH_RESET_SQL = `update outbox set status = 'pending' where status = 'syncing';`;

export const PURGE_TERMINAL_SQL = `delete from outbox where status in ('synced', 'rejected_duplicate') and created_at < ?;`;

/** Days of local plate-cache/history to keep, counted in Jakarta dates. */
export const CACHE_RETENTION_DAYS = 7;

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function purgeCutoffIso(now = Date.now()): string {
  return new Date(now - SEVEN_DAYS_MS).toISOString();
}
