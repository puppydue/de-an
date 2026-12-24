-- Vận hành thật: tài khoản riêng, địa chỉ giao, tiền vào ra, góp ý, ảnh, thông báo đẩy, cài đặt.

alter table public.cooperatives add column phone text, add column active boolean not null default true;
alter table public.farmers add column phone text, add column active boolean not null default true;
alter table public.plots add column active boolean not null default true;
alter table public.crops add column active boolean not null default true, add column photo_id text;
alter table public.dishes add column photo_id text;
alter table public.users add column active boolean not null default true, add column created_at timestamptz not null default now();
alter table public.households add column phone text, add column address text, add column delivery_note text, add column refund_account text, add column consent_at timestamptz, add column created_at timestamptz not null default now();
alter table public.farm_logs add column client_key text unique;
alter table public.preorders add column paid_amount numeric not null default 0 check (paid_amount >= 0), add column ship_name text, add column ship_phone text, add column ship_address text, add column ship_note text;
alter table public.notices add column farmer_id text references public.farmers, add column for_role text check (for_role in ('coordinator')), add column link text, add column read_at timestamptz, add column pushed_at timestamptz;

create table public.accounts (
  id text primary key references public.users, phone text not null unique check (phone ~ '^0[0-9]{9}$'), password_hash text not null, must_change boolean not null default false,
  failed int not null default 0, locked_until timestamptz, last_login_at timestamptz, created_at timestamptz not null default now()
);
create table public.sessions (id text primary key, user_id text not null references public.users, device text not null, created_at timestamptz not null default now(), expires_at timestamptz not null, seen_at timestamptz not null);
create table public.settings (id text primary key, value jsonb not null);
create table public.payments (
  id text primary key, preorder_id text references public.preorders, amount numeric not null check (amount > 0), method text not null check (method in ('bank','manual')), bank_ref text unique, memo text not null,
  status text not null check (status in ('matched','unmatched','ignored')), note text, created_by text not null, created_at timestamptz not null default now(), check ((status = 'matched') = (preorder_id is not null))
);
create table public.payouts (
  id text primary key, round_id text not null references public.sale_rounds, cooperative_id text not null references public.cooperatives, amount numeric not null check (amount >= 0), fee numeric not null check (fee >= 0),
  note text, created_by text not null, created_at timestamptz not null default now(), unique (round_id, cooperative_id)
);
create table public.complaints (
  id text primary key, preorder_id text not null references public.preorders, household_id text not null references public.households, kind text not null check (kind in ('damaged','missing','wrong','late','other')), message text not null, photo_id text,
  status text not null check (status in ('open','closed')), answer text, refund numeric not null default 0 check (refund >= 0), created_at timestamptz not null default now(), closed_at timestamptz
);
create table public.photos (id text primary key, kind text not null check (kind in ('crop','dish','log','complaint')), ref text not null, mime text not null check (mime in ('image/jpeg','image/png','image/webp')), data text not null check (length(data) < 1500000), created_by text not null, created_at timestamptz not null default now());
create table public.push_subscriptions (id text primary key, user_id text not null references public.users, endpoint text not null, p256dh text not null, auth text not null, created_at timestamptz not null default now());
create table public.job_runs (id text primary key, job text not null, ran_on date not null, ok boolean not null, detail text not null, created_at timestamptz not null default now());
create table public.ai_usage (id text primary key, user_id text not null references public.users, day date not null, used int not null check (used >= 0));

create index on public.sessions (user_id);
create index on public.payments (preorder_id);
create index on public.payments (status);
create index on public.complaints (household_id);
create index on public.photos (kind, ref);
create index on public.push_subscriptions (user_id);
create index on public.notices (created_at) where pushed_at is null;

-- Phân quyền: mặc định không ai đọc được bảng mới, rồi mở từng bảng.
do $$ declare t text; begin
  foreach t in array array['accounts','sessions','settings','payments','payouts','complaints','photos','push_subscriptions','job_runs','ai_usage'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['payments','payouts','complaints'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy dieu_phoi on public.%I for select to authenticated using ((select quyen.vai()) = ''coordinator'')', t);
  end loop;
end $$;
create policy htx on public.payouts for select to authenticated using ((select quyen.vai()) = 'manager' and cooperative_id = (select quyen.htx()));
create policy gia_dinh on public.complaints for select to authenticated using ((select quyen.vai()) = 'household' and household_id = (select quyen.gia_dinh()));
drop policy nguoi_nhan on public.notices;
create policy nguoi_nhan on public.notices for select to authenticated using (status = 'sent' and (
  ((select quyen.vai()) = 'manager' and cooperative_id = (select quyen.htx())) or ((select quyen.vai()) = 'farmer' and farmer_id = (select quyen.ho_nong())) or ((select quyen.vai()) = 'household' and household_id = (select quyen.gia_dinh()))));
-- Tài khoản đã khóa thì coi như không có vai nào.
create or replace function quyen.toi() returns public.users language sql stable security definer set search_path = '' as $$ select u.* from public.users u where u.auth_user_id = (select auth.uid()) and u.active limit 1 $$;
