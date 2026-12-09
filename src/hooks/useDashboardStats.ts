import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { startOfWeek, isAfter, subDays } from 'date-fns'
import { useEvents, useOperationPlans } from './useEvents'
import { useTasksByOrg } from './useTasks'
import { useShortagesByOrg } from './useShortages'
import { useAuthStore } from '../stores/authStore'
import { supabase } from '../lib/supabase'
import { calcReadinessPct } from '../lib/utils'

function useOrgBudgetItems() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['budget-items-org', orgId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_budget_items')
        .select('planned_amount, actual_amount')
        .eq('organization_id', orgId!)
      if (error) throw error
      return data as { planned_amount: number; actual_amount: number }[]
    },
    enabled: !!orgId,
    staleTime: 60_000,
  })
}

export function useDashboardStats() {
  const userId = useAuthStore(s => s.user?.id)
  const { data: events, isLoading: eventsLoading } = useEvents()
  const { data: plans, isLoading: plansLoading } = useOperationPlans()
  // Counts all work so the Dashboard and Insights never report different
  // totals for the same thing. The task lists still nest sub-tasks away.
  const { data: allTasks, isLoading: tasksLoading } = useTasksByOrg({ includeSubtasks: true })
  const { data: allShortages, isLoading: shortagesLoading } = useShortagesByOrg()
  const { data: budgetItems, isLoading: budgetLoading } = useOrgBudgetItems()

  const now = useMemo(() => new Date(), [])
  const weekStart = useMemo(() => startOfWeek(now, { weekStartsOn: 1 }), [now])
  const thirtyDaysAgo = useMemo(() => subDays(now, 30), [now])

  return useMemo(() => {
    const evts = (events ?? []) as any[]
    const tasks = (allTasks ?? []) as any[]
    const shortages = (allShortages ?? []) as any[]
    const budget = budgetItems ?? []
    const opPlans = (plans ?? []) as any[]

    const activeEvents = evts.filter(e => e.status === 'active')
    const completedEvents = evts.filter(e => e.status === 'completed')
    const upcomingEvents = activeEvents.filter(e => new Date(e.start_datetime) >= now)

    const completedTasks = tasks.filter(t => t.status === 'completed')
    const overdueTasks = tasks.filter(t =>
      t.deadline && !['completed', 'cancelled'].includes(t.status) && new Date(t.deadline) < now
    )
    const myTasks = tasks.filter(t =>
      t.assigned_to_id === userId && !['completed', 'cancelled'].includes(t.status)
    )
    const taskCompletionRate = tasks.length > 0
      ? Math.round((completedTasks.length / tasks.length) * 100)
      : 0

    const openShortages = shortages.filter((s: any) => s.status === 'pending').length
    const resolvedShortages = shortages.filter((s: any) =>
      ['approved', 'rejected', 'fulfilled'].includes(s.status)
    ).length

    const readinessValues = opPlans
      .filter(p => {
        const ev = p.events
        return ev && ev.status === 'active' && new Date(ev.start_datetime) >= now
      })
      .map(p => {
        const items = (p.event_checklist_items ?? []) as { status: string; is_critical: boolean }[]
        if (!items.length) return 100
        const done = items.filter(i => i.status === 'at_venue').length
        const critical = items.filter(i => i.is_critical)
        const critDone = critical.filter(i => i.status === 'at_venue').length
        return calcReadinessPct(items.length, done, critical.length, critDone)
      })
    const avgReadiness = readinessValues.length > 0
      ? Math.round(readinessValues.reduce((a, b) => a + b, 0) / readinessValues.length)
      : 100

    const totalBudgeted = budget.reduce((s, b) => s + (b.planned_amount ?? 0), 0)
    const totalSpent = budget.reduce((s, b) => s + (b.actual_amount ?? 0), 0)
    const budgetUtilization = totalBudgeted > 0
      ? Math.round((totalSpent / totalBudgeted) * 100)
      : 0

    const eventsThisWeek = activeEvents.filter(e =>
      isAfter(new Date(e.start_datetime), weekStart) && new Date(e.start_datetime) <= now
    ).length
    const tasksCompletedThisWeek = completedTasks.filter(t =>
      t.completed_at && isAfter(new Date(t.completed_at), weekStart)
    ).length

    const tasksCompletedLast30 = completedTasks.filter(t =>
      t.completed_at && isAfter(new Date(t.completed_at), thirtyDaysAgo)
    ).length
    const totalTasksLast30 = tasks.filter(t =>
      t.created_at && isAfter(new Date(t.created_at), thirtyDaysAgo)
    ).length
    const taskTrend = totalTasksLast30 > 0
      ? Math.round((tasksCompletedLast30 / totalTasksLast30) * 100)
      : 0

    return {
      totalEvents: evts.filter(e => e.status !== 'cancelled').length,
      upcomingEvents: upcomingEvents.length,
      activeEvents: activeEvents.length,
      completedEvents: completedEvents.length,

      totalTasks: tasks.length,
      completedTasks: completedTasks.length,
      overdueTasks: overdueTasks.length,
      myTasks: myTasks.length,
      taskCompletionRate,

      openShortages,
      resolvedShortages,

      avgReadiness,

      totalBudgeted,
      totalSpent,
      budgetUtilization,

      eventsThisWeek,
      tasksCompletedThisWeek,

      taskTrend,

      isLoading: eventsLoading || plansLoading || tasksLoading || shortagesLoading || budgetLoading,
    }
  }, [events, plans, allTasks, allShortages, budgetItems, userId, now, weekStart, thirtyDaysAgo,
      eventsLoading, plansLoading, tasksLoading, shortagesLoading, budgetLoading])
}
