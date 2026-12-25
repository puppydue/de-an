import { importOldBook, saveShelf, setDays } from "@/app/hanh-dong";
import { GIA_DINH } from "@/config/gia-dinh";
import { getDb } from "@/data";
import { ngay } from "@/domain/dates";
import { shelfOf } from "@/domain/perish";
import { calibrations } from "@/services/coop-crops";
import { requireUser } from "@/services/session";
import { ActionForm, Submit } from "@/ui/form";
import { CropPhoto } from "@/ui/photo";
import { LuoiSo, type So } from "@/ui/o-so";
import { Empty, Field, Title } from "@/ui/shell";
export const metadata = { title: "Rau và sổ cũ" };
const yes = (b: boolean) => (b ? "Đúng" : "Lệch");
export default async function Page() {
  const u = await requireUser("manager"), coop = u.cooperative_id!, x = await getDb().read(u, async (r) => ({ crops: await r.list("crops", { active: true }), own: new Map((await r.list("coop_crops")).map((c) => [c.crop_id, c])), cal: await calibrations(r, coop), old: (await r.list("old_harvests")).length }));
  return (
    <div className="grid gap-8"><Title note="Những điều chỉ HTX mới biết rõ. Khai đúng thì phiếu hái và ngày hái sát hơn.">Rau và sổ cũ</Title>
      <section><h2 className="mb-1">Rau dễ hỏng tới đâu</h2><p className="phu mb-3">Rau phải giao nhanh được xếp lên đầu phiếu hái và danh sách giao.</p><ul className="grid gap-3 md:grid-cols-2">{x.crops.map((c) => { const s = shelfOf(x.own.get(c.id), GIA_DINH); return <li key={c.id} className="the"><div className="mb-3 flex items-center gap-3"><CropPhoto id={c.id} photo={c.photo_id} className="size-14" /><h3 className="flex-1">{c.name}</h3>{s.assumed && <span className="chip chip-xam">Giả định</span>}</div><ActionForm action={saveShelf} hidden={{ crop: c.id }} className="grid grid-cols-2 gap-3"><Field label="Để thêm trên luống (ngày)"><input className="o" type="number" inputMode="numeric" name="keep" min={0} max={60} defaultValue={s.keepDays} required /></Field><Field label="Giao sau hái (giờ)"><input className="o" type="number" inputMode="numeric" name="hours" min={1} max={240} defaultValue={s.deliverHours} required /></Field><div className="col-span-2"><Submit className="nut nut-vien w-full">Lưu</Submit></div></ActionForm></li>; })}</ul></section>
      <section className="the"><h2>Nhập sổ cũ</h2><p className="mt-1">Chép từ Excel hoặc sổ tay. Dòng đầu là tên cột, cần ít nhất: <b>Loại rau, Ngày gieo, Ngày hái</b>. Có thêm Số kg, Diện tích thì càng tốt.</p><p className="phu mt-1 mb-4">Máy gộp các tên gọi khác nhau của một loại rau, và bỏ dòng thiếu ngày. Sổ cũ chỉ HTX bạn thấy.{x.old > 0 ? ` Đang có ${x.old} lứa cũ.` : ""}</p>
        <ActionForm action={importOldBook} reset className="grid gap-4"><Field label="Tệp CSV" note="Trong Excel: Lưu thành, chọn CSV UTF-8"><input className="o py-3" type="file" name="file" accept=".csv,.txt,text/csv,text/plain" /></Field><Field label="Hoặc dán bảng vào đây"><textarea className="o" name="text" rows={5} placeholder={"Loại rau\tNgày gieo\tNgày hái\tSố kg\nCải ngọt\t05/03/2026\t02/04/2026\t30"} /></Field><Submit>Nhập sổ</Submit></ActionForm></section>
      <section><h2 className="mb-1">Chỉnh ngày hái theo sổ của HTX</h2><p className="phu mb-3">Máy tính khoảng ngày từ các lứa cũ hơn, rồi thử trên các lứa mới hơn. Bạn bấm dùng thì mới đổi.</p>{!x.cal.length && <Empty>Chưa có lứa nào đã hái xong. Nhập sổ cũ để máy có số mà tính.</Empty>}
        <ul className="grid gap-3">{x.cal.map((c) => <li key={c.cropId} className="the"><div className="flex flex-wrap items-center gap-2"><h3 className="flex-1">{c.name}</h3><span className="phu">{c.rows} lứa</span></div><LuoiSo className="mt-3" so={[[c.own ? "Đang dùng, theo sổ" : "Đang dùng, số chung", `${c.now.min}–${c.now.max} ngày`], ...(c.result ? [["Sổ của HTX cho thấy", `${c.result.next.min}–${c.result.next.max} ngày`] as So, ["Số đang dùng đoán đúng", `${c.result.now.hits}/${c.result.test} lứa`] as So, ["Số theo sổ đoán đúng", `${c.result.next.hits}/${c.result.test} lứa`, c.result.better ? "la" : undefined] as So] : [])]} />
          {!c.result ? <p className="phu mt-2">Cần ít nhất {GIA_DINH.calibrateMinRows} lứa mới chỉnh được.</p> : <><details className="mt-1"><summary className="flex min-h-11 items-center font-semibold">Xem từng lứa đem ra thử</summary><div className="overflow-x-auto"><table className="bang"><thead><tr><th>Gieo</th><th>Hái</th><th className="so">Số ngày</th><th>Đang dùng</th><th>Theo sổ</th></tr></thead><tbody>{c.result.testLines.map((l, i) => <tr key={i}><td>{ngay(l.sownOn)}</td><td>{ngay(l.harvestedOn)}</td><td className="so">{l.days}</td><td>{yes(l.now)}</td><td>{yes(l.next)}</td></tr>)}</tbody></table></div><p className="phu mt-2">{c.result.note}</p></details>
            {c.result.better ? <ActionForm action={setDays} hidden={{ crop: c.cropId, use: "1" }} confirm={`Đổi ngày hái ${c.name.toLowerCase()} thành ${c.result.next.min}–${c.result.next.max} ngày? Các lứa đang trồng sẽ tính lại.`} className="mt-2"><Submit className="nut w-full sm:w-auto">Dùng số theo sổ</Submit></ActionForm> : <p className="phu mt-1">Số theo sổ chưa tốt hơn, nên giữ số đang dùng.</p>}</>}
          {c.own && <ActionForm action={setDays} hidden={{ crop: c.cropId, use: "0" }} className="mt-2"><Submit className="nut nut-vien w-full sm:w-auto">Quay về số chung</Submit></ActionForm>}</li>)}</ul></section>
    </div>
  );
}
