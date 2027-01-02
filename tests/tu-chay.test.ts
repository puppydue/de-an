/** Sàn tự chạy: khiếu nại, tiền đi, giao hàng, phiếu quá hạn, mở chợ. */
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memoOf } from "@/domain/bank";
import { askedOf, claimVerdict, freeAt, guessOrder, nextTry, pickOut, readyOrders, readySteps, sameMemo } from "@/domain/tu-chay";
import { vnDate } from "@/domain/dates";
import { runAuto } from "@/services/auto";
import { appeal, claimJob, coopAnswer, openComplaint } from "@/services/complaints";
import { courierAct, joinCourier, saveCourier, shipJob } from "@/services/delivery";
import { openMarket } from "@/services/launch";
import * as Market from "@/services/market";
import * as Pay from "@/services/payments";
import { signPayos } from "@/services/payos";
import { confirmPaid, lockRound } from "@/services/rounds";
import { getSettings, patchSettings } from "@/services/settings";
import { coopMoney, markSent, moneyJob, retryTransfer, saveCoopBank, savePayos, saveRefundBank } from "@/services/transfers";
import { BENCHES, REAL, START, type Bench } from "./chung";

const JPG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0a", K = { clientId: "client-0123456789abcdef", apiKey: "apikey-0123456789abcdef", checksum: "checksum-0123456789abcdef" };
describe("luật của sàn", () => {
  const R = { autoMax: 50000, autoTimes: 2, replyHours: 24 }, F = { kind: "damaged" as const, asked: 20000, hasPhoto: true, past: 0 };
  it("khiếu nại nhỏ có ảnh thì hoàn ngay, còn lại để người", () => {
    expect(claimVerdict(F, R).now).toBe(true); expect(claimVerdict({ ...F, hasPhoto: false }, R).now).toBe(false); expect(claimVerdict({ ...F, asked: 50001 }, R).now).toBe(false);
    expect(claimVerdict({ ...F, past: 2 }, R).now).toBe(false); expect(claimVerdict({ ...F, kind: "other" }, R).now).toBe(false); expect(claimVerdict({ ...F, kind: "late", hasPhoto: false, asked: 15000 }, R).now).toBe(true);
    expect(askedOf("damaged", 44000, 25, 15000)).toBe(11000); expect(askedOf("late", 44000, 25, 15000)).toBe(15000); expect(askedOf("other", 44000, 100, 15000)).toBe(0);
  });
  it("chọn lệnh chuyển: đủ tài khoản, trong mức, chờ 24 giờ sau khi đổi số", () => {
    const P = { holdDays: 3, maxEach: 100, maxDay: 150, bankWaitHours: 24 }, x = (id: string, amount: number, o = {}) => ({ id, amount, hasBank: true, bankChangedAt: null, ...o });
    const r = pickOut([x("a", 80), x("b", 101), x("c", 90), x("d", 60), x("e", 5, { hasBank: false }), x("f", 5, { bankChangedAt: "2026-03-04T00:00:00Z" })], 0, "2026-03-04T02:00:00Z", P);
    expect(r.go).toEqual(["a", "d"]); expect(Object.keys(r.wait).sort()).toEqual(["b", "c", "e", "f"]); expect(pickOut([x("a", 80)], 100, "2026-03-04T02:00:00Z", P).go).toEqual([]);
    expect(freeAt([], 3)).toBeNull(); expect(freeAt(["2026-03-01T00:00:00Z", "2026-03-02T00:00:00Z"], 3)).toBe("2026-03-05T00:00:00.000Z");
  });
  it("đơn đủ rau đi trước, giờ giao lại, nhận ra tiền, các bước mở chợ", () => {
    expect([...readyOrders([{ orderId: "1", coopId: "A" }, { orderId: "2", coopId: "A" }, { orderId: "2", coopId: "B" }], new Set(["A"]))]).toEqual(["1"]);
    expect(nextTry(new Date("2026-03-04T03:00:00Z"))).toBe("2026-03-04T05:00:00.000Z"); expect(nextTry(new Date("2026-03-04T10:00:00Z"))).toBe("2026-03-05T01:00:00.000Z"); expect(nextTry(new Date("2026-03-03T19:00:00Z"))).toBe("2026-03-04T01:00:00.000Z");
    const w = [{ id: "a", phone: "0905123456", due: 44000 }, { id: "b", phone: "0905999999", due: 44000 }];
    expect(guessOrder("TIEN RAU 84905123456", 44000, w)).toBe("a"); expect(guessOrder("TIEN RAU", 44000, w)).toBeNull(); expect(guessOrder("0905123456", 43000, w)).toBeNull(); expect(guessOrder("0905123456", 44000, [...w, { ...w[0], id: "c" }])).toBeNull();
    expect(sameMemo("FT26 Lan chuyển tiền rau", "ft26 lan chuyen tien RAU.")).toBe(true); expect(sameMemo("rau", "tien rau")).toBe(false);
    const s = readySteps({ crops: 4, coops: 0, plots: 0, hub: true, bank: false, bankAuto: false, payOut: false, coopBanks: 0, couriers: 1, ahamove: false }); expect(s.filter((x) => x.must && !x.ok).map((x) => x.key)).toEqual(["htx", "bank"]);
  });
  it("ký payOS đúng cách của thư viện chính thức", () => expect(signPayos("k", { b: 2, a: "x y", c: ["rau"] })).toBe(createHmac("sha256", "k").update(`a=x%20y&b=2&c=${encodeURIComponent('["rau"]')}`).digest("hex")));
});

