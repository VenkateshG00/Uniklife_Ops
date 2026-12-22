import { supabase } from '../lib/supabase'

export interface SupportTicket {
  id: string
  organization_id: string
  created_by: string
  subject: string
  description: string | null
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'open' | 'pending' | 'resolved' | 'closed'
  category: string | null
  assigned_to: string | null
  resolved_at: string | null
  created_at: string
  updated_at: string
  profiles?: { full_name: string } | null
}

const TABLE = 'support_tickets' as any
const SELECT = '*, profiles!created_by(full_name)'

export const supportTicketsService = {
  async listByOrg(orgId: string) {
    const { data, error } = await supabase
      .from(TABLE)
      .select(SELECT)
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as unknown as SupportTicket[]
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from(TABLE)
      .select(SELECT)
      .eq('id', id)
      .single()
    if (error) throw error
    return data as unknown as SupportTicket
  },

  async create(ticket: {
    organization_id: string
    created_by: string
    subject: string
    description?: string
    priority?: string
    category?: string
  }) {
    const { data, error } = await supabase
      .from(TABLE)
      .insert(ticket as any)
      .select()
      .single()
    if (error) throw error
    return data as unknown as SupportTicket
  },

  async update(id: string, patch: Partial<SupportTicket>) {
    const { data, error } = await supabase
      .from(TABLE)
      .update({ ...patch, updated_at: new Date().toISOString() } as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as SupportTicket
  },

  async resolve(id: string) {
    return this.update(id, { status: 'resolved', resolved_at: new Date().toISOString() })
  },

  async close(id: string) {
    return this.update(id, { status: 'closed' })
  },
}
