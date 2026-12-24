-- Chợ Luống: cấu trúc bảng, ràng buộc và phân quyền.
-- Ứng dụng GHI qua máy chủ (kết nối bằng DATABASE_URL). Người đăng nhập chỉ có quyền ĐỌC, và chỉ đọc phần của mình.

create table public.cooperatives (
  id text primary key, name text not null, address text not null, gather_point text not null,
  reserve_rate numeric not null default 0.2 check (reserve_rate >= 0 and reserve_rate < 1),
  loss_rate numeric not null default 0.2 check (loss_rate >= 0 and loss_rate < 1)
);
create table public.farmers (id text primary key, cooperative_id text not null references public.cooperatives, name text not null);
create table public.plots (
  id text primary key, cooperative_id text not null references public.cooperatives, farmer_id text not null references public.farmers,
  name text not null, area_m2 numeric not null check (area_m2 > 0), rest_days int not null default 7 check (rest_days >= 0)
);
create table public.crops (
  id text primary key, name text not null, family text not null, days_min int not null check (days_min > 0), days_max int not null,
  base_temp numeric not null, gdd_min numeric not null, gdd_max numeric not null, yield_kg_m2 numeric not null check (yield_kg_m2 > 0),
  sow_months int[] not null, price_per_kg numeric not null check (price_per_kg >= 0), is_assumed boolean not null default true,
  check (days_max >= days_min), check (gdd_max >= gdd_min)
);
create table public.crop_batches (
  id text primary key, cooperative_id text not null references public.cooperatives, farmer_id text not null references public.farmers,
  plot_id text not null references public.plots, crop_id text not null references public.crops, variety text,
  area_m2 numeric not null check (area_m2 > 0), sown_on date not null, expected_kg numeric not null check (expected_kg >= 0), farmer_guess_on date,
  status text not null check (status in ('growing','harvested','cancelled')),
  forecast_method text not null check (forecast_method in ('days','gdd','manual')), harvest_from date not null, harvest_to date not null, quarantine_until date,
  manual_from date, manual_to date, manual_reason text, actual_harvest_on date, actual_kg numeric check (actual_kg >= 0), created_at timestamptz not null default now(),
  check (harvest_to >= harvest_from),
  check (manual_from is null or length(trim(manual_reason)) > 0),
  -- Luật 1: không ghi nhận hái trước ngày hết cách ly.
  check (quarantine_until is null or harvest_from >= quarantine_until)
);
create table public.farm_logs (
  id text primary key, batch_id text not null references public.crop_batches, cooperative_id text not null references public.cooperatives, farmer_id text not null references public.farmers,
  kind text not null check (kind in ('water','fertilize','spray','harvest','note')), happened_on date not null, pesticide text, quarantine_days int check (quarantine_days >= 0),
  kg numeric check (kg >= 0), note text, photo text check (length(photo) < 700000), source text not null check (source in ('tap','voice')), created_by text not null, created_at timestamptz not null default now(),
  check (kind <> 'spray' or (pesticide is not null and quarantine_days is not null))
);
create table public.finance_entries (
  id text primary key, batch_id text not null references public.crop_batches, cooperative_id text not null references public.cooperatives, farmer_id text not null references public.farmers,
  kind text not null check (kind in ('income','expense')), amount numeric not null check (amount > 0), title text not null, happened_on date not null, created_at timestamptz not null default now()
);
create table public.contacts (id text primary key, cooperative_id text not null references public.cooperatives, name text not null, kind text not null check (kind in ('supplier','buyer','kitchen')), phone text, note text);
create table public.forecasts (
  id text primary key, batch_id text not null references public.crop_batches, cooperative_id text not null references public.cooperatives, made_on date not null,
  method text not null check (method in ('days','gdd','manual')), harvest_from date not null, harvest_to date not null, quarantine_until date, is_chosen boolean not null, reason text, created_by text, created_at timestamptz not null default now()
);
create table public.commitments (
  id text primary key, cooperative_id text not null references public.cooperatives, crop_id text not null references public.crops, batch_id text references public.crop_batches,
  buyer text not null, kg numeric not null check (kg > 0), deliver_on date not null, status text not null check (status in ('active','cancelled')), created_at timestamptz not null default now()
);
create table public.households (
  id text primary key, name text not null, size int not null check (size between 1 and 20), tastes text[] not null default '{}', avoid text[] not null default '{}',
  meals_per_week int not null default 5 check (meals_per_week between 1 and 21), district text not null, accepts_messages boolean not null default false
);
create table public.users (
  id text primary key, name text not null, role text not null check (role in ('farmer','manager','household','coordinator')),
  cooperative_id text references public.cooperatives, farmer_id text references public.farmers, household_id text references public.households, auth_user_id uuid unique,
  check (role <> 'farmer' or (farmer_id is not null and cooperative_id is not null)), check (role <> 'manager' or cooperative_id is not null), check (role <> 'household' or household_id is not null)
);
create table public.dishes (id text primary key, name text not null, intro text not null, tags text[] not null, allergens text[] not null, self_prep text[] not null, approved boolean not null default false);
create table public.dish_ingredients (id text primary key, dish_id text not null references public.dishes, crop_id text not null references public.crops, grams_per_person numeric not null check (grams_per_person > 0), substitute_for text references public.crops);
create table public.sale_rounds (
  id text primary key, name text not null, open_at timestamptz not null, lock_at timestamptz not null, harvest_on date not null, deliver_on date not null,
  status text not null check (status in ('open','matched','done')), locked_at timestamptz, match_input jsonb, check (lock_at > open_at), check (deliver_on >= harvest_on)
);
create table public.weekly_plans (id text primary key, household_id text not null references public.households, items jsonb not null, status text not null check (status in ('active','stopped')), created_at timestamptz not null default now());
create table public.preorders (
  id text primary key, round_id text not null references public.sale_rounds, household_id text not null references public.households, weekly_plan_id text references public.weekly_plans,
  status text not null check (status in ('placed','paid','locked','matched','harvesting','delivering','delivered','cancelled')), dish_ids text[] not null default '{}', suggested_dish_ids text[] not null default '{}',
  receipt_token text not null unique, paid_at timestamptz, delivered_at timestamptz, cancel_reason text, refund_due numeric not null default 0 check (refund_due >= 0), refunded numeric not null default 0 check (refunded >= 0), created_at timestamptz not null default now()
);
create table public.preorder_items (
  id text primary key, preorder_id text not null references public.preorders, crop_id text not null references public.crops, ordered_kg numeric not null check (ordered_kg >= 0), kg numeric not null check (kg >= 0),
  price_per_kg numeric not null check (price_per_kg >= 0), substituted_for text references public.crops
);
create table public.allocations (
  id text primary key, round_id text not null references public.sale_rounds, preorder_id text not null references public.preorders, preorder_item_id text not null references public.preorder_items,
  batch_id text not null references public.crop_batches, cooperative_id text not null references public.cooperatives, farmer_id text not null references public.farmers, crop_id text not null references public.crops,
  kg numeric not null check (kg > 0), actual_kg numeric check (actual_kg >= 0), reason text not null check (length(reason) > 0), status text not null check (status in ('active','void')), created_at timestamptz not null default now()
);
create table public.order_issues (
  id text primary key, round_id text not null references public.sale_rounds, preorder_id text not null references public.preorders, preorder_item_id text not null references public.preorder_items, crop_id text not null references public.crops,
  kg numeric not null check (kg > 0), cause text not null check (cause in ('shortage','forecast')), suggest_crop_id text references public.crops, status text not null check (status in ('pending','replaced','moved','refunded','cleared')), created_at timestamptz not null default now(), resolved_at timestamptz
);
create table public.harvest_tickets (id text primary key, round_id text not null references public.sale_rounds, cooperative_id text not null references public.cooperatives, status text not null check (status in ('new','harvesting','gathered')), created_at timestamptz not null default now(), gathered_at timestamptz, unique (round_id, cooperative_id));
create table public.reviews (id text primary key, preorder_id text not null unique references public.preorders, household_id text not null references public.households, rating int not null check (rating between 1 and 5), comment text, created_at timestamptz not null default now());
create table public.sowing_plans (
  id text primary key, run_id text not null, cooperative_id text not null references public.cooperatives, crop_id text not null references public.crops, plot_id text references public.plots, farmer_id text references public.farmers,
  sow_on date not null, harvest_week date not null, area_m2 numeric not null check (area_m2 >= 0), need_kg numeric not null, status text not null check (status in ('proposed','approved','rejected','excluded','unmet')), reason text not null, batch_id text references public.crop_batches, created_at timestamptz not null default now()
);
create table public.weather_daily (id date primary key, tmin numeric not null, tmax numeric not null, source text not null, check (tmax >= tmin));
create table public.audit_logs (id text primary key, at timestamptz not null default now(), actor_id text not null, actor_name text not null, cooperative_id text, entity text not null, entity_id text not null, action text not null, reason text not null, kg_before numeric, kg_after numeric);
create table public.notices (id text primary key, household_id text references public.households, cooperative_id text references public.cooperatives, kind text not null, ref text not null, title text not null, body text not null, status text not null check (status in ('draft','sent')), created_at timestamptz not null default now());

