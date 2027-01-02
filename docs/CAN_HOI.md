# Chỗ cần bạn quyết định

Tôi đã chọn cách đơn giản nhất để làm tiếp. Đồng ý thì để nguyên, không thì sửa cột cuối thành yêu cầu.

## Cần hỏi HTX (số đang giả định)

Có sẵn hai phiếu in ra dùng: `docs/phieu/Phieu_hoi_hop_tac_xa.docx` và `docs/phieu/Phieu_dung_thu.docx`. Phiếu đã điền thì cất trong `docs/phieu/da-dien/`, thư mục này không lên GitHub.

Sửa ngay trên web: **Quản lý → Loại rau và giá** và **Quản lý → Hợp tác xã**. Tệp `src/config/gia-dinh.ts` chỉ là số ban đầu.

1. Số ngày từ gieo tới hái, năng suất kg/m², tháng trồng, giá của từng loại rau.
2. Nhiệt nền và ngưỡng nhiệt. Chưa có số thật thì cách "theo nhiệt độ" chỉ để minh họa.
3. Tỷ lệ dự phòng 20%, hao hụt 20%, số ngày nghỉ đất 7 ngày.
4. Cách ly thuốc: hệ thống tin số ngày nông hộ gõ theo bao bì, không tự tra.

## Cách tôi đã chọn

| # | Chỗ chưa rõ | Đã chọn |
| --- | --- | --- |
| 1 | Trước giờ khóa, đơn thuộc HTX nào? | Chưa thuộc ai, chỉ giữ số kg chung. Khóa mới chia |
| 2 | Một lứa hợp nhiều đợt | Chỉ bán ở đợt sớm nhất còn mở, để không bán trùng |
| 3 | Đơn chưa trả tiền khi khóa | Tự hủy, trả rau lại chợ |
| 4 | Khách không trả lời phần thiếu | Hoàn tiền phần đó khi bắt đầu giao |
| 5 | Giá rau thay | Lấy giá thấp hơn trong hai loại, hoàn phần chênh |
| 6 | Chia nhu cầu gói tuần cho HTX khi tính gieo | Chia đều cho các HTX |
| 7 | "Đơn lẻ trung bình" của một HTX | Số kg HTX đó được giao trong 4 tuần gần nhất |
| 8 | Hàng hứa cho vụ chưa gieo | Cho ghi không gắn với lứa nào, chỉ dùng để tính gieo |
| 9 | So với "từng HTX bán riêng" | Giả định mỗi nhà mua một HTX, chia lần lượt theo thứ tự đặt |
| 10 | Đo dự báo đúng hay sai | Lấy lần dự báo cuối cách ngày hái ít nhất 7 ngày. Nông dân đoán lệch tới 2 ngày vẫn tính đúng |
| 11 | Tin nào cần khách đồng ý? | Tin món và cứu rau cần. Tin về đơn của chính khách thì luôn gửi |
| 12 | Gửi tin qua đâu? | Trong ứng dụng và đẩy ra màn hình điện thoại. Zalo, SMS cần tài khoản trả tiền nên chưa làm |
| 13 | Nông hộ thấy gì của HTX mình? | Danh bạ, hàng đã hứa, dự báo. Không thấy sổ và thu chi của hộ khác |
| 14 | Ai được tự đăng ký? | Chỉ gia đình. Vai khác do điều phối tạo trong trang Quản lý. HTX tự cấp cho nông hộ của mình |
| 15 | Nút tua ngày, đặt lại | Chỉ có ở bản xem thử, để trình bày được cả vòng trong vài phút |

## Phần làm thêm ngoài đặc tả

Bạn yêu cầu web chạy như thật, nên tôi thêm các phần dưới đây và tự chọn con số. Số có chữ "Cài đặt" thì đổi ngay trên web.

