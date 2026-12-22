create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  title text not null,
  description text,
  content text,
  doc_type text not null check (doc_type in ('runbook','sop','template','general')),
  category text,
  version text default '1.0',
  author_id uuid references profiles(id),
  is_published boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table documents enable row level security;
create policy "Org members can view docs" on documents for select using (organization_id = (select organization_id from profiles where id = auth.uid()));
create policy "Members can create docs" on documents for insert with check (organization_id = (select organization_id from profiles where id = auth.uid()));
create policy "Authors can update docs" on documents for update using (author_id = auth.uid() or exists(select 1 from profiles where id = auth.uid() and role in ('super_admin','event_manager')));
