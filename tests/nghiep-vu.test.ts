import { beforeEach, describe, expect, it } from "vitest";
import { addDays, vnDate } from "@/domain/dates";
import * as Farm from "@/services/farm";
import { resolveIssue } from "@/services/issues";
import * as Market from "@/services/market";
import { getComparisons, getMetrics } from "@/services/metrics";
import * as Plan from "@/services/planning";
import * as Rescue from "@/services/rescue";
import { getSettings, saveMarketing } from "@/services/settings";
import * as Rounds from "@/services/rounds";
import { JOBS } from "@/services/jobs";
import { getSuggestions } from "@/services/suggest";
import { loadSupply } from "@/services/supply";
import { BENCHES, START, type Bench } from "./chung";

const today = vnDate(START), H = 3; // ngày hái của đợt 5 là 3 ngày sau
describe.each(BENCHES)("nghiệp vụ trên bản %s", (_n, make) => {
  let b: Bench;
  beforeEach(async () => { b = await make(); });
  const u = (id: string) => b.user(id), all = <T,>(f: Parameters<Bench["db"]["system"]>[0]) => b.db.system(f) as Promise<T>;
  const pool = (round: string, crop: string) => b.db.system(async (r) => (await loadSupply(r)).pool(round, crop).leftKg);
  const order = (hh: string, kg: number, crop = "cai-ngot", round = "DOT-05") => Market.placeOrder(b.db, u(hh), { roundId: round, items: [{ cropId: crop, kg }] });
  const get = async (id: string) => (await b.db.system((r) => r.get("preorders", id)))!;
  const pay = (id: string) => Rounds.confirmPaid(b.db, u("u-dieu-phoi"), id);
  const lock = () => Rounds.lockRound(b.db, u("u-dieu-phoi"), "DOT-05");

  it("dữ liệu mẫu đủ số lượng theo mục 8 và tổng kg khớp", async () => {
    const s = b.seed;
    expect([s.cooperatives.length, s.farmers.length, s.crops.length, s.crop_batches.length, s.dishes.length, s.households.length, s.sale_rounds.filter((r) => r.status === "done").length]).toEqual([2, 6, 4, 12, 34, 25, 4]);
    // 35 + 30 kg cải ngọt mở bán, đã đặt 20,5 kg
    expect(await pool("DOT-05", "cai-ngot")).toBe(44.5);
  });

  it("sổ tay: ghi lứa, phun thuốc thì dời ngày hái và chặn hái sớm", async () => {
    await expect(Farm.createBatch(b.db, u("u-TL-1"), { cropId: "rau-den", plotId: "TL-2-3" })).rejects.toThrow("không có quyền");
    const id = await Farm.createBatch(b.db, u("u-TL-1"), { cropId: "rau-den", plotId: "TL-1-3" });
    await expect(Farm.createBatch(b.db, u("u-TL-1"), { cropId: "rau-den", plotId: "TL-1-3" })).rejects.toThrow("đang trồng");
    await expect(Farm.addLog(b.db, u("u-TL-1"), { batchId: "L06", kind: "spray", pesticide: "Thuốc A" })).rejects.toThrow("cách ly");
    await Farm.addLog(b.db, u("u-TL-1"), { batchId: "L06", kind: "spray", pesticide: "Thuốc A", quarantineDays: 9 });
    const x = (await b.db.system((r) => r.get("crop_batches", "L06")))!;
    expect(x.harvest_from).toBe(addDays(today, 9));
    await expect(Farm.addLog(b.db, u("u-TL-1"), { batchId: "L06", kind: "harvest", kg: 5 })).rejects.toThrow("cách ly thuốc tới");
    await expect(Farm.addLog(b.db, u("u-LH-1"), { batchId: id, kind: "water" })).rejects.toThrow("không có quyền");
    expect(await all<unknown[]>((r) => r.list("forecasts", { batch_id: id }))).toHaveLength(2);
  });

  it("HTX sửa dự báo phải có lý do và được ưu tiên", async () => {
    const edit = (reason: string, who = "u-HTX-TL") => Farm.editForecast(b.db, u(who), { batchId: "L06", from: addDays(today, 5), to: addDays(today, 9), expectedKg: 50, reason });
    await expect(edit("")).rejects.toThrow("lý do");
    await expect(edit("x", "u-HTX-LH")).rejects.toThrow("không có quyền");
    await edit("Trời lạnh, rau chậm lớn");
    await b.db.write((w) => Farm.forecastAll(w, START));
    expect(await b.db.system((r) => r.get("crop_batches", "L06"))).toMatchObject({ forecast_method: "manual", harvest_from: addDays(today, 5) });
  });

  it("đặt trước giữ chỗ, hủy thì trả lại, không bán vượt", async () => {
    const id = await order("u-GD-10", 4.5);
    expect(await pool("DOT-05", "cai-ngot")).toBe(40);
    await expect(order("u-GD-11", 40.1)).rejects.toThrow("chỉ còn 40 kg");
    await expect(Market.cancelOrder(b.db, u("u-GD-11"), id)).rejects.toThrow("không phải đơn của bạn");
    await Market.cancelOrder(b.db, u("u-GD-10"), id);
    expect(await pool("DOT-05", "cai-ngot")).toBe(44.5);
    await expect(order("u-GD-10", -1)).rejects.toThrow(); await expect(order("u-GD-10", 0.05)).rejects.toThrow(); await expect(order("u-GD-10", NaN)).rejects.toThrow();
  });

  it("hai mươi người đặt cùng lúc vẫn không vượt số kg", async () => {
    const r = await Promise.allSettled(Array.from({ length: 20 }, (_, i) => order(`u-GD-${String(i + 1).padStart(2, "0")}`, 5)));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(8); // 44,5 kg chỉ đủ 8 giỏ 5 kg
    expect(await pool("DOT-05", "cai-ngot")).toBe(4.5);
  });

  it("hàng đã hứa không lấn vào phần khách đã đặt", async () => {
    const hua = (kg: number) => Farm.addCommitment(b.db, u("u-HTX-TL"), { batchId: "L06", cropId: "cai-ngot", buyer: "Quán A", kg, deliverOn: today });
    await expect(hua(36)).rejects.toThrow("chưa có người đặt");
    await hua(30);
    expect(await pool("DOT-05", "cai-ngot")).toBe(14.5);
  });

  it("qua giờ khóa thì không đặt, không hủy được", async () => {
    const id = await order("u-GD-10", 1);
    b.setDays(3);
    await expect(order("u-GD-11", 1)).rejects.toThrow("đã khóa"); await expect(Market.cancelOrder(b.db, u("u-GD-10"), id)).rejects.toThrow("không hủy được");
  });

  it("khóa đợt: đơn chưa trả tiền bị hủy, đơn đã trả được khớp hai HTX, có lý do và phiếu hái", async () => {
    const r = await lock();
    expect(r).toMatchObject({ unpaid: 1, shortages: 0 });
    const allocs = await b.db.system((x) => x.list("allocations", { round_id: "DOT-05" }));
    expect(new Set(allocs.map((a) => a.cooperative_id)).size).toBe(2);
    expect(allocs.every((a) => a.reason.length > 10)).toBe(true);
    expect(await b.db.system((x) => x.list("harvest_tickets", { round_id: "DOT-05" }))).toHaveLength(2);
    await expect(lock()).rejects.toThrow("đã khóa rồi");
    await expect(Rounds.lockRound(b.db, u("u-GD-01"), "DOT-06")).rejects.toThrow("không có quyền");
  });

  it("đi hết vòng đời đơn tới lúc giao và đánh giá", async () => {
    await lock();
    const tickets = await b.db.system((x) => x.list("harvest_tickets", { round_id: "DOT-05" })), mgr = (t: { cooperative_id: string }) => u(`u-${t.cooperative_id}`);
    await expect(Rounds.startHarvest(b.db, mgr(tickets[0]), tickets[0].id)).rejects.toThrow("Chưa tới ngày hái");
    b.setDays(H);
    await expect(Rounds.startHarvest(b.db, mgr(tickets[1]), tickets[0].id)).rejects.toThrow("không có quyền");
    await expect(Rounds.startDelivery(b.db, u("u-dieu-phoi"), "DOT-05")).rejects.toThrow("chưa gom xong");
    for (const t of tickets) {
      await Rounds.startHarvest(b.db, mgr(t), t.id);
      const sum: Record<string, number> = {};
      for (const a of await b.db.system((x) => x.list("allocations", { round_id: "DOT-05", cooperative_id: t.cooperative_id }))) sum[a.batch_id] = Math.round(((sum[a.batch_id] ?? 0) + a.kg) * 1000) / 1000;
      const k = Object.keys(sum)[0];
      await expect(Rounds.finishHarvest(b.db, mgr(t), t.id, { ...sum, [k]: sum[k] + 1 })).rejects.toThrow("chỉ hái số đã đặt");
      if (t.cooperative_id === "HTX-LH") sum[k] = Math.round((sum[k] - 0.5) * 1000) / 1000; // hái hụt nửa kg
      await Rounds.finishHarvest(b.db, mgr(t), t.id, sum);
    }
    const orders = await b.db.system((x) => x.list("preorders", { round_id: "DOT-05", status: "harvesting" }));
    expect(orders.filter((o) => o.refund_due > 0)).toHaveLength(1);
    await Rounds.startDelivery(b.db, u("u-dieu-phoi"), "DOT-05");
    const mine = orders.find((o) => o.household_id === "GD-03")!;
    await expect(Market.addReview(b.db, u("u-GD-03"), { orderId: mine.id, rating: 5, comment: "" })).rejects.toThrow("Nhận rau rồi");
    await expect(Rounds.receiveOrder(b.db, u("u-GD-04"), mine.id)).rejects.toThrow("không phải đơn của bạn");
    await Rounds.receiveOrder(b.db, u("u-GD-03"), mine.id);
    await Market.addReview(b.db, u("u-GD-03"), { orderId: mine.id, rating: 5, comment: "Tươi" });
    expect((await Market.getReceipt(b.db, mine.receipt_token))!.lines.length).toBeGreaterThan(0);
    for (const o of orders.filter((x) => x.id !== mine.id)) await Rounds.receiveOrder(b.db, u("u-dieu-phoi"), o.id);
    expect((await b.db.system((x) => x.get("sale_rounds", "DOT-05")))!.status).toBe("done");
    const kg = (await getMetrics(b.db, u("u-dieu-phoi"))).find((m) => m.name.startsWith("Kg giao đúng hẹn"))!.value;
    expect(kg.part).toBeCloseTo(kg.total - 0.5, 3);
  });

  it("dự báo dời trước khi khóa: báo khách, khách dời sang đợt sau hoặc hoàn tiền", async () => {
    // Cả hai lứa cải ngọt dời ra sau 7 ngày: 20,5 kg đã đặt bị ảnh hưởng, đợt 6 nhận được.
    for (const [m, id] of [["u-HTX-TL", "L06"], ["u-HTX-LH", "L07"]]) await Farm.editForecast(b.db, u(m), { batchId: id, from: addDays(today, H + 6), to: addDays(today, H + 9), expectedKg: 50, reason: "Lạnh" });
    const issues = await b.db.system((r) => r.list("order_issues", { status: "pending" }));
    expect(issues.reduce((s, i) => s + i.kg, 0)).toBe(20.5);
    const mine = issues.filter((i) => i.preorder_id === "DON-043")[0] ?? issues[0], o = await get(mine.preorder_id), who = u(`u-${o.household_id}`);
    await expect(resolveIssue(b.db, u("u-GD-25"), mine.id, "refund")).rejects.toThrow("không phải đơn");
    await resolveIssue(b.db, who, mine.id, "move");
    const moved = await b.db.system((r) => r.list("preorders", { household_id: o.household_id, round_id: "DOT-06" }));
    expect(moved.length).toBeGreaterThan(0); expect(moved[0].status).toBe(o.status);
    const other = issues.find((i) => i.preorder_id !== mine.preorder_id && b.seed.preorders.find((p) => p.id === i.preorder_id)!.status === "paid")!, p = await get(other.preorder_id);
    await resolveIssue(b.db, u(`u-${p.household_id}`), other.id, "refund");
    expect((await get(p.id)).refund_due).toBe(other.kg * 22000);
    await expect(resolveIssue(b.db, u(`u-${p.household_id}`), other.id, "refund")).rejects.toThrow("đã xử lý");
  });

  it("thiếu khi khóa: đề xuất rau thay, khách đồng ý mới đổi", async () => {
    await Farm.editForecast(b.db, u("u-HTX-TL"), { batchId: "L06", from: null, to: null, expectedKg: 12, reason: "Sâu" });
    await Farm.editForecast(b.db, u("u-HTX-LH"), { batchId: "L07", from: null, to: null, expectedKg: 20, reason: "Sâu" });
    const r = await lock(); // còn 4,6 + 6 kg cho 18,5 kg đã trả tiền
    expect(r.shortages).toBeGreaterThan(0);
    const pending = await b.db.system((x) => x.list("order_issues", { status: "pending" }));
    const x = pending[0], o = await get(x.preorder_id), before = await b.db.system((q) => q.list("allocations", { preorder_id: o.id }));
    expect(x.suggest_crop_id).toBeTruthy(); expect(before.some((a) => a.crop_id === x.suggest_crop_id && a.reason.includes("đồng ý"))).toBe(false);
    await resolveIssue(b.db, u(`u-${o.household_id}`), x.id, "replace");
    const after = await b.db.system((q) => q.list("allocations", { preorder_id: o.id, status: "active" }));
    expect(after.filter((a) => a.reason.includes("Khách đồng ý đổi")).reduce((s, a) => s + a.kg, 0)).toBeCloseTo(x.kg, 3);
    expect((await get(o.id)).refund_due).toBeGreaterThan(0); // rau thay rẻ hơn thì trả lại chênh lệch
    for (const s of (await b.db.system(loadSupply)).batches) expect(s.allocatedKg + s.committedKg).toBeLessThanOrEqual(s.batch.expected_kg * 0.8 + 0.001);
  });

  it("đã khớp mà lứa bị phun thuốc: rút phân bổ và báo khách", async () => {
    await lock();
    await Farm.addLog(b.db, u("u-TL-1"), { batchId: "L06", kind: "spray", pesticide: "Thuốc A", quarantineDays: 10 });
    const act = await b.db.system((r) => r.list("allocations", { round_id: "DOT-05", batch_id: "L06", status: "active" }));
    expect(act).toHaveLength(0);
    expect((await b.db.system((r) => r.list("order_issues", { round_id: "DOT-05", cause: "forecast", status: "pending" }))).length).toBeGreaterThan(0);
    // Khách không trả lời: tới lúc giao thì hoàn tiền phần thiếu
    b.setDays(H);
    for (const t of await b.db.system((r) => r.list("harvest_tickets", { round_id: "DOT-05" }))) {
      const m = u(`u-${t.cooperative_id}`), sum: Record<string, number> = {};
      for (const a of await b.db.system((x) => x.list("allocations", { round_id: "DOT-05", cooperative_id: t.cooperative_id, status: "active" }))) sum[a.batch_id] = Math.round(((sum[a.batch_id] ?? 0) + a.kg) * 1000) / 1000;
      await Rounds.startHarvest(b.db, m, t.id); await Rounds.finishHarvest(b.db, m, t.id, sum);
    }
    await Rounds.startDelivery(b.db, u("u-dieu-phoi"), "DOT-05");
    expect(await b.db.system((r) => r.list("order_issues", { round_id: "DOT-05", status: "pending" }))).toHaveLength(0);
  });

  it("gói tuần tự tạo đơn khi mở đợt, thiếu thì báo", async () => {
    const plan = await Market.savePlan(b.db, u("u-GD-12"), [{ cropId: "rau-den", kg: 1 }]);
    const r = await Rounds.createRound(b.db, u("u-dieu-phoi"), { harvestOn: addDays(today, 24), deliverOn: addDays(today, 24), lockOn: addDays(today, 23), lockHour: 18 });
    // Tới ngày đó chỉ có lứa cải ngọt L12: ba nhà gói tuần thì hai nhà cải ngọt được giữ rau.
    expect(r.planOrders).toBe(2);
    expect(await b.db.system((x) => x.list("preorders", { weekly_plan_id: plan }))).toHaveLength(0);
    expect(await b.db.system((x) => x.list("notices", { household_id: "GD-12", kind: "plan_short" }))).toHaveLength(1);
    await expect(Rounds.createRound(b.db, u("u-dieu-phoi"), { harvestOn: addDays(today, 24), deliverOn: addDays(today, 24), lockOn: addDays(today, 24), lockHour: 6 })).rejects.toThrow("trước ngày hái");
  });

  it("cứu rau: chỉ soạn tin cho nhà đồng ý nhận, bấm gửi mới gửi", async () => {
    const s = await b.db.system(getSettings); await saveMarketing(b.db, u("u-dieu-phoi"), { ...s.marketing, flows: { ...s.marketing.flows, rescue: "draft" } });
    const r = await Rescue.draftNow(b.db, u("u-dieu-phoi"));
    expect(r.drafts).toBeGreaterThan(0);
    expect((await Rescue.draftNow(b.db, u("u-dieu-phoi"))).drafts).toBe(0); // không soạn trùng
    const drafts = await b.db.system((x) => x.list("notices", { kind: "rescue", status: "draft" })), homes = new Map(b.seed.households.map((h) => [h.id, h]));
    expect(drafts.every((n) => homes.get(n.household_id!)!.accepts_messages)).toBe(true);
    expect(await Rescue.sendDrafts(b.db, u("u-dieu-phoi"), drafts[0].ref)).toBeGreaterThan(0);
  });

  it("kế hoạch gieo: đề xuất, duyệt thì có lứa mới, HTX khác không duyệt được", async () => {
    const r = await Plan.runSowing(b.db, u("u-HTX-TL"));
    expect(r.proposed).toBeGreaterThan(0);
    const lines = await b.db.system((x) => x.list("sowing_plans", { run_id: r.runId })), p = lines.find((l) => l.status === "proposed")!;
    expect(lines.some((l) => l.status === "excluded")).toBe(true);
    const ok = { id: p.id, areaM2: p.area_m2, sowOn: p.sow_on, plotId: p.plot_id! };
    await expect(Plan.approveSowing(b.db, u("u-HTX-LH"), ok)).rejects.toThrow("không có quyền");
    const batch = await Plan.approveSowing(b.db, u("u-HTX-TL"), ok);
    expect(await b.db.system((x) => x.get("crop_batches", batch))).toMatchObject({ sown_on: p.sow_on, area_m2: p.area_m2, status: "growing" });
    await expect(Plan.approveSowing(b.db, u("u-HTX-TL"), ok)).rejects.toThrow("đã xử lý");
    const q = lines.filter((l) => l.status === "proposed")[1];
    if (q) await Plan.rejectSowing(b.db, u("u-HTX-TL"), q.id, "Hộ bận");
  });

  it("mỗi HTX chỉ thấy số của mình; gia đình chỉ thấy đơn của mình", async () => {
    await lock(); await Plan.runSowing(b.db, u("u-HTX-TL")); await Plan.runSowing(b.db, u("u-HTX-LH"));
    for (const who of ["u-HTX-TL", "u-TL-1"]) await b.db.read(u(who), async (r) => {
      for (const t of ["farmers", "plots", "crop_batches", "farm_logs", "finance_entries", "contacts", "forecasts", "commitments", "allocations", "harvest_tickets", "sowing_plans"] as const) {
        const rows = await r.list(t);
        expect(rows.every((x) => x.cooperative_id === "HTX-TL"), t).toBe(true);
        if (who === "u-HTX-TL") expect(rows.length, t).toBeGreaterThan(0);
      }
      for (const t of ["preorders", "preorder_items", "households", "reviews", "weekly_plans", "order_issues"] as const) expect(await r.list(t), t).toHaveLength(0);
      expect((await r.list("users")).map((x) => x.id)).toEqual([who]);
      expect((await r.list("audit_logs")).every((x) => x.cooperative_id === "HTX-TL")).toBe(true);
      expect((await r.list("sale_rounds")).every((x) => x.match_input === null)).toBe(true);
    });
    await b.db.read(u("u-TL-1"), async (r) => expect((await r.list("crop_batches")).every((x) => x.farmer_id === "TL-1")).toBe(true));
    await b.db.read(u("u-GD-03"), async (r) => {
      expect((await r.list("preorders")).every((x) => x.household_id === "GD-03")).toBe(true); expect((await r.list("preorder_items")).length).toBeGreaterThan(0);
      for (const t of ["crop_batches", "allocations", "commitments", "farmers", "contacts", "audit_logs", "sowing_plans"] as const) expect(await r.list(t), t).toHaveLength(0);
      expect(await r.list("households")).toHaveLength(1);
    });
  });

  it("mọi thay đổi số kg đều có người, lúc, lý do", async () => {
    const id = await order("u-GD-10", 2); await pay(id); await lock();
    const logs = (await b.db.system((r) => r.list("audit_logs"))).filter((l) => l.entity_id === id);
    expect(logs.map((l) => l.action)).toEqual(expect.arrayContaining(["Đặt trước", "Mới đặt → Đã trả tiền", "Đã trả tiền → Đã khóa", "Đã khóa → Đã khớp HTX"]));
    expect(logs.every((l) => l.actor_name && l.at && l.reason)).toBe(true);
    expect(logs[0]).toMatchObject({ kg_before: 44.5, kg_after: 42.5 });
  });

  it("trang so sánh: ví dụ đặc tả đủ 12 giỏ, bán chung không thua bán riêng", async () => {
    const c = await getComparisons(b.db, u("u-dieu-phoi"));
    expect(c.find((x) => x.id === "vi-du")!.together).toMatchObject({ fullBaskets: 12, leftoverKg: 5 });
    for (const x of c) expect(x.together.servedKg).toBeGreaterThanOrEqual(x.separate.servedKg);
    await expect(getComparisons(b.db, u("u-HTX-TL"))).rejects.toThrow("không có quyền");
  });

  it("việc tự động: chạy lại không sinh trùng, khóa đơn đúng giờ", async () => {
    expect(await JOBS["du-bao"](b.db, { tmin: 21, tmax: 29 })).toMatchObject({ batches: 7 });
    await expect(JOBS["du-bao"](b.db, { tmin: 60, tmax: 20 })).rejects.toThrow("thời tiết");
    const first = await JOBS["nhac-khach"](b.db);
    expect(first.dishes).toBeGreaterThan(0); expect(await JOBS["nhac-khach"](b.db)).toEqual({ pay: 0, delivery: 0, dishes: 0 });
    const optOut = new Set(b.seed.households.filter((h) => !h.accepts_messages).map((h) => h.id));
    expect((await b.db.system((r) => r.list("notices", { kind: "dishes" }))).some((n) => optOut.has(n.household_id!))).toBe(false);
    expect((await JOBS["khoa-don"](b.db)).rounds).toHaveLength(0);
    b.setDays(2); // 9 giờ sáng ngày khóa, chưa tới 18 giờ
    expect((await JOBS["nhac-khach"](b.db)).pay).toBe(1); expect((await JOBS["khoa-don"](b.db)).rounds).toHaveLength(0);
    b.setDays(3);
    expect((await JOBS["khoa-don"](b.db)).rounds).toHaveLength(1); expect((await JOBS["khoa-don"](b.db)).rounds).toHaveLength(0);
    expect((await JOBS["ke-hoach-gieo"](b.db)).cooperatives).toHaveLength(2);
  });

  it("gợi ý món theo nhà, chỉ dùng rau còn trong đợt", async () => {
    const g = await getSuggestions(b.db, u("u-GD-03"), null);
    expect(g.picks.length).toBeGreaterThanOrEqual(3);
    const left = new Map(g.market!.offers.map((o) => [o.cropId, o.leftKg]));
    expect(g.picks.every((p) => left.get(p.cropId)! * 1000 >= p.grams)).toBe(true);
  });
});
