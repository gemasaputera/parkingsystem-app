import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database.types'

export const supabase = createClient<Database>(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_KEY!,
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  })

export type Profile = Database['public']['Tables']['profiles']['Row']

/** The login email domain for accounts created via admin-create-user
 *  (mirrors `syntheticEmail` in the edge function's _shared/admin.ts).
 *  Profiles store no email column — it is derived from the username. */
export const SYNTHETIC_EMAIL_DOMAIN = '@parkir.local';

export function syntheticEmail(username: string): string {
  return `${username.trim().toLowerCase()}${SYNTHETIC_EMAIL_DOMAIN}`;
}
