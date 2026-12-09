-- 030: Point user-reference columns at profiles(id)
--
-- The original schema (001) references profiles(id) for user columns, which is
-- what lets PostgREST embed `profiles!column(...)`. Migrations 025 and 029
-- referenced auth.users(id) instead, so those embeds fail at runtime with
-- PGRST200 "Could not find a relationship".
--
-- profiles.id itself references auth.users(id) ON DELETE CASCADE, so deleting a
-- user still cascades through profiles. Behaviour is preserved; only the FK
-- target changes.
--
-- If any column holds a user id with no matching profiles row, the matching
-- constraint below will fail and the whole migration rolls back. That is the
-- intended outcome: fix the orphan rather than keep a broken relationship.

-- ---------------------------------------------------------------------------
-- A) Pre-existing: budget_approvals (migration 025)
-- ---------------------------------------------------------------------------

ALTER TABLE public.budget_approvals
  DROP CONSTRAINT IF EXISTS budget_approvals_requested_by_fkey,
  DROP CONSTRAINT IF EXISTS budget_approvals_approved_by_fkey;

ALTER TABLE public.budget_approvals
  ADD CONSTRAINT budget_approvals_requested_by_fkey
    FOREIGN KEY (requested_by) REFERENCES public.profiles(id),
  ADD CONSTRAINT budget_approvals_approved_by_fkey
    FOREIGN KEY (approved_by) REFERENCES public.profiles(id);

-- ---------------------------------------------------------------------------
-- B) Task module (migration 029)
-- ---------------------------------------------------------------------------

ALTER TABLE public.task_stage_approvers
  DROP CONSTRAINT IF EXISTS task_stage_approvers_approver_id_fkey;
ALTER TABLE public.task_stage_approvers
  ADD CONSTRAINT task_stage_approvers_approver_id_fkey
    FOREIGN KEY (approver_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.task_categories
  DROP CONSTRAINT IF EXISTS task_categories_created_by_fkey;
ALTER TABLE public.task_categories
  ADD CONSTRAINT task_categories_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES public.profiles(id);

ALTER TABLE public.task_tags
  DROP CONSTRAINT IF EXISTS task_tags_created_by_fkey;
ALTER TABLE public.task_tags
  ADD CONSTRAINT task_tags_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES public.profiles(id);

ALTER TABLE public.task_checklist_items
  DROP CONSTRAINT IF EXISTS task_checklist_items_completed_by_fkey;
ALTER TABLE public.task_checklist_items
  ADD CONSTRAINT task_checklist_items_completed_by_fkey
    FOREIGN KEY (completed_by) REFERENCES public.profiles(id);

ALTER TABLE public.task_comments
  DROP CONSTRAINT IF EXISTS task_comments_author_id_fkey;
ALTER TABLE public.task_comments
  ADD CONSTRAINT task_comments_author_id_fkey
    FOREIGN KEY (author_id) REFERENCES public.profiles(id);

ALTER TABLE public.task_comment_mentions
  DROP CONSTRAINT IF EXISTS task_comment_mentions_mentioned_id_fkey;
ALTER TABLE public.task_comment_mentions
  ADD CONSTRAINT task_comment_mentions_mentioned_id_fkey
    FOREIGN KEY (mentioned_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.task_attachments
  DROP CONSTRAINT IF EXISTS task_attachments_uploaded_by_fkey;
ALTER TABLE public.task_attachments
  ADD CONSTRAINT task_attachments_uploaded_by_fkey
    FOREIGN KEY (uploaded_by) REFERENCES public.profiles(id);

ALTER TABLE public.task_followers
  DROP CONSTRAINT IF EXISTS task_followers_follower_id_fkey;
ALTER TABLE public.task_followers
  ADD CONSTRAINT task_followers_follower_id_fkey
    FOREIGN KEY (follower_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.repeated_task_templates
  DROP CONSTRAINT IF EXISTS repeated_task_templates_assigned_to_id_fkey,
  DROP CONSTRAINT IF EXISTS repeated_task_templates_created_by_fkey;
ALTER TABLE public.repeated_task_templates
  ADD CONSTRAINT repeated_task_templates_assigned_to_id_fkey
    FOREIGN KEY (assigned_to_id) REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD CONSTRAINT repeated_task_templates_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES public.profiles(id);

ALTER TABLE public.task_io_logs
  DROP CONSTRAINT IF EXISTS task_io_logs_performed_by_fkey;
ALTER TABLE public.task_io_logs
  ADD CONSTRAINT task_io_logs_performed_by_fkey
    FOREIGN KEY (performed_by) REFERENCES public.profiles(id);

ALTER TABLE public.event_tasks
  DROP CONSTRAINT IF EXISTS event_tasks_deleted_by_fkey;
ALTER TABLE public.event_tasks
  ADD CONSTRAINT event_tasks_deleted_by_fkey
    FOREIGN KEY (deleted_by) REFERENCES public.profiles(id);
