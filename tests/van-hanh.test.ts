/** Phần vận hành thật: tiền, góp ý, quản lý, thông báo, cài đặt. */
import { createECDH, randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, vnDate } from "@/domain/dates";
import { findOrder, memoOf, payoutOf } from "@/domain/bank";
import * as Admin from "@/services/admin";
import { spendAi } from "@/services/ai-limit";
import { answerComplaint, openComplaint } from "@/services/complaints";
import * as Farm from "@/services/farm";
import * as Market from "@/services/market";
import { markRead, ownNotices, pushKeys, pushPending, subscribe } from "@/services/notices";
import * as Pay from "@/services/payments";
import { cleanPhone } from "@/services/people";
import { openPhoto } from "@/services/photos";
import * as Rounds from "@/services/rounds";
import { getSettings, patchSettings, saveAutoRound, saveBank, saveShop } from "@/services/settings";
import { BENCHES, START, type Bench } from "./chung";

const today = vnDate(START), JPG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0a";

it("số điện thoại, mã đơn trong nội dung chuyển khoản, tiền trả HTX", () => {
  expect(["+84 905.123.456", "0905123456", "84905123456"].map(cleanPhone)).toEqual(Array(3).fill("0905123456"));
  for (const bad of ["123", "", "09051234567", "abc"]) expect(() => cleanPhone(bad)).toThrow("10 số");
  const orders = [{ id: "DON-ABC" }, { id: "DON-ABCD2345" }];
  expect(findOrder("MBVCB.123 donabcd2345 chuyen tien", orders)?.id).toBe("DON-ABCD2345");
  expect(findOrder("tien rau", orders)).toBeNull(); expect(memoOf("DON-ab")).toBe("DONAB");
  expect(payoutOf([{ kg: 2.5, price: 20000 }, { kg: 1, price: 16000 }], 10)).toEqual({ kg: 3.5, gross: 66000, fee: 6600, net: 59400 });
});

