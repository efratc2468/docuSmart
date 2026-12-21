create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  document_type text,
  issuer text,
  document_date date,
  year smallint,
  category text,
  reference_number text,
  amount numeric(12, 2),
  valid_from date,
  valid_until date,
  summary text,
  extracted_data jsonb not null default '{}'::jsonb,
  processing_status text not null default 'pending'
    check (processing_status in ('pending', 'processing', 'processed', 'review')),
  storage_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists documents_user_id_idx
  on public.documents (user_id);

create index if not exists documents_category_idx
  on public.documents (category);

create index if not exists documents_created_at_idx
  on public.documents (created_at desc);

create or replace function public.set_documents_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists documents_set_updated_at on public.documents;

create trigger documents_set_updated_at
  before update on public.documents
  for each row
  execute function public.set_documents_updated_at();

alter table public.documents enable row level security;

create policy "Users can view their own documents"
  on public.documents
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own documents"
  on public.documents
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own documents"
  on public.documents
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own documents"
  on public.documents
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
