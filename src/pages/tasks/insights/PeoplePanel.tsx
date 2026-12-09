import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { chartAxis, chartCursor, chartTooltip } from '../../../lib/tokens'
import { CARD, PERSON_COLOR, PERSON_LABEL, PERSON_ORDER } from './types'
import type { PersonRow } from './compute'
import { Legend } from './SegmentedBar'

export type PeopleMetric = 'overdue' | 'workload' | 'onTime'

const METRICS: { value: PeopleMetric; label: string }[] = [
  { value: 'overdue', label: 'Overdue' },
  { value: 'workload', label: 'Workload' },
  { value: 'onTime', label: 'On-time' },
]

const PERSON_LEGEND = PERSON_ORDER.map(s => ({ color: PERSON_COLOR[s], label: PERSON_LABEL[s] }))

export function PeoplePanel({
  rows,
  metric,
  onMetricChange,
  rangeLabel,
  selectedPerson,
  onSelectPerson,
  onViewAll,
  dark,
}: {
  rows: PersonRow[]
  metric: PeopleMetric
  onMetricChange: (m: PeopleMetric) => void
  rangeLabel: string
  selectedPerson: string
  onSelectPerson: (name: string) => void
  onViewAll: () => void
  dark: boolean
}) {
  const top = rows.slice(0, 8)
  const tick = { fontSize: 11, fill: chartAxis(dark).tick }

  return (
    <div className={cn(CARD, 'p-5 min-w-0')}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">People</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Workload and reliability · {rangeLabel}. Click a name to focus the page on them, or a number to see the tasks.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-700 shrink-0">
          {METRICS.map(m => (
            <button
              key={m.value}
              type="button"
              onClick={() => onMetricChange(m.value)}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-semibold transition-colors',
                m.value === metric
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {top.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-12">
          No task data for this range.
        </p>
      ) : (
        <>
          <div className="mt-4">
            <ResponsiveContainer width="100%" height={Math.max(160, top.length * 34 + 40)}>
              <BarChart
                data={top}
                layout="vertical"
                margin={{ top: 5, right: 10, left: 10, bottom: 0 }}
              >
                <XAxis type="number" tick={tick} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={tick}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: chartCursor(dark) }}
                  contentStyle={chartTooltip(dark)}
                />
                {PERSON_ORDER.map(s => (
                  <Bar
                    key={s}
                    dataKey={s}
                    name={PERSON_LABEL[s]}
                    stackId="p"
                    fill={PERSON_COLOR[s]}
                    maxBarSize={22}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <Legend items={PERSON_LEGEND} className="mt-2" />

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm min-w-[22rem]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  <th className="font-semibold py-2">Person</th>
                  <th className="font-semibold py-2 text-right">Open</th>
                  <th className="font-semibold py-2 text-right">Overdue</th>
                  <th className="font-semibold py-2 text-right">On time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {top.map(p => {
                  const active = p.name === selectedPerson
                  return (
                    <tr
                      key={p.name}
                      onClick={() => onSelectPerson(active ? 'all' : p.name)}
                      className={cn(
                        'cursor-pointer transition-colors',
                        active
                          ? 'bg-brand-50 dark:bg-brand-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-700/40',
                      )}
                    >
                      <td className="py-2 max-w-[14rem]">
                        <span className="block font-medium text-slate-700 dark:text-slate-200 truncate">
                          {p.name}
                        </span>
                        {/* profiles.email — migration 033 */}
                        {p.email && (
                          <span className="block text-xs text-slate-400 dark:text-slate-500 truncate">
                            {p.email}
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-right tabular-nums text-slate-600 dark:text-slate-300">{p.open}</td>
                      <td className={cn(
                        'py-2 text-right tabular-nums',
                        p.overdue > 0 ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-600 dark:text-slate-300',
                      )}>
                        {p.overdue}
                      </td>
                      <td className="py-2 text-right tabular-nums text-slate-600 dark:text-slate-300">
                        {p.onTimePct === null ? '—' : `${p.onTimePct}%`}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end mt-2">
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              View all tasks <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
