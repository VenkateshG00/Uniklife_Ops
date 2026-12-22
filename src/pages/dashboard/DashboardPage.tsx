import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { isToday, isSameDay, subDays, format } from 'date-fns'
import {
  RefreshCw, SlidersHorizontal, Plus, CheckCircle2, AlertTriangle, Clock,
  CalendarDays, ListChecks, Gauge, PackageX, MessageCircle,
  GraduationCap, FileText, Boxes, Users, Store, Wallet, LayoutTemplate,
  Ticket, UserCheck, ClipboardList, FileBarChart,
} from 'lucide-react'

import { Header } from '../../components/layout/Header'
import { SegmentedToggle } from '../../components/ui/SegmentedToggle'
import { SetupJourney } from '../../components/ui/SetupJourney'
import { useSetupJourney, JOURNEY_OPTIONS, type JourneyKey } from '../../hooks/useSetupJourney'
import { FocusCard, type FocusSuggestion } from '../../components/ui/FocusCard'
import { TodayPanel, type TodayItem } from '../../components/ui/TodayPanel'
import { StatusProgress, type StatusStat } from '../../components/ui/StatusProgress'
import { AppsGrid, type AppShortcut } from '../../components/ui/AppsGrid'
import { ImportantUpdates, type UpdateItem } from '../../components/ui/ImportantUpdates'
import { QuickActionsPanel, type QuickActionItem } from '../../components/ui/QuickActionsPanel'
import { WeeklyProgress } from '../../components/ui/WeeklyProgress'
import { TaskWidgets } from '../../components/dashboard/TaskWidgets'
import { CardSkeleton } from '../../components/ui/Skeleton'

import { useEvents, useOperationPlans } from '../../hooks/useEvents'
import { useTasksByOrg } from '../../hooks/useTasks'
import { useShortagesByOrg } from '../../hooks/useShortages'
import { useRecentActivity } from '../../hooks/useRealtime'
import { useAuthStore } from '../../stores/authStore'
import { timeAgo, calcReadinessPct } from '../../lib/utils'

type Scope = 'mine' | 'team'

