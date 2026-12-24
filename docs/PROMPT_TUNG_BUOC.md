# Prompt cho Claude Code

Dán **prompt trọn bộ** để làm hết hệ thống trong một lần. Các prompt giai đoạn bên dưới mô tả từng phần, và dùng lại được khi muốn sửa hoặc làm lại một phần.

## Prompt trọn bộ

Chọn chế độ Auto hoặc Accept edits (không chọn Plan, vì Plan sẽ dừng chờ duyệt).

```
Đọc CLAUDE.md, docs/DAC_TA.md và docs/PROMPT_TUNG_BUOC.md. Hãy xây TRỌN BỘ hệ thống Chợ Luống, làm liên tục từ giai đoạn 1 đến giai đoạn 7, không dừng chờ tôi duyệt.

Cách làm:
- Làm đúng thứ tự. Mỗi giai đoạn phải đạt mục "Xong khi" rồi mới sang giai đoạn sau.
- Sau mỗi giai đoạn: chạy kiểm thử, kiểm tra kiểu dữ liệu, build, sửa hết lỗi, commit, đẩy lên nhánh, cập nhật docs/TIEN_DO.md và docs/GIAI_THICH.md.
- Chỗ chưa rõ: chọn cách đơn giản nhất đúng đặc tả, ghi vào docs/CAN_HOI.md, rồi làm tiếp.
- Phần cần tài khoản hoặc khóa của tôi (Supabase, AI, n8n, đưa lên mạng): viết đủ code, chạy thử bằng chế độ demo, và hướng dẫn tôi nối sau. Không giả vờ là đã chạy thật.
- Ở giai đoạn 6, tự chọn một dịch vụ AI, viết sao cho đổi được, và ghi lý do vào docs/CAN_HOI.md.
- Không thêm tính năng ngoài đặc tả. Không làm bảng trống hay nút bấm không chạy.

Ưu tiên: phần sàn đặt trước và khớp đơn (giai đoạn 3 và 4) phải tốt nhất.

Giao diện: tiếng Việt, ưu tiên điện thoại, chữ rõ, nút lớn cho nông dân, màu và phong cách riêng của một chợ rau, tránh kiểu trang quản trị mẫu.

Cuối cùng, tự đóng vai và chạy thử trên trình duyệt kịch bản đầy đủ 10 bước ở mục 2 của đặc tả: nông hộ ghi lứa, gia đình đặt, khóa đơn, khớp hai HTX, phiếu hái, giao, đề xuất gieo, duyệt. Sửa lỗi tìm được.

Khi xong, báo cho tôi: cách chạy trên máy tôi, phần nào đã chạy thử, phần nào chưa kiểm chứng, và 5 việc tôi cần làm tiếp.
```

## Khi phiên dừng giữa chừng

```
Đọc CLAUDE.md và docs/TIEN_DO.md. Kiểm tra code đang ở đâu, chạy kiểm thử, rồi làm tiếp phần còn lại theo prompt trọn bộ trong docs/PROMPT_TUNG_BUOC.md. Không làm lại phần đã đạt.
```

## Sau khi xong: nhờ kiểm tra lại (mở phiên mới)

```
Đọc CLAUDE.md và docs/DAC_TA.md. Đóng vai người kiểm tra khó tính, chưa sửa code.
Đối chiếu từng mục của đặc tả với code: mục nào đạt, thiếu, sai. Chạy thử các ví dụ có đáp số ở mục 4. Tìm nút không chạy, số bịa, chỗ bán vượt số kg, chỗ HTX này thấy số của HTX kia.
Xếp lỗi từ nặng đến nhẹ, rồi sửa các lỗi nặng.
```

---

## Giai đoạn 0: Kiểm tra nó hiểu đúng ý

```
Đọc CLAUDE.md và docs/DAC_TA.md. Chưa viết code.
1. Kể lại bài toán bằng lời của bạn trong 5 câu.
2. Nói rõ phần nào là chính, phần nào hỗ trợ.
3. Đi qua một ví dụ: một lứa cải ngọt từ lúc gieo đến lúc giao cho khách.
4. Liệt kê chỗ đặc tả còn mơ hồ hoặc mâu thuẫn, và hỏi tôi tối đa 5 câu quan trọng nhất.
```

## Giai đoạn 1: Khung dự án

```
Làm giai đoạn 1: khung dự án.
- Tạo dự án Next.js theo CLAUDE.md, giao diện ưu tiên điện thoại.
- Tạo bảng dữ liệu theo mục 7 và dữ liệu mẫu theo mục 8 của đặc tả.
- Chạy được ngay ở chế độ demo, không cần tài khoản nào.
- Trang đầu cho chọn vai trò để xem thử: nông hộ, HTX, gia đình, điều phối.
Xong khi: cài đặt và chạy được theo README, thấy đủ dữ liệu mẫu, kiểm thử đạt.
```

