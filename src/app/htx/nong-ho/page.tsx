import { getDb } from "@/data";
import { requireUser } from "@/services/session";
import { Farmers, loadFarmers } from "@/ui/farmers";
import { Title } from "@/ui/shell";
export const metadata = { title: "Nông hộ, luống" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), id = u.cooperative_id!;
  return <><Title note="Thêm nông hộ, khai luống, cấp mật khẩu. Nông hộ cũng tự thêm được luống của mình trên điện thoại.">Nông hộ và luống</Title><Farmers list={await db.system((r) => loadFarmers(r, id))} coop={id} real={db.mode === "that"} /></>;
}
