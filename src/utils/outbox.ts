import { jakartaDateKey } from './jakarta-date';
import { getDatabase } from './local-db';
import * as core from './local-db-core';
import type { OutboxEntry } from './local-db-core';
import type { PlateSource } from './plate';
import { supabase } from './supabase';

export type { OutboxEntry };
export type { OutboxStatus } from './local-db-schema';

export async function addOutboxEntry(input: {
  plate: string;
  source: PlateSource;
  capturedAt: string;
}): Promise<OutboxEntry> {
  const db = await getDatabase();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user.id;
  if (!userId) throw new Error('Sesi berakhir. Silakan masuk lagi.');

  return core.addOutboxEntry(db, {
    userId,
    plate: input.plate,
    source: input.source,
    capturedAt: input.capturedAt,
  });
}

export async function listOutbox(): Promise<OutboxEntry[]> {
  return core.listOutbox(await getDatabase());
}

export async function listOutboxForToday(today = jakartaDateKey()): Promise<OutboxEntry[]> {
  return core.listOutboxForToday(await getDatabase(), today);
}

/** Pending/syncing/failed rows for the signed-in account, captured today. */
export async function countUnconfirmedForToday(
  userId: string,
  today = jakartaDateKey(),
): Promise<number> {
  return core.countUnconfirmedForToday(await getDatabase(), userId, today);
}

export async function pendingForSync(userId: string, limit = 50): Promise<OutboxEntry[]> {
  return core.pendingForSync(await getDatabase(), userId, limit);
}

export async function markSyncing(id: string): Promise<void> {
  return core.markSyncing(await getDatabase(), id);
}

export async function markSynced(id: string): Promise<void> {
  return core.markSynced(await getDatabase(), id);
}

export async function markRejectedDuplicate(id: string, error: string): Promise<void> {
  return core.markRejectedDuplicate(await getDatabase(), id, error);
}

export async function markPending(id: string, error: string): Promise<void> {
  return core.markPending(await getDatabase(), id, error);
}

export async function markFailed(id: string, error: string): Promise<void> {
  return core.markFailed(await getDatabase(), id, error);
}

export async function acknowledgeRejection(id: string): Promise<void> {
  return core.acknowledgeRejection(await getDatabase(), id);
}

export async function unacknowledgedRejections(userId: string): Promise<OutboxEntry[]> {
  return core.unacknowledgedRejections(await getDatabase(), userId);
}

export async function resetSyncingToPending(): Promise<void> {
  return core.resetSyncingToPending(await getDatabase());
}

/**
 * Duplicate pre-check stays cross-account: the global plate cache plus every
 * account's local unconfirmed rows for today.
 */
export async function isPlateKnownToday(
  plate: string,
  today = jakartaDateKey(),
): Promise<boolean> {
  return core.isPlateKnownToday(await getDatabase(), plate, today);
}
