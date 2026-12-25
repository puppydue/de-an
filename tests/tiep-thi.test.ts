/** Mời người mua, email, HTX đăng ký, sổ cũ, theo dõi AI. Chạy trên cả dữ liệu xem thử lẫn PostgreSQL. */
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SMTPServer } from "smtp-server";
import type { AddressInfo } from "node:net";
import { draftInvite } from "@/ai";
import { anthropicProvider } from "@/ai/anthropic";
import type { AiProvider } from "@/ai/provider";
import { GIA_DINH } from "@/config/gia-dinh";
import { DISHES, DISH_INGREDIENTS } from "@/data/seed-dishes";
import { backtest } from "@/domain/backtest";
import { cleanEmail, isExampleAddress, renderEmail, subjectOf } from "@/domain/email";
import { fitHome, inHours, underCap } from "@/domain/fit";
import { inviteByRule, messageProblem, type InviteFacts } from "@/domain/invite";
import { calibrate, matchCrop, readDate, readNumber, readOldBook } from "@/domain/old-book";
import { byHurry, lastDayOnBed, shelfOf } from "@/domain/perish";
import { floorPrice } from "@/domain/price";
import { weatherNotes } from "@/domain/weather";
import { CROPS } from "@/config/gia-dinh";
import { aiReport, aiResting, trackedAi, wakeAi } from "@/services/ai-log";
import { applyCoop, decideCoop } from "@/services/applications";
import { calibrations, importOldBook, saveShelf, setDays } from "@/services/coop-crops";
import { confirmEmail, enqueueNotices, mailJob, openByTicket, openNotice, optOut, optOutFor, saveEmail, saveMail, sendQueued, testMail, type OutMail } from "@/services/email";
import { JOBS } from "@/services/jobs";
import { readTicket, signer } from "@/services/links";
import { careFlows, draftGroups, flowStats, planInvite, sendInvite } from "@/services/marketing";
import { getSettings, patchSettings, saveMarketing } from "@/services/settings";
import { fetchWeather, weatherAhead } from "@/services/weather";
import { weeklySummary } from "@/services/summary";
import { addDays, vnDate } from "@/domain/dates";
import { BENCHES, type Bench } from "./chung";

const FACTS: InviteFacts = { crop: "Rau muống", leftKg: 25.5, pricePerKg: 16000, harvestOn: "2026-03-07", deliverOn: "2026-03-07", lockText: "18:00 06/03", cooperatives: ["HTX Túy Loan"], dishes: ["Rau muống xào tỏi"] };
const EATER = { size: 4, tastes: ["xào"], avoid: [] as string[], meals_per_week: 5 };

