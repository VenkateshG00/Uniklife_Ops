import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'

export interface StaffOption {
  id: string
  full_name: string
  role: string
  job_title: string | null
  /** 033: null until that migration lands, and for users with no auth email. */
  email?: string | null
}

export interface PlanOption {
  id: string
  event_id: string
  events: { title: string; start_datetime: string } | null
}

/** Assignable staff for the current organisation. */
export function useAssignableStaff() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['staff-list', orgId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        // 033: email is denormalised onto profiles for people pickers.
        .select('id, full_name, role, job_title, email')
        .eq('organization_id', orgId!)
        .eq('is_active', true)
        .in('role', ['event_manager', 'office_staff', 'onsite_staff', 'procurement_staff'])
        .order('full_name')
      if (error) throw error
      return data as StaffOption[]
    },
    enabled: !!orgId,
    staleTime: 60_000,
  })
}

/** Operation plans, used to attach a task to an event. */
export function useTaskPlanOptions() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['plans-list', orgId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_operation_plans')
        .select('id, event_id, events(title, start_datetime)')
        .eq('organization_id', orgId!)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as unknown as PlanOption[]
    },
    enabled: !!orgId,
    staleTime: 60_000,
  })
}
