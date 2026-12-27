import { DefaultTheme, Slot, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';

import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import {
  Raleway_400Regular,
  Raleway_500Medium,
  Raleway_600SemiBold,
  Raleway_700Bold,
} from '@expo-google-fonts/raleway';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { useSyncEngine } from '@/hooks/use-sync-engine';
import { supabase, type Profile } from '@/utils/supabase';
import { syncOutbox } from '@/utils/sync';
import { resetTodayCount } from '@/utils/today-count';

SplashScreen.preventAutoHideAsync();

type SessionState =
  | { kind: 'loading' }
  | { kind: 'anon' }
  | { kind: 'deactivated' }
  | { kind: 'gate' }
  | { kind: 'app'; role: 'admin' | 'penjaga' };

export default function RootLayout() {
  // The Figma design is light-only for this slice; dark mode is a non-goal.

  const [fontsLoaded] = useFonts({
    // Both families are loaded so either theme constant can be used freely.
    Raleway_400Regular,
    Raleway_500Medium,
    Raleway_600SemiBold,
    Raleway_700Bold,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const [state, setState] = useState<SessionState>({ kind: 'loading' });
  const router = useRouter();
  useSyncEngine();

  const loadProfile = useCallback(async (userId: string) => {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single<Profile>();

    if (error || !profile) {
      await supabase.auth.signOut();
      setState({ kind: 'anon' });
      return;
    }
    if (!profile.active) {
      // Deactivated accounts cannot log in or sync (AUTH-5).
      await supabase.auth.signOut();
      setState({ kind: 'deactivated' });
      return;
    }
    if (profile.must_change_password) {
      setState({ kind: 'gate' });
      return;
    }
    setState({ kind: 'app', role: profile.role });
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        loadProfile(session.user.id);
      } else {
        setState({ kind: 'anon' });
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        resetTodayCount();
        setState({ kind: 'anon' });
      } else if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        resetTodayCount();
        // Defer the Supabase query out of the auth callback (avoid deadlocks).
        setTimeout(() => {
          void loadProfile(session.user.id);
        }, 0);
      }
    });

    return () => subscription.subscription.unsubscribe();
  }, [loadProfile]);

  // Start draining as soon as a valid app session is available.
  useEffect(() => {
    if (state.kind === 'app') void syncOutbox();
  }, [state.kind]);

  // Role-based routing (AUTH-4). Redirect only when the current path
  // differs to avoid loops.
  const bypassGate = process.env.EXPO_PUBLIC_BYPASS_AUTH === '1';
  useEffect(() => {
    if (bypassGate) return;
    if (state.kind === 'loading' || !fontsLoaded) return;
    const target = targetFor(state);
    if (!target) return;
    router.replace(target as never);
  }, [state, fontsLoaded, router, bypassGate]);

  if (!fontsLoaded) {
    // Block rendering until Poppins is loaded so no fallback-font flash.
    // (The native splash is still covering the screen at this point.)
    return null;
  }
  // Keep the navigation tree mounted while the session probe runs —
  // mounting/unmounting it here makes expo-router emit unhandled
  // ROUTE_NAMES_CHANGED actions on native. The splash overlay covers
  // the interim frame.

  return (
    <ThemeProvider value={DefaultTheme}>
      <AnimatedSplashOverlay />
      <Slot />
    </ThemeProvider>
  );
}

function targetFor(state: SessionState): string | null {
  switch (state.kind) {
    case 'anon':
      return '/login';
    case 'deactivated':
      return '/login?reason=deactivated';
    case 'gate':
      return '/change-password';
    case 'app':
      return state.role === 'admin' ? '/admin/home' : '/penjaga/home';
    default:
      return null;
  }
}
