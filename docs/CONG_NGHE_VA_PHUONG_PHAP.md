# Công nghệ và phương pháp

Hệ thống Rau Ni làm bằng gì, tính toán ra sao, vì sao chọn vậy. Cập nhật 26/12/2026.

Cách dùng từng màn hình: [Hướng dẫn sử dụng](HUONG_DAN_SU_DUNG.md). Từng tệp code: [Tổng quan mã nguồn](TONG_QUAN_MA_NGUON.md).

## Mục lục

1. [Nhìn toàn hệ thống](#1-nhìn-toàn-hệ-thống)
2. [Công nghệ](#2-công-nghệ)
3. [Dịch vụ bên ngoài và công cụ](#3-dịch-vụ-bên-ngoài-và-công-cụ)
4. [Kiến trúc](#4-kiến-trúc)
5. [Phương pháp tính toán](#5-phương-pháp-tính-toán)
6. [AI](#6-ai)
7. [Tự động và bảo mật](#7-tự-động-và-bảo-mật)
8. [Kiểm thử](#8-kiểm-thử)
9. [Số giả định](#9-số-giả-định)
10. [Giới hạn](#10-giới-hạn)

## 1. Nhìn toàn hệ thống

Rau Ni là sàn đặt trước rau an toàn, nối các hợp tác xã (HTX) với gia đình ở Đà Nẵng. Khách đặt khi rau còn trên luống. HTX hái đúng số đã đặt. Đơn cũ giúp tính vụ sau gieo bao nhiêu.

| Người dùng | Làm gì trên web |
| --- | --- |
| Gia đình | Đặt rau, chọn món, trả tiền, nhận rau, góp ý |
| Nông hộ | Ghi lứa rau, nhật ký, thu chi |
| Quản lý HTX | Xem số kg còn bán, nhận phiếu hái, duyệt kế hoạch gieo |
| Điều phối | Mở đợt, khóa đợt, theo dõi tiền, giao hàng, mời mua |
| Người lạ | Xem website, quét mã trên giỏ để biết nguồn gốc |

```mermaid
flowchart LR
  A[Nông hộ ghi lứa] --> B[Dự báo ngày hái]
  B --> C[Số kg còn bán]
  C --> D[Khách đặt, trả tiền]
  D --> E[Khóa đợt, chia đơn cho HTX]
  E --> F[Phiếu hái, giao, quét mã]
  F --> G[Đơn cũ thành nhu cầu]
  G --> H[Đề xuất gieo, HTX duyệt]
  H --> A
```

## 2. Công nghệ

| Phần | Công nghệ, bản đang dùng | Dùng để | Vì sao chọn |
| --- | --- | --- | --- |
| Ngôn ngữ | TypeScript 5.9 | Toàn bộ code | Báo lỗi sai kiểu trước khi chạy. Một ngôn ngữ cho cả giao diện và máy chủ |
| Nền chạy | Node.js 20.12 trở lên | Chạy máy chủ | Cài một lần là chạy được cả hệ thống |
| Khung web | Next.js 16.5 | Trang, xử lý nút bấm, API | Giao diện và máy chủ nằm chung một dự án |
| Giao diện | React 19.3 | Các thành phần trên trang | Dùng lại được: nút, biểu mẫu, thẻ rau |
| Kiểu dáng | Tailwind CSS 4.3 | Màu, khoảng cách, bố cục | Ưu tiên điện thoại, dễ giữ đồng nhất |
| Chuyển động | CSS (theo tay cuộn, khi rê chuột), SVG | Khối trượt vào khi cuộn, đường đi của bó rau, tem rau | Nhẹ. Máy tắt hiệu ứng thì mọi thứ đứng yên |
| Vườn 3D | OGL 1.0, WebGL 2 | Mảnh vườn ở trang chủ và đầu các trang con | Thư viện nhỏ, chỉ lấy phần cần. Máy không vẽ được thì hiện ảnh chụp sẵn |
| Chuyển trang | View Transitions của trình duyệt, qua React | Ảnh rau, ảnh món đi theo sang trang chi tiết | Có sẵn. Trình duyệt cũ thì chuyển trang như thường |
| Chữ | Be Vietnam Pro, Archivo | Chữ thường và tiêu đề | Đủ dấu tiếng Việt, miễn phí, nằm sẵn trong dự án |
| Biểu tượng | Lucide | Hình nhỏ trên nút, bảng | Nằm sẵn trong web, không tải từ nơi khác |
| Cơ sở dữ liệu | PostgreSQL, qua PGlite 0.6 hoặc máy chủ riêng | Lưu mọi dữ liệu | Có giao dịch và phân quyền từng dòng |
| Nối cơ sở dữ liệu ngoài | pg 8.23 | Khi khai `DATABASE_URL` | |
| Kiểm dữ liệu AI trả về | Zod 4.6 | Sai khuôn thì bỏ | |
| AI | Claude, thư viện `@anthropic-ai/sdk` 1.25 | Viết nháp, không bắt buộc | Xem phần 6 |
| Đọc chữ trong ảnh | Tesseract.js 7, bộ chữ tiếng Việt | Điền giúp từ giấy tờ, nhãn thuốc, gói hạt | Chạy ngay trên máy chủ, miễn phí. Khi có khóa AI thì ảnh gửi cho AI đọc trước |
| Biểu đồ | SVG tự viết | Cột, đường, thanh ở các bảng tổng hợp | Nhẹ, có bảng số đi kèm cho ai khó nhìn màu |
| Email | Nodemailer 11.1 | Gửi thư qua SMTP | Dùng được Gmail và máy chủ thư khác |
| Thông báo điện thoại | Web Push, `web-push` 4.0 | Tin hiện ở màn hình khóa | Không cần làm ứng dụng riêng |
| Mã QR | qrcode 1.5 | Mã chuyển khoản, mã trên giỏ | |
| Kiểm thử | Vitest 5.1, Playwright | Thử công thức và thử bằng trình duyệt | |

**PGlite là gì?** Là PostgreSQL chạy ngay trong chương trình web. Nhờ vậy máy bạn không phải cài cơ sở dữ liệu. Khi lớn hơn thì khai địa chỉ máy chủ PostgreSQL, không sửa code.

**Vì sao vừa là website vừa giống ứng dụng?** Web làm theo kiểu PWA: thêm được vào màn hình chính, nhận thông báo, và nông hộ ghi sổ được khi mất mạng. Không phải tải từ kho ứng dụng.

### Khác bản "Chốt đề tài"

| Bản chốt ghi | Web làm | Lý do |
| --- | --- | --- |
| Python | TypeScript | Chia đơn phải nằm chung một lần ghi với đơn hàng, nên để chung một chương trình |
| Supabase | PostgreSQL có sẵn trong web | Supabase cũng dùng PostgreSQL. Nối sang được, nhưng chưa thử thật |
| n8n | Đồng hồ trong web | Bớt một phần mềm phải trông. Vẫn có mẫu ở `docs/n8n/` |

Nên hỏi thầy về ba điểm này trước khi viết báo cáo.

## 3. Dịch vụ bên ngoài và công cụ

Không có dịch vụ nào là bắt buộc. Thiếu thì web dùng cách khác.

| Dịch vụ | Dùng để | Không có thì sao | Đã thử thật chưa |
| --- | --- | --- | --- |
| Báo Đà Nẵng (RSS) | Tiêu đề, tóm tắt tin nông nghiệp, có đường dẫn về trang báo | Bản tin bỏ trống phần tin | **Rồi**, 25/12/2026 |
| Open-Meteo | Nhiệt độ, mưa, độ ẩm, gió, đất ở Đà Nẵng | Dự báo bằng cách đếm ngày hoặc số đã có | **Rồi**, 25/12/2026 |
| NOAA GSOD, trạm 48855 | Nhiệt độ thật ở sân bay Đà Nẵng 2021–2025, để thử mô hình ngày hái | Tệp có sẵn trong dự án | **Rồi**, 25/12/2026 |
| VietQR | Mã chuyển khoản có sẵn số tiền và mã đơn | Web tự tạo mã, không gọi ra ngoài | Chưa chuyển tiền thật |
| SePay | Máy hỏi API mỗi phút, hoặc SePay báo qua webhook | Khách tự tìm khoản tiền, hoặc điều phối bấm "Đã nhận tiền" | Chưa |
| payOS chi hộ | Chuyển tiền cho HTX, hoàn khách | Tải bảng, chuyển theo lô | Chưa. Mới thử với máy chủ giả viết theo tài liệu |
| Gmail hoặc máy chủ thư khác | Gửi email | Vẫn có thông báo trong web | Chưa. Mới gửi qua máy chủ thư chạy trên máy |
| [React Bits](https://reactbits.dev) | Ba hiệu ứng: số đếm, tia khi bấm Thêm vào giỏ, chồng ảnh món | Trang đứng yên, vẫn đủ nội dung | Chạy trong web, không gọi ra ngoài |
| cloudflared | Mở tạm web trên máy ra mạng | Dùng localhost | Mới thử với chương trình giả |
| Ahamove | Gọi tài xế giao trong ngày | Người giao của chợ chạy | Chưa. Mới thử với máy chủ giả viết theo tài liệu của họ |
| OpenStreetMap | Ảnh nền bản đồ theo dõi | Vẫn thấy từng chặng bằng chữ | **Rồi**, 26/12/2026 |
| n8n, Zapier | Chuyển tin của chợ sang Zalo, Telegram… | Chỉ có thông báo trong web và email | Chưa nhập mẫu vào n8n thật |
| Claude API | Viết nháp | Dùng luật và câu mẫu | Chưa. Mới thử với máy chủ AI giả |

| Công cụ khi làm dự án | Dùng để |
| --- | --- |
| Git, GitHub | Lưu mã nguồn và lịch sử sửa |
| GitHub Actions | Tự kiểm tra kiểu, kiểm thử, đóng gói mỗi lần đẩy code |
| Docker | Chạy trên máy chủ thuê. Đã viết, chưa chạy thử |
| Claude Code | AI viết code theo đặc tả. Việc đã làm ghi ở [Nhật ký AI](NHAT_KY_AI.md) |

## 4. Kiến trúc

Hệ thống chia bốn lớp. Lớp trên chỉ gọi lớp dưới.

```mermaid
flowchart TB
  A["Trang và nút bấm<br/>src/app, src/ui"] --> B["Việc nghiệp vụ, kiểm quyền, nhật ký<br/>src/services"]
  B --> C["Công thức thuần túy<br/>src/domain"]
  B --> D["Đọc ghi dữ liệu<br/>src/data"]
  B --> E["Gọi AI<br/>src/ai"]
  D --> F[(PostgreSQL, 47 bảng)]
```

| Phương pháp | Áp dụng thế nào | Được gì |
| --- | --- | --- |
| Tách công thức khỏi dữ liệu | Công thức ở `src/domain` không đọc cơ sở dữ liệu | Thử được từng công thức riêng |
| Giao dịch | Tính số kg và ghi đơn trong **một lần ghi có khóa** | Hai người bấm cùng lúc không mua trùng một kg |
| Phân quyền nhiều lớp | Trang, hàm nghiệp vụ, rồi cơ sở dữ liệu (RLS) | Sót một lớp vẫn còn lớp khác chặn |
| Nhật ký chỉ thêm | Cơ sở dữ liệu cấm sửa, cấm xóa `audit_logs` | Luôn biết ai đổi, lúc nào, vì sao |
| Chống làm trùng | Mỗi giao dịch ngân hàng, mỗi lần ghi sổ có mã riêng | Gửi lại hai lần vẫn chỉ tính một |
| Chụp giá lúc đặt | Đơn lưu giá riêng | Đổi giá sau này không đổi đơn cũ |
| Số giả định ở một chỗ | `src/config/gia-dinh.ts` | Biết ngay số nào chưa thật |

**RLS** là luật đặt ngay trong cơ sở dữ liệu: ai chỉ đọc được dòng của người đó. HTX này hỏi số của HTX kia thì cơ sở dữ liệu trả về trống.

Có hai bản, cùng một bộ công thức: **bản xem thử** (dữ liệu giả định, không mật khẩu) và **bản chạy thật**.

## 5. Phương pháp tính toán

Phần này **không dùng AI**. Cùng số đầu vào thì luôn ra cùng kết quả.

### 5.1 Dự báo ngày hái

Có bốn cách. Thứ tự ưu tiên: HTX sửa tay, máy học từ sổ (mục 5.7b), số ngày riêng của HTX, nhiệt độ giả định, số ngày chung.

1. **Đếm ngày:** ngày gieo cộng số ngày của loại rau. Cải ngọt 25–30 ngày.
2. **Cộng nhiệt độ** (tiếng Anh: growing degree days): trời ấm rau lớn nhanh hơn.

   `nhiệt mỗi ngày = (thấp nhất + cao nhất) ÷ 2 − nhiệt nền`, âm thì tính 0

   Cộng dồn từ ngày sau khi gieo. Đủ ngưỡng thấp là bắt đầu hái được, đủ ngưỡng cao là hết khoảng hái. Ngày chưa tới thì lấy trung bình 7 ngày gần nhất.
3. **HTX sửa tay**, phải ghi lý do.

*Ví dụ:* cải ngọt có nhiệt nền 8, ngưỡng 390–475. Trời 24–32 độ thì mỗi ngày được 20. Vậy hái từ ngày thứ 20 tới ngày thứ 24.

**Cách ly thuốc thắng tất cả.** Phun ngày 22/03, cách ly 7 ngày thì sớm nhất 29/03 mới được hái, dù dự báo nói gì.

*Tệp:* `src/domain/forecast.ts`

### 5.2 Số kg còn bán

`còn bán = sản lượng × (1 − dự phòng) − đã hứa khách sỉ − khách đã đặt`

*Ví dụ:* 50 kg, dự phòng 20%, đã hứa 5 kg, đã đặt 14 kg. Còn 50 × 0,8 − 5 − 14 = **21 kg**.

Mỗi lứa chỉ bán ở **một** đợt: đợt sớm nhất hái kịp. Cộng trừ bằng gam để không lệch số lẻ.

*Tệp:* `src/domain/sellable.ts`

### 5.3 Chia đơn cho các HTX

Đây là thuật toán **tham lam**: xét từng giỏ theo thứ tự đặt, mỗi giỏ chọn cách tốt nhất lúc đó.

1. HTX nào lo được trọn giỏ thì giao cho một HTX, đỡ phải gom hai nơi.
2. Nhiều HTX cùng lo được thì chọn nơi đang nhận ít nhất, tính theo `đã nhận ÷ mở bán`.
3. Bằng nhau thì theo mã HTX.
4. Không ai lo trọn thì chia theo từng loại rau.
5. Vẫn thiếu thì ghi phần thiếu, tìm rau thay nấu được cùng món, rồi **hỏi khách**.

Trong một HTX, lứa sắp quá lứa được lấy trước. Mỗi dòng chia có một câu lý do.

**Vì sao không tìm cách chia tối ưu nhất?** Cách này giải thích được cho HTX, và người đặt trước được xét trước. Đổi lại, tổng số kg lo được có thể chưa phải cao nhất.

Trang **So sánh** cho thấy khớp chung khác gì với từng HTX bán riêng. Cách bán riêng trong phép so là giả định: khách chia đều cho các HTX.

*Tệp:* `src/domain/matching.ts`

### 5.4 Kế hoạch gieo

`cần gieo (kg) = (gói tuần + đơn sỉ + đơn lẻ trung bình + phần khách từng thiếu − đang trồng) ÷ (1 − hao hụt)`

`diện tích = cần gieo ÷ năng suất`, làm tròn lên bội số của 5 m²

*Ví dụ:* cần 60 kg, đang trồng 25 kg, hao hụt 20%, năng suất 1,5 kg/m². Ra (60 − 25) ÷ 0,8 = 43,75 kg, tức **30 m²**.

Sau đó máy chọn luống: đúng mùa, đất nghỉ đủ ngày, không trùng họ rau vụ trước. Tính cho 3 tuần liền, mỗi tuần ưu tiên một hộ khác nhau để rau không chín cùng lúc. **HTX duyệt thì mới có lứa mới.**

*Tệp:* `src/domain/sowing.ts`

### 5.5 Cứu rau

| Còn bao lâu tới ngày hái | Việc làm |
| --- | --- |
| 7 ngày | Đẩy món dùng rau đó lên đầu |
| 3 ngày | Soạn tin cho nhà hay ăn |
| 1 ngày | Nhắc HTX gọi quán ăn, bếp ăn |
| Ngày hái | Chỉ hái số đã đặt. HTX quyết định phần còn lại |

*Tệp:* `src/domain/rescue.ts`

### 5.6 Mời đúng người mua

Loại trước: nhà không đồng ý nhận tin, nhà tránh rau đó, nhà đã đặt rau đó trong đợt này. Còn lại chấm điểm, tối đa 100:

| Dấu hiệu | Điểm |
| --- | --- |
| Từng mua rau đó trong 56 ngày | 25 mỗi lần, tối đa 60 |
| Từng chọn món nấu với rau đó | 15 |
| Khẩu vị hợp một món có rau đó | 15 |
| Có đặt rau trong 28 ngày qua | 10 |

Từ 25 điểm trở lên mới mời. *Ví dụ:* mua 2 lần, từng chọn món, hợp khẩu vị, đang mua đều: 50 + 15 + 15 + 10 = **90 điểm**.

Mỗi nhà nhận tối đa 1 tin một ngày, 3 tin một tuần, từ 8 tới 21 giờ. Điểm số là giả định.

*Tệp:* `src/domain/fit.ts`, `src/domain/invite.ts`

### 5.7 Chỉnh ngày hái theo sổ cũ

1. Xếp các lứa cũ theo ngày gieo. Cần ít nhất 8 lứa.
2. Khoảng 70% lứa cũ hơn dùng để **tính**. Bỏ 10% nhanh nhất và 10% chậm nhất.
3. Khoảng 30% lứa mới hơn dùng để **thử**. Lúc tính, máy chưa nhìn các lứa này.
4. Đúng nhiều hơn số đang dùng thì mới đề nghị. Người bấm mới đổi.

Đây là cách chia dữ liệu huấn luyện và kiểm tra. Tính và thử trên cùng dữ liệu thì dễ tưởng là đúng.

*Tệp:* `src/domain/old-book.ts`

### 5.7b Máy học ngày hái từ sổ HTX

Mục 5.1 cộng nhiệt bằng số **giả định**. Ở đây máy tự tìm số đó từ sổ của từng HTX.

**Dạy:**

1. Ghép mỗi lứa cũ với nhiệt độ từng ngày của lứa đó.
2. Thử nhiệt nền từ 0 tới 16 độ. Với mỗi nền, tính tổng nhiệt trung bình lúc hái.
3. Giữ nền làm tổng bình phương số ngày lệch nhỏ nhất. Có phạt nhẹ nếu nền đi quá xa số đang có, vì sổ ít lứa dễ học nhầm.
4. Khoảng hái sớm, muộn lấy từ các lần máy đoán lệch, bỏ 10% mỗi đầu.

**Đoán:** ngày đã qua dùng nhiệt đo được. Ngày chưa tới dùng trung bình cùng mùa các năm trước.

**Chấm:** học trên lứa cũ, thử trên lứa mới. Máy đứng ở ngày thứ 14 sau gieo, không được xem nhiệt của ngày sau đó. Bốn cách làm trên đúng các lứa đó.

Kết quả thử khi mỗi sổ có 40 lứa (`npm run thu-ngay-hai`). Mỗi ô là **số ngày lệch trung bình**:

| Giả sử rau lớn thế nào | Số ngày chung | Nhiệt giả định | Số ngày theo sổ | Máy học |
| --- | --- | --- | --- | --- |
| Theo nhiệt độ | 6,1 | 6,2 | 5,3 | **2,2** |
| Theo nhiệt, nóng quá thì chậm | 5,4 | 7,8 | 4,2 | **2,4** |
| Số ngày cố định, không theo nhiệt | 4,6 | 9,3 | **1,7** | 3,4 |

Ở dòng cuối, máy học thua, và hệ thống **không đề nghị dùng** lần nào trong 80 sổ. Đó là điều cần có.

**Đọc bảng này cho đúng:** nhiệt độ là số đo thật ở sân bay Đà Nẵng (NOAA, 01/2021–08/2025). Còn các lứa rau là **giả định**, do máy dựng ra. Bảng chỉ cho biết mô hình học được nếu rau lớn theo nhiệt. Nó **không** nói máy đúng bao nhiêu ngoài ruộng.

**Chưa tính tới:** mưa, nắng, đất, giống rau, sâu bệnh.

*Tệp:* `src/domain/harvest-model.ts`, `scripts/thu-ngay-hai.ts`. Đủ kết quả: `docs/cham/ket_qua_ngay_hai.csv`.

### 5.8 Tiền

- **Giá thấp nhất nên bán** = tiền đã chi cho lứa ÷ số kg thu được. Lứa chưa hái thì lấy số kg dự kiến trừ hao hụt. Chưa tính công và khấu hao, trừ khi nông hộ tự ghi vào.
- **Trả HTX** = số kg thật khách nhận × giá lúc đặt − phí sàn. Phí mặc định 0%.
- **Trả thật** = tiền trên − tiền đã hoàn khách do rau của HTX đó hỏng, thiếu, nhầm. Chuyển sau khi khách nhận rau 3 ngày.
- **Khoản nào được chuyển:** đã có số tài khoản, số đó không vừa đổi trong 24 giờ, không quá mức một lệnh, chưa vượt mức một ngày. Hàm `pickOut` trong `src/domain/tu-chay.ts`.
- **Chống chuyển hai lần:** mỗi khoản có một mã riêng trong bảng `transfers`, gửi lại thì payOS nhận ra mã cũ.
- **Góp ý:** hàm `claimVerdict` chọn một trong ba hướng: máy hoàn ngay, hỏi HTX, hoặc chuyển chợ.

### 5.9 Số liệu đánh giá

| Chỉ số | Cách tính | Mục tiêu đề xuất |
| --- | --- | --- |
| Giao đúng hẹn | Kg giao đúng ngày ÷ kg đã đặt | 80% |
| Dự báo đúng | Lứa hái trong khoảng dự báo ÷ số lứa. Lấy lần dự báo cuối cách ngày hái ít nhất 7 ngày | 70% |
| Đơn có món gợi ý | Đơn có ít nhất một món được gợi ý ÷ số đơn | 30% |
| Gia đình đặt lại | Nhà có từ 2 đơn đã giao ÷ nhà từng nhận rau | 40% |
| Rau có người đặt trước | Kg đặt trước ngày hái ÷ kg thu hoạch | Đo để so |
| Đoán nhu cầu | Đứng ở mỗi tuần cũ, đoán bằng trung bình tối đa 4 tuần trước, so với số thật | Đo để so |

*Tệp:* `src/domain/metrics.ts`, `src/domain/backtest.ts`

### 5.10 Lượng nguyên liệu khi nấu

Lượng = lượng một người × số người, rồi làm tròn: gam và ml tới 5; quả, tép, vắt **lên** số nguyên; muỗng tới một phần tư. *Ví dụ:* dầu ½ muỗng × 3 người = 1½ muỗng. Lượng một người là **giả định**.

### 5.11 Nên gieo gì

Mỗi loại rau được cộng hoặc trừ điểm theo: đúng tháng, nhiệt 7 ngày tới, mưa lớn, khách từng đặt thiếu, giá ngoài chợ, lượng cả chợ đang trồng. Từ điểm ra ba mức: **Hợp gieo**, **Cân nhắc**, **Chưa nên**, kèm lý do. Trái mùa thì không bao giờ là "Hợp gieo". Điểm là **giả định**.

### 5.12 Giá ngoài chợ

Lấy **giá giữa** (trung vị) của 7 ngày gần nhất, để một người ghi nhầm không làm lệch. Mũi tên so với hai tuần trước đó. Không có ai ghi thì không hiện giá.

Máy cũng mở bài báo có chữ "giá", tìm số tiền gắn với tên rau và đơn vị kg. Bài phải có ngày và đường dẫn. Giá thu mua và giá bán lẻ tính riêng, không trộn.

### 5.13 Chọn tin báo

Giữ tin có chữ về rau, nông dân, đất, mưa bão. Bỏ tin chăn nuôi, thủy sản, rừng. Lọc bằng từ khóa nên có lúc sót hoặc lọt.

### 5.14 Thực đơn cả tuần

Đầu vào: câu trả lời của khách, rau từng đợt còn bán được, kho món đã duyệt. Mỗi bữa, máy bỏ món vi phạm điều kiện, chấm điểm món còn lại, lấy món cao điểm nhất. Đây là cách **tham lam** (mỗi bước chọn món tốt nhất lúc đó), không chắc ra thực đơn tốt nhất tuyệt đối, nhưng nhanh và giải thích được.

Điều kiện cứng: không quá số kg còn bán, không có thứ dị ứng, không quá tiền và thời gian khách chọn, không dùng rau quá số ngày để tủ lạnh. Điểm cộng trừ và số ngày để tủ lạnh là **giả định**.

*Tệp:* `src/domain/menu.ts`, `src/services/menu.ts`, `tests/thuc-don.test.ts`

### 5.15 Vườn theo tay cuộn

Tệp `src/domain/vuon.ts`. Trang chủ có 6 cảnh, đánh số 0 tới 5. Cuộn tới đâu thì ra một số `t`.

1. `t` nằm giữa hai cảnh thì lấy trung bình của hai cảnh: chỗ đặt máy, cây cao bao nhiêu, dây đỏ căng tới đâu.
2. Gần mỗi cảnh, vườn đứng yên một nhịp để người xem kịp đọc.
3. Số ngày của vụ cũng tính như vậy: 0, 3, 12, 19, 23, 28 (giả định).

*Ví dụ:* đi được một nửa từ cảnh Lớn (ngày 12) sang cảnh Cách ly (ngày 19) thì thước ghi ngày 16.

**Xếp luống:** loại còn nhiều kg nhất nằm giữa. Độ dày của luống = 0,45 + 0,55 × (kg còn ÷ kg của loại nhiều nhất).

**Lăn một nhịp:** bàn di chuột gửi cả tràng tín hiệu yếu dần sau một lần vuốt. Máy chỉ nhận nhịp mới khi bạn đã ngừng tay 0,15 giây, hoặc lăn mạnh hẳn lên. Nhờ vậy một lần vuốt không nhảy qua hai cảnh. Tệp `src/domain/cuon.ts`.

**Vườn của từng hộ:** chiều cao cây = 0,12 + 0,88 × (số ngày đã trồng ÷ số ngày từ gieo tới hái). Lứa hái trước nằm giữa, nhiều nhất 7 luống.

Kiểm thử bảo đảm vườn **không bao giờ** hiện cảnh hái khi dây cách ly còn căng.

## 6. AI

Nguyên tắc: **luật lọc trước, AI viết nháp, luật kiểm lại, người bấm.**

| Việc | Luật lọc trước | AI làm | Luật kiểm lại |
| --- | --- | --- | --- |
| Gợi ý món | Loại món dị ứng, món hết rau | Chọn 3–5 món, viết câu giới thiệu | Bỏ món ngoài kho, bỏ câu nói chữa bệnh |
| Nói để ghi (khi có khóa AI) | Gửi kèm danh sách tên rau đang có | Điền nháp | Thiếu tên thuốc, số ngày cách ly thì để trống |
| Lời mời mua | Chọn nhà, lấy số liệu của đợt | Viết nháp | Chặn sai số kg, sai giá, hứa giảm giá |

| Đọc ảnh giấy tờ, nhãn thuốc, gói hạt | Chỉ nhận ảnh JPG, PNG, WebP | Điền nháp. Không có AI thì Tesseract đọc | Ô nào không chắc thì để trống, người xem lại |
| Tóm tắt bản tin | Gom số liệu có nguồn | Viết lại cho gọn | Có số lạ ngoài số liệu thì bỏ, dùng câu mẫu |

**AI không được** chốt đơn, chia đơn cho HTX, quyết định gieo, hay chọn nhà để mời.

**AI hỏng thì sao?** Chờ tối đa 15 giây rồi dùng luật. Hỏng ba lần liền thì nghỉ 5 phút. Mỗi người có 30 lượt một ngày.

**Gửi gì cho AI?** Gợi ý món: khẩu vị và danh sách món, không gửi tên, số điện thoại, địa chỉ. Nói để ghi: nguyên câu nông hộ nói, nên đừng đọc tên hay số điện thoại vào đó. Lời mời: số liệu rau và đợt, không gửi danh sách khách.

**Dữ liệu trả về:** web yêu cầu AI trả theo khuôn định sẵn, rồi kiểm lại bằng Zod. Sai khuôn thì bỏ.

**Đo chất lượng:** bộ chấm ở `docs/cham/`, chạy bằng `npm run bo-cham`. Chưa chấm AI bên ngoài.

### Mô hình tự huấn luyện: đoán loại việc trong câu nói

**Bài toán:** một câu vào, một trong sáu loại việc ra: gieo, tưới, bón, phun, hái, ghi chú.

**Cách làm:** hồi quy softmax (tính điểm cho từng loại việc rồi đổi thành phần trăm). Mỗi câu được tách thành từ và cụm 2, 3 từ. Tên rau đổi thành `_rau`, con số thành `_so`, để máy học cách nói chứ không học vẹt. Có thêm bản bỏ dấu cho người gõ vội.

*Ví dụ:* "Tưới phân cá cho cải ngọt". Luật thấy chữ "tưới" nên ghi là tưới nước. Mô hình thấy cụm "tưới phân" nên ghi là bón phân.

**Chia việc:** mô hình chỉ đoán **loại việc**. Tên rau, số luống, số kg, ngày cách ly vẫn do luật lấy từ câu.

**Ghép với luật:** luật đoán gì cũng được đưa vào làm một dấu hiệu cho mô hình học. Sau đó theo mô hình, trừ hai trường hợp: việc **chưa làm** ("chưa tưới") thì luật luôn thắng; luật thấy **phun thuốc** thì mô hình phải chắc từ 80% mới được đổi ("phun mưa" là tưới), và luôn nhắc người xem kỹ. Bỏ sót lần phun là sai ngày cách ly.

**Dữ liệu dạy:** 11.294 câu sinh từ khung câu ở `scripts/cau-day.ts`: nhiều động từ, tiếng miền Trung, câu có kèm lý do, câu mất dấu, chữ micro hay nghe nhầm. Tất cả là câu **giả định**, tự soạn. **Chưa có câu nông dân thật nào.** Dạy ba lần với ba cách xáo khác nhau rồi lấy trung bình cho ổn định.

| Bộ câu | Số câu | Chỉ luật | Mô hình trước 27/12 | Bây giờ |
| --- | --- | --- | --- | --- |
| Thử chéo: động từ chưa từng học | 11.294 | 48,9% | 84,6% (trên 1.932 câu cũ) | **93,0%** |
| Bộ 1 | 95 | 36,8% | 94,7% | **96,8%** |
| Bộ 1, gõ không dấu | 95 | 22,1% | 83,2% | **96,8%** |
| Bộ 2, 3, 4: đã dùng để tìm chỗ yếu | 172 | 55,2% | 81% | **95,3%** |
| **Bộ 5: soạn sau cùng, không dùng để chỉnh** | 40 | 70,0% | 82,5% (33 câu) | **87,5%** (35 câu) |

**Khi báo cáo nên dùng dòng bộ 5.** Bộ này nhỏ, một câu đã là 2,5%, nên hiểu là "khoảng 9 trên 10". Bộ 2, 3, 4 cho điểm đẹp hơn vì đã xem câu sai rồi dạy thêm. Mọi câu đều do cùng một người soạn, chưa nói được máy đúng bao nhiêu với nông dân thật.


| Phần | Cách làm | Ví dụ |
| --- | --- | --- |
| Sửa chữ nghe nhầm | Bảng các âm hay lẫn, chỉ sửa khi chữ bên cạnh cho phép | "rau rền luốn 2" thành "rau dền luống 2" |
| Tách một câu nhiều việc | Cắt ở "rồi", "xong", dấu phẩy. Mô hình phải thấy mỗi khúc là một việc riêng mới tách | "Hái 20 ký rồi tưới" thành hai việc |
| Nhận tên thuốc | Mô hình xét từng chữ và các chữ hai bên | "xịt vicid cho cải" lấy được "vicid" |

**Tên thuốc** được tìm theo hai bước:

1. **Tra danh mục của Bộ.** 5.483 tên thương phẩm kèm hoạt chất, lấy từ Phụ lục I [Thông tư 75/2025/TT-BNNMT](https://www.ppd.gov.vn/FileUpload/Documents/Thuoc%20BVTV/25.12.30_PL%201%20-%20Danh%20m%E1%BB%A5c%20%C4%91%C6%B0%E1%BB%A3c%20ph%C3%A9p%20s%E1%BB%AD%20d%E1%BB%A5ng.pdf) và phần thêm của [Thông tư 28/2026/TT-BNNMT](https://www.ppd.gov.vn/FileUpload/Documents/Thuoc%20BVTV/26.07.03_PL%20TT28__01072026152914_signed.pdf). Đây là **dữ liệu thật**. Máy so theo âm đọc kiểu Việt, nên "ra đi ần" ra Radiant, "ri đô min gôn" ra Ridomil Gold.
2. **Không có trong danh mục** ("nước gừng tỏi") thì mô hình tìm cụm từ nào là tên thuốc.

Bộ 34 câu có tên thuốc: trước đúng 13, bây giờ đúng **33**. Bộ này đã dùng để tìm chỗ yếu nên điểm cao hơn thực tế. Riêng bước 2, trên 474 câu có tên chưa từng học: luật đúng 21,3%, mô hình đúng 69,6%.

Danh mục chỉ để **sửa tên cho đúng**. Máy không khuyên dùng thuốc nào, không nói thuốc đó dùng được cho rau nào, và không suy ra số ngày cách ly. Danh mục có vài tên bị thiếu do bảng gốc khó tách. Tệp: `src/domain/danh-muc.ts`, `src/domain/nghe.ts`, dạy bằng `npm run day-tu`.

Phần đổi **tiếng nói thành chữ** là của trình duyệt (Chrome, Safari). Chợ không dạy được phần đó.

**Dạy thêm bằng câu thật:** xem mục "Dạy máy bằng câu thật" trong [Hướng dẫn sử dụng](HUONG_DAN_SU_DUNG.md).

*Tệp:* `src/domain/learn.ts`, `src/ai/may-hoc.ts`, `scripts/day-may.ts`. Từng câu chấm: `docs/cham/ket_qua_may_hoc.csv`.

### Mô hình tự huấn luyện: đọc giấy tờ, nhãn thuốc

**Bài toán:** một ảnh vào, các ô được điền nháp ra.

**Bốn bước:**

1. **Sửa ảnh** (`src/ai/sua-anh.ts`): xoay đúng chiều, phóng to, tăng tương phản.
2. **Đọc chữ:** Tesseract đổi ảnh thành từng dòng chữ.
3. **Nhận dòng** (`src/domain/doc-may.ts`): mô hình đoán mỗi dòng là gì (tên HTX, địa chỉ, tên thuốc, cách ly…) dựa vào chữ, cỡ chữ, chỗ đứng trên giấy và dòng ngay trước. Một mô hình nữa đoán cả tờ là loại giấy nào, để nhắc khi chụp nhầm.
4. **Lấy ô:** bỏ phần nhãn ("Địa chỉ trụ sở chính:"), sửa tên hoạt chất đọc sai một hai chữ.

**Vì sao cần mô hình?** Máy đọc chữ hay sai kiểu "ngày" thành "ngàu". Luật tìm đúng chữ "ngày" thì hụt. Mô hình nhìn mảnh chữ nên vẫn nhận ra.

**Dữ liệu dạy:** ảnh **giả**, do `scripts/anh-mau/ve.cjs` vẽ theo khuôn giấy đăng ký HTX, giấy chứng nhận, nhãn thuốc, gói hạt. Ảnh được làm nghiêng, mờ, bóng đổ, nhiều hạt. Tên người, tên thuốc, số giấy đều bịa.

**Chấm:** trên ảnh vẽ riêng, dùng **phông chữ chưa từng học**.

Học 1.030 ảnh (13.905 dòng chữ), trong đó 340 ảnh mới dùng **tên thuốc và hoạt chất thật** trong danh mục của Bộ. Chấm trên 130 ảnh mới, cũng có tên thuốc thật.

| Ô | Số ảnh | Chỉ dùng luật | Trước 27/12 | Bây giờ |
| --- | --- | --- | --- | --- |
| Tên hợp tác xã | 26 | 85% | 96% | **96%** |
| Địa chỉ | 26 | 85% | 100% | **100%** |
| Người đại diện | 13 | 31% | 100% | **100%** |
| Số điện thoại | 9 | 89% | 100% | **100%** |
| Hạn chứng nhận | 13 | 62% | 85% | **100%** |
| Tên thuốc | 65 | 65% | 86% | **91%** |
| Số ngày cách ly | 65 | 60% | 97% | **97%** |
| Loại rau trên gói hạt | 18 | 67% | 61% | **94%** |

Đoán đúng loại giấy 130/130. Có ô chỉ vài chục ảnh nên con số còn dao động. Đã xem ảnh sai của bộ này để sửa, nên điểm ngoài đời sẽ thấp hơn.

**Đối chiếu danh mục khi đọc nhãn:** đọc sai một hai chữ ("C0NFID0R") thì sửa lại theo danh mục. Tên chỉ gần giống thì phải khớp thêm dạng thuốc hoặc hoạt chất trên cùng nhãn. Không đủ bằng chứng thì giữ nguyên chữ đọc được và nhắc người so với bao bì. Nhãn phân bón lá thì không đổi thành tên thuốc.

**Số ngày cách ly là ô nguy hiểm nhất.** Máy chỉ lấy khi thấy chữ "cách ly" (hoặc "trước khi thu hoạch") cạnh con số và chữ "ngày". Nhiều số thì lấy số lớn. Không thấy thì để trống. Người luôn phải so lại với nhãn.

**Thử với nhãn thật:** 22 ảnh chai, gói thuốc trên trang web một công ty. Ảnh rất nhỏ, chai chỉ rộng hơn 100 điểm ảnh. Cách cũ lấy đúng tên 1 ảnh, bây giờ **6 ảnh**. Thêm danh mục của Bộ **không** làm tăng con số này, vì chữ đọc ra đã hỏng từ đầu; chỉ chắc là máy không sửa nhầm sang thuốc khác. Con số này thấp và nên nói thẳng trong báo cáo: máy đọc tốt giấy phẳng chữ rõ, còn yếu với nhãn chữ kiểu trên nền màu. Chụp gần, thẳng, đủ sáng thì sẽ khá hơn. Có khóa AI thì phần này AI lo tốt hơn nhiều, nhưng chưa thử.

**Giới hạn:** ảnh dạy và ảnh chấm cùng một cách vẽ nên điểm cao hơn ngoài đời. Chai cong, giấy nhàu, chữ viết tay chưa thử.

## 7. Tự động, giao hàng và bảo mật

### Giao hàng

| Phần | Cách làm |
| --- | --- |
| Phí | Theo quận. Tiền rau đủ mức thì miễn phí. Tự tới lấy thì không mất phí |
| Chia người giao | Ai hay chạy khu đó thì nhận trước, còn lại chia cho người đang ít giỏ. **Không** tìm đường ngắn nhất |
| Các bước | Chờ lấy → Đã lấy → Đang tới → Đã giao. Hỏng thì Chưa giao được → giao lại hoặc trả về |
| Số phút tới | Đường chim bay × 1,4, xe 20 km/giờ, mỗi nhà dừng 4 phút (**giả định**) |
| Vị trí xe | Điện thoại người giao gửi mỗi 12 giây, chỉ khi họ bật. Chợ nhớ một điểm cuối |
| Ahamove | Gọi API bản 3. Hỏng thì dừng, không tự gọi lại |

*Tệp:* `src/domain/giao-hang.ts`, `src/services/delivery.ts`, `src/services/ahamove.ts`.

### Việc tự động


**Việc tự động:** web có đồng hồ, mỗi phút xem việc nào tới giờ. Mỗi việc trong ngày chạy một lần. Hỏng thì nửa giờ sau thử lại và báo điều phối. HTX và điều phối bật thêm được phần **máy làm thay**: mở phiếu, chốt phiếu khi đủ kg, bắt đầu giao. Bảng đầy đủ: [Tổng quan mã nguồn](TONG_QUAN_MA_NGUON.md), mục 5.21.

| Rủi ro | Cách chặn |
| --- | --- |
| Lộ mật khẩu | Chỉ lưu bản băm bằng scrypt, không đọc ngược được |
| Dò mật khẩu | Sai 5 lần khóa 15 phút, đếm thêm theo địa chỉ mạng |
| Lấy trộm phiên đăng nhập | Cơ sở dữ liệu chỉ lưu bản băm của phiên |
| Xem số của HTX khác | Kiểm quyền ở web, cơ sở dữ liệu chặn thêm lần nữa |
| Giả tin ngân hàng | Phải có khóa SePay. Mỗi giao dịch chỉ tính một lần |
| Sửa đường dẫn trong email | Đường dẫn có chữ ký HMAC-SHA256, sửa là hỏng |
| Mất dữ liệu | Sao lưu mỗi đêm, giữ 14 bản. Đã thử nạp lại |
| Giả tin Ahamove | Phải có khóa nhận tin riêng. Chuyến lạ thì bỏ qua |
| Lộ đường dẫn người giao | Mã dài ngẫu nhiên, chỉ thấy giỏ của mình, giao xong thì ẩn thông tin khách, cho nghỉ là đổi mã |
| Lộ khóa lên GitHub | Khóa để trong `.env.local` hoặc trang Kết nối, không nằm trong code |

**Dữ liệu cá nhân:** tin mời mua chỉ gửi khi khách đồng ý. Khách tự tải và tự xóa được dữ liệu. Tệp số liệu CSV không có tên khách. **Bản sao lưu thì có tên và số điện thoại, phải giữ kín.**

## 8. Kiểm thử

| Loại | Thử gì | Kết quả 26/12/2026 |
| --- | --- | --- |
| Công thức và nghiệp vụ | Từng công thức; cả vòng từ gieo tới trả tiền; phân quyền | 371 lượt đạt (nhiều ca chạy trên cả hai loại kho dữ liệu) |
| PostgreSQL cài riêng | Chạy lại trên PostgreSQL 16 | 310 đạt |
| Ngẫu nhiên | 500 bộ đơn, chia không bao giờ vượt số kg | Đạt, nằm trong 371 |
| Nhiều người cùng lúc | 20 người đặt cùng lúc, tổng không vượt | Đạt, nằm trong 371 |
| Trình duyệt thật | Máy tự mở web và bấm hết các luồng chính | 35 mục đạt |
| Giao diện | Quét website và bốn vai: tràn ngang, ảnh hỏng, tương phản. Thử vườn khi tắt hiệu ứng, khi không có 3D, khi tắt JavaScript | Đạt |

Chạy lại:

```bash
npm run kiem-tra
```

**Kiểm thử không chứng minh được:** người thật dùng có dễ không, dự báo có đúng với ruộng thật không, khách có mua nhiều hơn không. Phải chạy thật mới biết.

## 9. Số giả định

Tất cả nằm ở `src/config/gia-dinh.ts`. Số của từng loại rau và từng HTX sửa ngay trên web.

| Loại rau | Số ngày | Nhiệt nền, ngưỡng | Năng suất | Giá |
| --- | --- | --- | --- | --- |
| Cải ngọt | 25–30 | 8 độ, 390–475 | 1,5 kg/m² | 22.000đ |
| Mồng tơi | 30–38 | 12 độ, 350–445 | 1,8 kg/m² | 20.000đ |
| Rau dền | 25–32 | 10 độ, 340–435 | 1,6 kg/m² | 18.000đ |
| Rau muống | 25–35 | 12 độ, 290–410 | 2 kg/m² | 16.000đ |

| Số khác | Đang dùng |
| --- | --- |
| Dự phòng, không đem bán | 20% |
| Hao hụt khi tính gieo | 20% |
| Đất nghỉ giữa hai vụ | 7 ngày |
| Để thêm trên luống, giao sau hái | 3 ngày, 24 giờ |
| Ngưỡng báo thời tiết | Mưa 50 mm, lạnh 17 độ, nóng 36 độ |
| Giữ tối đa khi chưa trả tiền | 30 kg |

**Chưa số nào ở đây là số thật của HTX.** Khi viết báo cáo, thay bằng số HTX cho, hoặc tìm tài liệu có nguồn.

## 10. Giới hạn

- Chưa có HTX, nông hộ hay khách thật nào dùng.
- Nguồn gốc rau dựa vào nông hộ tự ghi, chưa có bên thứ ba kiểm.
- Nhiệt độ lấy ở trung tâm Đà Nẵng, không phải tại ruộng.
- Kế hoạch gieo đoán nhu cầu bằng trung bình các tuần trước, chưa tính lễ tết hay mưa bão.
- "Khách đặt sau khi mở tin" chưa chứng minh được tin làm khách mua.
- Đăng ký chưa xác minh số điện thoại bằng SMS.
- Chưa thử với tiền thật, email Gmail thật, AI thật, điện thoại thật.
- Muốn thu tiền khách thật còn thủ tục pháp lý của sàn thương mại điện tử.
