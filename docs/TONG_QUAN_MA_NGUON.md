# Rau Ni — Tài liệu tổng thể mã nguồn

> **Dành cho người và cho AI.** Khi cần sửa lỗi hay thêm tính năng, gửi cho AI (Claude, ChatGPT, Gemini…):
> 1. **Toàn bộ tệp này**,
> 2. **Nguyên văn lỗi** (ảnh màn hình, dòng báo lỗi trong cửa sổ lệnh, hoặc mô tả "bấm X thì thấy Y"),
> 3. **Các tệp code** mà mục "Tra cứu nhanh: lỗi ở đâu" (phần 9) chỉ tới.
>
> Che số điện thoại, địa chỉ khách, khóa và mật khẩu trước khi gửi.
>
> Mẫu câu gửi AI:
> ```
> Đây là tài liệu dự án Rau Ni (đính kèm TONG_QUAN_MA_NGUON.md).
> Lỗi: <dán nguyên văn>. Lúc đó tôi đang: <vai nào, bấm nút gì, trang nào>.
> Theo tài liệu, lỗi này liên quan tệp <...>; nội dung tệp đó như sau: <dán tệp>.
> Hãy chỉ ra nguyên nhân và đưa đoạn code sửa, giữ nguyên quy ước của dự án (mục 10).
> ```

Phiên bản tài liệu: bản 5.1, ngày 26/12/2026. Mục lục mọi tài liệu: `docs/README.md`. Tài liệu khác trong `docs/`: `HUONG_DAN_SU_DUNG.md` (cách dùng từng vai), `CONG_NGHE_VA_PHUONG_PHAP.md` (công nghệ, công thức), `DAC_TA.md` (yêu cầu gốc), `DOI_CHIEU_DE_TAI.md` (từng mục của bản Chốt đề tài), `THIET_KE_GIAO_DIEN.md` (web học từ đâu, nét riêng), `GIAI_THICH.md` (giải thích để bảo vệ), `DUA_LEN_MANG.md` (đưa lên mạng), `CAN_HOI.md` (chỗ cần bạn quyết định), `TIEN_DO.md` (đã làm, chưa thử), `NGUON_ANH.md` (nguồn ảnh), `Y_TUONG_SAU.md`, `NHAT_KY_AI.md`.

Các thay đổi lớn: bản 1 (7 giai đoạn theo đặc tả, có bản xem thử) · làm lại giao diện (ảnh thật, thêm website công khai) · **bản 2** (chạy thật: tài khoản riêng, tiền vào tự xác nhận, trả tiền HTX, góp ý, màn hình quản lý, danh sách giao, ghi sổ khi mất mạng, thông báo đẩy, việc tự động, sao lưu; bỏ đăng nhập qua Supabase) · **bản 3** (mời đúng người mua, email, HTX đăng ký, sổ cũ, theo dõi AI, vụ mẫu, giá thấp nhất nên bán) · **bản 4** (làm lại mua sắm, bản tin nhà nông, bảng tổng hợp, máy đọc ảnh giấy tờ, máy làm thay, mô hình tự huấn luyện, máy học ngày hái) · **bản 5** (website mới với vườn 3D theo tay cuộn; trang làm việc và sổ tay làm lại bằng hình).

---

## Mục lục
1. Dự án làm gì
2. Kiến trúc và luồng dữ liệu
3. Cách chạy, cổng, biến môi trường, tệp cấu hình
4. Cây thư mục và vai trò từng tệp
5. Danh sách chức năng (chi tiết, kèm tệp liên quan)
6. Chi tiết từng tệp code
7. Danh sách trang, hành động và API
8. Cơ sở dữ liệu
9. Tra cứu nhanh: lỗi ở đâu, sửa tệp nào
10. Quy ước code và những điều không được phá
11. Kiểm thử

---

## 1. Dự án làm gì

**Rau Ni** là sàn đặt trước rau an toàn, nối các hợp tác xã (HTX) với gia đình ở **Đà Nẵng**. Đề án tốt nghiệp ngành Thương mại điện tử.

- **Gia đình** đặt rau còn đang trên luống, hoặc chọn món rồi máy tính ra số rau. Chuyển khoản bằng mã QR.
- **Nông hộ** ghi sổ bằng nút to hoặc giọng nói. Mất mạng vẫn ghi được.
- **HTX** xem dự báo ngày hái, nhận phiếu hái, duyệt kế hoạch gieo, xem tiền chợ trả.
- **Điều phối** mở đợt, theo dõi tiền, khóa đợt. Lúc khóa, máy chia đơn cho các HTX theo luật cố định và ghi lý do.
- **Người lạ** xem được website, và quét mã QR trên giỏ để biết rau từ luống nào.

Phần chính là sàn đặt trước. Đây không phải phần mềm quản lý trang trại.

Thuật ngữ:

| Từ | Nghĩa |
|---|---|
| Lứa (`crop_batches`) | Một lần gieo một loại rau trên một luống |
| Đợt (`sale_rounds`) | Một lần mở bán: có giờ khóa, ngày hái, ngày giao |
| Khóa đợt | Hết nhận đơn, hủy đơn chưa trả tiền, chia đơn cho HTX |
| Khớp đơn | Chia từng giỏ cho HTX. Kết quả nằm ở `allocations` |
| Còn bán | `sản lượng × (1 − dự phòng) − đã hứa − đơn đã nhận` |
| Dự phòng (`reserve_rate`) | Phần không đem bán, để bù khi rau hụt. Mặc định 20% |
| Hàng đã hứa (`commitments`) | Rau HTX đã nhận bán cho quán ăn, mối sỉ ngoài sàn |
| Cách ly | Số ngày phải chờ sau khi phun thuốc mới được hái |
| Việc chờ khách (`order_issues`) | Đơn bị thiếu rau: khách chọn đổi, dời, hoặc hoàn tiền |
| Phiếu hái (`harvest_tickets`) | Mỗi HTX một phiếu cho mỗi đợt |
| Cứu rau | Các bước xử lý rau sắp tới ngày hái mà chưa ai đặt |
| `demo` / `that` | Bản xem thử (dữ liệu giả) / bản chạy thật |

**Trạng thái đơn** (mã trong CSDL → chữ trên màn hình):

`placed` Mới đặt → `paid` Đã trả tiền → `locked` Đã khóa → `matched` Đã khớp HTX → `harvesting` Đang hái → `delivering` Đang giao → `delivered` Đã giao. Ngoài ra có `cancelled` Đã hủy.

---

## 2. Kiến trúc và luồng dữ liệu

```
 NGƯỜI DÙNG                          MÁY CHỦ (Next.js, cổng 3000)                     BÊN NGOÀI
 ┌───────────────────┐   HTTPS   ┌─────────────────────────────────────────┐
 │ Trình duyệt       │ ────────► │ src/app/      trang + hành động + API   │
 │  điện thoại,      │ ◄──────── │      │                                  │ ◄── SePay báo tiền vào
 │  máy tính         │           │ src/services/ việc nghiệp vụ, quyền,    │ ──► Máy chủ thông báo của trình duyệt
 │                   │           │      │        nhật ký                   │ ──► Open-Meteo, Báo Đà Nẵng
 │ sw.js: ghi sổ khi │           │ src/domain/   công thức thuần túy       │ ──► Claude API, máy chủ thư (không bắt buộc)
 │  mất mạng, nhận   │           │      │                                  │
 │  thông báo đẩy    │           │ src/data/     đọc, ghi dữ liệu          │
 └───────────────────┘           │      │                                  │
                                 │ scheduler: mỗi phút xem việc tới giờ    │
                                 └──────┼──────────────────────────────────┘
                                        ▼
        demo: .data/demo.json  │  that: PostgreSQL trong ứng dụng (.data/csdl)
                               │        hoặc PostgreSQL ở ngoài (DATABASE_URL)
```

Mọi thứ nằm trong **một chương trình**: web, API, cơ sở dữ liệu, việc tự động. Không phải bật nhiều cửa sổ.

**Luồng một giỏ rau:**
1. Nông hộ ghi lứa mới → `farm.ts::insertBatch`. Máy tính ngày hái (`forecast.ts`) và lưu vào `forecasts`.
2. Máy tự mở đợt theo lịch, sau khi điều phối bấm **Mở chợ** (`launch.ts`) → `rounds.ts::insertRound`. Gói tuần tự thành đơn.
3. Khách mở `/cho` → `market.ts::getMarket` → `supply.ts::loadSupply` cộng số kg còn bán của mọi lứa hợp ngày.
4. Khách bấm Đặt trước → `hanh-dong.ts::checkout` → `market.ts::insertOrder`. Số kg tính lại **trong cùng một lần ghi có khóa**, nên hai người bấm cùng lúc cũng không bán quá.
5. Khách quét mã VietQR (`vietqr.ts`). SePay gọi `/api/ngan-hang/sepay` → `payments.ts::receiveBank` → `rounds.ts::receiveMoney`. Đủ tiền thì đơn thành `paid`.
6. Tới giờ khóa, `scheduler.ts::tick` gọi `rounds.ts::lockAndMatch` → `matching.ts::matchOrders`. Sinh `allocations`, `harvest_tickets`; thiếu thì sinh `order_issues`.
7. Khách chọn cách xử lý phần thiếu → `issues.ts::resolveIssue`.
8. Đúng ngày, HTX bấm Bắt đầu hái, rồi Đã gom xong (ghi số kg thật) → `startHarvest`, `finishHarvest`. Hụt thì tự ghi tiền hoàn.
9. Đơn nào đủ rau thì máy cho đi giao → `deliverReady`, rồi `delivery.ts` lập chuyến, chia người giao.
10. Khách quét mã trên giỏ, bấm Tôi đã nhận rau → `receiveOrder`. Đánh giá, hoặc báo vấn đề (`complaints.ts`).
11. Khách nhận rau 3 ngày thì `transfers.ts::moneyJob` lập lệnh và chuyển tiền cho HTX qua payOS.
12. Đơn cũ trở thành nhu cầu của vụ sau → `planning.ts::proposeSowing`. HTX duyệt thì có lứa mới, quay lại bước 1.

**Ba lớp chặn quyền:** trang (`requireUser`) → hàm nghiệp vụ (`requireRole`, `requireOwn`) → cơ sở dữ liệu (RLS trong `supabase/migrations`, bản xem thử dùng `policy.ts` cùng luật).

---

## 3. Cách chạy, cổng, biến môi trường, tệp cấu hình

Chạy ở **thư mục gốc dự án**. Cần Node.js 20.12 trở lên.

| Việc | Lệnh | Windows bấm đúp |
|---|---|---|
| Chạy bản thật | `npm run chay-that` | `CHAY_THAT.bat` |
| Chạy bản xem thử | `npm run xem-thu` | `XEM_THU.bat` |
| Chạy lúc đang sửa code | `npm run dev` (theo `DATA_MODE` trong `.env.local`, mặc định `demo`) | |
| Kiểm tra kiểu, kiểm thử, đóng gói | `npm run kiem-tra` | |
| Chỉ kiểm thử | `npm test` | |
| Sao lưu ngay | `npm run sao-luu` | |
| Nạp lại bản sao lưu | `npm run khoi-phuc -- .data/sao-luu/<tệp>` | |
| Điều phối quên mật khẩu | `npm run cap-mat-khau -- 0905123456` | |
| Gọi thử một việc tự động | `npm run kich-hoat-viec -- khoa-don` | |
| Tạo lại bảng chấm AI | `npm run bo-cham` | |
| Chạy trên máy chủ có Docker | `docker compose up -d --build` | |

Cổng mặc định **3000**. Đổi bằng biến `PORT`. Với dữ liệu trong máy, phải **tắt web trước** khi chạy `sao-luu`, `khoi-phuc`, `cap-mat-khau`.

**Lần đầu chạy bản thật:** cửa sổ lệnh in **mã thiết lập 6 số**. Mở web, gõ mã đó để tạo điều phối viên đầu tiên. Không có tài khoản hay mật khẩu mặc định.

**Biến môi trường** (tệp `.env.local`, mẫu ở `.env.example`). Mọi biến đều có thể bỏ trống:

| Biến | Dùng ở | Ý nghĩa |
|---|---|---|
| `DATA_MODE` | `src/data/index.ts` | `demo` hoặc `that`. Mặc định `demo` |
| `DIA_CHI_WEB` | `src/ui/qr.tsx`, `session.ts`, `notices.ts` | Địa chỉ web, in trong mã QR. Có `https://` thì cookie chỉ đi qua đường mã hóa |
| `THU_MUC_DU_LIEU` | `src/data/open.ts` | Thư mục dữ liệu và sao lưu. Mặc định `.data` |
| `DATABASE_URL` | `src/data/open.ts` | PostgreSQL ở ngoài. Trống thì dùng bản trong ứng dụng |
| `DATABASE_CA` | `src/data/postgres.ts` | Chứng chỉ, cần với Supabase |
| `ANTHROPIC_API_KEY`, `AI_MODEL` | `src/ai/` | Trống thì chạy theo luật |
| `AI_CHO_GIAY` | `src/ai/anthropic.ts` | Chờ AI tối đa bao nhiêu giây, mặc định 15 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | `src/services/email.ts` | Máy chủ thư. Nên khai trong trang Kết nối; khai ở đây thì thắng |
| `KHOA_TU_DONG` | `src/app/api/tu-dong/` | Khóa để nơi khác gọi việc tự động, ít nhất 24 ký tự |
| `TAT_MANG` | `weather.ts`, `bulletin.ts` | `1` để không lấy thời tiết, tin báo. Dùng khi kiểm thử |
| `TU_CHAY` | `src/khoi-dong.ts` | `tat` để web không tự chạy việc theo giờ |
| `AHAMOVE_API_KEY`, `AHAMOVE_SO_DIEN_THOAI`, `AHAMOVE_MOI_TRUONG` | `src/services/ahamove.ts` | Nối Ahamove. Nên khai trong trang Kết nối |
| `NGAN_HANG_BIN`, `NGAN_HANG_SO_TK`, `NGAN_HANG_TEN_TK` | `src/services/settings.ts` | Dự phòng. Nên khai trong trang Kết nối |
| `PORT` | lệnh chạy | Cổng |
| `TEST_DATABASE_URL` | `tests/chung.ts` | Chỉ dùng khi kiểm thử trên PostgreSQL ở ngoài |

**Khóa và tài khoản** điền ở trang Kết nối. **Cấu hình khác** (Cài đặt): phí giao, lịch tự mở đợt, số kg tối đa khi chưa trả tiền, phí sàn, số điện thoại, khung giờ giao, máy chủ thư. Cách gửi tin mời mua đổi ở trang Mời mua. Lưu ở bảng `settings`.

**Con số giả định:** `src/config/gia-dinh.ts`. Số của từng loại rau, từng HTX sửa trong trang Quản lý; tệp này chỉ là số ban đầu.

**Thứ nằm trong `.data/`** (không bao giờ đưa lên GitHub): `demo.json` (bản xem thử), `csdl/` (dữ liệu thật), `sao-luu/` (14 bản gần nhất), `csdl.dang-mo` (dấu báo web đang chạy).

---

## 4. Cây thư mục và vai trò từng tệp

