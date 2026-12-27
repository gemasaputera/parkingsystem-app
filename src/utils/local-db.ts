import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import {
  CRASH_RESET_SQL,
  LEGACY_DB_RESET_SQL,
  LOCAL_DB_SCHEMA,
  LOCAL_DB_VERSION,
  PURGE_TERMINAL_SQL,
  purgeCutoffIso,
} from './local-db-schema';

let database: Promise<SQLiteDatabase> | null = null;

async function open(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync('parkirin.db');
  await db.execAsync('PRAGMA journal_mode = WAL;');

  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (Number(version?.user_version ?? 0) < LOCAL_DB_VERSION) {
    // v1 stored no account owner; reset rather than risk cross-account attribution.
    await db.execAsync(LEGACY_DB_RESET_SQL);
  }

  await db.execAsync(LOCAL_DB_SCHEMA);
  await db.execAsync(`PRAGMA user_version = ${LOCAL_DB_VERSION};`);

  // A process death can leave rows stuck mid-flight; retry them on next open.
  await db.runAsync(CRASH_RESET_SQL);
  await db.runAsync(PURGE_TERMINAL_SQL, purgeCutoffIso());
  return db;
}

/** Lazily open and prepare the local database. The promise is reused for the app lifetime. */
export function getDatabase(): Promise<SQLiteDatabase> {
  if (!database) {
    // Do not cache a rejected open: a transient failure should be retryable.
    database = open().catch((error) => {
      database = null;
      throw error;
    });
  }
  return database;
}
