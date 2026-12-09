-- 032: Projects
--
-- A project is a container for work that is NOT tied to an event: it has its own
-- members, workflow steps, custom fields, close requirements and (later) a chat
-- channel. Events remain the event-operations entity; the two are independent,
-- with an optional link for projects that support a specific event.
--
-- BREAKING-ish: section G makes event_tasks.event_id nullable. A project task
-- has no event, so the column cannot stay NOT NULL. Existing rows are untouched.

-- ---------------------------------------------------------------------------
-- A) projects
-- ---------------------------------------------------------------------------

CREATE TABLE public.projects (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name             text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 30),
  -- Short handle shown on task ids, e.g. "WR" for "website redesign".
  code             text NOT NULL CHECK (char_length(code) BETWEEN 1 AND 30),
  description      text CHECK (description IS NULL OR char_length(description) <= 100),
  color            text NOT NULL DEFAULT '#64748b',
  status           text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'completed')),
  -- Optional: a project that exists to support one event.
  event_id         uuid REFERENCES public.events(id) ON DELETE SET NULL,
  chat_enabled     boolean NOT NULL DEFAULT false,
  created_by       uuid NOT NULL REFERENCES public.profiles(id),
  archived_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, code)
);

CREATE INDEX idx_projects_org ON public.projects(organization_id) WHERE archived_at IS NULL;
CREATE INDEX idx_projects_event ON public.projects(event_id);

CREATE TRIGGER trg_projects_updated
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- B) project_members
-- ---------------------------------------------------------------------------

CREATE TABLE public.project_members (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id       uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  profile_id       uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role             text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member', 'viewer')),
  added_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, profile_id)
);

CREATE INDEX idx_project_members_project ON public.project_members(project_id);
CREATE INDEX idx_project_members_profile ON public.project_members(profile_id);


-- ---------------------------------------------------------------------------
-- C) project_steps  (the project's own workflow)
-- ---------------------------------------------------------------------------

CREATE TABLE public.project_steps (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id       uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name             text NOT NULL,
  color            text NOT NULL DEFAULT '#f59e0b',
  sort_order       integer NOT NULL DEFAULT 0,

  -- Accountability
  owner_id         uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  owner_mode       text NOT NULL DEFAULT 'single' CHECK (owner_mode IN ('single', 'any_member', 'all_members')),

  -- Time limit; pick_at_runtime defers the value to whoever starts the step
  time_limit_minutes integer CHECK (time_limit_minutes IS NULL OR time_limit_minutes >= 0),
  pick_at_runtime  boolean NOT NULL DEFAULT false,

  allow_reopen     boolean NOT NULL DEFAULT true,
  -- When true the step uses its own close requirements instead of the project's
  override_validation boolean NOT NULL DEFAULT false,
  approval_on_entry boolean NOT NULL DEFAULT false,

  -- NULL means "nothing — this is the last step"
  next_step_id     uuid REFERENCES public.project_steps(id) ON DELETE SET NULL,

  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (next_step_id IS NULL OR next_step_id <> id)
);

CREATE INDEX idx_project_steps_project ON public.project_steps(project_id, sort_order);

CREATE TRIGGER trg_project_steps_updated
  BEFORE UPDATE ON public.project_steps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- Approvers required to enter a step (when approval_on_entry is true)
CREATE TABLE public.project_step_approvers (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  step_id          uuid NOT NULL REFERENCES public.project_steps(id) ON DELETE CASCADE,
  approver_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (step_id, approver_id)
);

CREATE INDEX idx_project_step_approvers_step ON public.project_step_approvers(step_id);


-- ---------------------------------------------------------------------------
-- D) project_custom_fields
-- ---------------------------------------------------------------------------

CREATE TABLE public.project_custom_fields (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id       uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  label            text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 30),
  field_key        text NOT NULL,
  field_type       text NOT NULL DEFAULT 'text' CHECK (field_type IN (
                     'text', 'number', 'yes_no', 'dropdown', 'multiple_choice',
                     'date', 'date_time', 'decimal', 'link', 'upload', 'link_with_master')),
  options          jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_required      boolean NOT NULL DEFAULT false,
  sort_order       integer NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, field_key)
);

CREATE INDEX idx_project_custom_fields_project ON public.project_custom_fields(project_id, sort_order);

CREATE TRIGGER trg_project_custom_fields_updated
  BEFORE UPDATE ON public.project_custom_fields
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- E) project_validation  (close requirements, one row per project)
-- ---------------------------------------------------------------------------

