# Giải thích hệ thống

Viết để bạn tự trình bày trước hội đồng. Mỗi giai đoạn: làm gì, vì sao, nếu bị hỏi thì trả lời sao.

## Một câu tóm tắt

Rau dễ hỏng nên phải bán trước khi hái. Rau Ni cho gia đình đặt rau còn trên luống, gom đơn, chia cho nhiều HTX, hái đúng số đã đặt, rồi dùng đơn đó để gợi ý vụ sau gieo gì.

## Giai đoạn 1: Khung và dữ liệu

- Một trang web, bốn vai: gia đình, nông hộ, HTX, điều phối.
- Có hai bản: xem thử (dữ liệu giả, lưu trong một tệp) và chạy thật (PostgreSQL). Phần luật dùng chung, không viết hai lần.
- Công thức nằm riêng trong `src/domain/`, nên kiểm thử được từng công thức.

**Nếu hỏi "số liệu này ở đâu ra?"** Là số giả định, có ghi nhãn, gom trong một file để thay khi có sổ của HTX.

## Giai đoạn 2: Sổ tay và dự báo ngày hái

Ba cách cơ bản, cách sau được ưu tiên hơn cách trước (cách thứ tư, máy học từ sổ HTX, ở cuối tệp này; nó đứng trên nhiệt độ, dưới sửa tay):

1. **Đếm ngày**: ngày gieo + số ngày ngắn nhất, dài nhất. Gieo 01/03, cần 25–30 ngày → 26/03 đến 31/03.
2. **Theo nhiệt độ**: trời ấm rau lớn nhanh hơn. Mỗi ngày cộng thêm phần nhiệt trên mức nền. Cộng đủ ngưỡng thì tới lúc hái.
3. **HTX sửa tay**, phải ghi lý do.

Cách ly thuốc thắng tất cả. Phun 22/03, cách ly 7 ngày thì sớm nhất 29/03 mới hái, kể cả HTX sửa tay.

**Nếu hỏi "dự báo đúng bao nhiêu?"** Chưa biết với rau thật. Hệ thống lưu mọi lần dự báo để so với ngày hái thật. Trang Số liệu so ba cách: đếm ngày, theo nhiệt, nông dân đoán.

## Giai đoạn 3: Sàn đặt trước

`còn bán = sản lượng × (1 − dự phòng) − hàng đã hứa − đơn đã nhận`

Ví dụ: 40 kg, dự phòng 20%, đã hứa 15 kg → 40 × 0,8 − 15 = **17 kg**.

- Đặt là giữ chỗ ngay. Hủy thì trả lại.
- Hai người bấm cùng lúc: máy cho xếp hàng, xong người này mới tới người kia, nên không bán trùng một kg.
- Giá được chốt lúc đặt.

**Nếu hỏi "sao không bán hết 100%?"** Sâu bệnh, thời tiết làm hụt. Giữ lại 20% để không thất hứa.

## Giai đoạn 4: Khớp đơn (phần chính)

Trước giờ khóa, đơn chỉ giữ số kg chung của cả chợ. Tới giờ khóa mới chia cho HTX, xét từng giỏ theo thứ tự đặt:

1. HTX nào lo được cả giỏ thì giao cho một HTX, đỡ công gom.
2. Nhiều HTX cùng lo được: chọn nơi đang nhận ít nhất **so với số họ mở bán**. Vậy HTX nhỏ không bị HTX lớn lấn hết.
3. Không ai lo trọn: chia theo loại rau.
4. Vẫn thiếu: đề xuất rau khác nấu được cùng món. Khách đồng ý mới đổi, không thì hoàn tiền.

Mỗi lần chia đều có một câu lý do.

Ví dụ: Túy Loan 35 kg, La Hường 30 kg, 12 giỏ × 5 kg = 60 kg. Hệ thống lo đủ 12 giỏ, dư 5 kg. Riêng Túy Loan chỉ đủ 7 giỏ, La Hường 6 giỏ.

**Cứu rau**: 7 ngày trước đẩy món lên đầu; 3 ngày trước soạn tin; 1 ngày trước nhắc HTX gọi quán ăn; tới ngày hái chỉ hái số đã đặt.

