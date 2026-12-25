/** Lời mời mua: mẫu câu theo luật, và cửa kiểm lại câu do AI hoặc người viết. */
import { ngay, soKg, thuNgay, tien } from "./dates";
import { isMedicalClaim } from "./dishes";

export interface InviteFacts { crop: string; leftKg: number; pricePerKg: number; harvestOn: string; deliverOn: string; lockText: string; cooperatives: string[]; dishes: string[] }
export interface Message { title: string; body: string }

export function inviteByRule(f: InviteFacts): Message {
  const low = f.crop.toLowerCase();
  return {
    title: `${f.crop} hái ${thuNgay(f.harvestOn)}, còn chỗ đặt`,
    body: `Rau của ${f.cooperatives.join(", ")}, hái xong giao ${thuNgay(f.deliverOn)}. Giá ${tien(f.pricePerKg)} một kg.${f.dishes.length ? ` Nấu được: ${f.dishes.slice(0, 2).map((d) => d.toLowerCase()).join(", ")}.` : ""} Nhà mình đặt ${low} trước ${f.lockText} nhé.`,
  };
}
/** Chợ không làm mã giảm giá, và không hứa điều không có thật. */
const PROMISE = /(giảm giá|khuyến mãi|khuyến mại|miễn phí|tặng kèm|quà tặng|voucher|mã giảm|coupon|rẻ nhất|tốt nhất|số một|số 1|duy nhất|cam kết|đảm bảo 100|hoàn toàn sạch|không hóa chất|hữu cơ|organic)/i;
const numbers = (s: string) => (s.replace(/(\d)[.\s](?=\d{3}(?!\d))/g, "$1").match(/\d+(?:,\d+)?/g) ?? []).map((n) => String(Number(n.replace(",", "."))));

/** Trả về lý do không cho gửi, hoặc null nếu câu dùng được. */
export function messageProblem(m: Message, f: InviteFacts): string | null {
  const text = `${m.title} ${m.body}`.normalize("NFC");
  if (m.title.trim().length < 5 || m.title.length > 80) return "Tiêu đề từ 5 tới 80 chữ cái.";
  if (m.body.trim().length < 20 || m.body.length > 400) return "Nội dung từ 20 tới 400 chữ cái.";
  if (isMedicalClaim(text)) return "Không viết rau chữa bệnh hay tốt cho bệnh nào.";
  const p = PROMISE.exec(text);
  if (p) return `Không dùng chữ "${p[0].toLowerCase()}": chợ không có khuyến mãi và không hứa điều chưa kiểm chứng được.`;
  if (/https?:|www\.|\.(com|vn|net)\b|@/i.test(text)) return "Không ghi đường dẫn hay địa chỉ email. Nút bấm đã có sẵn.";
  const known = new Set(numbers([f.leftKg, f.pricePerKg, f.pricePerKg / 1000].map((n) => String(n).replace(".", ",")).join(" ; ") + ` ; ${soKg(f.leftKg)} ; ${ngay(f.harvestOn)} ; ${ngay(f.deliverOn)} ; ${f.lockText} ; ${f.dishes.join(" ; ")} ; ${f.cooperatives.join(" ; ")}`));
  const odd = numbers(text).find((n) => !known.has(n));
  if (odd) return `Số "${odd.replace(".", ",")}" không khớp với giá, số kg hay ngày của đợt này.`;
  // Số đúng nhưng đặt sai chỗ vẫn là bịa: "3" có trong ngày 7/3, nhưng "còn 3 kg" thì sai.
  const value = (s: string) => Number(numbers(s)[0]), kg = [...text.matchAll(/(\d[\d.,]*)\s*(?:kg|ký|kí|cân)(?![\p{L}])/giu)].map((x) => value(x[1])).find((n) => n !== f.leftKg && n !== 1);
  if (kg !== undefined) return `"${String(kg).replace(".", ",")} kg" không khớp với số kg còn lại (${soKg(f.leftKg)}).`;
  const money = [...text.matchAll(/(\d[\d.,]*)\s*(?:đồng|nghìn|ngàn|đ|k)(?![\p{L}])/giu)].map((x) => value(x[1])).find((n) => n !== f.pricePerKg && n !== f.pricePerKg / 1000);
  if (money !== undefined) return `Giá "${money}" không khớp với giá đang bán (${tien(f.pricePerKg)}).`;
  if (/\d\s*%/.test(text)) return "Không ghi phần trăm: chợ không có khuyến mãi.";
  if (/còn\s+(?:đúng\s+|có\s+)?(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|vài|mấy)\s+(?:kg|ký|kí|cân|suất|phần)/i.test(text)) return "Số kg còn lại hãy ghi bằng chữ số, đúng như trên chợ.";
  return null;
}
