import { useState } from 'react'
import { Trash2, RotateCcw, Loader2, AlertTriangle } from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { PageHeaderCard } from '../../components/ui/PageHeaderCard'
import { Modal } from '../../components/ui/Modal'
import {
  useDeletedTasks, useRestoreTask, usePermanentlyDeleteTask,
} from '../../hooks/useTasks'
import { timeAgo } from '../../lib/utils'

export function TaskTrashPage() {
  const { data: tasks = [], isLoading } = useDeletedTasks()
  const restore = useRestoreTask()
  const purge = usePermanentlyDeleteTask()
  const [confirming, setConfirming] = useState<any | null>(null)

  const rows = tasks as any[]

  return (
    <>
      <Header title="Trash" />

      <main className="p-4 md:p-6 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">
        <PageHeaderCard
          title="Trash"
          description="Deleted tasks are kept here so they can be restored. Nothing is removed automatically — permanent deletion is manual."
          icon={Trash2}
        />

        {isLoading && (
          <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading trash…
          </div>
        )}

        {!isLoading && rows.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-12 text-center">
            <Trash2 className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
            <p className="text-base font-bold text-slate-900 dark:text-slate-100">Trash is empty</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Deleted tasks will appear here.
            </p>
          </div>
        )}

        {!isLoading && rows.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="bg-slate-50 dark:bg-slate-700/40">
                  <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="text-left px-5 py-3">Task</th>
                    <th className="text-left px-5 py-3">Event</th>
                    <th className="text-left px-5 py-3">Deleted</th>
                    <th className="text-right px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {rows.map(task => (
                    <tr key={task.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-5 py-3">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate max-w-xs">
                          {task.title}
                        </p>
                        {task.category && (
                          <p className="text-xs text-slate-400 capitalize mt-0.5">{task.category}</p>
                        )}
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-500 dark:text-slate-400">
                        {task.events?.title ?? '—'}
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-500 dark:text-slate-400">
                        {task.deleted_at ? timeAgo(task.deleted_at) : '—'}
                      </td>
                      <td className="px-5 py-3" aria-label="Actions">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => restore.mutate(task.id)}
                            disabled={restore.isPending}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Restore
                          </button>
                          <button
                            onClick={() => setConfirming(task)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete permanently
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
              {rows.length} deleted task{rows.length === 1 ? '' : 's'}
            </div>
          </div>
        )}
      </main>

      <Modal
        open={!!confirming}
        onClose={() => setConfirming(null)}
        title="Delete permanently?"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-red-50 border border-red-100 dark:bg-red-950/30 dark:border-red-900">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-red-800 dark:text-red-300">
              <p className="font-semibold">This cannot be undone.</p>
              <p className="mt-0.5">
                “{confirming?.title}” will be erased from the database, along with its
                comments, checklist and attachments. There is no way to recover it.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => setConfirming(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (confirming) purge.mutate(confirming.id)
                setConfirming(null)
              }}
              disabled={purge.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {purge.isPending
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Deleting…</>
                : <><Trash2 className="w-4 h-4" /> Delete permanently</>}
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}
