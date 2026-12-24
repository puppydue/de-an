import { getDb } from "@/data";
import { farmBook } from "@/services/farm";
import { requireUser } from "@/services/session";
import { LogList } from "@/ui/log-list";
import { Title } from "@/ui/shell";
export const metadata = { title: "Nhật ký" };
export default async function Page() {
  const u = await requireUser("farmer"), [k, logs] = await getDb().read(u, async (r) => [await farmBook(r), await r.list("farm_logs")] as const);
  return <><Title note="Mọi việc đã làm trên các luống. Muốn ghi thêm, bấm nút ngay ở từng lứa trong Mùa vụ.">Nhật ký</Title><LogList logs={logs} title={(l) => { const b = k.batches.find((x) => x.id === l.batch_id); return b ? `${k.cropName(b.crop_id).toLowerCase()} ${k.plotName(b.plot_id).toLowerCase()}` : ""; }} /></>;
}
