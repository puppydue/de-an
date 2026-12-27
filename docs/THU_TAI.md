# Thử nhiều người dùng cùng lúc

Chạy ngày 27/12/2026. Web chạy bản thật trong Docker, giới hạn **1 nhân, 2 GB bộ nhớ**, cỡ một máy chủ thuê rẻ. Người dùng là **người ảo**, dữ liệu là **giả định**.

Người ảo làm việc như người thật: gia đình đăng nhập, xem chợ, đặt rau, hủy đơn; nông hộ ghi sổ; hợp tác xã và điều phối xem bảng; khách lạ xem website. Mỗi người nghỉ 2 tới 8 giây giữa hai việc (nông hộ 3 tới 12 giây).

## Tranh nhau mua

Rau muống còn 19 kg. **60 nhà cùng bấm đặt 2 kg trong một lúc.** Đúng 9 nhà đặt được, 51 nhà được báo số kg còn lại. Không bán quá một kg nào.

## Chạy dài 60 phút, 40 người

| Đo | Kết quả |
| --- | --- |
| Số lượt | 32.196 |
| Lượt lỗi | **0** |
| Mở trang chợ | Một nửa số lần dưới 0,07 giây; 95% dưới 0,33 giây |
| Đặt rau | Một nửa số lần dưới 0,07 giây; 95% dưới 0,33 giây |
| Lâu nhất | 1,6 giây |
| Bộ nhớ | 570 MB ở phút thứ 5, 594 MB ở phút thứ 60. Tăng chậm dần, chưa thấy rò |
| Dữ liệu trên đĩa | Từ 43 MB lên 63 MB |

**Đếm lại sổ sau khi chạy** (cả các lần thử ngắn trước đó): thêm 3.262 đơn, 3.121 đơn hủy, 1.376 dòng sổ vườn. Số kg đã giữ cộng số kg còn lại của từng loại rau **bằng đúng** lúc đầu. Đơn nào cũng có dòng nhật ký.

## Bao nhiêu người thì chậm?

| Người cùng lúc | Mở chợ, một nửa số lần | Mở chợ, 95% số lần | Lỗi |
| --- | --- | --- | --- |
| 40 | 0,07 giây | 0,33 giây | 0 |
| 50 | 0,1 giây | 1,1 giây | 0 |
| 120 | 1 giây | 2,3 giây | 0 |
| 250 (bản trước khi sửa) | 1,6 giây | 2,1 giây | 135 lần đăng nhập quá 30 giây |

Dòng 40 đo trong 60 phút, các dòng sau đo khoảng 1 phút và tính cả lúc mọi người đang đăng nhập. "Cùng lúc" là đang bấm liên tục, không phải tổng số khách. Đông hơn 100 người bấm cùng lúc thì nên thuê máy 2 nhân trở lên (chưa đo).

## Lỗi tìm ra và đã sửa

| Lỗi | Đã sửa |
| --- | --- |
| Trong Docker, hai chương trình có thể cùng mở kho dữ liệu, làm hỏng dữ liệu | Tệp khóa ghi thêm tên máy và giờ. Đã thử lại: chương trình thứ hai bị chặn |
| Nhiều người đăng nhập cùng lúc làm chậm lây người đang xem | Kiểm mật khẩu xếp hàng từng người |
| Cả lớp, cả HTX dùng chung một wifi dễ bị chặn vì "thử quá nhiều lần" | Nới mức chặn theo địa chỉ mạng. Dò mật khẩu vẫn bị khóa theo từng tài khoản |
| Cổng 3000 mở ra ngoài, Docker lại đi vòng qua tường lửa | Chỉ mở trong nội bộ máy chủ |

## Chưa thử

- Người thật, mạng di động thật.
- Chạy nhiều ngày liền.
- Nhiều người cùng gửi ảnh cho máy đọc. Việc này nặng, máy làm từng ảnh một.
- Bản dùng Supabase, Vercel.

## Chạy lại

Cần một kho dữ liệu **trống**, không chạy trên dữ liệu thật. Tệp ở `tests/tai/`: `chuan-bi.ts` tạo tài khoản, `thu-tai.mjs` thả người ảo, `kiem-lai.ts` đếm lại sổ.