```
de-an/
├── CLAUDE.md                     luật nghiệp vụ và cách làm việc cho AI
├── README.md                     cách mở web, bắt đầu từ đây
├── CHAY_THAT.bat, XEM_THU.bat    bấm đúp trên Windows để mở web
├── package.json                  thư viện và các lệnh npm run …
├── next.config.ts                cấu hình Next.js, luật bảo mật của trình duyệt (CSP, HSTS)
├── vitest.config.mts, tsconfig.json, postcss.config.mjs
├── Dockerfile, compose.yaml, .dockerignore      chạy trên máy chủ thuê
├── .env.example                  mẫu biến môi trường
├── .github/workflows/kiem-tra.yml  GitHub tự kiểm tra mỗi lần đẩy code
├── src/
│   ├── instrumentation.ts        Next.js gọi lúc máy chủ khởi động → khoi-dong.ts
│   ├── khoi-dong.ts              in mã thiết lập, bật việc tự động, đóng dữ liệu gọn khi tắt
│   ├── app/                      TRANG, HÀNH ĐỘNG, API (mục 7)
│   │   ├── page.tsx, rau/, mon/, cach-hoat-dong/, hop-tac-xa/    website công khai
│   │   ├── dieu-khoan/, quyen-rieng-tu/, nguon-anh/              trang giấy tờ
│   │   ├── thiet-lap/, dang-nhap/, dang-ky/, quen-mat-khau/, doi-mat-khau/
│   │   ├── tai-khoan/, thong-bao/        trang chung của mọi vai
│   │   ├── e/, bo-nhan/, xac-nhan-email/  đường dẫn trong email
│   │   ├── nhan/[token]/         trang mở ra khi quét mã QR trên giỏ
│   │   ├── cho/                  GIA ĐÌNH: chợ, chọn món, đơn, gói tuần, nhà mình
│   │   ├── nong-ho/              NÔNG HỘ: mùa vụ, gieo, nói, nhật ký, thu chi, bán hàng, danh bạ
│   │   ├── htx/                  HTX: tổng quan, lứa, phiếu hái, gieo, đã hứa, cứu rau, rau và sổ cũ, tiền
│   │   ├── dieu-phoi/            ĐIỀU PHỐI: đợt, giao, tem, tiền, mời mua, góp ý, số liệu, quản lý
│   │   ├── api/                  9 đường API
│   │   ├── hanh-dong.ts          ★ mọi nút bấm trên web đều đi qua đây
│   │   ├── globals.css           màu, chữ, khung chung
│   │   ├── viec.css              kiểu dáng trang làm việc của bốn vai: cột mục lục, đầu trang, sổ tay, phiếu
│   │   ├── dien-thoai.css        cách bày riêng cho điện thoại, iPad: vuốt ngang, thanh dưới, hai cột
│   │   ├── vuon.css              kiểu dáng riêng của website: vườn, luống, dải món, chuyển trang
│   │   ├── layout.tsx            khung HTML, tên web, nạp sw.js
│   │   ├── error.tsx, not-found.tsx, manifest.ts, icon.svg, apple-icon.png
│   ├── services/                 ★ VIỆC NGHIỆP VỤ: quyền, ghi dữ liệu, nhật ký (mục 6.2)
│   ├── domain/                   ★ CÔNG THỨC thuần túy, có kiểm thử (mục 6.1)
│   ├── data/                     ĐỌC, GHI DỮ LIỆU (mục 6.3)
│   ├── ai/                       GỌI AI, có luật thay khi AI hỏng (mục 6.4)
│   ├── config/                   gia-dinh.ts (số giả định), anh.json + anh.ts (nguồn ảnh)
│   └── ui/                       THÀNH PHẦN GIAO DIỆN dùng lại (mục 6.5)
├── public/
│   ├── anh/                      ảnh rau, món (ảnh chụp thật, có nguồn và giấy phép)
│   ├── anh-app/                  ảnh màn hình thật trong khung điện thoại
│   ├── vuon/                     lá, đất, sáu ảnh chụp sẵn của vườn 3D
│   ├── sw.js                     chạy nền trong trình duyệt: mất mạng, thông báo đẩy
│   ├── mat-mang.html             trang hiện khi mất mạng
│   └── icon-192.png, icon-512.png
├── supabase/migrations/          tệp SQL tạo bảng và phân quyền, chạy tự động theo thứ tự
├── scripts/                      lệnh chạy tay (mục 6.6)
├── tests/                        kiểm thử (mục 11)
├── docs/                         tài liệu; cham/ (bảng chấm AI), n8n/ (luồng n8n, không bắt buộc)
└── .data/                        DỮ LIỆU THẬT VÀ SAO LƯU, chỉ có trên máy bạn, không lên GitHub
```

---

## 5. Danh sách chức năng (chi tiết, kèm tệp liên quan)

Mỗi chức năng ghi: **làm gì → quy tắc → tệp code → trang, hành động → bảng CSDL → test**. Tên hàm hành động đều ở `src/app/hanh-dong.ts`.

### 5.1 Tài khoản, đăng nhập, phân quyền
- **Làm gì:** đăng nhập bằng số điện thoại và mật khẩu. Gia đình tự đăng ký. Vai khác do người quản lý tạo.
- **Quy tắc:**
  - Mật khẩu ít nhất 8 ký tự, chặn các câu quá dễ. Lưu dạng băm `scrypt`, không ai đọc lại được.
  - Sai 5 lần thì khóa 15 phút. Đếm thêm theo địa chỉ mạng.
  - Phiên dài 30 ngày, dùng thường xuyên thì tự gia hạn. Cookie `phien`; bảng `sessions` chỉ lưu mã băm của vé.
  - Mật khẩu tạm chỉ hiện một lần, lần vào đầu phải đổi.
  - Điều phối cấp cho mọi người. Quản lý HTX chỉ cấp cho nông hộ của mình.
  - Khóa tài khoản thì mọi máy bị đẩy ra ngay.
- **Tệp:** `src/services/accounts.ts`, `src/services/session.ts`, `src/services/people.ts::cleanPhone`.
- **Trang:** `/dang-nhap`, `/dang-ky`, `/quen-mat-khau`, `/doi-mat-khau`, `/tai-khoan`, `/dieu-phoi/quan-ly/nguoi-dung`.
- **Hành động:** `signIn`, `signUp`, `askPassword`, `changePassword`, `signOutOthers`, `createStaff`, `issuePassword`, `setUserActive`, `leave`.
- **CSDL:** `users`, `accounts`, `sessions`. **Test:** `tests/tai-khoan.test.ts`.

### 5.2 Thiết lập lần đầu
- **Làm gì:** web trống thì mọi trang đưa về `/thiet-lap`. Gõ mã 6 số trong cửa sổ lệnh để tạo điều phối viên.
- **Quy tắc:** chỉ làm được một lần. Luôn nạp 4 loại rau và 34 món mẫu. Dữ liệu người mẫu chỉ nạp khi đánh dấu.
- **Tệp:** `accounts.ts::needsSetup`, `setup`; `settings.ts::getSecrets`; `src/khoi-dong.ts`.
- **Test:** `tai-khoan.test.ts`, nhóm "lần đầu chạy".

### 5.3 Sổ tay nông hộ
- **Làm gì:** ghi lứa mới bằng 3 lần chạm. Ghi tưới, bón, phun, thu hoạch, ghi chú kèm ảnh. Ghi thu chi, danh bạ.
- **Quy tắc:** phun thuốc phải có tên thuốc và số ngày cách ly. Ghi thu hoạch trước ngày hết cách ly thì bị chặn. Tổng diện tích các lứa không vượt diện tích luống.
- **Tệp:** `src/services/farm.ts`, `src/ui/quick-log.tsx`, `src/ui/sow-form.tsx`.
- **Trang:** `/nong-ho` và các trang con. **Hành động:** `createBatch`, `addLog`, `endBatch`, `addFinance`, `addContact`.
- **CSDL:** `crop_batches`, `farm_logs`, `finance_entries`, `contacts`. **Test:** `nghiep-vu.test.ts` "sổ tay…".

### 5.4 Ghi sổ khi mất mạng
- **Làm gì:** mất mạng vẫn mở được trang Mùa vụ và bấm Lưu. Có mạng thì tự gửi.
- **Quy tắc:** mỗi lần ghi có mã riêng (`client_key`), nên gửi lại không bị trùng. Việc bị từ chối vẫn hiện ra để nông hộ biết. Chỉ cất trang của nông hộ, không cất trang của khách.
- **Tệp:** `src/ui/outbox.tsx`, `public/sw.js`, `src/app/api/nhat-ky/route.ts`, `farm.ts::addLog`.
- **Lưu ý:** cần `https` hoặc `localhost`, vì trình duyệt chỉ cho chạy nền ở đó.
- **Test:** `van-hanh.test.ts` "ghi sổ lúc mất mạng…", `trinh-duyet/that.cjs`.

### 5.5 Ghi bằng giọng nói
- **Làm gì:** nông hộ nói hoặc gõ một câu, máy điền nháp. Nông hộ xem lại rồi mới lưu.
- **Quy tắc:** AI không tự lưu. Thiếu tên thuốc hay số ngày cách ly thì để trống, không đoán.
- **Tệp:** `src/ui/voice.tsx`, `src/ai/index.ts::draftFromVoice`, `src/domain/voice.ts`. **Hành động:** `draftVoice`. **Test:** `ai.test.ts`.

### 5.6 Dự báo ngày hái
- **Ba cách cơ bản** (thêm máy học ở 5.42), cách sau thắng cách trước: đếm ngày (`forecastByDays`) → theo nhiệt độ (`forecastByHeat`) → HTX sửa tay kèm lý do. Cách ly thuốc **thắng tất cả** (`resolveForecast`).
- **Tệp:** `src/domain/forecast.ts`, `farm.ts::reforecast`, `editForecast`, `forecastAll`; nhiệt độ ở `src/services/weather.ts`.
- **CSDL:** `forecasts`, `weather_daily`. **Test:** `cong-thuc.test.ts` "mục 4.1".

### 5.7 Chợ và số kg còn bán
- **Quy tắc:** một lứa chỉ bán ở **một** đợt: đợt sớm nhất còn mở và hợp ngày hái. Số kg làm tròn xuống.
- **Tệp:** `src/domain/sellable.ts`, `src/services/supply.ts::loadSupply`, `market.ts::getMarket`, `src/ui/gio.tsx`.
- **Trang:** `/cho`. Trang công khai `/rau` lấy từ `src/services/site.ts`. **Test:** `cong-thuc.test.ts` "mục 4.2".

### 5.8 Đặt, hủy đơn, gói tuần
- **Quy tắc:** phải có địa chỉ và số điện thoại. Mỗi nhà giữ tối đa 30 kg khi chưa trả tiền. Giá và địa chỉ chụp lại lúc đặt. Hủy miễn phí trước giờ khóa. Gói tuần tự thành đơn khi mở đợt.
- **Tệp:** `market.ts::insertOrder`, `cancelOrder`, `savePlan`, `orderFromPlan`. **Hành động:** `placeOrder`, `cancelOrder`, `savePlan`, `stopPlan`.
- **CSDL:** `preorders`, `preorder_items`, `weekly_plans`. **Test:** `nghiep-vu.test.ts` "đặt trước…", "hai mươi người…".

### 5.9 Gợi ý món
- **Quy tắc:** món dị ứng bị loại bằng luật **trước khi** hỏi AI. AI chỉ xếp thứ tự và viết lời giới thiệu trong kho món đã duyệt. Câu nói rau chữa bệnh bị thay. Mỗi người 30 lượt AI một ngày, hết thì dùng luật.
- **Tệp:** `src/domain/dishes.ts`, `src/services/suggest.ts`, `src/services/ai-limit.ts`, `src/ai/`. **Trang:** `/cho/mon`.
- **CSDL:** `dishes`, `dish_ingredients`, `ai_usage`. **Test:** `ai.test.ts`.

### 5.10 Tiền vào
- **Làm gì:** SePay báo có tiền vào, máy tìm mã đơn trong nội dung chuyển khoản rồi tự xác nhận.
- **Quy tắc:** đủ tiền → `paid`. Thiếu → ghi số đã nhận, chờ tiếp. Dư, hoặc đơn đã hủy → ghi vào tiền phải hoàn. Không rõ đơn → hiện ở mục Tiền để điều phối gắn tay hoặc gác. Cùng một mã giao dịch chỉ tính một lần.
- Khách ghi sai nội dung thì tự tìm lại khoản tiền ở trang đơn (`claimPayment`). Không dùng SePay thì bấm **Đã nhận tiền** ở từng đơn.
- **Tệp:** `src/services/payments.ts`, `src/domain/bank.ts`, `rounds.ts::receiveMoney`, `confirmPaid`, `src/domain/vietqr.ts`, `src/app/api/ngan-hang/sepay/route.ts`.
- **Hành động:** `confirmPaid`, `assignPayment`, `ignorePayment`. **CSDL:** `payments`. **Test:** `van-hanh.test.ts` "ngân hàng báo tiền…".

### 5.11 Hoàn tiền khách
- **Quy tắc:** `refund_due` là số còn nợ khách. Khách đã khai tài khoản thì máy lập lệnh chuyển. Chưa khai thì số này trừ được vào đơn sau.
- **Tệp:** `issues.ts::addRefund`, `rounds.ts::confirmRefund`, `transfers.ts::saveRefundBank`. **Trang:** `/dieu-phoi/tien`.

### 5.12 Trả tiền HTX
- **Quy tắc:** chỉ tính đợt đã giao xong. `số kg thật × giá lúc đặt − phí sàn`. Mỗi HTX, mỗi đợt ghi trả một lần. HTX chỉ thấy phần mình.
- Tiền hoàn do rau hỏng, thiếu, nhầm thì trừ vào tiền của HTX có rau đó (đổi được trong Luật của chợ).
- Chưa nối payOS thì điều phối tải bảng ở `/api/xuat/chuyen-tien`, chuyển theo lô rồi bấm ghi (`markSent`).
- **Chống chuyển hai lần:** cột `ref` của bảng `transfers` là duy nhất, payOS cũng nhận cùng một mã.
- **Tệp:** `payments.ts::payoutTable`, `recordPayout`; `bank.ts::payoutOf`; `transfers.ts`, `payos.ts`, `tu-chay.ts::pickOut`. **Trang:** `/dieu-phoi/tien`, `/htx/tien`. **CSDL:** `payouts`.

### 5.13 Khóa đợt và khớp đơn
- **Quy tắc** (`src/domain/matching.ts`), xét từng giỏ theo thứ tự đặt:
  1. HTX nào lo trọn giỏ thì giao cho một HTX.
  2. Nhiều nơi cùng lo được: chọn nơi có tỷ lệ `đã nhận ÷ mở bán` thấp nhất. Bằng nhau thì theo mã HTX.
  3. Không ai lo trọn thì chia theo loại rau.
  4. Vẫn thiếu thì ghi phần thiếu và đề xuất rau thay (`pickSubstitute`).
- Cùng đầu vào thì luôn ra cùng kết quả. **Không dùng AI.** Mỗi dòng chia có một câu lý do.
- **Tệp:** `matching.ts`, `rounds.ts::lockAndMatch`. **Hành động:** `createRound`, `lockRound`. **CSDL:** `sale_rounds`, `allocations`, `harvest_tickets`. **Test:** `khop-don.test.ts`.

### 5.14 Thiếu rau, dời đợt
- **Làm gì:** khách chọn đổi rau, dời đợt sau hoặc hoàn tiền. Tới lúc giao chưa chọn thì hoàn tiền phần đó.
- **Tệp:** `src/services/issues.ts`. **Hành động:** `chooseIssue`. **CSDL:** `order_issues`. **Test:** `nghiep-vu.test.ts` "thiếu khi khóa…", "dự báo dời…".

### 5.15 Phiếu hái, giao hàng, nhận rau
- **Quy tắc:** nút Bắt đầu hái chỉ mở từ ngày hái. Lứa còn cách ly thì bị chặn. Danh sách giao xếp theo khu vực, có nút gọi, mở bản đồ, in ra giấy. Nhận rau bằng cách quét mã trên giỏ; người lạ quét chỉ thấy nguồn gốc.
- **Tệp:** `rounds.ts::startHarvest`, `finishHarvest`, `startDelivery`, `receiveOrder`; `market.ts::getReceipt`.
- **Trang:** `/htx/phieu`, `/dieu-phoi/dot/[id]/giao`, `/dieu-phoi/dot/[id]/tem`, `/nhan/[token]`.

### 5.16 Góp ý sau khi nhận
- **Quy tắc:** trong 3 ngày sau khi nhận, mỗi lúc một góp ý. Khoản tới 50.000đ có ảnh thì máy hoàn ngay, tối đa 2 lần trong 90 ngày. Còn lại HTX trả lời trong 24 giờ, quá giờ thì hoàn. Khách nhờ chợ xem lại được một lần. Các số này là giả định.
- **Tệp:** `src/services/complaints.ts`, `photos.ts`. **Trang:** `/cho/don/[id]`, `/htx/gop-y`, `/dieu-phoi/gop-y`. **Hàm:** `tu-chay.ts::claimVerdict`. **CSDL:** `complaints`, `photos`.

