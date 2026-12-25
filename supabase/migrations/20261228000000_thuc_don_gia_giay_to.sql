-- Thực đơn tuần, giá bán lẻ và giá thu mua, logo và giấy chứng nhận của HTX, số chi tiết của kế hoạch gieo.

-- Tách từng con số của đề xuất gieo để trang hiện thành ô, không phải đọc cả câu.
alter table public.sowing_plans add column parts jsonb;
-- Điều nhà mình thích trong mâm cơm và thực đơn đã lưu gần nhất.
alter table public.households add column menu jsonb;
-- Logo do HTX tự tải lên; giấy chứng nhận ghi nơi cấp, số giấy, ngày hết hạn và ảnh chụp giấy.
alter table public.cooperatives add column logo_id text, add column cert jsonb;
alter table public.photos drop constraint photos_kind_check;
alter table public.photos add constraint photos_kind_check check (kind in ('crop','dish','log','complaint','apply','coop','gate','review','logo','cert'));
-- 'le' là giá bán lẻ ngoài chợ, 'thu-mua' là giá thương lái hoặc nơi thu mua trả. source_url có khi giá lấy từ bài báo.
alter table public.price_reports add column kind text not null default 'le' check (kind in ('le','thu-mua')), add column source_url text;
