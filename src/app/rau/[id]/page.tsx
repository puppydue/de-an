import { ChevronRight, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ANH } from "@/config/anh";
import { getDb } from "@/data";
import { conLai } from "@/domain/basket";
import { ngay, thuNgay, tien, vnDate } from "@/domain/dates";
import { currentUser } from "@/services/session";
import { hangCua, loadShelf } from "@/services/shelf";
import { productStory } from "@/services/shop";
import { getSite } from "@/services/site";
import { BoAnh, HoiDap, MuaRau, NauVoi, SoLua, type Anh1 } from "@/ui/chi-tiet";
import { Photo } from "@/ui/photo";
import { Sao, TheRauBan } from "@/ui/quay";
import { Site } from "@/ui/site";
import { DemGio } from "@/ui/tuong-tac";
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { id } = await params; return { title: (await getSite()).crops.find((c) => c.id === id)?.name ?? "Rau" }; }
export default async function Page({ params }: P) {
  const { id } = await params, db = getDb(), s = await getSite(), c = s.crops.find((x) => x.id === id), u = await currentUser();
  if (!c) notFound();
  const [story, shelf] = await Promise.all([productStory(db, id), loadShelf(db, u)]), home = u?.role === "household" ? shelf.household : null, today = vnDate(await db.now()), hang = hangCua(s.market.rounds).filter((h) => h.cropId === id), first = hang.find((h) => h.left > 0) ?? hang[0], o = c.now ?? c.later, guest = !home;
  const photos: Anh1[] = [{ id, photo: c.photo, label: c.photo ? "Ảnh chụp thực tế" : ANH[id]?.near ? "Ảnh gần giống, chờ ảnh vườn" : "Ảnh minh họa" }, ...[...new Map(story.beds.filter((b) => b.coop.photo).map((b) => [b.coop.id, b.coop])).values()].map((x) => ({ id: x.id, photo: x.photo, label: `Vườn ${x.name}` })), ...story.reviews.filter((r) => r.photo).slice(0, 3).map((r) => ({ id: r.id, photo: r.photo, label: `Ảnh khách ở ${r.from}` }))];
  const dishes = s.dishes.filter((d) => d.cropId === id).sort((a, b) => Number(b.tags.some((t) => home?.tastes.includes(t))) - Number(a.tags.some((t) => home?.tastes.includes(t)))).map((d) => ({ id: d.id, name: d.name, photo: d.photo, hasPhoto: !!ANH[d.id], cropId: d.cropId, tags: d.tags, minutes: d.recipe.minutes, level: d.recipe.level, grams: d.grams, needs: d.selfPrep, intro: d.intro }));
  const other = shelf.list.filter((x) => x.id !== id && x.hang && x.hang.left > 0).slice(0, 4), tag = first ? conLai(first.left) : null, clear = story.beds.filter((b) => !b.clearOn || b.clearOn <= today).length;
  return (
    <Site><div className="gan-la"><div className="khung pt-5 pb-12 lg:pt-8 lg:pb-20">
      <nav aria-label="Đường dẫn" className="flex items-center gap-1 text-[15px] text-mo"><Link href={guest ? "/rau" : "/cho"} className="lien-nho">{guest ? "Rau tuần này" : "Chợ"}</Link><ChevronRight className="size-4" aria-hidden="true" /><span>{c.name}</span></nav>
      <div className="mt-2 grid gap-5 sm:gap-7 md:grid-cols-2 lg:grid-cols-[1.15fr_1fr] lg:gap-14"><BoAnh list={photos} />
        <div><div className="flex flex-wrap items-center gap-2">{tag && <span className={`chip ${tag[1] || "bg-white"}`}>{tag[0]}</span>}{story.beds.length > 0 && <a href="#so-lua" className="chip bg-white transition-colors hover:bg-non">{clear === story.beds.length ? "Không lứa nào còn cách ly" : `${story.beds.length - clear} lứa đang cách ly`}</a>}</div>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 sm:mt-3"><h1 className="text-[clamp(2.1rem,1.2rem+4.4vw,4.8rem)] leading-[1.1] font-black">{c.name}</h1><p className="text-2xl font-bold tabular-nums sm:hidden">{tien(c.price)}<span className="text-base font-normal text-mo">/kg</span></p></div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 max-sm:mb-3 sm:mt-3">{story.rating ? <a href="#danh-gia" className="lien flex min-h-11 items-center gap-1"><Sao mean={story.rating.mean} /><span>({story.rating.n} đánh giá)</span></a> : <span className="text-mo">Chưa có đánh giá</span>}{story.homes > 0 && <span className="text-mo">{story.homes} nhà đã nhận{story.again > 0 ? `, ${story.again} nhà mua lại` : ""}</span>}</p>
          <p className="mt-2 mb-5 text-3xl max-sm:hidden font-bold tabular-nums">{tien(c.price)}<span className="text-lg font-normal text-mo">/kg</span></p>
          <MuaRau name={c.name} rounds={hang} fav={!!home?.favorites.includes(id)} guest={guest} />
          {!hang.length && o && <p className="mt-4 text-mo">Đang lớn trên luống của {o.cooperatives.join(", ")}, dự kiến hái {ngay(o.from)} đến {ngay(o.to)}.</p>}
          {first && <div className="mt-6 rounded-3xl bg-white p-4 ring-1 ring-vien"><p className="mb-2 text-[15px]">Khóa đơn {first.roundName}, giao {thuNgay(first.deliverOn)}, còn</p><DemGio until={first.lockAt} now={s.now} /></div>}</div></div>
      <section id="so-lua" className="mt-11 scroll-mt-20 lg:mt-24"><h2 className="tieu-de">Rau này lớn lên thế nào?</h2><p className="mt-3 mb-5 max-w-prose text-mo sm:mb-7 sm:text-lg">Lấy thẳng từ sổ của nông hộ. Đơn của bạn hái ở lứa nào, tem trên giỏ sẽ dẫn về đúng lứa đó.</p><SoLua beds={story.beds} today={today} /></section>
      {dishes.length > 0 && <section className="mt-11 lg:mt-24"><h2 className="tieu-de mb-5 lg:mb-7">Mua về nấu gì?</h2><NauVoi crop={c.name} dishes={dishes} hang={first ?? null} people={home?.size ?? 4} /></section>}
      <div className="mt-11 grid gap-10 md:grid-cols-2 md:gap-8 lg:mt-24 lg:gap-14">
        <section id="danh-gia" className="scroll-mt-20"><h2 className="mb-5 text-3xl">Khách nói gì</h2>{story.rating ? <><div className="mb-4 flex items-center gap-6 rounded-3xl bg-white p-5 ring-1 ring-vien"><p className="text-center"><b className="font-dau text-6xl leading-none font-black">{story.rating.mean.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}</b><span className="phu block text-sm">{story.rating.n} đánh giá</span></p><ul className="flex-1">{story.rating.by.map((n, i) => <li key={i} className="flex items-center gap-2 text-sm"><span className="flex w-7 items-center gap-0.5">{5 - i}<Star className="size-3.5 fill-[#e0a100] text-[#e0a100]" aria-hidden="true" /></span><span className="h-2 flex-1 overflow-clip rounded-full bg-non"><i className="thanh-moc block h-full rounded-full bg-[#e0a100]" style={{ width: `${(n / story.rating!.n) * 100}%` }} /></span><span className="w-4 text-right tabular-nums">{n}</span></li>)}</ul></div>
          <ul tabIndex={0} className="vuot grid gap-3">{story.reviews.slice(0, 5).map((r) => <li key={r.id} className="rounded-3xl bg-white p-5 ring-1 ring-vien"><p className="flex items-center justify-between"><span className="flex gap-0.5" role="img" aria-label={`${r.rating} trên 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4.5 ${n <= r.rating ? "fill-[#e0a100] text-[#e0a100]" : "text-[#c5cec8]"}`} aria-hidden="true" />)}</span><span className="phu text-sm">{r.from}, {ngay(r.on)}</span></p>{r.comment && <p className="mt-2">{r.comment}</p>}{r.photo && <Photo id={r.id} photo={r.photo} className="mt-3 aspect-[4/3] w-48 rounded-2xl" sizes="200px" />}</li>)}</ul><p className="phu mt-3 text-sm">Chỉ người đã nhận rau mới chấm được.{db.mode === "demo" ? " Đánh giá trong bản xem thử là giả định." : ""}</p></> : <p className="text-mo">Chưa ai chấm. Nhận rau rồi bạn chấm được ngay trong đơn.</p>}</section>
        <section id="hoi-dap" className="scroll-mt-20"><h2 className="mb-5 text-3xl">Hỏi người trồng</h2><HoiDap cropId={id} list={story.questions} guest={guest} /></section></div>
      {other.length > 0 && <section className="mt-11 lg:mt-24"><h2 className="tieu-de mb-5 lg:mb-7">Đi cùng giỏ này</h2><ul className="vuot vuot-nho grid grid-cols-2 gap-3 sm:gap-5 sm:grid-cols-4">{other.map((r) => <TheRauBan key={r.id} r={r} guest={guest} />)}</ul></section>}
    </div></div></Site>
  );
}
