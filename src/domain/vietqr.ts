/** Chuỗi VietQR (chuẩn EMVCo của NAPAS) để ứng dụng ngân hàng quét được. */
const field = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;
export function crc16(s: string) {
  let crc = 0xffff;
  for (const ch of s) { crc ^= ch.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff; }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
export function vietQr(o: { bankBin: string; account: string; amount: number; memo: string }) {
  const memo = o.memo.replace(/[^A-Za-z0-9 ]/g, "").slice(0, 25);
  const body = field("00", "01") + field("01", "12") + field("38", field("00", "A000000727") + field("01", field("00", o.bankBin) + field("01", o.account)) + field("02", "QRIBFTTA"))
    + field("53", "704") + field("54", String(Math.round(o.amount))) + field("58", "VN") + field("62", field("08", memo)) + "6304";
  return body + crc16(body);
}
