import { useMemo, useState } from 'react'
import {
  Plus, Loader2, UserPlus, X, ArrowRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ReorderHandle, moveInList } from '../../../components/ui/ReorderHandle'
import { cn } from '../../../lib/utils'
import { SettingsCard, FieldRow, PillTabs } from './shared'
import { Toggle } from '../../tasks/settings/PanelShell'
import { REQUIREMENT_LEVELS } from '../../tasks/settings/types'
import { STEP_COLORS } from '../../../components/projects/types'
import { useAssignableStaff } from '../../../hooks/useTaskFormOptions'
import {
  useProjectSteps, useCreateProjectStep, useUpdateProjectStep,
  useDeleteProjectStep, useReorderProjectSteps,
  useStepApprovers, useAddStepApprover, useRemoveStepApprover,
  useStepValidation, useUpsertStepValidation,
} from '../../../hooks/useProjects'
import type {
  ProjectStep, StepOwnerMode, CloseRequirementLevel, ProjectStepValidation,
} from '../../../types'

type StepView = 'steps' | 'flow'
type TimeUnit = 'minutes' | 'hours' | 'days'

const OWNER_MODES: { value: StepOwnerMode; label: string }[] = [
  { value: 'single',      label: 'Single owner' },
  { value: 'any_member',  label: 'Any member' },
  { value: 'all_members', label: 'All members' },
]

/** Picks the largest unit that divides cleanly, so 120 shows as "2 hours". */
function splitMinutes(total: number | null): { value: string; unit: TimeUnit } {
  if (total == null) return { value: '', unit: 'minutes' }
  if (total && total % 1440 === 0) return { value: String(total / 1440), unit: 'days' }
  if (total && total % 60 === 0) return { value: String(total / 60), unit: 'hours' }
  return { value: String(total), unit: 'minutes' }
}

const UNIT_FACTOR: Record<TimeUnit, number> = { minutes: 1, hours: 60, days: 1440 }

/* ─── Approvers ────────────────────────────────────────────────────────── */

