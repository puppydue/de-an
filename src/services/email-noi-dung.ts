/** Lắp nội dung từng loại thư từ số liệu thật: đơn hàng thì có bảng rau, tiền, đường đi của đơn; thư mời mua thì có rau đang bán. */
import { ANH } from "@/config/anh";
import type { Reader } from "@/data/db";
import type { EmailContent, Household, Notice, Preorder } from "@/data/types";
import { bankName, memoOf } from "@/domain/bank";
import { gioNgay, soKg, ThuNgay, tien } from "@/domain/dates";
import { nameMaps } from "./core";
import { orderDue } from "./market";
import type { Settings } from "./settings";
import { loadSupply } from "./supply";

export type NoiTin = Pick<Notice, "kind" | "ref" | "title" | "body" | "link" | "marketing" | "why">;
export interface DuongDan { /** Đường dẫn có chữ ký của nút chính; truyền trang trong chợ thì mở thẳng trang đó. */ mo: (den?: string) => string; ngung?: string }
const NUT: Record<string, string> = { placed: "Xem đơn và chuyển tiền", remind_pay: "Xem đơn và chuyển tiền", plan_order: "Xem đơn và chuyển tiền", dishes: "Xem món và đặt rau", invite: "Xem và đặt rau", rescue: "Xem và đặt rau", favorite: "Xem và đặt rau", last: "Đặt trước giờ khóa", welcome: "Xem rau tuần này", winback: "Xem rau tuần này", plan: "Xem gói tuần", after: "Chấm điểm rau", ship_moving: "Xem xe đang ở đâu", delivering: "Theo dõi đơn", ship_done: "Xem đơn", need_refund_bank: "Khai nơi nhận tiền", issue: "Chọn cách xử lý" };
const BUOC = ["Đặt", "Trả tiền", "Hái", "Giao", "Nhận"], O_BUOC: Partial<Record<Preorder["status"], number>> = { placed: 0, paid: 1, locked: 1, matched: 1, harvesting: 2, delivering: 3, delivered: 4 };
/** Thư nào cần bảng rau và số tiền. Các tin ngắn khác chỉ cần đường đi của đơn. */
const CO_BANG = new Set(["placed", "paid", "plan_order", "remind_pay", "matched", "delivering", "ship_moving", "short_harvest"]);
const anhCo = (id: string | undefined) => (id && ANH[id] ? id : undefined);

/** Những thứ dùng chung cho mọi lá thư trong một lượt, đọc một lần. */
export async function khoThu(r: Reader, now: Date, s: Settings) {
  const names = await nameMaps(r), crops = new Map((await r.list("crops", { active: true })).map((c) => [c.id, c])), dishes = await r.list("dishes", { approved: true }), main = new Map((await r.list("dish_ingredients")).filter((i) => !i.substitute_for).map((i) => [i.dish_id, i.crop_id]));
  const sup = await loadSupply(r), t = now.toISOString(), round = sup.openRounds.find((x) => x.open_at <= t && x.lock_at > t) ?? null;
  const ban = round ? sup.pools.filter((p) => p.roundId === round.id && p.leftKg > 0 && crops.has(p.cropId)).sort((a, b) => b.leftKg - a.leftKg) : [];
  return { names, crops, dishes, main, round, ban, s, r };
}
export type Kho = Awaited<ReturnType<typeof khoThu>>;

