import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BarChart3, Activity, X } from 'lucide-react'
import { ProjectActivityTimeline } from './ProjectActivityTimeline'

import { cn } from '../../lib/utils'
import { useUiStore } from '../../stores/uiStore'
import { useProjectTasks } from '../../hooks/useTasks'
import { useProjectSteps } from '../../hooks/useProjects'

import { InsightsFilters } from '../tasks/insights/InsightsFilters'
import { StatCards, type InsightsStats } from '../tasks/insights/StatCards'
import { NeedsAttention } from '../tasks/insights/NeedsAttention'
import { DeliveryTrend, type TrendMode } from '../tasks/insights/DeliveryTrend'
import { PeoplePanel, type PeopleMetric } from '../tasks/insights/PeoplePanel'
import { WhereWorkGoes, type WorkDimension } from '../tasks/insights/WhereWorkGoes'
import { GroupBarRow, Legend } from '../tasks/insights/SegmentedBar'
import { CARD, BUCKET_LEGEND, type TaskRow, type RangeKey, type GroupRow } from '../tasks/insights/types'
import {
  resolveRange, rangeLabel as labelForRange, describeRange, inRange,
  isCounted, isOpen, isClosed, isOverdueNow, bucketOf,
  groupBy, personNameOf, buildPeople, sortPeople,
  buildTrend, matchesTrendBucket, buildAttention,
} from '../tasks/insights/compute'

type SubTab = 'analytics' | 'activity'

const UNASSIGNED_STEP = 'no-step'

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  completed: 'Completed',
  overdue: 'Overdue',
  blocked: 'Blocked',
  cancelled: 'Cancelled',
}

/** Project tasks carry project_step_id; the org-level page groups by event instead. */
type ProjectTaskRow = TaskRow & { project_step_id?: string | null }