create index on public.crop_batches (cooperative_id, status);
create index on public.farm_logs (batch_id);
create index on public.forecasts (batch_id, made_on);
create index on public.preorders (round_id, status);
create index on public.preorders (household_id);
create index on public.preorder_items (preorder_id);
create index on public.allocations (batch_id) where status = 'active';
create index on public.allocations (round_id);
create index on public.notices (household_id);
create index on public.audit_logs (at);

-- Luật 2, lớp chặn cuối ở cơ sở dữ liệu: tổng đã hứa + đã phân bổ của một lứa không vượt số kg được bán.
create function public.chan_ban_vuot() returns trigger language plpgsql set search_path = public as $$
declare b_id text := new.batch_id; toi_da numeric; da_nhan numeric;
begin
  if b_id is null or new.status <> 'active' then return new; end if;
  if tg_op = 'UPDATE' and new.kg <= old.kg and new.batch_id is not distinct from old.batch_id and old.status = 'active' then return new; end if;
  select b.expected_kg * (1 - c.reserve_rate) into toi_da from crop_batches b join cooperatives c on c.id = b.cooperative_id where b.id = b_id for update of b;
  select coalesce((select sum(kg) from allocations where batch_id = b_id and status = 'active'), 0) + coalesce((select sum(kg) from commitments where batch_id = b_id and status = 'active'), 0) into da_nhan;
  if da_nhan > toi_da + 0.001 then raise exception 'Lứa % chỉ được bán % kg, đang ghi % kg', b_id, toi_da, da_nhan; end if;
  return new;
