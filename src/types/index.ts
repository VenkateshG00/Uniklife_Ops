// ─── Core domain types ───────────────────────────────────────────────────────

export type UUID = string

// User roles
export type UserRole =
  | 'super_admin'
  | 'event_manager'
  | 'office_staff'
  | 'onsite_staff'
  | 'procurement_staff'
  | 'read_only'

// Item lifecycle status
export type ItemStatus =
  | 'pending'
  | 'packed'
  | 'dispatched'
  | 'at_venue'
  | 'done'
  | 'issue'

// Task status
export type TaskStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'overdue'
  | 'blocked'
  | 'cancelled'

// Priority
export type Priority = 'critical' | 'high' | 'medium' | 'low'

// Event operational phase
export type EventPhase =
  | 'planning'
  | 'preparation'
  | 'dispatch'
  | 'event_day'
  | 'post_event'
  | 'closed'

// Shortage request status
export type ShortageStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'procurement_assigned'
  | 'dispatched'
  | 'received'
  | 'resolved'

// ─── Database row types ───────────────────────────────────────────────────────

export interface Profile {
  id: UUID
  /** 033: denormalised from auth.users and kept in sync by trigger. Null for rows created before that migration. */
  email: string | null
  full_name: string
  phone?: string
  job_title?: string
  role: UserRole
  avatar_url?: string
  organization_id?: UUID
  is_active: boolean
  /** 035: source for the Calendar's Birthday/Work anniversary layers — a
   * recurring yearly date, not a one-off row, so no separate table. */
  date_of_birth?: string | null
  hire_date?: string | null
  created_at: string
  updated_at: string
}

// ─── HRMS (035) ────────────────────────────────────────────────────────────

export type LeaveStatus = 'pending' | 'approved' | 'rejected'

export interface LeaveRequest {
  id: UUID
  organization_id: UUID
  user_id: UUID
  start_date: string
  end_date: string
  reason?: string | null
  status: LeaveStatus
  reviewed_by?: UUID | null
  reviewed_at?: string | null
  created_at: string
  updated_at: string
}

export interface Shift {
  id: UUID
  organization_id: UUID
  user_id: UUID
  shift_date: string
  start_time: string
  end_time: string
  label?: string | null
  created_by: UUID
  created_at: string
  updated_at: string
}

export interface OrgHoliday {
  id: UUID
  organization_id: UUID
  date: string
  name: string
  created_by: UUID
  created_at: string
}

// ─── HRMS advanced (036) ───────────────────────────────────────────────────

export interface AttendanceRecord {
  id: UUID
  organization_id: UUID
  user_id: UUID
  work_date: string
  clock_in: string
  clock_out?: string | null
  notes?: string | null
  created_at: string
  updated_at: string
}

export interface SalaryStructure {
  id: UUID
  organization_id: UUID
  user_id: UUID
  basic_pay: number
  effective_from: string
  created_by: UUID
  created_at: string
}

export type PayrollRunStatus = 'draft' | 'finalized'

export interface PayrollRun {
  id: UUID
  organization_id: UUID
  period_start: string
  period_end: string
  status: PayrollRunStatus
  created_by: UUID
  created_at: string
}

export interface Payslip {
  id: UUID
  organization_id: UUID
  payroll_run_id: UUID
  user_id: UUID
  gross_pay: number
  deductions: number
  net_pay: number
  notes?: string | null
  created_at: string
}

export type JobOpeningStatus = 'open' | 'closed'

export interface JobOpening {
  id: UUID
  organization_id: UUID
  title: string
  department?: string | null
  status: JobOpeningStatus
  description?: string | null
  created_by: UUID
  created_at: string
  updated_at: string
}

export type CandidateStage = 'applied' | 'screening' | 'interview' | 'offer' | 'hired' | 'rejected'
export type CandidateSource = 'admin' | 'public'

export interface Candidate {
  id: UUID
  organization_id: UUID
  opening_id: UUID
  full_name: string
  email?: string | null
  phone?: string | null
  resume_url?: string | null
  stage: CandidateStage
  notes?: string | null
  /** 037: a public applicant has no authenticated profile. */
  created_by?: UUID | null
  source: CandidateSource
  created_at: string
  updated_at: string
}

