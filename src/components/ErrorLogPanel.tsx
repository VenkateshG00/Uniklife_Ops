import { useState, useEffect, useCallback } from 'react'
import { X, Bug, Trash2, ChevronDown, ChevronUp, AlertTriangle, AlertCircle, Info } from 'lucide-react'
import { getErrorLog, clearErrors, getSessionId, type ErrorEntry, type ErrorSeverity } from '../lib/errorTracking'
import { cn } from '../lib/utils'

const SEVERITY_STYLE: Record<ErrorSeverity, { bg: string; text: string; icon: typeof AlertCircle }> = {
  critical: { bg: 'bg-red-100 dark:bg-red-950/50', text: 'text-red-700 dark:text-red-300', icon: AlertTriangle },
  error:    { bg: 'bg-red-50 dark:bg-red-950/30', text: 'text-red-600 dark:text-red-400', icon: AlertCircle },
  warning:  { bg: 'bg-amber-50 dark:bg-amber-950/30', text: 'text-amber-600 dark:text-amber-400', icon: AlertTriangle },
  info:     { bg: 'bg-blue-50 dark:bg-blue-950/30', text: 'text-blue-600 dark:text-blue-400', icon: Info },
}

function ErrorRow({ entry }: { entry: ErrorEntry }) {
  const [expanded, setExpanded] = useState(false)
  const style = SEVERITY_STYLE[entry.severity] ?? SEVERITY_STYLE.error
  const Icon = style.icon

  return (
    <div className={cn('border-b border-slate-100 dark:border-slate-700 last:border-0', style.bg)}>
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-start gap-2 px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
      >
        <Icon className={cn('w-3.5 h-3.5 mt-0.5 shrink-0', style.text)} />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{entry.message}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            {new Date(entry.timestamp).toLocaleTimeString()}
            {entry.context?.module && <span className="ml-1.5">[{entry.context.module}]</span>}
            {entry.context?.action && <span className="ml-1">: {entry.context.action}</span>}
          </p>
        </div>
        <span className={cn('text-[10px] font-bold uppercase px-1.5 py-0.5 rounded', style.text)}>{entry.severity}</span>
        {expanded ? <ChevronUp className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" /> : <ChevronDown className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />}
      </button>
      {expanded && entry.stack && (
        <pre className="px-3 pb-2 text-[10px] leading-tight text-slate-500 dark:text-slate-400 overflow-x-auto max-h-32 whitespace-pre-wrap font-mono">
          {entry.stack}
        </pre>
      )}
    </div>
  )
}

/**
 * Collapsible debug panel shown only in development.
 * Toggle with Ctrl+Shift+E.
 */
export function ErrorLogPanel() {
  const [visible, setVisible] = useState(false)
  const [entries, setEntries] = useState<ErrorEntry[]>([])

  const refresh = useCallback(() => {
    setEntries(getErrorLog().slice().reverse())
  }, [])

  // Toggle shortcut: Ctrl+Shift+E
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'E') {
        e.preventDefault()
        setVisible((v) => {
          if (!v) refresh()
          return !v
        })
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [refresh])

  // Auto-refresh while visible
  useEffect(() => {
    if (!visible) return
    const id = setInterval(refresh, 2000)
    return () => clearInterval(id)
  }, [visible, refresh])

  // Only render in development
  if (!import.meta.env.DEV) return null
  if (!visible) return null

  return (
    <div className="fixed bottom-0 right-0 w-full sm:w-[420px] max-h-[50vh] z-[9999] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-t-2xl shadow-2xl">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-t-2xl">
        <Bug className="w-4 h-4 text-red-500" />
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex-1">
          Error Log ({entries.length})
        </span>
        <span className="text-[10px] text-slate-400 font-mono" title="Session ID">
          {getSessionId().slice(0, 8)}
        </span>
        <button
          onClick={() => { clearErrors(); refresh() }}
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-red-500 transition-colors"
          title="Clear errors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setVisible(false)}
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          title="Close (Ctrl+Shift+E)"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* List */}
      <div className="overflow-y-auto flex-1">
        {entries.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">No errors recorded this session</p>
        ) : (
          entries.map((entry) => <ErrorRow key={entry.id} entry={entry} />)
        )}
      </div>
    </div>
  )
}
