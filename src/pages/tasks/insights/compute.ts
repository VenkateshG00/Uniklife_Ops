import {
  startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter,
  startOfYear, endOfYear, startOfDay, endOfDay, subWeeks, subMonths, subDays,
  eachMonthOfInterval, eachDayOfInterval, format, isWithinInterval, differenceInDays,
} from 'date-fns'
import type {
  TaskRow, Bucket, BucketCounts, GroupRow, RangeKey, PersonSeries,
} from './types'
import { EMPTY_COUNTS } from './types'

export const STANDALONE = 'Standalone'

/** Tasks that never count toward delivery figures. */
export function isCounted(t: TaskRow) {
  return t.status !== 'cancelled'
}

export function isClosed(t: TaskRow) {
  return t.status === 'completed'
}

export function isOpen(t: TaskRow) {
  return t.status !== 'completed' && t.status !== 'cancelled'
}

export function isOverdueNow(t: TaskRow, now: Date) {
  return isOpen(t) && !!t.deadline && new Date(t.deadline) < now
}

/** Classify a task into one of the four shared delivery buckets. */
export function bucketOf(t: TaskRow, now: Date): Bucket | null {
  if (!isCounted(t)) return null
  if (isClosed(t)) {
    if (!t.deadline || !t.completed_at) return 'onTime'
    return new Date(t.completed_at) <= new Date(t.deadline) ? 'onTime' : 'late'
  }
  return isOverdueNow(t, now) ? 'overdue' : 'open'
}

export function countBuckets(tasks: TaskRow[], now: Date): BucketCounts {
  const counts: BucketCounts = { ...EMPTY_COUNTS }
  for (const t of tasks) {
    const b = bucketOf(t, now)
    if (b) counts[b] += 1
  }
  return counts
}

export function totalOf(c: BucketCounts) {
  return c.onTime + c.late + c.overdue + c.open
}

export function completedPctOf(c: BucketCounts) {
  const total = totalOf(c)
  if (!total) return 0
  return Math.round(((c.onTime + c.late) / total) * 100)
}

/* ------------------------------------------------------------------ ranges */

export interface Interval { start: Date; end: Date }

export function resolveRange(
  key: RangeKey,
  now: Date,
  customStart: string,
  customEnd: string,
): Interval | null {
  switch (key) {
    case 'thisWeek':    return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }
    case 'lastWeek': {
      const d = subWeeks(now, 1)
      return { start: startOfWeek(d, { weekStartsOn: 1 }), end: endOfWeek(d, { weekStartsOn: 1 }) }
    }
    case 'thisMonth':   return { start: startOfMonth(now), end: endOfMonth(now) }
    case 'lastMonth': {
      const d = subMonths(now, 1)
      return { start: startOfMonth(d), end: endOfMonth(d) }
    }
    case 'thisQuarter': return { start: startOfQuarter(now), end: endOfQuarter(now) }
    case 'thisYear':    return { start: startOfYear(now), end: endOfYear(now) }
    case 'allTime':     return null
    case 'custom': {
      if (!customStart || !customEnd) return null
      const s = new Date(customStart)
      const e = new Date(customEnd)
      if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null
      return { start: startOfDay(s), end: endOfDay(e) }
    }
  }
}

export function rangeLabel(key: RangeKey, interval: Interval | null): string {
  if (key === 'allTime' || !interval) return 'All time'
  if (key === 'custom') return 'Custom range'
  switch (key) {
    case 'thisWeek':    return 'This week'
    case 'lastWeek':    return 'Last week'
    case 'thisMonth':   return 'This month'
    case 'lastMonth':   return 'Last month'
    case 'thisQuarter': return 'This quarter'
    case 'thisYear':    return 'This year'
    default:            return 'This month'
  }
}

export function describeRange(interval: Interval | null): string {
  if (!interval) return 'Showing tasks with any due date.'
  return `Showing tasks due ${format(interval.start, 'd MMM')} – ${format(interval.end, 'd MMM, yyyy')}.`
}

/** Range filtering is on deadline; undated tasks fall out of range-scoped figures. */
export function inRange(t: TaskRow, interval: Interval | null): boolean {
  if (!interval) return true
  if (!t.deadline) return false
  const d = new Date(t.deadline)
  return isWithinInterval(d, { start: interval.start, end: interval.end })
}

