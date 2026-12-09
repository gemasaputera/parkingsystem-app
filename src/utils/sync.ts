import { Platform } from 'react-native';

import { jakartaDateFromIso } from './jakarta-date';
import {
  markFailed,
  markPending,
  markRejectedDuplicate,
  markSynced,
  markSyncing,
  pendingForSync,
  resetSyncingToPending,
  type OutboxEntry,
} from './outbox';
import { addPlateToTodayCache } from './today-cache';
import { refreshTodayCount } from './today-count';
import { supabase } from './supabase';

let running: Promise<void> | null = null;
const syncListeners = new Set<() => void>();

export function subscribeSync(listener: () => void): () => void {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

function emitSync(): void {
  for (const listener of syncListeners) listener();
}

let backoffUntil = 0;
let lastDrainUserId: string | null = null;

const MAX_BACKOFF_MS = 60_000;

async function currentSessionUserId(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.user.id ?? null;
}

async function sessionMatches(userId: string): Promise<boolean> {
  return (await currentSessionUserId()) === userId;
}

function isAuthError(error: { code?: string; message: string }): boolean {
  const message = error.message.toLowerCase();
  return (
    error.code === '42501' ||
    error.code === 'PGRST301' ||
    message.includes('insufficient_privilege') ||
    message.includes('jwt') ||
    message.includes('permission denied') ||
    message.includes('not authorized')
  );
}

function isPermanentError(error: { code?: string; message: string }): boolean {
  return (
    error.code === '400' ||
    error.code === '422' ||
    error.code === '22P02' ||
    error.code === 'PGRST102' ||
    error.code === 'P0001'
  );
}

function backoffFor(entry: OutboxEntry): void {
  const wait = Math.min(2 ** (entry.attempts + 1) * 2_000, MAX_BACKOFF_MS);
  backoffUntil = Date.now() + wait;
}

async function drain(): Promise<void> {
  const userId = await currentSessionUserId();
  if (!userId) return;

  // A backoff from the previous account should not delay the new account.
  if (lastDrainUserId && lastDrainUserId !== userId) backoffUntil = 0;
  lastDrainUserId = userId;

  await resetSyncingToPending();
  const entries = await pendingForSync(userId);
  for (const entry of entries) {
    if (!(await sessionMatches(entry.userId))) {
      // Never submit one account's entry under another account's session.
      await markPending(entry.id, 'Akun berubah saat sinkronisasi.');
      break;
    }
    await markSyncing(entry.id);
    if (!(await sessionMatches(entry.userId))) {
      await markPending(entry.id, 'Akun berubah saat sinkronisasi.');
      break;
    }

    const { data, error } = await supabase.rpc('submit_entry', {
      p_id: entry.id,
      p_plate: entry.plate,
      p_plate_source: entry.plateSource,
      p_captured_at: entry.capturedAt,
    });

    if (error) {
      const problem = { code: error.code, message: error.message };
      if (isAuthError(problem)) {
        // Deactivated/unauthorized: keep the row pending so it can sync again
        // after the account is reactivated, and stop draining for now.
        await markPending(entry.id, error.message);
        backoffUntil = Date.now() + MAX_BACKOFF_MS;
        break;
      }
      if (isPermanentError(problem)) {
        await markFailed(entry.id, error.message);
        continue;
      }
      await markPending(entry.id, error.message);
      backoffFor(entry);
      break;
    }

    if (data === 'created' || data === 'already_synced') {
      await markSynced(entry.id);
      backoffUntil = 0;
      continue;
    }

    if (data === 'duplicate') {
      await markRejectedDuplicate(entry.id, 'duplicate');
      // The plate belongs to the entry's own Jakarta date, never "now".
      await addPlateToTodayCache(entry.plateNormalized, jakartaDateFromIso(entry.capturedAt));
      backoffUntil = 0;
      continue;
    }

    await markPending(entry.id, `Unexpected submit_entry result: ${String(data)}`);
    backoffFor(entry);
    break;
  }
}

/**
 * Single-flight outbox drain per account. Safe to call from any trigger; the
 * same account shares the running promise, a different account starts fresh,
 * and the worker is skipped while backing off.
 */
export function syncOutbox(): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  if (running) return running;
  if (Date.now() < backoffUntil) return Promise.resolve();

  running = drain()
    .catch(() => undefined)
    .finally(() => {
      running = null;
      emitSync();
      void refreshTodayCount();
    });

  return running;
}
