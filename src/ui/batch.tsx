import type { CropBatch } from "@/data/types";
import { diffDays, ngay, soKg } from "@/domain/dates";
import { growth } from "@/domain/forecast";
import { LuoiSo, type So } from "./o-so";
import { CropPhoto } from "./photo";

export const METHOD: Record<CropBatch["forecast_method"], string> = { days: "Đếm ngày", gdd: "Theo nhiệt độ (giả định)", manual: "HTX sửa tay", learned: "Máy học từ sổ HTX" };
export function BatchHead({ b, crop, photo, place, today, more = [] }: { more?: So[]; b: CropBatch; crop: string; photo: string | null; place: string; today: string }) {
  const wait = diffDays(b.harvest_from, today), locked = b.quarantine_until && b.quarantine_until > today;
  return (
    <>
      <div className="flex items-center gap-4">
        <CropPhoto id={b.crop_id} photo={photo} className="size-20 shrink-0" />
        <div className="flex-1"><h3>{crop}</h3><p className="phu">{place}</p><span className={`chip mt-1.5 ${locked || b.harvest_to < today ? "chip-ot" : b.sown_on > today || wait > 0 ? "chip-xam" : ""}`}>{b.sown_on > today ? "Chưa gieo" : locked ? `Cách ly thuốc tới ${ngay(b.quarantine_until!)}` : wait > 0 ? `Còn ${wait} ngày nữa hái` : b.harvest_to >= today ? "Hái được rồi" : "Đã quá lứa"}</span></div>
      </div>
      <div className="mt-4"><div className="h-1.5 overflow-hidden rounded-full bg-vien" role="img" aria-label={`Đã đi được ${Math.round(growth(b.sown_on, b.harvest_from, today) * 100)} phần trăm thời gian tới ngày hái`}><div className="h-full rounded-full bg-la" style={{ width: `${growth(b.sown_on, b.harvest_from, today) * 100}%` }} /></div><p className="phu mt-1 flex justify-between"><span>Gieo {ngay(b.sown_on)}</span><span>Hái từ {ngay(b.harvest_from)}</span></p></div>
      <LuoiSo className="mt-4" so={[["Diện tích", `${b.area_m2} m²`], ["Dự kiến", soKg(b.expected_kg)], ["Khoảng hái", `${ngay(b.harvest_from)}–${ngay(b.harvest_to)}`], ...more]} />
      <p className="phu mt-2 text-sm">Cách tính ngày hái: {METHOD[b.forecast_method].replace(/^\p{L}(?=\p{Ll})/u, (x) => x.toLowerCase())}{b.manual_reason ? `. Lý do: ${b.manual_reason}` : ""}</p>
    </>
  );
}
