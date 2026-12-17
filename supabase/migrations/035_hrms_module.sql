-- 035: HRMS module (minimal) — backs the five "coming soon" Calendar layers
-- (My leave, Shifts, Workspace holidays, Birthdays, Work anniversaries) with
-- real data for the first time. Scoped deliberately small: a leave request
-- workflow, a shift assignment table, an org-wide holiday list, and two new
-- profile columns that birthdays/anniversaries are derived from — no new
-- entity for those two, since a yearly-recurring date needs no row per year.

-- ---------------------------------------------------------------------------
-- A) profiles: birthday / work-anniversary source columns
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS date_of_birth date,
  ADD COLUMN IF NOT EXISTS hire_date     date;


-- ---------------------------------------------------------------------------
-- B) org_holidays — org-wide, admin-managed
-- ---------------------------------------------------------------------------

CREATE TABLE public.org_holidays (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  date             date NOT NULL,
  name             text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  created_by       uuid NOT NULL REFERENCES public.profiles(id),
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_org_holidays_org_date ON public.org_holidays(organization_id, date);


-- ---------------------------------------------------------------------------
-- C) leave_requests — staff-submitted, admin-reviewed
-- ---------------------------------------------------------------------------

CREATE TABLE public.leave_requests (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  start_date       date NOT NULL,
  end_date         date NOT NULL,
  reason           text CHECK (reason IS NULL OR char_length(reason) <= 300),
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by       uuid REFERENCES public.profiles(id),
  reviewed_at       timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX idx_leave_requests_org_user ON public.leave_requests(organization_id, user_id);

CREATE TRIGGER trg_leave_requests_updated
  BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- D) shifts — admin-assigned, staff read their own
-- ---------------------------------------------------------------------------

CREATE TABLE public.shifts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shift_date       date NOT NULL,
  start_time       time NOT NULL,
  end_time         time NOT NULL,
  label            text CHECK (label IS NULL OR char_length(label) <= 40),
  created_by       uuid NOT NULL REFERENCES public.profiles(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);

CREATE INDEX idx_shifts_org_user_date ON public.shifts(organization_id, user_id, shift_date);

CREATE TRIGGER trg_shifts_updated
  BEFORE UPDATE ON public.shifts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ---------------------------------------------------------------------------
-- E) Row level security
-- ---------------------------------------------------------------------------

ALTER TABLE public.org_holidays   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shifts         ENABLE ROW LEVEL SECURITY;

-- org_holidays: whole org reads; only admins write.
CREATE POLICY org_holidays_select ON public.org_holidays
  FOR SELECT USING (organization_id = public.get_auth_org_id());

CREATE POLICY org_holidays_insert ON public.org_holidays
  FOR INSERT WITH CHECK (
    organization_id = public.get_auth_org_id()
    AND public.get_auth_role() IN ('super_admin', 'event_manager')
  );

CREATE POLICY org_holidays_delete ON public.org_holidays
  FOR DELETE USING (
    organization_id = public.get_auth_org_id()
    AND public.get_auth_role() IN ('super_admin', 'event_manager')
  );

-- leave_requests: a user sees/creates their own; admins see and review all.
CREATE POLICY leave_requests_select ON public.leave_requests
  FOR SELECT USING (
    organization_id = public.get_auth_org_id()
    AND (user_id = auth.uid() OR public.get_auth_role() IN ('super_admin', 'event_manager'))
  );

CREATE POLICY leave_requests_insert ON public.leave_requests
  FOR INSERT WITH CHECK (
    organization_id = public.get_auth_org_id()
    AND user_id = auth.uid()
  );

-- Admins review (approve/reject); the owner may still edit their own
-- pending request (e.g. fix dates) before it's been decided.
CREATE POLICY leave_requests_update ON public.leave_requests
  FOR UPDATE USING (
    organization_id = public.get_auth_org_id()
    AND (
      public.get_auth_role() IN ('super_admin', 'event_manager')
      OR (user_id = auth.uid() AND status = 'pending')
    )
  );

CREATE POLICY leave_requests_delete ON public.leave_requests
  FOR DELETE USING (
    organization_id = public.get_auth_org_id()
    AND (
      public.get_auth_role() IN ('super_admin', 'event_manager')
      OR (user_id = auth.uid() AND status = 'pending')
    )
  );

-- shifts: a user sees their own; admins see and manage everyone's.
CREATE POLICY shifts_select ON public.shifts
  FOR SELECT USING (
    organization_id = public.get_auth_org_id()
    AND (user_id = auth.uid() OR public.get_auth_role() IN ('super_admin', 'event_manager'))
  );

CREATE POLICY shifts_insert ON public.shifts
  FOR INSERT WITH CHECK (
    organization_id = public.get_auth_org_id()
    AND public.get_auth_role() IN ('super_admin', 'event_manager')
  );

CREATE POLICY shifts_update ON public.shifts
  FOR UPDATE USING (
    organization_id = public.get_auth_org_id()
    AND public.get_auth_role() IN ('super_admin', 'event_manager')
  );

CREATE POLICY shifts_delete ON public.shifts
  FOR DELETE USING (
    organization_id = public.get_auth_org_id()
    AND public.get_auth_role() IN ('super_admin', 'event_manager')
  );
