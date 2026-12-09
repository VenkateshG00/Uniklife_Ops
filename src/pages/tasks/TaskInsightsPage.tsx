import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutGrid, Activity, FileBarChart, X } from 'lucide-react'

import { Header } from '../../components/layout/Header'
import { SegmentedToggle } from '../../components/ui/SegmentedToggle'
import { useTasksByOrg } from '../../hooks/useTasks'
import { useProjects } from '../../hooks/useProjects'
import { useOrgTaskTagLinks } from '../../hooks/useTaskContent'
import { useTaskTags } from '../../hooks/useTaskAdmin'
import { useAuthStore } from '../../stores/authStore'
import { useUiStore } from '../../stores/uiStore'
import { cn } from '../../lib/utils'

import { InsightsFilters } from './insights/InsightsFilters'
import { StatCards, type InsightsStats } from './insights/StatCards'
import { NeedsAttention } from './insights/NeedsAttention'
import { DeliveryTrend, type TrendMode } from './insights/DeliveryTrend'
import { PeoplePanel, type PeopleMetric } from './insights/PeoplePanel'
import { ProjectsPanel } from './insights/ProjectsPanel'
import { WhereWorkGoes, type WorkDimension } from './insights/WhereWorkGoes'
import type { TaskRow, RangeKey } from './insights/types'
import {
  resolveRange, rangeLabel as labelForRange, describeRange, inRange,
  isCounted, isOpen, isClosed, isOverdueNow, bucketOf,
  groupBy, personNameOf, buildPeople, sortPeople,
  groupByProject, projectGroupKeyOf, projectsOnTrack, type ProjectRef,
  buildTrend, matchesTrendBucket, buildAttention,
  indexTagsByTask, groupByTag, matchesTagGroup, UNTAGGED,
} from './insights/compute'

type Tab = 'dashboard' | 'activity' | 'reports'
type Scope = 'team' | 'me'

const TABS: { value: Tab; label: string; icon: typeof LayoutGrid }[] = [
  { value: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { value: 'activity', label: 'Activity', icon: Activity },
  { value: 'reports', label: 'Reports', icon: FileBarChart },
]

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  completed: 'Completed',
  overdue: 'Overdue',
  blocked: 'Blocked',
  cancelled: 'Cancelled',
}

