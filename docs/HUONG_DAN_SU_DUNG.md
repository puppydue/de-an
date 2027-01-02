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
3. **Cài đặt**: khai tài khoản nhận tiền, số điện thoại của chợ.
4. **Loại rau và giá**: thay số giả định bằng số thật.
5. **Hợp tác xã, nông hộ, luống**: thêm HTX, nông hộ, luống.
6. **Người dùng, mật khẩu**: tạo tài khoản quản lý HTX. Mật khẩu tạm **chỉ hiện một lần**, chép lại ngay.

### Dạo một vòng website

Phần này ai cũng xem được, không cần đăng nhập.

![Trang chủ](anh-huong-dan/trang-chu.jpg)

**Trang chủ:** lăn chuột **một nhịp** là qua một cảnh, từ gieo tới hái. Điện thoại thì vuốt một cái. Bấm phím mũi tên cũng được. Biển tre ghi số kg còn đặt được. Bấm **Xem rau** ở góc dưới để bỏ qua phần này.

![Cảnh cách ly thuốc](anh-huong-dan/trang-chu-cach-ly.jpg)

| Trang | Xem gì |
| --- | --- |
| **Rau tuần này** | Rau đang nhận đặt, giờ khóa đơn, tháng nào gieo rau gì |
| **Nấu gì** | 34 món. Kéo ngang dải ảnh, hoặc lọc theo loại rau, gõ tên món |
| **Cách hoạt động** | Đường đi của bó rau, màn hình của từng vai, câu hỏi thường gặp |
| **Hợp tác xã** | Lợi ích cho HTX, các HTX trên chợ, cách đọc giấy chứng nhận |

![Rau tuần này](anh-huong-dan/web-rau.jpg)

![Nấu gì](anh-huong-dan/web-nau-gi.jpg)

![Hợp tác xã](anh-huong-dan/web-hop-tac-xa.jpg)

Thấy vườn giật hoặc chóng mặt thì bật **Giảm chuyển động** trong cài đặt máy. Vườn sẽ đứng yên.

## 2. Gia đình

### Đăng ký

Bấm **Đăng ký**. Có 3 bước: tài khoản, nơi nhận rau, bữa ăn. Chụp thêm ảnh cổng nhà nếu nhà khó tìm; người giao chỉ thấy ảnh khi đang giao đơn của bạn. Ô đồng ý lưu thông tin để giao rau là bắt buộc. Ô nhận gợi ý món là **tùy bạn**; không chọn thì chỉ nhận tin về đơn của mình.

Muốn nhận thêm qua email: bấm biểu tượng người ở góc trên → **Email**, điền địa chỉ, rồi bấm xác nhận trong thư.

### Đặt rau

<img src="anh-huong-dan/gia-dinh-cho.jpg" width="260" alt="Trang Chợ"> <img src="anh-huong-dan/gia-dinh-mon.jpg" width="260" alt="Chọn món tối nay">

**Cách 1, chọn rau:** vào **Chợ** → bấm dấu **+** → mở **Giỏ** → **Thanh toán** → **Đặt trước**. Chưa đăng nhập vẫn bỏ giỏ được; đăng nhập xong giỏ còn nguyên.

<img src="anh-huong-dan/gia-dinh-chi-tiet.jpg" width="260" alt="Trang chi tiết rau"> <img src="anh-huong-dan/gia-dinh-don.jpg" width="260" alt="Đơn của tôi">

Bấm vào ảnh rau để xem rau gieo ngày nào, vườn nào, đã phun gì chưa, khách khác chấm ra sao, và hỏi HTX.

**Cách 2, thực đơn cả tuần:** vào **Thực đơn** → trả lời ba câu, hoặc gõ một câu như "Nhà 4 người, thích canh, không ăn cá" → **Xếp thực đơn**.

<img src="anh-huong-dan/gia-dinh-thuc-don.jpg" width="260" alt="Thực đơn cả tuần">

- Bấm **Đổi món** hoặc **Bỏ** ở món không thích.
- Bấm **Cho rau cả tuần vào giỏ**. Vào giỏ rồi vẫn sửa được.
- **Lưu thực đơn này** để lần sau mở lại. **Tuần nào cũng giữ số rau này** để chợ tự giữ rau mỗi đợt.
- Máy chỉ chọn món nấu được bằng rau chợ đang có.

