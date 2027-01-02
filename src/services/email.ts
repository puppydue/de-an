/**
 * Email: khách khai và xác nhận địa chỉ, chép thông báo sang email, gửi đi, ngừng nhận.
 * Tin về đơn hàng gửi tới email đã xác nhận. Tin mời mua cần thêm một lần đồng ý riêng.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { createTransport } from "nodemailer";
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader, Writer } from "@/data/db";
import type { Email, EmailContent, Household, User } from "@/data/types";
import { gioNgay } from "@/domain/dates";
import { cleanEmail, isExampleAddress, photosOf, renderEmail, subjectOf, type Sender } from "@/domain/email";
import { gioNhieu, inHours } from "@/domain/fit";
import { audit, fail, must, newId, requireRole, SYSTEM, type Actor } from "./core";
import { khoThu, MAU_THU, noiDungThu, thuMau } from "./email-noi-dung";
import { readTicket, signer } from "./links";
import { laMayMinh, siteUrl } from "./dia-chi";
import { getSecrets, getSettings, patchSettings, saveSecrets, type MailInfo, type Settings, type Smtp } from "./settings";

const HOUR = 3600_000, MAX_TRIES = 4, PER_TICK = 20, VERIFY_DAYS = 3;
export interface OutMail { from: string; replyTo?: string; to: string; subject: string; text: string; html: string; headers: Record<string, string>; attachments?: { filename: string; path: string; cid: string }[] }
export type SendMail = (m: OutMail) => Promise<unknown>;

export async function getSmtp(db: Database): Promise<Smtp | null> {
  const e = process.env;
  if (e.SMTP_HOST && e.SMTP_USER) return { host: e.SMTP_HOST, port: Number(e.SMTP_PORT) || 465, user: e.SMTP_USER, pass: e.SMTP_PASS ?? "", from: e.SMTP_FROM || e.SMTP_USER };
  return (await getSecrets(db)).smtp ?? null;
}
/** Ảnh nằm ngay trong thư (cid). Không lấy từ web nên khách vẫn thấy ảnh khi web chưa lên mạng. */
function dungThu(c: EmailContent, who: Sender, marketing: boolean) {
  const dir = path.join(/* turbopackIgnore: true */ process.cwd(), "public", "anh-thu"), co = new Set(photosOf(c).filter((f) => /^[\w-]+\.(jpg|png)$/.test(f) && existsSync(path.join(dir, f))));
  return { ...renderEmail(c, who, marketing, (f) => (co.has(f) ? `cid:${f}@rau-ni` : "")), attachments: [...co].map((f) => ({ filename: f, path: path.join(dir, f), cid: `${f}@rau-ni` })) };
}
const local = (host: string) => /^(localhost|127\.0\.0\.1)$/.test(host);
/** Luôn dùng đường truyền mã hóa, trừ khi máy chủ thư nằm ngay trên máy này (lúc kiểm thử). */
export function smtpSender(s: Smtp): SendMail {
  const t = createTransport({ host: s.host, port: s.port, secure: s.port === 465, requireTLS: s.port !== 465 && !local(s.host), ignoreTLS: local(s.host), auth: s.user && !local(s.host) ? { user: s.user, pass: s.pass } : undefined, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 });
  return async (m) => { try { return await t.sendMail(m); } finally { t.close(); } };
}
/** Lỗi gửi thư đổi thành câu người đọc hiểu được. Không bao giờ kèm mật khẩu. */
export function mailError(e: unknown): string {
  const x = e as { code?: string; responseCode?: number; message?: string };
  if (x.code === "EAUTH") return "Máy chủ thư không nhận tên đăng nhập hoặc mật khẩu ứng dụng.";
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ECONNREFUSED"].includes(x.code ?? "")) return "Không nối được tới máy chủ thư.";
  if (x.code === "EENVELOPE" || (x.responseCode ?? 0) >= 550) return "Địa chỉ người nhận không nhận thư.";
  return `Máy chủ thư báo lỗi ${x.responseCode ?? x.code ?? "lạ"}.`;
}

