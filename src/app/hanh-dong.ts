"use server";
/** Mọi nút bấm trên màn hình gọi vào đây. Hàm nghiệp vụ tự kiểm tra quyền; ở đây chỉ đọc biểu mẫu và báo kết quả. */
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { draftFromVoice, getAi } from "@/ai";
import { supabaseServer } from "@/auth/supabase";
import { demoDb, getDb } from "@/data";
import type { Contact, LogKind, User } from "@/data/types";
import { vnDate } from "@/domain/dates";
import { guessBatch } from "@/domain/voice";
import { AppError, fail, requireRole } from "@/services/core";
import * as Farm from "@/services/farm";
import { runDaily } from "@/services/jobs";
import { resolveIssue, type IssueChoice } from "@/services/issues";
import * as Market from "@/services/market";
import * as Plan from "@/services/planning";
import * as Rescue from "@/services/rescue";
import * as Rounds from "@/services/rounds";
import { registerHousehold } from "@/services/accounts";
import { currentUser, DEMO_COOKIE, HOME } from "@/services/session";
import type { Result } from "@/ui/form";

const str = (d: FormData, k: string) => { const v = d.get(k); return typeof v === "string" ? v.trim() : ""; };
const num = (d: FormData, k: string) => { const v = str(d, k).replace(",", "."); return v === "" ? NaN : Number(v); };
const opt = (d: FormData, k: string) => (str(d, k) === "" ? undefined : num(d, k));

async function run(work: (u: User) => Promise<string>, then?: string): Promise<Result> {
  let ok = "";
  try {
    const user = await currentUser();
    if (!user) return { error: "Bạn cần đăng nhập lại." };
    ok = await work(user);
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    console.error(e);
    return { error: "Có lỗi, chưa lưu được. Bạn thử lại giúp nhé." };
  }
  revalidatePath("/", "layout");
  if (then) redirect(then);
  return { ok };
}

// ----- Vào, ra, bản xem thử -----
export async function enterDemo(d: FormData) {
  const db = demoDb();
  if (!db) redirect("/dang-nhap");
  const u = await db.system((r) => r.get("users", str(d, "id")));
  if (!u) redirect("/dang-nhap");
  (await cookies()).set(DEMO_COOKIE, u.id, { httpOnly: true, sameSite: "lax", path: "/" });
  redirect(HOME[u.role]);
}
export async function leave() {
  if (getDb().mode === "supabase") await (await supabaseServer()).auth.signOut(); else (await cookies()).delete(DEMO_COOKIE);
  redirect("/dang-nhap");
}
export async function advanceDay(): Promise<Result> { const d = demoDb(); if (!d) return { error: "Chỉ có ở bản xem thử." }; await d.shiftClock(1); await runDaily(d); revalidatePath("/", "layout"); return {}; }
export async function resetDemo(): Promise<Result> { const d = demoDb(); if (!d) return { error: "Chỉ có ở bản xem thử." }; await d.reset(); revalidatePath("/", "layout"); return {}; }
export async function signIn(_: Result, d: FormData): Promise<Result> {
  if (getDb().mode !== "supabase") return { error: "Bản xem thử không cần đăng nhập." };
  const { error } = await (await supabaseServer()).auth.signInWithPassword({ email: str(d, "email"), password: String(d.get("password") ?? "") });
  if (error) return { error: "Email hoặc mật khẩu chưa đúng, hoặc email chưa được xác nhận." };
  const u = await currentUser();
  if (!u) return { error: "Tài khoản này chưa được điều phối gán vai trò." };
  redirect(HOME[u.role]);
}
export async function signUp(_: Result, d: FormData): Promise<Result> {
  try { return { ok: await registerHousehold(getDb(), { email: str(d, "email"), password: String(d.get("password") ?? ""), name: str(d, "name"), size: num(d, "size"), district: str(d, "district") }) }; }
  catch (e) { if (e instanceof AppError) return { error: e.message }; console.error(e); return { error: "Chưa đăng ký được, bạn thử lại nhé." }; }
}

