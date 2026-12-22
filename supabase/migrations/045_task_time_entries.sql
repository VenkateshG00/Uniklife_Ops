-- 045: Task time tracking — timer-based and manual time entries per task

CREATE TABLE IF NOT EXISTS task_time_entries (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id         uuid NOT NULL REFERENCES event_tasks(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  user_id         uuid NOT NULL REFERENCES profiles(id),
  started_at      timestamptz NOT NULL,
  ended_at        timestamptz,
  duration_minutes integer NOT NULL DEFAULT 0,
  description     text DEFAULT '',
  is_running      boolean NOT NULL DEFAULT false,
  created_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_time_entries_task ON task_time_entries(task_id, created_at DESC);
CREATE INDEX idx_time_entries_user ON task_time_entries(user_id, created_at DESC);
CREATE INDEX idx_time_entries_running ON task_time_entries(user_id, is_running) WHERE is_running = true;

ALTER TABLE task_time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "time_entries_select" ON task_time_entries
  FOR SELECT USING (
    organization_id IN (SELECT organization_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "time_entries_insert" ON task_time_entries
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "time_entries_update" ON task_time_entries
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "time_entries_delete" ON task_time_entries
  FOR DELETE USING (user_id = auth.uid());