### 5.17 Cứu rau
- **Quy tắc** (`src/domain/rescue.ts`): còn 7 ngày thì đẩy món lên đầu; 3 ngày thì soạn tin; 1 ngày thì nhắc gọi quán ăn. Tin tự gửi trong giới hạn mỗi nhà (đổi sang nháp ở trang Mời mua). Chỉ gửi nhà đã đồng ý và hay ăn loại đó.
- **Tệp:** `src/services/rescue.ts`. **Hành động:** `draftRescue`, `sendRescue`, `decideLeftover`.

### 5.18 Kế hoạch gieo
- **Quy tắc:** nhu cầu = gói tuần + hàng đã hứa + đơn lẻ trung bình 4 tuần + phần khách đặt mà thiếu rau. Trừ rau đang trồng, cộng hao hụt, làm tròn lên bội số 5 m². Loại luống trái mùa, trùng họ cây, đất chưa nghỉ đủ. HTX sửa, duyệt hoặc từ chối; **duyệt mới có lứa mới**.
- **Tệp:** `src/domain/sowing.ts`, `src/services/planning.ts`. **Hành động:** `runSowing`, `approveSowing`, `rejectSowing`. **CSDL:** `sowing_plans`. **Test:** `cong-thuc.test.ts` "mục 4.5".

### 5.19 Quản lý danh mục
- **Làm gì:** thêm, sửa HTX, nông hộ, luống, loại rau, giá, ảnh, kho món.
- **Quy tắc:** không xóa, chỉ ngừng dùng. Đang có rau thì không ngừng luống hay HTX được. Giá mới không đổi đơn cũ.
- **Tệp:** `src/services/admin.ts`, `src/ui/farmers.tsx`, `src/ui/coop-form.tsx`. **Trang:** `/dieu-phoi/quan-ly/*`, `/htx/nong-ho`. **Test:** `van-hanh.test.ts` "quản lý danh mục…".

### 5.20 Thông báo
- **Làm gì:** chuông trên web, và đẩy ra màn hình khóa của máy đã bật.
- **Quy tắc:** mỗi sự việc chỉ một tin (`kind` + `ref`). Tin gợi ý món, cứu rau cần khách đồng ý; tin về đơn thì luôn gửi.
- **Tệp:** `core.ts::notify`, `src/services/notices.ts`, `src/ui/pwa.tsx`, `public/sw.js`. **CSDL:** `notices`, `push_subscriptions`.
- **Lưu ý:** cần `https`. iPhone phải thêm web vào màn hình chính trước.

### 5.21 Việc tự động
| Việc | Khi nào (giờ Việt Nam) | Làm gì |
|---|---|---|
| `sao-luu` | từ 2 giờ | Lưu một bản vào `.data/sao-luu`, giữ 14 bản |
| `don-dep` | từ 3 giờ | Xóa phiên hết hạn, tin nháp quá ngày, thư cũ |
| `du-bao` | từ 5 giờ | Lấy nhiệt độ, dự báo lại, soạn tin cứu rau |
| `ke-hoach-gieo` | chủ nhật, từ 6 giờ | Tính đề xuất gieo |
| `mo-dot` | từ 7 giờ | Mở đợt mới nếu đã bật lịch |
| `nhac-khach` | 8–21 giờ | Nhắc chuyển tiền, nhắc nhận rau, gợi ý món |
| `cham-soc` | 9–21 giờ | Chào nhà mới, hỏi thăm sau khi nhận, lâu chưa gặp, mời gói tuần |
| `tong-ket-tuan` | thứ hai, từ 7 giờ | Gửi mỗi HTX tóm tắt số của mình |
| `khoa-don` | mỗi phút | Khóa đợt đã tới giờ |
| `tin-tuc` | từ 5 giờ, thêm mỗi 3 tiếng khi có người mở bản tin | Lấy tin báo |
| `lam-thay` | mỗi phút | Mở phiếu, chốt phiếu, bắt đầu giao, đúng phần đã bật |
| `gui-thong-bao` | mỗi phút | Đẩy tin mới ra điện thoại |
| `gui-email` | mỗi phút | Chép thông báo sang email, gửi thư đang chờ |
- **Quy tắc:** mỗi việc trong ngày chạy một lần, ghi ở `job_runs`. Hỏng thì nửa giờ sau thử lại và báo điều phối. Web tắt qua giờ đó thì mở lên làm bù.
- **Tệp:** `src/services/scheduler.ts`, `src/services/jobs.ts`, `src/khoi-dong.ts`. **Trang:** `/dieu-phoi/quan-ly/may-chu`.
- Máy chủ không cho chạy nền (Vercel): gọi `POST /api/tu-dong/tat-ca` mỗi 5 phút.

### 5.22 Sao lưu, nạp lại
- **Quy tắc:** tệp nén chứa mọi bảng trừ phiên đăng nhập. **Có số điện thoại khách, phải giữ kín.** Nạp lại thì dữ liệu cũ được cất sang thư mục khác, không xóa.
- **Tệp:** `src/services/backup.ts`, `scripts/sao-luu.ts`, `scripts/khoi-phuc.ts`, `src/app/api/sao-luu/route.ts`. **Test:** `tai-khoan.test.ts` "sao lưu rồi nạp lại…".

### 5.23 Quyền riêng tư
- **Làm gì:** khách tải dữ liệu của mình, hoặc xóa tài khoản.
- **Quy tắc:** còn đơn dở hoặc chợ còn nợ tiền thì chưa xóa được. Xóa tên, số điện thoại, địa chỉ, nhận xét, ảnh; giữ số kg và số tiền. Nhật ký thay đổi ghi "Khách GD-…" thay cho tên.
- **Tệp:** `src/services/privacy.ts`, `src/app/quyen-rieng-tu/page.tsx`, `src/app/dieu-khoan/page.tsx`.

### 5.24 Số liệu, so sánh, xuất CSV
- **Tệp:** `src/domain/metrics.ts`, `src/services/metrics.ts`, `src/ui/metrics.tsx`, `matching.ts::matchSeparately`.
- **Trang:** `/dieu-phoi/so-lieu`, `/dieu-phoi/so-sanh`, `/htx/so-lieu`. **API:** `/api/xuat/so-lieu`, `/api/xuat/du-bao`.

### 5.25 Nhật ký thay đổi
- **Quy tắc:** mọi thay đổi số kg, trạng thái, tiền, danh mục đều ghi ai, lúc nào, vì sao. Cơ sở dữ liệu **chặn sửa và xóa** bảng này.
- **Tệp:** `core.ts::audit`. **Trang:** `/dieu-phoi/thay-doi`, `/htx/thay-doi`. **CSDL:** `audit_logs`.

### 5.26 Website công khai
- `/`, `/rau`, `/rau/[id]`, `/mon`, `/cach-hoat-dong`, `/hop-tac-xa`, `/dieu-khoan`, `/quyen-rieng-tu`. Số lấy từ `src/services/site.ts`: chỉ tổng số kg, không có tên khách hay số riêng của HTX. Ảnh khai ở `src/config/anh.json`.
- **Vườn 3D:** `src/domain/vuon.ts` tính cảnh từ vị trí cuộn, `src/ui/vuon/canh.ts` vẽ, `san-khau.tsx` lo ảnh chờ và lúc máy không vẽ được, `vu-rau.tsx` là chữ của trang chủ, `vuon-dung.tsx` dùng cho trang con. Kiểu dáng ở `src/app/vuon.css`. **Test:** `vuon.test.ts`.
- **Quy tắc:** cảnh hái không bao giờ hiện khi dây cách ly còn căng. Loại hết hàng không có biển.
- **Chuyển trang:** ảnh cùng tên `rau-<mã>` hoặc `mon-<mã>` ở hai trang thì tự bay sang nhau. Một trang không được có hai ảnh trùng tên này.

### 5.27 Mời đúng người mua
- **Làm gì:** chọn loại rau còn dư, máy xếp nhà hợp nhất, viết nháp, điều phối bấm gửi. Kèm sáu loại tin tự động.
- **Quy tắc:** chỉ nhà đồng ý (`accepts_messages`). Nhà tránh món đó, hoặc đã đặt đợt này thì không mời. Tối đa 1 tin một ngày, 3 tin một tuần, từ 8 tới 21 giờ. Lời mời sai số kg, sai giá, hứa giảm giá, nói chữa bệnh hay có đường dẫn thì bị chặn, dù do AI hay người viết.
- **Tệp:** `src/domain/fit.ts`, `src/domain/invite.ts`, `src/services/marketing.ts::planInvite`, `sendInvite`, `careFlows`; `src/ai/index.ts::draftInvite`; `src/ui/invite-composer.tsx`.
- **Trang:** `/dieu-phoi/tiep-thi`. **Hành động:** `writeInvite`, `sendInvite`, `sendGroup`, `dropGroup`, `runCare`, `saveMarketing`. **CSDL:** `campaigns`, `notices`. **Test:** `tiep-thi.test.ts`, `trinh-duyet/tiep-thi.cjs`.

### 5.28 Email
- **Quy tắc:** khách khai email rồi phải bấm xác nhận trong thư. Tin về đơn gửi tới email đã xác nhận. Tin mời mua cần đánh dấu riêng (`email_marketing`), có nhãn [QC], có người gửi và ba cách từ chối. Hỏng thì thử lại, quá bốn lần thì thôi. Địa chỉ mẫu `example.com` không bao giờ gửi thật.
- **Tệp:** `src/services/email.ts`, `src/domain/email.ts`, `src/services/links.ts`. **Trang:** `/tai-khoan`, `/dieu-phoi/tiep-thi/email`, `/dieu-phoi/quan-ly/ket-noi`.
- **Hành động:** `saveEmail`, `confirmEmail`, `stopMail`, `optOutFor`, `saveMail`, `testMail`. **CSDL:** `emails`, `households`.
- **Lưu ý:** máy quét của hộp thư có thể tự mở đường dẫn, nên số lượt mở có thể cao hơn thật.

### 5.29 Theo dõi AI
- **Quy tắc:** ghi việc gì, mất bao lâu, lỗi gì; không ghi nội dung. Hỏng ba lần liền thì nghỉ 5 phút, trong lúc đó dùng luật.
- **Tệp:** `src/services/ai-log.ts`. **Trang:** `/dieu-phoi/quan-ly/tro-ly`. **Hành động:** `testAi`. **CSDL:** `ai_calls`.

### 5.30 Số riêng của từng HTX, sổ cũ
- **Làm gì:** HTX khai rau để thêm được mấy ngày, phải giao trong mấy giờ. Nhập sổ cũ để chỉnh số ngày từ gieo tới hái.
- **Quy tắc:** tính trên lứa cũ, thử trên lứa mới hơn. Tốt hơn số đang dùng thì mới đề nghị; người bấm mới đổi. HTX khác không thấy.
- **Tệp:** `src/domain/old-book.ts`, `src/domain/perish.ts`, `src/services/coop-crops.ts`. **Trang:** `/htx/rau`. **Hành động:** `saveShelf`, `importOldBook`, `setDays`. **CSDL:** `coop_crops`, `old_harvests`.

### 5.31 HTX đăng ký tham gia
- **Tệp:** `src/services/applications.ts`. **Trang:** `/hop-tac-xa/dang-ky`, `/dieu-phoi/quan-ly/dang-ky-htx`. **Hành động:** `sendApplication`, `decideCoopApplication`. **CSDL:** `coop_applications`. Nhận xong thì có HTX và mật khẩu tạm cho người quản lý.

### 5.32 Các phần nhỏ
- Giá thấp nhất nên bán: `src/domain/price.ts::floorPrice`, trang `/nong-ho/thu-chi`. Vụ mẫu: `/nong-ho/vu-mau`.
- Thời tiết 7 ngày: `weather.ts::weatherAhead`, `src/ui/weather.tsx`. Tóm tắt tuần: `summary.ts::weeklySummary`.
- Đặt lại: `/cho?lai=<mã đơn>` điền sẵn giỏ, không tự đặt. Đoán nhu cầu thử lại: `src/domain/backtest.ts::backtest`.

### 5.33 Mua sắm
- **Làm gì:** giỏ trượt, thanh toán, chi tiết rau, yêu thích, sổ địa chỉ, tìm đơn, từng bước của đơn, hỏi đáp.
- **Quy tắc:** giỏ giữ ở máy khách; giá và số kg luôn lấy mới từ chợ, lúc đặt máy chủ tính lại. Ảnh cổng nhà chỉ điều phối thấy, và chỉ khi đơn đang giao. Câu hỏi không hiện tên khách.
- **Tệp:** `src/services/shop.ts`, `src/services/shelf.ts`, `src/domain/basket.ts`, `src/ui/gio.tsx`, `src/ui/quay.tsx`, `src/ui/chi-tiet.tsx`, `src/ui/thanh-toan.tsx`. **CSDL:** `questions`, `reviews`, `households`.

### 5.34 Bản tin nhà nông
- **Quy tắc:** mỗi phần ghi nguồn và giờ lấy. Trái vụ thì không bao giờ là "Hợp gieo". Chỉ giữ tiêu đề, tóm tắt ngắn và đường dẫn của tin. Giá là giá giữa 7 ngày, do người ghi.
- **Tệp:** `src/domain/bulletin.ts`, `src/services/bulletin.ts`, `src/services/weather.ts`, `src/ui/ban-tin.tsx`. Nguồn tin mặc định: `NGUON_TIN` trong `src/config/gia-dinh.ts`, đổi được ở Cài đặt. **CSDL:** `news_items`, `price_reports`.

### 5.35 Bảng tổng hợp
- **Tệp:** `src/services/dashboard.ts` (`farmerHome`, `coopHome`, `marketHome`), `src/domain/tasks.ts`, `src/ui/tong-quan.tsx`, `src/ui/bieu-do.tsx`. **Trang:** `/nong-ho`, `/htx`, `/dieu-phoi`.

### 5.36 Máy đọc ảnh giấy tờ
- **Quy tắc:** luôn chỉ là bản nháp. Có khóa AI thì AI đọc trước; không có thì Tesseract đọc trên máy chủ. Người chưa đăng nhập bị giới hạn lượt mỗi giờ.
- **Tệp:** `src/services/reading.ts`, `src/ai/doc-chu.ts`, `src/domain/doc-reader.ts`, `src/domain/doc-may.ts`, `src/ui/doc-anh.tsx`.

### 5.37 Máy làm thay
- **Quy tắc:** mặc định tắt. Không mở hái khi còn cách ly, không chốt khi có hộ hụt, không duyệt kế hoạch gieo. Mỗi lần làm đều ghi `audit_logs`.
- **Tệp:** `src/services/auto.ts`, `src/domain/auto.ts`. **Trang:** `/htx/tu-dong`, `/dieu-phoi/quan-ly/cai-dat`. **CSDL:** `harvest_reports`, `cooperatives`.

### 5.38 Thực đơn cả tuần
- **Quy tắc:** chỉ món đã duyệt, không có thứ dị ứng, không vượt số kg còn bán. Rau để tủ lạnh không quá số ngày giả định. AI chỉ cộng điểm cho món, không đặt hàng.
- **Tệp:** `src/domain/menu.ts` (`planWeek`), `src/services/menu.ts`, `src/ui/thuc-don.tsx`. **Trang:** `/cho/thuc-don`. **CSDL:** cột `households.menu`.

### 5.39 Nông hộ tự thêm luống
- **Quy tắc:** chỉ thấy và sửa luống của mình. Luống đang có rau thì không ngừng dùng được. HTX nhận thông báo, có ghi `audit_logs`.
- **Tệp:** `src/services/admin.ts` (`savePlot`). **Trang:** `/nong-ho/luong`.

### 5.40 Logo và giấy chứng nhận của HTX
- **Quy tắc:** HTX tự tải lên, web ghi "HTX tự khai". Chưa có logo thì hiện chữ cái đầu, không vẽ logo giả.
- **Tệp:** `src/services/admin.ts` (`saveBrand`), `src/ui/brand-form.tsx`, `src/ui/logo-htx.tsx`. **Trang:** `/htx/gioi-thieu`. **CSDL:** `cooperatives.logo_id`, `cooperatives.cert`.

