/** Field types offered when defining a project custom field. */
export type ProjectFieldType =
  | 'text'
  | 'number'
  | 'yes_no'
  | 'dropdown'
  | 'multiple_choice'
  | 'date'
  | 'date_time'
  | 'decimal'
  | 'link'
  | 'upload'
  | 'link_with_master'

export const PROJECT_FIELD_TYPES: { value: ProjectFieldType; label: string }[] = [
  { value: 'text',             label: 'Text' },
  { value: 'number',           label: 'Number' },
  { value: 'yes_no',           label: 'Yes/No' },
  { value: 'dropdown',         label: 'Dropdown' },
  { value: 'multiple_choice',  label: 'Multiple Choice' },
  { value: 'date',             label: 'Date' },
  { value: 'date_time',        label: 'Date&Time' },
  { value: 'decimal',          label: 'Decimal' },
  { value: 'link',             label: 'Link' },
  { value: 'upload',           label: 'Upload' },
  { value: 'link_with_master', label: 'Link with master' },
]

/** Types that need a user-defined option list. */
export const OPTION_FIELD_TYPES: ProjectFieldType[] = ['dropdown', 'multiple_choice']

/**
 * Mirrors the palette in `pages/tasks/settings/types`. Duplicated rather than
 * imported so a shared component does not depend on a page module.
 */
export { swatches as PROJECT_SWATCHES } from '../../lib/tokens'

/** Default colours cycled through when adding workflow steps. */
export { stepColors as STEP_COLORS } from '../../lib/tokens'

export type ProjectMemberRole = 'admin' | 'member' | 'viewer'

export const MEMBER_ROLES: { value: ProjectMemberRole; label: string }[] = [
  { value: 'admin',  label: 'Admin' },
  { value: 'member', label: 'Member' },
  { value: 'viewer', label: 'Viewer' },
]

export interface WizardMember {
  profileId: string
  name: string
  role: ProjectMemberRole
  /** The creator cannot be removed from their own project. */
  locked?: boolean
}

export interface WizardStep {
  /** Client-side id; the real row id is assigned on submit. */
  id: string
  name: string
  color: string
}

export interface WizardFieldOption {
  label: string
  value: string
}

export interface WizardField {
  id: string
  label: string
  fieldKey: string
  fieldType: ProjectFieldType
  isRequired: boolean
  options: WizardFieldOption[]
}

export type ChatSetupMode = 'create' | 'link'
export type ChannelVisibility = 'public' | 'private'

export interface WizardState {
  name: string
  code: string
  codeTouched: boolean
  description: string
  color: string
  members: WizardMember[]
  steps: WizardStep[]
  chatEnabled: boolean
  chatMode: ChatSetupMode
  channelName: string
  channelVisibility: ChannelVisibility
  linkChannelId: string
  fields: WizardField[]
}

/** `Website Redesign` → `website-redesign`, used for field keys and channel names. */
export function slugifyProject(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Live preview of the project code, e.g. `website redesign` → `WR`.
 *
 * Derived locally so it can update on every keystroke. `projectService
 * .generateCode` is authoritative at submit time, since only it can check
 * uniqueness within the organisation.
 */
export function deriveCode(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ''
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase()
  return words.map(w => w[0]).join('').slice(0, 6).toUpperCase()
}

/** Initials for an avatar tile, e.g. `Venkatesh G` → `VG`. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/** Counts the steps and tasks inside a template's `steps` jsonb. */
export function templateCounts(steps: unknown): { processes: number; tasks: number } {
  if (!Array.isArray(steps)) return { processes: 0, tasks: 0 }
  const processes = steps.length
  const tasks = steps.reduce((sum: number, s: unknown) => {
    const list = (s as { tasks?: unknown })?.tasks
    return sum + (Array.isArray(list) ? list.length : 0)
  }, 0)
  return { processes, tasks }
}
