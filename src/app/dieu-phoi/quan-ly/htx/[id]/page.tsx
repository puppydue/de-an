import { notFound } from "next/navigation";
import { setCoopActive } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { vnDate } from "@/domain/dates";
import { BrandForm } from "@/ui/brand-form";
import { CoopForm } from "@/ui/coop-form";
import { Farmers, loadFarmers } from "@/ui/farmers";
import { ActionForm, Submit } from "@/ui/form";
import { Title } from "@/ui/shell";
export const metadata = { title: "Hợp tác xã" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("coordinator");
  const { id } = await params, db = getDb(), x = await db.system(async (r) => ({ c: await r.get("cooperatives", id), farmers: await loadFarmers(r, id) }));
  if (!x.c) notFound();
  return <><Title note="Tài khoản quản lý HTX tạo ở mục Người dùng.">{x.c.name}</Title><section className="the mb-7"><CoopForm key={x.c.id} c={x.c} /><ActionForm action={setCoopActive} hidden={{ id, active: x.c.active ? 0 : 1 }} confirm={x.c.active ? `Ngừng ${x.c.name}? HTX sẽ không hiện trên website.` : undefined} className="mt-4 border-t border-vien pt-4"><Submit className={`nut w-full sm:w-auto ${x.c.active ? "nut-ot" : "nut-vien"}`}>{x.c.active ? "Ngừng HTX này" : "Mở lại HTX này"}</Submit></ActionForm></section><section className="the-so mb-7"><h2 className="mb-4">Logo và chứng nhận</h2><BrandForm c={x.c} today={vnDate(await db.now())} /></section><h2 className="mb-3">Nông hộ và luống</h2><Farmers list={x.farmers} coop={id} real={db.mode === "that"} /></>;
}
