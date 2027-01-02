/** Giỏ nhiều đợt, trang rau, hỏi đáp, ảnh, báo kg, máy làm thay, bảng tổng hợp, bản tin. Chạy trên bản demo và PostgreSQL. */
import { beforeEach, describe, expect, it } from "vitest";
import type { Household } from "@/data/types";
import { addDays, vnDate } from "@/domain/dates";
import { applicationChecks, applyCoop, decideCoop, takenPhones } from "@/services/applications";
import { reportHarvest, runAuto, saveAuto } from "@/services/auto";
import { addPrice, getBulletin, refreshNews } from "@/services/bulletin";
import { coopHome, farmerHome, marketHome } from "@/services/dashboard";
import * as Farm from "@/services/farm";
import * as Market from "@/services/market";
import { openPhoto } from "@/services/photos";
import * as Plan from "@/services/planning";
import * as Rounds from "@/services/rounds";
import { saveAutoDeliver, saveNews } from "@/services/settings";
import { loadShelf } from "@/services/shelf";
import * as Shop from "@/services/shop";
import { BENCHES, START, type Bench } from "./chung";

const today = vnDate(START), H = 3, PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
describe.each(BENCHES)("mua sắm và máy làm thay trên bản %s", (_n, make) => {
  let b: Bench;
  beforeEach(async () => { b = await make(); });
  const u = (id: string) => b.user(id), boss = () => u("u-dieu-phoi"), lock = () => Rounds.lockRound(b.db, boss(), "DOT-05");
  const tickets = () => b.db.system((r) => r.list("harvest_tickets", { round_id: "DOT-05" }));
  const need = async (coop: string) => { const n: Record<string, number> = {}; for (const a of await b.db.system((r) => r.list("allocations", { round_id: "DOT-05", cooperative_id: coop, status: "active" }))) n[a.batch_id] = Math.round(((n[a.batch_id] ?? 0) + a.kg) * 1000) / 1000; return n; };
  const batch = async (id: string) => (await b.db.system((r) => r.get("crop_batches", id)))!;

  it("giỏ hai đợt thành hai đơn; một đơn hỏng thì không đơn nào được ghi", async () => {
    const count = () => b.db.system(async (r) => (await r.list("preorders", { household_id: "GD-10" })).length), n = await count();
    const a = { roundId: "DOT-05", items: [{ cropId: "cai-ngot", kg: 1 }] };
    await expect(Market.placeOrders(b.db, u("u-GD-10"), [a, { roundId: "DOT-06", items: [{ cropId: "rau-den", kg: 60 }] }])).rejects.toThrow("chỉ còn");
    expect(await count()).toBe(n);
    expect(await Market.placeOrders(b.db, u("u-GD-10"), [a, { roundId: "DOT-06", items: [{ cropId: "rau-den", kg: 1 }] }])).toHaveLength(2);
    expect(await count()).toBe(n + 2);
    await expect(Market.placeOrders(b.db, u("u-HTX-TL"), [a])).rejects.toThrow("không có quyền");
  });

  it("quầy và trang rau không lộ tên khách, tên nông hộ", async () => {
    const shelf = await loadShelf(b.db, null), story = JSON.stringify([shelf, await Shop.productStory(b.db, "cai-ngot")]);
    expect(shelf.list.length).toBeGreaterThan(0);
    for (const x of [...b.seed.households, ...b.seed.farmers]) expect(story).not.toContain(x.name);
    for (const x of b.seed.households as Household[]) if (x.phone) expect(story).not.toContain(x.phone);
  });

  it("thả tim, sổ địa chỉ, hỏi đáp", async () => {
    expect(await Shop.toggleFavorite(b.db, u("u-GD-10"), "rau-den")).toBe(true); expect(await Shop.toggleFavorite(b.db, u("u-GD-10"), "rau-den")).toBe(false);
    await expect(Shop.addAddress(b.db, u("u-GD-10"), { label: "Cơ quan", name: "A", phone: "0905111222", address: "1 Lê Lợi", district: "Hà Nội" })).rejects.toThrow("Đà Nẵng");
    await Shop.addAddress(b.db, u("u-GD-10"), { label: "Cơ quan", name: "A", phone: "0905111222", address: "1 Lê Lợi", district: "Hải Châu" });
    expect(await Shop.chosenAddress(b.db, u("u-GD-10"), "Cơ quan", "")).toMatchObject({ address: expect.stringContaining("1 Lê Lợi") });
    await Shop.askQuestion(b.db, u("u-GD-10"), "cai-ngot", "Rau có rửa trước khi giao không?");
    const q = (await b.db.system((r) => r.list("questions", { household_id: "GD-10", status: "open" })))[0];
    await expect(Shop.answerQuestion(b.db, u("u-GD-11"), q.id, "Có")).rejects.toThrow("không có quyền");
    await expect(Shop.answerQuestion(b.db, u("u-HTX-TL"), q.id, "x", true)).rejects.toThrow("không có quyền");
    await Shop.answerQuestion(b.db, u("u-HTX-TL"), q.id, "Dạ có rửa sơ.");
    expect((await Shop.productStory(b.db, "cai-ngot")).questions[0]).toMatchObject({ answer: "Dạ có rửa sơ." });
  });

  it("ảnh cổng nhà: chủ nhà xem được, điều phối chỉ xem lúc đang giao, người khác không", async () => {
    await Shop.saveGate(b.db, u("u-GD-03"), PNG);
    const id = (await b.db.system((r) => r.get("households", "GD-03")))!.gate_photo!, see = async (who: string | null) => !!(await openPhoto(b.db, who ? u(who) : null, id));
    expect([await see("u-GD-03"), await see("u-GD-04"), await see("u-HTX-TL"), await see("u-dieu-phoi"), await see(null)]).toEqual([true, false, false, false, false]);
    const o = (await b.db.system((r) => r.list("preorders", { household_id: "GD-03", round_id: "DOT-05" })))[0];
    await b.db.write((w) => w.update("preorders", o.id, { status: "delivering" })); expect(await see("u-dieu-phoi")).toBe(true);
    await Shop.saveGate(b.db, u("u-GD-03"), ""); expect(await b.db.system((r) => r.get("photos", id))).toBeNull();
  });

  it("giấy tờ HTX chỉ điều phối xem; không nhận thì xóa", async () => {
    const id = await applyCoop(b.db, { name: "HTX Mẫu", area: "Hòa Vang", certificate: "", contact: "Mẫu", phone: "0905999888", farmers: 4, crops: "cải ngọt", note: "", consent: true, photos: [{ label: "Giấy đăng ký HTX", data: PNG }] });
    const p = (await b.db.system((r) => r.get("coop_applications", id)))!.photos[0].id, see = async (who: string | null) => !!(await openPhoto(b.db, who ? u(who) : null, p));
    expect([await see(null), await see("u-GD-01"), await see("u-HTX-TL"), await see("u-dieu-phoi")]).toEqual([false, false, false, true]);
    const all = await b.db.read(boss(), (r) => r.list("coop_applications", { status: "new" })), phones = await takenPhones(b.db, all), checks = await b.db.read(boss(), (r) => applicationChecks(r, phones, all));
    expect(checks.get(id)!.filter((c) => c.must).every((c) => c.ok)).toBe(true);
    await decideCoop(b.db, boss(), { id, ok: false, answer: "Chưa đủ giấy" });
    expect(await b.db.system((r) => r.get("photos", p))).toBeNull();
  });

  it("báo kg: đúng hộ, đúng ngày, không vượt phiếu, có ghi lại", async () => {
    await lock(); const n = await need("HTX-TL"), id = Object.keys(n)[0], x = await batch(id), me = u(`u-${x.farmer_id}`), other = b.seed.users.find((y) => y.role === "farmer" && y.farmer_id !== x.farmer_id)!;
    const report = (kg: number, who = me) => reportHarvest(b.db, who, { roundId: "DOT-05", batchId: id, kg });
    await expect(report(1)).rejects.toThrow("Chưa tới ngày hái"); b.setDays(H);
    await expect(report(1, u(other.id))).rejects.toThrow("không có quyền"); await expect(report(n[id] + 0.1)).rejects.toThrow("chỉ hái số khách đã đặt");
    await report(n[id]); expect((await b.db.system((r) => r.list("audit_logs", { action: "Hộ báo đã hái" })))[0]).toMatchObject({ actor_id: me.id, kg_after: n[id] });
    await b.db.write((w) => w.update("crop_batches", id, { quarantine_until: addDays(today, H + 2), harvest_from: addDays(today, H + 2), harvest_to: addDays(today, H + 9) }));
    await expect(report(n[id])).rejects.toThrow("cách ly thuốc");
  });

  it("máy không làm gì khi chưa bật", async () => { await lock(); b.setDays(H); for (const m of ["u-HTX-TL", "u-HTX-LH"]) await saveAuto(b.db, u(m), { start: false, finish: false, keep: false }); expect((await runAuto(b.db)).did).toEqual([]); expect((await tickets()).every((t) => t.status === "new")).toBe(true); });

  it("máy tự mở, tự chốt khi đủ, tự giao phần đã đủ; hụt thì chờ HTX một giờ", async () => {
    await lock(); b.setDays(H);
    for (const m of ["u-HTX-TL", "u-HTX-LH"]) await saveAuto(b.db, u(m), { start: true, finish: true, keep: false });
    await saveAutoDeliver(b.db, boss(), true); await runAuto(b.db);
    expect((await tickets()).map((t) => t.status)).toEqual(["harvesting", "harvesting"]);
    const say = async (coop: string, minus = 0) => { for (const [id, kg] of Object.entries(await need(coop))) await reportHarvest(b.db, u(`u-${(await batch(id)).farmer_id}`), { roundId: "DOT-05", batchId: id, kg: Math.round((kg - minus) * 1000) / 1000 }); };
    await say("HTX-TL"); await say("HTX-LH", 0.1); await runAuto(b.db);
    const by = Object.fromEntries((await tickets()).map((t) => [t.cooperative_id, t.status])); expect(by).toEqual({ "HTX-TL": "gathered", "HTX-LH": "harvesting" });
    // Đơn chỉ có rau của HTX đã xong thì đi trước, đơn có rau HTX kia thì ở lại.
    const gone = await b.db.system((r) => r.list("preorders", { round_id: "DOT-05", status: "delivering" })), lines = await b.db.system((r) => r.list("allocations", { preorder_id: gone.map((o) => o.id), status: "active" }));
    expect(gone.length).toBeGreaterThan(0); expect(lines.every((a) => a.cooperative_id === "HTX-TL")).toBe(true);
    await say("HTX-LH"); await runAuto(b.db); b.setDays(H + 1); await runAuto(b.db);
    expect((await b.db.system((r) => r.list("preorders", { round_id: "DOT-05", status: "delivering" }))).length).toBeGreaterThan(0);
    expect((await b.db.system((r) => r.list("audit_logs", { entity: "harvest_ticket" }))).some((a) => a.actor_id !== "u-HTX-TL" && a.cooperative_id === "HTX-TL" && /Hệ thống/.test(a.actor_name))).toBe(true);
  });

  it("lứa còn cách ly thì máy không mở phiếu", async () => {
    await lock(); const id = Object.keys(await need("HTX-TL"))[0];
    await b.db.write((w) => w.update("crop_batches", id, { quarantine_until: addDays(today, H + 5), harvest_from: addDays(today, H + 5), harvest_to: addDays(today, H + 9) }));
    await saveAuto(b.db, u("u-HTX-TL"), { start: true, finish: true, keep: false }); b.setDays(H); await runAuto(b.db);
    expect((await tickets()).find((t) => t.cooperative_id === "HTX-TL")!.status).toBe("new");
  });

  it("duyệt nhiều luống một lượt, không duyệt được của HTX khác", async () => {
    await Plan.runSowing(b.db, u("u-HTX-TL")); const mine = await b.db.system((r) => r.list("sowing_plans", { cooperative_id: "HTX-TL", status: "proposed" }));
    expect(mine.length).toBeGreaterThan(0);
    await expect(Plan.approveMany(b.db, u("u-dieu-phoi"), [mine[0].id])).rejects.toThrow("không có quyền");
    expect((await Plan.approveMany(b.db, u("u-HTX-LH"), mine.map((p) => p.id))).ok).toBe(0);
    const r = await Plan.approveMany(b.db, u("u-HTX-TL"), mine.map((p) => p.id)); expect(r.ok).toBeGreaterThan(0); expect(r.ok + r.stuck.length).toBe(mine.length);
  });

  it("bảng tổng hợp: HTX không thấy số của HTX khác", async () => {
    const tl = JSON.stringify(await coopHome(b.db, u("u-HTX-TL"))), names = b.seed.farmers.filter((f) => f.cooperative_id === "HTX-LH").map((f) => f.name);
    for (const n of names) expect(tl).not.toContain(n);
    const f = JSON.stringify(await farmerHome(b.db, u("u-TL-1"))); for (const n of b.seed.households.map((h) => h.name)) expect(f).not.toContain(n);
    await expect(marketHome(b.db, u("u-HTX-TL"))).rejects.toThrow(); await expect(coopHome(b.db, u("u-GD-01"))).rejects.toThrow();
  });

  it("bản tin: ghi giá, gom tin, nguồn hỏng không làm hỏng nguồn khác", async () => {
    await expect(addPrice(b.db, u("u-GD-01"), { cropId: "cai-ngot", price: 20000, place: "Chợ Cồn", on: today })).rejects.toThrow("không có quyền");
    await addPrice(b.db, u("u-TL-1"), { cropId: "cai-ngot", price: 26000, place: "Chợ Cồn", on: today });
    await expect(addPrice(b.db, u("u-TL-1"), { cropId: "cai-ngot", price: 26000, place: "Chợ Cồn", on: addDays(today, 1) })).rejects.toThrow();
    await saveNews(b.db, boss(), "Báo A | https://a.example/rss\nBáo B | https://b.example/rss");
    const at = new Date().toUTCString(), get = (async (x: string) => (String(x).includes("a.example") ? new Response(`<rss><item><title>Nông dân trồng rau được mùa</title><link>https://a.example/1</link><pubDate>${at}</pubDate></item></rss>`) : new Response("", { status: 500 }))) as typeof fetch;
    const r = await refreshNews(b.db, true, get); expect(r.added).toBe(1); expect(r.bad).toHaveLength(1); expect((await refreshNews(b.db, true, get)).added).toBe(0);
    process.env.TAT_MANG = "1"; try { expect(JSON.stringify(await getBulletin(b.db, u("u-TL-1"), false))).toContain("Chợ Cồn"); } finally { delete process.env.TAT_MANG; }
  });
});
