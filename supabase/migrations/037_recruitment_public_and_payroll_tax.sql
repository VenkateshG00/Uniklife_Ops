-- 037: Public careers page + apply form, a configurable slab-based payroll
-- tax engine, and loosening payroll access from super_admin-only to the
-- same ADMIN_ROLES (super_admin + event_manager) the rest of HRMS uses.

-- ---------------------------------------------------------------------------
-- A) Payroll access: ADMIN_ROLES instead of super_admin-only
-- ---------------------------------------------------------------------------

DROP POLICY salary_structures_select ON public.salary_structures;
DROP POLICY salary_structures_insert ON public.salary_structures;
DROP POLICY salary_structures_delete ON public.salary_structures;
DROP POLICY payroll_runs_select ON public.payroll_runs;
DROP POLICY payroll_runs_insert ON public.payroll_runs;
DROP POLICY payroll_runs_update ON public.payroll_runs;
DROP POLICY payslips_select ON public.payslips;
DROP POLICY payslips_insert ON public.payslips;
DROP POLICY payslips_delete ON public.payslips;

CREATE POLICY salary_structures_select ON public.salary_structures
  FOR SELECT USING (
    organization_id = public.get_auth_org_id()
    AND (user_id = auth.uid() OR public.get_auth_role() IN ('super_admin', 'event_manager'))
  );
CREATE POLICY salary_structures_insert ON public.salary_structures
  FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));
CREATE POLICY salary_structures_delete ON public.salary_structures
  FOR DELETE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));

CREATE POLICY payroll_runs_select ON public.payroll_runs
  FOR SELECT USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));
CREATE POLICY payroll_runs_insert ON public.payroll_runs
  FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));
CREATE POLICY payroll_runs_update ON public.payroll_runs
  FOR UPDATE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));

CREATE POLICY payslips_select ON public.payslips
  FOR SELECT USING (
    organization_id = public.get_auth_org_id()
    AND (user_id = auth.uid() OR public.get_auth_role() IN ('super_admin', 'event_manager'))
  );
CREATE POLICY payslips_insert ON public.payslips
  FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));
CREATE POLICY payslips_delete ON public.payslips
  FOR DELETE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));

-- Payslips are also now editable (correcting a generated deduction amount),
-- which 036 never needed since nothing wrote to an existing payslip before.
CREATE POLICY payslips_update ON public.payslips
  FOR UPDATE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));


-- ---------------------------------------------------------------------------
-- B) Payroll tax engine: admin-configurable slabs, not hardcoded figures.
--
-- Tax law changes yearly and by jurisdiction; this deliberately ships with
-- NO pre-filled slabs or standard deduction asserted as "current law" —
-- an admin enters their own organisation's applicable figures for the
-- financial year via the Payroll tab's "Tax settings" panel, and payroll
-- runs compute deductions against whatever is on file.
-- ---------------------------------------------------------------------------

CREATE TABLE public.payroll_settings (
  organization_id     uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  standard_deduction  numeric(12,2) NOT NULL DEFAULT 0 CHECK (standard_deduction >= 0),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_payroll_settings_updated
  BEFORE UPDATE ON public.payroll_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.tax_slabs (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  -- Annual income range this slab's rate applies to; max_income NULL means
  -- "and above" (the top, open-ended slab).
  min_income       numeric(14,2) NOT NULL CHECK (min_income >= 0),
  max_income       numeric(14,2),
  rate_percent     numeric(5,2) NOT NULL CHECK (rate_percent >= 0 AND rate_percent <= 100),
  sort_order       integer NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (max_income IS NULL OR max_income > min_income)
);

CREATE INDEX idx_tax_slabs_org ON public.tax_slabs(organization_id, sort_order);

ALTER TABLE public.payroll_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_slabs        ENABLE ROW LEVEL SECURITY;

CREATE POLICY payroll_settings_select ON public.payroll_settings
  FOR SELECT USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));
CREATE POLICY payroll_settings_upsert ON public.payroll_settings
  FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));
CREATE POLICY payroll_settings_update ON public.payroll_settings
  FOR UPDATE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));

CREATE POLICY tax_slabs_select ON public.tax_slabs
  FOR SELECT USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));
CREATE POLICY tax_slabs_insert ON public.tax_slabs
  FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));
CREATE POLICY tax_slabs_delete ON public.tax_slabs
  FOR DELETE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN ('super_admin', 'event_manager'));


-- ---------------------------------------------------------------------------
-- C) Public careers page + apply form
--
-- A genuinely public, unauthenticated surface: anonymous visitors (the
-- `anon` role) can see open postings for an org and submit themselves as a
-- candidate. This is a different trust boundary from the rest of the app —
-- every policy here is scoped as narrowly as the feature allows:
--   - anon can read only `open_` job openings, and only safe-to-publish
--     columns of an organization (via a view), never the real
--     `organizations` row (which may carry internal `settings`).
--   - anon can only INSERT a candidate, never read, update or delete one —
--     an applicant has no way to see other applicants' data, and no
--     authenticated login exists for them to begin with.
--   - the insert is only accepted against an opening that is actually
--     'open' and belongs to the organization_id the row claims, so a
--     forged organization_id on a valid opening_id is rejected by the
--     WITH CHECK's own join, not trusted from the client.
-- ---------------------------------------------------------------------------

-- A public application has no authenticated submitter.
ALTER TABLE public.candidates ALTER COLUMN created_by DROP NOT NULL;
ALTER TABLE public.candidates ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'admin' CHECK (source IN ('admin', 'public'));

CREATE POLICY job_openings_public_select ON public.job_openings
  FOR SELECT TO anon USING (status = 'open');

CREATE POLICY candidates_public_insert ON public.candidates
  FOR INSERT TO anon WITH CHECK (
    source = 'public'
    AND created_by IS NULL
    AND EXISTS (
      SELECT 1 FROM public.job_openings o
      WHERE o.id = candidates.opening_id
        AND o.status = 'open'
        AND o.organization_id = candidates.organization_id
    )
  );

-- Safe-to-publish organization fields only — never the real table (which
-- RLS otherwise restricts to an org's own authenticated members).
CREATE VIEW public.public_organizations WITH (security_invoker = false) AS
  SELECT id, name, slug, logo_url FROM public.organizations;

GRANT SELECT ON public.public_organizations TO anon;


-- ---------------------------------------------------------------------------
-- D) Storage policies for a `resumes` bucket
--
-- The bucket itself is created in the Supabase dashboard (same convention
-- as 031's task-attachments bucket) — this grants access to it. Paths are
-- `${opening_id}/${uuid}-${filename}`, so the first folder segment ties an
-- upload to a specific, currently-open posting rather than any arbitrary
-- path, and reads are scoped to admins of the opening's own organization.
-- ---------------------------------------------------------------------------

CREATE POLICY "resumes_public_insert"
  ON storage.objects FOR INSERT
  TO anon
  WITH CHECK (
    bucket_id = 'resumes'
    AND EXISTS (
      SELECT 1 FROM public.job_openings o
      WHERE o.id::text = (storage.foldername(name))[1]
        AND o.status = 'open'
    )
  );

CREATE POLICY "resumes_admin_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND EXISTS (
      SELECT 1 FROM public.job_openings o
      WHERE o.id::text = (storage.foldername(name))[1]
        AND o.organization_id = public.get_auth_org_id()
        AND public.get_auth_role() IN ('super_admin', 'event_manager')
    )
  );
