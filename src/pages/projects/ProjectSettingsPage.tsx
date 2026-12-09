import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { PillTabs } from './settings/shared'
import { PeopleTab } from './settings/PeopleTab'
import { StepsPanel } from './settings/StepsPanel'
import { ValidationPanel } from './settings/ValidationPanel'
import { ProjectFieldsPanel } from './settings/ProjectFieldsPanel'
import { ConnectionsTab } from './settings/ConnectionsTab'
import { GeneralTab } from './settings/GeneralTab'

type SettingsTab = 'people' | 'workflow' | 'connections' | 'general'
type WorkflowTab = 'steps' | 'validation' | 'fields'

export function ProjectSettingsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const [tab, setTab] = useState<SettingsTab>('people')
  const [workflowTab, setWorkflowTab] = useState<WorkflowTab>('steps')

  if (!projectId) {
    return (
      <main className="p-4 md:p-6">
        <p className="text-sm text-slate-500 dark:text-slate-400">No project selected.</p>
      </main>
    )
  }

  return (
    <main className="p-4 md:p-6 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">
      <PillTabs<SettingsTab>
        tabs={[
          { value: 'people',      label: 'People' },
          { value: 'workflow',    label: 'Workflow' },
          { value: 'connections', label: 'Connections' },
          { value: 'general',     label: 'General' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'people' && <PeopleTab projectId={projectId} />}

      {tab === 'workflow' && (
        <div className="flex flex-col gap-5">
          <PillTabs<WorkflowTab>
            size="sm"
            tabs={[
              { value: 'steps',      label: 'Steps' },
              { value: 'validation', label: 'Validation' },
              { value: 'fields',     label: 'Custom fields' },
            ]}
            value={workflowTab}
            onChange={setWorkflowTab}
          />
          {workflowTab === 'steps' && <StepsPanel projectId={projectId} />}
          {workflowTab === 'validation' && <ValidationPanel projectId={projectId} />}
          {workflowTab === 'fields' && <ProjectFieldsPanel projectId={projectId} />}
        </div>
      )}

      {tab === 'connections' && <ConnectionsTab projectId={projectId} />}
      {tab === 'general' && <GeneralTab projectId={projectId} />}
    </main>
  )
}
