# Rau Ni

**Đặt rau từ khi còn trên luống.**

Nền tảng thương mại điện tử kết nối cung – cầu rau an toàn giữa các hợp tác xã (HTX) và hộ gia đình tại Đà Nẵng. Đây là đề án tốt nghiệp của một sinh viên TMĐT, không phải dân lập trình chuyên.

## Bài toán (đọc trước khi làm bất cứ việc gì)

Rau tươi dễ hỏng, nên phải **tìm được người mua trước khi hái**, và để **đơn hàng quyết định vụ sau nên gieo gì**.

- Vòng ngắn: lứa đang trồng → dự báo ngày hái → gia đình đặt trước → khớp HTX → hái đúng số → giao.
- Vòng dài: đơn hàng → cộng nhu cầu → đề xuất kế hoạch gieo → HTX duyệt → lứa mới.

Phần CHÍNH là sàn đặt trước và khớp đơn. Sổ tay nông dân số chỉ cấp dữ liệu. Đừng biến dự án thành phần mềm quản lý trang trại.

Chi tiết nghiệp vụ, công thức và ví dụ kiểm tra nằm ở `docs/DAC_TA.md`. Khi code và đặc tả mâu thuẫn, theo đặc tả và ghi vào `docs/CAN_HOI.md`.

## Cách làm việc với tôi

- Trả lời bằng tiếng Việt, câu ngắn, tránh thuật ngữ. Bắt buộc dùng thuật ngữ thì giải thích trong một câu.
- Có hai chế độ, tùy prompt của tôi:
  - **Làm trọn bộ:** làm liên tục các giai đoạn 1–7 trong `docs/PROMPT_TUNG_BUOC.md`, không dừng chờ duyệt. Chỗ chưa rõ thì chọn cách đơn giản nhất đúng đặc tả và ghi vào `docs/CAN_HOI.md`.
  - **Sửa lẻ:** chỉ sửa đúng phần tôi yêu cầu. Thay đổi lớn thì nêu kế hoạch trước.
- Xong mỗi giai đoạn phải chạy kiểm thử, sửa hết lỗi, commit, đẩy lên nhánh và cập nhật `docs/TIEN_DO.md`. Phiên mới đọc file này để làm tiếp.
- Không tự thêm tính năng. Có ý hay thì ghi vào `docs/Y_TUONG_SAU.md`.
- Không chắc về nghiệp vụ nông nghiệp thì dùng số giả định có ghi nhãn, để trong một file cấu hình dễ sửa, và ghi vào `docs/CAN_HOI.md`.
- Làm xong: cho tôi biết cách chạy thử, đã kiểm tra gì, còn thiếu gì.
- Tôi phải tự giải thích được hệ thống trước hội đồng. Sau mỗi giai đoạn, viết phần giải thích dễ hiểu vào `docs/GIAI_THICH.md`.
- Ghi vào `docs/NHAT_KY_AI.md`: ngày và việc AI đã làm. Cột "sinh viên đã kiểm tra" để trống cho tôi tự điền, không điền thay.

## Công nghệ

- Next.js (App Router) + TypeScript + Tailwind CSS. Chỉ một ứng dụng web, ưu tiên màn hình điện thoại.
- Cơ sở dữ liệu: Supabase (PostgreSQL). Cấu trúc bảng nằm trong `supabase/migrations/`.
- Công thức và luật nghiệp vụ viết thành hàm thuần trong `src/domain/`, không gọi cơ sở dữ liệu hay AI ở đó.
- Truy cập dữ liệu đi qua `src/data/`, có hai bản: `demo` (dữ liệu mẫu, chạy ngay không cần tài khoản) và `supabase`. Chọn bằng biến `DATA_MODE`.
- AI gọi qua `src/ai/`. Không có khóa API thì tự dùng cách thay thế theo luật, ứng dụng vẫn chạy.
- Kiểm thử bằng Vitest. Mọi hàm trong `src/domain/` phải có kiểm thử.

## Luật không được vi phạm

1. Không cho hái trước ngày hết thời gian cách ly thuốc.
2. Không bán quá số kg còn bán được.
3. AI không tự chốt đơn, không chia đơn giữa các HTX, không quyết định kế hoạch gieo. AI chỉ đưa bản nháp để người xác nhận.
4. AI chỉ gợi ý món có trong kho món đã duyệt. Không nói rau chữa bệnh.
5. Mỗi HTX chỉ thấy số liệu của mình.
6. Mọi thay đổi về số kg và trạng thái đơn đều được ghi lại: ai, lúc nào, vì sao.
7. Dữ liệu mẫu và số giả định phải ghi rõ là "giả định".
8. Không đưa khóa API, mật khẩu hay dữ liệu thật của nông dân, khách hàng lên GitHub. Dùng `.env.local` và `.env.example`.

## Tên gọi thống nhất

| Tiếng Việt | Trong code |
| --- | --- |
| Hợp tác xã | cooperative |
| Nông hộ | farmer |
| Hộ gia đình | household |
| Lứa rau | crop_batch |
| Nhật ký | farm_log |
| Hàng đã hứa | commitment |
| Đơn đặt trước | preorder |
| Gói tuần | weekly_plan |
| Phân bổ đơn cho HTX | allocation |
| Phiếu hái | harvest_ticket |
| Kế hoạch gieo | sowing_plan |
| Người giao | courier |
| Chuyến giao | shipment |

Chữ hiển thị trên màn hình luôn là tiếng Việt.