**Cách 3, chọn món cho tối nay:** vào **Thực đơn → Tối nay** → đánh dấu món muốn nấu. Máy cộng ra số rau theo số người. Bạn sửa rồi đặt. Chợ chỉ bán rau, thịt cá bạn tự mua.

**Xem cách nấu:** bấm **Cách nấu** dưới mỗi món, hoặc mở **Nấu gì** trên website.

<img src="anh-huong-dan/mon-cach-nau.jpg" width="260" alt="Trang cách nấu"> <img src="anh-huong-dan/che-do-nau.jpg" width="260" alt="Chế độ nấu">

- Bấm **+** hoặc **−** để đổi số người, lượng tự tính lại. Đánh dấu thứ đã có.
- Bấm **Bắt đầu nấu**: mỗi bước một màn hình, chữ to. Bấm **Bước sau** hoặc vuốt ngang.
- Bước cần canh thì bấm **Bấm giờ**. Sang bước khác đồng hồ vẫn chạy, hết giờ thì kêu.
- Công thức là gợi ý, chưa nấu thử. Chỉnh theo khẩu vị nhà mình.

**Cách 4, rau giữ mỗi tuần:** vào **Thực đơn → Giữ mỗi tuần** → chọn số kg → lưu. Mỗi đợt mới, chợ tự giữ rau cho bạn. Bạn vẫn phải chuyển tiền từng đợt.

### Trả tiền

Vào **Đơn** → mở đơn → quét mã bằng ứng dụng ngân hàng. Số tiền và mã đơn đã có sẵn, **đừng sửa nội dung chuyển khoản**. Trả trước giờ khóa đợt, nếu không đơn tự hủy.

### Nhận rau cách nào

Ở trang **Thanh toán**:

- **Giao tận nhà:** phí tính theo quận, hiện ngay trong phần tóm tắt. Mua đủ mức thì miễn phí.
- **Tôi tự tới lấy:** không mất phí. Địa chỉ điểm gom hiện trong đơn.
- Chọn thêm **khung giờ** tiện cho bạn.

### Xem rau đang ở đâu

<img src="anh-huong-dan/gia-dinh-theo-doi.jpg" width="260" alt="Theo dõi giao hàng">

Mở đơn đang giao. Trên cùng là bản đồ, có điểm gom, xe và nhà bạn. Dưới là số phút ước chừng, nút gọi người giao và từng chặng có giờ.

Bản xem thử có sẵn một đơn đang giao: vào vai **Nhà Đào** → **Đơn**. Xe trong bản xem thử chạy theo kịch bản, có ghi rõ là giả định.

Muốn người giao tới đúng cổng: **Nhà mình → Ghim vị trí đang đứng**.

### Sau khi đặt

| Bạn muốn | Làm |
| --- | --- |
| Xem đơn cũ, tìm đơn | **Đơn**. Có ô tìm và nút lọc theo trạng thái. Mở đơn thấy từng bước và giờ |
| Lưu nhiều nơi nhận | **Nhà mình → Sổ địa chỉ** |
| Lưu rau hay mua | Bấm hình trái tim trên rau |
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

<img src="anh-huong-dan/nong-ho-tong-quan.jpg" width="240" alt="Trang Hôm nay"> <img src="anh-huong-dan/nong-ho-mua-vu.jpg" width="240" alt="Trang Mùa vụ"> <img src="anh-huong-dan/nong-ho-gieo.jpg" width="240" alt="Gieo lứa mới"> <img src="anh-huong-dan/nong-ho-noi.jpg" width="240" alt="Nói để ghi">

**Hôm nay** là trang đầu. Trên cùng là mảnh vườn của chính bạn: mỗi lứa một luống, cây cao đúng tuổi. Luống có **dây đỏ** là còn cách ly thuốc. Bấm biển tên trên luống để mở sổ của lứa đó. Bên dưới là việc cần làm, rau sắp hái, thu chi, thời tiết.

