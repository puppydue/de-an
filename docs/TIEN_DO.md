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
| 7. Tự động, Supabase, số liệu | Địa chỉ có khóa, phân quyền, CSV, hướng dẫn | Code xong. **Chưa nối Supabase, n8n, hosting thật** |

Các giai đoạn 2–7 được commit gộp thành vài lần, không tách mỗi giai đoạn một commit như kế hoạch.

## Đã kiểm tra

- 113 lượt kiểm thử đạt, chạy trên cả bản xem thử và PostgreSQL 16 thật dựng tạm trên máy.
- Trong đó có: 20 đơn đặt cùng lúc không bán vượt, HTX này không đọc được dữ liệu HTX kia, trọn vòng đời một đơn.
- Đóng vai trong trình duyệt cỡ điện thoại, đủ 10 bước của kịch bản, không có lỗi trình duyệt.
- 27 trang mở được, không tràn ngang ở bề ngang 390 điểm.
- Địa chỉ tự động: thiếu khóa hoặc sai khóa bị từ chối, chưa đặt khóa thì đóng.
- Lệnh nạp dữ liệu chạy được với PostgreSQL và từ chối ghi đè.

## Chưa kiểm tra

- Đăng nhập, đăng ký bằng Supabase thật; lệnh tạo tài khoản mới chỉ thử phần liệt kê.
- Gọi AI thật: chất lượng, giá, tốc độ.
- File quy trình n8n chưa nhập vào n8n thật.
- Micro và giọng nói trên điện thoại thật; quét mã QR bằng máy ảnh; chuyển khoản thật.
- Người dùng thật: chưa có nông dân hay gia đình nào thử.

## Làm tiếp

Xem `docs/CAN_HOI.md`, thay số giả định, rồi theo `docs/DUA_LEN_MANG.md`.

## Làm lại giao diện (25/12/2026)

- [x] Bỏ hình vẽ, viền dày, chữ bảng hiệu. Dùng ảnh chụp thật, nền trắng, một màu xanh chính
- [x] Website công khai cho máy tính và điện thoại, không cần đăng nhập
- [x] Trang mua hàng trên máy tính có giỏ bên phải; vai làm việc có cột mục lục bên trái
- [x] Khai báo để cài lên màn hình điện thoại
- [ ] Thử cài trên điện thoại thật (cần đưa web lên mạng trước)
- [ ] Thay các ảnh gần giống bằng ảnh tự chụp
