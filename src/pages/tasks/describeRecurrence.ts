import type { RepeatedTaskTemplate } from '../../types'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function ordinal(n: number) {
  const rem100 = n % 100
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`
  switch (n % 10) {
    case 1: return `${n}st`
    case 2: return `${n}nd`
    case 3: return `${n}rd`
    default: return `${n}th`
  }
}

/** Human-readable summary of a recurrence rule, e.g. "Every 2 weeks on Mon, Wed". */
export function describeRecurrence(t: Pick<
  RepeatedTaskTemplate,
  'frequency' | 'interval_count' | 'weekdays' | 'day_of_month' | 'month_of_year'
>): string {
  const n = t.interval_count > 0 ? t.interval_count : 1

  const unit = (singular: string) => (n === 1 ? `Every ${singular}` : `Every ${n} ${singular}s`)

  switch (t.frequency) {
    case 'daily':
      return unit('day')

    case 'weekly': {
      const base = unit('week')
      const days = (t.weekdays ?? [])
        .filter(d => d >= 0 && d <= 6)
        .sort((a, b) => a - b)
        .map(d => DAY_LABELS[d])
      return days.length ? `${base} on ${days.join(', ')}` : base
    }

    case 'monthly': {
      const base = unit('month')
      return t.day_of_month ? `${base} on the ${ordinal(t.day_of_month)}` : base
    }

    case 'yearly': {
      const base = unit('year')
      const month = t.month_of_year ? MONTH_LABELS[t.month_of_year - 1] : null
      if (month && t.day_of_month) return `${base} on ${ordinal(t.day_of_month)} ${month}`
      if (month) return `${base} in ${month}`
      return base
    }

    case 'custom':
    default:
      return n === 1 ? 'Custom schedule' : `Custom schedule, every ${n} intervals`
  }
}
