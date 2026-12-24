import { describe, expect, it } from "vitest";
import { matchOrders, matchSeparately, pickSubstitute, summarize, type MatchBasket, type MatchBatch, type MatchResult } from "@/domain/matching";

const names = { cooperative: (id: string) => ({ LH: "La Hường", TL: "Túy Loan" })[id] ?? id, crop: (id: string) => ({ cai: "Cải ngọt", muong: "Rau muống" })[id] ?? id };
const lo = (id: string, coop: string, crop: string, kg: number, to = "2026-03-20"): MatchBatch => ({ id, cooperativeId: coop, cropId: crop, sellableKg: kg, harvestTo: to });
const gio = (id: string, ...items: [string, number][]): MatchBasket => ({ id, items: items.map(([cropId, kg], i) => ({ itemId: `${id}-${i}`, cropId, kg })) });
const tong = (xs: { kg: number }[]) => Math.round(xs.reduce((s, x) => s + x.kg * 1000, 0)) / 1000;
const cua = (r: MatchResult, coop: string) => tong(r.allocations.filter((a) => a.cooperativeId === coop));

describe("mục 4.3 khớp đơn", () => {
  it("35 kg + 30 kg, 12 giỏ 5 kg → đủ 12 giỏ, không HTX nào vượt, dư 5 kg", () => {
    const batches = [lo("a", "TL", "cai", 35), lo("b", "LH", "cai", 30)], baskets = Array.from({ length: 12 }, (_, i) => gio(`g${i}`, ["cai", 5]));
    const r = matchOrders(batches, baskets, names);
    expect(summarize(batches, baskets, r)).toEqual({ orderedKg: 60, servedKg: 60, baskets: 12, fullBaskets: 12, shortageKg: 0, leftoverKg: 5 });
    expect(cua(r, "TL")).toBeLessThanOrEqual(35); expect(cua(r, "LH")).toBeLessThanOrEqual(30);
    expect(new Set(r.allocations.map((a) => a.basketId)).size).toBe(12);
    expect(r.allocations.length).toBe(12); // mỗi giỏ chỉ một HTX
    expect(r.allocations.every((a) => a.reason.length > 10)).toBe(true);
  });
  it("bằng nhau thì xếp theo mã HTX, sau đó tới nơi nhận ít hơn", () => {
    const r = matchOrders([lo("a", "TL", "cai", 20), lo("b", "LH", "cai", 20)], [gio("1", ["cai", 5]), gio("2", ["cai", 5])], names);
    expect(r.allocations.map((a) => a.cooperativeId)).toEqual(["LH", "TL"]);
    expect(r.allocations[0].reason).toContain("mã HTX"); expect(r.allocations[1].reason).toContain("ít đơn nhất (0%");
  });
  it("chia giỏ theo loại rau khi không nơi nào lo trọn", () => {
    const r = matchOrders([lo("a", "TL", "cai", 10), lo("b", "LH", "muong", 10)], [gio("1", ["cai", 2], ["muong", 3])], names);
    expect(r.allocations.map((a) => [a.cooperativeId, a.cropId, a.kg])).toEqual([["TL", "cai", 2], ["LH", "muong", 3]]);
    expect(r.allocations[0].reason).toContain("chia theo loại rau"); expect(r.shortages).toEqual([]);
  });
  it("một loại phải gom từ hai HTX, phần thiếu được ghi lại", () => {
    const r = matchOrders([lo("a", "TL", "cai", 3), lo("b", "LH", "cai", 2)], [gio("1", ["cai", 6])], names);
    expect(cua(r, "TL")).toBe(3); expect(cua(r, "LH")).toBe(2);
    expect(r.shortages).toEqual([{ basketId: "1", itemId: "1-0", cropId: "cai", kg: 1 }]);
  });
  it("đặt trước được xét trước", () => { const r = matchOrders([lo("a", "TL", "cai", 5)], [gio("som", ["cai", 4]), gio("muon", ["cai", 4])], names); expect(tong(r.allocations.filter((a) => a.basketId === "som"))).toBe(4); expect(r.shortages).toMatchObject([{ basketId: "muon", kg: 3 }]); });
  it("dư thì báo còn dư; lứa gần quá lứa hái trước", () => { const r = matchOrders([lo("tre", "TL", "cai", 5, "2026-03-25"), lo("gia", "TL", "cai", 5, "2026-03-12")], [gio("1", ["cai", 6])], names); expect(r.allocations.map((a) => [a.batchId, a.kg])).toEqual([["gia", 5], ["tre", 1]]); expect(r.leftovers).toMatchObject([{ batchId: "tre", kg: 4 }]); });
  it("không có lứa nào thì thiếu hết", () => expect(matchOrders([], [gio("1", ["cai", 2])], names).shortages).toHaveLength(1));
  it("khớp bổ sung dùng tỷ lệ đã nhận từ trước", () => expect(matchOrders([lo("a", "TL", "cai", 5), lo("b", "LH", "cai", 5)], [gio("1", ["cai", 1])], names, { TL: { openKg: 20, takenKg: 2 }, LH: { openKg: 20, takenKg: 15 } }).allocations[0].cooperativeId).toBe("TL"));
  it("500 bộ ngẫu nhiên: không vượt kg, đặt = nhận + thiếu", () => {
    let seed = 7; const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let t = 0; t < 500; t++) {
      const batches = Array.from({ length: 1 + rnd(6) }, (_, i) => lo(`b${i}`, ["LH", "TL", "X"][rnd(3)], ["cai", "muong"][rnd(2)], rnd(200) / 10));
      const baskets = Array.from({ length: rnd(15) }, (_, i) => gio(`g${i}`, ["cai", (1 + rnd(50)) / 10], ["muong", (1 + rnd(50)) / 10]));
      for (const r of [matchOrders(batches, baskets, names), matchSeparately(batches, baskets, names)]) {
        for (const b of batches) expect(tong(r.allocations.filter((a) => a.batchId === b.id))).toBeLessThanOrEqual(b.sellableKg);
        const s = summarize(batches, baskets, r);
        expect(Math.round((s.servedKg + s.shortageKg) * 1000)).toBe(Math.round(s.orderedKg * 1000));
      }
    }
  });
});
describe("so sánh với từng HTX bán riêng", () => {
  it("cùng bộ đơn, bán riêng thì thiếu", () => {
    const batches = [lo("a", "TL", "cai", 10), lo("b", "LH", "muong", 10)], baskets = [gio("1", ["cai", 2]), gio("2", ["cai", 2])];
    expect(summarize(batches, baskets, matchOrders(batches, baskets, names)).shortageKg).toBe(0);
    expect(summarize(batches, baskets, matchSeparately(batches, baskets, names)).shortageKg).toBe(2);
  });
  it("không có HTX nào mở bán", () => expect(matchSeparately([], [gio("1", ["cai", 2])], names).shortages).toHaveLength(1));
});
describe("rau thay", () => {
  const ing = [{ dish_id: "canh", crop_id: "cai" }, { dish_id: "canh", crop_id: "mongtoi" }, { dish_id: "xao", crop_id: "cai" }, { dish_id: "xao", crop_id: "muong" }, { dish_id: "khac", crop_id: "den" }];
  it("ưu tiên món khách chọn, chỉ lấy rau nấu cùng món và còn đủ", () => {
    expect(pickSubstitute("cai", 2, ["canh"], ing, { mongtoi: 3, muong: 9, den: 99 })).toBe("mongtoi");
    expect(pickSubstitute("cai", 2, [], ing, { mongtoi: 3, muong: 9 })).toBe("muong");
    expect(pickSubstitute("cai", 2, [], ing, { mongtoi: 1, den: 99 })).toBeNull();
  });
});
