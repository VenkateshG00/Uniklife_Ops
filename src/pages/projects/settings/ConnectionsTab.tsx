import { useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MessageSquare, Hash, Unlink, Lock, Globe, BarChart3, AlarmClock,
  Send, Loader2, Save,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import { SettingsCard } from './shared'
import { WEEK_DAYS, dayLabels, timezoneOptions, formatTime } from './helpers'
import { Toggle } from '../../tasks/settings/PanelShell'
import {
  useProject, useChatChannels, useCreateChatChannel,
  useLinkProjectChannel, useUnlinkProjectChannel,
  useProjectChannelReports, useUpsertChannelReport,
} from '../../../hooks/useProjects'
import { slugifyProject } from '../../../components/projects/types'
import type {
  ChannelVisibility, ChannelReportType, ChannelNotification, ProjectChannelReport,
} from '../../../types'

/* ─── One report card ──────────────────────────────────────────────────── */

interface ReportCardProps {
  projectId: string
  reportType: ChannelReportType
  icon: typeof BarChart3
  title: string
  description: string
  showNotifyAssignees?: boolean
  existing?: ProjectChannelReport
  disabled: boolean
}

function ReportCard({
  projectId, reportType, icon: Icon, title, description,
  showNotifyAssignees, existing, disabled,
}: ReportCardProps) {
  const save = useUpsertChannelReport(projectId)
  const timezones = useMemo(() => timezoneOptions(), [])

  // Unsaved edits only; everything else reads through to the server row.
  const [draft, setDraft] = useState<Partial<ProjectChannelReport>>({})
  const dirty = Object.keys(draft).length > 0

  const val = <K extends keyof ProjectChannelReport>(key: K): ProjectChannelReport[K] | undefined =>
    (draft[key] ?? existing?.[key]) as ProjectChannelReport[K] | undefined

  const edit = <K extends keyof ProjectChannelReport>(key: K, value: ProjectChannelReport[K]) =>
    setDraft(d => ({ ...d, [key]: value }))

  const enabled = val('is_enabled') ?? false
  const days = val('days') ?? [1]
  const sendAt = (val('send_at') ?? '10:00').slice(0, 5)
  const tz = val('timezone') ?? 'Asia/Kolkata'
  const notification = val('notification') ?? 'quiet'
  const notifyAssignees = val('notify_assignees') ?? false

  const toggleDay = (d: number) =>
    edit('days', days.includes(d) ? days.filter(x => x !== d) : [...days, d].sort())

  const persist = () => {
    if (!dirty) return
    save.mutate({ reportType, payload: draft }, { onSuccess: () => setDraft({}) })
  }

  /** The toggle saves immediately so the on/off state is never ambiguous. */
  const toggleEnabled = (v: boolean) => {
    setDraft(d => ({ ...d, is_enabled: v }))
    save.mutate({ reportType, payload: { ...draft, is_enabled: v } }, { onSuccess: () => setDraft({}) })
  }

  const summary = enabled && days.length
    ? `On. Posts ${dayLabels(days)} at ${formatTime(sendAt)} ${tz}.`
    : enabled
      ? 'On, but no days selected. Nothing is posted.'
      : 'Off. Nothing is posted.'

  return (
    <div className={cn(
      'rounded-xl border border-slate-200 dark:border-slate-700',
      disabled && 'opacity-50 pointer-events-none',
    )}>
      <div className="flex items-start justify-between gap-4 p-4 border-b border-slate-100 dark:border-slate-700">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
          </div>
        </div>
        <Toggle checked={enabled} onChange={toggleEnabled} label={`Enable ${title}`} />
      </div>

      <div className="p-4 flex flex-col gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">Days</p>
          <div className="flex flex-wrap gap-2">
            {WEEK_DAYS.map(d => {
              const on = days.includes(d.value)
              return (
                <button
                  key={d.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleDay(d.value)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors',
                    on
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600 dark:hover:bg-slate-700',
                  )}
                >
                  {d.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor={`${reportType}-time`} className="label">Time</label>
            <input
              id={`${reportType}-time`}
              type="time"
              value={sendAt}
              onChange={e => edit('send_at', e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label htmlFor={`${reportType}-tz`} className="label">Timezone</label>
            <select
              id={`${reportType}-tz`}
              value={tz}
              onChange={e => edit('timezone', e.target.value)}
              className="input"
            >
              {!timezones.includes(tz) && <option value={tz}>{tz}</option>}
              {timezones.map(z => <option key={z} value={z}>{z}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${reportType}-notify`} className="label">Notification</label>
            <select
              id={`${reportType}-notify`}
              value={notification}
              onChange={e => edit('notification', e.target.value as ChannelNotification)}
              className="input"
            >
              <option value="quiet">Post quietly</option>
              <option value="notify_channel">Notify the channel</option>
            </select>
          </div>
        </div>

        {showNotifyAssignees && (
          <div className="flex items-start justify-between gap-4 pt-1">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Notify people with overdue tasks
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                They get a mention notification even when the report posts quietly.
              </p>
            </div>
            <Toggle
              checked={notifyAssignees}
              onChange={v => edit('notify_assignees', v)}
              label="Notify people with overdue tasks"
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">{summary}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              title="Delivery arrives with the Inbox module — there is no scheduler or message sender yet."
              className="btn btn-secondary btn-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" /> Send now
            </button>
            <button
              type="button"
              disabled={!dirty || save.isPending}
              onClick={persist}
              className="btn bg-brand-600 text-white hover:bg-brand-700 btn-sm disabled:opacity-50 disabled:hover:bg-brand-600"
            >
              {save.isPending
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving…</>
                : <><Save className="w-3.5 h-3.5" /> Save</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Connections tab ──────────────────────────────────────────────────── */

export function ConnectionsTab({ projectId }: { projectId: string }) {
  const visibilityId = useId()
  const { data: project } = useProject(projectId)
  const { data: channels = [] } = useChatChannels()
  const { data: reports = [] } = useProjectChannelReports(projectId)
  const createChannel = useCreateChatChannel()
  const linkChannel = useLinkProjectChannel(projectId)
  const unlinkChannel = useUnlinkProjectChannel(projectId)

  const [mode, setMode] = useState<'create' | 'link'>('create')
  const [channelName, setChannelName] = useState('')
  const [visibility, setVisibility] = useState<ChannelVisibility>('private')
  const [linkId, setLinkId] = useState('')

  const linked = channels.find(c => c.id === project?.chat_channel_id) ?? null
  const seeded = channelName || slugifyProject(project?.name ?? '')

  const byType = (t: ChannelReportType) => reports.find(r => r.report_type === t)

  const doCreate = async () => {
    const name = (channelName || seeded).trim()
    if (!name) return
    const channel = await createChannel.mutateAsync({ name, visibility })
    await linkChannel.mutateAsync(channel.id)
    setChannelName('')
  }

  return (
    <div className="flex flex-col gap-5">
      <SettingsCard
        icon={MessageSquare}
        title="Chat"
        info="A conversation channel attached to this project."
        subtitle="Link or create a conversation for this project"
      >
        {linked ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Hash className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Linked channel
                  </span>
                  <span className={cn(
                    'badge uppercase text-[10px] tracking-wider gap-1',
                    linked.visibility === 'private'
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
                  )}>
                    {linked.visibility === 'private'
                      ? <Lock className="w-2.5 h-2.5" />
                      : <Globe className="w-2.5 h-2.5" />}
                    {linked.visibility}
                  </span>
                </div>
                <p className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                  #{linked.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Project and channel members are merged when linked.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={unlinkChannel.isPending}
              onClick={() => unlinkChannel.mutate()}
              className="btn btn-secondary shrink-0 disabled:opacity-50"
            >
              <Unlink className="w-4 h-4" /> Unlink
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([
                ['create', 'Create new channel', 'Choose public or private visibility'],
                ['link',   'Link existing channel', 'Use a channel that is not linked yet'],
              ] as const).map(([value, title, sub]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMode(value)}
                  className={cn(
                    'text-left rounded-xl border p-4 transition-colors',
                    mode === value
                      ? 'border-brand-400 bg-brand-50/50 ring-1 ring-brand-400 dark:border-brand-600 dark:bg-brand-950/30 dark:ring-brand-600'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700/40',
                  )}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{sub}</p>
                </button>
              ))}
            </div>

            {mode === 'create' ? (
              <div className="flex flex-col gap-3">
                <div>
                  <label htmlFor="new-channel-name" className="label">Channel name</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">#</span>
                    <input
                      id="new-channel-name"
                      value={channelName}
                      placeholder={seeded}
                      onChange={e => setChannelName(slugifyProject(e.target.value))}
                      className="input pl-7"
                    />
                  </div>
                </div>

                <div>
                  <span id={`${visibilityId}-legend`} className="label">Visibility</span>
                  <div className="flex flex-col gap-2" role="radiogroup" aria-labelledby={`${visibilityId}-legend`}>
                    {([
                      ['public',  'Public',  'Anyone in the workspace can browse and join'],
                      ['private', 'Private', 'Only invited members can access'],
                    ] as const).map(([value, title, sub]) => (
                      <label
                        key={value}
                        htmlFor={`${visibilityId}-${value}`}
                        // Names the label from the title span below. The text is
                        // nested two levels deep for layout, which oxlint's
                        // reader does not reach.
                        aria-labelledby={`${visibilityId}-${value}-title`}
                        className={cn(
                          'flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors',
                          visibility === value
                            ? 'border-brand-400 bg-brand-50/50 dark:border-brand-600 dark:bg-brand-950/30'
                            : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700/40',
                        )}
                      >
                        <input
                          id={`${visibilityId}-${value}`}
                          type="radio"
                          name="channel-visibility"
                          checked={visibility === value}
                          onChange={() => setVisibility(value)}
                          className="mt-0.5"
                        />
                        <span className="min-w-0">
                          <span id={`${visibilityId}-${value}-title`} className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">{sub}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={doCreate}
                  disabled={createChannel.isPending || linkChannel.isPending || !(channelName || seeded)}
                  className="btn bg-brand-600 text-white hover:bg-brand-700 self-start disabled:opacity-50"
                >
                  {createChannel.isPending || linkChannel.isPending
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating…</>
                    : 'Create and link'}
                </button>
              </div>
            ) : (
              <div className="flex items-end gap-2 flex-wrap">
                <div className="flex-1 min-w-[12rem]">
                  <label htmlFor="link-channel" className="label">Channel</label>
                  <select
                    id="link-channel"
                    value={linkId}
                    onChange={e => setLinkId(e.target.value)}
                    className="input"
                  >
                    <option value="">Select a channel…</option>
                    {channels.map(c => (
                      <option key={c.id} value={c.id}>#{c.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => linkId && linkChannel.mutate(linkId)}
                  disabled={!linkId || linkChannel.isPending}
                  className="btn bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {linkChannel.isPending
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Linking…</>
                    : 'Link channel'}
                </button>
              </div>
            )}
          </div>
        )}
      </SettingsCard>

      <SettingsCard
        title="Channel reports"
        subtitle="Post a report into the linked channel on a schedule. Both are off until you turn them on. Private tasks are never included."
      >
        <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2 mb-4">
          <Link to="/tasks/settings" className="text-brand-600 hover:text-brand-700 dark:text-brand-400 font-semibold">
            Red, Yellow and Green thresholds
          </Link>{' '}
          are set for the whole workspace.
        </p>

        {!linked && (
          <p className="text-sm text-slate-500 dark:text-slate-400 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700 px-4 py-3 mb-4">
            Link a channel above before scheduling reports — there is nowhere to post them yet.
          </p>
        )}

        <div className="flex flex-col gap-4">
          <ReportCard
            projectId={projectId}
            reportType="tasks_summary"
            icon={BarChart3}
            title="Tasks summary"
            description="Where the project stands: open, overdue and due-soon work, what closed since the last summary, and a Red, Yellow or Green status for each person and step."
            existing={byType('tasks_summary')}
            disabled={!linked}
          />
          <ReportCard
            projectId={projectId}
            reportType="overdue"
            icon={AlarmClock}
            title="Overdue report"
            description="Every overdue task grouped by assignee, oldest first, coloured by how late it is."
            showNotifyAssignees
            existing={byType('overdue')}
            disabled={!linked}
          />
        </div>
      </SettingsCard>
    </div>
  )
}