| # | Phần | Đã chọn | Đổi ở đâu |
| --- | --- | --- | --- |
| 16 | Đăng nhập | Số điện thoại và mật khẩu, thay cho email của Supabase | |
| 17 | Giữ rau khi chưa trả tiền | Tối đa 30 kg một nhà | Cài đặt |
| 18 | Phí sàn khi trả tiền HTX | 0% | Cài đặt |
| 19 | Hạn báo vấn đề sau khi nhận | 3 ngày | `gia-dinh.ts` |
| 20 | Hoàn tiền do rau dập, thiếu, nhầm: ai chịu? | HTX có rau đó chịu, trừ vào tiền rau. Giao trễ thì chợ chịu | Luật của chợ. **Cần thỏa thuận với HTX** |
| 21 | Lượt gọi AI | 30 lượt một người một ngày | `gia-dinh.ts` |
| 22 | Số bản sao lưu | 14 bản gần nhất | `gia-dinh.ts` |
| 23 | Tự mở đợt hằng tuần | Tắt cho tới khi bấm **Mở chợ** | Tổng quan |
| 24 | Báo tiền vào | Chỉ nối SePay | |
| 25 | Khách xóa tài khoản | Xóa tên, số điện thoại, địa chỉ. Giữ số kg, số tiền để sổ của HTX khớp | |
| 26 | Gõ tin quên mật khẩu | Điều phối gọi lại đúng số đã đăng ký rồi mới cấp mật khẩu tạm | |

| 27 | Giới hạn tin mời mua | 1 tin một ngày, 3 tin một tuần, 8 tới 21 giờ | Trang Mời mua |
| 28 | Tin cứu rau, tin lâu chưa gặp | Máy tự gửi, vẫn theo giới hạn ở dòng 27 | Trang Mời mua |
| 29 | Điểm chọn nhà để mời | Tôi tự đặt, chưa có số liệu | `gia-dinh.ts` |
| 30 | Email mời mua | Khách phải đánh dấu riêng và bấm xác nhận trong thư | |
| 31 | Số ngày để thêm trên luống, số giờ phải giao | Giả định, chờ HTX khai | `/htx/rau` |
| 32 | Phần khách đặt mà thiếu rau | Cộng vào nhu cầu khi tính lượng gieo | |

### Chợ tự chạy (03/01/2027)

| # | Phần | Đã chọn (giả định) | Đổi ở đâu |
| --- | --- | --- | --- |
| 33 | Giữ tiền bao lâu rồi mới trả HTX | 3 ngày sau khi khách nhận rau | Luật của chợ |
| 34 | Mức máy được tự chuyển | 5 triệu một lệnh, 20 triệu một ngày | Luật của chợ |
| 35 | Khoản máy hoàn ngay khi có ảnh | Tới 50.000đ, 2 lần trong 90 ngày một nhà | Luật của chợ |
| 36 | HTX im lặng với góp ý | Quá 24 giờ thì hoàn cho khách | Luật của chợ |
| 37 | HTX đổi số tài khoản | Tiền chờ 24 giờ mới chuyển vào số mới | `gia-dinh.ts` |
| 38 | Hộ báo hụt mà HTX không xem | 60 phút sau máy chốt theo số đã báo | `gia-dinh.ts` |
| 39 | Giao hai lần không được | Giỏ về chợ, hoàn tiền rau, không hoàn phí giao | `gia-dinh.ts` |
| 41 | Giờ gửi thư, số tin không mở thì gửi thưa | Theo giờ khách hay bấm; 6 tin không mở thì 14 ngày một tin | `gia-dinh.ts` |
| 42 | Nhắc trước giờ khóa | Còn dưới 30 giờ | `gia-dinh.ts` |
| 43 | Tiền vào không giống đơn nào | Bỏ qua, không ghi, vì tài khoản có thể dùng việc riêng | Kết nối → SePay |
| 40 | HTX mới xin vào chợ | Vẫn do người duyệt, vì liên quan an toàn rau | |

**Hỏi người am hiểu luật trước khi nhận tiền thật:**

1. Chợ thu tiền của khách rồi trả HTX sau vài ngày. Việc giữ tiền hộ này có cần giấy phép hay hợp đồng ủy quyền nào không?
2. Chợ có phải đăng ký là sàn giao dịch thương mại điện tử không?
3. Trừ tiền hoàn vào tiền của HTX thì cần HTX ký đồng ý điều gì trước?

