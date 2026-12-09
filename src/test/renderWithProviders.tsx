import type { ReactElement, ReactNode } from 'react'
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

export interface RenderOptions {
  /** Initial URL. Use with `path` when the component reads route params. */
  route?: string
  /** Route pattern to mount the component under, e.g. '/tasks/projects/:projectId'. */
  path?: string
  queryClient?: QueryClient
}

/**
 * A client tuned for tests: no retries (a failed query should fail the test
 * immediately, not after backoff) and no refetching, so results are stable.
 */
export function makeTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
        staleTime: Infinity,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
      mutations: { retry: false },
    },
  })
}

/**
 * Renders with the providers the app supplies.
 *
 * Deliberately WITHOUT `ErrorBoundary`: App wraps the tree in one, but a
 * boundary here would swallow render errors and let a crashing screen pass as
 * a green test. These smoke tests exist precisely to surface those.
 */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', path, queryClient = makeTestQueryClient() }: RenderOptions = {},
) {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        {path
          ? <Routes><Route path={path} element={children} /></Routes>
          : children}
      </MemoryRouter>
    </QueryClientProvider>
  )

  return { ...render(ui, { wrapper: Wrapper }), queryClient }
}
