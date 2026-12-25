-- Mua sắm đầy đủ hơn, ảnh hồ sơ, bản tin nhà nông, việc máy làm thay HTX.

alter table public.cooperatives add column photo_id text, add column auto jsonb not null default '{"start":false,"finish":false,"keep":false}';
alter table public.households add column favorites text[] not null default '{}', add column addresses jsonb not null default '[]', add column gate_photo text;
alter table public.coop_applications add column photos jsonb not null default '[]';
alter table public.reviews add column photo_id text;
alter table public.photos drop constraint photos_kind_check;
alter table public.photos add constraint photos_kind_check check (kind in ('crop','dish','log','complaint','apply','coop','gate','review'));

-- Giá ngoài chợ do nông hộ, HTX, điều phối ghi lại, luôn kèm nơi và ngày.
create table public.price_reports (
  id text primary key, crop_id text not null references public.crops, price numeric not null check (price > 0 and price <= 1000000), place text not null, seen_on date not null,
  cooperative_id text references public.cooperatives, created_by text not null, created_at timestamptz not null default now()
);
-- Tin báo: chỉ giữ tựa, vài dòng đầu và đường dẫn về báo gốc.
create table public.news_items (
  id text primary key, source text not null, title text not null, summary text not null, url text not null, topic text not null check (topic in ('gia','thoi-tiet','dat','chinh-sach','trong-trot')), published_at timestamptz not null, created_at timestamptz not null default now()
);
create table public.questions (
  id text primary key, crop_id text not null references public.crops, household_id text not null references public.households, body text not null, answer text, answered_by text, cooperative_id text references public.cooperatives,
  status text not null check (status in ('open','answered','hidden')), created_at timestamptz not null default now(), answered_at timestamptz
);
-- Nông hộ báo số kg đã hái cho phiếu của HTX. Mỗi lứa trong một đợt chỉ có một dòng.
create table public.harvest_reports (
  id text primary key, round_id text not null references public.sale_rounds, cooperative_id text not null references public.cooperatives, farmer_id text not null references public.farmers, batch_id text not null references public.crop_batches,
  kg numeric not null check (kg >= 0), created_by text not null, created_at timestamptz not null default now()
);
create index on public.price_reports (crop_id, seen_on);
create index on public.news_items (published_at);
create index on public.questions (crop_id, status);
create index on public.harvest_reports (round_id, cooperative_id);

do $$ declare t text; begin
  foreach t in array array['price_reports','news_items','questions','harvest_reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy dieu_phoi on public.%I for select to authenticated using ((select quyen.vai()) = ''coordinator'')', t);
  end loop;
  foreach t in array array['price_reports','news_items'] loop
    execute format('create policy nguoi_trong on public.%I for select to authenticated using ((select quyen.vai()) in (''manager'',''farmer''))', t);
  end loop;
end $$;
create policy htx on public.harvest_reports for select to authenticated using (((select quyen.vai()) = 'manager' and cooperative_id = (select quyen.htx())) or ((select quyen.vai()) = 'farmer' and farmer_id = (select quyen.ho_nong())));
create policy gia_dinh on public.questions for select to authenticated using ((select quyen.vai()) = 'household' and household_id = (select quyen.gia_dinh()));
create policy htx on public.questions for select to authenticated using ((select quyen.vai()) = 'manager' and status <> 'hidden');
