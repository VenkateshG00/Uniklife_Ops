import { useId, useState } from 'react'
import {
  SlidersHorizontal, Layers, Plus, Trash2, ChevronDown,
  UserPlus, RotateCcw, CheckCheck, Save, Loader2, X,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import { neutral } from '../../../lib/tokens'
import { ReorderHandle, moveInList } from '../../../components/ui/ReorderHandle'
import { PanelHeader, SectionHeading, Toggle } from './PanelShell'
import { STAGE_CATEGORY_LABEL, STAGE_CATEGORY_PILL, REQUIREMENT_LEVELS } from './types'
import {
  useTaskStages, useCreateTaskStage, useUpdateTaskStage,
  useDeleteTaskStage, useReorderTaskStages,
  useStageApprovers, useAddStageApprover, useRemoveStageApprover,
  useTaskWorkspaceSettings, useUpdateTaskWorkspaceSettings,
  useTaskCustomFields,
} from '../../../hooks/useTaskAdmin'
import { useAssignableStaff } from '../../../hooks/useTaskFormOptions'
import type {
  TaskStage, TaskWorkspaceSettings, CloseRequirementLevel, RepeatFallback, RepeatDueMode,
} from '../../../types'

/* ─── Stage approvers ──────────────────────────────────────────────────────
   Its own component so the query only runs for the expanded stage. */

function StageApprovers({ stageId }: { stageId: string }) {
  const { data: approvers = [], isLoading } = useStageApprovers(stageId)
  const { data: staff = [] } = useAssignableStaff()
  const add = useAddStageApprover()
  const removeApprover = useRemoveStageApprover()
  const [picking, setPicking] = useState(false)

  // approver_id references auth.users with no FK to profiles, so PostgREST
  // cannot embed the name — resolve it against the staff list instead.
  const nameOf = (id: string) => staff.find(s => s.id === id)?.full_name ?? 'Unknown user'

  const assigned = new Set(approvers.map(a => a.approver_id))
  const available = staff.filter(s => !assigned.has(s.id))

  if (isLoading) {
    return (
      <p className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
        <Loader2 className="w-3 h-3 animate-spin" /> Loading approvers…
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {approvers.length === 0 ? (
        <p className="text-xs text-slate-400 dark:text-slate-500">
          No approvers yet. Tasks entering this stage close immediately.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {approvers.map(a => (
            <li
              key={a.id}
              className="badge bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 gap-1"
            >
              {nameOf(a.approver_id)}
              <button
                type="button"
                aria-label={`Remove ${nameOf(a.approver_id)}`}
                onClick={() => removeApprover.mutate({ id: a.id, stageId })}
                className="hover:text-brand-900 dark:hover:text-brand-100"
              >
                <X className="w-3 h-3" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {picking ? (
        <div className="flex items-center gap-2 flex-wrap">
          <select
            ref={el => el?.focus()}
            aria-label="Choose an approver"
            defaultValue=""
            onChange={e => {
              if (!e.target.value) return
              add.mutate({ stageId, approverId: e.target.value })
              setPicking(false)
            }}
            className="input py-1 text-sm w-56"
          >
            <option value="" disabled>Select a person…</option>
            {available.map(s => (
              <option key={s.id} value={s.id}>
                {s.full_name}{s.job_title ? ` · ${s.job_title}` : ''}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => setPicking(false)} className="btn btn-secondary btn-sm">
            Cancel
          </button>
        </div>
      ) : (
        available.length > 0 && (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="btn btn-secondary btn-sm self-start"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Approver
          </button>
        )
      )}
    </div>
  )
}

/* ─── General panel ───────────────────────────────────────────────────────── */

type CloseDraft = Partial<
  Pick<
    TaskWorkspaceSettings,
    | 'allow_reopen_closed'
    | 'close_geo_location' | 'close_attachment' | 'close_comment' | 'close_image_capture'
    | 'close_allow_multiple_photos' | 'close_camera_only'
  >
>

export function GeneralPanel() {
  const dueModeId = useId()
  const { data: stages = [], isLoading: stagesLoading } = useTaskStages()
  const createStage = useCreateTaskStage()
  const updateStage = useUpdateTaskStage()
  const deleteStage = useDeleteTaskStage()
  const reorderStages = useReorderTaskStages()

  const { data: settings, isLoading: settingsLoading } = useTaskWorkspaceSettings()
  const saveSettings = useUpdateTaskWorkspaceSettings()

  const { data: taskFields = [] } = useTaskCustomFields('task')
  const requiredFields = taskFields.filter(f => f.is_required_on_close)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [newStageName, setNewStageName] = useState<string | null>(null)

  // Only the user's unsaved overrides live here; everything else reads through
  // to the server row. Avoids syncing server state into local state.
  const [draft, setDraft] = useState<CloseDraft>({})
  const dirty = Object.keys(draft).length > 0

  const val = <K extends keyof CloseDraft>(key: K): NonNullable<CloseDraft[K]> | undefined =>
    (draft[key] ?? settings?.[key]) as NonNullable<CloseDraft[K]> | undefined

  const edit = <K extends keyof CloseDraft>(key: K, value: NonNullable<CloseDraft[K]>) =>
    setDraft(d => ({ ...d, [key]: value }))

  const persistDraft = () => {
    if (!dirty) return
    saveSettings.mutate(draft, { onSuccess: () => setDraft({}) })
  }

  /* ---- stages ---- */

  const nextOrder = stages.length ? Math.max(...stages.map(s => s.sort_order)) + 1 : 1

  const commitNewStage = () => {
    const name = (newStageName ?? '').trim()
    if (!name) { setNewStageName(null); return }
    createStage.mutate(
      { name, category: 'open', color: neutral[500], sort_order: nextOrder },
      { onSuccess: () => setNewStageName(null) },
    )
  }

  const commitRename = (stage: TaskStage) => {
    const name = editingName.trim()
    setEditingId(null)
    if (!name || name === stage.name) return
    updateStage.mutate({ id: stage.id, payload: { name } })
  }

  const dropStage = (targetId: string) => {
    if (!dragId || dragId === targetId) { setDragId(null); return }
    const from = stages.findIndex(s => s.id === dragId)
    const to = stages.findIndex(s => s.id === targetId)
    setDragId(null)
    if (from < 0 || to < 0) return
    const next = [...stages]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    reorderStages.mutate(next.map(s => s.id))
  }

  /* ---- repeated defaults: these save on change ---- */

  const repeat = <K extends keyof TaskWorkspaceSettings>(key: K) => settings?.[key]

  const setRepeat = (patch: Partial<TaskWorkspaceSettings>) => saveSettings.mutate(patch)

  const anyFallbackDay =
    Boolean(settings?.repeat_skip_on_holiday) ||
    Boolean(settings?.repeat_skip_on_week_off) ||
    Boolean(settings?.repeat_skip_on_leave)

  const imageOff = (val('close_image_capture') ?? 'hidden') === 'hidden'
  const controlsDisabled = settingsLoading || !settings

  return (
    <>
      <PanelHeader
        icon={SlidersHorizontal}
        title="General Settings"
        subtitle="Default configs, prefix & timers"
        action={
          <button
            type="button"
            disabled={!dirty || saveSettings.isPending}
            onClick={persistDraft}
            className="btn bg-brand-600 text-white hover:bg-brand-700 disabled:hover:bg-brand-600"
          >
            {saveSettings.isPending
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
              : <><Save className="w-4 h-4" /> Save Changes</>}
          </button>
        }
      />

      {/* ---------------- STAGES ---------------- */}
      <section className="pt-6">
        <SectionHeading
          icon={Layers}
          label="Stages"
          subline={`${stages.length} stages — add, rename, reorder, or delete`}
          action={
            <button
              type="button"
              onClick={() => setNewStageName('')}
              disabled={newStageName !== null}
              className="btn bg-brand-600 text-white hover:bg-brand-700 btn-sm disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stage
            </button>
          }
        />

        <p className="text-xs text-slate-600 dark:text-slate-300 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700 px-4 py-3 mb-3">
          <strong className="font-semibold">Category</strong> (Open / Closed / Reopen) sets the stage type — not the
          status name. Closed stages can require <strong className="font-semibold">approval on entry</strong>.
        </p>

        {stagesLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-slate-400 dark:text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading stages…
          </div>
        ) : (
          <ul className={cn(
            'rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700',
            reorderStages.isPending && 'opacity-70 pointer-events-none',
          )}>
            {stages.map((st, i) => (
              // Drag listeners are a mouse affordance; the keyboard path is the
              // ReorderHandle below (Alt+Arrow), so they need no key equivalent.
              // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
              <li
                key={st.id}
                draggable
                onDragStart={() => setDragId(st.id)}
                onDragOver={e => e.preventDefault()}
                onDrop={() => dropStage(st.id)}
                className={cn(
                  'px-3 py-3 flex items-center gap-3 flex-wrap',
                  dragId === st.id && 'opacity-50',
                )}
              >
                <ReorderHandle
                  label={st.name}
                  canMoveUp={i > 0}
                  canMoveDown={i < stages.length - 1}
                  disabled={reorderStages.isPending}
                  onMove={dir => reorderStages.mutate(
                    moveInList(stages.map(x => x.id), st.id, dir),
                  )}
                />
                <span className="text-xs text-slate-400 dark:text-slate-500 w-4 tabular-nums shrink-0">{i + 1}</span>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: st.color }} />

                {editingId === st.id ? (
                  <input
                    ref={el => el?.focus()}
                    value={editingName}
                    onChange={e => setEditingName(e.target.value)}
                    onBlur={() => commitRename(st)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') commitRename(st)
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                    className="input py-1 text-sm flex-1 min-w-[8rem]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => { setEditingId(st.id); setEditingName(st.name) }}
                    className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex-1 min-w-0 text-left truncate hover:text-brand-600 dark:hover:text-brand-400"
                  >
                    {st.name}
                  </button>
                )}

                <span className={cn('badge shrink-0', STAGE_CATEGORY_PILL[st.category])}>
                  {STAGE_CATEGORY_LABEL[st.category]}
                </span>

                {st.category !== 'reopen' && (
                  <button
                    type="button"
                    aria-label={`Delete ${st.name}`}
                    disabled={deleteStage.isPending}
                    onClick={() => deleteStage.mutate(st.id)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                {st.category === 'closed' && (
                  <button
                    type="button"
                    aria-label="Toggle approvers"
                    aria-expanded={expandedId === st.id}
                    onClick={() => setExpandedId(id => (id === st.id ? null : st.id))}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
                  >
                    <ChevronDown className={cn('w-4 h-4 transition-transform', expandedId === st.id && 'rotate-180')} />
                  </button>
                )}

                {expandedId === st.id && st.category === 'closed' && (
                  <div className="w-full pl-11 pt-2">
                    <StageApprovers stageId={st.id} />
                  </div>
                )}
              </li>
            ))}

            {newStageName !== null && (
              <li className="px-3 py-3 flex items-center gap-3">
                <span className="w-4 shrink-0" />
                <span className="text-xs text-slate-400 w-4 tabular-nums shrink-0">{stages.length + 1}</span>
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                <input
                  ref={el => el?.focus()}
                  value={newStageName}
                  placeholder="Stage name"
                  onChange={e => setNewStageName(e.target.value)}
                  onBlur={commitNewStage}
                  onKeyDown={e => {
                    if (e.key === 'Enter') commitNewStage()
                    if (e.key === 'Escape') setNewStageName(null)
                  }}
                  className="input py-1 text-sm flex-1 min-w-[8rem]"
                />
                {createStage.isPending && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
              </li>
            )}
          </ul>
        )}
      </section>

      {/* ---------------- ALLOW REOPENING ---------------- */}
      <section className="pt-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Allow reopening closed tasks
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              When off, tasks moved to a closed stage cannot be moved back to an open stage.
            </p>
          </div>
          <div className={cn(controlsDisabled && 'opacity-50 pointer-events-none')}>
            <Toggle
              checked={val('allow_reopen_closed') ?? true}
              onChange={v => edit('allow_reopen_closed', v)}
              label="Allow reopening closed tasks"
            />
          </div>
        </div>
      </section>

      {/* ---------------- CLOSE REQUIREMENTS ---------------- */}
      <section className="pt-8">
        <SectionHeading
          icon={CheckCheck}
          label="Close requirements"
          subline="What must be captured when a task moves to a closed stage."
        />

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col gap-4">

          {([
            ['close_geo_location',  'Geo location',  'Capture device location when closing a task.'],
            ['close_attachment',    'Attachment',    'Allow file uploads when closing a task.'],
            ['close_comment',       'Comment',       'Collect a closing note when moving to a closed stage.'],
            ['close_image_capture', 'Image capture', 'Capture a photo from the device camera when closing.'],
          ] as const).map(([key, label, desc]) => (
            <div key={key} className="flex items-center justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
              </div>
              <select
                aria-label={label}
                disabled={controlsDisabled}
                value={val(key) ?? 'hidden'}
                onChange={e => edit(key, e.target.value as CloseRequirementLevel)}
                className="input w-40 shrink-0 disabled:opacity-50"
              >
                {REQUIREMENT_LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
          ))}

          {/* Image capture sub-options */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-700/30 p-3">
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {([
                ['close_allow_multiple_photos', 'Allow multiple photos'],
                ['close_camera_only', 'Camera only (no uploads from files or gallery)'],
              ] as const).map(([key, label]) => (
                <label
                  key={key}
                  className={cn(
                    'flex items-center gap-2 text-sm',
                    imageOff || controlsDisabled
                      ? 'text-slate-400 dark:text-slate-500'
                      : 'text-slate-700 dark:text-slate-200',
                  )}
                >
                  <input
                    type="checkbox"
                    disabled={imageOff || controlsDisabled}
                    checked={val(key) ?? false}
                    onChange={e => edit(key, e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600 disabled:opacity-50"
                  />
                  {label}
                </label>
              ))}
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
              Set Image capture to Optional or Required to use these.
            </p>
          </div>

          {/* Required custom fields */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Required custom fields</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Fields that must be filled before any task can move to a closed stage.
            </p>
            {requiredFields.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-3">
                No workspace custom fields yet. Add them in Custom fields first.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-2 mt-3">
                {requiredFields.map(f => (
                  <li
                    key={f.id}
                    className="badge bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                  >
                    {f.label}
                  </li>
                ))}
              </ul>
            )}
          </div>

        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
          Individual tasks, templates and repeated tasks can ask for more than this, never less.
        </p>

        <div className="flex justify-end mt-3">
          <button
            type="button"
            disabled={!dirty || saveSettings.isPending}
            onClick={persistDraft}
            className="btn bg-brand-600 text-white hover:bg-brand-700 disabled:hover:bg-brand-600"
          >
            {saveSettings.isPending
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
              : 'Save close requirements'}
          </button>
        </div>
      </section>

      {/* ---------------- REPEATED TASK CALENDAR DEFAULTS ---------------- */}
      <section className="pt-8">
        <SectionHeading
          label="Repeated task calendar defaults"
          subline="New repeated tasks start with these settings. Changes save automatically."
          rightNote={saveSettings.isPending ? 'Saving…' : 'Saved'}
        />

        <div className={cn(
          'rounded-xl border border-slate-200 dark:border-slate-700 p-4',
          controlsDisabled && 'opacity-50 pointer-events-none',
        )}>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">When the date falls on</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 mb-4">
            {([
              ['repeat_skip_on_holiday',  'Holiday'],
              ['repeat_skip_on_week_off', 'Week off'],
              ['repeat_skip_on_leave',    'Leave'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={Boolean(repeat(key))}
                  onChange={e => setRepeat({ [key]: e.target.checked })}
                  className="rounded border-slate-300 dark:border-slate-600"
                />
                {label}
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            {([
              ['skip',                 'Skip generation'],
              ['previous_working_day', 'Generate on previous working day'],
              ['next_working_day',     'Generate on next working day'],
            ] as const).map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  'flex items-center gap-2 text-sm',
                  anyFallbackDay ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500',
                )}
              >
                <input
                  type="radio"
                  name="fallback-rule"
                  disabled={!anyFallbackDay}
                  checked={settings?.repeat_fallback === value}
                  onChange={() => setRepeat({ repeat_fallback: value as RepeatFallback })}
                  className="disabled:opacity-50"
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className={cn(
          'rounded-xl border border-slate-200 dark:border-slate-700 p-4 mt-4',
          controlsDisabled && 'opacity-50 pointer-events-none',
        )}>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Repeated tasks</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Workspace-wide rules for due dates and missed schedule dates. The repeated form follows these settings and
            does not override them.
          </p>

          <p id={`${dueModeId}-legend`} className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-4 mb-2">
            How should the due date be set?
          </p>

          <div className="flex flex-col gap-3" role="radiogroup" aria-labelledby={`${dueModeId}-legend`}>
            {([
              ['create_plus_offset', 'From create time plus hours/days',
                'Tip is created at create time. Due is create time + hours/days when set; leave hours empty for no due date.'],
              ['schedule_date', 'Same as the schedule date',
                'Due date is the schedule date itself. One open tip at a time.'],
            ] as const).map(([value, label, tip]) => (
              <label
                key={value}
                htmlFor={`${dueModeId}-${value}`}
                // Names the label from the title span below. The text is nested
                // two levels deep for layout, which oxlint's reader does not reach.
                aria-labelledby={`${dueModeId}-${value}-title`}
                className="flex items-start gap-2 text-sm"
              >
                <input
                  id={`${dueModeId}-${value}`}
                  type="radio"
                  name="due-date-rule"
                  checked={settings?.repeat_due_mode === value}
                  onChange={() => setRepeat({ repeat_due_mode: value as RepeatDueMode })}
                  className="mt-1"
                />
                <span className="min-w-0">
                  <span id={`${dueModeId}-${value}-title`} className="block text-slate-900 dark:text-slate-100">{label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{tip}</span>
                </span>
              </label>
            ))}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-4">
            If create time is left blank on a repeated template, the system stores a time between 6:00 and 9:00 in the
            workspace owner timezone. In Same as the schedule date, finishing a tip before its due time waits until that
            due time. Finishing it after the due time creates the next tip immediately.
          </p>
        </div>
      </section>
    </>
  )
}
