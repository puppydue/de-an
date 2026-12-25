# Hướng dẫn sử dụng

Mỗi người chỉ cần đọc phần của mình. Ảnh chụp từ bản xem thử, số trong ảnh là **giả định**.

| Bạn là | Đọc |
| --- | --- |
| Người dựng web lần đầu | [Phần 1](#1-mở-web) |
| Gia đình mua rau | [Phần 2](#2-gia-đình) |
| Nông hộ | [Phần 3](#3-nông-hộ) |
| Quản lý HTX | [Phần 4](#4-quản-lý-htx) |
| Điều phối | [Phần 5](#5-điều-phối) |
| Người sắp trình bày đề án | [Phần 6](#6-trình-bày-trong-10-phút) |
| Đang gặp lỗi | [Phần 8](#8-gặp-trục-trặc) |

## 1. Mở web

Cài [Node.js](https://nodejs.org) bản LTS, tải code về (xem [README](../README.md)), rồi bấm đúp:

| Tệp | Mở bản nào |
| --- | --- |
| `XEM_THU.bat` | Bản xem thử. Có sẵn dữ liệu, chọn vai rồi vào, không mật khẩu |
| `CHAY_THAT.bat` | Bản chạy thật. Bắt đầu trống, có mật khẩu |

Lần đầu đợi vài phút. Web ở <http://localhost:3000>. **Đừng đóng cửa sổ lệnh**, đóng là web tắt. Mỗi lúc chỉ mở một bản.

Hai tệp `.bat` chưa được chạy thử trên máy Windows. Lỗi thì chụp cửa sổ lệnh lại.

### Lần đầu chạy bản thật

1. Cửa sổ lệnh in **mã thiết lập 6 số**. Gõ mã đó trên web, đặt tên, số điện thoại, mật khẩu, bấm **Bắt đầu**.
2. Ô nạp dữ liệu mẫu: chạy thật thì **bỏ trống**. Lỡ nạp rồi thì rất khó tách dữ liệu giả ra.
3. **Quản lý → Cài đặt**: khai tài khoản nhận tiền, số điện thoại của chợ.
4. **Quản lý → Loại rau và giá**: thay số giả định bằng số thật.
5. **Quản lý → Hợp tác xã, nông hộ, luống**: thêm HTX, nông hộ, luống.
6. **Quản lý → Người dùng, mật khẩu**: tạo tài khoản quản lý HTX. Mật khẩu tạm **chỉ hiện một lần**, chép lại ngay.

![Trang chủ](anh-huong-dan/trang-chu.jpg)

## 2. Gia đình

### Đăng ký

Bấm **Đăng ký**, điền tên nhà, số điện thoại, khu vực, số người ăn, địa chỉ, mật khẩu. Ô đồng ý lưu thông tin để giao rau là bắt buộc. Ô nhận gợi ý món là **tùy bạn**; không chọn thì chỉ nhận tin về đơn của mình.

Muốn nhận thêm qua email: bấm biểu tượng người ở góc trên → **Email**, điền địa chỉ, rồi bấm xác nhận trong thư.

### Đặt rau

<img src="anh-huong-dan/gia-dinh-cho.jpg" width="260" alt="Trang Chợ"> <img src="anh-huong-dan/gia-dinh-mon.jpg" width="260" alt="Trang Món">

**Cách 1, chọn rau:** vào **Chợ** → bấm dấu **+** → **Đặt trước**.

**Cách 2, chọn món:** vào **Món** → đánh dấu món muốn nấu. Máy cộng ra số rau theo số người. Bạn sửa rồi đặt. Chợ chỉ bán rau, thịt cá bạn tự mua.

**Xem cách nấu:** bấm **Cách nấu** dưới mỗi món, hoặc mở **Nấu gì** trên website.

<img src="anh-huong-dan/mon-cach-nau.jpg" width="260" alt="Trang cách nấu"> <img src="anh-huong-dan/che-do-nau.jpg" width="260" alt="Chế độ nấu">

- Bấm **+** hoặc **−** để đổi số người, lượng tự tính lại. Đánh dấu thứ đã có.
- Bấm **Bắt đầu nấu**: mỗi bước một màn hình, chữ to. Bấm **Bước sau** hoặc vuốt ngang.
- Bước cần canh thì bấm **Bấm giờ**. Sang bước khác đồng hồ vẫn chạy, hết giờ thì kêu.
- Công thức là gợi ý, chưa nấu thử. Chỉnh theo khẩu vị nhà mình.

**Cách 3, gói tuần:** vào **Gói tuần** → chọn số kg → **Lưu gói tuần**. Mỗi đợt mới, chợ tự giữ rau cho bạn. Bạn vẫn phải chuyển tiền từng đợt.

### Trả tiền

Vào **Đơn** → mở đơn → quét mã bằng ứng dụng ngân hàng. Số tiền và mã đơn đã có sẵn, **đừng sửa nội dung chuyển khoản**. Trả trước giờ khóa đợt, nếu không đơn tự hủy.

### Sau khi đặt

| Bạn muốn | Làm |
| --- | --- |
| Hủy đơn | Mở đơn → **Hủy đơn**. Miễn phí trước giờ khóa |
| Thiếu rau, cần chọn | Mở đơn → **Đổi sang** rau khác, **Dời sang đợt sau**, hoặc nhận lại tiền. Không chọn thì chợ hoàn tiền phần đó |
| Báo đã nhận | Quét mã trên giỏ, bấm **Tôi đã nhận rau** |
| Rau dập, thiếu | Mở đơn → **Rau có vấn đề? Báo cho chợ**, trong 3 ngày |
| Đặt lại như cũ | Mở đơn đã giao → **Đặt lại như đơn này**. Giỏ điền sẵn, bạn sửa rồi mới đặt |
| Khai dị ứng, khẩu vị | **Nhà mình** |
| Ngừng nhận tin mời mua | **Nhà mình**, bỏ dấu đồng ý. Trong email thì bấm nút ngừng nhận |
| Tải hoặc xóa dữ liệu | Biểu tượng người ở góc trên → **Dữ liệu của bạn** |

## 3. Nông hộ

Quản lý HTX tạo tài khoản cho bạn. Lần đầu vào phải đổi mật khẩu.

<img src="anh-huong-dan/nong-ho-mua-vu.jpg" width="240" alt="Trang Mùa vụ"> <img src="anh-huong-dan/nong-ho-gieo.jpg" width="240" alt="Gieo lứa mới"> <img src="anh-huong-dan/nong-ho-noi.jpg" width="240" alt="Nói để ghi">

| Việc | Cách làm |
| --- | --- |
| Gieo rau | **Gieo lứa mới** → chọn rau → **Lưu lứa mới**. Máy báo ngay ngày hái |
| Tưới, bón, thu hoạch | Ở lứa đó bấm nút → **Lưu** |
| Phun thuốc | Bấm **Phun thuốc**, ghi tên thuốc và **số ngày cách ly in trên bao bì** |
| Ghi bằng giọng nói | **Nói để ghi** → **Bấm rồi nói** → xem bản nháp → **Đúng rồi, lưu vào sổ** |
| Chụp ảnh | **Chụp, ghi chú** |
| Ghi tiền | **Thu chi** → số tiền, mua hoặc bán gì, của lứa nào → **Lưu khoản này** |
| Xem giá thấp nhất nên bán | **Thu chi**, dưới mỗi lứa |
| Xem mẫu ghi đủ một vụ | **Xem một vụ mẫu đã ghi đủ** |

**Còn cách ly thì không ghi thu hoạch được.** Đó là luật để rau an toàn, không phải lỗi.

**Mất mạng:** cứ ghi bình thường. Việc nằm ở mục **Việc chờ gửi**, có mạng thì tự gửi. Cần mở web lúc có mạng ít nhất một lần trước đó, và web phải có `https`.

## 4. Quản lý HTX

<img src="anh-huong-dan/htx-tong-quan.jpg" width="240" alt="Lứa rau"> <img src="anh-huong-dan/htx-phieu.jpg" width="240" alt="Phiếu hái"> <img src="anh-huong-dan/htx-gieo.jpg" width="240" alt="Kế hoạch gieo">

### Khai lúc đầu

1. **Nông hộ và luống**: thêm hộ, thêm luống, cấp đăng nhập.
2. Cùng trang đó, **Thông tin HTX**: phần dự phòng, hao hụt, điểm gom rau.
3. **Rau và sổ cũ**: rau để thêm được mấy ngày, phải giao trong mấy giờ.

### Việc thường làm

| Việc | Cách làm |
| --- | --- |
| Rau chín sớm hay muộn hơn | **Lứa rau → Sửa dự báo, xem sổ** → ghi ngày mới và lý do → **Lưu và kiểm tra lại đơn** |
| Hứa rau cho quán ăn | **Hàng đã hứa** → ghi số kg, ngày giao. Phần này được trừ trước khi bán trên chợ |
| Hái rau | **Phiếu hái** → **Bắt đầu hái** → hái đúng số → ghi số kg thật → **Đã gom xong** |
| Rau chưa có người đặt | **Cứu rau** → **Chép tin này** dán vào Zalo gửi quán ăn |
| Duyệt gieo | **Gieo** → đọc lý do → **Sửa trước khi duyệt**, **Duyệt, tạo lứa mới**, hoặc **Từ chối** |
| Xem tiền chợ còn nợ | **Tiền chợ trả HTX** |

**Ghi số kg thật khi gom.** Hụt thì khách được hoàn tiền phần thiếu. Ghi sai thì tiền sai theo.

### Nhập sổ cũ

1. Trong Excel, đặt dòng đầu là: **Loại rau, Ngày gieo, Ngày hái**. Có thêm Số kg, Diện tích thì tốt.
2. Lưu thành **CSV UTF-8**, hoặc chép bảng rồi dán vào web.
3. **Rau và sổ cũ → Nhập sổ**. Web nói rõ dòng nào bị bỏ, vì sao.
4. Đủ 8 lứa một loại rau thì có phần so sánh. Thấy hợp lý thì bấm **Dùng số theo sổ**. Đổi lại được bằng **Quay về số chung**.

## 5. Điều phối

<img src="anh-huong-dan/dieu-phoi-dot.jpg" width="240" alt="Đợt đặt"> <img src="anh-huong-dan/dieu-phoi-moi-mua.jpg" width="240" alt="Mời mua"> <img src="anh-huong-dan/dieu-phoi-quan-ly.jpg" width="240" alt="Quản lý">

### Một đợt, từ đầu tới cuối

1. **Đợt đặt → Mở đợt mới**: chọn ngày hái, ngày giao, giờ khóa → **Mở đợt**.
2. Theo dõi tiền. Có SePay thì tự xác nhận. Không có thì xem ngân hàng rồi bấm **Đã nhận tiền** ở từng đơn.
3. Tới giờ, đợt tự khóa và chia đơn. Muốn sớm hơn thì bấm **Khóa đợt và khớp đơn**.
4. Xem mục **Thiếu và dời**. Gọi nhà nào chưa chọn cách xử lý.
5. In tem mã QR, dán lên từng giỏ.
6. Mọi HTX gom xong thì bấm **Bắt đầu giao**. Mở danh sách giao, có nút gọi và bản đồ.
7. Khách quét mã là xong. Khách không quét thì bấm **Khách đã nhận**.
8. **Tiền**: trả HTX và hoàn khách bằng ngân hàng, rồi bấm **Đã trả** hoặc **Đã chuyển trả**.

Web **không tự chuyển tiền**. Bấm nút chỉ là ghi sổ.

### Mời mua

1. **Quản lý → Mời đúng người mua** → chọn loại rau còn dư.
2. Xem danh sách nhà và lý do. Bỏ chọn nhà không muốn mời.
3. **Viết nháp giúp tôi** → đọc lại, sửa → **Gửi cho … nhà**.

Dưới trang là **Tin tự động**. Mỗi loại chọn: tự gửi, soạn nháp để bạn bấm, hoặc tắt.

### Việc khác

| Việc | Ở đâu |
| --- | --- |
| Đổi giá, thêm rau | **Quản lý → Loại rau và giá**. Đơn cũ giữ giá cũ |
| Thêm món, tải ảnh món | **Quản lý → Kho món** |
| Khách quên mật khẩu | **Quản lý → Người dùng, mật khẩu**. Gọi đúng số đã đăng ký để chắc là họ, rồi mới cấp |
| Duyệt HTX mới | **Quản lý → HTX đăng ký tham gia** |
| Trả lời góp ý | **Quản lý → Góp ý của khách** |
| Tự mở đợt mỗi tuần | **Quản lý → Cài đặt → Tự mở đợt mỗi tuần** |
| Cài email, SePay | **Quản lý → Cài đặt**. Từng bước ở [Đưa lên mạng](DUA_LEN_MANG.md) |
| Xem AI có chạy không | **Quản lý → Trợ lý AI → Thử gọi AI ngay** |
| Tải số liệu cho báo cáo | **Số liệu → Tải số liệu (CSV)** |
| Ai đã sửa gì | **Quản lý → Nhật ký thay đổi** |

### Nên làm đều

| Khi nào | Việc |
| --- | --- |
| Mỗi ngày | Xem chuông thông báo, mục Tiền, mục Góp ý |
| Mỗi tuần | Tải bản sao lưu về nơi khác: **Quản lý → Việc tự động, sao lưu** |
| Mỗi tháng | Nạp lại thử một bản sao lưu trên máy khác |

## 6. Trình bày trong 10 phút

Mở `XEM_THU.bat`. Trước khi bắt đầu, bấm **Đặt lại** ở thanh trên cùng. Đổi người bằng nút **Đổi vai**.

| Phút | Vai | Làm | Nói |
| --- | --- | --- | --- |
| 0–1 | Người lạ | Mở trang chủ, kéo thử một lứa rau | Chưa hết cách ly thuốc thì không hái được |
| 1–3 | Nông hộ | Gieo lứa mới; nói một câu để ghi | Bà con chỉ bấm hoặc nói |
| 3–5 | Gia đình | Chọn món → đặt trước → mở mã chuyển khoản | Từ món ra số kg rau |
| 5–6 | Điều phối | Bấm **Đã nhận tiền** → **Khóa đợt và khớp đơn** | Đọc một câu lý do chia đơn |
| 6–7 | Quản lý HTX | Phiếu hái | Hái đúng số đã đặt |
| 7–8 | Quản lý HTX | Gieo → **Tính đề xuất** → duyệt | Máy đề xuất, người quyết định |
| 8–9 | Điều phối | Mời đúng người mua | Mỗi nhà được mời đều có lý do |
| 9–10 | Điều phối | Số liệu | Nói rõ đây là số **giả định** |

**Tua 1 ngày** giúp qua các mốc như ngày hái. Hãy tập trước ít nhất hai lần. Chụp sẵn màn hình phòng khi máy trục trặc.

## 7. Tắt, sao lưu, nạp lại

Tắt web: bấm vào cửa sổ lệnh, nhấn **Ctrl + C**, đợi nó dừng rồi mới đóng.

Các lệnh dưới đây chạy trong thư mục dự án, **sau khi đã tắt web**. Sao lưu ngay:

```bash
npm run sao-luu
```

Nạp lại một bản (thay tên tệp cho đúng):

```bash
npm run khoi-phuc -- .data/sao-luu/TEN-TEP.json.gz
```

Điều phối quên mật khẩu (thay số điện thoại):

```bash
npm run cap-mat-khau -- 0905123456
```

Thư mục `.data` chứa dữ liệu thật. **Đừng xóa, đừng gửi cho ai, đừng đưa lên GitHub.**

## 8. Gặp trục trặc

| Thấy gì | Làm gì |
| --- | --- |
| Trình duyệt báo không mở được trang | Đợi cửa sổ lệnh chạy xong rồi tải lại |
| Báo thiếu Node.js | Cài Node.js bản LTS, mở lại |
| Báo cổng 3000 đang bận (`EADDRINUSE`) | Tắt cửa sổ web cũ |
| Chợ không có rau | Chưa mở đợt, hoặc ngày hái của đợt không khớp lứa nào |
| Không ghi thu hoạch được | Còn cách ly thuốc. Đợi tới ngày web báo |
| Đơn tự hủy | Tới giờ khóa mà chưa đủ tiền |
| Đơn ghi "Mã thử, không chuyển tiền được" | Khai tài khoản nhận tiền trong Cài đặt |
| Không nút **Bắt đầu giao** | Còn HTX chưa bấm **Đã gom xong** |
| Micro, thông báo không chạy trên điện thoại | Web cần `https`. Xem [Đưa lên mạng](DUA_LEN_MANG.md) |
| iPhone không có nút bật thông báo | Thêm web vào màn hình chính, rồi mở từ đó |
| Khách không nhận email | Email chưa xác nhận, hoặc thư vào mục Thư rác |
| Không gửi được lời mời | Ngoài 8–21 giờ, hoặc nhà đó đã nhận đủ tin |
| Trang báo có lỗi | Chụp trang và cửa sổ lệnh. **Che số điện thoại, khóa** rồi mới gửi |

Tìm lỗi trong code: [Tổng quan mã nguồn](TONG_QUAN_MA_NGUON.md), mục 9.