### 5.41 Mô hình tự huấn luyện cho "Nói để ghi"
- **Quy tắc:** mô hình đoán loại việc, luật lấy tên rau, luống, số kg, ngày. Việc chưa làm và phun thuốc thì luật luôn thắng. Người xem nháp rồi mới lưu, chọn lại loại việc được. Chỉ gom câu khi nông hộ tích đồng ý.
- **Tệp:** `src/domain/learn.ts`, `src/ai/may-hoc.ts`, `src/services/teach.ts`, `scripts/day-may.ts`, `src/config/mo-hinh-noi.json`. **Trang:** `/nong-ho/noi`, `/dieu-phoi/quan-ly/tro-ly`. **CSDL:** `voice_samples`.

### 5.42 Máy học ngày hái từ sổ HTX
- **Quy tắc:** mỗi HTX, mỗi loại rau có mô hình riêng. Cần từ 12 lứa cũ. Phải lệch ít hơn mọi cách khác khi thử thì mới có nút dùng; người bấm mới đổi. Cách ly thuốc vẫn thắng.
- **Thứ tự ưu tiên:** HTX sửa tay → máy học → số ngày riêng của HTX → nhiệt giả định → số ngày chung.
- **Tệp:** `src/domain/harvest-model.ts`, `src/services/coop-crops.ts` (`adoptModel`, `loadOldWeather`), `src/services/weather.ts` (`fetchOldWeather`), `scripts/thu-ngay-hai.ts`. **Trang:** `/htx/rau`. **Hành động:** `adoptModel`, `loadOldWeather`, `sampleBook`. **CSDL:** `coop_crops.learned`.

### 5.43 Giao hàng
- **Làm gì:** tính phí, lập chuyến, chia người giao, khách theo dõi trên bản đồ.
- **Quy tắc:** phí theo quận, đủ mức thì miễn, tự tới lấy thì không mất. Không nhảy bước. Người giao chỉ thấy giỏ của mình; giao xong thì thông tin khách tự ẩn. Trả về thì hủy đơn, điều phối chọn hoàn tiền hay không. Không tìm đường ngắn nhất. Mỗi bước đều ghi `audit_logs`.
- **Tệp:** `src/domain/giao-hang.ts`, `src/services/delivery.ts`, `src/ui/theo-doi.tsx`, `src/ui/nguoi-giao.tsx`, `src/ui/ban-do.tsx`. **Trang:** `/dieu-phoi/giao`, `/giao/[token]`, `/cho/don/[id]`. **CSDL:** `couriers`, `shipments`, `shipment_events`, cột `ship_*` của `preorders`. **Test:** `giao-hang.test.ts`.

### 5.44 Nối Ahamove
- **Quy tắc:** chưa có khóa thì không gọi gì. Gọi hỏng thì dừng, không tự gọi lại, để không tạo hai chuyến. Tin gửi về phải có khóa riêng.
- **Tệp:** `src/services/ahamove.ts`, `delivery.ts::callAhamove`, `src/app/api/giao-hang/ahamove/route.ts`. Mới thử với máy chủ giả.

### 5.45 Kết nối
- **Làm gì:** một trang điền mọi khóa, có hướng dẫn và nút thử. Khóa nằm ở bảng `settings`, chỉ máy chủ đọc.
- **Tệp:** `src/services/connections.ts`. **Trang:** `/dieu-phoi/quan-ly/ket-noi`. **Test:** `ket-noi.test.ts`.

### 5.46 Mô hình đọc giấy tờ, nhãn thuốc
- **Quy tắc:** chỉ điền nháp. Số cách ly phải đứng cạnh chữ "cách ly", nhiều số thì lấy số lớn, không thấy thì để trống. Chụp nhầm loại giấy thì nhắc.
- **Tệp:** `src/domain/doc-may.ts`, `src/ai/sua-anh.ts`, `src/ai/doc-chu.ts`, `scripts/day-doc-anh.ts`, `src/config/mo-hinh-anh.json`. **Test:** `doc-may.test.ts`.

### 5.47 Hiểu câu nói nhiều việc
- **Quy tắc:** sửa chữ nghe nhầm, tách câu, nhận tên thuốc. Mỗi việc vẫn là một nháp riêng, người bấm lưu từng cái.
- **Tệp:** `src/domain/nghe.ts`, `src/ui/voice.tsx`, `scripts/day-tu.ts`.

---
## 6. Chi tiết từng tệp code

### 6.1 `src/domain/` — công thức

| Tệp | Việc | Hàm, hằng chính |
|---|---|---|
| `auto.ts` | Khi nào phiếu tự chốt được; soát hồ sơ HTX | `NO_AUTO`, `FULL_AUTO`, `AUTO_LABEL`, `ticketVerdict`, `checkApplication` |
| `backtest.ts` | Đoán nhu cầu thử lại trên các tuần cũ | `backtest` |
| `bank.ts` | Danh sách ngân hàng, tìm mã đơn trong nội dung chuyển khoản, tính tiền trả HTX | `BANKS`, `bankName`, `memoOf`, `findOrder`, `payoutOf` |
| `basket.ts` | Phép tính của giỏ hàng | `r1`, `maxOf`, `khoa`, `dongGio`, `conLai` |
| `bulletin.ts` | Nên gieo gì, lời nhắc ra vườn, giá giữa, đọc và chọn tin báo | `cropFit`, `fieldNotes`, `priceLines`, `pricesInText`, `readPriceSheet`, `topicOf`, `plain`, `short`, `parseRss`, `numbersKnown` |
| `chart.ts` | Màu và cách viết số trên biểu đồ | `MAU`, `vn`, `doc` |
| `cuon.ts` | Nhận ra một nhịp lăn chuột, tìm cảnh kế tiếp | `NHIP_DAU`, `DI`, `lan`, `mocKe` |
| `danh-muc.ts` | Tra tên thuốc trong danh mục của Bộ, sửa tên nghe nhầm hoặc đọc nhầm | `am`, `timThuoc`, `thuocTrongCau`, `thuocTrenNhan`, `nguonDanhMuc`, `nhanDoiChieu` |
| `dates.ts` | Ngày giờ Việt Nam, cộng trừ kg bằng gam, cách viết ngày, kg, tiền | `toUtc`, `addDays`, `diffDays`, `maxDate`, `mondayOf`, `monthOf`, `vnDate`, `vnTime`, `isDate`, `ngay`, `thuNgay`, `hoaDau`, `ThuNgay`, `gioNgay`, `grams`, `kgOf`, `floorKg`, `roundKg`, `soKg`, `tien` |
| `dishes.ts` | Lọc món dị ứng, gợi ý theo luật, chặn lời chữa bệnh, kiểm kết quả AI, cộng giỏ rau | `containsAvoided`, `allowedDishes`, `howMany`, `suggestByRule`, `isMedicalClaim`, `acceptAiPicks`, `basketFromDishes` |
| `doc-may.ts` | Mô hình đọc giấy tờ: đoán mỗi dòng là gì, lấy ô, số cách ly, bộ học | `NHAN`, `LOAI_GIAY`, `TEN_LOAI`, `boDau`, `netDong`, `netTo`, `doan`, `day`, `khac`, `timHoatChat`, `boNhan`, `soCachLy`, `docTo`, `giayHtx`, `nhanThuoc`, `goiHat` |
| `doc-reader.ts` | Tìm tên, địa chỉ, ngày cách ly trong chữ đọc từ ảnh | `findPhone`, `cropsIn`, `readApplication`, `readLabel`, `readSeed` |
| `email.ts` | Khung thư, nhãn [QC], phần từ chối, kiểm địa chỉ email | `subjectOf`, `anhWeb`, `photosOf`, `renderEmail`, `cleanEmail`, `isExampleAddress` |
| `fit.ts` | Chấm nhà nào hợp loại rau nào; giới hạn số tin, giờ gửi | `fitHome`, `underCap`, `gioNhieu`, `nenThua`, `inHours` |
| `forecast.ts` | Các cách dự báo ngày hái, thứ tự ưu tiên, cách ly thuốc, kiểm được hái chưa | `forecastByDays`, `degreeDay`, `forecastByHeat`, `quarantineUntil`, `resolveForecast`, `canHarvest`, `growth` |
| `giao-hang.ts` | Phí giao, các bước giao, chia người giao, đọc tin Ahamove, tính bản đồ | `SHIP_LABEL`, `canShip`, `FAIL_REASONS`, `shipFee`, `assignStops`, `readAhamove`, `laDiem`, `kmChimBay`, `phutToi`, `oBanDo`, `khungBanDo` |
| `harvest-model.ts` | Mô hình học ngày hái từ sổ HTX: dạy, đoán, chấm công bằng với ba cách khác | `Climate`, `forecastByModel`, `fitHarvest`, `WAY_VN`, `tryHarvest` |
| `invite.ts` | Câu mẫu mời mua, kiểm lời mời trước khi gửi | `inviteByRule`, `messageProblem` |
| `learn.ts` | Mô hình tự huấn luyện: tách từ, dạy, đoán, ghép với luật | `KINDS`, `KIND_VN`, `BUCKETS`, `plain`, `tokens`, `features`, `bucket`, `predict`, `random`, `train`, `SURE`, `chooseKind` |
| `matching.ts` | Chia đơn cho HTX, chọn rau thay, so với từng HTX bán riêng | `matchOrders`, `summarize`, `matchSeparately`, `pickSubstitute` |
| `menu.ts` | Xếp thực đơn cả tuần, đổi món, cộng rau, đọc câu khách viết | `TRAY`, `weekday`, `dishesFor`, `basketOf`, `slotsOf`, `planWeek`, `finish`, `swapFor`, `readWish`, `restoreMenu` |
| `metrics.ts` | Công thức số liệu báo cáo, tạo CSV | `ratio`, `preorderedRate`, `onTimeRate`, `forecastAccuracy`, `forecastBefore`, `reorderRate`, `suggestedRate`, `toCsv`, `readCsv` |
| `nghe.ts` | Sửa chữ nghe nhầm, tách câu nhiều việc, nhận tên thuốc | `suaNghe`, `tachViec`, `O_TU`, `netTu`, `tuCua`, `tenThuoc` |
| `old-book.ts` | Đọc sổ cũ, gộp tên rau, chỉnh số ngày hái có giữ lứa kiểm tra | `matchCrop`, `readDate`, `readNumber`, `readOldBook`, `calibrate` |
| `order-status.ts` | Thứ tự trạng thái đơn, khi nào khách hủy được | `ORDER_LABEL`, `ORDER_STEPS`, `canMove`, `canCustomerCancel` |
| `perish.ts` | Để thêm mấy ngày, giao trong mấy giờ, xếp rau mau hỏng trước | `shelfOf`, `byHurry`, `lastDayOnBed` |
| `price.ts` | Giá thấp nhất nên bán | `floorPrice` |
| `recipe.ts` | Chia lượng theo số người, cách nấu chung, chọn ảnh cho từng bước | `ACTS`, `ACT_LABEL`, `soDep`, `amountFor`, `clock`, `genericRecipe`, `isRawStep` |
| `rescue.ts` | Các bước cứu rau theo số ngày còn lại | `rescueStage`, `RESCUE_LABEL` |
| `sellable.ts` | Số kg còn bán; lứa thuộc đợt nào | `sellableKg`, `fitsDate`, `roundForBatch` |
| `so-tay.ts` | Gom sổ theo ngày, trải đời lứa rau lên một dải, so các lần dự báo | `cachNay`, `nhomNgay`, `doiLua`, `lechDuBao`, `trucDuBao` |
| `soi-lat.ts` | Đường đi của sợi lạt và lịch lứa mẫu ở trang Cách hoạt động | `duongLat`, `doDai`, `MAU_LUA`, `luaNgay` |
| `sowing.ts` | Lượng cần gieo, diện tích, chọn luống, chia tuần | `needToSowKg`, `areaFor`, `plotProblem`, `inSeason`, `harvestWeekOf`, `planSowing` |
| `tasks.ts` | Xếp việc cần làm, việc gấp lên đầu | `URGENCY`, `farmerTasks`, `managerTasks`, `marketTasks` |
| `tinh-thu.ts` | Phép tính thử phần rau ế ở trang Hợp tác xã | `tinhThu` |
| `tu-chay.ts` | Luật của chợ tự chạy: góp ý, đơn nào đi giao được, khoản nào được chuyển, đủ điều kiện mở chợ chưa | `SHARES`, `SHARE_LABEL`, `claimVerdict`, `askedOf`, `freeAt`, `pickOut`, `readyOrders`, `nextTry`, `guessOrder`, `sameMemo`, `readySteps` |
| `vietqr.ts` | Tạo chuỗi mã VietQR | `crc16`, `vietQr` |
| `voice.ts` | Hiểu câu nói theo luật, kiểm lại bản nháp | `digits`, `cropIn`, `ruleKind`, `parseVoice`, `sanitizeDraft`, `guessBatch` |
| `vuon.ts` | Kịch bản sáu cảnh của mảnh vườn, số ngày của vụ, xếp rau vào luống theo số kg | `kieuCay`, `KICH_BAN`, `canhTai`, `ngayVu`, `xepLuong`, `vuonThat` |
| `weather.ts` | Tìm ngày mưa lớn, nóng, lạnh | `weatherNotes` |

### 6.2 `src/services/` — việc nghiệp vụ

