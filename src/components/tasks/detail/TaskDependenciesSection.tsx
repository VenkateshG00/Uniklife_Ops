import { useState, useMemo } from 'react'
import { GitMerge, Plus, X, ArrowRight, ArrowLeft, Link2, Loader2 } from 'lucide-react'
import { useTaskDependencies, useAddTaskDependency, useRemoveTaskDependency } from '../../../hooks/useTaskDependencies'
import { useTasksByOrg } from '../../../hooks/useTasks'
import { cn } from '../../../lib/utils'
import { DetailSection } from './DetailSection'

const STATUS_DOT: Record<string, string> = {
  completed: 'bg-emerald-500',
  in_progress: 'bg-blue-500',
  review: 'bg-purple-500',
  blocked: 'bg-red-500',
  todo: 'bg-slate-400',
}

function statusDot(status: string) {
  return STATUS_DOT[status] ?? 'bg-slate-400'
}

interface Props {
  taskId: string
  onOpenTask?: (id: string) => void
}

export function TaskDependenciesSection({ taskId, onOpenTask }: Props) {
  const { data, isLoading } = useTaskDependencies(taskId)
  const addDep = useAddTaskDependency()
  const removeDep = useRemoveTaskDependency()

  const [adding, setAdding] = useState<'blocks' | 'blocked_by' | 'related' | null>(null)
  const [search, setSearch] = useState('')

  const { data: allTasks = [] } = useTasksByOrg()

  const existingIds = useMemo(() => {
    if (!data) return new Set<string>()
    const ids = new Set<string>()
    ids.add(taskId)
    for (const d of [...data.blocks, ...data.blockedBy, ...data.related]) {
      ids.add(d.task_id)
      ids.add(d.depends_on_id)
    }
    return ids
  }, [data, taskId])

  const candidates = useMemo(() => {
    if (!adding) return []
    const q = search.toLowerCase()
    return allTasks
      .filter((t: any) => !existingIds.has(t.id) && !t.parent_task_id)
      .filter((t: any) => !q || t.title?.toLowerCase().includes(q))
      .slice(0, 8)
  }, [allTasks, existingIds, search, adding])

  const totalCount = (data?.blocks.length ?? 0) + (data?.blockedBy.length ?? 0) + (data?.related.length ?? 0)

  const handleAdd = (targetId: string) => {
    if (!adding) return
    if (adding === 'blocks') {
      addDep.mutate({ task_id: taskId, depends_on_id: targetId, dependency_type: 'blocks' })
    } else if (adding === 'blocked_by') {
      addDep.mutate({ task_id: targetId, depends_on_id: taskId, dependency_type: 'blocks' })
    } else {
      addDep.mutate({ task_id: taskId, depends_on_id: targetId, dependency_type: 'related' })
    }
    setAdding(null)
    setSearch('')
  }

  const handleRemove = (depId: string, otherTaskId: string) => {
    removeDep.mutate({ id: depId, task_id: taskId, other_task_id: otherTaskId })
  }

  return (
    <DetailSection title="Dependencies" icon={GitMerge} count={totalCount} defaultOpen={totalCount > 0}>
      {isLoading && (
        <p className="text-xs text-slate-400 py-3 text-center">Loading…</p>
      )}

      {!isLoading && (
        <div className="space-y-3">
          {/* Blocks section */}
          {(data?.blocks.length ?? 0) > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                <ArrowRight className="w-3 h-3" /> Blocks
              </p>
              <div className="space-y-1">
                {data!.blocks.map(dep => (
                  <DepRow
                    key={dep.id}
                    title={dep.depends_on?.title ?? 'Unknown task'}
                    status={dep.depends_on?.status ?? 'todo'}
                    onOpen={onOpenTask ? () => onOpenTask(dep.depends_on_id) : undefined}
                    onRemove={() => handleRemove(dep.id, dep.depends_on_id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Blocked by section */}
          {(data?.blockedBy.length ?? 0) > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Blocked by
              </p>
              <div className="space-y-1">
                {data!.blockedBy.map(dep => (
                  <DepRow
                    key={dep.id}
                    title={dep.task?.title ?? 'Unknown task'}
                    status={dep.task?.status ?? 'todo'}
                    onOpen={onOpenTask ? () => onOpenTask(dep.task_id) : undefined}
                    onRemove={() => handleRemove(dep.id, dep.task_id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Related section */}
          {(data?.related.length ?? 0) > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                <Link2 className="w-3 h-3" /> Related
              </p>
              <div className="space-y-1">
                {data!.related.map(dep => {
                  const otherId = dep.task_id === taskId ? dep.depends_on_id : dep.task_id
                  const other = dep.task_id === taskId ? dep.depends_on : dep.task
                  return (
                    <DepRow
                      key={dep.id}
                      title={other?.title ?? 'Unknown task'}
                      status={other?.status ?? 'todo'}
                      onOpen={onOpenTask ? () => onOpenTask(otherId) : undefined}
                      onRemove={() => handleRemove(dep.id, otherId)}
                    />
                  )
                })}
              </div>
            </div>
          )}

          {/* Add dependency buttons */}
          {!adding && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                onClick={() => setAdding('blocks')}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 px-2 py-1 rounded-md transition-colors"
              >
                <Plus className="w-3 h-3" /> Blocks
              </button>
              <button
                onClick={() => setAdding('blocked_by')}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 px-2 py-1 rounded-md transition-colors"
              >
                <Plus className="w-3 h-3" /> Blocked by
              </button>
              <button
                onClick={() => setAdding('related')}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 px-2 py-1 rounded-md transition-colors"
              >
                <Plus className="w-3 h-3" /> Related
              </button>
            </div>
          )}

          {/* Search picker */}
          {adding && (
            <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-2 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase">
                  {adding === 'blocks' ? 'This blocks…' : adding === 'blocked_by' ? 'Blocked by…' : 'Related to…'}
                </span>
                <button onClick={() => { setAdding(null); setSearch('') }} className="ml-auto p-0.5 text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                ref={el => el?.focus()}
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search tasks…"
                className="input text-sm w-full"
              />
              {addDep.isPending && (
                <div className="flex items-center justify-center py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                </div>
              )}
              {!addDep.isPending && candidates.length === 0 && search.length > 0 && (
                <p className="text-xs text-slate-400 py-2 text-center">No matching tasks</p>
              )}
              {!addDep.isPending && candidates.map((t: any) => (
                <button
                  key={t.id}
                  onClick={() => handleAdd(t.id)}
                  className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                >
                  <span className={cn('w-2 h-2 rounded-full shrink-0', statusDot(t.status))} />
                  <span className="text-sm text-slate-700 dark:text-slate-300 truncate">{t.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </DetailSection>
  )
}

function DepRow({ title, status, onOpen, onRemove }: {
  title: string
  status: string
  onOpen?: () => void
  onRemove: () => void
}) {
  return (
    <div className="flex items-center gap-2 group px-2 py-1.5 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <span className={cn('w-2 h-2 rounded-full shrink-0', statusDot(status))} />
      {onOpen ? (
        <button
          onClick={onOpen}
          className="text-sm text-slate-700 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400 truncate text-left flex-1"
        >
          {title}
        </button>
      ) : (
        <span className="text-sm text-slate-700 dark:text-slate-300 truncate flex-1">{title}</span>
      )}
      <button
        onClick={onRemove}
        className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-red-500 transition-opacity"
        aria-label={`Remove dependency: ${title}`}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
