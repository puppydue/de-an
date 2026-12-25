import { getDb } from "@/data";
import { DISTRICTS } from "@/services/people";
import { requireUser } from "@/services/session";
import { loadHang } from "@/services/shelf";
import { Title } from "@/ui/shell";
import { ThanhToan } from "@/ui/thanh-toan";
export const metadata = { title: "Thanh toán" };
export default async function Page() {
  const u = await requireUser("household"), db = getDb(), [hang, h] = await Promise.all([loadHang(db), db.read(u, (r) => r.get("households", u.household_id!))]);
  return <><Title>Kiểm tra và đặt</Title><ThanhToan hang={hang} home={{ name: h!.name, phone: h!.phone, address: h!.address, district: h!.district }} addresses={h!.addresses} districts={DISTRICTS} note={h!.delivery_note ?? ""} /></>;
}
