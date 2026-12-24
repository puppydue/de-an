import Link from "next/link";
import { getDb } from "@/data";
import { getMetrics } from "@/services/metrics";
import { requireUser } from "@/services/session";
import { MetricList } from "@/ui/metrics";
import { Title } from "@/ui/shell";
export const metadata = { title: "Số liệu" };
export default async function Page() { const u = await requireUser("manager"); return <><Title note="Chỉ tính các lứa và đơn của HTX bạn.">Số liệu của HTX</Title><MetricList list={await getMetrics(getDb(), u)} /><Link href="/htx/thay-doi" className="nut nut-vien mt-6 w-full sm:w-auto">Xem nhật ký thay đổi</Link></>; }
