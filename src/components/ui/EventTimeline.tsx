import { cn } from '../../lib/utils'
import { Activatable } from './Activatable'
import { MapPin } from 'lucide-react'

export interface TimelineEvent {
  id: string
  title: string
  venue: string
  date: string
  readiness: number
  onClick: () => void
}

function daysUntil(date: string): number {
  const diff = new Date(date).getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function nodeColor(readiness: number): string {
  if (readiness >= 90) return 'bg-emerald-500 ring-emerald-200'
  if (readiness >= 70) return 'bg-amber-500 ring-amber-200'
  return 'bg-red-500 ring-red-200'
}

function formatShortDate(date: string): string {
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

interface EventTimelineProps {
  events: TimelineEvent[]
  className?: string
}

export function EventTimeline({ events, className }: EventTimelineProps) {
  if (events.length === 0) {
    return (
      <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-sm">
        No upcoming events on the timeline
      </div>
    )
  }

  return (
    <div className={cn('overflow-x-auto pb-2 scrollbar-hide', className)}>
      <div className="relative flex items-start gap-0 min-w-max px-4 pt-4 pb-2">
        <div className="absolute top-[calc(1rem+22px)] left-4 right-4 h-0.5 bg-slate-200 dark:bg-slate-700" />

        {events.map((event, i) => {
          const days = daysUntil(event.date)
          const isAbove = i % 2 === 0

          return (
            <Activatable
              key={event.id}
              onActivate={event.onClick}
              label={`${event.title} at ${event.venue}, ${event.readiness}% ready`}
              /* was style={{ minWidth: 160 }} — min-w, not w, so a wider card
                 still grows exactly as it did before. */
              className="relative flex flex-col items-center cursor-pointer group min-w-[160px] w-auto"
            >
              {isAbove && (
                <div className="card p-3 mb-3 w-[140px] text-center group-hover:shadow-card-hover group-hover:-translate-y-0.5 transition-all duration-200">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{event.title}</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1 mt-1 truncate">
                    <MapPin className="w-2.5 h-2.5 shrink-0" /> {event.venue}
                  </p>
                  <p className="text-[10px] font-semibold mt-1.5">
                    <span className={cn(
                      event.readiness >= 90 ? 'text-emerald-600' : event.readiness >= 70 ? 'text-amber-600' : 'text-red-600'
                    )}>
                      {event.readiness}% ready
                    </span>
                  </p>
                </div>
              )}

              <div className={cn(
                'relative z-10 w-5 h-5 rounded-full ring-4 transition-transform duration-200 group-hover:scale-125',
                nodeColor(event.readiness)
              )} />

              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-1.5">{formatShortDate(event.date)}</p>
              <p className={cn(
                'text-[10px] font-bold',
                days <= 3 ? 'text-red-600' : days <= 7 ? 'text-amber-600' : 'text-slate-400'
              )}>
                {days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days}d away`}
              </p>

              {!isAbove && (
                <div className="card p-3 mt-3 w-[140px] text-center group-hover:shadow-card-hover group-hover:translate-y-0.5 transition-all duration-200">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{event.title}</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1 mt-1 truncate">
                    <MapPin className="w-2.5 h-2.5 shrink-0" /> {event.venue}
                  </p>
                  <p className="text-[10px] font-semibold mt-1.5">
                    <span className={cn(
                      event.readiness >= 90 ? 'text-emerald-600' : event.readiness >= 70 ? 'text-amber-600' : 'text-red-600'
                    )}>
                      {event.readiness}% ready
                    </span>
                  </p>
                </div>
              )}
            </Activatable>
          )
        })}
      </div>
    </div>
  )
}
