import { getDb } from "@/data";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { freePlots } from "@/services/plots";
import { requireUser } from "@/services/session";
import { Title } from "@/ui/shell";
import { SowForm } from "@/ui/sow-form";
export const metadata = { title: "Gieo lứa mới" };
export default async function Page() {
  const u = await requireUser("farmer"), db = getDb(), today = await todayOf(db), k = await db.read(u, farmBook);
  return <><Title>Gieo lứa mới</Title><SowForm today={today} crops={k.crops.map((c) => ({ id: c.id, name: c.name, photo: c.photo_id, yield: c.yield_kg_m2 }))} plots={freePlots(k.plots, k.batches, today)} /></>;
}
