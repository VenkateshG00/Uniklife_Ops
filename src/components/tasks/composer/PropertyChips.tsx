import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import {
  AlarmClock, Bell, Calendar, CircleDot, ClipboardCheck, FolderOpen,
  Plus, Tag, UserPlus, X,
} from 'lucide-react'

import { PropertyChip } from './PropertyChip'
import {
  Popover, PopoverEmpty, PopoverFooterAction, PopoverHeading,
  PopoverList, PopoverOption, PopoverSearch,
} from './Popover'
import {
  DEFAULT_CLOSE_REQUIREMENTS, tempId,
  type CloseLevel, type CloseRequirementsDraft, type ReminderDraft, type TaskDraft,
} from './types'

import { useAssignableStaff } from '../../../hooks/useTaskFormOptions'
import {
  useTaskCategories, useTaskCustomFields, useTaskPriorities,
  useTaskStages, useTaskTags, useTaskWorkspaceSettings,
} from '../../../hooks/useTaskAdmin'
import { useProjects, useProjectSteps } from '../../../hooks/useProjects'
import { priority as priorityTokens } from '../../../lib/tokens'
import { cn } from '../../../lib/utils'
import type { Priority } from '../../../types'

export type ChipKey =
  | 'assignee' | 'due' | 'priority' | 'project' | 'status' | 'followers'
  | 'category' | 'tags' | 'close' | 'reminders'

const PRIORITY_ORDER: Priority[] = ['low', 'medium', 'high', 'critical']
const CLOSE_LEVELS: CloseLevel[] = ['off', 'optional', 'required']

export interface PropertyChipsProps {
  draft: TaskDraft
  onChange: (patch: Partial<TaskDraft>) => void
  /**
   * Chips the host renders elsewhere, or cannot persist.
   *
   * Deliberately the only escape hatch: every extra prop is somewhere the two
   * hosts can drift apart, which is the problem this component exists to fix.
   */
  hide?: ChipKey[]
  /** Freezes every chip while a write is in flight. */
  disabled?: boolean
}

