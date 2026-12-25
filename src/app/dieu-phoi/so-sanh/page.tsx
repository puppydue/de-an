import { getDb } from "@/data";
import { soKg } from "@/domain/dates";
import type { MatchSummary } from "@/domain/matching";
import { getComparisons } from "@/services/metrics";
import { requireUser } from "@/services/session";
import { Title } from "@/ui/shell";
export const metadata = { title: "So sánh" };
export default async function Page() {
  const u = await requireUser("coordinator"), list = await getComparisons(getDb(), u);
  const side = (name: string, s: MatchSummary, main: boolean) => <div className={`rounded-xl p-4 ${main ? "bg-la text-white" : "bg-nen"}`}><p className="font-semibold">{name}</p><p className="so-lon text-3xl leading-tight">{s.fullBaskets}/{s.baskets} giỏ đủ</p><div className={`my-2 h-3 overflow-hidden rounded-full ${main ? "bg-la-dam" : "bg-vien"}`} aria-hidden="true"><div className={`h-full ${main ? "bg-white" : "bg-mo"}`} style={{ width: `${s.orderedKg ? (s.servedKg / s.orderedKg) * 100 : 0}%` }} /></div><dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">{([["Khách đặt", s.orderedKg], ["Lo được", s.servedKg], ["Còn thiếu", s.shortageKg], ["Còn dư", s.leftoverKg]] as const).map(([l, v]) => <div key={l}><dt className={`text-sm ${main ? "text-white/85" : "text-mo"}`}>{l}</dt><dd className="font-semibold tabular-nums">{soKg(v)}</dd></div>)}</dl></div>;
  return <><Title note="Cùng một bộ đơn, cùng số kg. Cách bán riêng giả định mỗi nhà chỉ mua của một HTX, chia lần lượt theo thứ tự đặt; HTX đó thiếu thì chịu thiếu.">Khớp chung hay bán riêng?</Title><div className="grid gap-5">{list.map((c) => <article key={c.id} className="the"><h2>{c.title}</h2><p className="phu mb-3">{c.note}</p><div className="grid gap-3 sm:grid-cols-2">{side("Khớp chung nhiều HTX", c.together, true)}{side("Từng HTX bán riêng", c.separate, false)}</div></article>)}</div></>;
}
