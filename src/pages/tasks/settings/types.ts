import type { StageCategory, CloseRequirementLevel } from '../../../types'

export { swatches as SWATCHES } from '../../../lib/tokens'

export const STAGE_CATEGORY_LABEL: Record<StageCategory, string> = {
  open: 'OPEN',
  closed: 'CLOSED',
  reopen: 'REOPEN',
}

export const STAGE_CATEGORY_PILL: Record<StageCategory, string> = {
  open: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  closed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  reopen: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
}

export const REQUIREMENT_LEVELS: { value: CloseRequirementLevel; label: string }[] = [
  { value: 'hidden', label: 'Hidden' },
  { value: 'optional', label: 'Optional' },
  { value: 'required', label: 'Required' },
]

/** Shape the colour-entity modal collects, shared by categories, tags and priorities. */
export interface ColorEntityDraft {
  name: string
  description?: string
  color: string
}

/** `High Priority` → `high-priority`, for task_priorities.slug */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