// ----- Cài đặt gửi thư -----
export async function saveMail(db: Database, user: User, i: MailInfo & { host: string; port: number; user: string; pass: string; from: string }) {
  requireRole(user, "coordinator");
  const site = i.site.trim().replace(/\/+$/, ""), replyTo = i.replyTo.trim() ? cleanEmail(i.replyTo) ?? fail("Email nhận trả lời chưa đúng.") : "";
  if (site && !/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(site)) fail("Địa chỉ web phải có dạng https://ten-mien.vn");
  await patchSettings(db, user, { mail: { senderName: i.senderName.trim().slice(0, 60) || "Rau Ni", address: i.address.trim().slice(0, 200), replyTo, site } }, "Sửa thông tin người gửi email");
  if (process.env.SMTP_HOST) return;
  const host = i.host.trim().toLowerCase(), old = (await getSecrets(db)).smtp;
  if (!host) { if (old) await saveSecrets(db, () => ({ smtp: null })); return; }
  if (!/^[a-z0-9.-]+$/.test(host) || !Number.isInteger(i.port) || i.port < 1 || i.port > 65535) fail("Máy chủ thư hoặc cổng chưa đúng.");
  const from = cleanEmail(i.from || i.user) ?? fail("Địa chỉ gửi đi chưa đúng.");
  // Google đưa mật khẩu ứng dụng có dấu cách để dễ đọc; khi dùng thì bỏ dấu cách.
  const pass = i.pass.replace(/\s/g, "") || (old && old.host === host && old.user === i.user.trim() ? old.pass : "") || (local(host) ? "" : fail("Hãy ghi mật khẩu ứng dụng."));
  await saveSecrets(db, () => ({ smtp: { host, port: i.port, user: i.user.trim(), pass, from } }));
}
/** Còn thiếu gì thì chưa được gửi email quảng cáo. */
export function mailGaps(s: Settings, smtp: Smtp | null): string[] {
  return [!smtp && "máy chủ thư", (!s.mail.site || (/\/\/(localhost|127\.)/.test(s.mail.site) && !(smtp && local(smtp.host)))) && "địa chỉ web thật", !s.mail.address && "địa chỉ người gửi", !s.hotline && "số điện thoại chợ", !s.mail.replyTo && "email nhận trả lời"].filter(Boolean) as string[];
}
export const senderOf = (s: Settings, smtp: Smtp | null): Sender => ({ name: s.mail.senderName, address: s.mail.address, phone: s.hotline, email: s.mail.replyTo || smtp?.from || "", site: laMayMinh(s.mail.site) ? "" : s.mail.site });

async function queue(w: Writer, now: Date, m: Pick<Email, "household_id" | "kind" | "to_addr" | "subject" | "content"> & Partial<Pick<Email, "notice_id" | "marketing" | "next_at">>) {
  const t = now.toISOString(), id = newId("THU");
  await w.insert("emails", { notice_id: null, marketing: false, next_at: t, ...m, id, status: "queued", tries: 0, error: null, sent_at: null, created_at: t });
  return id;
}

