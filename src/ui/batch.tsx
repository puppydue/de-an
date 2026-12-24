import type { CropBatch } from "@/data/types";
import { diffDays, ngay, soKg } from "@/domain/dates";
import { growth } from "@/domain/forecast";
import { CropArt, Furrow } from "./crop-art";

export const METHOD: Record<CropBatch["forecast_method"], string> = { days: "đếm ngày", gdd: "theo nhiệt độ (giả định)", manual: "HTX sửa tay" };
export function BatchHead({ b, crop, place, today }: { b: CropBatch; crop: string; place: string; today: string }) {
  const wait = diffDays(b.harvest_from, today), locked = b.quarantine_until && b.quarantine_until > today;
  return (
    <>
      <div className="flex items-center gap-3">
        <CropArt id={b.crop_id} className="size-18 shrink-0" />
        <div className="flex-1"><h3>{crop}</h3><p className="phu">{place}, {b.area_m2} m², dự kiến {soKg(b.expected_kg)}</p></div>
      </div>
      <Furrow progress={growth(b.sown_on, b.harvest_from, today)} color={b.crop_id === "rau-den" ? "#a22c54" : undefined} />
      <p className="mt-2 font-semibold">{b.sown_on > today ? `Sẽ gieo ${ngay(b.sown_on)}. ` : ""}Hái từ {ngay(b.harvest_from)} đến {ngay(b.harvest_to)}{wait > 0 ? `, còn ${wait} ngày` : b.harvest_to >= today ? ", hái được rồi" : ", đã quá lứa"}</p>
      <p className="phu">Cách tính: {METHOD[b.forecast_method]}{b.manual_reason ? `. Lý do: ${b.manual_reason}` : ""}</p>
      {locked && <p className="chip chip-ot mt-2">Còn cách ly thuốc, chưa được hái trước {ngay(b.quarantine_until!)}</p>}
    </>
  );
}
