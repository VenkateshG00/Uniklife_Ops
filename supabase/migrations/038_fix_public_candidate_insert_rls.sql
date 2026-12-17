-- 038: Fix the public careers apply form's INSERT policy on candidates.
--
-- 037's `candidates_public_insert` policy checked opening validity with
-- `EXISTS (SELECT 1 FROM job_openings o WHERE o.id = candidates.opening_id ...)`
-- — qualifying the new row via the literal table name (`candidates.`) inside
-- a correlated subquery with its own FROM-list. Verified live (Playwright,
-- real anon API key) that this reliably fails the WITH CHECK for a
-- genuinely valid, open posting: resume upload to storage succeeded (that
-- policy avoids this pattern — it reads the new object's `name` via a
-- function call, never a qualified self-reference), but the candidates
-- insert itself came back `42501 new row violates row-level security
-- policy`, confirming it was the WITH CHECK, not a grant issue.
--
-- Fixed with a SECURITY DEFINER helper function taking the new row's
-- columns as plain scalar arguments — the same idiom `get_auth_org_id()`/
-- `get_auth_role()` already use successfully everywhere else in this
-- schema, which sidesteps the whole correlated-subquery-qualification
-- question rather than re-litigating it.

CREATE OR REPLACE FUNCTION public.is_open_job_opening(p_opening_id uuid, p_organization_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.job_openings
    WHERE id = p_opening_id
      AND status = 'open'
      AND organization_id = p_organization_id
  )
$$;

DROP POLICY candidates_public_insert ON public.candidates;

CREATE POLICY candidates_public_insert ON public.candidates
  FOR INSERT TO anon WITH CHECK (
    source = 'public'
    AND created_by IS NULL
    AND public.is_open_job_opening(opening_id, organization_id)
  );
