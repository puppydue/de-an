# Đặc tả nghiệp vụ Rau Ni

Mọi con số trong ví dụ là **giả định** để kiểm tra công thức, chưa phải số thật của HTX.

## 1. Người dùng

| Vai trò | Làm được gì |
| --- | --- |
| Nông hộ | Ghi lứa gieo, nhật ký, thu hoạch của mình |
| Quản lý HTX | Xem các lứa của HTX, sửa dự báo, ghi hàng đã hứa, nhận phiếu hái, duyệt kế hoạch gieo |
| Hộ gia đình | Xem rau sắp hái, chọn món, đặt trước, đặt gói tuần, đánh giá |
| Điều phối | Mở và khóa đợt đặt, xác nhận tiền, xem toàn bộ, xử lý thiếu và dư |

## 2. Kịch bản đầy đủ

| Bước | Ai | Việc | Loại |
| --- | --- | --- | --- |
| 1 | Nông hộ | Ghi lứa mới gieo, bấm chọn hoặc nói | AI điền nháp, người xác nhận |
| 2 | Hệ thống | Dự báo khoảng ngày hái, cập nhật mỗi sáng | Tự động |
| 3 | Hệ thống | Tính số kg còn bán được | Luật |
| 4 | Hệ thống | Gợi ý món từ rau sắp hái, gửi cho khách | AI và tự động |
| 5 | Hộ gia đình | Chọn món hoặc rau, sửa giỏ, đặt trước | Người |
| 6 | Hệ thống | Đến giờ thì khóa đơn, khớp HTX, báo thiếu hoặc dư | Tự động theo luật |
| 7 | HTX | Hái theo phiếu, gom về một điểm | Người |
| 8 | Hộ gia đình | Nhận rau, quét QR, đánh giá, đặt lại | Người |
| 9 | Hệ thống | Cuối tuần tính lượng nên gieo | Tự động |
| 10 | HTX | Sửa hoặc duyệt kế hoạch gieo, chia cho hộ | Người |

## 3. Sổ tay nông dân số

Năm mục, dựa theo khung sổ tay giảng viên hướng dẫn đã giới thiệu:

- **Mùa vụ:** loại rau, giống, luống, diện tích (m²), ngày gieo, sản lượng dự kiến.
- **Nhật ký:** bón phân, tưới, phun thuốc (tên thuốc, ngày phun, số ngày cách ly), ảnh, ghi chú tình trạng.
- **Thu chi:** khoản chi, khoản thu theo lứa.
- **Bán hàng:** hàng đã hứa cho khách sỉ; đơn từ sàn tự đổ về.
- **Danh bạ:** nơi bán vật tư, nơi mua rau.

Yêu cầu: ghi một việc thường gặp không quá 3 lần bấm. Chữ to, nút lớn.

## 4. Công thức và luật

### 4.1. Dự báo khoảng ngày hái

- **Mức 1 (bắt buộc):** ngày gieo + số ngày ngắn nhất và dài nhất của loại rau đó.
- **Mức 2:** mỗi ngày cộng `max(0, (Tmin + Tmax) / 2 − Tnền)`. Đủ ngưỡng của loại rau thì đến lúc hái. Ngưỡng và nhiệt nền là cấu hình, ghi "giả định" cho tới khi hiệu chỉnh bằng sổ của HTX.
- **Mức 3:** HTX sửa tay, có lý do. Số sửa tay được ưu tiên.
- Ngày hái sớm nhất = ngày muộn hơn giữa dự báo và ngày hết cách ly.
- Lưu lại mọi lần dự báo để sau này đo sai số với ngày hái thật.

Kiểm tra: gieo 01/03, rau cần 25–30 ngày → 26/03 đến 31/03. Nếu phun ngày 22/03 và cách ly 7 ngày → sớm nhất 29/03.

### 4.2. Số kg còn bán được

`còn bán = max(0, sản lượng dự kiến × (1 − dự phòng) − hàng đã hứa − đơn đã nhận)`

Kiểm tra: 40 kg, dự phòng 20%, đã hứa 15 kg, chưa có đơn → 17 kg.

### 4.3. Khớp đơn với HTX

Xét từng giỏ theo thứ tự đặt trước:

1. Chỉ xét lứa đúng loại, đúng khoảng ngày, đã hết cách ly, còn đủ kg.
2. Có HTX lo trọn giỏ thì chọn một HTX.
3. Nhiều HTX cùng lo được thì chọn nơi có tỷ lệ đã nhận (kg đã nhận ÷ kg mở bán) thấp nhất. Bằng nhau thì xếp theo mã HTX.
4. Không nơi nào lo trọn thì chia theo từng loại rau.
5. Vẫn thiếu thì ghi phần thiếu và đề xuất rau thay thế nấu được cùng món. Khách đồng ý mới đổi, không thì hoàn tiền phần thiếu.
6. Lưu lý do của mỗi lần phân bổ bằng một câu tiếng Việt.

