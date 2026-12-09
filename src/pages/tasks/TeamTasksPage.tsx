import { useState } from 'react'
import { TaskListView } from '../../components/tasks/TaskListView'
import { TaskDetailPanel } from '../../components/tasks/TaskDetailPanel'
import { useTasksByOrg } from '../../hooks/useTasks'

export function TeamTasksPage() {
  const { data: tasks = [], isLoading } = useTasksByOrg()
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)

  return (
    <>      <main className="p-4 md:p-6 max-w-[1600px] w-full mx-auto">
        <TaskListView
          showHeaderActions
          title="Team Tasks"
          tasks={tasks as any[]}
          isLoading={isLoading}
          showAddTask
          emptyTitle="No team tasks yet"
          emptyDescription="Tasks across every operation will appear here."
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