/** Safe-to-publish subset exposed to anonymous visitors via the
 * `public_organizations` view (037) — never the real `organizations` row. */
export interface PublicOrganization {
  id: UUID
  name: string
  slug: string
  logo_url?: string | null
}

export interface PayrollSettings {
  organization_id: UUID
  standard_deduction: number
  updated_at: string
}

export interface TaxSlab {
  id: UUID
  organization_id: UUID
  min_income: number
  /** null = open-ended top slab ("and above"). */
  max_income?: number | null
  rate_percent: number
  sort_order: number
  created_at: string
}

export type PerformanceReviewStatus = 'draft' | 'submitted' | 'acknowledged'

export interface PerformanceReview {
  id: UUID
  organization_id: UUID
  user_id: UUID
  reviewer_id: UUID
  period_label: string
  rating?: number | null
  strengths?: string | null
  improvements?: string | null
  status: PerformanceReviewStatus
  created_at: string
  updated_at: string
}

export interface Organization {
  id: UUID
  name: string
  slug: string
  logo_url?: string
  settings: Record<string, unknown>
  created_at: string
}

export interface Event {
  id: UUID
  organization_id: UUID
  title: string
  category: string
  description?: string | null
  venue_name: string
  venue_address?: string | null
  location_link?: string | null
  start_datetime: string
  end_datetime: string
  expected_attendees: number
  event_manager_id?: UUID | null
  office_coordinator_id?: UUID | null
  status: 'draft' | 'published' | 'active' | 'completed' | 'cancelled'
  phase: EventPhase
  budget?: number | null
  tour_id?: UUID | null
  created_by: UUID
  created_at: string
  updated_at: string
}

export interface EventOperationPlan {
  id: UUID
  event_id: UUID
  organization_id: UUID
  reporting_time?: string
  setup_deadline?: string
  dispatch_deadline?: string
  budget?: number
  instructions?: string
  overall_readiness_pct: number
  phase: EventPhase
  manager_approved_at?: string
  manager_approved_by?: UUID
  created_by: UUID
  created_at: string
  updated_at: string
}

export interface MaterialCategory {
  id: UUID
  organization_id: UUID
  name: string
  icon?: string
  color?: string
  sort_order: number
  is_system: boolean
  created_at: string
}

export interface MaterialCatalogItem {
  id: UUID
  organization_id: UUID
  category_id: UUID
  name: string
  description?: string
  unit: string
  item_type: 'consumable' | 'reusable'
  sku?: string
  default_quantity?: number
  is_active: boolean
  created_at: string
}

export interface EventChecklistItem {
  id: UUID
  operation_plan_id: UUID
  event_id: UUID
  organization_id: UUID
  catalog_item_id?: UUID
  category_id: UUID
  name: string
  unit: string
  item_type: 'consumable' | 'reusable'
  priority: Priority
  is_critical: boolean

  // Quantities
  required_qty: number
  reserved_qty: number
  packed_qty: number
  dispatched_qty: number
  received_qty: number
  venue_verified_qty: number
  additional_requested_qty: number
  additional_approved_qty: number
  damaged_qty: number
  lost_qty: number
  returned_qty: number

  // Assignment
  responsible_staff_id?: UUID
  due_time?: string

  // State
  status: ItemStatus
  office_status: 'not_started' | 'in_progress' | 'packed' | 'dispatched'
  venue_status: 'not_received' | 'partially_received' | 'received' | 'verified'

  // Meta
  notes?: string
  photo_urls: string[]
  last_updated_by?: UUID
  created_at: string
  updated_at: string
}

/**
 * 034: per-task close-rule override, stored as jsonb on `event_tasks`.
 * Mirrors the four levers on `task_workspace_settings`.
 */
export interface CloseRequirementsValue {
  photo: CloseRequirementLevel
  location: CloseRequirementLevel
  comment: CloseRequirementLevel
  attachment: CloseRequirementLevel
  allow_multiple_photos: boolean
  camera_only: boolean
}

