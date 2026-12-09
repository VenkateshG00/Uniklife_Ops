-- 034: Per-task close requirements and reminders
--
-- The task composer lets a task override the workspace/project close rules and
-- carry its own reminders. Neither existed: close requirements lived only on
-- task_workspace_settings and project_step_validation, and reminders nowhere.

-- ---------------------------------------------------------------------------
-- A) Per-task close requirements
--
-- NULL means "inherit" — from the project step, then the project, then the
-- workspace. Only a task that genuinely overrides stores a value, so changing
-- a workspace default still propagates to everything that never opted out.
-- ---------------------------------------------------------------------------

ALTER TABLE public.event_tasks
  ADD COLUMN IF NOT EXISTS close_requirements jsonb;

COMMENT ON COLUMN public.event_tasks.close_requirements IS
  'Per-task override of close rules. NULL = inherit from step -> project -> workspace. '
  'Shape: { "photo": "off|optional|required", "location": ..., "comment": ..., '
  '"attachment": ..., "allow_multiple_photos": bool, "camera_only": bool }';

-- ---------------------------------------------------------------------------
-- B) Reminders
-- ---------------------------------------------------------------------------

CREATE TABLE public.task_reminders (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  task_id          uuid NOT NULL REFERENCES public.event_tasks(id) ON DELETE CASCADE,

  -- 'relative' fires offset_minutes BEFORE the deadline; 'absolute' at remind_at.
  kind             text NOT NULL DEFAULT 'relative' CHECK (kind IN ('relative', 'absolute')),
  offset_minutes   integer CHECK (offset_minutes IS NULL OR offset_minutes >= 0),
  remind_at        timestamptz,

  channel          text NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'email', 'whatsapp')),
  -- NULL = remind the assignee
  recipient_id     uuid REFERENCES public.profiles(id) ON DELETE CASCADE,

  sent_at          timestamptz,
  created_by       uuid NOT NULL REFERENCES public.profiles(id),
  created_at       timestamptz NOT NULL DEFAULT now(),

  -- A relative reminder needs an offset; an absolute one needs a timestamp.
  CHECK (
    (kind = 'relative' AND offset_minutes IS NOT NULL) OR
    (kind = 'absolute' AND remind_at IS NOT NULL)
  )
);

CREATE INDEX idx_task_reminders_task ON public.task_reminders(task_id);
-- Supports the future scheduler sweep without scanning sent rows.
CREATE INDEX idx_task_reminders_pending ON public.task_reminders(remind_at)
  WHERE sent_at IS NULL AND kind = 'absolute';

ALTER TABLE public.task_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY task_reminders_select ON public.task_reminders
  FOR SELECT USING (organization_id = public.get_auth_org_id());
CREATE POLICY task_reminders_insert ON public.task_reminders
  FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id());
CREATE POLICY task_reminders_update ON public.task_reminders
  FOR UPDATE USING (organization_id = public.get_auth_org_id());
CREATE POLICY task_reminders_delete ON public.task_reminders
  FOR DELETE USING (organization_id = public.get_auth_org_id());

-- NOTE: nothing delivers these yet. Rows are stored and readable; the sweep
-- that sends them arrives with the Inbox/notification work. The UI must not
-- imply a reminder will fire until that exists.
