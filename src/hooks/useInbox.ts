import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { channelsService, channelMessagesService, directMessagesService } from '../services/inbox'
import { useAuthStore } from '../stores/authStore'

export function useChannels() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['channels', orgId],
    queryFn: () => channelsService.listByOrg(orgId!),
    enabled: !!orgId,
  })
}

export function useChannelMessages(channelId: string | null) {
  return useQuery({
    queryKey: ['channel-messages', channelId],
    queryFn: () => channelMessagesService.listByChannel(channelId!),
    enabled: !!channelId,
  })
}

export function useDirectConversations() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useQuery({
    queryKey: ['dm-conversations', orgId, userId],
    queryFn: () => directMessagesService.listConversations(orgId!, userId!),
    enabled: !!orgId && !!userId,
  })
}

export function useDirectMessages(otherUserId: string | null) {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useQuery({
    queryKey: ['dm-messages', orgId, userId, otherUserId],
    queryFn: () => directMessagesService.listMessages(orgId!, userId!, otherUserId!),
    enabled: !!orgId && !!userId && !!otherUserId,
  })
}

export function useCreateChannel() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: { name: string; description?: string; is_private?: boolean }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return channelsService.create({ ...payload, organization_id: orgId, created_by: userId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['channels'] })
      toast.success('Channel created')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useSendChannelMessage() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: { channel_id: string; content: string }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return channelMessagesService.send({ ...payload, organization_id: orgId, sender_id: userId })
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['channel-messages', vars.channel_id] })
    },
    onError: (err: Error) => toast.error(`Send failed: ${err.message}`),
  })
}

export function useSendDirectMessage() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: { recipient_id: string; content: string }) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return directMessagesService.send({ ...payload, organization_id: orgId, sender_id: userId })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dm-conversations'] })
      qc.invalidateQueries({ queryKey: ['dm-messages'] })
    },
    onError: (err: Error) => toast.error(`Send failed: ${err.message}`),
  })
}