| Tệp | Việc | Hàm, hằng chính |
|---|---|---|
| `accounts.ts` | Tài khoản, mật khẩu, phiên, thiết lập lần đầu | `ROLE_LABEL`, `hashPassword`, `ticketId`, `checkPassword`, `throttle`, `readSession`, `signOut`, `signIn`, `insertUser`, `registerHousehold`, `issuePassword`, `createStaff`, `setUserActive`, `changePassword`, `signOutOthers`, `verifyOwn`, `askNewPassword`, `needsSetup`, `setup` |
| `admin.ts` | Sửa HTX, nông hộ, luống, loại rau, món | `saveCoop`, `setCoopActive`, `saveFarmer`, `savePlot`, `saveCrop`, `saveDish`, `saveBrand`, `saveCoopPhoto` |
| `ahamove.ts` | Gọi Ahamove: xin vé, hỏi giá, tạo chuyến, hủy | `AhaError`, `getAha`, `ahaEstimate`, `ahaCreate`, `ahaDetail`, `ahaCancel` |
| `ai-limit.ts` | Đếm lượt gọi AI trong ngày | `spendAi` |
| `ai-log.ts` | Theo dõi AI, cho AI nghỉ khi hỏng liên tục | `aiResting`, `wakeAi`, `trackedAi`, `aiReport` |
| `applications.ts` | HTX đăng ký tham gia, duyệt | `APPLY_PHOTOS`, `applyCoop`, `decideCoop`, `takenPhones`, `applicationChecks` |
| `auto.ts` | Máy làm thay: mở phiếu, chốt phiếu, bắt đầu giao | `ticketState`, `reportHarvest`, `saveAuto`, `runAuto`, `recentAuto` |
| `backup.ts` | Tạo và đọc tệp sao lưu | `dump`, `saveBackup`, `readBackup` |
| `bulletin.ts` | Bản tin nhà nông: lấy tin, ghi giá, gom số liệu | `refreshNews`, `addPrice`, `addPriceSheet`, `pricesOf`, `sowingFit`, `getBulletin` |
| `complaints.ts` | Góp ý sau khi nhận rau | `COMPLAINT_LABEL`, `openComplaint`, `coopAnswer`, `appeal`, `claimJob`, `answerComplaint` |
| `connections.ts` | Khóa AI điền trên web, chuyển tin ra n8n, Zalo | `napKhoaAi`, `saveAi`, `dropAi`, `saveHook`, `hookOut`, `testHook` |
| `coop-crops.ts` | Số riêng từng HTX cho từng loại rau, nhập sổ cũ, dùng máy học ngày hái | `shelves`, `saveShelf`, `importOldBook`, `calibrations`, `setDays`, `loadOldWeather`, `loadSampleBook`, `adoptModel` |
| `core.ts` | Lỗi cho người dùng, kiểm quyền, nhật ký, tạo thông báo, tạo mã | `AppError`, `fail`, `SYSTEM`, `newId`, `newToken`, `requireRole`, `requireOwn`, `audit`, `notify`, `must`, `nameMaps` |
| `dashboard.ts` | Số liệu cho ba trang tổng quan | `lastWeeks`, `farmerHome`, `coopHome`, `marketHome` |
| `delivery.ts` | Lập chuyến, người giao, theo dõi, nhận tin Ahamove, trả hàng | `makeShipments`, `closeShipment`, `shareAll`, `saveCourier`, `joinCourier`, `assignShipment`, `returnShipment`, `cancelAhamove`, `courierView`, `gateForCourier`, `courierAct`, `courierAt`, `trackOrder`, `pinHome`, `ahamoveNews`, `callAhamove`, `askAhamove`, `shipJob`, `saveAha`, `dropAha`, `testAha` |
| `dia-chi.ts` | Địa chỉ web đang dùng, kể cả địa chỉ tạm khi mở ra mạng | `diaChiTam`, `laMayMinh`, `siteUrl` |
| `email-noi-dung.ts` | Lắp nội dung từng loại thư, và 11 mẫu xem trước | `khoThu`, `noiDungThu`, `MAU_THU`, `thuMau` |
| `email.ts` | Cài máy chủ thư, xác nhận địa chỉ, xếp hàng, gửi, ngừng nhận | `getSmtp`, `smtpSender`, `mailError`, `saveMail`, `mailGaps`, `senderOf`, `saveEmail`, `verifyTicket`, `confirmEmail`, `stopMarketing`, `optOutTicket`, `optOut`, `optOutFor`, `henGio`, `enqueueNotices`, `sendQueued`, `mailJob`, `testMail`, `openNotice`, `openByTicket` |
| `farm.ts` | Sổ tay nông hộ, dự báo, hàng đã hứa | `LOG_LABEL`, `daysOf`, `tempsOf`, `reforecast`, `insertBatch`, `createBatch`, `addLog`, `endBatch`, `editForecast`, `addFinance`, `addContact`, `insertCommitment`, `addCommitment`, `cancelCommitment`, `forecastAll`, `farmBook` |
| `issues.ts` | Đơn thiếu rau hoặc bị dời: đổi, dời, hoàn tiền | `addRefund`, `closeIfEmpty`, `openIssue`, `flagAffectedOrders`, `ensureTicket`, `resolveIssue`, `refundUnanswered`, `todayOf` |
| `jobs.ts` | Nội dung từng việc tự động | `JOBS`, `runDaily`, `isJob` |
| `launch.ts` | Danh sách thiết lập và nút Mở chợ | `readiness`, `openMarket` |
| `links.ts` | Đường dẫn có chữ ký trong email | `signer`, `readTicket` |
| `market.ts` | Chợ, đặt, hủy, gói tuần, đánh giá, trang nguồn gốc | `getMarket`, `insertOrder`, `creditOf`, `placeOrder`, `placeOrders`, `cancelOrder`, `releaseOrder`, `orderFromPlan`, `savePlan`, `stopPlan`, `saveHousehold`, `addReview`, `orderDue`, `orderTotal`, `orderSummary`, `getReceipt` |
| `marketing.ts` | Mời mua, sáu loại tin tự động, bản nháp, kết quả | `FLOWS`, `KIND_LABEL`, `buyerBook`, `capOf`, `planInvite`, `writeInvite`, `sendInvite`, `inviteAuto`, `careFlows`, `draftGroups`, `releaseDrafts`, `sendGroup`, `dropGroup`, `clearStaleDrafts`, `flowStats` |
| `menu.ts` | Gom món và rau đang bán cho thực đơn, lưu thực đơn, hỏi AI món hợp | `menuBase`, `saveMenu`, `aiLikes` |
| `metrics.ts` | Gom dữ liệu để tính số liệu và bảng so sánh | `getMetrics`, `demandTest`, `getComparisons` |
| `notices.ts` | Hộp thông báo, đẩy ra điện thoại | `ownNotices`, `markRead`, `pushKeys`, `subscribe`, `unsubscribe`, `pushPending` |
| `payments.ts` | Tiền ngân hàng báo vào, tiền trả HTX, tài khoản hoàn tiền | `readSepay`, `receiveBank`, `claimPayment`, `assignPayment`, `ignorePayment`, `payoutTable`, `recordPayout` |
| `payos.ts` | Gọi payOS chi hộ: ký gói tin, chuyển, hỏi lại, xem số dư | `PayosError`, `getPayos`, `signPayos`, `readPayout`, `sendPayout`, `seePayout`, `payosBalance` |
| `people.ts` | Danh sách quận, kiểm số điện thoại | `cleanPhone` |
| `photos.ts` | Lưu và mở ảnh, kiểm ai được xem | `PUBLIC`, `openDataUrl`, `savePhoto`, `openPhoto`, `itemPhoto` |
| `planning.ts` | Tính, duyệt, từ chối kế hoạch gieo | `proposeSowing`, `runSowing`, `approveSowing`, `approveMany`, `judgeSowing`, `rejectSowing` |
| `plots.ts` | Diện tích còn trống của luống | `freePlots` |
| `privacy.ts` | Khách tải và xóa dữ liệu của mình | `exportMine`, `eraseMine` |
| `reading.ts` | Đọc ảnh giấy tờ thành bản nháp, đếm lượt | `readPhoto` |
| `rescue.ts` | Danh sách rau sắp dư, soạn và gửi tin, quyết định cuối | `rescueList`, `boostedCrops`, `prepareRescue`, `draftNow`, `sendDrafts`, `DECISIONS`, `decideLeftover` |
| `rounds.ts` | Vòng đời đợt: mở, nhận tiền, khóa, hái, giao, nhận | `move`, `createRound`, `insertRound`, `confirmPaid`, `receiveMoney`, `confirmRefund`, `lockAndMatch`, `lockRound`, `finishRound`, `startHarvest`, `startTicket`, `finishHarvest`, `finishTicket`, `startDelivery`, `deliverRound`, `deliverReady`, `receiveOrder` |
| `scheduler.ts` | Đồng hồ: việc nào chạy lúc nào | `PLANS`, `tick`, `startScheduler` |
| `sepay.ts` | Hỏi SePay có tiền vào không, mỗi phút một lần | `SepayError`, `docGiaoDich`, `sepayJob`, `saveSepay`, `dropSepay`, `askSepay` |
| `session.ts` | Cookie, ai đang đăng nhập, chuyển về đúng trang của vai | `DEMO_COOKIE`, `HOME`, `sessionToken`, `currentSession`, `currentUser`, `requireAny`, `requireUser`, `setSession`, `caller`, `sameOrigin` |
| `settings.ts` | Cài đặt đổi trên web, các khóa bí mật | `getSettings`, `getSecrets`, `saveSecrets`, `patchSettings`, `saveBank`, `saveShop`, `saveShip`, `saveAutoRound`, `saveMarketing`, `saveAutoDeliver`, `saveNews`, `money`, `harvestDays`, `savePayRule` |
| `shelf.ts` | Rau đang nhận đặt, cho giỏ hàng | `hangCua`, `loadHang`, `loadShelf` |
| `shop.ts` | Chi tiết rau, yêu thích, sổ địa chỉ, ảnh cổng, hỏi đáp, giờ từng bước của đơn | `productStory`, `ratings`, `toggleFavorite`, `addAddress`, `dropAddress`, `chosenAddress`, `saveGate`, `askQuestion`, `answerQuestion`, `orderTimes`, `usual` |
| `site.ts` | Dữ liệu cho website công khai | `getSite` |
| `suggest.ts` | Gợi ý món cho một nhà | `getSuggestions`, `ruleSuggestions` |
| `summary.ts` | Tóm tắt tuần cho HTX | `weeklySummary` |
| `supply.ts` | Gom lứa, đợt, đơn để tính số kg còn bán; khớp thử | `HOLDING`, `asSupply`, `loadSupply`, `matchBatchesOf`, `basketsOf`, `previewRound`, `spareForLocked`, `leftByCrop`, `leftoversByBatch` |
| `teach.ts` | Gom câu nông hộ đồng ý cho dạy máy, che số điện thoại | `isKind`, `hideNumbers`, `teachVoice`, `voiceSamples`, `clearSamples` |
| `transfers.ts` | Tiền về HTX và hoàn khách: lập lệnh, chuyển, ghi sổ | `readBank`, `saveCoopBank`, `saveRefundBank`, `coopMoney`, `makeTransfers`, `finishTransfer`, `moneyJob`, `markSent`, `retryTransfer`, `savePayos`, `dropPayos`, `testPayos` |
| `weather.ts` | Lấy nhiệt độ, mưa từ Open-Meteo, giữ 7 ngày tới, lấy nhiệt độ các năm cũ | `fetchWeather`, `OLD_SOURCE`, `fetchOldWeather`, `weatherAhead`, `freshWeather` |

### 6.3 `src/data/` — dữ liệu

| Tệp | Việc | Hàm, hằng chính |
|---|---|---|
| `db.ts` | Khuôn chung: đọc có phân quyền, đọc hệ thống, ghi | — |
| `demo-giao.ts` | Đợt đang giao dở, chỉ có ở bản xem thử | `themChuyenGiao` |
| `demo.ts` | Bản xem thử: dữ liệu trong một tệp JSON | `DemoDatabase`, `emptyState` |
| `embedded.ts` | PostgreSQL chạy ngay trong ứng dụng (PGlite) | `EmbeddedDatabase` |
| `index.ts` | Chọn nơi lưu theo DATA_MODE | `getDb`, `demoDb` |
| `migrate.ts` | Tự tạo và nâng cấp bảng | `migrate` |
| `mot-lan.ts` | Chặn mở phiên dữ liệu lồng nhau, để không treo web | `motLan` |
| `open.ts` | Mở dữ liệu thật cho web và các lệnh | `dataDir`, `openReal` |
| `policy.ts` | Luật ai xem được dòng nào, cho bản xem thử | `canSee` |
| `postgres.ts` | Đọc ghi PostgreSQL, bật phân quyền theo người đăng nhập | `PARSERS`, `SqlDatabase`, `PostgresDatabase` |
| `recipes.ts` | 34 công thức gợi ý (giả định, chưa nấu thử) | `RECIPES` |
| `seed-dishes.ts` | 34 món mẫu (giả định) | `DISHES`, `DISH_INGREDIENTS` |
| `seed.ts` | Dữ liệu mẫu (giả định) | `buildSeed` |
| `types.ts` | Kiểu dữ liệu của 36 bảng | `TABLE_NAMES`, `SERVER_ONLY`, `JSON_COLUMNS` |

**Cách đọc ghi dữ liệu** (`src/data/db.ts`):
- `db.read(user, fn)`: đọc theo quyền của người đó.
- `db.system(fn)`: đọc hết, chỉ cho máy chủ.
- `db.write(fn)`: ghi trong một giao dịch. Lỗi giữa chừng thì không lưu gì. Hai người ghi cùng lúc thì xếp hàng.
- `db.now()`: giờ hiện tại (bản xem thử có thể tua ngày).

### 6.4 `src/ai/`, `src/config/`

| Tệp | Việc | Hàm, hằng chính |
|---|---|---|
| `anthropic.ts` | Gọi Claude API | `anthropicProvider` |
| `bo-cham.ts` | Bộ mẫu để sinh viên chấm AI (giả định) | `NGAY_GOC`, `CAU_NOI`, `CAU_KHO`, `HO_MAU`, `RAU_MAU` |
| `doc-chu.ts` | Đọc chữ trong ảnh ngay trên máy chủ | `docAnh` |
| `dong-chu.ts` | Lấy từng dòng chữ, cỡ chữ, độ chắc từ kết quả Tesseract | `layDong` |
| `index.ts` | Hai việc dùng AI, tự chuyển sang luật khi AI hỏng | `datKhoaAi`, `getAi`, `chooseDishes`, `likedDishes`, `draftFromVoice`, `draftInvite`, `readImage`, `writeDigest` |
| `may-doc.ts` | Mở mô hình đọc giấy tờ, giữ điểm chấm | `moHinhAnh`, `diemAnh` |
| `may-hoc.ts` | Nạp mô hình đã dạy, quyết định loại việc của câu nói | `thuocCoTen`, `nheThuoc`, `chiaCau`, `decideKind`, `chamTu`, `moHinh` |
| `provider.ts` | Khuôn chung, để thay nhà cung cấp AI khác | — |
| `sua-anh.ts` | Sửa ảnh trước khi đọc: xoay, cắt nền, phóng to, tăng tương phản | `suaAnh` |
| `anh.ts` | Tra ảnh theo mã, từ anh.json | `ANH` |
| `gia-dinh.ts` | Mọi con số giả định ban đầu | `CROPS`, `GIA_DINH`, `WARM`, `warmOf`, `DAT`, `NGUON_TIN` |
| `hoat-chat.ts` | Tên hoạt chất, để sửa lỗi đọc chữ | `HOAT_CHAT` |
| `khu-vuc.ts` | Các khu vực chợ giao hàng | `DISTRICTS` |
| `man-hinh.ts` | Danh sách ảnh chụp màn hình dùng trong khung điện thoại | `MAN_HINH` |

### 6.5 `src/ui/` — giao diện

