/** Ảnh chụp màn hình thật của chợ, để trong khung điện thoại trên website. Chụp lại bằng: node tests/trinh-duyet/chup-man-hinh.cjs */
export const MAN_HINH = {
  "cho": "Trang chợ: còn bao nhiêu kg mỗi loại rau, ngày giao và nút thêm vào giỏ",
  "thuc-don": "Thực đơn cả tuần, mỗi ngày có món và số rau cần",
  "soi-lua": "Trang một loại rau: ảnh, giá, ngày hái và nông hộ trồng",
  "don": "Đơn hàng với các bước từ lúc đặt tới lúc giao",
  "nong-ho": "Màn hình hôm nay của nông hộ: lứa đang trồng, số kg sắp hái, việc cần làm",
  "ghi-so": "Sổ một lứa rau với các nút tưới, bón phân, phun thuốc, thu hoạch",
  "noi": "Màn hình nói một câu để ghi sổ",
  "khoa-hai": "Lứa rau còn cách ly thuốc, chưa được hái",
  "phieu": "Phiếu hái của hợp tác xã, ghi từng loại rau, từng hộ, số kg",
  "tien-htx": "Sổ tiền của hợp tác xã: khoản đang giữ, khoản đã về tài khoản",
  "gieo": "Đề xuất gieo cho vụ sau, hợp tác xã duyệt từng luống",
  "dieu-phoi": "Màn hình của điều phối: đơn, tiền và việc cần làm trong ngày",
  "viec-tu-dong": "Danh sách việc máy tự làm, đang bật hay đang tắt",
} as const;
export type ManHinh = keyof typeof MAN_HINH;
