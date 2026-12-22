import { NavLink } from 'react-router-dom'
import { LayoutDashboard, CalendarDays, CheckSquare, MessageSquare, MoreHorizontal } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useUiStore } from '../../stores/uiStore'

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Home' },
  { to: '/tasks', icon: CheckSquare, label: 'Tasks' },
  { to: '/calendar', icon: CalendarDays, label: 'Calendar' },
  { to: '/inbox', icon: MessageSquare, label: 'Inbox' },
]

export function MobileBottomNav() {
  const setMobileSidebarOpen = useUiStore(s => s.setMobileSidebarOpen)

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 pb-[env(safe-area-inset-bottom,0px)]" aria-label="Mobile navigation">
      <div className="flex items-center justify-around h-14">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-0.5 w-16 h-full text-[10px] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-500',
                isActive
                  ? 'text-brand-600 dark:text-brand-400'
                  : 'text-slate-400 dark:text-slate-500',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{label}</span>
                {isActive && <span className="sr-only">(current page)</span>}
              </>
            )}
          </NavLink>
        ))}
        <button
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open navigation menu"
          className="flex flex-col items-center justify-center gap-0.5 w-16 h-full text-[10px] font-medium text-slate-400 dark:text-slate-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-500"
        >
          <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
          <span>More</span>
        </button>
      </div>
    </nav>
  )
}
