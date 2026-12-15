// The /vitest entry both registers the matchers AND augments vitest's
// `Assertion` type. The bare '@testing-library/jest-dom' import only does the
// former, so `toBeInTheDocument` works at runtime but fails `tsc`.
import '@testing-library/jest-dom/vitest'
import { vi, afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import { supabaseMock, authStoreMock, resetSupabaseMock } from './test/mocks'

/**
 * Global module mocks.
 *
 * `src/lib/supabase.ts` throws at import time when VITE_SUPABASE_URL is
 * absent, so it must be replaced before any component imports it. Mocking it
 * here also guarantees no test can reach the network.
 *
 * Paths use the `@` alias so they resolve to the same module id regardless of
 * how a given file imports it (`../lib/supabase`, `../../lib/supabase`, …).
 */
vi.mock('@/lib/supabase', () => ({ supabase: supabaseMock, default: supabaseMock }))
vi.mock('@/stores/authStore', () => ({ useAuthStore: authStoreMock }))

/** jsdom implements neither, and several components observe their container. */
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

globalThis.IntersectionObserver ??= class {
  root = null
  rootMargin = ''
  thresholds = []
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return [] }
} as unknown as typeof IntersectionObserver

if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

/**
 * jsdom has no layout engine, so it never implements this. react-big-calendar
 * calls it from a document-level mousedown listener it attaches itself
 * (outside React's synthetic event system, so a handler's own
 * `stopPropagation` can't prevent it) on any click inside the month grid —
 * harmless in a real browser, but an uncaught TypeError here without a stub.
 */
document.elementFromPoint ??= () => null

// jsdom has no layout engine, so Recharts' ResponsiveContainer measures 0×0
// and renders nothing. Give it a size so charts actually mount.
Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, value: 800 })
Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, value: 600 })

afterEach(() => {
  cleanup()
  resetSupabaseMock()
  vi.clearAllMocks()
})
