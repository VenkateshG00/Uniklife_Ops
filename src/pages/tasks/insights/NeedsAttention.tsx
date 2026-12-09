import { CircleCheck, AlertTriangle, Clock, Ban } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { CARD } from './types'
import type { AttentionItem } from './compute'

const TONE: Record<AttentionItem['tone'], { wrap: string; icon: typeof AlertTriangle }> = {
  red:   { wrap: 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400', icon: AlertTriangle },
  amber: { wrap: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400', icon: Clock },
  slate: { wrap: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300', icon: Ban },
}

export function NeedsAttention({ items }: { items: AttentionItem[] }) {
  return (
    <div className={cn(CARD, 'p-5 flex flex-col min-w-0')}>
      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Needs attention</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Things a manager would want to act on today
      </p>

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
          <CircleCheck className="w-10 h-10 text-emerald-500 mb-3" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Nothing needs your attention
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            No one is far behind and delivery is steady.
          </p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-700">
          {items.map(item => {
            const tone = TONE[item.tone]
            const Icon = tone.icon
            return (
              <li key={item.id} className="flex items-start gap-3 py-3 min-w-0">
                <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', tone.wrap)}>
                  <Icon className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                    {item.title}
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.sub}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
