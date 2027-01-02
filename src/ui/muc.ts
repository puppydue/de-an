/** Mục lục của bốn vai: tên mục, nhóm, và ảnh nền đầu trang. Dùng chung cho cột bên trái, thanh dưới và đầu trang. */
import type { Role } from "@/data/types";
export type Muc = [href: string, label: string];
/** Bốn mục hay dùng nhất, nằm ở thanh dưới điện thoại. */
export const NAV: Record<Role, Muc[]> = {
  farmer: [["/nong-ho", "Hôm nay"], ["/nong-ho/mua-vu", "Mùa vụ"], ["/nong-ho/ban-tin", "Bản tin"], ["/nong-ho/ban-hang", "Bán hàng"]],
  manager: [["/htx", "Tổng quan"], ["/htx/phieu", "Phiếu hái"], ["/htx/lua", "Lứa rau"], ["/htx/gieo", "Kế hoạch gieo"]],
  household: [["/cho", "Chợ"], ["/cho/thuc-don", "Thực đơn"], ["/cho/don", "Đơn"], ["/cho/nha-minh", "Nhà mình"]],
  coordinator: [["/dieu-phoi", "Tổng quan"], ["/dieu-phoi/dot", "Đợt và đơn"], ["/dieu-phoi/giao", "Giao hàng"], ["/dieu-phoi/tien", "Tiền"]],
};
/** Các trang gần nhau đứng chung một mục, chuyển qua lại bằng thẻ ở đầu trang. Trang đầu là trang mở ra từ mục lục. */
export const NHOM: Muc[][] = [
  [["/nong-ho/nhat-ky", "Nhật ký"], ["/nong-ho/vu-mau", "Vụ mẫu"]],
  [["/htx/cuu-rau", "Rau chưa ai đặt"], ["/htx/da-hua", "Hàng đã hứa"]], [["/htx/nong-ho", "Nông hộ, luống"], ["/htx/rau", "Rau và sổ cũ"]], [["/htx/so-lieu", "Số liệu"], ["/htx/thay-doi", "Lịch sử thay đổi"]],
  [["/dieu-phoi/gop-y", "Góp ý"], ["/dieu-phoi/hoi-dap", "Khách hỏi"]], [["/dieu-phoi/tiep-thi", "Mời mua"], ["/dieu-phoi/cuu-rau", "Rau chưa ai đặt"]], [["/dieu-phoi/quan-ly/htx", "Đang bán"], ["/dieu-phoi/quan-ly/dang-ky-htx", "Mới đăng ký"]], [["/dieu-phoi/quan-ly/rau", "Rau và giá"], ["/dieu-phoi/quan-ly/mon", "Kho món"], ["/dieu-phoi/ban-tin", "Giá ngoài chợ"]],
  [["/dieu-phoi/so-lieu", "Số liệu"], ["/dieu-phoi/so-sanh", "So sánh cách bán"], ["/dieu-phoi/thay-doi", "Lịch sử thay đổi"]], [["/dieu-phoi/quan-ly/ket-noi", "Kết nối"], ["/dieu-phoi/quan-ly/may-chu", "Việc tự động"], ["/dieu-phoi/quan-ly/tro-ly", "Trợ lý AI"]],
];
export const theCua = (path: string) => NHOM.find((g) => g.some(([h]) => h === path)) ?? null;
/** Mục lục ngoài bốn mục chính. Mỗi nhóm trang chỉ hiện một dòng. */
export const MORE: Record<Role, [string, Muc[]][]> = {
  farmer: [["Ghi sổ", [["/nong-ho/noi", "Nói để ghi"], ["/nong-ho/gieo", "Gieo lứa mới"], ["/nong-ho/nhat-ky", "Nhật ký"]]], ["Của tôi", [["/nong-ho/luong", "Luống của tôi"], ["/nong-ho/thu-chi", "Thu chi"], ["/nong-ho/danh-ba", "Danh bạ"]]]],
  manager: [["Bán rau", [["/htx/cuu-rau", "Rau dư, khách sỉ"], ["/htx/hoi-dap", "Khách hỏi"], ["/htx/gop-y", "Góp ý"], ["/htx/giao", "Giao hàng"], ["/htx/tien", "Tiền rau"]]], ["Hợp tác xã", [["/htx/nong-ho", "Nông hộ và rau"], ["/htx/ban-tin", "Bản tin, giá rau"], ["/htx/gioi-thieu", "Trang HTX, giấy tờ"], ["/htx/tu-dong", "Máy làm thay"], ["/htx/so-lieu", "Số liệu"]]]],
  household: [],
  coordinator: [["Thiết lập", [["/dieu-phoi/quan-ly/rau", "Rau, giá và món"], ["/dieu-phoi/quan-ly/htx", "Hợp tác xã"], ["/dieu-phoi/quan-ly/cai-dat", "Luật của chợ"], ["/dieu-phoi/quan-ly/ket-noi", "Kết nối và máy"], ["/dieu-phoi/quan-ly/nguoi-dung", "Người dùng"]]], ["Theo dõi", [["/dieu-phoi/gop-y", "Góp ý, câu hỏi"], ["/dieu-phoi/tiep-thi", "Mời mua"], ["/dieu-phoi/so-lieu", "Số liệu"]]]],
};
/** Mọi trang của một vai, kể cả trang nằm trong thẻ. Dùng cho ô tìm mục. */
export const moiTrang = (role: Role): Muc[] => { const a = [...NAV[role], ...MORE[role].flatMap(([, x]) => x)]; return a.flatMap((m) => { const g = NHOM.find((x) => x[0][0] === m[0]); return g ? g.map(([h, l], i): Muc => [h, i ? l : l === "Đang bán" ? m[1] : l]) : [m]; }); };
/** Ảnh đầu trang, khớp theo đoạn đầu dài nhất của đường dẫn. */
const ANH: Record<string, string> = {
  "/nong-ho": "luong", "/nong-ho/ban-hang": "bo-rau", "/nong-ho/noi": "chup-vuon", "/nong-ho/gieo": "nay-mam", "/nong-ho/nhat-ky": "cay-non", "/nong-ho/luong": "luong", "/nong-ho/thu-chi": "cho", "/nong-ho/danh-ba": "nongdan", "/nong-ho/vu-mau": "cay-con", "/nong-ho/mua-vu": "vuon",
  "/htx": "hero", "/htx/phieu": "hai", "/htx/lua": "vuon", "/htx/gieo": "nay-mam", "/htx/cuu-rau": "bo-rau", "/htx/da-hua": "rau-muong", "/htx/hoi-dap": "cho", "/htx/tien": "cho", "/htx/gop-y": "goi-muong-tom", "/htx/giao": "bo-rau", "/htx/nong-ho": "nongdan", "/htx/rau": "cai-ngot", "/htx/tu-dong": "chup-vuon", "/htx/thay-doi": "luong",
  "/cho": "vuon", "/cho/thuc-don": "canh-chua-muong", "/cho/mon": "muong-xao-toi", "/cho/goi-tuan": "bo-rau", "/cho/don": "cho", "/cho/nha-minh": "lau-rau", "/cho/thanh-toan": "bo-rau",
  "/dieu-phoi": "cho", "/dieu-phoi/dot": "bo-rau", "/dieu-phoi/tien": "cho", "/dieu-phoi/giao": "cho", "/dieu-phoi/tiep-thi": "cai-xao-nam", "/dieu-phoi/gop-y": "goi-muong-tom", "/dieu-phoi/hoi-dap": "canh-chua-muong", "/dieu-phoi/cuu-rau": "rau-muong", "/dieu-phoi/quan-ly/htx": "nongdan", "/dieu-phoi/quan-ly/dang-ky-htx": "hero", "/dieu-phoi/quan-ly/rau": "rau-den", "/dieu-phoi/quan-ly/mon": "cai-xao-toi", "/dieu-phoi/quan-ly": "chup-vuon", "/dieu-phoi/so-lieu": "luong", "/dieu-phoi/so-sanh": "hai", "/dieu-phoi/thay-doi": "luong",
};
export const anhTrang = (path: string) => ANH[Object.keys(ANH).filter((h) => path === h || path.startsWith(h + "/")).sort((a, b) => b.length - a.length)[0]] ?? "luong";
const GOC: [string, Role][] = [["/nong-ho", "farmer"], ["/htx", "manager"], ["/cho", "household"], ["/dieu-phoi", "coordinator"]];
/** Trang con không nằm trong thanh mục: trang nào thì thuộc mục nào. */
export const THUOC: Record<string, string> = { "/cho/mon": "/cho/thuc-don", "/cho/goi-tuan": "/cho/thuc-don" };
/** Trang con thì trả về mục cha, để có đường quay lại. */
export function mucCha(path: string): Muc | null {
  const role = GOC.find(([h]) => path === h || path.startsWith(h + "/"))?.[1]; if (!role || THUOC[path]) return null;
  const all = moiTrang(role); if (all.some(([h]) => h === path)) return null;
  if (path.startsWith("/nong-ho/lua/")) return all.find(([h]) => h === "/nong-ho/mua-vu")!;
  const cha = all.filter(([h]) => path.startsWith(h + "/")).sort((a, b) => b[0].length - a[0].length)[0]; return cha && cha[0] !== NAV[role][0][0] ? cha : null;
}