describe.each(BENCHES)("tiền, góp ý, quản lý trên bản %s", (_n, make) => {
  let b: Bench;
  beforeEach(async () => { b = await make(); });
  const u = (id: string) => b.user(id), boss = () => u("u-dieu-phoi"), get = async (id: string) => (await b.db.system((r) => r.get("preorders", id)))!;
  const order = (hh: string, kg: number) => Market.placeOrder(b.db, u(hh), { roundId: "DOT-05", items: [{ cropId: "cai-ngot", kg }] });
  const bank = (ref: string, amount: number, memo: string) => Pay.receiveBank(b.db, { ref, amount, memo });

  it("ngân hàng báo tiền: đủ, thiếu, dư, gửi trùng, đơn đã hủy", async () => {
    const id = await order("u-GD-10", 2); // 44.000 đồng
    expect(await bank("a1", 20000, `CK ${memoOf(id)}`)).toBe("matched");
    expect(await get(id)).toMatchObject({ status: "placed", paid_amount: 20000 });
    expect(await bank("a1", 20000, `CK ${memoOf(id)}`)).toBe("duplicate");
    expect(await get(id)).toMatchObject({ paid_amount: 20000 });
    await bank("a2", 30000, memoOf(id).toLowerCase());
    expect(await get(id)).toMatchObject({ status: "paid", paid_amount: 50000, refund_due: 6000 });
    await bank("a3", 1000, memoOf(id));
    expect((await get(id)).refund_due).toBe(7000);
    const two = await order("u-GD-11", 1);
    await bank("b1", 5000, memoOf(two)); await Market.cancelOrder(b.db, u("u-GD-11"), two);
    expect(await get(two)).toMatchObject({ status: "cancelled", refund_due: 5000 });
    await bank("b2", 22000, memoOf(two));
    expect(await get(two)).toMatchObject({ status: "cancelled", refund_due: 27000 });
  });
  it("tiền không rõ đơn: báo điều phối, gắn tay hoặc gác", async () => {
    await patchSettings(b.db, boss(), { bankPrivate: false }, "thử"); const id = await order("u-GD-10", 1);
    expect(await bank("x1", 22000, "tien rau")).toBe("unmatched"); await bank("x2", 9000, "");
    const news = await b.db.read(boss(), (r) => ownNotices(r, boss()));
    expect(news.filter((n) => n.kind === "unmatched")).toHaveLength(2);
    const [p1, p2] = await b.db.system((r) => r.list("payments", { status: "unmatched" })), byRef = (ref: string) => [p1, p2].find((p) => p.bank_ref === ref)!.id;
    await expect(Pay.assignPayment(b.db, u("u-HTX-TL"), byRef("x1"), id)).rejects.toThrow("không có quyền");
    await Pay.assignPayment(b.db, boss(), byRef("x1"), id); expect((await get(id)).status).toBe("paid");
    await expect(Pay.assignPayment(b.db, boss(), byRef("x1"), id)).rejects.toThrow("đã xử lý");
    await expect(Pay.ignorePayment(b.db, boss(), byRef("x2"), " ")).rejects.toThrow("lý do"); await Pay.ignorePayment(b.db, boss(), byRef("x2"), "Người khác gửi nhầm");
  });
  it("đọc gói tin SePay: bỏ tiền ra, từ chối số lạ", () => {
    const ok = { id: 92704, transferType: "in", transferAmount: 44000, content: "DONABC" };
    expect(Pay.readSepay(ok)).toEqual({ ref: "sepay:92704", amount: 44000, memo: "DONABC", code: null }); expect(Pay.readSepay({ ...ok, id: 0 })).toBeNull();
    expect(Pay.readSepay({ ...ok, transferType: "out" })).toBeNull();
    for (const bad of [null, {}, { ...ok, id: "" }, { ...ok, transferAmount: -5 }, { ...ok, transferAmount: "abc" }, { ...ok, transferAmount: 1.5 }]) expect(() => Pay.readSepay(bad)).toThrow();
  });
  it("mỗi nhà chỉ giữ chỗ có hạn khi chưa trả tiền", async () => {
    await saveShop(b.db, boss(), { hotline: "", deliveryHours: "", maxUnpaidKg: 5, feePercent: 0 });
    const id = await order("u-GD-10", 4);
    await expect(order("u-GD-10", 2)).rejects.toThrow("giữ tối đa 5 kg");
    await Rounds.confirmPaid(b.db, boss(), id); await order("u-GD-10", 5);
    expect((await b.db.system((r) => r.list("payments", { preorder_id: id })))[0]).toMatchObject({ method: "manual", amount: 88000, status: "matched" });
  });
  it("tính và ghi tiền trả HTX, HTX chỉ thấy phần mình", async () => {
    const all = await b.db.system((r) => Pay.payoutTable(r)), one = all[0], mgr = u(`u-${one.coop.id}`);
    expect(all.length).toBeGreaterThan(3); expect(one.gross).toBeGreaterThan(0);
    await expect(Pay.recordPayout(b.db, mgr, { roundId: one.round.id, coopId: one.coop.id, note: "" })).rejects.toThrow("không có quyền");
    await Pay.recordPayout(b.db, boss(), { roundId: one.round.id, coopId: one.coop.id, note: "CK" });
    await expect(Pay.recordPayout(b.db, boss(), { roundId: one.round.id, coopId: one.coop.id, note: "" })).rejects.toThrow("Đã ghi trả");
    expect(await b.db.read(mgr, (r) => r.list("payouts"))).toHaveLength(1);
    expect(await b.db.read(u(one.coop.id === "HTX-TL" ? "u-HTX-LH" : "u-HTX-TL"), (r) => r.list("payouts"))).toHaveLength(0);
  });
  it("góp ý sau khi nhận rau: có ảnh, hoàn tiền có hạn mức, quá hạn thì thôi", async () => {
    const o = b.seed.preorders.filter((x) => x.round_id === "DOT-04" && x.status === "delivered")[0], me = u(`u-${o.household_id}`), other = u(o.household_id === "GD-25" ? "u-GD-24" : "u-GD-25"), say = { orderId: o.id, kind: "damaged", message: "Rau dập", photo: JPG };
    b.setDays(-2);
    await expect(openComplaint(b.db, other, say)).rejects.toThrow("không phải đơn"); await expect(openComplaint(b.db, me, { ...say, photo: "data:image/jpeg;base64,PHNjcmlwdD4=" })).rejects.toThrow("không phải ảnh");
    const id = await openComplaint(b.db, me, say); await expect(openComplaint(b.db, me, say)).rejects.toThrow("đang có một góp ý");
    const c = (await b.db.system((r) => r.get("complaints", id)))!;
    expect(await openPhoto(b.db, me, c.photo_id!)).toBeTruthy(); expect(await openPhoto(b.db, boss(), c.photo_id!)).toBeTruthy();
    for (const who of [null, other, u("u-HTX-TL")]) expect(await openPhoto(b.db, who, c.photo_id!)).toBeNull();
    await expect(answerComplaint(b.db, boss(), { id, answer: "Xin lỗi", refund: 9_000_000 })).rejects.toThrow("tối đa");
    await answerComplaint(b.db, boss(), { id, answer: "Xin lỗi", refund: 10000 }); expect((await get(o.id)).refund_due).toBe(10000);
    b.setDays(5); await expect(openComplaint(b.db, me, say)).rejects.toThrow("3 ngày");
  });
  it("quản lý danh mục: đúng người mới sửa được", async () => {
    const tl = u("u-HTX-TL"), plot = { id: "", farmerId: "TL-1", name: "Luống 4", areaM2: 20, restDays: 5, active: true };
    const f = await Admin.saveFarmer(b.db, tl, { id: "", coopId: "HTX-LH", name: "Bà Ngò", phone: "" });
    expect(await b.db.system((r) => r.get("farmers", f.id))).toMatchObject({ cooperative_id: "HTX-TL" }); // quản lý chỉ thêm được vào HTX mình
    await expect(Admin.saveFarmer(b.db, tl, { id: "LH-1", coopId: "", name: "X", phone: "" })).rejects.toThrow("không thuộc"); await expect(Admin.savePlot(b.db, tl, { ...plot, farmerId: "LH-1" })).rejects.toThrow("không thuộc");
    const id = await Admin.savePlot(b.db, tl, plot); await expect(Admin.savePlot(b.db, tl, plot)).rejects.toThrow("tên này");
    await expect(Admin.savePlot(b.db, tl, { ...plot, id: "TL-1-1", name: "Luống 1", areaM2: 500, active: false })).rejects.toThrow("đang có rau"); await expect(Admin.savePlot(b.db, tl, { ...plot, id: "TL-1-1", name: "Luống 1", areaM2: 5 })).rejects.toThrow("nhỏ hơn");
    await Admin.savePlot(b.db, tl, { ...plot, id, active: false }); await expect(Farm.createBatch(b.db, u("u-TL-1"), { cropId: "rau-den", plotId: id })).rejects.toThrow("ngừng dùng");
    await expect(Admin.saveCoop(b.db, u("u-GD-01"), {} as never)).rejects.toThrow("quyền");
    await expect(Admin.setCoopActive(b.db, boss(), "HTX-TL", false)).rejects.toThrow("còn lứa");
  });
  it("thêm rau, món: có ảnh, chặn lời chữa bệnh, giá mới không đổi đơn cũ", async () => {
    const base = b.seed.crops.find((c) => c.id === "cai-ngot")!, { photo_id: _p, ...crop } = base;
    await expect(Admin.saveCrop(b.db, u("u-HTX-TL"), { ...crop, photo: "" })).rejects.toThrow("quyền");
    const id = await Admin.saveCrop(b.db, boss(), { ...crop, id: "", name: "Cải bó xôi", photo: JPG }); expect(id).toBe("cai-bo-xoi");
    expect(await openPhoto(b.db, null, (await b.db.system((r) => r.get("crops", id)))!.photo_id!)).toBeTruthy();
    const o = await order("u-GD-10", 1); await Admin.saveCrop(b.db, boss(), { ...crop, price_per_kg: 30000, photo: "" });
    expect((await b.db.system((r) => r.list("preorder_items", { preorder_id: o })))[0].price_per_kg).toBe(22000); expect((await Market.getMarket(b.db)).rounds[0].offers.find((x) => x.cropId === "cai-ngot")!.pricePerKg).toBe(30000);
    const dish = { id: "", name: "Canh cải bó xôi", intro: "Ngọt mát", tags: ["canh"], allergens: [], selfPrep: ["tôm"], approved: true, cropId: id, grams: 100, substitutes: ["cai-ngot", id], photo: "" };
    await expect(Admin.saveDish(b.db, boss(), { ...dish, intro: "Trị tiểu đường" })).rejects.toThrow("chữa bệnh");
    const d = await Admin.saveDish(b.db, boss(), dish); expect((await b.db.system((r) => r.list("dish_ingredients", { dish_id: d }))).map((i) => [i.crop_id, i.substitute_for])).toEqual(expect.arrayContaining([[id, null], ["cai-ngot", id]]));
    await Admin.saveDish(b.db, boss(), { ...dish, id: d, substitutes: [] }); expect(await b.db.system((r) => r.list("dish_ingredients", { dish_id: d }))).toHaveLength(1);
  });
  it("ghi sổ lúc mất mạng gửi lại hai lần chỉ thành một dòng", async () => {
    const say = { batchId: "L06", kind: "water" as const, clientKey: "abcdef123456" };
    const a = await Farm.addLog(b.db, u("u-TL-1"), say); expect(await Farm.addLog(b.db, u("u-TL-1"), say)).toBe(a);
    const p = await Farm.addLog(b.db, u("u-TL-1"), { batchId: "L06", kind: "note", photo: JPG }), row = (await b.db.system((r) => r.get("farm_logs", p)))!;
    expect(await openPhoto(b.db, u("u-HTX-TL"), row.photo!)).toBeTruthy(); expect(await openPhoto(b.db, u("u-HTX-LH"), row.photo!)).toBeNull(); expect(await openPhoto(b.db, u("u-TL-2"), row.photo!)).toBeNull();
  });
  it("thông báo: đúng người, đọc rồi thì hết mới, đẩy một lần, bỏ máy đã gỡ", async () => {
    const keys = { p256dh: "B".repeat(87), auth: "a".repeat(22) };
    await expect(subscribe(b.db, u("u-GD-10"), { endpoint: "https://10.0.0.1/x", ...keys })).rejects.toThrow("chưa hỗ trợ"); await expect(subscribe(b.db, u("u-GD-10"), { endpoint: "https://evil.com/fcm.googleapis.com", ...keys })).rejects.toThrow();
    await subscribe(b.db, u("u-GD-10"), { endpoint: "https://fcm.googleapis.com/fcm/send/abc", ...keys });
    const id = await order("u-GD-10", 1); await Rounds.confirmPaid(b.db, boss(), id);
    const send = vi.fn(async (_s: unknown, _p: string) => undefined);
    expect(await pushPending(b.db, send)).toMatchObject({ sent: 2 }); expect(send.mock.calls.map((c) => JSON.parse(c[1]))).toEqual(expect.arrayContaining([expect.objectContaining({ title: "Đã giữ rau cho nhà mình" }), expect.objectContaining({ title: "Đã nhận được tiền", link: `/cho/don/${id}` })]));
    expect(await pushPending(b.db, send)).toEqual({ notices: 0, sent: 0 });
    const me = u("u-GD-10"), fresh = () => b.db.read(me, (r) => ownNotices(r, me, true));
    expect(await fresh()).toHaveLength(2); await markRead(b.db, me); expect(await fresh()).toHaveLength(0);
    const two = await order("u-GD-10", 1); await Rounds.confirmPaid(b.db, boss(), two);
    await pushPending(b.db, async () => { throw Object.assign(new Error("gone"), { statusCode: 410 }); }); expect(await b.db.system((r) => r.list("push_subscriptions"))).toHaveLength(0);
  });
  it("khóa đẩy thông báo chỉ tạo một lần, gói tin mã hóa được bằng khóa thật", async () => {
    const [a, c] = await Promise.all([pushKeys(b.db), pushKeys(b.db)]); expect(a).toEqual(c); expect(await pushKeys(b.db)).toEqual(a);
    const { generateRequestDetails } = await import("web-push"), phone = createECDH("prime256v1"); phone.generateKeys();
    const req = await generateRequestDetails({ endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys: { p256dh: phone.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") } }, "chào", { vapidDetails: { subject: "mailto:lien-he@example.com", ...a } });
    expect(req.method).toBe("POST"); expect(String(req.headers.Authorization)).toContain("vapid"); expect(req.body!.toString("utf8")).not.toContain("chào");
  });
  it("cài đặt: kiểm số, tự mở đợt đúng thứ và không mở trùng", async () => {
    await expect(saveBank(b.db, u("u-HTX-TL"), { bin: "970436", account: "123456", name: "A" })).rejects.toThrow("quyền"); await expect(saveBank(b.db, boss(), { bin: "970436", account: "12", name: "A" })).rejects.toThrow("Số tài khoản");
    await saveBank(b.db, boss(), { bin: "970436", account: "0123 456", name: "cho luong" }); expect((await b.db.system(getSettings)).bank).toEqual({ bin: "970436", account: "0123456", name: "CHO LUONG" });
    const { JOBS } = await import("@/services/jobs"); expect(await JOBS["mo-dot"](b.db)).toEqual({ opened: [] });
    // 04/03/2026 là thứ tư; đợt 5 hái thứ bảy, đợt 6 hái thứ bảy tuần sau; chọn thứ hai 09/03.
    await saveAutoRound(b.db, boss(), { on: true, harvestWeekday: 1, deliverAfterDays: 1, openDaysBefore: 6, lockHour: 18 });
    const r = await JOBS["mo-dot"](b.db); expect(await b.db.system((x) => x.get("sale_rounds", r.opened[0]))).toMatchObject({ harvest_on: addDays(today, 5), deliver_on: addDays(today, 6), status: "open" });
    expect(await JOBS["mo-dot"](b.db)).toEqual({ opened: [] });
    // Hai ngày hái một tuần thì mở đủ cả hai.
    await saveAutoRound(b.db, boss(), { on: true, harvestWeekday: 1, harvestWeekdays: [1, 2], deliverAfterDays: 0, openDaysBefore: 6, lockHour: 18 }); expect((await JOBS["mo-dot"](b.db)).opened).toHaveLength(1);
  });
  it("giới hạn số lần gọi AI mỗi ngày", async () => { let n = 0; while (await spendAi(b.db, u("u-GD-01"))) n++; expect(n).toBe(30); b.setDays(1); expect(await spendAi(b.db, u("u-GD-01"))).toBe(true); });
});

