import { supabase } from '../lib/supabase'
import type { LeaveRequest, Shift, OrgHoliday } from '../types'

export const orgHolidaysService = {
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('org_holidays')
      .select('*')
      .eq('organization_id', organizationId)
      .order('date', { ascending: true })
    if (error) throw error
    return data as OrgHoliday[]
  },

  async create(payload: Pick<OrgHoliday, 'organization_id' | 'date' | 'name' | 'created_by'>) {
    const { data, error } = await supabase
      .from('org_holidays')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as OrgHoliday
  },

  async remove(id: string) {
    const { error } = await supabase.from('org_holidays').delete().eq('id', id)
    if (error) throw error
  },
}

export const leaveRequestsService = {
  /** RLS already scopes this to "my own rows" for non-admins and "every row
   * in the org" for admins — no separate "listMine" query needed. */
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('leave_requests')
      .select('*, profiles!user_id(full_name)')
      .eq('organization_id', organizationId)
      .order('start_date', { ascending: false })
    if (error) throw error
    return data as (LeaveRequest & { profiles?: { full_name: string } | null })[]
  },

  async create(payload: Pick<LeaveRequest, 'organization_id' | 'user_id' | 'start_date' | 'end_date' | 'reason'>) {
    const { data, error } = await supabase
      .from('leave_requests')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as LeaveRequest
  },

  async review(id: string, status: 'approved' | 'rejected', reviewerId: string) {
    const { data, error } = await supabase
      .from('leave_requests')
      .update({ status, reviewed_by: reviewerId, reviewed_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as LeaveRequest
  },

  async cancel(id: string) {
    const { error } = await supabase.from('leave_requests').delete().eq('id', id)
    if (error) throw error
  },
}

export const shiftsService = {
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('shifts')
      .select('*, profiles!user_id(full_name)')
      .eq('organization_id', organizationId)
      .order('shift_date', { ascending: true })
    if (error) throw error
    return data as (Shift & { profiles?: { full_name: string } | null })[]
  },

  async create(payload: Pick<Shift, 'organization_id' | 'user_id' | 'shift_date' | 'start_time' | 'end_time' | 'label' | 'created_by'>) {
    const { data, error } = await supabase
      .from('shifts')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as Shift
  },

  async remove(id: string) {
    const { error } = await supabase.from('shifts').delete().eq('id', id)
    if (error) throw error
  },
}
