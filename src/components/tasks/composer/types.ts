import type { Priority, TaskStatus, UUID } from '../../../types'

/** Three-way close rule, matching `task_workspace_settings`. */
export type CloseLevel = 'off' | 'optional' | 'required'

/**
 * Per-task close-rule override. Stored as jsonb on `event_tasks`.
 * `null` on the draft means "inherit" — step, then project, then workspace.
 */
export interface CloseRequirementsDraft {
  photo: CloseLevel
  location: CloseLevel
  comment: CloseLevel
  attachment: CloseLevel
  allow_multiple_photos: boolean
  camera_only: boolean
}

export const DEFAULT_CLOSE_REQUIREMENTS: CloseRequirementsDraft = {
  photo: 'off',
  location: 'off',
  comment: 'off',
  attachment: 'off',
  allow_multiple_photos: true,
  camera_only: false,
}

export type ReminderKind = 'relative' | 'absolute'

export interface ReminderDraft {
  /** Local-only key; reminders have no id until the row is written. */
  tempId: string
  kind: ReminderKind
  /** Minutes before the deadline, for `relative`. 0 = at due time. */
  offsetMinutes: number | null
  /** ISO timestamp, for `absolute`. */
  remindAt: string | null
}

export type RepeatFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly'

export interface RepeatDraft {
  frequency: RepeatFrequency
  interval: number
  endsOn: string | null
}

export interface ChecklistDraft {
  tempId: string
  title: string
}

/**
 * The whole composer state.
 *
 * Every content hook in this codebase is `(taskId)`-scoped, and during create
 * there is no id — so nothing can be persisted as the user types. The draft
 * holds it all, and `submitDraft` writes it once the task row exists.
 */
export interface TaskDraft {
  title: string
  description: string
  assigneeId: UUID | null
  /** ISO. */
  deadline: string | null
  priority: Priority | null
  projectId: UUID | null
  /** A project step when a project is set, otherwise a workspace stage. */
  stageId: UUID | null
  status: TaskStatus
  followerIds: UUID[]
  categoryId: UUID | null
  tagIds: UUID[]
  /** null = inherit. */
  closeRequirements: CloseRequirementsDraft | null
  reminders: ReminderDraft[]
  checklist: ChecklistDraft[]
  subtasks: TaskDraft[]
  repeat: RepeatDraft | null
}

/**
 * What a caller may hand `emptyDraft` — looser than `TaskDraft` on purpose.
 *
 * Seeders (the template picker, "duplicate task", a URL prefill) hold raw
 * values from the database: a priority as a plain string, checklist rows with
 * no local key. Making them construct a perfect `TaskDraft` would push busywork
 * onto every call site, so normalisation happens here instead.
 */
export interface TaskDraftSeed extends Partial<Omit<TaskDraft, 'priority' | 'checklist'>> {
  priority?: string | null
  /**
   * `is_done` is accepted and ignored: a template may carry it, but a draft
   * checklist has no task row to tick against. The detail panel owns real
   * completion once the task exists.
   */
  checklist?: { tempId?: string; title: string; is_done?: boolean }[]
}

export function emptyDraft(overrides: TaskDraftSeed = {}): TaskDraft {
  const { priority, checklist, ...rest } = overrides

  const PRIORITIES: Priority[] = ['critical', 'high', 'medium', 'low']
  // An unrecognised string becomes null rather than a bogus enum value that
  // would fail the DB's CHECK on insert.
  const normalisedPriority =
    priority && (PRIORITIES as string[]).includes(priority) ? (priority as Priority) : null

  return {
    ...baseDraft(),
    ...rest,
    priority: normalisedPriority,
    checklist: (checklist ?? []).map(c => ({ tempId: c.tempId ?? tempId(), title: c.title })),
  }
}

function baseDraft(): TaskDraft {
  return {
    title: '',
    description: '',
    assigneeId: null,
    deadline: null,
    priority: null,
    projectId: null,
    stageId: null,
    status: 'pending',
    followerIds: [],
    categoryId: null,
    tagIds: [],
    closeRequirements: null,
    reminders: [],
    checklist: [],
    subtasks: [],
    repeat: null,
  }
}

/** Collision-resistant enough for keys that never leave the browser. */
export function tempId(): string {
  return `tmp_${Math.random().toString(36).slice(2, 10)}`
}

/**
 * A live `event_tasks` row → a `TaskDraft`, so the drawer can drive the same
 * `PropertyChips` the composer uses.
 *
 * Tags and followers live in their own tables, so the caller passes them in.
 * `checklist`, `subtasks` and `repeat` stay empty — the drawer renders those as
 * their own sections against the real row, where ticking an item actually
 * persists.
 */
export function draftFromTask(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  task: any,
  extras: { tagIds?: UUID[]; followerIds?: UUID[] } = {},
): TaskDraft {
  return {
    ...baseDraft(),
    title: task?.title ?? '',
    description: task?.description ?? '',
    assigneeId: task?.assigned_to_id ?? null,
    deadline: task?.deadline ?? null,
    priority: (task?.priority as Priority) ?? null,
    projectId: task?.project_id ?? null,
    // One draft field covers both columns: a project task is positioned by its
    // project step, everything else by the workspace stage.
    stageId: (task?.project_id ? task?.project_step_id : task?.stage_id) ?? null,
    status: (task?.status as TaskStatus) ?? 'pending',
    followerIds: extras.followerIds ?? [],
    categoryId: task?.category_id ?? null,
    tagIds: extras.tagIds ?? [],
    closeRequirements: (task?.close_requirements as CloseRequirementsDraft | null) ?? null,
  }
}

/**
 * A draft patch → `event_tasks` column names.
 *
 * Lives beside `draftFromTask` on purpose: a field that reads one way and
 * writes another is how a form silently stops saving. Keys absent from the
 * patch stay absent, so a partial update never clears an untouched column.
 *
 * `tagIds` and `followerIds` are deliberately not handled — they are separate
 * tables and the caller routes them to their own mutations.
 */
export function taskColumnsFromPatch(
  patch: Partial<TaskDraft>,
  /** Needed to decide which stage column `stageId` belongs to. */
  projectId: UUID | null,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}

  if ('title' in patch) out.title = patch.title
  if ('description' in patch) out.description = patch.description || null
  if ('assigneeId' in patch) out.assigned_to_id = patch.assigneeId
  if ('deadline' in patch) out.deadline = patch.deadline
  if ('priority' in patch) out.priority = patch.priority
  if ('status' in patch) out.status = patch.status
  if ('categoryId' in patch) out.category_id = patch.categoryId
  if ('closeRequirements' in patch) out.close_requirements = patch.closeRequirements

  if ('projectId' in patch) {
    out.project_id = patch.projectId
    // Moving between a project and the workspace invalidates the old stage id,
    // and the chip already clears it — mirror that here so a stale id is never
    // left pointing at the wrong table.
    out.project_step_id = null
    out.stage_id = null
  }

  if ('stageId' in patch) {
    const target = ('projectId' in patch ? patch.projectId : projectId) ? 'project_step_id' : 'stage_id'
    out[target] = patch.stageId
  }

  return out
}

/** Which parts of a submit failed, so partial writes are reported honestly. */
export interface SubmitFailure {
  step: string
  message: string
}
