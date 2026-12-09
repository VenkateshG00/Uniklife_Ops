import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../stores/authStore'
import { searchService, type SearchResult } from '../services/search'

const DEBOUNCE_MS = 250
const RECENT_LIMIT = 5

export function useGlobalSearch(query: string) {
  const orgId = useAuthStore((s) => s.profile?.organization_id)
  const [debouncedQuery, setDebouncedQuery] = useState(query)

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query), DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [query])

  const trimmed = debouncedQuery.trim()

  const { data, isLoading, error } = useQuery({
    queryKey: ['global-search', orgId, trimmed],
    queryFn: () => searchService.search(orgId as string, trimmed),
    enabled: !!orgId && trimmed.length >= 2,
    staleTime: 15_000,
  })

  return {
    results: data ?? [],
    isLoading,
    error: error as Error | null,
  }
}

function recentKey(orgId?: string | null) {
  return `global-search-recent:${orgId ?? 'anon'}`
}

export function useRecentSearches() {
  const orgId = useAuthStore((s) => s.profile?.organization_id)
  const key = recentKey(orgId)

  const [recent, setRecent] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as string[]) : []
    } catch {
      return []
    }
  })

  const addRecent = useMemo(
    () => (value: string) => {
      const trimmed = value.trim()
      if (!trimmed) return
      setRecent((prev) => {
        const next = [trimmed, ...prev.filter((v) => v.toLowerCase() !== trimmed.toLowerCase())].slice(
          0,
          RECENT_LIMIT
        )
        try {
          localStorage.setItem(key, JSON.stringify(next))
        } catch {
          // localStorage unavailable (private mode / quota) — recents just won't persist
        }
        return next
      })
    },
    [key]
  )

  const clearRecent = useMemo(
    () => () => {
      setRecent([])
      try {
        localStorage.removeItem(key)
      } catch {
        // ignore
      }
    },
    [key]
  )

  return { recent, addRecent, clearRecent }
}

export type { SearchResult }
