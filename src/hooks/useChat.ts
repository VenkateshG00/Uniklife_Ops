import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useCallback, useRef } from 'react'
import { useAuthStore } from '../stores/authStore'
import { chatService } from '../services/chat'
import type { ChatMessage } from '../types'

function useOrgId() {
  return useAuthStore((s) => s.profile?.organization_id ?? '')
}

export function useChatChannelsForEvent(eventId: string) {
  return useQuery({
    queryKey: ['chat-channels', 'event', eventId],
    queryFn: () => chatService.getEventChannels(eventId),
    enabled: !!eventId,
  })
}

export function useAllChatChannels() {
  const orgId = useOrgId()
  return useQuery({
    queryKey: ['chat-channels', orgId],
    queryFn: () => chatService.listChannels(orgId),
    enabled: !!orgId,
  })
}

export function useCreateChatChannel() {
  const qc = useQueryClient()
  const orgId = useOrgId()
  const userId = useAuthStore((s) => s.profile?.id ?? '')
  return useMutation({
    mutationFn: (payload: { name: string; event_id?: string; channel_type?: string; visibility?: string }) =>
      chatService.createChannel({ ...payload, organization_id: orgId, created_by: userId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chat-channels'] })
    },
  })
}

export function useChatMessages(channelId: string) {
  return useQuery({
    queryKey: ['chat-messages', channelId],
    queryFn: () => chatService.listMessages(channelId),
    enabled: !!channelId,
  })
}

export function useSendMessage(channelId: string) {
  const qc = useQueryClient()
  const orgId = useOrgId()
  const userId = useAuthStore((s) => s.profile?.id ?? '')
  return useMutation({
    mutationFn: (payload: { body: string; reply_to_id?: string }) =>
      chatService.sendMessage({
        ...payload,
        channel_id: channelId,
        sender_id: userId,
        organization_id: orgId,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chat-messages', channelId] }),
  })
}

export function useEditMessage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) =>
      chatService.editMessage(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chat-messages'] }),
  })
}

export function useDeleteMessage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => chatService.deleteMessage(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chat-messages'] }),
  })
}

export function useChatRealtime(channelId: string) {
  const qc = useQueryClient()
  const subRef = useRef<ReturnType<typeof chatService.subscribeToChannel> | null>(null)

  const handleNewMessage = useCallback(
    (_msg: ChatMessage) => {
      qc.invalidateQueries({ queryKey: ['chat-messages', channelId] })
    },
    [qc, channelId]
  )

  useEffect(() => {
    if (!channelId) return
    subRef.current = chatService.subscribeToChannel(channelId, handleNewMessage)
    return () => {
      subRef.current?.unsubscribe()
    }
  }, [channelId, handleNewMessage])
}
