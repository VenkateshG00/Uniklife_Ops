import { useQuery, useMutation } from '@tanstack/react-query'
import { publicRecruitmentService } from '../services/hrms'

/**
 * No `useAuthStore` org-scoping here, deliberately — these back the public
 * careers page/apply form, which has no signed-in user and no
 * organization context beyond what's in the URL (an org slug, an opening
 * id). Keeping this file separate from useHrms.ts keeps that boundary
 * obvious at a glance rather than mixed into the authenticated-admin hooks.
 */

export function usePublicOrganization(slug: string | undefined) {
  return useQuery({
    queryKey: ['public-organization', slug],
    queryFn: () => publicRecruitmentService.getOrganizationBySlug(slug!),
    enabled: !!slug,
  })
}

export function usePublicOpenOpenings(organizationId: string | undefined) {
  return useQuery({
    queryKey: ['public-open-openings', organizationId],
    queryFn: () => publicRecruitmentService.listOpenOpenings(organizationId!),
    enabled: !!organizationId,
  })
}

export function usePublicOpenOpening(id: string | undefined) {
  return useQuery({
    queryKey: ['public-open-opening', id],
    queryFn: () => publicRecruitmentService.getOpenOpening(id!),
    enabled: !!id,
  })
}

export function useSubmitApplication() {
  return useMutation({
    mutationFn: async (payload: {
      organization_id: string
      opening_id: string
      full_name: string
      email?: string
      phone?: string
      resumeFile?: File
    }) => {
      const { resumeFile, ...rest } = payload
      const resume_url = resumeFile
        ? await publicRecruitmentService.uploadResume(payload.opening_id, resumeFile)
        : undefined
      return publicRecruitmentService.submitApplication({ ...rest, resume_url })
    },
  })
}
