import {
  Bell, Search, WifiOff, LogOut, RefreshCw, AlertTriangle, Package, Clock, X,
  ClipboardCheck, PenLine, CheckCircle2, XCircle, Moon, Sun, Users, UserPlus, Gift, LifeBuoy, Timer,
} from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import { useUiStore } from '../../stores/uiStore'
import { cn } from '../../lib/utils'
import { useNotifications, type NotificationItem } from '../../hooks/useNotifications'

/**
 * The global action cluster: status pill, Users, search, what's new, support,
 * dark mode, notifications and the account menu.
 *
 * Lives in its own component because it appears in two places — inside the
 * app `Header` on most pages, and inline in the Tasks module's own title row,
 * where there is no separate header bar. One component, one behaviour; the
 * dropdowns must work identically in both.
 */
export interface HeaderActionsProps {
  /** Tightens horizontal spacing when rendered inside a page title row. */
  compact?: boolean
  className?: string
}

const typeIcon = {
  issue:             <AlertTriangle  className="w-3.5 h-3.5 text-red-500 shrink-0" />,
  shortage:          <Package        className="w-3.5 h-3.5 text-amber-500 shrink-0" />,
  overdue_task:      <Clock          className="w-3.5 h-3.5 text-orange-500 shrink-0" />,
  assigned_task:     <ClipboardCheck className="w-3.5 h-3.5 text-brand-500 shrink-0" />,
  task_updated:      <PenLine        className="w-3.5 h-3.5 text-violet-500 shrink-0" />,
  shortage_approved:    <CheckCircle2   className="w-3.5 h-3.5 text-emerald-500 shrink-0" />,
  shortage_rejected:    <XCircle        className="w-3.5 h-3.5 text-red-400 shrink-0" />,
  deadline_approaching: <Timer          className="w-3.5 h-3.5 text-yellow-500 shrink-0" />,
}

const typeColor: Record<NotificationItem['type'], string> = {
  issue:             'bg-red-50 border-red-100 dark:bg-red-950/30 dark:border-red-900/50',
  shortage:          'bg-amber-50 border-amber-100 dark:bg-amber-950/30 dark:border-amber-900/50',
  overdue_task:      'bg-orange-50 border-orange-100 dark:bg-orange-950/30 dark:border-orange-900/50',
  assigned_task:     'bg-brand-50 border-brand-100 dark:bg-brand-950/30 dark:border-brand-900/50',
  task_updated:      'bg-violet-50 border-violet-100 dark:bg-violet-950/30 dark:border-violet-900/50',
  shortage_approved:    'bg-emerald-50 border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-900/50',
  shortage_rejected:    'bg-red-50 border-red-100 dark:bg-red-950/30 dark:border-red-900/50',
  deadline_approaching: 'bg-yellow-50 border-yellow-100 dark:bg-yellow-950/30 dark:border-yellow-900/50',
}

const ICON_BTN =
  'w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 ' +
  'dark:text-slate-400 dark:hover:bg-slate-700 transition-colors'

