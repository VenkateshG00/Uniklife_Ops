-- Channels
create table if not exists channels (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  is_private boolean default false,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table channels enable row level security;
create policy "Org members can view channels" on channels for select using (organization_id = (select organization_id from profiles where id = auth.uid()));
create policy "Admins can manage channels" on channels for all using (organization_id = (select organization_id from profiles where id = auth.uid()) and exists(select 1 from profiles where id = auth.uid() and role in ('super_admin','event_manager')));

-- Channel messages
create table if not exists channel_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references channels(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  sender_id uuid not null references profiles(id),
  content text not null,
  is_pinned boolean default false,
  parent_message_id uuid references channel_messages(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table channel_messages enable row level security;
create policy "Org members can view messages" on channel_messages for select using (organization_id = (select organization_id from profiles where id = auth.uid()));
create policy "Members can send messages" on channel_messages for insert with check (sender_id = auth.uid() and organization_id = (select organization_id from profiles where id = auth.uid()));

-- Direct messages
create table if not exists direct_messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  sender_id uuid not null references profiles(id),
  recipient_id uuid not null references profiles(id),
  content text not null,
  read_at timestamptz,
  created_at timestamptz default now()
);
alter table direct_messages enable row level security;
create policy "Users can view own DMs" on direct_messages for select using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy "Users can send DMs" on direct_messages for insert with check (sender_id = auth.uid());
