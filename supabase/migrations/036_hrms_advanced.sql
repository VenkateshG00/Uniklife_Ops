-- 036: HRMS advanced modules — attendance, payroll, recruitment/onboarding,
-- performance reviews. Builds on 035's leave/shifts/holidays slice to round
-- out the HRMS page with the four areas it was still missing.

-- ---------------------------------------------------------------------------
-- A) attendance_records — one clock-in/clock-out pair per user per day
-- ---------------------------------------------------------------------------

CREATE TABLE public.attendance_records (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  work_date        date NOT NULL,
  clock_in         timestamptz NOT NULL,
  clock_out        timestamptz,
  notes            text CHECK (notes IS NULL OR char_length(notes) <= 300),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (clock_out IS NULL OR clock_out > clock_in),
  UNIQUE (user_id, work_date)
);

CREATE INDEX idx_attendance_org_user_date ON public.attendance_records(organization_id, user_id, work_date);

CREATE TRIGGER trg_attendance_records_updated
  BEFORE UPDATE ON public.attendance_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- B) Payroll: salary_structures, payroll_runs, payslips
--
-- Deliberately minimal: a flat basic_pay per staff member and a manual
-- deductions amount per payslip, not a tax engine — tax rules are
-- jurisdiction-specific and out of scope for this pass. Salary data is
-- restricted to super_admin only (narrower than the usual ADMIN_ROLES),
-- since it's materially more sensitive than the rest of HRMS.
-- ---------------------------------------------------------------------------

CREATE TABLE public.salary_structures (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  basic_pay        numeric(12,2) NOT NULL CHECK (basic_pay >= 0),
  effective_from   date NOT NULL,
  created_by       uuid NOT NULL REFERENCES public.profiles(id),
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_salary_structures_org_user ON public.salary_structures(organization_id, user_id, effective_from DESC);

CREATE TABLE public.payroll_runs (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  period_start     date NOT NULL,
  period_end       date NOT NULL,
  status           text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'finalized')),
  created_by       uuid NOT NULL REFERENCES public.profiles(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (period_end >= period_start)
);

CREATE INDEX idx_payroll_runs_org ON public.payroll_runs(organization_id, period_start DESC);

CREATE TABLE public.payslips (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  payroll_run_id   uuid NOT NULL REFERENCES public.payroll_runs(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  gross_pay        numeric(12,2) NOT NULL DEFAULT 0,
  deductions       numeric(12,2) NOT NULL DEFAULT 0 CHECK (deductions >= 0),
  net_pay          numeric(12,2) NOT NULL DEFAULT 0,
  notes            text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (payroll_run_id, user_id)
);

CREATE INDEX idx_payslips_org_user ON public.payslips(organization_id, user_id);


-- ---------------------------------------------------------------------------
-- C) Recruitment / onboarding: job_openings, candidates
--
-- Internal pipeline tracking (admin logs candidates as they source/interview
-- them) — not a public careers-page/apply form, which is a different,
-- much bigger feature (public form, resume storage/upload, applicant
-- accounts) not asked for here.
-- ---------------------------------------------------------------------------

CREATE TABLE public.job_openings (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title            text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 100),
  department       text,
  status           text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  description      text,
  created_by       uuid NOT NULL REFERENCES public.profiles(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_job_openings_org ON public.job_openings(organization_id);

CREATE TRIGGER trg_job_openings_updated
  BEFORE UPDATE ON public.job_openings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.candidates (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  opening_id       uuid NOT NULL REFERENCES public.job_openings(id) ON DELETE CASCADE,
  full_name        text NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 100),
  email            text,
  phone            text,
  resume_url       text,
  stage            text NOT NULL DEFAULT 'applied' CHECK (stage IN ('applied', 'screening', 'interview', 'offer', 'hired', 'rejected')),
  notes            text,
  created_by       uuid NOT NULL REFERENCES public.profiles(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_candidates_org_opening ON public.candidates(organization_id, opening_id);

CREATE TRIGGER trg_candidates_updated
  BEFORE UPDATE ON public.candidates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Onboarding reuses the existing Projects module (a project with no event,
-- following its own workflow steps) rather than a parallel checklist system
-- — a new hire's onboarding project IS a project. One more system template
-- alongside 032's seeded four.
INSERT INTO public.project_templates (organization_id, name, category, description, icon, is_system, sort_order, steps)
VALUES
  (NULL, 'New Hire Onboarding', 'HR',
   'Get a new team member set up and productive in their first two weeks.', 'user-plus', true, 5,
   '[{"name":"Paperwork","color":"#64748b","tasks":[{"title":"Collect signed offer letter and ID proof","priority":"high"},{"title":"Set up payroll details","priority":"high"}]},
     {"name":"Access & tools","color":"#3b82f6","tasks":[{"title":"Create company email and app accounts","priority":"high"},{"title":"Issue equipment","priority":"medium"}]},
     {"name":"Orientation","color":"#f59e0b","tasks":[{"title":"Walk through team structure and tools","priority":"medium"},{"title":"Introduce to team members","priority":"low"}]},
     {"name":"30-day check-in","color":"#10b981","tasks":[{"title":"Schedule first performance check-in","priority":"medium"}]}]'::jsonb);


-- ---------------------------------------------------------------------------
-- D) performance_reviews
-- ---------------------------------------------------------------------------

CREATE TABLE public.performance_reviews (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewer_id      uuid NOT NULL REFERENCES public.profiles(id),
  period_label     text NOT NULL CHECK (char_length(period_label) BETWEEN 1 AND 40),
  rating           smallint CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  strengths        text,
  improvements     text,
  status           text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'acknowledged')),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_performance_reviews_org_user ON public.performance_reviews(organization_id, user_id);

