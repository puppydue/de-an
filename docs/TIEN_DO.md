# Tiến độ

Cập nhật: 02/01/2027. Phiên sau đọc file này trước.

| Giai đoạn | "Xong khi" | Trạng thái |
| --- | --- | --- |
| 1. Khung, bảng, dữ liệu mẫu | Chạy theo README, thấy dữ liệu, kiểm thử đạt | Xong |
| 2. Sổ tay và dự báo | Ví dụ 4.1 đạt | Xong |
| 3. Sàn đặt trước | Ví dụ 4.2 đạt, hủy thì trả lại kg | Xong |
| 4. Khớp đơn, phiếu hái, cứu rau | Ví dụ 12 giỏ đạt, có thử thiếu, dư, chia giỏ | Xong |
| 5. Kế hoạch gieo | Ví dụ 4.5 ra 30 m² | Xong |
| 6. AI | Chạy được khi không có khóa, có 20 câu nói và 20 hộ | Code xong. **Chưa gọi AI thật** |
| 7. Tự động, phân quyền, số liệu | Địa chỉ có khóa, phân quyền, CSV, hướng dẫn | Xong. **Chưa đưa lên mạng thật** |
| 8. Vận hành thật (thêm theo yêu cầu) | Từ web trống đi hết một vòng, không cần lệnh nào | Xong trên máy |
| 9. Mời mua, email, đủ mục của bản chốt | Từng mục có trong `DOI_CHIEU_DE_TAI.md` | Xong trên máy. **Chưa gửi email thật** |
| 10. Mua sắm, bản tin, bảng tổng hợp, máy làm thay | Theo góp ý ngày 25/12/2026 | Xong trên máy |
| 11. Thực đơn cả tuần, số liệu dễ đọc, ảnh thật | Theo góp ý thứ hai ngày 25/12/2026 | Xong trên máy |
| 12. Mô hình tự huấn luyện cho "Nói để ghi" | Không tốn tiền, đo được đúng sai | Chạy được. **Chưa học câu nông dân thật** |
| 13. Máy học ngày hái từ sổ HTX | Đoán theo nhiệt độ và sổ riêng từng HTX | Chạy được. **Chưa có sổ thật**, mới thử trên lứa giả định |
| 14. Website mới: vườn 3D theo tay cuộn, cập nhật toàn bộ tài liệu | Có nét riêng, chạy được cả khi máy không vẽ 3D | Xong trên máy. **Chưa thử trên điện thoại thật** |
| 15. Làm lại trang làm việc của bốn vai, sổ tay bằng hình, trang Hợp tác xã | Theo góp ý ngày 26/12/2026 | Xong trên máy |
| 16. Tên Rau Ni, logo, giao hàng, máy đọc ảnh, trang Kết nối, gọn mục lục | Theo yêu cầu ngày 26/12/2026 | Xong trên máy. **Chưa có khóa Ahamove, SePay, AI thật để thử** |
| 17. Chợ tự chạy, điều phối chỉ thiết lập (giao diện giữ kiểu cũ) | Theo yêu cầu ngày 02/01/2027 | Xong trên máy. **Chưa chuyển tiền thật qua payOS** |
| 18. Làm lại bản điện thoại, iPad | Theo ảnh chụp iPhone ngày 02/01/2027 | Xong trên máy giả lập. **Cần xem lại trên Safari thật** |

## Giai đoạn 18 có gì

- [x] Hết chữ đè, nút chồng ở mọi trang; có lệnh tự dò ở năm cỡ máy
- [x] Bấm ở đâu thấy đổi ở đó: tem, chọn món, chọn rau
- [x] Danh sách dài vuốt ngang hoặc gập lại; Luật của chợ gọn trong một màn
- [x] iPad dọc chia hai cột
- [ ] Xem lại một vòng trên iPhone, iPad thật

## Giai đoạn 17 có gì

- [x] Danh sách thiết lập và nút **Mở chợ** ở Tổng quan
- [x] Đơn nào đủ rau thì tự đi giao; tự đổi người giao, tự hẹn giao lại
- [x] HTX có người giao riêng, người ngoài tự đăng ký giao
- [x] Góp ý: máy hoàn khoản nhỏ, HTX trả lời phần còn lại, khách được nhờ xem lại một lần
- [x] Tiền tự về HTX sau 3 ngày, có mức tối đa; chưa nối payOS thì có bảng chuyển theo lô
- [x] Chốt chặn mở dữ liệu lồng nhau, sau khi phát hiện lỗi làm treo bản thật
- [x] Máy tự hỏi SePay, Ahamove nên không cần webhook; `MO_RA_MANG.bat` để thử webhook
- [x] 11 mẫu email mới, ảnh nằm trong thư; thêm thư rau yêu thích và nhắc trước giờ khóa
- [x] Ba hiệu ứng React Bits: số đếm, tia khi thêm giỏ, chồng ảnh món
- [ ] Thử payOS, SePay bằng tài khoản thật
- [ ] Hỏi luật về việc giữ tiền hộ (xem `CAN_HOI.md`)