**Nếu hỏi "AI chia đơn à?"** Không. Chia đơn là luật cố định, cùng đầu vào thì luôn ra cùng kết quả và giải thích được.

**Nếu hỏi "so với bán riêng có công bằng không?"** So trên cùng bộ đơn. Nhưng cách bán riêng dựa vào giả định: mỗi nhà chỉ mua một HTX, chia đều lần lượt. Đợt có quá ít đơn thì con số không nói lên gì. Nói rõ điều này khi trình bày.

## Giai đoạn 5: Kế hoạch gieo

Rau cần khoảng 25 ngày mới hái được, nên không nhìn đơn hôm nay mà nhìn nhu cầu đều đặn:

`nhu cầu = gói tuần + đơn sỉ đã hứa + đơn lẻ trung bình 4 tuần`

Ví dụ: 20 + 30 + 10 = 60 kg. Đang trồng 25 kg, còn thiếu 35 kg. Hao hụt 20% nên cần 35 ÷ 0,8 = 43,75 kg. Mỗi m² được 1,5 kg → 29,2 m², làm tròn lên bội số 5 = **30 m²**.

Rồi loại luống trái mùa, vụ trước cùng họ rau (dễ lây sâu bệnh), hoặc đất chưa nghỉ đủ. Luống bị loại vẫn hiện kèm lý do.

**Nếu hỏi "máy quyết định gieo?"** Không. Máy đề xuất, HTX sửa, duyệt hoặc từ chối. Duyệt rồi mới có lứa mới.

## Giai đoạn 6: AI

AI chỉ làm ba việc: chọn món, điền nháp từ câu nói, viết nháp lời mời mua.

| Việc | AI làm | Luật làm |
| --- | --- | --- |
| Gợi ý món | Xếp thứ tự, viết một câu giới thiệu | Loại món dị ứng **trước khi** đưa cho AI; tính số gam; bỏ món không có trong kho; bỏ câu nói rau chữa bệnh |
| Ghi bằng giọng nói | Điền nháp | Không tự lưu; thiếu tên thuốc hay số ngày cách ly thì để trống cho người điền |
| Lời mời mua | Viết nháp từ số liệu của đợt | Chọn nhà để mời; chặn số kg sai, giá sai, hứa giảm giá, nói chữa bệnh; người bấm mới gửi |

Không có khóa AI, hoặc AI lỗi, thì chạy theo luật. Màn hình ghi rõ đang dùng cách nào.

AI hỏng ba lần liền thì web ngừng gọi 5 phút, để khách không phải chờ. Trang Trợ lý AI ghi lại các lần lỗi.

Bộ chấm ở `docs/cham/`: 20 câu nói, 22 câu khó, 20 hộ. Tôi viết thêm 15 câu chưa từng dùng để sửa luật, luật hiểu đúng **12 trên 15**. Con số này gần thực tế hơn.

Hiện chạy bằng luật. Đáp án mong đợi và luật cùng một tay viết ra, nên kết quả đúng ở đây **không** phải bằng chứng máy hiểu người thật. Hãy thu thêm câu nói của nông dân.

## Giai đoạn 7: Tự động và chạy thật

- Web tự có đồng hồ bên trong, mỗi phút xem việc nào tới giờ: dự báo mỗi sáng, nhắc khách, khóa đơn, tính kế hoạch gieo, sao lưu. Chạy trùng hai lần cũng không sinh đơn hay tin trùng.
- Việc hỏng thì nửa giờ sau thử lại và báo điều phối. Web tắt qua giờ đó thì mở lên làm bù.
- Phân quyền hai lớp: web kiểm tra, và cơ sở dữ liệu tự chặn thêm một lần (gọi là RLS). HTX này không đọc được số của HTX kia.
- Mọi thay đổi số kg, trạng thái đều ghi: ai, lúc nào, vì sao. Nhật ký chỉ thêm được, không sửa được.

## Mời đúng người mua

Bài toán: còn 44 kg cải ngọt, nên nhắn cho ai? Nhắn hết thì phiền, khách tắt thông báo.

