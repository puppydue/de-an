/** Cài đặt điều phối sửa được ngay trên web. Chưa sửa thì lấy số giả định. */
import { diaChiTam, laMayMinh } from "./dia-chi";
import { randomBytes } from "node:crypto";
import { GIA_DINH, NGUON_TIN } from "@/config/gia-dinh";
import type { Database, Reader, Writer } from "@/data/db";
import type { User } from "@/data/types";
import { tien } from "@/domain/dates";
import type { FeeRule } from "@/domain/giao-hang";
import type { ClaimRule, PayRule } from "@/domain/tu-chay";
import { DISTRICTS } from "@/config/khu-vuc";
import { audit, fail, requireRole } from "./core";

export interface AutoRound { on: boolean; /** 0 = chủ nhật */ harvestWeekday: number; /** Nhiều ngày hái trong tuần. Trống thì dùng harvestWeekday. */ harvestWeekdays?: number[]; deliverAfterDays: number; openDaysBefore: number; lockHour: number }
/** off = không làm; draft = máy soạn, người bấm gửi; auto = máy tự gửi. */
export type FlowMode = "off" | "draft" | "auto";
export type FlowId = "welcome" | "dishes" | "favorite" | "last" | "rescue" | "winback" | "plan" | "after";
export interface Marketing { flows: Record<FlowId, FlowMode>; perDay: number; perWeek: number; emailsPerDay: number }
/** Thông tin người gửi, bắt buộc phải có trong email quảng cáo. */
export interface MailInfo { senderName: string; address: string; replyTo: string; site: string }
export interface Smtp { host: string; port: number; user: string; pass: string; from: string }
export interface Hub { name: string; address: string; lat: number | null; lng: number | null }
/** carrier: ai giao. own là người của chợ, ahamove là gọi tài xế Ahamove. */
export interface ShipRule extends FeeRule { slots: string[]; pickup: boolean; hub: Hub; carrier: "own" | "ahamove"; autoAssign: boolean }
export interface Settings { ship: ShipRule; bank: { bin: string; account: string; name: string } | null; /** Tài khoản dùng chung việc riêng: khoản không giống đơn nào thì bỏ qua, không ghi vào chợ. */ bankPrivate: boolean; hotline: string; deliveryHours: string; maxUnpaidKg: number; feePercent: number; autoRound: AutoRound; /** Tới ngày giao, mọi HTX gom xong thì tự chuyển đơn sang "Đang giao". */ autoDeliver: boolean; /** Nguồn tin báo (RSS) cho bản tin nhà nông. */ news: { name: string; url: string }[]; marketing: Marketing; mail: MailInfo; pay: PayRule & { /** Máy được tự chuyển tiền đi. */ auto: boolean }; claim: ClaimRule & { /** Ai chịu tiền hoàn do rau hỏng, thiếu, nhầm. */ bearer: "coop" | "market" } }
export interface AhaKey { apiKey: string; mobile: string; /** thu là máy chủ thử của Ahamove, that là chạy thật. */ env: "thu" | "that"; hookKey: string; token?: string; tokenAt?: string }
/** Nơi nhận tin của chợ: n8n, Zapier hay máy chủ riêng. */
export interface Hook { url: string; secret: string; phone: boolean }
/** Khóa đọc giao dịch của SePay. since: chỉ đọc từ lúc nối. */
export interface SepayKey { token: string; env: "thu" | "that"; since: string; ok: string | null; error: string | null }
export interface Secrets { sepay?: SepayKey | null; payos?: { clientId: string; apiKey: string; checksum: string } | null; ai?: { key: string; model: string } | null; hook?: Hook | null; aha?: AhaKey | null; smtp?: Smtp | null; /** Khóa ký các đường dẫn trong email. */ linkKey?: string; bankKey: string; vapid: { publicKey: string; privateKey: string } | null; setupCode: string }