export interface EventTask {
  id: UUID
  operation_plan_id: UUID
  /**
   * Null for project and standalone tasks. Migration 032 dropped NOT NULL and
   * added a CHECK that a row carries an event OR a project, never both.
   */
  event_id: UUID | null
  project_id?: UUID | null
  project_step_id?: UUID | null
  /** 033: per-project sequence behind the {CODE}-{n} task id. Null before that migration. */
  project_seq?: number | null
  /** 029: configurable workflow stage, separate from the fixed `status` enum. */
  stage_id?: UUID | null
  /** 029: FK to `task_categories`, distinct from the legacy free-text `category`. */
  category_id?: UUID | null
  /** 029: set on a sub-task; sub-tasks are hidden from the top-level lists. */
  parent_task_id?: UUID | null
  // NOTE: `close_requirements` (034) is deliberately absent — that migration is
  // not applied, and declaring it here makes every tasksService.update() call
  // fail to typecheck against the generated Insert/Update types. The composer
  // writes it through a narrow cast marked `// 034` until the column exists.
  organization_id: UUID
  title: string
  description?: string
  category: string
  assigned_to_id?: UUID
  created_by: UUID
  priority: Priority
  start_time?: string
  deadline?: string
  completed_at?: string
  status: TaskStatus
  escalation_state: 'none' | 'attention' | 'escalated'
  delay_reason?: string
  revised_estimate?: string
  dependency_task_id?: UUID
  proof_urls: string[]
  notes?: string
  created_at: string
  updated_at: string
}

export interface ShortageRequest {
  id: UUID
  operation_plan_id: UUID
  event_id: UUID
  organization_id: UUID
  checklist_item_id: UUID
  requested_by: UUID
  current_qty: number
  additional_qty_requested: number
  reason: string
  priority: Priority
  needed_by?: string
  notes?: string
  attachment_urls: string[]
  status: ShortageStatus
  reviewed_by?: UUID
  reviewed_at?: string
  review_notes?: string
  approved_qty?: number
  assigned_procurement_id?: UUID
  resolved_at?: string
  resolved_by?: UUID
  resolution_notes?: string
  created_at: string
  updated_at: string
}

export interface ShortageRequestAction {
  id: UUID
  shortage_request_id: UUID
  action_by: UUID
  action_type: 'submitted' | 'approved' | 'rejected' | 'clarification_requested' | 'procurement_assigned' | 'dispatched' | 'received' | 'resolved'
  notes?: string
  qty_change?: number
  created_at: string
}

export interface EventActivityLog {
  id: UUID
  event_id: UUID
  operation_plan_id?: UUID
  organization_id: UUID
  actor_id: UUID
  actor_name: string
  action: string
  entity_type: string
  entity_id?: UUID
  entity_name?: string
  old_value?: Record<string, unknown>
  new_value?: Record<string, unknown>
  meta?: Record<string, unknown>
  created_at: string
}

export interface EventStaffAssignment {
  id: UUID
  operation_plan_id: UUID
  event_id: UUID
  staff_id: UUID
  role: 'event_manager' | 'office_coordinator' | 'office_staff' | 'onsite_staff' | 'procurement_staff' | 'event_assistant'
  reporting_time?: string
  notes?: string
  checked_in_at?: string
  created_at: string
}