Kiểm tra: Túy Loan còn 35 kg cải ngọt, La Hường còn 30 kg, có 12 giỏ, mỗi giỏ 5 kg → đủ 12 giỏ, không HTX nào vượt số kg của mình, tổng còn dư 5 kg.

### 4.4. Xử lý rau chưa có người đặt

| Trước ngày hái | Hệ thống làm |
| --- | --- |
| 7 ngày | Đưa món dùng rau đó lên đầu phần gợi ý |
| 3 ngày | Soạn tin "cứu rau" cho nhà hay ăn món đó |
| 1 ngày | Nhắc HTX gọi quán ăn, bếp ăn trong danh bạ |
| Ngày hái | Chỉ hái số đã đặt; phần còn lại HTX quyết định |

Khách chỉ nhận tin khi đã đồng ý nhận.

### 4.5. Kế hoạch gieo

Rau cần khoảng 25 ngày trở lên, nên **không** dựa vào đơn lẻ đang có.

`nhu cầu = gói tuần + đơn sỉ đã hứa + đơn lẻ trung bình 4 tuần gần nhất`

`cần gieo (kg) = max(0, nhu cầu − lứa đang trồng sẽ hái tuần đó) ÷ (1 − hao hụt)`

`diện tích (m²) = cần gieo ÷ năng suất`, làm tròn lên bội số của 5.

Kiểm tra: nhu cầu 20 + 30 + 10 = 60 kg, đang trồng 25 kg, hao hụt 20%, năng suất 1,5 kg/m² → 43,75 kg → 30 m².

Sau đó loại các luống:

- không hợp mùa (bảng tháng trồng của từng loại rau);
- vụ trước trồng rau cùng họ;
- chưa đủ số ngày nghỉ đất do HTX khai.

Các hộ được xếp gieo lệch nhau một tuần. Kết quả ở trạng thái "đề xuất", kèm lý do, chờ HTX duyệt.

## 5. Gợi ý món

- Đầu vào: số người, khẩu vị, món không ăn, số bữa trong tuần, rau sắp hái.
- Đầu ra: 3–5 món có trong kho món đã duyệt, kèm số gam rau theo số người.
- AI chỉ trả về mã món và một câu giới thiệu. Hệ thống tự tính lượng rau. Mã không có trong kho thì bỏ.
- Không có AI thì chọn theo luật: món dùng nhiều rau sắp hái nhất và không chứa thứ khách tránh.
- Thịt, cá, gia vị chỉ ghi để khách tự chuẩn bị, không bán.
- Khách khai món dị ứng thì loại bằng luật, không giao cho AI.

## 6. Đơn đặt trước

`Mới đặt → Đã trả tiền → Đã khóa → Đã khớp HTX → Đang hái → Đang giao → Đã giao`, có thêm `Đã hủy`.

- Giữ chỗ số kg ngay khi đặt. Hủy thì trả lại.
- Đơn lưu giá tại lúc đặt.
- Khách hủy miễn phí trước giờ khóa.
- Dự báo dời ra ngoài ngày giao đã hẹn thì báo khách: dời ngày, đổi rau hoặc hoàn tiền.
- Thanh toán bản đầu: hiện mã QR, điều phối xác nhận tay.

## 7. Bảng dữ liệu tối thiểu

users, cooperatives, farmers, plots, crops, crop_batches, farm_logs, finance_entries, contacts, forecasts, commitments, households, dishes, dish_ingredients, sale_rounds, preorders, preorder_items, weekly_plans, allocations, harvest_tickets, reviews, sowing_plans, weather_daily, audit_logs.

## 8. Dữ liệu mẫu

2 HTX (Túy Loan, La Hường), mỗi HTX 3 hộ tên giả; 4 loại rau: cải ngọt, rau muống, mồng tơi, rau dền; 12 lứa ở các giai đoạn khác nhau; 20 món; 25 gia đình tên giả; 4 tuần đơn cũ.

## 9. Không làm

Cảm biến, tưới tự động, ứng dụng điện thoại riêng, bán thịt cá gia vị, tối ưu đường giao, bán ngoài Đà Nẵng, mã giảm giá, chatbot hỏi đáp kỹ thuật trồng.

Ngày 26/12/2026 bạn yêu cầu thêm phần giao hàng: phí giao, người giao, nối hãng giao, theo dõi hành trình. Riêng tìm đường ngắn nhất thì vẫn không làm.

## 10. Số liệu cần xuất cho báo cáo

- Tỷ lệ kg đã có người đặt trước ngày hái.
- Kg giao đúng hẹn ÷ kg đã đặt.
- Tỷ lệ lứa hái trong khoảng đã báo; so ba cách: đếm ngày, theo nhiệt độ, nông dân đoán.
- So khớp nhiều HTX với từng HTX bán riêng trên cùng bộ đơn.
- Tỷ lệ gia đình đặt lại; tỷ lệ đơn có món được gợi ý.
