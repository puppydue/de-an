import { describe, expect, it } from "vitest";
import * as D from "@/domain/dates";
import * as F from "@/domain/forecast";
import * as S from "@/domain/sellable";
import * as W from "@/domain/sowing";
import * as M from "@/domain/metrics";
import * as Q from "@/domain/vietqr";
import * as O from "@/domain/order-status";
import { rescueStage } from "@/domain/rescue";

describe("ngày và số kg", () => {
  it("tính ngày đúng qua tháng, giờ Việt Nam", () => {
    expect(D.addDays("2026-02-27", 3)).toBe("2026-03-02");
    expect(D.diffDays("2026-03-31", "2026-03-01")).toBe(30);
    expect(D.mondayOf("2026-03-01")).toBe("2026-02-23");
    expect(D.vnDate("2026-03-01T17:30:00Z")).toBe("2026-03-02");
    expect(D.vnTime("2026-03-02", 6)).toBe("2026-03-01T23:00:00.000Z");
    expect(D.isDate("2026-02-30")).toBe(false);
    expect(D.maxDate("2026-01-01", null)).toBe("2026-01-01");
    expect(D.monthOf("2026-11-05")).toBe(11);
    expect(D.thuNgay("2026-03-02")).toBe("Thứ hai 02/03");
  });
  it("làm tròn xuống, không báo dư", () => { expect(D.floorKg(2.79)).toBe(2.7); expect(D.floorKg(0.3)).toBe(0.3); expect(D.roundKg(0.1 + 0.2)).toBe(0.3); expect(D.soKg(1.5)).toBe("1,5 kg"); expect(D.tien(22000)).toBe("22.000đ"); });
});

describe("mục 4.1 dự báo ngày hái", () => {
  const days = F.forecastByDays("2026-03-01", 25, 30);
  it("gieo 01/03, 25–30 ngày → 26/03 đến 31/03", () => expect(days).toEqual({ from: "2026-03-26", to: "2026-03-31" }));
  it("phun 22/03 cách ly 7 ngày → sớm nhất 29/03", () => {
    const q = F.quarantineUntil([{ happened_on: "2026-03-22", quarantine_days: 7 }, { happened_on: "2026-03-10", quarantine_days: 3 }]);
    expect(q).toBe("2026-03-29");
    expect(F.resolveForecast({ days, heat: null, manual: null, quarantine: q })).toMatchObject({ from: "2026-03-29", to: "2026-03-31", method: "days" });
    expect(F.canHarvest("2026-03-28", q)).toBe(false);
    expect(F.canHarvest("2026-03-29", q)).toBe(true);
    expect(F.canHarvest("2026-03-01", null)).toBe(true);
  });
  it("cách ly dài hơn cả khoảng hái thì dời cả hai đầu", () => expect(F.resolveForecast({ days, heat: null, manual: null, quarantine: "2026-04-05" })).toMatchObject({ from: "2026-04-05", to: "2026-04-05" }));
  it("sửa tay được ưu tiên nhưng không vượt được cách ly", () => expect(F.resolveForecast({ days, heat: days, manual: { from: "2026-03-20", to: "2026-03-25" }, quarantine: "2026-03-22" })).toMatchObject({ method: "manual", from: "2026-03-22", to: "2026-03-25" }));
  it("mức 2: cộng nhiệt tới đủ ngưỡng", () => {
    expect(F.degreeDay(20, 30, 10)).toBe(15);
    expect(F.degreeDay(5, 9, 10)).toBe(0);
    const temps = Array.from({ length: 10 }, (_, i) => ({ date: D.addDays("2026-03-01", i + 1), tmin: 20, tmax: 30 }));
    expect(F.forecastByHeat("2026-03-01", temps, { base_temp: 10, gdd_min: 150, gdd_max: 300 })).toEqual({ from: "2026-03-11", to: "2026-03-21" });
    expect(F.forecastByHeat("2026-03-01", [], { base_temp: 10, gdd_min: 1, gdd_max: 2 })).toBeNull();
    expect(F.forecastByHeat("2026-03-01", [{ date: "2026-03-02", tmin: 1, tmax: 2 }], { base_temp: 10, gdd_min: 1, gdd_max: 2 })).toBeNull();
  });
  it("tiến độ lớn", () => { expect(F.growth("2026-03-01", "2026-03-11", "2026-03-06")).toBe(0.5); expect(F.growth("2026-03-01", "2026-03-11", "2026-04-06")).toBe(1); });
});