| Việc | Cách làm |
| --- | --- |
| Gieo rau | **Gieo lứa mới** → chọn rau → **Lưu lứa mới**. Máy báo ngay ngày hái |
| Có luống mới | **Luống của tôi → Thêm luống mới** → tên, diện tích → **Thêm luống**. HTX được báo ngay |
| Sửa hay ngừng dùng luống | **Luống của tôi → Sửa luống**. Luống đang có rau thì chưa ngừng được |
| Tưới, bón, thu hoạch | Ở lứa đó bấm nút → **Lưu** |
| Phun thuốc | Bấm **Phun thuốc**, ghi tên thuốc và **số ngày cách ly in trên bao bì**. Hoặc chụp nhãn, máy đọc giúp; **nhớ so lại với nhãn** |
| Chụp gói hạt | Ở **Gieo lứa mới**, chụp gói hạt, máy chọn loại rau và tên giống |
| Báo đã hái | Ngày hái, trang **Hôm nay** có ô báo số kg cho HTX |
| Ghi bằng giọng nói | **Nói để ghi** → **Bấm rồi nói** → xem bản nháp → **Đúng rồi, lưu vào sổ**. Nói nhiều việc một câu cũng được, ví dụ "Hái 20 ký cải ngọt rồi tưới luôn", máy tách ra từng việc. Máy ghi sai loại việc thì bấm chọn lại |
| Chụp ảnh | **Chụp, ghi chú** |
| Ghi tiền | **Thu chi** → số tiền, mua hoặc bán gì, của lứa nào → **Lưu khoản này** |
| Xem giá thấp nhất nên bán | **Thu chi**, dưới mỗi lứa |
| Xem mẫu ghi đủ một vụ | **Nhật ký → Vụ mẫu** |

### Đọc sổ của một lứa

![Sổ của một lứa](anh-huong-dan/nong-ho-so-lua.jpg)

| Phần | Đọc thế nào |
| --- | --- |
| **Vòng tròn** | Còn mấy ngày nữa thì hái. Màu đỏ là còn cách ly thuốc |
| **Đời lứa rau này** | Dải từ lúc gieo tới lúc hái. Mỗi hình tròn là một việc đã làm. Ô vàng chanh là khoảng hái |
| **Nhật ký** | Từng ngày, ngày mới ở trên. Bấm nút lọc để chỉ xem tưới, bón, phun hay thu hoạch |
| **Dự báo ngày hái** | Mỗi lần máy tính là một thanh. Thanh xanh đậm là lần đang dùng. Vạch cam là hôm nay |

### Bản tin nhà nông

![Bản tin nhà nông](anh-huong-dan/nong-ho-ban-tin.jpg)

| Mục | Lấy từ đâu |
| --- | --- |
| Thời tiết, nhiệt và nước trong đất | Open-Meteo, mỗi giờ một lần. Tính cho trung tâm Đà Nẵng |
| Nên gieo gì | Lịch mùa, thời tiết 7 ngày, sức mua trên chợ, giá ngoài chợ |
| Giá ngoài chợ | Người trong chợ tự ghi khi đi chợ. Bấm **Vừa đi chợ về? Ghi lại giá** |
| Tin mới | Báo Đà Nẵng, 3 tiếng một lần. Bấm vào thì mở trang báo |

Máy chỉ gợi ý. Gieo gì do bạn và HTX quyết.

**Còn cách ly thì không ghi thu hoạch được.** Đó là luật để rau an toàn, không phải lỗi.

**Mất mạng:** cứ ghi bình thường. Việc nằm ở mục **Việc chờ gửi**, có mạng thì tự gửi. Cần mở web lúc có mạng ít nhất một lần trước đó, và web phải có `https`.

## 4. Quản lý HTX

![Tổng quan HTX](anh-huong-dan/htx-tong-quan.jpg)

<img src="anh-huong-dan/htx-phieu.jpg" width="240" alt="Phiếu hái"> <img src="anh-huong-dan/htx-gieo.jpg" width="240" alt="Kế hoạch gieo">

### Khai lúc đầu