async function thuDon(k: Kho, n: NoiTin, o: Preorder, d: DuongDan): Promise<EmailContent> {
  const round = (await k.r.get("sale_rounds", o.round_id))!, items = (await k.r.list("preorder_items", { preorder_id: o.id })).filter((i) => i.kg > 0), due = orderDue(o, items), thieu = due - o.paid_amount, bank = k.s.bank, cho = o.status === "placed" && thieu > 0;
  return {
    heading: n.title, lines: [n.body], preview: n.body, button: { label: NUT[n.kind] ?? "Xem đơn", url: d.mo() }, ...(o.status in O_BUOC ? { steps: { names: BUOC, at: O_BUOC[o.status]! } } : {}),
    facts: [...(cho ? [["Cần chuyển", tien(thieu)] as [string, string], ...(bank ? [["Ngân hàng", bankName(bank.bin)], ["Số tài khoản", bank.account], ["Tên", bank.name], ["Nội dung", memoOf(o.id)]] as [string, string][] : []), ["Chuyển trước", gioNgay(round.lock_at)] as [string, string]] : []), ["Mã đơn", o.id], ["Ngày giao", ThuNgay(round.deliver_on)], ...(o.ship_slot ? [["Khung giờ", o.ship_slot] as [string, string]] : [])],
    ...(CO_BANG.has(n.kind) && items.length ? { items: items.map((i) => ({ name: k.names.crop(i.crop_id), note: `${soKg(i.kg)}, ${tien(i.price_per_kg)}/kg`, price: tien(i.kg * i.price_per_kg), photo: anhCo(i.crop_id) })), totals: [["Phí giao", o.ship_fee ? tien(o.ship_fee) : "Miễn phí"], ["Tổng", tien(due)]] as [string, string][] } : {}),
    ...(cho && !bank ? { foot: "Mã QR để chuyển tiền nằm trong trang đơn." } : cho ? { foot: "Quét mã QR trong trang đơn thì không phải gõ. Ghi đúng nội dung để chợ nhận ra đơn của bạn." } : {}),
  };
}
function thuMoi(k: Kho, n: NoiTin, h: Household | null, d: DuongDan): EmailContent {
  const chinh = n.kind === "rescue" ? n.ref.split(":")[1] : n.kind === "favorite" ? h?.favorites.find((c) => k.ban.some((p) => p.cropId === c)) : undefined, mon = n.kind === "dishes" ? k.dishes.find((x) => n.title.endsWith(`: ${x.name}`)) : undefined;
  // Rau chính của thư đứng đầu, rồi rau nhà này thả tim, rồi loại còn nhiều. Bỏ loại nhà này tránh.
  const tranh = new Set((h?.avoid ?? []).map((x) => x.toLowerCase())), hang = k.ban.filter((p) => !tranh.has(k.names.crop(p.cropId).toLowerCase())).sort((a, b) => Number(b.cropId === chinh) - Number(a.cropId === chinh) || Number(!!h?.favorites.includes(b.cropId)) - Number(!!h?.favorites.includes(a.cropId)) || b.leftKg - a.leftKg).slice(0, 4);
  const cards = n.kind === "plan" ? [] : hang.map((p) => ({ name: k.names.crop(p.cropId), price: `${tien(k.crops.get(p.cropId)!.price_per_kg)}/kg`, note: `Còn ${soKg(p.leftKg)}`, photo: anhCo(p.cropId), url: d.mo(`/rau/${p.cropId}`) }));
  const bia = mon ? anhCo(mon.id) ?? anhCo(k.main.get(mon.id)) : anhCo(chinh) ?? { welcome: "vuon", winback: "luong", plan: "bo-rau", last: "hai" }[n.kind];
  return {
    heading: n.title, lines: [n.body], preview: n.body, ...(anhCo(bia) ? { photo: bia } : {}), ...(k.round ? { facts: [["Hái", ThuNgay(k.round.harvest_on)], ["Giao", ThuNgay(k.round.deliver_on)], ["Khóa đơn", gioNgay(k.round.lock_at)]] as [string, string][] } : {}),
    // Lẻ một thẻ thì bỏ bớt cho thẳng hàng
    ...(cards.length ? { cardsTitle: n.kind === "dishes" ? "Rau cho các món này" : "Đang nhận đặt", cards: cards.length > 1 ? cards.slice(0, cards.length - (cards.length % 2)) : cards } : {}), button: { label: NUT[n.kind] ?? "Xem trên chợ", url: d.mo() }, foot: cards.length ? "Số kg còn lại tính lúc soạn thư. Hủy miễn phí tới giờ khóa đơn." : undefined,
  };
}
export async function noiDungThu(k: Kho, n: NoiTin, h: Household | null, d: DuongDan): Promise<EmailContent> {
  const id = /^\/cho\/don\/([\w-]+)$/.exec(n.link ?? "")?.[1], o = id ? await k.r.get("preorders", id) : null;
  const c = n.marketing ? thuMoi(k, n, h, d) : o && o.household_id === h?.id ? await thuDon(k, n, o, d) : { heading: n.title, lines: [n.body], button: { label: NUT[n.kind] ?? "Xem trên chợ", url: d.mo() } };
  return { ...c, ...(n.why ? { why: n.why } : {}), ...(n.marketing && d.ngung ? { optOut: d.ngung } : {}) };
}
/** Các mẫu để điều phối xem trước và gửi thử. Chữ giống lúc gửi thật, số lấy từ chợ. */
export const MAU_THU: Record<string, { ten: string; nhom: "Đơn hàng" | "Mời mua"; tin: NoiTin }> = Object.fromEntries(([
  ["placed", "Vừa đặt xong", "Đơn hàng", "Đã giữ rau cho nhà mình", "Chuyển tiền trước giờ khóa là chắc phần. Chưa chuyển thì đơn tự hủy, không mất gì.", null],
  ["paid", "Nhận được tiền", "Đơn hàng", "Đã nhận được tiền", "Phần rau của nhà mình đã chắc. Tới ngày hái chợ báo tiếp.", null],
  ["ship_moving", "Đang giao", "Đơn hàng", "Rau đang trên đường tới", "Nhà mình để ý điện thoại, người giao gọi khi tới.", null],
  ["after", "Hỏi thăm sau khi nhận", "Đơn hàng", "Rau hôm trước nhà mình thấy sao?", "Chấm điểm giúp HTX một cái. Rau có vấn đề thì báo ngay trong đơn.", null],
  ["dishes", "Món cho tuần này", "Mời mua", "Món cho tuần này: ", "Rau đợt này nấu được mấy món nhà mình thích.", "Nhà mình đồng ý nhận gợi ý món và chưa đặt đợt này"],
  ["favorite", "Rau yêu thích đang có", "Mời mua", "Rau nhà mình thích đang có", "Loại nhà mình thả tim đã mở đặt lại.", "Nhà mình đã thả tim loại rau này"],
  ["last", "Nhắc trước giờ khóa", "Mời mua", "Sắp khóa đơn, nhà mình đặt chưa?", "Khóa xong là HTX hái đúng số đã đặt, không hái dư.", "Nhà mình hay đặt mà đợt này chưa thấy"],
  ["rescue", "Cứu rau", "Mời mua", "Rau sắp hái, còn chỗ đặt", "Rau đang tới lứa ở vườn mà chưa đủ người đặt.", "Nhà mình hay mua loại này"],
  ["welcome", "Chào nhà mới", "Mời mua", "Rau tuần này đang chờ nhà mình", "Đặt trước để HTX hái đúng phần của bạn.", "Nhà mình mới đăng ký và chưa đặt lần nào"],
  ["winback", "Lâu chưa gặp", "Mời mua", "Lâu rồi chưa thấy nhà mình ghé chợ", "Tuần này vườn có rau mới, nhà mình ghé xem thử.", "Nhà mình từng mua, lâu rồi chưa đặt"],
  ["plan", "Mời gói tuần", "Mời mua", "Nhà mình đặt rau đều, thử gói tuần nhé", "Chọn một lần, mỗi đợt mới chợ giữ sẵn phần rau. Dừng lúc nào cũng được.", "Nhà mình đặt rau đều mỗi tuần"],
] as const).map(([k, ten, nhom, title, body, why]) => [k, { ten, nhom, tin: { kind: k, ref: "", title, body, why, marketing: nhom === "Mời mua", link: nhom === "Mời mua" ? "/cho" : "don" } }]));
export async function thuMau(k: Kho, loai: string, site: string): Promise<{ content: EmailContent; marketing: boolean } | null> {
  const m = MAU_THU[loai]; if (!m) return null;
  const n = { ...m.tin }, d: DuongDan = { mo: (den) => `${site}${den ?? "/cho"}`, ...(n.marketing ? { ngung: `${site}/tai-khoan` } : {}) };
  if (loai === "dishes") n.title += (k.dishes.find((x) => ANH[x.id] && k.ban.some((p) => p.cropId === k.main.get(x.id))) ?? k.dishes.find((x) => ANH[x.id]))?.name ?? "rau luộc";
  if (loai === "rescue") n.ref = `x:${k.ban[0]?.cropId ?? ""}`;
  const h = (await k.r.list("households"))[0] ?? null;
  if (n.marketing) return { content: await noiDungThu(k, n, h && { ...h, avoid: [], favorites: k.ban.slice(0, 1).map((p) => p.cropId) }, d), marketing: true };
  const at = { placed: "placed", paid: "paid", ship_moving: "delivering", after: "delivered" }[loai] as Preorder["status"], all = await k.r.list("preorders"), o = all.find((x) => x.status === at) ?? all.find((x) => x.status !== "cancelled");
  if (!o) return { content: { heading: n.title, lines: [n.body, "Chưa có đơn nào để lấy làm mẫu."] }, marketing: false };
  // Không lộ thông tin khách trong mẫu: thư chỉ có rau, tiền, mã đơn.
  return { content: { ...(await thuDon(k, n, { ...o, status: at, paid_amount: at === "placed" ? 0 : o.paid_amount }, d)) }, marketing: false };
}