describe("mục 4.2 số kg còn bán", () => {
  it("40 kg, dự phòng 20%, đã hứa 15 → 17 kg", () => expect(S.sellableKg(40, 0.2, 15, 0)).toBe(17));
  it("trừ đơn đã nhận, không xuống dưới 0", () => { expect(S.sellableKg(40, 0.2, 15, 7.5)).toBe(9.5); expect(S.sellableKg(40, 0.2, 40, 0)).toBe(0); });
  const b = { id: "L", cropId: "x", harvestFrom: "2026-03-10", harvestTo: "2026-03-20", quarantineUntil: null, growing: true };
  it("một lứa chỉ thuộc đợt sớm nhất hái kịp", () => {
    const rounds = [{ id: "B", harvestOn: "2026-03-18" }, { id: "A", harvestOn: "2026-03-11" }, { id: "0", harvestOn: "2026-03-04" }];
    expect(S.roundForBatch(b, rounds)?.id).toBe("A");
    expect(S.roundForBatch({ ...b, quarantineUntil: "2026-03-12" }, rounds)?.id).toBe("B");
    expect(S.roundForBatch({ ...b, growing: false }, rounds)).toBeNull();
    expect(S.fitsDate(b, "2026-03-21")).toBe(false);
  });
});

describe("mục 4.4 cứu rau", () => {
  it.each([["2026-03-01", "none"], ["2026-03-03", "feature"], ["2026-03-07", "message"], ["2026-03-09", "call"], ["2026-03-10", "decide"]])("%s → %s", (today, stage) => expect(rescueStage(today, "2026-03-10", 5)).toBe(stage));
  it("hết rau thì thôi", () => expect(rescueStage("2026-03-09", "2026-03-10", 0)).toBe("none"));
});

describe("mục 4.5 kế hoạch gieo", () => {
  const demand = { weeklyPlanKg: 20, wholesaleKg: 30, looseAverageKg: 10, growingKg: 25 };
  it("ra đúng 43,75 kg và 30 m²", () => { expect(W.needToSowKg(demand, 0.2)).toBe(43.75); expect(W.areaFor(43.75, 1.5)).toBe(30); });
  it("đủ rau rồi thì không gieo; bội số chẵn không bị đội lên", () => { expect(W.needToSowKg({ ...demand, growingKg: 99 }, 0.2)).toBe(0); expect(W.areaFor(45, 1.5)).toBe(30); });
  const crop: W.SowCrop = { id: "cai", name: "Cải ngọt", family: "Họ Cải", days_min: 25, days_max: 30, yield_kg_m2: 1.5, sow_months: [3] };
  const plot = (id: string, farmer: string, last: W.SowPlot["last"] = null, area = 30): W.SowPlot => ({ id, name: id, farmerId: farmer, farmerName: farmer, areaM2: area, restDays: 7, last });
  const plan = (plots: W.SowPlot[], firstSowOn = "2026-03-02", weeks = 1) => W.planSowing({ firstSowOn, weeks, lossRate: 0.2, crops: [crop], plots, demand: () => demand });
  it("loại luống trùng họ và luống chưa nghỉ đủ, có lý do", () => {
    const r = plan([plot("P1", "A", { family: "Họ Cải", cropName: "Cải ngọt", freeFrom: "2026-01-01", growing: false }), plot("P2", "A", { family: "Họ Dền", cropName: "Rau dền", freeFrom: "2026-02-27", growing: false }), plot("P3", "A")]);
    expect(r.map((l) => [l.plotId, l.status])).toEqual([["P1", "excluded"], ["P2", "excluded"], ["P3", "proposed"]]);
    expect(r[0].reason).toContain("cùng họ cải"); expect(r[1].reason).toContain("nghỉ 7 ngày"); expect(r[2].areaM2).toBe(30);
  });
  it("trái mùa thì loại cả loại rau", () => expect(plan([plot("P1", "A")], "2026-06-01")).toMatchObject([{ status: "excluded", plotId: null }]));
  it("các hộ gieo lệch nhau một tuần", () => expect(plan([plot("P1", "A"), plot("P2", "B"), plot("P3", "C")], "2026-03-02", 3).filter((l) => l.status === "proposed").map((l) => [l.farmerId, l.sowOn])).toEqual([["A", "2026-03-02"], ["B", "2026-03-09"], ["C", "2026-03-16"]]));
  it("thiếu luống thì nói thiếu bao nhiêu", () => expect(plan([plot("P1", "A", null, 10)]).at(-1)).toMatchObject({ status: "unmet", areaM2: 20 }));
  it("mùa và tuần hái", () => { expect(W.inSeason(crop, "2026-03-02")).toBe(true); expect(W.harvestWeekOf(crop, "2026-03-02")).toBe("2026-03-30"); expect(W.plotProblem(plot("P", "A"), crop, "2026-03-02")).toBeNull(); });
});