1. **Nông hộ và luống**: thêm hộ, thêm luống, cấp đăng nhập.
2. **Trang HTX, giấy tờ**: logo, giấy chứng nhận, ảnh vườn, phần dự phòng, hao hụt, điểm gom rau.
3. **Rau và sổ cũ**: rau để thêm được mấy ngày, phải giao trong mấy giờ.

### Để máy làm bớt

![Máy làm thay](anh-huong-dan/htx-may-lam-thay.jpg)

Vào **Máy làm thay**, bật việc bạn muốn:

- **Tự mở phiếu hái** vào sáng ngày hái.
- **Tự chốt phiếu** khi mọi hộ báo đủ kg. Hụt dù 0,1 kg là máy để bạn xem.
- **Rau dư để lại trên luống** nếu hết ngày bạn chưa quyết.

Máy **không** hái rau còn cách ly, **không** tự duyệt kế hoạch gieo. Việc máy làm đều ghi ở **Thay đổi**.

### Tiền, góp ý, người giao

| Muốn | Vào |
| --- | --- |
| Khai số tài khoản để tiền tự về | **Tiền rau → Khai tài khoản**. Đổi số thì tiền chờ 24 giờ mới đi, để phòng người lạ sửa |
| Xem khoản nào đang giữ, khoản nào đã về | **Tiền rau** |
| Trả lời khách báo rau hỏng | **Góp ý**: đồng ý hoàn, hoặc ghi lý do. Quá 24 giờ thì máy hoàn cho khách, trừ vào tiền rau |
| Thêm người giao của HTX | **Giao hàng**. Người của HTX được ưu tiên chở rau của HTX |

### Việc thường làm

| Việc | Cách làm |
| --- | --- |
| Rau chín sớm hay muộn hơn | **Lứa rau → Sửa dự báo, xem sổ** → ghi ngày mới và lý do → **Lưu và kiểm tra lại đơn** |
| Hứa rau cho quán ăn | **Hàng đã hứa** → ghi số kg, ngày giao. Phần này được trừ trước khi bán trên chợ |
| Hái rau | **Phiếu hái** → **Bắt đầu hái** → hái đúng số → ghi số kg thật → **Đã gom xong** |
| Rau chưa có người đặt | **Cứu rau** → **Chép tin này** dán vào Zalo gửi quán ăn |
| Duyệt gieo | **Gieo** → duyệt một lượt, hoặc mở **Xem lý do, sửa hoặc từ chối từng luống** |
| Trả lời khách hỏi | **Góp ý, câu hỏi → Khách hỏi** |
| Đưa ảnh vườn lên trang bán | **Trang HTX, giấy tờ** |
| Xem tiền chợ còn nợ | **Tiền chợ trả** |

**Ghi số kg thật khi gom.** Hụt thì khách được hoàn tiền phần thiếu. Ghi sai thì tiền sai theo.

### Cho máy học ngày hái

1. Vào **Rau và sổ cũ**, nhập sổ cũ (cách làm ở mục dưới). Mỗi loại rau cần từ 12 lứa.
2. Máy tự lấy nhiệt độ các năm đó. Nếu chưa lấy được, bấm **Lấy nhiệt độ các năm cũ**.
3. Xem bảng so bốn cách đoán. Máy học tốt hơn hẳn thì mới có nút **Dùng máy học**.
4. Bấm dùng thì các lứa đang trồng tính lại. Có thêm lứa mới thì hiện nút **Học lại với sổ mới nhất**.
5. Không ưng thì bấm **Quay về số chung**.

Ở bản xem thử, bấm **Dùng thử sổ mẫu (giả định)** để xem ngay.

### Nhập sổ cũ

1. Trong Excel, đặt dòng đầu là: **Loại rau, Ngày gieo, Ngày hái**. Có thêm Số kg, Diện tích thì tốt.
2. Lưu thành **CSV UTF-8**, hoặc chép bảng rồi dán vào web.
3. **Rau và sổ cũ → Nhập sổ**. Web nói rõ dòng nào bị bỏ, vì sao.
4. Đủ 8 lứa một loại rau thì có phần so sánh. Thấy hợp lý thì bấm **Dùng số theo sổ**. Đổi lại được bằng **Quay về số chung**.

### HTX mới xin vào chợ

