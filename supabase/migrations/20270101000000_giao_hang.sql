-- Giao hàng: phí, khung giờ, người giao, chuyến giao và từng chặng đường.
alter table public.preorders add column ship_fee integer not null default 0 check (ship_fee >= 0);
alter table public.preorders add column ship_way text not null default 'home' check (ship_way in ('home','pickup'));
alter table public.preorders add column ship_slot text;
alter table public.preorders add column ship_district text;
alter table public.preorders add column ship_lat double precision check (ship_lat between -90 and 90);
alter table public.preorders add column ship_lng double precision check (ship_lng between -180 and 180);
alter table public.households add column lat double precision check (lat between -90 and 90);
alter table public.households add column lng double precision check (lng between -180 and 180);
alter table public.photos drop constraint photos_kind_check;
alter table public.photos add constraint photos_kind_check check (kind in ('crop','dish','log','complaint','apply','coop','gate','review','logo','cert','proof'));
create table public.couriers (
  id text primary key, name text not null, phone text not null, token text not null unique, active boolean not null default true,
  districts jsonb not null default '[]', lat double precision, lng double precision, seen_at timestamptz, created_at timestamptz not null default now());
create table public.shipments (
  id text primary key, preorder_id text not null unique references public.preorders(id) on delete cascade, round_id text not null references public.sale_rounds(id),
  household_id text not null references public.households(id) on delete cascade, carrier text not null check (carrier in ('own','ahamove','pickup')), courier_id text references public.couriers(id),
  status text not null check (status in ('waiting','picked','moving','delivered','failed','returned')), stop integer not null default 0, tries integer not null default 0,
  carrier_ref text, carrier_name text, carrier_phone text, carrier_fee integer, carrier_error text, tracking_url text, proof_photo text, fail_reason text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), delivered_at timestamptz);
create table public.shipment_events (
  id text primary key, shipment_id text not null references public.shipments(id) on delete cascade, household_id text not null, status text not null, note text not null, by_name text not null, created_at timestamptz not null default now());
create index on public.shipments (round_id);
create index on public.shipments (courier_id, status);
create index on public.shipments (carrier_ref);
create index on public.shipment_events (shipment_id);
do $$ declare t text; begin
  foreach t in array array['couriers','shipments','shipment_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy dieu_phoi on public.%I for select to authenticated using ((select quyen.vai()) = ''coordinator'')', t);
  end loop;
end $$;
create policy gia_dinh on public.shipments for select to authenticated using ((select quyen.vai()) = 'household' and household_id = (select quyen.gia_dinh()));
create policy gia_dinh on public.shipment_events for select to authenticated using ((select quyen.vai()) = 'household' and household_id = (select quyen.gia_dinh()));
