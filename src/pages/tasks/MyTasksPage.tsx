import { useMemo, useState } from 'react'
import { UserCheck, Send, Eye } from 'lucide-react'
import { TaskListView, type TaskListTab } from '../../components/tasks/TaskListView'
import { TaskDetailPanel } from '../../components/tasks/TaskDetailPanel'
import { useTasksByOrg } from '../../hooks/useTasks'
import { useMyFollowedTasks } from '../../hooks/useTaskContent'
import { useAuthStore } from '../../stores/authStore'

type MyTasksTab = 'assigned-to-me' | 'assigned-by-me' | 'following'

const OPEN_STATUSES = ['pending', 'in_progress', 'blocked']

export function MyTasksPage() {
  const userId = useAuthStore(s => s.user?.id)
  const { data: tasks = [], isLoading } = useTasksByOrg()
  const { data: following = [], isLoading: followingLoading } = useMyFollowedTasks()
  const [tab, setTab] = useState<MyTasksTab>('assigned-to-me')
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)

  const { assignedToMe, assignedByMe } = useMemo(() => {
    const all = tasks as any[]
    return {
      assignedToMe: all.filter(t => t.assigned_to_id === userId),
      assignedByMe: all.filter(t => t.created_by === userId),
    }
  }, [tasks, userId])

  const openCount = (list: any[]) => list.filter(t => OPEN_STATUSES.includes(t.status)).length

  const tabs: TaskListTab[] = [
    { id: 'assigned-to-me', label: 'Assigned to me', icon: UserCheck, count: openCount(assignedToMe) },
    { id: 'assigned-by-me', label: 'Assigned by me', icon: Send, count: openCount(assignedByMe) },
    { id: 'following', label: 'Following', icon: Eye, count: openCount(following as any[]) },
  ]

  const visible =
    tab === 'assigned-to-me' ? assignedToMe
    : tab === 'assigned-by-me' ? assignedByMe
    : (following as any[])

  const empty = tab === 'following'
    ? { title: 'Not following anything', description: 'Follow a task to see it here.' }
    : tab === 'assigned-by-me'
      ? { title: 'You have not assigned any work', description: 'Tasks you create for others will appear here.' }
      : { title: 'Nothing assigned to you', description: 'Work assigned to you will appear here.' }

  return (
    <>      <main className="p-4 md:p-6 max-w-[1600px] w-full mx-auto">
        <TaskListView
          showHeaderActions
          title="My Tasks"
          tasks={visible}
          isLoading={tab === 'following' ? followingLoading : isLoading}
          tabs={tabs}
          activeTab={tab}
          onTabChange={id => setTab(id as MyTasksTab)}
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
