-- 044: Task dependencies — many-to-many blocks/blocked-by/related relationships
-- A task can block or be blocked by multiple tasks, with cycle detection deferred to app layer

CREATE TABLE IF NOT EXISTS task_dependencies (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id         uuid NOT NULL REFERENCES event_tasks(id) ON DELETE CASCADE,
  depends_on_id   uuid NOT NULL REFERENCES event_tasks(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  dependency_type text NOT NULL DEFAULT 'blocks' CHECK (dependency_type IN ('blocks', 'related')),
  created_by      uuid REFERENCES profiles(id),
  created_at      timestamptz DEFAULT now(),
  UNIQUE (task_id, depends_on_id)
);

-- Prevent self-references
ALTER TABLE task_dependencies ADD CONSTRAINT no_self_dependency CHECK (task_id <> depends_on_id);

CREATE INDEX idx_task_deps_task ON task_dependencies(task_id);
CREATE INDEX idx_task_deps_depends ON task_dependencies(depends_on_id);
CREATE INDEX idx_task_deps_org ON task_dependencies(organization_id);

-- RLS
ALTER TABLE task_dependencies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "task_deps_select" ON task_dependencies
  FOR SELECT USING (
    organization_id IN (SELECT organization_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "task_deps_insert" ON task_dependencies
  FOR INSERT WITH CHECK (
    organization_id IN (SELECT organization_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "task_deps_delete" ON task_dependencies
  FOR DELETE USING (
    organization_id IN (SELECT organization_id FROM profiles WHERE id = auth.uid())
  );