1. **Lọc**: chỉ nhà đã đồng ý. Nhà tránh món đó thì loại. Nhà đã đặt đợt này thì không nhắn.
2. **Chấm điểm**: từng mua loại rau đó, từng chọn món nấu với nó, khẩu vị hợp, có đặt rau gần đây. Điểm từng phần nằm trong `gia-dinh.ts` và là **giả định**.
3. **Giới hạn**: mỗi nhà nhiều nhất 1 tin một ngày, 3 tin một tuần, từ 8 tới 21 giờ.
4. **Viết**: AI hoặc câu mẫu viết nháp. Người sửa rồi bấm gửi.
5. **Đo**: bao nhiêu nhà mở, bao nhiêu nhà đặt trong 3 ngày.

Sáu loại tin tự động: gợi ý món, cứu rau, chào nhà mới, lâu chưa gặp, mời gói tuần, hỏi thăm sau khi nhận. Mỗi loại chọn được: tự gửi, soạn nháp, hoặc tắt.

**Nếu hỏi "vì sao không để AI chọn khách?"** Luật giải thích được: mỗi tin ghi rõ vì sao nhà đó nhận. AI thì khó giải thích và khó kiểm tra.

**Nếu hỏi "có phải thư rác không?"** Email mời mua chỉ gửi khi khách tự đánh dấu đồng ý và đã bấm xác nhận trong thư. Mỗi thư có nhãn [QC], có tên và địa chỉ người gửi, có ba cách từ chối. Bấm là ngừng ngay.

**Nếu hỏi "tin có làm khách mua thêm không?"** Chưa biết. "Đặt trong 3 ngày sau khi mở" chỉ cho thấy hai việc đi cùng nhau. Muốn chắc phải để một nhóm không nhận tin rồi so.

## Sổ cũ giúp dự báo đúng hơn

HTX nhập sổ cũ. Máy lấy các lứa cũ hơn để tính lại số ngày từ gieo tới hái, rồi thử trên các lứa mới hơn mà nó chưa nhìn. Số mới đúng nhiều hơn số đang dùng thì mới đề nghị đổi, và người bấm mới đổi.

**Nếu hỏi "sao không tính trên toàn bộ?"** Tính và thử trên cùng một dữ liệu thì lúc nào cũng thấy đúng, không chứng minh được gì.

## Phần vận hành thật

Làm thêm sau bảy giai đoạn, để web dùng được chứ không chỉ trình bày.

- **Tài khoản**: đăng nhập bằng số điện thoại. Mật khẩu được băm (biến thành chuỗi không đọc ngược lại được), nên chính người quản trị cũng không biết.
- **Tiền vào**: ngân hàng có tiền vào thì SePay báo cho web. Web tìm mã đơn trong nội dung chuyển khoản rồi tự xác nhận. Thiếu tiền thì chờ, dư thì ghi nợ khách, không rõ đơn thì để điều phối xem.
- **Tiền ra**: khách nhận rau 3 ngày thì máy lập lệnh và chuyển cho HTX qua payOS, trong mức đã đặt. Chưa nối payOS thì người tải bảng chuyển theo lô.
- **Trả HTX**: số kg thật đã giao × giá lúc khách đặt, trừ phí sàn. Phí mặc định là 0%.
- **Mất mạng ngoài đồng**: việc nông hộ ghi được giữ trong điện thoại, có mạng thì tự gửi. Mỗi lần ghi có mã riêng nên gửi hai lần vẫn chỉ thành một dòng.
- **Góp ý**: khách có 3 ngày để báo rau dập, thiếu, sai. Khoản nhỏ có ảnh thì máy hoàn ngay. Khoản lớn hơn thì HTX trả lời trong 24 giờ. Chưa thống nhất mới tới điều phối.
- **Sao lưu**: mỗi đêm một bản, giữ 14 bản. Đã thử nạp lại, dữ liệu giống hệt.
- **Quyền riêng tư**: khách tải được dữ liệu của mình và tự xóa tài khoản.

