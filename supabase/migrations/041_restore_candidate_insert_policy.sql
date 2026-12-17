-- 041: Restore the real (conditioned) public candidate-insert policy, now
-- that the actual bug is understood and fixed at the client layer (not the
-- policy itself — the public apply form no longer requests
-- `return=representation`, which is what was actually failing; see
-- services/hrms.ts's submitApplication). 039's unconditional `WITH CHECK
-- (true)` was diagnostic-only and must not stay in production.
--
-- Also drops 040's throwaway `_rls_probe` diagnostic table.

DROP POLICY candidates_public_insert ON public.candidates;

CREATE POLICY candidates_public_insert ON public.candidates
  FOR INSERT TO anon WITH CHECK (
    source = 'public'
    AND created_by IS NULL
    AND public.is_open_job_opening(opening_id, organization_id)
  );

DROP TABLE public._rls_probe;
