import { getDb } from "@/data";
import { creditOf } from "@/services/market";
import { DISTRICTS } from "@/services/people";
import { requireUser } from "@/services/session";
import { loadHang } from "@/services/shelf";
import { Title } from "@/ui/shell";
import { getSettings } from "@/services/settings";
import { ThanhToan } from "@/ui/thanh-toan";
export const metadata = { title: "Thanh toán" };
export default async function Page() {
  const u = await requireUser("household"), db = getDb(), [{ ship }, hang, h, owe] = await Promise.all([db.system(getSettings), loadHang(db), db.read(u, (r) => r.get("households", u.household_id!)), db.system((r) => creditOf(r, u.household_id!))]);
  return <><Title>Kiểm tra và đặt</Title><ThanhToan ship={{ fees: ship.fees, freeFrom: ship.freeFrom, slots: ship.slots, pickup: ship.pickup ? { name: ship.hub.name, address: ship.hub.address } : null }} hang={hang} home={{ name: h!.name, phone: h!.phone, address: h!.address, district: h!.district }} addresses={h!.addresses} districts={DISTRICTS} credit={owe.reduce((t, o) => t + o.refund_due, 0)} note={h!.delivery_note ?? ""} /></>;
}