<img src="anh-huong-dan/htx-dang-ky.jpg" width="240" alt="HTX đăng ký">

Mở **/hop-tac-xa/dang-ky**. Cần ba ảnh: **giấy đăng ký HTX**, **giấy chứng nhận** (nếu có), **ảnh vườn**. Máy đọc chữ rồi điền giúp, bạn xem lại. Chụp thẳng, đủ sáng thì đọc đúng hơn.

## 5. Điều phối

![Tổng quan điều phối](anh-huong-dan/dieu-phoi-tong-quan.jpg)

Việc của bạn là **thiết lập một lần**. Sau đó chợ tự chạy, bạn chỉ xem.

**Tổng quan** có một sợi lạt tím nối sáu chặng: Nhận đơn → Khách trả tiền → HTX hái → Giao tới nhà → Chờ khách góp ý → Tiền về HTX. Chặng nào sợi lạt đứt khúc là chặng đó còn làm tay.

<img src="anh-huong-dan/dieu-phoi-dot.jpg" width="240" alt="Đợt đặt"> <img src="anh-huong-dan/dieu-phoi-moi-mua.jpg" width="240" alt="Mời mua">

### Thiết lập để chợ tự chạy

Khung **Thiết lập** ở Tổng quan ghi sẵn còn thiếu gì. Bấm vào từng dòng là tới đúng chỗ điền.

| Việc | Bắt buộc? | Ở đâu |
| --- | --- | --- |
| Rau và giá | Có | **Rau, giá và món** |
| HTX, nông hộ, luống | Có | **Hợp tác xã** |
| Điểm gom, phí giao | Có | **Luật của chợ** |
| Tài khoản nhận tiền | Có | **Kết nối và máy** |
| Người giao | Có | HTX tự thêm, hoặc bạn thêm ở **Giao hàng** |
| SePay | Nên có | Tiền vào là đơn tự xác nhận |
| payOS | Nên có | Tiền tự về HTX, tiền hoàn tự về khách |
| HTX khai số tài khoản | Nên có | HTX tự khai ở mục **Tiền rau** |

Đủ dòng bắt buộc thì bấm **Mở chợ**. Muốn nghỉ thì bấm **Tạm dừng chợ**. Đợt đang chạy vẫn đi tới lúc giao xong.

### Một đợt tự đi thế nào

| Bước | Ai làm |
| --- | --- |
| Mở đợt theo lịch | Máy |
| Xác nhận tiền vào | Máy, nếu đã nối SePay. Khách ghi sai nội dung thì tự tìm lại ở trang đơn |
| Khóa đơn, chia cho HTX | Máy, đúng giờ |
| Hái, báo số kg | Nông hộ và HTX |
| Chốt phiếu | Máy. Có hộ báo hụt thì chờ HTX xem 60 phút rồi mới chốt |
| Cho đi giao, chia người giao | Máy. Đơn nào đủ rau thì đi trước |
| Giao không được | Máy hẹn lại. Hai lần không được thì trả về và hoàn tiền rau |
| Góp ý của khách | Khoản nhỏ có ảnh: máy hoàn ngay. Còn lại: HTX trả lời trong 24 giờ |
| Trả tiền cho HTX | Máy, sau khi khách nhận rau 3 ngày |

**Bạn chỉ vào tay khi:** ngân hàng trả lại lệnh, HTX và khách chưa thống nhất, hoặc có HTX mới xin vào chợ.

Mọi mốc ngày, giờ, số tiền ở trên đổi được trong **Luật của chợ**. Tất cả đang là **giả định**.

### Tiền

**Đã nối payOS:** tới hạn là máy chuyển, trong mức bạn đặt (mỗi lệnh, mỗi ngày).

**Chưa nối payOS:** máy vẫn lập sẵn lệnh. Vào **Tiền** → **Tải bảng chuyển** → nạp vào mục chuyển theo lô của ngân hàng → bấm **Đã chuyển các khoản chọn**.

### Giao hàng

<img src="anh-huong-dan/dieu-phoi-giao.jpg" width="420" alt="Bảng giao hàng"> <img src="anh-huong-dan/nguoi-giao.jpg" width="200" alt="Trang người giao">

