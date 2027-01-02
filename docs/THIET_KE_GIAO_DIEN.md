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

Mỗi vai một màu, nên nhìn là biết đang ở vai nào.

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
| Cột mục lục | Màu riêng của từng vai, tên mục luôn một dòng. Các trang gần nhau gom vào một mục, chuyển bằng thẻ ở đầu trang | Dễ tìm, không xuống dòng lộn xộn |
| Đầu trang | Ảnh thật của mục đó, chữ lớn, mép dưới như mặt luống | Biết ngay đang ở đâu |
| Trang chính nông hộ, HTX | Vườn 3D dựng từ số liệu **thật của họ**: mỗi lứa một luống, cây cao đúng tuổi, còn cách ly thì có dây đỏ | Nhìn vườn là biết việc |
| Bốn con số | Chung một tấm, chữ to | Đọc một lượt là đủ |
| Tổng quan điều phối | Đường rau: sợi lạt tím nối sáu chặng của đơn, từ nhận đơn tới tiền về HTX. Chặng nào làm tay thì sợi lạt đứt | Nhìn một lần biết chợ đang ở đâu |
| Việc cần làm | Việc gấp nhất đứng riêng, nền đậm, một nút | Không phải đọc hết danh sách |
| Sổ tay | Dòng thời gian có hình từng việc, dải đời lứa rau, thanh dự báo | Trước đây toàn chữ, khó đọc |
| Phiếu hái | Như tờ phiếu giấy có răng cưa | Quen mắt |
| Đợt đặt | Đường đi: mở đơn, khóa, hái, giao | Biết đợt đang ở đoạn nào |

## Điện thoại và máy tính bảng

Làm lại ngày 02/01/2027, sau khi xem trên iPhone thật và thấy chữ chồng nhau, nút đè nhau, trang quá dài.

### Năm quy tắc

1. **Bấm ở đâu, thấy đổi ở đó.** Chạm một dòng trên tem thì lời giải thích mở ngay dưới dòng đó. Chọn món thì hàng món nằm sát tên món.
2. **Không để hai nút giống nhau cùng lúc.** Thanh mua ở đáy chỉ hiện khi nút **Thêm vào giỏ** chính không còn trên màn hình.
3. **Nút cùng hàng thì bằng nhau**, chữ gọn trong một dòng.
4. **Danh sách dài thì vuốt ngang hoặc gập lại.** Thẻ kế tiếp luôn ló ra để biết là vuốt được.
5. **Không khối nào nằm đè lên khối nào.** Chữ từng cảnh vườn nằm yên một chỗ, không trôi qua thước ngày. Thanh dưới nền đặc, chữ phía sau không lọt qua.

### Từng cỡ máy

| Máy | Cách bày |
| --- | --- |
| Điện thoại | Thanh dưới liền đáy. Đọc xuống thì tự ẩn, kéo lên thì hiện lại. Biểu đồ vuốt ngang. Số liệu chia đều một hàng |
| iPad dọc | Hai cột: ảnh một bên, chỗ mua một bên. Biểu đồ đứng cặp. Đường đi của đơn nằm ngang |
| iPad ngang, máy tính | Mục lục bên trái cho trang làm việc, hàng ngang trên cùng cho trang mua |
| Điện thoại xoay ngang | Thanh dưới thu nhỏ, cảnh vườn bớt chữ |

Còn giữ từ bản trước: giỏ hàng và mục **Thêm** trượt từ dưới lên, nắm kéo xuống là đóng; nút **Nói để ghi** tròn lớn, có sóng khi máy đang nghe; nội dung tự tránh tai thỏ.

### Trang ngắn lại bao nhiêu

Đo trên khung iPhone rộng 393, cao 659 điểm, dữ liệu mẫu. Một "màn" là một lần đầy màn hình.

| Trang | Trước | Sau |
| --- | --- | --- |
| Hợp tác xã | 19,8 màn | 9,4 màn |
| Từng loại rau | 10,2 màn | 7,7 màn |
| Luật của chợ | 8,6 màn | 1,4 màn |
| Việc tự động | 9,6 màn | 4,3 màn |
| Người dùng | 6,8 màn | 3,6 màn |
| Tổng quan điều phối | 7 màn | 5,2 màn |
| Phiếu hái | 3,4 màn | 1,5 màn |

### Tự dò lỗi

`tests/trinh-duyet/do-giao-dien.cjs` mở từng trang ở năm cỡ máy, báo chữ đè nhau, nút chồng nhau, nút xuống dòng, chữ bị cắt. Thêm `BAM=1` thì bấm thử từng nút và báo nút nào làm đổi chỗ nằm ngoài màn hình. Sửa giao diện xong nên chạy lại.

Nguồn tham khảo: [Baymard, mua hàng trên điện thoại](https://baymard.com/blog/mobile-ux-ecommerce).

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

## Lần thử kiểu gọn, rồi trả lại

Ngày 02/01/2027 thử chỉnh mọi trang theo hai bộ hướng dẫn unslop và UI UX Pro Max: nền trắng, ít màu, chữ nhẹ. Xem xong thấy nhạt, mất chất chợ rau, nên **trả về kiểu cũ**: mỗi vai một màu lớn, đầu trang có ảnh, chữ đậm.

Chỉ giữ lại: đường rau ở Tổng quan điều phối, và cách soát mọi trang bằng máy (tràn ngang, độ tương phản).

Ba hiệu ứng lấy từ [React Bits](https://reactbits.dev): số đếm khi chuyển trang, tia nhỏ khi bấm **Thêm vào giỏ**, chồng ảnh món ở trang từng loại rau.

## Chưa chắc

- Bản điện thoại mới dò trên máy giả lập iPhone, iPad. Cần xem lại một vòng trên Safari thật.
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
| Cách bày trên điện thoại, iPad | `src/app/dien-thoai.css`, `src/app/cam-ung.css` |
| Tên mục, ảnh đầu trang | `src/ui/muc.ts` |
| Chữ ở từng cảnh | `src/ui/vuon/vu-rau.tsx` |
| Màu, khoảng cách của website | `src/app/vuon.css` |
| Màu, chữ dùng chung | `src/app/globals.css` |

Đổi góc máy hay cây xong thì chụp lại sáu ảnh trong `public/vuon/` cho khớp.