export function TaskInsightsPage() {
  const navigate = useNavigate()
  const userId = useAuthStore(s => s.user?.id)
  const dark = useUiStore(s => s.darkMode)
  // Analytics counts sub-tasks: they are real work, even though the task
  // lists hide them behind their parent.
  const { data: rawTasks = [], isLoading } = useTasksByOrg({ includeSubtasks: true })
  const { data: tagLinks = [] } = useOrgTaskTagLinks()
  const { data: workspaceTags = [] } = useTaskTags()
  // Active projects only — the "on track" denominator should match the sidebar.
  const { data: rawProjects = [] } = useProjects()

  const [tab, setTab] = useState<Tab>('dashboard')
  const [scope, setScope] = useState<Scope>('team')
  const [range, setRange] = useState<RangeKey>('thisMonth')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [priority, setPriority] = useState('all')
  const [person, setPerson] = useState('all')

  const [trendMode, setTrendMode] = useState<TrendMode>('monthly')
  const [trendBucket, setTrendBucket] = useState<string | null>(null)
  const [peopleMetric, setPeopleMetric] = useState<PeopleMetric>('overdue')
  const [dimension, setDimension] = useState<WorkDimension>('categories')
  const [selectedProject, setSelectedProject] = useState('all')
  const [selectedGroup, setSelectedGroup] = useState('all')

  // Stable per mount so the derivations below are not recomputed every render.
  const now = useMemo(() => new Date(), [])
  const tasks = rawTasks as TaskRow[]
  const projects = rawProjects as ProjectRef[]

  /** task_id -> its tags. One org-wide query, joined here rather than per row. */
  const tagsByTask = useMemo(() => indexTagsByTask(tagLinks), [tagLinks])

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

  /** scope + priority + assignee — applied everywhere, including "right now" figures. */
  const baseTasks = useMemo(() => tasks.filter(t => {
    if (!isCounted(t)) return false
    if (scope === 'me' && t.assigned_to_id !== userId) return false
    if (priority !== 'all' && t.priority !== priority) return false
    if (person !== 'all' && personNameOf(t) !== person) return false
    return true
  }), [tasks, scope, userId, priority, person])

  /** Adds the date range, which keys on deadline. */
  const rangedTasks = useMemo(
    () => baseTasks.filter(t => inRange(t, interval)),
    [baseTasks, interval],
  )

  /** Adds the click-through focus from the trend chart and the group panels. */
  const focusTasks = useMemo(() => rangedTasks.filter(t => {
    if (trendBucket && !matchesTrendBucket(t, trendBucket, trendMode === 'monthly')) return false
    if (selectedProject !== 'all' && projectGroupKeyOf(t) !== selectedProject) return false
    if (selectedGroup !== 'all') {
      if (dimension === 'tags') {
        if (!matchesTagGroup(t, selectedGroup, tagsByTask)) return false
      } else {
        const key = dimension === 'status' ? t.status : (t.category || 'Uncategorised')
        if (key !== selectedGroup) return false
      }
    }
    return true
  }), [rangedTasks, trendBucket, trendMode, selectedProject, selectedGroup, dimension, tagsByTask])

  const stats: InsightsStats = useMemo(() => {
    const openNow = baseTasks.filter(isOpen).length
    const overdueNow = baseTasks.filter(t => isOverdueNow(t, now)).length

    const dueInRange = rangedTasks.filter(t => !!t.deadline)
    const completedInRange = dueInRange.filter(isClosed).length
    const onTimeInRange = dueInRange.filter(t => bucketOf(t, now) === 'onTime').length

    const { onTrack, total } = projectsOnTrack(baseTasks, now, projects)

    return {
      openNow,
      openOverduePct: openNow ? Math.round((overdueNow / openNow) * 100) : 0,
      overdueNow,
      // Undefined until something has actually been delivered, so 0-of-1 reads "—" not "0%".
      deliveredPct: completedInRange ? Math.round((onTimeInRange / completedInRange) * 100) : null,
      deliveredCompleted: completedInRange,
      deliveredDue: dueInRange.length,
      projectsOnTrack: onTrack,
      projectsTotal: total,
    }
  }, [baseTasks, rangedTasks, now, projects])

  const attention = useMemo(() => buildAttention(baseTasks, now), [baseTasks, now])
  const trend = useMemo(() => buildTrend(baseTasks, now, trendMode), [baseTasks, now, trendMode])

  const people = useMemo(
    () => sortPeople(buildPeople(focusTasks, now), peopleMetric),
    [focusTasks, now, peopleMetric],
  )

  // Empty projects are only worth a row when the view is not date-scoped —
  // otherwise every project with nothing due this month would pad the list.
  const projectRows = useMemo(
    () => groupByProject(focusTasks, now, projects, range === 'allTime'),
    [focusTasks, now, projects, range],
  )

  const workRows = useMemo(() => {
    if (dimension === 'tags') return groupByTag(focusTasks, now, tagsByTask)
    if (dimension === 'status') {
      return groupBy(focusTasks, now, t => t.status, k => STATUS_LABEL[k] ?? k)
    }
    return groupBy(focusTasks, now, t => t.category || 'Uncategorised')
  }, [focusTasks, now, dimension, tagsByTask])

  const chips: { key: string; label: string; clear: () => void }[] = []
  if (trendBucket) {
    const point = trend.find(p => p.bucketKey === trendBucket)
    chips.push({ key: 'trend', label: `Filtered to ${point?.label ?? trendBucket}`, clear: () => setTrendBucket(null) })
  }
  if (selectedProject !== 'all') {
    // The key is a project uuid or an `event:` prefix, so resolve to a name.
    const row = projectRows.find(r => r.key === selectedProject)
    const label = row?.name
      ?? projects.find(p => p.id === selectedProject)?.name
      ?? (selectedProject.startsWith('event:') ? selectedProject.slice(6) : 'Unknown')
    chips.push({
      key: 'project',
      label: `${row?.badge === 'Event' ? 'Event' : 'Project'}: ${label}`,
      clear: () => setSelectedProject('all'),
    })
  }
  if (selectedGroup !== 'all') {
    // For tags the key is a uuid, so resolve it to a name rather than show the id.
    const dimName = dimension === 'status' ? 'Status' : dimension === 'tags' ? 'Tag' : 'Category'
    const groupName = dimension === 'tags'
      ? (selectedGroup === UNTAGGED
          ? 'Untagged'
          : workRows.find(r => r.key === selectedGroup)?.name
            ?? workspaceTags.find(t => t.id === selectedGroup)?.name
            ?? 'Unknown tag')
      : (STATUS_LABEL[selectedGroup] ?? selectedGroup)
    chips.push({ key: 'group', label: `${dimName}: ${groupName}`, clear: () => setSelectedGroup('all') })
  }

  return (
    <>
      <Header title="Overview" />

      <main className="p-4 md:p-6 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-700 -mb-1">
          {TABS.map(t => {
            const active = t.value === tab
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setTab(t.value)}
                className={cn(
                  'inline-flex items-center gap-2 px-3 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors',
                  active
                    ? 'border-brand-600 text-brand-600 dark:text-brand-400 dark:border-brand-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                <t.icon className="w-4 h-4" /> {t.label}
              </button>
            )
          })}
        </div>

        {tab !== 'dashboard' ? (
          <div className="py-24 text-center text-sm text-slate-400 dark:text-slate-500">
            Coming in a later phase.
          </div>
        ) : (
          <>
            {/* Insights header */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Insights</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  How the team is delivering, and where to step in.
                </p>
              </div>
              <SegmentedToggle<Scope>
                options={[{ value: 'team', label: 'Team' }, { value: 'me', label: 'Me' }]}
                value={scope}
                onChange={setScope}
              />
            </div>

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

            {isLoading ? (
              <div className="py-24 text-center text-sm text-slate-400 dark:text-slate-500">
                Loading task data…
              </div>
            ) : (
              <>
                <StatCards stats={stats} rangeLabel={rangeLabel} />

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
                    onViewAll={() => navigate('/tasks/team')}
                    dark={dark}
                  />
                  <ProjectsPanel
                    rows={projectRows}
                    rangeLabel={rangeLabel}
                    selectedGroup={selectedProject}
                    onSelectGroup={setSelectedProject}
                    onOpenProject={id => navigate(`/tasks/projects/${id}`)}
                    onViewAll={() => navigate('/tasks/projects')}
                  />
                </div>

                <WhereWorkGoes
                  rows={workRows}
                  dimension={dimension}
                  onDimensionChange={d => { setDimension(d); setSelectedGroup('all') }}
                  rangeLabel={rangeLabel}
                  selectedGroup={selectedGroup}
                  onSelectGroup={setSelectedGroup}
                  hasTags={workspaceTags.length > 0}
                  onManageTags={() => navigate('/tasks/settings')}
                />
              </>
            )}
          </>
        )}
      </main>
    </>
  )
}