// ----- Nông hộ và HTX -----
export const createBatch = async (_: Result, d: FormData) => run(async (u) => {
  await Farm.createBatch(getDb(), u, { cropId: str(d, "crop"), plotId: str(d, "plot"), sownOn: str(d, "sown") || undefined, areaM2: opt(d, "area"), expectedKg: opt(d, "kg"), variety: str(d, "variety"), guessOn: str(d, "guess") || null });
  return "Đã ghi lứa mới.";
}, "/nong-ho");
export const addLog = async (_: Result, d: FormData) => run(async (u) => {
  const kind = str(d, "kind") as LogKind;
  await Farm.addLog(getDb(), u, { batchId: str(d, "batch"), kind, on: str(d, "on") || undefined, pesticide: str(d, "pesticide"), quarantineDays: opt(d, "quarantine") ?? null, kg: opt(d, "kg") ?? null, note: str(d, "note"), photo: str(d, "photo") || null, source: str(d, "source") === "voice" ? "voice" : "tap" });
  return `Đã ghi: ${Farm.LOG_LABEL[kind].toLowerCase()}.`;
});
export const endBatch = async (_: Result, d: FormData) => run(async (u) => { await Farm.endBatch(getDb(), u, str(d, "batch"), opt(d, "kg") ?? null); return "Đã kết thúc lứa."; });
export const addFinance = async (_: Result, d: FormData) => run(async (u) => { await Farm.addFinance(getDb(), u, { batchId: str(d, "batch"), kind: str(d, "kind") as "income", amount: num(d, "amount"), title: str(d, "title"), on: str(d, "on") }); return "Đã ghi khoản."; });
export const addContact = async (_: Result, d: FormData) => run(async (u) => { await Farm.addContact(getDb(), u, { name: str(d, "name"), kind: str(d, "kind") as Contact["kind"], phone: str(d, "phone"), note: str(d, "note") }); return "Đã lưu vào danh bạ."; });
export const editForecast = async (_: Result, d: FormData) => run(async (u) => { await Farm.editForecast(getDb(), u, { batchId: str(d, "batch"), from: str(d, "from") || null, to: str(d, "to") || null, expectedKg: num(d, "kg"), reason: str(d, "reason") }); return "Đã sửa dự báo và kiểm tra lại các đơn."; });
export const addCommitment = async (_: Result, d: FormData) => run(async (u) => { await Farm.addCommitment(getDb(), u, { batchId: str(d, "batch") || null, cropId: str(d, "crop"), buyer: str(d, "buyer"), kg: num(d, "kg"), deliverOn: str(d, "on") }); return "Đã ghi hàng hứa."; });
export const cancelCommitment = async (_: Result, d: FormData) => run(async (u) => { await Farm.cancelCommitment(getDb(), u, str(d, "id")); return "Đã bỏ, số kg trả lại chợ."; });
export const startHarvest = async (_: Result, d: FormData) => run(async (u) => { await Rounds.startHarvest(getDb(), u, str(d, "ticket")); return "Bắt đầu hái."; });
export const finishHarvest = async (_: Result, d: FormData) => run(async (u) => {
  const kg = Object.fromEntries([...d.keys()].filter((k) => k.startsWith("kg:")).map((k) => [k.slice(3), num(d, k)]));
  await Rounds.finishHarvest(getDb(), u, str(d, "ticket"), kg); return "Đã báo gom xong.";
});
export const decideLeftover = async (_: Result, d: FormData) => run(async (u) => { await Rescue.decideLeftover(getDb(), u, { batchId: str(d, "batch"), decision: str(d, "decision") as "keep", kg: num(d, "kg"), buyer: str(d, "buyer") }); return "Đã ghi quyết định."; });
export const runSowing = async () => run(async (u) => { const r = await Plan.runSowing(getDb(), u); return `Đã tính lại: ${r.proposed} luống đề xuất.`; });
export const approveSowing = async (_: Result, d: FormData) => run(async (u) => { await Plan.approveSowing(getDb(), u, { id: str(d, "id"), areaM2: num(d, "area"), sowOn: str(d, "sow"), plotId: str(d, "plot") }); return "Đã duyệt, lứa mới đã vào sổ tay của hộ."; });
export const rejectSowing = async (_: Result, d: FormData) => run(async (u) => { await Plan.rejectSowing(getDb(), u, str(d, "id"), str(d, "reason")); return "Đã từ chối."; });

/** Giọng nói: chỉ trả bản nháp về màn hình, KHÔNG lưu. */
export async function draftVoice(text: string) {
  const u = await currentUser();
  if (!u) return { error: "Bạn cần đăng nhập lại." } as const;
  try {
    requireRole(u, "farmer");
    if (!text.trim()) fail("Chưa nghe được câu nào.");
    const db = getDb(), today = vnDate(await db.now()), book = await db.read(u, Farm.farmBook);
    const { draft, by } = await draftFromVoice(getAi(), text, today, book.crops);
    const plotNo = (id: string) => Number(/(\d+)/.exec(book.plotName(id))?.[1] ?? 0);
    return { draft, by, batchId: guessBatch(draft, book.batches.filter((b) => b.status === "growing").map((b) => ({ id: b.id, crop_id: b.crop_id, plot_number: plotNo(b.plot_id) }))), plotId: book.plots.find((p) => plotNo(p.id) === draft.plot_number)?.id ?? null } as const;
  } catch (e) { return { error: e instanceof AppError ? e.message : "Chưa hiểu được câu này, bạn thử lại nhé." } as const; }
}

