# Thiết kế giao diện

Website học từ đâu, giữ nét riêng gì, và vì sao làm vậy. Cập nhật 02/01/2027.

## Ý tưởng chính

**Trang chủ là một mảnh vườn.** Lăn chuột một nhịp là sang hẳn cảnh kế, sáu cảnh là hết một vụ rau. Chuyển động ở đây kể đúng cách chợ hoạt động, không chỉ để trang trí.

| Cuộn tới | Thấy trong vườn | Luật thật của chợ |
| --- | --- | --- |
| Mở đầu | Các luống rau, biển tre ghi số kg | Số kg còn đặt được của đợt đang mở |
| Gieo | Đất trống, cây mới nhú | Nông hộ ghi ngày gieo vào sổ |
| Lớn | Cây cao dần | Máy tính ngày hái theo nhiệt độ |
| Cách ly | Dây đỏ căng quanh luống | Chưa đủ ngày cách ly thuốc thì không hái được |
| Đặt trước | Thẻ gỗ cắm xuống luống | Mỗi đơn giữ một phần rau |
| Hái | Cây có người đặt biến mất, cây còn lại đứng yên | Hái đúng số đã đặt |

Luống nằm giữa là loại còn nhiều nhất. Luống thưa là loại còn ít. Số này lấy từ đợt đang mở.

Vụ mẫu 28 ngày (phun ngày 12, cách ly 7 ngày) là **giả định**.

## Năm dòng định hướng

| | |
| --- | --- |
| Sản phẩm | Chợ đặt trước rau của các HTX quanh Đà Nẵng, cho gia đình |
| Tính cách | Thật thà, tươi, gọn tay |
| Thế giới | Luống rau và sạp chợ: lá ướt, dây lạt, bìa giá |
| Chỗ đẹp nhất | Vườn 3D, và đường rau sáu chặng của điều phối |
| Nét riêng | **Sợi lạt tím xoắn.** Chỉ dùng cho mục đang chọn và đường tiến trình |

