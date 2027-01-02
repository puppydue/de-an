import { Mic } from "lucide-react";
import Link from "next/link";
import { diffDays } from "@/domain/dates";
import { cachNay } from "@/domain/so-tay";
import { getDb } from "@/data";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { requireUser } from "@/services/session";
import { LogList } from "@/ui/log-list";
import { Title } from "@/ui/shell";
export const metadata = { title: "Nhật ký" };
export default async function Page() {
  const u = await requireUser("farmer"), db = getDb(), today = await todayOf(db), [k, logs] = await db.read(u, async (r) => [await farmBook(r), await r.list("farm_logs")] as const), tuan = logs.filter((l) => diffDays(today, l.happened_on) < 7).length, cuoi = logs.map((l) => l.happened_on).sort().at(-1);
  return <><Title note="Mọi việc đã làm trên các luống." action={<><Link href="/nong-ho/noi" className="nut nut-ma"><Mic className="size-5" aria-hidden="true" />Nói để ghi</Link><Link href="/nong-ho/mua-vu" className="nut nut-mo">Ghi ở từng lứa</Link></>} so={[["Đã ghi", `${logs.length} dòng`], ["Bảy ngày qua", `${tuan} dòng`], ...(cuoi ? [["Lần ghi cuối", cachNay(cuoi, today)] as [string, string]] : [])]}>Nhật ký</Title><LogList today={today} logs={logs} title={(l) => { const b = k.batches.find((x) => x.id === l.batch_id); return b ? `${k.cropName(b.crop_id)}, ${k.plotName(b.plot_id).toLowerCase()}` : ""; }} /></>;
}
