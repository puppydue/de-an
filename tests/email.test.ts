/** Thư gửi khách: đủ nội dung, ảnh đính kèm, hẹn giờ, không làm phiền. */
import { expect, it, describe, beforeAll } from "vitest";
import { renderEmail, photosOf } from "@/domain/email";
import { gioNhieu, nenThua } from "@/domain/fit";
import { enqueueNotices, henGio, sendQueued, type OutMail } from "@/services/email";
import { khoThu, MAU_THU, thuMau } from "@/services/email-noi-dung";
import * as Market from "@/services/market";
import { getSettings, patchSettings } from "@/services/settings";
import { BENCHES, type Bench } from "./chung";
const WHO = { name: "Rau Ni", address: "1 Đường A, Đà Nẵng", phone: "0905000000", email: "cho@chothu.vn", site: "https://chothu.vn" };
it("giờ hay mở, gửi thưa, hẹn giờ", () => {
  expect(gioNhieu([9, 20])).toBeNull(); expect(gioNhieu([9, 20, 20])).toBe(20); expect(gioNhieu([20, 9, 20, 9])).toBe(9);
  const now = new Date("2026-03-04T02:00:00Z"), t = (d: number, opened = false) => ({ at: new Date(now.getTime() - d * 86400000).toISOString(), opened });
  expect(nenThua([t(1), t(2), t(3)], now, 3, 14)).toBe(true); expect(nenThua([t(1), t(2, true), t(3)], now, 3, 14)).toBe(false); expect(nenThua([t(15), t(16), t(17)], now, 3, 14)).toBe(false); expect(nenThua([t(1)], now, 3, 14)).toBe(false);
  expect(henGio(now, 19)).toBe("2026-03-04T12:00:00.000Z"); for (const h of [null, 7, 9, 22]) expect(henGio(now, h)).toBe(now.toISOString());
});
it("ảnh lạ không lọt vào danh sách đính kèm, chữ được chống chèn mã", () => {
  const c = { heading: "A", lines: [], photo: "cai-ngot", items: [{ name: "<b>x</b>", note: "1 kg", price: "1đ", photo: "https://x.vn/a.jpg" }] };
  expect(photosOf(c)).toEqual(["logo.png", "soi-lat.png", "cai-ngot.jpg"]); expect(renderEmail(c, WHO, false).html).not.toContain("<b>x</b>");
});
describe.each(BENCHES)("trên %s", (_n, make) => {
  let b: Bench; beforeAll(async () => { b = await make(); });
  it("mẫu nào cũng dựng được, thư mời mua có nhãn từ chối, không lộ địa chỉ khách", async () => {
    const now = await b.db.now(), s = await b.db.system(getSettings);
    for (const k of Object.keys(MAU_THU)) { const m = (await b.db.system(async (r) => thuMau(await khoThu(r, now, s), k, "https://chothu.vn")))!, { html, text } = renderEmail(m.content, WHO, m.marketing); expect(html).toContain("soi-lat"); expect(text.includes("Ngừng nhận tin")).toBe(m.marketing); expect(html).not.toMatch(/undefined|NaN|\[object/); expect(html).not.toContain("đường Mẫu"); expect(html.length).toBeLessThan(90000); }
  });
  it("đặt xong có thư kèm rau, số tiền, tài khoản; ảnh nằm trong thư", async () => {
    const boss = b.seed.users.find((u) => u.role === "coordinator")!, u = b.seed.users.find((x) => x.id === "u-GD-10")!, now = await b.db.now(), out: OutMail[] = [];
    await patchSettings(b.db, boss, { bank: { bin: "970422", account: "0123456789", name: "RAU NI THU" }, hotline: "0905111222", mail: { senderName: "Rau Ni", address: "1 Đường A", replyTo: "cho@chothu.vn", site: "https://chothu.vn" } }, "thử");
    await b.db.write(async (w) => { await w.update("households", u.household_id!, { email: "nha10@chothu.vn", email_verified_at: now.toISOString() }); for (const n of await w.list("notices")) await w.update("notices", n.id, { mailed_at: now.toISOString() }); });
    const r = (await Market.getMarket(b.db)).rounds[0], id = await Market.placeOrder(b.db, u, { roundId: r.round.id, items: [{ cropId: "cai-ngot", kg: 1 }] });
    process.env.SMTP_HOST = "localhost"; process.env.SMTP_USER = "cho@chothu.vn"; try { await enqueueNotices(b.db); await sendQueued(b.db, async (m) => { out.push(m); }); } finally { delete process.env.SMTP_HOST; delete process.env.SMTP_USER; }
    const m = out.find((x) => x.to === "nha10@chothu.vn")!; expect(m.subject).toBe("Đã giữ rau cho nhà mình"); for (const t of ["Cải ngọt", id, "0123456789", "MB Bank"]) expect(m.text).toContain(t);
    expect(m.html).toContain("cid:cai-ngot.jpg@rau-ni"); expect(m.attachments!.map((a) => a.filename)).toEqual(expect.arrayContaining(["logo.png", "cai-ngot.jpg"]));
  });
});
