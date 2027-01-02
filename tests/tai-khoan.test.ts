/** Tài khoản, việc tự động, sao lưu, xóa dữ liệu, thiết lập lần đầu. Chạy trên PostgreSQL thật. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmbeddedDatabase } from "@/data/embedded";
import { addDays, vnDate } from "@/domain/dates";
import * as Acc from "@/services/accounts";
import { dump, readBackup, saveBackup } from "@/services/backup";
import * as Market from "@/services/market";
import { eraseMine, exportMine } from "@/services/privacy";
import * as Rounds from "@/services/rounds";
import { tick } from "@/services/scheduler";
import { fetchWeather } from "@/services/weather";
import { REAL, START, type Bench } from "./chung";

const today = vnDate(START), GOOD = "rau-muong-xanh";
const NEW_HOME = { phone: "0905 111 222", password: GOOD, name: "Nhà Cam", size: 3, district: "Hải Châu", address: "12 Lê Lợi", consent: true, device: "thử" };

describe.each(REAL)("tài khoản và máy chủ trên %s", (_n, make) => {
  let b: Bench;
  beforeEach(async () => { b = await make(); });
  const boss = () => b.user("u-dieu-phoi"), enter = (phone: string, password: string) => Acc.signIn(b.db, { phone, password, device: "thử" });

  it("gia đình đăng ký, vào, ra, mật khẩu không lưu dạng đọc được", async () => {
    await expect(Acc.registerHousehold(b.db, { ...NEW_HOME, consent: false })).rejects.toThrow("đồng ý"); await expect(Acc.registerHousehold(b.db, { ...NEW_HOME, password: "12345678" })).rejects.toThrow("dễ đoán"); await expect(Acc.registerHousehold(b.db, { ...NEW_HOME, district: "Hội An" })).rejects.toThrow("Đà Nẵng");
    const { token, user } = await Acc.registerHousehold(b.db, NEW_HOME);
    await expect(Acc.registerHousehold(b.db, NEW_HOME)).rejects.toThrow("đã có tài khoản");
    expect((await Acc.readSession(b.db, token))!.user.id).toBe(user.id); expect(JSON.stringify(await b.db.system((r) => r.list("accounts")))).not.toContain(GOOD); expect(JSON.stringify(await b.db.system((r) => r.list("sessions")))).not.toContain(token);
    const id = await Market.placeOrder(b.db, user, { roundId: "DOT-05", items: [{ cropId: "cai-ngot", kg: 1 }] }); expect(await b.db.read(user, (r) => r.get("preorders", id))).toMatchObject({ ship_address: "12 Lê Lợi, Hải Châu", ship_phone: "0905111222" });
    await Acc.signOut(b.db, token); expect(await Acc.readSession(b.db, token)).toBeNull(); expect(await Acc.readSession(b.db, "x' or 1=1")).toBeNull();
    const again = await enter("+84905111222", GOOD); b.setDays(31); expect(await Acc.readSession(b.db, again.token)).toBeNull();
  });
  it("sai mật khẩu năm lần thì tạm khóa", async () => {
    await Acc.registerHousehold(b.db, NEW_HOME); for (let i = 0; i < 5; i++) await expect(enter("0905111222", "sai-roi-nhe")).rejects.toThrow("chưa đúng");
    await expect(enter("0905111222", GOOD)).rejects.toThrow("tạm khóa"); b.setDays(1); await enter("0905111222", GOOD);
    await expect(enter("0905999999", GOOD)).rejects.toThrow("chưa đúng"); // không lộ số nào có tài khoản
  });
  it("cấp mật khẩu tạm: đúng quyền, phải đổi, máy cũ bị đẩy ra", async () => {
    const tl = b.user("u-HTX-TL"), x = await Acc.issuePassword(b.db, tl, "u-TL-1", "0905000001"), s = await enter(x.phone, x.password);
    expect((await Acc.readSession(b.db, s.token))!.mustChange).toBe(true);
    for (const id of ["u-LH-1", "u-dieu-phoi", "u-GD-01"]) await expect(Acc.issuePassword(b.db, tl, id, "0905000002")).rejects.toThrow("không có quyền");
    await expect(Acc.changePassword(b.db, s.user, { old: "sai", next: GOOD, token: s.token })).rejects.toThrow("chưa đúng"); await Acc.changePassword(b.db, s.user, { old: x.password, next: GOOD, token: s.token });
    expect((await Acc.readSession(b.db, s.token))!.mustChange).toBe(false);
    await Acc.issuePassword(b.db, tl, "u-TL-1"); expect(await Acc.readSession(b.db, s.token)).toBeNull(); await expect(enter(x.phone, GOOD)).rejects.toThrow();
  });
  it("khóa tài khoản thì ra ngay và không đọc được gì", async () => {
    const { token, user } = await Acc.registerHousehold(b.db, NEW_HOME); await expect(Acc.setUserActive(b.db, boss(), boss().id, false)).rejects.toThrow("tự khóa");
    await Acc.setUserActive(b.db, boss(), user.id, false); expect(await Acc.readSession(b.db, token)).toBeNull(); await expect(enter("0905111222", GOOD)).rejects.toThrow("ngừng dùng"); expect(await b.db.read(user, (r) => r.list("households"))).toHaveLength(0);
  });
  it("không vai nào đọc được mật khẩu, phiên, cài đặt bí mật", async () => { for (const id of ["u-GD-01", "u-HTX-TL", "u-TL-1", "u-dieu-phoi"]) for (const t of ["accounts", "sessions", "settings", "photos", "push_subscriptions"] as const) await expect(b.db.read(b.user(id), (r) => r.list(t))).rejects.toThrow("permission denied"); });
  it("quên mật khẩu: báo điều phối, số lạ thì im lặng", async () => {
    await Acc.registerHousehold(b.db, NEW_HOME); await Acc.askNewPassword(b.db, "0905111222"); await Acc.askNewPassword(b.db, "0905111222"); await Acc.askNewPassword(b.db, "0905777777");
    expect((await b.db.system((r) => r.list("notices", { kind: "forgot" }))).length).toBe(1);
  });
  it("khách tải và xóa dữ liệu của mình", async () => {
    const { token, user } = await Acc.registerHousehold(b.db, NEW_HOME), id = await Market.placeOrder(b.db, user, { roundId: "DOT-05", items: [{ cropId: "cai-ngot", kg: 1 }] });
    expect(JSON.stringify(await exportMine(b.db, user))).toContain("12 Lê Lợi"); await expect(eraseMine(b.db, user, GOOD)).rejects.toThrow("chưa xong"); await Market.cancelOrder(b.db, user, id);
    await expect(eraseMine(b.db, user, "sai")).rejects.toThrow("chưa đúng"); await eraseMine(b.db, user, GOOD);
    const all = await b.db.system(async (r) => JSON.stringify([await r.list("users"), await r.list("households"), await r.list("preorders"), await r.list("audit_logs"), await r.list("accounts"), await r.list("notices")]));
    for (const s of ["Nhà Cam", "0905111222", "12 Lê Lợi"]) expect(all).not.toContain(s); expect(await Acc.readSession(b.db, token)).toBeNull();
  });
  it("người gác giờ: làm đúng giờ, một lần, làm bù, thử lại khi hỏng", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cl-")); vi.stubGlobal("fetch", async () => { throw new Error("mất mạng"); }); vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      expect(await tick(b.db, dir)).toEqual(["sao-luu", "don-dep", "du-bao", "mo-dot", "nhac-khach", "cham-soc", "tin-tuc", "giao-hang", "khieu-nai", "chuyen-tien", "gui-thong-bao", "gui-email"]); expect(await tick(b.db, dir)).toEqual(["giao-hang", "khieu-nai", "chuyen-tien", "gui-thong-bao", "gui-email"]);
      const runs = await b.db.system((r) => r.list("job_runs")); expect(runs.every((r) => r.ok)).toBe(true); expect(runs.find((r) => r.job === "du-bao")!.detail).toContain("mất mạng"); expect(fs.readdirSync(path.join(dir, "sao-luu"))).toHaveLength(1);
      b.setDays(4); expect(await tick(b.db, dir)).toContain("khoa-don"); expect((await b.db.system((r) => r.get("sale_rounds", "DOT-05")))!.status).not.toBe("open"); // chủ nhật: có thêm kế hoạch gieo
      expect((await b.db.system((r) => r.get("job_runs", `ke-hoach-gieo:${addDays(today, 4)}`)))!.ok).toBe(true);
      b.setDays(5); expect(await tick(b.db, "/dev/null/khong-ghi-duoc")).toContain("sao-luu"); expect((await b.db.system((r) => r.get("job_runs", `sao-luu:${addDays(today, 5)}`)))!.ok).toBe(false);
      expect((await b.db.system((r) => r.list("notices", { kind: "job_failed" }))).length).toBe(1); b.setDays(5 + 1 / 24); expect(await tick(b.db, dir)).toContain("sao-luu");
    } finally { vi.unstubAllGlobals(); vi.restoreAllMocks(); fs.rmSync(dir, { recursive: true }); }
  });
  it("sao lưu rồi nạp lại: mọi bảng giống hệt, luật chặn vẫn còn", async () => {
    await Acc.registerHousehold(b.db, NEW_HOME); await Rounds.lockRound(b.db, boss(), "DOT-05");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cl-")), file = path.join(dir, "sao-luu", await saveBackup(b.db, dir)), state = readBackup(file), to = new EmbeddedDatabase(null);
    try {
      await to.restore(state); const { gunzipSync } = await import("node:zlib"), pick = (x: Buffer) => JSON.parse(gunzipSync(x).toString()).tables;
      expect(pick(await dump(to))).toEqual(pick(await dump(b.db))); await expect(to.restore(state)).rejects.toThrow("đang có dữ liệu");
      await expect(to.write((w) => w.update("audit_logs", state.audit_logs[0].id, { reason: "sửa" }))).rejects.toThrow(); expect((await Acc.signIn(to, { phone: "0905111222", password: GOOD, device: "" })).user.name).toBe("Nhà Cam");
    } finally { await to.end(); fs.rmSync(dir, { recursive: true }); }
  });
});

describe("lần đầu chạy", () => {
  it("cần đúng mã, chỉ thiết lập một lần, bản không mẫu thì trống người", async () => {
    for (const sample of [false, true]) {
      const db = new EmbeddedDatabase(null), { getSecrets } = await import("@/services/settings");
      try {
        expect(await Acc.needsSetup(db)).toBe(true); const code = (await getSecrets(db)).setupCode, i = { code, name: "Chị Điều Phối", phone: "0905123123", password: GOOD, sample, device: "" };
        await expect(Acc.setup(db, { ...i, code: "000000" })).rejects.toThrow("Mã thiết lập"); await Acc.setup(db, i); await expect(Acc.setup(db, i)).rejects.toThrow("đã được thiết lập"); expect(await Acc.needsSetup(db)).toBe(false);
        const n = await db.system(async (r) => [(await r.list("crops")).length, (await r.list("dishes")).length, (await r.list("households")).length, (await r.list("users")).length]); expect(n).toEqual(sample ? [4, 34, 25, 34] : [4, 34, 0, 1]);
      } finally { await db.end(); }
    }
  });
  it("web đã tự tải thời tiết trước khi thiết lập thì vẫn nạp được dữ liệu mẫu, giữ số thật", async () => {
    const db = new EmbeddedDatabase(null), { getSecrets } = await import("@/services/settings");
    try {
      const nay = (await db.now()).toISOString().slice(0, 10); await db.write((w) => w.insert("weather_daily", { id: nay, tmin: 11, tmax: 12, source: "Open-Meteo" }));
      await Acc.setup(db, { code: (await getSecrets(db)).setupCode, name: "Chị Điều Phối", phone: "0905123123", password: GOOD, sample: true, device: "" });
      const [tt, nha] = await db.system(async (r) => [await r.list("weather_daily"), await r.list("households")] as const);
      expect(tt.find((x) => x.id === nay)).toMatchObject({ tmin: 11, source: "Open-Meteo" }); expect(tt.length).toBeGreaterThan(30); expect(nha.length).toBe(25);
    } finally { await db.end(); }
  });
  it("dữ liệu còn nguyên sau khi tắt mở, hai chương trình không mở chung", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cl-")), at = path.join(dir, "csdl");
    try {
      let db = new EmbeddedDatabase(at); const { token } = await (async () => { const { getSecrets } = await import("@/services/settings"); return Acc.setup(db, { code: (await getSecrets(db)).setupCode, name: "A", phone: "0905123123", password: GOOD, sample: false, device: "" }); })();
      await db.end(); expect(fs.existsSync(`${at}.dang-mo`)).toBe(false); db = new EmbeddedDatabase(at); expect((await Acc.readSession(db, token))!.user.role).toBe("coordinator"); await db.end();
      fs.writeFileSync(`${at}.dang-mo`, String(process.ppid)); await expect(new EmbeddedDatabase(at).system(async () => 1)).rejects.toThrow("chương trình khác"); fs.writeFileSync(`${at}.dang-mo`, "999999999"); db = new EmbeddedDatabase(at); await db.system(async () => 1); await db.end();
      // Docker: máy khác, số hiệu trùng. Đang chạy (tệp còn được chạm) thì không cho mở; tắt ngang đã lâu thì mở được.
      const khoa = `${at}.dang-mo`; fs.writeFileSync(khoa, `${process.pid} hop-khac`); const cham = setInterval(() => fs.utimesSync(khoa, new Date(), new Date()), 2000);
      try { await expect(new EmbeddedDatabase(at).system(async () => 1)).rejects.toThrow("chương trình khác"); } finally { clearInterval(cham); }
      const cu = new Date(Date.now() - 60000); fs.utimesSync(khoa, cu, cu); db = new EmbeddedDatabase(at); await db.system(async () => 1); await db.end(); expect(fs.existsSync(khoa)).toBe(false);
    } finally { fs.rmSync(dir, { recursive: true }); }
  }, 40000);
  it("đọc nhiệt độ từ Open-Meteo, bỏ ngày thiếu số", async () => {
    const db = new EmbeddedDatabase(null); db.now = async () => START; let url = "";
    try {
      const got = await fetchWeather(db, (async (u: string) => { url = u; return Response.json({ daily: { time: [addDays(today, -1), today, addDays(today, 1)], temperature_2m_min: [21, null, 20], temperature_2m_max: [29, 30, 28] } }); }) as never);
      expect(got).toEqual([{ date: addDays(today, -1), tmin: 21, tmax: 29, source: "open-meteo" }]); expect(url).toContain("past_days=92"); await expect(fetchWeather(db, (async () => new Response("", { status: 500 })) as never)).rejects.toThrow("500");
    } finally { await db.end(); }
  });
});
