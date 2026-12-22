import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/utils'
import { parseISO, differenceInDays, addDays, startOfDay, format, isWeekend } from 'date-fns'

interface GanttTask {
  id: string
  title: string
  status: string
  priority: string
  deadline?: string | null
  created_at: string
  assigned_to_id?: string | null
  profiles?: { full_name: string } | null
  estimated_minutes?: number | null
}

interface Props {
  tasks: GanttTask[]
  isLoading?: boolean
  onOpenTask?: (task: GanttTask) => void
}

type ZoomLevel = 'day' | 'week' | 'month'

const ZOOM_CONFIGS: Record<ZoomLevel, { cellWidth: number; labelFormat: string; headerFormat: string }> = {
  day:   { cellWidth: 36, labelFormat: 'd',   headerFormat: 'MMM yyyy' },
  week:  { cellWidth: 24, labelFormat: 'd',   headerFormat: 'MMM yyyy' },
  month: { cellWidth: 60, labelFormat: 'MMM', headerFormat: 'yyyy' },
}

const STATUS_COLORS: Record<string, string> = {
  completed:   'bg-emerald-500',
  in_progress: 'bg-blue-500',
  review:      'bg-purple-500',
  blocked:     'bg-red-500',
  pending:     'bg-slate-400',
  todo:        'bg-slate-400',
}

const PRIORITY_BORDER: Record<string, string> = {
  critical: 'ring-red-500',
  high:     'ring-orange-500',
  medium:   'ring-transparent',
  low:      'ring-transparent',
}

const ROW_HEIGHT = 36
const LABEL_WIDTH_SM = 120
const LABEL_WIDTH_LG = 220

function useIsMobile(breakpoint = 640) {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < breakpoint)
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
    const handler = (e: MediaQueryListEvent) => setMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [breakpoint])
  return mobile
}

