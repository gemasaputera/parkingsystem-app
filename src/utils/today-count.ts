import { AppState, Platform, type NativeEventSubscription } from 'react-native';

import { jakartaDateKey } from './jakarta-date';
import { countUnconfirmedForToday } from './outbox';
import { supabase } from './supabase';
import { readCachedToday, refreshTodayCache } from './today-cache';

export type TodayCountSnapshot = {
  date: string;
  userId: string | null;
  mine: number;
  pending: number;
  loading: boolean;
  error: string | null;
};

let state: TodayCountSnapshot = {
  date: jakartaDateKey(),
  userId: null,
  mine: 0,
  pending: 0,
  loading: true,
  error: null,
};

const listeners = new Set<() => void>();
const inFlightByUser = new Map<string, Promise<void>>();
let subscribers = 0;
let timer: ReturnType<typeof setInterval> | null = null;
let appStateSubscription: NativeEventSubscription | null = null;

function emit(): void {
  for (const listener of listeners) listener();
}

async function currentUserId(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.user.id ?? null;
}

export function subscribeTodayCount(listener: () => void): () => void {
  listeners.add(listener);
  subscribers += 1;
  if (subscribers === 1) start();
  return () => {
    listeners.delete(listener);
    subscribers -= 1;
    if (subscribers === 0) stop();
  };
}

export function getTodayCountSnapshot(): TodayCountSnapshot {
  return state;
}

/** Clear the scoped view immediately on sign-out/sign-in. */
export function resetTodayCount(): void {
  state = {
    date: jakartaDateKey(),
    userId: null,
    mine: 0,
    pending: 0,
    loading: true,
    error: null,
  };
  emit();
}

export async function refreshTodayCount(): Promise<void> {
  const userId = await currentUserId();
  if (!userId) {
    resetTodayCount();
    return;
  }

  // Same account: share the running refresh. A different account starts fresh
  // immediately instead of waiting behind the previous account's request.
  const existing = inFlightByUser.get(userId);
  if (existing) return existing;

  const task = (async () => {
    const today = jakartaDateKey();
    if (state.userId !== userId || state.date !== today) {
      state = { date: today, userId, mine: 0, pending: 0, loading: true, error: null };
      emit();
    }

    if (Platform.OS === 'web') {
      let mine = 0;
      let error: string | null = null;
      try {
        const { count, error: countError } = await supabase
          .from('entries')
          .select('id', { count: 'exact', head: true })
          .eq('entry_date', today)
          .eq('created_by', userId)
          .eq('voided', false);
        if (countError) throw countError;
        mine = count ?? 0;
      } catch (cause) {
        error = cause instanceof Error ? cause.message : 'Gagal memuat hitungan.';
      }
      if ((await currentUserId()) !== userId) return;
      state = { date: today, userId, mine, pending: 0, loading: false, error };
      emit();
      return;
    }

    // Phase 1: offline-safe. Show this account's cached count and its pending
    // entries immediately, without waiting for the network.
    let mine = 0;
    let pending = 0;
    try {
      const cached = await readCachedToday(userId, today);
      mine = cached.myCount;
    } catch {
      // No cache for this account/day yet.
    }
    try {
      pending = await countUnconfirmedForToday(userId, today);
    } catch {
      // Keep the last known pending count; the DB may not be open yet.
    }
    if ((await currentUserId()) !== userId) return;
    state = { date: today, userId, mine, pending, loading: false, error: null };
    emit();

    // Phase 2: refresh the server count and the global plate set.
    let error: string | null = null;
    try {
      const snapshot = await refreshTodayCache(userId);
      mine = snapshot.myCount;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Gagal memuat hitungan.';
    }
    if ((await currentUserId()) !== userId) return;
    state = { date: today, userId, mine, pending, loading: false, error };
    emit();
  })().finally(() => {
    inFlightByUser.delete(userId);
  });

  inFlightByUser.set(userId, task);
  return task;
}

function start(): void {
  void refreshTodayCount();
  timer = setInterval(() => {
    if (AppState.currentState === 'active') void refreshTodayCount();
  }, 45_000);
  appStateSubscription = AppState.addEventListener('change', (next) => {
    if (next === 'active') void refreshTodayCount();
  });
}

function stop(): void {
  if (timer) clearInterval(timer);
  timer = null;
  appStateSubscription?.remove();
  appStateSubscription = null;
}
