-- =============================================================================
-- 051_performance_indexes.sql
-- Performance indexes for frequently queried columns across all modules.
-- Covers: organization_id, created_by, status lookups, messaging, docs, LMS,
--         and support tickets.
-- All indexes use IF NOT EXISTS to be safe for re-runs.
-- =============================================================================

-- ── Inbox / Messaging ────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_channels_organization_id
  ON channels (organization_id);

CREATE INDEX IF NOT EXISTS idx_channel_messages_channel_created
  ON channel_messages (channel_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_channel_messages_organization_id
  ON channel_messages (organization_id);

CREATE INDEX IF NOT EXISTS idx_direct_messages_sender_id
  ON direct_messages (sender_id);

CREATE INDEX IF NOT EXISTS idx_direct_messages_recipient_id
  ON direct_messages (recipient_id);

CREATE INDEX IF NOT EXISTS idx_direct_messages_organization_id
  ON direct_messages (organization_id);

-- ── Documents ────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_documents_org_category
  ON documents (organization_id, category);

CREATE INDEX IF NOT EXISTS idx_documents_author_id
  ON documents (author_id);

-- ── LMS — Courses, Enrollments, Certifications ──────────────────────────────

CREATE INDEX IF NOT EXISTS idx_courses_organization_id
  ON courses (organization_id);

CREATE INDEX IF NOT EXISTS idx_courses_created_by
  ON courses (created_by);

CREATE INDEX IF NOT EXISTS idx_course_enrollments_user_id
  ON course_enrollments (user_id);

CREATE INDEX IF NOT EXISTS idx_course_enrollments_org_id
  ON course_enrollments (organization_id);

CREATE INDEX IF NOT EXISTS idx_course_enrollments_status
  ON course_enrollments (status);

CREATE INDEX IF NOT EXISTS idx_certifications_user_id
  ON certifications (user_id);

CREATE INDEX IF NOT EXISTS idx_certifications_org_id
  ON certifications (organization_id);

CREATE INDEX IF NOT EXISTS idx_certifications_status
  ON certifications (status);

-- ── Support Tickets ──────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_support_tickets_org_status
  ON support_tickets (organization_id, status);

CREATE INDEX IF NOT EXISTS idx_support_tickets_created_by
  ON support_tickets (created_by);

CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned_to
  ON support_tickets (assigned_to);

CREATE INDEX IF NOT EXISTS idx_support_tickets_priority
  ON support_tickets (priority);
