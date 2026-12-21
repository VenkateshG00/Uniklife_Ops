import { useState, useRef, useEffect } from 'react'
import { MessageSquare, Send, Loader2, Reply } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useAuthStore } from '../../stores/authStore'
import {
  useChatChannelsForEvent,
  useCreateChatChannel,
  useChatMessages,
  useSendMessage,
  useChatRealtime,
} from '../../hooks/useChat'
import type { ChatMessage } from '../../types'

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function Avatar({ name, url }: { name: string; url?: string | null }) {
  if (url) return <img src={url} alt={name} className="w-7 h-7 rounded-full object-cover" />
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold shrink-0">
      {initials}
    </div>
  )
}

interface Props {
  eventId: string
  eventTitle: string
}

export function EventChatPanel({ eventId, eventTitle }: Props) {
  const userId = useAuthStore((s) => s.profile?.id ?? '')
  const { data: channels = [], isLoading: channelsLoading } = useChatChannelsForEvent(eventId)
  const createChannel = useCreateChatChannel()

  const channel = channels[0]
  const channelId = channel?.id ?? ''

  const { data: messages = [] } = useChatMessages(channelId)
  const sendMessage = useSendMessage(channelId)
  useChatRealtime(channelId)

  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages.length])

  const handleSend = () => {
    const body = draft.trim()
    if (!body) return
    sendMessage.mutate(
      { body, ...(replyTo ? { reply_to_id: replyTo.id } : {}) },
      { onSuccess: () => { setDraft(''); setReplyTo(null) } }
    )
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (channelsLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    )
  }

  if (!channel) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <MessageSquare className="w-10 h-10 text-slate-300" />
        <p className="text-sm text-slate-500">No chat channel for this event yet</p>
        <button
          onClick={() => createChannel.mutate({ name: eventTitle, event_id: eventId, channel_type: 'event' })}
          disabled={createChannel.isPending}
          className="btn btn-primary btn-sm"
        >
          {createChannel.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquare className="w-4 h-4" />}
          Start Event Chat
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[480px]">
      {/* Messages */}
      <div ref={listRef} className="flex-1 overflow-y-auto space-y-1 px-1 py-2">
        {messages.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-8">No messages yet. Start the conversation!</p>
        )}
        {messages.map((msg) => {
          const isOwn = msg.sender_id === userId
          const sender = msg.sender
          return (
            <div key={msg.id} className={cn('flex gap-2 group', isOwn && 'flex-row-reverse')}>
              {!isOwn && <Avatar name={sender?.full_name ?? '?'} url={sender?.avatar_url} />}
              <div className={cn('max-w-[75%] min-w-0')}>
                {!isOwn && (
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 ml-1">
                    {sender?.full_name ?? 'Unknown'}
                  </span>
                )}
                {msg.reply_to_id && (
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 ml-1 mb-0.5">
                    <Reply className="w-3 h-3" /> replying to a message
                  </div>
                )}
                <div
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-sm break-words',
                    isOwn
                      ? 'bg-brand-500 text-white rounded-tr-sm'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-sm'
                  )}
                >
                  {msg.body}
                </div>
                <div className={cn('flex items-center gap-1 mt-0.5 px-1', isOwn && 'justify-end')}>
                  <span className="text-[10px] text-slate-400">{timeAgo(msg.created_at)}</span>
                  {msg.edited_at && <span className="text-[10px] text-slate-400 italic">(edited)</span>}
                </div>
              </div>
              {/* Reply action */}
              {!isOwn && (
                <button
                  onClick={() => setReplyTo(msg)}
                  className="opacity-0 group-hover:opacity-100 self-center text-slate-400 hover:text-brand-500 transition-opacity"
                  title="Reply"
                >
                  <Reply className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Reply indicator */}
      {replyTo && (
        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-500">
          <Reply className="w-3 h-3" />
          <span className="truncate flex-1">Replying to {replyTo.sender?.full_name ?? 'message'}</span>
          <button onClick={() => setReplyTo(null)} className="text-slate-400 hover:text-slate-600">
            <span className="sr-only">Cancel</span>&times;
          </button>
        </div>
      )}

      {/* Input */}
      <div className="flex items-end gap-2 border-t border-slate-200 dark:border-slate-700 pt-2 px-1">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message…"
          rows={1}
          className="input flex-1 resize-none text-sm py-2 min-h-[36px] max-h-[100px]"
        />
        <button
          onClick={handleSend}
          disabled={!draft.trim() || sendMessage.isPending}
          className="btn btn-primary btn-sm h-9 w-9 p-0 flex items-center justify-center shrink-0"
        >
          {sendMessage.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>
    </div>
  )
}
