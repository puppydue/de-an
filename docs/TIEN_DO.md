# Tiến độ

Cập nhật: 25/12/2026. Phiên sau đọc file này trước.

| Giai đoạn | "Xong khi" | Trạng thái |
| --- | --- | --- |
| 1. Khung, bảng, dữ liệu mẫu | Chạy theo README, thấy dữ liệu, kiểm thử đạt | Xong |
| 2. Sổ tay và dự báo | Ví dụ 4.1 đạt | Xong |
| 3. Sàn đặt trước | Ví dụ 4.2 đạt, hủy thì trả lại kg | Xong |
| 4. Khớp đơn, phiếu hái, cứu rau | Ví dụ 12 giỏ đạt, có thử thiếu, dư, chia giỏ | Xong |
| 5. Kế hoạch gieo | Ví dụ 4.5 ra 30 m² | Xong |
| 6. AI | Chạy được khi không có khóa, có 20 câu nói và 20 hộ | Code xong. **Chưa gọi AI thật** |
| 7. Tự động, phân quyền, số liệu | Địa chỉ có khóa, phân quyền, CSV, hướng dẫn | Xong. **Chưa đưa lên mạng thật** |
| 8. Vận hành thật (thêm theo yêu cầu) | Từ web trống đi hết một vòng, không cần lệnh nào | Xong trên máy |

## Giai đoạn 8 có gì

- [x] Tài khoản bằng số điện thoại, đăng ký, đổi, quên, cấp lại mật khẩu
- [x] Thiết lập lần đầu bằng mã trong cửa sổ lệnh
- [x] Cơ sở dữ liệu có sẵn trong ứng dụng, hoặc trỏ sang PostgreSQL ở ngoài
- [x] Màn hình quản lý: HTX, nông hộ, luống, loại rau, món, người dùng, cài đặt
- [x] Tiền vào tự xác nhận (SePay), gắn tay, tiền hoàn khách, tiền trả HTX
- [x] Danh sách giao hàng, góp ý sau khi nhận
- [x] Ghi sổ khi mất mạng, ảnh tải lên, thông báo đẩy
- [x] Việc tự động chạy trong web, tự mở đợt, lấy nhiệt độ
- [x] Sao lưu mỗi đêm, nạp lại
- [x] Khách tải và xóa dữ liệu của mình
- [x] Mở bằng một cú bấm trên Windows, có Dockerfile

## Đã kiểm tra

- 152 kiểm thử đạt, trên bản xem thử và PostgreSQL trong ứng dụng. Phần nghiệp vụ chạy lại trên PostgreSQL 16 cài riêng: 46 đạt.
- Trình duyệt thật, bản xem thử: đủ 10 bước.
- Trình duyệt thật, bản chạy thật: từ web trống, thiết lập, ghi sổ lúc mất mạng, đặt, báo tiền giả lập, khóa, tắt mở lại, hái, giao, góp ý, hoàn tiền, trả HTX, quên mật khẩu, xóa tài khoản, nạp lại sao lưu. Không có lỗi trình duyệt, không tràn ngang trên điện thoại.
- Tắt ngang chương trình rồi mở lại: dữ liệu còn nguyên.

## Chưa kiểm tra

- Tệp `.bat` trên máy Windows thật; đóng gói Docker; Vercel, Supabase, máy chủ thuê.
- Chuyển khoản thật, SePay thật (mới gửi tin giả lập đúng khuôn).
- AI thật: chất lượng, giá, tốc độ.
- Open-Meteo thật (mới thử bằng câu trả lời mẫu).
- Điện thoại thật: thông báo đẩy, cài lên màn hình chính, micro, quét mã bằng máy ảnh.
- Nhiều người dùng cùng lúc trong thời gian dài.
- Người dùng thật: chưa có nông dân hay gia đình nào thử.

## Làm tiếp

1. Mở web trên máy bạn, đi hết một vòng theo README.
2. Xem `docs/CAN_HOI.md`, thay số giả định.
3. Đưa lên mạng theo `docs/DUA_LEN_MANG.md`.

## Làm lại giao diện (25/12/2026)

- [x] Bỏ hình vẽ, viền dày, chữ bảng hiệu. Dùng ảnh chụp thật, nền trắng, một màu xanh chính
- [x] Website công khai cho máy tính và điện thoại, không cần đăng nhập
- [x] Trang mua hàng trên máy tính có giỏ bên phải; vai làm việc có cột mục lục bên trái
- [x] Khai báo để cài lên màn hình điện thoại
- [ ] Thử cài trên điện thoại thật (cần đưa web lên mạng trước)
- [ ] Thay các ảnh gần giống bằng ảnh tự chụp