/** Initials for an avatar bubble. */
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export function PropertyChips({ draft, onChange, hide, disabled }: PropertyChipsProps) {
  const navigate = useNavigate()
  const [openChip, setOpenChip] = useState<ChipKey | null>(null)
  const toggle = (k: ChipKey) => setOpenChip(c => (c === k ? null : k))
  const close = () => setOpenChip(null)
  const shown = (k: ChipKey) => !hide?.includes(k)

  const { data: staff = [] } = useAssignableStaff()
  const { data: priorities = [] } = useTaskPriorities()
  const { data: stages = [] } = useTaskStages()
  const { data: categories = [] } = useTaskCategories()
  const { data: tags = [] } = useTaskTags()
  const { data: projects = [] } = useProjects()
  const { data: settings } = useTaskWorkspaceSettings()
  const { data: customFields = [] } = useTaskCustomFields('task')
  // A project's own steps replace the workspace stages once one is chosen.
  const { data: projectSteps = [] } = useProjectSteps(draft.projectId ?? '')

  const [q, setQ] = useState<Record<string, string>>({})
  const setQuery = (k: string, v: string) => setQ(s => ({ ...s, [k]: v }))
  const filter = <T,>(list: T[], k: string, get: (x: T) => string) => {
    const term = (q[k] ?? '').toLowerCase().trim()
    return term ? list.filter(x => get(x).toLowerCase().includes(term)) : list
  }

  const assignee = staff.find(s => s.id === draft.assigneeId) ?? null
  const chosenProject = projects.find((p: { id: string }) => p.id === draft.projectId) ?? null
  const stageSource = draft.projectId ? projectSteps : stages
  const chosenStage = stageSource.find((s: { id: string }) => s.id === draft.stageId) ?? null
  const chosenCategory = categories.find(c => c.id === draft.categoryId) ?? null
  const chosenTags = tags.filter(t => draft.tagIds.includes(t.id))

  // Workspace defaults seed the override so the popover opens showing what is
  // actually in force, not a row of "off".
  const effectiveClose: CloseRequirementsDraft = useMemo(() => {
    if (draft.closeRequirements) return draft.closeRequirements
    if (!settings) return DEFAULT_CLOSE_REQUIREMENTS
    return {
      photo: (settings.close_image_capture as CloseLevel) ?? 'off',
      location: (settings.close_geo_location as CloseLevel) ?? 'off',
      comment: (settings.close_comment as CloseLevel) ?? 'off',
      attachment: (settings.close_attachment as CloseLevel) ?? 'off',
      allow_multiple_photos: settings.close_allow_multiple_photos ?? true,
      camera_only: settings.close_camera_only ?? false,
    }
  }, [draft.closeRequirements, settings])

  const patchClose = (patch: Partial<CloseRequirementsDraft>) =>
    onChange({ closeRequirements: { ...effectiveClose, ...patch } })

  const dueLabel = draft.deadline
    ? format(new Date(draft.deadline), 'd MMM, h:mm a')
    : 'Due date'

  const setQuickDue = (kind: 'eod' | 'tomorrow' | 'week') => {
    const d = new Date()
    if (kind === 'tomorrow') d.setDate(d.getDate() + 1)
    if (kind === 'week') d.setDate(d.getDate() + 7)
    d.setHours(23, 59, 0, 0)
    onChange({ deadline: d.toISOString() })
  }

  const addReminder = (r: Omit<ReminderDraft, 'tempId'>) =>
    onChange({ reminders: [...draft.reminders, { ...r, tempId: tempId() }] })

  return (
    <div className="flex flex-wrap items-center gap-2">

      {/* Assignee */}
      {shown('assignee') && (
      <PropertyChip
        disabled={disabled}
        label={assignee?.full_name ?? 'Assignee'}
        srLabel={assignee ? `Assigned to ${assignee.full_name}` : 'Assign to someone'}
        isSet={!!assignee}
        open={openChip === 'assignee'}
        onToggle={() => toggle('assignee')}
        icon={UserPlus}
        leading={assignee ? (
          <span className="flex h-4 w-4 items-center justify-center rounded bg-brand-600 text-[9px] font-bold text-white">
            {initialsOf(assignee.full_name)}
          </span>
        ) : undefined}
      >
        <Popover open={openChip === 'assignee'} onClose={close} label="Assign to">
          <PopoverHeading
            action={draft.assigneeId ? (
              <button type="button" onClick={() => onChange({ assigneeId: null })}
                className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                Clear all
              </button>
            ) : undefined}
          >
            Assign to
          </PopoverHeading>
          <PopoverSearch value={q.assignee ?? ''} onChange={v => setQuery('assignee', v)} placeholder="Search users..." />
          {draft.assigneeId && (
            <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">Selected (1)</p>
          )}
          <PopoverList>
            {filter(staff, 'assignee', s => `${s.full_name} ${s.email ?? ''}`).map(s => (
              <PopoverOption
                key={s.id}
                selected={draft.assigneeId === s.id}
                onClick={() => { onChange({ assigneeId: s.id }); close() }}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-brand-100 text-[10px] font-bold text-brand-700 dark:bg-brand-900 dark:text-brand-300">
                  {initialsOf(s.full_name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{s.full_name}</span>
                  {s.email && <span className="block truncate text-xs text-slate-400">{s.email}</span>}
                </span>
              </PopoverOption>
            ))}
            {!filter(staff, 'assignee', s => s.full_name).length && <PopoverEmpty>No people found.</PopoverEmpty>}
          </PopoverList>
          <PopoverFooterAction onClick={() => navigate('/staff')}>
            <UserPlus className="h-4 w-4" aria-hidden="true" /> Invite someone
          </PopoverFooterAction>
        </Popover>
      </PropertyChip>
      )}

      {/* Due date */}
      {shown('due') && (
      <PropertyChip
        disabled={disabled}
        label={dueLabel}
        srLabel={draft.deadline ? `Due ${dueLabel}` : 'Set a due date'}
        isSet={!!draft.deadline}
        open={openChip === 'due'}
        onToggle={() => toggle('due')}
        icon={Calendar}
      >
        <Popover open={openChip === 'due'} onClose={close} label="Due date" width={320}>
          <PopoverHeading>Quick due</PopoverHeading>
          <div className="flex flex-wrap gap-1.5 px-3 pb-3">
            {([['eod', 'EOD'], ['tomorrow', 'Tomorrow'], ['week', 'This week']] as const).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setQuickDue(k)}
                className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700">
                {l}
              </button>
            ))}
          </div>
          <PopoverHeading>Due date &amp; time</PopoverHeading>
          <div className="px-3 pb-3">
            <input
              type="datetime-local"
              aria-label="Due date and time"
              value={draft.deadline ? format(new Date(draft.deadline), "yyyy-MM-dd'T'HH:mm") : ''}
              onChange={e => onChange({ deadline: e.target.value ? new Date(e.target.value).toISOString() : null })}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-3 py-2 dark:border-slate-700">
            <button type="button" onClick={() => { onChange({ deadline: null }); close() }}
              className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-200">Clear</button>
            <button type="button" onClick={close}
              className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700">Done</button>
          </div>
        </Popover>
      </PropertyChip>
      )}

      {/* Priority */}
      {shown('priority') && (
      <PropertyChip
        disabled={disabled}
        label={draft.priority ? draft.priority[0].toUpperCase() + draft.priority.slice(1) : 'Priority'}
        srLabel={draft.priority ? `Priority: ${draft.priority}` : 'Set priority'}
        isSet={!!draft.priority}
        open={openChip === 'priority'}
        onToggle={() => toggle('priority')}
        leading={
          <span className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: draft.priority ? priorityTokens[draft.priority] : undefined }}
            aria-hidden="true" />
        }
      >
        <Popover open={openChip === 'priority'} onClose={close} label="Priority">
          <PopoverHeading>Priority</PopoverHeading>
          <PopoverSearch value={q.priority ?? ''} onChange={v => setQuery('priority', v)} placeholder="Search priority..." />
          <PopoverList>
            {/* Fall back to the four built-ins so the control is never empty
                before task_priorities loads. */}
            {(priorities.length
              ? priorities.map(p => ({ slug: p.slug as Priority, name: p.name }))
              : PRIORITY_ORDER.map(p => ({ slug: p, name: p[0].toUpperCase() + p.slice(1) }))
            )
              .filter(p => !(q.priority ?? '') || p.name.toLowerCase().includes((q.priority ?? '').toLowerCase()))
              .map(p => (
                <PopoverOption key={p.slug} selected={draft.priority === p.slug}
                  onClick={() => { onChange({ priority: p.slug }); close() }}>
                  <span className="h-2 w-2 rounded-full" style={{ background: priorityTokens[p.slug] }} aria-hidden="true" />
                  {p.name}
                </PopoverOption>
              ))}
            {draft.priority && (
              <PopoverOption danger onClick={() => { onChange({ priority: null }); close() }}>
                <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear priority
              </PopoverOption>
            )}
          </PopoverList>
          <PopoverFooterAction onClick={() => navigate('/tasks/settings')}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Create Priority
          </PopoverFooterAction>
        </Popover>
      </PropertyChip>
      )}

      {/* Project */}
      {shown('project') && (
      <PropertyChip
        disabled={disabled}
        label={chosenProject?.name ?? 'Project'}
        srLabel={chosenProject ? `Project: ${chosenProject.name}` : 'Attach to a project'}
        isSet={!!chosenProject}
        open={openChip === 'project'}
        onToggle={() => toggle('project')}
        icon={FolderOpen}
      >
        <Popover open={openChip === 'project'} onClose={close} label="Project">
          <PopoverHeading>Project</PopoverHeading>
          <PopoverSearch value={q.project ?? ''} onChange={v => setQuery('project', v)} placeholder="Search projects..." />
          <PopoverList>
            <PopoverOption selected={!draft.projectId}
              onClick={() => { onChange({ projectId: null, stageId: null }); close() }}>
              None
            </PopoverOption>
            {filter(projects as { id: string; name: string; color?: string }[], 'project', p => p.name).map(p => (
              <PopoverOption key={p.id} selected={draft.projectId === p.id}
                /* Clearing the stage is deliberate: a workspace stage id is
                   meaningless once the task belongs to a project's workflow. */
                onClick={() => { onChange({ projectId: p.id, stageId: null }); close() }}>
                <span className="h-2 w-2 rounded-full" style={{ background: p.color ?? '#64748b' }} aria-hidden="true" />
                {p.name}
              </PopoverOption>
            ))}
            {!filter(projects as { id: string; name: string }[], 'project', p => p.name).length && (
              <PopoverEmpty>No projects found.</PopoverEmpty>
            )}
          </PopoverList>
        </Popover>
      </PropertyChip>
      )}

      {/* Status / stage */}
      {shown('status') && (
      <PropertyChip
        disabled={disabled}
        label={chosenStage?.name ?? 'Status'}
        srLabel={chosenStage ? `Status: ${chosenStage.name}` : 'Set status'}
        isSet={!!chosenStage}
        open={openChip === 'status'}
        onToggle={() => toggle('status')}
        leading={
          <span className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: (chosenStage as { color?: string } | null)?.color ?? '#64748b' }}
            aria-hidden="true" />
        }
      >
        <Popover open={openChip === 'status'} onClose={close} label="Status">
          <PopoverHeading>{draft.projectId ? 'Project step' : 'Status'}</PopoverHeading>
          <PopoverList>
            {(stageSource as { id: string; name: string; color?: string }[]).map(s => (
              <PopoverOption key={s.id} selected={draft.stageId === s.id}
                onClick={() => { onChange({ stageId: s.id }); close() }}>
                <span className="h-2 w-2 rounded-full" style={{ background: s.color ?? '#64748b' }} aria-hidden="true" />
                {s.name}
              </PopoverOption>
            ))}
            {!stageSource.length && (
              <PopoverEmpty>
                {draft.projectId ? 'This project has no steps yet.' : 'No stages found.'}
              </PopoverEmpty>
            )}
          </PopoverList>
        </Popover>
      </PropertyChip>
      )}

      {/* Followers */}
      {shown('followers') && (
      <PropertyChip
        disabled={disabled}
        label={draft.followerIds.length ? `${draft.followerIds.length} following` : 'Followers'}
        srLabel={`Followers: ${draft.followerIds.length} selected`}
        isSet={draft.followerIds.length > 0}
        open={openChip === 'followers'}
        onToggle={() => toggle('followers')}
        icon={Bell}
      >
        <Popover open={openChip === 'followers'} onClose={close} label="Followers">
          <PopoverHeading
            action={
              <button type="button"
                onClick={() => onChange({
                  followerIds: draft.followerIds.length === staff.length ? [] : staff.map(s => s.id),
                })}
                className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                {draft.followerIds.length === staff.length && staff.length > 0 ? 'Clear all' : 'Select all'}
              </button>
            }
          >
            Followers
          </PopoverHeading>
          <PopoverSearch value={q.followers ?? ''} onChange={v => setQuery('followers', v)} placeholder="Search people..." />
          <PopoverList>
            {filter(staff, 'followers', s => s.full_name).map(s => {
              const on = draft.followerIds.includes(s.id)
              return (
                <PopoverOption key={s.id} selected={on}
                  onClick={() => onChange({
                    followerIds: on ? draft.followerIds.filter(i => i !== s.id) : [...draft.followerIds, s.id],
                  })}>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                    {initialsOf(s.full_name)}
                  </span>
                  <span className="flex-1 truncate">{s.full_name}</span>
                  {on && <span className="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true" />}
                </PopoverOption>
              )
            })}
            {!filter(staff, 'followers', s => s.full_name).length && <PopoverEmpty>No people found.</PopoverEmpty>}
          </PopoverList>
        </Popover>
      </PropertyChip>
      )}

      {/* Category */}
      {shown('category') && (
      <PropertyChip
        disabled={disabled}
        label={chosenCategory?.name ?? 'Category'}
        srLabel={chosenCategory ? `Category: ${chosenCategory.name}` : 'Set category'}
        isSet={!!chosenCategory}
        open={openChip === 'category'}
        onToggle={() => toggle('category')}
        icon={FolderOpen}
      >
        <Popover open={openChip === 'category'} onClose={close} label="Category">
          <PopoverHeading>Categories</PopoverHeading>
          <PopoverSearch value={q.category ?? ''} onChange={v => setQuery('category', v)} placeholder="Search categories..." />
          <PopoverList>
            <PopoverOption selected={!draft.categoryId} onClick={() => { onChange({ categoryId: null }); close() }}>
              <span className="h-2 w-2 rounded-full bg-slate-300" aria-hidden="true" /> None
            </PopoverOption>
            {filter(categories, 'category', c => c.name).map(c => (
              <PopoverOption key={c.id} selected={draft.categoryId === c.id}
                onClick={() => { onChange({ categoryId: c.id }); close() }}>
                <span className="h-2 w-2 rounded-full" style={{ background: c.color }} aria-hidden="true" />
                {c.name}
              </PopoverOption>
            ))}
            {!filter(categories, 'category', c => c.name).length && <PopoverEmpty>No categories found.</PopoverEmpty>}
          </PopoverList>
          <PopoverFooterAction onClick={() => navigate('/tasks/settings')}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Create New Category
          </PopoverFooterAction>
        </Popover>
      </PropertyChip>
      )}

      {/* Tags */}
      {shown('tags') && (
      <PropertyChip
        disabled={disabled}
        label={chosenTags.length ? chosenTags.map(t => t.name).join(', ') : 'Tags'}
        srLabel={`Tags: ${chosenTags.length} selected`}
        isSet={chosenTags.length > 0}
        open={openChip === 'tags'}
        onToggle={() => toggle('tags')}
        icon={Tag}
      >
        <Popover open={openChip === 'tags'} onClose={close} label="Tags">
          <PopoverHeading>Tags</PopoverHeading>
          <PopoverSearch value={q.tags ?? ''} onChange={v => setQuery('tags', v)} placeholder="Search tags..." />
          <PopoverList>
            {filter(tags, 'tags', t => t.name).map(t => {
              const on = draft.tagIds.includes(t.id)
              return (
                <PopoverOption key={t.id} selected={on}
                  onClick={() => onChange({
                    tagIds: on ? draft.tagIds.filter(i => i !== t.id) : [...draft.tagIds, t.id],
                  })}>
                  <span className="h-2 w-2 rounded-full" style={{ background: t.color }} aria-hidden="true" />
                  <span className="flex-1 truncate">{t.name}</span>
                  {on && <span className="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true" />}
                </PopoverOption>
              )
            })}
            {!filter(tags, 'tags', t => t.name).length && <PopoverEmpty>No tags found.</PopoverEmpty>}
          </PopoverList>
          <PopoverFooterAction onClick={() => navigate('/tasks/settings')}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Create New Tag
          </PopoverFooterAction>
        </Popover>
      </PropertyChip>
      )}

      {/* Close requirements */}
      {shown('close') && (
      <PropertyChip
        disabled={disabled}
        label="Close requirements"
        srLabel={draft.closeRequirements ? 'Close requirements: overridden' : 'Close requirements: using defaults'}
        isSet={!!draft.closeRequirements}
        open={openChip === 'close'}
        onToggle={() => toggle('close')}
        icon={ClipboardCheck}
      >
        <Popover open={openChip === 'close'} onClose={close} label="Close requirements" width={360}>
          <div className="px-3 pt-3">
            {([
              ['photo', 'Photo'], ['location', 'Location'],
              ['comment', 'Comment'], ['attachment', 'Attachment'],
            ] as const).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
                {/* A real fieldset rather than role="group" — the native
                    element already carries the semantics. */}
                <fieldset className="inline-flex overflow-hidden rounded-lg border border-slate-200 dark:border-slate-600">
                  <legend className="sr-only">{label}</legend>
                  {CLOSE_LEVELS.map(lv => (
                    <button key={lv} type="button" onClick={() => patchClose({ [key]: lv })}
                      aria-pressed={effectiveClose[key] === lv}
                      className={cn(
                        'px-2.5 py-1 text-xs font-medium capitalize transition-colors',
                        effectiveClose[key] === lv
                          ? 'bg-brand-600 text-white'
                          : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700',
                      )}>
                      {lv}
                    </button>
                  ))}
                </fieldset>
              </div>
            ))}
          </div>

          {/* Photo sub-options are meaningless while Photo is off — disabled
              with the reason stated, rather than silently inert. */}
          <div className="mx-3 mt-2 rounded-lg bg-slate-50 p-2.5 dark:bg-slate-900/50">
            {([
              ['allow_multiple_photos', 'Allow multiple photos'],
              ['camera_only', 'Camera only (no uploads)'],
            ] as const).map(([key, label]) => (
              <label key={key} className={cn(
                'flex items-center gap-2 py-0.5 text-sm',
                effectiveClose.photo === 'off' ? 'text-slate-400 dark:text-slate-600' : 'text-slate-700 dark:text-slate-200',
              )}>
                <input type="checkbox" checked={effectiveClose[key]} disabled={effectiveClose.photo === 'off'}
                  onChange={e => patchClose({ [key]: e.target.checked })}
                  className="rounded border-slate-300 text-brand-600 disabled:opacity-50" />
                {label}
              </label>
            ))}
            {effectiveClose.photo === 'off' && (
              <p className="mt-1 text-xs text-slate-400">Turn Photo on to use these.</p>
            )}
          </div>

          <div className="px-3 pt-3">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Fields to fill before closing</p>
            {customFields.filter(f => f.is_required_on_close).length ? (
              <ul className="mt-1 space-y-0.5">
                {customFields.filter(f => f.is_required_on_close).map(f => (
                  <li key={f.id} className="text-sm text-slate-500 dark:text-slate-400">• {f.label}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-slate-400">No custom fields yet.</p>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 px-3 py-2 dark:border-slate-700">
            <button type="button" onClick={() => onChange({ closeRequirements: null })}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
              {draft.closeRequirements ? 'Reset to defaults' : 'Using defaults'}
            </button>
            <button type="button" onClick={close}
              className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700">Done</button>
          </div>
        </Popover>
      </PropertyChip>
      )}

      {/* Reminders */}
      {shown('reminders') && (
      <PropertyChip
        disabled={disabled}
        label={draft.reminders.length ? `${draft.reminders.length} reminder${draft.reminders.length > 1 ? 's' : ''}` : 'Reminders'}
        srLabel={`Reminders: ${draft.reminders.length} set`}
        isSet={draft.reminders.length > 0}
        open={openChip === 'reminders'}
        onToggle={() => toggle('reminders')}
        icon={AlarmClock}
      >
        <Popover open={openChip === 'reminders'} onClose={close} label="Reminders" width={320}>
          <PopoverHeading>Remind before due</PopoverHeading>
          <PopoverList>
            {([
              ['At due time', 0], ['10 minutes before', 10],
              ['1 hour before', 60], ['1 day before', 1440],
            ] as const).map(([label, mins]) => {
              const on = draft.reminders.some(r => r.kind === 'relative' && r.offsetMinutes === mins)
              return (
                <PopoverOption key={mins} selected={on}
                  onClick={() => onChange({
                    reminders: on
                      ? draft.reminders.filter(r => !(r.kind === 'relative' && r.offsetMinutes === mins))
                      : [...draft.reminders, { tempId: tempId(), kind: 'relative', offsetMinutes: mins, remindAt: null }],
                  })}>
                  <CircleDot className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                </PopoverOption>
              )
            })}
          </PopoverList>
          <div className="border-t border-slate-100 px-3 py-2 dark:border-slate-700">
            {/* Wrapping the input makes the label its accessible name without
                needing a generated id. */}
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              At a specific time
            <input type="datetime-local"
              onChange={e => e.target.value && addReminder({
                kind: 'absolute', offsetMinutes: null, remindAt: new Date(e.target.value).toISOString(),
              })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-normal normal-case tracking-normal dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100" />
            </label>
          </div>
          {/* Honest about the gap: rows save, nothing sends them yet. */}
          <p className="border-t border-slate-100 px-3 py-2 text-xs text-slate-400 dark:border-slate-700">
            Reminders are saved with the task. Delivery arrives with the notifications module.
          </p>
        </Popover>
      </PropertyChip>
      )}
    </div>
  )
}
