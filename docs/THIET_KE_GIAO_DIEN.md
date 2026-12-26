# Thiết kế giao diện

Website học từ đâu, giữ nét riêng gì, và vì sao làm vậy. Cập nhật 26/12/2026.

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

## Nét riêng của Chợ Luống

- **Vườn của chợ:** bốn loại rau đúng loại chợ bán. Lá cắt từ ảnh thật của dự án. Riêng lá rau muống mượn hình lá mồng tơi, đổi màu.
- **Mép đất:** các phần của trang nối nhau bằng đường lượn như mặt luống.
- **Biển tre, thẻ gỗ, dây đỏ:** đồ vật ở ruộng, mỗi thứ mang một nghĩa cố định.
- **Màu:** nâu đất, xanh lá đậm, xanh mạ cho nút chính. Dây đỏ chỉ dùng cho cách ly.
- **Chữ:** Archivo đậm, hơi hẹp cho tiêu đề. Be Vietnam Pro cho phần đọc.

## Từng trang

| Trang | Điểm nhấn |
| --- | --- |
| Trang chủ | Vườn chạy theo tay cuộn, thước ngày của vụ, bốn cột rau mở ra khi rê chuột |
| Rau tuần này | Vườn có biển số kg, đồng hồ đếm tới giờ khóa đơn |
| Nấu gì | Dải ảnh món trượt ngang, danh sách 34 món chữ lớn; trên máy tính, ảnh đi theo chuột |
| Cách hoạt động | Vườn đang lớn, màn hình thật trong khung điện thoại |
| Hợp tác xã | Câu chuyện một đợt rau (lướt tới đâu hình đổi tới đó), phép tính thử phần rau ế, thẻ HTX lớn, bốn bước vào chợ, câu hỏi thường gặp |

## Trang làm việc của bốn vai

| Chỗ | Làm thế nào | Vì sao |
| --- | --- | --- |
| Cột mục lục | Nền tán lá đậm, tên mục luôn một dòng, mục đang mở màu lá mạ | Dễ tìm, không xuống dòng lộn xộn |
| Đầu trang | Ảnh thật của mục đó, chữ lớn, mép dưới như mặt luống | Biết ngay đang ở đâu |
| Trang chính nông hộ, HTX | Vườn 3D dựng từ số liệu **thật của họ**: mỗi lứa một luống, cây cao đúng tuổi, còn cách ly thì có dây đỏ | Nhìn vườn là biết việc |
| Bốn con số | Chung một tấm, chữ to | Đọc một lượt là đủ |
| Việc cần làm | Việc gấp nhất đứng riêng, nền đậm, một nút | Không phải đọc hết danh sách |
| Sổ tay | Dòng thời gian có hình từng việc, dải đời lứa rau, thanh dự báo | Trước đây toàn chữ, khó đọc |
| Phiếu hái | Như tờ phiếu giấy có răng cưa | Quen mắt |
| Đợt đặt | Đường đi: mở đơn, khóa, hái, giao | Biết đợt đang ở đoạn nào |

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
| Trang làm việc của bốn vai | `src/app/viec.css`, `src/ui/shell.tsx` |
| Tên mục, ảnh đầu trang | `src/ui/muc.ts` |
| Chữ ở từng cảnh | `src/ui/vuon/vu-rau.tsx` |
| Màu, khoảng cách của website | `src/app/vuon.css` |
| Màu, chữ dùng chung | `src/app/globals.css` |

Đổi góc máy hay cây xong thì chụp lại sáu ảnh trong `public/vuon/` cho khớp.
