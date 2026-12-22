import { useState, useRef, useEffect, useCallback } from 'react'
import { Download, FileSpreadsheet, Printer, ChevronDown } from 'lucide-react'
import { exportToCsv, exportToPdf, formatDataForExport, type ExportColumn } from '../lib/export'
import { cn } from '../lib/utils'

interface ExportButtonProps {
  /** Raw data rows */
  data: unknown[]
  /** Column definitions for the export */
  columns: ExportColumn[]
  /** Base filename without extension */
  filename: string
  /** Optional ref to the element to print (defaults to document.body) */
  printRef?: React.RefObject<HTMLElement | null>
  /** Additional CSS classes */
  className?: string
}

export function ExportButton({ data, columns, filename, printRef, className }: ExportButtonProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const handleCsv = useCallback(() => {
    const formatted = formatDataForExport(data, columns)
    exportToCsv(formatted, filename)
    setOpen(false)
  }, [data, columns, filename])

  const handlePdf = useCallback(() => {
    const el = printRef?.current ?? document.querySelector('main') ?? document.body
    exportToPdf(el as HTMLElement, `${filename}.pdf`)
    setOpen(false)
  }, [filename, printRef])

  if (data.length === 0) return null

  return (
    <div ref={ref} className={cn('relative inline-block', className)}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
      >
        <Download className="w-4 h-4" />
        Export
        <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute right-0 mt-1 w-44 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg z-50 overflow-hidden">
          <button
            onClick={handleCsv}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Export CSV
          </button>
          <button
            onClick={handlePdf}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <Printer className="w-4 h-4 text-blue-600" />
            Print / PDF
          </button>
        </div>
      )}
    </div>
  )
}
