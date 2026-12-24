/** Danh sách ngân hàng (mã BIN của NAPAS) và cách tìm mã đơn trong nội dung chuyển khoản. */
export const BANKS: [bin: string, name: string][] = [
  ["970436", "Vietcombank"], ["970415", "VietinBank"], ["970418", "BIDV"], ["970405", "Agribank"], ["970422", "MB Bank"], ["970407", "Techcombank"], ["970416", "ACB"], ["970432", "VPBank"], ["970423", "TPBank"], ["970403", "Sacombank"],
  ["970437", "HDBank"], ["970441", "VIB"], ["970443", "SHB"], ["970431", "Eximbank"], ["970426", "MSB"], ["970448", "OCB"], ["970440", "SeABank"], ["970449", "LPBank"], ["970428", "Nam A Bank"], ["970425", "ABBANK"],
  ["970409", "Bac A Bank"], ["970412", "PVcomBank"], ["970452", "KienlongBank"], ["970427", "VietABank"], ["970419", "NCB"], ["970429", "SCB"], ["970400", "Saigonbank"],
];
export const bankName = (bin: string) => BANKS.find(([b]) => b === bin)?.[1] ?? `Ngân hàng ${bin}`;
/** Ngân hàng hay bỏ dấu gạch, viết hoa, chèn thêm chữ trước sau, nên chỉ so chữ và số. */
export const memoOf = (orderId: string) => orderId.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
export function findOrder<T extends { id: string }>(memo: string, orders: T[]): T | null {
  const text = memoOf(memo);
  return orders.filter((o) => text.includes(memoOf(o.id))).sort((a, b) => b.id.length - a.id.length)[0] ?? null;
}
/** Tiền trả HTX của một đợt: số kg khách đã nhận nhân giá trên đơn, trừ phí sàn. */
export function payoutOf(lines: { kg: number; price: number }[], feePercent: number) {
  const gross = Math.round(lines.reduce((s, l) => s + l.kg * l.price, 0)), fee = Math.round((gross * feePercent) / 100);
  return { kg: Math.round(lines.reduce((s, l) => s + l.kg, 0) * 1000) / 1000, gross, fee, net: gross - fee };
}