| Tệp | Việc | Hàm, hằng chính |
|---|---|---|
| `audit.tsx` | Danh sách nhật ký thay đổi | `AuditList` |
| `ban-an.tsx` | Trang Nấu gì: chọn rau, ra bảng món | `ThucDonRau` |
| `ban-do.tsx` | Bản đồ nhỏ, ảnh nền OpenStreetMap | `BanDo` |
| `ban-tin.tsx` | Trang bản tin nhà nông | `BanTin` |
| `bao-kg.tsx` | Nông hộ báo số kg đã hái | `BaoKg` |
| `batch.tsx` | Đầu trang của một lứa: ảnh, ngày hái, tiến độ | `METHOD`, `BatchHead` |
| `bep.tsx` | Trang cách nấu, chế độ nấu từng bước, đồng hồ | `SoNguoi`, `HuongDanNau` |
| `bieu-do.tsx` | Biểu đồ cột, đường, thanh, kèm bảng số | `Khung`, `ChuGiai`, `Bang`, `CotChong`, `ThanhNgang`, `Duong`, `Trong` |
| `brand-form.tsx` | Form logo và giấy chứng nhận của HTX | `BrandForm` |
| `buoc-form.tsx` | Biểu mẫu chia bước | `BuocForm` |
| `chi-tiet.tsx` | Các khối trên trang chi tiết rau | `BoAnh`, `MuaRau`, `SoLua`, `NauVoi`, `HoiDap` |
| `chung-nhan.tsx` | Giải thích VietGAP, OCOP, hữu cơ; vì sao không vẽ logo | `ChungNhan` |
| `commit-target.tsx` | Ô chọn lứa hoặc loại rau cho hàng đã hứa | `CommitTarget` |
| `contacts.tsx` | Danh bạ | `CONTACT_LABEL`, `ContactList`, `ContactForm` |
| `coop-form.tsx` | Ô sửa thông tin HTX | `CoopForm` |
| `cua-vao.tsx` | Khung trang đăng nhập, đăng ký | `CuaVao` |
| `dang-ky-htx.tsx` | Form HTX đăng ký, tải ảnh giấy tờ | `DangKyHtx` |
| `dang-ky-nha.tsx` | Form gia đình đăng ký | `DangKyNha` |
| `danh-gia.tsx` | Chấm điểm đơn đã nhận | `DanhGia` |
| `dau-trang.tsx` | Thanh trên cùng, trong suốt khi nằm trên nền tối | `DauTrang` |
| `demo-bar.tsx` | Thanh tua ngày của bản xem thử | `DemoBar` |
| `dia-chi.tsx` | Ô nhập địa chỉ | `AddressFields` |
| `dien-thoai.tsx` | Khung điện thoại chứa ảnh màn hình thật | `DienThoai` |
| `dish-picker.tsx` | Thẻ món, chọn món | `DishPicker` |
| `doc-anh.tsx` | Nút chụp ảnh để máy đọc | `ThaAnh`, `dienO` |
| `don-list.tsx` | Danh sách đơn, tìm và lọc | `DonList` |
| `farmers.tsx` | Danh sách nông hộ, luống, cấp mật khẩu | `loadFarmers`, `Farmers`, `IssueForm` |
| `form.tsx` | Khung biểu mẫu và nút gửi, hiện lỗi; câu báo khi biểu mẫu biến mất | `Submit`, `Flash`, `ActionForm` |
| `ghi-gia.tsx` | Ghi giá ngoài chợ | `GhiGia`, `DanBangGia` |
| `ghim-nha.tsx` | Nút ghim vị trí nhà | `GhimNha` |
| `gio.tsx` | Giỏ hàng trượt | `useGio`, `dongGio`, `moGio`, `bayVaoGio`, `Stepper`, `ThemGio`, `TimRau`, `GioNut`, `GioGiua`, `MonHang` |
| `hien.tsx` | Khối tự hiện khi lướt tới | `HienDan`, `ChuHien` |
| `htx-ke.tsx` | Trang Hợp tác xã: câu chuyện một đợt rau, phép tính thử | `MotDot`, `TinhUe` |
| `invite-composer.tsx` | Ô soạn lời mời, chọn nhà | `InviteComposer` |
| `keo-dong.tsx` | Tay nắm kéo xuống để đóng tấm trượt trên điện thoại | `KeoDong` |
| `log-list.tsx` | Danh sách việc đã ghi | `LogList` |
| `logo-htx.tsx` | Logo HTX, chưa có thì hiện chữ cái đầu | `LogoHtx` |
| `logo.tsx` | Logo Rau Ni: bó rau buộc lạt | `BoRau`, `Logo` |
| `luong.tsx` | Ảnh loại rau thay cho món chưa có ảnh | `DiaMon` |
| `mau-rau.ts` | Màu nền, màu chữ đi với từng loại rau | `mauRau` |
| `metrics.tsx` | Danh sách chỉ số | `MetricList` |
| `mo-theo-neo.tsx` | Mở sẵn mục theo dấu # trên đường dẫn | `MoTheoNeo` |
| `mua-lai.tsx` | Rau hay mua, một chạm vào giỏ | `MuaLai` |
| `mua-vu.tsx` | Bảng tháng nào gieo rau gì | `MuaVu` |
| `muc.ts` | Mục lục của bốn vai, ảnh đầu trang từng mục, mục cha | `NAV`, `NHOM`, `theCua`, `MORE`, `moiTrang`, `anhTrang`, `THUOC`, `mucCha` |
| `nav.tsx` | Thanh điều hướng, tìm mục, đường quay lại | `DuongVe`, `TheTrang`, `AnhDau`, `BottomNav`, `SideNav`, `TopNav` |
| `nguoi-giao-form.tsx` | Biểu mẫu người giao | `ChonKhu`, `CourierForm` |
| `nguoi-giao.tsx` | Màn hình người giao | `NguoiGiao` |
| `notices.tsx` | Danh sách thông báo | `Notices`, `NoticeCard` |
| `o-hinh.tsx` | Ô nhập có biểu tượng | `OHinh` |
| `o-ngan-hang.tsx` | Ba ô khai tài khoản ngân hàng | `ONganHang` |
| `o-so.tsx` | Ô số có nhãn: lưới, dòng, bảng | `LuoiSo`, `BangSo`, `DongSo` |
| `order-steps.tsx` | Các bước của đơn | `StatusChip`, `OrderSteps` |
| `outbox.tsx` | Việc chờ gửi khi mất mạng | `logAction`, `Outbox` |
| `password-form.tsx` | Ô đổi mật khẩu | `PasswordForm` |
| `photo-input.tsx` | Chụp, chọn ảnh, thu nhỏ trên điện thoại | `shrink`, `PhotoInput` |
| `photo.tsx` | Khung ảnh rau, món | `Photo`, `CropPhoto` |
| `plan-form.tsx` | Ô sửa kế hoạch gieo | `PlanForm` |
| `print.tsx` | Nút in | `PrintButton` |
| `prose.tsx` | Khung trang nhiều chữ | `Prose` |
| `pwa.tsx` | Bật sw.js, bật thông báo đẩy | `RegisterWorker`, `MarkRead`, `PushToggle` |
| `qr.tsx` | Vẽ mã QR | `Qr` |
| `quay.tsx` | Quầy rau: tìm, lọc, thả tim | `Sao`, `TheRauBan`, `Quay`, `NapGio` |
| `quick-log.tsx` | Các nút to ghi việc | `QuickLog` |
| `ClickSpark.tsx` | React Bits: tia khi bấm | — |
| `CountUp.tsx` | React Bits: số đếm | `CountUp` |
| `Stack.tsx` | React Bits: chồng ảnh | `Stack` |
| `refresh.tsx` | Tự làm mới trang, nút chép | `AutoRefresh`, `CopyButton` |
| `shell.tsx` | Khung chung của 4 vai: cột mục lục, đầu trang, ô trống | `Shell`, `Title`, `SoDau`, `Empty`, `Field` |
| `site-cards.tsx` | Thẻ rau, món trên website | `DishTile` |
| `site.tsx` | Khung website công khai: đầu trang, chân trang | `Site` |
| `so-chay.tsx` | Con số đếm lên khi chuyển trang | `tachSo`, `SoChay` |
| `so-tay.tsx` | Sổ tay bằng hình: dòng thời gian, đời lứa rau, thanh dự báo, lịch sử thay đổi, vòng đếm ngày | `DauViec`, `SoTay`, `DoiLuaRau`, `CacLanBao`, `LichSu`, `VongHai` |
| `soi-tem.tsx` | Tem rau cỡ lớn ở trang chủ, tự đi qua từng dòng | `SoiTem` |
| `sow-form.tsx` | Ô ghi lứa mới | `SowForm` |
| `thanh-toan.tsx` | Trang thanh toán | `ThanhToan` |
| `theo-bo-rau.tsx` | Trang Cách hoạt động: đi theo một bó rau | `TheoBoRau` |
| `theo-doi.tsx` | Khối theo dõi giao hàng trong đơn | `TheoDoi` |
| `thuc-don-tab.tsx` | Ba thẻ của mục Thực đơn | `TabThucDon` |
| `thuc-don.tsx` | Hỏi khẩu vị ba bước, thực đơn 7 ngày, giỏ rau cả tuần | `ThucDon` |
| `tien-htx.tsx` | Khoản tiền rau đang ở bước nào | `buocTien`, `truTien` |
| `tin-bao.tsx` | Danh sách tin báo, lọc theo mục | `CHU_DE`, `TinBao` |
| `tong-quan.tsx` | Ô số, danh sách việc, lịch lứa rau | `OSo`, `HangSo`, `ViecCanLam`, `DuongRau`, `CacBuocMo`, `DuongDot`, `trangThai`, `LichLua`, `MayDaLam` |
| `tra-loi.tsx` | Trả lời khách hỏi | `TraLoi` |
| `tuong-tac.tsx` | Đếm giờ khóa đơn, chọn món ở trang chủ | `DemGio`, `HomNayNauGi` |
| `voice.tsx` | Ghi bằng giọng nói | `VoiceNote` |
| `canh.ts` | Vẽ vườn 3D bằng WebGL: đất, cây, dây, thẻ, trời | `xLuong`, `moVuon` |
| `cuon-canh.ts` | Cuộn theo cảnh bằng chuột, phím, ngón tay | `useCuonCanh` |
| `luong-rau.tsx` | Sạp rau ở trang chủ: ảnh, thẻ giá, số kg còn | `LuongRau` |
| `san-khau.tsx` | Khung chứa vườn: ảnh chờ, biển số kg, tạm dừng khi khuất, thay bằng ảnh khi máy không vẽ được | `SanKhau` |
| `vu-rau.tsx` | Trang chủ: sáu đoạn chữ chạy theo tay cuộn, thước ngày | `VuRau` |
| `vuon-dung.tsx` | Vườn đứng ở một cảnh, mở đầu trang con | `VuonDung` |
| `vuon-lam.tsx` | Vườn thật của một hộ hay một HTX ở đầu trang chính | `VuonLam` |
| `weather.tsx` | Thẻ thời tiết 7 ngày | `Weather` |

### 6.6 `scripts/` — lệnh chạy tay

| Tệp | Việc | Hàm, hằng chính |
|---|---|---|
| `doc.ts` | Cho Tesseract đọc ảnh mẫu, chép ra từng dòng chữ | — |
| `ve.cjs` | Vẽ ảnh giấy tờ, nhãn thuốc giả để dạy máy. Cần Playwright | — |
| `anh-thu.mjs` | Làm ảnh nhỏ, logo cho email | — |
| `bo-cham.ts` | Tạo bảng chấm AI trong docs/cham | — |
| `cap-mat-khau.ts` | Cấp mật khẩu tạm khi điều phối quên | — |
| `cau-day.ts` | Khung câu dạy (giả định) | `KHUNG`, `soanThem`, `soanCau` |
| `chay-that.mjs` | Cài, đóng gói nếu cần, rồi mở bản thật hoặc xem thử | — |
| `day-doc-anh.ts` | Dạy và chấm mô hình đọc giấy tờ: `npm run day-doc-anh` | — |
| `day-may.ts` | Dạy và chấm mô hình: `npm run day-may` | — |
| `day-tu.ts` | Dạy và chấm mô hình nhận tên thuốc: `npm run day-tu` | — |
| `khoi-phuc.ts` | Nạp lại bản sao lưu | — |
| `kich-hoat-viec.ts` | Gọi thử một việc tự động | — |
| `kiem-thu-postgres.sh` | Kiểm thử trên PostgreSQL thật | — |
| `kiem-tra.mjs` | Chạy lần lượt kiểm kiểu, kiểm thử, đóng gói | — |
| `mo-ra-mang.mjs` | Mở tạm web trên máy ra mạng | — |
| `moi-truong.ts` | Đọc .env.local cho các lệnh | `need` |
| `sao-luu.ts` | Sao lưu ngay | — |
| `thu-ngay-hai.ts` | Thử mô hình ngày hái trên lứa giả định, nhiệt độ thật: `npm run thu-ngay-hai` | — |

---

## 7. Danh sách trang, hành động và API

### 7.1 Trang

Đường dẫn trùng với thư mục trong `src/app/`. Ví dụ `/cho/don/[id]` nằm ở `src/app/cho/don/[id]/page.tsx`.

| Đường dẫn | Nội dung | Ai xem |
|---|---|---|
| `/` | Trang chủ | ai cũng xem |
| `/rau` | Rau sắp hái | ai cũng xem |
| `/rau/[id]` | Một loại rau, món nấu được | ai cũng xem |
| `/mon` | Kho món | ai cũng xem |
| `/mon/[id]` | Cách nấu từng món | ai cũng xem |
| `/cach-hoat-dong` | Chợ chạy thế nào | ai cũng xem |
| `/hop-tac-xa` | Giới thiệu cho HTX | ai cũng xem |
| `/dieu-khoan` | Điều khoản | ai cũng xem |
| `/quyen-rieng-tu` | Quyền riêng tư | ai cũng xem |
| `/nguon-anh` | Tác giả và giấy phép ảnh | ai cũng xem |
| `/nhan/[token]` | Nguồn gốc giỏ rau, nút Đã nhận | ai có mã QR |
| `/thiet-lap` | Thiết lập lần đầu | ai có mã thiết lập |
| `/dang-nhap` | Đăng nhập (bản xem thử: chọn vai) | ai cũng xem |
| `/dang-ky` | Gia đình đăng ký | ai cũng xem |
| `/quen-mat-khau` | Nhờ điều phối cấp mật khẩu | ai cũng xem |
| `/doi-mat-khau` | Đổi mật khẩu | đã đăng nhập |
| `/tai-khoan` | Tài khoản, thông báo đẩy, đổi mật khẩu, xóa tài khoản | đã đăng nhập |
| `/thong-bao` | Hộp thông báo | đã đăng nhập |
| `/cho` | Chợ, giỏ rau | gia đình |
| `/cho/mon` | Gợi ý và chọn món | gia đình |
| `/cho/don` | Đơn của nhà | gia đình |
| `/cho/don/[id]` | Một đơn: mã chuyển khoản, các bước, thiếu rau, góp ý | gia đình |
| `/cho/goi-tuan` | Gói rau hằng tuần | gia đình |
| `/cho/nha-minh` | Địa chỉ, khẩu vị, dị ứng | gia đình |
| `/nong-ho` | Hôm nay: tổng quan, việc cần làm | nông hộ |
| `/nong-ho/gieo` | Ghi lứa mới | nông hộ |
| `/nong-ho/lua/[id]` | Một lứa: ghi việc, ngày hái | nông hộ |
| `/nong-ho/noi` | Ghi bằng giọng nói | nông hộ |
| `/nong-ho/nhat-ky` | Nhật ký | nông hộ |
| `/nong-ho/thu-chi` | Thu chi | nông hộ |
| `/nong-ho/ban-hang` | Rau đã bán, phiếu của hộ | nông hộ |
| `/nong-ho/danh-ba` | Danh bạ | nông hộ |
| `/htx` | Tổng quan HTX | quản lý HTX |
| `/htx/lua/[id]` | Một lứa, sửa dự báo | quản lý HTX |
| `/htx/phieu` | Phiếu hái, ghi số kg thật | quản lý HTX |
| `/htx/gieo` | Duyệt kế hoạch gieo | quản lý HTX |
| `/htx/da-hua` | Hàng đã hứa | quản lý HTX |
| `/htx/cuu-rau` | Rau sắp dư | quản lý HTX |
| `/htx/nong-ho` | Nông hộ, luống, cấp mật khẩu | quản lý HTX |
| `/htx/gop-y` | Góp ý của khách: đồng ý hoàn hoặc ghi lý do | quản lý HTX |
| `/htx/giao` | Người giao của HTX, giỏ đang đi, người xin giao | quản lý HTX |
| `/htx/tien` | Tiền chợ trả | quản lý HTX |
| `/htx/so-lieu` | Số liệu của HTX | quản lý HTX |
| `/htx/thay-doi` | Nhật ký thay đổi của HTX | quản lý HTX |
| `/dieu-phoi` | Tổng quan, việc cần làm | điều phối |
| `/dieu-phoi/dot/[id]` | Một đợt: đơn, tiền, khóa, chia đơn | điều phối |
| `/dieu-phoi/dot/[id]/giao` | Danh sách giao | điều phối |
| `/dieu-phoi/dot/[id]/tem` | In tem QR | điều phối |
| `/dieu-phoi/tien` | Tiền chưa rõ đơn, tiền hoàn, tiền trả HTX | điều phối |
| `/dieu-phoi/gop-y` | Trả lời góp ý | điều phối |
| `/dieu-phoi/cuu-rau` | Cứu rau | điều phối |
| `/dieu-phoi/so-lieu` | Số liệu, tải CSV | điều phối |
| `/dieu-phoi/so-sanh` | Khớp chung so với bán riêng | điều phối |
| `/dieu-phoi/thay-doi` | Nhật ký thay đổi | điều phối |
| `/dieu-phoi/quan-ly` | Chuyển sang trang Hợp tác xã | điều phối |
| `/dieu-phoi/quan-ly/htx` | Danh sách HTX | điều phối |
| `/dieu-phoi/quan-ly/htx/[id]` | Một HTX | điều phối |
| `/dieu-phoi/quan-ly/nguoi-dung` | Người dùng, cấp mật khẩu | điều phối |
| `/dieu-phoi/quan-ly/rau` | Loại rau, giá, ảnh | điều phối |
| `/dieu-phoi/quan-ly/mon` | Kho món | điều phối |
| `/dieu-phoi/quan-ly/cai-dat` | Phí giao, lịch mở đợt, quy định, nguồn tin | điều phối |
| `/dieu-phoi/quan-ly/may-chu` | Việc tự động, sao lưu | điều phối |
| `/hop-tac-xa/dang-ky` | HTX gửi đăng ký | ai cũng xem |
| `/xac-nhan-email/[ve]` | Xác nhận email | ai có thư |
| `/bo-nhan/[ve]` | Ngừng nhận tin mời mua | ai có thư |
| `/nong-ho/vu-mau` | Vụ mẫu ghi đủ | nông hộ |
| `/htx/rau` | Rau dễ hỏng, nhập sổ cũ, chỉnh ngày hái | quản lý HTX |
| `/dieu-phoi/tiep-thi` | Mời mua, tin tự động, kết quả | điều phối |
| `/dieu-phoi/tiep-thi/email` | Các thư đã soạn, đã gửi | điều phối |
| `/dieu-phoi/quan-ly/tro-ly` | Trạng thái AI | điều phối |
| `/dieu-phoi/quan-ly/dang-ky-htx` | Duyệt HTX đăng ký | điều phối |
| `/nong-ho/mua-vu` | Các lứa đang trồng | nông hộ |
| `/nong-ho/ban-tin` | Bản tin nhà nông | nông hộ |
| `/htx/ban-tin` | Bản tin nhà nông | quản lý HTX |
| `/dieu-phoi/ban-tin` | Bản tin nhà nông | điều phối |
| `/htx/lua` | Các lứa của HTX | quản lý HTX |
| `/htx/tu-dong` | Máy làm thay | quản lý HTX |
| `/htx/hoi-dap` | Trả lời khách hỏi | quản lý HTX |
| `/dieu-phoi/hoi-dap` | Trả lời, ẩn câu hỏi | điều phối |
| `/dieu-phoi/dot` | Danh sách đợt, mở đợt | điều phối |
| `/cho/thanh-toan` | Thanh toán | gia đình |
| `/cho/thuc-don` | Thực đơn cả tuần | gia đình |
| `/nong-ho/luong` | Luống của tôi: thêm, sửa, ngừng dùng | nông hộ |
| `/htx/gioi-thieu` | Logo, giấy chứng nhận, ảnh vườn, thông tin HTX | quản lý HTX |
| `/dieu-phoi/giao` | Bảng giao hàng, người giao | điều phối |
| `/dieu-phoi/quan-ly/ket-noi` | Điền khóa SePay, Ahamove, email, AI, n8n | điều phối |
| `/giao/dang-ky` | Đăng ký làm người giao | ai cũng xem |
| `/giao/[token]` | Màn hình người giao | người có đường dẫn riêng |