CREATE TABLE public.project_validation (
  project_id       uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  close_geo_location  text NOT NULL DEFAULT 'hidden' CHECK (close_geo_location  IN ('hidden','optional','required')),
  close_attachment    text NOT NULL DEFAULT 'hidden' CHECK (close_attachment    IN ('hidden','optional','required')),
  close_comment       text NOT NULL DEFAULT 'hidden' CHECK (close_comment       IN ('hidden','optional','required')),
  close_image_capture text NOT NULL DEFAULT 'hidden' CHECK (close_image_capture IN ('hidden','optional','required')),
  allow_multiple_photos boolean NOT NULL DEFAULT true,
  camera_only           boolean NOT NULL DEFAULT false,

  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_project_validation_updated
  BEFORE UPDATE ON public.project_validation
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- Per-step override of the project's close requirements
CREATE TABLE public.project_step_validation (
  step_id          uuid PRIMARY KEY REFERENCES public.project_steps(id) ON DELETE CASCADE,
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  close_geo_location  text NOT NULL DEFAULT 'hidden' CHECK (close_geo_location  IN ('hidden','optional','required')),
  close_attachment    text NOT NULL DEFAULT 'hidden' CHECK (close_attachment    IN ('hidden','optional','required')),
  close_comment       text NOT NULL DEFAULT 'hidden' CHECK (close_comment       IN ('hidden','optional','required')),
  close_image_capture text NOT NULL DEFAULT 'hidden' CHECK (close_image_capture IN ('hidden','optional','required')),
  allow_multiple_photos boolean NOT NULL DEFAULT true,
  camera_only           boolean NOT NULL DEFAULT false,

  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_project_step_validation_updated
  BEFORE UPDATE ON public.project_step_validation
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- F) project_templates  (ready-made structures offered in the create flow)
-- ---------------------------------------------------------------------------

CREATE TABLE public.project_templates (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- NULL organization_id = a system template visible to every org
  organization_id  uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  name             text NOT NULL,
  category         text,
  description      text,
  icon             text,
  -- [{ name, color, tasks: [{ title, priority }] }]
  steps            jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_system        boolean NOT NULL DEFAULT false,
  sort_order       integer NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_project_templates_org ON public.project_templates(organization_id, sort_order);


-- ---------------------------------------------------------------------------
-- G) event_tasks: attach to a project, and allow tasks with no event
-- ---------------------------------------------------------------------------

ALTER TABLE public.event_tasks
  ADD COLUMN IF NOT EXISTS project_id      uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS project_step_id uuid REFERENCES public.project_steps(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_event_tasks_project ON public.event_tasks(project_id)
  WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_event_tasks_project_step ON public.event_tasks(project_step_id);

-- A project task belongs to no event, so event_id can no longer be mandatory.
-- Existing rows keep their event_id; nothing is rewritten.
ALTER TABLE public.event_tasks ALTER COLUMN event_id DROP NOT NULL;

-- Every task must hang off exactly one of an event or a project (or a bare
-- standalone task, which is allowed). This only forbids the nonsensical case
-- of a row claiming both.
ALTER TABLE public.event_tasks
  ADD CONSTRAINT event_tasks_event_xor_project
  CHECK (event_id IS NULL OR project_id IS NULL);


-- ---------------------------------------------------------------------------
-- G2) Chat channels and project connections
--
-- A minimal channel table so a project can link to a conversation now. The
-- Inbox module will extend this with messages, threads and reads; it is kept
-- deliberately small here so the two do not fight over the same shape.
-- ---------------------------------------------------------------------------

CREATE TABLE public.chat_channels (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name             text NOT NULL,
  visibility       text NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
  created_by       uuid NOT NULL REFERENCES public.profiles(id),
  archived_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, name)
);

CREATE INDEX idx_chat_channels_org ON public.chat_channels(organization_id) WHERE archived_at IS NULL;

CREATE TRIGGER trg_chat_channels_updated
  BEFORE UPDATE ON public.chat_channels
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


CREATE TABLE public.chat_channel_members (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  channel_id       uuid NOT NULL REFERENCES public.chat_channels(id) ON DELETE CASCADE,
  profile_id       uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (channel_id, profile_id)
);

CREATE INDEX idx_chat_channel_members_channel ON public.chat_channel_members(channel_id);


-- A project links to at most one channel. Members are merged on link.
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS chat_channel_id uuid REFERENCES public.chat_channels(id) ON DELETE SET NULL;


-- Scheduled digests posted into the linked channel.
CREATE TABLE public.project_channel_reports (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id       uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  report_type      text NOT NULL CHECK (report_type IN ('tasks_summary', 'overdue')),
  is_enabled       boolean NOT NULL DEFAULT false,
  -- 0 = Sunday .. 6 = Saturday
  days             smallint[] NOT NULL DEFAULT '{1}',
  send_at          time NOT NULL DEFAULT '10:00',
  timezone         text NOT NULL DEFAULT 'Asia/Kolkata',
  notification     text NOT NULL DEFAULT 'quiet' CHECK (notification IN ('quiet', 'notify_channel')),
  -- Overdue report only: also @-mention the people who are late
  notify_assignees boolean NOT NULL DEFAULT false,
  last_sent_at     timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, report_type)
);

CREATE INDEX idx_project_channel_reports_project ON public.project_channel_reports(project_id);

