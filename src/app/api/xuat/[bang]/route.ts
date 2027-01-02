import { getDb } from "@/data";
import { bankName } from "@/domain/bank";
import { KIND_VN } from "@/domain/learn";
import { toCsv } from "@/domain/metrics";
import { nameMaps } from "@/services/core";
import { getComparisons, getMetrics } from "@/services/metrics";
import { currentUser } from "@/services/session";
import { voiceSamples } from "@/services/teach";

export async function GET(_: Request, { params }: { params: Promise<{ bang: string }> }) {
  const { bang } = await params, u = await currentUser(), db = getDb();
  if (!u || u.role !== "coordinator") return new Response("Không có quyền", { status: 403 });
  const source = db.mode === "demo" ? "dữ liệu mẫu (giả định)" : "dữ liệu hệ thống";
  let rows: (string | number | null)[][];
  if (bang === "so-lieu") {
    rows = [["Nhóm", "Chỉ số", "Tử số", "Mẫu số", "Tỷ lệ (%)", "Đơn vị", "Cách tính", "Nguồn"], ...(await getMetrics(db, u)).map((m) => [m.group, m.name, m.value.part, m.value.total, m.value.rate === null ? null : Math.round(m.value.rate * 1000) / 10, m.unit, m.note, source])];
    for (const c of await getComparisons(db, u)) for (const [name, s] of [["Khớp chung", c.together], ["Bán riêng", c.separate]] as const) rows.push(["So sánh cách bán", `${c.title}: ${name}, kg lo được`, s.servedKg, s.orderedKg, s.orderedKg ? Math.round((s.servedKg / s.orderedKg) * 1000) / 10 : null, "kg", c.note, c.id === "vi-du" ? "ví dụ đặc tả (giả định)" : source]);
  } else if (bang === "du-bao") {
    rows = await db.read(u, async (r) => { const names = await nameMaps(r), batches = new Map((await r.list("crop_batches")).map((b) => [b.id, b])); return [["Mã lứa", "HTX", "Loại rau", "Ngày gieo", "Ngày dự báo", "Cách", "Hái từ", "Hái đến", "Nông dân đoán", "Ngày hái thật", "Nguồn"], ...(await r.list("forecasts")).map((f) => { const b = batches.get(f.batch_id)!; return [b.id, names.cooperative(b.cooperative_id), names.crop(b.crop_id), b.sown_on, f.made_on, { days: "Đếm ngày", gdd: "Theo nhiệt độ", manual: "HTX sửa tay", learned: "Máy học từ sổ HTX" }[f.method], f.harvest_from, f.harvest_to, b.farmer_guess_on, b.actual_harvest_on, source]; })]; });
  } else if (bang === "chuyen-tien") {
    // Bảng chuyển theo lô để nạp vào ngân hàng. Chỉ điều phối tải được.
    rows = [["Mã lệnh", "Mã ngân hàng", "Ngân hàng", "Số tài khoản", "Tên người nhận", "Số tiền", "Nội dung"], ...(await db.read(u, (r) => r.list("transfers", { status: "waiting" }))).filter((t) => t.to_account).map((t) => [t.id, t.to_bin, bankName(t.to_bin!), t.to_account, t.to_name, t.amount, `RAUNI ${t.id.replace(/\W/g, "")}`.slice(0, 25)])];
  } else if (bang === "cau-that") {
    rows = [["Câu nói", "Việc", "Máy đoán", "Ngày"], ...(await voiceSamples(db, u)).map((x) => [x.text, KIND_VN[x.kind], KIND_VN[x.guess], x.created_at.slice(0, 10)])];
  } else return new Response("Không có bảng này", { status: 404 });
  return new Response(toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="rau-ni-${bang}.csv"`, "Cache-Control": "no-store" } });
}