## Giai đoạn 8 có gì

- [x] Tài khoản bằng số điện thoại, đăng ký, đổi, quên, cấp lại mật khẩu
- [x] Thiết lập lần đầu bằng mã trong cửa sổ lệnh
- [x] Cơ sở dữ liệu có sẵn trong ứng dụng, hoặc trỏ sang PostgreSQL ở ngoài
- [x] Màn hình quản lý: HTX, nông hộ, luống, loại rau, món, người dùng, cài đặt
- [x] Tiền vào tự xác nhận (SePay), gắn tay, tiền hoàn khách, tiền trả HTX
- [x] Danh sách giao hàng, góp ý sau khi nhận
- [x] Ghi sổ khi mất mạng, ảnh tải lên, thông báo đẩy
- [x] Việc tự động chạy trong web, tự mở đợt, lấy nhiệt độ
- [x] Sao lưu mỗi đêm, nạp lại
- [x] Khách tải và xóa dữ liệu của mình
- [x] Mở bằng một cú bấm trên Windows, có Dockerfile

## Giai đoạn 9 có gì

- [x] Mời đúng người mua: chấm điểm, viết nháp, sáu loại tin, đo kết quả
- [x] Email: xác nhận địa chỉ, nhãn [QC], ngừng nhận bằng một cú bấm
- [x] Trang Trợ lý AI: bật hay tắt, lỗi gì, thử một lần
- [x] HTX đăng ký tham gia trên website
- [x] Nhập sổ cũ, chỉnh ngày hái theo sổ từng HTX
- [x] Vụ mẫu, giá thấp nhất nên bán, thời tiết 7 ngày, đặt lại đơn cũ
- [x] Rau mau hỏng xếp trước trong phiếu hái và danh sách giao
- [x] Kho 34 món

## Giai đoạn 10 có gì

- [x] Mua sắm: giỏ trượt, giỏ khi chưa đăng nhập, thanh toán, sổ địa chỉ, rau yêu thích, tìm và lọc đơn, theo dõi từng bước
- [x] Trang chi tiết rau: đường lớn của lứa rau, sổ phun thuốc, đánh giá, hỏi HTX, chọn món theo bộ lọc
- [x] Đăng ký theo bước, tải ảnh giấy tờ, máy đọc và điền giúp
- [x] Bản tin nhà nông: thời tiết, đất, nên gieo gì, giá ngoài chợ, tin báo
- [x] Bảng tổng hợp cho nông hộ, HTX, điều phối
- [x] Máy làm thay: mở phiếu, chốt phiếu khi đủ kg, bắt đầu giao
- [x] Máy soát hồ sơ HTX, duyệt gieo một lượt

## Giai đoạn 11 có gì

- [x] Hỏi khẩu vị ba bước, xếp thực đơn 7 ngày từ rau đang bán, cộng ra rau cả tuần, cho vào giỏ
- [x] Số liệu tách thành ô có nhãn ở mọi vai, không còn viết thành đoạn
- [x] Nông hộ tự thêm, sửa, ngừng dùng luống của mình; HTX được báo
- [x] HTX tự tải logo, ảnh giấy chứng nhận, ảnh vườn
- [x] Dán cả bảng giá một lần; tách giá bán lẻ và giá thu mua; đọc giá theo kg trong bài báo
- [x] Trang Việc tự động ghi rõ việc nào bật, tắt, lần cuối chạy ra sao
- [x] Trang chủ, Cách hoạt động, Hợp tác xã: ảnh thật, màn hình thật trong khung điện thoại, lịch cách ly thay cho khối kéo
- [x] Cột mục lục gom nhóm, có ô tìm mục, có đường quay lại

## Đã kiểm tra

