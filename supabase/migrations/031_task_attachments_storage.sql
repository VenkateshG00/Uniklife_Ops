-- 031: Storage policies for the task-attachments bucket
--
-- The bucket is created in the dashboard; this grants access to it.
-- Without these policies RLS on storage.objects denies everything, so uploads
-- fail even for authenticated users. The bucket currently shows 0 policies.
--
-- Paths are `${organization_id}/${task_id}/${uuid}-${filename}`, so the first
-- folder segment is the tenant boundary and every policy pins it to the
-- caller's own organisation. A user cannot read or write another org's files
-- even if they guess a path.

-- Reads: any authenticated member of the owning organisation.
CREATE POLICY "task_attachments_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'task-attachments'
    AND (storage.foldername(name))[1] = public.get_auth_org_id()::text
  );

-- Uploads: same boundary.
CREATE POLICY "task_attachments_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'task-attachments'
    AND (storage.foldername(name))[1] = public.get_auth_org_id()::text
  );

-- Overwrites: same boundary. Needed because the service cleans up an uploaded
-- object when the matching row insert fails.
CREATE POLICY "task_attachments_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'task-attachments'
    AND (storage.foldername(name))[1] = public.get_auth_org_id()::text
  );

CREATE POLICY "task_attachments_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'task-attachments'
    AND (storage.foldername(name))[1] = public.get_auth_org_id()::text
  );
