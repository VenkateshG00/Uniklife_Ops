-- 042: P1 event features — chat messages, runsheet, sponsors, notifications, event cloning support
-- Adds: chat_messages, event_runsheet_items, event_sponsors, sponsor_deliverables,
--        notifications, risk_register, event_documents
-- Extends: events (cloneable flag)

-- ═══════════════════════════════════════════════════════════════════════════════
-- 1. CHAT MESSAGES  (chat_channels + chat_channel_members already exist from 032)
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS chat_messages (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id    uuid NOT NULL REFERENCES chat_channels(id) ON DELETE CASCADE,
  sender_id     uuid NOT NULL REFERENCES profiles(id),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  body          text NOT NULL CHECK (char_length(body) <= 10000),
  reply_to_id   uuid REFERENCES chat_messages(id) ON DELETE SET NULL,
  attachments   jsonb DEFAULT '[]'::jsonb,
  edited_at     timestamptz,
  deleted_at    timestamptz,
  created_at    timestamptz DEFAULT now()
);

CREATE INDEX idx_chat_messages_channel ON chat_messages(channel_id, created_at DESC);
CREATE INDEX idx_chat_messages_sender  ON chat_messages(sender_id);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY chat_messages_select ON chat_messages FOR SELECT TO authenticated
  USING (organization_id = get_auth_org_id());

CREATE POLICY chat_messages_insert ON chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    organization_id = get_auth_org_id()
    AND sender_id = auth.uid()
  );

CREATE POLICY chat_messages_update ON chat_messages FOR UPDATE TO authenticated
  USING (sender_id = auth.uid() AND organization_id = get_auth_org_id())
  WITH CHECK (sender_id = auth.uid());

CREATE POLICY chat_messages_delete ON chat_messages FOR DELETE TO authenticated
  USING (sender_id = auth.uid() AND organization_id = get_auth_org_id());

-- ═══════════════════════════════════════════════════════════════════════════════
-- 2. EVENT CHANNELS — link events to chat channels (auto-created per event)
-- ═══════════════════════════════════════════════════════════════════════════════

ALTER TABLE chat_channels
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS channel_type text DEFAULT 'general'
    CHECK (channel_type IN ('general','event','team','announcement'));

CREATE INDEX IF NOT EXISTS idx_chat_channels_event ON chat_channels(event_id) WHERE event_id IS NOT NULL;

-- ═══════════════════════════════════════════════════════════════════════════════
-- 3. RUNSHEET / RUN OF SHOW
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS event_runsheet_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id        uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  operation_plan_id uuid REFERENCES event_operation_plans(id) ON DELETE SET NULL,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  title           text NOT NULL,
  description     text,
  scheduled_start timestamptz NOT NULL,
  scheduled_end   timestamptz NOT NULL,
  actual_start    timestamptz,
  actual_end      timestamptz,
  location        text,
  category        text DEFAULT 'general'
    CHECK (category IN ('ceremony','keynote','breakout','setup','teardown',
                        'catering','av_tech','logistics','entertainment',
                        'registration','networking','break','general','custom')),
  responsible_staff_id uuid REFERENCES profiles(id),
  status          text DEFAULT 'upcoming'
    CHECK (status IN ('upcoming','in_progress','completed','delayed','skipped','cancelled')),
  sort_order      int DEFAULT 0,
  notes           text,
  is_milestone     boolean DEFAULT false,
  depends_on_id   uuid REFERENCES event_runsheet_items(id) ON DELETE SET NULL,
  created_by      uuid NOT NULL REFERENCES profiles(id),
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_runsheet_event ON event_runsheet_items(event_id, scheduled_start);

ALTER TABLE event_runsheet_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY runsheet_select ON event_runsheet_items FOR SELECT TO authenticated
  USING (organization_id = get_auth_org_id());