CREATE TRIGGER trg_project_channel_reports_updated
  BEFORE UPDATE ON public.project_channel_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- H) Row level security
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  t text;
BEGIN
  -- Project configuration: read by the org, written by admins and event managers.
  FOREACH t IN ARRAY ARRAY[
    'projects', 'project_members', 'project_steps', 'project_step_approvers',
    'project_custom_fields', 'project_validation', 'project_step_validation',
    'chat_channels', 'chat_channel_members', 'project_channel_reports'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT USING (organization_id = public.get_auth_org_id())',
      t || '_select', t);

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN (''super_admin'', ''event_manager''))',
      t || '_insert', t);

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN (''super_admin'', ''event_manager''))',
      t || '_update', t);

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN (''super_admin'', ''event_manager''))',
      t || '_delete', t);
  END LOOP;
END $$;

-- Templates: system rows are readable by everyone; org rows by their own org.
ALTER TABLE public.project_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY project_templates_select ON public.project_templates
  FOR SELECT USING (is_system = true OR organization_id = public.get_auth_org_id());

CREATE POLICY project_templates_insert ON public.project_templates
  FOR INSERT WITH CHECK (
    organization_id = public.get_auth_org_id()
    AND public.get_auth_role() IN ('super_admin', 'event_manager')
  );

CREATE POLICY project_templates_update ON public.project_templates
  FOR UPDATE USING (
    organization_id = public.get_auth_org_id()
    AND public.get_auth_role() IN ('super_admin', 'event_manager')
  );

CREATE POLICY project_templates_delete ON public.project_templates
  FOR DELETE USING (
    organization_id = public.get_auth_org_id()
    AND public.get_auth_role() IN ('super_admin', 'event_manager')
  );


-- ---------------------------------------------------------------------------
-- I) Seed system project templates
--    Named for event operations, since that is this product's domain.
--    Replace or add org-specific templates at any time.
-- ---------------------------------------------------------------------------

INSERT INTO public.project_templates (organization_id, name, category, description, icon, is_system, sort_order, steps)
VALUES
  (NULL, 'Event Launch Plan', 'Event operations',
   'Take an event from brief to go-live with a reviewed checklist.', 'rocket', true, 1,
   '[{"name":"Brief & budget","color":"#64748b","tasks":[{"title":"Confirm objectives and budget","priority":"high"},{"title":"Lock the date and city","priority":"high"}]},
     {"name":"Venue & vendors","color":"#3b82f6","tasks":[{"title":"Shortlist venues","priority":"medium"},{"title":"Collect vendor quotes","priority":"medium"}]},
     {"name":"Build & rehearse","color":"#f59e0b","tasks":[{"title":"Prepare run sheet","priority":"high"}]},
     {"name":"Go live","color":"#10b981","tasks":[{"title":"On-site readiness check","priority":"critical"}]}]'::jsonb),

  (NULL, 'Sponsor & Partner Onboarding', 'Revenue',
   'Move a sponsor from signed to delivered without dropped commitments.', 'handshake', true, 2,
   '[{"name":"Agreement","color":"#64748b","tasks":[{"title":"Countersign the agreement","priority":"high"}]},
     {"name":"Assets","color":"#3b82f6","tasks":[{"title":"Collect logos and copy","priority":"medium"}]},
     {"name":"Delivery","color":"#f59e0b","tasks":[{"title":"Place branding on site","priority":"high"}]},
     {"name":"Report back","color":"#10b981","tasks":[{"title":"Send the post-event report","priority":"medium"}]}]'::jsonb),

  (NULL, 'Vendor Procurement', 'Operations',
   'Standardise sourcing, approval and payment for a supplier.', 'package', true, 3,
   '[{"name":"Requirement","color":"#64748b","tasks":[{"title":"Write the specification","priority":"medium"}]},
     {"name":"Quotes","color":"#3b82f6","tasks":[{"title":"Gather three quotes","priority":"medium"}]},
     {"name":"Approval","color":"#f59e0b","tasks":[{"title":"Get budget sign-off","priority":"high"}]},
     {"name":"Delivery & payment","color":"#10b981","tasks":[{"title":"Confirm delivery and release payment","priority":"high"}]}]'::jsonb),

  (NULL, 'Post-Event Wrap-up', 'Reporting',
   'Close the books and capture what to repeat next time.', 'clipboard-check', true, 4,
   '[{"name":"Reconcile","color":"#64748b","tasks":[{"title":"Reconcile actual spend","priority":"high"}]},
     {"name":"Report","color":"#3b82f6","tasks":[{"title":"Publish the P&L summary","priority":"high"}]},
     {"name":"Retrospective","color":"#f59e0b","tasks":[{"title":"Run the team retro","priority":"medium"}]},
     {"name":"Archive","color":"#10b981","tasks":[{"title":"Archive assets and learnings","priority":"low"}]}]'::jsonb);
