import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { cn } from '../../../lib/utils'
import { chartAxis, chartCursor, chartTooltip } from '../../../lib/tokens'
import { CARD, BUCKET_COLOR, BUCKET_LABEL, BUCKET_ORDER, BUCKET_LEGEND } from './types'
import type { TrendPoint } from './compute'
import { Legend } from './SegmentedBar'

export type TrendMode = 'monthly' | 'daily'

function readBucketKey(state: unknown): string | null {
  if (!state || typeof state !== 'object') return null
  const payload = (state as { activePayload?: { payload?: { bucketKey?: string } }[] }).activePayload
  return payload?.[0]?.payload?.bucketKey ?? null
}

export function DeliveryTrend({
  data,
  mode,
  onModeChange,
  onSelectBucket,
  dark,
}: {
  data: TrendPoint[]
  mode: TrendMode
  onModeChange: (m: TrendMode) => void
  onSelectBucket: (key: string) => void
  dark: boolean
}) {
  const tick = { fontSize: 11, fill: chartAxis(dark).tick }

  return (
    <div className={cn(CARD, 'p-5 min-w-0')}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Delivery trend</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tasks grouped by due {mode === 'monthly' ? 'month, last 6 months' : 'day, last 30 days'}. Click a bar to see its tasks.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-700 shrink-0">
          {(['monthly', 'daily'] as TrendMode[]).map(m => (
            <button
              key={m}
              type="button"
              onClick={() => onModeChange(m)}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-colors',
                m === mode
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={data}
            margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
            onClick={(state: unknown) => {
              const key = readBucketKey(state)
              if (key) onSelectBucket(key)
            }}
          >
            <XAxis
              dataKey="label"
              tick={tick}
              tickLine={false}
              axisLine={false}
              interval={mode === 'daily' ? 4 : 0}
            />
            <YAxis tick={tick} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: chartCursor(dark) }}
              contentStyle={chartTooltip(dark)}
            />
            {BUCKET_ORDER.map((b, i) => (
              <Bar
                key={b}
                dataKey={b}
                name={BUCKET_LABEL[b]}
                stackId="a"
                fill={BUCKET_COLOR[b]}
                radius={i === BUCKET_ORDER.length - 1 ? [4, 4, 0, 0] : undefined}
                maxBarSize={48}
                cursor="pointer"
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <Legend items={BUCKET_LEGEND} className="mt-3" />
    </div>
  )
}
