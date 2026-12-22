import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle, ChevronLeft, Globe, Layers, Link2, Loader2, Mic,
  Paperclip, Plus, Repeat, X,
} from 'lucide-react'

import { PropertyChips } from './PropertyChips'
import { ChecklistSection } from './ChecklistSection'
import { SubtaskRail } from './SubtaskRail'
import { submitDraft } from './submitDraft'
import { emptyDraft, type SubmitFailure, type TaskDraft, type TaskDraftSeed } from './types'

import { useAuthStore } from '../../../stores/authStore'
import { useOrganization } from '../../../hooks/useOrganization'
import { cn } from '../../../lib/utils'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

// Re-exported so callers import the draft contract from the component they
// render, rather than reaching into the folder's internals.
export type {
  TaskDraft, TaskDraftSeed, ChecklistDraft, ReminderDraft, RepeatDraft,
  CloseRequirementsDraft, CloseLevel,
} from './types'
export { emptyDraft } from './types'

export interface TaskComposerProps {
  open: boolean
  onClose: () => void
  /**
   * Seeds the whole draft — used by the template picker and "duplicate".
   * Takes the loose seed shape, so callers can pass database values directly.
   */
  initialDraft?: TaskDraftSeed
  /** Seeds just the title, e.g. from the inline "Add a task…" row. */
  initialTitle?: string
  /** Pre-binds the task to a project. */
  projectId?: string | null
  /** Called with the new task's id after a successful create. */
  onCreated?: (taskId: string) => void
}

/**
 * Document-style task composer.
 *
 * Replaces the old six-field form. Everything lives in a local draft until
 * submit, because every content hook in this codebase is `(taskId)`-scoped and
 * during create there is no id to scope to.
 */
export function TaskComposer({
  open, onClose, initialDraft, initialTitle = '', projectId = null, onCreated,
}: TaskComposerProps) {
  if (!open) return null
  // Keyed remount guarantees a clean draft per open without an effect that
  // would briefly render the previous task's values.
  return (
    <ComposerShell
      onClose={onClose}
      initialDraft={initialDraft}
      initialTitle={initialTitle}
      projectId={projectId}
      onCreated={onCreated}
    />
  )
}

