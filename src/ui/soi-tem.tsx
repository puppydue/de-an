"use client";
import { useState } from "react";
import { Photo } from "./photo";
const DONG: { k: string; v: string; why: string }[] = [
  { k: "Nơi trồng", v: "Tên hộ, tên HTX", why: "Bạn biết rau từ tay ai. Rau có vấn đề thì chợ tìm đúng nơi để hỏi." },
  { k: "Ngày gieo", v: "01/12", why: "Từ ngày gieo tính ra rau bao nhiêu ngày tuổi. Rau lớn nhanh lạ thường là chỗ nên hỏi lại." },
  { k: "Đã phun", v: "Tỏi ớt, 14/12", why: "Lần phun nào cũng phải ghi tên thuốc. Sổ không cho bỏ trống ô này." },
  { k: "Hết cách ly", v: "21/12", why: "Cách ly là số ngày phải chờ sau khi phun mới được hái, in trên nhãn thuốc. Chưa đủ ngày thì chợ khóa nút hái." },
  { k: "Ngày hái", v: "28/12", why: "Rau chỉ hái sau khi có người đặt. Ngày hái và ngày giao đều ghi trên tem." },
];
/** Tem giấy đặt trên ảnh bó rau thật. Bấm một dòng thì bên cạnh giải thích dòng đó. */
export function SoiTem({ qr }: { qr: React.ReactNode }) {
  const [on, setOn] = useState(3);
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
      <figure className="hien"><div className="ban-tem relative overflow-clip rounded-[2rem]"><Photo id="bo-rau" decorative className="!absolute inset-0 size-full" sizes="(min-width: 1024px) 620px, 100vw" />
        <div className="tem-giay"><span className="day-tem" aria-hidden="true" /><div className="flex items-start justify-between gap-3 border-b-2 border-[#23422f] pb-[3cqw]"><div><p className="text-[2.9cqw] leading-tight font-semibold tracking-wide text-[#3c5a47]">CHỢ LUỐNG</p><p className="font-dau text-[8cqw] leading-none font-black">Rau muống</p><p className="mt-[1.2cqw] text-[3.4cqw] leading-tight">Khối lượng <b>0,5 kg</b></p></div>{qr}</div>
          <ul>{DONG.map((d, i) => <li key={d.k}><button type="button" aria-pressed={on === i} onClick={() => setOn(i)} className="dong-giay"><span>{d.k}</span><b>{d.v}</b></button></li>)}</ul><p className="pt-[2cqw] text-[2.7cqw] leading-tight text-[#3c5a47]">Tem ví dụ. Quét mã để xem sổ của lứa rau.</p></div></div>
        <figcaption className="phu mt-3 text-sm">Ảnh dựng: tem ví dụ đặt lên ảnh bó rau muống thật.</figcaption></figure>
      <div><h2 className="tieu-de">Rau sạch thì phải soi được</h2><p className="mt-3 max-w-prose text-lg text-mo">Mỗi giỏ có một tem như thế này. Bấm từng dòng để biết nó nói gì.</p>
        <ul className="mt-6 divide-y divide-vien border-y border-vien">{DONG.map((d, i) => <li key={d.k}><button type="button" aria-expanded={on === i} onClick={() => setOn(i)} className={`flex min-h-13 w-full items-center gap-4 text-left text-lg font-semibold transition-colors hover:text-la ${on === i ? "text-la-dam" : ""}`}><span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm transition-colors ${on === i ? "bg-la text-white" : "bg-non text-la-dam"}`}>{i + 1}</span>{d.k}</button><div className="noi-buoc" data-mo={on === i || undefined} inert={on !== i}><div><p className="pb-4 pl-11 text-mo">{d.why}</p></div></div></li>)}</ul></div>
    </div>
  );
}
