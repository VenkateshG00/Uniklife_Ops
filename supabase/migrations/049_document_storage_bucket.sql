-- 049: Storage bucket for the documents module.
-- task-attachments already exists (031); this adds a documents bucket.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/markdown',
    'image/png',
    'image/jpeg'
  ]
) on conflict (id) do nothing;

-- RLS: org members can read documents in their org folder
create policy "Org members can read documents"
  on storage.objects for select
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] in (
      select organization_id::text from profiles where id = auth.uid()
    )
  );

-- RLS: org members can upload documents into their org folder
create policy "Org members can upload documents"
  on storage.objects for insert
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] in (
      select organization_id::text from profiles where id = auth.uid()
    )
  );

-- RLS: file owner can delete
create policy "Authors can delete documents"
  on storage.objects for delete
  using (
    bucket_id = 'documents'
    and owner = auth.uid()
  );
