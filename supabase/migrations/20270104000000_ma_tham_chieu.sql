-- Mã tham chiếu của ngân hàng (FT...). Cùng một khoản có thể tới hai đường, webhook và máy tự hỏi SePay, nên cần mã chung để không tính hai lần.
alter table public.payments add column if not exists bank_code text;
create index if not exists payments_bank_code on public.payments (bank_code) where bank_code is not null;
