# Đưa Rau Ni lên mạng

Trên máy bạn, web đã chạy đủ. Đưa lên mạng để người khác vào được, để SePay báo tiền, và để điện thoại nhận thông báo (điện thoại chỉ cho khi địa chỉ là `https`).

Cách B đã chạy thử thật. **Cách A, C và các phần nối dịch vụ chưa chạy thật**, vì cần tài khoản của bạn. Tên nút trên các trang có thể khác chút ít.

Khóa và mật khẩu chỉ để trong `.env.local`, trong trang Cài đặt của web, hoặc phần cài đặt của nơi thuê máy. Không dán vào code, ảnh chụp hay GitHub.

## Chọn cách nào?

| Cách | Hợp khi | Dữ liệu ở đâu |
| --- | --- | --- |
| **A. Mở tạm từ máy bạn** | Trình bày, thử trên điện thoại vài giờ | Máy bạn |
| **B. Thuê máy chủ** (nên chọn khi chạy thật) | Chạy lâu dài | Máy chủ thuê |
| **C. Vercel + Supabase** | Không muốn trông máy chủ | Supabase |

## A. Mở tạm từ máy bạn

Dùng Cloudflare Tunnel: nó cho một địa chỉ `https` tạm, trỏ về máy bạn.

1. Cài `cloudflared` theo trang developers.cloudflare.com (tìm "cloudflared downloads").
2. Mở web bằng `CHAY_THAT.bat`.
3. Mở thêm một cửa sổ PowerShell, chạy:

   ```bash
   cloudflared tunnel --url http://localhost:3000
   ```

4. Nó in ra địa chỉ dạng `https://….trycloudflare.com`. Mở địa chỉ đó trên điện thoại.
5. Muốn mã QR trên giỏ và thông báo chạy đúng: tắt web, ghi địa chỉ đó vào `DIA_CHI_WEB` trong `.env.local`, mở lại.

Tắt cửa sổ là địa chỉ mất. Lần sau có địa chỉ khác.

## B. Thuê máy chủ

Cần:
- Một máy chủ Linux (Ubuntu), **2 GB bộ nhớ**, 1 nhân trở lên, có Docker. Dựng web tốn bộ nhớ, máy 1 GB dễ bị dừng giữa chừng.
- Một tên miền. Ở nơi mua tên miền, tạo bản ghi **A** trỏ về địa chỉ IP của máy chủ. Trỏ xong rồi mới làm bước 3.
- Máy chủ mở cổng 80 và 443.

Các lệnh dưới đây gõ trên máy chủ.

1. Tải code về:

   ```bash
   git clone -b claude/cool-rubin-0fhzyj https://github.com/puppydue/de-an.git rau-ni
   ```

   ```bash
   cd rau-ni
   ```

2. Tạo tệp `.env` có ba dòng, thay tên miền của bạn:

   ```
   COMPOSE_PROFILES=https
   TEN_MIEN=ten-mien-cua-ban
   DIA_CHI_WEB=https://ten-mien-cua-ban
   ```

3. Dựng và chạy:

   ```bash
   docker compose up -d --build
   ```

   Lệnh này chạy hai chương trình: web, và Caddy đứng trước để tự xin chứng chỉ `https`. Không cần cài Caddy riêng.

4. Lấy mã thiết lập, rồi mở `https://ten-mien-cua-ban` gõ vào:

   ```bash
   docker compose logs web
   ```

Cổng 3000 chỉ mở trong nội bộ máy chủ, người ngoài không vào thẳng được. Việc tự động tự chạy, máy chủ khởi động lại thì web tự lên.

### Cập nhật bản mới

```bash
git pull
```

```bash
docker compose up -d --build
```

Web dừng khoảng 6 giây. Dữ liệu nằm riêng trong ổ `du-lieu`, không mất. **Đừng** gõ `docker compose down -v`: chữ `-v` xóa luôn dữ liệu.

### Sao lưu và nạp lại

Web tự sao lưu mỗi ngày, giữ 14 bản. Các bản này nằm **cùng máy chủ**, nên mỗi tuần hãy lấy một bản về máy bạn: **Quản lý → Việc tự động, sao lưu → tải về**.

Nạp lại, hoặc chuyển sang máy chủ khác (`tep.json.gz` là tệp đã tải về):

```bash
docker compose stop web
```

```bash
docker compose run --rm -T web sh -c 'cat > /du-lieu/nap.json.gz && npm run khoi-phuc -- /du-lieu/nap.json.gz; rm -f /du-lieu/nap.json.gz' < tep.json.gz
```

```bash
docker compose up -d
```

Điều phối quên mật khẩu: cũng tắt web như trên, chạy lệnh này rồi bật lại:

