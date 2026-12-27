/** Máy đọc giấy tờ và hiểu câu nói: mô hình tự huấn luyện. */
import { describe, expect, it } from "vitest";
import { draftFromVoice, readImage } from "@/ai";
import { diemAnh, moHinhAnh } from "@/ai/may-doc";
import { chamTu, chiaCau, nheThuoc } from "@/ai/may-hoc";
import { CROPS } from "@/config/gia-dinh";
import { boNhan, day, doan, docTo, khac, nhanThuoc, soCachLy, timHoatChat, type DongChu } from "@/domain/doc-may";
import { suaNghe } from "@/domain/nghe";
import { giayHtx, goiHat } from "@/domain/doc-may";
import { CROPS as RAU_THU } from "@/config/gia-dinh";
const ds = (...l: (string | [string, number])[]): DongChu[] => l.map((x) => (typeof x === "string" ? { t: x, h: 1, p: 92 } : { t: x[0], h: x[1], p: 90 }));
const NHAN_THUOC = ds("THUỐC TRỪ BỆNH", ["Movin 500 WG", 1.9], "Hoạt chất: Emamectin benzoafe 40% w/w", "Phụ gia và dung môi: vừa đủ 100%", "Công dụng: Trừ rầu nâu, bọ phần, nhện đỏ", "HƯỚNG DẪN SỬ DỤNG", "Dưa hấu: bọ trĩ, liều lượng 1,0 lít/ha", "Phun lại sau 10 ngày nếu cần", "TGCL: 5 ngàu", "NSX: 11/11/2024 HSD: 2 năm kể từ ngàu sản xuất", "Khói lượng tịnh: 450 ml");
const GIAY = ds("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", "Độc lập - Tự do - Hạnh phúc", ["GIẤY CHỨNG NHẬN ĐĂNG KÝ HỢP TÁC XÃ", 1.4], "Mã số: 4000000001", "1. Tên hơp tác xã viết băng tiếng Việt (ghi bằng chữ in hoa): HỢP TÁC XÃ RAU SẠCH HÒA MẪU", "2. Địa chi trụ sở chính: thôn Bắc Mẫu, xã Hòa Tiến, thành phố Đà Nẵng", "Điện thoại: O905 123 456", "Vốn điều lệ: 500.000.000 đồng", "Người đại diện theo pháp luật", "Họ và tên: NGUYỄN VĂN MẪU", "Chức danh: Giám đốc");

