begin;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  name text not null
    check (
      btrim(regexp_replace(name, '[[:space:]]+', ' ', 'g')) <> ''
    ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_id_user_id_key unique (id, user_id)
);

-- Normalize whitespace first, then trim and compare without case sensitivity.
create unique index categories_user_normalized_name_uidx
  on public.categories (
    user_id,
    lower(btrim(regexp_replace(name, '[[:space:]]+', ' ', 'g')))
  );

alter table public.documents
  add column ai_suggested_category text,
  add column category_id uuid;

-- Preserve existing category text as a Gemini suggestion.
update public.documents
set ai_suggested_category = category
where ai_suggested_category is null
  and category is not null;

alter table public.documents
  add constraint documents_category_user_fkey
  foreign key (category_id, user_id)
  references public.categories (id, user_id)
  on delete no action;

alter table public.categories enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete
  on table public.categories to authenticated;

create policy "Users can view their own categories"
  on public.categories
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own categories"
  on public.categories
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own categories"
  on public.categories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own categories"
  on public.categories
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Replace the existing policies' checks; do not add a permissive parallel policy.
alter policy "Users can insert their own documents"
  on public.documents
  with check (
    (select auth.uid()) = user_id
    and (
      category_id is null
      or exists (
        select 1
        from public.categories c
        where c.id = documents.category_id
          and c.user_id = (select auth.uid())
      )
    )
  );

alter policy "Users can update their own documents"
  on public.documents
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      category_id is null
      or exists (
        select 1
        from public.categories c
        where c.id = documents.category_id
          and c.user_id = (select auth.uid())
      )
    )
  );

create or replace function public.set_documents_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger categories_set_updated_at
  before update on public.categories
  for each row
  execute function public.set_documents_updated_at();

create or replace function public.detach_documents_from_category_before_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.documents as d
     set category_id = null
   where d.category_id = old.id
     and d.user_id = old.user_id;

  return old;
end;
$$;

create trigger categories_detach_documents_before_delete
  before delete on public.categories
  for each row
  execute function public.detach_documents_from_category_before_delete();

-- These functions are used as triggers, not exposed RPC operations.
-- Revoke direct EXECUTE after trigger creation.
revoke all on function public.set_documents_updated_at()
  from public, anon, authenticated;

revoke all on function public.detach_documents_from_category_before_delete()
  from public, anon, authenticated;

commit;
