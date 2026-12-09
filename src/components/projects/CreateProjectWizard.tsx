import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Loader2, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useAuthStore } from '../../stores/authStore'
import {
  projectService,
  projectMemberService,
  projectStepService,
  projectFieldService,
  projectChannelService,
  applyTemplateToProject,
} from '../../services/projects'
import type { ProjectTemplate } from '../../types'
import { StepBasicDetails } from './wizard/StepBasicDetails'
import { StepMembers } from './wizard/StepMembers'
import { StepWorkflow } from './wizard/StepWorkflow'
import { StepChat } from './wizard/StepChat'
import { StepCustomFields } from './wizard/StepCustomFields'
import {
  STEP_COLORS,
  deriveCode,
  slugifyProject,
  type WizardState,
} from './types'

const STEP_LABELS = ['Basic details', 'Members', 'Steps', 'Chat', 'Custom fields'] as const

interface CreateProjectWizardProps {
  open: boolean
  onClose: () => void
  /** Returns to the entry chooser. */
  onBack: () => void
  onCreated?: (projectId: string) => void
  /** Pre-fills the name when starting from a template. */
  initialName?: string
  /** When set, its steps and starter tasks are applied after creation. */
  template?: ProjectTemplate | null
  /** Binds the new project to an event, set when opened from that event. */
  eventId?: string
  /** Shown read-only in step 1 so the attachment is visible before creating. */
  eventTitle?: string
}

function buildInitialState(
  name: string,
  creator: { id: string; name: string },
  template: ProjectTemplate | null,
): WizardState {
  // A template brings its own workflow; show it rather than the generic four.
  const steps = template?.steps?.length
    ? template.steps.map((s, i) => ({
        id: crypto.randomUUID(),
        name: s.name,
        color: s.color ?? STEP_COLORS[i % STEP_COLORS.length],
      }))
    : Array.from({ length: 4 }, (_, i) => ({
        id: crypto.randomUUID(),
        name: `Step ${i + 1}`,
        color: STEP_COLORS[i % STEP_COLORS.length],
      }))

  return {
    name,
    code: deriveCode(name),
    codeTouched: false,
    description: '',
    color: STEP_COLORS[1],
    members: [{ profileId: creator.id, name: creator.name, role: 'admin', locked: true }],
    steps,
    chatEnabled: false,
    chatMode: 'create',
    channelName: slugifyProject(name),
    channelVisibility: 'private',
    linkChannelId: '',
    fields: [],
  }
}

