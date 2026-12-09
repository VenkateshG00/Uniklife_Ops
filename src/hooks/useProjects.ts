import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  projectService, projectMemberService, projectStepService,
  projectFieldService, projectValidationService, projectTemplateService,
  projectChannelService,
} from '../services/projects'
import { useAuthStore } from '../stores/authStore'
import type {
  Project, ProjectStep, ProjectCustomField,
  ProjectValidation, ProjectStepValidation, ChatChannel,
  ProjectChannelReport, ProjectMemberRole, ChannelReportType,
} from '../types'
import toast from 'react-hot-toast'

// Project configuration changes rarely, so it can sit in cache for a while.
const CONFIG_STALE_TIME = 60_000

const fail = (err: Error) => toast.error(`Failed: ${err.message}`)

/* ─── Projects ────────────────────────────────────────────────────────────── */

export function useProjects(opts?: { includeArchived?: boolean }) {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const includeArchived = opts?.includeArchived ?? false
  return useQuery({
    queryKey: ['projects', orgId, { includeArchived }],
    queryFn: () => projectService.listByOrg(orgId!, { includeArchived }),
    enabled: !!orgId,
    staleTime: 30_000,
  })
}

/** Active projects attached to one event, with card counts already derived. */
export function useEventProjects(eventId: string | null) {
  return useQuery({
    queryKey: ['projects', 'event', eventId],
    queryFn: () => projectService.listByEvent(eventId!),
    enabled: !!eventId,
    staleTime: 30_000,
  })
}

export function useProject(id: string | null) {
  return useQuery({
    queryKey: ['project', id],
    queryFn: () => projectService.get(id!),
    enabled: !!id,
    staleTime: 30_000,
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: async (payload: Partial<Project>) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      // Code is UNIQUE per org, so derive one when the caller has not.
      const code = payload.code?.trim()
        ? payload.code.trim().toUpperCase()
        : await projectService.generateCode(orgId, payload.name ?? 'Project')
      return projectService.create({
        ...payload,
        code,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      toast.success('Project created')
    },
    onError: fail,
  })
}

export function useUpdateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Project> }) =>
      projectService.update(id, payload),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      qc.invalidateQueries({ queryKey: ['project', vars.id] })
      toast.success('Project updated')
    },
    onError: fail,
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => projectService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      toast.success('Project deleted')
    },
    onError: fail,
  })
}

export function useArchiveProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      projectService.setArchived(id, archived),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      qc.invalidateQueries({ queryKey: ['project', vars.id] })
      toast.success(vars.archived ? 'Project archived' : 'Project restored')
    },
    onError: fail,
  })
}

/* ─── Members ─────────────────────────────────────────────────────────────── */

export function useProjectMembers(projectId: string | null) {
  return useQuery({
    queryKey: ['project-members', projectId],
    queryFn: () => projectMemberService.listByProject(projectId!),
    enabled: !!projectId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useAddProjectMember(projectId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: ({ profileId, role }: { profileId: string; role?: ProjectMemberRole }) => {
      if (!orgId) throw new Error('Not authenticated')
      return projectMemberService.add(projectId, orgId, profileId, role ?? 'member')
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-members', projectId] })
      toast.success('Member added')
    },
    onError: fail,
  })
}

export function useUpdateProjectMemberRole(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: ProjectMemberRole }) =>
      projectMemberService.updateRole(id, role),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-members', projectId] })
      toast.success('Role updated')
    },
    onError: fail,
  })
}

export function useRemoveProjectMember(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => projectMemberService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-members', projectId] })
      toast.success('Member removed')
    },
    onError: fail,
  })
}

/* ─── Steps ───────────────────────────────────────────────────────────────── */

export function useProjectSteps(projectId: string | null) {
  return useQuery({
    queryKey: ['project-steps', projectId],
    queryFn: () => projectStepService.listByProject(projectId!),
    enabled: !!projectId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useCreateProjectStep(projectId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: Partial<ProjectStep>) => {
      if (!orgId) throw new Error('Not authenticated')
      return projectStepService.create({
        ...payload,
        project_id: projectId,
        organization_id: orgId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-steps', projectId] })
      toast.success('Step added')
    },
    onError: fail,
  })
}

export function useUpdateProjectStep(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ProjectStep> }) =>
      projectStepService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-steps', projectId] })
      toast.success('Step updated')
    },
    onError: fail,
  })
}

export function useDeleteProjectStep(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => projectStepService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-steps', projectId] })
      toast.success('Step removed')
    },
    onError: fail,
  })
}

export function useReorderProjectSteps(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (orderedIds: string[]) => projectStepService.reorder(orderedIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-steps', projectId] })
      toast.success('Steps reordered')
    },
    onError: fail,
  })
}

/* ─── Step approvers ──────────────────────────────────────────────────────── */

