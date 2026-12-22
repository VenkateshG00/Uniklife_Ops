import { useState } from 'react'
import { Header } from '../../components/layout/Header'
import { cn } from '../../lib/utils'
import {
  Hash, Users, Pin, Send, Plus, Bell, MessageSquare, Search,
} from 'lucide-react'
import { TableSkeleton } from '../../components/ui/Skeleton'
import { useChannels, useChannelMessages, useDirectConversations, useSendChannelMessage, useCreateChannel } from '../../hooks/useInbox'

type Tab = 'channels' | 'dms' | 'announcements'

const TABS: { key: Tab; label: string; icon: typeof Hash }[] = [
  { key: 'channels', label: 'Channels', icon: Hash },
  { key: 'dms', label: 'Direct Messages', icon: Users },
  { key: 'announcements', label: 'Announcements', icon: Bell },
]

const ANNOUNCEMENTS = [
  { id: '1', title: 'Year-end performance reviews', body: 'All managers to complete reviews by Dec 31. Forms are in the HRMS portal.', author: 'Venkatesh', date: 'Dec 20', pinned: true },
  { id: '2', title: 'Holiday schedule update', body: 'Office closed Dec 25–26. On-site teams follow event-specific schedules.', author: 'HR Team', date: 'Dec 18', pinned: true },
  { id: '3', title: 'New SOP: Equipment return process', body: 'All equipment must be logged in the inventory system within 24 hours of event close.', author: 'Priya Sharma', date: 'Dec 15', pinned: false },
  { id: '4', title: 'Q1 event calendar published', body: '14 events confirmed for Jan–Mar. Check the calendar module for assignments.', author: 'Venkatesh', date: 'Dec 12', pinned: false },
]

const DM_COLORS = ['bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-sky-500', 'bg-rose-500', 'bg-teal-500', 'bg-indigo-500', 'bg-pink-500']

