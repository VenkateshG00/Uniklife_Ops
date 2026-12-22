import { supabase } from '../lib/supabase'

export const channelsService = {
  async listByOrg(orgId: string) {
    const { data, error } = await supabase
      .from('channels' as any)
      .select('*, profiles!created_by(full_name)')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: true })
    if (error) throw error
    return data as any[]
  },

  async create(payload: { organization_id: string; name: string; description?: string; is_private?: boolean; created_by: string }) {
    const { data, error } = await supabase
      .from('channels' as any)
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async update(id: string, patch: { name?: string; description?: string; is_private?: boolean }) {
    const { data, error } = await supabase
      .from('channels' as any)
      .update({ ...patch, updated_at: new Date().toISOString() } as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async remove(id: string) {
    const { error } = await supabase.from('channels' as any).delete().eq('id', id)
    if (error) throw error
  },
}

export const channelMessagesService = {
  async listByChannel(channelId: string, limit = 50) {
    const { data, error } = await supabase
      .from('channel_messages' as any)
      .select('*, profiles!sender_id(full_name, avatar_url)')
      .eq('channel_id', channelId)
      .order('created_at', { ascending: true })
      .limit(limit)
    if (error) throw error
    return data as any[]
  },

  async send(payload: { channel_id: string; organization_id: string; sender_id: string; content: string }) {
    const { data, error } = await supabase
      .from('channel_messages' as any)
      .insert(payload as any)
      .select('*, profiles!sender_id(full_name, avatar_url)')
      .single()
    if (error) throw error
    return data
  },

  async togglePin(id: string, pinned: boolean) {
    const { error } = await supabase
      .from('channel_messages' as any)
      .update({ is_pinned: pinned } as any)
      .eq('id', id)
    if (error) throw error
  },

  async remove(id: string) {
    const { error } = await supabase.from('channel_messages' as any).delete().eq('id', id)
    if (error) throw error
  },
}

export const directMessagesService = {
  async listConversations(orgId: string, userId: string) {
    const { data, error } = await supabase
      .from('direct_messages' as any)
      .select('*, sender:profiles!sender_id(id, full_name, avatar_url), recipient:profiles!recipient_id(id, full_name, avatar_url)')
      .eq('organization_id', orgId)
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw error

    const threads = new Map<string, { profile: any; lastMessage: any; unread: number }>()
    for (const msg of (data as any[])) {
      const other = msg.sender_id === userId ? msg.recipient : msg.sender
      if (!other) continue
      const key = other.id
      if (!threads.has(key)) {
        threads.set(key, {
          profile: other,
          lastMessage: msg,
          unread: (!msg.read_at && msg.recipient_id === userId) ? 1 : 0,
        })
      } else if (!msg.read_at && msg.recipient_id === userId) {
        threads.get(key)!.unread++
      }
    }
    return Array.from(threads.values())
  },

  async listMessages(orgId: string, userId: string, otherUserId: string, limit = 50) {
    const { data, error } = await supabase
      .from('direct_messages' as any)
      .select('*, sender:profiles!sender_id(full_name, avatar_url)')
      .eq('organization_id', orgId)
      .or(`and(sender_id.eq.${userId},recipient_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},recipient_id.eq.${userId})`)
      .order('created_at', { ascending: true })
      .limit(limit)
    if (error) throw error
    return data as any[]
  },

  async send(payload: { organization_id: string; sender_id: string; recipient_id: string; content: string }) {
    const { data, error } = await supabase
      .from('direct_messages' as any)
      .insert(payload as any)
      .select('*, sender:profiles!sender_id(full_name, avatar_url)')
      .single()
    if (error) throw error
    return data
  },

  async markRead(orgId: string, userId: string, otherUserId: string) {
    const { error } = await supabase
      .from('direct_messages' as any)
      .update({ read_at: new Date().toISOString() } as any)
      .eq('organization_id', orgId)
      .eq('sender_id', otherUserId)
      .eq('recipient_id', userId)
      .is('read_at', null)
    if (error) throw error
  },
}