// ----- Khách khai email -----
const site = (s: Settings) => s.mail.site || siteUrl();
/** Khai hoặc đổi email. Địa chỉ mới phải xác nhận rồi chợ mới gửi thư vào đó. Để trống là bỏ email. */
export async function saveEmail(db: Database, user: User, i: { email: string; marketing: boolean }): Promise<string> {
  requireRole(user, "household");
  const now = await db.now(), t = now.toISOString(), email = i.email.trim() ? cleanEmail(i.email) ?? fail("Email chưa đúng, ví dụ ten@gmail.com.") : null, sign = await signer(db), smtp = await getSmtp(db);
  return db.write(async (w) => {
    const h = await must(w.get("households", user.household_id!), "nhà bạn"), s = await getSettings(w), consent = { email_marketing: !!email && i.marketing, email_consent_at: email && i.marketing ? h.email_consent_at ?? t : null };
    if (consent.email_marketing !== h.email_marketing) await audit(w, now, user, { entity: "household", entity_id: h.id, action: consent.email_marketing ? "Đồng ý nhận email mời mua" : "Ngừng nhận email mời mua", reason: "Khách tự chọn trong mục Tài khoản" });
    if (!email) { await w.update("households", h.id, { email: null, email_verified_at: null, ...consent }); await dropQueued(w, h.id); return "Đã bỏ email."; }
    if (email === h.email && h.email_verified_at) { await w.update("households", h.id, consent); if (!consent.email_marketing) await dropQueued(w, h.id, true); return "Đã lưu."; }
    const sentLately = (await w.list("emails", { household_id: h.id, kind: "verify" })).filter((e) => e.created_at > new Date(now.getTime() - HOUR).toISOString());
    if (sentLately.length >= 3) fail("Chợ vừa gửi mấy thư xác nhận. Hãy xem hộp thư, cả mục Thư rác, hoặc thử lại sau một giờ.");
    await w.update("households", h.id, { email, email_verified_at: null, ...consent });
    if (!smtp && db.mode === "that") return "Đã lưu email. Chợ chưa bật gửi thư, khi bật bạn bấm lưu lại để nhận thư xác nhận.";
    await queue(w, now, { household_id: h.id, kind: "verify", to_addr: email, subject: subjectOf("Xác nhận email của bạn", false), content: { heading: "Xác nhận email của bạn", lines: ["Có người vừa khai địa chỉ này để nhận tin về đơn rau ở Rau Ni.", `Đúng là bạn thì bấm nút dưới đây trong ${VERIFY_DAYS} ngày. Không phải bạn thì bỏ qua thư này, chợ sẽ không gửi gì thêm.`], button: { label: "Xác nhận email", url: `${site(s)}/xac-nhan-email/${sign("v", h.id, `${email} ${now.getTime() + VERIFY_DAYS * 24 * HOUR}`)}` } } });
    return "Đã gửi thư xác nhận. Mở thư và bấm nút trong đó.";
  });
}
const dropQueued = async (w: Writer, home: string, onlyMarketing = false) => { for (const e of await w.list("emails", { household_id: home, status: "queued", ...(onlyMarketing ? { marketing: true } : {}) })) if (e.kind === "notice") await w.update("emails", e.id, { status: "cancelled", error: "Khách không nhận nữa" }); };
export async function verifyTicket(db: Database, ticket: string) {
  const t = await readTicket(db, "v", ticket), [email, until] = (t?.extra ?? "").split(" ");
  if (!t || Number(until) < (await db.now()).getTime()) return null;
  const h = await db.system((r) => r.get("households", t.id));
  return h && h.email === email ? { home: h, email } : null;
}
export async function confirmEmail(db: Database, ticket: string) {
  const v = await verifyTicket(db, ticket) ?? fail("Đường dẫn này đã hết hạn hoặc email đã đổi. Hãy vào mục Tài khoản lưu lại email."), now = await db.now();
  await db.write(async (w) => { if ((await w.get("households", v.home.id))?.email !== v.email) fail("Email vừa được đổi."); await w.update("households", v.home.id, { email_verified_at: now.toISOString() }); });
}