function initialsOf(fullName?: string | null) {
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function HeaderActions({ compact = false, className }: HeaderActionsProps) {
  const { profile, signOut } = useAuthStore()
  const { pendingSyncCount, isOnline, darkMode, toggleDarkMode, setGlobalSearchOpen } = useUiStore()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showNotifs, setShowNotifs] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)
  const userRef  = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const { data: notifications = [], isLoading: notifsLoading } = useNotifications()

  // Close dropdowns on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotifs(false)
      if (userRef.current  && !userRef.current.contains(e.target as Node))  setShowUserMenu(false)
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [])

  // Escape closes whichever menu is open, so keyboard users are not trapped.
  useEffect(() => {
    if (!showNotifs && !showUserMenu) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { setShowNotifs(false); setShowUserMenu(false) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [showNotifs, showUserMenu])

  function handleNotifClick(n: NotificationItem) {
    setShowNotifs(false)
    if (n.planId) navigate(`/operations/${n.planId}`)
  }

  return (
    <div className={cn('flex items-center', compact ? 'gap-0.5' : 'gap-1', className)}>
      {/* Status pill — only when it matters */}
      {(!isOnline || pendingSyncCount > 0) && (
        /* <output> carries an implicit role="status" (a polite live region),
           which is exactly this: connectivity changes without user action,
           so it must announce itself without an explicit role attribute. */
        <output
          className={cn(
            'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold mr-1',
            !isOnline
              ? 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400'
              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
          )}
          title={!isOnline ? 'Offline' : `${pendingSyncCount} pending`}
        >
          {!isOnline
            ? <><WifiOff className="w-3.5 h-3.5" aria-hidden="true" /><span className="hidden sm:inline">Offline</span><span className="sr-only sm:hidden">Offline</span></>
            : <><RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /><span className="hidden sm:inline">{pendingSyncCount} pending</span><span className="sr-only sm:hidden">{pendingSyncCount} changes pending sync</span></>
          }
        </output>
      )}

      {/* Users pill */}
      <div className="flex items-center rounded-full border border-slate-200 dark:border-slate-600 overflow-hidden mr-1">
        <button
          onClick={() => navigate('/staff')}
          className="flex items-center gap-1.5 pl-3 pr-2.5 h-9 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          title="Users"
          /* The text is hidden below `md`, so the name comes from here.
             It matches the visible label exactly — no desync risk. */
          aria-label="Users"
        >
          <Users className="w-4 h-4" aria-hidden="true" />
          <span className="hidden md:inline">Users</span>
        </button>
        <span className="w-px h-5 bg-slate-200 dark:bg-slate-600" />
        <button
          onClick={() => navigate('/staff')}
          className="w-9 h-9 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          title="Invite user"
          aria-label="Invite user"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Search */}
      <button
        onClick={() => setGlobalSearchOpen(true)}
        className={ICON_BTN}
        title="Search (⌘K)"
        aria-label="Search"
      >
        <Search className="w-[18px] h-[18px]" aria-hidden="true" />
      </button>

      {/* What's new */}
      <button onClick={() => navigate('/settings')} className={ICON_BTN} title="What's new" aria-label="What's new">
        <Gift className="w-[18px] h-[18px]" aria-hidden="true" />
      </button>

      {/* Support */}
      <button onClick={() => navigate('/support')} className={ICON_BTN} title="Support" aria-label="Support">
        <LifeBuoy className="w-[18px] h-[18px]" aria-hidden="true" />
      </button>

      {/* Dark mode toggle */}
      <button
        onClick={toggleDarkMode}
        className={ICON_BTN}
        title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-pressed={darkMode}
      >
        {darkMode
          ? <Sun className="w-[18px] h-[18px] text-amber-400" aria-hidden="true" />
          : <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
        }
      </button>

      {/* Notifications */}
      <div className="relative" ref={notifRef}>
        <button
          onClick={() => { setShowNotifs(v => !v); setShowUserMenu(false) }}
          className={cn(ICON_BTN, 'relative')}
          title="Notifications"
          /* The red dot is decorative; the count belongs in the name so it
             is not silently lost. */
          aria-label={notifications.length > 0
            ? `Notifications, ${notifications.length} unread`
            : 'Notifications'}
          aria-expanded={showNotifs}
          aria-haspopup="menu"
        >
          <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
          {notifications.length > 0 && (
            <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-800" />
          )}
        </button>

        {showNotifs && (
          <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 z-50 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Alerts</span>
              <button
                onClick={() => setShowNotifs(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Close alerts"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Colour legend */}
            <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap gap-x-3 gap-y-1">
              <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" /> Issue
              </span>
              <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" /> Shortage
              </span>
              <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-orange-400 shrink-0" /> Overdue
              </span>
              <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0" /> Assigned to you
              </span>
              <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" /> Task updated
              </span>
              <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-yellow-500 shrink-0" /> Deadline soon
              </span>
              <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" /> Shortage approved
              </span>
              <span className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" /> Shortage rejected
              </span>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {notifsLoading && (
                <p className="text-xs text-slate-400 text-center py-6">Loading…</p>
              )}
              {!notifsLoading && notifications.length === 0 && (
                <div className="text-center py-8 text-slate-400">
                  <Bell className="w-7 h-7 mx-auto mb-2 opacity-30" aria-hidden="true" />
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">All clear</p>
                  <p className="text-xs mt-0.5">No active issues or pending items</p>
                </div>
              )}
              {notifications.map(n => (
                <button
                  key={n.id}
                  onClick={() => handleNotifClick(n)}
                  className={cn(
                    'w-full flex items-start gap-3 px-4 py-3 border-b last:border-0 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-left',
                    typeColor[n.type]
                  )}
                >
                  <span className="mt-0.5" aria-hidden="true">{typeIcon[n.type]}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{n.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{n.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>

            {notifications.length > 0 && (
              <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  onClick={() => { setShowNotifs(false); navigate('/reports?tab=issues') }}
                  className="text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline"
                >
                  View all in Reports →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* User menu */}
      <div className="relative ml-0.5" ref={userRef}>
        <button
          onClick={() => { setShowUserMenu(v => !v); setShowNotifs(false) }}
          className="relative w-9 h-9 rounded-xl bg-brand-600 text-white text-xs font-bold flex items-center justify-center hover:bg-brand-700 transition-colors"
          title={profile?.full_name ?? 'Account'}
          /* Initials alone read as nonsense letters, so the name carries the
             full identity and what the control opens. */
          aria-label={`Account menu for ${profile?.full_name ?? 'current user'}`}
          aria-expanded={showUserMenu}
          aria-haspopup="menu"
        >
          <span aria-hidden="true">{initialsOf(profile?.full_name)}</span>
          <span
            aria-hidden="true"
            className={cn(
              'absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-800',
              isOnline ? 'bg-emerald-500' : 'bg-slate-400'
            )}
          />
        </button>

        {showUserMenu && (
          <div className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700 py-1 z-50">
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-700">
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                {profile?.full_name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 capitalize truncate">
                {profile?.role?.replace(/_/g, ' ')}
              </div>
            </div>
            <button
              onClick={() => { setShowUserMenu(false); signOut() }}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
