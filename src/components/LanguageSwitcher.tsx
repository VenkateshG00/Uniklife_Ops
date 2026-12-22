import { useState, useRef, useEffect } from 'react'
import { Globe } from 'lucide-react'
import { useI18nStore, AVAILABLE_LOCALES } from '../lib/i18n'
import { cn } from '../lib/utils'

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18nStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const current = AVAILABLE_LOCALES.find(l => l.value === locale) ?? AVAILABLE_LOCALES[0]

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="group flex flex-col items-center gap-1 py-1.5 select-none w-full"
        title={current.label}
      >
        <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-transparent group-hover:bg-white/10 transition-colors duration-150">
          <Globe className="w-5 h-5 text-white" aria-hidden="true" />
        </span>
        <span className="text-[10px] leading-none text-brand-100 group-hover:text-white transition-colors duration-150">
          {current.flag}
        </span>
      </button>

      {open && (
        <div className="absolute bottom-full left-full ml-1 mb-0 w-40 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
          {AVAILABLE_LOCALES.map(l => (
            <button
              key={l.value}
              onClick={() => { setLocale(l.value); setOpen(false) }}
              className={cn(
                'w-full flex items-center gap-2.5 px-3 py-2.5 text-sm transition-colors text-left',
                l.value === locale
                  ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50',
              )}
            >
              <span className="text-base leading-none">{l.flag}</span>
              <span>{l.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
