import { supabase } from '../lib/supabase'

export type SearchEntityType = 'event' | 'task' | 'project' | 'staff' | 'vendor'

export interface SearchResult {
  id: string
  type: SearchEntityType
  title: string
  subtitle?: string
  path: string
  icon?: string
}

const MIN_QUERY_LENGTH = 2
const PER_TYPE_LIMIT = 5

function likePattern(query: string) {
  // Escape %, _ and \ so user input can't alter the ilike pattern shape.
  const escaped = query.replace(/[\\%_]/g, (c) => `\\${c}`)
  return `%${escaped}%`
}

async function searchEvents(orgId: string, pattern: string): Promise<SearchResult[]> {
  const { data, error } = await supabase
    .from('events')
    .select('id, title, venue_name')
    .eq('organization_id', orgId)
    .or(`title.ilike.${pattern},venue_name.ilike.${pattern}`)
    .limit(PER_TYPE_LIMIT)
  if (error) throw error
  return (data ?? []).map((e) => ({
    id: e.id,
    type: 'event' as const,
    title: e.title,
    subtitle: e.venue_name ?? undefined,
    path: '/events',
    icon: 'Ticket',
  }))
}

async function searchTasks(orgId: string, pattern: string): Promise<SearchResult[]> {
  const { data, error } = await supabase
    .from('event_tasks')
    .select('id, title, project_id, status')
    .eq('organization_id', orgId)
    .is('deleted_at', null)
    .ilike('title', pattern)
    .limit(PER_TYPE_LIMIT)
  if (error) throw error
  return (data ?? []).map((t) => ({
    id: t.id,
    type: 'task' as const,
    title: t.title,
    subtitle: t.status ?? undefined,
    path: t.project_id ? `/tasks/projects/${t.project_id}` : '/tasks',
    icon: 'CheckSquare',
  }))
}

async function searchProjects(orgId: string, pattern: string): Promise<SearchResult[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('id, name, code')
    .eq('organization_id', orgId)
    .or(`name.ilike.${pattern},code.ilike.${pattern}`)
    .limit(PER_TYPE_LIMIT)
  if (error) throw error
  return (data ?? []).map((p) => ({
    id: p.id,
    type: 'project' as const,
    title: p.name,
    subtitle: p.code ?? undefined,
    path: `/tasks/projects/${p.id}`,
    icon: 'FolderKanban',
  }))
}

async function searchStaff(orgId: string, pattern: string): Promise<SearchResult[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, job_title, is_active')
    .eq('organization_id', orgId)
    .eq('is_active', true)
    .or(`full_name.ilike.${pattern},email.ilike.${pattern},job_title.ilike.${pattern}`)
    .limit(PER_TYPE_LIMIT)
  if (error) throw error
  return (data ?? []).map((p) => ({
    id: p.id,
    type: 'staff' as const,
    title: p.full_name,
    subtitle: p.job_title ?? p.email ?? undefined,
    path: '/staff',
    icon: 'User',
  }))
}

async function searchVendors(orgId: string, pattern: string): Promise<SearchResult[]> {
  const { data, error } = await supabase
    .from('vendors')
    .select('id, name, phone, category')
    .eq('organization_id', orgId)
    .or(`name.ilike.${pattern},phone.ilike.${pattern},category.ilike.${pattern}`)
    .limit(PER_TYPE_LIMIT)
  if (error) throw error
  return (data ?? []).map((v) => ({
    id: v.id,
    type: 'vendor' as const,
    title: v.name,
    subtitle: v.category ?? v.phone ?? undefined,
    path: '/vendors',
    icon: 'Store',
  }))
}

export const searchService = {
  async search(organizationId: string, query: string, _limit?: number): Promise<SearchResult[]> {
    const trimmed = query.trim()
    if (trimmed.length < MIN_QUERY_LENGTH) return []

    const pattern = likePattern(trimmed)

    // Each query is caught individually so one broken table/column never
    // blocks the other four — a schema drift should degrade, not 500.
    const settled = await Promise.allSettled([
      searchEvents(organizationId, pattern),
      searchTasks(organizationId, pattern),
      searchProjects(organizationId, pattern),
      searchStaff(organizationId, pattern),
      searchVendors(organizationId, pattern),
    ])

    const labels = ['events', 'tasks', 'projects', 'staff', 'vendors']
    const results: SearchResult[] = []
    settled.forEach((r, i) => {
      if (r.status === 'fulfilled') {
        results.push(...r.value)
      } else {
        // eslint-disable-next-line no-console
        console.warn(`[search] ${labels[i]} query failed:`, r.reason)
      }
    })
    return results
  },
}
