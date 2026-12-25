# Đối chiếu với bản "Chốt đề tài"

Cập nhật 26/12/2026. Mỗi mục trong bản chốt, web đã có chưa, xem ở đâu.

- **Có**: phần mềm làm được, đã chạy thử trên máy.
- **Việc của người**: phần mềm không làm thay được.
- **Khác bản chốt**: làm theo cách khác, có lý do.

Mọi số liệu đang có là **giả định**. "Có" nghĩa là chức năng chạy được, **không** có nghĩa là đã chứng minh hiệu quả với người thật.

## Mục 1 đến 4: bài toán và mục tiêu

| Mục tiêu | Trạng thái | Ở đâu |
| --- | --- | --- |
| Đưa rau sắp hái của ít nhất 2 HTX lên một sàn đặt trước | Có. Hai HTX trong bản mẫu là giả định | `/cho`, `/rau` |
| Khớp đơn với từng HTX, giảm rau không có người mua | Có | `/dieu-phoi/dot/…` |
| Đề xuất kế hoạch gieo từ đơn hàng, HTX duyệt | Có | `/htx/gieo` |
| Chạy thử 4 tuần và đo kết quả | **Việc của người**. Trang số liệu đã sẵn | `/dieu-phoi/so-lieu` |

## Mục 5: bốn cách HTX chọn rau

| Cách | Trạng thái |
| --- | --- |
| Theo mùa | Có. Mỗi loại rau khai tháng trồng, trái mùa thì không đề xuất |
| Theo thị trường | Có. Tính từ gói tuần, đơn sỉ, đơn lẻ, cả phần khách đặt mà thiếu rau |
| Theo hợp đồng, rải vụ | Có. Đơn sỉ tính vào nhu cầu; đề xuất chia lệch tuần cho từng hộ |
| Luân canh | Có. Không trồng nối rau cùng họ, đất phải nghỉ đủ ngày. **Số ngày nghỉ là giả định** |

## Mục 7: mười bước

| Bước | Trạng thái | Ở đâu |
| --- | --- | --- |
| 1. Ghi lứa mới bằng giọng nói | Có. Máy điền nháp, người bấm lưu | `/nong-ho/noi` |
| 2. Dự báo ngày hái | Có đủ: đếm ngày, cộng nhiệt độ, nông dân sửa | `/nong-ho/lua/…` |
| 3. Số kg còn bán | Có | `/cho` |
| 4. Gợi ý món, báo khách | Có | `/cho/mon`, Mời mua |
| 5. Đặt giỏ, QR ngân hàng | Có. **Chưa chuyển khoản thật** | `/cho/don/…` |
| 6. Khóa đơn, khớp HTX, thiếu thì xin đổi, dư thì mời mua | Có | `/dieu-phoi/dot/…`, `/dieu-phoi/tiep-thi` |
| 7. Phiếu hái, mã QR | Có | `/htx/phieu` |
| 8. Quét QR, chấm điểm, đặt lại | Có. Đặt lại điền sẵn giỏ như đơn cũ | `/nhan/…`, `/cho/don/…` |
| 9. Lượng nên gieo, chạy cuối tuần | Có | Tự chạy sáng chủ nhật |
| 10. Duyệt kế hoạch gieo | Có | `/htx/gieo` |

**Bốn điều AI không được làm:** đều chặn bằng code và có kiểm thử. AI cũng không chọn nhà để mời; việc đó do luật chấm điểm.

## Mục 8: logic từng phần

| Mục | Trạng thái |
| --- | --- |
| Sổ tay 5 phần: Mùa vụ, Nhật ký, Thu chi, Bán hàng, Danh bạ | Có |
| Vụ mẫu cho bà con xem | Có, `/nong-ho/vu-mau` |
| Thu chi ra "giá thấp nhất nên bán" | Có, `/nong-ho/thu-chi`. Tính tiền đã chi chia số kg bán được |
| Danh bạ dùng để mời mua khi dư | Có. Trang Cứu rau có tin soạn sẵn để dán vào Zalo |
| Dự báo báo một khoảng ngày | Có |
| Hiệu chỉnh dự báo theo giống, nơi trồng | Có theo từng HTX, từng loại rau, `/htx/rau`. Chưa tách theo giống |
| Không hái trước khi hết cách ly | Có, chặn ở mọi đường |
| Khai một lần: mấy người, khẩu vị, món không ăn, mấy bữa | Có, `/cho/nha-minh` |
| Gợi ý 3–5 món, cộng ra số rau, sửa rồi đặt | Có |
| Đặt lẻ và gói tuần | Có. Thêm thực đơn cả tuần xếp theo khẩu vị và rau đang bán |
| Năm luật khớp đơn | Có, mỗi lần chia có ghi lý do |
| Công thức lượng cần gieo, ví dụ 60 kg ra 30 m² | Có, kiểm thử ra đúng 30 m² |

## Mục 9: rau dễ hỏng

| Thời điểm | Trạng thái |
| --- | --- |
| Trước 7 ngày: đẩy món lên đầu | Có, tự động |
| Trước 3 ngày: gửi tin cứu rau cho nhà hay ăn | Có. Mặc định máy soạn, người bấm gửi. Đổi sang tự gửi được |
| Trước 1 ngày: nhắc HTX mời quán ăn | Có. Máy nhắc, người gọi |
| Ngày hái: bán sỉ hoặc để thêm | Có, HTX ghi quyết định |
| "Số ngày để thêm" và "số giờ phải giao" do HTX khai | Có, `/htx/rau` |
| Rau mau hỏng giao trước | Có. Đứng đầu phiếu hái và danh sách giao |

## Mục 10: kết nối HTX

