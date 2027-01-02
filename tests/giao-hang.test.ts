/** Giao hàng: phí, chia người giao, từng chặng, theo dõi, và gọi Ahamove qua một máy chủ giả. */
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GIA_DINH } from "@/config/gia-dinh";
import { assignStops, canShip, khungBanDo, kmChimBay, phutToi, readAhamove, shipFee } from "@/domain/giao-hang";
import { ahamoveNews, askAhamove, assignShipment, cancelAhamove, courierAct, courierAt, courierView, pinHome, returnShipment, saveAha, saveCourier, shareAll, shipJob, testAha, trackOrder } from "@/services/delivery";
import { lockRound, confirmPaid, deliverRound, finishTicket, startTicket, receiveOrder } from "@/services/rounds";
import { orderDue, placeOrder } from "@/services/market";
import { getSettings, saveShip } from "@/services/settings";
import { SYSTEM } from "@/services/core";
import { BENCHES, START, type Bench } from "./chung";

describe("phép tính giao hàng", () => {
  const rule = { fees: { "Hải Châu": 15000, "Hòa Vang": 25000 }, freeFrom: 200000 };
  it("phí theo quận, đủ mức thì miễn phí, tự tới lấy thì không mất phí", () => { expect(shipFee(rule, "home", "Hải Châu", 50000)).toBe(15000); expect(shipFee(rule, "home", "Hải Châu", 200000)).toBe(0); expect(shipFee(rule, "pickup", "Hòa Vang", 1)).toBe(0); expect(shipFee(rule, "home", "Quận lạ", 1)).toBe(25000); expect(shipFee({ ...rule, freeFrom: 0 }, "home", "Hải Châu", 9e6)).toBe(15000); });
  it("chia theo khu trước, rồi theo người đang ít giỏ", () => {
    const s = [["1", "A"], ["2", "A"], ["3", "B"], ["4", "C"]].map(([id, district]) => ({ id, district }));
    expect(assignStops(s, [{ id: "x", districts: ["A"], load: 9 }, { id: "y", districts: ["B"], load: 0 }, { id: "z", districts: [], load: 0 }])).toEqual({ 1: "x", 2: "x", 3: "y", 4: "z" });
    expect(assignStops(s, [])).toEqual({});
  });
  it("không nhảy bước", () => { expect(canShip("waiting", "moving")).toBe(false); expect(canShip("delivered", "failed")).toBe(false); expect(canShip("failed", "moving")).toBe(true); });
  it("đọc tin Ahamove", () => {
    const base = { _id: "25AB-1", supplier_name: "Anh Tài", supplier_id: "84905000000", total_price: 21500.4, shared_link: "https://a.vn/x" };
    expect(readAhamove({ ...base, status: "ASSIGNING" })).toMatchObject({ ref: "25AB", status: null }); expect(readAhamove({ ...base, status: "IN PROCESS" })).toMatchObject({ status: "moving", driver: "Anh Tài", fee: 21500 });
    expect(readAhamove({ ...base, status: "COMPLETED", path: [{}, { status: "COMPLETED" }] })?.status).toBe("delivered"); expect(readAhamove({ ...base, status: "COMPLETED", path: [{}, { status: "FAILED", fail_comment: "Khách vắng" }] })).toMatchObject({ status: "failed", note: "Khách vắng" });
    expect(readAhamove({ ...base, status: "COMPLETED", sub_status: "RETURNED", path: [{}, {}] })?.status).toBe("returned"); expect(readAhamove({ ...base, status: "CANCELLED" })?.status).toBe("waiting"); expect(readAhamove("x")).toBeNull(); expect(readAhamove({ status: "IDLE" })).toBeNull();
  });
  it("bản đồ chứa đủ mọi điểm", () => { const a = { lat: 16.0136, lng: 108.2045 }, b = { lat: 16.0866, lng: 108.2412 }, k = khungBanDo([a, b], 390, 300); expect(kmChimBay(a, b)).toBeCloseTo(9, 0); for (const g of k.ghim) { expect(g.x).toBeGreaterThan(20); expect(g.x).toBeLessThan(370); expect(g.y).toBeGreaterThan(20); expect(g.y).toBeLessThan(280); } expect(k.o.length).toBeGreaterThan(1); expect(phutToi(0)).toBe(2); expect(phutToi(5, 2)).toBe(29); });
});