/* ---------------------------------------------------------------- grouping */

/* ---------------------------------------------------------------- projects */

/** Minimal project shape — keeps compute.ts independent of the service. */
export interface ProjectRef {
  id: string
  name: string
  archived_at?: string | null
}

/**
 * Groups tasks by what they hang off.
 *
 * A task belongs to a project, or an event, or neither — the DB CHECK forbids
 * both. Project rows carry `projectId` so the panel can open the board; event
 * rows are badged so our event work stays visible rather than being swept into
 * Standalone; everything else collects under `Standalone`, as the reference does.
 *
 * `allProjects` lets a project with no tasks in range still appear when
 * `includeEmpty` is set, which the All-time view wants and the others do not.
 */
export function groupByProject(
  tasks: TaskRow[],
  now: Date,
  allProjects: ProjectRef[] = [],
  includeEmpty = false,
): GroupRow[] {
  const groups = new Map<string, { name: string; projectId?: string; badge?: string; list: TaskRow[] }>()

  const push = (key: string, name: string, t: TaskRow, extra?: { projectId?: string; badge?: string }) => {
    const g = groups.get(key)
    if (g) g.list.push(t)
    else groups.set(key, { name, list: [t], ...extra })
  }

  const projectName = new Map(allProjects.map(p => [p.id, p.name]))

  for (const t of tasks) {
    if (!isCounted(t)) continue

    if (t.project_id) {
      // Prefer the joined name; fall back to the list, then to a stable label
      // so an archived or unreadable project never renders as a bare uuid.
      const name = t.projects?.name?.trim()
        || projectName.get(t.project_id)
        || 'Untitled project'
      push(t.project_id, name, t, { projectId: t.project_id })
      continue
    }

    if (t.events?.title?.trim()) {
      const title = t.events.title.trim()
      push(`event:${title}`, title, t, { badge: 'Event' })
      continue
    }

    push(STANDALONE, STANDALONE, t)
  }

  if (includeEmpty) {
    for (const p of allProjects) {
      if (!groups.has(p.id)) groups.set(p.id, { name: p.name, projectId: p.id, list: [] })
    }
  }

  return Array.from(groups.entries())
    .map(([key, { name, projectId, badge, list }]) => {
      const counts = countBuckets(list, now)
      return {
        key,
        name,
        projectId,
        badge,
        total: totalOf(counts),
        counts,
        completedPct: completedPctOf(counts),
      }
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
}

/** The group key a task falls into, for click-through filtering. */
export function projectGroupKeyOf(t: TaskRow): string {
  if (t.project_id) return t.project_id
  const title = t.events?.title?.trim()
  return title ? `event:${title}` : STANDALONE
}

/**
 * Projects on track — a project is on track when none of its tasks is overdue.
 * Counts every active project, including those with no tasks at all, so the
 * denominator matches what the user sees in the sidebar.
 */
export function projectsOnTrack(
  tasks: TaskRow[],
  now: Date,
  allProjects: ProjectRef[],
): { onTrack: number; total: number } {
  const late = new Set<string>()
  for (const t of tasks) {
    if (t.project_id && isOverdueNow(t, now)) late.add(t.project_id)
  }
  const total = allProjects.length
  const onTrack = allProjects.filter(p => !late.has(p.id)).length
  return { onTrack, total }
}

export function personNameOf(t: TaskRow) {
  return t.profiles?.full_name?.trim() || 'Unassigned'
}

export function groupBy(
  tasks: TaskRow[],
  now: Date,
  keyFn: (t: TaskRow) => string,
  labelFn?: (key: string) => string,
): GroupRow[] {
  const map = new Map<string, TaskRow[]>()
  for (const t of tasks) {
    if (!isCounted(t)) continue
    const k = keyFn(t)
    const arr = map.get(k)
    if (arr) arr.push(t)
    else map.set(k, [t])
  }
  return Array.from(map.entries())
    .map(([key, list]) => {
      const counts = countBuckets(list, now)
      return {
        key,
        name: labelFn ? labelFn(key) : key,
        total: totalOf(counts),
        counts,
        completedPct: completedPctOf(counts),
      }
    })
    .sort((a, b) => b.total - a.total)
}

/* -------------------------------------------------------------------- tags */

export const UNTAGGED = 'untagged'

/** Minimal shape of a tag link — keeps compute.ts independent of the service. */
export interface TagLinkRef {
  task_id: string
  tag: { id: string; name: string; color: string } | null
}

/** task_id -> the tags on it. Built once, reused by grouping and filtering. */
export function indexTagsByTask(links: TagLinkRef[]): Map<string, { id: string; name: string }[]> {
  const map = new Map<string, { id: string; name: string }[]>()
  for (const l of links) {
    if (!l.tag) continue
    const arr = map.get(l.task_id)
    if (arr) arr.push(l.tag)
    else map.set(l.task_id, [l.tag])
  }
  return map
}

/**
 * Groups tasks by tag.
 *
 * A task carrying several tags is counted once under EACH of them, so the tag
 * totals deliberately sum to more than the task count — that is what a tag
 * breakdown means. The card labels this so the number is not read as a total.
 * Tasks with no tags collect under `Untagged`, mirroring how the category
 * dimension handles a missing value.
 */
export function groupByTag(
  tasks: TaskRow[],
  now: Date,
  tagsByTask: Map<string, { id: string; name: string }[]>,
): GroupRow[] {
  const groups = new Map<string, { name: string; list: TaskRow[] }>()

  const push = (key: string, name: string, t: TaskRow) => {
    const g = groups.get(key)
    if (g) g.list.push(t)
    else groups.set(key, { name, list: [t] })
  }

  for (const t of tasks) {
    if (!isCounted(t)) continue
    const tags = tagsByTask.get(t.id)
    if (!tags?.length) {
      push(UNTAGGED, 'Untagged', t)
      continue
    }
    for (const tag of tags) push(tag.id, tag.name, t)
  }

  return Array.from(groups.entries())
    .map(([key, { name, list }]) => {
      const counts = countBuckets(list, now)
      return { key, name, total: totalOf(counts), counts, completedPct: completedPctOf(counts) }
    })
    .sort((a, b) => b.total - a.total)
}

/** True when a task belongs to the selected tag group (or is untagged). */
export function matchesTagGroup(
  t: TaskRow,
  groupKey: string,
  tagsByTask: Map<string, { id: string; name: string }[]>,
): boolean {
  const tags = tagsByTask.get(t.id)
  if (groupKey === UNTAGGED) return !tags?.length
  return !!tags?.some(tag => tag.id === groupKey)
}

/* ------------------------------------------------------------ person stats */

export interface PersonRow {
  name: string
  /** From profiles.email (migration 033); absent for unassigned work. */
  email: string | null
  overdue: number
  inProgress: number
  notStarted: number
  onTime: number
  late: number
  open: number
  onTimePct: number | null
}

export function buildPeople(tasks: TaskRow[], now: Date): PersonRow[] {
  const map = new Map<string, PersonRow>()

  for (const t of tasks) {
    if (!isCounted(t)) continue
    const name = personNameOf(t)
    let row = map.get(name)
    if (!row) {
      row = {
        name,
        email: t.profiles?.email ?? null,
        overdue: 0, inProgress: 0, notStarted: 0, onTime: 0, late: 0, open: 0,
        onTimePct: null,
      }
      map.set(name, row)
    }
    // A later row may carry the address when the first did not.
    if (!row.email && t.profiles?.email) row.email = t.profiles.email

    const b = bucketOf(t, now)
    if (b === 'onTime') row.onTime += 1
    else if (b === 'late') row.late += 1
    else if (b === 'overdue') { row.overdue += 1; row.open += 1 }
    else if (b === 'open') {
      row.open += 1
      if (t.status === 'in_progress') row.inProgress += 1
      else row.notStarted += 1
    }
  }

  for (const row of map.values()) {
    const done = row.onTime + row.late
    row.onTimePct = done ? Math.round((row.onTime / done) * 100) : null
  }

  return Array.from(map.values())
}

export function sortPeople(rows: PersonRow[], metric: 'overdue' | 'workload' | 'onTime'): PersonRow[] {
  const copy = [...rows]
  if (metric === 'overdue') copy.sort((a, b) => b.overdue - a.overdue || b.open - a.open)
  else if (metric === 'workload') copy.sort((a, b) => b.open - a.open || b.overdue - a.overdue)
  else copy.sort((a, b) => (b.onTimePct ?? -1) - (a.onTimePct ?? -1) || b.onTime - a.onTime)
  return copy
}

export const PERSON_SERIES_ORDER: PersonSeries[] = ['overdue', 'inProgress', 'notStarted', 'onTime', 'late']

/* ----------------------------------------------------------- delivery trend */

export interface TrendPoint extends BucketCounts {
  bucketKey: string
  label: string
}

/** Buckets tasks by due month (last 6) or due day (last 30). */
export function buildTrend(tasks: TaskRow[], now: Date, mode: 'monthly' | 'daily'): TrendPoint[] {
  const monthly = mode === 'monthly'
  const start = monthly ? startOfMonth(subMonths(now, 5)) : startOfDay(subDays(now, 29))
  const end = monthly ? endOfMonth(now) : endOfDay(now)

  const slots = monthly
    ? eachMonthOfInterval({ start, end })
    : eachDayOfInterval({ start, end })

  const keyFor = (d: Date) => (monthly ? format(d, 'yyyy-MM') : format(d, 'yyyy-MM-dd'))
  const labelFor = (d: Date) => (monthly ? format(d, 'MMM') : format(d, 'd MMM'))

  const points = new Map<string, TrendPoint>()
  for (const d of slots) {
    points.set(keyFor(d), { bucketKey: keyFor(d), label: labelFor(d), ...EMPTY_COUNTS })
  }

  for (const t of tasks) {
    if (!isCounted(t) || !t.deadline) continue
    const d = new Date(t.deadline)
    if (d < start || d > end) continue
    const p = points.get(keyFor(d))
    if (!p) continue
    const b = bucketOf(t, now)
    if (b) p[b] += 1
  }

  return Array.from(points.values())
}

/** True when a task's deadline falls inside the clicked trend bucket. */
export function matchesTrendBucket(t: TaskRow, bucketKey: string, monthly: boolean): boolean {
  if (!t.deadline) return false
  const d = new Date(t.deadline)
  return format(d, monthly ? 'yyyy-MM' : 'yyyy-MM-dd') === bucketKey
}

/* --------------------------------------------------------- needs attention */

export interface AttentionItem {
  id: string
  tone: 'red' | 'amber' | 'slate'
  title: string
  sub: string
}

export function buildAttention(tasks: TaskRow[], now: Date): AttentionItem[] {
  const items: AttentionItem[] = []
  const overdue = tasks.filter(t => isOverdueNow(t, now))

  // The single most overdue task.
  if (overdue.length) {
    const worst = overdue.reduce((a, b) =>
      new Date(a.deadline!) <= new Date(b.deadline!) ? a : b)
    const days = differenceInDays(now, new Date(worst.deadline!))
    items.push({
      id: `worst-${worst.id}`,
      tone: 'red',
      title: worst.title,
      sub: `Most overdue · ${days === 0 ? 'due today' : `${days} day${days === 1 ? '' : 's'} past due`} · ${personNameOf(worst)}`,
    })
  }

  // Anyone carrying three or more overdue tasks.
  const byPerson = new Map<string, number>()
  for (const t of overdue) {
    const n = personNameOf(t)
    byPerson.set(n, (byPerson.get(n) ?? 0) + 1)
  }
  for (const [name, n] of byPerson) {
    if (n >= 3) {
      items.push({
        id: `person-${name}`,
        tone: 'red',
        title: `${name} has ${n} overdue tasks`,
        sub: 'Workload is slipping — consider reassigning or rescheduling.',
      })
    }
  }

  // Anything more than a week past due.
  const stale = overdue.filter(t => differenceInDays(now, new Date(t.deadline!)) > 7)
  if (stale.length) {
    items.push({
      id: 'stale',
      tone: 'amber',
      title: `${stale.length} task${stale.length === 1 ? '' : 's'} over a week past due`,
      sub: 'These have stopped moving. Close them or move the date.',
    })
  }

  // Blocked work.
  const blocked = tasks.filter(t => t.status === 'blocked')
  if (blocked.length) {
    items.push({
      id: 'blocked',
      tone: 'slate',
      title: `${blocked.length} blocked task${blocked.length === 1 ? '' : 's'}`,
      sub: 'Waiting on something external — unblock or escalate.',
    })
  }

  return items.slice(0, 5)
}
