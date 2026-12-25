-- Mô hình ngày hái học từ sổ cũ của từng HTX. Chỉ có khi quản lý HTX bấm dùng.
alter table public.coop_crops add column learned jsonb;
alter table public.crop_batches drop constraint crop_batches_forecast_method_check;
alter table public.crop_batches add constraint crop_batches_forecast_method_check check (forecast_method in ('days','gdd','manual','learned'));
alter table public.forecasts drop constraint forecasts_method_check;
alter table public.forecasts add constraint forecasts_method_check check (method in ('days','gdd','manual','learned'));
