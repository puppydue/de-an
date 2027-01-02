/** Khối theo dõi giao hàng trong đơn: xe đang đâu, còn mấy nhà, từng chặng có giờ. */
import { ExternalLink, MapPin, Phone } from "lucide-react";
import { gioNgay } from "@/domain/dates";
import { SHIP_LABEL } from "@/domain/giao-hang";
import type { Tracking } from "@/services/delivery";
import { BanDo } from "./ban-do";
import { Photo } from "./photo";
import { AutoRefresh } from "./refresh";
export function TheoDoi({ t }: { t: Tracking }) {
  const road = t.status === "picked" || t.status === "moving", live = road || t.status === "waiting", mine = t.way === "pickup";
  return (
    <section className="theo-doi" id="theo-doi">{live && <AutoRefresh seconds={t.status === "moving" ? 10 : 20} />}
      {!mine && t.status !== "returned" && <BanDo hub={t.hub.at} home={t.home} xe={t.xe} />}
      <div className="p-5 sm:p-6"><div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2"><div><h2 className="text-3xl">{mine && t.status === "waiting" ? "Rau chờ bạn tới lấy" : t.status === "moving" && t.minutes ? `Khoảng ${t.minutes} phút nữa tới` : SHIP_LABEL[t.status]}</h2>{t.status === "picked" && <p className="mt-1.5">{t.before ? `Còn ${t.before} nhà nữa tới bạn` : "Nhà bạn là chỗ kế tiếp"}</p>}{t.slot && live && <p className="phu mt-1">Khung giờ bạn chọn: {t.slot}</p>}{t.reason && t.status !== "delivered" && <p className="mt-1.5 font-semibold text-ot">{t.reason}. Chợ sẽ gọi để hẹn lại.</p>}</div>
        <div className="flex flex-wrap gap-2">{live && t.driver?.phone && <a className="nut" href={`tel:${t.driver.phone}`}><Phone className="size-5" aria-hidden="true" />Gọi {t.driver.name}</a>}{t.link && live && <a className="nut nut-vien" href={t.link} target="_blank" rel="noreferrer">Xem trên Ahamove<ExternalLink className="size-4.5" aria-hidden="true" /></a>}</div></div>
        {mine && live && <p className="mt-4 flex gap-2.5"><MapPin className="mt-0.5 size-5 shrink-0 text-la" aria-hidden="true" /><span><b>{t.hub.name}</b><br />{t.hub.address}</span></p>}
        {(t.fake || (t.xe && !t.exact)) && <p className="phu mt-3 text-sm">{t.fake ? "Bản xem thử: vị trí xe là giả định, chạy đều từ điểm gom tới nhà. " : ""}{!t.exact && "Nhà bạn đang đặt ở giữa quận. Muốn đúng chỗ, hãy ghim vị trí trong mục Nhà mình."}</p>}
        <ol className="chang">{[...t.events].reverse().map((e, i) => <li key={e.id} data-moi={i === 0 || undefined}><b>{e.note}</b><time>{gioNgay(e.at)}</time></li>)}</ol>
        {t.proof && <details className="mt-4"><summary className="lien-nho">Ảnh lúc giao</summary><Photo id="giao" photo={t.proof} className="mt-2 aspect-[4/3] w-full max-w-sm rounded-xl" sizes="380px" /></details>}</div></section>
  );
}
