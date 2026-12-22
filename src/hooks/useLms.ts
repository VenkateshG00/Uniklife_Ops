import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../stores/authStore'
import { coursesService, enrollmentsService, certificationsService } from '../services/lms'
import toast from 'react-hot-toast'

export function useCourses() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useQuery({
    queryKey: ['courses', orgId],
    queryFn: () => coursesService.list(orgId!),
    enabled: !!orgId,
  })
}

export function useMyEnrollments() {
  const userId = useAuthStore(s => s.user?.id)
  return useQuery({
    queryKey: ['enrollments', userId],
    queryFn: () => enrollmentsService.listMine(userId!),
    enabled: !!userId,
  })
}

export function useMyCertifications() {
  const userId = useAuthStore(s => s.user?.id)
  return useQuery({
    queryKey: ['certifications', userId],
    queryFn: () => certificationsService.listMine(userId!),
    enabled: !!userId,
  })
}

export function useEnrollInCourse() {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  const orgId = useAuthStore(s => s.profile?.organization_id)
  return useMutation({
    mutationFn: (courseId: string) =>
      enrollmentsService.enroll({ course_id: courseId, user_id: userId!, organization_id: orgId! }),
    onSuccess: () => {
      toast.success('Enrolled successfully')
      qc.invalidateQueries({ queryKey: ['enrollments'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateProgress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, progress }: { id: string; progress: number }) =>
      enrollmentsService.updateProgress(id, progress),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['enrollments'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useCreateCourse() {
  const qc = useQueryClient()
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  return useMutation({
    mutationFn: (course: { title: string; description?: string; category?: string; duration_hours?: number; is_mandatory?: boolean }) =>
      coursesService.create({ ...course, organization_id: orgId!, created_by: userId! }),
    onSuccess: () => {
      toast.success('Course created')
      qc.invalidateQueries({ queryKey: ['courses'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
