import { useId } from 'react'
import { Globe, Hash, Link2, Lock, Plus } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { useChatChannels } from '../../../hooks/useProjects'
import type { ChannelVisibility, ChatSetupMode, WizardState } from '../types'

interface StepChatProps {
  state: WizardState
  patch: (p: Partial<WizardState>) => void
}

const MODES: { value: ChatSetupMode; title: string; subtitle: string; icon: typeof Plus }[] = [
  { value: 'create', title: 'Create new channel',   subtitle: 'Choose public or private visibility', icon: Plus },
  { value: 'link',   title: 'Link existing channel', subtitle: 'Use a channel that is not linked yet', icon: Link2 },
]

const VISIBILITIES: { value: ChannelVisibility; title: string; subtitle: string; icon: typeof Globe }[] = [
  { value: 'public',  title: 'Public',  subtitle: 'Anyone in the workspace can browse and join', icon: Globe },
  { value: 'private', title: 'Private', subtitle: 'Only invited members can access',             icon: Lock },
]

export function StepChat({ state, patch }: StepChatProps) {
  const uid = useId()
  const enableId = `${uid}-enable`
  const { data: channels = [], isLoading } = useChatChannels()

  // A channel already bound to a project cannot be linked to a second one.
  const linkable = channels.filter(c => !(c as { project_id?: string | null }).project_id)

  return (
    <div className="flex flex-col gap-4">

      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Chat</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Optionally create or link a conversation channel for this project.
        </p>
      </div>

      {/* Enable toggle */}
      <label
        htmlFor={enableId}
        // Names the label from the title span below; the text sits two levels
        // deep for layout, which oxlint's reader does not reach.
        aria-labelledby={`${enableId}-title`}
        className="flex items-start justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-600 cursor-pointer"
      >
        <span className="min-w-0">
          <span id={`${enableId}-title`} className="block text-sm font-bold text-slate-900 dark:text-slate-100">
            Enable chat for this project
          </span>
          <span className="block text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Create a new channel or link an existing one for team conversations.
          </span>
        </span>
        <input
          id={enableId}
          type="checkbox"
          checked={state.chatEnabled}
          onChange={e => patch({ chatEnabled: e.target.checked })}
          className="w-5 h-5 shrink-0 mt-0.5 rounded accent-brand-600"
        />
      </label>

      {!state.chatEnabled && (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-600 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          You can configure project chat later from project settings.
        </div>
      )}

      {state.chatEnabled && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-600 p-4 flex flex-col gap-5">

          {/* Setup mode */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Setup mode
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MODES.map(m => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => patch({ chatMode: m.value })}
                  className={cn(
                    'text-left p-4 rounded-xl border transition-all min-w-0',
                    state.chatMode === m.value
                      ? 'border-brand-500 ring-2 ring-brand-500/20 bg-brand-50/50 dark:bg-brand-950/20'
                      : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500',
                  )}
                >
                  <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                    {m.title}
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {m.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {state.chatMode === 'create' ? (
            <>
              {/* Channel name */}
              <div>
                <label htmlFor="pw-channel" className="label">Channel name</label>
                <div className="relative">
                  <Hash className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="pw-channel"
                    value={state.channelName}
                    onChange={e => patch({ channelName: e.target.value })}
                    placeholder="project-channel"
                    className="input pl-9"
                  />
                </div>
              </div>

              {/* Visibility */}
              <div>
                <span id={`${uid}-vis-legend`} className="label">Visibility</span>
                <div className="flex flex-col gap-2" role="radiogroup" aria-labelledby={`${uid}-vis-legend`}>
                  {VISIBILITIES.map(v => (
                    <label
                      key={v.value}
                      htmlFor={`${uid}-vis-${v.value}`}
                      aria-labelledby={`${uid}-vis-${v.value}-title`}
                      className={cn(
                        'flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all min-w-0',
                        state.channelVisibility === v.value
                          ? 'border-brand-500 ring-2 ring-brand-500/20 bg-brand-50/50 dark:bg-brand-950/20'
                          : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500',
                      )}
                    >
                      <input
                        id={`${uid}-vis-${v.value}`}
                        type="radio"
                        name="channel-visibility"
                        checked={state.channelVisibility === v.value}
                        onChange={() => patch({ channelVisibility: v.value })}
                        className="w-4 h-4 mt-0.5 shrink-0 accent-brand-600"
                      />
                      <span className="min-w-0">
                        <span id={`${uid}-vis-${v.value}-title`} className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                          {v.title}
                        </span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {v.subtitle}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="pw-link-channel" className="label">Channel</label>
              <select
                id="pw-link-channel"
                value={state.linkChannelId}
                onChange={e => patch({ linkChannelId: e.target.value })}
                disabled={isLoading || linkable.length === 0}
                className="input"
              >
                <option value="">
                  {isLoading
                    ? 'Loading channels…'
                    : linkable.length === 0
                      ? 'No unlinked channels available'
                      : 'Select a channel…'}
                </option>
                {linkable.map(c => (
                  <option key={c.id} value={c.id}>#{c.name}</option>
                ))}
              </select>
              {!isLoading && linkable.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  Every existing channel is already linked to a project. Create a new one instead.
                </p>
              )}
            </div>
          )}

        </div>
      )}

    </div>
  )
}