export function CreateProjectWizard({
  open,
  onClose,
  onBack,
  onCreated,
  initialName = '',
  template = null,
  eventId,
  eventTitle,
}: CreateProjectWizardProps) {
  const userId = useAuthStore(s => s.user?.id)
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const fullName = useAuthStore(s => s.profile?.full_name)

  const creator = useMemo(
    () => ({ id: userId ?? 'me', name: fullName ?? 'You' }),
    [userId, fullName],
  )

  const [index, setIndex] = useState(0)
  const [state, setState] = useState<WizardState>(() => buildInitialState(initialName, creator, template))
  const [submitting, setSubmitting] = useState(false)
  const [failures, setFailures] = useState<string[]>([])

  // The project id does not exist until submit runs, and hooks take it at
  // mount — so creation calls the services directly and invalidates by hand.
  const qc = useQueryClient()

  // Escape closes, matching the shared Modal's behaviour.
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  const patch = (p: Partial<WizardState>) => setState(prev => {
    const next = { ...prev, ...p }
    // Keep the suggested channel name tracking the project name until the
    // user edits the channel field themselves.
    if (p.name !== undefined && prev.channelName === slugifyProject(prev.name)) {
      next.channelName = slugifyProject(p.name)
    }
    return next
  })

  const isLast = index === STEP_LABELS.length - 1
  const canAdvance = index !== 0 || state.name.trim().length > 0

  const submit = async () => {
    if (!orgId || !userId || submitting) return
    setSubmitting(true)
    setFailures([])
    const problems: string[] = []

    let projectId: string
    try {
      const code = state.code.trim() || await projectService.generateCode(orgId, state.name)
      const project = await projectService.create({
        organization_id: orgId,
        created_by: userId,
        name: state.name.trim(),
        code,
        description: state.description.trim() || null,
        color: state.color,
        chat_enabled: state.chatEnabled,
        event_id: eventId ?? null,
      })
      projectId = project.id
    } catch (err) {
      setSubmitting(false)
      setFailures([`The project could not be created: ${(err as Error).message}`])
      return
    }

    // Members — the creator is attached by the service, so skip them here.
    for (const m of state.members.filter(x => !x.locked)) {
      try {
        await projectMemberService.add(projectId, orgId, m.profileId, m.role)
      } catch {
        problems.push(`Could not add ${m.name} as a member.`)
      }
    }

    // Steps are created last-first, so each one already knows the id it points at.
    if (!template) {
      let nextStepId: string | null = null
      for (let i = state.steps.length - 1; i >= 0; i--) {
        const s = state.steps[i]
        try {
          const created = await projectStepService.create({
            project_id: projectId,
            organization_id: orgId,
            name: s.name.trim() || `Step ${i + 1}`,
            color: s.color,
            sort_order: i + 1,
            next_step_id: nextStepId,
          })
          nextStepId = created.id
        } catch {
          problems.push(`Could not create the step "${s.name}".`)
          nextStepId = null
        }
      }
    }

    // Chat channel
    if (state.chatEnabled) {
      try {
        const channelId = state.chatMode === 'create'
          ? (await projectChannelService.createChannel({
              organization_id: orgId,
              created_by: userId,
              name: slugifyProject(state.channelName) || slugifyProject(state.name),
              visibility: state.channelVisibility,
            })).id
          : state.linkChannelId

        if (channelId) {
          await projectChannelService.linkToProject(projectId, channelId)
        } else {
          problems.push('No channel was selected, so chat was not linked.')
        }
      } catch {
        problems.push('Could not set up the project chat channel.')
      }
    }

    // Custom fields
    for (const [i, f] of state.fields.entries()) {
      try {
        await projectFieldService.create({
          project_id: projectId,
          organization_id: orgId,
          label: f.label,
          field_key: f.fieldKey,
          field_type: f.fieldType,
          is_required: f.isRequired,
          options: f.options,
          sort_order: i + 1,
        })
      } catch {
        problems.push(`Could not create the field "${f.label}".`)
      }
    }

    // A template brings its own steps and starter tasks.
    if (template) {
      try {
        await applyTemplateToProject(projectId, orgId, template, userId)
      } catch {
        problems.push('The template structure could not be applied.')
      }
    }

    qc.invalidateQueries({ queryKey: ['projects'] })
    qc.invalidateQueries({ queryKey: ['chat-channels'] })
    setSubmitting(false)

    if (problems.length) {
      // The project exists; say plainly what did not.
      setFailures(problems)
      return
    }

    onCreated?.(projectId)
    onClose()
  }

  const panels = [
    <StepBasicDetails key="basic"  state={state} patch={patch} eventTitle={eventTitle} />,
    <StepMembers      key="people" state={state} patch={patch} />,
    <StepWorkflow
      key="steps"
      state={state}
      patch={patch}
      readOnlyReason={template
        ? `These steps come from the ${template.name} template. You can change them in project Settings after it is created.`
        : undefined}
    />,
    <StepChat         key="chat"   state={state} patch={patch} />,
    <StepCustomFields key="fields" state={state} patch={patch} />,
  ]

  return (
    /*
      Click-to-close backdrop, deliberately not focusable. The target check
      means only the overlay closes, never a click inside the wizard. A tab
      stop here would announce nothing and sit in front of the real controls;
      the keyboard paths are Escape (handler above) and the labelled X.
    */
    /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 pt-10"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl border border-slate-100 dark:border-slate-700 flex flex-col">

        {/* Header */}
        <div className="flex items-start gap-3 p-6 border-b border-slate-100 dark:border-slate-700">
          <button
            type="button"
            aria-label="Back to project options"
            onClick={onBack}
            className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {template ? `Create from ${template.name}` : 'Create blank project'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Set up a new project with just enough structure for the team to start executing.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-700 overflow-x-auto">
          <div className="flex items-center min-w-[560px]">
            {STEP_LABELS.map((label, i) => {
              const done = i < index
              const current = i === index
              return (
                <div key={label} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center gap-1.5 shrink-0">
                    <span
                      className={cn(
                        'w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-colors',
                        done && 'bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300',
                        current && 'bg-brand-600 text-white',
                        !done && !current && 'bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500',
                      )}
                    >
                      {done ? <Check className="w-4 h-4" strokeWidth={3} /> : i + 1}
                    </span>
                    <span
                      className={cn(
                        'text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap',
                        current
                          ? 'text-slate-900 dark:text-slate-100'
                          : 'text-slate-400 dark:text-slate-500',
                      )}
                    >
                      {label}
                    </span>
                  </div>
                  {i < STEP_LABELS.length - 1 && (
                    <span
                      className={cn(
                        'h-0.5 flex-1 mx-2 -mt-5 rounded',
                        done ? 'bg-brand-500' : 'bg-slate-200 dark:bg-slate-600',
                      )}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Panel */}
        <div className="p-6">
          {panels[index]}

          {failures.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 p-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    The project was created, but some parts did not finish
                  </p>
                  <ul className="mt-1 text-sm text-amber-800 dark:text-amber-300 list-disc pl-4 space-y-0.5">
                    {failures.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                  <p className="text-xs text-amber-700 dark:text-amber-400 mt-2">
                    You can finish the rest from project Settings.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-700">
          <button
            type="button"
            onClick={index === 0 ? onClose : () => setIndex(i => i - 1)}
            disabled={submitting}
            className="btn btn-ghost"
          >
            {index === 0 ? 'Cancel' : 'Back'}
          </button>

          {failures.length > 0 ? (
            <button type="button" onClick={onClose} className="btn bg-brand-600 text-white hover:bg-brand-700">
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={isLast ? submit : () => setIndex(i => i + 1)}
              disabled={!canAdvance || submitting}
              className={cn(
                'btn bg-brand-600 text-white hover:bg-brand-700',
                (!canAdvance || submitting) && 'opacity-50 hover:bg-brand-600',
              )}
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isLast ? 'Create project' : 'Next Step'}
              {!isLast && <ArrowRight className="w-4 h-4" />}
            </button>
          )}
        </div>

      </div>
    </div>
  )
}
