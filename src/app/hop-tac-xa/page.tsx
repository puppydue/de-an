import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getDb } from "@/data";
import { soKg, vnDate } from "@/domain/dates";
import { xepLuong } from "@/domain/vuon";
import { getSettings } from "@/services/settings";
import { getSite } from "@/services/site";
import { ChungNhan } from "@/ui/chung-nhan";
import { DienThoai } from "@/ui/dien-thoai";
import { ChuHien } from "@/ui/hien";
import { MotDot, TinhUe } from "@/ui/htx-ke";
import { LogoHtx } from "@/ui/logo-htx";
import { Photo } from "@/ui/photo";
import { Site } from "@/ui/site";
import { VuonDung } from "@/ui/vuon/vuon-dung";
export const metadata = { title: "Hợp tác xã" };
const BUOC = [["Gửi đăng ký", "Chụp giấy đăng ký HTX, máy điền giúp. Mất chừng vài phút."], ["Chợ gọi lại", "Điều phối gọi hỏi vùng trồng, rau đang có, rồi mới nhận."], ["Khai hộ và luống", "Mỗi hộ có tài khoản riêng. HTX chỉ thấy số của HTX mình."], ["Nhận phiếu đầu tiên", "Rau vào đợt đang mở. Khóa đơn xong là có phiếu hái."]];
const HOI = [["Hộ lớn tuổi không quen điện thoại thì sao?", "Nút to, chữ lớn, mỗi việc hai lần bấm. Không gõ được thì nói một câu. Quản lý HTX cũng ghi thay được phần dự báo và phiếu hái."], ["Trời mưa, rau hụt thì có bị phạt không?", "Không. Phần hụt được hoàn tiền cho khách, hoặc đổi rau khác nếu khách đồng ý. Chợ luôn giữ lại một phần không bán để phòng khi hụt."], ["HTX khác có thấy số của mình không?", "Không. Mỗi HTX chỉ xem được số liệu của mình. Trang công khai chỉ hiện tổng số kg của cả chợ."], ["Đang bán cho mối sỉ thì có bỏ được không?", "Không cần bỏ. Bạn ghi số kg đã hứa cho mối, máy trừ ra trước rồi mới đem bán trên chợ."], ["Khi nào nhận được tiền?", "Khách chuyển tiền trước khi hái. Giao xong, chợ tính theo số kg thật đã giao và giá lúc khách đặt."]];
export default async function Page() {
  const s = await getSite(), today = vnDate(new Date(s.now)), ngayNam = (d: string) => d.split("-").reverse().join("/"), demo = getDb().mode === "demo";
  const { feePercent } = await getDb().system(getSettings), dang = s.crops.filter((c) => (c.now?.leftKg ?? 0) > 0), tong = dang.reduce((t, c) => t + c.now!.leftKg, 0);
  return (
    <Site noi><VuonDung luong={xepLuong(s.crops.map((c) => ({ id: c.id, leftKg: c.now?.leftKg ?? 0 }))).luong} canh={4}><div className="khung grid gap-8 pt-24 pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(200px,34svh)] lg:items-center lg:pt-20"><div><ChuHien as="h1" className="max-w-[10ch] text-[clamp(3rem,min(1.2rem+6.6vw,15svh),7rem)] leading-[1.08] tracking-[-.035em]">Bán rau trước khi hái</ChuHien><p className="mt-5 max-w-md text-lg lg:text-xl">Hợp tác xã nhận đơn chắc chắn, hái đúng số, và có căn cứ để tính vụ sau.</p><div className="mt-6 flex flex-wrap gap-3"><Link href="/hop-tac-xa/dang-ky" className="nut nut-ma">Đăng ký tham gia</Link><a href="#mot-dot" className="nut nut-mo">Xem một đợt rau</a></div>
        <dl className="mt-9 flex flex-wrap gap-x-10 gap-y-4">{([["Đang nhận đặt", soKg(tong)], ["Loại rau đang bán", String(dang.length)], ["Phí sàn", `${feePercent.toLocaleString("vi-VN")}%`]] as const).map(([k, v]) => <div key={k}><dt className="text-white/80">{k}</dt><dd className="font-dau text-3xl font-extrabold tabular-nums">{v}</dd></div>)}</dl></div><DienThoai id="phieu" className="dien-vao w-full max-w-[250px] rotate-2 max-lg:hidden" /></div></VuonDung>

      <section id="mot-dot" className="mep-dat relative bg-[#0a2c1b]"><h2 className="sr-only">Một đợt rau, nhìn từ sân kho</h2><MotDot /></section>

      <section className="mep-dat relative bg-nen"><div className="khung py-16 lg:py-28"><ChuHien className="tieu-de mb-9 max-w-3xl lg:mb-14">Ế một ít, mất bao nhiêu?</ChuHien><TinhUe /></div></section>

      <section id="cac-htx" className="khung scroll-mt-16 py-16 lg:py-28"><ChuHien className="tieu-de mb-9">Các hợp tác xã trên chợ</ChuHien><ul className="hien-dan grid gap-5 lg:grid-cols-2">{s.coops.map((c, i) => { const cert = c.cert && (!c.cert.until || c.cert.until >= today) ? c.cert : null; return (
        <li key={c.id} className="the-htx"><Photo id={["vuon", "luong", "hero"][i % 3]} photo={c.photo} decorative={!c.photo} alt={`Vườn của ${c.name}`} className="htx-anh !absolute" sizes="(min-width: 1024px) 600px, 100vw" /><div className="p-6 sm:p-8"><LogoHtx name={c.name} photo={c.logo} className="size-16 ring-2 ring-white/60" /><h3 className="mt-4 font-dau text-4xl font-extrabold lg:text-5xl">{c.name}</h3>
          <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-white/25 pt-5 sm:grid-cols-2">{([["Địa chỉ", c.address], ["Điểm gom", c.gather], ["Chứng nhận", cert ? `${c.certificate ? `${c.certificate}. ` : ""}${cert.issuer} cấp${cert.number ? `, số ${cert.number}` : ""}` : c.certificate], ...(cert?.until ? [["Có hạn tới", ngayNam(cert.until)]] : [])] as [string, string | null][]).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-sm text-white/75">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          {cert?.photo && <a className="nut nut-mo mt-5" href={`/api/anh/${cert.photo}`} target="_blank" rel="noreferrer">Xem ảnh giấy chứng nhận</a>}<p className="mt-5 text-sm text-white/75">{cert || c.certificate ? "HTX tự khai, chợ chưa kiểm tra lại với nơi cấp." : "HTX chưa khai giấy chứng nhận."}{!c.logo && " Chưa gửi logo."}{!c.photo && " Ảnh vườn là ảnh minh họa."}</p></div></li>); })}</ul>{demo && <p className="phu mt-4">Thông tin trong bản xem thử là giả định, chưa phải hợp tác với các đơn vị này.</p>}</section>

      <section className="bg-nen"><div className="khung py-16 lg:py-28"><ChuHien className="tieu-de mb-10">Bốn bước vào chợ</ChuHien><ol className="vao-cho hien-dan grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{BUOC.map(([t, d], i) => <li key={t}><b className="so-buoc" aria-hidden="true">{i + 1}</b><h3 className="mt-3 font-dau text-2xl font-extrabold">{t}</h3><p className="mt-2 text-mo">{d}</p></li>)}</ol><Link href="/hop-tac-xa/dang-ky" className="nut mui-ten mt-10">Bắt đầu đăng ký<ArrowRight className="size-5" aria-hidden="true" /></Link></div></section>

      <section id="chung-nhan" className="khung scroll-mt-16 py-16 lg:py-28"><ChungNhan /></section>

      <section className="khung grid gap-8 pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-16 lg:pb-32"><ChuHien className="tieu-de">Bà con hay hỏi</ChuHien><div className="divide-y divide-vien border-y border-vien">{HOI.map(([q, a]) => <details key={q} className="hoi-dap"><summary className="flex min-h-16 items-center gap-4 py-3 text-lg font-semibold">{q}</summary><p className="max-w-prose pb-6 text-lg text-mo">{a}</p></details>)}</div></section>

      <section className="relative isolate -mb-20 grid min-h-[80svh] items-end overflow-clip text-white"><div className="hien-anh absolute inset-0 -z-10"><Photo id="hero" decorative className="!absolute inset-0 size-full" sizes="100vw" /><span className="absolute inset-0 bg-linear-to-t from-[#06200f]/95 via-[#06200f]/45 to-transparent" /></div><div className="khung pt-32 pb-16 lg:pb-24"><ChuHien className="max-w-[14ch] text-[clamp(2.7rem,1rem+6vw,6.8rem)] leading-[1.08] tracking-[-.035em]">Lứa sau, có người chờ sẵn</ChuHien><div className="hien-dan mt-7 flex flex-wrap gap-3"><Link href="/hop-tac-xa/dang-ky" className="nut nut-ma mui-ten">Đăng ký tham gia<ArrowRight className="size-5" aria-hidden="true" /></Link><Link href="/dang-nhap" className="nut nut-mo">Vào trang làm việc</Link></div></div></section></Site>
  );
}
