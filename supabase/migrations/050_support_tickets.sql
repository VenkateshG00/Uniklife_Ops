-- Support tickets
create table if not exists support_tickets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  created_by uuid not null references profiles(id),
  subject text not null,
  description text,
  priority text default 'medium' check (priority in ('low','medium','high','urgent')),
  status text default 'open' check (status in ('open','pending','resolved','closed')),
  category text,
  assigned_to uuid references profiles(id),
  resolved_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table support_tickets enable row level security;

create policy "Users can view own org tickets"
  on support_tickets for select
  using (organization_id = (select organization_id from profiles where id = auth.uid()));

create policy "Users can create tickets"
  on support_tickets for insert
  with check (created_by = auth.uid() and organization_id = (select organization_id from profiles where id = auth.uid()));

create policy "Admins can update tickets"
  on support_tickets for update
  using (exists(select 1 from profiles where id = auth.uid() and role in ('super_admin','event_manager')));