### 7.2 Hành động (nút bấm)

Tất cả ở `src/app/hanh-dong.ts`. Mỗi hành động: lấy người đang đăng nhập → gọi hàm trong `src/services/` → làm mới trang. Lỗi `AppError` hiện thành câu tiếng Việt ngay dưới nút.

| Nhóm | Hành động |
|---|---|
| Vào, ra, bản xem thử | `enterDemo`, `leave`, `advanceDay`, `resetDemo`, `signIn`, `signUp`, `firstSetup`, `askPassword`, `changePassword`, `signOutOthers`, `eraseAccount` |
| Thông báo | `markNoticesRead`, `savePush`, `dropPush` |
| Nông hộ và HTX | `createBatch`, `addLog`, `endBatch`, `addFinance`, `addContact`, `editForecast`, `addCommitment`, `cancelCommitment`, `startHarvest`, `finishHarvest`, `decideLeftover`, `runSowing`, `approveSowing`, `judgeSowing`, `rejectSowing`, `saveShelf`, `importOldBook`, `setDays`, `sampleBook`, `loadOldWeather`, `adoptModel`, `draftVoice`, `forgetSamples`, `teachFromVoice` |
| Gia đình | `checkout`, `toggleFavorite`, `addAddress`, `dropAddress`, `saveGate`, `askQuestion`, `answerQuestion` |
| Máy đọc ảnh, bản tin, việc máy làm thay | `readPhoto`, `addPrice`, `addPriceSheet`, `refreshNews`, `saveNews`, `saveAutoDeliver`, `reportHarvest`, `saveAuto`, `approveMany`, `saveCoopPhoto`, `cancelOrder`, `chooseIssue`, `savePlan`, `stopPlan`, `saveHousehold`, `saveEmail`, `addReview`, `receiveOrder` |
| Điều phối | `createRound`, `confirmPaid`, `confirmRefund`, `lockRound`, `startDelivery`, `draftRescue`, `sendRescue`, `writeInvite`, `sendInvite`, `sendGroup`, `dropGroup`, `runCare`, `saveMarketing`, `optOutFor`, `saveMail`, `saveSepay`, `askSepay`, `testMail`, `testAi` |
| HTX đăng ký | `sendApplication`, `decideCoopApplication`, `confirmEmail`, `stopMail` |
| Tiền, góp ý | `assignPayment`, `ignorePayment`, `recordPayout`, `saveRefundAccount`, `openComplaint`, `coopAnswer`, `appealComplaint`, `claimPayment`, `saveCoopBank`, `markSent`, `retryTransfer`, `savePayos`, `testPayos`, `openMarket`, `savePayRule`, `joinCourier`, `answerComplaint` |
| Quản lý danh mục, người dùng, cài đặt | `saveCoop`, `setCoopActive`, `saveFarmer`, `savePlot`, `saveBrand`, `saveMenu`, `menuLikes`, `saveCrop`, `saveDish`, `createStaff`, `issuePassword`, `setUserActive`, `saveBank`, `saveShop`, `saveAutoRound` |
| Giao hàng | `giaoHang`, `shareAll`, `saveCourier`, `assignShipment`, `cancelAhamove`, `returnShipment`, `pinHome`, `saveShip` |
| Kết nối | `saveAha`, `dropAha`, `testAha`, `saveAi`, `dropAi`, `saveHook`, `testHook` |

### 7.3 API

| Phương thức, đường dẫn | Ai gọi được | Làm gì |
|---|---|---|
| `GET /api/suc-khoe` | mọi người | Web còn sống không, có đọc được dữ liệu không. Dùng cho Docker và dịch vụ canh web |
| `POST /api/ngan-hang/sepay` | SePay, kèm `Authorization: Apikey <khóa>` | Nhận tin có tiền vào. Trả `{"success": true}` |
| `POST /api/tu-dong/<việc>` | kèm `Authorization: Bearer <KHOA_TU_DONG>` | Chạy một việc ở mục 5.21; `tat-ca` = làm mọi việc đã tới giờ |
| `POST /api/bo-nhan/<vé>` | hộp thư của khách | Ngừng nhận bằng nút có sẵn của Gmail. Vé có chữ ký, sửa là hỏng |
| `GET /e/<vé>`, `GET /thong-bao/<mã>` | khách bấm tin | Ghi "đã mở" rồi đưa tới đúng trang |
| `POST /api/nhat-ky` | nông hộ đã đăng nhập | Nhận việc ghi lúc mất mạng |
| `GET /api/anh/<mã>` | tùy loại ảnh | Ảnh rau, món: ai cũng xem. Ảnh nhật ký, góp ý: chỉ người liên quan |
| `GET /api/xuat/so-lieu`, `/api/xuat/du-bao` | điều phối | Tải CSV |
| `POST /api/sao-luu` | điều phối, gõ lại mật khẩu | Tải bản sao lưu |
| `GET /api/du-lieu-cua-toi` | gia đình | Khách tải dữ liệu của mình |
| `POST /api/giao-hang/ahamove` | Ahamove, kèm đầu mục `apikey` | Nhận tin chuyến giao đổi trạng thái |
| `POST /api/vi-tri` | người giao, kèm mã đường dẫn | Báo vị trí xe khi đang mang giỏ |
| `GET /giao/<mã>/cong/<chuyến>` | người giao đang mang giỏ đó | Ảnh cổng nhà |

---

## 8. Cơ sở dữ liệu

PostgreSQL, **52 bảng**. Bảng tạo từ `supabase/migrations/*.sql`, chạy tự động lúc mở web, mỗi tệp một lần (ghi ở bảng `he_thong.da_chay`, xem `src/data/migrate.ts`). Kiểu của từng cột: `src/data/types.ts`. Giờ lưu theo UTC.

| Bảng | Chứa gì | Cột chính |
|---|---|---|
| `cooperatives` | Hợp tác xã | name, address, gather_point, reserve_rate, loss_rate, phone, active, certificate, photo_id, auto, logo_id, cert |
| `farmers` | Nông hộ | cooperative_id, name, phone, active |
| `plots` | Luống đất | cooperative_id, farmer_id, name, area_m2, rest_days, active |
| `crops` | Loại rau và số liệu | name, family, days_min, days_max, base_temp, gdd_min, gdd_max, yield_kg_m2, sow_months, price_per_kg, is_assumed, active, photo_id, aliases |
| `crop_batches` | Lứa rau | cooperative_id, farmer_id, plot_id, crop_id, variety, area_m2, sown_on, expected_kg, farmer_guess_on, status, forecast_method, harvest_from, harvest_to, quarantine_until, manual_from, manual_to, manual_reason, actual_harvest_on, actual_kg |
| `farm_logs` | Nhật ký đồng | batch_id, cooperative_id, farmer_id, kind, happened_on, pesticide, quarantine_days, kg, note, photo, source, created_by, client_key |
| `finance_entries` | Thu chi của hộ | batch_id, cooperative_id, farmer_id, kind, amount, title, happened_on |
| `contacts` | Danh bạ | cooperative_id, name, kind, phone, note |
| `forecasts` | Mọi lần dự báo, để tính sai số | batch_id, cooperative_id, made_on, method, harvest_from, harvest_to, quarantine_until, is_chosen, reason, created_by |
| `commitments` | Hàng đã hứa ngoài sàn | cooperative_id, crop_id, batch_id, buyer, kg, deliver_on, status |
| `households` | Gia đình | name, size, tastes, avoid, meals_per_week, district, accepts_messages, phone, address, delivery_note, refund_account, consent_at, email, email_verified_at, email_marketing, email_consent_at, favorites, addresses, gate_photo, menu, lat, lng, refund_bank |
| `users` | Người dùng và vai | name, role, cooperative_id, farmer_id, household_id, auth_user_id, active |
| `dishes` | Kho món | name, intro, tags, allergens, self_prep, approved, photo_id |
| `dish_ingredients` | Rau trong món, rau thay | dish_id, crop_id, grams_per_person, substitute_for |
| `sale_rounds` | Đợt đặt | name, open_at, lock_at, harvest_on, deliver_on, status, locked_at, match_input |
| `weekly_plans` | Gói tuần | household_id, items, status |
| `preorders` | Đơn | round_id, household_id, weekly_plan_id, status, dish_ids, suggested_dish_ids, receipt_token, paid_at, delivered_at, cancel_reason, refund_due, refunded, paid_amount, ship_name, ship_phone, ship_address, ship_note, ship_fee, ship_way, ship_slot, ship_district, ship_lat, ship_lng |
| `preorder_items` | Dòng rau trong đơn | preorder_id, crop_id, ordered_kg, kg, price_per_kg, substituted_for |
| `allocations` | Kết quả chia đơn, có lý do | round_id, preorder_id, preorder_item_id, batch_id, cooperative_id, farmer_id, crop_id, kg, actual_kg, reason, status |
| `order_issues` | Việc chờ khách chọn | round_id, preorder_id, preorder_item_id, crop_id, kg, cause, suggest_crop_id, status, resolved_at |
| `harvest_tickets` | Phiếu hái | round_id, cooperative_id, status, gathered_at |
| `reviews` | Đánh giá | preorder_id, household_id, rating, comment, photo_id |
| `sowing_plans` | Đề xuất gieo | run_id, cooperative_id, crop_id, plot_id, farmer_id, sow_on, harvest_week, area_m2, need_kg, status, reason, batch_id, verdict, verdict_note, parts |
| `weather_daily` | Nhiệt độ mỗi ngày (id là ngày) | tmin, tmax, source |
| `audit_logs` | Nhật ký thay đổi, không sửa xóa được | at, actor_id, actor_name, cooperative_id, entity, entity_id, action, reason, kg_before, kg_after |
| `notices` | Thông báo | household_id, cooperative_id, kind, ref, title, body, status, farmer_id, for_role, link, read_at, pushed_at, marketing, why, clicked_at, mailed_at |
| `accounts` 🔒 | Số điện thoại và mật khẩu đã băm | phone, password_hash, must_change, failed, locked_until, last_login_at |
| `sessions` 🔒 | Phiên đăng nhập | user_id, device, expires_at, seen_at |
| `settings` 🔒 | Cài đặt và khóa | value |
| `payments` | Tiền vào | preorder_id, amount, method, bank_ref, memo, status, note, created_by |
| `payouts` | Tiền đã trả HTX | round_id, cooperative_id, amount, fee, note, created_by |
| `complaints` | Góp ý | preorder_id, household_id, kind, message, photo_id, status, answer, refund, closed_at, item_id, asked, stage, cooperative_id, reply_by, charged_to, decided_by, appealed |
| `photos` 🔒 | Ảnh tải lên | kind, ref, mime, data, created_by |
| `push_subscriptions` 🔒 | Máy đã bật thông báo | user_id, endpoint, p256dh, auth |
| `job_runs` 🔒 | Việc tự động đã chạy | job, ran_on, ok, detail |
| `ai_usage` 🔒 | Số lượt AI mỗi ngày | user_id, day, used |
| `campaigns` | Lời mời điều phối đã gửi | round_id, crop_id, title, body, written_by, sent, created_by |
| `emails` | Thư chờ gửi, đã gửi | household_id, notice_id, kind, marketing, to_addr, subject, content, status, tries, error, next_at, sent_at |
| `coop_crops` | Số riêng của HTX cho từng loại rau | cooperative_id, crop_id, keep_days, deliver_hours, days_min, days_max, days_note, learned, updated_at |
| `old_harvests` | Lứa trong sổ cũ | cooperative_id, crop_id, sown_on, harvested_on, kg, area_m2, created_by |
| `coop_applications` | HTX đăng ký tham gia | name, area, certificate, contact, phone, farmers, crops, note, status, answer, cooperative_id, decided_at, photos |
| `ai_calls` | Các lần gọi AI | what, model, ok, ms, error |
| `price_reports` | Giá ngoài chợ do người trong chợ ghi | crop_id, price, place, seen_on, cooperative_id, created_by, kind, source_url |
| `news_items` | Tin báo đã lấy: tiêu đề, tóm tắt, đường dẫn | source, title, summary, url, topic, published_at |
| `questions` | Khách hỏi về rau, câu trả lời | crop_id, household_id, body, answer, answered_by, cooperative_id, status, answered_at |
| `harvest_reports` | Số kg nông hộ báo đã hái | round_id, cooperative_id, farmer_id, batch_id, kg, created_by |
| `voice_samples` 🔒 | Câu nói nông hộ đồng ý cho dạy máy, không ghi ai nói | text, guess, kind |
| `couriers` | Người giao: tên, số điện thoại, khu hay chạy, mã đường dẫn, vị trí cuối | name, phone, token, active, districts, lat, lng, seen_at, cooperative_id, pending |
| `shipments` | Mỗi đơn một chuyến giao: ai giao, bước nào, mã Ahamove, ảnh lúc giao | preorder_id, round_id, household_id, carrier, courier_id, status, stop, tries, carrier_ref, carrier_name, carrier_phone, carrier_fee, carrier_error, tracking_url, proof_photo, fail_reason, updated_at, delivered_at, assigned_at, next_at, passed |
| `shipment_events` | Từng chặng của chuyến giao, khách xem được | shipment_id, household_id, status, note, by_name |
| `coop_banks` | Tài khoản nhận tiền của HTX | changed_at |
| `transfers` | Lệnh chuyển tiền: trả HTX, hoàn khách | kind, ref, cooperative_id, household_id, round_id, preorder_id, amount, fee, deducted, to_bin, to_account, to_name, status, attempts, provider_id, error, sent_at, done_at |

🔒 = chỉ máy chủ đọc được, không vai nào xem được qua lớp phân quyền.

