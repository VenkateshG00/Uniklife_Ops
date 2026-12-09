-- 029: Task Module
-- Backs the Tasks module UI (stages, tags, categories, priorities, custom fields,
-- checklists, comments, attachments, followers, recurrence, import/export logs).
--
-- Everything here is additive. The only change to an existing table is a set of
-- nullable ADD COLUMN statements on event_tasks in section H.
-- Section K is OPTIONAL and relaxes a NOT NULL constraint — read it before applying.

-- ---------------------------------------------------------------------------
-- A) Shared helpers
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ---------------------------------------------------------------------------
-- B) Workflow stages  (Settings -> Workflow -> General -> Stages)
-- ---------------------------------------------------------------------------

CREATE TABLE public.task_stages (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name             text NOT NULL,
  color            text NOT NULL DEFAULT '#64748b',
  -- Stage type, not the status name. Closed stages may require approval on entry.
  category         text NOT NULL DEFAULT 'open' CHECK (category IN ('open', 'closed', 'reopen')),
  sort_order       integer NOT NULL DEFAULT 0,
  requires_approval boolean NOT NULL DEFAULT false,
  is_system        boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, name)
);

CREATE INDEX idx_task_stages_org ON public.task_stages(organization_id, sort_order);

CREATE TRIGGER trg_task_stages_updated
  BEFORE UPDATE ON public.task_stages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- Approvers attached to a closed stage ("+ Add Approver")
CREATE TABLE public.task_stage_approvers (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  stage_id         uuid NOT NULL REFERENCES public.task_stages(id) ON DELETE CASCADE,
  approver_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (stage_id, approver_id)
);

CREATE INDEX idx_task_stage_approvers_stage ON public.task_stage_approvers(stage_id);


-- ---------------------------------------------------------------------------
-- C) Categories, tags, priorities  (Settings -> Workflow)
-- ---------------------------------------------------------------------------

CREATE TABLE public.task_categories (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name             text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 50),
  description      text CHECK (description IS NULL OR char_length(description) <= 75),
  color            text NOT NULL DEFAULT '#ef4444',
  sort_order       integer NOT NULL DEFAULT 0,
  is_system        boolean NOT NULL DEFAULT false,
  created_by       uuid REFERENCES auth.users(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, name)
);

CREATE INDEX idx_task_categories_org ON public.task_categories(organization_id, sort_order);

CREATE TRIGGER trg_task_categories_updated
  BEFORE UPDATE ON public.task_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


CREATE TABLE public.task_tags (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name             text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 50),
  description      text CHECK (description IS NULL OR char_length(description) <= 75),
  color            text NOT NULL DEFAULT '#6366f1',
  sort_order       integer NOT NULL DEFAULT 0,
  created_by       uuid REFERENCES auth.users(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, name)
);

CREATE INDEX idx_task_tags_org ON public.task_tags(organization_id, sort_order);

CREATE TRIGGER trg_task_tags_updated
  BEFORE UPDATE ON public.task_tags
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- Display configuration for priority levels. event_tasks.priority stays a text
-- column; `slug` is what it matches on, so this table only controls label,
-- colour and ordering in the UI.
CREATE TABLE public.task_priorities (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  slug             text NOT NULL,
  name             text NOT NULL,
  color            text NOT NULL DEFAULT '#f59e0b',
  sort_order       integer NOT NULL DEFAULT 0,
  is_system        boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, slug)
);

CREATE INDEX idx_task_priorities_org ON public.task_priorities(organization_id, sort_order);

CREATE TRIGGER trg_task_priorities_updated
  BEFORE UPDATE ON public.task_priorities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- D) Custom fields  (Settings -> Fields)
-- ---------------------------------------------------------------------------

CREATE TABLE public.task_custom_fields (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  scope            text NOT NULL DEFAULT 'task' CHECK (scope IN ('task', 'project')),
  label            text NOT NULL,
  field_key        text NOT NULL,
  field_type       text NOT NULL DEFAULT 'text'
                   CHECK (field_type IN ('text', 'number', 'date', 'select', 'multiselect', 'checkbox', 'url')),
  options          jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_required_on_close boolean NOT NULL DEFAULT false,
  sort_order       integer NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, scope, field_key)
);

CREATE INDEX idx_task_custom_fields_org ON public.task_custom_fields(organization_id, scope, sort_order);

