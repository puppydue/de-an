"use client";
import { useEffect, useRef, useState } from "react";
import { Photo } from "./photo";
const DONG: { k: string; v: string; hoi: string; why: string }[] = [
  { k: "Nơi trồng", v: "Tên hộ, tên HTX", hoi: "Ai trồng bó rau này?", why: "Bạn biết rau từ tay ai. Rau có vấn đề thì chợ tìm đúng nơi để hỏi." },
  { k: "Ngày gieo", v: "01/12", hoi: "Rau mấy ngày tuổi?", why: "Từ ngày gieo tính ra tuổi của rau. Rau lớn nhanh lạ thường là chỗ nên hỏi lại." },
  { k: "Đã phun", v: "Tỏi ớt, 14/12", hoi: "Đã phun gì chưa?", why: "Lần phun nào cũng phải ghi tên thuốc. Sổ không cho bỏ trống ô này." },
  { k: "Hết cách ly", v: "21/12", hoi: "Hái có đủ ngày không?", why: "Sau khi phun phải chờ đủ số ngày in trên nhãn thuốc mới được hái. Chưa đủ thì chợ khóa nút hái." },
  { k: "Ngày hái", v: "28/12", hoi: "Hái hôm nào?", why: "Rau chỉ hái sau khi có người đặt. Ngày hái và ngày giao đều ghi trên tem." },
];
/** Tem giấy lớn trên ảnh bó rau thật. Tự đi qua từng dòng khi bạn đang xem; bạn chạm vào dòng nào thì dừng ở dòng đó. */
export function SoiTem({ qr }: { qr: React.ReactNode }) {
  const [on, setOn] = useState(0), [tay, setTay] = useState(false), [thay, setThay] = useState(false), ref = useRef<HTMLElement>(null), chon = (i: number) => { setTay(true); setOn(i); };
  useEffect(() => { const o = new IntersectionObserver(([e]) => setThay(e.isIntersecting), { threshold: 0.4 }); o.observe(ref.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (tay || !thay || matchMedia("(prefers-reduced-motion: reduce)").matches) return; const t = setTimeout(() => setOn((on + 1) % DONG.length), 3400); return () => clearTimeout(t); }, [on, tay, thay]);
  const d = DONG[on];
  return (
    <section ref={ref} id="soi-tem" className="soi-tem"><Photo id="bo-rau" decorative className="!absolute inset-0 -z-10 size-full" sizes="100vw" /><span className="soi-che" />
      <div className="khung-rong soi-trong"><div className="soi-tua"><h2 className="tieu-de">Rau sạch thì phải soi được</h2><p className="mt-4 max-w-md text-lg">Giỏ nào cũng có tem. Chạm vào từng dòng để xem nó nói gì.</p></div><div className="tem-khung"><div className="tem-giay"><span className="day-tem" aria-hidden="true" /><div className="flex items-start justify-between gap-3 border-b-2 border-[#23422f] pb-[3cqw]"><div><p className="text-[3.2cqw] leading-tight font-semibold text-[#3c5a47]">Rau Ni</p><p className="font-dau text-[8cqw] leading-none font-black">Rau muống</p><p className="mt-[1.2cqw] text-[3.4cqw] leading-tight">Khối lượng <b>0,5 kg</b></p></div>{qr}</div>
        <ul>{DONG.map((x, i) => <li key={x.k}><button type="button" aria-pressed={on === i} onClick={() => chon(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") chon(i); }} className="dong-giay"><span>{x.k}</span><b>{x.v}</b></button>{on === i && <p className="giay-loi"><b>{x.hoi}</b> {x.why}</p>}</li>)}</ul><p className="pt-[2cqw] text-[2.7cqw] leading-tight text-[#3c5a47]">Tem ví dụ. Quét mã để xem sổ của lứa rau.</p></div></div>
        <div className="soi-duoi"><div className="soi-loi" aria-live={tay ? "polite" : "off"}><div key={on}><h3>{d.hoi}</h3><p>{d.why}</p></div></div><a className="nut nut-mo mt-8" href="/hop-tac-xa#chung-nhan">Cách đọc giấy VietGAP, OCOP</a></div></div></section>
  );
}
