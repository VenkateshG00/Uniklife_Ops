import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useUiStore } from '../../stores/uiStore'
import { useRealtimeSync } from '../../hooks/useRealtimeSync'
import { useCallback, useEffect, useState } from 'react'
import { GlobalSearchModal } from '../search/GlobalSearchModal'
import { KeyboardShortcutsDialog } from '../KeyboardShortcutsDialog'
import { PwaInstallBanner } from '../PwaInstallBanner'
import { MobileBottomNav } from './MobileBottomNav'
import { OnboardingWizard } from '../OnboardingWizard'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import { useAppBadge } from '../../hooks/useAppBadge'
import { useUnreadNotificationCount } from '../../hooks/useNotifications'
import { setupGlobalErrorHandlers } from '../../lib/errorTracking'

export function AppLayout() {
  const {
    mobileSidebarOpen, setMobileSidebarOpen, setIsOnline,
    globalSearchOpen, setGlobalSearchOpen,
  } = useUiStore()
  useRealtimeSync()
  const location = useLocation()
  const navigate = useNavigate()
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(
    () => !localStorage.getItem('onboarding-complete'),
  )

  useEffect(() => { setupGlobalErrorHandlers() }, [])

  const onNewTask = useCallback(() => {
    navigate('/tasks')
  }, [navigate])

  const onToggleHelp = useCallback(() => {
    setShortcutsOpen(v => !v)
  }, [])

  useKeyboardShortcuts({ onNewTask, onToggleHelp })

  const { data: unreadCount = 0 } = useUnreadNotificationCount()
  useAppBadge(unreadCount as number)

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname, setMobileSidebarOpen])

  // Escape closes the mobile sidebar. Without this a keyboard user could open
  // the rail and have no way out but a route change — the backdrop is
  // mouse-only by design.
  useEffect(() => {
    if (!mobileSidebarOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileSidebarOpen, setMobileSidebarOpen])

  useEffect(() => {
    const onOnline  = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online',  onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online',  onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [setIsOnline])

  // Cmd+K (Mac) / Ctrl+K (everywhere else) opens the global search palette
  // from any page, not just where the search button happens to be mounted.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setGlobalSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setGlobalSearchOpen])

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-slate-50 dark:bg-slate-900">
      {/* First focusable element, so a keyboard user can bypass the 12-item
          rail instead of tabbing through it on every page. */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Mobile backdrop: mouse convenience only, so `aria-hidden` keeps it out
          of the accessibility tree entirely — it is a sibling of the content,
          not a wrapper, so hiding it hides nothing else. Escape closes the rail
          (see above) and the nav toggle is the keyboard path. */}
      {mobileSidebarOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <Sidebar />

      {/* Desktop: offset by the 72px rail. Mobile: full width (rail is an overlay). */}
      <div className="flex flex-col flex-1 overflow-hidden ml-0 md:ml-[72px]">
        {/* tabIndex -1 so the skip link moves focus here, not just the scroll
            position — otherwise the next Tab would return to the rail. */}
        <div
          id="main-content"
          tabIndex={-1}
          className="flex flex-col flex-1 overflow-y-auto focus:outline-none pb-14 md:pb-0"
        >
          <Outlet />
        </div>
      </div>

      <GlobalSearchModal
        open={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
      />
      <KeyboardShortcutsDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
      <MobileBottomNav />
      <PwaInstallBanner />
      {showOnboarding && <OnboardingWizard onComplete={() => setShowOnboarding(false)} />}
    </div>
  )
}
