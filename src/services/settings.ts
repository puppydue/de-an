/** Cài đặt điều phối sửa được ngay trên web. Chưa sửa thì lấy số giả định. */
import { randomBytes } from "node:crypto";
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader, Writer } from "@/data/db";
import type { User } from "@/data/types";
import { tien } from "@/domain/dates";
import { audit, fail, requireRole } from "./core";

export interface AutoRound { on: boolean; /** 0 = chủ nhật */ harvestWeekday: number; deliverAfterDays: number; openDaysBefore: number; lockHour: number }
export interface Settings { bank: { bin: string; account: string; name: string } | null; hotline: string; deliveryHours: string; maxUnpaidKg: number; feePercent: number; autoRound: AutoRound }
interface Secrets { bankKey: string; vapid: { publicKey: string; privateKey: string } | null; setupCode: string }

const DEFAULTS: Settings = { bank: null, hotline: "", deliveryHours: "", maxUnpaidKg: GIA_DINH.maxUnpaidKg, feePercent: GIA_DINH.platformFeePercent, autoRound: { on: false, harvestWeekday: 6, deliverAfterDays: 0, openDaysBefore: 6, lockHour: 18 } };
export async function getSettings(r: Reader): Promise<Settings> {
  const s = { ...DEFAULTS, ...((await r.get("settings", "chung"))?.value as Partial<Settings> | undefined) }, e = process.env;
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

async function patchSettings(db: Database, user: User, patch: Partial<Settings>, reason: string) {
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
export async function saveShop(db: Database, user: User, i: { hotline: string; deliveryHours: string; maxUnpaidKg: number; feePercent: number }) {
  if (!(i.maxUnpaidKg >= 1 && i.maxUnpaidKg <= 1000)) fail("Số kg giữ chỗ từ 1 tới 1000.");
  if (!(i.feePercent >= 0 && i.feePercent <= 50)) fail("Phí sàn từ 0 tới 50%.");
  return patchSettings(db, user, { hotline: i.hotline.trim().slice(0, 40), deliveryHours: i.deliveryHours.trim().slice(0, 80), maxUnpaidKg: i.maxUnpaidKg, feePercent: i.feePercent }, `Giữ chỗ tối đa ${i.maxUnpaidKg} kg, phí sàn ${i.feePercent}%`);
}
export async function saveAutoRound(db: Database, user: User, i: AutoRound) {
  const whole = (n: number, a: number, b: number) => Number.isInteger(n) && n >= a && n <= b;
  if (!whole(i.harvestWeekday, 0, 6) || !whole(i.deliverAfterDays, 0, 3) || !whole(i.openDaysBefore, 2, 14) || !whole(i.lockHour, 0, 23)) fail("Lịch mở đợt chưa đúng.");
  return patchSettings(db, user, { autoRound: i }, i.on ? "Bật tự mở đợt mỗi tuần" : "Tắt tự mở đợt mỗi tuần");
}
export const money = tien;