// ----- Ngừng nhận -----
export type OptOut = "email" | "all";
export async function stopMarketing(w: Writer, now: Date, actor: Actor, homeId: string, what: OptOut, how: string) {
  const h = await must(w.get("households", homeId), "gia đình");
  if (!h.email_marketing && (what === "email" || !h.accepts_messages)) return false;
  await w.update("households", h.id, { email_marketing: false, email_consent_at: null, ...(what === "all" ? { accepts_messages: false } : {}) });
  await dropQueued(w, h.id, true);
  if (what === "all") for (const n of await w.list("notices", { household_id: h.id, status: "draft" })) await w.remove("notices", n.id);
  await audit(w, now, actor, { entity: "household", entity_id: h.id, action: what === "all" ? "Ngừng mọi tin mời mua" : "Ngừng nhận email mời mua", reason: how });
  // Luật yêu cầu xác nhận ngay khi nhận lời từ chối.
  if (h.email && h.email_verified_at) await queue(w, now, { household_id: h.id, kind: "optout", to_addr: h.email, subject: subjectOf("Đã ngừng gửi tin mời mua", false), content: { heading: "Đã ngừng gửi tin mời mua", lines: [`Chợ nhận yêu cầu của bạn lúc ${gioNgay(now.toISOString())} và ngừng ngay từ lúc đó.`, "Bạn vẫn nhận tin về đơn hàng của mình. Đổi ý thì bật lại trong mục Tài khoản."] } });
  return true;
}
export async function optOutTicket(db: Database, ticket: string): Promise<Household | null> { const t = await readTicket(db, "n", ticket); return t ? db.system((r) => r.get("households", t.id)) : null; }
export async function optOut(db: Database, ticket: string, what: OptOut) {
  const h = await optOutTicket(db, ticket) ?? fail("Đường dẫn không đúng."), now = await db.now();
  await db.write((w) => stopMarketing(w, now, SYSTEM, h.id, what, "Khách bấm Ngừng nhận tin trong email"));
}
/** Khách gọi điện hoặc trả lời thư: điều phối ghi giúp. */
export async function optOutFor(db: Database, user: User, contact: string) {
  requireRole(user, "coordinator");
  const now = await db.now(), key = contact.trim().toLowerCase(), digits = key.replace(/\D/g, "").replace(/^84(?=\d{9}$)/, "0");
  return db.write(async (w) => {
    const h = (await w.list("households")).filter((x) => x.email === key || (digits.length === 10 && x.phone === digits));
    if (!h.length) fail("Không có nhà nào dùng số điện thoại hay email này.");
    for (const x of h) await stopMarketing(w, now, user, x.id, "all", "Khách gọi điện hoặc trả lời thư");
    return h.map((x) => x.name).join(", ");
  });
}

