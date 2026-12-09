-- 033: profiles.email, and a stable per-project task sequence
--
-- Two gaps surfaced while building Projects:
--   1. Member lists had no email to show, because profiles only mirrors a
--      user's name. Reading auth.users from the client is not possible, so the
--      address is denormalised onto profiles and kept in sync by trigger.
--   2. Task IDs in the project task table were a computed row index, so every
--      delete renumbered the tasks above it. A stored sequence fixes that.

-- ---------------------------------------------------------------------------
-- A) profiles.email
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email text;

-- Backfill from the auth table.
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE u.id = p.id
  AND p.email IS DISTINCT FROM u.email;

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- Carry the address over when a user is created. Keeps the existing
-- "never fail auth signup" guarantee from migration 004.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  BEGIN
    INSERT INTO public.profiles (id, full_name, email)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
      NEW.email
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user: could not create profile for % — %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END;
$$;

-- Keep it current when a user changes their address.
CREATE OR REPLACE FUNCTION public.sync_profile_email()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profiles SET email = NEW.email WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_profile_email ON auth.users;
CREATE TRIGGER trg_sync_profile_email
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_email();


-- ---------------------------------------------------------------------------
-- B) Stable per-project task sequence
--
-- Renders as {project.code}-{project_seq}, e.g. WR-12. Assigned once at insert
-- and never reused, so deleting WR-11 leaves WR-12 alone.
-- ---------------------------------------------------------------------------

ALTER TABLE public.event_tasks
  ADD COLUMN IF NOT EXISTS project_seq integer;

-- Backfill existing project tasks in creation order.
WITH numbered AS (
  SELECT id, row_number() OVER (PARTITION BY project_id ORDER BY created_at, id) AS n
  FROM public.event_tasks
  WHERE project_id IS NOT NULL
)
UPDATE public.event_tasks t
SET project_seq = numbered.n
FROM numbered
WHERE numbered.id = t.id
  AND t.project_seq IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_event_tasks_project_seq
  ON public.event_tasks(project_id, project_seq)
  WHERE project_id IS NOT NULL;

-- Assign the next number on insert. Counts every row ever created for the
-- project, including soft-deleted ones, so numbers are not recycled.
CREATE OR REPLACE FUNCTION public.assign_project_task_seq()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.project_id IS NOT NULL AND NEW.project_seq IS NULL THEN
    SELECT COALESCE(MAX(project_seq), 0) + 1
      INTO NEW.project_seq
      FROM public.event_tasks
     WHERE project_id = NEW.project_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_project_task_seq ON public.event_tasks;
CREATE TRIGGER trg_assign_project_task_seq
  BEFORE INSERT ON public.event_tasks
  FOR EACH ROW EXECUTE FUNCTION public.assign_project_task_seq();
