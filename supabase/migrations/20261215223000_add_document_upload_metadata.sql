alter table public.documents
  add column if not exists file_name text,
  add column if not exists file_type text,
  add column if not exists file_size bigint;

update public.documents
set file_name = name
where file_name is null;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.documents to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'docusmart-documents',
  'docusmart-documents',
  false,
  10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'image/jpeg',
    'image/png'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can view own documents in storage" on storage.objects;
drop policy if exists "Users can upload own documents to storage" on storage.objects;
drop policy if exists "Users can update own documents in storage" on storage.objects;
drop policy if exists "Users can delete own documents from storage" on storage.objects;

create policy "Users can view own documents in storage"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'docusmart-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can upload own documents to storage"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'docusmart-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can update own documents in storage"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'docusmart-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'docusmart-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can delete own documents from storage"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'docusmart-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
