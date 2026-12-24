alter table public.documents
  add column if not exists ai_analysis_status text not null default 'pending'
    check (ai_analysis_status in ('pending', 'processing', 'processed', 'review')),
  add column if not exists ai_analysis_error text,
  add column if not exists ai_analyzed_at timestamptz;