export function TaskGanttView({ tasks, isLoading, onOpenTask }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState<ZoomLevel>('day')
  const config = ZOOM_CONFIGS[zoom]
  const isMobile = useIsMobile()
  const LABEL_WIDTH = isMobile ? LABEL_WIDTH_SM : LABEL_WIDTH_LG

  const { ganttTasks, rangeStart, totalDays } = useMemo(() => {
    const now = startOfDay(new Date())
    const withDates = tasks
      .filter(t => t.deadline || t.created_at)
      .map(t => {
        const deadline = t.deadline ? startOfDay(parseISO(t.deadline)) : null
        const created = startOfDay(parseISO(t.created_at))
        const estDays = t.estimated_minutes ? Math.max(1, Math.ceil(t.estimated_minutes / 480)) : 1
        const start = deadline ? addDays(deadline, -estDays) : created
        const end = deadline ?? addDays(created, estDays)
        return { ...t, barStart: start, barEnd: end }
      })
      .sort((a, b) => a.barStart.getTime() - b.barStart.getTime())

    if (withDates.length === 0) {
      return { ganttTasks: [], rangeStart: now, totalDays: 30 }
    }

    const earliest = withDates.reduce((min, t) => t.barStart < min ? t.barStart : min, withDates[0].barStart)
    const latest = withDates.reduce((max, t) => t.barEnd > max ? t.barEnd : max, withDates[0].barEnd)

    const rStart = addDays(earliest, -3)
    const rEnd = addDays(latest, 7)
    const days = Math.max(14, differenceInDays(rEnd, rStart))

    return { ganttTasks: withDates, rangeStart: rStart, totalDays: days }
  }, [tasks])

  const visibleDays = zoom === 'month' ? Math.ceil(totalDays / 30) : totalDays
  const gridWidth = visibleDays * config.cellWidth

  const days = useMemo(() => {
    const result: Date[] = []
    for (let i = 0; i < totalDays; i++) {
      result.push(addDays(rangeStart, i))
    }
    return result
  }, [rangeStart, totalDays])

  const headerGroups = useMemo(() => {
    const groups: { label: string; span: number }[] = []
    let current = ''
    let count = 0
    for (const d of days) {
      const label = format(d, config.headerFormat)
      if (label !== current) {
        if (current) groups.push({ label: current, span: count })
        current = label
        count = 1
      } else {
        count++
      }
    }
    if (current) groups.push({ label: current, span: count })
    return groups
  }, [days, config.headerFormat])

  const todayOffset = differenceInDays(startOfDay(new Date()), rangeStart)

  const scrollToToday = () => {
    if (!scrollRef.current) return
    const px = todayOffset * config.cellWidth - scrollRef.current.clientWidth / 2
    scrollRef.current.scrollLeft = Math.max(0, px)
  }

  if (isLoading) {
    return <div className="text-center py-16 text-slate-400 text-sm">Loading timeline…</div>
  }

  if (ganttTasks.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-16 text-center">
        <p className="font-semibold text-slate-700 dark:text-slate-200">No tasks with dates</p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Set deadlines on your tasks to see them on the timeline.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 sm:px-4 py-2 border-b border-slate-100 dark:border-slate-700 flex-wrap">
        <button
          onClick={scrollToToday}
          className="text-xs font-semibold px-2.5 py-1 rounded-md bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300"
        >
          Today
        </button>
        <div className="flex items-center gap-0.5 ml-2">
          {(['day', 'week', 'month'] as ZoomLevel[]).map(z => (
            <button
              key={z}
              onClick={() => setZoom(z)}
              className={cn(
                'text-xs px-2 py-1 rounded-md font-medium capitalize transition-colors',
                zoom === z
                  ? 'bg-slate-200 text-slate-800 dark:bg-slate-600 dark:text-slate-100'
                  : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700',
              )}
            >
              {z}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-400 ml-auto">
          {ganttTasks.length} tasks
        </span>
      </div>

      {/* Chart */}
      <div className="flex">
        {/* Task labels — fixed left column */}
        <div className="shrink-0 border-r border-slate-100 dark:border-slate-700" style={{ width: LABEL_WIDTH }}>
          {/* Header spacer */}
          <div className="h-[52px] border-b border-slate-100 dark:border-slate-700 px-3 flex items-end pb-1">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Task</span>
          </div>
          {/* Task rows */}
          {ganttTasks.map(t => (
            <button
              key={t.id}
              className="flex items-center gap-2 px-3 border-b border-slate-50 dark:border-slate-700/50 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 w-full text-left"
              style={{ height: ROW_HEIGHT }}
              onClick={() => onOpenTask?.(t as any)}
            >
              <span className={cn('w-2 h-2 rounded-full shrink-0', STATUS_COLORS[t.status] ?? 'bg-slate-400')} />
              <span className="text-xs text-slate-700 dark:text-slate-300 truncate">{t.title}</span>
            </button>
          ))}
        </div>

        {/* Scrollable grid */}
        <div ref={scrollRef} className="flex-1 overflow-x-auto">
          <div style={{ width: gridWidth, minWidth: '100%' }}>
            {/* Header: month/year row + day numbers */}
            <div className="border-b border-slate-100 dark:border-slate-700">
              {/* Month row */}
              <div className="flex h-6">
                {headerGroups.map((g, i) => (
                  <div
                    key={i}
                    className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 border-r border-slate-100 dark:border-slate-700 flex items-center px-1"
                    style={{ width: g.span * config.cellWidth }}
                  >
                    {g.label}
                  </div>
                ))}
              </div>
              {/* Day numbers row */}
              <div className="flex h-[26px]">
                {days.map((d, i) => (
                  <div
                    key={i}
                    className={cn(
                      'text-[10px] text-center flex items-center justify-center border-r border-slate-50 dark:border-slate-700/50',
                      i === todayOffset
                        ? 'bg-brand-50 text-brand-700 font-bold dark:bg-brand-950/40 dark:text-brand-300'
                        : isWeekend(d)
                          ? 'text-slate-400 bg-slate-50/50 dark:bg-slate-800/50'
                          : 'text-slate-500',
                    )}
                    style={{ width: config.cellWidth }}
                  >
                    {format(d, config.labelFormat)}
                  </div>
                ))}
              </div>
            </div>

            {/* Task bars */}
            <div className="relative">
              {/* Weekend/today columns */}
              <div className="absolute inset-0 flex pointer-events-none" aria-hidden>
                {days.map((d, i) => (
                  <div
                    key={i}
                    className={cn(
                      'border-r border-slate-50 dark:border-slate-700/30',
                      i === todayOffset && 'bg-brand-50/40 dark:bg-brand-950/20',
                      isWeekend(d) && i !== todayOffset && 'bg-slate-50/60 dark:bg-slate-800/30',
                    )}
                    style={{ width: config.cellWidth, height: ganttTasks.length * ROW_HEIGHT }}
                  />
                ))}
              </div>

              {/* Today line */}
              {todayOffset >= 0 && todayOffset < totalDays && (
                <div
                  className="absolute top-0 bottom-0 w-px bg-brand-500 z-10"
                  style={{ left: todayOffset * config.cellWidth + config.cellWidth / 2, height: ganttTasks.length * ROW_HEIGHT }}
                />
              )}

              {/* Bars */}
              {ganttTasks.map(t => {
                const startDay = differenceInDays(t.barStart, rangeStart)
                const endDay = differenceInDays(t.barEnd, rangeStart)
                const barWidth = Math.max(1, endDay - startDay) * config.cellWidth
                const barLeft = startDay * config.cellWidth
                const rowIdx = ganttTasks.indexOf(t)

                return (
                  <button
                    key={t.id}
                    aria-label={t.title}
                    className="absolute flex items-center cursor-pointer"
                    style={{
                      top: rowIdx * ROW_HEIGHT + 8,
                      left: barLeft,
                      width: barWidth,
                      height: ROW_HEIGHT - 16,
                    }}
                    onClick={() => onOpenTask?.(t as any)}
                  >
                    <div
                      className={cn(
                        'h-full w-full rounded-md ring-1',
                        STATUS_COLORS[t.status] ?? 'bg-slate-400',
                        PRIORITY_BORDER[t.priority] ?? 'ring-transparent',
                        t.status === 'completed' && 'opacity-60',
                      )}
                      title={`${t.title} (${format(t.barStart, 'MMM d')} – ${format(t.barEnd, 'MMM d')})`}
                    />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
