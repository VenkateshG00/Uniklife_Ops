import { useMemo, useState } from 'react'
import { ArrowDownAZ, ArrowUpAZ } from 'lucide-react'
import { TaskListView } from '../../components/tasks/TaskListView'
import { TaskDetailPanel } from '../../components/tasks/TaskDetailPanel'
import { useOrgApprovals } from '../../hooks/useApproval'
import { formatCurrency } from '../../lib/utils'

type SortDir = 'asc' | 'desc'

export function TaskApprovalsPage() {
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)
  const { data: raw = [], isLoading } = useOrgApprovals()

  // Budget approvals are shaped into the row contract TaskListView renders.
  const approvals = useMemo(() => (raw as any[]).map(a => ({
    id: a.id,
    title: a.description || a.category || 'Budget approval',
    status: a.status === 'pending' ? 'pending' : 'completed',
    priority: 'high',
    deadline: a.requested_at,
    completed_at: a.resolved_at,
    category: a.category ?? 'budget',
    profiles: a.requester,
    events: a.events,
    notes: a.amount != null ? formatCurrency(a.amount) : undefined,
  })), [raw])

  const sorted = useMemo(() => {
    const copy = [...approvals]
    copy.sort((a, b) => {
      const av = a.deadline ? new Date(a.deadline).getTime() : 0
      const bv = b.deadline ? new Date(b.deadline).getTime() : 0
      return sortDir === 'asc' ? av - bv : bv - av
    })
    return copy
  }, [approvals, sortDir])

  const headerActions = (
    <div className="flex items-center gap-2">
      <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-sm text-slate-600 dark:text-slate-300">
        <span className="text-slate-400">Sort:</span>
        <span className="font-semibold">Due date</span>
      </div>
      <button
        onClick={() => setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))}
        title={sortDir === 'asc' ? 'Oldest first' : 'Newest first'}
        className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
      >
        {sortDir === 'asc' ? <ArrowDownAZ className="w-4 h-4" /> : <ArrowUpAZ className="w-4 h-4" />}
      </button>
    </div>
  )

  return (
    <>
      <main className="p-4 md:p-6 max-w-[1600px] w-full mx-auto">
        <TaskListView
          showHeaderActions
          title="Approvals"
          tasks={sorted}
          isLoading={isLoading}
          showAddTask={false}
          showFollow={false}
          headerActions={headerActions}
          emptyTitle="No approvals waiting"
          emptyDescription="New approval requests will appear here."
          onOpenTask={t => setOpenTaskId(t.id)}
        />
      </main>

      <TaskDetailPanel
        taskId={openTaskId}
        onClose={() => setOpenTaskId(null)}
        onOpenTask={setOpenTaskId}
      />
    </>
  )
}
