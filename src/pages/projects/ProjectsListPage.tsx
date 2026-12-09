import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus, FolderKanban, Users, ListChecks, CalendarRange } from 'lucide-react'

import { Header } from '../../components/layout/Header'
import { cn } from '../../lib/utils'
import { useProjects } from '../../hooks/useProjects'
import { CreateProjectModal } from '../../components/projects/CreateProjectModal'
import { initialsOf } from '../../components/projects/types'

type StatusFilter = 'active' | 'archived' | 'all'

const CARD = 'bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700'

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
  { value: 'all', label: 'All' },
]

interface ProjectRow {
  id: string
  name: string
  code: string
  description: string | null
  color: string
  archived_at: string | null
  members?: { profile?: { full_name: string } | null }[] | null
  member_count?: number | null
  task_count?: number | null
  event?: {
    id: string
    title: string
    event_operation_plans?: { id: string }[] | null
  } | null
}

export function ProjectsListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<StatusFilter>('active')
  const [createOpen, setCreateOpen] = useState(false)

  const { data: raw = [], isLoading } = useProjects({ includeArchived: true })
  const projects = raw as unknown as ProjectRow[]

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return projects.filter(p => {
      const archived = !!p.archived_at
      if (filter === 'active' && archived) return false
      if (filter === 'archived' && !archived) return false
      if (q && !p.name.toLowerCase().includes(q) && !p.code.toLowerCase().includes(q)) return false
      return true
    })
  }, [projects, search, filter])

  return (
    <>
      <Header title="Projects" />

      <main className="p-4 md:p-6 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Workspace
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              Projects
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Work with its own team, workflow and conversation — separate from event operations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" /> New project
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search projects…"
              className="input pl-9"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-700">
            {FILTERS.map(f => (
              <button
                key={f.value}
                type="button"
                onClick={() => setFilter(f.value)}
                className={cn(
                  'rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors',
                  filter === f.value
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="py-24 text-center text-sm text-slate-400 dark:text-slate-500">Loading projects…</div>
        ) : visible.length === 0 ? (
          <div className={cn(CARD, 'py-20 text-center px-6')}>
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center">
              <FolderKanban className="w-7 h-7 text-brand-600 dark:text-brand-400" />
            </div>
            <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {projects.length === 0 ? 'No projects yet' : 'Nothing matches those filters'}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              {projects.length === 0
                ? 'Create a project to group work under its own team, workflow and channel.'
                : 'Try a different search or status filter.'}
            </p>
            {projects.length === 0 && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 mt-5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
              >
                <Plus className="w-4 h-4" /> New project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {visible.map(p => {
              const archived = !!p.archived_at
              const members = p.members ?? []
              const memberCount = p.member_count ?? members.length

              const open = () => navigate(`/tasks/projects/${p.id}`)
              // The control centre is keyed by operation plan, not event, so
              // fall back to the events list when an event has no plan yet.
              const planId = p.event?.event_operation_plans?.[0]?.id
              const eventHref = planId ? `/operations/${planId}` : '/events'

              return (
                // A div, not a button: the event link below has to nest inside.
                <div
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  onClick={open}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() }
                  }}
                  className={cn(
                    'text-left rounded-xl border border-slate-200 bg-white p-4 min-w-0 transition-all cursor-pointer',
                    'hover:border-brand-300 hover:-translate-y-0.5 hover:shadow-sm',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                    'dark:bg-slate-800 dark:border-slate-700 dark:hover:border-brand-700',
                    archived && 'opacity-70',
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate flex-1">
                      {p.name}
                    </span>
                    <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                      {p.code}
                    </span>
                  </div>

                  {p.event && (
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); navigate(eventHref) }}
                      className="mt-1.5 flex items-center gap-1 text-xs text-slate-400 hover:text-brand-600 dark:text-slate-500 dark:hover:text-brand-400 transition-colors min-w-0 max-w-full"
                    >
                      <CalendarRange className="w-3 h-3 shrink-0" />
                      <span className="truncate">Part of {p.event.title}</span>
                    </button>
                  )}

                  {p.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                      {p.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 mt-3 text-xs text-slate-400 dark:text-slate-500">
                    {members.length > 0 ? (
                      <span className="flex items-center -space-x-1.5">
                        {members.slice(0, 4).map((m, i) => (
                          <span
                            key={i}
                            title={m.profile?.full_name ?? ''}
                            className="w-5 h-5 rounded-full bg-brand-600 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-800"
                          >
                            {initialsOf(m.profile?.full_name ?? '?')}
                          </span>
                        ))}
                        {memberCount > 4 && (
                          <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 text-[9px] font-bold flex items-center justify-center ring-2 ring-white dark:bg-slate-600 dark:text-slate-200 dark:ring-slate-800">
                            +{memberCount - 4}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" /> {memberCount}
                      </span>
                    )}

                    {p.task_count !== null && p.task_count !== undefined && (
                      <span className="flex items-center gap-1">
                        <ListChecks className="w-3 h-3" /> {p.task_count}
                      </span>
                    )}

                    {archived && (
                      <span className="ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                        Archived
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      <CreateProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  )
}
