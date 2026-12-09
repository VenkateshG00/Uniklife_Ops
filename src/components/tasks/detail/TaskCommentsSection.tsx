import { useState, useRef, useMemo } from 'react'
import { MessageSquare, Send, Trash2, PenLine, Lock } from 'lucide-react'
import {
  useTaskComments, useAddTaskComment, useUpdateTaskComment, useDeleteTaskComment,
} from '../../../hooks/useTaskContent'
import { useAssignableStaff, type StaffOption } from '../../../hooks/useTaskFormOptions'
import { useAuthStore } from '../../../stores/authStore'
import { DetailSection } from './DetailSection'
import { timeAgo, cn } from '../../../lib/utils'

function initials(name?: string | null) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

/** Text after the last unterminated `@`, or null when not mentioning. */
function mentionQuery(text: string, caret: number): string | null {
  const upto = text.slice(0, caret)
  const at = upto.lastIndexOf('@')
  if (at === -1) return null
  const after = upto.slice(at + 1)
  if (/\s{2,}/.test(after) || after.includes('\n')) return null
  return after
}

export interface TaskCommentsSectionProps {
  taskId: string
}

export function TaskCommentsSection({ taskId }: TaskCommentsSectionProps) {
  const currentUserId = useAuthStore(s => s.user?.id)
  const { data: comments = [] } = useTaskComments(taskId)
  const { data: staff = [] } = useAssignableStaff()
  const add = useAddTaskComment(taskId)
  const update = useUpdateTaskComment(taskId)
  const remove = useDeleteTaskComment(taskId)

  const [body, setBody] = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [mentioned, setMentioned] = useState<StaffOption[]>([])
  const [query, setQuery] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const taRef = useRef<HTMLTextAreaElement>(null)

  const matches = useMemo(() => {
    if (query === null) return []
    const q = query.toLowerCase()
    return staff.filter(s => s.full_name.toLowerCase().includes(q)).slice(0, 5)
  }, [query, staff])

  const onBodyChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setBody(e.target.value)
    setQuery(mentionQuery(e.target.value, e.target.selectionStart ?? 0))
  }

  const pickMention = (person: StaffOption) => {
    const caret = taRef.current?.selectionStart ?? body.length
    const upto = body.slice(0, caret)
    const at = upto.lastIndexOf('@')
    if (at === -1) return
    const next = `${body.slice(0, at)}@${person.full_name} ${body.slice(caret)}`
    setBody(next)
    setQuery(null)
    setMentioned(m => (m.some(p => p.id === person.id) ? m : [...m, person]))
    taRef.current?.focus()
  }

  const submit = () => {
    const text = body.trim()
    if (!text) return
    // Only credit mentions whose name survived editing.
    const ids = mentioned.filter(p => text.includes(`@${p.full_name}`)).map(p => p.id)
    add.mutate({ body: text, isInternal, mentionIds: ids })
    setBody('')
    setMentioned([])
    setIsInternal(false)
    setQuery(null)
  }

  const commitEdit = (id: string) => {
    const text = editValue.trim()
    if (text) update.mutate({ id, payload: { body: text } })
    setEditingId(null)
  }

  return (
    <DetailSection title="Comments" icon={MessageSquare} count={comments.length}>
      <div className="flex flex-col gap-4">
        {comments.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-2">No comments yet.</p>
        )}

        {(comments as any[]).map(c => {
          const mine = c.author_id === currentUserId
          return (
            <div key={c.id} className="group flex gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-brand-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                {initials(c.author?.full_name)}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {c.author?.full_name ?? 'Someone'}
                  </span>
                  <span className="text-xs text-slate-400">{timeAgo(c.created_at)}</span>
                  {c.is_internal && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                      <Lock className="w-2.5 h-2.5" /> Internal
                    </span>
                  )}
                  {mine && editingId !== c.id && (
                    <span className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => { setEditingId(c.id); setEditValue(c.body) }}
                        title="Edit"
                        className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        <PenLine className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => remove.mutate(c.id)}
                        title="Delete"
                        className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                </div>

                {editingId === c.id ? (
                  <div className="mt-1 flex flex-col gap-1.5">
                    <textarea
                      ref={el => el?.focus()}
                      value={editValue}
                      onChange={e => setEditValue(e.target.value)}
                      rows={2}
                      className="input resize-none text-sm"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => commitEdit(c.id)}
                        className="px-3 py-1 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words mt-0.5">
                    {c.body}
                  </p>
                )}
              </div>
            </div>
          )
        })}

        {/* Composer */}
        <div className="relative border-t border-slate-100 dark:border-slate-700 pt-3">
          {query !== null && matches.length > 0 && (
            <div className="absolute bottom-full left-0 mb-1 z-10 w-56 rounded-xl border border-slate-200 bg-white shadow-lg p-1 dark:bg-slate-800 dark:border-slate-700">
              {matches.map(p => (
                <button
                  key={p.id}
                  onClick={() => pickMention(p)}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm text-left hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  <span className="w-5 h-5 rounded bg-brand-600 text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                    {initials(p.full_name)}
                  </span>
                  <span className="truncate text-slate-700 dark:text-slate-200">{p.full_name}</span>
                </button>
              ))}
            </div>
          )}

          <textarea
            ref={taRef}
            value={body}
            onChange={onBodyChange}
            placeholder="Write a comment… use @ to mention someone"
            rows={2}
            className="input resize-none text-sm"
          />

          <div className="flex items-center justify-between gap-2 mt-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={isInternal}
                onChange={e => setIsInternal(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600"
              />
              Internal note
            </label>
            <button
              onClick={submit}
              disabled={!body.trim() || add.isPending}
              className={cn(
                'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors',
                'bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed',
              )}
            >
              <Send className="w-3.5 h-3.5" /> Comment
            </button>
          </div>
        </div>
      </div>
    </DetailSection>
  )
}
