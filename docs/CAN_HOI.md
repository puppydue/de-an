# Chỗ cần bạn quyết định

Tôi đã chọn cách đơn giản nhất để làm tiếp. Đồng ý thì để nguyên, không thì sửa cột cuối thành yêu cầu.

## Cần hỏi HTX (số đang giả định)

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
| 20 | Hoàn tiền do góp ý, ai chịu? | Chợ chịu, không tự trừ vào tiền của HTX | Cần bạn và HTX thỏa thuận |
| 21 | Lượt gọi AI | 30 lượt một người một ngày | `gia-dinh.ts` |
| 22 | Số bản sao lưu | 14 bản gần nhất | `gia-dinh.ts` |
| 23 | Tự mở đợt hằng tuần | Có sẵn, đang tắt | Cài đặt |
| 24 | Báo tiền vào | Chỉ nối SePay | |
| 25 | Khách xóa tài khoản | Xóa tên, số điện thoại, địa chỉ. Giữ số kg, số tiền để sổ của HTX khớp | |
| 26 | Gõ tin quên mật khẩu | Điều phối gọi lại đúng số đã đăng ký rồi mới cấp mật khẩu tạm | |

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
