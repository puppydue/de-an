import { describe, expect, it } from "vitest";
import { DI, lan, mocKe, NHIP_DAU, type Nhip } from "@/domain/cuon";
import { cachNay, doiLua, lechDuBao, nhomNgay, trucDuBao } from "@/domain/so-tay";
const chay = (ds: [d: number, now: number][]) => { let s: Nhip = NHIP_DAU; const ra: number[] = []; for (const [d, t] of ds) { const [n, di] = lan(s, d, t); s = n; ra.push(di); } return ra; };

describe("lăn một nhịp qua một cảnh", () => {
  it("một nấc chuột là đi một cảnh, đúng chiều", () => { expect(chay([[100, 0]])).toEqual([1]); expect(chay([[-100, 0]])).toEqual([-1]); });
  it("cả tràng tín hiệu tắt dần của bàn di chỉ tính một nhịp", () => { const trang = Array.from({ length: 90 }, (_, i): [number, number] => [120 * 0.95 ** i, i * 16]); expect(chay(trang).filter(Boolean)).toEqual([1]); });
  it("đang đi thì không nhận thêm; ngừng tay rồi lăn lại thì đi tiếp", () => { expect(chay([[100, 0], [100, 200], [100, DI + 500]])).toEqual([1, 0, 1]); });
  it("chuột bánh răng lăn đều thì đi hết cảnh này tới cảnh khác", () => { const n = chay(Array.from({ length: 30 }, (_, i): [number, number] => [100, i * 100])).filter(Boolean).length; expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(4); });
  it("mốc kế tiếp theo chiều đi", () => { expect(mocKe([0, 700, 1400], 700, 1)).toBe(1400); expect(mocKe([0, 700, 1400], 701, -1)).toBe(0); expect(mocKe([0, 700], 700, 1)).toBeNull(); });
});
describe("sổ tay thành dòng thời gian", () => {
  it("nói ngày theo cách người ta hay nói", () => { expect(cachNay("2026-12-26", "2026-12-26")).toBe("Hôm nay"); expect(cachNay("2026-12-25", "2026-12-26")).toBe("Hôm qua"); expect(cachNay("2026-12-17", "2026-12-26")).toBe("9 ngày trước"); expect(cachNay("2026-12-29", "2026-12-26")).toBe("Còn 3 ngày"); });
  it("gom theo ngày, mới đứng trước", () => expect(nhomNgay([{ d: "2026-01-01", k: 1 }, { d: "2026-01-03", k: 2 }, { d: "2026-01-01", k: 3 }], (x) => x.d)).toEqual([["2026-01-03", [{ d: "2026-01-03", k: 2 }]], ["2026-01-01", [{ d: "2026-01-01", k: 1 }, { d: "2026-01-01", k: 3 }]]]));
  it("đời lứa rau nằm gọn trong dải, đúng chỗ", () => { const d = doiLua({ sownOn: "2026-12-01", from: "2026-12-26", to: "2026-12-31" }, [{ kind: "water", on: "2026-12-03" }, { kind: "spray", on: "2026-12-11", quarantine: 7 }, { kind: "note", on: "2026-12-11" }], "2026-12-16"); expect(d.nay).toBe(50); expect(d.tuoi).toBe(15); expect(d.hai[1]).toBe(100); expect(d.viec).toHaveLength(2); expect(d.viec[1].kinds).toEqual(["spray", "note"]); expect(d.cachLy[0][0]).toBeCloseTo(33.33); expect(d.cachLy[0][1]).toBeCloseTo(56.67); });
  it("ghi việc trước ngày gieo hay quá ngày hái vẫn không tràn", () => { const d = doiLua({ sownOn: "2026-12-05", from: "2026-12-26", to: "2026-12-28" }, [{ kind: "note", on: "2026-12-01" }, { kind: "harvest", on: "2027-01-10" }], "2027-01-02"); for (const v of d.viec) { expect(v.x).toBeGreaterThanOrEqual(0); expect(v.x).toBeLessThanOrEqual(100); } });
  it("nói dự báo lệch mấy ngày", () => { const f = (made_on: string, harvest_from: string, is_chosen = true) => ({ made_on, harvest_from, is_chosen }); expect(lechDuBao([])).toBeNull(); expect(lechDuBao([f("2026-12-25", "2026-12-28"), f("2026-12-01", "2026-12-26"), f("2026-12-25", "2026-12-20", false)])).toEqual({ lech: 2, cau: "Muộn hơn 2 ngày so với lần tính đầu" }); expect(lechDuBao([f("2026-12-01", "2026-12-26")])!.lech).toBe(0); });
  it("trục dự báo chứa đủ mọi thanh và hôm nay", () => { const t = trucDuBao([{ harvest_from: "2026-12-26", harvest_to: "2027-01-01" }], "2026-12-20"); for (const d of ["2026-12-20", "2026-12-26", "2027-01-01"]) { expect(t.x(d)).toBeGreaterThan(0); expect(t.x(d)).toBeLessThan(100); } });
});