- 406 lượt kiểm thử đạt, trên bản xem thử và PostgreSQL trong ứng dụng. Chạy lại với PostgreSQL 16 cài riêng: 337 đạt.
- Giao hàng, trên trình duyệt thật: thêm người giao, lập chuyến, người giao lấy và giao, khách thấy xe trên bản đồ, chụp ảnh là xong đơn.
- Ahamove: xin vé, hỏi giá, tạo chuyến, hủy, nhận tin, hỏng giữa chừng. Tất cả với **máy chủ giả**.
- Bản đồ OpenStreetMap: đã hiện thật ngày 26/12/2026.
- Website mới: máy tắt hiệu ứng, máy không vẽ được 3D, trình duyệt tắt JavaScript. Trường hợp nào cũng đủ chữ.
- Tin báo: đã lấy thật từ Báo Đà Nẵng ngày 25/12/2026, hai kênh, mỗi kênh 30 tin, lọc giữ tin hợp với trồng rau.
- Đọc ảnh: chấm trên 200 ảnh **tự vẽ**, bảng điểm ở `CONG_NGHE_VA_PHUONG_PHAP.md`. Nhãn thuốc thật trên mạng (22 ảnh rất nhỏ): đúng tên 6 ảnh.
- Email: gửi qua một máy chủ thư chạy ngay trên máy, từ đăng ký, xác nhận, nhận thư, tới ngừng nhận.
- AI: gọi tới một máy chủ AI giả, trả lời tốt và bảy kiểu hỏng (quá tải, sai khóa, từ chối, treo, sai khuôn…). Lần nào hỏng web cũng dùng câu mẫu.
- Thời tiết: đã lấy thật từ Open-Meteo ngày 25/12/2026, có nhiệt độ các ngày qua và 7 ngày tới ở Đà Nẵng.
- Giao diện: quét tự động website và cả bốn vai ngày 26/12, trên điện thoại và máy tính: không tràn ngang, không ảnh hỏng, không lỗi trợ năng. Máy không chấm được độ rõ của chữ nằm trên vườn 3D, phần đó xem bằng mắt.
- Trình duyệt thật, bản xem thử: đủ 10 bước.
- Trình duyệt thật, bản chạy thật: từ web trống, thiết lập, ghi sổ lúc mất mạng, đặt, báo tiền giả lập, khóa, tắt mở lại, hái, giao, góp ý, hoàn tiền, trả HTX, quên mật khẩu, xóa tài khoản, nạp lại sao lưu. Không có lỗi trình duyệt, không tràn ngang trên điện thoại.
- Tắt ngang chương trình rồi mở lại: dữ liệu còn nguyên.

## Chưa kiểm tra

- Ahamove thật, và tài xế thật ở Đà Nẵng.
- Vị trí xe khi người giao đi ngoài đường: mất sóng, tắt màn hình thì điện thoại có thể ngừng gửi.
- Kịch bản trình duyệt cho tin mời mua chỉ chạy từ 8 tới 21 giờ, lần này chạy ngoài giờ nên **bỏ qua**.
- Tệp `.bat` trên máy Windows thật; Docker với tên miền thật (đã chạy thử trên máy, xem `docs/DUA_LEN_MANG.md`); Vercel, Supabase, máy chủ thuê.
- Chuyển khoản thật, SePay thật (mới gửi tin giả lập đúng khuôn).
- Đọc chữ từ ảnh chụp thật bằng điện thoại (giấy nhăn, bóng đèn, chữ mờ).
- Mô hình "Nói để ghi" với câu nông dân nói thật, và với giọng nói thật qua micro.
- Máy học ngày hái với sổ thật của HTX. Lệnh lấy nhiệt độ các năm cũ từ Open-Meteo mới thử bằng trạm giả, vì hôm làm đã hết lượt hỏi trong ngày.
- AI thật: chất lượng, giá, tốc độ.
- Email thật qua Gmail: có vào Thư rác không, có bị giới hạn không.
- n8n thật: mẫu trong `docs/n8n` chưa nhập thử.
- Ngưỡng mưa lớn, nóng, lạnh có hợp với rau ở Đà Nẵng không (đang giả định).
- Ảnh riêng cho nhiều món: chưa có, đang dùng ảnh loại rau và có ghi rõ. Tải ảnh lên ở Quản lý → Kho món.
- Vườn 3D trên điện thoại thật: có mượt không, có nóng máy không.
- Điện thoại thật: thông báo đẩy, cài lên màn hình chính, micro, quét mã bằng máy ảnh.
- Nhiều người dùng cùng lúc: đã thử 40 người ảo trong 60 phút (`docs/THU_TAI.md`). Chưa thử nhiều ngày liền và người thật.
- Người dùng thật: chưa có nông dân hay gia đình nào thử.

## Làm tiếp