function greeting(h: number) {
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function planReadiness(plan: any) {
  const items = (plan?.event_checklist_items ?? []) as { status: string; is_critical: boolean }[]
  if (!items.length) return 100
  const done = items.filter(i => i.status === 'at_venue').length
  const critical = items.filter(i => i.is_critical)
  const critDone = critical.filter(i => i.status === 'at_venue').length
  return calcReadinessPct(items.length, done, critical.length, critDone)
}

export function DashboardPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()

  const userId = useAuthStore(s => s.user?.id)
  const profile = useAuthStore(s => s.profile)
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] ?? 'there'

  const [scope, setScope] = useState<Scope>('mine')
  const [journey, setJourney] = useState<JourneyKey>('events')
  const [focusSource, setFocusSource] = useState('all')
  const [updateFilter, setUpdateFilter] = useState('all')
  const [range, setRange] = useState('7d')
  const [dismissed, setDismissed] = useState<string[]>([])

  const { data: events = [] } = useEvents()
  const { data: plans = [] } = useOperationPlans()
  // Includes sub-tasks so these figures match Insights. An overdue sub-task is
  // real work and should still surface in Focus.
  const { data: tasks = [], isLoading: tasksLoading } = useTasksByOrg({ includeSubtasks: true })
  const { data: shortages = [] } = useShortagesByOrg()
  const { data: activity = [] } = useRecentActivity()

  // Stable per mount so the heavy derivations below don't recompute every render.
  const now = useMemo(() => new Date(), [])

  const derived = useMemo(() => {
    const evts = events as any[]
    const allTasks = tasks as any[]
    const allShortages = shortages as any[]
    const allPlans = plans as any[]

    const scoped = scope === 'mine'
      ? allTasks.filter(t => t.assigned_to_id === userId)
      : allTasks

    const openTasks = scoped.filter(t => !['completed', 'cancelled'].includes(t.status))
    const dueToday = openTasks.filter(t => t.deadline && isToday(new Date(t.deadline)))
    const overdue = openTasks.filter(t => t.deadline && new Date(t.deadline) < now)
    const completed = allTasks.filter(t => t.status === 'completed')

    const openShortages = allShortages.filter(s => s.status === 'pending')

    const liveEvents = evts.filter(e => e.status !== 'cancelled')
    const upcoming = liveEvents.filter(e => new Date(e.start_datetime) >= now)
    const completedEvents = evts.filter(e => e.status === 'completed')
    const eventsToday = liveEvents.filter(e => isToday(new Date(e.start_datetime)))

    const upcomingPlans = allPlans.filter(p => {
      const ev = p.events
      return ev && ev.status !== 'cancelled' && new Date(ev.start_datetime) >= now
    })
    const readinessList = upcomingPlans
      .map(p => ({ plan: p, pct: planReadiness(p) }))
      .sort((a, b) => a.pct - b.pct)
    const avgReadiness = readinessList.length
      ? Math.round(readinessList.reduce((s, r) => s + r.pct, 0) / readinessList.length)
      : 100

    const assignees = new Set(allTasks.map(t => t.assigned_to_id).filter(Boolean))

    // streak: distinct days in the last 7 with at least one completion
    const streakDays = Array.from({ length: 7 }, (_, i) => subDays(now, i))
      .filter(d => completed.some(t => t.completed_at && isSameDay(new Date(t.completed_at), d)))
      .length

    const badges =
      (completed.length >= 10 ? 1 : 0) +
      (completed.length >= 50 ? 1 : 0) +
      (completed.length >= 100 ? 1 : 0) +
      (completedEvents.length >= 5 ? 1 : 0) +
      (completedEvents.length >= 20 ? 1 : 0)

    return {
      openTasks, dueToday, overdue, completed,
      openShortages, liveEvents, upcoming, completedEvents, eventsToday,
      readinessList, avgReadiness,
      teamSize: assignees.size,
      streakDays,
      level: Math.floor(completed.length / 10) + 1,
      badges,
    }
  }, [events, plans, tasks, shortages, scope, userId, now])

  /* ---------------- Setup journey ---------------- */
  // Shared with the Tasks module so the two can never disagree about progress.
  const { steps: journeySteps, eyebrow: journeyEyebrow } = useSetupJourney(journey)

  /* ---------------- Focus ---------------- */

  const focusSuggestions: FocusSuggestion[] = useMemo(() => {
    const out: FocusSuggestion[] = []

    if (derived.overdue.length) {
      const t = derived.overdue[0]
      out.push({
        id: 'overdue',
        eyebrow: 'DO THIS NEXT · OVERDUE',
        title: derived.overdue.length === 1
          ? `Clear the overdue task "${t.title}"`
          : `Clear ${derived.overdue.length} overdue tasks`,
        description: 'These passed their deadline. Close them or move the date so the plan stays honest.',
        why: 'Overdue work blocks everything scheduled behind it.',
        primaryAction: { label: 'Open tasks', onClick: () => navigate('/tasks') },
        onRemindLater: () => setDismissed(d => [...d, 'overdue']),
        onDismiss: () => setDismissed(d => [...d, 'overdue']),
      })
    }

    if (derived.openShortages.length) {
      out.push({
        id: 'shortage',
        eyebrow: 'DO THIS NEXT · APPROVAL',
        title: `Review ${derived.openShortages.length} shortage request${derived.openShortages.length > 1 ? 's' : ''}`,
        description: 'Field staff are waiting on a decision before they can proceed.',
        why: 'An unreviewed shortage stalls the venue team.',
        primaryAction: { label: 'Review shortages', onClick: () => navigate('/shortages') },
        onDismiss: () => setDismissed(d => [...d, 'shortage']),
      })
    }

    const weakest = derived.readinessList[0]
    if (weakest && weakest.pct < 70) {
      out.push({
        id: 'readiness',
        eyebrow: 'DO THIS NEXT · READINESS',
        title: `Raise readiness for ${weakest.plan.events?.title ?? 'an upcoming event'}`,
        description: `Currently at ${weakest.pct}%. Verify the remaining critical items.`,
        why: 'Readiness below 70% on an upcoming event is the usual cause of on-site failures.',
        primaryAction: { label: 'Open control centre', onClick: () => navigate(`/operations/${weakest.plan.id}`) },
        onDismiss: () => setDismissed(d => [...d, 'readiness']),
      })
    }

    if (derived.dueToday.length) {
      out.push({
        id: 'duetoday',
        eyebrow: 'DO THIS NEXT · DUE TODAY',
        title: `${derived.dueToday.length} task${derived.dueToday.length > 1 ? 's' : ''} due today`,
        description: 'Finish these before end of day to stay on schedule.',
        primaryAction: { label: 'Open tasks', onClick: () => navigate('/tasks') },
        onDismiss: () => setDismissed(d => [...d, 'duetoday']),
      })
    }

    const filtered = out.filter(s => !dismissed.includes(s.id))
    if (focusSource === 'all') return filtered
    return filtered.filter(s => s.id === focusSource)
  }, [derived, dismissed, focusSource, navigate])

  /* ---------------- Today ---------------- */

  const todayItems: TodayItem[] = useMemo(() => {
    const items: TodayItem[] = []

    derived.eventsToday.forEach(e => {
      items.push({
        id: `event-${e.id}`,
        label: e.title,
        sublabel: `Event · ${e.venue_name ?? 'Venue TBC'} · ${format(new Date(e.start_datetime), 'h:mm a')}`,
        tone: 'accent',
        onClick: () => navigate('/events'),
      })
    })

    derived.dueToday.forEach(t => {
      items.push({
        id: `task-${t.id}`,
        label: t.title,
        sublabel: 'Task · due today',
        tone: 'default',
        onClick: () => navigate('/tasks'),
      })
    })

    items.push({
      id: 'attendance',
      label: 'Attendance not started',
      tone: 'muted',
      actionLabel: 'Open attendance',
      onAction: () => navigate('/hrms'),
    })

    return items
  }, [derived, navigate])

  /* ---------------- Status & progress ---------------- */

  const stats: StatusStat[] = [
    {
      id: 'open',
      label: 'Open tasks',
      value: derived.openTasks.length,
      caption: scope === 'mine' ? 'Assigned to you' : 'Across the team',
      icon: ListChecks,
      tone: 'blue',
      onClick: () => navigate('/tasks'),
    },
    {
      id: 'due',
      label: 'Due today',
      value: derived.dueToday.length,
      caption: derived.dueToday.length ? 'Needs closing today' : 'Nothing due today',
      icon: CalendarDays,
      tone: 'green',
      onClick: () => navigate('/tasks'),
    },
    {
      id: 'readiness',
      label: 'Readiness',
      value: `${derived.avgReadiness}%`,
      caption: derived.readinessList.length
        ? `Across ${derived.readinessList.length} upcoming event${derived.readinessList.length > 1 ? 's' : ''}`
        : 'No upcoming events',
      icon: Gauge,
      tone: derived.avgReadiness >= 90 ? 'green' : derived.avgReadiness >= 70 ? 'amber' : 'purple',
      onClick: () => navigate('/operations'),
    },
    {
      id: 'shortages',
      label: 'Open shortages',
      value: derived.openShortages.length,
      caption: derived.openShortages.length ? 'Awaiting review' : 'All clear',
      icon: PackageX,
      tone: derived.openShortages.length ? 'amber' : 'slate',
      onClick: () => navigate('/shortages'),
    },
  ]

  /* ---------------- Apps ---------------- */

  const apps: AppShortcut[] = [
    { id: 'events', name: 'Events', icon: Ticket, tag: 'Pinned', onClick: () => navigate('/events') },
    { id: 'ops', name: 'Operations', icon: ClipboardList, tag: 'Pinned', onClick: () => navigate('/operations') },
    { id: 'tasks', name: 'Tasks', icon: CheckCircle2, tag: 'Pinned', onClick: () => navigate('/tasks') },
    { id: 'reports', name: 'Reports', icon: FileBarChart, tag: 'Pinned', onClick: () => navigate('/reports') },
    { id: 'inventory', name: 'Inventory', icon: Boxes, onClick: () => navigate('/inventory') },
    { id: 'staff', name: 'Staff', icon: Users, onClick: () => navigate('/staff') },
    { id: 'vendors', name: 'Vendors', icon: Store, onClick: () => navigate('/vendors') },
    { id: 'payments', name: 'Payments', icon: Wallet, onClick: () => navigate('/payments') },
    { id: 'templates', name: 'Templates', icon: LayoutTemplate, onClick: () => navigate('/templates') },
    { id: 'shortages', name: 'Shortages', icon: AlertTriangle, onClick: () => navigate('/shortages') },
    { id: 'attendees', name: 'Attendees', icon: UserCheck, onClick: () => navigate('/attendees') },
    { id: 'inbox', name: 'Inbox', icon: MessageCircle, tag: 'Soon', disabled: true },
    { id: 'docs', name: 'Docs', icon: FileText, tag: 'Soon', disabled: true },
    { id: 'lms', name: 'LMS', icon: GraduationCap, tag: 'Soon', disabled: true },
  ]

  /* ---------------- Updates ---------------- */

  const updates: UpdateItem[] = useMemo(() => {
    const mapped = (activity as any[]).map(a => ({
      id: a.id,
      title: a.action,
      body: a.entity_name ? `${a.actor_name} · ${a.entity_name}` : a.actor_name,
      source: 'Activity',
      timeAgo: timeAgo(a.created_at),
      onClick: () => navigate('/reports'),
    }))
    if (updateFilter === 'all') return mapped.slice(0, 8)
    return mapped.filter(u => u.source?.toLowerCase() === updateFilter).slice(0, 8)
  }, [activity, updateFilter, navigate])

  /* ---------------- Quick actions ---------------- */

  const quickActions: QuickActionItem[] = [
    { id: 'event', label: 'Create event', description: 'Set up a new event and venue', icon: Plus, tone: 'blue', onClick: () => navigate('/events') },
    { id: 'approvals', label: 'Review approvals', description: 'Clear work waiting on you', icon: CheckCircle2, tone: 'green', onClick: () => navigate('/operations') },
    { id: 'shortage', label: 'Report a shortage', description: 'Raise a material request', icon: AlertTriangle, tone: 'amber', onClick: () => navigate('/shortages') },
    { id: 'attendance', label: 'Clock in or out', description: 'Open your attendance workspace', icon: Clock, tone: 'purple', onClick: () => navigate('/hrms') },
  ]

  return (
    <>
      <Header title="Home" />

      <main className="p-4 md:p-6 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">

        {/* Greeting */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              {scope === 'mine' ? 'My work' : 'My team'} · {format(now, 'EEEE, d MMMM')}
            </p>
            <h1 className="text-3xl md:text-[34px] font-bold text-slate-900 dark:text-slate-100 mt-1 leading-tight">
              {greeting(now.getHours())}, {firstName}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SegmentedToggle<Scope>
              options={[{ value: 'mine', label: 'My work' }, { value: 'team', label: 'My team' }]}
              value={scope}
              onChange={setScope}
            />
            <button
              onClick={() => qc.invalidateQueries()}
              title="Refresh"
              className="w-9 h-9 rounded-xl border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 dark:border-slate-600 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/settings')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
            >
              <SlidersHorizontal className="w-4 h-4" /> Customize
            </button>
          </div>
        </div>

        {/* Setup journey */}
        <SetupJourney
          eyebrow={journeyEyebrow}
          title="A few steps to your first win"
          description="Continue where onboarding left off. Progress updates automatically."
          journeyOptions={JOURNEY_OPTIONS}
          journeyValue={journey}
          onJourneyChange={v => setJourney(v as JourneyKey)}
          steps={journeySteps}
          footerNote="Based on activity you can access. Steps and actions follow your permissions."
          primaryAction={{ label: 'Open events', onClick: () => navigate('/events') }}
          secondaryAction={{ label: 'View operations', onClick: () => navigate('/operations') }}
        />

        {/* Focus + Today */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 min-w-0">
            <FocusCard
              description="Ranked by deadline, impact, and what is waiting on you."
              sourceOptions={[
                { value: 'all', label: 'All sources' },
                { value: 'overdue', label: 'Overdue' },
                { value: 'shortage', label: 'Shortages' },
                { value: 'readiness', label: 'Readiness' },
                { value: 'duetoday', label: 'Due today' },
              ]}
              sourceValue={focusSource}
              onSourceChange={setFocusSource}
              suggestions={focusSuggestions}
              emptyMessage="Nothing needs your attention right now."
            />
          </div>
          <div className="min-w-0">
            <TodayPanel
              date={now}
              description="Events, tasks, reminders, shifts, and workspace activity."
              items={todayItems}
              onOpenCalendar={() => navigate('/calendar')}
            />
          </div>
        </div>

        {/* Status & progress */}
        <StatusProgress
          subtitle="Current status with a real, date-bound activity summary."
          stats={stats}
          rangeOptions={[
            { value: '7d', label: 'Last 7 days' },
            { value: '30d', label: 'Last 30 days' },
            { value: '90d', label: 'Last 90 days' },
          ]}
          rangeValue={range}
          onRangeChange={setRange}
          footerNote={`${derived.completed.length} tasks completed overall · ${derived.upcoming.length} upcoming events`}
        />

        {/* Task widgets */}
        {tasksLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : (
          <TaskWidgets tasks={tasks as any[]} userId={userId} scope={scope} />
        )}

        {/* Apps */}
        <AppsGrid
          subtitle="Stable shortcuts first; your complete permission-aware catalogue stays within reach."
          apps={apps}
          totalCount={apps.length}
          onOpenCatalogue={() => navigate('/settings')}
          onShowAll={() => navigate('/settings')}
        />

        {/* Updates + Quick actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 min-w-0">
            <ImportantUpdates
              subtitle="Information only — actionable work stays in Focus."
              updates={updates}
              filterOptions={[
                { value: 'all', label: 'All updates' },
                { value: 'activity', label: 'Activity' },
              ]}
              filterValue={updateFilter}
              onFilterChange={setUpdateFilter}
              onViewAll={() => navigate('/reports')}
              emptyMessage="No updates yet."
            />
          </div>
          <div className="min-w-0">
            <QuickActionsPanel actions={quickActions} />
          </div>
        </div>

        {/* Weekly progress */}
        <WeeklyProgress
          subtitle="Learning, streaks, badges, and challenges stay quiet until they are useful."
          level={derived.level}
          streakDays={derived.streakDays}
          badges={derived.badges}
          onViewProgress={() => navigate('/reports')}
        />

      </main>
    </>
  )
}
