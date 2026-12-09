import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment variables.')
}

// Talk to Supabase through a same-origin proxy — the Vite dev proxy locally
// (see vite.config.ts) and a Cloudflare Pages Function in production
// (functions/sb/[[path]].ts) — so the request is always same-origin.
// Embedded browsers such as VS Code's Simple Browser sandbox pages and block
// the direct cross-origin call to *.supabase.co ("Failed to fetch").
const effectiveUrl = typeof window !== 'undefined' ? `${window.location.origin}/sb` : supabaseUrl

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
