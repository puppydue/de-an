/** Máy tự hỏi SePay: đọc đúng khoản, không tính hai lần, không đụng chuyện riêng. Dùng máy chủ giả theo tài liệu SePay. */
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { memoOf } from "@/domain/bank";
import * as Market from "@/services/market";
import { readSepay, receiveBank } from "@/services/payments";
import { askSepay, docGiaoDich, dropSepay, saveSepay, sepayJob } from "@/services/sepay";
import { getSecrets } from "@/services/settings";
import { BENCHES, type Bench } from "./chung";
const KHOA = "khoa-thu-0123456789abcdef", dong = (id: string, amount_in: number, transaction_content: string, o = {}) => ({ id, transaction_date: "2026-03-04 10:00:00", transfer_type: "in", amount_in, amount_out: 0, transaction_content, reference_number: `FT${id}`, ...o });
let server: Server, rows: Record<string, unknown>[] = [], urls: URL[] = [], ma = 200;
beforeAll(async () => {
  server = createServer((q, s) => { const u = new URL(q.url!, "http://x"); urls.push(u); const code = q.headers.authorization === `Bearer ${KHOA}` ? ma : 401, page = Number(u.searchParams.get("page") ?? 1); s.writeHead(code, { "Content-Type": "application/json" }); s.end(JSON.stringify(code === 200 ? { status: "success", data: rows.slice((page - 1) * 2, page * 2), meta: { pagination: { total: rows.length, has_more: rows.length > page * 2 } } } : { status: "error" })); });
  await new Promise<void>((f) => server.listen(0, "127.0.0.1", f)); process.env.SEPAY_DIA_CHI = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => { delete process.env.SEPAY_DIA_CHI; server.close(); });
it("đọc một dòng: bỏ tiền ra, số lạ", () => {
  expect(docGiaoDich(dong("a", 5000, "x"))).toEqual({ ref: "sepay2:a", amount: 5000, memo: "x", code: "FTa" });
  for (const x of [dong("a", 0, ""), dong("a", 1.5, ""), dong("", 5000, ""), dong("a", 5000, "", { transfer_type: "out" })]) expect(docGiaoDich(x)).toBeNull();
});
describe.each(BENCHES.filter(([n]) => n !== "demo"))("trên %s", (_n, make) => {
  let b: Bench; beforeEach(async () => { b = await make(); rows = []; urls = []; ma = 200; });
  const u = (id: string) => b.seed.users.find((x) => x.id === id)!, order = async () => { const r = (await Market.getMarket(b.db)).rounds[0]; return Market.placeOrder(b.db, u("u-GD-10"), { roundId: r.round.id, items: [{ cropId: "cai-ngot", kg: 1 }] }); };
  it("khóa sai thì báo và không lưu; đúng thì đọc tiền, chạy lại không tính hai lần", async () => {
    const boss = u("u-dieu-phoi"); if (b.db.mode === "demo") return;
    await expect(saveSepay(b.db, boss, { token: "khoa-sai-0123456789abcdef", env: "that", rieng: true })).rejects.toThrow("không nhận khóa"); expect((await getSecrets(b.db)).sepay).toBeFalsy();
    await expect(saveSepay(b.db, u("u-HTX-TL"), { token: KHOA, env: "that", rieng: true })).rejects.toThrow("quyền");
    await saveSepay(b.db, boss, { token: KHOA, env: "that", rieng: true });
    const id = await order(), o = async () => (await b.db.system((r) => r.get("preorders", id)))!, items = await b.db.system((r) => r.list("preorder_items", { preorder_id: id })), due = Market.orderDue(await o(), items);
    rows = [dong("1", 900000, "Luong thang nay"), dong("2", 1000, "an sang"), dong("3", due, `CK ${memoOf(id)}`)];
    expect(await sepayJob(b.db)).toMatchObject({ matched: 1 }); expect((await o()).status).toBe("paid");
    // Chuyện riêng không vào sổ chợ
    expect((await b.db.system((r) => r.list("payments", { method: "bank" }))).map((p) => p.amount)).toEqual([due]);
    expect(await sepayJob(b.db)).toMatchObject({ matched: 0 }); expect((await o()).paid_amount).toBe(due);
    // Webhook báo cùng khoản đó: mã khác nhưng cùng mã tham chiếu
    expect(await receiveBank(b.db, readSepay({ id: 77, transferType: "in", transferAmount: due, content: memoOf(id), referenceCode: "FT3" })!)).toBe("duplicate"); expect((await o()).refund_due).toBe(0);
    const list = urls.filter((x) => x.searchParams.get("transaction_date_from")); expect(list[0].pathname).toBe("/v2/transactions"); expect(list[0].searchParams.get("transaction_date_from")).toMatch(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/); expect(list.some((x) => x.searchParams.get("page") === "2")).toBe(true);
  });
  it("SePay lỗi thì ghi lại, báo một lần, hết lỗi thì tự xóa; bỏ khóa thì thôi", async () => {
    const boss = u("u-dieu-phoi"); if (b.db.mode === "demo") return; await saveSepay(b.db, boss, { token: KHOA, env: "that", rieng: false });
    ma = 403; expect((await sepayJob(b.db)).error).toContain("Mọi IP"); await sepayJob(b.db); expect((await getSecrets(b.db)).sepay!.error).toBeTruthy();
    expect(await b.db.system((r) => r.list("notices", { kind: "sepay_error" }))).toHaveLength(1);
    ma = 200; await sepayJob(b.db); expect((await getSecrets(b.db)).sepay!.error).toBeNull(); rows = [dong("9", 1234, "khong ro")]; expect(await askSepay(b.db, boss)).toContain("1 khoản mới"); expect(await b.db.system((r) => r.list("payments", { status: "unmatched" }))).toHaveLength(1);
    await dropSepay(b.db, boss); await expect(askSepay(b.db, boss)).rejects.toThrow("Chưa nối");
  });
});
