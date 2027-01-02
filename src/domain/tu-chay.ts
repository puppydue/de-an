/** Luật để sàn tự chạy: khiếu nại nào hoàn ngay, tiền nào được chuyển đi, đơn nào đủ rau để giao, khi nào giao lại. Hàm thuần, không đọc dữ liệu. */
import { addDays, vnDate, vnTime } from "./dates";

// ----- Khiếu nại -----
export const SHARES = [25, 50, 100] as const;
export const SHARE_LABEL: Record<number, string> = { 25: "Một ít, khoảng một phần tư", 50: "Khoảng một nửa", 100: "Gần hết hoặc tất cả" };
export interface ClaimRule { /** Số tiền tối đa máy tự hoàn. */ autoMax: number; /** Số lần tự hoàn tối đa cho một nhà trong 90 ngày. */ autoTimes: number; /** HTX có bấy nhiêu giờ để trả lời. */ replyHours: number }
export interface ClaimFacts { kind: "damaged" | "missing" | "wrong" | "late" | "other"; asked: number; hasPhoto: boolean; /** Số lần nhà này đã được tự hoàn trong 90 ngày. */ past: number }
/** Hoàn ngay khi số tiền nhỏ, có ảnh và nhà này không hay khiếu nại. Giao trễ thì chỉ hoàn phí giao, không cần ảnh. Còn lại để HTX trả lời. */
export function claimVerdict(f: ClaimFacts, r: ClaimRule): { now: boolean; why: string } {
  if (f.kind === "other" || f.asked <= 0) return { now: false, why: "Cần người đọc" };
  if (f.past >= r.autoTimes) return { now: false, why: `Nhà này đã được tự hoàn ${f.past} lần trong 90 ngày` };
  if (f.asked > r.autoMax) return { now: false, why: "Số tiền lớn hơn mức tự hoàn" };
  if (f.kind !== "late" && !f.hasPhoto) return { now: false, why: "Chưa có ảnh" };
  return { now: true, why: f.kind === "late" ? "Giao trễ, hoàn phí giao" : "Số tiền nhỏ và có ảnh" };
}
/** Tiền xin hoàn: phần rau có vấn đề nhân giá. Giao trễ thì là phí giao. */
export const askedOf = (kind: ClaimFacts["kind"], goods: number, share: number, shipFee: number) => (kind === "late" ? shipFee : kind === "other" ? 0 : Math.round((goods * share) / 100));

// ----- Tiền đi -----
export interface PayRule { /** Giữ tiền bấy nhiêu ngày sau khi khách nhận rau, bằng hạn khiếu nại. */ holdDays: number; maxEach: number; maxDay: number; /** Đổi số tài khoản thì chờ bấy nhiêu giờ mới chuyển vào số mới. */ bankWaitHours: number }
export const freeAt = (deliveredAt: string[], holdDays: number): string | null => (deliveredAt.length ? new Date(Math.max(...deliveredAt.map(Date.parse)) + holdDays * 86400000).toISOString() : null);
export interface Out { id: string; amount: number; bankChangedAt: string | null; hasBank: boolean }
/** Lệnh nào được gửi lúc này. Mỗi lệnh có một lý do nếu phải chờ. */
export function pickOut(list: Out[], sentToday: number, now: string, r: PayRule): { go: string[]; wait: Record<string, string> } {
  const go: string[] = [], wait: Record<string, string> = {}; let left = r.maxDay - sentToday;
  for (const x of list) {
    if (!x.hasBank) wait[x.id] = "Chưa khai tài khoản nhận";
    else if (x.bankChangedAt && Date.parse(now) - Date.parse(x.bankChangedAt) < r.bankWaitHours * 3600000) wait[x.id] = `Vừa đổi tài khoản, chờ đủ ${r.bankWaitHours} giờ`;
    else if (x.amount > r.maxEach) wait[x.id] = "Lớn hơn mức máy được tự chuyển, cần người xem";
    else if (x.amount > left) wait[x.id] = "Hôm nay đã chuyển đủ mức, mai chuyển tiếp";
    else { go.push(x.id); left -= x.amount; }
  }
  return { go, wait };
}