describe.each(BENCHES)("sàn tự chạy trên bản %s", (_n, make) => {
  let b: Bench; beforeEach(async () => { b = await make(); });
  const u = (id: string) => b.user(id), boss = () => u("u-dieu-phoi"), one = async (id: string) => (await b.db.system((r) => r.get("preorders", id)))!, H = 3;
  const order = (hh: string, kg = 2, crop = "cai-ngot") => Market.placeOrder(b.db, u(hh), { roundId: "DOT-05", items: [{ cropId: crop, kg }] });
  const fast = () => b.db.write(async (w) => { for (const b2 of await w.list("crop_batches", { status: "growing" })) if (b2.quarantine_until) await w.update("crop_batches", b2.id, { quarantine_until: null }); });
  /** Khóa, hái, giao xong cả đợt 5 mà không ai bấm gì ngoài xác nhận tiền. */
  const run = async (ids: string[]) => {
    await fast(); for (const id of ids) await confirmPaid(b.db, boss(), id); await lockRound(b.db, boss(), "DOT-05"); b.setDays(H); await runAuto(b.db);
    await b.db.write(async (w) => { for (const a of await w.list("allocations", { round_id: "DOT-05", status: "active" })) { const id = `DOT-05:${a.batch_id}`, old = await w.get("harvest_reports", id), t = (await b.db.now()).toISOString(); if (old) await w.update("harvest_reports", id, { kg: Math.round((old.kg + a.kg) * 1000) / 1000 }); else await w.insert("harvest_reports", { id, round_id: "DOT-05", cooperative_id: a.cooperative_id, farmer_id: a.farmer_id, batch_id: a.batch_id, kg: a.kg, created_by: "x", created_at: t }); } });
    await runAuto(b.db); await runAuto(b.db); await shipJob(b.db);
    for (const c of await b.db.system((r) => r.list("couriers", { active: true }))) { const mine = await b.db.system((r) => r.list("shipments", { courier_id: c.id })); if (!mine.length) continue; await courierAct(b.db, c.token, { id: "", act: "lay-het" }); for (const s of mine) await courierAct(b.db, c.token, { id: s.id, act: "xong" }); }
  };

  it("từ lúc khóa tới lúc khách nhận: không ai phải bấm", async () => {
    const id = await order("u-GD-10"); await run([id]); expect((await one(id)).status).toBe("delivered"); expect((await b.db.system((r) => r.get("sale_rounds", "DOT-05")))!.status).toBe("done");
  });
  it("khiếu nại: nhỏ thì hoàn ngay và trừ tiền HTX, lớn thì HTX trả lời, im lặng là hoàn", async () => {
    const [x, y, z] = [await order("u-GD-10"), await order("u-GD-11", 6), await order("u-GD-12", 6)]; await run([x, y, z]); const claim = (id: string) => b.db.system(async (r) => (await r.list("complaints", { preorder_id: id })).at(-1)!);
    await openComplaint(b.db, u("u-GD-10"), { orderId: x, kind: "damaged", message: "Dập lá", photo: JPG, share: 50 }); const c = await claim(x); expect(c).toMatchObject({ status: "closed", decided_by: "may", refund: 22000 }); expect(c.charged_to).toBe(c.cooperative_id); expect((await one(x)).refund_due).toBe(22000);
    await openComplaint(b.db, u("u-GD-11"), { orderId: y, kind: "missing", message: "Thiếu nhiều", photo: JPG, share: 50 }); const d = await claim(y); expect(d).toMatchObject({ status: "open", stage: "coop", asked: 66000 }); const mgr = u(`u-${d.cooperative_id}`), other = u(d.cooperative_id === "HTX-TL" ? "u-HTX-LH" : "u-HTX-TL");
    expect(await b.db.read(mgr, (r) => r.list("complaints"))).not.toHaveLength(0); expect((await b.db.read(other, (r) => r.list("complaints"))).some((k) => k.id === d.id)).toBe(false); await expect(coopAnswer(b.db, other, { id: d.id, agree: true, answer: "" })).rejects.toThrow("không có quyền");
    await expect(coopAnswer(b.db, mgr, { id: d.id, agree: false, answer: "" })).rejects.toThrow("lý do"); await coopAnswer(b.db, mgr, { id: d.id, agree: false, answer: "Cân đủ, có ảnh" }); expect(await claim(y)).toMatchObject({ status: "closed", refund: 0, decided_by: "htx" });
    await expect(appeal(b.db, u("u-GD-10"), d.id)).rejects.toThrow("của bạn"); await appeal(b.db, u("u-GD-11"), d.id); expect(await claim(y)).toMatchObject({ status: "open", stage: "market", appealed: true });
    await openComplaint(b.db, u("u-GD-12"), { orderId: z, kind: "damaged", message: "Hư hết", photo: "", share: 100 }); expect(await claimJob(b.db)).toBe(0); b.setDays(H + 1.1); expect(await claimJob(b.db)).toBe(1); expect(await claim(z)).toMatchObject({ status: "closed", decided_by: "qua-han", refund: 132000 });
  });
  it("tiền về HTX: giữ hết hạn khiếu nại mới lập lệnh, trừ tiền hoàn, chưa khai tài khoản thì nhắc đúng HTX", async () => {
    const id = await order("u-GD-10"); await run([id]); await openComplaint(b.db, u("u-GD-10"), { orderId: id, kind: "damaged", message: "Dập", photo: JPG, share: 50 });
    const now = async () => b.db.now(), mine = async () => { const t = await now(); return (await b.db.system((r) => coopMoney(r, t))).filter((m) => m.round.id === "DOT-05"); }; expect((await mine()).every((m) => m.state === "hold")).toBe(true); const hit = (await mine()).find((m) => m.deducted > 0)!; expect(hit.net).toBe(hit.gross - hit.fee - 22000);
    await moneyJob(b.db); expect((await b.db.system((r) => r.list("transfers", { kind: "coop" }))).some((t) => t.round_id === "DOT-05")).toBe(false);
    b.setDays(H + 3.1); await moneyJob(b.db); const t = (await b.db.system((r) => r.list("transfers", { ref: `DOT-05:${hit.coop.id}` })))[0]; expect(t).toMatchObject({ amount: hit.net, deducted: 22000, status: "waiting" });
    await moneyJob(b.db); expect(await b.db.system((r) => r.list("transfers", { ref: t.ref }))).toHaveLength(1); expect((await b.db.system((r) => r.list("notices", { kind: "need_bank", cooperative_id: hit.coop.id }))).length).toBeGreaterThan(0);
    expect((await b.db.read(u(hit.coop.id === "HTX-TL" ? "u-HTX-LH" : "u-HTX-TL"), (r) => r.list("transfers"))).some((x) => x.cooperative_id === hit.coop.id)).toBe(false);
    await expect(markSent(b.db, u("u-HTX-TL"), [t.id])).rejects.toThrow("không có quyền"); await markSent(b.db, boss(), [t.id]); await markSent(b.db, boss(), [t.id]); expect(await b.db.system((r) => r.list("payouts", { round_id: "DOT-05", cooperative_id: hit.coop.id }))).toHaveLength(1);
  });
  it("tiền hoàn trừ vào đơn sau; khách quên ghi mã thì tự nhận được tiền", async () => {
    const a = await order("u-GD-10"); await Pay.receiveBank(b.db, { ref: "r1", amount: 44000, memo: memoOf(a) }); await Market.cancelOrder(b.db, u("u-GD-10"), a); expect((await one(a)).refund_due).toBe(44000);
    const [c] = await Market.placeOrders(b.db, u("u-GD-10"), [{ roundId: "DOT-05", items: [{ cropId: "cai-ngot", kg: 1 }], useCredit: true }]); expect((await one(c)).status).toBe("paid"); expect(await one(a)).toMatchObject({ refund_due: 22000, refunded: 22000 });
    const d = await order("u-GD-11", 1); await Pay.receiveBank(b.db, { ref: "r2", amount: 22000, memo: "FT2601 LAN CHUYEN TIEN RAU" }); expect(await Pay.claimPayment(b.db, u("u-GD-11"), d, "tien rau")).toBe(false); expect(await Pay.claimPayment(b.db, u("u-GD-11"), d, "Lan chuyen tien rau")).toBe(true); expect((await one(d)).status).toBe("paid");
    const e = await order("u-GD-12", 1), phone = (await b.db.system((r) => r.get("households", "GD-12")))!.phone!; await Pay.receiveBank(b.db, { ref: "r3", amount: 22000, memo: `rau ${phone}` }); expect((await one(e)).status).toBe("paid");
  });
  it("HTX quá giờ không gom: hoàn khách, không giữ chân đơn khác", async () => {
    const id = await order("u-GD-10", 4); await fast(); await confirmPaid(b.db, boss(), id); await lockRound(b.db, boss(), "DOT-05"); b.setDays(H); await runAuto(b.db); expect((await one(id)).status).toBe("harvesting");
    b.setDays(H + 0.5); await runAuto(b.db); expect(await one(id)).toMatchObject({ status: "cancelled", refund_due: 88000 }); expect((await b.db.system((r) => r.list("harvest_tickets", { round_id: "DOT-05" }))).every((t) => t.status === "gathered")).toBe(true);
  });
  it("giao hàng: đổi người để quá giờ, hẹn giao lại, hai lần hỏng thì trả về; người của HTX", async () => {
    const id = await order("u-GD-10"); await fast(); await confirmPaid(b.db, boss(), id); await lockRound(b.db, boss(), "DOT-05"); b.setDays(H + 0.01);
    await b.db.write(async (w) => { for (const t of await w.list("harvest_tickets", { round_id: "DOT-05" })) await w.update("harvest_tickets", t.id, { status: "gathered" }); for (const a of await w.list("allocations", { round_id: "DOT-05" })) await w.update("allocations", a.id, { actual_kg: a.kg }); }); await runAuto(b.db); await shipJob(b.db);
    const s = async () => (await b.db.system((r) => r.list("shipments", { preorder_id: id })))[0], first = await s(); expect(first.courier_id).toBeTruthy(); b.setDays(H + 0.06); await shipJob(b.db); const second = await s(); expect(second.courier_id).not.toBe(first.courier_id); expect(second.passed).toEqual([first.courier_id]);
    const tok = async () => (await b.db.system((r) => r.get("couriers", second.courier_id!)))!.token, hong = async () => { await courierAct(b.db, await tok(), { id: first.id, act: "lay" }); await courierAct(b.db, await tok(), { id: first.id, act: "hong", reason: "Gọi không nghe máy" }); };
    await hong(); await shipJob(b.db); expect((await s()).status).toBe("failed"); b.setDays(H + 0.16); await shipJob(b.db); expect(await s()).toMatchObject({ status: "waiting", tries: 2 }); await hong(); b.setDays(H + 1); await shipJob(b.db); expect((await s()).status).toBe("returned"); expect(await one(id)).toMatchObject({ status: "cancelled", refund_due: 44000 });
    await joinCourier(b.db, { name: "Anh Tư", phone: "0905000999", districts: ["Hải Châu"], coopId: "HTX-TL", ok: true }); const c = (await b.db.read(u("u-HTX-TL"), (r) => r.list("couriers"))).find((x) => x.pending)!; expect(c.active).toBe(false); expect(await b.db.read(u("u-HTX-LH"), (r) => r.list("couriers"))).toHaveLength(0);
    await expect(saveCourier(b.db, u("u-HTX-LH"), { id: c.id, name: c.name, phone: c.phone, districts: c.districts, active: true })).rejects.toThrow("không có quyền"); await saveCourier(b.db, u("u-HTX-TL"), { id: c.id, name: c.name, phone: c.phone, districts: c.districts, active: true }); expect((await b.db.system((r) => r.get("couriers", c.id)))).toMatchObject({ active: true, pending: false });
  });
  it("mở chợ: thiếu bước bắt buộc thì không mở, đủ thì máy tự mở đợt", async () => {
    await expect(openMarket(b.db, u("u-HTX-TL"), true)).rejects.toThrow("không có quyền"); await expect(openMarket(b.db, boss(), true)).rejects.toThrow("điểm gom");
    const s = await b.db.system(getSettings); await patchSettings(b.db, boss(), { ship: { ...s.ship, hub: { ...s.ship.hub, address: "1 đường Thử" } }, bank: { bin: "970436", account: "123456", name: "A" }, autoRound: { ...s.autoRound, harvestWeekdays: [1, 3] } }, "thử"); expect(await openMarket(b.db, boss(), true)).toContain("vừa mở"); expect((await b.db.system(getSettings)).autoRound.on).toBe(true); await openMarket(b.db, boss(), false); expect((await b.db.system(getSettings)).autoRound.on).toBe(false);
  });
});

