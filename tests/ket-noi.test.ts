/** Trang Kết nối: khóa AI điền trên web, chuyển tin ra ngoài. */
import { createHmac } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getAi } from "@/ai";
import { dropAi, hookOut, napKhoaAi, saveAi, saveHook, testHook } from "@/services/connections";
import { notify } from "@/services/core";
import { pushPending } from "@/services/notices";
import { getSecrets } from "@/services/settings";
import { BENCHES, type Bench } from "./chung";
describe.each(BENCHES)("kết nối trên bản %s", (_n, make) => {
  let b: Bench, server: Server, url = "", code = 200; const got: { body: string; sign: string }[] = [], C = () => b.user("u-dieu-phoi");
  beforeAll(async () => { b = await make(); server = createServer((q, s) => { let t = ""; q.on("data", (d) => { t += d; }); q.on("end", () => { got.push({ body: t, sign: String(q.headers["x-rau-ni-chu-ky"]) }); s.writeHead(code).end(); }); }); await new Promise<void>((f) => server.listen(0, "127.0.0.1", f)); url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/tin`; });
  afterAll(() => { server.close(); });
  it("khóa AI: chỉ điều phối điền được, sai khuôn thì chặn, bỏ là về luật", async () => {
    const env = process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_API_KEY; expect(getAi()).toBeNull();
    await expect(saveAi(b.db, b.user("u-GD-01"), { key: "sk-ant-thu-nghiem-khong-dung-duoc", model: "" })).rejects.toThrow("quyền"); await expect(saveAi(b.db, C(), { key: "abc", model: "" })).rejects.toThrow("sk-ant-"); await expect(saveAi(b.db, C(), { key: "", model: "" })).rejects.toThrow("dán khóa");
    await saveAi(b.db, C(), { key: "sk-ant-thu-nghiem-khong-dung-duoc", model: "claude-haiku-5-5" }); expect(getAi()?.name).toContain("claude-haiku-5-5"); await saveAi(b.db, C(), { key: "", model: "" }); expect((await getSecrets(b.db)).ai?.key).toContain("sk-ant-"); await napKhoaAi(b.db); expect(getAi()).not.toBeNull();
    expect(JSON.stringify(await b.db.system((r) => r.list("audit_logs")))).not.toContain("sk-ant-"); await dropAi(b.db, C()); expect(getAi()).toBeNull(); if (env) process.env.ANTHROPIC_API_KEY = env;
  });
  it("chuyển tin: có chữ ký, chỉ kèm số điện thoại khi chọn, nơi nhận hỏng thì web vẫn chạy", async () => {
    await expect(saveHook(b.db, C(), { url: "http://trang-la.vn/x", phone: false })).rejects.toThrow("https"); await saveHook(b.db, C(), { url, phone: false }); await testHook(b.db, C()); const key = (await getSecrets(b.db)).hook!.secret; expect(got[0].sign).toBe(createHmac("sha256", key).update(got[0].body).digest("hex"));
    const tin = async (ref: string) => { const now = await b.db.now(); await b.db.write((w) => notify(w, now, { household_id: "GD-01", kind: "thu", ref, title: "Đang giao", body: "Rau tới" })); return pushPending(b.db); };
    await pushPending(b.db); got.length = 0; await tin("1"); expect(JSON.parse(got[0].body)).toMatchObject({ viec: "thu", tieu_de: "Đang giao", nguoi_nhan: { vai: "gia_dinh" } }); expect(got[0].body).not.toContain("0900000001"); await tin("1"); expect(got).toHaveLength(1);
    await saveHook(b.db, C(), { url, phone: true }); await tin("2"); expect(JSON.parse(got.at(-1)!.body).nguoi_nhan.dien_thoai).toBe("0900000001"); code = 500; expect((await tin("3")).notices).toBe(1); await expect(testHook(b.db, C())).rejects.toThrow("500"); await saveHook(b.db, C(), { url: "", phone: false }); expect(await hookOut(b.db, [])).toBe(0);
  });
});
