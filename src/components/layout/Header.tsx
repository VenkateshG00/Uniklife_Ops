import { Menu } from 'lucide-react'
import { useUiStore } from '../../stores/uiStore'
import { cn } from '../../lib/utils'
import { HeaderActions } from './HeaderActions'

interface HeaderProps {
  title?: string
  /** @deprecated kept for call-site compatibility; no longer rendered. */
  subtitle?: string
}

const ICON_BTN =
  'w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 ' +
  'dark:text-slate-400 dark:hover:bg-slate-700 transition-colors'

/**
 * The app header bar: mobile menu, page title and the global action cluster.
 *
 * The Tasks module does not use this — its own title row carries
 * `HeaderActions` directly, so the page title is not rendered twice.
 */
export function Header({ title }: HeaderProps) {
  const toggleMobileSidebar = useUiStore(s => s.toggleMobileSidebar)

  return (
    <header className="h-14 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-4 md:px-6 sticky top-0 z-30">
      {/* Left — hamburger (mobile) + page title */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={toggleMobileSidebar}
          className={cn(ICON_BTN, 'md:hidden -ml-1')}
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
        {title && (
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 truncate">{title}</h1>
        )}
      </div>

      <HeaderActions />
    </header>
  )
}
