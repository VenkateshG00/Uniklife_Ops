import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ChevronDown, Plus, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface ModuleNavItem {
  id: string
  label: string
  to: string
  /** Omit when using `dot` instead — e.g. a project's colour. */
  icon?: LucideIcon
  /** A colour swatch rendered in place of the icon, e.g. `brand[500]`. */
  dot?: string
  badge?: number
  /** Red text — e.g. Trash. */
  danger?: boolean
  /** Exact route match. */
  end?: boolean
}

export interface ModuleNavSection {
  id: string
  /** Rendered uppercase, e.g. "PROJECTS". */
  label: string
  items: ModuleNavItem[]
  count?: number
  collapsible?: boolean
  defaultOpen?: boolean
  /** Renders a small + button on the section header. */
  onAdd?: () => void
  /** Shown when `items` is empty, e.g. "No projects yet". */
  emptyLabel?: string
}

export interface ModuleSidebarProps {
  title: string
  icon: LucideIcon
  /** Ungrouped items, rendered above the sections. */
  items: ModuleNavItem[]
  sections?: ModuleNavSection[]
  className?: string
}

function itemClasses(isActive: boolean, danger?: boolean) {
  if (isActive) {
    return 'bg-brand-50 text-brand-700 font-semibold dark:bg-brand-950/40 dark:text-brand-300'
  }
  if (danger) {
    return 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30'
  }
  return 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700/60'
}

/** Either the item's Lucide icon or, for projects, its colour dot. */
function ItemGlyph({ item }: { item: ModuleNavItem }) {
  if (item.dot) {
    return (
      <span
        className="w-2.5 h-2.5 rounded-full shrink-0 ml-0.5 mr-0.5"
        style={{ backgroundColor: item.dot }}
      />
    )
  }
  const Icon = item.icon
  return Icon ? <Icon className="w-4 h-4 shrink-0" /> : null
}

function SidebarItem({ item }: { item: ModuleNavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 mx-2 px-3 py-2 rounded-lg text-sm transition-colors',
          itemClasses(isActive, item.danger)
        )
      }
    >
      <ItemGlyph item={item} />
      <span className="truncate flex-1">{item.label}</span>
      {item.badge !== undefined && item.badge > 0 && (
        <span className="shrink-0 text-xs font-semibold text-brand-600 dark:text-brand-400">
          {item.badge}
        </span>
      )}
    </NavLink>
  )
}

function SidebarSection({ section }: { section: ModuleNavSection }) {
  const collapsible = section.collapsible ?? true
  const [open, setOpen] = useState(section.defaultOpen ?? true)

  return (
    <div>
      <div className="flex items-center gap-1.5 px-4 pt-4 pb-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {section.label}
        </span>
        {section.count !== undefined && (
          <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
            {section.count}
          </span>
        )}

        <span className="flex-1" />

        {collapsible && (
          <button
            type="button"
            onClick={() => setOpen(v => !v)}
            aria-label={open ? `Collapse ${section.label}` : `Expand ${section.label}`}
            aria-expanded={open}
            className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', !open && '-rotate-90')} />
          </button>
        )}

        {section.onAdd && (
          <button
            type="button"
            onClick={section.onAdd}
            aria-label={`Add to ${section.label}`}
            className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="flex flex-col">
          {section.items.length === 0
            ? section.emptyLabel && (
                <p className="px-5 py-1.5 text-sm text-slate-400 dark:text-slate-500">
                  {section.emptyLabel}
                </p>
              )
            : section.items.map(item => <SidebarItem key={item.id} item={item} />)}
        </div>
      )}
    </div>
  )
}

function StripPill({ item }: { item: ModuleNavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          'shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors',
          isActive
            ? 'bg-brand-600 text-white font-semibold'
            : item.danger
              ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700/60'
        )
      }
    >
      <ItemGlyph item={item} />
      <span className="whitespace-nowrap">{item.label}</span>
      {item.badge !== undefined && item.badge > 0 && (
        <span className="text-xs font-semibold">{item.badge}</span>
      )}
    </NavLink>
  )
}

/**
 * Second-level navigation for a module (Tasks, HRMS, …).
 *
 * Renders a 235px rail beside the blue app rail on `lg` and up, and a
 * horizontally scrollable pill strip below that breakpoint. Both come from the
 * same item list, so a module declares its navigation once.
 */
export function ModuleSidebar({ title, icon: Icon, items, sections, className }: ModuleSidebarProps) {
  const [open, setOpen] = useState(true)

  const stripItems = [...items, ...(sections ?? []).flatMap(s => s.items)]

  return (
    <>
      {/* Desktop rail */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 w-[235px]',
          'bg-white border-r border-slate-200 dark:bg-slate-800 dark:border-slate-700',
          'sticky top-0 h-[100dvh] overflow-y-auto',
          className
        )}
      >
        <div className="flex items-center gap-2 px-4 py-3 shrink-0">
          <Icon className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate flex-1">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => setOpen(v => !v)}
            aria-label={open ? 'Collapse navigation' : 'Expand navigation'}
            aria-expanded={open}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <ChevronDown className={cn('w-4 h-4 transition-transform', !open && '-rotate-90')} />
          </button>
        </div>

        {open && (
          <nav className="flex flex-col pb-4">
            {items.map(item => <SidebarItem key={item.id} item={item} />)}
            {sections?.map(section => <SidebarSection key={section.id} section={section} />)}
          </nav>
        )}
      </aside>

      {/* Mobile / tablet strip */}
      <nav
        className={cn(
          'lg:hidden flex items-center gap-1 overflow-x-auto scrollbar-hide px-3 py-2',
          'bg-white border-b border-slate-200 dark:bg-slate-800 dark:border-slate-700'
        )}
        aria-label={`${title} navigation`}
      >
        {stripItems.map(item => <StripPill key={item.id} item={item} />)}
      </nav>
    </>
  )
}
