-- 039: TEMPORARY diagnostic — isolate why anon INSERT on candidates still
-- fails after 038's fix. Replaces the policy with an unconditionally-true
-- check scoped to anon, to confirm whether ANY anon insert can succeed on
-- this table at all (ruling out grants / RLS-enablement / role-matching
-- issues) before re-introducing conditions one at a time.

DROP POLICY candidates_public_insert ON public.candidates;

CREATE POLICY candidates_public_insert ON public.candidates
  FOR INSERT TO anon WITH CHECK (true);