export function ProjectInsightsPage() {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const dark = useUiStore(s => s.darkMode)

  // Analytics counts sub-tasks — they are real work.
  const { data: rawTasks = [], isLoading } = useProjectTasks(projectId, { includeSubtasks: true })
  const { data: steps = [] } = useProjectSteps(projectId)

  const [tab, setTab] = useState<SubTab>('analytics')
  const [range, setRange] = useState<RangeKey>('thisMonth')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [priority, setPriority] = useState('all')
  const [person, setPerson] = useState('all')

  const [trendMode, setTrendMode] = useState<TrendMode>('monthly')
  const [trendBucket, setTrendBucket] = useState<string | null>(null)
  const [peopleMetric, setPeopleMetric] = useState<PeopleMetric>('overdue')
  const [dimension, setDimension] = useState<WorkDimension>('categories')
  const [selectedStep, setSelectedStep] = useState('all')
  const [selectedGroup, setSelectedGroup] = useState('all')

  // Stable per mount so the derivations are not recomputed every render.
  const now = useMemo(() => new Date(), [])
  const tasks = rawTasks as ProjectTaskRow[]

  const stepNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of steps as { id: string; name: string }[]) map.set(s.id, s.name)
    return map
  }, [steps])

  const stepKeyOf = useMemo(
    () => (t: ProjectTaskRow) => t.project_step_id ?? UNASSIGNED_STEP,
    [],
  )
  const stepLabelOf = useMemo(
    () => (key: string) => (key === UNASSIGNED_STEP ? 'No step' : stepNameById.get(key) ?? 'Unknown step'),
    [stepNameById],
  )

  const peopleOptions = useMemo(() => {
    const set = new Set<string>()
    for (const t of tasks) if (isCounted(t)) set.add(personNameOf(t))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [tasks])

  const interval = useMemo(
    () => resolveRange(range, now, customStart, customEnd),
    [range, now, customStart, customEnd],
  )
  const rangeLabel = labelForRange(range, interval)

  /** priority + assignee — applied everywhere, including the "right now" figures. */
  const baseTasks = useMemo(() => tasks.filter(t => {
    if (!isCounted(t)) return false
    if (priority !== 'all' && t.priority !== priority) return false
    if (person !== 'all' && personNameOf(t) !== person) return false
    return true
  }), [tasks, priority, person])

  const rangedTasks = useMemo(
    () => baseTasks.filter(t => inRange(t, interval)),
    [baseTasks, interval],
  )

  const focusTasks = useMemo(() => rangedTasks.filter(t => {
    if (trendBucket && !matchesTrendBucket(t, trendBucket, trendMode === 'monthly')) return false
    if (selectedStep !== 'all' && stepKeyOf(t) !== selectedStep) return false
    if (selectedGroup !== 'all') {
      const key = dimension === 'status' ? t.status : (t.category || 'Uncategorised')
      if (key !== selectedGroup) return false
    }
    return true
  }), [rangedTasks, trendBucket, trendMode, selectedStep, selectedGroup, dimension, stepKeyOf])

  const stats: InsightsStats = useMemo(() => {
    const openNow = baseTasks.filter(isOpen).length
    const overdueNow = baseTasks.filter(t => isOverdueNow(t, now)).length

    const dueInRange = rangedTasks.filter(t => !!t.deadline)
    const completedInRange = dueInRange.filter(isClosed).length
    const onTimeInRange = dueInRange.filter(t => bucketOf(t, now) === 'onTime').length

    // The org page counts events on track; here the equivalent unit is a step.
    const byStep = new Map<string, boolean>()
    for (const t of baseTasks) {
      const key = stepKeyOf(t)
      byStep.set(key, (byStep.get(key) ?? false) || isOverdueNow(t, now))
    }

    return {
      openNow,
      openOverduePct: openNow ? Math.round((overdueNow / openNow) * 100) : 0,
      overdueNow,
      deliveredPct: completedInRange ? Math.round((onTimeInRange / completedInRange) * 100) : null,
      deliveredCompleted: completedInRange,
      deliveredDue: dueInRange.length,
      // Inside a project the "on track" unit is the step, not the project;
      // the shared StatCards contract names these fields generically.
      projectsOnTrack: Array.from(byStep.values()).filter(bad => !bad).length,
      projectsTotal: byStep.size,
    }
  }, [baseTasks, rangedTasks, now, stepKeyOf])

  const attention = useMemo(() => buildAttention(baseTasks, now), [baseTasks, now])
  const trend = useMemo(() => buildTrend(baseTasks, now, trendMode), [baseTasks, now, trendMode])

  const people = useMemo(
    () => sortPeople(buildPeople(focusTasks, now), peopleMetric),
    [focusTasks, now, peopleMetric],
  )

  const stepRows: GroupRow[] = useMemo(
    () => groupBy(focusTasks, now, stepKeyOf, stepLabelOf),
    [focusTasks, now, stepKeyOf, stepLabelOf],
  )

  const workRows = useMemo(() => {
    if (dimension === 'status') {
      return groupBy(focusTasks, now, t => t.status, k => STATUS_LABEL[k] ?? k)
    }
    // Tags exist at workspace level; the project view keeps to categories and status.
    return groupBy(focusTasks, now, t => t.category || 'Uncategorised')
  }, [focusTasks, now, dimension])

  const chips: { key: string; label: string; clear: () => void }[] = []
  if (trendBucket) {
    const point = trend.find(p => p.bucketKey === trendBucket)
    chips.push({ key: 'trend', label: `Filtered to ${point?.label ?? trendBucket}`, clear: () => setTrendBucket(null) })
  }
  if (selectedStep !== 'all') {
    chips.push({ key: 'step', label: `Step: ${stepLabelOf(selectedStep)}`, clear: () => setSelectedStep('all') })
  }
  if (selectedGroup !== 'all') {
    const dimName = dimension === 'status' ? 'Status' : 'Category'
    const groupName = dimension === 'status' ? (STATUS_LABEL[selectedGroup] ?? selectedGroup) : selectedGroup
    chips.push({ key: 'group', label: `${dimName}: ${groupName}`, clear: () => setSelectedGroup('all') })
  }

  const hasTasks = tasks.length > 0

  const tabBtn = (value: SubTab, label: string, Icon: typeof BarChart3) => (
    <button
      key={value}
      type="button"
      onClick={() => setTab(value)}
      className={cn(
        'inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors',
        tab === value
          ? 'bg-slate-100 text-slate-900 dark:bg-slate-700 dark:text-slate-100'
          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
      )}
    >
      <Icon className="w-4 h-4" /> {label}
    </button>
  )

  return (
    <main className="p-4 md:p-6 flex flex-col gap-4 max-w-[1600px] w-full mx-auto">
      <div className="flex items-center gap-1">
        {tabBtn('analytics', 'Analytics', BarChart3)}
        {tabBtn('activity', 'Activity', Activity)}
      </div>

      {tab === 'activity' ? (
        <ProjectActivityTimeline
          projectId={projectId}
          onOpenTask={() => navigate(`/tasks/projects/${projectId}`)}
        />
      ) : isLoading ? (
        <div className="py-24 text-center text-sm text-slate-400 dark:text-slate-500">Loading task data…</div>
      ) : !hasTasks ? (
        <div className={cn(CARD, 'py-24 text-center')}>
          <BarChart3 className="w-8 h-8 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No tasks in this project yet. Create tasks to see analytics.
          </p>
        </div>
      ) : (
        <>
          <InsightsFilters
            range={range}
            onRangeChange={setRange}
            customStart={customStart}
            customEnd={customEnd}
            onCustomStart={setCustomStart}
            onCustomEnd={setCustomEnd}
            priority={priority}
            onPriorityChange={setPriority}
            person={person}
            onPersonChange={setPerson}
            people={peopleOptions}
            description={describeRange(interval)}
          />

          {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {chips.map(c => (
                <button
                  key={c.key}
                  type="button"
                  aria-label={`Clear filter: `}
                  onClick={c.clear}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 text-brand-700 px-3 py-1 text-xs font-semibold hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 dark:hover:bg-brand-900/50"
                >

                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {/* Inside a project the "on track" unit is the step, not the project. */}
          <StatCards
            stats={stats}
            rangeLabel={rangeLabel}
            onTrackUnit={{ plural: 'Steps', singular: 'step' }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <NeedsAttention items={attention} />
            <DeliveryTrend
              data={trend}
              mode={trendMode}
              onModeChange={m => { setTrendMode(m); setTrendBucket(null) }}
              onSelectBucket={key => setTrendBucket(key === trendBucket ? null : key)}
              dark={dark}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <PeoplePanel
              rows={people}
              metric={peopleMetric}
              onMetricChange={setPeopleMetric}
              rangeLabel={rangeLabel}
              selectedPerson={person}
              onSelectPerson={setPerson}
              onViewAll={() => navigate(`/tasks/projects/${projectId}`)}
              dark={dark}
            />
            <StepsPanel
              rows={stepRows}
              rangeLabel={rangeLabel}
              selectedStep={selectedStep}
              onSelectStep={setSelectedStep}
            />
          </div>

          <WhereWorkGoes
            rows={workRows}
            dimension={dimension}
            onDimensionChange={setDimension}
            rangeLabel={rangeLabel}
            selectedGroup={selectedGroup}
            onSelectGroup={key => setSelectedGroup(key === selectedGroup ? 'all' : key)}
            hasTags={false}
          />
        </>
      )}
    </main>
  )
}

/** The project equivalent of the org page's Events panel. */
function StepsPanel({
  rows, rangeLabel, selectedStep, onSelectStep,
}: {
  rows: GroupRow[]
  rangeLabel: string
  selectedStep: string
  onSelectStep: (key: string) => void
}) {
  return (
    <div className={cn(CARD, 'p-5 min-w-0')}>
      <div className="min-w-0">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Steps</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Progress and overdue work · {rangeLabel}. Click a step to focus the page on it.
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-12">
          No task data for this range.
        </p>
      ) : (
        <>
          <div className="mt-3">
            {rows.map(r => (
              <GroupBarRow
                key={r.key}
                row={r}
                selected={r.key === selectedStep}
                onSelect={key => onSelectStep(key === selectedStep ? 'all' : key)}
              />
            ))}
          </div>
          <Legend items={BUCKET_LEGEND} className="mt-3" />
        </>
      )}
    </div>
  )
}
