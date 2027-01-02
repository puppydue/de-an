"use server";
/** Mọi nút bấm trên màn hình gọi vào đây. Hàm nghiệp vụ tự kiểm tra quyền; ở đây chỉ đọc biểu mẫu và báo kết quả. */
import NHIET_DO from "@/config/nhiet-do-da-nang.json";
import SO_MAU from "@/config/so-cu-mau.json";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { draftFromVoice, type Reading } from "@/ai";
import { chiaCau } from "@/ai/may-hoc";
import { demoDb, getDb } from "@/data";
import type { Contact, LogKind, User } from "@/data/types";
import { vnDate } from "@/domain/dates";
import { guessBatch } from "@/domain/voice";
import { AppError, fail, requireRole } from "@/services/core";
import * as Farm from "@/services/farm";
import { JOBS, runDaily } from "@/services/jobs";
import { resolveIssue, type IssueChoice } from "@/services/issues";
import * as Market from "@/services/market";
import * as Menu from "@/services/menu";
import * as Plan from "@/services/planning";
import * as Rescue from "@/services/rescue";
import * as Rounds from "@/services/rounds";
import * as Accounts from "@/services/accounts";
import * as Admin from "@/services/admin";
import { spendAi } from "@/services/ai-limit";
import { clearSamples, isKind, teachVoice } from "@/services/teach";
import { trackedAi, wakeAi } from "@/services/ai-log";
import { APPLY_PHOTOS, applyCoop, decideCoop } from "@/services/applications";
import * as Auto from "@/services/auto";
import * as Bulletin from "@/services/bulletin";
import { readPhoto as readPhotoService } from "@/services/reading";
import * as Shop from "@/services/shop";
import { answerComplaint as answerC, appeal as appealC, coopAnswer as coopC, openComplaint as openC } from "@/services/complaints";
import { openMarket as openM } from "@/services/launch";
import * as Transfers from "@/services/transfers";
import * as Shelf from "@/services/coop-crops";
import * as Sepay from "@/services/sepay";
import * as Mail from "@/services/email";
import * as Mkt from "@/services/marketing";
import * as Notices from "@/services/notices";
import * as Pay from "@/services/payments";
import { eraseMine } from "@/services/privacy";
import * as Settings from "@/services/settings";
import * as Ship from "@/services/delivery";
import * as Noi from "@/services/connections";
import { DISTRICTS } from "@/config/khu-vuc";
import { caller, COOKIE, currentSession, currentUser, DEMO_COOKIE, HOME, sessionToken, setSession } from "@/services/session";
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
  redirect(str(d, "ve") === "thanh-toan" && u.role === "household" ? "/cho/thanh-toan" : HOME[u.role]);
}
export async function leave() {
  const jar = await cookies();
  if (getDb().mode === "that") { const t = await sessionToken(); if (t) await Accounts.signOut(getDb(), t); jar.delete(COOKIE); } else jar.delete(DEMO_COOKIE);
  redirect("/dang-nhap");
}
export async function advanceDay(): Promise<Result> { const d = demoDb(); if (!d) return { error: "Chỉ có ở bản xem thử." }; await d.shiftClock(1); await runDaily(d); revalidatePath("/", "layout"); return {}; }
export async function resetDemo(): Promise<Result> { const d = demoDb(); if (!d) return { error: "Chỉ có ở bản xem thử." }; await d.reset(); revalidatePath("/", "layout"); return {}; }
/** Việc làm khi chưa đăng nhập: báo lỗi bằng lời, xong thì mở phiên và chuyển trang. */
async function enter(work: () => Promise<{ token: string; user: User }>, d?: FormData, demo = false): Promise<Result> {
  let to = "";
  try {
    const real = getDb().mode === "that";
    if (!real && !demo) return { error: "Bản xem thử không cần tài khoản." };
    const r = await work();
    if (real) await setSession(r.token); else (await cookies()).set(DEMO_COOKIE, r.user.id, { httpOnly: true, sameSite: "lax", path: "/" });
    to = r.user.role === "household" && d && str(d, "ve") === "thanh-toan" ? "/cho/thanh-toan" : HOME[r.user.role];
  } catch (e) { if (e instanceof AppError) return { error: e.message }; console.error(e); return { error: "Có lỗi, bạn thử lại giúp nhé." }; }
  redirect(to);
}
const secret = (d: FormData, k: string) => String(d.get(k) ?? "");
const same = (d: FormData) => { if (secret(d, "password") !== secret(d, "again")) fail("Hai lần gõ mật khẩu chưa giống nhau."); };
// Cả HTX hay cả lớp dùng chung một wifi là chung một địa chỉ mạng, nên mức chặn theo địa chỉ để rộng. Dò mật khẩu đã bị chặn theo từng tài khoản.
export const signIn = async (_: Result, d: FormData) => enter(async () => { const c = await caller(); Accounts.throttle(`vao:${c.ip}`, 80, 15); return Accounts.signIn(getDb(), { phone: str(d, "phone"), password: secret(d, "password"), device: c.device }); }, d, true);
export const signUp = async (_: Result, d: FormData) => enter(async () => {
  const c = await caller(); Accounts.throttle(`dang-ky:${c.ip}`, 40, 60); same(d);
  const made = await Accounts.registerHousehold(getDb(), { phone: str(d, "phone"), password: secret(d, "password"), name: str(d, "name"), size: num(d, "size"), district: str(d, "district"), address: str(d, "address"), consent: d.get("consent") === "on", messages: d.get("messages") === "on", device: c.device });
  // Ảnh cổng nhà không bắt buộc: ảnh hỏng thì vẫn có tài khoản, khách thêm lại sau ở Nhà mình.
  if (str(d, "gate")) try { await Shop.saveGate(getDb(), made.user, str(d, "gate")); } catch (e) { if (!(e instanceof AppError)) throw e; }
  return made;
}, d, true);
export const firstSetup = async (_: Result, d: FormData) => enter(async () => {
  const c = await caller(); Accounts.throttle("thiet-lap", 10, 15); same(d);
  return Accounts.setup(getDb(), { code: str(d, "code"), name: str(d, "name"), phone: str(d, "phone"), password: secret(d, "password"), sample: d.get("sample") === "on", device: c.device });
});
export async function askPassword(_: Result, d: FormData): Promise<Result> {
  try { if (getDb().mode !== "that") return { error: "Bản xem thử không cần mật khẩu." }; const c = await caller(); Accounts.throttle(`quen:${c.ip}`, 5, 60); await Accounts.askNewPassword(getDb(), str(d, "phone")); return { ok: "Đã báo cho người quản lý. Nếu số này có tài khoản, họ sẽ gọi lại đúng số đó để cấp mật khẩu tạm." }; }
  catch (e) { if (e instanceof AppError) return { error: e.message }; console.error(e); return { error: "Có lỗi, bạn thử lại giúp nhé." }; }
}
/** Dùng phiên thay vì currentUser, vì người còn mật khẩu tạm cũng phải đổi được. */
export async function changePassword(_: Result, d: FormData): Promise<Result> {
  let to = "";
  try {
    const s = await currentSession();
    if (!s) return { error: "Bạn cần đăng nhập lại." };
    same(d); Accounts.throttle(`doi:${s.user.id}`, 10, 15);
    await Accounts.changePassword(getDb(), s.user, { old: secret(d, "old"), next: secret(d, "password"), token: await sessionToken() });
    if (!s.mustChange) return { ok: "Đã đổi mật khẩu. Các máy khác đã bị đăng xuất." };
    to = HOME[s.user.role];
  } catch (e) { if (e instanceof AppError) return { error: e.message }; console.error(e); return { error: "Có lỗi, bạn thử lại giúp nhé." }; }
  redirect(to);
}
export const signOutOthers = async () => run(async (u) => { await Accounts.signOutOthers(getDb(), u, await sessionToken()); return "Đã đăng xuất các máy khác."; });
export async function eraseAccount(_: Result, d: FormData): Promise<Result> {
  const r = await run(async (u) => { Accounts.throttle(`xoa:${u.id}`, 5, 15); await eraseMine(getDb(), u, secret(d, "password")); return "Đã xóa."; });
  if (!r.ok) return r;
  (await cookies()).delete(COOKIE);
  redirect("/");
}

