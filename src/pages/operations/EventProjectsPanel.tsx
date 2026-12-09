import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderKanban, Plus, Users, ListChecks, Loader2 } from 'lucide-react'

import { cn } from '../../lib/utils'
import { useEventProjects } from '../../hooks/useProjects'
import { CreateProjectModal } from '../../components/projects/CreateProjectModal'
import { initialsOf } from '../../components/projects/types'
import type { ProjectWithProgress } from '../../services/projects'

interface EventProjectsPanelProps {
  eventId: string
  eventTitle: string
  canCreate?: boolean
}

/**
 * Structured work attached to an event. Renders its own header because the
 * count and the create action both depend on the loaded data; the card shell
 * comes from the control centre, matching every sibling panel.
 */
export function EventProjectsPanel({ eventId, eventTitle, canCreate = true }: EventProjectsPanelProps) {
  const navigate = useNavigate()
  const [createOpen, setCreateOpen] = useState(false)
  const { data: projects = [], isLoading } = useEventProjects(eventId)

  const newButton = canCreate && (
    <button
      type="button"
      onClick={() => setCreateOpen(true)}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors shrink-0"
    >
      <Plus className="w-3.5 h-3.5" /> New project
    </button>
  )

  return (
    <>
      <div className="section-header mb-1">
        <h2 className="section-title flex items-center gap-2">
          <FolderKanban className="w-4 h-4 text-brand-500" /> Projects
          {projects.length > 0 && (
            <span className="text-sm font-semibold text-slate-400 dark:text-slate-500">
              {projects.length}
            </span>
          )}
        </h2>
        {newButton}
      </div>

      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
        Structured work attached to this event.
      </p>

      {isLoading ? (
        <div className="flex items-center gap-2 py-4 text-sm text-slate-400 dark:text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading projects…
        </div>
      ) : projects.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500">
          No projects attached yet. Attach one to track multi-step work like sponsor
          onboarding or venue procurement.
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {(projects as ProjectWithProgress[]).map(p => {
            const pct = p.step_total > 0 ? Math.round((p.step_done / p.step_total) * 100) : 0

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate(`/tasks/projects/${p.id}`)}
                className={cn(
                  'text-left rounded-xl border border-slate-200 bg-white p-4 min-w-0 transition-all',
                  'hover:border-brand-300 hover:shadow-sm',
                  'dark:bg-slate-800 dark:border-slate-700 dark:hover:border-brand-700',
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

                {p.step_total > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 mb-1">
                      <span>{p.step_done} of {p.step_total} steps done</span>
                      <span className="tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 mt-3 text-xs text-slate-400 dark:text-slate-500">
                  {p.members.length > 0 ? (
                    <>
                      {/* Avatars need room; below sm they collapse to a count. */}
                      <span className="hidden sm:flex items-center -space-x-1.5">
                        {p.members.slice(0, 4).map((m, i) => (
                          <span
                            key={i}
                            title={m.profile?.full_name ?? ''}
                            className="w-5 h-5 rounded-full bg-brand-600 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-800"
                          >
                            {initialsOf(m.profile?.full_name ?? '?')}
                          </span>
                        ))}
                        {p.member_count > 4 && (
                          <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 text-[9px] font-bold flex items-center justify-center ring-2 ring-white dark:bg-slate-600 dark:text-slate-200 dark:ring-slate-800">
                            +{p.member_count - 4}
                          </span>
                        )}
                      </span>
                      <span className="flex sm:hidden items-center gap-1">
                        <Users className="w-3 h-3" /> {p.member_count}
                      </span>
                    </>
                  ) : (
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> {p.member_count}
                    </span>
                  )}

                  <span className="flex items-center gap-1">
                    <ListChecks className="w-3 h-3" /> {p.task_open}/{p.task_total} tasks
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        eventId={eventId}
        eventTitle={eventTitle}
      />
    </>
  )
}