end $$;
create trigger chan_ban_vuot after insert or update on public.allocations for each row execute function public.chan_ban_vuot();
create trigger chan_ban_vuot after insert or update on public.commitments for each row execute function public.chan_ban_vuot();

-- Nhật ký thay đổi: chỉ thêm, không sửa, không xóa.
create function public.chan_sua_nhat_ky() returns trigger language plpgsql as $$ begin raise exception 'Không được sửa hay xóa nhật ký thay đổi'; end $$;
create trigger chi_them before update or delete on public.audit_logs for each row execute function public.chan_sua_nhat_ky();

-- ===== PHÂN QUYỀN =====
create schema if not exists quyen;
create function quyen.toi() returns public.users language sql stable security definer set search_path = '' as $$ select * from public.users where auth_user_id = (select auth.uid()) limit 1 $$;
create function quyen.vai() returns text language sql stable security definer set search_path = '' as $$ select (quyen.toi()).role $$;
create function quyen.htx() returns text language sql stable security definer set search_path = '' as $$ select (quyen.toi()).cooperative_id $$;
create function quyen.ho_nong() returns text language sql stable security definer set search_path = '' as $$ select (quyen.toi()).farmer_id $$;
create function quyen.gia_dinh() returns text language sql stable security definer set search_path = '' as $$ select (quyen.toi()).household_id $$;
create function quyen.don_cua_toi(don text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.preorders where id = don and household_id = quyen.gia_dinh()) $$;
grant usage on schema quyen to authenticated;
revoke execute on all functions in schema quyen from public;
grant execute on all functions in schema quyen to authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy dieu_phoi on public.%I for select to authenticated using ((select quyen.vai()) = ''coordinator'')', t);
  end loop;
  -- Ai có tài khoản cũng xem được
  foreach t in array array['crops','dishes','dish_ingredients','weather_daily','cooperatives','sale_rounds'] loop
    execute format('create policy moi_nguoi on public.%I for select to authenticated using ((select quyen.vai()) is not null)', t);
  end loop;
  -- Quản lý xem của HTX mình, nông hộ xem của hộ mình
  foreach t in array array['plots','crop_batches','farm_logs','finance_entries','allocations','sowing_plans'] loop
    execute format('create policy htx on public.%I for select to authenticated using (((select quyen.vai()) = ''manager'' and cooperative_id = (select quyen.htx())) or ((select quyen.vai()) = ''farmer'' and farmer_id = (select quyen.ho_nong())))', t);
  end loop;
  foreach t in array array['contacts','commitments','forecasts'] loop
    execute format('create policy htx on public.%I for select to authenticated using ((select quyen.vai()) in (''manager'',''farmer'') and cooperative_id = (select quyen.htx()))', t);
  end loop;
  foreach t in array array['harvest_tickets','audit_logs'] loop
    execute format('create policy htx on public.%I for select to authenticated using ((select quyen.vai()) = ''manager'' and cooperative_id = (select quyen.htx()))', t);
  end loop;
  foreach t in array array['preorders','weekly_plans','reviews'] loop
    execute format('create policy gia_dinh on public.%I for select to authenticated using ((select quyen.vai()) = ''household'' and household_id = (select quyen.gia_dinh()))', t);
  end loop;
  foreach t in array array['preorder_items','order_issues'] loop
    execute format('create policy gia_dinh on public.%I for select to authenticated using ((select quyen.vai()) = ''household'' and quyen.don_cua_toi(preorder_id))', t);
  end loop;
end $$;
create policy ban_than on public.users for select to authenticated using (auth_user_id = (select auth.uid()));
create policy htx on public.farmers for select to authenticated using (((select quyen.vai()) = 'manager' and cooperative_id = (select quyen.htx())) or ((select quyen.vai()) = 'farmer' and id = (select quyen.ho_nong())));
create policy gia_dinh on public.households for select to authenticated using ((select quyen.vai()) = 'household' and id = (select quyen.gia_dinh()));
create policy nguoi_nhan on public.notices for select to authenticated using (status = 'sent' and (((select quyen.vai()) = 'manager' and cooperative_id = (select quyen.htx())) or ((select quyen.vai()) = 'household' and household_id = (select quyen.gia_dinh()))));

-- Bộ đơn chụp lúc khóa đợt chứa số của mọi HTX: chỉ máy chủ đọc.
revoke select on public.sale_rounds from authenticated;
grant select (id, name, open_at, lock_at, harvest_on, deliver_on, status, locked_at) on public.sale_rounds to authenticated;
