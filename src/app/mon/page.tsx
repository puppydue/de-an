import { ANH } from "@/config/anh";
import { soKg } from "@/domain/dates";
import { getSite } from "@/services/site";
import { ThucDonRau, type MonAn } from "@/ui/ban-an";
import { Site } from "@/ui/site";
export const metadata = { title: "Món ngon từ rau" };
export default async function Page({ searchParams }: { searchParams: Promise<{ rau?: string }> }) {
  const s = await getSite(), { rau } = await searchParams, on = s.crops.find((c) => c.id === rau)?.id;
  const list: MonAn[] = s.dishes.map((d) => { const c = s.crops.find((x) => x.id === d.cropId)!; return { id: d.id, name: d.name, intro: d.intro, photo: d.photo, coAnh: !!ANH[d.id], crop: c.id, cropName: c.name, minutes: d.recipe.minutes, steps: d.recipe.steps.length, tags: d.tags, grams: d.grams }; });
  return (
    <Site>
      <section className="khung flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pt-6 pb-5 lg:pt-14 lg:pb-8"><h1 className="text-[clamp(2.7rem,1.2rem+5.4vw,6rem)] leading-[1.06] tracking-[-.03em]">Trong tủ có rau chi?</h1><p className="max-w-sm text-mo sm:text-lg">Chọn loại rau, ra món nấu được. Mỗi món có từng bước và đồng hồ bấm giờ.</p></section>
      <ThucDonRau key={on} list={list} rau={s.crops.map((c) => ({ id: c.id, name: c.name, photo: c.photo, con: c.now?.leftKg ? `Còn ${soKg(c.now.leftKg)}` : null }))} dau={on} />
    </Site>
  );
}