// ----- Chép thông báo sang email rồi gửi -----
/** Giờ nhà này hay bấm tin hoặc đặt rau. Cần ít nhất ba lần mới đoán; chưa đủ thì gửi ngay. */
async function gioHay(r: Reader, now: Date) {
  const from = new Date(now.getTime() - 90 * 24 * HOUR).toISOString(), gio = (t: string) => new Date(Date.parse(t) + 7 * HOUR).getUTCHours(), dem = new Map<string, number[]>(), them = (id: string | null, t: string | null) => { if (id && t && t > from) dem.set(id, [...(dem.get(id) ?? []), gio(t)]); };
  for (const n of await r.list("notices", { marketing: true }, 5000)) them(n.household_id, n.clicked_at);
  for (const o of await r.list("preorders")) if (!o.weekly_plan_id) them(o.household_id, o.created_at);
  return (home: string) => gioNhieu(dem.get(home) ?? []);
}
/** Hẹn thư mời mua tới giờ đó trong hôm nay. Giờ đã qua, hoặc ngoài giờ được gửi, thì gửi ngay. */
export function henGio(now: Date, h: number | null): string { const vn = new Date(now.getTime() + 7 * HOUR), [a, b] = GIA_DINH.marketingHours; return h === null || h <= vn.getUTCHours() || h < a || h >= b ? now.toISOString() : new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate(), h) - 7 * HOUR).toISOString(); }
export async function enqueueNotices(db: Database): Promise<number> {
  const now = await db.now(), fresh = new Date(now.getTime() - 24 * HOUR).toISOString();
  if (!(await db.system((r) => r.list("notices", { mailed_at: null, status: "sent" }, 1))).length) return 0;
  const smtp = await getSmtp(db), sign = await signer(db);
  return db.write(async (w) => {
    const s = await getSettings(w), list = await w.list("notices", { mailed_at: null, status: "sent" }, 300), homes = new Map((await w.list("households", { id: list.flatMap((n) => (n.household_id ? [n.household_id] : [])) })).map((h) => [h.id, h]));
    const ready = !!smtp || db.mode === "demo", adReady = db.mode === "demo" || !mailGaps(s, smtp).length;
    const kho = list.some((n) => n.household_id) ? await khoThu(w, now, s) : null, gio = list.some((n) => n.marketing) ? await gioHay(w, now) : null;
    let made = 0;
    for (const n of list) {
      await w.update("notices", n.id, { mailed_at: now.toISOString() });
      const h = n.household_id ? homes.get(n.household_id) : undefined;
      if (!h?.email || !h.email_verified_at || !ready || n.created_at < fresh || (n.marketing && (!h.email_marketing || !adReady))) continue;
      const base = site(s), content = await noiDungThu(kho!, n, h, { mo: (den) => `${base}/e/${sign("m", n.id)}${den ? `?den=${encodeURIComponent(den)}` : ""}`, ...(n.marketing ? { ngung: `${base}/bo-nhan/${sign("n", h.id)}` } : {}) });
      await queue(w, now, { household_id: h.id, notice_id: n.id, kind: "notice", marketing: n.marketing, to_addr: h.email, subject: subjectOf(n.title, n.marketing), content, ...(n.marketing ? { next_at: henGio(now, gio!(h.id)) } : {}) }); made++;
    }
    return made;
  });
}
/** Gửi các thư đang chờ. Trước khi gửi vẫn xem lại khách có còn đồng ý không. */
export async function sendQueued(db: Database, send?: SendMail): Promise<{ sent: number; failed: number; cancelled: number }> {
  const now = await db.now(), t = now.toISOString(), smtp = await getSmtp(db), out = { sent: 0, failed: 0, cancelled: 0 };
  if (!(await db.system((r) => r.list("emails", { status: "queued" }, 1))).length) return out;
  // Bản xem thử không bao giờ gửi thư thật; thư chỉ để xem trên màn hình.
  const post = send ?? (smtp && db.mode === "that" ? smtpSender(smtp) : null);
  const batch = await db.write(async (w) => {
    const s = await getSettings(w), all = await w.list("emails", { status: "queued" }), dayAgo = new Date(now.getTime() - 24 * HOUR).toISOString();
    let room = s.marketing.emailsPerDay - (await w.list("emails", { status: "sent" })).filter((e) => (e.sent_at ?? "") > dayAgo).length;
    const take: Email[] = [], end = async (e: Email, status: Email["status"], error: string | null) => { await w.update("emails", e.id, { status, error }); if (status === "cancelled") out.cancelled++; };
    // Thư xác nhận và thư về đơn đi trước, thư mời mua đi sau.
    for (const e of all.filter((x) => x.next_at <= t).sort((a, b) => Number(a.marketing) - Number(b.marketing) || a.created_at.localeCompare(b.created_at))) {
      const h = e.household_id ? await w.get("households", e.household_id) : null;
      if (e.kind === "notice" && (h?.email !== e.to_addr || !h.email_verified_at)) { await end(e, "cancelled", "Khách đã đổi hoặc bỏ email"); continue; }
      if (e.marketing && !h!.email_marketing) { await end(e, "cancelled", "Khách không nhận nữa"); continue; }
      if (e.created_at < new Date(now.getTime() - 48 * HOUR).toISOString()) { await end(e, "cancelled", "Để quá hai ngày nên không gửi nữa"); continue; }
      if (db.mode === "demo" && !send) { await end(e, "preview", null); continue; }
      if (isExampleAddress(e.to_addr) && !send) { await end(e, "preview", "Địa chỉ ví dụ, không gửi thật"); continue; }
      if (!post || (e.marketing && !inHours(now, GIA_DINH.marketingHours)) || take.length >= PER_TICK || room <= 0) continue;
      room--; take.push(e);
      // Hẹn lần sau trước khi gửi: máy tắt giữa chừng thì 15 phút sau thử lại, không gửi dồn dập.
      await w.update("emails", e.id, { tries: e.tries + 1, next_at: new Date(now.getTime() + 15 * 60000 * 4 ** e.tries).toISOString() });
    }
    return { take, s };
  });
  if (!post) return out;
  const who = senderOf(batch.s, smtp);
  for (const e of batch.take) {
    const { html, text, attachments } = dungThu(e.content, who, e.marketing), headers: Record<string, string> = { "X-Cho-Luong-Id": e.id };
    if (e.marketing && e.content.optOut) Object.assign(headers, { "List-Unsubscribe": `<${e.content.optOut.replace("/bo-nhan/", "/api/bo-nhan/")}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" });
    let patch: Partial<Email>;
    try { await post({ from: `"${who.name.replace(/["\\\r\n]/g, "")}" <${smtp?.from ?? "cho@example.com"}>`, replyTo: who.email || undefined, to: e.to_addr, subject: e.subject, text, html, headers, attachments }); patch = { status: "sent", sent_at: new Date().toISOString(), error: null }; out.sent++; }
    catch (err) { const hard = ["EENVELOPE"].includes((err as { code?: string }).code ?? ""), last = hard || e.tries + 1 >= MAX_TRIES; patch = { error: mailError(err), ...(last ? { status: "failed" as const } : {}) }; if (last) out.failed++; }
    await db.write(async (w) => { if (await w.get("emails", e.id)) await w.update("emails", e.id, patch); });
  }
  return out;
}
export const mailJob = async (db: Database, send?: SendMail) => ({ queued: await enqueueNotices(db), ...(await sendQueued(db, send)) });

