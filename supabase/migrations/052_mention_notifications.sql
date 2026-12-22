-- Mention notifications for inbox channel messages
create table if not exists mention_notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  channel_id uuid not null references channels(id) on delete cascade,
  message_id uuid not null references channel_messages(id) on delete cascade,
  mentioned_user_id uuid not null references auth.users(id) on delete cascade,
  mentioner_user_id uuid not null references auth.users(id) on delete cascade,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes for efficient lookups
create index if not exists idx_mention_notif_user on mention_notifications(mentioned_user_id, read, created_at desc);
create index if not exists idx_mention_notif_org on mention_notifications(organization_id);
create index if not exists idx_mention_notif_message on mention_notifications(message_id);

-- RLS: users can only read their own mention notifications
alter table mention_notifications enable row level security;

create policy "Users can view their own mention notifications"
  on mention_notifications for select
  using (mentioned_user_id = auth.uid());

create policy "Authenticated users can insert mention notifications"
  on mention_notifications for insert
  with check (organization_id in (
    select organization_id from profiles where id = auth.uid()
  ));

create policy "Users can update their own mention notifications"
  on mention_notifications for update
  using (mentioned_user_id = auth.uid());
