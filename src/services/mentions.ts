import { supabase } from '../lib/supabase'

export interface MentionNotification {
  id: string
  organization_id: string
  channel_id: string
  message_id: string
  mentioned_user_id: string
  mentioner_user_id: string
  read: boolean
  created_at: string
  channel?: { name: string }
  mentioner?: { full_name: string; avatar_url: string | null }
}

export const mentionsService = {
  /**
   * Create mention notifications for all mentioned users in a message.
   */
  async createMentionNotifications(payload: {
    organization_id: string
    channel_id: string
    message_id: string
    mentioner_user_id: string
    mentioned_usernames: string[]
  }): Promise<void> {
    if (payload.mentioned_usernames.length === 0) return

    // Resolve usernames to user IDs via profiles table
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('id, username, full_name')
      .eq('organization_id', payload.organization_id)
      .in('username', payload.mentioned_usernames)

    if (profileError) throw profileError
    if (!profiles || profiles.length === 0) return

    const rows = (profiles as any[])
      .filter((p: any) => p.id !== payload.mentioner_user_id) // Don't notify self
      .map((p: any) => ({
        organization_id: payload.organization_id,
        channel_id: payload.channel_id,
        message_id: payload.message_id,
        mentioned_user_id: p.id,
        mentioner_user_id: payload.mentioner_user_id,
      }))

    if (rows.length === 0) return

    const { error } = await supabase
      .from('mention_notifications' as any)
      .insert(rows as any)

    if (error) throw error
  },

  /**
   * Fetch unread mention notifications for the current user.
   */
  async getUnreadMentions(userId: string): Promise<MentionNotification[]> {
    const { data, error } = await supabase
      .from('mention_notifications' as any)
      .select('*')
      .eq('mentioned_user_id', userId)
      .eq('read', false)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) throw error
    return (data ?? []) as unknown as MentionNotification[]
  },

  /**
   * Fetch all mention notifications for the current user.
   */
  async getAllMentions(userId: string): Promise<MentionNotification[]> {
    const { data, error } = await supabase
      .from('mention_notifications' as any)
      .select('*')
      .eq('mentioned_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) throw error
    return (data ?? []) as unknown as MentionNotification[]
  },

  /**
   * Mark a single mention notification as read.
   */
  async markAsRead(mentionId: string): Promise<void> {
    const { error } = await supabase
      .from('mention_notifications' as any)
      .update({ read: true } as any)
      .eq('id', mentionId)

    if (error) throw error
  },

  /**
   * Mark all unread mention notifications as read for a user.
   */
  async markAllAsRead(userId: string): Promise<void> {
    const { error } = await supabase
      .from('mention_notifications' as any)
      .update({ read: true } as any)
      .eq('mentioned_user_id', userId)
      .eq('read', false)

    if (error) throw error
  },
}
