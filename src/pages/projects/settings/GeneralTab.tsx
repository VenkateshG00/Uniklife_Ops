import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SlidersHorizontal, Loader2, Save, Archive, Trash2, AlertTriangle, Check } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { Modal } from '../../../components/ui/Modal'
import { SettingsCard } from './shared'
import { PROJECT_SWATCHES } from '../../../components/projects/types'
import { useProject, useUpdateProject, useArchiveProject, useDeleteProject } from '../../../hooks/useProjects'
import { useEvents } from '../../../hooks/useEvents'
import type { Project } from '../../../types'

const NAME_MAX = 30
const CODE_MAX = 30
const DESC_MAX = 100

type Draft = Partial<Pick<Project, 'name' | 'code' | 'description' | 'color' | 'event_id'>>

export function GeneralTab({ projectId }: { projectId: string }) {
  const navigate = useNavigate()
  const { data: project, isLoading } = useProject(projectId)
  const updateProject = useUpdateProject()
  const archiveProject = useArchiveProject()
  const deleteProject = useDeleteProject()
  const { data: events = [] } = useEvents()

  const [draft, setDraft] = useState<Draft>({})
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState('')

  const dirty = Object.keys(draft).length > 0

  const val = <K extends keyof Draft>(key: K): NonNullable<Draft[K]> | '' =>
    (draft[key] ?? project?.[key] ?? '') as NonNullable<Draft[K]> | ''

  const edit = <K extends keyof Draft>(key: K, value: NonNullable<Draft[K]>) =>
    setDraft(d => ({ ...d, [key]: value }))

  const persist = () => {
    if (!dirty) return
    // The "None" option carries '', but the column is a nullable uuid.
    const payload: Draft = { ...draft }
    if (payload.event_id === '') payload.event_id = null
    updateProject.mutate({ id: projectId, payload }, { onSuccess: () => setDraft({}) })
  }

  const archived = Boolean(project?.archived_at)

  const confirmDelete = () => {
    if (typed.trim() !== project?.name) return
    deleteProject.mutate(projectId, {
      onSuccess: () => { setConfirming(false); navigate('/tasks') },
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-slate-400 dark:text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading project…
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <SettingsCard
        icon={SlidersHorizontal}
        title="General"
        subtitle="Name, code, description and colour"
        action={
          <button
            type="button"
            disabled={!dirty || updateProject.isPending}
            onClick={persist}
            className="btn bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 disabled:hover:bg-brand-600"
          >
            {updateProject.isPending
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
              : <><Save className="w-4 h-4" /> Save Changes</>}
          </button>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="project-name" className="label">Project Name</label>
                <span className="text-xs text-slate-400">{String(val('name')).length}/{NAME_MAX}</span>
              </div>
              <input
                id="project-name"
                value={val('name')}
                maxLength={NAME_MAX}
                onChange={e => edit('name', e.target.value)}
                className="input"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="project-code" className="label">Project Code</label>
                <span className="text-xs text-slate-400">{String(val('code')).length}/{CODE_MAX}</span>
              </div>
              <input
                id="project-code"
                value={val('code')}
                maxLength={CODE_MAX}
                onChange={e => edit('code', e.target.value.toUpperCase())}
                className="input"
              />
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                Shown on task ids. Must be unique in your workspace.
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="project-description" className="label">Description</label>
              <span className="text-xs text-slate-400">{String(val('description')).length}/{DESC_MAX}</span>
            </div>
            <textarea
              id="project-description"
              rows={3}
              maxLength={DESC_MAX}
              value={val('description')}
              onChange={e => edit('description', e.target.value)}
              placeholder="Add the project objective, scope, or context."
              className="input resize-none"
            />
          </div>

          <div>
            <label htmlFor="project-event" className="label">Event</label>
            <select
              id="project-event"
              value={val('event_id')}
              onChange={e => edit('event_id', e.target.value)}
              className="input"
            >
              <option value="">None — standalone</option>
              {events.map(ev => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
            </select>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
              Attach this project to an event to group it with that event&rsquo;s work.
            </p>
          </div>

          <div>
            <span className="label">Colour</span>
            <div className="flex items-center gap-2 flex-wrap">
              {PROJECT_SWATCHES.map(c => {
                const active = val('color') === c
                return (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Colour ${c}`}
                    onClick={() => edit('color', c)}
                    style={{ backgroundColor: c }}
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center transition-transform',
                      active && 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-800',
                    )}
                  >
                    {active && <Check className="w-4 h-4 text-white" />}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard
        icon={AlertTriangle}
        title="Danger zone"
        subtitle="Archiving is reversible. Deleting is not."
        className="border-red-200 dark:border-red-900"
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4 flex-wrap rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {archived ? 'Restore project' : 'Archive project'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {archived
                  ? 'Bring this project back into the active list.'
                  : 'Hide it from the active list. Tasks and history are kept.'}
              </p>
            </div>
            <button
              type="button"
              disabled={archiveProject.isPending}
              onClick={() => archiveProject.mutate({ id: projectId, archived: !archived })}
              className="btn btn-secondary shrink-0 disabled:opacity-50"
            >
              <Archive className="w-4 h-4" /> {archived ? 'Restore' : 'Archive'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 flex-wrap rounded-xl border border-red-200 dark:border-red-900 bg-red-50/40 dark:bg-red-950/20 p-4">
            <div className="min-w-0">
              <p className="text-sm font-bold text-red-700 dark:text-red-300">Delete project</p>
              <p className="text-xs text-red-600/80 dark:text-red-400/80">
                Permanently removes the project, its steps, custom fields and task links.
              </p>
            </div>
            <button
              type="button"
              onClick={() => { setConfirming(true); setTyped('') }}
              className="btn bg-red-600 text-white hover:bg-red-700 shrink-0"
            >
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          </div>
        </div>
      </SettingsCard>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this project?"
        subtitle="This cannot be undone."
        size="sm"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Deleting <strong className="font-semibold">{project?.name}</strong> permanently removes its
            workflow steps, custom fields, member list and channel link. Tasks in this project lose their
            project assignment.
          </p>
          <div>
            <label htmlFor="confirm-name" className="label">
              Type <strong className="font-semibold">{project?.name}</strong> to confirm
            </label>
            <input
              id="confirm-name"
              value={typed}
              onChange={e => setTyped(e.target.value)}
              className="input"
              autoComplete="off"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConfirming(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={typed.trim() !== project?.name || deleteProject.isPending}
              className="btn bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleteProject.isPending
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Deleting…</>
                : 'Delete project'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
