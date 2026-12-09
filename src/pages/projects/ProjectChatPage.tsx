import { Link, useParams } from 'react-router-dom'
import {
  Hash, Lock, Globe, MessageSquare, Settings,
  Bold, Italic, Underline, Strikethrough, Link2, ListOrdered, List,
  Indent, Code, SquareCode, Table, Plus, Zap, Video, Smile, Mic, Send,
} from 'lucide-react'

import { cn } from '../../lib/utils'
import { useProject } from '../../hooks/useProjects'

const CARD = 'bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700'

// Labelled rather than bare icons: these are inert today, but an unnamed
// button is unnamed whether or not it is disabled — and when the Inbox module
// wires them up they will already announce correctly.
const TOOLBAR = [
  { Icon: Bold,          label: 'Bold' },
  { Icon: Italic,        label: 'Italic' },
  { Icon: Underline,     label: 'Underline' },
  { Icon: Strikethrough, label: 'Strikethrough' },
  { Icon: Link2,         label: 'Insert link' },
  { Icon: ListOrdered,   label: 'Numbered list' },
  { Icon: List,          label: 'Bulleted list' },
  { Icon: Indent,        label: 'Indent' },
  { Icon: Code,          label: 'Inline code' },
  { Icon: SquareCode,    label: 'Code block' },
  { Icon: Table,         label: 'Insert table' },
]

const COMPOSER_ACTIONS = [
  { Icon: Plus,  label: 'Attach a file' },
  { Icon: Zap,   label: 'Quick actions' },
  { Icon: Video, label: 'Start a video call' },
  { Icon: Smile, label: 'Insert emoji' },
  { Icon: Mic,   label: 'Record audio' },
]

export function ProjectChatPage() {
  const { projectId = '' } = useParams()
  const { data: project, isLoading } = useProject(projectId)

  if (isLoading) {
    return (
      <main className="p-4 md:p-6">
        <div className="py-24 text-center text-sm text-slate-400 dark:text-slate-500">Loading…</div>
      </main>
    )
  }

  const channel = (project as { chat_channel?: { name: string; visibility: string } | null } | undefined)?.chat_channel

  if (!channel) {
    return (
      <main className="p-4 md:p-6 max-w-[1600px] w-full mx-auto">
        <div className={cn(CARD, 'py-24 text-center px-6')}>
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center">
            <MessageSquare className="w-7 h-7 text-brand-600 dark:text-brand-400" />
          </div>
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100">No channel linked</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Link or create a conversation channel so this project has somewhere to talk.
          </p>
          <Link
            to={`/tasks/projects/${projectId}/settings`}
            className="inline-flex items-center gap-1.5 mt-5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
          >
            <Settings className="w-4 h-4" /> Open Connections
          </Link>
        </div>
      </main>
    )
  }

  const isPrivate = channel.visibility === 'private'
  const VisibilityIcon = isPrivate ? Lock : Globe

  return (
    <main className="flex flex-col h-[calc(100dvh-8rem)] max-w-[1600px] w-full mx-auto">
      {/* Channel header */}
      <div className="flex items-center gap-2.5 px-4 md:px-6 py-3 border-b border-slate-200 dark:border-slate-700">
        <Hash className="w-4 h-4 text-slate-400 shrink-0" />
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">{channel.name}</h2>
        <span className={cn(
          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
          isPrivate
            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
        )}>
          <VisibilityIcon className="w-3 h-3" /> {isPrivate ? 'Private' : 'Public'}
        </span>
      </div>

      {/* Placeholder body — no messages table exists yet. */}
      <div className="flex-1 flex items-center justify-center px-6 text-center">
        <div>
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 flex items-center justify-center">
            <MessageSquare className="w-7 h-7 text-brand-500" />
          </div>
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Welcome to #{channel.name}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Messaging arrives with the Inbox module.
          </p>
        </div>
      </div>

      {/* Composer — rendered for shape, inert until the Inbox module lands. */}
      <div className="border-t border-slate-200 dark:border-slate-700 px-4 md:px-6 py-3">
        <div className="flex items-center gap-1 mb-2 overflow-x-auto scrollbar-hide">
          {TOOLBAR.map(({ Icon, label }) => (
            <button
              key={label}
              type="button"
              disabled
              aria-label={label}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 dark:text-slate-600 cursor-not-allowed shrink-0"
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            disabled
            placeholder={`Message #${channel.name}`}
            className="input flex-1 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="button"
            disabled
            aria-label="Send message"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 dark:text-slate-600 cursor-not-allowed shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1 mt-2">
          {COMPOSER_ACTIONS.map(({ Icon, label }) => (
            <button
              key={label}
              type="button"
              disabled
              aria-label={label}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 dark:text-slate-600 cursor-not-allowed"
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </button>
          ))}
          <span className="ml-2 text-xs text-slate-400 dark:text-slate-500">
            Sending is disabled until the Inbox module ships.
          </span>
        </div>
      </div>
    </main>
  )
}
