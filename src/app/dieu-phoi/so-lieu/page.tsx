import { getDb } from "@/data";
import { getMetrics } from "@/services/metrics";
import { requireUser } from "@/services/session";
import { MetricList } from "@/ui/metrics";
import { Title } from "@/ui/shell";
export const metadata = { title: "Số liệu" };
export default async function Page() { const u = await requireUser("coordinator"), db = getDb(); return <><Title note={db.mode === "demo" ? "Tính từ dữ liệu mẫu (giả định), không dùng làm kết quả nghiên cứu." : "Tính từ dữ liệu trong hệ thống."}>Số liệu cho báo cáo</Title><MetricList list={await getMetrics(db, u)} /><div className="mt-6 grid gap-3 sm:grid-cols-2"><a className="nut" href="/api/xuat/so-lieu" download>Tải số liệu (CSV)</a><a className="nut nut-vien" href="/api/xuat/du-bao" download>Tải dự báo từng lứa (CSV)</a></div></>; }