const DEFAULTS: Settings = { ship: { fees: Object.fromEntries(DISTRICTS.map((d) => [d, 0])), freeFrom: 0, slots: [], pickup: false, hub: { name: "Điểm gom của chợ", address: "", lat: null, lng: null }, carrier: "own", autoAssign: true }, bank: null, bankPrivate: false, hotline: "", deliveryHours: "", maxUnpaidKg: GIA_DINH.maxUnpaidKg, feePercent: GIA_DINH.platformFeePercent, autoRound: { on: false, harvestWeekday: 6, deliverAfterDays: 0, openDaysBefore: 6, lockHour: 18 }, autoDeliver: true, pay: { ...GIA_DINH.pay, auto: true }, claim: { ...GIA_DINH.claim, bearer: "coop" }, news: NGUON_TIN,
  marketing: { flows: { welcome: "auto", dishes: "auto", favorite: "auto", last: "auto", rescue: "auto", winback: "auto", plan: "auto", after: "auto" }, perDay: GIA_DINH.marketingPerDay, perWeek: GIA_DINH.marketingPerWeek, emailsPerDay: GIA_DINH.emailsPerDay }, mail: { senderName: "Rau Ni", address: "", replyTo: "", site: "" } };
export async function getSettings(r: Reader): Promise<Settings> {
  const v = (await r.get("settings", "chung"))?.value as Partial<Settings> | undefined, s = { ...DEFAULTS, ...v }, e = process.env;
  s.marketing = { ...DEFAULTS.marketing, ...v?.marketing, flows: { ...DEFAULTS.marketing.flows, ...v?.marketing?.flows } };
  s.ship = { ...DEFAULTS.ship, ...v?.ship }; s.pay = { ...DEFAULTS.pay, ...v?.pay }; s.claim = { ...DEFAULTS.claim, ...v?.claim };
  if (s.ship.slots.length) s.deliveryHours = s.ship.slots.join(", ");
  s.mail = { ...DEFAULTS.mail, ...v?.mail };
  s.mail.site = (s.mail.site || e.DIA_CHI_WEB || "").replace(/\/+$/, "");
  if (laMayMinh(s.mail.site)) s.mail.site = diaChiTam() || s.mail.site;
  if (!s.bank && e.NGAN_HANG_BIN && e.NGAN_HANG_SO_TK) s.bank = { bin: e.NGAN_HANG_BIN, account: e.NGAN_HANG_SO_TK, name: e.NGAN_HANG_TEN_TK ?? "" };
  return s;
}
const put = async (w: Writer, id: string, value: unknown) => ((await w.get("settings", id)) ? w.update("settings", id, { value }) : w.insert("settings", { id, value }));
/** Khóa bí mật máy tự sinh ở lần dùng đầu. Không bao giờ gửi ra màn hình trừ khóa ngân hàng cho điều phối. */
export async function getSecrets(db: Database): Promise<Secrets> {
  const old = (await db.system((r) => r.get("settings", "bi-mat")))?.value as Secrets | undefined;
  if (old) return old;
  return db.write(async (w) => {
    const again = (await w.get("settings", "bi-mat"))?.value as Secrets | undefined;
    if (again) return again;
    const made: Secrets = { bankKey: randomBytes(24).toString("hex"), vapid: null, setupCode: String(100000 + (randomBytes(4).readUInt32BE() % 900000)) };
    await put(w, "bi-mat", made);
    return made;
  });
}
/** Đọc rồi sửa trong một lần, để hai người mở trang cùng lúc không đè khóa của nhau. */
export async function saveSecrets(db: Database, patch: (now: Secrets) => Partial<Secrets>): Promise<Secrets> {
  await getSecrets(db);
  return db.write(async (w) => { const old = (await w.get("settings", "bi-mat"))!.value as Secrets, next = { ...old, ...patch(old) }; await put(w, "bi-mat", next); return next; });
}