CREATE POLICY runsheet_insert ON event_runsheet_items FOR INSERT TO authenticated
  WITH CHECK (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE POLICY runsheet_update ON event_runsheet_items FOR UPDATE TO authenticated
  USING (organization_id = get_auth_org_id())
  WITH CHECK (organization_id = get_auth_org_id());

CREATE POLICY runsheet_delete ON event_runsheet_items FOR DELETE TO authenticated
  USING (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE TRIGGER set_updated_at_runsheet BEFORE UPDATE ON event_runsheet_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ═══════════════════════════════════════════════════════════════════════════════
-- 4. SPONSOR MANAGEMENT
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS event_sponsors (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id        uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  company_name    text NOT NULL,
  contact_name    text,
  contact_email   text,
  contact_phone   text,
  tier            text DEFAULT 'custom'
    CHECK (tier IN ('title','platinum','gold','silver','bronze','media','in_kind','custom')),
  package_value   numeric(12,2) DEFAULT 0,
  amount_received numeric(12,2) DEFAULT 0,
  status          text DEFAULT 'prospect'
    CHECK (status IN ('prospect','pitched','negotiating','confirmed','fulfilled','lost')),
  logo_url        text,
  contract_url    text,
  notes           text,
  created_by      uuid NOT NULL REFERENCES profiles(id),
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_sponsors_event ON event_sponsors(event_id);

ALTER TABLE event_sponsors ENABLE ROW LEVEL SECURITY;

CREATE POLICY sponsors_select ON event_sponsors FOR SELECT TO authenticated
  USING (organization_id = get_auth_org_id());

CREATE POLICY sponsors_insert ON event_sponsors FOR INSERT TO authenticated
  WITH CHECK (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE POLICY sponsors_update ON event_sponsors FOR UPDATE TO authenticated
  USING (organization_id = get_auth_org_id())
  WITH CHECK (organization_id = get_auth_org_id());

CREATE POLICY sponsors_delete ON event_sponsors FOR DELETE TO authenticated
  USING (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE TRIGGER set_updated_at_sponsors BEFORE UPDATE ON event_sponsors
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Sponsor deliverables (what was promised to the sponsor)
CREATE TABLE IF NOT EXISTS sponsor_deliverables (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_id      uuid NOT NULL REFERENCES event_sponsors(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  title           text NOT NULL,
  description     text,
  category        text DEFAULT 'other'
    CHECK (category IN ('logo_placement','booth','speaking_slot','branded_material',
                        'social_media','email_blast','banner','program_listing',
                        'vip_access','naming_rights','other')),
  status          text DEFAULT 'pending'
    CHECK (status IN ('pending','in_progress','delivered','verified')),
  due_date        date,
  completed_at    timestamptz,
  notes           text,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

ALTER TABLE sponsor_deliverables ENABLE ROW LEVEL SECURITY;

CREATE POLICY sponsor_del_select ON sponsor_deliverables FOR SELECT TO authenticated
  USING (organization_id = get_auth_org_id());

CREATE POLICY sponsor_del_insert ON sponsor_deliverables FOR INSERT TO authenticated
  WITH CHECK (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE POLICY sponsor_del_update ON sponsor_deliverables FOR UPDATE TO authenticated
  USING (organization_id = get_auth_org_id())
  WITH CHECK (organization_id = get_auth_org_id());

CREATE POLICY sponsor_del_delete ON sponsor_deliverables FOR DELETE TO authenticated
  USING (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE TRIGGER set_updated_at_sponsor_del BEFORE UPDATE ON sponsor_deliverables
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ═══════════════════════════════════════════════════════════════════════════════
-- 5. IN-APP NOTIFICATIONS
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS notifications (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  user_id         uuid NOT NULL REFERENCES profiles(id),
  title           text NOT NULL,
  body            text,
  type            text DEFAULT 'info'
    CHECK (type IN ('info','task_assigned','task_completed','shortage_alert',
                    'approval_needed','approval_resolved','chat_mention',
                    'event_update','deadline_approaching','sponsor_update',
                    'checklist_update','team_assignment','system')),
  entity_type     text,
  entity_id       uuid,
  is_read         boolean DEFAULT false,
  read_at         timestamptz,
  action_url      text,
  created_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY notifications_select ON notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY notifications_update ON notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY notifications_insert ON notifications FOR INSERT TO authenticated
  WITH CHECK (organization_id = get_auth_org_id());

-- ═══════════════════════════════════════════════════════════════════════════════
-- 6. RISK REGISTER
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS event_risks (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id        uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  title           text NOT NULL,
  description     text,
  category        text DEFAULT 'operational'
    CHECK (category IN ('operational','financial','weather','safety','technical',
                        'vendor','legal','reputational','logistics','other')),
  likelihood      int NOT NULL CHECK (likelihood BETWEEN 1 AND 5),
  impact          int NOT NULL CHECK (impact BETWEEN 1 AND 5),
  risk_score      int GENERATED ALWAYS AS (likelihood * impact) STORED,
  mitigation_plan text,
  contingency_plan text,
  owner_id        uuid REFERENCES profiles(id),
  status          text DEFAULT 'identified'
    CHECK (status IN ('identified','mitigating','accepted','resolved','occurred')),
  resolved_at     timestamptz,
  created_by      uuid NOT NULL REFERENCES profiles(id),
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_risks_event ON event_risks(event_id);

ALTER TABLE event_risks ENABLE ROW LEVEL SECURITY;

CREATE POLICY risks_select ON event_risks FOR SELECT TO authenticated
  USING (organization_id = get_auth_org_id());

CREATE POLICY risks_insert ON event_risks FOR INSERT TO authenticated
  WITH CHECK (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE POLICY risks_update ON event_risks FOR UPDATE TO authenticated
  USING (organization_id = get_auth_org_id())
  WITH CHECK (organization_id = get_auth_org_id());

CREATE POLICY risks_delete ON event_risks FOR DELETE TO authenticated
  USING (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE TRIGGER set_updated_at_risks BEFORE UPDATE ON event_risks
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ═══════════════════════════════════════════════════════════════════════════════
-- 7. EVENT DOCUMENTS (shared files per event — SOPs, contracts, permits)
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS event_documents (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id        uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  title           text NOT NULL,
  file_url        text NOT NULL,
  file_name       text NOT NULL,
  file_size       int,
  mime_type       text,
  category        text DEFAULT 'general'
    CHECK (category IN ('contract','permit','insurance','floor_plan','sop',
                        'runbook','creative','invoice','receipt','general')),
  uploaded_by     uuid NOT NULL REFERENCES profiles(id),
  notes           text,
  created_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_event_docs ON event_documents(event_id);

ALTER TABLE event_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY event_docs_select ON event_documents FOR SELECT TO authenticated
  USING (organization_id = get_auth_org_id());

CREATE POLICY event_docs_insert ON event_documents FOR INSERT TO authenticated
  WITH CHECK (organization_id = get_auth_org_id());

CREATE POLICY event_docs_update ON event_documents FOR UPDATE TO authenticated
  USING (organization_id = get_auth_org_id())
  WITH CHECK (organization_id = get_auth_org_id());

CREATE POLICY event_docs_delete ON event_documents FOR DELETE TO authenticated
  USING (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

-- ═══════════════════════════════════════════════════════════════════════════════
-- 8. VENDOR CONTRACTS (extends vendor tracking)
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS vendor_contracts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id       uuid NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  event_id        uuid REFERENCES events(id) ON DELETE SET NULL,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  title           text NOT NULL,
  contract_value  numeric(12,2),
  paid_amount     numeric(12,2) DEFAULT 0,
  payment_terms   text,
  start_date      date,
  end_date        date,
  document_url    text,
  status          text DEFAULT 'draft'
    CHECK (status IN ('draft','sent','signed','active','completed','cancelled')),
  notes           text,
  created_by      uuid NOT NULL REFERENCES profiles(id),
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

ALTER TABLE vendor_contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY vendor_contracts_select ON vendor_contracts FOR SELECT TO authenticated
  USING (organization_id = get_auth_org_id());

CREATE POLICY vendor_contracts_insert ON vendor_contracts FOR INSERT TO authenticated
  WITH CHECK (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE POLICY vendor_contracts_update ON vendor_contracts FOR UPDATE TO authenticated
  USING (organization_id = get_auth_org_id())
  WITH CHECK (organization_id = get_auth_org_id());

CREATE POLICY vendor_contracts_delete ON vendor_contracts FOR DELETE TO authenticated
  USING (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE TRIGGER set_updated_at_vendor_contracts BEFORE UPDATE ON vendor_contracts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ═══════════════════════════════════════════════════════════════════════════════
-- 9. POST-EVENT SURVEYS / FEEDBACK
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS event_surveys (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id        uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  title           text NOT NULL DEFAULT 'Event Feedback',
  questions       jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active       boolean DEFAULT false,
  created_by      uuid NOT NULL REFERENCES profiles(id),
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS event_survey_responses (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id       uuid NOT NULL REFERENCES event_surveys(id) ON DELETE CASCADE,
  event_id        uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  respondent_name text,
  respondent_email text,
  answers         jsonb NOT NULL DEFAULT '{}'::jsonb,
  nps_score       int CHECK (nps_score IS NULL OR (nps_score BETWEEN 0 AND 10)),
  submitted_at    timestamptz DEFAULT now()
);

ALTER TABLE event_surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_survey_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY surveys_select ON event_surveys FOR SELECT TO authenticated
  USING (organization_id = get_auth_org_id());

CREATE POLICY surveys_insert ON event_surveys FOR INSERT TO authenticated
  WITH CHECK (organization_id = get_auth_org_id() AND get_auth_role() IN ('super_admin','event_manager'));

CREATE POLICY surveys_update ON event_surveys FOR UPDATE TO authenticated
  USING (organization_id = get_auth_org_id())
  WITH CHECK (organization_id = get_auth_org_id());

-- Survey responses: allow anon insert for public feedback links
CREATE POLICY survey_responses_select ON event_survey_responses FOR SELECT TO authenticated
  USING (organization_id = get_auth_org_id());

CREATE POLICY survey_responses_insert_auth ON event_survey_responses FOR INSERT TO authenticated
  WITH CHECK (organization_id = get_auth_org_id());

CREATE POLICY survey_responses_insert_anon ON event_survey_responses FOR INSERT TO anon
  WITH CHECK (true);

GRANT INSERT ON event_survey_responses TO anon;
GRANT SELECT ON event_surveys TO anon;

CREATE TRIGGER set_updated_at_surveys BEFORE UPDATE ON event_surveys
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
