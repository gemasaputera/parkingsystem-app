import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';

import { syncOutbox } from '@/utils/sync';

/** Foreground sync: app start, foreground, connectivity restoration, and a timer. */
export function useSyncEngine(): void {
  useEffect(() => {
    if (Platform.OS === 'web') return;

    void syncOutbox();

    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') void syncOutbox();
    });

    const network = NetInfo.addEventListener((state) => {
      if (state.isConnected) void syncOutbox();
    });

    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void syncOutbox();
    }, 30_000);

    return () => {
      appState.remove();
      network();
      clearInterval(timer);
    };
  }, []);
}