describe.each(BENCHES)("giao hàng trên bản %s", (_name, make) => {
  let b: Bench, server: Server, calls: { method: string; url: string; auth?: string; body: Record<string, unknown> }[] = [], refuse = 0, hoi: object = {}; const ids: string[] = [], C = () => b.user("u-dieu-phoi"), sys = <T,>(f: Parameters<Bench["db"]["system"]>[0]) => b.db.system(f) as Promise<T>, ship = (id: string) => b.db.system(async (r) => (await r.list("shipments", { preorder_id: id }))[0]), don = (id: string) => b.db.system(async (r) => (await r.get("preorders", id))!);
  beforeAll(async () => {
    b = await make();
    server = createServer((q, s) => { let t = ""; if (q.method === "GET" && q.url === "/v3/orders/AHA77") { s.writeHead(200, { "Content-Type": "application/json" }); return s.end(JSON.stringify(hoi)); } q.on("data", (d) => { t += d; }); q.on("end", () => { calls.push({ method: q.method!, url: q.url!, auth: q.headers.authorization, body: JSON.parse(t || "{}") }); const send = (c: number, x: unknown) => { s.writeHead(c, { "Content-Type": "application/json" }); s.end(JSON.stringify(x)); }; if (q.url === "/v3/accounts/token") return send(200, { token: "ve-1" }); if (refuse) return send(refuse, { description: "Hết tiền trong ví" }); if (q.url === "/v3/orders/estimates") return send(200, [{ service_id: "BIKE", data: { distance: 7.2, total_price: 23000 } }]); if (q.method === "POST") return send(200, { order_id: "AHA77", status: "ASSIGNING", shared_link: "https://cloud.ahamove.com/share/AHA77", order: { total_price: 24000 } }); send(200, {}); }); });
    await new Promise<void>((f) => server.listen(0, "127.0.0.1", f)); process.env.AHAMOVE_DIA_CHI = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    await saveShip(b.db, C(), { fees: GIA_DINH.ship.fees, freeFrom: 200000, slots: [...GIA_DINH.ship.slots], pickup: true, hub: { ...GIA_DINH.ship.hub }, carrier: "own", autoAssign: true });
  });
  afterAll(() => { delete process.env.AHAMOVE_DIA_CHI; server.close(); });

  it("phí nằm trong số tiền phải chuyển, tự tới lấy thì không mất", async () => {
    const add = async (n: string, kg: number, way?: "pickup") => { const id = await placeOrder(b.db, b.user(`u-GD-${n}`), { roundId: "DOT-05", items: [{ cropId: "cai-ngot", kg }], way, slot: GIA_DINH.ship.slots[1] }); ids.push(id); return don(id); };
    expect(await add("06", 1)).toMatchObject({ ship_fee: 15000, ship_way: "home", ship_slot: GIA_DINH.ship.slots[1], ship_district: "Cẩm Lệ" }); expect((await add("08", 1, "pickup")).ship_fee).toBe(0); expect((await add("10", 1)).ship_fee).toBeGreaterThan(0);
    for (const id of ids) await confirmPaid(b.db, C(), id);
    const o = await don(ids[0]); expect(o.paid_amount).toBe(orderDue(o, await b.db.system((r) => r.list("preorder_items", { preorder_id: o.id })))); expect(o.status).toBe("paid");
  });
  it("bắt đầu giao thì có chuyến, chia đúng khu, tự tới lấy thì không cần người giao", async () => {
    await lockRound(b.db, C(), "DOT-05"); b.setDays(4); const now = await b.db.now();
    await b.db.write(async (w) => { const r = (await w.get("sale_rounds", "DOT-05"))!; const need = (Date.parse(`${r.harvest_on}T02:00:00Z`) - START.getTime()) / 86400000; b.setDays(Math.round(need)); }); void now;
    for (const t of await b.db.system((r) => r.list("harvest_tickets", { round_id: "DOT-05" }))) { const at = await b.db.now(); await b.db.write((w) => startTicket(w, at, SYSTEM, t.id)); const all = await b.db.system((r) => r.list("allocations", { round_id: "DOT-05", cooperative_id: t.cooperative_id, status: "active" })), got: Record<string, number> = {}; for (const a of all) got[a.batch_id] = Math.round(((got[a.batch_id] ?? 0) + a.kg) * 1000) / 1000; await b.db.write((w) => finishTicket(w, at, SYSTEM, t.id, got)); }
    const at = await b.db.now(), n = await b.db.write((w) => deliverRound(w, at, C(), "DOT-05")), all = await b.db.system((r) => r.list("shipments")); expect(all.length).toBe(n);
    expect(await ship(ids[0])).toMatchObject({ carrier: "own", courier_id: "NG-02", status: "waiting" }); expect(await ship(ids[1])).toMatchObject({ carrier: "pickup", courier_id: null }); expect(all.filter((s) => s.carrier === "own").every((s) => s.courier_id)).toBe(true);
    expect((await shipJob(b.db)).made).toBe(0);
  });
  it("người giao chỉ thấy giỏ của mình, làm đúng bước, giao xong thì đơn xong", async () => {
    const c = await b.db.system((r) => r.get("couriers", "NG-02")), s = await ship(ids[0]), act = (act: string, more = {}) => courierAct(b.db, c!.token, { id: s.id, act, ...more });
    expect(await courierView(b.db, "sai-ve-sai-ve-sai-ve")).toBeNull(); const v = (await courierView(b.db, c!.token))!; expect(v.stops.map((x) => x.id)).toContain(s.id); expect(v.stops.find((x) => x.id === s.id)?.phone).toBeTruthy();
    await expect(act("di")).rejects.toThrow("Chờ lấy"); expect(await courierAt(b.db, c!.token, { lat: 16.02, lng: 108.21 })).toBe(false);
    await act("lay"); expect(await courierAt(b.db, c!.token, { lat: 16.02, lng: 108.21 })).toBe(true); expect(await courierAt(b.db, c!.token, { lat: NaN, lng: 1 })).toBe(false); await act("di");
    const t = (await trackOrder(b.db, b.user("u-GD-06"), ids[0]))!; expect(t).toMatchObject({ status: "moving", fake: false, xe: { lat: 16.02, lng: 108.21 }, before: 0 }); expect(t.driver?.name).toContain("Người giao B"); expect(await trackOrder(b.db, b.user("u-GD-08"), ids[0])).toBeNull();
    await expect(act("hong", { reason: "tự bịa" })).rejects.toThrow("lý do"); await act("xong"); expect((await don(ids[0])).status).toBe("delivered"); expect((await courierView(b.db, c!.token))!.stops.find((x) => x.id === s.id)).toMatchObject({ phone: null, name: "Đã xong" });
    const other = (await b.db.system((r) => r.get("couriers", "NG-01")))!; await expect(courierAct(b.db, other.token, { id: s.id, act: "di" })).rejects.toThrow("không phải");
    expect((await sys<{ action: string }[]>((r) => r.list("audit_logs", { entity_id: s.id }))).map((a) => a.action)).toEqual(["Chia người giao", "Giao hàng: Đã lấy hàng", "Giao hàng: Đang tới bạn", "Giao hàng: Đã giao"]);
  });
  it("khách tự lấy, khách ghim nhà, người giao nghỉ thì đường dẫn cũ hỏng", async () => {
    await receiveOrder(b.db, b.user("u-GD-08"), ids[1]); expect((await ship(ids[1])).status).toBe("delivered");
    await expect(pinHome(b.db, b.user("u-GD-10"), { lat: 21, lng: 105.8 })).rejects.toThrow("Đà Nẵng"); await pinHome(b.db, b.user("u-GD-10"), { lat: 16.06, lng: 108.2 }); expect(await don(ids[2])).toMatchObject({ ship_lat: 16.06 });
    const id = await saveCourier(b.db, C(), { name: "Cô Ba", phone: "0905 111 222", districts: ["Hải Châu", "Sao Hỏa"], active: true }), c = (await b.db.system((r) => r.get("couriers", id)))!; expect(c.districts).toEqual(["Hải Châu"]);
    await saveCourier(b.db, C(), { id, name: c.name, phone: c.phone, districts: [], active: false }); expect(await courierView(b.db, c.token)).toBeNull(); await expect(saveCourier(b.db, b.user("u-GD-08"), { name: "x", phone: "0905111222", districts: [], active: true })).rejects.toThrow("quyền");
  });
  it("Ahamove: thử giá, gọi tài xế, nhận tin, hủy, và không gọi lại khi không chắc", async () => {
    const s = await ship(ids[2]); await expect(assignShipment(b.db, C(), s.id, "ahamove")).rejects.toThrow("Chưa điền khóa"); if (s.status !== "waiting") throw new Error(s.status);
    await saveAha(b.db, C(), { apiKey: "khoa-thu-nghiem-123", mobile: "0905000111", env: "thu" }); expect(await testAha(b.db, C())).toContain("23.000"); expect(calls[0]).toMatchObject({ url: "/v3/accounts/token", body: { mobile: "84905000111", api_key: "khoa-thu-nghiem-123" } }); expect(calls[1].auth).toBe("Bearer ve-1");
    calls = []; await assignShipment(b.db, C(), s.id, "ahamove"); expect(await shipJob(b.db)).toMatchObject({ called: 1, failed: 0 }); expect(calls).toHaveLength(1); expect(calls[0].body).toMatchObject({ group_service_id: "BIKE", payment_method: "BALANCE" }); expect((calls[0].body.path as { lat?: number }[])[1].lat).toBe(16.06); expect(await ship(ids[2])).toMatchObject({ carrier_ref: "AHA77", carrier_fee: 24000 }); expect((await shipJob(b.db)).called).toBe(0);
    // Không có webhook: máy tự hỏi chuyến đang ở đâu
    hoi = { _id: "AHA77", status: "ACCEPTED", supplier_name: "Anh Hỏi", supplier_id: "84905777666", total_price: 24000 }; expect(await askAhamove(b.db)).toBe(1); expect(await ship(ids[2])).toMatchObject({ status: "waiting", carrier_name: "Anh Hỏi" }); hoi = {};
    await expect(assignShipment(b.db, C(), s.id, "NG-01")).rejects.toThrow("Ahamove"); await cancelAhamove(b.db, C(), s.id); expect(calls.at(-1)).toMatchObject({ method: "DELETE", url: "/v3/orders/AHA77" }); expect((await ship(ids[2])).carrier_ref).toBeNull(); expect((await shipJob(b.db)).called).toBe(0);
    refuse = 503; await assignShipment(b.db, C(), s.id, "ahamove"); expect((await shipJob(b.db)).failed).toBe(1); expect((await ship(ids[2])).carrier_error).toContain("Không chắc"); expect((await shipJob(b.db)).failed).toBe(0); refuse = 0;
    await assignShipment(b.db, C(), s.id, "ahamove"); await shipJob(b.db); const tin = (x: object) => ahamoveNews(b.db, readAhamove({ _id: "AHA77-1", supplier_name: "Anh Tài", supplier_id: "84905999888", ...x })!);
    await tin({ status: "ACCEPTED" }); expect(await ship(ids[2])).toMatchObject({ status: "waiting", carrier_name: "Anh Tài", carrier_phone: "+84905999888" }); await tin({ status: "IN PROCESS" }); expect((await trackOrder(b.db, b.user("u-GD-10"), ids[2]))).toMatchObject({ status: "moving", exact: true, driver: { name: "Anh Tài" } });
    await tin({ status: "COMPLETED", path: [{}, { status: "FAILED", fail_comment: "Khách vắng nhà" }] }); expect(await ship(ids[2])).toMatchObject({ status: "failed", fail_reason: "Khách vắng nhà" });
    expect(await ahamoveNews(b.db, readAhamove({ _id: "KHAC", status: "IDLE" })!)).toBe(false);
  });
  it("không giao được: trả về, hoàn đủ tiền gồm phí giao, đơn hủy", async () => {
    const s = await ship(ids[2]); await returnShipment(b.db, C(), s.id, true); const o = await don(ids[2]); expect(o.status).toBe("cancelled"); expect(o.refund_due).toBe(o.paid_amount); expect(await ahamoveNews(b.db, readAhamove({ _id: "AHA77", status: "IN PROCESS" })!)).toBe(false);
    await shareAll(b.db, C()); expect((await b.db.system(getSettings)).ship.carrier).toBe("own");
  });
});