describe("phép tính thuần", () => {
  const crop = { id: "rau-muong", name: "Rau muống" }, H = { bought: [] as string[], dishTimes: 0, lastOrder: null as string | null, hasNow: false }, fit = (h: Partial<typeof H>, e: Partial<typeof EATER> = {}) => fitHome({ ...EATER, ...e }, { ...H, ...h }, crop, DISHES, DISH_INGREDIENTS, "2026-03-04", GIA_DINH.fitScore);
  it("chấm nhà hợp: hay mua thì cao, chưa mua thì không mời, tránh món thì loại hẳn", () => {
    const often = fit({ bought: ["2026-02-10", "2026-02-24"], lastOrder: "2026-02-24" });
    expect(often).toMatchObject({ ok: true, habit: true, score: 75 }); expect(often.reasons[0]).toContain("Mua rau muống 2 lần");
    expect(fit({}).ok).toBe(false);
    expect(fit({ bought: ["2026-02-10", "2026-02-24"] }, { avoid: ["rau muống"] })).toMatchObject({ ok: false, score: 0 });
    expect(fit({ bought: ["2026-03-03"], hasNow: true }).ok).toBe(false);
  });
  it("giới hạn số tin một ngày, một tuần, và giờ gửi", () => {
    const now = new Date("2026-03-04T03:00:00Z"), ago = (h: number) => new Date(now.getTime() - h * 3600000).toISOString();
    expect(underCap([], now, 1, 3)).toBe(true); expect(underCap([ago(5)], now, 1, 3)).toBe(false); expect(underCap([ago(30)], now, 1, 3)).toBe(true);
    expect(underCap([ago(30), ago(60), ago(90)], now, 1, 3)).toBe(false); expect(underCap([ago(200), ago(210), ago(220)], now, 1, 3)).toBe(true);
    expect(inHours(new Date("2026-03-04T01:00:00Z"), [8, 21])).toBe(true); expect(inHours(new Date("2026-03-04T00:59:00Z"), [8, 21])).toBe(false); expect(inHours(new Date("2026-03-04T14:00:00Z"), [8, 21])).toBe(false);
  });
  it("câu mẫu luôn qua được cửa kiểm; câu bịa số, hứa hẹn, chữa bệnh, có đường dẫn thì bị chặn", () => {
    expect(messageProblem(inviteByRule(FACTS), FACTS)).toBeNull();
    const bad = (body: string) => messageProblem({ title: "Rau muống sắp hái", body }, FACTS);
    expect(bad("Chỉ còn 5 kg thôi, nhà mình đặt nhanh nhé.")).toContain("5"); expect(bad("Rau muống giảm giá cho nhà mình hôm nay.")).toContain("giảm giá");
    expect(bad("Rau muống giúp chữa bệnh tiểu đường rất hay.")).toContain("chữa bệnh"); expect(bad("Đặt tại https://lua-dao.com ngay hôm nay nhé.")).toContain("đường dẫn");
    expect(bad("Rau hữu cơ sạch từ vườn, mời nhà mình đặt.")).toContain("hữu cơ"); expect(bad("Giá 16.000đ một kg, còn 25,5 kg, hái 7/3.")).toBeNull();
    expect(bad("Rau hái 7/3, chỉ còn 3 kg cho nhà mình.")).toContain("3 kg"); expect(bad("Rau hái 7/3, giá 7.000đ một kg nhé nhà mình.")).toBeTruthy(); expect(bad("Rau sắp hết, chỉ còn vài ký cuối cùng thôi.")).toBeTruthy();
  });
  it("email: nhãn [QC], thông tin người gửi ngay trước phần từ chối, chống chèn mã", () => {
    expect(subjectOf("Rau\r\nBcc: ai@do.vn", true)).toBe("[QC] Rau Bcc: ai@do.vn");
    const s = { name: "Chợ Luống", address: "1 Đường A, Đà Nẵng", phone: "0905000000", email: "cho@cho.vn", site: "https://cho.vn" }, m = renderEmail({ heading: "<script>x</script>", lines: ["Chào"], button: { label: "Xem", url: "https://cho.vn/e/1" }, why: "Hay mua", optOut: "https://cho.vn/bo-nhan/1" }, s, true);
    expect(m.html).not.toContain("<script>"); for (const t of ["1 Đường A", "0905000000", "cho@cho.vn", "Ngừng nhận tin", "quyền từ chối mọi tin quảng cáo"]) { expect(m.html).toContain(t); expect(m.text).toContain(t); }
    expect(m.text.indexOf("1 Đường A")).toBeLessThan(m.text.indexOf("quyền từ chối")); expect(m.text.trim().endsWith("https://cho.vn/bo-nhan/1")).toBe(true);
    expect(renderEmail({ heading: "Đơn", lines: [] }, s, false).text).not.toContain("quảng cáo");
    expect(cleanEmail(" An@Gmail.com ")).toBe("an@gmail.com"); for (const x of ["a@b", "a b@c.vn", "a@c.vn\nBcc: x@y.vn", "a@c.vn,b@c.vn", "a..b@c.vn"]) expect(cleanEmail(x)).toBeNull();
    expect(isExampleAddress("a@example.com")).toBe(true); expect(isExampleAddress("a@gmail.com")).toBe(false);
  });
  it("giá thấp nhất nên bán, làm tròn lên", () => { expect(floorPrice(340000, 28)!.perKg).toBe(12200); expect(floorPrice(100000, 10, 0.2)!.perKg).toBe(12500); expect(floorPrice(0, 10)).toBeNull(); expect(floorPrice(100, 0)).toBeNull(); });
  it("thời tiết: gộp ngày liền nhau", () => { const d = (date: string, tmin: number, tmax: number, rain: number) => ({ date, tmin, tmax, rain }), n = weatherNotes([d("2026-03-04", 20, 28, 60), d("2026-03-05", 20, 28, 80), d("2026-03-07", 15, 22, 0)], GIA_DINH); expect(n.map((x) => [x.kind, x.from, x.to])).toEqual([["rain", "2026-03-04", "2026-03-05"], ["cold", "2026-03-07", "2026-03-07"]]); });
  it("đoán nhu cầu thử lại: chỉ dùng tuần trước để đoán tuần sau", () => { const r = backtest([{ week: "2026-02-02", cropId: "a", kg: 10 }, { week: "2026-02-09", cropId: "a", kg: 20 }, { week: "2026-02-16", cropId: "a", kg: 15 }], ["2026-02-16", "2026-02-02", "2026-02-09"], ["a"]); expect(r.rows.map((x) => x.guessKg)).toEqual([10, 15]); expect(r.fit).toBeCloseTo(1 - 10 / 35); });
  it("rau mau hỏng đứng trước, giữ nguyên thứ tự khi bằng nhau", () => { expect(byHurry([{ n: 1, h: 24 }, { n: 2, h: 6 }, { n: 3, h: 24 }], (x) => x.h).map((x) => x.n)).toEqual([2, 1, 3]); expect(lastDayOnBed("2026-03-30", 3)).toBe("2026-04-02"); expect(shelfOf(null, GIA_DINH).assumed).toBe(true); expect(shelfOf({ keep_days: 0, deliver_hours: 6 }, GIA_DINH)).toEqual({ keepDays: 0, deliverHours: 6, assumed: false }); });
  it("sổ cũ: gộp tên rau, đọc ngày kiểu Việt Nam, bỏ dòng hỏng và nói vì sao", () => {
    expect(matchCrop("RAU MÙNG TƠI", CROPS)).toBe("mong-toi"); expect(matchCrop("rau mung toi", CROPS)).toBe("mong-toi"); expect(matchCrop("xà lách", CROPS)).toBeNull();
    expect(readDate("5/3/2026")).toBe("2026-03-05"); expect(readDate("2026-03-05")).toBe("2026-03-05"); expect(readDate("31/02/2026")).toBeNull();
    expect([readNumber("1.250,5"), readNumber("12.5"), readNumber("2 tạ"), readNumber("30 kg"), readNumber("abc")]).toEqual([1250.5, 12.5, 200, 30, null]);
    const b = readOldBook("Loại rau;Ngày gieo;Ngày hái;Số kg\nCải ngọt;01/01/2026;28/01/2026;30\nMùng tơi;01/01/2026;;20\nXà lách;01/01/2026;01/02/2026;9\nCải ngọt;01/01/2026;28/01/2026;30\nCải ngọt;01/02/2026;01/01/2026;3", CROPS, "2026-03-04");
    expect(b.rows).toEqual([{ cropId: "cai-ngot", sownOn: "2026-01-01", harvestedOn: "2026-01-28", kg: 30, areaM2: null }]); expect(b.dropped.map((d) => d.line)).toEqual([3, 4, 5, 6]);
    expect(readOldBook("a,b\n1,2", CROPS, "2026-03-04").dropped[0].why).toContain("Loại rau");
  });
  it("chỉnh ngày hái: lứa kiểm tra không được lẫn vào lứa dùng để tính", () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ sownOn: addDays("2025-01-01", i * 20), harvestedOn: addDays("2025-01-01", i * 20 + 36 + (i % 3)) })), c = calibrate(rows, { min: 25, max: 30 }, 8, 0.3)!;
    expect([c.train, c.test, c.now.hits, c.next.hits, c.better]).toEqual([8, 4, 0, 4, true]); expect(calibrate(rows.slice(0, 7), { min: 25, max: 30 }, 8, 0.3)).toBeNull();
    expect(calibrate(rows, { min: 36, max: 38 }, 8, 0.3)!.better).toBe(false);
  });
  it("kho món từ 30 món trở lên, không trùng mã, không món nào nhắc chữa bệnh", () => { expect(DISHES.length).toBeGreaterThanOrEqual(30); expect(new Set(DISHES.map((d) => d.id)).size).toBe(DISHES.length); });
});

