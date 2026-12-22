import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../stores/authStore'
import { supportTicketsService } from '../services/support'
import toast from 'react-hot-toast'

export function useTickets() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['support-tickets', orgId],
    queryFn: () => supportTicketsService.listByOrg(orgId!),
    enabled: !!orgId,
  })
}

export function useCreateTicket() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)

  return useMutation({
    mutationFn: (input: { subject: string; description?: string; priority?: string; category?: string }) =>
      supportTicketsService.create({
        organization_id: orgId!,
        created_by: userId!,
        ...input,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['support-tickets'] })
      toast.success('Ticket created')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateTicket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...patch }: { id: string } & Record<string, unknown>) =>
      supportTicketsService.update(id, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['support-tickets'] })
      toast.success('Ticket updated')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useResolveTicket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => supportTicketsService.resolve(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['support-tickets'] })
      toast.success('Ticket resolved')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
