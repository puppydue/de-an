/** Kiểm tra số điện thoại, khu vực. Không đụng tới cơ sở dữ liệu. */
import { fail } from "./core";
export const DISTRICTS = ["Hải Châu", "Thanh Khê", "Sơn Trà", "Ngũ Hành Sơn", "Liên Chiểu", "Cẩm Lệ", "Hòa Vang"];
/** "+84 905 123 456" hay "0905.123.456" đều thành "0905123456". */
export function cleanPhone(raw: string): string {
  let p = raw.replace(/[\s.\-()]/g, "");
  if (p.startsWith("+84")) p = "0" + p.slice(3); else if (/^84\d{9}$/.test(p)) p = "0" + p.slice(2);
  return /^0\d{9}$/.test(p) ? p : fail("Số điện thoại chưa đúng. Hãy ghi đủ 10 số, ví dụ 0905123456.");
}