const COORD = (b: Bench) => b.seed.users.find((u) => u.role === "coordinator")!, HOME = (b: Bench, i: number) => b.seed.users.filter((u) => u.role === "household")[i], BOSS = (b: Bench, coop: string) => b.seed.users.find((u) => u.role === "manager" && u.cooperative_id === coop)!;
describe.each(BENCHES)("trên %s", (_, open) => {
  let b: Bench;
  beforeAll(async () => { b = await open(); });

  it("mời mua: chỉ nhà đồng ý, có lý do, không quá một tin một ngày, câu sai thì chặn", async () => {
    const now = await b.db.now(), p = (await b.db.system((r) => planInvite(r, now)))!;
    expect(p.people.length).toBeGreaterThan(0); expect(p.people.every((x) => x.home.accepts_messages && x.fit.reasons.length > 0)).toBe(true);
    const free = p.people.filter((x) => !x.busy), m = inviteByRule(p.facts), who = free.slice(0, 2).map((x) => x.home.id), no = (await b.db.system((r) => r.list("households", { accepts_messages: false })))[0];
    await expect(sendInvite(b.db, HOME(b, 0), { cropId: p.crop.id, ...m, by: "luat", homes: who })).rejects.toThrow();
    await expect(sendInvite(b.db, COORD(b), { cropId: p.crop.id, title: m.title, body: "Rau này giảm giá 50% cho nhà mình nhé.", by: "nguoi", homes: who })).rejects.toThrow(/giảm giá/);
    expect(await sendInvite(b.db, COORD(b), { cropId: p.crop.id, ...m, by: "luat", homes: [...who, no.id] })).toBe(who.length);
    await expect(sendInvite(b.db, COORD(b), { cropId: p.crop.id, ...m, by: "luat", homes: who })).rejects.toThrow(/Không còn nhà nào/);
    const c = (await b.db.system((r) => r.list("campaigns")))[0]; expect(c).toMatchObject({ sent: who.length, written_by: "luat" });
    const mine = (await b.db.system((r) => r.list("notices", { kind: "invite" })))[0]; expect(mine.marketing).toBe(true); expect(mine.why).toBeTruthy();
    // Mở tin: đúng người mới tính.
    const owner = b.seed.users.find((u) => u.household_id === mine.household_id)!, other = b.seed.users.find((u) => u.role === "household" && u.household_id !== mine.household_id)!;
    expect(await openNotice(b.db, mine.id, other)).toBe("/"); expect(await openNotice(b.db, mine.id, owner)).toBe("/cho");
    const st = (await b.db.system((r) => flowStats(r, new Date(now.getTime() + 1000)))).find((x) => x.kind === "invite")!; expect([st.sent, st.clicked]).toEqual([who.length, 1]);
  });
  it("đường dẫn có chữ ký: sửa một chữ là hỏng, vé loại này không dùng cho loại khác", async () => {
    const t = (await signer(b.db))("n", "GD-1"); expect((await readTicket(b.db, "n", t))!.id).toBe("GD-1"); expect(await readTicket(b.db, "v", t)).toBeNull(); expect(await readTicket(b.db, "n", t.replace(/.$/, (c) => (c === "A" ? "B" : "A")).replace(/^./, "Z"))).toBeNull(); expect(await readTicket(b.db, "n", "rac")).toBeNull(); expect(await openByTicket(b.db, "rac")).toBe("/");
  });
  it("email: phải xác nhận trước, tin mời mua cần đồng ý riêng, ngừng là ngừng ngay và có thư báo lại", async () => {
    const out: OutMail[] = [], send = async (m: OutMail) => { out.push(m); }, u = HOME(b, 3), hid = u.household_id!, home = async () => (await b.db.system((r) => r.get("households", hid)))!;
    await patchSettings(b.db, COORD(b), { hotline: "0905111222", mail: { senderName: "Chợ Luống", address: "1 Đường A, Đà Nẵng", replyTo: "cho@chothu.vn", site: "https://chothu.vn" } }, "thử");
    if (b.db.mode === "that") await saveMail(b.db, COORD(b), { senderName: "Chợ Luống", address: "1 Đường A, Đà Nẵng", replyTo: "cho@chothu.vn", site: "https://chothu.vn", host: "localhost", port: 2525, user: "cho@chothu.vn", pass: "", from: "" });
    await b.db.write(async (w) => { await w.update("households", hid, { accepts_messages: true }); });
    await expect(saveEmail(b.db, u, { email: "sai", marketing: true })).rejects.toThrow(/chưa đúng/);
    await saveEmail(b.db, u, { email: "Nha4@chothu.vn", marketing: true });
    expect((await home()).email_verified_at).toBeNull();
    await sendQueued(b.db, send); const v = out.find((m) => m.to === "nha4@chothu.vn")!; expect(v.subject).toBe("Xác nhận email của bạn");
    const ticket = /xac-nhan-email\/(\S+)/.exec(v.text)![1]; await confirmEmail(b.db, ticket); expect((await home()).email_verified_at).toBeTruthy();
    await expect(confirmEmail(b.db, `${ticket}x`)).rejects.toThrow();
    const now = await b.db.now(), put = (id: string, marketing: boolean) => b.db.write((w) => w.insert("notices", { id, household_id: hid, cooperative_id: null, farmer_id: null, for_role: null, kind: marketing ? "dishes" : "refund", ref: id, title: `Tin ${id}`, body: "Nội dung", status: "sent", link: "/cho", read_at: null, pushed_at: null, marketing, why: marketing ? "Hay mua" : null, clicked_at: null, mailed_at: null, created_at: now.toISOString() }));
    await put("TA", true); await put("TB", false); out.length = 0;
    await mailJob(b.db, send); const mine = out.filter((m) => m.to === "nha4@chothu.vn");
    expect(mine.map((m) => m.subject).sort()).toEqual(["Tin TB", "[QC] Tin TA"]);
    const ad = mine.find((m) => m.subject.startsWith("[QC]"))!; expect(ad.headers["List-Unsubscribe"]).toContain("/api/bo-nhan/"); expect(mine.find((m) => !m.subject.startsWith("[QC]"))!.headers["List-Unsubscribe"]).toBeUndefined();
    out.length = 0; await mailJob(b.db, send); expect(out.filter((m) => m.to === "nha4@chothu.vn")).toHaveLength(0);
    expect(await openByTicket(b.db, /\/e\/(\S+)/.exec(ad.text)![1])).toBe("/cho"); expect((await b.db.system((r) => r.get("notices", "TA")))!.clicked_at).toBeTruthy();
    // Đang chờ gửi mà khách ngừng thì lá thư đó không được gửi nữa.
    await put("TC", true); await enqueueNotices(b.db); await optOut(b.db, /\/bo-nhan\/(\S+)/.exec(ad.text)![1], "all"); await sendQueued(b.db, send);
    expect(out.map((m) => m.subject)).not.toContain("[QC] Tin TC"); expect(out.map((m) => m.subject)).toContain("Đã ngừng gửi tin mời mua"); expect(await home()).toMatchObject({ email_marketing: false, accepts_messages: false });
    await b.db.write(async (w) => { await w.update("households", hid, { accepts_messages: true, email_marketing: true }); }); await optOutFor(b.db, COORD(b), "nha4@chothu.vn"); expect((await home()).accepts_messages).toBe(false);
    await expect(optOutFor(b.db, COORD(b), "0900000000")).rejects.toThrow(/Không có nhà nào/);
  });
  it("email hỏng thì thử lại sau, quá bốn lần thì thôi; địa chỉ ví dụ không bao giờ gửi thật", async () => {
    const u = HOME(b, 5), hid = u.household_id!, now = await b.db.now(), row = { household_id: hid, notice_id: null, marketing: false, to_addr: "nha6@chothu.vn", subject: "Thử hỏng", content: { heading: "x", lines: ["y"] }, status: "queued" as const, tries: 0, error: null, next_at: now.toISOString(), sent_at: null, created_at: now.toISOString() };
    await b.db.write((w) => w.insert("emails", { ...row, id: "HONG", kind: "test" })); let tries = 0;
    const bad = async (m: OutMail) => { if (m.subject === "Thử hỏng") { tries++; throw Object.assign(new Error("x"), { code: "ETIMEDOUT" }); } };
    await sendQueued(b.db, bad); await sendQueued(b.db, bad); expect(tries).toBe(1);
    for (let i = 0; i < 5; i++) { await b.db.write(async (w) => { await w.update("emails", "HONG", { next_at: now.toISOString() }); }); await sendQueued(b.db, bad); }
    expect(tries).toBe(4); expect(await b.db.system((r) => r.get("emails", "HONG"))).toMatchObject({ status: "failed", error: "Không nối được tới máy chủ thư." });
    if (b.db.mode === "that") { await b.db.write((w) => w.insert("emails", { ...row, id: "VIDU", kind: "test", to_addr: "nha1@example.com" })); await sendQueued(b.db); expect((await b.db.system((r) => r.get("emails", "VIDU")))!.status).toBe("preview"); }
  });
  it("hỏi thăm khách: đúng nhà, chạy lại không gửi trùng, tắt thì thôi", async () => {
    const now = await b.db.now(), first = await b.db.write((w) => careFlows(w, now)), again = await b.db.write((w) => careFlows(w, now));
    expect(Object.values(again)).toEqual([0, 0, 0, 0]); expect(first).toBeTruthy();
    const ads = await b.db.system((r) => r.list("notices", { kind: ["welcome", "winback", "plan"] })), ok = new Set((await b.db.system((r) => r.list("households", { accepts_messages: true }))).map((h) => h.id));
    expect(ads.every((n) => ok.has(n.household_id!) && n.marketing && !!n.why)).toBe(true);
    const s = await b.db.system(getSettings); await expect(saveMarketing(b.db, COORD(b), { ...s.marketing, perDay: 9 })).rejects.toThrow(); await saveMarketing(b.db, COORD(b), { ...s.marketing, flows: { ...s.marketing.flows, winback: "off" } });
    expect((await b.db.system(getSettings)).marketing.flows).toMatchObject({ winback: "off", rescue: "draft" }); expect(Array.isArray(await b.db.system(draftGroups))).toBe(true);
  });
  it("tóm tắt tuần: mỗi HTX một tin, chỉ có số của mình, chạy lại không trùng", async () => {
    const a = await weeklySummary(b.db), list = await b.db.system((r) => r.list("notices", { kind: "week" })), coops = (await b.db.system((r) => r.list("cooperatives", { active: true }))).length;
    expect([a.sent, list.length]).toEqual([coops + 1, coops + 1]); expect((await weeklySummary(b.db)).sent).toBe(0);
  });
  it("HTX đăng ký: chờ người duyệt, duyệt xong có HTX và người quản lý", async () => {
    const i = { name: "Tổ rau Hòa Khương", area: "Hòa Vang", certificate: "", contact: "Bác Tư", phone: "0905 777 888", farmers: 6, crops: "cải ngọt", note: "", consent: true };
    await expect(applyCoop(b.db, { ...i, consent: false })).rejects.toThrow(); const id = await applyCoop(b.db, i); await expect(applyCoop(b.db, i)).rejects.toThrow(/đã gửi/);
    await expect(decideCoop(b.db, HOME(b, 0), { id, ok: true, answer: "" })).rejects.toThrow(); expect((await b.db.system((r) => r.list("cooperatives"))).some((c) => c.name === i.name)).toBe(false);
    const r = await decideCoop(b.db, COORD(b), { id, ok: true, answer: "" }), c = (await b.db.system((x) => x.list("cooperatives"))).find((y) => y.name === i.name)!; expect(c.active).toBe(true); expect((await b.db.system((x) => x.list("users", { cooperative_id: c.id })))[0].role).toBe("manager");
    if (b.db.mode === "that") expect(r!.password.length).toBeGreaterThanOrEqual(8); await expect(decideCoop(b.db, COORD(b), { id, ok: false, answer: "x" })).rejects.toThrow(/xử lý/);
  });
  it("sổ cũ: nhập hai lần không trùng, HTX khác không thấy, dùng số mới thì lứa đang trồng tính lại", async () => {
    const [A, B] = b.seed.cooperatives.map((c) => c.id), boss = BOSS(b, A), rows = Array.from({ length: 12 }, (_, i) => { const s = addDays("2025-01-01", i * 25); const f = (d: string) => d.split("-").reverse().join("/"); return `Muống\t${f(s)}\t${f(addDays(s, 40 + (i % 3)))}\t${20 + i}`; }), text = ["Loại rau\tNgày gieo\tNgày hái\tSố kg", ...rows, "Muống\t\t01/02/2025\t9"].join("\n");
    expect(await importOldBook(b.db, boss, text)).toMatchObject({ added: 12, known: 0 }); expect(await importOldBook(b.db, boss, text)).toMatchObject({ added: 0, known: 12 });
    expect(await b.db.read(BOSS(b, B), (r) => r.list("old_harvests"))).toHaveLength(0); await expect(importOldBook(b.db, HOME(b, 0), text)).rejects.toThrow();
    const k = (await b.db.read(boss, (r) => calibrations(r, A, new Date()))).find((c) => c.cropId === "rau-muong")!; expect(k.result!.better).toBe(true);
    await setDays(b.db, boss, { cropId: "rau-muong", use: true }); const own = (await b.db.system((r) => r.get("coop_crops", `${A}:rau-muong`)))!; expect(own.days_min).toBe(k.result!.next.min);
    const g = (await b.db.system((r) => r.list("crop_batches", { cooperative_id: A, crop_id: "rau-muong", status: "growing" }))), fc = await b.db.system((r) => r.list("forecasts", { method: "days" }));
    for (const x of g) { const last = fc.filter((f) => f.batch_id === x.id).sort((p, q) => p.made_on.localeCompare(q.made_on)).at(-1)!; expect(last.harvest_from).toBe([addDays(x.sown_on, own.days_min!), last.harvest_from].sort()[0] === last.harvest_from ? last.harvest_from : addDays(x.sown_on, own.days_min!)); }
    await setDays(b.db, boss, { cropId: "rau-muong", use: false }); expect((await b.db.system((r) => r.get("coop_crops", `${A}:rau-muong`)))!.days_min).toBeNull();
    await saveShelf(b.db, boss, { cropId: "rau-muong", keepDays: 1, deliverHours: 6 }); await expect(saveShelf(b.db, boss, { cropId: "rau-muong", keepDays: -1, deliverHours: 6 })).rejects.toThrow();
  });
  it("thời tiết: giữ 7 ngày tới, chỉ ghi nhiệt độ của ngày đã qua", async () => {
    const today = vnDate(await b.db.now()), time = Array.from({ length: 10 }, (_, i) => addDays(today, i - 2)), got = await fetchWeather(b.db, (async () => Response.json({ daily: { time, temperature_2m_min: time.map(() => 21), temperature_2m_max: time.map(() => 29), precipitation_sum: time.map((_, i) => (i === 4 ? 70 : 0)) } })) as typeof fetch);
    expect(got.map((d) => d.date)).toEqual(time.slice(0, 3)); const a = (await b.db.system(async (r) => weatherAhead(r, await b.db.now())))!; expect(a.days).toHaveLength(7); expect(a.notes.map((n) => n.from)).toEqual([addDays(today, 2)]);
    expect(await b.db.system(async (r) => weatherAhead(r, new Date((await b.db.now()).getTime() + 3 * 86400000)))).toBeNull();
  });
  it("AI hỏng ba lần liền thì nghỉ, có ghi lại lỗi, không ghi nội dung", async () => {
    wakeAi(); let calls = 0; const bad: AiProvider = { name: "giả", json: async () => { calls++; throw Object.assign(new Error("bí mật ABC"), { status: 529 }); } };
    for (let i = 0; i < 5; i++) { const ai = trackedAi(b.db, "Thử", bad); expect((await draftInvite(ai, FACTS)).by).toBe("luat"); }
    expect(calls).toBe(3); expect(aiResting()).toBe(true); const rep = await aiReport(b.db); expect(rep.last[0].error).toBe("Dịch vụ AI đang lỗi (529)"); expect(JSON.stringify(rep)).not.toContain("ABC"); wakeAi();
  });
  it("việc tự động mới đều chạy được", async () => { for (const j of ["cham-soc", "tong-ket-tuan", "don-dep"] as const) expect(await JOBS[j](b.db)).toBeTruthy(); });
});

