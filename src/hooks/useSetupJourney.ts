import { useMemo } from 'react'
import { useEvents, useOperationPlans } from './useEvents'
import { useTasksByOrg } from './useTasks'
import { calcReadinessPct } from '../lib/utils'
import type { JourneyStep } from '../components/ui/SetupJourney'

/**
 * Derives the onboarding journey steps from real workspace state.
 *
 * Shared by the Dashboard and the Tasks module so the two can never disagree
 * about whether a step is done. Every query here is already in flight
 * elsewhere on both pages, so React Query dedupes and this costs no extra
 * network.
 */
export type JourneyKey = 'events' | 'team' | 'finance' | 'tasks'

export const JOURNEY_OPTIONS: { value: JourneyKey; label: string }[] = [
  { value: 'events',  label: 'Events & operations' },
  { value: 'tasks',   label: 'Tasks & projects' },
  { value: 'team',    label: 'Team & staff' },
  { value: 'finance', label: 'Budget & finance' },
]

export function journeyLabel(key: JourneyKey) {
  return JOURNEY_OPTIONS.find(o => o.value === key)?.label ?? 'Getting started'
}

export interface SetupJourneyResult {
  steps: JourneyStep[]
  completeCount: number
  totalCount: number
  /** True once every step is done — callers hide the card at that point. */
  allComplete: boolean
  eyebrow: string
}

export function useSetupJourney(journey: JourneyKey): SetupJourneyResult {
  const { data: events = [] } = useEvents()
  const { data: plans = [] } = useOperationPlans()
  const { data: tasks = [] } = useTasksByOrg()

  const steps = useMemo<JourneyStep[]>(() => {
    const evts = events as any[]
    const allTasks = tasks as any[]
    const allPlans = plans as any[]

    const done = (ok: boolean): JourneyStep['status'] => (ok ? 'complete' : 'upcoming')
    const liveEvents = evts.filter(e => e.status !== 'cancelled')
    const assignees = new Set(allTasks.map(t => t.assigned_to_id).filter(Boolean))

    if (journey === 'tasks') {
      const hasTask = allTasks.length > 0
      const hasShared = allTasks.some(t => t.assigned_to_id)
      const hasTeam = assignees.size > 1
      const hasClosed = allTasks.some(t => t.status === 'completed')
      return [
        { id: 'ws', title: 'Workspace ready', description: 'Your workspace is active.', status: 'complete', badgeLabel: 'Complete' },
        {
          id: 'task',
          title: 'Create a shared task',
          description: 'A shared task exists in this workspace.',
          status: done(hasTask),
          badgeLabel: hasTask ? 'Complete' : 'Up next',
        },
        {
          id: 'team',
          title: 'Bring in your team',
          description: 'Share an invite link or add someone by email.',
          status: hasTeam ? 'complete' : hasTask ? 'waiting' : 'upcoming',
          badgeLabel: hasTeam ? 'Complete' : 'Waiting for teammate',
        },
        {
          id: 'finish',
          title: 'Finish a task',
          description: 'Complete a shared task to get your first win.',
          status: hasClosed ? 'complete' : hasShared ? 'upcoming' : 'waiting',
          badgeLabel: hasClosed ? 'Complete' : hasShared ? 'Up next' : 'Waiting for a task',
        },
      ]
    }

    if (journey === 'team') {
      const hasTeam = assignees.size > 1
      const hasAssigned = allTasks.some(t => t.assigned_to_id)
      return [
        { id: 'ws', title: 'Workspace ready', description: 'Your workspace is active.', status: 'complete', badgeLabel: 'Complete' },
        { id: 'staff', title: 'Add your team', description: 'Invite staff or create them directly.', status: done(hasTeam), badgeLabel: hasTeam ? 'Complete' : 'Up next' },
        { id: 'assign', title: 'Assign work', description: 'Give a task an owner and a deadline.', status: hasAssigned ? 'complete' : hasTeam ? 'upcoming' : 'waiting', badgeLabel: hasAssigned ? 'Complete' : hasTeam ? 'Up next' : 'Waiting for team' },
        { id: 'roles', title: 'Set roles', description: 'Control who can approve and edit.', status: hasAssigned ? 'upcoming' : 'waiting', badgeLabel: hasAssigned ? 'Up next' : 'Waiting' },
      ]
    }

    if (journey === 'finance') {
      const hasBudget = liveEvents.length > 0
      return [
        { id: 'ws', title: 'Workspace ready', description: 'Your workspace is active.', status: 'complete', badgeLabel: 'Complete' },
        { id: 'event', title: 'Create an event', description: 'Budgets attach to an event.', status: done(hasBudget), badgeLabel: hasBudget ? 'Complete' : 'Up next' },
        { id: 'budget', title: 'Add budget lines', description: 'Plan costs with GST and vendors.', status: hasBudget ? 'upcoming' : 'waiting', badgeLabel: hasBudget ? 'Up next' : 'Waiting for event' },
        { id: 'pnl', title: 'Review P&L', description: 'Track revenue against spend.', status: 'waiting', badgeLabel: 'Waiting' },
      ]
    }

    // events
    const hasEvent = liveEvents.length > 0
    const hasPlan = allPlans.length > 0
    const hasReady = allPlans.some(p => {
      const items = (p.event_checklist_items ?? []) as { status: string; is_critical: boolean }[]
      if (!items.length) return false
      const doneCount = items.filter(i => i.status === 'at_venue').length
      const critical = items.filter(i => i.is_critical)
      const critDone = critical.filter(i => i.status === 'at_venue').length
      return calcReadinessPct(items.length, doneCount, critical.length, critDone) >= 100
    })
    return [
      { id: 'ws', title: 'Workspace ready', description: 'Your workspace is active.', status: 'complete', badgeLabel: 'Complete' },
      { id: 'event', title: 'Create an event', description: 'An event exists in this workspace.', status: done(hasEvent), badgeLabel: hasEvent ? 'Complete' : 'Up next' },
      { id: 'plan', title: 'Build an operation plan', description: 'Add a checklist and assign owners.', status: hasPlan ? 'complete' : hasEvent ? 'upcoming' : 'waiting', badgeLabel: hasPlan ? 'Complete' : hasEvent ? 'Up next' : 'Waiting for event' },
      { id: 'ready', title: 'Reach full readiness', description: 'Get every critical item verified at venue.', status: hasReady ? 'complete' : hasPlan ? 'upcoming' : 'waiting', badgeLabel: hasReady ? 'Complete' : hasPlan ? 'Up next' : 'Waiting for plan' },
    ]
  }, [journey, events, plans, tasks])

  const completeCount = steps.filter(s => s.status === 'complete').length

  return {
    steps,
    completeCount,
    totalCount: steps.length,
    allComplete: steps.length > 0 && completeCount === steps.length,
    eyebrow: `Get started · ${journeyLabel(journey)}`,
  }
}