export async function patchSettings(db: Database, user: User, patch: Partial<Settings>, reason: string) {
  requireRole(user, "coordinator");
  const now = await db.now();
  await db.write(async (w) => { await put(w, "chung", { ...(await getSettings(w)), ...patch }); await audit(w, now, user, { entity: "settings", entity_id: "chung", action: "Sửa cài đặt", reason }); });
}
export async function saveBank(db: Database, user: User, i: { bin: string; account: string; name: string }) {
  if (!i.bin && !i.account) return patchSettings(db, user, { bank: null }, "Bỏ tài khoản nhận tiền");
  const account = i.account.replace(/\s/g, "");
  if (!/^\d{6}$/.test(i.bin)) fail("Hãy chọn ngân hàng.");
  if (!/^[A-Za-z0-9]{4,19}$/.test(account)) fail("Số tài khoản chưa đúng.");
  const name = i.name.trim().toUpperCase().slice(0, 60) || fail("Hãy ghi tên chủ tài khoản.");
  return patchSettings(db, user, { bank: { bin: i.bin, account, name } }, `Tài khoản nhận tiền: ngân hàng ${i.bin}, số cuối ${account.slice(-4)}`);
}
export async function saveShop(db: Database, user: User, i: { hotline: string; deliveryHours?: string; maxUnpaidKg: number; feePercent: number }) {
  if (!(i.maxUnpaidKg >= 1 && i.maxUnpaidKg <= 1000)) fail("Số kg giữ chỗ từ 1 tới 1000.");
  if (!(i.feePercent >= 0 && i.feePercent <= 50)) fail("Phí sàn từ 0 tới 50%.");
  return patchSettings(db, user, { hotline: i.hotline.trim().slice(0, 40), ...(i.deliveryHours !== undefined ? { deliveryHours: i.deliveryHours.trim().slice(0, 80) } : {}), maxUnpaidKg: i.maxUnpaidKg, feePercent: i.feePercent }, `Giữ chỗ tối đa ${i.maxUnpaidKg} kg, phí sàn ${i.feePercent}%`);
}
export async function saveShip(db: Database, user: User, i: ShipRule) {
  if (Object.entries(i.fees).some(([d, f]) => !DISTRICTS.includes(d) || !Number.isInteger(f) || f < 0 || f > 200000)) fail("Phí giao từ 0 tới 200.000đ.");
  if (!Number.isInteger(i.freeFrom) || i.freeFrom < 0) fail("Mức miễn phí chưa đúng.");
  const slots = [...new Set(i.slots.map((s) => s.trim().slice(0, 40)).filter(Boolean))].slice(0, 6), hub = { ...i.hub, name: i.hub.name.trim().slice(0, 80) || "Điểm gom của chợ", address: i.hub.address.trim().slice(0, 200) };
  if ((i.pickup || i.carrier === "ahamove") && !hub.address) fail("Hãy ghi địa chỉ điểm gom.");
  if (hub.lat !== null && (Math.abs(hub.lat - 16.05) > 0.6 || Math.abs((hub.lng ?? 0) - 108.2) > 0.6)) fail("Tọa độ điểm gom không nằm quanh Đà Nẵng.");
  return patchSettings(db, user, { ship: { ...i, slots, hub } }, `Giao hàng: ${i.carrier === "own" ? "người của chợ" : "Ahamove"}, miễn phí từ ${tien(i.freeFrom)}`);
}
export async function saveAutoRound(db: Database, user: User, i: AutoRound) {
  const whole = (n: number, a: number, b: number) => Number.isInteger(n) && n >= a && n <= b;
  if (i.harvestWeekdays && (!i.harvestWeekdays.length || i.harvestWeekdays.some((d) => !whole(d, 0, 6)))) fail("Hãy chọn ít nhất một ngày hái.");
  if (!whole(i.harvestWeekday, 0, 6) || !whole(i.deliverAfterDays, 0, 3) || !whole(i.openDaysBefore, 2, 14) || !whole(i.lockHour, 0, 23)) fail("Lịch mở đợt chưa đúng.");
  return patchSettings(db, user, { autoRound: i }, i.on ? "Bật tự mở đợt mỗi tuần" : "Tắt tự mở đợt mỗi tuần");
}
export async function saveMarketing(db: Database, user: User, i: Marketing) {
  const whole = (n: number, a: number, b: number) => Number.isInteger(n) && n >= a && n <= b;
  if (Object.values(i.flows).some((m) => !["off", "draft", "auto"].includes(m))) fail("Cách gửi chưa đúng.");
  if (!whole(i.perDay, 1, 3) || !whole(i.perWeek, 1, 7)) fail("Mỗi nhà nhận 1 tới 3 tin mời mua một ngày, 1 tới 7 tin một tuần.");
  if (!whole(i.emailsPerDay, 0, 5000)) fail("Số email mỗi ngày từ 0 tới 5000.");
  return patchSettings(db, user, { marketing: i }, `Tin tự động: ${Object.entries(i.flows).map(([k, m]) => `${k}=${m}`).join(", ")}; mỗi nhà ${i.perDay} tin một ngày, ${i.perWeek} tin một tuần`);
}
export const saveAutoDeliver = (db: Database, user: User, on: boolean) => patchSettings(db, user, { autoDeliver: on }, on ? "Bật tự bắt đầu giao" : "Tắt tự bắt đầu giao");
export async function saveNews(db: Database, user: User, raw: string) {
  const news = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const [name, url] = l.split("|").map((x) => x.trim()); if (!name || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s]*)?$/i.test(url ?? "")) fail(`Dòng "${l.slice(0, 40)}" chưa đúng. Ghi: Tên báo | https://địa-chỉ-rss`); return { name: name.slice(0, 60), url: url.slice(0, 300) }; });
  if (news.length > 12) fail("Tối đa 12 nguồn.");
  return patchSettings(db, user, { news }, news.length ? `Nguồn tin: ${news.map((n) => n.name).join(", ")}` : "Bỏ hết nguồn tin");
}
export const money = tien;

