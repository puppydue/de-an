-- Sàn tự chạy: tài khoản HTX, lệnh chuyển tiền đi, khiếu nại do HTX trả lời, người giao của HTX, tự hẹn giao lại.
create table public.coop_banks (id text primary key references public.cooperatives(id) on delete cascade, bin text not null, account text not null, name text not null, changed_at timestamptz not null default now());
create table public.transfers (
  id text primary key, kind text not null check (kind in ('coop','refund')), ref text not null unique, cooperative_id text references public.cooperatives(id), household_id text, round_id text, preorder_id text,
  amount integer not null check (amount > 0), fee integer not null default 0 check (fee >= 0), deducted integer not null default 0 check (deducted >= 0),
  to_bin text, to_account text, to_name text, status text not null check (status in ('waiting','sending','done','failed')), attempts integer not null default 0, provider_id text, error text,
  created_at timestamptz not null default now(), sent_at timestamptz, done_at timestamptz);
create index on public.transfers (status);
create index on public.transfers (cooperative_id);
create index on public.transfers (preorder_id);
alter table public.households add column refund_bank jsonb;
alter table public.payments drop constraint payments_method_check;
alter table public.payments add constraint payments_method_check check (method in ('bank','manual','credit'));
alter table public.complaints add column item_id text;
alter table public.complaints add column asked integer not null default 0 check (asked >= 0);
alter table public.complaints add column stage text not null default 'market' check (stage in ('coop','market'));
alter table public.complaints add column cooperative_id text references public.cooperatives(id);
alter table public.complaints add column reply_by timestamptz;
alter table public.complaints add column charged_to text;
alter table public.complaints add column decided_by text;
alter table public.complaints add column appealed boolean not null default false;
create index on public.complaints (cooperative_id, status);
alter table public.couriers add column cooperative_id text references public.cooperatives(id);
alter table public.couriers add column pending boolean not null default false;
alter table public.shipments add column assigned_at timestamptz;
alter table public.shipments add column next_at timestamptz;
alter table public.shipments add column passed jsonb not null default '[]';
-- HTX chưa từng chọn gì thì bật sẵn máy làm thay. HTX tắt lại được trong mục Máy làm thay.
update public.cooperatives set auto = '{"start":true,"finish":true,"keep":true}'::jsonb where auto = '{"start":false,"finish":false,"keep":false}'::jsonb;
do $$ declare t text; begin
  foreach t in array array['coop_banks','transfers'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy dieu_phoi on public.%I for select to authenticated using ((select quyen.vai()) = ''coordinator'')', t);
  end loop;
end $$;
create policy htx on public.coop_banks for select to authenticated using ((select quyen.vai()) = 'manager' and id = (select quyen.htx()));
create policy htx on public.transfers for select to authenticated using ((select quyen.vai()) = 'manager' and kind = 'coop' and cooperative_id = (select quyen.htx()));
create policy gia_dinh on public.transfers for select to authenticated using ((select quyen.vai()) = 'household' and kind = 'refund' and household_id = (select quyen.gia_dinh()));
create policy htx on public.complaints for select to authenticated using ((select quyen.vai()) = 'manager' and cooperative_id = (select quyen.htx()));
create policy htx on public.couriers for select to authenticated using ((select quyen.vai()) = 'manager' and cooperative_id = (select quyen.htx()));
