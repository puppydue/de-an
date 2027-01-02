/** Việc cần làm của từng vai, xếp gấp trước. Chỉ đọc số liệu có sẵn, không tự quyết thay ai. */
import { diffDays, ngay, soKg, thuNgay, ThuNgay, tien } from "./dates";
/** 0 = gấp, 1 = trong hôm nay, 2 = sắp tới. */
export interface Task { key: string; urgency: 0 | 1 | 2; title: string; body: string; href: string; action: string }
export const URGENCY = ["Gấp", "Hôm nay", "Sắp tới"] as const;
const sort = (xs: Task[]) => xs.map((t, i) => ({ t, i })).sort((a, b) => a.t.urgency - b.t.urgency || a.i - b.i).map((x) => x.t);

export interface FarmerFacts {
  today: string; quietDays: number;
  batches: { id: string; crop: string; plot: string; sownOn: string; from: string; to: string; quarantine: string | null; lastLog: string | null }[];
  harvest: { batchId: string; crop: string; plot: string; kg: number; on: string; reported: boolean }[];
}
export function farmerTasks(f: FarmerFacts): Task[] {
  const out: Task[] = [], due = new Set(f.harvest.map((h) => h.batchId));
  for (const h of f.harvest.filter((x) => !x.reported)) out.push(h.on <= f.today
    ? { key: `hai:${h.batchId}`, urgency: 0, title: `Hái ${soKg(h.kg)} ${h.crop.toLowerCase()}`, body: `${h.plot}. Hái đúng số này rồi báo cho HTX.`, href: "/nong-ho/ban-hang", action: "Báo số kg" }
    : { key: `hai:${h.batchId}`, urgency: 2, title: `${ThuNgay(h.on)} hái ${soKg(h.kg)} ${h.crop.toLowerCase()}`, body: `${h.plot}, khách đã đặt sẵn.`, href: "/nong-ho/ban-hang", action: "Xem phiếu" });
  for (const b of f.batches) {
    const where = `${b.crop}, ${b.plot.toLowerCase()}`, href = `/nong-ho/lua/${b.id}`, locked = b.quarantine !== null && b.quarantine > f.today;
    if (b.sownOn > f.today) { if (diffDays(b.sownOn, f.today) <= 7) out.push({ key: `gieo:${b.id}`, urgency: 2, title: `Gieo ${b.crop.toLowerCase()} ngày ${ngay(b.sownOn)}`, body: `${b.plot}, HTX đã duyệt.`, href, action: "Xem lứa" }); continue; }
    if (b.sownOn === f.today) out.push({ key: `gieo:${b.id}`, urgency: 1, title: `Hôm nay gieo ${b.crop.toLowerCase()}`, body: `${b.plot}.`, href, action: "Mở sổ" });
    if (locked && diffDays(b.quarantine!, f.today) <= 10) out.push({ key: `cl:${b.id}`, urgency: b.from <= f.today ? 0 : 2, title: `Chưa được hái ${b.crop.toLowerCase()}`, body: `${b.plot} còn cách ly thuốc tới ${ngay(b.quarantine!)}.`, href, action: "Xem lứa" });
    else if (!locked && b.to < f.today) out.push({ key: `qua:${b.id}`, urgency: 0, title: `${where} đã quá lứa`, body: `Lẽ ra hái xong ${ngay(b.to)}. Ghi số kg đã hái hoặc kết thúc lứa.`, href, action: "Kết thúc lứa" });
    else if (!locked && b.from <= f.today && !due.has(b.id)) out.push({ key: `toi:${b.id}`, urgency: 1, title: `${where} hái được rồi`, body: `Hái đẹp nhất tới ${ngay(b.to)}.`, href, action: "Mở sổ" });
    const last = b.lastLog ?? b.sownOn;
    if (b.to >= f.today && diffDays(f.today, last) >= f.quietDays) out.push({ key: `im:${b.id}`, urgency: 1, title: `${where} chưa ghi sổ ${diffDays(f.today, last)} ngày`, body: "Ghi vài chữ hoặc nói một câu, sau này truy xuất mới đủ.", href: `/nong-ho/noi?lua=${b.id}`, action: "Nói để ghi" });
  }
  return sort(out);
}