CREATE TRIGGER trg_task_custom_fields_updated
  BEFORE UPDATE ON public.task_custom_fields
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- E) Workspace settings  (one row per org)
--    Close requirements + repeated-task calendar defaults
-- ---------------------------------------------------------------------------

CREATE TABLE public.task_workspace_settings (
  organization_id  uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,

  allow_reopen_closed boolean NOT NULL DEFAULT true,

  -- Each is hidden | optional | required
  close_geo_location  text NOT NULL DEFAULT 'hidden' CHECK (close_geo_location IN ('hidden','optional','required')),
  close_attachment    text NOT NULL DEFAULT 'hidden' CHECK (close_attachment   IN ('hidden','optional','required')),
  close_comment       text NOT NULL DEFAULT 'hidden' CHECK (close_comment      IN ('hidden','optional','required')),
  close_image_capture text NOT NULL DEFAULT 'hidden' CHECK (close_image_capture IN ('hidden','optional','required')),
  close_allow_multiple_photos boolean NOT NULL DEFAULT true,
  close_camera_only           boolean NOT NULL DEFAULT false,

  -- Repeated task calendar defaults
  repeat_skip_on_holiday  boolean NOT NULL DEFAULT false,
  repeat_skip_on_week_off boolean NOT NULL DEFAULT false,
  repeat_skip_on_leave    boolean NOT NULL DEFAULT false,
  repeat_fallback         text NOT NULL DEFAULT 'skip'
                          CHECK (repeat_fallback IN ('skip', 'previous_working_day', 'next_working_day')),
  -- create_plus_offset: due = create time + offset hours/days
  -- schedule_date:      due = the schedule date itself
  repeat_due_mode         text NOT NULL DEFAULT 'create_plus_offset'
                          CHECK (repeat_due_mode IN ('create_plus_offset', 'schedule_date')),

  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_task_workspace_settings_updated
  BEFORE UPDATE ON public.task_workspace_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- F) Task children: checklist, comments, attachments, followers, tag links
-- ---------------------------------------------------------------------------

