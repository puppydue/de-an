import type { CropBatch } from "@/data/types";
import { diffDays, ngay, soKg } from "@/domain/dates";
import { LuoiSo, type So } from "./o-so";
import { CropPhoto } from "./photo";
import { VongHai } from "./so-tay";

export const METHOD: Record<CropBatch["forecast_method"], string> = { days: "Đếm ngày", gdd: "Theo nhiệt độ (giả định)", manual: "HTX sửa tay", learned: "Máy học từ sổ HTX" };
export function BatchHead({ b, crop, photo, place, today, more = [] }: { more?: So[]; b: CropBatch; crop: string; photo: string | null; place: string; today: string }) {
  const wait = diffDays(b.harvest_from, today), locked = b.quarantine_until && b.quarantine_until > today;
  return (
    <>
      <div className="flex items-center gap-4">
        <CropPhoto id={b.crop_id} photo={photo} className="size-24 shrink-0 !rounded-2xl max-sm:size-18" />
        <div className="flex-1"><h3 className="font-dau text-2xl leading-tight font-extrabold">{crop}</h3><p className="phu">{place}</p></div>
        {b.status === "growing" && <VongHai sownOn={b.sown_on} from={b.harvest_from} to={b.harvest_to} quarantine={b.quarantine_until} today={today} />}
      </div>
      <p className="mt-3"><span className={`chip ${locked || b.harvest_to < today ? "chip-ot" : b.sown_on > today || wait > 0 ? "chip-xam" : ""}`}>{b.sown_on > today ? "Chưa gieo" : locked ? `Cách ly thuốc tới ${ngay(b.quarantine_until!)}` : wait > 0 ? `Còn ${wait} ngày nữa hái` : b.harvest_to >= today ? "Hái được rồi" : "Đã quá lứa"}</span></p>
      <LuoiSo className="mt-4" so={[["Gieo ngày", ngay(b.sown_on)], ["Khoảng hái", `${ngay(b.harvest_from)}–${ngay(b.harvest_to)}`], ["Dự kiến", soKg(b.expected_kg)], ["Diện tích", `${b.area_m2} m²`], ...more]} />
      <p className="phu mt-3 text-sm">Cách tính ngày hái: {METHOD[b.forecast_method].replace(/^\p{L}(?=\p{Ll})/u, (x) => x.toLowerCase())}{b.manual_reason ? `. Lý do: ${b.manual_reason}` : ""}</p>
    </>
  );
}
