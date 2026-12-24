import Link from "next/link";
import { getSite } from "@/services/site";
import { Site } from "@/ui/site";
import { DishTile } from "@/ui/site-cards";
export const metadata = { title: "Món ngon từ rau" };
export default async function Page({ searchParams }: { searchParams: Promise<{ rau?: string }> }) {
  const s = await getSite(), { rau } = await searchParams, on = s.crops.find((c) => c.id === rau)?.id, list = on ? s.dishes.filter((d) => d.cropId === on) : s.dishes;
  const link = (id: string | undefined, name: string) => <Link key={name} href={id ? `/mon?rau=${id}` : "/mon"} scroll={false} aria-current={on === id ? "true" : undefined} className="flex min-h-11 shrink-0 items-center rounded-full bg-white px-4 font-medium ring-1 ring-[#c5cec8] hover:bg-non aria-[current=true]:bg-la aria-[current=true]:text-white aria-[current=true]:ring-la">{name}</Link>;
  return <Site><div className="khung py-10 lg:py-14"><h1>Món ngon từ rau</h1><p className="mt-2 max-w-prose text-lg text-mo">Chọn món, Chợ Luống tính giúp số rau theo số người. Thịt, cá và gia vị bạn tự chuẩn bị.</p><nav aria-label="Lọc theo rau" className="my-7 flex flex-wrap gap-2">{link(undefined, "Tất cả")}{s.crops.map((c) => link(c.id, c.name))}</nav><div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{list.map((d) => <DishTile key={d.id} d={d} crop={s.crops.find((c) => c.id === d.cropId)!.name} />)}</div></div></Site>;
}
