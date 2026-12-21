import { supabase } from '../lib/supabase'
import type { ChatMessage, ChatChannel } from '../types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const from = (t: string) => supabase.from(t as any)

export const chatService = {
  async listChannels(organizationId: string) {
    const { data, error } = await from('chat_channels')
      .select('*')
      .eq('organization_id', organizationId)
      .is('archived_at', null)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as unknown as ChatChannel[]
  },

  async getEventChannels(eventId: string) {
    const { data, error } = await from('chat_channels')
      .select('*')
      .eq('event_id', eventId)
      .is('archived_at', null)
      .order('created_at')
    if (error) throw error
    return data as unknown as ChatChannel[]
  },

  async createChannel(payload: {
    name: string
    organization_id: string
    created_by: string
    visibility?: string
    event_id?: string
    channel_type?: string
  }) {
    const { data, error } = await from('chat_channels')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data as unknown as ChatChannel
  },

  async addMember(channelId: string, profileId: string, organizationId: string) {
    const { error } = await from('chat_channel_members')
      .upsert({
        channel_id: channelId,
        profile_id: profileId,
        organization_id: organizationId,
      }, { onConflict: 'channel_id,profile_id' })
    if (error) throw error
  },

  async getMembers(channelId: string) {
    const { data, error } = await from('chat_channel_members')
      .select('*, profiles:profile_id(id, full_name, avatar_url)')
      .eq('channel_id', channelId)
    if (error) throw error
    return data
  },

  async listMessages(channelId: string, limit = 50, before?: string) {
    let q = from('chat_messages')
      .select('*, sender:sender_id(id, full_name, avatar_url)')
      .eq('channel_id', channelId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(limit)
    if (before) q = q.lt('created_at', before)
    const { data, error } = await q
    if (error) throw error
    return (data as unknown as ChatMessage[]).reverse()
  },

  async sendMessage(payload: {
    channel_id: string
    sender_id: string
    organization_id: string
    body: string
    reply_to_id?: string
    attachments?: { url: string; name: string; type?: string }[]
  }) {
    const { data, error } = await from('chat_messages')
      .insert(payload)
      .select('*, sender:sender_id(id, full_name, avatar_url)')
      .single()
    if (error) throw error
    return data as unknown as ChatMessage
  },

  async editMessage(id: string, body: string) {
    const { error } = await from('chat_messages')
      .update({ body, edited_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
  },

  async deleteMessage(id: string) {
    const { error } = await from('chat_messages')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
  },

  subscribeToChannel(channelId: string, onMessage: (msg: ChatMessage) => void) {
    return supabase
      .channel(`chat:${channelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `channel_id=eq.${channelId}`,
        },
        (payload) => onMessage(payload.new as unknown as ChatMessage)
      )
      .subscribe()
  },
}