describe("đọc giấy tờ", () => {
  it("nhãn thuốc có chữ đọc sai vẫn lấy đúng, không lấy nhầm số ngày phun lại", () => expect(nhanThuoc(moHinhAnh(), NHAN_THUOC)).toEqual({ pesticide: "Movin 500 WG (Emamectin benzoate)", quarantineDays: 5, active: "Emamectin benzoate" }));
  it("số cách ly: phải thấy chữ cách ly cạnh con số, nhiều số thì lấy số lớn", () => { expect(soCachLy("Thời gian cách Iy: 7 ngay trước khi thu hoạch")).toBe(7); expect(soCachLy("Cách ly 7 - 14 ngày")).toBe(14); expect(soCachLy("Phun lại sau 10 ngày")).toBeNull(); expect(soCachLy("HSD: 24 tháng kể từ ngày sản xuất")).toBeNull(); expect(soCachLy("Cách ly: xem hướng dẫn")).toBeNull(); expect(nhanThuoc(moHinhAnh(), ds("THUỐC TRỪ SÂU", "Phun lại sau 7 ngày")).quarantineDays).toBeNull(); });
  it("giấy đăng ký HTX: nhãn đọc sai chữ vẫn điền đủ ô", async () => {
    const r = await readImage(null, "application", { mime: "image/jpeg", data: "" }, CROPS, async () => GIAY); expect(r.nham).toBeUndefined();
    expect(r.draft).toMatchObject({ name: "Hợp Tác Xã Rau Sạch Hòa Mẫu", area: "thôn Bắc Mẫu, xã Hòa Tiến, thành phố Đà Nẵng", contact: "Nguyễn Văn Mẫu", phone: "0905123456" });
  });
  it("chụp nhầm loại giấy thì nhắc", async () => { expect((await readImage(null, "label", { mime: "image/jpeg", data: "" }, CROPS, async () => GIAY)).nham).toBe("giấy đăng ký hợp tác xã"); expect((await readImage(null, "application", { mime: "image/jpeg", data: "" }, CROPS, async () => NHAN_THUOC)).nham).toBe("nhãn thuốc"); });
  it("ảnh trắng, chữ lạ thì để trống", () => { expect(docTo(moHinhAnh(), []).o).toEqual({}); expect(nhanThuoc(moHinhAnh(), [])).toEqual({ pesticide: null, quarantineDays: null, active: null }); });
  it("đồ nghề nhỏ", () => { expect(timHoatChat("Abamectln 18 g/l")).toBe("Abamectin"); expect(timHoatChat("nước cất")).toBeNull(); expect(khac("ngay", "ngau")).toBe(1); expect(boNhan("diachi", "2. Đia chỉ trụ sở chính: Tổ 5, Đà Nẵng")).toBe("Tổ 5, Đà Nẵng"); expect(boNhan("ten", "HTX Rau Mẫu")).toBe("HTX Rau Mẫu"); });
  it("bộ học: học được, dạy lại ra y như cũ", () => { const rows = [{ f: ["a", "b"], y: 0 }, { f: ["c", "d"], y: 1 }], a = day(rows, 2, 64), b = day(rows, 2, 64); expect(doan(a, ["a"])[0]).toBeGreaterThan(0.6); expect([...(a.w as Float64Array)]).toEqual([...(b.w as Float64Array)]); });
  it("mô hình đang dùng khá hơn cách cũ ở mọi ô", () => { for (const x of diemAnh.cham.o) expect(x.moi, x.ten).toBeGreaterThanOrEqual(x.cu); });
});
describe("hiểu câu nói", () => {
  it("sửa chữ nghe nhầm, không đụng chữ đúng", () => { expect(suaNghe("hái rau rền luốn 2 được 5 kí lô")).toBe("hái rau dền luống 2 được 5 ký"); for (const t of ["tưới nước luống 1", "xuống giống cải ngọt luống 2", "Hái được 20 ký cải ngọt", "chiều tới nhà bác Ba"]) expect(suaNghe(t)).toBe(t); });
  it("một câu nhiều việc thì tách, một việc thì để yên", () => {
    const c = (t: string) => chiaCau(t, CROPS); expect(c("Hái 20 ký cải ngọt luống 1 rồi tưới nước")).toEqual(["Hái 20 ký cải ngọt luống 1", "tưới nước cải ngọt luống 1"]); expect(c("tưới luống 1, luống 2 và luống 3")).toEqual(["tưới luống 1", "tưới luống 2", "tưới luống 3"]); expect(c("hái 20 ký rau muống và 5 ký rau dền")).toEqual(["hái 20 ký rau muống", "hái 5 ký rau dền"]);
    for (const t of ["Phun abamectin cho cải ngọt luống 2, cách ly 7 ngày", "gieo xong cải ngọt luống 5 rồi", "Hái được 20 ký cải ngọt"]) expect(c(t)).toEqual([t]);
  });
  it("nhận tên thuốc chưa từng dạy, không bịa khi câu chỉ nói phun thuốc", async () => { expect(nheThuoc("xịt vicid cho cải ngọt luống 2")).toBe("vicid"); expect(nheThuoc("phun thuốc cho cải ngọt")).toBeNull(); expect((await draftFromVoice(null, "hôm qua dùng abamectin trị sâu cho cải ngọt luống 2, cách ly 7 ngày", "2026-03-04", CROPS)).draft).toMatchObject({ kind: "spray", pesticide: expect.stringMatching(/abamectin/i), quarantine_days: 7, plot_number: 2, on: "2026-03-03" }); expect(chamTu.may).toBeGreaterThan(chamTu.luat); });
});
describe("bổ sung 27/12/2026", () => {
  const d = (t: string, h = 1) => ({ t, h, p: 85 });
  it("tên rau trên gói hạt mất dấu, rời chữ vẫn nhận ra", () => { for (const [t, id] of [["RAU MUÔNG", "rau-muong"], ["Rau cải n gọt", "cai-ngot"], ["MONG TƠI", "mong-toi"]]) expect(goiHat(moHinhAnh(), [d("HẠT GIỐNG"), d(t, 2), d("Độ sạch: 98%")], RAU_THU).cropId, t).toBe(id); });
  it("ngày hết hạn là ngày sau chữ hiệu lực đến, không phải ngày xa nhất", () => { expect(giayHtx(moHinhAnh(), [d("GIẤY CHỨNG NHẬN VietGAP", 2), d("Cơ sở: Hợp tác xã Rau Thử Nghiệm"), d("Ngày cấp: 15/07/2026"), d("Hiệu lực đến: 05/04/2026")], RAU_THU).certificate).toContain("05/04/2026"); });
});
