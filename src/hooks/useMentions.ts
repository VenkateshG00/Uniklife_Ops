import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { mentionsService } from '../services/mentions'
import { useAuthStore } from '../stores/authStore'

/**
 * Fetch unread mention notifications for the current user.
 */
export function useUnreadMentions() {
  const userId = useAuthStore(s => s.user?.id)
  return useQuery({
    queryKey: ['mentions', 'unread', userId],
    queryFn: () => mentionsService.getUnreadMentions(userId!),
    enabled: !!userId,
    refetchInterval: 30_000, // Poll every 30 seconds for new mentions
  })
}

/**
 * Fetch all mention notifications for the current user.
 */
export function useAllMentions() {
  const userId = useAuthStore(s => s.user?.id)
  return useQuery({
    queryKey: ['mentions', 'all', userId],
    queryFn: () => mentionsService.getAllMentions(userId!),
    enabled: !!userId,
  })
}

/**
 * Mark a single mention notification as read.
 */
export function useMarkMentionRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (mentionId: string) => mentionsService.markAsRead(mentionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mentions'] })
    },
    onError: (err: Error) => toast.error(`Failed to mark read: ${err.message}`),
  })
}

/**
 * Mark all mention notifications as read for the current user.
 */
export function useMarkAllMentionsRead() {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: () => {
      if (!userId) throw new Error('Not authenticated')
      return mentionsService.markAllAsRead(userId)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mentions'] })
      toast.success('All mentions marked as read')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}