```bash
docker compose run --rm web npm run cap-mat-khau -- 0905123456
```

### Đã thử tới đâu

Ngày 27/12/2026 đã chạy thật bằng Docker trên một máy Linux: dựng, mở bằng `https`, cập nhật bản mới, tắt ngang, sao lưu và nạp sang máy trắng. **Chưa thử** với tên miền thật và chứng chỉ thật. Kết quả thử nhiều người cùng lúc ở `docs/THU_TAI.md`.

## C. Vercel + Supabase

1. **Supabase**: tạo dự án **trống mới**, vùng Singapore. Bấm Connect, chép địa chỉ **Transaction pooler**. Tải chứng chỉ ở Database Settings → SSL.
   - Không cần chạy tệp SQL nào. Web tự tạo bảng lúc mở.
   - Không dùng phần đăng nhập của Supabase. Web có tài khoản riêng.
2. **Vercel**: đăng nhập bằng GitHub **puppydue**, Import repo `de-an`. Điền:

   | Biến | Giá trị |
   | --- | --- |
   | `DATA_MODE` | `that` |
   | `DATABASE_URL` | Địa chỉ vừa chép, đã thay mật khẩu |
   | `DATABASE_CA` | Nội dung chứng chỉ |
   | `DIA_CHI_WEB` | Địa chỉ web |
   | `KHOA_TU_DONG` | Chuỗi ngẫu nhiên, ít nhất 24 ký tự |

3. Chọn vùng chạy Singapore. Deploy. Mã thiết lập nằm trong Logs của Vercel.
4. **Việc tự động**: Vercel không cho chương trình chạy nền. Dùng một dịch vụ hẹn giờ (cron-job.org, n8n…) gọi mỗi 5 phút:
   - Địa chỉ: `https://dia-chi-web/api/tu-dong/tat-ca`, phương thức `POST`
   - Header: `Authorization` = `Bearer ` cộng khóa ở trên
5. **Sao lưu**: Vercel không giữ được tệp. Mỗi tuần vào Quản lý → Việc tự động, sao lưu → tải về máy.

Tạo chuỗi ngẫu nhiên:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Tệp `docs/n8n/rau-ni.json` là mẫu n8n cho cách này, không bắt buộc. Cách A và B không cần n8n.

## D. Nhận tiền

