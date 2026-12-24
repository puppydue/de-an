# Chợ Luống

Sàn đặt trước rau an toàn, kết nối các hợp tác xã (HTX) với gia đình ở Đà Nẵng. Đề án tốt nghiệp ngành Thương mại điện tử.

> Bản mặc định là **bản xem thử**. Tên người, số kg, giá, thời tiết đều là **giả định**.

## Chạy trên máy bạn

Cần cài [Node.js](https://nodejs.org) bản 22 trở lên và [Git](https://git-scm.com). Mở Terminal (Windows: PowerShell), chạy lần lượt:

```bash
git clone -b claude/cool-rubin-0fhzyj https://github.com/puppydue/de-an.git
```

```bash
cd de-an
```

```bash
npm install
```

```bash
npm run dev
```

Mở <http://localhost:3000>. Đây là trang chủ của website. Bấm **Dùng thử**, chọn một vai rồi bấm **Vào xem**. Không cần tài khoản hay khóa nào.

- **Tua 1 ngày**: giả vờ sang ngày hôm sau. Máy chạy luôn các việc tự động của ngày đó (khóa đơn tới giờ, dự báo, nhắc khách, chủ nhật thì tính kế hoạch gieo).
- **Đặt lại**: xóa những gì đã thử, nạp lại dữ liệu mẫu.
- Dữ liệu thử nằm trong `.data/demo.json` trên máy bạn.

## Thử đủ một vòng

1. Vai **Nông hộ**: Gieo lứa mới → chọn rau → Lưu. Thử thêm "Nói để ghi".
2. Vai **Gia đình**: vào Món, chọn vài món → Đặt trước.
3. Vai **Điều phối**: mở Đợt 5 → Đã nhận tiền → Khóa đợt và khớp đơn. Xem hai HTX được chia thế nào và lý do.
4. Bấm **Tua 1 ngày** tới đúng ngày hái.
5. Vai **Hợp tác xã** (làm với cả hai HTX): Phiếu hái → Bắt đầu hái → Đã gom xong.
6. Vai **Điều phối**: In tem QR, rồi Bắt đầu giao.
7. Vai **Gia đình**: Đơn → Mở trang nhận rau → Tôi đã nhận rau → Đánh giá.
8. Vai **Hợp tác xã**: Gieo → Tính đề xuất → sửa hoặc duyệt. Lứa mới hiện trong sổ của nông hộ.

## Các lệnh

| Lệnh | Làm gì |
| --- | --- |
| `npm run dev` | Chạy web để thử |
| `npm run kiem-tra` | Kiểm tra kiểu dữ liệu, chạy kiểm thử và đóng gói |
| `npm test` | Chỉ chạy kiểm thử |
| `npm run bo-cham` | Tạo lại hai bảng chấm 20 câu nói, 20 hộ trong `docs/cham/` (ghi đè, hãy chép file đã chấm ra trước) |
| `npm run nap-du-lieu-mau` | Nạp dữ liệu vào Supabase còn trống |
| `npm run tao-tai-khoan` | Tạo tài khoản cho nông hộ, HTX, điều phối |
| `npm run kich-hoat-viec -- khoa-don` | Gọi thử một việc tự động |

`scripts/kiem-thu-postgres.sh` chạy lại kiểm thử trên một PostgreSQL tạm (Linux, có sẵn PostgreSQL).

## Đọc gì tiếp

- [Giải thích hệ thống để bảo vệ](docs/GIAI_THICH.md)
- [Đưa lên mạng, nối Supabase, AI, n8n](docs/DUA_LEN_MANG.md)
- [Chỗ cần bạn quyết định](docs/CAN_HOI.md)
- [Tiến độ](docs/TIEN_DO.md) · [Đặc tả](docs/DAC_TA.md) · [Ý tưởng sau này](docs/Y_TUONG_SAU.md) · [Nhật ký AI](docs/NHAT_KY_AI.md)

## Thư mục

| Chỗ | Có gì |
| --- | --- |
| `src/config/gia-dinh.ts` | Mọi con số giả định |
| `src/domain/` | Công thức và luật, không dính tới cơ sở dữ liệu |
| `src/services/` | Các việc: đặt đơn, khóa đợt, duyệt gieo… Kiểm tra quyền và ghi nhật ký ở đây |
| `src/data/` | Lưu dữ liệu: bản xem thử và bản Supabase |
| `src/ai/` | Phần gọi AI, đổi dịch vụ ở đây |
| `src/app/`, `src/ui/` | Màn hình |
| `supabase/migrations/` | Cấu trúc bảng và luật phân quyền |
