import { useState } from 'react'
import { Header } from '../../components/layout/Header'
import { cn } from '../../lib/utils'
import {
  Hash, Users, Pin, Send, Plus, Bell, MessageSquare, Search,
} from 'lucide-react'

type Tab = 'channels' | 'dms' | 'announcements'

const TABS: { key: Tab; label: string; icon: typeof Hash }[] = [
  { key: 'channels', label: 'Channels', icon: Hash },
  { key: 'dms', label: 'Direct Messages', icon: Users },
  { key: 'announcements', label: 'Announcements', icon: Bell },
]

interface Channel {
  id: string
  name: string
  lastMessage: string
  lastAuthor: string
  time: string
  unread: number
}

interface DirectMessage {
  id: string
  name: string
  initials: string
  color: string
  lastMessage: string
  time: string
  online: boolean
}

interface Announcement {
  id: string
  title: string
  body: string
  author: string
  date: string
  pinned: boolean
}

const CHANNELS: Channel[] = [
  { id: '1', name: 'general', lastMessage: 'Welcome to the new season! Check the updated SOPs.', lastAuthor: 'Venkatesh', time: '2m ago', unread: 3 },
  { id: '2', name: 'operations', lastMessage: 'Dispatch for Event #412 confirmed — trucks leave at 6 AM.', lastAuthor: 'Priya', time: '15m ago', unread: 1 },
  { id: '3', name: 'logistics', lastMessage: 'Warehouse count done. 12 crates short on staging tables.', lastAuthor: 'Ravi', time: '1h ago', unread: 0 },
  { id: '4', name: 'procurement', lastMessage: 'PO #789 approved for LED panels. Delivery ETA Thursday.', lastAuthor: 'Meena', time: '3h ago', unread: 0 },
  { id: '5', name: 'on-site-crew', lastMessage: 'Sound check at 4 PM. All crew confirm attendance.', lastAuthor: 'Arjun', time: '5h ago', unread: 5 },
]

const DMS: DirectMessage[] = [
  { id: '1', name: 'Priya Sharma', initials: 'PS', color: 'bg-violet-500', lastMessage: 'Can you share the updated vendor list?', time: '5m ago', online: true },
  { id: '2', name: 'Ravi Kumar', initials: 'RK', color: 'bg-emerald-500', lastMessage: 'Checklist for the Bangalore event is ready.', time: '30m ago', online: true },
  { id: '3', name: 'Meena Reddy', initials: 'MR', color: 'bg-amber-500', lastMessage: 'Invoice sent to the client. Awaiting confirmation.', time: '2h ago', online: false },
  { id: '4', name: 'Arjun Das', initials: 'AD', color: 'bg-sky-500', lastMessage: 'Need 2 more crew members for Saturday setup.', time: '4h ago', online: false },
  { id: '5', name: 'Deepa Nair', initials: 'DN', color: 'bg-rose-500', lastMessage: 'Budget report attached for Q4.', time: 'Yesterday', online: false },
]

const ANNOUNCEMENTS: Announcement[] = [
  { id: '1', title: 'Year-end performance reviews', body: 'All managers to complete reviews by Dec 31. Forms are in the HRMS portal.', author: 'Venkatesh', date: 'Dec 20', pinned: true },
  { id: '2', title: 'Holiday schedule update', body: 'Office closed Dec 25–26. On-site teams follow event-specific schedules.', author: 'HR Team', date: 'Dec 18', pinned: true },
  { id: '3', title: 'New SOP: Equipment return process', body: 'All equipment must be logged in the inventory system within 24 hours of event close.', author: 'Priya Sharma', date: 'Dec 15', pinned: false },
  { id: '4', title: 'Q1 event calendar published', body: '14 events confirmed for Jan–Mar. Check the calendar module for assignments.', author: 'Venkatesh', date: 'Dec 12', pinned: false },
]

function ChannelList() {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
      {CHANNELS.map(ch => (
        <button
          key={ch.id}
          className="w-full flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center shrink-0 mt-0.5">
            <Hash className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className={cn('text-sm font-semibold', ch.unread > 0 ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300')}>
                {ch.name}
              </span>
              {ch.unread > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-brand-600 text-white leading-none">
                  {ch.unread}
                </span>
              )}
              <span className="ml-auto text-[11px] text-slate-400 dark:text-slate-500 shrink-0">{ch.time}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              <span className="font-medium text-slate-600 dark:text-slate-300">{ch.lastAuthor}:</span> {ch.lastMessage}
            </p>
          </div>
        </button>
      ))}
    </div>
  )
}

function DMList() {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
      {DMS.map(dm => (
        <button
          key={dm.id}
          className="w-full flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors text-left"
        >
          <div className="relative shrink-0">
            <div className={cn('w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold', dm.color)}>
              {dm.initials}
            </div>
            {dm.online && (
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-slate-800 rounded-full" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{dm.name}</span>
              <span className="ml-auto text-[11px] text-slate-400 dark:text-slate-500 shrink-0">{dm.time}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{dm.lastMessage}</p>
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
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                {a.author} · {a.date}
              </p>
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

  const totalUnread = CHANNELS.reduce((s, c) => s + c.unread, 0)

  return (
    <>
      <Header title="Inbox" subtitle="Team channels, direct messages and announcements" />

      <main className="p-4 md:p-6 space-y-4">
        {/* Search bar */}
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

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {TABS.map(t => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors',
                  active
                    ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300',
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.label}</span>
                {t.key === 'channels' && totalUnread > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-brand-600 text-white leading-none">
                    {totalUnread}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Content */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          {tab === 'channels' && <ChannelList />}
          {tab === 'dms' && <DMList />}
          {tab === 'announcements' && <AnnouncementList />}
        </div>

        {/* Compose FAB */}
        <button className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white shadow-lg shadow-brand-600/30 flex items-center justify-center transition-colors">
          {tab === 'announcements'
            ? <Send className="w-5 h-5" />
            : <Plus className="w-6 h-6" />
          }
        </button>
      </main>
    </>
  )
}