**Nếu hỏi "sao biết hai người không mua trùng một kg?"** Tính số kg và ghi đơn nằm trong một lần ghi có khóa. Kiểm thử cho 20 người đặt cùng lúc, tổng không vượt.

**Nếu hỏi "ngân hàng báo trùng thì sao?"** Mỗi giao dịch có mã. Cơ sở dữ liệu không cho ghi hai lần cùng một mã.

**Nếu hỏi "mất điện giữa chừng thì sao?"** Đã thử tắt ngang chương trình rồi mở lại: đơn đã ghi vẫn còn. Đơn đang ghi dở thì bỏ cả, không lưu nửa vời.

**Nếu hỏi "dữ liệu lưu ở đâu?"** PostgreSQL, loại cơ sở dữ liệu dùng phổ biến. Bản mặc định chạy ngay trong ứng dụng nên không phải cài. Khi lớn hơn thì trỏ sang máy chủ PostgreSQL riêng, không phải sửa code.

## Điểm yếu nên tự nói trước

- Số liệu hiện là giả định, chưa chứng minh được hiệu quả thật.
- Nguồn gốc rau dựa vào nông hộ tự ghi, chưa có bên thứ ba kiểm tra.
- Chưa có người dùng thật nào thử. Phần tiền mới thử bằng tin giả lập, chưa chuyển khoản thật.
- Đăng ký chưa xác minh số điện thoại bằng SMS.
- Muốn thu tiền khách thật thì còn thủ tục pháp lý của sàn thương mại điện tử, phần mềm không thay được.

## Website và ứng dụng khác nhau chỗ nào?

Cùng một hệ thống. Phần website (`/`, `/rau`, `/mon`, `/cach-hoat-dong`, `/hop-tac-xa`) ai cũng xem được. Phần ứng dụng cần vào vai: gia đình, nông hộ, HTX, điều phối. Trên điện thoại, mục lục nằm ở đáy màn hình; trên máy tính, nằm ở trên hoặc bên trái.

Trang công khai chỉ hiện tổng số kg còn bán của mỗi loại rau, lấy từ `src/services/site.ts`. Không hiện tên khách hay số riêng của từng HTX. Ảnh khai báo ở `src/config/anh.json`.

## Hướng dẫn nấu chạy thế nào?

Công thức nằm ở `src/data/recipes.ts`: mỗi món có thứ cần chuẩn bị (lượng cho **một** người) và các bước. Khi bạn đổi số người, hàm `amountFor` trong `src/domain/recipe.ts` nhân lên rồi làm tròn cho dễ đong. *Ví dụ:* cà chua ½ quả một người, 3 người thành 1½, làm tròn lên 2 quả.

Mỗi bước một màn hình chữ to, kèm ảnh thật: lúc rửa, cắt thì hiện ảnh rau; lúc nấu và dọn thì hiện ảnh món. Đồng hồ tính theo giờ kết thúc, nên lật sang bước khác vẫn đếm đúng.

Món điều phối mới thêm mà chưa có công thức riêng thì dùng cách nấu chung theo kiểu món (canh, xào, luộc, gỏi), và trang ghi rõ điều đó.

## Mảnh vườn ở trang chủ có phải làm màu?

Không. Cuộn xuống là đi hết một vụ rau, và mỗi cảnh là một luật của chợ: dây đỏ là cách ly thuốc, thẻ gỗ là đơn đặt trước, cây còn lại là phần chưa ai đặt nên chưa hái. Biển tre và độ dày của luống lấy từ số kg của đợt đang mở.

*Hỏi khó:* "Có làm web chậm không?" Trang chủ tải khoảng 700 KB ở bản xem thử. Cuộn qua khỏi vườn thì ngừng vẽ. Máy không vẽ được thì hiện ảnh chụp sẵn. Chưa đo trên điện thoại thật.

*Hỏi khó:* "Ý tưởng lấy ở đâu?" Học cách kể chuyện theo tay cuộn từ vài website nông nghiệp, ghi ở `THIET_KE_GIAO_DIEN.md`. Nội dung mảnh vườn là của riêng Rau Ni.

## Vườn ở trang chính của nông hộ có thật không?

