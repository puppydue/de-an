-- Tin mời mua, email, số liệu HTX tự khai cho từng loại rau, sổ cũ, HTX đăng ký, nhật ký gọi AI.

alter table public.households add column email text check (email is null or length(email) <= 200), add column email_verified_at timestamptz, add column email_marketing boolean not null default false, add column email_consent_at timestamptz;
alter table public.notices add column marketing boolean not null default false, add column why text, add column clicked_at timestamptz, add column mailed_at timestamptz;
-- Tin đã có từ trước thì không gửi email lại.
update public.notices set mailed_at = now();
alter table public.crops add column aliases text[] not null default '{}';
alter table public.cooperatives add column certificate text;
alter table public.sowing_plans add column verdict text check (verdict in ('fit','unfit')), add column verdict_note text;

create table public.campaigns (
  id text primary key, round_id text not null references public.sale_rounds, crop_id text not null references public.crops, title text not null, body text not null,
  written_by text not null check (written_by in ('ai','luat','nguoi')), sent int not null check (sent >= 0), created_by text not null, created_at timestamptz not null default now()
);
create table public.emails (
  id text primary key, household_id text references public.households, notice_id text, kind text not null check (kind in ('notice','verify','optout','test')), marketing boolean not null default false, to_addr text not null, subject text not null, content jsonb not null,
  status text not null check (status in ('queued','sent','failed','cancelled','preview')), tries int not null default 0, error text, next_at timestamptz not null, sent_at timestamptz, created_at timestamptz not null default now()
);
create table public.coop_crops (
  id text primary key, cooperative_id text not null references public.cooperatives, crop_id text not null references public.crops, keep_days int check (keep_days between 0 and 60), deliver_hours int check (deliver_hours between 1 and 240),
  days_min int check (days_min between 5 and 200), days_max int check (days_max between 5 and 250), days_note text, updated_at timestamptz not null default now(),
  unique (cooperative_id, crop_id), check ((days_min is null) = (days_max is null) and (days_min is null or days_min <= days_max))
);
create table public.old_harvests (
  id text primary key, cooperative_id text not null references public.cooperatives, crop_id text not null references public.crops, sown_on date not null, harvested_on date not null, kg numeric check (kg >= 0), area_m2 numeric check (area_m2 > 0),
  created_by text not null, created_at timestamptz not null default now(), check (harvested_on > sown_on)
);
create table public.coop_applications (
  id text primary key, name text not null, area text not null, certificate text, contact text not null, phone text not null, farmers int not null check (farmers between 1 and 10000), crops text not null, note text,
  status text not null check (status in ('new','approved','rejected')), answer text, cooperative_id text references public.cooperatives, created_at timestamptz not null default now(), decided_at timestamptz
);
create table public.ai_calls (id text primary key, what text not null, model text not null, ok boolean not null, ms int not null, error text, created_at timestamptz not null default now());

create index on public.emails (status, next_at);
create index on public.emails (household_id);
create index on public.old_harvests (cooperative_id, crop_id);
create index on public.notices (created_at) where mailed_at is null;

do $$ declare t text; begin
  foreach t in array array['campaigns','emails','coop_crops','old_harvests','coop_applications','ai_calls'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['campaigns','emails','coop_crops','old_harvests','coop_applications','ai_calls'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy dieu_phoi on public.%I for select to authenticated using ((select quyen.vai()) = ''coordinator'')', t);
  end loop;
  foreach t in array array['coop_crops','old_harvests'] loop
    execute format('create policy htx on public.%I for select to authenticated using ((select quyen.vai()) in (''manager'',''farmer'') and cooperative_id = (select quyen.htx()))', t);
  end loop;
end $$;
create policy gia_dinh on public.emails for select to authenticated using ((select quyen.vai()) = 'household' and household_id = (select quyen.gia_dinh()));