// ----- Thông báo -----
export async function markNoticesRead() { const u = await currentUser(); if (u) { await Notices.markRead(getDb(), u); revalidatePath("/", "layout"); } }
export async function savePush(i: { endpoint: string; p256dh: string; auth: string }) { return run(async (u) => { await Notices.subscribe(getDb(), u, { endpoint: String(i.endpoint), p256dh: String(i.p256dh), auth: String(i.auth) }); return "Máy này sẽ nhận thông báo."; }); }
export async function dropPush(endpoint: string) { return run(async (u) => { await Notices.unsubscribe(getDb(), u, String(endpoint)); return "Đã tắt thông báo trên máy này."; }); }

// ----- Nông hộ và HTX -----
export const createBatch = async (_: Result, d: FormData) => run(async (u) => {
  await Farm.createBatch(getDb(), u, { cropId: str(d, "crop"), plotId: str(d, "plot"), sownOn: str(d, "sown") || undefined, areaM2: opt(d, "area"), expectedKg: opt(d, "kg"), variety: str(d, "variety"), guessOn: str(d, "guess") || null });
  return "Đã ghi lứa mới.";
}, "/nong-ho/mua-vu");
export const addLog = async (_: Result, d: FormData) => run(async (u) => {
  const kind = str(d, "kind") as LogKind;
  await Farm.addLog(getDb(), u, { batchId: str(d, "batch"), kind, on: str(d, "on") || undefined, pesticide: str(d, "pesticide"), quarantineDays: opt(d, "quarantine") ?? null, kg: opt(d, "kg") ?? null, note: str(d, "note"), photo: str(d, "photo") || null, source: str(d, "source") === "voice" ? "voice" : "tap", clientKey: str(d, "client_key") || null });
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
export const judgeSowing = async (_: Result, d: FormData) => run(async (u) => { await Plan.judgeSowing(getDb(), u, str(d, "id"), str(d, "verdict"), str(d, "note")); return "Đã ghi điểm chấm."; });
export const rejectSowing = async (_: Result, d: FormData) => run(async (u) => { await Plan.rejectSowing(getDb(), u, str(d, "id"), str(d, "reason")); return "Đã từ chối."; });

export const saveShelf = async (_: Result, d: FormData) => run(async (u) => { await Shelf.saveShelf(getDb(), u, { cropId: str(d, "crop"), keepDays: num(d, "keep"), deliverHours: num(d, "hours") }); return "Đã lưu."; });
export const importOldBook = async (_: Result, d: FormData) => run(async (u) => {
  const f = d.get("file"), text = f instanceof File && f.size > 0 ? (f.size > 400_000 ? fail("Tệp quá lớn. Hãy chia ra từng năm.") : await f.text()) : String(d.get("text") ?? "");
  if (!text.trim()) fail("Hãy chọn tệp CSV hoặc dán bảng vào ô.");
  const r = await Shelf.importOldBook(getDb(), u, text), lost = r.dropped.slice(0, 8).map((x) => `dòng ${x.line}: ${x.why}`).join("; ");
  if (!r.added && !r.known) fail(`Chưa lấy được lứa nào. ${lost}`);
  const heat = await Shelf.loadOldWeather(getDb(), u).then(() => "", (e) => { console.warn("[NHIỆT ĐỘ CŨ]", (e as Error).message); return " Chưa lấy được nhiệt độ các năm cũ, bấm nút Lấy nhiệt độ ở dưới để thử lại."; });
  return `Đã thêm ${r.added} lứa.${r.known ? ` ${r.known} lứa đã có từ trước.` : ""}${r.dropped.length ? ` Bỏ ${r.dropped.length} dòng: ${lost}${r.dropped.length > 8 ? "…" : ""}.` : ""}${heat}`;
});
export const setDays = async (_: Result, d: FormData) => run(async (u) => { const use = str(d, "use") === "1"; await Shelf.setDays(getDb(), u, { cropId: str(d, "crop"), use }); return use ? "Đã dùng số ngày của HTX. Các lứa đang trồng đã tính lại." : "Đã quay về số ngày chung."; });

/** Chỉ có ở bản xem thử: sổ mẫu do máy tính dựng ra, để xem mô hình chạy khi chưa có sổ thật. */
export const sampleBook = async () => run(async (u) => { const r = await Shelf.loadSampleBook(getDb(), u, SO_MAU, NHIET_DO as unknown as { nguon: string; ngay: Record<string, number[]> }); return r.added ? `Đã nhập ${r.added} lứa mẫu (giả định).` : "Sổ mẫu đã nhập từ trước."; });
export const loadOldWeather = async () => run(async (u) => {
  const n = await Shelf.loadOldWeather(getDb(), u).catch((e) => { console.warn("[NHIỆT ĐỘ CŨ]", (e as Error).message); return fail("Chưa hỏi được trạm thời tiết. Kiểm tra mạng rồi thử lại sau."); });
  return n ? `Đã lấy nhiệt độ của ${n} ngày.` : "Không có ngày nào cần lấy thêm.";
});
export const adoptModel = async (_: Result, d: FormData) => run(async (u) => { const m = await Shelf.adoptModel(getDb(), u, str(d, "crop")); return `Đã dùng mô hình học từ ${m.rows} lứa. Các lứa đang trồng đã tính lại.`; });

/** Giọng nói: chỉ trả bản nháp về màn hình, KHÔNG lưu. */
export async function draftVoice(text: string, as?: string) {
  const u = await currentUser();
  if (!u) return { error: "Bạn cần đăng nhập lại." } as const;
  try {
    requireRole(u, "farmer");
    if (!text.trim()) fail("Chưa nghe được câu nào.");
    const db = getDb(), ai = trackedAi(db, "Ghi bằng giọng nói"), today = vnDate(await db.now()), book = await db.read(u, Farm.farmBook), viec = isKind(as) ? [text] : chiaCau(text.slice(0, 500), book.crops);
    text = viec[0];
    const chosen = isKind(as) ? as : undefined, { draft, by, unsure = false, why = [] } = await draftFromVoice(!chosen && ai && (await spendAi(db, u)) ? ai : null, text, today, book.crops, chosen);
    const plotNo = (id: string) => Number(/(\d+)/.exec(book.plotName(id))?.[1] ?? 0);
    return { draft, by, unsure, why, text, them: viec.slice(1), batchId: guessBatch(draft, book.batches.filter((b) => b.status === "growing").map((b) => ({ id: b.id, crop_id: b.crop_id, plot_number: plotNo(b.plot_id) }))), plotId: book.plots.find((p) => plotNo(p.id) === draft.plot_number)?.id ?? null } as const;
  } catch (e) { return { error: e instanceof AppError ? e.message : "Chưa hiểu được câu này, bạn thử lại nhé." } as const; }
}
/** Nông hộ đồng ý cho chợ dùng câu này để dạy máy. Hỏng thì bỏ qua, không làm phiền người đang ghi sổ. */
export const forgetSamples = async () => run(async (u) => { await clearSamples(getDb(), u); return "Đã xóa hết câu đã gom."; });
export async function teachFromVoice(text: string, guess: string, kind: string) { const u = await currentUser(); if (u) try { await teachVoice(getDb(), u, { text, guess, kind }); } catch (e) { console.warn("[Dạy máy] chưa lưu được câu:", (e as Error).message); } }

// ----- Gia đình -----
/** Thanh toán giỏ: ô "kg|đợt|rau". Xong thì mở thẳng đơn để chuyển tiền. */
export async function checkout(_: Result, d: FormData): Promise<Result & { done?: string }> {
  let ids: string[] = [];
  const r = await run(async (u) => {
    const by = new Map<string, { cropId: string; kg: number }[]>();
    for (const k of d.keys()) { const [tag, round, crop] = k.split("|"); if (tag === "kg" && round && crop) by.set(round, [...(by.get(round) ?? []), { cropId: crop, kg: num(d, k) }]); }
    const db = getDb(), label = str(d, "ship"), note = str(d, "note"), ship = await Shop.chosenAddress(db, u, label, note);
    ids = await Market.placeOrders(db, u, [...by].map(([roundId, items], i) => ({ roundId, items, ship, way: str(d, "way") === "pickup" ? "pickup" as const : "home" as const, slot: str(d, "slot"), useCredit: d.get("credit") === "on", shipNote: note.slice(0, 200) || null, ...(i === 0 ? { dishIds: d.getAll("dish").map(String), suggestedDishIds: d.getAll("suggested").map(String) } : {}) })));
    return "Đã giữ chỗ.";
  });
  return r.ok ? { ...r, done: ids.length === 1 ? `/cho/don/${ids[0]}?moi=1` : "/cho/don?moi=1" } : r;
}
export async function toggleFavorite(cropId: string): Promise<{ on: boolean } | { error: string }> { const u = await currentUser(); if (u?.role !== "household") return { error: "Đăng nhập để lưu rau yêu thích." }; try { const on = await Shop.toggleFavorite(getDb(), u, String(cropId)); revalidatePath("/cho", "layout"); return { on }; } catch (e) { return { error: e instanceof AppError ? e.message : "Chưa lưu được." }; } }
const shipOf = (d: FormData) => ({ label: str(d, "label"), name: str(d, "name"), phone: str(d, "phone"), address: str(d, "address"), district: str(d, "district") });
export const addAddress = async (_: Result, d: FormData) => run(async (u) => { await Shop.addAddress(getDb(), u, shipOf(d)); return "Đã lưu địa chỉ."; });
export const dropAddress = async (_: Result, d: FormData) => run(async (u) => { await Shop.dropAddress(getDb(), u, str(d, "label")); return "Đã bỏ địa chỉ."; });
export const saveGate = async (_: Result, d: FormData) => run(async (u) => { await Shop.saveGate(getDb(), u, str(d, "photo")); return str(d, "photo") ? "Đã lưu ảnh cổng nhà." : "Đã gỡ ảnh."; });
export const askQuestion = async (_: Result, d: FormData) => run(async (u) => { await Shop.askQuestion(getDb(), u, str(d, "crop"), str(d, "body")); return "Đã gửi. Có trả lời, chợ báo bạn ngay."; });
export const answerQuestion = async (_: Result, d: FormData) => run(async (u) => { const hide = str(d, "hide") === "1"; await Shop.answerQuestion(getDb(), u, str(d, "id"), str(d, "answer"), hide); return hide ? "Đã ẩn câu hỏi." : "Đã trả lời khách."; });

// ----- Máy đọc ảnh, bản tin, việc máy làm thay -----
export async function readPhoto(kind: string, dataUrl: string): Promise<Reading | { error: string }> {
  try { return await readPhotoService(getDb(), { user: await currentUser(), ip: (await caller()).ip }, kind as Reading["kind"], String(dataUrl)); }
  catch (e) { if (!(e instanceof AppError)) console.error("[ĐỌC ẢNH]", (e as Error).message); return { error: e instanceof AppError ? e.message : "Máy chưa đọc được ảnh này. Bạn gõ tay giúp nhé." }; }
}
export const addPrice = async (_: Result, d: FormData) => run(async (u) => { await Bulletin.addPrice(getDb(), u, { cropId: str(d, "crop"), price: num(d, "price"), place: str(d, "place"), on: str(d, "on"), kind: str(d, "kind") }); return "Đã ghi giá. Cảm ơn bạn đã báo cho mọi người."; });
export const addPriceSheet = async (_: Result, d: FormData) => run(async (u) => { const r = await Bulletin.addPriceSheet(getDb(), u, { text: String(d.get("sheet") ?? ""), place: str(d, "place"), on: str(d, "on"), kind: str(d, "kind") }); return `Đã ghi ${r.added} giá.${r.skipped.length ? ` Chưa hiểu ${r.skipped.length} dòng: ${r.skipped.slice(0, 3).join("; ")}.` : ""}`; });
export const refreshNews = async () => run(async (u) => { requireRole(u, "coordinator"); const r = await Bulletin.refreshNews(getDb(), true); return `Thêm ${r.added} tin.${r.bad.length ? ` Chưa mở được: ${r.bad.join("; ")}.` : ""}`; });
export const saveNews = async (_: Result, d: FormData) => run(async (u) => { await Settings.saveNews(getDb(), u, String(d.get("news") ?? "")); return "Đã lưu nguồn tin."; });
export const saveAutoDeliver = async (_: Result, d: FormData) => run(async (u) => { const on = d.get("on") === "on"; await Settings.saveAutoDeliver(getDb(), u, on); return on ? "Máy sẽ tự bắt đầu giao khi rau gom đủ." : "Đã tắt."; });
export const reportHarvest = async (_: Result, d: FormData) => run(async (u) => { const v = await Auto.reportHarvest(getDb(), u, { roundId: str(d, "round"), batchId: str(d, "batch"), kg: num(d, "kg") }); return v === "du" ? "Đã báo. Cả HTX đã đủ kg." : "Đã báo cho HTX."; });
export const saveAuto = async (_: Result, d: FormData) => run(async (u) => { await Auto.saveAuto(getDb(), u, { start: d.get("start") === "on", finish: d.get("finish") === "on", keep: d.get("keep") === "on" }); return "Đã lưu."; });
export const approveMany = async (_: Result, d: FormData) => run(async (u) => { const r = await Plan.approveMany(getDb(), u, d.getAll("id").map(String)); if (!r.ok) fail(r.stuck[0] ?? "Không còn dòng nào chờ duyệt."); return `Đã duyệt ${r.ok} luống, lứa mới đã vào sổ của từng hộ.${r.stuck.length ? ` ${r.stuck.length} luống chưa được: ${[...new Set(r.stuck)].join(" ")}` : ""}`; });
export const saveCoopPhoto = async (_: Result, d: FormData) => run(async (u) => { await Admin.saveCoopPhoto(getDb(), u, str(d, "id"), str(d, "photo")); return str(d, "photo") ? "Đã đưa ảnh vườn lên trang bán." : "Đã gỡ ảnh."; });
export const cancelOrder = async (_: Result, d: FormData) => run(async (u) => { await Market.cancelOrder(getDb(), u, str(d, "id")); return "Đã hủy đơn, rau trả lại chợ."; });
export const chooseIssue = async (_: Result, d: FormData) => run(async (u) => {
  const r = await resolveIssue(getDb(), u, str(d, "id"), str(d, "choice") as IssueChoice);
  if (!r.changed) fail("Rau thay này vừa hết. Màn hình đã cập nhật gợi ý mới, bạn chọn lại nhé.");
  return "Đã ghi lựa chọn của bạn.";
});
export const savePlan = async (_: Result, d: FormData) => run(async (u) => { await Market.savePlan(getDb(), u, [...d.keys()].filter((k) => k.startsWith("kg:")).map((k) => ({ cropId: k.slice(3), kg: num(d, k) || 0 }))); return "Đã lưu gói tuần. Mỗi khi mở đợt mới, rau được giữ sẵn cho bạn."; });
export const stopPlan = async (_: Result, d: FormData) => run(async (u) => { await Market.stopPlan(getDb(), u, str(d, "id")); return "Đã dừng gói tuần."; });
export const saveHousehold = async (_: Result, d: FormData) => run(async (u) => {
  await Market.saveHousehold(getDb(), u, { name: str(d, "name"), phone: str(d, "phone"), address: str(d, "address"), district: str(d, "district"), delivery_note: str(d, "note"), size: num(d, "size"), meals_per_week: num(d, "meals"), tastes: d.getAll("taste").map(String), avoid: [...d.getAll("avoid").map(String), ...str(d, "avoidMore").split(/[,;\n]/)], accepts_messages: d.get("messages") === "on" }); return "Đã lưu.";
});
export const saveEmail = async (_: Result, d: FormData) => run(async (u) => { Accounts.throttle(`email:${u.id}`, 10, 60); return Mail.saveEmail(getDb(), u, { email: str(d, "email"), marketing: d.get("marketing") === "on" }); });
export const addReview = async (_: Result, d: FormData) => run(async (u) => { await Market.addReview(getDb(), u, { orderId: str(d, "id"), rating: num(d, "rating"), comment: str(d, "comment"), photo: str(d, "photo") }); return "Cảm ơn bạn đã đánh giá."; });
export const receiveOrder = async (_: Result, d: FormData) => run(async (u) => { await Rounds.receiveOrder(getDb(), u, str(d, "id")); return "Đã xác nhận nhận rau."; });

// ----- Điều phối -----
export const createRound = async (_: Result, d: FormData) => run(async (u) => { const r = await Rounds.createRound(getDb(), u, { harvestOn: str(d, "harvest"), deliverOn: str(d, "deliver"), lockOn: str(d, "lock"), lockHour: num(d, "hour") }); return `Đã mở đợt, giữ rau cho ${r.planOrders} gói tuần.`; });
export const confirmPaid = async (_: Result, d: FormData) => run(async (u) => { await Rounds.confirmPaid(getDb(), u, str(d, "id")); return "Đã xác nhận tiền."; });
export const confirmRefund = async (_: Result, d: FormData) => run(async (u) => { await Rounds.confirmRefund(getDb(), u, str(d, "id")); return "Đã ghi hoàn tiền."; });
export const lockRound = async (_: Result, d: FormData) => run(async (u) => { const r = await Rounds.lockRound(getDb(), u, str(d, "id")); return `Đã khớp ${r.orders} đơn. Thiếu ${r.shortages} dòng, hủy ${r.unpaid} đơn chưa trả tiền.`; });
export const startDelivery = async (_: Result, d: FormData) => run(async (u) => `Đang giao ${await Rounds.startDelivery(getDb(), u, str(d, "id"))} đơn.`);
export const draftRescue = async () => run(async (u) => { const r = await Rescue.draftNow(getDb(), u); return `Soạn thêm ${r.drafts} tin nháp, nhắc HTX ${r.calls} việc.`; });
export const sendRescue = async (_: Result, d: FormData) => run(async (u) => `Đã gửi ${await Rescue.sendDrafts(getDb(), u, str(d, "ref"))} tin trong ứng dụng.`);

/** AI hoặc mẫu câu viết nháp, trả về màn hình để người sửa. Chưa gửi gì. */
export async function writeInvite(cropId: string): Promise<{ title: string; body: string; by: string; note?: string } | { error: string }> {
  const u = await currentUser();
  if (!u) return { error: "Bạn cần đăng nhập lại." };
  try { requireRole(u, "coordinator"); const db = getDb(), ai = trackedAi(db, "Viết lời mời"); return await Mkt.writeInvite(db, u, String(cropId), ai && (await spendAi(db, u)) ? ai : null); }
  catch (e) { if (!(e instanceof AppError)) console.error(e); return { error: e instanceof AppError ? e.message : "Chưa viết được, bạn thử lại nhé." }; }
}
export const sendInvite = async (_: Result, d: FormData) => run(async (u) => `Đã gửi cho ${await Mkt.sendInvite(getDb(), u, { cropId: str(d, "crop"), title: str(d, "title"), body: str(d, "body"), by: str(d, "by"), homes: d.getAll("home").map(String) })} nhà.`);
export const sendGroup = async (_: Result, d: FormData) => run(async (u) => { const r = await Mkt.sendGroup(getDb(), u, str(d, "kind"), str(d, "ref")); return r.sent || r.waiting ? `Đã gửi ${r.sent} nhà.${r.waiting ? ` ${r.waiting} nhà để lại vì đã nhận đủ tin.` : ""}` : "Tin này không còn đúng nữa nên đã bỏ."; });
export const dropGroup = async (_: Result, d: FormData) => run(async (u) => `Đã bỏ ${await Mkt.dropGroup(getDb(), u, str(d, "kind"), str(d, "ref"))} tin nháp.`);
export const runCare = async () => run(async (u) => { requireRole(u, "coordinator"); const r = await JOBS["cham-soc"](getDb()); return `Hỏi thăm ${r.after}, chào nhà mới ${r.welcome}, lâu chưa gặp ${r.winback}, mời gói tuần ${r.plan}.`; });
export const saveMarketing = async (_: Result, d: FormData) => run(async (u) => { const mode = (k: string) => str(d, `flow:${k}`) as Settings.FlowMode; await Settings.saveMarketing(getDb(), u, { flows: { welcome: mode("welcome"), dishes: mode("dishes"), favorite: mode("favorite"), last: mode("last"), rescue: mode("rescue"), winback: mode("winback"), plan: mode("plan"), after: mode("after") }, perDay: num(d, "day"), perWeek: num(d, "week"), emailsPerDay: num(d, "emails") }); return "Đã lưu cách gửi tin."; });
export const optOutFor = async (_: Result, d: FormData) => run(async (u) => `Đã ngừng gửi tin mời mua cho ${await Mail.optOutFor(getDb(), u, str(d, "contact"))}.`);
export const saveMail = async (_: Result, d: FormData) => run(async (u) => { await Mail.saveMail(getDb(), u, { senderName: str(d, "sender"), address: str(d, "address"), replyTo: str(d, "reply"), site: str(d, "site"), host: str(d, "host"), port: num(d, "port"), user: str(d, "user"), pass: secret(d, "pass"), from: str(d, "from") }); return "Đã lưu cài đặt email."; });
export const saveSepay = async (_: Result, d: FormData) => run(async (u) => { if (d.get("bo") === "1") { await Sepay.dropSepay(getDb(), u); return "Đã bỏ kết nối SePay."; } return Sepay.saveSepay(getDb(), u, { token: str(d, "token"), env: str(d, "env"), rieng: d.get("rieng") === "on" }); });
export const askSepay = async () => run(async (u) => Sepay.askSepay(getDb(), u));
export const testMail = async (_: Result, d: FormData) => run(async (u) => { Accounts.throttle(`thu:${u.id}`, 10, 60); await Mail.testMail(getDb(), u, str(d, "to"), undefined, str(d, "mau")); return "Đã gửi. Hãy mở hộp thư xem, cả mục Thư rác."; });
export const testAi = async () => run(async (u) => {
  requireRole(u, "coordinator"); Accounts.throttle(`ai:${u.id}`, 20, 60); wakeAi();
  const db = getDb(), ai = trackedAi(db, "Thử AI") ?? fail("Chưa có khóa AI. Web đang chạy theo luật, vẫn đủ chức năng."), r = await draftFromVoice(ai, "Hôm nay hái hai mươi ký rau muống luống 2", vnDate(await db.now()), await db.system((x) => x.list("crops")));
  return r.by === "ai" ? "AI trả lời được. Các chức năng AI đang chạy." : fail("AI chưa trả lời được. Xem dòng lỗi mới nhất bên dưới.");
});

// ----- HTX đăng ký -----
export async function sendApplication(_: Result, d: FormData): Promise<Result> {
  try {
    const c = await caller(); Accounts.throttle(`htx:${c.ip}`, 5, 60);
    await applyCoop(getDb(), { name: str(d, "name"), area: str(d, "area"), certificate: str(d, "certificate"), contact: str(d, "contact"), phone: str(d, "phone"), farmers: num(d, "farmers"), crops: str(d, "crops"), note: str(d, "note"), consent: d.get("consent") === "on", photos: (Object.keys(APPLY_PHOTOS) as (keyof typeof APPLY_PHOTOS)[]).flatMap((k) => (str(d, `anh:${k}`) ? [{ label: APPLY_PHOTOS[k], data: str(d, `anh:${k}`) }] : [])) });
    revalidatePath("/", "layout"); return { ok: "Chợ đã nhận đăng ký. Điều phối sẽ gọi lại cho bạn." };
  } catch (e) { if (e instanceof AppError) return { error: e.message }; console.error(e); return { error: "Có lỗi, bạn thử lại giúp nhé." }; }
}
export const decideCoopApplication = async (_: Result, d: FormData) => run(async (u) => { const ok = str(d, "ok") === "1", r = await decideCoop(getDb(), u, { id: str(d, "id"), ok, answer: str(d, "answer") }); return r ? issued(r) : ok ? "Đã nhận HTX." : "Đã ghi là chưa nhận."; });
export async function confirmEmail(_: Result, d: FormData): Promise<Result> {
  try { await Mail.confirmEmail(getDb(), str(d, "ticket")); revalidatePath("/", "layout"); return { ok: "Đã xác nhận. Từ giờ chợ gửi tin vào email này." }; } catch (e) { if (e instanceof AppError) return { error: e.message }; console.error(e); return { error: "Có lỗi, bạn thử lại giúp nhé." }; }
}
export async function stopMail(_: Result, d: FormData): Promise<Result> {
  try { const what = str(d, "what") === "all" ? "all" : "email"; await Mail.optOut(getDb(), str(d, "ticket"), what); revalidatePath("/", "layout"); return { ok: what === "all" ? "Đã ngừng mọi tin mời mua, từ lúc này." : "Đã ngừng gửi email mời mua, từ lúc này." }; } catch (e) { if (e instanceof AppError) return { error: e.message }; console.error(e); return { error: "Có lỗi, bạn thử lại giúp nhé." }; }
}

// ----- Tiền, góp ý -----
export const assignPayment = async (_: Result, d: FormData) => run(async (u) => { await Pay.assignPayment(getDb(), u, str(d, "id"), str(d, "order")); return "Đã gắn vào đơn."; });
export const ignorePayment = async (_: Result, d: FormData) => run(async (u) => { await Pay.ignorePayment(getDb(), u, str(d, "id"), str(d, "reason")); return "Đã gác khoản này."; });
export const recordPayout = async (_: Result, d: FormData) => run(async (u) => { await Pay.recordPayout(getDb(), u, { roundId: str(d, "round"), coopId: str(d, "coop"), note: str(d, "note") }); return "Đã ghi trả tiền cho HTX."; });
export const saveRefundAccount = async (_: Result, d: FormData) => run(async (u) => { await Transfers.saveRefundBank(getDb(), u, { bin: str(d, "bin"), account: str(d, "account"), name: str(d, "name") }); return "Đã lưu nơi nhận tiền hoàn."; });
export const openComplaint = async (_: Result, d: FormData) => run(async (u) => { await openC(getDb(), u, { orderId: str(d, "id"), kind: str(d, "kind"), message: str(d, "message"), photo: str(d, "photo"), itemId: str(d, "item") || undefined, share: opt(d, "share") }); return "Đã gửi. Kết quả hiện ngay trong trang này."; });
export const coopAnswer = async (_: Result, d: FormData) => run(async (u) => { const agree = str(d, "agree") === "1"; await coopC(getDb(), u, { id: str(d, "id"), agree, answer: str(d, "answer") }); return agree ? "Đã đồng ý hoàn tiền cho khách." : "Đã gửi câu trả lời cho khách."; });
export const appealComplaint = async (_: Result, d: FormData) => run(async (u) => { await appealC(getDb(), u, str(d, "id")); return "Đã nhờ chợ xem lại."; });
export const claimPayment = async (_: Result, d: FormData) => run(async (u) => ((await Pay.claimPayment(getDb(), u, str(d, "id"), str(d, "memo"))) ? "Đã nhận ra tiền của bạn." : fail("Chưa thấy khoản này. Ngân hàng có khi báo chậm vài phút; hãy chép đúng nội dung chuyển khoản rồi thử lại.")));
export const saveCoopBank = async (_: Result, d: FormData) => run(async (u) => { await Transfers.saveCoopBank(getDb(), u, { bin: str(d, "bin"), account: str(d, "account"), name: str(d, "name") }); return "Đã lưu tài khoản nhận tiền."; });
export const markSent = async (_: Result, d: FormData) => run(async (u) => `Đã ghi ${await Transfers.markSent(getDb(), u, d.getAll("id").map(String))} khoản đã chuyển.`);
export const retryTransfer = async (_: Result, d: FormData) => run(async (u) => { await Transfers.retryTransfer(getDb(), u, str(d, "id")); return "Máy sẽ chuyển lại trong một phút."; });
export const savePayos = async (_: Result, d: FormData) => run(async (u) => { if (d.get("bo") === "1") { await Transfers.dropPayos(getDb(), u); return "Đã bỏ khóa payOS."; } await Transfers.savePayos(getDb(), u, { clientId: str(d, "client"), apiKey: str(d, "key"), checksum: str(d, "checksum") }); return "Đã lưu khóa payOS."; });
export const testPayos = async () => run(async (u) => Transfers.testPayos(getDb(), u));
export const openMarket = async (_: Result, d: FormData) => run(async (u) => openM(getDb(), u, str(d, "on") === "1"));
export const savePayRule = async (_: Result, d: FormData) => run(async (u) => { await Settings.savePayRule(getDb(), u, { auto: d.get("auto") === "on", holdDays: num(d, "hold"), maxEach: num(d, "each"), maxDay: num(d, "day"), autoMax: num(d, "max"), autoTimes: num(d, "times"), replyHours: num(d, "hours"), bearer: str(d, "bearer") }); return "Đã lưu luật tiền."; });
export const joinCourier = async (_: Result, d: FormData): Promise<Result> => { try { const c = await caller(); Accounts.throttle(`giao:${c.ip}`, 10, 60); await Ship.joinCourier(getDb(), { name: str(d, "name"), phone: str(d, "phone"), districts: d.getAll("district").map(String), coopId: str(d, "coop"), ok: d.get("ok") === "on" }); return { ok: "Đã gửi. HTX sẽ gọi bạn rồi gửi đường dẫn nhận giỏ." }; } catch (e) { if (e instanceof AppError) return { error: e.message }; console.error(e); return { error: "Có lỗi, bạn thử lại giúp nhé." }; } };
export const answerComplaint = async (_: Result, d: FormData) => run(async (u) => { await answerC(getDb(), u, { id: str(d, "id"), answer: str(d, "answer"), refund: opt(d, "refund") ?? 0 }); return "Đã trả lời khách."; });

// ----- Quản lý danh mục, người dùng, cài đặt -----
const words = (d: FormData, k: string) => str(d, k).split(/[,;\n]/);
const issued = (x: { phone: string; password: string; name: string }) => `Đã cấp cho ${x.name}. Số điện thoại ${x.phone}, mật khẩu tạm: ${x.password}. Chỉ hiện một lần, hãy đọc cho họ ngay. Lần vào đầu họ phải đổi.`;
export const saveCoop = async (_: Result, d: FormData) => run(async (u) => { await Admin.saveCoop(getDb(), u, { id: str(d, "id"), name: str(d, "name"), address: str(d, "address"), gather: str(d, "gather"), phone: str(d, "phone"), reservePercent: num(d, "reserve"), lossPercent: num(d, "loss"), certificate: str(d, "certificate") }); return "Đã lưu HTX."; });
export const setCoopActive = async (_: Result, d: FormData) => run(async (u) => { await Admin.setCoopActive(getDb(), u, str(d, "id"), str(d, "active") === "1"); return "Đã lưu."; });
export const saveFarmer = async (_: Result, d: FormData) => run(async (u) => {
  const db = getDb(), phone = str(d, "phone"), r = await Admin.saveFarmer(db, u, { id: str(d, "id"), coopId: str(d, "coop"), name: str(d, "name"), phone });
  return r.made && phone && db.mode === "that" ? issued(await Accounts.issuePassword(db, u, r.userId, phone)) : "Đã lưu nông hộ.";
});
export const savePlot = async (_: Result, d: FormData) => run(async (u) => { await Admin.savePlot(getDb(), u, { id: str(d, "id"), farmerId: str(d, "farmer"), name: str(d, "name"), areaM2: num(d, "area"), restDays: num(d, "rest"), active: str(d, "active") !== "0" }); return "Đã lưu luống."; });
export const saveBrand = async (_: Result, d: FormData) => run(async (u) => { await Admin.saveBrand(getDb(), u, { id: str(d, "id"), logo: str(d, "logo"), dropLogo: d.get("dropLogo") === "on", issuer: str(d, "issuer"), number: str(d, "number"), until: str(d, "until"), photo: str(d, "photo"), dropCert: d.get("dropCert") === "on" }); return "Đã lưu."; });
export const saveMenu = async (_: Result, d: FormData) => run(async (u) => { await Menu.saveMenu(getDb(), u, String(d.get("menu") ?? "")); return "Đã lưu thực đơn."; });
export const menuLikes = async (wish: string) => { const u = await currentUser(); return u?.role === "household" ? Menu.aiLikes(getDb(), u, String(wish)) : { liked: [], by: "luat" as const }; };
export const saveCrop = async (_: Result, d: FormData) => run(async (u) => {
  await Admin.saveCrop(getDb(), u, { id: str(d, "id"), name: str(d, "name"), family: str(d, "family"), days_min: num(d, "days_min"), days_max: num(d, "days_max"), base_temp: num(d, "base_temp"), gdd_min: num(d, "gdd_min"), gdd_max: num(d, "gdd_max"), yield_kg_m2: num(d, "yield"), sow_months: d.getAll("month").map(Number), price_per_kg: num(d, "price"), is_assumed: d.get("assumed") === "on", active: d.get("active") === "on", aliases: words(d, "aliases"), photo: str(d, "photo") });
  return "Đã lưu loại rau.";
});
export const saveDish = async (_: Result, d: FormData) => run(async (u) => {
  await Admin.saveDish(getDb(), u, { id: str(d, "id"), name: str(d, "name"), intro: str(d, "intro"), tags: words(d, "tags"), allergens: words(d, "allergens"), selfPrep: words(d, "self_prep"), approved: d.get("approved") === "on", cropId: str(d, "crop"), grams: num(d, "grams"), substitutes: d.getAll("sub").map(String), photo: str(d, "photo") });
  return "Đã lưu món.";
});
const real = () => { if (getDb().mode !== "that") fail("Bản xem thử không có tài khoản đăng nhập. Chức năng này dùng ở bản chạy thật."); };
export const createStaff = async (_: Result, d: FormData) => run(async (u) => { real(); return issued(await Accounts.createStaff(getDb(), u, { name: str(d, "name"), role: str(d, "role"), cooperativeId: str(d, "coop"), phone: str(d, "phone") })); });
export const issuePassword = async (_: Result, d: FormData) => run(async (u) => { real(); return issued(await Accounts.issuePassword(getDb(), u, str(d, "id"), str(d, "phone") || undefined)); });
export const setUserActive = async (_: Result, d: FormData) => run(async (u) => { await Accounts.setUserActive(getDb(), u, str(d, "id"), str(d, "active") === "1"); return "Đã lưu."; });
export const saveBank = async (_: Result, d: FormData) => run(async (u) => { await Settings.saveBank(getDb(), u, { bin: str(d, "bin"), account: str(d, "account"), name: str(d, "name") }); return "Đã lưu tài khoản nhận tiền."; });
export const saveShop = async (_: Result, d: FormData) => run(async (u) => { await Settings.saveShop(getDb(), u, { hotline: str(d, "hotline"), maxUnpaidKg: num(d, "max"), feePercent: num(d, "fee") }); return "Đã lưu cài đặt."; });
export const saveAutoRound = async (_: Result, d: FormData) => run(async (u) => { await Settings.saveAutoRound(getDb(), u, { on: d.get("on") === "on", harvestWeekday: Number(d.getAll("weekday")[0] ?? 6), harvestWeekdays: d.getAll("weekday").map(Number), deliverAfterDays: num(d, "deliver"), openDaysBefore: num(d, "before"), lockHour: num(d, "hour") }); return "Đã lưu lịch mở đợt."; });

// ----- Giao hàng -----
/** Người giao bấm trên trang riêng, không có tài khoản, nên kiểm bằng vé trong đường dẫn. */
export async function giaoHang(token: string, i: { id: string; act: string; reason?: string; photo?: string }): Promise<Result> {
  try { const c = await caller(); Accounts.throttle(`giao:${c.ip}`, 300, 60); const ok = await Ship.courierAct(getDb(), String(token), { id: String(i.id), act: String(i.act), reason: i.reason && String(i.reason), photo: i.photo && String(i.photo) }); revalidatePath("/", "layout"); return { ok }; } catch (e) { if (e instanceof AppError) return { error: e.message }; console.error(e); return { error: "Chưa gửi được. Bạn bấm lại giúp nhé." }; }
}
export const shareAll = async () => run(async (u) => `Đã chia ${await Ship.shareAll(getDb(), u)} giỏ.`);
export const saveCourier = async (_: Result, d: FormData) => run(async (u) => { await Ship.saveCourier(getDb(), u, { id: str(d, "id") || undefined, name: str(d, "name"), phone: str(d, "phone"), districts: d.getAll("district").map(String), active: d.get("off") !== "on" }); return "Đã lưu người giao."; });
export const assignShipment = async (_: Result, d: FormData) => run(async (u) => { await Ship.assignShipment(getDb(), u, str(d, "id"), str(d, "to")); if (str(d, "to") === "ahamove") await Ship.callAhamove(getDb()); return "Đã đổi người giao."; });
export const cancelAhamove = async (_: Result, d: FormData) => run(async (u) => { await Ship.cancelAhamove(getDb(), u, str(d, "id")); return "Đã hủy chuyến."; });
export const returnShipment = async (_: Result, d: FormData) => run(async (u) => { await Ship.returnShipment(getDb(), u, str(d, "id"), d.get("refund") === "on"); return "Đã trả giỏ về chợ."; });
export const pinHome = async (_: Result, d: FormData) => run(async (u) => { const bo = str(d, "lat") === ""; await Ship.pinHome(getDb(), u, bo ? null : { lat: num(d, "lat"), lng: num(d, "lng") }); return bo ? "Đã bỏ vị trí." : "Đã ghim vị trí nhà bạn."; });
export const saveShip = async (_: Result, d: FormData) => run(async (u) => { const lat = num(d, "lat"), lng = num(d, "lng"), at = Number.isFinite(lat) && Number.isFinite(lng); await Settings.saveShip(getDb(), u, { fees: Object.fromEntries(DISTRICTS.map((x) => [x, num(d, `fee:${x}`)])), freeFrom: opt(d, "free") ?? 0, slots: str(d, "slots").split("\n"), pickup: d.get("pickup") === "on", hub: { name: str(d, "hubName"), address: str(d, "hubAddress"), lat: at ? lat : null, lng: at ? lng : null }, carrier: str(d, "carrier") === "ahamove" ? "ahamove" : "own", autoAssign: d.get("auto") === "on" }); return "Đã lưu cách giao hàng."; });

// ----- Kết nối -----
export const saveAha = async (_: Result, d: FormData) => run(async (u) => { await Ship.saveAha(getDb(), u, { apiKey: secret(d, "key"), mobile: str(d, "mobile"), env: str(d, "env") }); return "Đã lưu. Bấm “Thử kết nối” để kiểm tra."; });
export const dropAha = async () => run(async (u) => { await Ship.dropAha(getDb(), u); return "Đã bỏ kết nối Ahamove."; });
export const testAha = async () => run(async (u) => { Accounts.throttle(`aha:${u.id}`, 20, 60); return Ship.testAha(getDb(), u); });
export const saveAi = async (_: Result, d: FormData) => run(async (u) => { await Noi.saveAi(getDb(), u, { key: secret(d, "key"), model: str(d, "model") }); wakeAi(); return "Đã lưu khóa. Bấm “Thử gọi AI” để kiểm tra."; });
export const dropAi = async () => run(async (u) => { await Noi.dropAi(getDb(), u); return "Đã bỏ khóa. Web quay về luật và mô hình tự huấn luyện."; });
export const saveHook = async (_: Result, d: FormData) => run(async (u) => { await Noi.saveHook(getDb(), u, { url: str(d, "url"), phone: d.get("phone") === "on" }); return "Đã lưu địa chỉ nhận tin."; });
export const testHook = async () => run(async (u) => { Accounts.throttle(`noi:${u.id}`, 20, 60); await Noi.testHook(getDb(), u); return "Đã gửi tin thử. Mở nơi nhận để xem."; });
