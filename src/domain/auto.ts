import type { CoopAuto } from "@/data/types";
export const NO_AUTO: CoopAuto = { start: false, finish: false, keep: false };
/** HTX mới vào thì máy làm thay hết; muốn tự làm thì tắt từng việc. */
export const FULL_AUTO: CoopAuto = { start: true, finish: true, keep: true };
export const AUTO_LABEL: Record<keyof CoopAuto, [string, string]> = {
  start: ["Tự mở phiếu hái", "Từ 5 giờ sáng ngày hái, phiếu chuyển sang “Đang hái”. Lứa còn cách ly thuốc thì máy không mở."],
  finish: ["Tự chốt phiếu khi mọi hộ đã báo", "Nông hộ bấm báo số kg trên điện thoại. Báo đủ thì máy chốt ngay. Có hộ báo hụt thì chờ bạn 1 giờ, rồi chốt theo số đã báo và hoàn phần hụt cho khách."],
  keep: ["Rau dư thì để lại trên luống", "Hết ngày hái mà bạn chưa quyết, máy ghi là để lại trên luống."],
};
/** Phiếu tự chốt được không: đủ báo cáo của mọi lứa và không lứa nào hụt. */
export function ticketVerdict(need: Record<string, number>, got: Record<string, number>): "cho" | "du" | "hut" {
  const ids = Object.keys(need);
  if (!ids.length || ids.some((id) => got[id] === undefined)) return "cho";
  return ids.every((id) => Math.round(got[id] * 1000) >= Math.round(need[id] * 1000)) ? "du" : "hut";
}
/** Chấm hồ sơ HTX xin vào chợ: máy soát phần đếm được, người vẫn gọi hỏi rồi mới quyết. */
export interface ApplicationFacts { farmers: number; crops: string; certificate: string | null; area: string; photoLabels: string[]; knownCrops: string[]; phoneTaken: boolean }
export interface Check { ok: boolean; text: string; must?: boolean }
const DA_NANG = /đà nẵng|hòa vang|hoà vang|cẩm lệ|hải châu|thanh khê|sơn trà|ngũ hành sơn|liên chiểu|hòa (phong|khương|tiến|nhơn|phước|châu|xuân|thọ|bắc|liên|ninh|sơn|phú)|bà nà|quảng nam|hội an|điện bàn|đại lộc|duy xuyên|thăng bình|tam kỳ|núi thành|túy loan|tuý loan|la hường/i;
export function checkApplication(f: ApplicationFacts): Check[] {
  const has = (w: string) => f.photoLabels.some((l) => l.toLowerCase().includes(w)), found = f.knownCrops.filter((c) => f.crops.toLowerCase().includes(c.toLowerCase()));
  return [
    { ok: DA_NANG.test(f.area.normalize("NFC")), text: "Vùng trồng ở Đà Nẵng", must: true },
    { ok: !f.phoneTaken, text: "Số điện thoại chưa có tài khoản", must: true },
    { ok: found.length > 0, text: found.length ? `Trồng loại chợ đang bán: ${found.join(", ").toLowerCase()}` : "Chưa thấy loại rau chợ đang bán" },
    { ok: f.farmers >= 3, text: `${f.farmers} hộ đang trồng` },
    { ok: has("đăng ký"), text: has("đăng ký") ? "Có ảnh giấy đăng ký HTX" : "Thiếu ảnh giấy đăng ký HTX" },
    { ok: !!f.certificate && has("chứng nhận"), text: f.certificate ? (has("chứng nhận") ? `Khai ${f.certificate}, có ảnh giấy` : `Khai ${f.certificate} nhưng chưa có ảnh giấy`) : "Chưa có chứng nhận" },
    { ok: has("vườn"), text: has("vườn") ? "Có ảnh vườn" : "Thiếu ảnh vườn" },
  ];
}