CREATE TABLE public.task_checklist_items (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  task_id          uuid NOT NULL REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  title            text NOT NULL,
  is_done          boolean NOT NULL DEFAULT false,
  sort_order       integer NOT NULL DEFAULT 0,
  completed_at     timestamptz,
  completed_by     uuid REFERENCES auth.users(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_task_checklist_task ON public.task_checklist_items(task_id, sort_order);

CREATE TRIGGER trg_task_checklist_updated
  BEFORE UPDATE ON public.task_checklist_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


CREATE TABLE public.task_comments (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  task_id          uuid NOT NULL REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  author_id        uuid NOT NULL REFERENCES auth.users(id),
  body             text NOT NULL CHECK (char_length(body) > 0),
  -- Internal notes are visible to the org team only.
  is_internal      boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_task_comments_task ON public.task_comments(task_id, created_at DESC);

CREATE TRIGGER trg_task_comments_updated
  BEFORE UPDATE ON public.task_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- @mentions inside a comment; mentioned users get CC'd on the task.
CREATE TABLE public.task_comment_mentions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  comment_id       uuid NOT NULL REFERENCES public.task_comments(id) ON DELETE CASCADE,
  mentioned_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (comment_id, mentioned_id)
);

CREATE INDEX idx_task_comment_mentions_user ON public.task_comment_mentions(mentioned_id);


CREATE TABLE public.task_attachments (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  task_id          uuid NOT NULL REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  file_url         text NOT NULL,
  file_name        text NOT NULL,
  file_size        integer CHECK (file_size IS NULL OR file_size >= 0),
  mime_type        text,
  -- Set when the file was captured to satisfy a close requirement.
  captured_on_close boolean NOT NULL DEFAULT false,
  uploaded_by      uuid NOT NULL REFERENCES auth.users(id),
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_task_attachments_task ON public.task_attachments(task_id, created_at DESC);


-- Backs the "Following" tab on My Tasks.
CREATE TABLE public.task_followers (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  task_id          uuid NOT NULL REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  follower_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (task_id, follower_id)
);

CREATE INDEX idx_task_followers_user ON public.task_followers(follower_id);


CREATE TABLE public.task_tag_links (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  task_id          uuid NOT NULL REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  tag_id           uuid NOT NULL REFERENCES public.task_tags(id) ON DELETE CASCADE,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (task_id, tag_id)
);

CREATE INDEX idx_task_tag_links_tag ON public.task_tag_links(tag_id);


-- ---------------------------------------------------------------------------
-- G) Recurrence  (Repeated Tasks page)
-- ---------------------------------------------------------------------------

CREATE TABLE public.repeated_task_templates (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name             text NOT NULL,
  description      text,

  frequency        text NOT NULL DEFAULT 'weekly'
                   CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly', 'custom')),
  interval_count   integer NOT NULL DEFAULT 1 CHECK (interval_count > 0),
  -- 0 = Sunday .. 6 = Saturday, for weekly schedules
  weekdays         smallint[] NOT NULL DEFAULT '{}',
  day_of_month     smallint CHECK (day_of_month IS NULL OR day_of_month BETWEEN 1 AND 31),
  month_of_year    smallint CHECK (month_of_year IS NULL OR month_of_year BETWEEN 1 AND 12),

  starts_on        date NOT NULL DEFAULT CURRENT_DATE,
  ends_on          date,
  create_time      time,

  -- Defaults applied to each generated task
  priority         text NOT NULL DEFAULT 'medium' CHECK (priority IN ('critical','high','medium','low')),
  category_id      uuid REFERENCES public.task_categories(id) ON DELETE SET NULL,
  assigned_to_id   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_id         uuid REFERENCES public.events(id) ON DELETE CASCADE,

  -- Overrides task_workspace_settings.repeat_due_mode when set
  due_mode         text CHECK (due_mode IS NULL OR due_mode IN ('create_plus_offset', 'schedule_date')),
  due_offset_hours integer CHECK (due_offset_hours IS NULL OR due_offset_hours >= 0),

  is_archived      boolean NOT NULL DEFAULT false,
  last_generated_at timestamptz,
  next_run_at      timestamptz,

  created_by       uuid NOT NULL REFERENCES auth.users(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),

  CHECK (ends_on IS NULL OR ends_on >= starts_on)
);

CREATE INDEX idx_repeated_templates_org ON public.repeated_task_templates(organization_id);
CREATE INDEX idx_repeated_templates_due ON public.repeated_task_templates(next_run_at)
  WHERE is_archived = false;

CREATE TRIGGER trg_repeated_templates_updated
  BEFORE UPDATE ON public.repeated_task_templates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- Audit of tasks produced by a recurrence template.
CREATE TABLE public.repeated_task_runs (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  template_id      uuid NOT NULL REFERENCES public.repeated_task_templates(id) ON DELETE CASCADE,
  generated_task_id uuid REFERENCES public.event_tasks(id) ON DELETE SET NULL,
  scheduled_for    timestamptz NOT NULL,
  generated_at     timestamptz NOT NULL DEFAULT now(),
  skipped_reason   text,
  UNIQUE (template_id, scheduled_for)
);

CREATE INDEX idx_repeated_runs_template ON public.repeated_task_runs(template_id, scheduled_for DESC);


-- ---------------------------------------------------------------------------
-- H) event_tasks additions
-- ---------------------------------------------------------------------------

ALTER TABLE public.event_tasks
  ADD COLUMN IF NOT EXISTS parent_task_id uuid REFERENCES public.event_tasks(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS stage_id       uuid REFERENCES public.task_stages(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS category_id    uuid REFERENCES public.task_categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS repeated_template_id uuid REFERENCES public.repeated_task_templates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS custom_field_values jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Soft delete, so the Trash page has something to show.
  ADD COLUMN IF NOT EXISTS deleted_at     timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by     uuid REFERENCES auth.users(id);

CREATE INDEX IF NOT EXISTS idx_event_tasks_parent  ON public.event_tasks(parent_task_id);
CREATE INDEX IF NOT EXISTS idx_event_tasks_stage   ON public.event_tasks(stage_id);
CREATE INDEX IF NOT EXISTS idx_event_tasks_live    ON public.event_tasks(organization_id)
  WHERE deleted_at IS NULL;


-- ---------------------------------------------------------------------------
-- I) Import / export log
-- ---------------------------------------------------------------------------

CREATE TABLE public.task_io_logs (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  direction        text NOT NULL CHECK (direction IN ('import', 'export')),
  performed_by     uuid NOT NULL REFERENCES auth.users(id),
  file_name        text,
  row_count        integer CHECK (row_count IS NULL OR row_count >= 0),
  status           text NOT NULL DEFAULT 'completed'
                   CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  info             text,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_task_io_logs_org ON public.task_io_logs(organization_id, created_at DESC);


-- ---------------------------------------------------------------------------
-- J) Row level security
--    Read: anyone in the org. Write: admins for workspace configuration,
--    any org member for their own task content.
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  t text;
BEGIN
  -- Workspace configuration: read by all, written by admins only.
  FOREACH t IN ARRAY ARRAY[
    'task_stages', 'task_stage_approvers', 'task_categories', 'task_tags',
    'task_priorities', 'task_custom_fields', 'task_workspace_settings',
    'repeated_task_templates'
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

  -- Task content: any member of the org may read and write.
  FOREACH t IN ARRAY ARRAY[
    'task_checklist_items', 'task_comments', 'task_comment_mentions',
    'task_attachments', 'task_followers', 'task_tag_links',
    'repeated_task_runs', 'task_io_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT USING (organization_id = public.get_auth_org_id())',
      t || '_select', t);

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id())',
      t || '_insert', t);

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE USING (organization_id = public.get_auth_org_id())',
      t || '_update', t);

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE USING (organization_id = public.get_auth_org_id())',
      t || '_delete', t);
  END LOOP;