CREATE TRIGGER trg_performance_reviews_updated
  BEFORE UPDATE ON public.performance_reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- E) Row level security
-- ---------------------------------------------------------------------------

ALTER TABLE public.attendance_records   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_structures    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_runs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payslips             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_openings         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_reviews  ENABLE ROW LEVEL SECURITY;

-- attendance_records: a user clocks themself in/out; admins see/manage all.
CREATE POLICY attendance_select ON public.attendance_records
  FOR SELECT USING (
    organization_id = public.get_auth_org_id()
    AND (user_id = auth.uid() OR public.get_auth_role() IN ('super_admin', 'event_manager'))
  );

CREATE POLICY attendance_insert ON public.attendance_records
  FOR INSERT WITH CHECK (
    organization_id = public.get_auth_org_id()
    AND user_id = auth.uid()
  );

CREATE POLICY attendance_update ON public.attendance_records
  FOR UPDATE USING (
    organization_id = public.get_auth_org_id()
    AND (user_id = auth.uid() OR public.get_auth_role() IN ('super_admin', 'event_manager'))
  );

-- salary_structures / payroll_runs / payslips: read own, write super_admin only.
CREATE POLICY salary_structures_select ON public.salary_structures
  FOR SELECT USING (
    organization_id = public.get_auth_org_id()
    AND (user_id = auth.uid() OR public.get_auth_role() = 'super_admin')
  );

CREATE POLICY salary_structures_insert ON public.salary_structures
  FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id() AND public.get_auth_role() = 'super_admin');

CREATE POLICY salary_structures_delete ON public.salary_structures
  FOR DELETE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() = 'super_admin');

CREATE POLICY payroll_runs_select ON public.payroll_runs
  FOR SELECT USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() = 'super_admin');

CREATE POLICY payroll_runs_insert ON public.payroll_runs
  FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id() AND public.get_auth_role() = 'super_admin');

CREATE POLICY payroll_runs_update ON public.payroll_runs
  FOR UPDATE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() = 'super_admin');

CREATE POLICY payslips_select ON public.payslips
  FOR SELECT USING (
    organization_id = public.get_auth_org_id()
    AND (user_id = auth.uid() OR public.get_auth_role() = 'super_admin')
  );

CREATE POLICY payslips_insert ON public.payslips
  FOR INSERT WITH CHECK (organization_id = public.get_auth_org_id() AND public.get_auth_role() = 'super_admin');

CREATE POLICY payslips_delete ON public.payslips
  FOR DELETE USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() = 'super_admin');

-- job_openings / candidates: admin-only, same as Masters-style modules.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['job_openings', 'candidates']
  LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT USING (organization_id = public.get_auth_org_id() AND public.get_auth_role() IN (''super_admin'', ''event_manager''))',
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

-- performance_reviews: the reviewee and admins read; admins write; the
-- reviewee may update their own row only while it's 'submitted' (to
-- acknowledge it) — same pattern as leave_requests' owner-updates-while-
-- pending policy.
CREATE POLICY performance_reviews_select ON public.performance_reviews
  FOR SELECT USING (
    organization_id = public.get_auth_org_id()
    AND (user_id = auth.uid() OR reviewer_id = auth.uid() OR public.get_auth_role() IN ('super_admin', 'event_manager'))
  );

CREATE POLICY performance_reviews_insert ON public.performance_reviews
  FOR INSERT WITH CHECK (
    organization_id = public.get_auth_org_id()
    AND public.get_auth_role() IN ('super_admin', 'event_manager')
  );

CREATE POLICY performance_reviews_update ON public.performance_reviews
  FOR UPDATE USING (
    organization_id = public.get_auth_org_id()
    AND (
      public.get_auth_role() IN ('super_admin', 'event_manager')
      OR (user_id = auth.uid() AND status = 'submitted')
    )
  );
