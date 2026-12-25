import { ANH } from "@/config/anh";
import { getSite } from "@/services/site";
import { BanAn, ThucDonDai, type MonAn } from "@/ui/ban-an";
import { Site } from "@/ui/site";
export const metadata = { title: "Món ngon từ rau" };
export default async function Page({ searchParams }: { searchParams: Promise<{ rau?: string }> }) {
  const s = await getSite(), { rau } = await searchParams, on = s.crops.find((c) => c.id === rau)?.id;
  const list: MonAn[] = s.dishes.map((d) => { const c = s.crops.find((x) => x.id === d.cropId)!; return { id: d.id, name: d.name, intro: d.intro, photo: d.photo, coAnh: !!ANH[d.id], crop: c.id, cropName: c.name, cropPhoto: c.photo, minutes: d.recipe.minutes, steps: d.recipe.steps.length, tags: d.tags, grams: d.grams }; }), anh = list.filter((d) => d.coAnh || d.photo);
  return (
    <Site>
      <section className="bg-[#1c120a] pt-10 pb-12 text-white lg:pt-14"><div className="khung mb-8"><h1 className="text-[clamp(3rem,1.2rem+7vw,7.4rem)] leading-[1.08] tracking-[-.035em]">Hôm nay nấu gì?</h1><p className="mt-4 max-w-prose text-lg text-white/85">Bấm vào món để xem từng bước, có đồng hồ bấm giờ. Thịt, cá và gia vị bạn tự chuẩn bị.</p></div><BanAn list={anh} /></section>
      <section className="mep-dat relative bg-white"><div className="khung py-12 lg:py-20"><h2 className="tieu-de mb-6">Cả {list.length} món</h2><ThucDonDai key={on} list={list} rau={s.crops.map((c) => ({ id: c.id, name: c.name }))} dau={on} /></div></section>
    </Site>
  );
}
