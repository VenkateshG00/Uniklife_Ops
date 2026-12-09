import { useMemo, useState } from 'react'
import { Users, UserPlus, Search, Trash2, Loader2 } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { Modal } from '../../../components/ui/Modal'
import { SettingsCard } from './shared'
import { initialsOf } from './helpers'
import { MEMBER_ROLES } from '../../../components/projects/types'
import { useAssignableStaff } from '../../../hooks/useTaskFormOptions'
import {
  useProjectMembers, useAddProjectMember,
  useUpdateProjectMemberRole, useRemoveProjectMember,
} from '../../../hooks/useProjects'
import type { ProjectMember, ProjectMemberRole } from '../../../types'

/** `listByProject` embeds the profile; the base interface does not describe it. */
type MemberRow = ProjectMember & {
  profile?: {
    id: string
    full_name: string
    avatar_url: string | null
    job_title: string | null
    /** 033: null for rows created before that migration. */
    email?: string | null
  } | null
}

const ROLE_PILL: Record<ProjectMemberRole, string> = {
  admin:  'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300',
  member: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  viewer: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
}

export function PeopleTab({ projectId }: { projectId: string }) {
  const { data: rawMembers = [], isLoading } = useProjectMembers(projectId)
  const { data: staff = [] } = useAssignableStaff()
  const addMember = useAddProjectMember(projectId)
  const updateRole = useUpdateProjectMemberRole(projectId)
  const removeMember = useRemoveProjectMember(projectId)

  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [pickId, setPickId] = useState('')
  const [pickRole, setPickRole] = useState<ProjectMemberRole>('member')

  const members = rawMembers as MemberRow[]

  const nameOf = (m: MemberRow) =>
    m.profile?.full_name ?? staff.find(s => s.id === m.profile_id)?.full_name ?? 'Unknown user'

  // 033: prefer the email; fall back to job title, then an em dash.
  const subtitleOf = (m: MemberRow) => {
    const fromStaff = staff.find(s => s.id === m.profile_id)
    return m.profile?.email || fromStaff?.email
      || m.profile?.job_title || fromStaff?.job_title
      || '—'
  }

  const adminCount = members.filter(m => m.role === 'admin').length

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return members
    return members.filter(m => nameOf(m).toLowerCase().includes(q))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members, query, staff])

  const memberIds = new Set(members.map(m => m.profile_id))
  const available = staff.filter(s => !memberIds.has(s.id))

  const closeAdd = () => { setAdding(false); setPickId(''); setPickRole('member') }

  const submitAdd = () => {
    if (!pickId) return
    addMember.mutate({ profileId: pickId, role: pickRole }, { onSuccess: closeAdd })
  }

  /** The project must keep at least one admin, or nobody can administer it. */
  const lastAdminNote = 'This is the only admin. Promote someone else before changing this.'
  const isLastAdmin = (m: MemberRow) => m.role === 'admin' && adminCount <= 1

  return (
    <>
      <SettingsCard
        icon={Users}
        title="Members"
        info="People who can see and act on this project."
        subtitle="Manage roles and access for this project"
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search members..."
                aria-label="Search members"
                className="input pl-9 w-full sm:w-60"
              />
            </div>
            <button
              type="button"
              onClick={() => setAdding(true)}
              disabled={available.length === 0}
              title={available.length === 0 ? 'Everyone is already a member' : undefined}
              className="btn bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 shrink-0"
            >
              <UserPlus className="w-4 h-4" /> Add Member
            </button>
          </div>
        }
      >
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-slate-400 dark:text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading members…
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-10">
            {query ? `No members match “${query}”.` : 'No members yet.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {filtered.map(m => {
              const locked = isLastAdmin(m)
              return (
                <li
                  key={m.id}
                  className="group rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3 flex-wrap"
                >
                  <span className="relative shrink-0">
                    <span className="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300 flex items-center justify-center text-xs font-bold">
                      {initialsOf(nameOf(m))}
                    </span>
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-800" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {nameOf(m)}
                      </span>
                      <span className={cn('badge uppercase text-[10px] tracking-wider', ROLE_PILL[m.role])}>
                        {m.role}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{subtitleOf(m)}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <select
                      aria-label={`Role for ${nameOf(m)}`}
                      value={m.role}
                      disabled={locked || updateRole.isPending}
                      title={locked ? lastAdminNote : undefined}
                      onChange={e => updateRole.mutate({ id: m.id, role: e.target.value as ProjectMemberRole })}
                      className="input py-1 text-sm w-28 disabled:opacity-50"
                    >
                      {MEMBER_ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                    <button
                      type="button"
                      aria-label={`Remove ${nameOf(m)}`}
                      disabled={locked || removeMember.isPending}
                      title={locked ? lastAdminNote : undefined}
                      onClick={() => removeMember.mutate(m.id)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </SettingsCard>

      <Modal
        open={adding}
        onClose={closeAdd}
        title="Add member"
        subtitle="Give someone access to this project."
        size="sm"
      >
        <div className="flex flex-col gap-4">
          <div>
            <label htmlFor="add-member-person" className="label">Person</label>
            <select
              id="add-member-person"
              value={pickId}
              onChange={e => setPickId(e.target.value)}
              className="input"
            >
              <option value="">Select a person…</option>
              {available.map(s => (
                <option key={s.id} value={s.id}>
                  {s.full_name}{s.job_title ? ` · ${s.job_title}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="add-member-role" className="label">Role</label>
            <select
              id="add-member-role"
              value={pickRole}
              onChange={e => setPickRole(e.target.value as ProjectMemberRole)}
              className="input"
            >
              {MEMBER_ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeAdd} className="btn btn-secondary">Cancel</button>
            <button
              type="button"
              onClick={submitAdd}
              disabled={!pickId || addMember.isPending}
              className="btn bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {addMember.isPending
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Adding…</>
                : 'Add Member'}
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}
