# Đưa Chợ Luống lên mạng

Làm theo thứ tự. **Chưa bước nào ở đây được chạy thật**, vì cần tài khoản của bạn. Tên nút trên các trang có thể đã đổi chút ít.

Quy tắc: khóa và mật khẩu chỉ nằm trong `.env.local` (trên máy) và phần cài đặt của dịch vụ. Không dán vào code, ảnh chụp hay GitHub.

## A. Supabase (dữ liệu và đăng nhập)

1. Vào supabase.com, tạo dự án mới. Chọn vùng Singapore. Lưu mật khẩu cơ sở dữ liệu.
2. Mở **SQL Editor**, dán toàn bộ file `supabase/migrations/20260301000000_khoi_tao.sql`, bấm Run. Chỉ chạy một lần.
3. Trên máy, chép `.env.example` thành `.env.local`, rồi điền:

   | Biến | Lấy ở đâu |
   | --- | --- |
   | `DATA_MODE` | Gõ `supabase` |
   | `NEXT_PUBLIC_SUPABASE_URL` | Settings → API |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API Keys, khóa công khai (publishable hoặc anon) |
   | `DATABASE_URL` | Nút Connect → Transaction pooler, thay mật khẩu vào |
   | `DATABASE_CA` | Database Settings → SSL → tải chứng chỉ, dán nội dung vào giữa hai dấu `"` |
   | `SUPABASE_SERVICE_ROLE_KEY` | Settings → API Keys, khóa bí mật. Chỉ dùng trên máy bạn |

4. Nạp dữ liệu. Để trình bày thì nạp dữ liệu mẫu:

   ```bash
   npm run nap-du-lieu-mau
   ```

   Để chạy thật thì chỉ nạp loại rau và kho món:

   ```bash
   npm run nap-du-lieu-mau -- --chi-danh-muc
   ```

   Chạy thật thì nhập HTX, nông hộ, luống và người dùng trong **Table Editor** của Supabase: bảng `cooperatives`, `farmers`, `plots`, `users`. Xem bảng mẫu để biết điền sao.
5. Xem ai chưa có tài khoản:

   ```bash
   npm run tao-tai-khoan
   ```

   Tạo cho từng người. Mật khẩu tạm chỉ hiện một lần:

   ```bash
   npm run tao-tai-khoan -- u-dieu-phoi email-cua-ban
   ```

6. Vào Authentication → URL Configuration, điền địa chỉ web. Bật xác nhận email.
7. Chạy `npm run dev`, thử đăng nhập bằng từng vai. Thử tài khoản HTX này không thấy số của HTX kia.

## B. Vercel (đưa web lên mạng)

1. Vào vercel.com, đăng nhập bằng GitHub **puppydue**, chọn Import repo `de-an`. Chọn đúng nhánh chứa code.
2. Ở Environment Variables, điền các biến như trên, **trừ** `SUPABASE_SERVICE_ROLE_KEY`. Thêm `DIA_CHI_WEB` là địa chỉ web, dùng cho mã QR trên giỏ.
3. Chọn vùng chạy gần Supabase (Singapore, sin1) trong Settings → Functions.
4. Deploy, mở thử trên điện thoại.

Để `DATA_MODE=demo` trên Vercel thì dữ liệu có thể tự mất bất cứ lúc nào, và mọi người dùng chung. Chỉ hợp để xem giao diện.

## C. AI

1. Tạo tài khoản ở platform.claude.com, nạp tiền, **đặt hạn mức chi**, tạo khóa.
2. Điền `ANTHROPIC_API_KEY`. Muốn rẻ thì đặt `AI_MODEL=claude-haiku-5-5`.
3. Chạy bộ chấm bằng AI thật rồi tự chấm trong Excel:

   ```bash
   npm run bo-cham
   ```

   Cột "Cách làm" ghi `ai` là AI trả lời, `luat` là máy đã phải dùng luật.

## D. n8n (việc tự động)

1. Tạo khóa ngẫu nhiên, điền vào `KHOA_TU_DONG` ở Vercel (ít nhất 24 ký tự):

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

2. Trong n8n: Import from File → `docs/n8n/cho-luong.json`.
3. Tạo một Credential loại **Header Auth**: Name là `Authorization`, Value là `Bearer ` cộng khóa vừa tạo. Chọn nó cho bốn ô gọi web.
4. Thay `https://DIA-CHI-WEB-CUA-BAN` bằng địa chỉ thật ở cả bốn ô.
5. Bấm chạy thử từng nhánh, thấy `"ok": true` rồi bật Active.

| Lúc | Việc |
| --- | --- |
| 5 giờ sáng | Lấy nhiệt độ hôm qua từ Open-Meteo, dự báo lại, soạn tin cứu rau |
| 9 giờ sáng | Nhắc chuyển tiền, nhắc nhận rau, gửi món |
| Mỗi 10 phút | Khóa đợt đã tới giờ |
| 20 giờ chủ nhật | Tính kế hoạch gieo |

## E. Mã QR chuyển khoản

Điền `NGAN_HANG_BIN` (mã 6 số của ngân hàng), `NGAN_HANG_SO_TK`, `NGAN_HANG_TEN_TK`. **Quét thử và chuyển 1.000đ cho chính mình** trước khi cho khách dùng. Để trống thì chỉ hiện mã thử.

## Bảo mật

Đã làm: phân quyền hai lớp; địa chỉ tự động có khóa; không ghi khóa vào code; gia đình không tải được CSV; nhật ký không sửa được; đơn của nhà khác trả về "không thấy".

Rủi ro còn lại:

1. **Bản xem thử không có mật khẩu.** Ai mở cũng chọn được mọi vai. Không nhập dữ liệu thật vào đó.
2. `DATABASE_URL` có toàn quyền. Lộ là mất hết. Nghi lộ thì đổi mật khẩu ngay trong Supabase.
3. Ai có mã QR trên giỏ đều xem được nguồn gốc giỏ đó (tên nông hộ, loại rau, số kg). Không thấy tên khách. Hãy xin phép nông hộ trước.
4. Một nhà có thể giữ nhiều rau mà không trả tiền tới giờ khóa. Điều phối cần để ý.
5. Chưa giới hạn số lần gọi AI của một người. Vì vậy phải đặt hạn mức chi.
6. Mật khẩu tạm: chưa có màn hình đổi hay quên mật khẩu. Đổi trong Supabase.
7. Chưa có người chuyên bảo mật kiểm tra. Cần làm trước khi thu tiền thật.
8. Tên và thói quen ăn uống là dữ liệu cá nhân. Cần xin đồng ý và có cách xóa khi khách yêu cầu.
9. Supabase gói miễn phí không tự sao lưu. Tự xuất dữ liệu định kỳ.