// ----- Giao hàng -----
/** Đơn nào mọi HTX góp rau đã gom xong thì đi trước, không phải chờ HTX không liên quan. */
export function readyOrders(lines: { orderId: string; coopId: string }[], gathered: Set<string>): Set<string> {
  const ok = new Map<string, boolean>(); for (const l of lines) ok.set(l.orderId, (ok.get(l.orderId) ?? true) && gathered.has(l.coopId));
  return new Set([...ok].filter(([, v]) => v).map(([k]) => k));
}
/** Giao hỏng trước 16 giờ thì hai giờ sau thử lại, muộn hơn thì 8 giờ sáng hôm sau. */
export function nextTry(now: Date): string { const h = new Date(now.getTime() + 7 * 3600000).getUTCHours(); return h < 16 && h >= 6 ? new Date(now.getTime() + 2 * 3600000).toISOString() : vnTime(h >= 16 ? addDays(vnDate(now), 1) : vnDate(now), 8); }

// ----- Nhận ra tiền của ai khi khách quên ghi mã -----
const so = (s: string) => s.replace(/\D/g, "");
/** Không có mã đơn: chỉ nhận khi nội dung có số điện thoại của nhà, và nhà đó có đúng một đơn chờ đúng số tiền. */
export function guessOrder(memo: string, amount: number, waiting: { id: string; phone: string | null; due: number }[]): string | null {
  const text = so(memo), hit = waiting.filter((o) => o.phone && o.due === amount && text.includes(so(o.phone).slice(-9)));
  return hit.length === 1 ? hit[0].id : null;
}
/** Khách chép nội dung chuyển khoản trong ứng dụng ngân hàng: phải trùng một đoạn từ 8 chữ số, chữ cái trở lên. */
export const sameMemo = (a: string, b: string) => { const f = (s: string) => s.normalize("NFD").replace(/[^A-Za-z0-9]/g, "").toUpperCase(), x = f(a), y = f(b); return x.length >= 8 && y.length >= 8 && (x.includes(y) || y.includes(x)); };

// ----- Sẵn sàng mở chợ -----
export interface ReadyFacts { crops: number; coops: number; plots: number; hub: boolean; bank: boolean; bankAuto: boolean; payOut: boolean; coopBanks: number; couriers: number; ahamove: boolean }
export interface ReadyStep { key: string; ok: boolean; must: boolean; title: string; body: string; href: string }
export function readySteps(f: ReadyFacts): ReadyStep[] {
  const s = (key: string, ok: boolean, must: boolean, title: string, body: string, href: string) => ({ key, ok, must, title, body, href });
  return [
    s("rau", f.crops > 0, true, "Rau và giá", f.crops ? `${f.crops} loại đang bán` : "Thêm ít nhất một loại", "/dieu-phoi/quan-ly/rau"),
    s("htx", f.coops > 0 && f.plots > 0, true, "Hợp tác xã", f.coops ? `${f.coops} HTX, ${f.plots} luống` : "Mời HTX đầu tiên", "/dieu-phoi/quan-ly/htx"),
    s("gom", f.hub, true, "Điểm gom và phí giao", f.hub ? "Đã khai" : "Ghi địa chỉ nơi gom rau", "/dieu-phoi/quan-ly/cai-dat#giao"),
    s("bank", f.bank, true, "Tài khoản nhận tiền", f.bank ? "Khách quét mã là đúng số tiền" : "Khách đang thấy mã thử", "/dieu-phoi/quan-ly/ket-noi#ngan-hang"),
    s("giao", f.couriers > 0 || f.ahamove, true, "Người giao", f.couriers ? `${f.couriers} người, máy tự chia` : f.ahamove ? "Ahamove" : "HTX thêm người, hoặc nối Ahamove", "/dieu-phoi/giao"),
    s("sepay", f.bankAuto, false, "Tự nhận ra tiền vào", f.bankAuto ? "SePay đang báo" : "Chưa nối thì phải bấm tay từng đơn", "/dieu-phoi/quan-ly/ket-noi#sepay"),
    s("payos", f.payOut, false, "Tự chuyển tiền cho HTX", f.payOut ? "payOS đang chuyển" : "Chưa nối thì tải bảng chuyển theo lô", "/dieu-phoi/quan-ly/ket-noi#payos"),
    s("tkhtx", f.coops > 0 && f.coopBanks >= f.coops, false, "HTX khai số tài khoản", `${f.coopBanks} trên ${f.coops} HTX đã khai`, "/dieu-phoi/quan-ly/htx"),
  ];
}
