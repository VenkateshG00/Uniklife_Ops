import type { EventTask } from '../../../types'
import { deliveryBuckets, neutral } from '../../../lib/tokens'

/** Row shape returned by tasksService.listByOrg() — EventTask plus its joins. */
export type TaskRow = EventTask & {
  // `email` arrives via migration 033.
  profiles?: { full_name: string; job_title?: string | null; email?: string | null } | null
  events?: { title: string; start_datetime: string } | null
  projects?: { name: string } | null
}

/** The four delivery buckets every chart on this page shares. */
export type Bucket = 'onTime' | 'late' | 'overdue' | 'open'

export const BUCKET_COLOR: Record<Bucket, string> = {
  onTime: deliveryBuckets.completedOnTime,
  late: deliveryBuckets.completedLate,
  overdue: deliveryBuckets.overdue,
  open: deliveryBuckets.openNotYetDue,
}

export const BUCKET_LABEL: Record<Bucket, string> = {
  onTime: 'Completed on time',
  late: 'Completed late',
  overdue: 'Overdue',
  open: 'Open, not yet due',
}

export const BUCKET_ORDER: Bucket[] = ['onTime', 'late', 'overdue', 'open']

export const BUCKET_LEGEND = BUCKET_ORDER.map(b => ({ color: BUCKET_COLOR[b], label: BUCKET_LABEL[b] }))

/** Per-person series, a superset of the delivery buckets. */
export type PersonSeries = 'overdue' | 'inProgress' | 'notStarted' | 'onTime' | 'late'

export const PERSON_COLOR: Record<PersonSeries, string> = {
  overdue: deliveryBuckets.overdue,
  inProgress: deliveryBuckets.openNotYetDue,
  notStarted: neutral[400],
  onTime: deliveryBuckets.completedOnTime,
  late: deliveryBuckets.completedLate,
}

export const PERSON_LABEL: Record<PersonSeries, string> = {
  overdue: 'Overdue',
  inProgress: 'In progress',
  notStarted: 'Not started',
  onTime: 'Completed on time',
  late: 'Completed late',
}

export const PERSON_ORDER: PersonSeries[] = ['overdue', 'inProgress', 'notStarted', 'onTime', 'late']

export const CARD = 'bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700'

export type RangeKey =
  | 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth'
  | 'thisQuarter' | 'thisYear' | 'allTime' | 'custom'

export interface RangeDef {
  key: RangeKey
  label: string
}

export const RANGES: RangeDef[] = [
  { key: 'thisWeek', label: 'This week' },
  { key: 'lastWeek', label: 'Last week' },
  { key: 'thisMonth', label: 'This month' },
  { key: 'lastMonth', label: 'Last month' },
  { key: 'thisQuarter', label: 'This quarter' },
  { key: 'thisYear', label: 'This year' },
  { key: 'allTime', label: 'All time' },
  { key: 'custom', label: 'Custom' },
]

export interface BucketCounts {
  onTime: number
  late: number
  overdue: number
  open: number
}

export const EMPTY_COUNTS: BucketCounts = { onTime: 0, late: 0, overdue: 0, open: 0 }

/** A named group of tasks reduced to bucket counts — used by Projects and Where-the-work-goes. */
export interface GroupRow {
  key: string
  name: string
  total: number
  counts: BucketCounts
  completedPct: number
  /** Set on project rows so the panel can route to the project board. */
  projectId?: string
  /** Small qualifier shown beside the name, e.g. "Event" on event-linked work. */
  badge?: string
}