function StepApprovers({ stepId }: { stepId: string }) {
  const { data: approvers = [], isLoading } = useStepApprovers(stepId)
  const { data: staff = [] } = useAssignableStaff()
  const add = useAddStepApprover(stepId)
  const removeApprover = useRemoveStepApprover(stepId)
  const [picking, setPicking] = useState(false)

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
    <div className="flex flex-col gap-2 mt-2">
      {approvers.length === 0 ? (
        <p className="text-xs text-slate-400 dark:text-slate-500">
          No approvers yet. Anyone can move a task into this step.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {approvers.map(a => (
            <li key={a.id} className="badge bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 gap-1">
              {nameOf(a.approver_id)}
              <button
                type="button"
                aria-label={`Remove ${nameOf(a.approver_id)}`}
                onClick={() => removeApprover.mutate(a.id)}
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
              add.mutate(e.target.value)
              setPicking(false)
            }}
            className="input py-1 text-sm w-56"
          >
            <option value="" disabled>Select a person…</option>
            {available.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
          <button type="button" onClick={() => setPicking(false)} className="btn btn-secondary btn-sm">
            Cancel
          </button>
        </div>
      ) : available.length > 0 && (
        <button
          type="button"
          onClick={() => setPicking(true)}
          className="btn btn-secondary btn-sm self-start"
        >
          <UserPlus className="w-3.5 h-3.5" /> Add Approver
        </button>
      )}
    </div>
  )
}

/* ─── Per-step close rules ─────────────────────────────────────────────── */

function StepCloseRules({ stepId }: { stepId: string }) {
  const { data: validation } = useStepValidation(stepId)
  const save = useUpsertStepValidation(stepId)

  const level = (k: keyof ProjectStepValidation): CloseRequirementLevel =>
    (validation?.[k] as CloseRequirementLevel) ?? 'hidden'

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 mt-2 flex flex-col gap-3">
      {([
        ['close_geo_location',  'Geo location'],
        ['close_attachment',    'Attachment'],
        ['close_comment',       'Comment'],
        ['close_image_capture', 'Image capture'],
      ] as const).map(([key, label]) => (
        <div key={key} className="flex items-center justify-between gap-3 flex-wrap">
          <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
          <select
            aria-label={`${label} for this step`}
            value={level(key)}
            onChange={e => save.mutate({ [key]: e.target.value as CloseRequirementLevel })}
            className="input py-1 text-sm w-36"
          >
            {REQUIREMENT_LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </div>
      ))}
      {save.isPending && (
        <p className="text-xs text-slate-400 flex items-center gap-1.5">
          <Loader2 className="w-3 h-3 animate-spin" /> Saving…
        </p>
      )}
    </div>
  )
}

/* ─── Steps panel ──────────────────────────────────────────────────────── */

export function StepsPanel({ projectId }: { projectId: string }) {
  const { data: steps = [], isLoading } = useProjectSteps(projectId)
  const { data: staff = [] } = useAssignableStaff()
  const createStep = useCreateProjectStep(projectId)
  const updateStep = useUpdateProjectStep(projectId)
  const deleteStep = useDeleteProjectStep(projectId)
  const reorderSteps = useReorderProjectSteps(projectId)

  const [view, setView] = useState<StepView>('steps')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)
  const [rulesNote, setRulesNote] = useState(false)

  const selected = steps.find(s => s.id === selectedId) ?? steps[0] ?? null
  const selectedIndex = selected ? steps.findIndex(s => s.id === selected.id) : -1

  /* Following next_step_id from `candidate` must never reach `from`. */
  const reaches = useMemo(() => {
    const byId = new Map(steps.map(s => [s.id, s]))
    return (candidateId: string, fromId: string): boolean => {
      const seen = new Set<string>()
      let cursor: string | null = candidateId
      while (cursor && !seen.has(cursor)) {
        if (cursor === fromId) return true
        seen.add(cursor)
        cursor = byId.get(cursor)?.next_step_id ?? null
      }
      return false
    }
  }, [steps])

  const addStep = () => {
    const order = steps.length ? Math.max(...steps.map(s => s.sort_order)) + 1 : 1
    createStep.mutate({
      name: `Step ${steps.length + 1}`,
      color: STEP_COLORS[steps.length % STEP_COLORS.length],
      sort_order: order,
    })
  }

  const commitRename = () => {
    if (!selected) return
    const name = draftName.trim()
    setRenaming(false)
    if (!name || name === selected.name) return
    updateStep.mutate({ id: selected.id, payload: { name } })
  }

  const patch = (payload: Partial<ProjectStep>) => {
    if (!selected) return
    updateStep.mutate({ id: selected.id, payload })
  }

  const dropStep = (targetId: string) => {
    if (!dragId || dragId === targetId) { setDragId(null); return }
    const from = steps.findIndex(s => s.id === dragId)
    const to = steps.findIndex(s => s.id === targetId)
    setDragId(null)
    if (from < 0 || to < 0) return
    const next = [...steps]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    reorderSteps.mutate(next.map(s => s.id))
  }

  const time = splitMinutes(selected?.time_limit_minutes ?? null)

  const saveTime = (value: string, unit: TimeUnit) => {
    const n = Number(value)
    patch({ time_limit_minutes: value === '' || Number.isNaN(n) ? null : Math.round(n * UNIT_FACTOR[unit]) })
  }

  return (
    <SettingsCard
      title="Steps"
      info="The stages a task moves through inside this project."
      action={
        <div className="flex items-center gap-2 flex-wrap">
          <PillTabs<StepView>
            size="sm"
            tabs={[{ value: 'steps', label: 'Steps' }, { value: 'flow', label: 'Flow' }]}
            value={view}
            onChange={setView}
          />
          <button
            type="button"
            onClick={addStep}
            disabled={createStep.isPending}
            className="btn bg-brand-600 text-white hover:bg-brand-700 btn-sm disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" /> Add step
          </button>
        </div>
      }
    >
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-slate-400 dark:text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading steps…
        </div>
      ) : steps.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-12">
          No steps yet. Add one to define how work moves.
        </p>
      ) : view === 'flow' ? (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            {steps.map((s, i) => (
              <span key={s.id} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{s.name}</span>
                  {!s.next_step_id && (
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">end</span>
                  )}
                </span>
                {i < steps.length - 1 && <ArrowRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />}
              </span>
            ))}
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-4">
            Read-only. Switch to the Steps view to edit owners, limits and rules.
          </p>
        </>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5">

          {/* Left: step list */}
          <ul className={cn(
            'rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700 h-fit',
            reorderSteps.isPending && 'opacity-70 pointer-events-none',
          )}>
            {steps.map((s, i) => (
              // Drag listeners are a mouse affordance; the keyboard path is the
              // ReorderHandle below (Alt+Arrow), so they need no key equivalent.
              // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
              <li
                key={s.id}
                draggable
                onDragStart={() => setDragId(s.id)}
                onDragOver={e => e.preventDefault()}
                onDrop={() => dropStep(s.id)}
                className={cn(dragId === s.id && 'opacity-50')}
              >
                <button
                  type="button"
                  onClick={() => { setSelectedId(s.id); setRenaming(false) }}
                  className={cn(
                    'w-full px-3 py-3 flex items-center gap-2 text-left',
                    selected?.id === s.id
                      ? 'bg-brand-50 dark:bg-brand-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-700/40',
                  )}
                >
                  <ReorderHandle
                    label={s.name}
                    canMoveUp={i > 0}
                    canMoveDown={i < steps.length - 1}
                    disabled={reorderSteps.isPending}
                    onMove={dir => reorderSteps.mutate(
                      moveInList(steps.map(x => x.id), s.id, dir),
                    )}
                  />
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex-1 min-w-0 truncate">
                    {s.name}
                  </span>
                  {!s.next_step_id && (
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 shrink-0">end</span>
                  )}
                </button>
              </li>
            ))}
          </ul>

          {/* Right: detail */}
          {selected && (
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-3 flex-wrap pb-4 border-b border-slate-100 dark:border-slate-700">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: selected.color }} />
                  {renaming ? (
                    <input
                      ref={el => el?.focus()}
                      value={draftName}
                      onChange={e => setDraftName(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={e => {
                        if (e.key === 'Enter') commitRename()
                        if (e.key === 'Escape') setRenaming(false)
                      }}
                      className="input py-1 text-lg font-bold"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setRenaming(true); setDraftName(selected.name) }}
                      className="text-xl font-bold text-slate-900 dark:text-slate-100 truncate hover:text-brand-600 dark:hover:text-brand-400"
                    >
                      {selected.name}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm text-slate-400 dark:text-slate-500">
                    Step {selectedIndex + 1} of {steps.length}
                  </span>
                  <button
                    type="button"
                    disabled={deleteStep.isPending || steps.length <= 1}
                    title={steps.length <= 1 ? 'A project needs at least one step' : undefined}
                    onClick={() => {
                      deleteStep.mutate(selected.id)
                      setSelectedId(null)
                    }}
                    className="text-sm font-semibold text-red-600 hover:text-red-700 disabled:opacity-40"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <FieldRow label="Owner" info="Who is accountable for work sitting in this step.">
                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    aria-label="Step owner"
                    value={selected.owner_id ?? ''}
                    onChange={e => patch({ owner_id: e.target.value || null })}
                    className="input py-1.5 text-sm w-full sm:w-56"
                  >
                    <option value="">Unassigned</option>
                    {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                  </select>
                  <select
                    aria-label="Owner mode"
                    value={selected.owner_mode}
                    onChange={e => patch({ owner_mode: e.target.value as StepOwnerMode })}
                    className="input py-1.5 text-sm w-full sm:w-44"
                  >
                    {OWNER_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
              </FieldRow>

              <FieldRow label="Time limit" info="How long a task may sit in this step before it is late.">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="number"
                    min={0}
                    aria-label="Time limit"
                    placeholder="none"
                    disabled={selected.pick_at_runtime}
                    value={time.value}
                    onChange={e => saveTime(e.target.value, time.unit)}
                    className="input py-1.5 text-sm w-28 disabled:opacity-50"
                  />
                  <select
                    aria-label="Time limit unit"
                    disabled={selected.pick_at_runtime}
                    value={time.unit}
                    onChange={e => saveTime(time.value, e.target.value as TimeUnit)}
                    className="input py-1.5 text-sm w-32 disabled:opacity-50"
                  >
                    <option value="minutes">Minutes</option>
                    <option value="hours">Hours</option>
                    <option value="days">Days</option>
                  </select>
                  <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 ml-auto">
                    <input
                      type="checkbox"
                      checked={selected.pick_at_runtime}
                      onChange={e => patch({ pick_at_runtime: e.target.checked })}
                      className="rounded border-slate-300 dark:border-slate-600"
                    />
                    Pick at runtime
                  </label>
                </div>
              </FieldRow>

              <FieldRow label="Reopen" info="Whether a closed task can return to an open status.">
                <div className="flex items-center gap-3">
                  <Toggle
                    checked={selected.allow_reopen}
                    onChange={v => patch({ allow_reopen: v })}
                    label="Allow reopening"
                  />
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    Closed tasks can move back to an open status
                  </span>
                </div>
              </FieldRow>

              <FieldRow label="Close rules" info="What must be captured when closing a task in this step.">
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={selected.override_validation}
                    onChange={e => patch({ override_validation: e.target.checked })}
                    className="rounded border-slate-300 dark:border-slate-600"
                  />
                  Override project Validation for this step
                </label>
                {selected.override_validation
                  ? <StepCloseRules stepId={selected.id} />
                  : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                      Uses project Settings → Validation close requirements.
                    </p>
                  )}
              </FieldRow>

              <FieldRow
                label="Status"
                info="Statuses are shared across the workspace, not per project."
                description="Statuses are defined once for the whole workspace."
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="badge bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                    <span className="w-2 h-2 rounded-full bg-slate-400 mr-1" /> Pending
                  </span>
                  <span className="badge bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                    <span className="w-2 h-2 rounded-full bg-brand-500 mr-1" /> In Progress
                  </span>
                  <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                    <span className="w-2 h-2 rounded-full bg-amber-500 mr-1" /> Reopen · Reopen
                  </span>
                  <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1" /> Completed · Closed
                  </span>
                  <Link
                    to="/tasks/settings"
                    className="text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400 ml-auto"
                  >
                    Edit
                  </Link>
                </div>
              </FieldRow>

              <FieldRow label="Then starts" info="Which step begins once this one closes.">
                <select
                  aria-label="Then starts"
                  value={selected.next_step_id ?? ''}
                  onChange={e => patch({ next_step_id: e.target.value || null })}
                  className="input py-1.5 text-sm w-full sm:w-72"
                >
                  <option value="">Nothing — this is the last step</option>
                  {steps.filter(s => s.id !== selected.id).map(s => {
                    const cycles = reaches(s.id, selected.id)
                    return (
                      <option key={s.id} value={s.id} disabled={cycles}>
                        {s.name}{cycles ? ' — would loop' : ''}
                      </option>
                    )
                  })}
                </select>
              </FieldRow>

              <FieldRow label="Approval on entry" info="Require a named approver before work enters this step.">
                <div className="flex items-center gap-3">
                  <Toggle
                    checked={selected.approval_on_entry}
                    onChange={v => patch({ approval_on_entry: v })}
                    label="Approval on entry"
                  />
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {selected.approval_on_entry ? 'approval required to enter' : 'no approval needed to enter'}
                  </span>
                </div>
                {selected.approval_on_entry && <StepApprovers stepId={selected.id} />}
              </FieldRow>

              <FieldRow label="Extra rules" info="Conditional routing beyond the simple sequence.">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    None — this step runs in sequence
                  </span>
                  <button
                    type="button"
                    onClick={() => setRulesNote(v => !v)}
                    className="btn btn-secondary btn-sm"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add rule
                  </button>
                </div>
                {rulesNote && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700 px-3 py-2">
                    There is no rules engine yet, so this does nothing. Conditional routing arrives in a later phase.
                  </p>
                )}
              </FieldRow>
            </div>
          )}
        </div>
      )}
    </SettingsCard>
  )
}
