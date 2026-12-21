import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../stores/authStore'
import {
  runsheetService, sponsorService, riskService,
  eventDocumentsService, vendorContractsService,
  surveyService, staffAssignmentService,
} from '../services/eventFeatures'
import type {
  EventRunsheetItem, EventSponsor, SponsorDeliverable,
  EventRisk, EventDocument, VendorContract,
  EventSurvey, EventSurveyResponse, EventStaffAssignment,
} from '../types'

function useOrgId() {
  return useAuthStore((s) => s.profile?.organization_id ?? '')
}
function useUserId() {
  return useAuthStore((s) => s.profile?.id ?? '')
}

// ─── Runsheet ───────────────────────────────────────────────────────────────

export function useRunsheet(eventId: string) {
  return useQuery({
    queryKey: ['runsheet', eventId],
    queryFn: () => runsheetService.list(eventId),
    enabled: !!eventId,
  })
}

export function useCreateRunsheetItem(eventId: string) {
  const qc = useQueryClient()
  const orgId = useOrgId()
  const userId = useUserId()
  return useMutation({
    mutationFn: (payload: Partial<EventRunsheetItem>) =>
      runsheetService.create({ ...payload, event_id: eventId, organization_id: orgId, created_by: userId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['runsheet', eventId] }),
  })
}

export function useUpdateRunsheetItem(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<EventRunsheetItem> & { id: string }) =>
      runsheetService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['runsheet', eventId] }),
  })
}

export function useDeleteRunsheetItem(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => runsheetService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['runsheet', eventId] }),
  })
}

// ─── Sponsors ───────────────────────────────────────────────────────────────

export function useSponsors(eventId: string) {
  return useQuery({
    queryKey: ['sponsors', eventId],
    queryFn: () => sponsorService.list(eventId),
    enabled: !!eventId,
  })
}

export function useCreateSponsor(eventId: string) {
  const qc = useQueryClient()
  const orgId = useOrgId()
  const userId = useUserId()
  return useMutation({
    mutationFn: (payload: Partial<EventSponsor>) =>
      sponsorService.create({ ...payload, event_id: eventId, organization_id: orgId, created_by: userId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sponsors', eventId] }),
  })
}

export function useUpdateSponsor(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<EventSponsor> & { id: string }) =>
      sponsorService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sponsors', eventId] }),
  })
}

export function useDeleteSponsor(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => sponsorService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sponsors', eventId] }),
  })
}

export function useSponsorDeliverables(sponsorId: string) {
  return useQuery({
    queryKey: ['sponsor-deliverables', sponsorId],
    queryFn: () => sponsorService.listDeliverables(sponsorId),
    enabled: !!sponsorId,
  })
}

export function useCreateDeliverable(sponsorId: string) {
  const qc = useQueryClient()
  const orgId = useOrgId()
  return useMutation({
    mutationFn: (payload: Partial<SponsorDeliverable>) =>
      sponsorService.createDeliverable({ ...payload, sponsor_id: sponsorId, organization_id: orgId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sponsor-deliverables', sponsorId] }),
  })
}

export function useUpdateDeliverable(sponsorId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<SponsorDeliverable> & { id: string }) =>
      sponsorService.updateDeliverable(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sponsor-deliverables', sponsorId] }),
  })
}

// ─── Risk Register ──────────────────────────────────────────────────────────

export function useRisks(eventId: string) {
  return useQuery({
    queryKey: ['risks', eventId],
    queryFn: () => riskService.list(eventId),
    enabled: !!eventId,
  })
}

export function useCreateRisk(eventId: string) {
  const qc = useQueryClient()
  const orgId = useOrgId()
  const userId = useUserId()
  return useMutation({
    mutationFn: (payload: Partial<EventRisk>) =>
      riskService.create({ ...payload, event_id: eventId, organization_id: orgId, created_by: userId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['risks', eventId] }),
  })
}

export function useUpdateRisk(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<EventRisk> & { id: string }) =>
      riskService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['risks', eventId] }),
  })
}

export function useDeleteRisk(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => riskService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['risks', eventId] }),
  })
}

// ─── Event Documents ────────────────────────────────────────────────────────

export function useEventDocuments(eventId: string) {
  return useQuery({
    queryKey: ['event-documents', eventId],
    queryFn: () => eventDocumentsService.list(eventId),
    enabled: !!eventId,
  })
}

export function useUploadEventDocument(eventId: string) {
  const qc = useQueryClient()
  const orgId = useOrgId()
  const userId = useUserId()
  return useMutation({
    mutationFn: (payload: Partial<EventDocument>) =>
      eventDocumentsService.create({ ...payload, event_id: eventId, organization_id: orgId, uploaded_by: userId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['event-documents', eventId] }),
  })
}

export function useDeleteEventDocument(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => eventDocumentsService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['event-documents', eventId] }),
  })
}

// ─── Vendor Contracts ───────────────────────────────────────────────────────

export function useVendorContracts(eventId?: string) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: ['vendor-contracts', orgId, eventId],
    queryFn: () => vendorContractsService.list(orgId, eventId),
    enabled: !!orgId,
  })
}

export function useCreateVendorContract() {
  const qc = useQueryClient()
  const orgId = useOrgId()
  const userId = useUserId()
  return useMutation({
    mutationFn: (payload: Partial<VendorContract>) =>
      vendorContractsService.create({ ...payload, organization_id: orgId, created_by: userId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vendor-contracts'] }),
  })
}

export function useUpdateVendorContract() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<VendorContract> & { id: string }) =>
      vendorContractsService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vendor-contracts'] }),
  })
}

// ─── Surveys ────────────────────────────────────────────────────────────────

export function useSurveys(eventId: string) {
  return useQuery({
    queryKey: ['surveys', eventId],
    queryFn: () => surveyService.list(eventId),
    enabled: !!eventId,
  })
}

export function useCreateSurvey(eventId: string) {
  const qc = useQueryClient()
  const orgId = useOrgId()
  const userId = useUserId()
  return useMutation({
    mutationFn: (payload: Partial<EventSurvey>) =>
      surveyService.create({ ...payload, event_id: eventId, organization_id: orgId, created_by: userId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveys', eventId] }),
  })
}

export function useUpdateSurvey(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<EventSurvey> & { id: string }) =>
      surveyService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surveys', eventId] }),
  })
}

export function useSurveyResponses(surveyId: string) {
  return useQuery({
    queryKey: ['survey-responses', surveyId],
    queryFn: () => surveyService.listResponses(surveyId),
    enabled: !!surveyId,
  })
}

export function useSubmitSurveyResponse(surveyId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<EventSurveyResponse>) =>
      surveyService.submitResponse(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['survey-responses', surveyId] }),
  })
}

// ─── Staff Assignments ──────────────────────────────────────────────────────

export function useStaffAssignments(eventId: string) {
  return useQuery({
    queryKey: ['staff-assignments', eventId],
    queryFn: () => staffAssignmentService.list(eventId),
    enabled: !!eventId,
  })
}

export function useAssignStaff(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<EventStaffAssignment>) =>
      staffAssignmentService.create({ ...payload, event_id: eventId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff-assignments', eventId] }),
  })
}

export function useUpdateStaffAssignment(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<EventStaffAssignment> & { id: string }) =>
      staffAssignmentService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff-assignments', eventId] }),
  })
}

export function useRemoveStaffAssignment(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => staffAssignmentService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff-assignments', eventId] }),
  })
}

export function useCheckInStaff(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => staffAssignmentService.checkIn(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff-assignments', eventId] }),
  })
}
