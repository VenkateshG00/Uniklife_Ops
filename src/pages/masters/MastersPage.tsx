import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, ClipboardList, Boxes, Users, Store, Wallet, LayoutTemplate,
  AlertTriangle, UserCheck, Warehouse, ListTodo, Zap, ExternalLink,
  Settings as SettingsIcon, type LucideIcon,
} from 'lucide-react'

import { Header } from '../../components/layout/Header'
import { useAuthStore } from '../../stores/authStore'
import { hasRole, ADMIN_ROLES, FIELD_ROLES, ALL_ROLES, type UserRole } from '../../lib/rbac'
import { cn } from '../../lib/utils'

/**
 * Payments and Reports use a bespoke set in App.tsx that is wider than
 * ADMIN_ROLES but excludes procurement_staff, so it cannot reuse a role group.
 */
const PAYMENTS_ROLES: UserRole[] = ['super_admin', 'event_manager', 'office_staff', 'onsite_staff']

type GroupId = 'reference' | 'execution' | 'people' | 'workspace'

interface ModuleEntry {
  id: string
  name: string
  description: string
  icon: LucideIcon
  path: string
  group: GroupId
  /** Must mirror the RoleGuard on the route in App.tsx — never wider. */
  roles: UserRole[]
  /** True for links that leave the app entirely (opens in a new tab). */
  external?: boolean
}

const GROUPS: { id: GroupId; label: string; blurb: string }[] = [
  {
    id: 'reference',
    label: 'Reference data',
    blurb: 'Shared records that events, tasks and budgets refer to.',
  },
  {
    id: 'execution',
    label: 'Event execution',
    blurb: 'Day-to-day surfaces for running an event.',
  },
  {
    id: 'people',
    label: 'People',
    blurb: 'Who is in the workspace and what they can do.',
  },
  {
    id: 'workspace',
    label: 'Workspace',
    blurb: 'Your profile, organisation and security.',
  },
]

const MODULES: ModuleEntry[] = [
  // Reference data — the true masters.
  { id: 'vendors',        name: 'Vendors',             description: 'Supplier directory and contacts.',          icon: Store,          path: '/vendors',        group: 'reference', roles: ADMIN_ROLES },
  { id: 'inventory',      name: 'Inventory',           description: 'Warehouse stock and movements.',            icon: Boxes,          path: '/inventory',      group: 'reference', roles: FIELD_ROLES },
  { id: 'templates',      name: 'Checklist Templates', description: 'Reusable checklists by event category.',    icon: LayoutTemplate, path: '/templates',      group: 'reference', roles: ADMIN_ROLES },
  // /task-templates redirects to /tasks/templates, which has no RoleGuard —
  // everyone may view; the page itself gates editing behind isAdmin().
  { id: 'task-templates', name: 'Task Templates',      description: 'Reusable task sets per programme.',         icon: ListTodo,       path: '/task-templates', group: 'reference', roles: ALL_ROLES },

  // Event execution — the operational surfaces.
  { id: 'operations', name: 'Event Operations', description: 'Operation plans, checklists and readiness.', icon: ClipboardList,  path: '/operations', group: 'execution', roles: ALL_ROLES },
  { id: 'shortages',  name: 'Shortages',        description: 'Review and approve material requests.',      icon: AlertTriangle,  path: '/shortages',  group: 'execution', roles: FIELD_ROLES },
  { id: 'attendees',  name: 'Attendees',        description: 'Registrations and QR check-in.',             icon: UserCheck,      path: '/attendees',  group: 'execution', roles: ALL_ROLES },
  { id: 'payments',   name: 'Payments',         description: 'Collected payments and expenses.',           icon: Wallet,         path: '/payments',   group: 'execution', roles: PAYMENTS_ROLES },
  { id: 'office',     name: 'Office Prep',      description: 'Packing, dispatch and on-site verification.', icon: Warehouse,     path: '/office',     group: 'execution', roles: FIELD_ROLES },

  // People.
  { id: 'staff', name: 'Staff', description: 'Team directory, roles and invites.', icon: Users, path: '/staff', group: 'people', roles: ADMIN_ROLES },

  // Workspace.
  { id: 'settings', name: 'Settings', description: 'Profile, organisation and security.', icon: SettingsIcon, path: '/settings', group: 'workspace', roles: ALL_ROLES },
  // External tool, not a route in this app — opens in a new tab.
  { id: 'unikscan', name: 'UnikScan', description: 'QR ticket scanning for on-site check-in.', icon: Zap, path: 'https://qr.venukalyan.ai', group: 'workspace', roles: ALL_ROLES, external: true },
]

export function MastersPage() {
  const navigate = useNavigate()
  const role = useAuthStore(s => s.profile?.role)
  const [query, setQuery] = useState('')

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase()
    const visible = MODULES
      .filter(m => !role || hasRole(role, m.roles))
      .filter(m => !q || m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q))

    return GROUPS
      .map(group => ({ ...group, items: visible.filter(m => m.group === group.id) }))
      .filter(g => g.items.length > 0)
  }, [role, query])

  const total = grouped.reduce((n, g) => n + g.items.length, 0)

  return (
    <>
      <Header title="Masters" />

      {/* gap-10 between groups vs gap-3 within one — proximity encodes grouping. */}
      <main className="p-4 md:p-6 flex flex-col gap-8 md:gap-10 max-w-[1600px] w-full mx-auto">

        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Reference &amp; operations
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              Master data and event surfaces
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              The shared records your events build on, plus the screens used to run them.
              Permission-aware — you can see {total} item{total === 1 ? '' : 's'}.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search…"
              aria-label="Search master data and event surfaces"
              className="input pl-9"
            />
          </div>
        </div>

        {grouped.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-12 text-center">
            <Search className="w-8 h-8 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Nothing matches “{query}”
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
              Try a different term, or clear the search to see everything.
            </p>
          </div>
        )}

        {grouped.map(({ id, label, blurb, items }) => (
          <section key={id} className="flex flex-col gap-3">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0">
                  {label}
                </h2>
                <span aria-hidden className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{blurb}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {items.map(m => (
                <button
                  key={m.id}
                  onClick={() => {
                    if (m.external) {
                      window.open(m.path, '_blank', 'noopener,noreferrer')
                    } else {
                      navigate(m.path)
                    }
                  }}
                  aria-labelledby={`module-${m.id}-name`}
                  className={cn(
                    'text-left rounded-xl border border-slate-200 bg-white p-4 flex items-start gap-3 min-w-0',
                    'hover:border-brand-300 hover:bg-brand-50/40 hover:-translate-y-0.5 transition-all',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
                    'dark:bg-slate-800 dark:border-slate-700 dark:hover:border-brand-700 dark:hover:bg-brand-950/20',
                    'dark:focus-visible:ring-offset-slate-900',
                  )}
                >
                  <span className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-600 flex items-center justify-center shrink-0 text-brand-600 dark:text-brand-400">
                    <m.icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span id={`module-${m.id}-name`} className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {m.name}
                      {m.external && <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {m.description}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}

      </main>
    </>
  )
}
