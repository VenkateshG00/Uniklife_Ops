-- Add deadline_reminded_at column to event_tasks for tracking email reminders
ALTER TABLE event_tasks ADD COLUMN IF NOT EXISTS deadline_reminded_at timestamptz;

-- Index for efficient querying of tasks needing reminders
CREATE INDEX IF NOT EXISTS idx_event_tasks_deadline_reminder
  ON event_tasks (deadline, deadline_reminded_at)
  WHERE deadline IS NOT NULL AND deadline_reminded_at IS NULL;