END $$;

-- Note: task_workspace_settings uses organization_id as its primary key, so the
-- org check above resolves against the PK column. That is intentional.


-- ---------------------------------------------------------------------------
-- K) Seed defaults for every organization, now and in future
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.seed_task_workspace_defaults(p_org uuid)
RETURNS void AS $$
BEGIN
  INSERT INTO public.task_stages (organization_id, name, color, category, sort_order, is_system)
  VALUES
    (p_org, 'Pending',     '#64748b', 'open',   1, true),
    (p_org, 'In Progress', '#3b82f6', 'open',   2, true),
    (p_org, 'Reopen',      '#f59e0b', 'reopen', 3, true),
    (p_org, 'Completed',   '#10b981', 'closed', 4, true)
  ON CONFLICT (organization_id, name) DO NOTHING;

  -- Slugs match the existing event_tasks.priority values.
  INSERT INTO public.task_priorities (organization_id, slug, name, color, sort_order, is_system)
  VALUES
    (p_org, 'low',      'Low',      '#10b981', 1, true),
    (p_org, 'medium',   'Medium',   '#f59e0b', 2, true),
    (p_org, 'high',     'High',     '#f97316', 3, true),
    (p_org, 'critical', 'Critical', '#ef4444', 4, true)
  ON CONFLICT (organization_id, slug) DO NOTHING;

  INSERT INTO public.task_workspace_settings (organization_id)
  VALUES (p_org)
  ON CONFLICT (organization_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Backfill existing organizations
DO $$
DECLARE
  org record;
BEGIN
  FOR org IN SELECT id FROM public.organizations LOOP
    PERFORM public.seed_task_workspace_defaults(org.id);
  END LOOP;
END $$;


-- Seed new organizations automatically
CREATE OR REPLACE FUNCTION public.trg_seed_task_defaults()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM public.seed_task_workspace_defaults(NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_organizations_seed_task_defaults
  AFTER INSERT ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.trg_seed_task_defaults();


-- Point existing tasks at the stage matching their current status.
UPDATE public.event_tasks t
SET stage_id = s.id
FROM public.task_stages s
WHERE s.organization_id = t.organization_id
  AND t.stage_id IS NULL
  AND s.name = CASE t.status
                 WHEN 'in_progress' THEN 'In Progress'
                 WHEN 'completed'   THEN 'Completed'
                 ELSE 'Pending'
               END;


-- ---------------------------------------------------------------------------
-- L) OPTIONAL — relax event_tasks.event_id
--
-- Today event_id is NOT NULL, so a task cannot exist without an event. That is
-- why the inline "Add a task..." row has to open a modal to collect one.
-- Uncomment to allow standalone tasks and one-keystroke creation.
--
-- Review before applying: any code that assumes event_id is present must
-- handle null, and src/types/index.ts needs `event_id?: UUID | null`.
-- ---------------------------------------------------------------------------

-- ALTER TABLE public.event_tasks ALTER COLUMN event_id DROP NOT NULL;
