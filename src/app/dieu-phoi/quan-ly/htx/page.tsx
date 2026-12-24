import Link from "next/link";
import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { CoopForm } from "@/ui/coop-form";
import { Title } from "@/ui/shell";
export const metadata = { title: "Hợp tác xã" };
export default async function Page() {
  const u = await requireUser("coordinator"), x = await getDb().read(u, async (r) => ({ coops: await r.list("cooperatives"), farmers: await r.list("farmers"), plots: await r.list("plots", { active: true }) }));
  return <><Title note="Bấm vào một HTX để sửa, thêm nông hộ và luống.">Hợp tác xã</Title><ul className="grid gap-3">{x.coops.map((c) => <li key={c.id}><Link href={`/dieu-phoi/quan-ly/htx/${c.id}`} className="the flex items-center gap-3 hover:border-la"><span className="flex-1"><span className="block text-lg font-semibold">{c.name}</span><span className="phu">{c.address}. {x.farmers.filter((f) => f.cooperative_id === c.id).length} nông hộ, {x.plots.filter((p) => p.cooperative_id === c.id).length} luống</span></span>{!c.active && <span className="chip chip-xam">Đã ngừng</span>}</Link></li>)}</ul><section className="the mt-7"><h2 className="mb-3">Thêm HTX</h2><CoopForm /></section></>;
}