**Python, Supabase, n8n:** bản chốt đề tài ghi ba công cụ này, web làm cách khác. Xem lý do ở `docs/DOI_CHIEU_DE_TAI.md` mục 11 và **hỏi thầy trước khi viết báo cáo**.

**Luật về tin quảng cáo:** tôi làm theo Nghị định 91/2020/NĐ-CP, dựa trên bài tóm tắt tìm trên mạng, chưa đọc bản gốc: phải có đồng ý trước, có nhãn [QC], có thông tin người gửi và cách từ chối. Có tin về dự thảo thay thế nghị định này trong năm 2026, tôi chưa xác nhận được. Nhờ người am hiểu luật xem trước khi gửi cho khách thật.

**Cần bạn xem kỹ:** trang Điều khoản và Quyền riêng tư là bản nháp tôi viết, chưa có người am hiểu luật đọc.

## Dịch vụ AI

**Đã chọn: Claude của Anthropic.** Lý do: trả kết quả đúng khuôn dữ liệu, có thư viện chính thức cho TypeScript, đọc được tiếng Việt. Tôi **chưa** so chất lượng với dịch vụ khác bằng thử nghiệm.

- Mặc định `claude-opus-5-6`: 4 USD cho một triệu token vào, 20 USD cho một triệu token ra (token là mẩu chữ, khoảng vài ký tự). Dịch vụ này giữ dữ liệu 30 ngày.
- Rẻ hơn nhiều: đặt `AI_MODEL=claude-haiku-5-5` (0,10 và 0,50 USD). Nên chấm thử cả hai bằng bộ 20 câu rồi chọn.
- Giá ghi theo bảng tháng 12/2026, xem lại trước khi dùng.
- Gửi cho AI: khẩu vị, danh sách món đã lọc, câu nông hộ nói. Không gửi tên, địa chỉ, hay món dị ứng của khách.
- Đổi dịch vụ: viết một file như `src/ai/anthropic.ts`, sửa hàm `getAi` trong `src/ai/index.ts`.

## Giao diện và ảnh

- Website công khai (trang chủ, rau, món, cách hoạt động, hợp tác xã) được thêm theo yêu cầu của bạn, đặc tả gốc không có.
- Ảnh mồng tơi, cải ngọt và vài món mới gần giống. Bạn có chụp được ảnh thật ở HTX hay ở chợ không? Xem `docs/NGUON_ANH.md`.
- 34 công thức nấu ở `src/data/recipes.ts` là gợi ý, chưa ai nấu thử. Bạn nấu thử vài món rồi sửa lượng và số phút được không?
- Mảnh vườn ở trang chủ: vụ mẫu 28 ngày, phun ngày 12, cách ly 7 ngày là giả định. HTX có số thật thì sửa ở `src/domain/vuon.ts`.
- Lá rau muống trong vườn mượn hình lá mồng tơi đổi màu. Bạn chụp được một lá rau muống thật trên nền trắng không?
- Trang Hợp tác xã giải thích VietGAP, OCOP, hữu cơ bằng lời, không dùng logo chứng nhận: rau VietGAP chưa có logo chung, dấu OCOP chỉ nơi được cấp mới được in. HTX tự tải logo và ảnh giấy ở **Trang HTX, giấy tờ**. Bạn xin logo thật của HTX La Hường và Túy Loan kèm lời đồng ý được không?
- Món chưa có ảnh riêng đang hiện ảnh loại rau, có ghi rõ. Chụp được món nào thì điều phối tải lên ở **Quản lý → Kho món**.

## Bản tin, ảnh giấy tờ, máy làm thay

- **Nguồn tin:** đang lấy tiêu đề và tóm tắt ngắn từ RSS của Báo Đà Nẵng, có tên báo và đường dẫn. Tôi chưa thấy trang điều khoản riêng cho RSS. Trước khi chạy thật, hãy gửi thư hỏi báo có đồng ý không.
- **Giá ngoài chợ:** giá trong bản xem thử là giả định. Ai sẽ ghi giá mỗi ngày: HTX hay bạn?
- **Khoảng nhiệt mỗi loại rau ưa, điểm "Hợp gieo", ngưỡng ẩm và gió:** tôi tự đặt. Hỏi HTX hoặc cán bộ khuyến nông rồi sửa ở `gia-dinh.ts`.
- **Đất:** pH 5,5 tới 6,8 là số tham khảo chung, chưa có nguồn. Có phiếu phân tích đất của HTX thì thay vào.
- **Giấy tờ HTX phải nộp:** đang xin giấy đăng ký HTX, giấy chứng nhận (nếu có), ảnh vườn. Hỏi người am hiểu luật xem cần thêm giấy an toàn thực phẩm không.
- **Máy làm thay** mặc định tắt. HTX dùng quen rồi hãy bật.

