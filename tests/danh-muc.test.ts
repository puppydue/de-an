import { describe, expect, it } from "vitest";
import { draftFromVoice } from "@/ai";
import { CROPS } from "@/config/gia-dinh";
import { am, nguonDanhMuc, thuocTrenNhan, thuocTrongCau, timThuoc } from "@/domain/danh-muc";
const noi = async (t: string) => (await draftFromVoice(null, t, "2026-12-27", CROPS)).draft.pesticide;
describe("danh mục thuốc của Bộ", () => {
  it("đủ tên và ghép đúng hoạt chất với văn bản gốc", () => { expect(nguonDanhMuc.so).toBeGreaterThan(5000); for (const [t, h] of [["Radiant", "Spinetoram"], ["Acepro", "Acetochlor"], ["Confidor", "Imidacloprid"], ["Karate", "Lambda-cyhalothrin"], ["Ridomil Gold", "Mancozeb + Metalaxyl-M"]]) expect(timThuoc(t)?.hoatChat).toBe(h); });
  it("âm Việt và tên gốc ra cùng một chuỗi", () => { expect(am("ra đi ần")).toBe(am("Radiant")); expect(am("ri đô min gôn")).toBe(am("Ridomil Gold")); expect(am("a mi ta tóp")).toBe(am("Amistar Top")); });
  it("nghe tên thuốc theo âm thì viết lại cho đúng", async () => { expect(await noi("Phun ra đi ần cho cải ngọt luống 2 cách ly 3 ngày")).toBe("Radiant"); expect(await noi("Xịt a ba ti méc luống một")).toBe("Abatimec"); expect(await noi("Tui xịt Karate 2.5EC cho rau muống")).toBe("Karate 2.5EC"); });
  it("nói hoạt chất hay thuốc dân gian thì giữ nguyên, không đổi thành thuốc khác", async () => { expect(await noi("Phun Abamectin luống hai cách ly bảy ngày")).toMatch(/abamectin/i); expect(await noi("Phun nước gừng tỏi cho cải")).toBe("nước gừng tỏi"); expect(thuocTrongCau("phun thuốc trừ sâu luống sát bờ rào")).toBeNull(); });
  it("không nói tên thuốc thì để trống, không lấy số luống làm tên", async () => { expect(await noi("Phun thuốc luống 2 cách ly 7 ngày")).toBeNull(); });
  it("sửa tên đọc sai trên nhãn; chữ lạ thì không đoán", () => { const d = (t: string, h = 2) => ({ t, h, p: 80 }); expect(thuocTrenNhan([d("THUỐC TRỪ SÂU", 1), d("C0NFID0R 200SL", 3)], null)?.ten).toBe("Confidor"); expect(thuocTrenNhan([d("Hướng dẫn sử dụng"), d("Pha 20 ml cho bình 16 lít")], null)).toBeNull(); expect(timThuoc("Xqwertzu")).toBeNull(); });
  it("chỉ gần giống thì phải có thêm bằng chứng, và không biến phân bón lá thành thuốc", () => { const d = (t: string, h = 3) => ({ t, h, p: 80 }); expect(thuocTrenNhan([d("ANIFOL K")], null)).toBeNull(); expect(thuocTrenNhan([d("PHÂN BÓN LÁ HỮU CƠ", 1), d("Super Amino Acid")], null)).toBeNull(); });
});
