/** Tài khoản: đăng nhập bằng số điện thoại, phiên, đổi và cấp lại mật khẩu, đăng ký gia đình, thiết lập lần đầu. */
import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import type { Database, Writer } from "@/data/db";
import { buildSeed } from "@/data/seed";
import { TABLE_NAMES, type Role, type User } from "@/data/types";
import { vnDate } from "@/domain/dates";
import { audit, fail, must, newId, notify, requireRole, SYSTEM } from "./core";
import { cleanPhone, DISTRICTS } from "./people";
import { getSecrets } from "./settings";

const DAY = 86400000, SESSION_DAYS = 30, MAX_FAILED = 5, LOCK_MINUTES = 15;
export const ROLE_LABEL: Record<Role, string> = { farmer: "Nông hộ", manager: "Quản lý HTX", household: "Gia đình", coordinator: "Điều phối" };

// ----- Mật khẩu và vé -----
/** Băm mật khẩu cố ý nặng để chống dò. Làm từng cái một, để nhiều người cùng đăng nhập không làm đứng máy của người đang xem. */
let luotBam: Promise<unknown> = Promise.resolve();
const derive = (password: string, salt: Buffer) => { const p = luotBam.then(() => bam(password, salt)); luotBam = p.catch(() => undefined); return p; };
const bam = (password: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(password.normalize("NFC"), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(password: string) { const salt = randomBytes(16); return `s1$${salt.toString("base64url")}$${(await derive(password, salt)).toString("base64url")}`; }
async function verify(password: string, stored: string) { const [, salt, hash] = stored.split("$"); return timingSafeEqual(await derive(password, Buffer.from(salt, "base64url")), Buffer.from(hash, "base64url")); }
const DUMMY = `s1$${Buffer.alloc(16).toString("base64url")}$${Buffer.alloc(32).toString("base64url")}`;
export const ticketId = (token: string) => createHash("sha256").update(token).digest("hex");
const EASY = new Set(["12345678", "123456789", "1234567890", "password", "matkhau123", "88888888", "11111111", "00000000", "abcd1234", "qwertyui"]);
export function checkPassword(p: string, phone = "") {
  if (p.length < 8) fail("Mật khẩu cần ít nhất 8 ký tự.");
  if (p.length > 200) fail("Mật khẩu quá dài.");
  if (EASY.has(p.toLowerCase()) || p === phone || /^(.)\1+$/.test(p)) fail("Mật khẩu này quá dễ đoán. Hãy chọn câu khác.");
}
/** Mật khẩu tạm dễ đọc qua điện thoại: không có 0/O, 1/I/L. */
const tempPassword = () => Array.from({ length: 10 }, () => "abcdefghkmnpqrstuvwxyz23456789"[randomInt(30)]).join("");

// ----- Chặn dò mật khẩu theo địa chỉ mạng (nhớ trong máy chủ, tắt mở lại thì đếm lại) -----
const hits = new Map<string, number[]>();
export function throttle(key: string, max: number, minutes: number) {
  const now = Date.now(), list = (hits.get(key) ?? []).filter((t) => now - t < minutes * 60000);
  if (list.length >= max) fail(`Bạn thử quá nhiều lần. Hãy đợi ${minutes} phút rồi thử lại.`);
  list.push(now); hits.set(key, list);
  if (hits.size > 10000) hits.clear();
}

// ----- Phiên -----
export interface SessionInfo { user: User; mustChange: boolean; phone: string }
async function openSession(w: Writer, now: Date, userId: string, device: string) {
  const token = randomBytes(32).toString("base64url"), t = now.toISOString();
  await w.insert("sessions", { id: ticketId(token), user_id: userId, device: device.slice(0, 120), created_at: t, seen_at: t, expires_at: new Date(now.getTime() + SESSION_DAYS * DAY).toISOString() });
  return token;
}
export async function readSession(db: Database, token: string): Promise<SessionInfo | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const now = await db.now(), id = ticketId(token);
  const x = await db.system(async (r) => { const s = await r.get("sessions", id); return s && s.expires_at > now.toISOString() ? { s, u: await r.get("users", s.user_id), a: await r.get("accounts", s.user_id) } : null; });
  if (!x?.u?.active || !x.a) return null;
  // Mỗi ngày gia hạn một lần: dùng thường xuyên thì không bị đăng xuất.
  if (now.getTime() - Date.parse(x.s.seen_at) > DAY) await db.write(async (w) => { if (await w.get("sessions", id)) await w.update("sessions", id, { seen_at: now.toISOString(), expires_at: new Date(now.getTime() + SESSION_DAYS * DAY).toISOString() }); });
  return { user: x.u, mustChange: x.a.must_change, phone: x.a.phone };
}
const endSessions = async (w: Writer, userId: string, keep?: string) => { for (const s of await w.list("sessions", { user_id: userId })) if (s.id !== keep) await w.remove("sessions", s.id); };
export const signOut = (db: Database, token: string) => db.write((w) => w.remove("sessions", ticketId(token)));

export async function signIn(db: Database, i: { phone: string; password: string; device: string }): Promise<{ token: string; user: User }> {
  const phone = cleanPhone(i.phone), now = await db.now(), wrong = "Số điện thoại hoặc mật khẩu chưa đúng.";
  const x = await db.system(async (r) => { const a = (await r.list("accounts", { phone }))[0]; return a ? { a, u: await r.get("users", a.id) } : null; });
  if (x?.a.locked_until && x.a.locked_until > now.toISOString()) fail(`Sai mật khẩu nhiều lần nên tài khoản tạm khóa ${LOCK_MINUTES} phút. Quên mật khẩu thì bấm "Quên mật khẩu".`);
  const ok = await verify(i.password, x?.a.password_hash ?? DUMMY);
  if (!x || !ok) {
    if (x) await db.write(async (w) => { const a = (await w.get("accounts", x.a.id))!, failed = a.failed + 1; await w.update("accounts", a.id, failed >= MAX_FAILED ? { failed: 0, locked_until: new Date(now.getTime() + LOCK_MINUTES * 60000).toISOString() } : { failed }); });
    return fail(wrong);
  }
  if (!x.u?.active) fail("Tài khoản này đã ngừng dùng. Hãy gọi cho chợ.");
  return db.write(async (w) => { await w.update("accounts", x.a.id, { failed: 0, locked_until: null, last_login_at: now.toISOString() }); return { token: await openSession(w, now, x.a.id, i.device), user: x.u! }; });
}

// ----- Tạo người dùng -----
async function insertAccount(w: Writer, now: Date, userId: string, phone: string, hash: string, mustChange: boolean) {
  if ((await w.list("accounts", { phone })).length) fail("Số điện thoại này đã có tài khoản. Hãy đăng nhập, hoặc bấm Quên mật khẩu.");
  await w.insert("accounts", { id: userId, phone, password_hash: hash, must_change: mustChange, failed: 0, locked_until: null, last_login_at: null, created_at: now.toISOString() });
}
export async function insertUser(w: Writer, now: Date, i: Pick<User, "name" | "role"> & Partial<Pick<User, "cooperative_id" | "farmer_id" | "household_id">>): Promise<User> {
  const u: User = { id: newId("U"), cooperative_id: null, farmer_id: null, household_id: null, ...i, auth_user_id: randomUUID(), active: true, created_at: now.toISOString() };
  await w.insert("users", u);
  return u;
}
export async function registerHousehold(db: Database, i: { phone: string; password: string; name: string; size: number; district: string; address: string; consent: boolean; messages?: boolean; device: string }) {
  const phone = cleanPhone(i.phone), name = i.name.trim(), address = i.address.trim(), now = await db.now();
  if (!name || name.length > 80) fail("Hãy ghi tên nhà mình.");
  checkPassword(i.password, phone);
  if (!Number.isInteger(i.size) || i.size < 1 || i.size > 20) fail("Số người từ 1 tới 20.");
  if (!DISTRICTS.includes(i.district)) fail("Hiện chỉ giao trong Đà Nẵng.");
  if (address.length < 5 || address.length > 200) fail("Hãy ghi rõ số nhà, tên đường.");
  if (!i.consent) fail("Bạn cần đồng ý cho chợ lưu tên, số điện thoại, địa chỉ để giao rau.");
  const hash = await hashPassword(i.password);
  return db.write(async (w) => {
    const id = newId("GD"), t = now.toISOString();
    await w.insert("households", { id, name, size: i.size, tastes: [], avoid: [], meals_per_week: 5, district: i.district, accepts_messages: i.messages ?? false, phone, address, delivery_note: null, refund_bank: null, refund_account: null, consent_at: t, created_at: t, email: null, email_verified_at: null, email_marketing: false, email_consent_at: null, favorites: [], addresses: [], gate_photo: null, menu: null, lat: null, lng: null });
    const user = await insertUser(w, now, { name, role: "household", household_id: id });
    await insertAccount(w, now, user.id, phone, hash, false);
    await audit(w, now, user, { entity: "user", entity_id: user.id, action: "Đăng ký tài khoản", reason: "Gia đình tự đăng ký và đồng ý cho lưu thông tin" });
    return { token: await openSession(w, now, user.id, i.device), user };
  });
}

/** Điều phối cấp cho mọi người; quản lý HTX chỉ cấp cho nông hộ của mình. */
function mayManage(actor: User, target: User) {
  if (actor.role === "coordinator") return;
  if (actor.role === "manager" && target.role === "farmer" && target.cooperative_id === actor.cooperative_id) return;
  fail("Bạn không có quyền với tài khoản này.");
}
/** Cấp mật khẩu tạm. Chỉ hiện một lần cho người cấp; lần đăng nhập tới phải đổi. */
export async function issuePassword(db: Database, actor: User, userId: string, rawPhone?: string): Promise<{ phone: string; password: string; name: string }> {
  requireRole(actor, "coordinator", "manager");
  const now = await db.now(), password = tempPassword(), hash = await hashPassword(password);
  return db.write(async (w) => {
    const u = await must(w.get("users", userId), "người dùng"), a = await w.get("accounts", userId);
    mayManage(actor, u);
    if (!u.auth_user_id) await w.update("users", u.id, { auth_user_id: randomUUID() });
    const phone = rawPhone ? cleanPhone(rawPhone) : a?.phone ?? fail("Hãy ghi số điện thoại để đăng nhập.");
    if (!a) await insertAccount(w, now, u.id, phone, hash, true);
    else {
      if (phone !== a.phone && (await w.list("accounts", { phone })).length) fail("Số điện thoại này đã thuộc tài khoản khác.");
      await w.update("accounts", u.id, { phone, password_hash: hash, must_change: true, failed: 0, locked_until: null });
      await endSessions(w, u.id);
    }
    await audit(w, now, actor, { entity: "user", entity_id: u.id, cooperative_id: u.cooperative_id, action: a ? "Cấp lại mật khẩu" : "Tạo tài khoản đăng nhập", reason: `${ROLE_LABEL[u.role]}, số cuối ${phone.slice(-3)}` });
    return { phone, password, name: u.name };
  });
}
export async function createStaff(db: Database, actor: User, i: { name: string; role: string; cooperativeId: string; phone: string }) {
  requireRole(actor, "coordinator");
  const now = await db.now(), name = i.name.trim().slice(0, 80) || fail("Hãy ghi tên."), phone = cleanPhone(i.phone);
  if (i.role !== "manager" && i.role !== "coordinator") fail("Vai trò chưa đúng.");
  const id = await db.write(async (w) => {
    if ((await w.list("accounts", { phone })).length) fail("Số điện thoại này đã có tài khoản.");
    if (i.role === "manager") await must(w.get("cooperatives", i.cooperativeId), "HTX");
    const u = await insertUser(w, now, i.role === "manager" ? { name, role: "manager", cooperative_id: i.cooperativeId } : { name, role: "coordinator" });
    await audit(w, now, actor, { entity: "user", entity_id: u.id, cooperative_id: u.cooperative_id, action: "Thêm người dùng", reason: `${name}, ${ROLE_LABEL[u.role]}` });
    return u.id;
  });
  return issuePassword(db, actor, id, phone);
}
export async function setUserActive(db: Database, actor: User, userId: string, active: boolean) {
  requireRole(actor, "coordinator", "manager");
  const now = await db.now();
  if (userId === actor.id) fail("Bạn không tự khóa mình được.");
  return db.write(async (w) => {
    const u = await must(w.get("users", userId), "người dùng");
    mayManage(actor, u);
    await w.update("users", u.id, { active });
    if (!active) await endSessions(w, u.id);
    await audit(w, now, actor, { entity: "user", entity_id: u.id, cooperative_id: u.cooperative_id, action: active ? "Mở lại tài khoản" : "Khóa tài khoản", reason: ROLE_LABEL[u.role] });
  });
}
export async function changePassword(db: Database, user: User, i: { old: string; next: string; token: string }) {
  const now = await db.now(), a = await db.system((r) => r.get("accounts", user.id)) ?? fail("Tài khoản này không có mật khẩu.");
  if (!(await verify(i.old, a.password_hash))) fail("Mật khẩu đang dùng chưa đúng.");
  checkPassword(i.next, a.phone);
  if (i.next === i.old) fail("Mật khẩu mới phải khác mật khẩu cũ.");
  const hash = await hashPassword(i.next);
  await db.write(async (w) => { await w.update("accounts", user.id, { password_hash: hash, must_change: false }); await endSessions(w, user.id, ticketId(i.token)); await audit(w, now, user, { entity: "user", entity_id: user.id, cooperative_id: user.cooperative_id, action: "Đổi mật khẩu", reason: "Tự đổi, các máy khác bị đăng xuất" }); });
}
export const signOutOthers = (db: Database, user: User, token: string) => db.write((w) => endSessions(w, user.id, ticketId(token)));
export const verifyOwn = async (db: Database, user: User, password: string) => { const a = await db.system((r) => r.get("accounts", user.id)); if (!a || !(await verify(password, a.password_hash))) fail("Mật khẩu chưa đúng."); };

/** Quên mật khẩu: báo cho người quản lý gọi lại. Không nói số đó có tài khoản hay không. */
export async function askNewPassword(db: Database, rawPhone: string) {
  const phone = cleanPhone(rawPhone), now = await db.now(), day = vnDate(now);
  await db.write(async (w) => {
    const a = (await w.list("accounts", { phone }))[0], u = a && (await w.get("users", a.id));
    if (!u?.active) return;
    const n = { kind: "forgot", ref: `${u.id}:${day}`, title: `${u.name} quên mật khẩu`, body: `Gọi lại đúng số ${phone} để chắc là chính người đó, rồi cấp mật khẩu tạm.` };
    await notify(w, now, { ...n, for_role: "coordinator", link: `/dieu-phoi/quan-ly/nguoi-dung?tim=${phone}` });
    if (u.role === "farmer") await notify(w, now, { ...n, cooperative_id: u.cooperative_id!, link: "/htx/nong-ho" });
  });
}

// ----- Lần đầu mở web -----
export const needsSetup = async (db: Database) => db.mode === "that" && !(await db.system((r) => r.list("users", { role: "coordinator" }))).length;
export async function setup(db: Database, i: { code: string; name: string; phone: string; password: string; sample: boolean; device: string }) {
  if (!(await needsSetup(db))) fail("Hệ thống đã được thiết lập rồi. Hãy đăng nhập.");
  const code = (await getSecrets(db)).setupCode, now = await db.now(), phone = cleanPhone(i.phone), name = i.name.trim().slice(0, 80) || fail("Hãy ghi tên bạn.");
  if (i.code.replace(/\D/g, "") !== code) fail("Mã thiết lập chưa đúng. Xem mã ở cửa sổ lệnh đang chạy web.");
  checkPassword(i.password, phone);
  const hash = await hashPassword(i.password), seed = buildSeed(now);
  seed.users = seed.users.filter((u) => u.role !== "coordinator").map((u) => ({ ...u, auth_user_id: randomUUID() }));
  const keep = new Set(["crops", "dishes", "dish_ingredients"]);
  return db.write(async (w) => {
    if ((await w.list("users", { role: "coordinator" })).length) fail("Hệ thống vừa được người khác thiết lập.");
    // Web có thể đã tự tải thời tiết, tin tức trước khi ai đó thiết lập: dòng nào có rồi thì giữ dòng thật, chỉ nạp phần còn thiếu.
    for (const t of TABLE_NAMES) if ((i.sample || keep.has(t)) && seed[t].length) {
      const co = new Set((await w.list(t)).map((x) => (x as { id: string }).id)), them = (seed[t] as { id: string }[]).filter((x) => !co.has(x.id));
      if (them.length) await w.insert(t, them as never);
    }
    const user = await insertUser(w, now, { name, role: "coordinator" });
    await insertAccount(w, now, user.id, phone, hash, false);
    await audit(w, now, SYSTEM, { entity: "he_thong", entity_id: "thiet-lap", action: "Thiết lập lần đầu", reason: i.sample ? "Có nạp dữ liệu mẫu (giả định)" : "Chỉ nạp loại rau và kho món (số giả định)" });
    return { token: await openSession(w, now, user.id, i.device), user };
  });
}