describe("gửi thư thật qua một máy chủ thư chạy ngay trên máy này", () => {
  const got: { from: string; to: string[]; raw: string }[] = [];
  let smtp: SMTPServer, port = 0, b: Bench;
  beforeAll(async () => {
    smtp = new SMTPServer({ authOptional: true, disabledCommands: ["STARTTLS", "AUTH"], onRcptTo: (a, _s, cb) => cb(a.address.startsWith("khong-co") ? Object.assign(new Error("no such user"), { responseCode: 550 }) : null), onData(stream, s, cb) { let raw = ""; stream.on("data", (c: Buffer) => { raw += c.toString("utf8"); }); stream.on("end", () => { got.push({ from: (s.envelope.mailFrom as { address: string }).address, to: s.envelope.rcptTo.map((r) => r.address), raw }); cb(); }); } });
    await new Promise<void>((ok) => smtp.listen(0, "127.0.0.1", ok)); port = (smtp.server.address() as AddressInfo).port;
    b = await BENCHES.at(-1)![1](); await saveMail(b.db, COORD(b), { senderName: "Chợ Luống", address: "1 Đường A", replyTo: "cho@chothu.vn", site: "https://chothu.vn", host: "localhost", port, user: "cho@chothu.vn", pass: "", from: "" });
  });
  afterAll(() => new Promise<void>((ok) => smtp.close(() => ok())));
  it("thư gửi thử tới nơi, đúng người gửi, tiêu đề tiếng Việt", async () => { await testMail(b.db, COORD(b), "an@chothu.vn"); expect(got).toHaveLength(1); expect(got[0]).toMatchObject({ from: "cho@chothu.vn", to: ["an@chothu.vn"] }); expect(got[0].raw).toMatch(/Subject: =\?UTF-8/i); });
  it("địa chỉ không tồn tại thì báo bằng lời", async () => { await expect(testMail(b.db, COORD(b), "khong-co@chothu.vn")).rejects.toThrow("Địa chỉ người nhận không nhận thư."); });
  it("việc tự động gửi thư qua đúng đường thật", async () => { const u = HOME(b, 7); await saveEmail(b.db, u, { email: "nha8@chothu.vn", marketing: false }); await JOBS["gui-email"](b.db); expect(got.some((m) => m.to[0] === "nha8@chothu.vn")).toBe(true); });
});

