import { useQuery } from '@tanstack/react-query'
import { projectActivityService } from '../services/projectActivity'

/**
 * Derived project timeline. See `projectActivityService` for what it can and
 * cannot see — notably, edits and deletions leave no trace.
 */
export function useProjectActivity(projectId: string | null, limit = 100) {
  return useQuery({
    queryKey: ['project-activity', projectId, limit],
    queryFn: () => projectActivityService.listByProject(projectId!, limit),
    enabled: !!projectId,
    staleTime: 30_000,
  })
}
