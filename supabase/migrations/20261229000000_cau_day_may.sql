-- Câu nông hộ đồng ý cho chợ dùng để dạy máy. Không ghi ai nói, không ghi HTX nào.
create table public.voice_samples (
  id text primary key, text text not null check (length(text) between 1 and 300),
  guess text not null check (guess in ('sow','water','fertilize','spray','harvest','note')),
  kind text not null check (kind in ('sow','water','fertilize','spray','harvest','note')),
  created_at timestamptz not null default now()
);
alter table public.voice_samples enable row level security;
revoke all on public.voice_samples from anon, authenticated;