HTX mới gửi đăng ký ở `/hop-tac-xa/dang-ky`: vùng trồng, chứng nhận, rau đang trồng. Điều phối gọi hỏi rồi mới nhận. Chứng nhận do HTX tự khai, **web không xác minh giấy**.

## Mục 11: dữ liệu và công nghệ

| Mục | Trạng thái |
| --- | --- |
| Nhập sổ cũ của HTX | Có, tệp CSV hoặc dán từ Excel |
| Dự báo ngày hái bằng máy học từ sổ HTX | Có. Chưa thử với sổ thật |
| Thống nhất tên rau, đơn vị | Có. "Mùng tơi", "mong toi" vào cùng một loại; tạ, yến đổi ra kg |
| Bỏ lứa thiếu ngày gieo, ngày hái | Có, nói rõ bỏ dòng nào, vì sao |
| Giữ một phần để kiểm tra dự báo | Có. Tính trên lứa cũ, thử trên khoảng 30% lứa mới nhất |
| Kho 30–40 món | Có 34 món (giả định). Món chưa có ảnh riêng thì hiện ảnh loại rau, có ghi rõ |
| Ẩn danh | Tệp CSV dùng mã, không có tên khách. Bản sao lưu thì **có** tên và số điện thoại |
| Next.js | Có |
| Website giới thiệu có vườn 3D | Thêm theo yêu cầu, bản chốt không có. Xem `THIET_KE_GIAO_DIEN.md` |
| Python cho dự báo, chia đơn | **Khác bản chốt.** Viết bằng TypeScript, cùng ngôn ngữ với web. Lý do: chỉ chạy một chương trình, và chia đơn phải nằm chung một lần ghi dữ liệu với đơn hàng |
| Supabase | **Khác bản chốt.** Dùng PostgreSQL, loại mà Supabase dùng. Mặc định có sẵn trong web; muốn dùng Supabase thì khai địa chỉ. Chưa thử trên Supabase thật |
| n8n | **Khác bản chốt.** Web tự chạy việc theo giờ. Vẫn có mẫu ở `docs/n8n/`, chưa thử trên n8n thật |
| AI qua API | Có code. **Chưa gọi AI thật vì chưa có khóa** |

## Mục 13: đánh giá

Trang Số liệu có đủ 5 câu hỏi kèm mục tiêu đề xuất, thêm rau có người đặt trước ngày hái, số kg không bán được, tỷ lệ HTX chấm đề xuất gieo hợp lý, và phần đoán thử lại trên dữ liệu cũ.

Số trên trang hiện lấy từ dữ liệu giả định. **Đừng đưa vào báo cáo như kết quả thật.**

## Mục 12, 14, 15: việc còn lại của bạn

- [ ] Hỏi HTX Túy Loan, La Hường theo danh sách câu hỏi ở mục 15
- [ ] Khảo sát 30 gia đình về bữa ăn
- [ ] Xin sổ cũ của HTX rồi nhập ở `/htx/rau`
- [ ] Thay số giả định bằng số thật
- [ ] Kiểm tra tên "Chợ Luống" đã có ai dùng chưa
- [ ] Hỏi thầy về phạm vi, về việc dùng sổ tay của thầy, và về chỗ khác bản chốt ở mục 11
- [ ] Chạy thật 4 tuần

## Học gì từ AgriShop

Nguồn: báo cáo thực tập cơ sở "Sổ tay Nông dân số cho quản lý canh tác và tiêu thụ nông lâm sản" (AgriShop), Nhóm 10, Học viện Công nghệ Bưu chính Viễn thông, 2026. Chỉ lấy ý tưởng, không chép chữ hay mã.

| Ý tưởng | Lấy không | Đổi thế nào cho hợp |
| --- | --- | --- |
| Lấy thời tiết mỗi ngày | Có | Thêm 7 ngày tới, độ ẩm, gió, nhiệt và nước trong đất |
| Từ thời tiết ra lời nhắc | Có, một phần | Chỉ nhắc ra xem luống. Ngưỡng nằm ở `gia-dinh.ts`, ghi rõ giả định |
| Bảng tổng hợp cho nông dân | Có | Trang Hôm nay: việc cần làm, rau sắp hái, thu chi, thời tiết |
| Đánh giá, hỏi đáp có người bán trả lời | Có | Chấm điểm theo đơn đã nhận. HTX hoặc điều phối trả lời câu hỏi |
| Giỏ hàng cho khách chưa đăng nhập | Có | Giỏ giữ trên máy khách, đăng nhập thì gộp |
| Theo dõi từng bước của đơn | Có | Mỗi bước có ngày giờ, lấy từ nhật ký |
| Nhãn còn hàng, sắp hết | Có | Tính theo kg còn trên luống |
| Luật trước, AI sau | Có | Luật lọc trước, AI viết nháp, luật kiểm lại lần nữa |
| Ghi lại mọi thay đổi số lượng | Có | Thêm "vì sao"; cơ sở dữ liệu cấm sửa nhật ký |
| Hủy đơn trả lại số lượng, lưu giá lúc đặt | Có | Trả về số kg của lứa đang trồng |
| Tóm tắt định kỳ | Có | Mỗi sáng thứ hai, mỗi HTX nhận tóm tắt số của mình |
| Bán theo tồn kho đã có | Không | Rau ở đây bán khi còn trên luống |
| Hỏi AI tự do về kỹ thuật trồng | Không | `CLAUDE.md` đã loại; khó kiểm chứng câu trả lời |
| Luật "độ ẩm dưới 50% thì bón phân" | Không | Báo cáo không nêu nguồn |
| Trả tiền khi nhận hàng | Không | Rau hái theo đơn, khách bỏ đơn là mất rau |
| Mã giảm giá, bình luận nhiều tầng | Không | `CLAUDE.md` đã loại mã giảm giá; bình luận nhiều tầng không giúp bán rau |