Hình thì dựng bằng máy, nhưng số là thật trong sổ. Mỗi lứa một luống. Cây cao theo số ngày đã trồng. Luống còn cách ly thuốc thì có dây đỏ, giống nút hái đang khóa. HTX chỉ thấy vườn của HTX mình.

*Hỏi khó:* "Sao không ghi chữ cho nhanh?" Vẫn có chữ và số ngay bên dưới. Hình giúp nhìn một cái là biết luống nào sắp hái, luống nào chưa được đụng tới.

## Tên và logo Rau Ni nghĩa là gì?

"Ni" là tiếng Đà Nẵng, nghĩa là "này, đây". Logo là bó rau buộc sợi lạt: nhiều hộ, nhiều HTX tụ về một chợ. Sợi lạt là đơn đặt trước, buộc lại nghĩa là đã giữ phần.

## Trang Cách hoạt động có phải làm màu?

Không hẳn. Đoạn chia đơn gọi **đúng hàm chia đơn** của chợ: đổi số ký thì kết quả đổi theo. Đoạn cách ly dùng đúng luật khóa hái. Riêng ngày phun và số ngày cách ly là **giả định**.

## Bản tin nhà nông lấy tin ở đâu, có bịa không?

Không bịa. Mỗi phần ghi nguồn và giờ lấy. Thời tiết và đất từ Open-Meteo. Tin từ RSS của Báo Đà Nẵng (RSS là danh sách tin mà báo mở sẵn cho máy đọc). Giá do người trong chợ ghi, kèm nơi thấy và ngày thấy. Nguồn nào hỏng thì phần đó để trống.

*Hỏi khó:* "Sao không tự lấy giá từ mạng?" Tôi chưa tìm được bảng giá rau Đà Nẵng nào mở và cập nhật đều. Báo thỉnh thoảng có bài ghi giá, nên máy đọc giá theo kg trong bài, kèm ngày và đường dẫn. Phần còn lại người đi chợ ghi, hoặc dán cả bảng giá một lần. Giá bán lẻ và giá thu mua để riêng.

## Máy đọc ảnh giấy tờ thế nào?

Ba bước. Tesseract đổi ảnh thành từng dòng chữ. Mô hình tôi tự dạy đoán mỗi dòng là gì: tên HTX, địa chỉ, tên thuốc, cách ly… Rồi máy điền vào ô. Có khóa AI thì AI đọc trước. Kết quả luôn là **bản nháp**, người xem lại rồi mới gửi.

*Hỏi khó:* "Dạy bằng gì?" Bằng ảnh giấy tờ **tự vẽ**, làm nghiêng và mờ như ảnh chụp. Tôi không dùng giấy tờ thật vì có thông tin riêng của người ta. Vì vậy điểm trong báo cáo cao hơn ngoài đời, và tôi nói rõ điều đó.

*Hỏi khó:* "Đọc sai số ngày cách ly thì sao?" Máy chỉ lấy khi thấy chữ "cách ly" ngay cạnh con số. Nhiều số thì lấy số lớn nhất. Không thấy thì để trống, bắt người gõ tay.

## Giao hàng chạy thế nào?

Phiếu hái chốt xong là đơn tự đi giao. Máy lập cho mỗi đơn một chuyến, chia theo khu cho người giao. Người giao mở đường dẫn riêng, bấm từng bước. Khách mở đơn thấy xe trên bản đồ.

*Ví dụ:* Nhà ở Sơn Trà mua 74.000đ tiền rau. Phí khu này 18.000đ. Khách chuyển 92.000đ. Nếu tiền rau từ 200.000đ thì không mất phí.

*Hỏi khó:* "Vị trí xe có thật không?" Bản chạy thật lấy từ điện thoại người giao, khi họ bật. Bản xem thử cho xe chạy theo kịch bản và có ghi "giả định".

*Hỏi khó:* "Sao không tìm đường ngắn nhất?" Ngoài phạm vi đề án. Máy chỉ chia theo khu, người giao tự chọn nhà nào trước.

*Hỏi khó:* "Nối Ahamove chưa?" Đã viết xong theo tài liệu của họ và thử với một máy chủ giả. Chưa thử tài khoản thật vì phải xin khóa.