**Chuẩn bị một lần:**

1. **Luật của chợ → Giao hàng** (chạm vào dòng để mở): phí từng quận, mức miễn phí, khung giờ, điểm gom.
2. **Giao hàng → Thêm người giao**: tên, số điện thoại, khu hay chạy.
3. Bấm **Chép đường dẫn**, gửi riêng cho người đó qua Zalo. Họ mở ra là thấy giỏ của mình, không cần tài khoản.

**Lúc giao, người giao bấm:** Đã lấy hết → Đi tới nhà này → Chụp ảnh, giao xong. Không giao được thì chọn lý do.

**Giỏ không giao được** thì máy tự hẹn giao lại. Hai lần không được thì giỏ về chợ, khách được hoàn tiền rau. Cần gấp thì bạn vẫn đổi người được ở trang **Giao hàng**.

**Người muốn giao rau** tự đăng ký ở `/giao/dang-ky`, chọn HTX quen. HTX gọi hỏi rồi bấm nhận ở mục **Giao hàng**.

Người giao nghỉ thì sửa, tích **Cho nghỉ**. Đường dẫn cũ hết dùng được ngay.

### Kết nối: điền khóa ở đâu

<img src="anh-huong-dan/dieu-phoi-ket-noi.jpg" width="420" alt="Trang Kết nối">

Vào **Kết nối và máy → Kết nối**. Mỗi mục có hướng dẫn từng bước và nút thử. Không điền gì thì chợ vẫn bán được.

| Mục | Không điền thì sao | Lấy khóa ở đâu |
| --- | --- | --- |
| Tài khoản nhận tiền | Khách thấy mã thử | Số tài khoản của bạn |
| SePay | Bạn bấm **Đã nhận tiền** từng đơn | my.sepay.vn → Cấu hình Công ty → API Access → Thêm API |
| payOS | Bạn tải bảng, chuyển theo lô | my.payos.vn |
| Ahamove | Người giao của HTX và của chợ chạy | Điền phiếu ở developers.ahamove.com |
| Email | Chỉ có thông báo trong web | Mật khẩu ứng dụng của Gmail |
| Trợ lý AI | Mô hình tự huấn luyện lo | platform.claude.com, có tính tiền |
| Chuyển tin sang Zalo, n8n | Không gửi ra ngoài | Địa chỉ Webhook trong n8n, dùng mẫu `docs/n8n/gui-tin.json` |

**Đừng gửi khóa cho ai, đừng dán khóa vào khung chat, đừng đưa lên GitHub.** Khóa điền trên web được cất trong cơ sở dữ liệu, chỉ máy chủ đọc.

SePay và Ahamove cần gọi ngược vào web, nên phải [đưa web lên mạng](DUA_LEN_MANG.md) trước.

### Nối SePay khi web còn chạy trên máy mình

SePay báo lỗi "Tên miền của URL phải phân giải được DNS" vì địa chỉ `localhost` chỉ máy bạn mới thấy. Không cần sửa lỗi đó. Dùng cách này:

1. Trong my.sepay.vn: **Cấu hình Công ty → API Access → + Thêm API**. IP chọn **Mọi IP**.
2. Chép khóa. Dán vào **Kết nối → SePay → Cách 1** → **Lưu và thử**.
3. Khai đúng tài khoản ngân hàng đó ở mục **Tài khoản nhận tiền**.
4. Tự đặt một đơn nhỏ, chuyển thật. Khoảng một phút sau đơn thành "Đã trả tiền".

Chợ chỉ đọc giao dịch **từ lúc nối**. Để dấu tích "còn dùng việc riêng" thì khoản không giống đơn nào bị bỏ qua.

### Webhook và lệnh mở ra mạng

Ahamove **không cần** webhook: mỗi phút máy tự hỏi chuyến đang ở đâu.

Muốn thử webhook, hoặc muốn bấm được nút trong email bằng điện thoại khác: mở web bằng `CHAY_THAT.bat`, rồi bấm đúp `MO_RA_MANG.bat`. Cửa sổ hiện một địa chỉ dạng `https://….trycloudflare.com`. Ai có địa chỉ này cũng vào được web, và mỗi lần chạy là địa chỉ mới, nên chỉ dùng để thử.