describe.each(REAL)("payOS giả trên bản %s", (_n, make) => {
  let b: Bench; beforeEach(async () => { b = await make(); }); afterEach(() => vi.unstubAllGlobals());
  const u = (id: string) => b.user(id), boss = () => u("u-dieu-phoi");
  const due = async () => { const a = await Market.placeOrder(b.db, u("u-GD-10"), { roundId: "DOT-05", items: [{ cropId: "cai-ngot", kg: 2 }] }); await Pay.receiveBank(b.db, { ref: "z1", amount: 44000, memo: memoOf(a) }); await Market.cancelOrder(b.db, u("u-GD-10"), a); await saveRefundBank(b.db, u("u-GD-10"), { bin: "970436", account: "0123456789", name: "Nguyễn Văn Đào" }); return a; };
  const only = async (id: string) => (await b.db.system((r) => r.list("transfers", { preorder_id: id })))[0], quiet = () => b.db.write(async (w) => { for (const r of await w.list("sale_rounds", { status: "done" })) await w.update("sale_rounds", r.id, { status: "matched" }); });
  const ok = (data: unknown) => new Response(JSON.stringify({ code: "00", desc: "success", data })), pay = (state: string, error: string | null = null) => ({ id: "P1", approvalState: "PROCESSING", transactions: [{ state, errorMessage: error }] });

  it("gửi đúng khuôn và chữ ký, hỏi lại rồi mới ghi đã trả; không gửi hai lần", async () => {
    await quiet(); const id = await due(); await savePayos(b.db, boss(), K); const sent: { url: string; h: Record<string, string>; body: Record<string, unknown> }[] = []; let state = "PROCESSING";
    vi.stubGlobal("fetch", async (url: string, o: RequestInit) => { if (o.method === "POST") sent.push({ url, h: o.headers as Record<string, string>, body: JSON.parse(o.body as string) }); return ok(pay(state)); });
    await moneyJob(b.db); expect(sent).toHaveLength(1); const t = await only(id); expect(t).toMatchObject({ status: "sending", provider_id: "P1", amount: 44000 });
    expect(sent[0].url).toContain("/v1/payouts"); expect(sent[0].body).toMatchObject({ amount: 44000, toBin: "970436", toAccountNumber: "0123456789", referenceId: `${t.id}-1` }); expect((sent[0].body.description as string).length).toBeLessThanOrEqual(25); expect(sent[0].h["x-signature"]).toBe(signPayos(K.checksum, sent[0].body)); expect(sent[0].h["x-idempotency-key"]).toBe(`${t.id}-1`);
    await expect(markSent(b.db, boss(), [t.id])).rejects.toThrow("payOS chuyển"); state = "SUCCEEDED"; await moneyJob(b.db); await moneyJob(b.db); expect(sent).toHaveLength(1); expect((await only(id)).status).toBe("done"); expect(await b.db.system((r) => r.get("preorders", id))).toMatchObject({ refund_due: 0, refunded: 44000 });
  });
  it("mất mạng thì gửi lại đúng mã cũ; bị từ chối thì dừng chờ người", async () => {
    await quiet(); const id = await due(); await savePayos(b.db, boss(), K); const keys: string[] = []; let mode = "mat-mang";
    vi.stubGlobal("fetch", async (_u: string, o: RequestInit) => { if (o.method === "POST") keys.push((o.headers as Record<string, string>)["x-idempotency-key"]); if (mode === "mat-mang") throw new Error("x"); return mode === "tu-choi" ? new Response(JSON.stringify({ code: "20", desc: "Sai tài khoản" }), { status: 400 }) : ok(pay("SUCCEEDED")); });
    await moneyJob(b.db); expect(await only(id)).toMatchObject({ status: "sending", provider_id: null }); mode = "tu-choi"; await moneyJob(b.db); expect(keys[1]).toBe(keys[0]); expect(await only(id)).toMatchObject({ status: "failed" }); await moneyJob(b.db); expect(keys).toHaveLength(2);
    await retryTransfer(b.db, boss(), (await only(id)).id); mode = "duoc"; await moneyJob(b.db); expect(keys[2]).not.toBe(keys[0]); expect((await only(id)).status).toBe("done");
  });
  it("chưa có khóa thì không gọi ra ngoài; đổi số tài khoản thì chờ 24 giờ", async () => {
    await quiet(); const id = await due(), f = vi.fn(); vi.stubGlobal("fetch", f); await moneyJob(b.db); expect(f).not.toHaveBeenCalled(); expect((await only(id)).status).toBe("waiting");
    await saveCoopBank(b.db, u("u-HTX-TL"), { bin: "970436", account: "111122223333", name: "HTX" }); const before = (await b.db.system((r) => r.get("coop_banks", "HTX-TL")))!; expect(Date.parse(before.changed_at)).toBe(0); await saveCoopBank(b.db, u("u-HTX-TL"), { bin: "970436", account: "444455556666", name: "HTX" }); expect(vnDate((await b.db.system((r) => r.get("coop_banks", "HTX-TL")))!.changed_at)).toBe(vnDate(START));
    expect(await b.db.read(u("u-HTX-LH"), (r) => r.list("coop_banks"))).toHaveLength(0);
  });
});