## SePay, webhook và "máy tự hỏi" khác nhau sao?

**Webhook** giống người đưa thư: có tiền thì SePay mang tin tới nhà. Nhà phải có địa chỉ thật ngoài đường. Web chạy trên máy mình chưa có địa chỉ, nên SePay từ chối.

**Máy tự hỏi** giống mình gọi ra bưu điện mỗi phút: "Có thư cho tôi không?". Không cần ai biết địa chỉ nhà mình. Web dùng cách này.

*Ví dụ:* Khách chuyển 74.000đ lúc 9:00:10. Đúng 9:01 máy hỏi, thấy khoản 74.000đ có mã đơn, đơn thành "Đã trả tiền".

*Hỏi khó:* "Dùng cả hai cách thì có bị tính tiền hai lần không?" Không. Mỗi khoản có mã tham chiếu của ngân hàng. Cùng mã, cùng số tiền, tới bằng hai đường thì chỉ ghi một lần.

## Chợ tự chạy thế nào, điều phối còn làm gì?

Điều phối giống người mở sạp: đặt giá, đặt luật, nhận HTX vào chợ, rồi bấm **Mở chợ**. Từ đó máy tự mở đợt, nhận tiền, khóa, chia đơn, cho đi giao, xử lý góp ý, trả tiền HTX.

*Ví dụ tiền:* Đợt giao thứ ba 05/01. HTX có 210.000đ tiền rau. Khách nhận rau xong, chợ giữ tiền 3 ngày để khách kịp góp ý. Có một khách được hoàn 20.000đ vì rau dập. Ngày 08/01 máy chuyển cho HTX 190.000đ.

*Ví dụ góp ý:* Khách báo nửa bó mồng tơi bị dập, 20.000đ, có ảnh. Dưới 50.000đ và chưa quá 2 lần trong 90 ngày nên máy hoàn ngay. Nếu không có ảnh thì HTX trả lời. HTX im lặng quá 24 giờ thì khách được hoàn.

*Hỏi khó:* "Máy tự chuyển tiền có nguy hiểm không?" Có bốn chốt. Mỗi khoản có một mã riêng nên không chuyển hai lần. Có mức tối đa một lệnh và một ngày. HTX vừa đổi số tài khoản thì chờ 24 giờ. Máy chỉ chuyển được số tiền đã nạp sẵn vào tài khoản chi hộ.

*Hỏi khó:* "Đã chuyển tiền thật chưa?" Chưa. Phần payOS viết theo tài liệu và thử với máy chủ giả. Bản xem thử chỉ giả lập.

*Hỏi khó:* "Sao không để khách trả thẳng cho HTX?" Một đơn có thể có rau của hai HTX, và tới giờ khóa mới biết HTX nào giao. Nên tiền phải qua một chỗ chung trước. Việc giữ tiền hộ có cần giấy phép gì không thì phải hỏi người am hiểu luật.

*Hỏi khó:* "Vậy phần nào vẫn phải có người?" Giá bán, kế hoạch gieo, nhận HTX mới, và tranh cãi chưa xong. Đây là chỗ cần trách nhiệm của người, không phải chỗ đếm được.

## Máy làm thay có phá luật "người quyết định" không?

Không. Máy chỉ làm việc đếm được: tới ngày thì mở phiếu, mọi hộ báo đủ kg thì chốt. Rau còn cách ly thì máy dừng hẳn. Có hộ báo hụt thì máy chờ HTX xem 60 phút, rồi mới chốt theo số đã báo và hoàn tiền phần hụt. Kế hoạch gieo vẫn phải có người duyệt. Mỗi lần máy làm đều ghi vào nhật ký.

## Thực đơn cả tuần xếp thế nào?

Khách trả lời ba câu: mấy người ăn, thích kiểu món gì, tránh thứ gì. Hàm `planWeek` trong `src/domain/menu.ts` làm ba việc:

1. **Loại** món chưa duyệt, món có thứ dị ứng, món nấu quá lâu, món cần loại rau chợ không còn đủ.
2. **Chấm điểm** món còn lại. Cộng điểm nếu đúng kiểu thích, hoặc rau đang cần người đặt. Trừ điểm nếu lặp loại rau.
3. **Cộng rau** của cả tuần, làm tròn lên 0,1 kg, ra giỏ hàng.

*Ví dụ:* 4 người, món cần 150 g rau mỗi người thì cần 600 g. Chợ còn 0,5 kg thì món đó không được chọn.

Máy xếp từ cuối tuần về đầu tuần, vì rau để được lâu phải dành cho mấy ngày cuối.

*Hỏi khó:* "AI làm gì ở đây?" AI chỉ cộng thêm điểm cho món đã duyệt mà nó thấy hợp. AI không đặt hàng, không thêm món mới, không gỡ được thứ dị ứng. Không có AI thì vẫn chạy.

*Hỏi khó:* "Rau để tủ lạnh được mấy ngày lấy ở đâu?" Đang là số giả định trong `src/config/gia-dinh.ts`.

## Mô hình tự huấn luyện là gì, có phải AI không?

Có, đây là **học máy**: máy tự rút ra cách phân loại từ câu ví dụ, không ai viết sẵn từng luật. Nhưng nó nhỏ, chỉ làm một việc là đoán loại việc trong câu nông hộ nói. Nó không trò chuyện, không viết văn.

Ví dụ dạy trẻ: cho xem nhiều câu kèm đáp án "câu này là tưới", "câu này là bón". Máy đoán, sai thì chỉnh, lặp lại 30 vòng.

*Hỏi khó:* "Sao không dùng ChatGPT?" Tốn tiền theo lượt và phải gửi câu nói ra ngoài. Mô hình này miễn phí, chạy ngay trong web.

*Hỏi khó:* "Đúng bao nhiêu phần trăm?" Nói 84,6% khi gặp cách nói chưa từng học, so với 54,4% nếu chỉ dùng luật. Nói thêm: đây là câu **tự soạn**, chưa phải câu nông dân thật.

*Hỏi khó:* "Máy đoán sai thì sao?" Người luôn xem bản nháp trước khi lưu, và bấm chọn lại được. Riêng phun thuốc thì mô hình không được đổi sang việc khác.

*Hỏi khó:* "Máy có tự học mỗi ngày không?" Không. Câu được gom lại, người đọc qua rồi mới chạy lệnh dạy. Để tự học thì một người nói bậy cũng làm hỏng máy.

## Máy học ngày hái thế nào?

Trời ấm rau lớn nhanh, trời lạnh rau lớn chậm. Nếu chỉ đếm ngày thì mùa đông đoán sớm quá, mùa hè đoán muộn quá.

Máy đọc sổ cũ của HTX, ghép với nhiệt độ những ngày đó, rồi tự tìm hai số: dưới bao nhiêu độ thì rau gần như không lớn, và cộng đủ bao nhiêu nhiệt thì hái được.

*Ví dụ:* nền 9 độ, hôm nay trung bình 25 độ thì được 16 độ-ngày. Cần 576 thì khoảng 36 ngày.

*Hỏi khó:* "Đúng bao nhiêu?" Chưa biết ngoài ruộng, vì chưa có sổ thật. Trên lứa giả định và nhiệt độ thật của Đà Nẵng, máy lệch trung bình khoảng 2 ngày, đếm ngày lệch khoảng 6 ngày.

*Hỏi khó:* "Lứa giả định thì chứng minh được gì?" Chỉ chứng minh cách học chạy đúng, và máy biết từ chối khi rau không lớn theo nhiệt. Muốn nói về ruộng thật thì phải có sổ thật.

*Hỏi khó:* "Máy đoán hái sớm mà thuốc chưa hết cách ly thì sao?" Vẫn không được hái. Ngày cách ly thắng mọi cách đoán.

*Hỏi khó:* "Sao không dùng mạng nơ-ron?" Một HTX chỉ có vài chục lứa mỗi loại rau. Mô hình lớn sẽ học vẹt. Mô hình này chỉ có hai số nên ít dữ liệu vẫn học được, và người ta đọc hiểu được.
