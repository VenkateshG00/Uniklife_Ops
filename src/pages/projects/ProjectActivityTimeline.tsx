import { useMemo } from 'react'
import { isToday, isYesterday, parseISO, format } from 'date-fns'
import {
  Activity, Plus, CheckCircle2, MessageSquare, Paperclip, ListChecks,
  type LucideIcon,
} from 'lucide-react'
import { cn, timeAgo } from '../../lib/utils'
import { useProjectActivity } from '../../hooks/useProjectActivity'
import type { ProjectActivityItem, ProjectActivityKind } from '../../services/projectActivity'

const KIND: Record<ProjectActivityKind, { icon: LucideIcon; dot: string; tint: string; verb: string }> = {
  task_created:        { icon: Plus,          dot: 'bg-brand-500',    tint: 'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400',          verb: 'created' },
  task_completed:      { icon: CheckCircle2,  dot: 'bg-emerald-500', tint: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400', verb: 'completed' },
  comment_added:       { icon: MessageSquare, dot: 'bg-purple-500',  tint: 'bg-purple-50 text-purple-600 dark:bg-purple-950 dark:text-purple-400',    verb: 'commented on' },
  attachment_added:    { icon: Paperclip,     dot: 'bg-amber-500',   tint: 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400',        verb: 'attached a file to' },
  checklist_completed: { icon: ListChecks,    dot: 'bg-teal-500',    tint: 'bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-400',            verb: 'ticked an item on' },
}

function dayLabel(iso: string) {
  try {
    const d = parseISO(iso)
    if (isToday(d)) return 'Today'
    if (isYesterday(d)) return 'Yesterday'
    return format(d, 'd MMM yyyy')
  } catch {
    return 'Earlier'
  }
}

interface Props {
  projectId: string
  onOpenTask?: (taskId: string) => void
}

export function ProjectActivityTimeline({ projectId, onOpenTask }: Props) {
  const { data: items = [], isLoading } = useProjectActivity(projectId)

  const days = useMemo(() => {
    const map = new Map<string, ProjectActivityItem[]>()
    for (const it of items) {
      const key = dayLabel(it.at)
      const bucket = map.get(key)
      if (bucket) bucket.push(it)
      else map.set(key, [it])
    }
    return Array.from(map, ([label, entries]) => ({ label, entries }))
  }, [items])

  if (isLoading) {
    return (
      <div className="py-24 text-center text-sm text-slate-400 dark:text-slate-500">
        Loading activity…
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 py-24 text-center">
        <Activity className="w-8 h-8 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No activity yet</p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          Activity appears as the team works on this project.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 overflow-hidden">
      {days.map(({ label, entries }) => (
        <section key={label}>
          <h3 className="sticky top-0 z-10 px-5 py-2 text-[11px] font-semibold uppercase tracking-wider
                         text-slate-400 dark:text-slate-500 bg-slate-50/95 dark:bg-slate-700/60 backdrop-blur
                         border-y border-slate-100 dark:border-slate-700">
            {label}
          </h3>

          <ul className="divide-y divide-slate-100 dark:divide-slate-700">
            {entries.map(it => {
              const meta = KIND[it.kind]
              const Icon = meta.icon
              const clickable = Boolean(onOpenTask)
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    disabled={!clickable}
                    onClick={() => onOpenTask?.(it.taskId)}
                    className={cn(
                      'w-full text-left flex items-start gap-3 px-5 py-3 min-w-0 transition-colors',
                      clickable && 'hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer',
                    )}
                  >
                    <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', meta.tint)}>
                      <Icon className="w-4 h-4" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-slate-700 dark:text-slate-200">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {it.actor ?? 'Someone'}
                        </span>
                        {' '}{meta.verb}{' '}
                        <span className="font-medium text-slate-800 dark:text-slate-200">{it.title}</span>
                      </span>
                      {it.detail && (
                        <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {it.detail}
                        </span>
                      )}
                    </span>

                    <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0 ml-2">
                      {timeAgo(it.at)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      <p className="px-5 py-3 text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-700">
        Derived from task timestamps, comments, files and checklists — edits and deletions are not recorded.
      </p>
    </div>
  )
}