### Email

**Mời mua → Xem mẫu thư và thư đã gửi**: chọn một trong 11 mẫu để xem, rồi gửi thử cho mình.

| Thư tự gửi | Khi nào |
| --- | --- |
| Đã giữ rau, đã nhận tiền, đang giao, hỏi thăm | Theo từng bước của đơn |
| Món cho tuần này | Mở đợt mới, nhà chưa đặt |
| Rau yêu thích đang có | Loại đã thả tim vừa mở đặt |
| Nhắc trước giờ khóa | Còn dưới 30 giờ, nhà hay đặt mà chưa đặt |
| Cứu rau | Rau sắp hái còn dư, gửi nhà hay mua loại đó |
| Chào nhà mới, lâu chưa gặp, mời gói tuần | Theo lịch sử mua |

Thư mời mua chỉ gửi cho nhà đã đồng ý, từ 8 tới 21 giờ. Nhà hay mở tin giờ nào thì thư hẹn giờ đó. Sáu tin liền không mở thì 14 ngày mới nhận một tin. Các số này là **giả định**.

Email mời mua còn cần: địa chỉ người gửi, email trả lời, số điện thoại chợ, và **web có địa chỉ công khai**. Lý do: nút "Ngừng nhận tin" phải bấm được.

### Mời mua

1. **Mời đúng người mua** → chọn loại rau còn dư.
2. Xem danh sách nhà và lý do. Bỏ chọn nhà không muốn mời.
3. **Viết nháp giúp tôi** → đọc lại, sửa → **Gửi cho … nhà**.

Dưới trang là **Tin tự động**. Mỗi loại chọn: tự gửi, soạn nháp để bạn bấm, hoặc tắt.

### Việc khác

| Việc | Ở đâu |
| --- | --- |
| Đổi giá, thêm rau | **Rau, giá và món**. Đơn cũ giữ giá cũ |
| Thêm món, tải ảnh món | **Rau, giá và món → Kho món** |
| Khách quên mật khẩu | **Người dùng, mật khẩu**. Gọi đúng số đã đăng ký để chắc là họ, rồi mới cấp |
| Duyệt HTX mới | **Hợp tác xã → Mới đăng ký**. Máy soát sẵn từng mục, bạn gọi hỏi rồi mới nhận |
| Trả lời hoặc ẩn câu hỏi | **Góp ý, câu hỏi → Khách hỏi** |
| Tự bắt đầu giao | **Cài đặt → Tự bắt đầu giao** |
| Ghi nhiều giá một lúc | **Rau, giá và món → Giá ngoài chợ** → dán cả bảng giá, mỗi dòng một loại, ví dụ `Cải ngọt 22.000` |
| Xem máy đang tự làm gì | **Kết nối và máy → Việc tự động**: bật, tắt, giờ chạy, lần cuối |
| Đổi nguồn tin | **Cài đặt**, phần nguồn tin |
| Góp ý mà HTX và khách chưa thống nhất | **Góp ý, câu hỏi** |
| Tự mở đợt mỗi tuần | **Cài đặt → Tự mở đợt mỗi tuần** |
| Cài email, SePay, Ahamove, AI | **Kết nối** |
| Xem AI có chạy không | **Kết nối và máy → Trợ lý AI** |
| Tải số liệu cho báo cáo | **Số liệu → Tải số liệu (CSV)** |
| Ai đã sửa gì | **Số liệu → Lịch sử thay đổi** |

### Dạy máy bằng câu thật

Mô hình "Nói để ghi" đang học từ câu tự soạn. Càng có nhiều câu thật thì càng đúng. Có hai cách gom:

- **Trong web:** nông hộ tích ô **Cho chợ dùng câu này để dạy máy** trước khi lưu. Điều phối vào **Trợ lý AI → Tải câu đã gom**.
- **Ghi tay:** hỏi nông dân, gõ vào Excel hai cột **Câu nói** và **Việc**. Cột Việc là một trong: gieo, tưới, bón, phun, hái, ghi chú.

Rồi dạy lại:

