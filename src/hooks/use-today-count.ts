import { useSyncExternalStore } from 'react';

import { getTodayCountSnapshot, subscribeTodayCount } from '@/utils/today-count';

/** Shared optimistic daily count: server count + unconfirmed local entries. */
export function useTodayCount() {
  return useSyncExternalStore(
    subscribeTodayCount,
    getTodayCountSnapshot,
    getTodayCountSnapshot,
  );
}