export interface ManagerFacts {
  today: string; tickets: { round: string; on: string; status: "new" | "harvesting" | "gathered"; kg: number; verdict: "cho" | "du" | "hut" }[];
  rescue: { crop: string; kg: number; on: string; stage: string }[]; sowing: number; late: { id: string; farmer: string; crop: string; to: string }[]; questions: number; /** Góp ý chờ HTX trả lời. */ claims?: number; /** Chưa khai tài khoản nhận tiền mà đã có tiền chờ. */ moneyWaiting?: number; auto: { start: boolean; finish: boolean };
  setup: { gather: boolean; farmers: number; photo: boolean };
}
export function managerTasks(f: ManagerFacts): Task[] {
  const out: Task[] = [];
  if (f.claims) out.push({ key: "gy", urgency: 0, title: `${f.claims} góp ý của khách chờ trả lời`, body: "Quá hạn thì máy hoàn theo yêu cầu của khách.", href: "/htx/gop-y", action: "Trả lời" });
  if (f.moneyWaiting) out.push({ key: "tk", urgency: 0, title: `${tien(f.moneyWaiting)} chờ chuyển cho HTX`, body: "Khai số tài khoản là tiền tự về.", href: "/htx/tien", action: "Khai tài khoản" });
  for (const t of f.tickets.filter((x) => x.status !== "gathered")) {
    if (t.status === "new" && t.on <= f.today) out.push({ key: `p:${t.round}`, urgency: 0, title: `${t.round}: hôm nay hái ${soKg(t.kg)}`, body: f.auto.start ? "Máy sẽ tự mở phiếu từ 5 giờ sáng nếu không lứa nào còn cách ly." : "Bấm bắt đầu hái để các hộ báo số kg.", href: "/htx/phieu", action: "Mở phiếu" });
    else if (t.status === "new") out.push({ key: `p:${t.round}`, urgency: 2, title: `${t.round}: ${thuNgay(t.on)} hái ${soKg(t.kg)}`, body: "Phiếu đã chia sẵn theo từng hộ.", href: "/htx/phieu", action: "Xem phiếu" });
    else out.push(t.verdict === "hut" ? { key: `p:${t.round}`, urgency: 0, title: `${t.round}: có hộ báo hái hụt`, body: f.auto.finish ? "Xem lại số kg. Một giờ sau máy chốt theo số đã báo, phần hụt hoàn cho khách." : "Xem lại số kg rồi chốt. Phần hụt sẽ hoàn tiền cho khách.", href: "/htx/phieu", action: "Xem và chốt" }
      : t.verdict === "du" ? { key: `p:${t.round}`, urgency: 0, title: `${t.round}: các hộ báo đủ kg`, body: f.auto.finish ? "Máy sẽ tự chốt trong ít phút." : "Chỉ còn bấm chốt phiếu.", href: "/htx/phieu", action: "Chốt phiếu" }
        : { key: `p:${t.round}`, urgency: 1, title: `${t.round}: đang hái, chờ hộ báo kg`, body: "Hộ nào chưa báo thì gọi nhắc.", href: "/htx/phieu", action: "Xem hộ chưa báo" });
  }
  const call = f.rescue.filter((r) => r.stage === "call" || r.stage === "decide");
  if (call.length) out.push({ key: "cuu", urgency: call.some((r) => r.stage === "decide") ? 0 : 1, title: `${soKg(call.reduce((s, r) => s + r.kg, 0))} rau sắp hái chưa ai đặt`, body: `${call.map((r) => `${r.crop} hái ${ngay(r.on)}`).join(", ")}. Tin nhắn cho quán ăn đã soạn sẵn.`, href: "/htx/cuu-rau", action: "Tìm người mua" });
  for (const b of f.late.slice(0, 3)) out.push({ key: `tre:${b.id}`, urgency: 1, title: `${b.crop} của ${b.farmer} quá lứa`, body: `Lẽ ra hái xong ${ngay(b.to)} mà sổ chưa kết thúc.`, href: `/htx/lua/${b.id}`, action: "Xem lứa" });
  if (f.sowing) out.push({ key: "gieo", urgency: 1, title: `${f.sowing} luống chờ duyệt kế hoạch gieo`, body: "Máy đã tính sẵn, xem một lượt rồi duyệt cùng lúc.", href: "/htx/gieo", action: "Xem và duyệt" });
  if (f.questions) out.push({ key: "hoi", urgency: 1, title: `${f.questions} câu hỏi của khách`, body: "Trả lời giúp khách yên tâm đặt.", href: "/htx/hoi-dap", action: "Trả lời" });
  if (!f.setup.gather) out.push({ key: "gom", urgency: 1, title: "Chưa khai điểm gom rau", body: "Nông hộ cần biết mang rau về đâu.", href: "/htx/nong-ho", action: "Khai ngay" });
  if (!f.setup.farmers) out.push({ key: "ho", urgency: 1, title: "Chưa có nông hộ nào", body: "Thêm hộ và luống thì mới ghi được lứa rau.", href: "/htx/nong-ho", action: "Thêm hộ" });
  if (!f.setup.photo) out.push({ key: "anh", urgency: 2, title: "Đưa ảnh vườn lên trang bán", body: "Khách thấy vườn thật thì tin hơn.", href: "/htx/nong-ho", action: "Chọn ảnh" });
  return sort(out);
}