// ----- Gia đình -----
export const placeOrder = async (_: Result, d: FormData) => run(async (u) => {
  const items = [...d.keys()].filter((k) => k.startsWith("kg:")).map((k) => ({ cropId: k.slice(3), kg: num(d, k) }));
  await Market.placeOrder(getDb(), u, { roundId: str(d, "round"), items, dishIds: d.getAll("dish").map(String), suggestedDishIds: d.getAll("suggested").map(String) });
  return "Đã giữ chỗ.";
}, "/cho/don");
export const cancelOrder = async (_: Result, d: FormData) => run(async (u) => { await Market.cancelOrder(getDb(), u, str(d, "id")); return "Đã hủy đơn, rau trả lại chợ."; });
export const chooseIssue = async (_: Result, d: FormData) => run(async (u) => {
  const r = await resolveIssue(getDb(), u, str(d, "id"), str(d, "choice") as IssueChoice);
  if (!r.changed) fail("Rau thay này vừa hết. Màn hình đã cập nhật gợi ý mới, bạn chọn lại nhé.");
  return "Đã ghi lựa chọn của bạn.";
});
export const savePlan = async (_: Result, d: FormData) => run(async (u) => { await Market.savePlan(getDb(), u, [...d.keys()].filter((k) => k.startsWith("kg:")).map((k) => ({ cropId: k.slice(3), kg: num(d, k) || 0 }))); return "Đã lưu gói tuần. Mỗi khi mở đợt mới, rau được giữ sẵn cho bạn."; });
export const stopPlan = async (_: Result, d: FormData) => run(async (u) => { await Market.stopPlan(getDb(), u, str(d, "id")); return "Đã dừng gói tuần."; });
export const saveHousehold = async (_: Result, d: FormData) => run(async (u) => {
  await Market.saveHousehold(getDb(), u, { size: num(d, "size"), meals_per_week: num(d, "meals"), tastes: d.getAll("taste").map(String), avoid: [...d.getAll("avoid").map(String), ...str(d, "avoidMore").split(/[,;\n]/)], accepts_messages: d.get("messages") === "on" }); return "Đã lưu.";
});
export const addReview = async (_: Result, d: FormData) => run(async (u) => { await Market.addReview(getDb(), u, { orderId: str(d, "id"), rating: num(d, "rating"), comment: str(d, "comment") }); return "Cảm ơn bạn đã đánh giá."; });
export const receiveOrder = async (_: Result, d: FormData) => run(async (u) => { await Rounds.receiveOrder(getDb(), u, str(d, "id")); return "Đã xác nhận nhận rau."; });

// ----- Điều phối -----
export const createRound = async (_: Result, d: FormData) => run(async (u) => { const r = await Rounds.createRound(getDb(), u, { harvestOn: str(d, "harvest"), deliverOn: str(d, "deliver"), lockOn: str(d, "lock"), lockHour: num(d, "hour") }); return `Đã mở đợt, giữ rau cho ${r.planOrders} gói tuần.`; });
export const confirmPaid = async (_: Result, d: FormData) => run(async (u) => { await Rounds.confirmPaid(getDb(), u, str(d, "id")); return "Đã xác nhận tiền."; });
export const confirmRefund = async (_: Result, d: FormData) => run(async (u) => { await Rounds.confirmRefund(getDb(), u, str(d, "id")); return "Đã ghi hoàn tiền."; });
export const lockRound = async (_: Result, d: FormData) => run(async (u) => { const r = await Rounds.lockRound(getDb(), u, str(d, "id")); return `Đã khớp ${r.orders} đơn. Thiếu ${r.shortages} dòng, hủy ${r.unpaid} đơn chưa trả tiền.`; });
export const startDelivery = async (_: Result, d: FormData) => run(async (u) => `Đang giao ${await Rounds.startDelivery(getDb(), u, str(d, "id"))} đơn.`);
export const draftRescue = async () => run(async (u) => { const r = await Rescue.draftNow(getDb(), u); return `Soạn thêm ${r.drafts} tin nháp, nhắc HTX ${r.calls} việc.`; });
export const sendRescue = async (_: Result, d: FormData) => run(async (u) => `Đã gửi ${await Rescue.sendDrafts(getDb(), u, str(d, "ref"))} tin trong ứng dụng.`);
