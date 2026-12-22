import { useMemo, useRef, useState, useEffect } from 'react'
import { Upload, ChevronDown, Database, Download, FileSpreadsheet, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

import { Header } from '../../components/layout/Header'
import { PageHeaderCard } from '../../components/ui/PageHeaderCard'
import { useTasksByOrg } from '../../hooks/useTasks'
import { useTaskIoLogs, useLogTaskIo } from '../../hooks/useTaskIoLogs'
import { exportToExcel } from '../../lib/exportExcel'
import { importTasksFromFile } from '../../lib/importTasks'
import { useAuthStore } from '../../stores/authStore'
import { formatDateTime, cn } from '../../lib/utils'
import type { TaskIoLog, TaskIoStatus } from '../../types'

/** Row shape returned by the list query, with the performer the service attaches. */
type IoLogRow = TaskIoLog & { performer?: { full_name: string } | null }

type Tab = 'exported' | 'imported'

const PAGE_SIZES = [10, 25, 50]

const STATUS_STYLES: Record<TaskIoStatus, string> = {
  completed:  'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  queued:     'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  processing: 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300',
  failed:     'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
}

export function TaskImportExportPage() {
  // "Export all tasks" must mean all of them — sub-tasks included, even though
  // the task lists nest them out of sight.
  const { data: tasks = [] } = useTasksByOrg({ includeSubtasks: true })
  const { data: exportLogs = [], isLoading: loadingExports } = useTaskIoLogs('export')
  const { data: importLogs = [], isLoading: loadingImports } = useTaskIoLogs('import')
  const logIo = useLogTaskIo()
  const fileRef = useRef<HTMLInputElement>(null)
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)

  const [tab, setTab] = useState<Tab>('exported')
  const [menuOpen, setMenuOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  // The menu had no keyboard dismissal — its backdrop is a mouse affordance
  // only, so without this a keyboard user can open it but not close it.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [goTo, setGoTo] = useState('')

  const rows = (tab === 'exported' ? exportLogs : importLogs) as IoLogRow[]
  const isLoading = tab === 'exported' ? loadingExports : loadingImports

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageRows = useMemo(
    () => rows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [rows, safePage, pageSize],
  )

  async function handleExportAll() {
    setMenuOpen(false)
    if (!tasks.length) {
      toast.error('No tasks to export')
      return
    }
    setBusy(true)
    try {
      const rowsOut = (tasks as any[]).map(t => ({
        Title: t.title,
        Status: t.status,
        Priority: t.priority,
        Assignee: t.profiles?.full_name ?? 'Unassigned',
        Deadline: t.deadline ? formatDateTime(t.deadline) : '',
        Event: t.events?.title ?? '',
      }))
      const fileName = `tasks-export-${new Date().toISOString().slice(0, 10)}.xlsx`
      await exportToExcel(rowsOut, fileName.replace(/\.xlsx$/, ''), 'Tasks')

      logIo.mutate({
        direction: 'export',
        file_name: fileName,
        row_count: rowsOut.length,
        status: 'completed',
      })

      setTab('exported')
      setPage(1)
      toast.success(`Exported ${rowsOut.length} tasks`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Export failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleDownloadTemplate() {
    setMenuOpen(false)
    setBusy(true)
    try {
      await exportToExcel(
        [{ Title: '', Status: 'pending', Priority: 'medium', Assignee: '', Deadline: '', Event: '' }],
        'task-import-template',
        'Template',
      )
      logIo.mutate({
        direction: 'export',
        file_name: 'task-import-template.xlsx',
        row_count: 0,
        status: 'completed',
        info: 'template',
      })
      setTab('exported')
      setPage(1)
      toast.success('Template downloaded')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Download failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !orgId || !userId) return
    e.target.value = ''
    setBusy(true)

    logIo.mutate({
      direction: 'import',
      file_name: file.name,
      status: 'processing',
      info: 'parsing file…',
    })

    try {
      const result = await importTasksFromFile(file, orgId, userId)

      logIo.mutate({
        direction: 'import',
        file_name: file.name,
        row_count: result.created,
        status: result.errors.length > 0 && result.created === 0 ? 'failed' : 'completed',
        info: `${result.created} created, ${result.skipped} skipped` +
          (result.errors.length > 0 ? ` — ${result.errors.length} errors` : ''),
      })

      setTab('imported')
      setPage(1)

      if (result.created > 0) {
        toast.success(`Imported ${result.created} of ${result.total} tasks`)
      }
      if (result.errors.length > 0) {
        toast.error(`${result.errors.length} rows had errors`)
      }
    } catch (err) {
      logIo.mutate({
        direction: 'import',
        file_name: file.name,
        status: 'failed',
        info: (err as Error).message,
      })
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const headers = tab === 'exported'
    ? ['Exported at', 'Exported by', 'Info', 'Actions']
    : ['Imported at', 'Imported by', 'Info', 'Actions']

  const importAction = (
    <div className="relative flex items-stretch">
      <button
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-l-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 transition-colors dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Import Task
      </button>
      <button
        onClick={() => setMenuOpen(v => !v)}
        aria-label="More data options"
        className="px-2 rounded-r-lg border border-l-0 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <ChevronDown className="w-4 h-4" />
      </button>
      {menuOpen && (
        <>
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- click-outside backdrop; keyboard users dismiss with Escape (above). A focusable overlay would be a meaningless tab stop. */}
          <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 w-56 bg-white rounded-xl border border-slate-200 shadow-lg py-1 dark:bg-slate-800 dark:border-slate-700">
            <button
              onClick={handleExportAll}
              className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="w-3.5 h-3.5" /> Export all tasks
            </button>
            <button
              onClick={handleDownloadTemplate}
              className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Download template
            </button>
          </div>
        </>
      )}
    </div>
  )

  return (
    <>
      <Header title="Import/Export Log" />

      <main className="p-4 md:p-6 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">

        <input
          ref={fileRef} type="file" accept=".xlsx,.xls,.csv"
          onChange={handleFilePicked} className="hidden"
        />

        <PageHeaderCard
          title="Data Management"
          description="Manage data imports, exports, and critical system administrative actions."
          icon={Database}
          onTour={() => {}}
          actions={importAction}
        />

        {/* Tabs */}
        <div className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-700">
          {([['exported', 'Exported Tasks Logs'], ['imported', 'Imported Tasks Logs']] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => { setTab(key); setPage(1) }}
              className={cn(
                'pb-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors',
                tab === key
                  ? 'border-brand-600 text-brand-600 dark:text-brand-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <p className="text-sm text-red-600 dark:text-red-400">
          Note : Logs older than 30 days are automatically deleted.
        </p>

        <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-slate-50 dark:bg-slate-700/40">
                <tr>
                  {headers.map((h, i) => (
                    <th
                      key={h}
                      className={cn(
                        'px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400',
                        i === headers.length - 1 ? 'text-right' : 'text-left',
                      )}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {isLoading ? (
                  <tr>
                    <td colSpan={headers.length} className="px-4 py-12 text-center text-sm text-slate-400 dark:text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> Loading logs…
                      </span>
                    </td>
                  </tr>
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={headers.length} className="px-4 py-12 text-center text-sm text-slate-400 dark:text-slate-500">
                      No logs yet.
                    </td>
                  </tr>
                ) : (
                  pageRows.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                      <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {formatDateTime(r.created_at)}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {r.performer?.full_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={cn(
                              'text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full',
                              STATUS_STYLES[r.status],
                            )}
                          >
                            {r.status}
                          </span>
                          {r.file_name && (
                            <span className="text-slate-700 dark:text-slate-200 truncate max-w-[220px]">
                              {r.file_name}
                            </span>
                          )}
                          {r.row_count != null && <span>· {r.row_count} rows</span>}
                          {r.info && <span>· {r.info}</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {/* The file itself is not stored, so there is nothing to re-download. */}
                        <span className="text-xs text-slate-300 dark:text-slate-600">—</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="border-t border-slate-100 dark:border-slate-700 px-4 py-3 flex items-center justify-center gap-3 flex-wrap">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="px-3 py-1.5 text-sm font-semibold text-slate-600 disabled:opacity-40 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              &lt; Prev
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={cn(
                  'w-8 h-8 rounded-full text-sm font-semibold transition-colors',
                  p === safePage
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700',
                )}
              >
                {p}
              </button>
            ))}

            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="px-3 py-1.5 text-sm font-semibold text-slate-600 disabled:opacity-40 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              Next &gt;
            </button>

            <span className="h-5 w-px bg-slate-200 dark:bg-slate-600" />

            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              Show:
              <select
                value={pageSize}
                onChange={e => { setPageSize(Number(e.target.value)); setPage(1) }}
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-sm dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200"
              >
                {PAGE_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>

            <span className="h-5 w-px bg-slate-200 dark:bg-slate-600" />

            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              Go To:
              <input
                type="number" min={1} max={totalPages} value={goTo}
                onChange={e => setGoTo(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && goTo) {
                    setPage(Math.min(totalPages, Math.max(1, Number(goTo))))
                    setGoTo('')
                  }
                }}
                placeholder="#"
                className="w-16 px-2 py-1 rounded-lg border border-slate-200 bg-white text-sm dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200"
              />
              <button
                onClick={() => { if (goTo) { setPage(Math.min(totalPages, Math.max(1, Number(goTo)))); setGoTo('') } }}
                className="px-3 py-1 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Go
              </button>
            </label>
          </div>
        </div>
      </main>
    </>
  )
}