export interface MarketFacts {
  today: string; now: string;
  rounds: { id: string; name: string; status: "open" | "matched" | "done"; lockAt: string; harvestOn: string; deliverOn: string; waiting: number; waitingMoney: number; delivering: number; allGathered: boolean; ticketsLeft: string[] }[];
  issues: number; lostMoney: number; refunds: { n: number; money: number }; payouts: { n: number; money: number }; complaints: number; applications: number; drafts: number; questions: number; rescueKg: number; failedJobs: string[]; noBank: boolean; autoRound: boolean; /** Việc nào máy lo rồi thì không đưa ra cho người nữa. */ autoDeliver?: boolean; bankAuto?: boolean; payOut?: boolean; failedPays?: number; oldLost?: number;
}
export function marketTasks(f: MarketFacts): Task[] {
  const out: Task[] = [], add = (key: string, urgency: 0 | 1 | 2, title: string, body: string, href: string, action: string) => out.push({ key, urgency, title, body, href, action });
  for (const r of f.rounds) {
    const href = `/dieu-phoi/dot/${r.id}`;
    if (r.status === "open" && r.waiting && !f.bankAuto) add(`tien:${r.id}`, Date.parse(r.lockAt) - Date.parse(f.now) < 86400000 ? 0 : 1, `${r.name}: ${r.waiting} đơn chưa thấy tiền`, `Tổng ${tien(r.waitingMoney)}. Tới giờ khóa mà chưa có tiền thì đơn tự hủy.`, href, "Đối chiếu tiền");
    if (!f.autoDeliver && r.status === "matched" && r.ticketsLeft.length && r.harvestOn <= f.today) add(`gom:${r.id}`, 1, `${r.name}: chờ ${r.ticketsLeft.join(", ")} gom rau`, "Gom đủ thì mới giao được.", href, "Theo dõi");
    if (!f.autoDeliver && r.status === "matched" && r.allGathered && !r.delivering) add(`giao:${r.id}`, 0, `${r.name}: rau đã gom đủ`, `Hẹn giao ${thuNgay(r.deliverOn)}.`, href, "Bắt đầu giao");
    if (!f.autoDeliver && r.status === "matched" && r.delivering) add(`dg:${r.id}`, 1, `${r.name}: ${r.delivering} giỏ đang trên đường`, "Khách quét tem là đơn tự xong. Khách quên thì xác nhận giúp.", `${href}/giao`, "Danh sách giao");
  }
  if (f.lostMoney) add("la", 0, `${f.lostMoney} khoản tiền chưa rõ của đơn nào`, "Khách ghi thiếu mã đơn khi chuyển.", "/dieu-phoi/tien", "Gắn vào đơn");
  if (f.complaints) add("gy", 0, `${f.complaints} góp ý chờ chợ quyết`, "HTX và khách chưa thống nhất, hoặc chuyện không thuộc HTX nào.", "/dieu-phoi/gop-y", "Trả lời");
  if (f.failedPays) add("loi", 0, `${f.failedPays} lệnh chuyển tiền bị ngân hàng trả lại`, "Xem lý do rồi chuyển lại.", "/dieu-phoi/tien", "Xem lệnh");
  if (f.refunds.n && !f.payOut) add("hoan", 1, `Hoàn ${tien(f.refunds.money)} cho ${f.refunds.n} khách`, "Chuyển khoản rồi bấm đã trả.", "/dieu-phoi/tien", "Xem danh sách");
  if (f.failedJobs.length) add("viec", 1, `Việc tự động bị lỗi: ${f.failedJobs.join(", ")}`, "Máy sẽ tự thử lại sau 30 phút.", "/dieu-phoi/quan-ly/may-chu", "Xem lỗi");
  if (f.issues && !f.autoDeliver) add("thieu", 1, `${f.issues} phần rau thiếu chờ khách chọn`, "Khách không chọn thì tới lúc giao sẽ tự hoàn tiền.", "/dieu-phoi/dot", "Xem đợt");
  if (f.applications) add("dk", 1, `${f.applications} HTX xin tham gia`, "Máy đã soát hồ sơ, còn gọi hỏi rồi quyết.", "/dieu-phoi/quan-ly/dang-ky-htx", "Xem hồ sơ");
  if (f.questions && !f.autoDeliver) add("hoi", 1, `${f.questions} câu khách hỏi về rau`, "HTX hoặc chợ trả lời đều được.", "/dieu-phoi/hoi-dap", "Trả lời");
  if (f.payouts.n && !f.payOut) add("tra", 1, `Trả ${tien(f.payouts.money)} cho HTX`, `${f.payouts.n} khoản của các đợt đã giao.`, "/dieu-phoi/tien", "Xem khoản trả");
  if (f.drafts) add("nhap", 2, `${f.drafts} tin mời mua soạn sẵn`, "Đọc lại rồi bấm gửi.", "/dieu-phoi/tiep-thi", "Xem tin");
  if (f.rescueKg > 0) add("cuu", 2, `${soKg(f.rescueKg)} rau tuần này chưa ai đặt`, "Có thể mời đúng nhà hay mua.", "/dieu-phoi/cuu-rau", "Xem rau dư");
  if (!f.rounds.some((r) => r.status === "open")) add("mo", 0, "Chưa có đợt nào đang mở", f.autoRound ? "Máy sẽ tự mở theo lịch đã đặt." : "Khách chưa đặt được rau.", "/dieu-phoi/dot", "Mở đợt");
  if (f.noBank) add("nh", 1, "Chưa khai tài khoản nhận tiền", "Khách đang thấy mã thử.", "/dieu-phoi/quan-ly/ket-noi", "Khai ngay");
  return sort(out);
}
