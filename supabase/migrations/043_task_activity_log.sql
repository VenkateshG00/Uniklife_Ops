-- 043: Task activity log — tracks every change to a task for audit trail
-- Stores: who changed what field, from what value to what value, and when

CREATE TABLE IF NOT EXISTS task_activity_log (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id         uuid NOT NULL REFERENCES event_tasks(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  actor_id        uuid REFERENCES profiles(id),
  actor_name      text NOT NULL DEFAULT 'System',
  action          text NOT NULL,          -- e.g. 'created', 'updated', 'commented', 'completed'
  field_changed   text,                   -- e.g. 'status', 'priority', 'assigned_to_id'
  old_value       text,
  new_value       text,
  metadata        jsonb DEFAULT '{}'::jsonb,
  created_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_task_activity_task ON task_activity_log(task_id, created_at DESC);
CREATE INDEX idx_task_activity_org  ON task_activity_log(organization_id, created_at DESC);

-- RLS
ALTER TABLE task_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "task_activity_select" ON task_activity_log
  FOR SELECT USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "task_activity_insert" ON task_activity_log
  FOR INSERT WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE id = auth.uid()
    )
  );