## Thực đơn cả tuần, giá thật

- **Rau để tủ lạnh ngon mấy ngày:** đang giả định ở `gia-dinh.ts` (`fridgeDays`). Hỏi HTX rồi sửa. Số này quyết định món nào xếp vào cuối tuần.
- **Giá thật:** tôi chỉ thấy một bài Báo Đà Nẵng ngày 30/12/2024 ghi giá theo kg ở chợ đầu mối Hòa Cường. Chưa thấy bảng giá cập nhật đều, cũng chưa thấy giá thu mua ở Đà Nẵng. Bạn hỏi giúp Ban quản lý chợ Hòa Cường, Sở Công Thương hoặc HTX xem có bảng giá hằng ngày không.
- **Nông hộ tự thêm luống:** thêm xong dùng được ngay, HTX được báo. Có cần HTX duyệt trước không?

## Mô hình tự huấn luyện

- **Câu nông dân nói thật:** cần ít nhất 100 câu, từ nhiều người. Hỏi họ: "Hôm nay cô chú làm gì ngoài vườn?" rồi ghi nguyên lời.
- **Xin phép:** ô đồng ý trong web mặc định không tích. Khi ghi tay, bạn cũng nên hỏi xin phép.
- **"Phun phân bón lá"** đang được ghi là phun thuốc cho chắc, vì liên quan ngày cách ly. HTX có muốn tính là bón phân không?

- **Danh mục thuốc của Bộ** đang lấy theo Thông tư 75/2025 và 28/2026. Có tin Bộ đang soạn thông tư mới (dự thảo tháng 10/2026). Khi có bản mới thì nhờ cập nhật tệp `src/config/danh-muc-thuoc.json`.

## Máy học ngày hái

- **Sổ gieo hái thật:** xin HTX ít nhất 12 lứa cho mỗi loại rau, tốt nhất 40 lứa trải đủ mùa nóng và mùa lạnh. Chỉ cần loại rau, ngày gieo, ngày hái.
- **Ngày hái trong sổ là lúc rau đủ lớn hay lúc có người mua?** Nếu là lúc có người mua thì máy sẽ học lệch.
- **Rau hái nhiều lứa (rau muống, mồng tơi):** sổ ghi lần hái đầu hay lần nào? Máy cần lần đầu.

## Tên, giao hàng, máy đọc ảnh (26/12/2026)

- **Phí giao từng quận, mức miễn phí 200.000đ, hai khung giờ, điểm gom:** đều đang **giả định**. Sửa ở **Cài đặt → Giao hàng**.
- **Quận, huyện:** web đang chia theo tên khu vực cũ (Hải Châu, Hòa Vang…) để tính phí. Bạn muốn đổi theo phường mới thì cho tôi danh sách phường và mức phí.
- **Số phút xe tới:** tính theo đường chim bay nhân 1,4, xe chạy 20 km một giờ, mỗi nhà dừng 4 phút. Đều giả định.
- **Tiền phí giao thuộc về ai?** Đang tính cho chợ, không chia cho HTX.
- **Khách đổi ý lúc người giao tới:** đang để điều phối quyết hoàn tiền hay không. Nên có quy định rõ rồi ghi vào Điều khoản.
- **Ahamove có nhận giao trong ngày ở mọi khu của Đà Nẵng không, giá bao nhiêu?** Cần hỏi họ.
- **Ảnh chụp thật:** máy đọc ảnh mới học từ ảnh tự vẽ. Nếu bạn chụp được 30 nhãn thuốc và 10 giấy tờ thật (che số căn cước), tôi đo lại được đúng sai ngoài đời.
