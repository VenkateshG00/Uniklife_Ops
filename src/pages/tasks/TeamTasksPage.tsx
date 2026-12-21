import { useMemo, useState } from 'react'
import { Users, UserCheck, Inbox } from 'lucide-react'
import { TaskListView, type TaskListTab } from '../../components/tasks/TaskListView'
import { TaskDetailPanel } from '../../components/tasks/TaskDetailPanel'
import { useTasksByOrg } from '../../hooks/useTasks'
type TeamTab = 'all' | 'assigned' | 'unassigned'

const OPEN_STATUSES = ['pending', 'in_progress', 'blocked']

export function TeamTasksPage() {
  const { data: tasks = [], isLoading } = useTasksByOrg()
  const [tab, setTab] = useState<TeamTab>('all')
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)

  const all = tasks as any[]
  const assigned = useMemo(() => all.filter(t => !!t.assigned_to_id), [all])
  const unassigned = useMemo(() => all.filter(t => !t.assigned_to_id), [all])

  const openCount = (list: any[]) => list.filter(t => OPEN_STATUSES.includes(t.status)).length

  const tabs: TaskListTab[] = [
    { id: 'all', label: 'All Tasks', icon: Users, count: openCount(all) },
    { id: 'assigned', label: 'Assigned', icon: UserCheck, count: openCount(assigned) },
    { id: 'unassigned', label: 'Unassigned', icon: Inbox, count: openCount(unassigned) },
  ]

  const visible =
    tab === 'assigned' ? assigned
    : tab === 'unassigned' ? unassigned
    : all

  const empty = tab === 'unassigned'
    ? { title: 'All tasks have owners', description: 'Tasks without an assignee will appear here.' }
    : tab === 'assigned'
      ? { title: 'No assigned tasks', description: 'Tasks with an assignee will show up here.' }
      : { title: 'No team tasks yet', description: 'Tasks across every operation will appear here.' }

  return (
    <>
      <main className="p-4 md:p-6 max-w-[1600px] w-full mx-auto">
        <TaskListView
          showHeaderActions
          title="Team Tasks"
          tasks={visible}
          isLoading={isLoading}
          tabs={tabs}
          activeTab={tab}
          onTabChange={id => setTab(id as TeamTab)}
          showAddTask
          emptyTitle={empty.title}
          emptyDescription={empty.description}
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