## Giai đoạn 2: Sổ tay và dự báo

```
Làm giai đoạn 2: mục 3 và mục 4.1 của đặc tả.
- Nông hộ ghi lứa mới và nhật ký, không quá 3 lần bấm cho việc thường gặp.
- Hiện khoảng ngày hái, tự dời khi còn trong thời gian cách ly thuốc.
- HTX sửa được dự báo, phải ghi lý do.
Xong khi: ví dụ kiểm tra ở mục 4.1 có kiểm thử và đạt.
```

## Giai đoạn 3: Sàn đặt trước

```
Làm giai đoạn 3: mục 4.2 và mục 6 của đặc tả.
- Gia đình xem "Rau sắp hái" và "Rau đang lớn", đặt trước, đặt gói tuần.
- Không bao giờ bán quá số kg còn lại, kể cả khi hai người đặt cùng lúc.
- Điều phối xác nhận tiền và khóa đợt đặt.
Xong khi: ví dụ mục 4.2 đạt, hủy đơn thì số kg được trả lại.
```

## Giai đoạn 4: Khớp đơn, phiếu hái, cứu rau

```
Làm giai đoạn 4: mục 4.3 và 4.4 của đặc tả. Đây là phần quan trọng nhất của đề án.
- Khóa đợt thì tự khớp đơn và tạo phiếu hái cho từng HTX.
- Mỗi lần phân bổ hiện lý do bằng một câu dễ hiểu.
- Thiếu thì đề xuất rau thay và chờ khách đồng ý. Dư thì vào danh sách cứu rau.
- Có trang so sánh: khớp nhiều HTX và từng HTX bán riêng, trên cùng bộ đơn.
Xong khi: ví dụ 12 giỏ ở mục 4.3 đạt, có thêm kiểm thử cho trường hợp thiếu, dư và chia giỏ.
```

**Tới đây đã đủ để cho thầy và HTX xem.**

## Giai đoạn 5: Kế hoạch gieo

```
Làm giai đoạn 5: mục 4.5 của đặc tả.
- Đề xuất gieo gì, bao nhiêu m², hộ nào, tuần nào, kèm lý do từng dòng.
- Hiện cả luống bị loại và vì sao: trái mùa, trùng họ, đất chưa nghỉ đủ.
- HTX sửa, duyệt hoặc từ chối. Duyệt xong thì tạo lứa mới trong sổ tay.
Xong khi: ví dụ mục 4.5 ra đúng 30 m².
```

## Giai đoạn 6: AI

```
Làm giai đoạn 6: mục 5 của đặc tả và ghi sổ bằng giọng nói.
- Gợi ý món từ rau sắp hái, tự ra giỏ rau.
- Nông hộ nói một câu, AI điền nháp, nông hộ bấm xác nhận mới lưu.
- Không có khóa API thì vẫn chạy bằng cách thay thế theo luật.
- Tạo bộ 20 câu nói mẫu và 20 hộ mẫu để tôi chấm đúng sai cho báo cáo.
Nếu làm riêng giai đoạn này: so sánh 2 dịch vụ AI về giá và cách dùng để tôi chọn.
```

## Giai đoạn 7: Tự động hóa và chạy thật

```
Làm giai đoạn 7:
- Các việc chạy tự động: dự báo mỗi sáng, nhắc khách, khóa đơn đúng giờ, tính kế hoạch gieo cuối tuần. Mỗi việc là một địa chỉ có khóa bảo vệ để n8n gọi theo lịch.
- Chuyển sang Supabase thật, đăng nhập, phân quyền theo vai trò, mỗi HTX chỉ thấy số của mình.
- Trang số liệu theo mục 10 và nút xuất CSV.
- Viết docs/DUA_LEN_MANG.md hướng dẫn tôi từng bước.
Kiểm tra bảo mật trước khi báo xong và liệt kê rủi ro còn lại.
```

## Mẫu khi có lỗi

```
Lỗi: [tôi đã làm gì] → [thấy gì] → [đáng lẽ phải thấy gì].
Thông báo lỗi: [dán nguyên văn].
Tìm nguyên nhân trước, giải thích cho tôi, rồi mới sửa. Thêm kiểm thử để lỗi không quay lại.
```

## Mẫu khi nó hiểu sai

```
Chưa đúng ý tôi. Tôi muốn: [...]. Ví dụ cụ thể: [...]. Không muốn: [...].
Kể lại yêu cầu bằng lời của bạn trước khi sửa. Nếu đặc tả gây hiểu nhầm thì đề xuất cách sửa docs/DAC_TA.md.
```