1. Đọc lại bảng, xóa câu có tên người, số điện thoại.
2. Tạo thư mục `du-lieu-hoc` trong dự án, lưu bảng thành `cau-that.csv` kiểu **CSV UTF-8**. Thư mục này không bị đưa lên GitHub.
3. Chạy:

   ```bash
   npm run day-may
   ```

4. Xem dòng **Câu thật giữ riêng**: máy để dành khoảng một phần ba số câu thật để chấm, không học. Đây là con số đáng tin nhất cho báo cáo.
5. Mở lại web. Máy tự dựng lại nếu cần.

Nên có ít nhất 100 câu, từ nhiều người khác nhau.

### Dạy máy đọc ảnh

Máy đã học sẵn. Chỉ làm phần này khi muốn dạy lại.

```bash
npm run day-doc-anh
```

Lệnh này đọc chữ có sẵn trong `scripts/anh-mau/du-lieu`, dạy lại rồi in bảng điểm. Muốn vẽ thêm ảnh mẫu thì xem đầu tệp `scripts/anh-mau/ve.cjs`.

### Nên làm đều

| Khi nào | Việc |
| --- | --- |
| Mỗi ngày | Liếc khung **Việc cần bạn** ở Tổng quan |
| Mỗi tuần | Tải bản sao lưu về nơi khác: **Việc tự động, sao lưu** |
| Mỗi tháng | Nạp lại thử một bản sao lưu trên máy khác |

## 6. Trình bày trong 10 phút

Mở `XEM_THU.bat`. Trước khi bắt đầu, bấm **Đặt lại** ở thanh trên cùng. Đổi người bằng nút **Đổi vai**.

| Phút | Vai | Làm | Nói |
| --- | --- | --- | --- |
| 0–1 | Người lạ | Mở **Cách hoạt động**, cuộn tới đoạn màn hình đỏ | Đây là một vụ rau. Chưa hết cách ly thuốc thì không hái được |
| 1–3 | Nông hộ | Nói một câu để ghi; mở **Bản tin** | Bà con chỉ bấm hoặc nói. Mỗi số đều ghi nguồn |
| 3–5 | Gia đình | Thực đơn cả tuần → cho rau vào giỏ → đặt trước → mở mã chuyển khoản | Từ khẩu vị ra thực đơn, ra số kg rau |
| 5–6 | Điều phối | Bấm **Đã nhận tiền** → **Khóa đợt và khớp đơn** | Đọc một câu lý do chia đơn |
| 6–7 | Quản lý HTX | Phiếu hái | Hái đúng số đã đặt |
| 7–8 | Quản lý HTX | Gieo → **Tính đề xuất** → duyệt | Máy đề xuất, người quyết định |
| 8–9 | Gia đình (Nhà Đào) | Mở đơn đang giao, xem bản đồ | Khách biết rau tới đâu |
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
| Đơn chưa tự đi giao | Phiếu hái chưa chốt, hoặc chưa tới ngày giao |
| Micro, thông báo không chạy trên điện thoại | Web cần `https`. Xem [Đưa lên mạng](DUA_LEN_MANG.md) |
| iPhone không có nút bật thông báo | Thêm web vào màn hình chính, rồi mở từ đó |
| Khách không nhận email | Email chưa xác nhận, hoặc thư vào mục Thư rác |
| Không gửi được lời mời | Ngoài 8–21 giờ, hoặc nhà đó đã nhận đủ tin |
| Trang chủ hiện ảnh đứng yên, không có vườn chuyển động | Máy đang tắt hiệu ứng, hoặc trình duyệt tắt tăng tốc đồ họa. Web vẫn dùng bình thường |
| Vừa `git pull` xong thì báo thiếu thư viện | Chạy `npm install` rồi mở lại |
| `git pull` báo "local changes… package-lock.json" | Chạy `git restore package-lock.json` rồi `git pull` lại. Tệp này máy tự sinh, bỏ đi không mất gì |
| Trang báo có lỗi | Chụp trang và cửa sổ lệnh. **Che số điện thoại, khóa** rồi mới gửi |

Tìm lỗi trong code: [Tổng quan mã nguồn](TONG_QUAN_MA_NGUON.md), mục 9.