function ComposerShell({
  onClose, initialDraft, initialTitle, projectId, onCreated,
}: Omit<TaskComposerProps, 'open'>) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  const actorName = useAuthStore(s => s.profile?.full_name ?? s.user?.email ?? 'Unknown')
  const { data: org } = useOrganization()

  // Mounted only while open, so every open starts clean — no effect needed.
  // An explicit `initialDraft.title` wins over the inline-row `initialTitle`.
  const [draft, setDraft] = useState<TaskDraft>(() => emptyDraft({
    title: initialTitle || '',
    projectId: projectId ?? null,
    ...initialDraft,
  }))
  const [activeSub, setActiveSub] = useState<number | null>(null)
  const [createAnother, setCreateAnother] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failures, setFailures] = useState<SubmitFailure[] | null>(null)
  const [repeatOn, setRepeatOn] = useState(false)

  const panelRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { titleRef.current?.focus() }, [])

  // Escape closes the composer, but only when no popover is handling it —
  // popovers stop propagation on their own Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  /** The draft currently being edited — the parent, or a selected sub-task. */
  const current = activeSub === null ? draft : draft.subtasks[activeSub]

  const patch = (p: Partial<TaskDraft>) => {
    if (activeSub === null) { setDraft(d => ({ ...d, ...p })); return }
    setDraft(d => ({
      ...d,
      subtasks: d.subtasks.map((s, i) => (i === activeSub ? { ...s, ...p } : s)),
    }))
  }

  const addSubtask = () => {
    setDraft(d => ({ ...d, subtasks: [...d.subtasks, emptyDraft()] }))
    setActiveSub(draft.subtasks.length)
  }

  const removeSubtask = (i: number) => {
    setDraft(d => ({ ...d, subtasks: d.subtasks.filter((_, x) => x !== i) }))
    setActiveSub(a => (a === i ? null : a !== null && a > i ? a - 1 : a))
  }

  const canSubmit = draft.title.trim().length >= 2 && !saving

  const submit = async () => {
    if (!canSubmit || !orgId || !userId) return
    setSaving(true)
    setFailures(null)

    const res = await submitDraft(draft, { orgId, userId, actorName })
    setSaving(false)

    if (!res.task) {
      setFailures(res.failures)
      return
    }

    qc.invalidateQueries({ queryKey: ['tasks'] })

    if (res.failures.length) {
      // The task exists — say so, and name exactly what did not finish.
      setFailures(res.failures)
      return
    }

    toast.success('Task created')
    onCreated?.(res.task.id)

    if (createAnother) {
      setDraft(emptyDraft({ projectId: projectId ?? null }))
      setActiveSub(null)
      titleRef.current?.focus()
    } else {
      onClose()
    }
  }

  const headerTitle = activeSub === null ? 'Create Task' : 'Sub Task'

  const iconBtn =
    'flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-400 ' +
    'hover:text-slate-600 dark:border-slate-600 dark:hover:text-slate-200'

  return (
    /*
      Click-to-close backdrop, deliberately not focusable. The target check
      means only the overlay itself closes, never a click inside the dialog.
      Making it a tab stop would add a stop that announces nothing; the
      keyboard paths are Escape (handler above) and the labelled X below.
    */
    /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto sm:p-4 sm:pt-12"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      {/* role="dialog" kept on a <div>, not native <dialog>: open/onClose is
          prop-driven here (subtask navigation, partial-failure state), and
          native <dialog>'s imperative .showModal()/.close() API plus its own
          backdrop semantics would conflict with that, not just satisfy lint. */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={headerTitle}
        className="flex min-h-dvh w-full flex-col overflow-hidden bg-white shadow-2xl
                   sm:min-h-0 sm:max-w-3xl sm:rounded-2xl sm:border sm:border-slate-100
                   dark:bg-slate-800 dark:sm:border-slate-700"
      >
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-700">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{headerTitle}</h2>

          {activeSub === null && (
            <label className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-sm',
              repeatOn
                ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-700 dark:bg-brand-950/40 dark:text-brand-300'
                : 'border-slate-300 text-slate-500 dark:border-slate-600 dark:text-slate-400',
            )}>
              <input type="checkbox" checked={repeatOn} onChange={e => setRepeatOn(e.target.checked)}
                className="rounded border-slate-300 text-brand-600" />
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" /> Repeat
            </label>
          )}

          <div className="ml-auto flex items-center gap-2">
            {/* Single-org product: shown for parity, disabled because there is
                nothing to switch between. */}
            <span
              title="This workspace"
              className="hidden items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5
                         text-sm text-slate-500 sm:inline-flex dark:border-slate-600 dark:text-slate-400"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              {org?.name ?? 'Workspace'}
            </span>
            <button type="button" onClick={onClose} aria-label="Close composer"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {repeatOn && activeSub === null && (
          <p className="border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
            Recurring tasks are configured under Tasks → Repeated Tasks. This task will be created once.
          </p>
        )}

        <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
          {draft.subtasks.length > 0 && (
            <SubtaskRail
              parent={draft}
              subtasks={draft.subtasks}
              activeIndex={activeSub}
              onSelect={setActiveSub}
              onAdd={addSubtask}
              onRemove={removeSubtask}
            />
          )}

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {/* Title — a textarea so long titles wrap instead of scrolling
                  sideways, with Enter reserved for submit. */}
              <textarea
                ref={titleRef}
                rows={1}
                value={current.title}
                onChange={e => patch({ title: e.target.value })}
                onKeyDown={e => {
                  if (e.key === 'Enter') { e.preventDefault(); if (canSubmit) submit() }
                }}
                placeholder="What needs to be done?"
                aria-label="Task title"
                className="w-full resize-none border-0 bg-transparent p-0 text-2xl font-semibold
                           text-slate-900 outline-none placeholder:text-slate-300
                           dark:text-slate-100 dark:placeholder:text-slate-600"
              />

              <textarea
                rows={2}
                value={current.description}
                onChange={e => patch({ description: e.target.value })}
                placeholder="Add details (optional) — paste an image or drop files"
                aria-label="Task description"
                className="mt-2 w-full resize-none border-0 bg-transparent p-0 text-sm
                           text-slate-600 outline-none placeholder:text-slate-400
                           dark:text-slate-300 dark:placeholder:text-slate-500"
              />

              <div className="mt-6">
                <PropertyChips draft={current} onChange={patch} />
              </div>

              <div className="mt-5">
                <ChecklistSection
                  items={current.checklist}
                  onChange={items => patch({ checklist: items })}
                />
              </div>

              {failures && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30"
                >
                  <p className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    {failures.some(f => f.step === 'Task')
                      ? 'The task could not be created'
                      : 'Task created, but some parts did not save'}
                  </p>
                  <ul className="mt-1.5 space-y-0.5 pl-6 text-xs text-amber-800 dark:text-amber-300">
                    {failures.map((f, i) => <li key={i}>• {f.step}: {f.message}</li>)}
                  </ul>
                  {!failures.some(f => f.step === 'Task') && (
                    <button type="button" onClick={onClose}
                      className="mt-2 ml-6 text-xs font-semibold text-amber-900 underline dark:text-amber-200">
                      Close and review the task
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-3 dark:border-slate-700">
              {/* Attachments need a task row to hang off, so they are offered
                  on the detail panel instead of pretending to work here. */}
              <button type="button" disabled title="Available once the task is created"
                aria-label="Attach a file" className={cn(iconBtn, 'disabled:opacity-40')}>
                <Paperclip className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" disabled title="Available once the task is created"
                aria-label="Attach a link" className={cn(iconBtn, 'disabled:opacity-40')}>
                <Link2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" disabled title="Voice capture is not available yet"
                aria-label="Record a voice note" className={cn(iconBtn, 'disabled:opacity-40')}>
                <Mic className="h-4 w-4" aria-hidden="true" />
              </button>

              {activeSub === null ? (
                <button type="button" onClick={addSubtask}
                  className="ml-1 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100">
                  <Layers className="h-4 w-4" aria-hidden="true" /> Add subtask
                </button>
              ) : (
                <button type="button" onClick={() => setActiveSub(null)}
                  className="ml-1 inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100">
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
                </button>
              )}

              <div className="ml-auto flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={createAnother}
                    onChange={e => setCreateAnother(e.target.checked)}
                    className="rounded border-slate-300 text-brand-600" />
                  Create another
                </label>
                <button
                  type="button"
                  onClick={submit}
                  disabled={!canSubmit}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm
                             font-semibold text-white transition-colors hover:bg-brand-700
                             disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Creating…</>
                    : <><Plus className="h-4 w-4" aria-hidden="true" /> Create Task</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
