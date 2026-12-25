import Link from "next/link";
import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { CoopForm } from "@/ui/coop-form";
import { LogoHtx } from "@/ui/logo-htx";
import { Title } from "@/ui/shell";
export const metadata = { title: "Hợp tác xã" };
export default async function Page() {
  const u = await requireUser("coordinator"), x = await getDb().read(u, async (r) => ({ coops: await r.list("cooperatives"), farmers: await r.list("farmers"), plots: await r.list("plots", { active: true }) }));
  return <><Title note="Bấm vào một HTX để sửa, thêm nông hộ và luống.">Hợp tác xã</Title><ul className="grid gap-3">{x.coops.map((c) => <li key={c.id}><Link href={`/dieu-phoi/quan-ly/htx/${c.id}`} className="the-so o-so flex flex-wrap items-center gap-x-6 gap-y-3"><LogoHtx name={c.name} photo={c.logo_id} className="size-14" /><span className="min-w-44 flex-1"><span className="block text-lg leading-snug font-semibold">{c.name}</span><span className="phu text-sm">{c.address}</span></span><span className="flex gap-6">{([["Nông hộ", x.farmers.filter((f) => f.cooperative_id === c.id).length], ["Luống", x.plots.filter((p) => p.cooperative_id === c.id).length], ["Diện tích", `${Math.round(x.plots.filter((p) => p.cooperative_id === c.id).reduce((s, p) => s + p.area_m2, 0))} m²`]] as const).map(([l, v]) => <span key={l} className="leading-snug"><span className="block text-sm text-mo">{l}</span><b className="font-semibold tabular-nums">{v}</b></span>)}</span>{!c.active && <span className="chip chip-xam">Đã ngừng</span>}</Link></li>)}</ul><section className="the mt-7"><h2 className="mb-3">Thêm HTX</h2><CoopForm /></section></>;
}
