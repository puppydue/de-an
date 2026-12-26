# Rau Ni

**Đặt rau từ khi còn trên luống.**

Sàn đặt trước rau an toàn, nối các hợp tác xã (HTX) với gia đình ở Đà Nẵng. Đề án tốt nghiệp ngành Thương mại điện tử.

Có hai bản, cùng một bộ code:

| | Bản chạy thật | Bản xem thử |
| --- | --- | --- |
| Dùng để | Vận hành thật | Trình bày, tập dùng |
| Đăng nhập | Số điện thoại và mật khẩu | Chọn vai rồi vào, không mật khẩu |
| Dữ liệu | Bạn tự nhập, lưu lâu dài | Dữ liệu mẫu, **giả định** hết |
| Nút tua ngày | Không có | Có |
| Mở bằng | `CHAY_THAT.bat` | `XEM_THU.bat` |

## Mở web trên máy bạn

**Bước 1.** Cài [Node.js](https://nodejs.org) bản LTS và [Git](https://git-scm.com).

**Bước 2.** Tải code về. Mở PowerShell, chạy:

```bash
git clone https://github.com/puppydue/de-an.git
```

**Bước 3.** Mở thư mục `de-an`, **bấm đúp** tệp `CHAY_THAT.bat` (hoặc `XEM_THU.bat`). Lần đầu đợi vài phút để tải thư viện và đóng gói. Trình duyệt mở sớm quá mà chưa thấy trang thì đợi rồi bấm tải lại.

Máy Mac, Linux, hoặc thích gõ lệnh:

```bash
npm install
```

```bash
npm run chay-that
```

Web ở <http://localhost:3000>. Đừng đóng cửa sổ lệnh, đóng là web tắt.

## Đã có web, muốn lấy bản mới

Tắt web bằng **Ctrl + C**. Mở thư mục `de-an` trong VS Code, chạy lần lượt:

```bash
git pull
```

```bash
npm install
```

```bash
npm run xem-thu
```

## Lần đầu chạy bản thật

1. Cửa sổ lệnh in **mã thiết lập 6 số**. Gõ mã đó trên web, tạo tài khoản điều phối của bạn.
   - Muốn tập trước với dữ liệu mẫu thì đánh dấu ô nạp dữ liệu mẫu. Muốn chạy thật thì **bỏ trống**.
2. **Kết nối**: khai tài khoản nhận tiền. **Cài đặt**: số điện thoại của chợ, phí giao, điểm gom. **Giao hàng**: thêm người giao.
3. **Hợp tác xã**: thêm HTX, nông hộ, luống. Cấp mật khẩu cho từng người.
4. **Rau, giá và món**: thay số giả định bằng số thật của HTX.
5. Nông hộ ghi lứa rau. Điều phối mở đợt. Gia đình tự đăng ký rồi đặt.

## Đi hết một vòng

1. **Nông hộ**: Gieo lứa mới → chọn rau → Lưu.
2. **Điều phối**: mở đợt đặt, chọn giờ khóa, ngày hái, ngày giao.
3. **Gia đình**: chọn rau hoặc chọn món → Đặt trước → quét mã chuyển khoản.
4. **Điều phối**: Đã nhận tiền (nối SePay thì máy tự làm) → tới giờ thì đợt tự khóa và chia đơn.
5. **HTX**: Phiếu hái → Bắt đầu hái → Đã gom xong, ghi số kg thật.
6. **Điều phối**: In tem QR → Bắt đầu giao. Người giao mở đường dẫn riêng, bấm lấy và giao.
7. **Gia đình**: xem xe trên bản đồ → quét mã trên giỏ → Tôi đã nhận rau → Đánh giá, hoặc Báo vấn đề.
8. **Điều phối**: Tiền → ghi đã trả tiền HTX, trả lại tiền khách.
9. **HTX**: Gieo → xem đề xuất → sửa hoặc duyệt.

Ở bản xem thử, bấm **Tua 1 ngày** để qua các mốc nhanh.

## Các lệnh hay dùng

| Lệnh | Làm gì |
| --- | --- |
| `npm run chay-that` | Chạy bản thật |
| `npm run xem-thu` | Chạy bản xem thử |
| `npm run kiem-tra` | Kiểm tra kiểu, chạy kiểm thử, đóng gói |
| `npm run sao-luu` | Sao lưu ngay (tắt web trước) |
| `npm run khoi-phuc -- .data/sao-luu/TEN-TEP.json.gz` | Nạp lại bản sao lưu (tắt web trước) |
| `npm run cap-mat-khau -- 0905123456` | Điều phối quên mật khẩu (tắt web trước) |

Dữ liệu thật nằm trong thư mục `.data`. **Đừng xóa, đừng gửi cho ai, đừng đưa lên GitHub.**

## Đọc gì tiếp

- **[Mục lục tài liệu](docs/README.md)**: bắt đầu từ đây
- [Hướng dẫn sử dụng](docs/HUONG_DAN_SU_DUNG.md): từng vai, có ảnh
- [Công nghệ và phương pháp](docs/CONG_NGHE_VA_PHUONG_PHAP.md): làm bằng gì, công thức, AI, kiểm thử
- [Tổng quan mã nguồn](docs/TONG_QUAN_MA_NGUON.md): tệp nào làm gì, lỗi ở đâu sửa ở đó. Gửi kèm khi nhờ AI sửa
- [Đối chiếu với bản Chốt đề tài](docs/DOI_CHIEU_DE_TAI.md): mục nào đã có, mục nào còn chờ bạn
- [Thiết kế giao diện](docs/THIET_KE_GIAO_DIEN.md): web học từ đâu, nét riêng là gì
- [Giải thích để bảo vệ](docs/GIAI_THICH.md)
- [Đưa lên mạng](docs/DUA_LEN_MANG.md)
- [Chỗ cần bạn quyết định](docs/CAN_HOI.md)
- [Tiến độ, thứ chưa thử](docs/TIEN_DO.md) · [Đặc tả](docs/DAC_TA.md) · [Nguồn ảnh](docs/NGUON_ANH.md) · [Ý tưởng sau](docs/Y_TUONG_SAU.md) · [Nhật ký AI](docs/NHAT_KY_AI.md)
