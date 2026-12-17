-- 040: DIAGNOSTIC ONLY — a brand-new, minimal table to test whether ANY
-- anon insert with a `WITH CHECK (true)` policy can succeed in this
-- project at all, isolating whether the problem is specific to
-- `candidates`'s migration history or something more fundamental about
-- this project's anon-role setup. Dropped again once the real answer is
-- found (see 041+).
CREATE TABLE public._rls_probe (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  val text
);
ALTER TABLE public._rls_probe ENABLE ROW LEVEL SECURITY;
GRANT INSERT, SELECT ON public._rls_probe TO anon;
CREATE POLICY probe_insert ON public._rls_probe FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY probe_select ON public._rls_probe FOR SELECT TO anon USING (true);
