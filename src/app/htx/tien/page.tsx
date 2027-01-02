import { saveCoopBank } from "@/app/hanh-dong";
import { getDb } from "@/data";
import { bankName } from "@/domain/bank";
import { soKg, thuNgay, tien } from "@/domain/dates";
import { requireUser } from "@/services/session";
import { getSettings } from "@/services/settings";
import { coopMoney } from "@/services/transfers";
import { ActionForm, Submit } from "@/ui/form";
import { ONganHang } from "@/ui/o-ngan-hang";
import { Empty, Title } from "@/ui/shell";
import { buocTien, truTien } from "@/ui/tien-htx";
export const metadata = { title: "Tiền rau" };
export default async function Page() {
  const u = await requireUser("manager"), db = getDb(), now = await db.now(), id = u.cooperative_id!, [list, bank, s] = await Promise.all([db.system((r) => coopMoney(r, now, id)), db.read(u, (r) => r.get("coop_banks", id)), db.system(getSettings)]), sum = (f: (m: (typeof list)[number]) => boolean) => list.filter(f).reduce((t, m) => t + m.net, 0);
  const cho = sum((m) => m.state !== "paid"), giu = sum((m) => m.state === "hold" || m.state === "claim"), di = cho - giu;
  return (
    <><Title note={`Khách nhận rau xong ${s.pay.holdDays} ngày thì tiền tự về tài khoản HTX.`}>Tiền rau</Title>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"><div className="grid gap-6">
        <section className="so-vi"><div><span>Chưa về</span><b>{tien(cho)}</b></div><dl><div><dt>Chờ hết hạn góp ý</dt><dd>{tien(giu)}</dd></div><div><dt>Tới lượt chuyển</dt><dd>{tien(di)}</dd></div><div><dt>Đã về tới nay</dt><dd>{tien(sum((m) => m.state === "paid"))}</dd></div></dl></section>
        {list.length ? <ul className="so-cai">{list.map((m) => { const [t, c, d] = buocTien(m), tru = truTien(m); return <li key={m.round.id}><span><b>{m.round.name}</b><small>Giao {thuNgay(m.round.deliver_on)}, {soKg(m.kg)}</small></span><span className="so-cai-tien"><b>{tien(m.net)}</b>{tru && <small>{tien(m.gross)}, trừ {tru}</small>}</span><span className="so-cai-buoc"><span className={`chip ${c}`}>{t}</span>{d && <small>{d}</small>}</span></li>; })}</ul> : <Empty>Chưa có đợt nào giao xong.</Empty>}</div>
        <section className="the-so lg:sticky lg:top-6"><h2>Tài khoản nhận tiền</h2>{bank ? <p className="mt-2"><b className="block text-lg font-semibold tabular-nums">{bank.account}</b>{bankName(bank.bin)}, {bank.name}</p> : <p className="phu mt-1">Khai xong là tiền tự về. Chưa khai thì tiền nằm chờ.</p>}
          <details className="mt-3" open={!bank}><summary className="lien-nho">{bank ? "Đổi tài khoản" : "Khai tài khoản"}</summary><ActionForm action={saveCoopBank} confirm={bank ? "Đổi số tài khoản? Để an toàn, tiền chờ 24 giờ mới chuyển vào số mới." : undefined} className="mt-3 grid gap-4"><ONganHang b={bank} /><Submit>Lưu tài khoản</Submit></ActionForm></details></section></div></>
  );
}
