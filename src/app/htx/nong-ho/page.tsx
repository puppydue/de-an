import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { CoopForm } from "@/ui/coop-form";
import { Farmers, loadFarmers } from "@/ui/farmers";
import { Title } from "@/ui/shell";
export const metadata = { title: "Nông hộ, luống" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), id = u.cooperative_id!, x = await db.system(async (r) => ({ c: (await r.get("cooperatives", id))!, farmers: await loadFarmers(r, id) }));
  return <><Title note="Thêm nông hộ, khai luống, cấp mật khẩu cho người của HTX mình.">Nông hộ và luống</Title><Farmers list={x.farmers} coop={id} real={db.mode === "that"} /><section className="the mt-7"><h2 className="mb-3">Thông tin HTX</h2><CoopForm c={x.c} /></section></>;
}
