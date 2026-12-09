import { useState } from 'react'
import { CheckCheck, Loader2, ShieldCheck } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { SettingsCard } from './shared'
import { SectionHeading } from '../../tasks/settings/PanelShell'
import { REQUIREMENT_LEVELS } from '../../tasks/settings/types'
import { useProjectValidation, useUpsertProjectValidation } from '../../../hooks/useProjects'
import type { ProjectValidation, CloseRequirementLevel } from '../../../types'

type Draft = Partial<
  Pick<
    ProjectValidation,
    | 'close_geo_location' | 'close_attachment' | 'close_comment' | 'close_image_capture'
    | 'allow_multiple_photos' | 'camera_only'
  >
>

export function ValidationPanel({ projectId }: { projectId: string }) {
  const { data: validation, isLoading } = useProjectValidation(projectId)
  const save = useUpsertProjectValidation(projectId)

  // Only unsaved overrides live here, so a background refetch cannot clobber
  // an edit in progress.
  const [draft, setDraft] = useState<Draft>({})
  const dirty = Object.keys(draft).length > 0

  const val = <K extends keyof Draft>(key: K): NonNullable<Draft[K]> | undefined =>
    (draft[key] ?? validation?.[key]) as NonNullable<Draft[K]> | undefined

  const edit = <K extends keyof Draft>(key: K, value: NonNullable<Draft[K]>) =>
    setDraft(d => ({ ...d, [key]: value }))

  const persist = () => {
    if (!dirty) return
    save.mutate(draft, { onSuccess: () => setDraft({}) })
  }

  const imageOff = (val('close_image_capture') ?? 'hidden') === 'hidden'
  const disabled = isLoading

  return (
    <SettingsCard
      icon={ShieldCheck}
      title="Validation"
      info="Rules applied when a task in this project is closed."
      subtitle="Close requirements when a step task is closed"
    >
      <SectionHeading
        icon={CheckCheck}
        label="Close requirements"
        subline="What people must provide when they close a task in this project. A step can override these under Steps → Close rules."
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
              disabled={disabled}
              value={val(key) ?? 'hidden'}
              onChange={e => edit(key, e.target.value as CloseRequirementLevel)}
              className="input w-40 shrink-0 disabled:opacity-50"
            >
              {REQUIREMENT_LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </div>
        ))}

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-700/30 p-3">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {([
              ['allow_multiple_photos', 'Allow multiple photos'],
              ['camera_only', 'Camera only (no uploads from files or gallery)'],
            ] as const).map(([key, label]) => (
              <label
                key={key}
                className={cn(
                  'flex items-center gap-2 text-sm',
                  imageOff || disabled
                    ? 'text-slate-400 dark:text-slate-500'
                    : 'text-slate-700 dark:text-slate-200',
                )}
              >
                <input
                  type="checkbox"
                  disabled={imageOff || disabled}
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
      </div>

      <div className="flex justify-end mt-4">
        <button
          type="button"
          disabled={!dirty || save.isPending}
          onClick={persist}
          className="btn bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 disabled:hover:bg-brand-600"
        >
          {save.isPending
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
            : 'Save close requirements'}
        </button>
      </div>
    </SettingsCard>
  )
}
