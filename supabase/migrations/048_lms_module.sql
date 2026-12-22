create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  title text not null,
  description text,
  category text,
  duration_hours numeric(5,1),
  is_mandatory boolean default false,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table courses enable row level security;
create policy "Org members can view courses" on courses for select using (organization_id = (select organization_id from profiles where id = auth.uid()));
create policy "Admins can manage courses" on courses for all using (exists(select 1 from profiles where id = auth.uid() and role in ('super_admin','event_manager')));

create table if not exists course_enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  progress_pct integer default 0 check (progress_pct between 0 and 100),
  status text default 'enrolled' check (status in ('enrolled','in_progress','completed','dropped')),
  enrolled_at timestamptz default now(),
  completed_at timestamptz,
  unique(course_id, user_id)
);
alter table course_enrollments enable row level security;
create policy "Users can view own enrollments" on course_enrollments for select using (user_id = auth.uid() or exists(select 1 from profiles where id = auth.uid() and role in ('super_admin','event_manager')));
create policy "Admins can manage enrollments" on course_enrollments for all using (exists(select 1 from profiles where id = auth.uid() and role in ('super_admin','event_manager')));

create table if not exists certifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  issued_at timestamptz default now(),
  expires_at timestamptz,
  status text default 'active' check (status in ('active','expired','revoked')),
  course_id uuid references courses(id)
);
alter table certifications enable row level security;
create policy "Users can view own certs" on certifications for select using (user_id = auth.uid() or exists(select 1 from profiles where id = auth.uid() and role in ('super_admin','event_manager')));
