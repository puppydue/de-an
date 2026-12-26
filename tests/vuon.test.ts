import { describe, expect, it } from "vitest";
import { canhTai, KICH_BAN, kieuCay, ngayVu, vuonThat, xepLuong } from "@/domain/vuon";

describe("kịch bản mảnh vườn", () => {
  it("đứng đúng cảnh khi cuộn tới đầu mỗi chặng", () => { KICH_BAN.forEach((k, i) => { const c = canhTai(i); expect(c.lon).toBeCloseTo(k.lon); expect(c.cachLy).toBeCloseTo(k.cachLy); expect(c.hai).toBeCloseTo(k.hai); c.cam.forEach((x, j) => expect(x).toBeCloseTo(k.cam[j])); }); });
  it("cuộn quá hai đầu hoặc số hỏng vẫn ra cảnh hợp lệ", () => { expect(canhTai(-3)).toEqual(canhTai(0)); expect(canhTai(99)).toEqual(canhTai(5)); expect(canhTai(NaN)).toEqual(canhTai(0)); });
  it("không bao giờ hái khi dây cách ly còn căng", () => { for (let t = 0; t <= 5; t += 0.01) { const c = canhTai(t); if (c.cachLy > 0) expect(c.hai).toBe(0); } });
  it("số ngày của vụ chỉ tăng từ lúc gieo tới lúc hái", () => { let cu = ngayVu(1); for (let t = 1; t <= 5; t += 0.05) { expect(ngayVu(t)).toBeGreaterThanOrEqual(cu); cu = ngayVu(t); } expect(ngayVu(5)).toBe(28); });
});
describe("xếp rau vào luống", () => {
  const { luong, cho } = xepLuong([{ id: "rau-muong", leftKg: 10 }, { id: "cai-ngot", leftKg: 40 }, { id: "rau-den", leftKg: 0 }]);
  it("loại còn nhiều nằm giữa, loại hết thì không có biển", () => { expect(cho).toEqual([{ i: 3, id: "cai-ngot" }, { i: 4, id: "rau-muong" }]); expect(luong[3].kieu).toBe(kieuCay("cai-ngot")); });
  it("còn ít thì luống thưa hơn nhưng không trống", () => { expect(luong[4].day).toBeLessThan(luong[3].day); expect(luong[4].day).toBeGreaterThanOrEqual(0.45); });
  it("chưa có đợt nào thì vẫn có vườn, không có biển", () => { const v = xepLuong([]); expect(v.luong).toHaveLength(7); expect(v.cho).toEqual([]); });
  it("rau lạ mượn dáng cây cải", () => expect(kieuCay("bi-ngoi")).toBe(0));
});
describe("vườn thật của một hộ", () => {
  const lua = (id: string, sownOn: string, from: string, quarantine: string | null = null) => ({ id, cropId: "cai-ngot", sownOn, from, quarantine });
  it("lứa hái trước nằm giữa, cây cao đúng tuổi", () => { const v = vuonThat([lua("L2", "2026-12-20", "2027-01-15"), lua("L1", "2026-12-01", "2026-12-26")], 1, "2026-12-26"); expect(v.luong).toHaveLength(3); expect(v.cho.find((c) => c.id === "L1")!.i).toBe(1); expect(v.luong[1].lon).toBe(1); expect(v.luong[v.cho.find((c) => c.id === "L2")!.i].lon).toBeLessThan(0.5); });
  it("chỉ luống còn cách ly mới có dây đỏ", () => { const v = vuonThat([lua("A", "2026-12-01", "2026-12-26", "2026-12-27"), lua("B", "2026-12-01", "2026-12-28", "2026-12-26")], 0, "2026-12-26"), o = (id: string) => v.luong[v.cho.find((c) => c.id === id)!.i]; expect(o("A").cachLy).toBe(true); expect(o("B").cachLy).toBe(false); });
  it("chưa có lứa nào thì là đất trống; nhiều lứa thì không quá bảy luống", () => { expect(vuonThat([], 2, "2026-12-26").luong.every((l) => l.day === 0)).toBe(true); const v = vuonThat(Array.from({ length: 12 }, (_, i) => lua(`L${i}`, "2026-12-01", "2026-12-26")), 3, "2026-12-26"); expect(v.luong).toHaveLength(7); expect(new Set(v.cho.map((c) => c.i)).size).toBe(7); });
});
