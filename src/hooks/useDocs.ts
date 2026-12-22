import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../stores/authStore'
import { docsService, type DocType } from '../services/docs'
import toast from 'react-hot-toast'

export function useDocuments(docType?: DocType) {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['documents', orgId, docType ?? 'all'],
    queryFn: () => docsService.list(orgId!, docType),
    enabled: !!orgId,
  })
}

export function useDocument(id: string | null) {
  return useQuery({
    queryKey: ['documents', id],
    queryFn: () => docsService.getById(id!),
    enabled: !!id,
  })
}

export function useCreateDocument() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (doc: { title: string; description?: string; content?: string; doc_type: DocType; category?: string }) =>
      docsService.create({ ...doc, organization_id: orgId!, author_id: userId! }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['documents'] })
      toast.success('Document created')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateDocument() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...patch }: { id: string } & Partial<Pick<ReturnType<typeof docsService.getById> extends Promise<infer T> ? T : never, 'title' | 'description' | 'content' | 'doc_type' | 'category' | 'version' | 'is_published'>>) =>
      docsService.update(id, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['documents'] })
      toast.success('Document updated')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteDocument() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => docsService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['documents'] })
      toast.success('Document deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