function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function timeAgoShort(iso: string) {
  const ms = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return 'now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

function ChannelList({ onSelect }: { onSelect: (id: string, name: string) => void }) {
  const { data: channels = [], isLoading } = useChannels()

  if (isLoading) return <TableSkeleton rows={5} />

  if (channels.length === 0) {
    return (
      <div className="py-12 text-center">
        <Hash className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
        <p className="text-sm text-slate-500 dark:text-slate-400">No channels yet</p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Create a channel to start collaborating</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
      {channels.map((ch: any) => (
        <button
          key={ch.id}
          onClick={() => onSelect(ch.id, ch.name)}
          className="w-full flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center shrink-0 mt-0.5">
            <Hash className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{ch.name}</span>
              <span className="ml-auto text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                {ch.updated_at ? timeAgoShort(ch.updated_at) : ''}
              </span>
            </div>
            {ch.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{ch.description}</p>
            )}
          </div>
        </button>
      ))}
    </div>
  )
}

function ChannelDetail({ channelId, channelName, onBack }: { channelId: string; channelName: string; onBack: () => void }) {
  const { data: messages = [], isLoading } = useChannelMessages(channelId)
  const sendMsg = useSendChannelMessage()
  const [draft, setDraft] = useState('')

  const handleSend = () => {
    const text = draft.trim()
    if (!text) return
    sendMsg.mutate({ channel_id: channelId, content: text })
    setDraft('')
  }

  return (
    <div className="flex flex-col h-[400px]">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
        <button onClick={onBack} className="text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline">← Back</button>
        <Hash className="w-4 h-4 text-brand-600 dark:text-brand-400" />
        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{channelName}</span>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {isLoading && <TableSkeleton rows={4} />}
        {!isLoading && messages.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-8">No messages yet — say something!</p>
        )}
        {messages.map((msg: any) => (
          <div key={msg.id} className="flex gap-2">
            <div className="w-7 h-7 rounded-full bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center shrink-0 text-[10px] font-bold text-brand-600 dark:text-brand-400">
              {initials(msg.profiles?.full_name ?? 'U')}
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{msg.profiles?.full_name ?? 'Unknown'}</span>
                <span className="text-[10px] text-slate-400">{timeAgoShort(msg.created_at)}</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{msg.content}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2 px-4 py-3 border-t border-slate-100 dark:border-slate-700">
        <input
          type="text"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
          placeholder={`Message #${channelName}`}
          className="flex-1 px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
        />
        <button
          onClick={handleSend}
          disabled={!draft.trim() || sendMsg.isPending}
          className="px-3 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

function DMList() {
  const { data: threads = [], isLoading } = useDirectConversations()

  if (isLoading) return <TableSkeleton rows={5} />

  if (threads.length === 0) {
    return (
      <div className="py-12 text-center">
        <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
        <p className="text-sm text-slate-500 dark:text-slate-400">No conversations yet</p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Send a direct message to get started</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
      {threads.map((t: any, i: number) => (
        <button
          key={t.profile.id}
          className="w-full flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors text-left"
        >
          <div className={cn('w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0', DM_COLORS[i % DM_COLORS.length])}>
            {initials(t.profile.full_name ?? 'U')}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t.profile.full_name}</span>
              {t.unread > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-brand-600 text-white leading-none">{t.unread}</span>
              )}
              <span className="ml-auto text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                {t.lastMessage?.created_at ? timeAgoShort(t.lastMessage.created_at) : ''}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{t.lastMessage?.content}</p>
          </div>
        </button>
      ))}
    </div>
  )
}

function AnnouncementList() {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
      {ANNOUNCEMENTS.map(a => (
        <div key={a.id} className="px-4 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
          <div className="flex items-start gap-3">
            <div className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
              a.pinned ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-slate-100 dark:bg-slate-700',
            )}>
              {a.pinned
                ? <Pin className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                : <MessageSquare className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{a.title}</h3>
                {a.pinned && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 leading-none shrink-0">
                    Pinned
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{a.body}</p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">{a.author} · {a.date}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function InboxPage() {
  const [tab, setTab] = useState<Tab>('channels')
  const [search, setSearch] = useState('')
  const [selectedChannel, setSelectedChannel] = useState<{ id: string; name: string } | null>(null)
  const [showNewChannel, setShowNewChannel] = useState(false)
  const [newChannelName, setNewChannelName] = useState('')
  const createChannel = useCreateChannel()

  const handleCreateChannel = () => {
    const name = newChannelName.trim()
    if (!name) return
    createChannel.mutate({ name }, {
      onSuccess: () => { setShowNewChannel(false); setNewChannelName('') },
    })
  }

  return (
    <>
      <Header title="Inbox" subtitle="Team channels, direct messages and announcements" />

      <main className="p-4 md:p-6 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search messages…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700
              bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200
              placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
          />
        </div>

        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {TABS.map(t => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                onClick={() => { setTab(t.key); setSelectedChannel(null) }}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors',
                  active
                    ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300',
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            )
          })}
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          {tab === 'channels' && !selectedChannel && (
            <ChannelList onSelect={(id, name) => setSelectedChannel({ id, name })} />
          )}
          {tab === 'channels' && selectedChannel && (
            <ChannelDetail channelId={selectedChannel.id} channelName={selectedChannel.name} onBack={() => setSelectedChannel(null)} />
          )}
          {tab === 'dms' && <DMList />}
          {tab === 'announcements' && <AnnouncementList />}
        </div>

        {/* New channel modal */}
        {showNewChannel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-sm shadow-xl">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">Create Channel</h3>
              <input
                autoFocus
                value={newChannelName}
                onChange={e => setNewChannelName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleCreateChannel() }}
                placeholder="e.g. logistics"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
              <div className="flex gap-2 mt-4 justify-end">
                <button onClick={() => { setShowNewChannel(false); setNewChannelName('') }} className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400">Cancel</button>
                <button onClick={handleCreateChannel} disabled={!newChannelName.trim() || createChannel.isPending} className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50">Create</button>
              </div>
            </div>
          </div>
        )}

        {/* Compose FAB */}
        <button
          onClick={() => { if (tab === 'channels') setShowNewChannel(true) }}
          className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white shadow-lg shadow-brand-600/30 flex items-center justify-center transition-colors"
        >
          {tab === 'announcements'
            ? <Send className="w-5 h-5" />
            : <Plus className="w-6 h-6" />
          }
        </button>
      </main>
    </>
  )
}
