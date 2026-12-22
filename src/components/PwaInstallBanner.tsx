import { useState } from 'react'
import { Download, X } from 'lucide-react'
import { usePwaInstall } from '../hooks/usePwaInstall'

const DISMISS_KEY = 'pwa-install-dismissed'
const DISMISS_DAYS = 7

function isDismissed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY)
    if (!raw) return false
    return Date.now() < Number(raw)
  } catch {
    return false
  }
}

function dismiss() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 86_400_000))
  } catch { /* noop */ }
}

export function PwaInstallBanner() {
  const { canInstall, promptInstall, isInstalled } = usePwaInstall()
  const [hidden, setHidden] = useState(isDismissed)

  if (!canInstall || isInstalled || hidden) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 flex justify-center animate-in slide-in-from-bottom-4">
      <div className="w-full max-w-md flex items-center gap-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl p-4">
        <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-sm">U</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Install UniklifeOps</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            Full app experience with offline support
          </p>
        </div>
        <button
          onClick={promptInstall}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors"
        >
          <Download className="w-3.5 h-3.5" /> Install
        </button>
        <button
          onClick={() => { dismiss(); setHidden(true) }}
          className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