Cách làm: soát theo hai bộ hướng dẫn cài trong `.claude/skills/`. [unslop](https://heydamir.design/unslop) của Damir Sokolovsky (giấy phép CC BY 4.0) để bỏ dấu hiệu "trang do máy làm". UI UX Pro Max để soát độ tương phản, cỡ nút, các cỡ màn hình.

**Đã đổi những gì (02/01/2027)?**

| Trước | Nay |
| --- | --- |
| Cột trái và đầu trang là mảng màu lớn | Nền trắng, màu để dành cho ảnh rau và sợi lạt |
| Chữ tiêu đề rất đậm | Đậm vừa, phân cấp bằng cỡ chữ |
| Nút, ô, nhãn đều bo tròn như viên thuốc | Bo góc vừa. Chỉ nút một biểu tượng mới tròn |
| Rê chuột thì thẻ bay lên, có bóng màu | Chỉ đổi nền hoặc viền |
| Bánh răng, lá cây tự quay, lắc mãi | Đứng yên |
| Khoảng cách mỗi nơi một kiểu | Theo lưới 4 điểm ảnh |
| Lời chào ở đầu trang | Tên trang |

## Học từ đâu

| Nguồn | Học được | Áp dụng ở |
| --- | --- | --- |
| [Farm Minerals](https://www.farmminerals.com/), được [CSS Design Awards](https://cssdesignawards.com/sites/farm-minerals/50091/) chọn | Một hình lớn chiếm cả màn hình, câu ngắn chữ lớn, cuộn là kể chuyện | Trang chủ |
| [Delassus](https://www.awwwards.com/case-study-delassus.html) | Bấm vào sản phẩm thì ảnh đi theo sang trang mới, không bị ngắt | Ảnh rau, ảnh món bay sang trang chi tiết |
| Agrumea Farm | Sản phẩm trượt ngang như bày trên kệ | Dải món ăn ở **Nấu gì** |
| [Codrops, cuộn kiểu điện ảnh](https://tympanus.net/codrops/2025/11/19/how-to-build-cinematic-3d-scroll-experiences-with-gsap/) | Mỗi đoạn cuộn là một góc máy | Sáu cảnh của mảnh vườn |
| [Oddbox](https://eatbigfish.com/case-study/oddbox) | Nói thẳng chuyện rau bị bỏ phí | Câu "Đặt bao nhiêu, hái bấy nhiêu" |

**Đã xem tới đâu?** Farm Minerals: đã mở và xem từng đoạn. CSS Design Awards: đã đọc trang. Các nguồn còn lại chặn máy đọc tự động, nên chỉ xem qua đoạn tóm tắt khi tìm kiếm. Bạn nên tự mở xem trước khi trích vào báo cáo.

Chỉ học cách làm. Không chép hình, chữ hay mã của ai.

## Nét riêng của Rau Ni

**Ý chung:** mớ rau ngoài chợ luôn được buộc bằng một sợi lạt. Sợi lạt đó thành logo, thành đường dẫn ở trang **Cách hoạt động**, và thành ký hiệu chiếc xe trên bản đồ giao hàng.

### Logo

| Phần | Nghĩa |
| --- | --- |
| Năm cọng rau tụ về một nút | Nhiều hộ, nhiều HTX, một chợ. Nhìn kỹ còn giống các luống chạy về chân trời |
| Sợi lạt tím đỏ | Đơn đặt trước: buộc lại là giữ phần |
| Dấu chấm chữ "i" | Cũng là nút lạt |
| Chữ "Ni" | Tiếng Đà Nẵng nghĩa là "này, đây" |

Vẽ riêng cho dự án, không lấy từ kho hình nào. Tệp `src/ui/logo.tsx`. Trước khi in lên bao bì hay đăng ký nhãn hiệu, bạn nên tra trùng ở Cục Sở hữu trí tuệ.

### Màu lấy từ rau

| Màu | Rau | Dùng cho |
| --- | --- | --- |
| Vàng `#ffd326` | Hoa cải | Vai gia đình, giá tiền, nút trên nền màu |
| Xanh `#14592f` | Lá muống | Vai nông hộ, nút chính |
| Tím đỏ `#7a1640` | Rau dền | Vai HTX, chân trang |
| Tím `#3b2560` | Cà tím | Vai điều phối |
| Đỏ `#c22a16` | Ớt | Chỉ khi cần chú ý |

Mỗi vai một màu, dùng ở vòng tròn tên người.

### Chữ

- Tiêu đề: **Bitter**, chữ có chân dày như chữ in trên bao thóc, gói hạt giống.
- Chữ đọc: **Be Vietnam Pro**.
- Vài câu dùng giọng Đà Nẵng ("Trong tủ có rau chi?"), nhưng chỉ ở tiêu đề. Nút bấm và hướng dẫn dùng tiếng phổ thông cho ai cũng hiểu.

### Những thứ cố ý bỏ

Mũi tên gắn sau mọi nút, ô bo tròn to giống hệt nhau, nền xanh đậm với chữ xanh nõn chuối. Đây là các dấu hiệu quen của trang do AI làm.

Tham khảo thêm: [nhãn thùng nông sản xưa](https://creativepro.com/scanning-around-gene-colorful-produce-crate-labels/), [catalô hạt giống thế kỷ 19](https://eyeondesign.aiga.org/these-gorgeous-19th-century-seed-catalogs-were-a-prescient-form-of-advertising/). Mới đọc phần tóm tắt khi tìm kiếm.

## Từng trang

| Trang | Điểm nhấn |
| --- | --- |
| Trang chủ | Vườn chạy theo tay cuộn, thước ngày của vụ, bốn cột rau mở ra khi rê chuột |
| Trang chủ, dưới mảnh vườn | Sạp rau: ảnh chiếm phần lớn màn hình, giá treo như thẻ giá ngoài chợ. Tem rau cỡ lớn tự đi qua từng dòng. Món ăn nửa ảnh, nửa màu của loại rau |
| Rau tuần này | Vườn có biển số kg, đồng hồ đếm tới giờ khóa đơn |
| Nấu gì | Chọn rau trong tủ, ra bảng thực đơn kiểu quán cơm. Mỗi lúc chỉ thấy món của một loại rau, màu nền đổi theo rau |
| Cách hoạt động | Đi theo một bó rau: sợi lạt vẽ dần theo tay cuộn, qua luống, giữ phần, chia đơn, hái, giao, mâm cơm |
| Hợp tác xã | Câu chuyện một đợt rau, phép tính thử phần rau ế, thẻ HTX lớn, bốn bước vào chợ |

**Trang Cách hoạt động tương tác gì?**

- **Cuộn là ngày trôi:** số ngày chạy từ 0 tới 28. Ngày 12 phun thuốc thì cả màn hình đỏ lên và khóa, ngày 19 mới mở. Số ngày là **giả định**.
- **Giữ thử một phần:** chọn rau, chọn số ký. Số bạn chọn theo bạn tới cuối trang.
- **Chia đơn:** tám giỏ rơi về hai HTX. Phần này gọi đúng hàm chia đơn của chợ, không dựng sẵn kết quả.

## Trang làm việc của bốn vai

| Chỗ | Làm thế nào | Vì sao |
| --- | --- | --- |
| Cột mục lục | Nền trắng, sợi lạt chỉ mục đang mở, tên mục luôn một dòng. Các trang gần nhau gom vào một mục, chuyển bằng thẻ ở đầu trang | Dễ tìm, không xuống dòng lộn xộn |
| Đầu trang | Ảnh nhỏ của mục đó, tên trang, một nút chính | Biết ngay đang ở đâu |
| Trang chính nông hộ, HTX | Vườn 3D dựng từ số liệu **thật của họ**: mỗi lứa một luống, cây cao đúng tuổi, còn cách ly thì có dây đỏ | Nhìn vườn là biết việc |
| Bốn con số | Chung một tấm, chữ to | Đọc một lượt là đủ |
| Tổng quan điều phối | Đường rau: sợi lạt nối sáu chặng của đơn, từ nhận đơn tới tiền về HTX. Chặng làm tay thì sợi lạt đứt | Nhìn một lần biết chợ đang ở đâu |
| Việc cần làm | Việc gấp nhất đứng riêng, có sợi lạt bên trái, một nút | Không phải đọc hết danh sách |
| Sổ tay | Dòng thời gian có hình từng việc, dải đời lứa rau, thanh dự báo | Trước đây toàn chữ, khó đọc |
| Phiếu hái | Như tờ phiếu giấy có răng cưa | Quen mắt |
| Đợt đặt | Đường đi: mở đơn, khóa, hái, giao | Biết đợt đang ở đoạn nào |

## Điện thoại và máy tính bảng

| Chỗ | Làm thế nào |
| --- | --- |
| Thanh dưới | Nổi trên trang, ô xám nhạt có sợi lạt trượt theo mục đang mở. Nút tròn ở giữa là việc hay làm nhất: gia đình mở **Giỏ**, nông hộ **Nói để ghi** |
| Website | Cũng có thanh dưới. Đọc xuống thì tự ẩn, kéo lên thì hiện lại |
| Giỏ hàng, mục Thêm | Trượt từ dưới lên, nắm tay nắm kéo xuống là đóng |
| Sạp rau ở trang chủ | Vuốt ngang, ảnh trôi nhẹ theo tay |
| Nói để ghi | Nút tròn lớn, có sóng lan khi máy đang nghe |
| iPad dọc | Bốn con số một hàng, bốn loại rau một hàng, các bước của đơn nằm ngang |
| Điện thoại xoay ngang | Thanh dưới thu nhỏ, cảnh vườn bớt chữ |
| Máy có tai thỏ | Nội dung tự tránh |

Tệp: `src/app/cam-ung.css`, `BottomNav` trong `src/ui/nav.tsx`, `src/ui/keo-dong.tsx`. Đã xem trên trình duyệt giả lập iPhone, iPad, Android nhỏ. **Chưa** cầm máy thật.

## Khối tự hiện khi lướt tới

Chữ lớn nhô lên từng chữ, ảnh mở rộng ra, các ô hiện lần lượt. Mỗi khối chỉ chạy một lần. Tệp `src/ui/hien.tsx`.

## Ai cũng dùng được

| Trường hợp | Web làm gì |
| --- | --- |
| Máy tắt hiệu ứng chuyển động | Vườn đứng yên, vẫn đủ chữ |
| Máy không vẽ được 3D | Hiện sáu ảnh chụp sẵn của vườn |
| Trình duyệt tắt JavaScript | Chữ vẫn hiện đủ |
| Máy yếu | Tự giảm độ nét |
| Cuộn qua khỏi vườn | Ngừng vẽ để đỡ tốn pin |

Đo trên bản xem thử, màn hình điện thoại: trang chủ tải khoảng 700 KB, trong đó mã chạy khoảng 200 KB. Đo trên máy làm dự án, chưa đo qua mạng 4G.

## Chưa chắc

- Chưa chạy trên điện thoại thật. Độ mượt mới xem trên máy không có card đồ họa.
- Chưa hỏi người dùng thật có thích hay thấy rối không. Nên cho 5 người xem trang chủ rồi hỏi: "Chợ này bán gì, đặt thế nào?"

## Muốn sửa thì mở tệp nào

| Muốn đổi | Tệp |
| --- | --- |
| Góc máy, số ngày, cây cao thấp ở từng cảnh | `src/domain/vuon.ts` |
| Cách vẽ đất, cây, dây, trời | `src/ui/vuon/canh.ts` |
| Nhịp lăn chuột, vuốt tay | `src/domain/cuon.ts`, `src/ui/vuon/cuon-canh.ts` |
| Logo | `src/ui/logo.tsx`, `src/app/icon.svg` |
| Trang chủ dưới mảnh vườn, chân trang | `src/app/trang-chu.css`, `src/ui/vuon/luong-rau.tsx`, `src/ui/soi-tem.tsx`, `src/ui/tuong-tac.tsx` |
| Trang Cách hoạt động | `src/ui/theo-bo-rau.tsx`, `src/app/theo-bo.css`, `src/domain/soi-lat.ts` |
| Bảng món theo rau | `src/ui/ban-an.tsx` |
| Trang làm việc của bốn vai | `src/app/viec.css`, `src/ui/shell.tsx` |
| Tên mục, ảnh đầu trang | `src/ui/muc.ts` |
| Chữ ở từng cảnh | `src/ui/vuon/vu-rau.tsx` |
| Màu, khoảng cách của website | `src/app/vuon.css` |
| Màu, chữ dùng chung | `src/app/globals.css` |

Đổi góc máy hay cây xong thì chụp lại sáu ảnh trong `public/vuon/` cho khớp.