export interface InventoryCatalogItem {
  id: UUID
  organization_id: UUID
  category_id: UUID
  name: string
  sku?: string
  description?: string
  unit: string
  item_type: 'consumable' | 'reusable'
  storage_location?: string
  current_stock: number
  reserved_stock: number
  minimum_stock: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface InventoryStockMovement {
  id: UUID
  inventory_item_id: UUID
  organization_id: UUID
  event_id?: UUID
  movement_type: 'receipt' | 'issue' | 'return' | 'adjustment' | 'damage' | 'loss'
  quantity: number
  reference_id?: UUID
  notes?: string
  performed_by: UUID
  created_at: string
}

export interface OperationTemplate {
  id: UUID
  organization_id: UUID
  name: string
  event_category: string
  description?: string
  categories: TemplateCategory[]
  is_system: boolean
  created_by: UUID
  created_at: string
  updated_at: string
}

export interface TemplateCategory {
  name: string
  items: {
    name: string
    unit: string
    item_type: 'consumable' | 'reusable'
    priority: Priority
    is_critical: boolean
    default_qty?: number
  }[]
}

// ─── View / computed types ────────────────────────────────────────────────────

export interface EventReadinessSummary {
  event_id: UUID
  total_items: number
  completed: number
  in_progress: number
  pending: number
  blocked: number
  shortage: number
  critical_total: number
  critical_verified: number
  open_shortages: number
  overdue_tasks: number
  readiness_pct: number
  critical_readiness_pct: number
  phase: EventPhase
}

export interface TaskTemplate {
  id: UUID
  organization_id: UUID
  created_by?: UUID
  name: string
  program?: string
  description?: string
  created_at: string
  updated_at: string
  task_template_items?: TaskTemplateItem[]
}

export interface TaskTemplateItem {
  id: UUID
  template_id: UUID
  title: string
  description?: string
  category: string
  priority: string
  default_role?: string
  days_before_event?: number
  sort_order: number
  created_at: string
}

// GST
export type GstType = 'none' | 'cgst_sgst' | 'igst'
export const GST_RATES = [0, 5, 12, 18, 28] as const

// Budget categories
export type BudgetCategory =
  | 'ad_spend'
  | 'venue_facilities'
  | 'travel_stay'
  | 'gifts_merchandise'
  | 'inventory'
  | 'other'

export interface EventBudgetItem {
  id: UUID
  event_id: UUID
  organization_id: UUID
  category: BudgetCategory
  label: string
  description?: string | null
  planned_amount: number
  actual_amount: number
  is_reusable: boolean
  qty: number
  vendor_name?: string | null
  receipt_url?: string | null
  notes?: string | null
  gst_rate: number
  gst_type: GstType
  hsn_code?: string | null
  created_by?: UUID | null
  created_at: string
  approval_status?: ApprovalStatus
  updated_at: string
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'

export interface BudgetApproval {
  id: UUID
  organization_id: UUID
  event_id: UUID
  budget_item_id?: UUID | null
  requested_by: UUID
  approved_by?: UUID | null
  status: ApprovalStatus
  amount: number
  category?: string | null
  description?: string | null
  rejection_reason?: string | null
  requested_at: string
  resolved_at?: string | null
  updated_at: string
}

// Revenue tracking
export type RevenueAdjustmentType =
  | 'refund'
  | 'advance_booking'
  | 'gateway_fee'
  | 'discount'
  | 'other'

export interface EventRevenueTier {
  id: UUID
  event_id: UUID
  organization_id: UUID
  tier_name: string
  price: number
  seats_available: number
  seats_sold: number
  notes?: string | null
  gst_rate?: number | null
  gst_type?: GstType | null
  hsn_code?: string | null
  created_by?: UUID | null
  created_at: string
  updated_at: string
}

export interface EventRevenueAdjustment {
  id: UUID
  event_id: UUID
  organization_id: UUID
  type: RevenueAdjustmentType
  label: string
  amount: number
  notes?: string
  created_by?: UUID
  created_at: string
  updated_at: string
}

// Lead funnel / ad campaigns
export type AdPlatform = 'meta' | 'google' | 'youtube' | 'whatsapp' | 'organic' | 'referral' | 'other'

export interface EventAdCampaign {
  id: UUID
  event_id: UUID
  organization_id: UUID
  platform: AdPlatform
  campaign_name: string
  spend: number
  leads_generated: number
  leads_contacted: number
  payment_links_sent: number
  paid_registrations: number
  start_date?: string | null
  end_date?: string | null
  notes?: string | null
  created_by?: UUID | null
  created_at: string
  updated_at: string
}

// Tour grouping & rollup
export type ProgramName = 'BOSS' | 'UBM' | 'MSGB' | 'VK-M'

export type TourSplitMethod = 'equal' | 'proportional_revenue' | 'manual'

export interface EventTour {
  id: UUID
  organization_id: UUID
  name: string
  program: string
  year: number
  notes?: string
  created_by?: UUID
  created_at: string
  updated_at: string
}

export interface TourSharedCost {
  id: UUID
  tour_id: UUID
  organization_id: UUID
  label: string
  amount: number
  split_method: TourSplitMethod
  notes?: string | null
  created_by?: UUID | null
  created_at: string
  updated_at: string
}

export interface EventUpsell {
  id: UUID
  source_event_id: UUID
  target_event_id: UUID
  organization_id: UUID
  attendee_name: string
  attendee_email?: string | null
  attendee_phone?: string | null
  source_amount: number
  target_amount: number
  days_between?: number | null
  notes?: string | null
  created_by?: UUID | null
  created_at: string
  updated_at: string
}

export interface KpiData {
  label: string
  value: number | string
  delta?: number
  color?: string
  icon?: string
}

// ─── Task workspace configuration (migration 029) ────────────────────────────

// Stage type, not the status name. Closed stages may require approval on entry.
export type StageCategory = 'open' | 'closed' | 'reopen'

// What must be captured when a task moves to a closed stage
export type CloseRequirementLevel = 'hidden' | 'optional' | 'required'

// What a recurrence does when its date lands on a holiday / week off / leave
export type RepeatFallback = 'skip' | 'previous_working_day' | 'next_working_day'

export type RepeatDueMode = 'create_plus_offset' | 'schedule_date'

export type CustomFieldScope = 'task' | 'project'

export type CustomFieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'url'

export interface TaskStage {
  id: UUID
  organization_id: UUID
  name: string
  color: string
  category: StageCategory
  sort_order: number
  requires_approval: boolean
  is_system: boolean
  created_at: string
  updated_at: string
}

export interface TaskStageApprover {
  id: UUID
  organization_id: UUID
  stage_id: UUID
  approver_id: UUID
  created_at: string
}

export interface TaskCategory {
  id: UUID
  organization_id: UUID
  name: string
  description?: string | null
  color: string
  sort_order: number
  is_system: boolean
  created_by?: UUID | null
  created_at: string
  updated_at: string
}

export interface TaskTag {
  id: UUID
  organization_id: UUID
  name: string
  description?: string | null
  color: string
  sort_order: number
  created_by?: UUID | null
  created_at: string
  updated_at: string
}

// `slug` matches the existing event_tasks.priority text values, so this table
// only controls the label, colour and ordering shown in the UI.
export interface TaskPriority {
  id: UUID
  organization_id: UUID
  slug: string
  name: string
  color: string
  sort_order: number
  is_system: boolean
  created_at: string
  updated_at: string
}

export interface TaskCustomField {
  id: UUID
  organization_id: UUID
  scope: CustomFieldScope
  label: string
  field_key: string
  field_type: CustomFieldType
  options: unknown
  is_required_on_close: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface TaskWorkspaceSettings {
  organization_id: UUID
  allow_reopen_closed: boolean
  close_geo_location: CloseRequirementLevel
  close_attachment: CloseRequirementLevel
  close_comment: CloseRequirementLevel
  close_image_capture: CloseRequirementLevel
  close_allow_multiple_photos: boolean
  close_camera_only: boolean
  repeat_skip_on_holiday: boolean
  repeat_skip_on_week_off: boolean
  repeat_skip_on_leave: boolean
  repeat_fallback: RepeatFallback
  repeat_due_mode: RepeatDueMode
  updated_at: string
}

// ─── Task module: content, recurrence & IO logs (migration 029) ──────────────

/** Shape of an embedded `profiles` row on a user-reference column. */
export interface ProfileRef {
  id: UUID
  full_name: string
  avatar_url: string | null
}

export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'
export type RecurrenceDueMode   = 'create_plus_offset' | 'schedule_date'
export type TaskIoDirection     = 'import' | 'export'
export type TaskIoStatus        = 'queued' | 'processing' | 'completed' | 'failed'

export interface TaskChecklistItem {
  id: UUID
  organization_id: UUID
  task_id: UUID
  title: string
  is_done: boolean
  sort_order: number
  completed_at?: string | null
  completed_by?: UUID | null
  created_at: string
  updated_at: string
}

export interface TaskComment {
  id: UUID
  organization_id: UUID
  task_id: UUID
  author_id: UUID
  body: string
  is_internal: boolean
  created_at: string
  updated_at: string
}

export interface TaskCommentMention {
  id: UUID
  organization_id: UUID
  comment_id: UUID
  mentioned_id: UUID
  created_at: string
}

export interface TaskAttachment {
  id: UUID
  organization_id: UUID
  task_id: UUID
  file_url: string
  file_name: string
  file_size?: number | null
  mime_type?: string | null
  captured_on_close: boolean
  uploaded_by: UUID
  created_at: string
}

export interface TaskFollower {
  id: UUID
  organization_id: UUID
  task_id: UUID
  follower_id: UUID
  created_at: string
}

export interface TaskTagLink {
  id: UUID
  organization_id: UUID
  task_id: UUID
  tag_id: UUID
  created_at: string
}

export interface RepeatedTaskTemplate {
  id: UUID
  organization_id: UUID
  name: string
  description?: string | null
  frequency: RecurrenceFrequency
  interval_count: number
  /** 0 = Sunday … 6 = Saturday, used by weekly schedules. */
  weekdays: number[]
  day_of_month?: number | null
  month_of_year?: number | null
  starts_on: string
  ends_on?: string | null
  create_time?: string | null
  priority: Priority
  category_id?: UUID | null
  assigned_to_id?: UUID | null
  event_id?: UUID | null
  /** Overrides task_workspace_settings.repeat_due_mode when set. */
  due_mode?: RecurrenceDueMode | null
  due_offset_hours?: number | null
  is_archived: boolean
  last_generated_at?: string | null
  next_run_at?: string | null
  created_by: UUID
  created_at: string
  updated_at: string
}

export interface RepeatedTaskRun {
  id: UUID
  organization_id: UUID
  template_id: UUID
  generated_task_id?: UUID | null
  scheduled_for: string
  generated_at: string
  skipped_reason?: string | null
}

export interface TaskIoLog {
  id: UUID
  organization_id: UUID
  direction: TaskIoDirection
  performed_by: UUID
  file_name?: string | null
  row_count?: number | null
  status: TaskIoStatus
  info?: string | null
  created_at: string
}

/* ───────────────────────────────────────────────────────────────────────────
 * Projects (migration 032)
 *
 * A project is a container for work that is NOT tied to an event: its own
 * members, workflow steps, custom fields, close requirements and chat channel.
 * ─────────────────────────────────────────────────────────────────────────── */

export type ProjectStatus = 'active' | 'archived' | 'completed'
export type ProjectMemberRole = 'admin' | 'member' | 'viewer'
export type StepOwnerMode = 'single' | 'any_member' | 'all_members'
export type ProjectFieldType =
  | 'text' | 'number' | 'yes_no' | 'dropdown' | 'multiple_choice'
  | 'date' | 'date_time' | 'decimal' | 'link' | 'upload' | 'link_with_master'
export type ChannelVisibility = 'public' | 'private'
export type ChannelReportType = 'tasks_summary' | 'overdue'
export type ChannelNotification = 'quiet' | 'notify_channel'

export interface Project {
  id: UUID
  organization_id: UUID
  name: string
  /** Short handle, unique per org, e.g. "WR" for "website redesign". */
  code: string
  description: string | null
  color: string
  status: ProjectStatus
  /** Set only when the project exists to support one event. */
  event_id: UUID | null
  chat_enabled: boolean
  chat_channel_id: UUID | null
  created_by: UUID
  archived_at: string | null
  created_at: string
  updated_at: string
}

export interface ProjectMember {
  id: UUID
  organization_id: UUID
  project_id: UUID
  profile_id: UUID
  role: ProjectMemberRole
  added_at: string
}

export interface ProjectStep {
  id: UUID
  organization_id: UUID
  project_id: UUID
  name: string
  color: string
  sort_order: number
  owner_id: UUID | null
  owner_mode: StepOwnerMode
  time_limit_minutes: number | null
  /** Defers the time limit to whoever starts the step. */
  pick_at_runtime: boolean
  allow_reopen: boolean
  /** When true the step uses its own close requirements, not the project's. */
  override_validation: boolean
  approval_on_entry: boolean
  /** Null means "nothing — this is the last step". */
  next_step_id: UUID | null
  created_at: string
  updated_at: string
}

export interface ProjectStepApprover {
  id: UUID
  organization_id: UUID
  step_id: UUID
  approver_id: UUID
  created_at: string
}

export interface ProjectCustomField {
  id: UUID
  organization_id: UUID
  project_id: UUID
  label: string
  field_key: string
  field_type: ProjectFieldType
  /** jsonb array of `{ label, value }` for dropdown / multiple_choice. */
  options: unknown
  is_required: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface ProjectValidation {
  project_id: UUID
  organization_id: UUID
  close_geo_location: CloseRequirementLevel
  close_attachment: CloseRequirementLevel
  close_comment: CloseRequirementLevel
  close_image_capture: CloseRequirementLevel
  allow_multiple_photos: boolean
  camera_only: boolean
  updated_at: string
}

export interface ProjectStepValidation {
  step_id: UUID
  organization_id: UUID
  close_geo_location: CloseRequirementLevel
  close_attachment: CloseRequirementLevel
  close_comment: CloseRequirementLevel
  close_image_capture: CloseRequirementLevel
  allow_multiple_photos: boolean
  camera_only: boolean
  updated_at: string
}

/** One entry inside `ProjectTemplate.steps`. */
export interface ProjectTemplateStep {
  name: string
  color?: string
  tasks?: { title: string; priority?: Priority }[]
}

export interface ProjectTemplate {
  id: UUID
  /** Null marks a system template, visible to every organization. */
  organization_id: UUID | null
  name: string
  category: string | null
  description: string | null
  icon: string | null
  steps: ProjectTemplateStep[]
  is_system: boolean
  sort_order: number
  created_at: string
}

export interface ChatChannel {
  id: UUID
  organization_id: UUID
  name: string
  visibility: ChannelVisibility
  created_by: UUID
  archived_at: string | null
  created_at: string
  updated_at: string
}

export interface ChatChannelMember {
  id: UUID
  organization_id: UUID
  channel_id: UUID
  profile_id: UUID
  joined_at: string
}

export interface ProjectChannelReport {
  id: UUID
  organization_id: UUID
  project_id: UUID
  report_type: ChannelReportType
  is_enabled: boolean
  /** 0 = Sunday .. 6 = Saturday. */
  days: number[]
  send_at: string
  timezone: string
  notification: ChannelNotification
  /** Overdue report only: also @-mention the people who are late. */
  notify_assignees: boolean
  last_sent_at: string | null
  created_at: string
  updated_at: string
}

// ─── Chat Messages (042) ──────────────────────────────────────────────────

export interface ChatMessage {
  id: UUID
  channel_id: UUID
  sender_id: UUID
  organization_id: UUID
  body: string
  reply_to_id?: UUID | null
  attachments: { url: string; name: string; type?: string }[]
  edited_at?: string | null
  deleted_at?: string | null
  created_at: string
  sender?: ProfileRef
}

// ─── Runsheet / Run of Show (042) ─────────────────────────────────────────

export type RunsheetCategory =
  | 'ceremony' | 'keynote' | 'breakout' | 'setup' | 'teardown'
  | 'catering' | 'av_tech' | 'logistics' | 'entertainment'
  | 'registration' | 'networking' | 'break' | 'general' | 'custom'

export type RunsheetStatus = 'upcoming' | 'in_progress' | 'completed' | 'delayed' | 'skipped' | 'cancelled'

export interface EventRunsheetItem {
  id: UUID
  event_id: UUID
  operation_plan_id?: UUID | null
  organization_id: UUID
  title: string
  description?: string | null
  scheduled_start: string
  scheduled_end: string
  actual_start?: string | null
  actual_end?: string | null
  location?: string | null
  category: RunsheetCategory
  responsible_staff_id?: UUID | null
  responsible_staff?: ProfileRef
  status: RunsheetStatus
  sort_order: number
  notes?: string | null
  is_milestone: boolean
  depends_on_id?: UUID | null
  created_by: UUID
  created_at: string
  updated_at: string
}

// ─── Sponsor Management (042) ─────────────────────────────────────────────

export type SponsorTier = 'title' | 'platinum' | 'gold' | 'silver' | 'bronze' | 'media' | 'in_kind' | 'custom'
export type SponsorStatus = 'prospect' | 'pitched' | 'negotiating' | 'confirmed' | 'fulfilled' | 'lost'

export interface EventSponsor {
  id: UUID
  event_id: UUID
  organization_id: UUID
  company_name: string
  contact_name?: string | null
  contact_email?: string | null
  contact_phone?: string | null
  tier: SponsorTier
  package_value: number
  amount_received: number
  status: SponsorStatus
  logo_url?: string | null
  contract_url?: string | null
  notes?: string | null
  created_by: UUID
  created_at: string
  updated_at: string
}

export type DeliverableCategory =
  | 'logo_placement' | 'booth' | 'speaking_slot' | 'branded_material'
  | 'social_media' | 'email_blast' | 'banner' | 'program_listing'
  | 'vip_access' | 'naming_rights' | 'other'

export type DeliverableStatus = 'pending' | 'in_progress' | 'delivered' | 'verified'

export interface SponsorDeliverable {
  id: UUID
  sponsor_id: UUID
  organization_id: UUID
  title: string
  description?: string | null
  category: DeliverableCategory
  status: DeliverableStatus
  due_date?: string | null
  completed_at?: string | null
  notes?: string | null
  created_at: string
  updated_at: string
}

// ─── Notifications (042) ──────────────────────────────────────────────────

export type NotificationType =
  | 'info' | 'task_assigned' | 'task_completed' | 'shortage_alert'
  | 'approval_needed' | 'approval_resolved' | 'chat_mention'
  | 'event_update' | 'deadline_approaching' | 'sponsor_update'
  | 'checklist_update' | 'team_assignment' | 'system'

export interface AppNotification {
  id: UUID
  organization_id: UUID
  user_id: UUID
  title: string
  body?: string | null
  type: NotificationType
  entity_type?: string | null
  entity_id?: UUID | null
  is_read: boolean
  read_at?: string | null
  action_url?: string | null
  created_at: string
}

// ─── Risk Register (042) ──────────────────────────────────────────────────

export type RiskCategory =
  | 'operational' | 'financial' | 'weather' | 'safety' | 'technical'
  | 'vendor' | 'legal' | 'reputational' | 'logistics' | 'other'

export type RiskStatus = 'identified' | 'mitigating' | 'accepted' | 'resolved' | 'occurred'

export interface EventRisk {
  id: UUID
  event_id: UUID
  organization_id: UUID
  title: string
  description?: string | null
  category: RiskCategory
  likelihood: number
  impact: number
  risk_score: number
  mitigation_plan?: string | null
  contingency_plan?: string | null
  owner_id?: UUID | null
  owner?: ProfileRef
  status: RiskStatus
  resolved_at?: string | null
  created_by: UUID
  created_at: string
  updated_at: string
}

// ─── Event Documents (042) ────────────────────────────────────────────────

export type DocumentCategory =
  | 'contract' | 'permit' | 'insurance' | 'floor_plan' | 'sop'
  | 'runbook' | 'creative' | 'invoice' | 'receipt' | 'general'

export interface EventDocument {
  id: UUID
  event_id: UUID
  organization_id: UUID
  title: string
  file_url: string
  file_name: string
  file_size?: number | null
  mime_type?: string | null
  category: DocumentCategory
  uploaded_by: UUID
  uploader?: ProfileRef
  notes?: string | null
  created_at: string
}

// ─── Vendor Contracts (042) ───────────────────────────────────────────────

export type ContractStatus = 'draft' | 'sent' | 'signed' | 'active' | 'completed' | 'cancelled'

export interface VendorContract {
  id: UUID
  vendor_id: UUID
  event_id?: UUID | null
  organization_id: UUID
  title: string
  contract_value?: number | null
  paid_amount: number
  payment_terms?: string | null
  start_date?: string | null
  end_date?: string | null
  document_url?: string | null
  status: ContractStatus
  notes?: string | null
  created_by: UUID
  created_at: string
  updated_at: string
}

// ─── Post-Event Surveys (042) ─────────────────────────────────────────────

export interface SurveyQuestion {
  id: string
  type: 'text' | 'rating' | 'nps' | 'multiple_choice' | 'yes_no'
  label: string
  options?: string[]
  required?: boolean
}

export interface EventSurvey {
  id: UUID
  event_id: UUID
  organization_id: UUID
  title: string
  questions: SurveyQuestion[]
  is_active: boolean
  created_by: UUID
  created_at: string
  updated_at: string
}

export interface EventSurveyResponse {
  id: UUID
  survey_id: UUID
  event_id: UUID
  organization_id: UUID
  respondent_name?: string | null
  respondent_email?: string | null
  answers: Record<string, unknown>
  nps_score?: number | null
  submitted_at: string
}