1. **Kết nối và máy → Kết nối**: chọn ngân hàng, gõ số tài khoản, tên chủ. Từ lúc đó đơn hiện mã QR thật.
2. **Tự chuyển 1.000đ cho chính mình** bằng mã đó trước khi cho khách dùng.
3. Muốn tiền vào tự xác nhận: tạo tài khoản ở sepay.vn, nối ngân hàng, tạo khóa ở **Cấu hình Công ty → API Access**, dán vào trang Kết nối. Máy tự hỏi SePay mỗi phút. Muốn nhanh hơn nữa thì thêm webhook; có cả hai cũng không bị tính tiền hai lần:
   - Địa chỉ: `https://dia-chi-web/api/ngan-hang/sepay`
   - Sự kiện: có tiền vào
   - Kiểu xác thực: API Key. Dán khóa hiện ở trang Kết nối.
   - Tài liệu của SePay: [tích hợp webhook](https://developer.sepay.vn/en/sepay-webhooks/tich-hop-webhook), [xác thực](https://developer.sepay.vn/en/sepay-webhooks/xac-thuc).
4. Không nối SePay thì điều phối bấm **Đã nhận tiền** ở từng đơn. Mọi thứ khác vẫn chạy.

**Tiền đi (trả HTX, hoàn khách) bằng payOS:**

1. Mở tài khoản ở [my.payos.vn](https://my.payos.vn), xác minh, tạo **kênh chuyển tiền** (chi hộ).
2. Nạp vào tài khoản chi hộ số tiền đủ trả một đợt. Máy chỉ chuyển được trong số này.
3. Nếu payOS hỏi địa chỉ IP thì đưa IP của máy chủ web.
4. **Kết nối và máy → payOS chi hộ**: dán Client ID, API Key, Checksum Key → **Hỏi số dư**.
5. Đặt mức nhỏ trước ở **Luật của chợ → Tiền về HTX** (ví dụ 50.000đ một lệnh). Thử một khoản thật. Đúng rồi mới nâng mức.

Chưa nối thì máy vẫn lập lệnh. Bạn tải bảng ở mục **Tiền**, chuyển theo lô rồi đánh dấu.

Ba khóa payOS là chìa khóa két. Đừng gửi cho ai, đừng đưa lên GitHub. Tài liệu: [API chi hộ của payOS](https://payos.vn/docs/api/).

## Giao hàng bằng Ahamove (không bắt buộc)

1. Điền phiếu xin nối ở [developers.ahamove.com](https://developers.ahamove.com/en/docs/introduction). Họ gửi **khóa thử** trước.
2. **Kết nối → Ahamove**: dán khóa, số điện thoại đã đăng ký, chọn **Bản thử** → Lưu → **Thử kết nối**. Máy chỉ hỏi giá, không tạo chuyến.
3. Gửi Ahamove địa chỉ `https://dia-chi-web/api/giao-hang/ahamove` và khóa nhận tin hiện ở trang đó. Đầu mục tên là `apikey`.
4. Chạy thử vài đơn với họ. Xong thì đổi sang khóa thật, chọn **Chạy thật**, nạp tiền vào ví Ahamove.
5. **Cài đặt → Giao hàng**: chọn Ahamove, hoặc chỉ gọi cho từng giỏ ở trang Giao hàng.

Gọi hỏng thì máy dừng và báo bạn, không tự gọi lại, để không tạo hai chuyến tính tiền hai lần.

**Giao Hàng Nhanh, GHTK, Viettel Post** chưa nối. Các hãng này hợp với hàng để được vài ngày, rau hái sáng cần giao trong ngày. Trang tài liệu của GHN cũng chặn máy đọc nên tôi chưa kiểm được cách nối.

## Gửi email

1. Bật xác minh hai bước cho tài khoản Google của chợ, rồi tạo **Mật khẩu ứng dụng**.
2. **Kết nối → Email**: điền tên người gửi, địa chỉ, email nhận trả lời, địa chỉ web `https://…`. Máy chủ `smtp.gmail.com`, cổng 465.
3. Bấm **Gửi thử** tới email của chính bạn. Xem cả mục Thư rác.
4. Gmail cá nhân giới hạn số thư mỗi ngày. Web đang đặt trần 300 thư mời mua một ngày, sửa ở trang Mời mua.

Nên lập một Gmail riêng cho chợ. Có tên miền riêng thì sau này dùng dịch vụ gửi thư chuyên nghiệp, chỉ cần đổi máy chủ thư.

## E. AI (không bắt buộc)

1. Tạo tài khoản ở platform.claude.com, nạp tiền, **đặt hạn mức chi**, tạo khóa.
2. Dán khóa ở **Kết nối → Trợ lý AI**, hoặc điền `ANTHROPIC_API_KEY`. Muốn rẻ thì đặt `AI_MODEL=claude-haiku-5-5`.
3. Mở **Quản lý → Trợ lý AI**, bấm thử một lần. Trang này cho biết AI có trả lời không và lỗi gì.
4. Chấm thử: `npm run bo-cham`, mở `docs/cham/` bằng Excel. Cột "Cách làm" ghi `ai` hay `luat`.

## Trước khi nhận khách thật

- [ ] Bản thật đang trống, không lẫn dữ liệu mẫu
- [ ] Đã thay số giả định bằng số của HTX
- [ ] Đã chuyển thử tiền thật, đơn đổi đúng trạng thái
- [ ] Đã sao lưu và **nạp lại thử** một lần trên máy khác
- [ ] Đọc lại trang Điều khoản, Quyền riêng tư, sửa cho đúng tên và cách liên hệ của bạn
- [ ] Hỏi người có chuyên môn về thủ tục đăng ký sàn thương mại điện tử và bảo vệ dữ liệu cá nhân
- [ ] Nhờ người khác thử phá: đăng nhập sai, xem đơn người khác

## Bảo mật

**Đã làm:** mật khẩu băm; khóa khi dò; phiên lưu dạng băm; phân quyền ở web và ở cơ sở dữ liệu; nhật ký không sửa được; khóa cho mọi địa chỉ tự động; kiểm tệp ảnh; chặn trang khác gọi hộ; giới hạn lượt AI.

**Còn lại:**

1. Bản **xem thử** không có mật khẩu, ai cũng vào được mọi vai. Không nhập dữ liệu thật vào đó.
2. Tệp sao lưu có số điện thoại, địa chỉ khách và **không khóa mật khẩu**. Giữ kín.
3. Ai có `DATABASE_URL`, hoặc vào được thư mục `.data`, là đọc được hết.
4. Ai có mã QR trên giỏ đều xem được tên nông hộ, loại rau, số kg. Hãy xin phép nông hộ trước.
5. Chưa có bước xác minh số điện thoại khi đăng ký, vì gửi SMS cần dịch vụ trả tiền. Người lạ có thể gõ số của người khác.
6. Chưa có xác thực hai lớp cho điều phối.
7. Chưa có người chuyên bảo mật kiểm tra.