export const harvestDays = (a: AutoRound) => (a.harvestWeekdays?.length ? [...new Set(a.harvestWeekdays)].sort() : [a.harvestWeekday]);
export async function savePayRule(db: Database, user: User, i: { auto: boolean; holdDays: number; maxEach: number; maxDay: number; autoMax: number; autoTimes: number; replyHours: number; bearer: string }) {
  const whole = (n: number, a: number, b: number) => Number.isInteger(n) && n >= a && n <= b;
  if (!whole(i.holdDays, GIA_DINH.complaintDays, 30)) fail(`Giữ tiền từ ${GIA_DINH.complaintDays} tới 30 ngày, không ngắn hơn hạn khiếu nại.`);
  if (!whole(i.maxEach, 10000, 200000000) || !whole(i.maxDay, i.maxEach, 1000000000)) fail("Mức một ngày phải từ mức một lệnh trở lên.");
  if (!whole(i.autoMax, 0, 1000000) || !whole(i.autoTimes, 0, 20) || !whole(i.replyHours, 1, 168)) fail("Luật khiếu nại chưa đúng.");
  const old = await db.system(getSettings);
  return patchSettings(db, user, { pay: { ...old.pay, auto: i.auto, holdDays: i.holdDays, maxEach: i.maxEach, maxDay: i.maxDay }, claim: { autoMax: i.autoMax, autoTimes: i.autoTimes, replyHours: i.replyHours, bearer: i.bearer === "market" ? "market" : "coop" } }, `Tự chuyển tiền: ${i.auto ? `bật, một lệnh tới ${tien(i.maxEach)}, một ngày tới ${tien(i.maxDay)}` : "tắt"}; tự hoàn tới ${tien(i.autoMax)}; ${i.bearer === "market" ? "chợ" : "HTX"} chịu tiền hoàn`);
}
