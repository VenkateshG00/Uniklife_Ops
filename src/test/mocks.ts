import { vi } from 'vitest'
import type { Profile } from '../types'

/**
 * Central test doubles.
 *
 * Import this module BEFORE anything that pulls in `src/lib/supabase`, because
 * that module throws at import time when the env vars are absent. Tests must
 * never depend on a real `.env`.
 */

export const TEST_ORG_ID = '00000000-0000-4000-8000-000000000001'
export const TEST_USER_ID = '00000000-0000-4000-8000-000000000002'

export const testProfile: Profile = {
  id: TEST_USER_ID,
  email: 'tester@example.com',
  full_name: 'Test User',
  role: 'super_admin',
  organization_id: TEST_ORG_ID,
  is_active: true,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
}

/* ------------------------------------------------------------------ */
/* Supabase                                                            */
/* ------------------------------------------------------------------ */

type Row = Record<string, unknown>

/** Seeded per-table rows. Any table not seeded resolves to an empty list. */
const tableRows = new Map<string, Row[]>()

/** Seed what a table returns for the remainder of the test. */
export function mockSupabaseResponse(table: string, rows: Row[]) {
  tableRows.set(table, rows)
}

export function resetSupabaseMock() {
  tableRows.clear()
}

/**
 * A chainable PostgREST builder stub.
 *
 * Every filter/modifier returns `this`, so any call order the services use
 * works without the mock having to know about it. The chain is thenable, so
 * `await supabase.from(t).select()` resolves even with no terminal method,
 * which is how most list queries in this codebase are written.
 */
function makeBuilder(table: string) {
  const rowsFor = () => structuredClone(tableRows.get(table) ?? [])

  const result = (rows: Row[] | Row | null) => ({ data: rows, error: null, count: Array.isArray(rows) ? rows.length : null })

  const builder: Record<string, unknown> = {
    // Terminal-ish: resolves to a single row or null rather than a list.
    single: () => Promise.resolve(result(rowsFor()[0] ?? null)),
    maybeSingle: () => Promise.resolve(result(rowsFor()[0] ?? null)),
    // Makes the builder awaitable at any point in the chain.
    then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
      Promise.resolve(result(rowsFor())).then(resolve, reject),
    catch: (reject: (e: unknown) => unknown) => Promise.resolve(result(rowsFor())).catch(reject),
    finally: (cb: () => void) => Promise.resolve(result(rowsFor())).finally(cb),
  }

  // Every chainable method returns the same builder.
  const chainable = [
    'select', 'insert', 'update', 'upsert', 'delete',
    'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike',
    'is', 'in', 'contains', 'containedBy', 'not', 'or', 'filter', 'match',
    'order', 'limit', 'range', 'returns', 'abortSignal', 'overrideTypes',
  ]
  for (const m of chainable) builder[m] = vi.fn(() => builder)

  return builder
}

export const supabaseMock = {
  from: vi.fn((table: string) => makeBuilder(table)),
  rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
  auth: {
    getSession: vi.fn(() => Promise.resolve({ data: { session: null }, error: null })),
    getUser: vi.fn(() => Promise.resolve({ data: { user: null }, error: null })),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    signInWithPassword: vi.fn(() => Promise.resolve({ data: {}, error: null })),
    signOut: vi.fn(() => Promise.resolve({ error: null })),
  },
  storage: {
    from: vi.fn(() => ({
      upload: vi.fn(() => Promise.resolve({ data: { path: 'x' }, error: null })),
      remove: vi.fn(() => Promise.resolve({ data: null, error: null })),
      getPublicUrl: vi.fn(() => ({ data: { publicUrl: 'https://example.test/x' } })),
      createSignedUrl: vi.fn(() => Promise.resolve({ data: { signedUrl: 'https://example.test/s' }, error: null })),
      createSignedUrls: vi.fn(() => Promise.resolve({ data: [], error: null })),
    })),
  },
  channel: vi.fn(() => {
    const ch: Record<string, unknown> = {}
    ch.on = vi.fn(() => ch)
    ch.subscribe = vi.fn(() => ch)
    ch.unsubscribe = vi.fn(() => Promise.resolve('ok'))
    return ch
  }),
  removeChannel: vi.fn(),
  functions: { invoke: vi.fn(() => Promise.resolve({ data: null, error: null })) },
}

/* ------------------------------------------------------------------ */
/* Auth store                                                          */
/* ------------------------------------------------------------------ */

/**
 * The shape `useAuthStore(selector)` is called with across the app. Screens
 * bail out early without an `organization_id`, so a signed-in profile is the
 * default for every test.
 */
export const authState = {
  session: { user: { id: TEST_USER_ID } },
  user: { id: TEST_USER_ID },
  profile: testProfile,
  loading: false,
  initialized: true,
  setSession: vi.fn(),
  setProfile: vi.fn(),
  setLoading: vi.fn(),
  setInitialized: vi.fn(),
  signOut: vi.fn(),
  isAuthenticated: () => true,
  hasRole: () => true,
  canManageEvents: () => true,
  canEditChecklist: () => true,
  canApproveShortages: () => true,
  isOfficeStaff: () => false,
  isOnsiteStaff: () => false,
}

/** Mirrors zustand's selector API: `useAuthStore(s => s.profile)`. */
export function authStoreMock<T>(selector?: (s: typeof authState) => T) {
  return selector ? selector(authState) : authState
}
authStoreMock.getState = () => authState
authStoreMock.setState = vi.fn()