**Ai thấy gì** (RLS trong tệp SQL; bản xem thử: `src/data/policy.ts`):
- Gia đình: thông tin nhà mình, đơn, gói tuần, góp ý, đánh giá của mình.
- Nông hộ: luống, lứa, nhật ký, thu chi của mình; danh bạ, hàng đã hứa, dự báo của HTX mình.
- Quản lý HTX: mọi thứ của HTX mình, không thấy HTX khác, không thấy địa chỉ khách.
- Điều phối: toàn bộ, trừ bảng 🔒.

**Chặn ngay trong cơ sở dữ liệu:** không sửa, không xóa được `audit_logs`; một giao dịch ngân hàng chỉ ghi một lần; mỗi HTX mỗi đợt chỉ một phiếu hái và một lần trả tiền.

**Thêm cột hay bảng:** xem mục 10, điều 13.

---

## 9. Tra cứu nhanh: lỗi ở đâu, sửa tệp nào

### Mở web
| Hiện tượng / nguyên văn lỗi | Nguyên nhân thường gặp | Xem ở đâu |
|---|---|---|
| `node` không phải lệnh | Chưa cài Node.js | Cài bản LTS ở nodejs.org |
| `Could not find a production build` | Chưa đóng gói | `npm run chay-that` tự đóng gói; hoặc `npm run build` |
| `EADDRINUSE` | Cổng 3000 đang có chương trình khác | Tắt cửa sổ cũ, hoặc đặt `PORT=3001` |
| Báo dữ liệu đang được **chương trình khác** mở | Web đang chạy ở cửa sổ khác, hoặc chưa tắt web mà chạy lệnh sao lưu | `src/data/embedded.ts` (tệp `csdl.dang-mo`) |
| Quên mã thiết lập | | Tắt web, mở lại, mã in lại trong cửa sổ lệnh |
| Trang nào cũng về `/thiet-lap` | Dữ liệu trống. Có thể đang trỏ sai `THU_MUC_DU_LIEU` hoặc `DATABASE_URL` | `accounts.ts::needsSetup`, `src/data/open.ts` |
| `[CSDL]` báo lỗi khi tạo bảng | Sửa sai tệp SQL | `src/data/migrate.ts`, `supabase/migrations/` |
| Không nối được cơ sở dữ liệu ngoài | Sai `DATABASE_URL`, thiếu chứng chỉ | `src/data/postgres.ts::PostgresDatabase`; mở `/api/suc-khoe` |

### Đăng nhập
| Hiện tượng | Xem ở đâu |
|---|---|
| Đăng nhập xong lại quay về trang đăng nhập | `DIA_CHI_WEB` có `https://` mà đang mở bằng `http://` nên cookie không lưu — `session.ts::setSession` |
| "tạm khóa 15 phút" | Sai 5 lần — `accounts.ts::signIn`. Điều phối cấp mật khẩu mới là mở khóa |
| "Bạn thử quá nhiều lần" | Chặn theo địa chỉ mạng — `accounts.ts::throttle`. Tắt mở web thì đếm lại |
| Điều phối quên mật khẩu, không còn ai cấp | `npm run cap-mat-khau -- <số điện thoại>` |
| Vào nhầm trang của vai khác | `session.ts::requireUser`, `HOME` |

### Rau, đơn, đợt
| Hiện tượng | Xem ở đâu |
|---|---|
| Chợ trống dù có lứa | Chưa có đợt mở; ngày hái của đợt không nằm trong khoảng hái của lứa; lứa đã thuộc đợt sớm hơn; còn cách ly — `src/domain/sellable.ts`, `supply.ts::loadSupply` |
| Số kg còn bán lạ | Dự phòng của HTX, hàng đã hứa, đơn đang giữ — `sellable.ts::sellableKg` |
| Không cho hái, không ghi thu hoạch được | Còn cách ly hoặc chưa tới ngày hái — `forecast.ts::canHarvest`, `rounds.ts::startHarvest`. **Đừng gỡ chỗ chặn này** |
| Đơn tự bị hủy | Tới giờ khóa mà chưa đủ tiền — `rounds.ts::lockAndMatch` |
| "giữ tối đa … kg" | Giới hạn khi chưa trả tiền — Cài đặt, `market.ts::insertOrder` |
| Chia đơn lạ | Đọc câu lý do ở trang đợt; luật ở `src/domain/matching.ts` |
| Đơn chưa tự đi giao | Phiếu hái chưa chốt, hoặc chưa tới ngày giao — `src/app/dieu-phoi/dot/[id]/page.tsx` |
| Đợt không tự khóa | Web tắt lúc đó, hoặc `TU_CHAY=tat` — `scheduler.ts::tick`, trang Việc tự động |

### Tiền
| Hiện tượng | Xem ở đâu |
|---|---|
| Đơn hiện "Mã thử, không chuyển tiền được" | Chưa khai tài khoản trong Kết nối — `settings.ts::saveBank` |
| App ngân hàng không đọc được mã | Sai ngân hàng hoặc số tài khoản — `src/domain/vietqr.ts`, `bank.ts::BANKS` |
| Tiền vào mà đơn không đổi | Xem mục "Tiền chưa rõ của đơn nào". SePay báo 401 là sai khóa. SePay không gọi được `localhost`, web phải có địa chỉ công khai — `src/app/api/ngan-hang/sepay/route.ts` |
| Tiền trả HTX trống | Đợt chưa giao xong hết — `payments.ts::payoutTable` |

### Điện thoại
| Hiện tượng | Xem ở đâu |
|---|---|
| Không bật được thông báo, không ghi được khi mất mạng | Web chưa có `https` — `src/ui/pwa.tsx`, `public/sw.js`. iPhone: thêm vào màn hình chính trước |
| Bật rồi mà không có tin | `DIA_CHI_WEB` phải là `https://…` — `notices.ts::pushPending`; xem việc `gui-thong-bao` |
| Micro không chạy | Cần `https`, trình duyệt phải hỗ trợ nhận giọng nói — `src/ui/voice.tsx` |
| Sửa `sw.js` mà máy khách vẫn dùng bản cũ | Đóng hết tab rồi mở lại; đổi tên `tinh-v1`, `trang-v1` nếu đổi cách cất |
| Trang chủ không có vườn chuyển động | Máy tắt hiệu ứng, hoặc không có WebGL 2 — `src/ui/vuon/san-khau.tsx`. Lúc đó hiện ảnh `public/vuon/canh-*.webp` |
| Ảnh rau mới không hiện | `src/ui/photo.tsx`, `photos.ts::openPhoto`, `/api/anh/<mã>` |

### Mời mua, email
| Hiện tượng | Xem ở đâu |
|---|---|
| Không gửi được lời mời | Đọc câu báo: ngoài 8–21 giờ, nhà đã nhận đủ tin, hoặc lời mời có số sai — `invite.ts::messageProblem` |
| Khách không nhận được email | Email chưa xác nhận, chưa đánh dấu nhận tin, hoặc chưa cài máy chủ thư — trang Các thư, `email.ts::mailGaps` |
| Gmail báo sai mật khẩu | Phải dùng Mật khẩu ứng dụng, không phải mật khẩu Gmail — `email.ts::mailError` |
| Nút trong thư mở sai trang | Địa chỉ web trong Kết nối, mục Email chưa đúng |
| Sổ cũ bị bỏ nhiều dòng | Đọc lý do từng dòng; thêm tên gọi khác ở trang Loại rau — `src/domain/old-book.ts` |
| "Không có quyền đọc bảng" | Trang đọc bảng 🔒 bằng `db.read`. Kiểm vai trước rồi dùng `db.system` |

### AI, thời tiết, máy chủ
| Hiện tượng | Xem ở đâu |
|---|---|
| Luôn ghi "theo luật" | Thiếu `ANTHROPIC_API_KEY`, AI lỗi, đang nghỉ 5 phút, hoặc hết lượt trong ngày — trang Trợ lý AI, `ai-log.ts`, `ai-limit.ts` |
| Dự báo không theo nhiệt độ | Không lấy được Open-Meteo; xem chi tiết việc `du-bao` trong `job_runs` — `weather.ts` |
| Việc tự động báo lỗi | Trang Việc tự động, sao lưu; dòng `[VIỆC TỰ ĐỘNG]` trong cửa sổ lệnh |
| Trang báo "có lỗi", không rõ gì | Đọc cửa sổ lệnh đang chạy web. Lỗi có lời giải thích là `AppError`, còn lại chỉ in ở máy chủ |
| Trình duyệt chặn ảnh hay mã từ nơi khác | Luật `Content-Security-Policy` ở `next.config.ts` |

---

## 10. Quy ước code và những điều không được phá

**Bảy luật nghiệp vụ** (lấy từ `CLAUDE.md`), không được gỡ dù để sửa lỗi nhanh:

1. Không cho hái trước ngày hết cách ly thuốc.
2. Không bán quá số kg còn bán. Tính số kg và ghi đơn phải nằm trong **cùng một** `db.write`.
3. AI không tự chốt đơn, không chia đơn, không quyết định gieo.
4. AI chỉ gợi ý món đã duyệt trong kho. Không nói rau chữa bệnh.
5. Mỗi HTX chỉ thấy số của mình.
6. Đổi số kg hay trạng thái đơn đều phải gọi `audit(...)`: ai, lúc nào, vì sao.
7. Dữ liệu mẫu và số giả định phải ghi rõ "giả định".

**Quy ước code:**

8. **Công thức** đặt ở `src/domain/`, không đọc cơ sở dữ liệu, và phải có test.
9. **Việc nghiệp vụ** đặt ở `src/services/`. Hàm nào cũng bắt đầu bằng `requireRole`. Lỗi cho người dùng thì gọi `fail("câu tiếng Việt")`.
10. **Đọc cho người dùng** bằng `db.read(user, …)` để có phân quyền. `db.system(…)` bỏ qua phân quyền, chỉ dùng khi đã tự kiểm tra vai.
11. **Thời gian:** lưu giờ UTC, tính ngày theo giờ Việt Nam bằng `vnDate`, `vnTime`. Lấy giờ từ `db.now()`, không dùng `new Date()`, để tua ngày và kiểm thử được.
12. **Số kg:** cộng trừ bằng gam (`grams`, `kgOf`), tránh sai số lẻ. **Tiền:** số nguyên, đơn vị đồng.
13. **Thêm bảng, cột:** tạo tệp SQL mới trong `supabase/migrations/` (tên bắt đầu bằng ngày giờ), thêm vào `src/data/types.ts`, `src/data/policy.ts`, `src/data/seed.ts`. **Không sửa tệp SQL đã chạy.** Bảng mới phải bật RLS.
14. **Thêm nút:** viết hàm nghiệp vụ → thêm hành động ở `hanh-dong.ts` → dùng `ActionForm` và `Submit`.
15. **Thêm việc tự động:** thêm vào `JOBS`, rồi vào `PLANS`. Chạy lại nhiều lần phải không sinh trùng.
16. **Chữ trên màn hình** là tiếng Việt, câu ngắn. Ưu tiên điện thoại, nút to. Ảnh rau và món là ảnh chụp thật.
17. **Không đưa lên GitHub:** `.env.local`, `.data/`, khóa, mật khẩu, dữ liệu người thật.
18. **Không ghi mật khẩu, khóa, số điện thoại** ra cửa sổ lệnh.
19. Chạy `npm run kiem-tra` trước khi đẩy code.

---

## 11. Kiểm thử

Chạy: `npm test` (449 kiểm thử). Phần nghiệp vụ chạy **hai lượt**: trên bản xem thử và trên PostgreSQL trong ứng dụng, để hai bản luôn cho cùng kết quả. Dữ liệu kiểm thử tách riêng, không đụng `.data/`. Không gọi AI thật, không gửi thông báo thật, không chuyển tiền.

| Tệp | Kiểm tra |
|---|---|
| `tests/cong-thuc.test.ts` | Ngày, số kg, dự báo, còn bán, cứu rau, kế hoạch gieo, trạng thái đơn, số liệu, VietQR |
| `tests/khop-don.test.ts` | Chia đơn: đúng ví dụ đặc tả, có lý do, 500 bộ ngẫu nhiên không vượt số kg |
| `tests/ai.test.ts` | Dị ứng bị loại trước AI, chặn lời chữa bệnh, AI hỏng thì dùng luật, hiểu câu nói |
| `tests/nghiep-vu.test.ts` | Trọn vòng đời: ghi sổ, đặt, khóa, thiếu rau, hái, giao, cứu rau, gieo, phân quyền |
| `tests/van-hanh.test.ts` | Tiền ngân hàng báo, trả HTX, góp ý, quản lý, ghi sổ mất mạng, thông báo, cài đặt |
| `tests/tai-khoan.test.ts` | Đăng ký, khóa khi dò mật khẩu, cấp lại, xóa tài khoản, đồng hồ việc tự động, sao lưu, thiết lập |
| `tests/tiep-thi.test.ts` | Chọn nhà, giới hạn tin, email, ngừng nhận, sổ cũ, HTX đăng ký, máy chủ thư và máy chủ AI giả |
| `tests/may-hoc-ngay-hai.test.ts` | Máy học ngày hái: tìm lại số thật, không nhìn trước, không đề nghị khi kém hơn, cách ly luôn thắng, HTX khác không đổi |
| `tests/ban-tin.test.ts` | Nên gieo gì, giá giữa, đọc tin, đọc giấy tờ, việc cần làm, soát hồ sơ |
| `tests/so-tay.test.ts` | Lăn một nhịp một cảnh, gom sổ theo ngày, đời lứa rau, dự báo lệch mấy ngày |
| `tests/tinh-thu.test.ts` | Phép tính thử phần rau ế |
| `tests/vuon.test.ts` | Vườn trang chủ: đúng cảnh, không hái khi còn cách ly, xếp luống theo số kg |
| `tests/giao-hang.test.ts` | Phí, chia người giao, từng chặng, theo dõi, Ahamove qua máy chủ giả, trả hàng hoàn đủ tiền |
| `tests/doc-may.test.ts` | Đọc giấy tờ, nhãn thuốc có chữ sai; tách câu nhiều việc; nhận tên thuốc |
| `tests/ket-noi.test.ts` | Khóa AI điền trên web, chuyển tin có chữ ký |
| `tests/soi-lat.test.ts` | Sợi lạt và lịch lứa mẫu ở trang Cách hoạt động |
| `tests/mua-sam.test.ts` | Giỏ, địa chỉ, ảnh cổng, hỏi đáp, máy làm thay, bản tin, bảng tổng hợp, quyền xem |
| `tests/trinh-duyet/do-giao-dien.cjs` | Dò chữ đè, nút chồng, nút xuống dòng ở năm cỡ máy. `BAM=1` thì bấm thử từng nút |
| `tests/trinh-duyet/chup-man-hinh.cjs`, `chup-huong-dan.cjs` | Chụp lại ảnh trong khung điện thoại và ảnh sách hướng dẫn |
| `tests/chung.ts`, `tests/trong.ts` | Đồ dùng chung cho kiểm thử |
| `tests/trinh-duyet/chay.sh` | Mở trình duyệt thật, bấm trọn từ web trống tới xóa tài khoản và nạp lại sao lưu |
| `tests/trinh-duyet/tiep-thi.sh` | Trình duyệt thật: cài email, nhận thư, mời mua, sổ cũ, ngừng nhận. Chỉ chạy từ 8 tới 21 giờ |

**Kiểm thử trên PostgreSQL cài riêng:** `bash scripts/kiem-thu-postgres.sh` (Linux, cần cài PostgreSQL).

**Kiểm thử bằng trình duyệt:** `npm run build` rồi `bash tests/trinh-duyet/chay.sh` (Linux hoặc macOS, cần Playwright). Đặt `THU_MUC_ANH=<thư mục>` để lưu ảnh màn hình.

**GitHub tự kiểm tra** kiểu dữ liệu, kiểm thử và đóng gói mỗi lần đẩy code: `.github/workflows/kiem-tra.yml`.

**Chưa kiểm thử được bằng máy:** chuyển khoản thật, SePay thật, AI thật, thông báo trên điện thoại thật, micro, máy ảnh quét mã. Danh sách đầy đủ ở `docs/TIEN_DO.md`.