/** Điều phối bấm "Gửi thử": gửi ngay và báo lỗi thật, không xếp hàng. */
export async function testMail(db: Database, user: User, to: string, send?: SendMail, mau = "") {
  requireRole(user, "coordinator");
  if (db.mode === "demo" && !send) fail("Bản xem thử không gửi thư thật.");
  const addr = cleanEmail(to) ?? fail("Email nhận thử chưa đúng."), smtp = await getSmtp(db), s = await db.system(getSettings), now = await db.now();
  if (!smtp && !send) fail("Chưa khai máy chủ thư.");
  const m = mau ? await db.system(async (r) => thuMau(await khoThu(r, now, s), mau, site(s))) : null, content: EmailContent = m?.content ?? { heading: "Thư gửi thử", lines: ["Bạn đọc được thư này nghĩa là Rau Ni đã gửi email được."] }, subject = m ? subjectOf(`Thử: ${MAU_THU[mau].ten}`, m.marketing) : "Thư gửi thử từ Rau Ni", { html, text, attachments } = dungThu(content, senderOf(s, smtp), !!m?.marketing);
  let error: string | null = null;
  try { await (send ?? smtpSender(smtp!))({ from: `"${s.mail.senderName.replace(/["\\\r\n]/g, "")}" <${smtp?.from ?? "cho@example.com"}>`, to: addr, subject, text, html, headers: {}, attachments }); } catch (e) { error = mailError(e); }
  await db.write(async (w) => { const id = await queue(w, now, { household_id: null, kind: "test", to_addr: addr, subject, content }); await w.update("emails", id, error ? { status: "failed", error } : { status: "sent", sent_at: now.toISOString() }); });
  if (error) fail(error);
}
/** Khách bấm nút trong thư, hoặc bấm tin trong ứng dụng. Trả về trang cần mở. */
export async function openNotice(db: Database, id: string, user?: User | null, den?: string): Promise<string> {
  const n = await db.system((r) => r.get("notices", id));
  if (!n || (user && user.household_id !== n.household_id)) return "/";
  if (!n.clicked_at) { const now = await db.now(); await db.write(async (w) => { if (await w.get("notices", id)) await w.update("notices", id, { clicked_at: now.toISOString() }); }); }
  return den && /^\/(rau|mon)\/[\w-]{1,60}$/.test(den) ? den : n.link ?? "/thong-bao";
}
export const openByTicket = async (db: Database, ticket: string, den?: string) => { const t = await readTicket(db, "m", ticket); return t ? openNotice(db, t.id, null, den) : "/"; };
