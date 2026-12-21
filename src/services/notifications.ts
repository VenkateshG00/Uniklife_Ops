import { supabase } from '../lib/supabase'
import type { AppNotification } from '../types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const from = (t: string) => supabase.from(t as any)

export const notificationsService = {
  async list(userId: string, limit = 30) {
    const { data, error } = await from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data as unknown as AppNotification[]
  },

  async unreadCount(userId: string) {
    const { count, error } = await from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false)
    if (error) throw error
    return count ?? 0
  },

  async markRead(id: string) {
    const { error } = await from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
  },

  async markAllRead(userId: string) {
    const { error } = await from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('is_read', false)
    if (error) throw error
  },

  async create(payload: {
    organization_id: string
    user_id: string
    title: string
    body?: string
    type?: string
    entity_type?: string
    entity_id?: string
    action_url?: string
  }) {
    const { data, error } = await from('notifications')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as unknown as AppNotification
  },

  subscribeToNotifications(userId: string, onNew: (n: AppNotification) => void) {
    return supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => onNew(payload.new as unknown as AppNotification)
      )
      .subscribe()
  },
}
