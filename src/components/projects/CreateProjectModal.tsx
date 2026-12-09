import { useState } from 'react'
import {
  ArrowRight, ClipboardCheck, Handshake, LayoutTemplate, ListChecks,
  Loader2, Package, Plus, Rocket, Sparkles,
} from 'lucide-react'
import { Modal } from '../ui/Modal'
import { cn } from '../../lib/utils'
import { neutral } from '../../lib/tokens'
import { useProjectTemplates } from '../../hooks/useProjects'
import { CreateProjectWizard } from './CreateProjectWizard'
import { templateCounts } from './types'
import type { ProjectTemplate } from '../../types'

/** Maps a template's stored icon name to a component. */
const TEMPLATE_ICONS: Record<string, typeof Rocket> = {
  rocket: Rocket,
  handshake: Handshake,
  package: Package,
  'clipboard-check': ClipboardCheck,
}

interface CreateProjectModalProps {
  open: boolean
  onClose: () => void
  onCreated?: (projectId: string) => void
  /** Binds the new project to an event, set when opened from that event. */
  eventId?: string
  /** Shown read-only in step 1 so the attachment is visible before creating. */
  eventTitle?: string
}

export function CreateProjectModal({
  open, onClose, onCreated, eventId, eventTitle,
}: CreateProjectModalProps) {
  const [mode, setMode] = useState<'chooser' | 'wizard'>('chooser')
  const [template, setTemplate] = useState<ProjectTemplate | null>(null)
  const [aiOpen, setAiOpen] = useState(false)
  const [previewId, setPreviewId] = useState<string | null>(null)

  const { data: templates = [], isLoading } = useProjectTemplates()

  const reset = () => {
    setMode('chooser')
    setTemplate(null)
    setAiOpen(false)
    setPreviewId(null)
  }

  const close = () => { reset(); onClose() }

  const startBlank = () => { setTemplate(null); setMode('wizard') }

  const startFromTemplate = (t: ProjectTemplate) => { setTemplate(t); setMode('wizard') }

  if (mode === 'wizard') {
    return (
      <CreateProjectWizard
        open={open}
        onClose={close}
        onBack={reset}
        onCreated={onCreated}
        initialName={template?.name ?? ''}
        template={template}
        eventId={eventId}
        eventTitle={eventTitle}
      />
    )
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Create project"
      subtitle="Describe it, start blank, or use a ready-made workflow."
      size="lg"
    >
      <div className="flex flex-col gap-4">

        {/* AI */}
        <div className="rounded-xl border border-brand-200 bg-brand-50/60 dark:border-brand-900 dark:bg-brand-950/20 overflow-hidden">
          <button
            type="button"
            onClick={() => setAiOpen(o => !o)}
            className="w-full flex items-center gap-4 p-4 text-left hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors"
          >
            <span className="w-11 h-11 shrink-0 rounded-xl bg-brand-100 dark:bg-brand-900 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-brand-600 dark:text-brand-300" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                Describe it with AI
              </span>
              <span className="block text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Paste a plan, type a sentence, or speak for 30 seconds. Review steps, people and tasks before creating.
              </span>
            </span>
            <ArrowRight className="w-4 h-4 shrink-0 text-slate-400" />
          </button>

          {aiOpen && (
            <div className="px-4 pb-4 pt-1">
              <div className="rounded-lg bg-white dark:bg-slate-800 border border-brand-100 dark:border-brand-900 p-4">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  AI project generation is coming in a later phase. Nothing is connected
                  to a model yet, so it would only produce a placeholder.
                </p>
                <button
                  type="button"
                  onClick={startBlank}
                  className="btn bg-brand-600 text-white hover:bg-brand-700 mt-3"
                >
                  Start blank instead <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Blank */}
        <button
          type="button"
          onClick={startBlank}
          className="flex items-center gap-4 p-4 text-left rounded-xl border border-slate-200 dark:border-slate-600 hover:border-brand-300 hover:bg-brand-50/30 dark:hover:border-brand-700 dark:hover:bg-brand-950/20 transition-colors"
        >
          <span className="w-11 h-11 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            <Plus className="w-5 h-5 text-slate-600 dark:text-slate-300" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
              Blank project
            </span>
            <span className="block text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Set up the project details, team, dates, and workflow yourself.
            </span>
          </span>
          <ArrowRight className="w-4 h-4 shrink-0 text-slate-400" />
        </button>

        {/* Templates */}
        <div>
          <div className="flex items-center justify-between gap-3 mb-1">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <LayoutTemplate className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              Project templates
            </h3>
            <button
              type="button"
              onClick={() => setPreviewId(previewId === '*' ? null : '*')}
              className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400 shrink-0"
            >
              Browse all
            </button>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
            Use a proven structure with starter processes and tasks.
          </p>

          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading templates…
            </div>
          )}

          {!isLoading && templates.length === 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-600 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No templates available yet.
            </div>
          )}

          <div className="flex flex-col gap-2">
            {(templates as ProjectTemplate[]).map(t => {
              const Icon = TEMPLATE_ICONS[t.icon ?? ''] ?? ListChecks
              const { processes, tasks } = templateCounts(t.steps)
              const expanded = previewId === t.id || previewId === '*'
              const steps = Array.isArray(t.steps) ? t.steps : []

              return (
                <div
                  key={t.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-600 overflow-hidden"
                >
                  <div className="flex items-center gap-3 p-3 min-w-0">
                    <span className="w-10 h-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    </span>

                    <button
                      type="button"
                      onClick={() => startFromTemplate(t)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <span className="block text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {t.name}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {[t.category, `${processes} processes`, `${tasks} tasks`]
                          .filter(Boolean).join(' · ')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewId(expanded ? null : t.id)}
                      className={cn(
                        'shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                        expanded
                          ? 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                          : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700',
                      )}
                    >
                      <ListChecks className="w-3.5 h-3.5" /> Preview
                    </button>

                    <button
                      type="button"
                      aria-label={`Create a project from ${t.name}`}
                      onClick={() => startFromTemplate(t)}
                      className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  {expanded && (
                    <div className="px-3 pb-3 pt-1 border-t border-slate-100 dark:border-slate-700">
                      {t.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 mt-2">
                          {t.description}
                        </p>
                      )}
                      <ol className="flex flex-col gap-2">
                        {steps.map((s: { name?: string; color?: string; tasks?: { title?: string }[] }, i: number) => (
                          <li key={i} className="flex items-start gap-2 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0 mt-1.5"
                              style={{ backgroundColor: s.color ?? neutral[400] }}
                            />
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                                {s.name ?? `Step ${i + 1}`}
                              </span>
                              {Array.isArray(s.tasks) && s.tasks.length > 0 && (
                                <span className="block text-xs text-slate-500 dark:text-slate-400">
                                  {s.tasks.map(task => task.title).filter(Boolean).join(' · ')}
                                </span>
                              )}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

      </div>
    </Modal>
  )
}