1. Mở web trên máy bạn, đi hết một vòng theo README.
2. Xem `docs/CAN_HOI.md`, thay số giả định.
3. Đưa lên mạng theo `docs/DUA_LEN_MANG.md`.

## Giai đoạn 16 có gì (26/12/2026)

- [x] Tên Rau Ni, câu "Đặt rau từ khi còn trên luống", logo riêng, mỗi vai một màu rau
- [x] Trang Cách hoạt động làm lại: đi theo một bó rau
- [x] Trang Nấu gì: chọn rau trước, ra bảng món
- [x] Giao hàng: phí theo quận, khung giờ, tự tới lấy, người giao, bản đồ theo dõi, giao hỏng, trả về, Ahamove
- [x] Máy đọc giấy đăng ký, chứng nhận, nhãn thuốc, gói hạt. Nhắc khi chụp nhầm
- [x] Nói một câu nhiều việc, máy tách ra. Nhận tên thuốc
- [x] Trang Kết nối: SePay, Ahamove, email, AI, n8n, có nút thử
- [x] Mục lục gọn: trang gần nhau gom thành thẻ
- [x] Sửa lỗi: đọc nhầm mã số giấy thành số điện thoại; lấy nhầm người ký của nơi cấp giấy làm đại diện HTX

## Giai đoạn 15 có gì (26/12/2026)

- [x] Trang làm việc bốn vai: cột mục lục mới, đầu trang có ảnh thật, dải số, việc gấp nhất đứng riêng
- [x] Trang chính của nông hộ và HTX hiện vườn dựng từ các lứa của chính họ
- [x] Sổ tay: dòng thời gian, dải đời lứa rau, thanh dự báo, lọc theo việc. Lịch sử thay đổi cũng vậy
- [x] Trang Hợp tác xã viết lại
- [x] Trang chủ: lăn một nhịp qua một cảnh, vuốt và phím mũi tên cũng vậy
- [x] Khối tự hiện khi lướt tới
- [x] Sửa lỗi: bấm từ menu sang Hợp tác xã, Cách hoạt động thì các khối bên dưới bị ẩn. Đã thêm bài kiểm để không tái diễn
- [x] Sửa lỗi: biển tên rau đè lên chữ ở trang chủ khi màn hình thấp

## Giai đoạn 14 có gì (26/12/2026)

- [x] Trang chủ là mảnh vườn 3D: cuộn từ gieo tới hái, dây đỏ cách ly, thẻ đặt trước, biển ghi số kg của đợt đang mở
- [x] Rau tuần này, Cách hoạt động, Hợp tác xã mở đầu bằng cùng mảnh vườn
- [x] Nấu gì: dải ảnh trượt ngang, danh sách 34 món chữ lớn
- [x] Ảnh rau, ảnh món đi theo sang trang chi tiết
- [x] Chữ tiêu đề mới cho cả website và ứng dụng, chụp lại ảnh trong khung điện thoại
- [x] Giải thích giấy chứng nhận chuyển từ trang chủ sang Hợp tác xã
- [x] Cập nhật mọi tài liệu, thêm `THIET_KE_GIAO_DIEN.md`
- [ ] Ảnh Bản tin trong sách hướng dẫn chưa có thời tiết, vì hôm chụp trạm thời tiết không trả lời

## Làm lại giao diện (25/12/2026)

- [x] Bỏ hình vẽ, viền dày, chữ bảng hiệu. Dùng ảnh chụp thật, nền trắng, một màu xanh chính
- [x] Website công khai cho máy tính và điện thoại, không cần đăng nhập
- [x] Trang mua hàng trên máy tính có giỏ bên phải; vai làm việc có cột mục lục bên trái
- [x] Khai báo để cài lên màn hình điện thoại
- [ ] Thử cài trên điện thoại thật (cần đưa web lên mạng trước)
- [ ] Thay các ảnh gần giống bằng ảnh tự chụp

## Website có nét riêng và chuyển động (25/12/2026)

- [x] Trang chủ mới: luống rau mọc mầm, thẻ treo đếm giờ khóa đơn, tem rau bấm được, chuyện một giỏ rau theo tay cuộn, (khối kéo nay đã thay bằng lịch cách ly)
- [x] Mỗi món một trang hướng dẫn, đủ 34 món; chế độ nấu từng bước có ảnh và đồng hồ
- [x] Bảng tháng nào gieo rau gì ở `/rau`
- [x] Nền gân lá, tiêu đề, menu, thẻ dùng chung cho cả website và ứng dụng
- [ ] Nấu thử công thức. Lượng và số phút đang là giả định
- [ ] Thử chuyển động trên điện thoại thật
