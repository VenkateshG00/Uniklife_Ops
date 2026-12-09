import { supabase } from '../lib/supabase'

const REQUESTER = 'requester:profiles!requested_by(id, full_name, avatar_url)'

export const approvalService = {
  async listApprovals(eventId: string) {
    const { data, error } = await supabase
      .from('budget_approvals')
      .select(`*, ${REQUESTER}`)
      .eq('event_id', eventId)
      .order('requested_at', { ascending: false })
    if (error) throw error
    return data ?? []
  },

  async listPendingApprovals(eventId: string) {
    const { data, error } = await supabase
      .from('budget_approvals')
      .select(`*, ${REQUESTER}`)
      .eq('event_id', eventId)
      .eq('status', 'pending')
      .order('requested_at', { ascending: false })
    if (error) throw error
    return data ?? []
  },

  async listByOrg(organizationId: string, status?: 'pending' | 'approved' | 'rejected' | 'cancelled') {
    let q = supabase
      .from('budget_approvals')
      .select(`*, events(title), ${REQUESTER}`)
      .eq('organization_id', organizationId)
      .order('requested_at', { ascending: false })
    if (status) q = q.eq('status', status)
    const { data, error } = await q
    if (error) throw error
    return data ?? []
  },

  async createApproval(payload: Record<string, unknown>) {
    const { data, error } = await supabase
      .from('budget_approvals')
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async approveItem(id: string, approvedBy: string) {
    const { data, error } = await supabase
      .from('budget_approvals')
      .update({
        status: 'approved',
        approved_by: approvedBy,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    if (data?.budget_item_id) {
      const { error: itemErr } = await supabase
        .from('event_budget_items')
        .update({ approval_status: 'approved' })
        .eq('id', data.budget_item_id)
      if (itemErr) throw itemErr
    }

    return data
  },

  async rejectItem(id: string, approvedBy: string, reason: string) {
    const { data, error } = await supabase
      .from('budget_approvals')
      .update({
        status: 'rejected',
        approved_by: approvedBy,
        rejection_reason: reason,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    if (data?.budget_item_id) {
      const { error: itemErr } = await supabase
        .from('event_budget_items')
        .update({ approval_status: 'rejected' })
        .eq('id', data.budget_item_id)
      if (itemErr) throw itemErr
    }

    return data
  },

  async cancelApproval(id: string) {
    const { data, error } = await supabase
      .from('budget_approvals')
      .update({
        status: 'cancelled',
        resolved_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error

    if (data?.budget_item_id) {
      const { error: itemErr } = await supabase
        .from('event_budget_items')
        .update({ approval_status: 'approved' })
        .eq('id', data.budget_item_id)
      if (itemErr) throw itemErr
    }
  },
}
