import type { ReactNode } from "react";
import { ngay, soKg } from "@/domain/dates";
import { vuonThat } from "@/domain/vuon";
import type { Luong as Lua } from "../tong-quan";
import { trangThai } from "../tong-quan";
import { VuonDung } from "./vuon-dung";
/** Mảnh vườn thật của một hộ hay một HTX, làm đầu trang chính. Bấm biển trên luống là mở sổ của lứa đó. */
export function VuonLam({ lua, trong, today, href, children }: { lua: Lua[]; trong: number; today: string; href: string; children: ReactNode }) {
  const { luong, cho } = vuonThat(lua.map((b) => ({ id: b.id, cropId: b.cropId, sownOn: b.sownOn, from: b.from, quarantine: b.quarantine })), trong, today);
  return <VuonDung tinh bienCao luong={luong} canh={0} bien={cho.map(({ i, id }) => { const b = lua.find((x) => x.id === id)!, khoa = !!b.quarantine && b.quarantine > today; return { i, id, name: b.crop, note: khoa ? `Cách ly tới ${ngay(b.quarantine!)}` : `${trangThai(b, today)[0]}, ${soKg(b.kg)}`, href: `${href}/${id}`, do: khoa }; })}><div className="vuon-chu"><div data-tranh="con" className="self-start *:w-fit">{children}</div></div></VuonDung>;
}
