import { cn } from '../../lib/utils'
import { Sparkles } from 'lucide-react'

interface WelcomeBannerProps {
  name: string
  pendingItems: number
  upcomingEvents: number
  className?: string
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatToday(): string {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function WelcomeBanner({ name, pendingItems, upcomingEvents, className }: WelcomeBannerProps) {
  const firstName = name.split(' ')[0]

  const parts: string[] = []
  if (pendingItems > 0) parts.push(`${pendingItems} item${pendingItems !== 1 ? 's' : ''} needing attention`)
  if (upcomingEvents > 0) parts.push(`${upcomingEvents} upcoming event${upcomingEvents !== 1 ? 's' : ''}`)
  const summary = parts.length > 0
    ? `You have ${parts.join(' and ')}.`
    : 'All caught up — no pending items right now.'

  return (
    <div className={cn(
      'relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 p-5 md:p-6',
      className
    )}>
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
      <div className="absolute bottom-0 left-1/2 w-48 h-48 bg-white/5 rounded-full translate-y-1/2" />

      <div className="relative z-10 flex items-start justify-between gap-4">
        <div>
          <p className="text-brand-100 text-xs font-medium">{formatToday()}</p>
          <h1 className="text-xl md:text-2xl font-bold text-white mt-1">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-brand-100 text-sm mt-1.5 max-w-lg">{summary}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  )
}
