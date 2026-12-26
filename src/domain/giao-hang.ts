/** Giao hàng: phí, các bước của một chuyến, đọc trạng thái hãng giao, và phép tính cho bản đồ. */
export type ShipStatus = "waiting" | "picked" | "moving" | "delivered" | "failed" | "returned";
export type ShipWay = "home" | "pickup";
export const SHIP_LABEL: Record<ShipStatus, string> = { waiting: "Chờ lấy", picked: "Đã lấy hàng", moving: "Đang tới bạn", delivered: "Đã giao", failed: "Chưa giao được", returned: "Đã trả về chợ" };
const NEXT: Record<ShipStatus, ShipStatus[]> = { waiting: ["picked", "delivered", "returned"], picked: ["moving", "delivered", "failed", "waiting"], moving: ["delivered", "failed", "picked"], failed: ["waiting", "picked", "moving", "delivered", "returned"], delivered: [], returned: [] };
export const canShip = (a: ShipStatus, b: ShipStatus) => NEXT[a].includes(b);
export const FAIL_REASONS = ["Không có ai ở nhà", "Gọi không nghe máy", "Sai địa chỉ", "Khách hẹn lúc khác", "Khách không nhận", "Lý do khác"] as const;

export interface FeeRule { fees: Record<string, number>; /** Đơn từ mức này thì miễn phí. 0 là không có mức miễn phí. */ freeFrom: number }
export function shipFee(rule: FeeRule, way: ShipWay, district: string, goods: number): number { if (way === "pickup") return 0; const f = rule.fees[district] ?? Math.max(0, ...Object.values(rule.fees)); return rule.freeFrom > 0 && goods >= rule.freeFrom ? 0 : f; }

/** Chia giỏ cho người giao: ai nhận khu đó thì nhận trước, còn lại chia cho người đang ít giỏ. Không tính đường đi ngắn nhất. */
export function assignStops(stops: { id: string; district: string }[], couriers: { id: string; districts: string[]; load: number }[]): Record<string, string> {
  const load = new Map(couriers.map((c) => [c.id, c.load])), out: Record<string, string> = {};
  for (const [district, list] of [...Map.groupBy(stops, (s) => s.district)].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "vi"))) {
    const near = couriers.filter((c) => c.districts.includes(district)), free = near.length ? near : couriers.filter((c) => !c.districts.length), pick = (free.length ? free : couriers).toSorted((a, b) => load.get(a.id)! - load.get(b.id)! || a.id.localeCompare(b.id))[0];
    if (!pick) break;
    for (const s of list) out[s.id] = pick.id;
    load.set(pick.id, load.get(pick.id)! + list.length);
  }
  return out;
}

/** Trạng thái của Ahamove đổi ra trạng thái của chợ. Đọc theo tài liệu "Order Status Flow" và "Webhook". null là chưa đổi gì. */
export interface AhaNews { ref: string; status: ShipStatus | null; note: string; driver: string | null; phone: string | null; fee: number | null; link: string | null }
export function readAhamove(x: unknown): AhaNews | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>, s = (k: string) => (typeof o[k] === "string" && o[k] ? (o[k] as string).slice(0, 300) : null), id = s("_id") ?? s("order_id"), st = s("status")?.toUpperCase().replace(/_/g, " ");
  if (!id || !st) return null;
  const path = Array.isArray(o.path) ? (o.path as Record<string, unknown>[]) : [], end = path.at(-1), endStatus = String(end?.status ?? "").toUpperCase(), sub = s("sub_status")?.toUpperCase() ?? "";
  // Mã đơn một điểm giao có thể kèm đuôi "-1" cho từng điểm.
  const base = { ref: id.replace(/-\d+$/, ""), driver: s("supplier_name"), phone: s("supplier_id"), fee: typeof o.total_price === "number" ? Math.round(o.total_price) : null, link: s("shared_link") }, r = (status: ShipStatus | null, note: string): AhaNews => ({ ...base, status, note });
  if (st === "IDLE" || st === "ASSIGNING") return r(null, "Đang tìm tài xế");
  if (st === "ACCEPTED") return r(null, sub === "BOARDED" || sub === "ARRIVED" ? "Tài xế đã tới điểm lấy hàng" : "Tài xế đang tới lấy hàng");
  if (st === "IN PROCESS") return r("moving", "Tài xế đang giao tới bạn");
  if (st === "COMPLETED") { if (endStatus === "FAILED" || sub.startsWith("IN RETURN") || sub === "IN_RETURN") return r("failed", typeof end?.fail_comment === "string" && end.fail_comment ? end.fail_comment.slice(0, 200) : "Tài xế báo không giao được"); return sub === "RETURNED" ? r("returned", "Tài xế đã trả hàng về chợ") : r("delivered", "Tài xế báo đã giao"); }
  if (st === "CANCELLED") return r("waiting", `Chuyến Ahamove đã hủy${s("cancel_comment") ? `: ${s("cancel_comment")}` : ""}`);
  return r(null, st);
}

// ----- Bản đồ -----
export interface Diem { lat: number; lng: number }
export const laDiem = (x: { lat: unknown; lng: unknown }): x is Diem => typeof x.lat === "number" && typeof x.lng === "number" && Number.isFinite(x.lat) && Number.isFinite(x.lng) && Math.abs(x.lat) <= 85 && Math.abs(x.lng) <= 180;
/** Khoảng cách đường chim bay, km. */
export function kmChimBay(a: Diem, b: Diem): number { const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
/** Ước chừng số phút: đường phố dài hơn chim bay 1,4 lần, xe máy 20 km/giờ, mỗi giỏ trước đó mất 4 phút (giả định). */
export const phutToi = (km: number, truoc = 0) => Math.max(2, Math.round(((km * 1.4) / 20) * 60 + truoc * 4));
export const oBanDo = (p: Diem, z: number) => { const n = 2 ** z, s = Math.sin((p.lat * Math.PI) / 180); return { x: ((p.lng + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n }; };
/** Khung bản đồ đủ chứa mọi điểm: mức phóng, các ô ảnh 256 điểm và chỗ đặt ghim. */
export function khungBanDo(ds: Diem[], w: number, h: number, le = 56) {
  let z = 16; const o = () => ds.map((p) => oBanDo(p, z)), rong = () => { const v = o(); return [Math.max(...v.map((p) => p.x)) - Math.min(...v.map((p) => p.x)), Math.max(...v.map((p) => p.y)) - Math.min(...v.map((p) => p.y))]; };
  while (z > 9 && (rong()[0] * 256 > w - le * 2 || rong()[1] * 256 > h - le * 2)) z--;
  const v = o(), cx = (Math.max(...v.map((p) => p.x)) + Math.min(...v.map((p) => p.x))) / 2, cy = (Math.max(...v.map((p) => p.y)) + Math.min(...v.map((p) => p.y))) / 2, x0 = cx * 256 - w / 2, y0 = cy * 256 - h / 2, o2: { x: number; y: number; left: number; top: number }[] = [];
  for (let x = Math.floor(x0 / 256); x * 256 < x0 + w; x++) for (let y = Math.floor(y0 / 256); y * 256 < y0 + h; y++) o2.push({ x, y, left: Math.round(x * 256 - x0), top: Math.round(y * 256 - y0) });
  return { z, o: o2, ghim: v.map((p) => ({ x: p.x * 256 - x0, y: p.y * 256 - y0 })) };
}
