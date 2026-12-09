import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment variables.')
}

// In dev, talk to Supabase through the Vite proxy (see vite.config.ts) so the
// request is same-origin. Embedded browsers such as VS Code's Simple Browser
// block the direct cross-origin call to *.supabase.co ("Failed to fetch").
// Production builds always hit Supabase directly.
const effectiveUrl =
  import.meta.env.DEV && typeof window !== 'undefined'
    ? `${window.location.origin}/sb`
    : supabaseUrl

export const supabase = createClient<Database>(effectiveUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storageKey: 'uniklife-ops-sb-session',
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
})

export default supabase