describe("mục 6 trạng thái đơn", () => {
  it("chỉ đi theo đúng thứ tự", () => { expect(O.canMove("placed", "paid")).toBe(true); expect(O.canMove("placed", "delivered")).toBe(false); expect(O.canMove("delivered", "cancelled")).toBe(false); });
  it("hủy miễn phí trước giờ khóa", () => {
    const lock = "2026-03-05T11:00:00.000Z";
    expect(O.canCustomerCancel("paid", lock, new Date("2026-03-05T10:59:00Z"))).toBe(true);
    expect(O.canCustomerCancel("paid", lock, new Date("2026-03-05T11:00:00Z"))).toBe(false);
    expect(O.canCustomerCancel("matched", lock, new Date("2026-03-01T00:00:00Z"))).toBe(false);
  });
});

describe("mục 10 số liệu", () => {
  it("tỷ lệ", () => {
    expect(M.preorderedRate([{ actualKg: 40, preorderedKg: 30 }, { actualKg: 10, preorderedKg: 20 }])).toEqual({ part: 40, total: 50, rate: 0.8 });
    expect(M.onTimeRate([{ orderedKg: 5, deliveredOnTimeKg: 4 }, { orderedKg: 5, deliveredOnTimeKg: 5 }]).rate).toBe(0.9);
    expect(M.reorderRate(["a", "a", "b"])).toEqual({ part: 1, total: 2, rate: 0.5 });
    expect(M.suggestedRate([{ dish_ids: ["x"], suggested_dish_ids: ["x", "y"] }, { dish_ids: ["z"], suggested_dish_ids: ["y"] }]).rate).toBe(0.5);
    expect(M.ratio(0, 0).rate).toBeNull();
  });
  it("so ba cách dự báo, mẫu thiếu số thì không tính", () => {
    const w = { from: "2026-03-10", to: "2026-03-15" };
    const r = M.forecastAccuracy([{ actual: "2026-03-12", days: w, gdd: null, guess: "2026-03-14" }, { actual: "2026-03-16", days: w, gdd: { from: "2026-03-14", to: "2026-03-18" }, guess: "2026-03-10" }], 2);
    expect([r.days.rate, r.gdd, r.guess.rate]).toEqual([0.5, { part: 1, total: 1, rate: 1 }, 0.5]);
  });
  it("lấy dự báo cách ngày hái ít nhất 7 ngày", () => { const l = [{ made_on: "2026-03-01" }, { made_on: "2026-03-05" }, { made_on: "2026-03-11" }]; expect(M.forecastBefore(l, "2026-03-12", 7)?.made_on).toBe("2026-03-05"); expect(M.forecastBefore([], "2026-03-12", 7)).toBeNull(); });
  it("CSV có dấu phẩy, nháy và công thức lạ", () => expect(M.toCsv([["a,b", 'c"d', -1, "=1+1", null]])).toBe('\uFEFF"a,b","c""d",-1,\'=1+1,'));
});

it("mã VietQR đúng mã kiểm tra", () => {
  expect(Q.crc16("123456789")).toBe("29B1"); // giá trị chuẩn của CRC-16/CCITT-FALSE
  const s = Q.vietQr({ bankBin: "970436", account: "0123456789", amount: 50000, memo: "DON-ABC 1" });
  expect(s).toContain("540550000"); expect(s).toContain("DONABC 1"); expect(s.slice(-4)).toBe(Q.crc16(s.slice(0, -4)));
});
