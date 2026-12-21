import { supabase } from '../lib/supabase'
import type {
  EventRunsheetItem, EventSponsor, SponsorDeliverable,
  EventRisk, EventDocument, VendorContract,
  EventSurvey, EventSurveyResponse, EventStaffAssignment,
} from '../types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const from = (t: string) => supabase.from(t as any)

// ─── Runsheet ───────────────────────────────────────────────────────────────

export const runsheetService = {
  async list(eventId: string) {
    const { data, error } = await from('event_runsheet_items')
      .select('*, responsible_staff:responsible_staff_id(id, full_name, avatar_url)')
      .eq('event_id', eventId)
      .order('scheduled_start', { ascending: true })
    if (error) throw error
    return data as unknown as EventRunsheetItem[]
  },

  async create(payload: Partial<EventRunsheetItem>) {
    const { data, error } = await from('event_runsheet_items')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select('*, responsible_staff:responsible_staff_id(id, full_name, avatar_url)')
      .single()
    if (error) throw error
    return data as unknown as EventRunsheetItem
  },

  async update(id: string, payload: Partial<EventRunsheetItem>) {
    const { data, error } = await from('event_runsheet_items')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update(payload as any)
      .eq('id', id)
      .select('*, responsible_staff:responsible_staff_id(id, full_name, avatar_url)')
      .single()
    if (error) throw error
    return data as unknown as EventRunsheetItem
  },

  async remove(id: string) {
    const { error } = await from('event_runsheet_items').delete().eq('id', id)
    if (error) throw error
  },
}

// ─── Sponsors ───────────────────────────────────────────────────────────────

export const sponsorService = {
  async list(eventId: string) {
    const { data, error } = await from('event_sponsors')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as unknown as EventSponsor[]
  },

  async create(payload: Partial<EventSponsor>) {
    const { data, error } = await from('event_sponsors')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as unknown as EventSponsor
  },

  async update(id: string, payload: Partial<EventSponsor>) {
    const { data, error } = await from('event_sponsors')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update(payload as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as EventSponsor
  },

  async remove(id: string) {
    const { error } = await from('event_sponsors').delete().eq('id', id)
    if (error) throw error
  },

  async listDeliverables(sponsorId: string) {
    const { data, error } = await from('sponsor_deliverables')
      .select('*')
      .eq('sponsor_id', sponsorId)
      .order('due_date', { ascending: true })
    if (error) throw error
    return data as unknown as SponsorDeliverable[]
  },

  async createDeliverable(payload: Partial<SponsorDeliverable>) {
    const { data, error } = await from('sponsor_deliverables')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as unknown as SponsorDeliverable
  },

  async updateDeliverable(id: string, payload: Partial<SponsorDeliverable>) {
    const { data, error } = await from('sponsor_deliverables')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update(payload as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as SponsorDeliverable
  },

  async removeDeliverable(id: string) {
    const { error } = await from('sponsor_deliverables').delete().eq('id', id)
    if (error) throw error
  },
}

// ─── Risk Register ──────────────────────────────────────────────────────────

export const riskService = {
  async list(eventId: string) {
    const { data, error } = await from('event_risks')
      .select('*, owner:owner_id(id, full_name, avatar_url)')
      .eq('event_id', eventId)
      .order('risk_score', { ascending: false })
    if (error) throw error
    return data as unknown as EventRisk[]
  },

  async create(payload: Partial<EventRisk>) {
    const { data, error } = await from('event_risks')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select('*, owner:owner_id(id, full_name, avatar_url)')
      .single()
    if (error) throw error
    return data as unknown as EventRisk
  },

  async update(id: string, payload: Partial<EventRisk>) {
    const { data, error } = await from('event_risks')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update(payload as any)
      .eq('id', id)
      .select('*, owner:owner_id(id, full_name, avatar_url)')
      .single()
    if (error) throw error
    return data as unknown as EventRisk
  },

  async remove(id: string) {
    const { error } = await from('event_risks').delete().eq('id', id)
    if (error) throw error
  },
}

// ─── Event Documents ────────────────────────────────────────────────────────

export const eventDocumentsService = {
  async list(eventId: string) {
    const { data, error } = await from('event_documents')
      .select('*, uploader:uploaded_by(id, full_name, avatar_url)')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as unknown as EventDocument[]
  },

  async create(payload: Partial<EventDocument>) {
    const { data, error } = await from('event_documents')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as unknown as EventDocument
  },

  async remove(id: string) {
    const { error } = await from('event_documents').delete().eq('id', id)
    if (error) throw error
  },
}

// ─── Vendor Contracts ───────────────────────────────────────────────────────

export const vendorContractsService = {
  async list(organizationId: string, eventId?: string) {
    let q = from('vendor_contracts')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
    if (eventId) q = q.eq('event_id', eventId)
    const { data, error } = await q
    if (error) throw error
    return data as unknown as VendorContract[]
  },

  async create(payload: Partial<VendorContract>) {
    const { data, error } = await from('vendor_contracts')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as unknown as VendorContract
  },

  async update(id: string, payload: Partial<VendorContract>) {
    const { data, error } = await from('vendor_contracts')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update(payload as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as VendorContract
  },

  async remove(id: string) {
    const { error } = await from('vendor_contracts').delete().eq('id', id)
    if (error) throw error
  },
}

// ─── Surveys ────────────────────────────────────────────────────────────────

export const surveyService = {
  async list(eventId: string) {
    const { data, error } = await from('event_surveys')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as unknown as EventSurvey[]
  },

  async create(payload: Partial<EventSurvey>) {
    const { data, error } = await from('event_surveys')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as unknown as EventSurvey
  },

  async update(id: string, payload: Partial<EventSurvey>) {
    const { data, error } = await from('event_surveys')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update(payload as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as EventSurvey
  },

  async listResponses(surveyId: string) {
    const { data, error } = await from('event_survey_responses')
      .select('*')
      .eq('survey_id', surveyId)
      .order('submitted_at', { ascending: false })
    if (error) throw error
    return data as unknown as EventSurveyResponse[]
  },

  async submitResponse(payload: Partial<EventSurveyResponse>) {
    const { error } = await from('event_survey_responses')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
    if (error) throw error
  },
}

// ─── Staff Assignments ──────────────────────────────────────────────────────

export const staffAssignmentService = {
  async list(eventId: string) {
    const { data, error } = await from('event_staff_assignments')
      .select('*, staff:staff_id(id, full_name, avatar_url, role, phone)')
      .eq('event_id', eventId)
      .order('created_at', { ascending: true })
    if (error) throw error
    return data as unknown as (EventStaffAssignment & { staff: { id: string; full_name: string; avatar_url: string | null; role: string; phone?: string } })[]
  },

  async create(payload: Partial<EventStaffAssignment>) {
    const { data, error } = await from('event_staff_assignments')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select('*, staff:staff_id(id, full_name, avatar_url, role, phone)')
      .single()
    if (error) throw error
    return data as unknown as EventStaffAssignment
  },

  async update(id: string, payload: Partial<EventStaffAssignment>) {
    const { data, error } = await from('event_staff_assignments')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update(payload as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as unknown as EventStaffAssignment
  },

  async remove(id: string) {
    const { error } = await from('event_staff_assignments').delete().eq('id', id)
    if (error) throw error
  },

  async checkIn(id: string) {
    const { error } = await from('event_staff_assignments')
      .update({ checked_in_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
  },
}
