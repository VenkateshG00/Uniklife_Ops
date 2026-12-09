import { useMemo, useState } from 'react'
import { UserPlus, X } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { useAssignableStaff } from '../../../hooks/useTaskFormOptions'
import {
  MEMBER_ROLES,
  initialsOf,
  type ProjectMemberRole,
  type WizardMember,
  type WizardState,
} from '../types'

interface StepMembersProps {
  state: WizardState
  patch: (p: Partial<WizardState>) => void
}

export function StepMembers({ state, patch }: StepMembersProps) {
  const { data: staff = [], isLoading } = useAssignableStaff()
  const [selected, setSelected] = useState<string[]>([])

  const alreadyIn = useMemo(
    () => new Set(state.members.map(m => m.profileId)),
    [state.members],
  )
  const available = useMemo(
    () => staff.filter(s => !alreadyIn.has(s.id)),
    [staff, alreadyIn],
  )

  const addSelected = () => {
    const additions: WizardMember[] = selected
      .map(id => staff.find(s => s.id === id))
      .filter((s): s is NonNullable<typeof s> => !!s)
      .map(s => ({ profileId: s.id, name: s.full_name, role: 'member' as ProjectMemberRole }))

    patch({ members: [...state.members, ...additions] })
    setSelected([])
  }

  const setRole = (profileId: string, role: ProjectMemberRole) =>
    patch({ members: state.members.map(m => (m.profileId === profileId ? { ...m, role } : m)) })

  const remove = (profileId: string) =>
    patch({ members: state.members.filter(m => m.profileId !== profileId) })

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

      {/* Already in project */}
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-3 mb-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Already in project
          </h3>
          <span className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
            {state.members.length} member{state.members.length === 1 ? '' : 's'}
          </span>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
          Steps accountability can target these members.
        </p>

        <div className="flex flex-col gap-2">
          {state.members.map(m => (
            <div
              key={m.profileId}
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-600 min-w-0"
            >
              <span className="w-8 h-8 shrink-0 rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 text-xs font-bold flex items-center justify-center">
                {initialsOf(m.name)}
              </span>
              <span className="flex-1 min-w-0 text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                {m.name}
              </span>

              {m.locked ? (
                <span className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                  Admin
                </span>
              ) : (
                <>
                  <select
                    value={m.role}
                    onChange={e => setRole(m.profileId, e.target.value as ProjectMemberRole)}
                    aria-label={`Role for ${m.name}`}
                    className="input py-1.5 text-xs w-auto shrink-0"
                  >
                    {MEMBER_ROLES.map(r => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={`Remove ${m.name}`}
                    onClick={() => remove(m.profileId)}
                    className="w-7 h-7 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Add members */}
      <div className="min-w-0">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
          Select members to add
        </h3>

        <div className="flex items-start gap-2">
          <select
            multiple
            size={Math.min(Math.max(available.length, 3), 6)}
            value={selected}
            onChange={e => setSelected(Array.from(e.target.selectedOptions, o => o.value))}
            disabled={isLoading || available.length === 0}
            aria-label="Select members to add"
            className="input flex-1 min-w-0 py-2"
          >
            {available.map(s => (
              <option key={s.id} value={s.id}>
                {s.full_name}{s.job_title ? ` — ${s.job_title}` : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={addSelected}
            disabled={selected.length === 0}
            className={cn(
              'btn bg-brand-600 text-white hover:bg-brand-700 shrink-0',
              selected.length === 0 && 'opacity-50 hover:bg-brand-600',
            )}
          >
            <UserPlus className="w-4 h-4" /> Add Member
          </button>
        </div>

        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          {available.length === 0 && !isLoading
            ? 'Everyone in your workspace is already in this project.'
            : 'Select members to add, then choose role for each member below.'}
        </p>
      </div>

    </div>
  )
}