export function useStepApprovers(stepId: string | null) {
  return useQuery({
    queryKey: ['step-approvers', stepId],
    queryFn: () => projectStepService.listApprovers(stepId!),
    enabled: !!stepId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useAddStepApprover(stepId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (approverId: string) => {
      if (!orgId) throw new Error('Not authenticated')
      return projectStepService.addApprover({
        organization_id: orgId,
        step_id: stepId,
        approver_id: approverId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['step-approvers', stepId] })
      toast.success('Approver added')
    },
    onError: fail,
  })
}

export function useRemoveStepApprover(stepId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => projectStepService.removeApprover(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['step-approvers', stepId] })
      toast.success('Approver removed')
    },
    onError: fail,
  })
}

/* ─── Step-level close requirements ───────────────────────────────────────── */

export function useStepValidation(stepId: string | null) {
  return useQuery({
    queryKey: ['step-validation', stepId],
    queryFn: () => projectStepService.getValidation(stepId!),
    enabled: !!stepId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useUpsertStepValidation(stepId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: Partial<ProjectStepValidation>) => {
      if (!orgId) throw new Error('Not authenticated')
      return projectStepService.upsertValidation(stepId, orgId, payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['step-validation', stepId] })
      toast.success('Close requirements saved')
    },
    onError: fail,
  })
}

/* ─── Custom fields ───────────────────────────────────────────────────────── */

export function useProjectFields(projectId: string | null) {
  return useQuery({
    queryKey: ['project-fields', projectId],
    queryFn: () => projectFieldService.listByProject(projectId!),
    enabled: !!projectId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useCreateProjectField(projectId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: Partial<ProjectCustomField>) => {
      if (!orgId) throw new Error('Not authenticated')
      return projectFieldService.create({
        ...payload,
        project_id: projectId,
        organization_id: orgId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-fields', projectId] })
      toast.success('Field added')
    },
    onError: fail,
  })
}

export function useUpdateProjectField(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ProjectCustomField> }) =>
      projectFieldService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-fields', projectId] })
      toast.success('Field updated')
    },
    onError: fail,
  })
}

export function useDeleteProjectField(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => projectFieldService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-fields', projectId] })
      toast.success('Field deleted')
    },
    onError: fail,
  })
}

/* ─── Project-level close requirements ────────────────────────────────────── */

export function useProjectValidation(projectId: string | null) {
  return useQuery({
    queryKey: ['project-validation', projectId],
    queryFn: () => projectValidationService.get(projectId!),
    enabled: !!projectId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useUpsertProjectValidation(projectId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (payload: Partial<ProjectValidation>) => {
      if (!orgId) throw new Error('Not authenticated')
      return projectValidationService.upsert(projectId, orgId, payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-validation', projectId] })
      toast.success('Close requirements saved')
    },
    onError: fail,
  })
}

/* ─── Templates ───────────────────────────────────────────────────────────── */

export function useProjectTemplates() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['project-templates', orgId],
    queryFn: () => projectTemplateService.list(orgId!),
    enabled: !!orgId,
    staleTime: CONFIG_STALE_TIME,
  })
}

/* ─── Chat channels and connections ───────────────────────────────────────── */

export function useChatChannels() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['chat-channels', orgId],
    queryFn: () => projectChannelService.listChannels(orgId!),
    enabled: !!orgId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useCreateChatChannel() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Partial<ChatChannel>) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return projectChannelService.createChannel({
        ...payload,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chat-channels', orgId] })
      toast.success('Channel created')
    },
    onError: fail,
  })
}

export function useLinkProjectChannel(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (channelId: string) => projectChannelService.linkToProject(projectId, channelId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', projectId] })
      qc.invalidateQueries({ queryKey: ['projects'] })
      toast.success('Channel linked')
    },
    onError: fail,
  })
}

export function useUnlinkProjectChannel(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => projectChannelService.unlink(projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', projectId] })
      qc.invalidateQueries({ queryKey: ['projects'] })
      toast.success('Channel unlinked')
    },
    onError: fail,
  })
}

export function useProjectChannelReports(projectId: string | null) {
  return useQuery({
    queryKey: ['project-channel-reports', projectId],
    queryFn: () => projectChannelService.listReports(projectId!),
    enabled: !!projectId,
    staleTime: CONFIG_STALE_TIME,
  })
}

export function useUpsertChannelReport(projectId: string) {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (
      { reportType, payload }: { reportType: ChannelReportType; payload: Partial<ProjectChannelReport> },
    ) => {
      if (!orgId) throw new Error('Not authenticated')
      return projectChannelService.upsertReport(projectId, orgId, reportType, payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project-channel-reports', projectId] })
      toast.success('Report saved')
    },
    onError: fail,
  })
}
