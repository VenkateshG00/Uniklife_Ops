import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { repeatedTaskService, type RepeatedTaskFilters } from '../services/taskRecurrence'
import { useAuthStore } from '../stores/authStore'
import type { RepeatedTaskTemplate } from '../types'
import toast from 'react-hot-toast'

export function useRepeatedTemplates(opts: RepeatedTaskFilters = {}) {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['repeated-templates', orgId, opts],
    queryFn: () => repeatedTaskService.listByOrg(orgId!, opts),
    enabled: !!orgId,
    staleTime: 60_000,
  })
}

export function useRepeatedTemplate(id: string) {
  return useQuery({
    queryKey: ['repeated-template', id],
    queryFn: () => repeatedTaskService.get(id),
    enabled: !!id,
  })
}

export function useCreateRepeatedTemplate() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (payload: Partial<RepeatedTaskTemplate>) => {
      if (!orgId || !userId) throw new Error('Not authenticated')
      return repeatedTaskService.create({
        ...payload,
        organization_id: orgId,
        created_by: userId,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['repeated-templates'] })
      toast.success('Repeated task created')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useUpdateRepeatedTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<RepeatedTaskTemplate> }) =>
      repeatedTaskService.update(id, payload),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: ['repeated-templates'] })
      qc.invalidateQueries({ queryKey: ['repeated-template', id] })
      toast.success('Repeated task updated')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useDeleteRepeatedTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repeatedTaskService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['repeated-templates'] })
      toast.success('Repeated task deleted')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useArchiveRepeatedTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      repeatedTaskService.setArchived(id, archived),
    onSuccess: (_data, { id, archived }) => {
      qc.invalidateQueries({ queryKey: ['repeated-templates'] })
      qc.invalidateQueries({ queryKey: ['repeated-template', id] })
      toast.success(archived ? 'Schedule paused' : 'Schedule resumed')
    },
    onError: (err: Error) => toast.error(`Failed: ${err.message}`),
  })
}

export function useRepeatedRuns(templateId: string) {
  return useQuery({
    queryKey: ['repeated-runs', templateId],
    queryFn: () => repeatedTaskService.listRuns(templateId),
    enabled: !!templateId,
  })
}
