import { NavLink, useLocation } from 'react-router-dom'
import {
  Home, Ticket, Calendar, MessageCircle, FileText, CheckSquare,
  Clock, GraduationCap, FileBarChart, Database, HelpCircle, Settings,
  UserCheck,
} from 'lucide-react'
import { useUiStore } from '../../stores/uiStore'
import { useAuthStore } from '../../stores/authStore'
import { useOrganization } from '../../hooks/useOrganization'
import { useShortagesByOrg } from '../../hooks/useShortages'
import { hasRole, ADMIN_ROLES, ALL_ROLES, type UserRole } from '../../lib/rbac'
import { cn } from '../../lib/utils'
import { LanguageSwitcher } from '../LanguageSwitcher'

interface NavItem {
  to: string
  label: string
  icon: React.ElementType
  roles: UserRole[]
  badge?: 'shortages'
}

// Mirrors the RoleGuard on `/reports` in App.tsx. Kept as a literal rather than
// a named group because no rbac constant matches this exact set, and narrowing
// it to ADMIN_ROLES would hide the rail item from office staff who can open the
// page — a rail that disagrees with routing is worse than a long array.
const REPORTS_ROLES: UserRole[] = ['super_admin', 'event_manager', 'office_staff', 'onsite_staff']

const topNav: NavItem[] = [
  { to: '/',           label: 'Home',       icon: Home,          roles: ALL_ROLES },
  { to: '/events',     label: 'Events',     icon: Ticket,        roles: ALL_ROLES },
  { to: '/staff',      label: 'Staff',      icon: UserCheck,     roles: ADMIN_ROLES },
  { to: '/calendar',   label: 'Calendar',   icon: Calendar,      roles: ALL_ROLES },
  { to: '/inbox',      label: 'Inbox',      icon: MessageCircle, roles: ALL_ROLES },
  { to: '/docs',       label: 'Docs',       icon: FileText,      roles: ALL_ROLES },
  { to: '/tasks',      label: 'Tasks',      icon: CheckSquare,   roles: ALL_ROLES, badge: 'shortages' },
  { to: '/hrms',       label: 'HRMS',       icon: Clock,         roles: ALL_ROLES },
  { to: '/lms',        label: 'LMS',        icon: GraduationCap, roles: ALL_ROLES },
  { to: '/reports',    label: 'Reports',    icon: FileBarChart,  roles: REPORTS_ROLES },
  { to: '/masters',    label: 'Masters',    icon: Database,      roles: ADMIN_ROLES },
]

const bottomNav: NavItem[] = [
  { to: '/support',  label: 'Support',  icon: HelpCircle, roles: ALL_ROLES },
  { to: '/settings', label: 'Settings', icon: Settings,   roles: ALL_ROLES },
]

function isItemActive(pathname: string, to: string) {
  return to === '/' ? pathname === '/' : pathname.startsWith(to)
}

function RailItem({ item, badgeCount }: { item: NavItem; badgeCount: number }) {
  const location = useLocation()
  const Icon = item.icon
  const active = isItemActive(location.pathname, item.to)

  return (
    <NavLink
      to={item.to}
      title={item.label}
      className="group flex flex-col items-center gap-1 py-1.5 select-none"
    >
      <span
        className={cn(
          'relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-150',
          active
            ? 'bg-white/25'
            : 'bg-transparent group-hover:bg-white/10'
        )}
      >
        <Icon className="w-5 h-5 text-white" aria-hidden="true" />
        {badgeCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-brand-600 dark:ring-brand-900">
            {/* "9+" is a visual shorthand; screen readers get the real count
                and what it counts, since a bare number next to "Tasks" is
                ambiguous. */}
            <span aria-hidden="true">{badgeCount > 9 ? '9+' : badgeCount}</span>
            <span className="sr-only">{badgeCount} pending shortages</span>
          </span>
        )}
      </span>
      <span
        className={cn(
          'text-[10px] leading-none transition-colors duration-150',
          active
            ? 'text-white font-semibold'
            : 'text-brand-100 group-hover:text-white'
        )}
      >
        {item.label}
      </span>
    </NavLink>
  )
}

export function Sidebar() {
  const mobileSidebarOpen = useUiStore(s => s.mobileSidebarOpen)
  const profile = useAuthStore(s => s.profile)
  const { data: org } = useOrganization()
  const { data: allShortages = [] } = useShortagesByOrg()

  const pendingShortages = (allShortages as { status: string }[])
    .filter(s => s.status === 'pending').length

  const orgInitial = (org?.name?.trim().charAt(0) ?? 'U').toUpperCase()

  const visible = (items: NavItem[]) =>
    items.filter(item => hasRole(profile?.role, item.roles))

  return (
    <aside
      className={cn(
        'fixed top-0 left-0 z-40 h-[100dvh] w-[72px] shrink-0',
        'flex flex-col bg-brand-600 dark:bg-brand-900',
        'shadow-[2px_0_12px_rgba(0,0,0,.18)] transition-transform duration-200',
        'md:translate-x-0',
        mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      {/* Workspace avatar. The initial alone is meaningless read aloud, so the
          glyph is hidden and the full workspace name is exposed instead. */}
      <div className="flex justify-center py-3.5 shrink-0">
        <div
          className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white text-base font-bold"
          title={org?.name ?? 'Workspace'}
        >
          <span aria-hidden="true">{orgInitial}</span>
          <span className="sr-only">{org?.name ?? 'Workspace'}</span>
        </div>
      </div>

      {/* Primary nav. `min-h-0` lets this shrink inside the flex column —
          without it `flex-1` refuses to go below its content height and the
          footer gets pushed off-screen instead of the nav scrolling. */}
      <nav aria-label="Main" className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden scrollbar-hide flex flex-col px-1 pb-2">
        {visible(topNav).map(item => (
          <RailItem
            key={item.to}
            item={item}
            badgeCount={item.badge === 'shortages' ? pendingShortages : 0}
          />
        ))}
      </nav>

      {/* Pinned footer — a sibling of the scroll area, so Support and Settings
          stay reachable however long the nav grows. */}
      <nav aria-label="Help and settings" className="shrink-0 border-t border-white/10 px-1 py-2">
        {visible(bottomNav).map(item => (
          <RailItem key={item.to} item={item} badgeCount={0} />
        ))}
        <LanguageSwitcher />
      </nav>
    </aside>
  )
}
