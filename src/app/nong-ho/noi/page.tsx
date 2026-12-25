import { getAi } from "@/ai";
import { getDb } from "@/data";
import { farmBook } from "@/services/farm";
import { todayOf } from "@/services/issues";
import { freePlots } from "@/services/plots";
import { requireUser } from "@/services/session";
import { Title } from "@/ui/shell";
import { VoiceNote } from "@/ui/voice";
export const metadata = { title: "Nói để ghi" };
export default async function Page({ searchParams }: { searchParams: Promise<{ lua?: string }> }) {
  const { lua } = await searchParams, u = await requireUser("farmer"), db = getDb(), today = await todayOf(db), k = await db.read(u, farmBook);
  return (
    <><Title note="Nói một câu, máy điền nháp. Bạn xem lại rồi bấm lưu thì mới ghi vào sổ.">Nói để ghi</Title>
      <VoiceNote today={today} ai={!!getAi()} lua={k.batches.some((b) => b.id === lua) ? lua : ""} crops={k.crops.map((c) => ({ id: c.id, name: c.name, yield: c.yield_kg_m2 }))} plots={freePlots(k.plots, k.batches, today)} batches={k.batches.filter((b) => b.status === "growing" && b.sown_on <= today).map((b) => ({ id: b.id, name: `${k.cropName(b.crop_id)}, ${k.plotName(b.plot_id)}` }))} /></>
  );
}