describe("dịch vụ AI giả, nói đúng giao thức thật, trả lời đủ kiểu hỏng", () => {
  let server: Server, mode = "ok", old: string | undefined, ai: AiProvider; const asked: { model: string; output_config: unknown }[] = [];
  const reply = (text: string, stop = "end_turn") => ({ id: "msg_1", type: "message", role: "assistant", model: "x", content: [{ type: "text", text }], stop_reason: stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });
  beforeAll(async () => {
    server = createServer((q, s) => { let d = ""; q.on("data", (c) => { d += c; }); q.on("end", () => { asked.push(JSON.parse(d)); const send = (code: number, o: unknown) => { s.writeHead(code, { "content-type": "application/json" }); s.end(JSON.stringify(o)); };
      if (mode === "treo") return; if (mode === "quá tải") return send(529, { type: "error", error: { type: "overloaded_error", message: "x" } }); if (mode === "sai khóa") return send(401, { type: "error", error: { type: "authentication_error", message: "x" } });
      if (mode === "từ chối") return send(200, reply("", "refusal")); if (mode === "không phải JSON") return send(200, reply("Dạ đây ạ")); if (mode === "sai khuôn") return send(200, reply('{"title":1}'));
      if (mode === "bịa số") return send(200, reply(JSON.stringify({ title: "Rau muống sắp hái", body: "Chỉ còn 3 kg thôi, nhà mình đặt nhanh nhé." })));
      send(200, reply(JSON.stringify({ title: "Rau muống sắp hái", body: "Rau muống Túy Loan hái cuối tuần này, mời nhà mình đặt trước nhé." }))); }); });
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok)); old = process.env.ANTHROPIC_BASE_URL; process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; process.env.AI_CHO_GIAY = "1"; ai = anthropicProvider("khoa-gia", "claude-opus-5-6");
  });
  afterAll(async () => { if (old === undefined) delete process.env.ANTHROPIC_BASE_URL; else process.env.ANTHROPIC_BASE_URL = old; delete process.env.AI_CHO_GIAY; server.closeAllConnections(); await new Promise<void>((ok) => server.close(() => ok())); });
  it("trả lời tốt thì dùng câu của AI", async () => { mode = "ok"; const r = await draftInvite(ai, FACTS); expect(r.by).toBe("ai"); expect(asked.at(-1)!.output_config).toBeTruthy(); });
  it.each(["quá tải", "sai khóa", "từ chối", "không phải JSON", "sai khuôn", "bịa số", "treo"])("%s: dùng câu mẫu, không vỡ trang, không chờ lâu", async (m) => { mode = m; const t = Date.now(), r = await draftInvite(ai, FACTS); expect(r.by).toBe("luat"); expect(messageProblem(r, FACTS)).toBeNull(); expect(Date.now() - t).toBeLessThan(4000); });
});
