import type { CropBatch } from "@/data/types";
import { diffDays, ngay, soKg } from "@/domain/dates";
import { growth } from "@/domain/forecast";
import { CropPhoto } from "./photo";

export const METHOD: Record<CropBatch["forecast_method"], string> = { days: "đếm ngày", gdd: "theo nhiệt độ (giả định)", manual: "HTX sửa tay" };
export function BatchHead({ b, crop, photo, place, today }: { b: CropBatch; crop: string; photo: string | null; place: string; today: string }) {
  const wait = diffDays(b.harvest_from, today), locked = b.quarantine_until && b.quarantine_until > today;
  return (
    <>
      <div className="flex items-center gap-4">
        <CropPhoto id={b.crop_id} photo={photo} className="size-20 shrink-0" />
        <div className="flex-1"><h3>{crop}</h3><p className="phu">{place}, {b.area_m2} m², dự kiến {soKg(b.expected_kg)}</p></div>
      </div>
      <div className="mt-4"><div className="h-1.5 overflow-hidden rounded-full bg-vien" role="img" aria-label={`Đã đi được ${Math.round(growth(b.sown_on, b.harvest_from, today) * 100)} phần trăm thời gian tới ngày hái`}><div className="h-full rounded-full bg-la" style={{ width: `${growth(b.sown_on, b.harvest_from, today) * 100}%` }} /></div><p className="phu mt-1 flex justify-between"><span>Gieo {ngay(b.sown_on)}</span><span>Hái {ngay(b.harvest_from)}</span></p></div>
      <p className="mt-2 font-semibold">{b.sown_on > today ? `Sẽ gieo ${ngay(b.sown_on)}. ` : ""}Hái từ {ngay(b.harvest_from)} đến {ngay(b.harvest_to)}{wait > 0 ? `, còn ${wait} ngày` : b.harvest_to >= today ? ", hái được rồi" : ", đã quá lứa"}</p>
      <p className="phu">Cách tính: {METHOD[b.forecast_method]}{b.manual_reason ? `. Lý do: ${b.manual_reason}` : ""}</p>
      {locked && <p className="chip chip-ot mt-2">Còn cách ly thuốc, chưa được hái trước {ngay(b.quarantine_until!)}</p>}
    </>
  );
}
