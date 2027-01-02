/**
 * Mời đúng người mua. Luật chấm điểm chọn nhà, AI chỉ viết câu chữ, người bấm gửi (hoặc cho phép tự gửi từng loại tin).
 * Không có mã giảm giá. Nhà tránh món đó, đã đặt rồi, hay không đồng ý nhận tin thì không bao giờ có trong danh sách.
 */
import { draftInvite, type Written } from "@/ai";
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database, Reader, Writer } from "@/data/db";
import type { Household, Notice, SaleRound, User } from "@/data/types";
import { addDays, gioNgay, ngay, thuNgay, vnDate } from "@/domain/dates";
import { fitHome, inHours, nenThua, underCap, type Fit } from "@/domain/fit";
import { inviteByRule, messageProblem, type InviteFacts, type Message } from "@/domain/invite";
import { trackedAi } from "./ai-log";
import { audit, fail, nameMaps, newId, notify, requireRole, type Actor } from "./core";
import { getSettings, type FlowId, type Settings } from "./settings";
import { loadSupply } from "./supply";

const DAY = 86400000;
export const FLOWS: Record<FlowId, { name: string; when: string }> = {
  dishes: { name: "Món cho tuần này", when: "Mở đợt mới, nhà chưa đặt: gợi ý món nấu từ rau đang bán, hợp khẩu vị nhà đó" },
  favorite: { name: "Rau yêu thích đang có", when: "Loại rau nhà đó đã thả tim vừa mở đặt, mà đợt này chưa đặt" },
  last: { name: "Nhắc trước giờ khóa", when: `Còn dưới ${GIA_DINH.lastCallHours} giờ là khóa đơn: nhắc nhà hay đặt mà đợt này chưa đặt` },
  rescue: { name: "Cứu rau", when: "Còn 3 ngày tới ngày hái mà rau chưa có người đặt: báo nhà hay mua loại đó" },
  welcome: { name: "Chào nhà mới", when: "Đăng ký xong mà chưa đặt lần nào" },
  winback: { name: "Lâu chưa gặp", when: `Từng mua, đã ${GIA_DINH.winbackDays} ngày chưa đặt` },
  plan: { name: "Mời gói tuần", when: `Đặt từ ${GIA_DINH.planAfterOrders} đơn trong ${GIA_DINH.planWithinDays} ngày mà chưa có gói tuần` },
  after: { name: "Hỏi thăm sau khi nhận", when: "Một ngày sau khi nhận rau: mời chấm điểm, báo nếu rau có vấn đề" },
};
export const KIND_LABEL: Record<string, string> = { invite: "Lời mời điều phối gửi", ...Object.fromEntries(Object.entries(FLOWS).map(([k, v]) => [k, v.name])) };

/** Mọi điều cần để chấm một nhà. Đọc một lần rồi dùng cho mọi nhà, mọi loại rau. */
export async function buyerBook(r: Reader, today: string) {
  const since = addDays(today, -GIA_DINH.fitDays), orders = (await r.list("preorders")).filter((o) => o.status !== "cancelled"), recent = orders.filter((o) => vnDate(o.created_at) >= since);
  const items = await r.list("preorder_items", { preorder_id: recent.map((o) => o.id) }), dishes = await r.list("dishes", { approved: true }), ingredients = await r.list("dish_ingredients");
  const byOrder = Map.groupBy(items.filter((i) => i.kg > 0), (i) => i.preorder_id), byHome = Map.groupBy(orders, (o) => o.household_id), recentIds = new Set(recent.map((o) => o.id));
  const usesCrop = (cropId: string) => new Set(ingredients.filter((i) => i.crop_id === cropId && !i.substitute_for).map((i) => i.dish_id));
  const fit = (h: Household, crop: { id: string; name: string }, roundId: string | null): Fit => {
    const mine = byHome.get(h.id) ?? [], near = mine.filter((o) => recentIds.has(o.id)), withCrop = near.filter((o) => byOrder.get(o.id)?.some((i) => i.crop_id === crop.id)), uses = usesCrop(crop.id);
    return fitHome(h, { bought: withCrop.map((o) => vnDate(o.created_at)), dishTimes: near.filter((o) => o.dish_ids.some((d) => uses.has(d))).length, lastOrder: mine.map((o) => vnDate(o.created_at)).sort().at(-1) ?? null, hasNow: !!roundId && withCrop.some((o) => o.round_id === roundId) }, crop, dishes, ingredients, today, GIA_DINH.fitScore);
  };
  return { orders, byHome, dishes, ingredients, fit };
}
/** Còn được mời nhà này không, xét số tin mời mua đã gửi gần đây. */
export async function capOf(r: Reader, now: Date, s: Settings) {
  const all = Map.groupBy(await r.list("notices", { marketing: true, status: "sent" }, 5000), (n) => n.household_id!), extra = new Map<string, string[]>();
  return {
    free: (home: string) => {
      const mine = [...(all.get(home) ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
      return !nenThua(mine.map((n) => ({ at: n.created_at, opened: !!n.clicked_at })), now, GIA_DINH.silentAfter, GIA_DINH.silentDays) && underCap([...mine.filter((n) => Date.parse(n.created_at) > now.getTime() - 7 * DAY).map((n) => n.created_at), ...(extra.get(home) ?? [])], now, s.marketing.perDay, s.marketing.perWeek);
    },
    used: (home: string) => extra.set(home, [...(extra.get(home) ?? []), now.toISOString()]),
  };
}

// ----- Điều phối tự mời cho một loại rau -----
export interface Invitee { home: Household; fit: Fit; busy: boolean; email: boolean }
export interface InvitePlan { round: SaleRound; crop: { id: string; name: string; photo: string | null }; facts: InviteFacts; people: Invitee[]; left: { cropId: string; name: string; kg: number }[] }
async function openRound(r: Reader, now: Date) { const t = now.toISOString(), s = await loadSupply(r); return { s, round: s.openRounds.find((x) => x.open_at <= t && x.lock_at > t) ?? null }; }
export async function planInvite(r: Reader, now: Date, wanted?: string): Promise<InvitePlan | null> {
  const { s, round } = await openRound(r, now);
  if (!round) return null;
  const crops = await r.list("crops", { active: true }), left = s.pools.filter((p) => p.roundId === round.id && p.leftKg > 0 && crops.some((c) => c.id === p.cropId)).map((p) => ({ cropId: p.cropId, name: crops.find((c) => c.id === p.cropId)!.name, kg: p.leftKg })).sort((a, b) => b.kg - a.kg);
  const pick = left.find((x) => x.cropId === wanted) ?? left[0];
  if (!pick) return null;
  const crop = crops.find((c) => c.id === pick.cropId)!, book = await buyerBook(r, vnDate(now)), cap = await capOf(r, now, await getSettings(r)), names = await nameMaps(r);
  const coops = [...new Set(s.batches.filter((b) => b.round?.id === round.id && b.batch.crop_id === crop.id && b.leftKg > 0).map((b) => names.cooperative(b.batch.cooperative_id)))].sort();
  const people = (await r.list("households", { accepts_messages: true })).map((home) => ({ home, fit: book.fit(home, crop, round.id), busy: !cap.free(home.id), email: !!home.email_verified_at && home.email_marketing })).filter((p) => p.fit.ok).sort((a, b) => b.fit.score - a.fit.score || a.home.id.localeCompare(b.home.id));
  const uses = new Set(book.ingredients.filter((i) => i.crop_id === crop.id && !i.substitute_for).map((i) => i.dish_id));
  return { round, left, people, crop: { id: crop.id, name: crop.name, photo: crop.photo_id }, facts: { crop: crop.name, leftKg: pick.kg, pricePerKg: crop.price_per_kg, harvestOn: round.harvest_on, deliverOn: round.deliver_on, lockText: gioNgay(round.lock_at), cooperatives: coops, dishes: book.dishes.filter((d) => uses.has(d.id)).slice(0, 3).map((d) => d.name) } };
}
/** AI hoặc mẫu câu viết bản nháp. Chưa gửi gì. */
export async function writeInvite(db: Database, user: User, cropId: string, ai = trackedAi(db, "Viết lời mời")): Promise<Written> {
  requireRole(user, "coordinator");
  const now = await db.now(), p = await db.system((r) => planInvite(r, now, cropId)) ?? fail("Chưa có rau nào đang bán để mời.");
  return draftInvite(ai, p.facts);
}
export async function sendInvite(db: Database, user: User, i: { cropId: string; title: string; body: string; by: string; homes: string[] }) {
  requireRole(user, "coordinator");
  const now = await db.now(), m: Message = { title: i.title.trim(), body: i.body.trim() };
  if (!i.homes.length) fail("Hãy chọn ít nhất một nhà.");
  if (!inHours(now, GIA_DINH.marketingHours)) fail(`Chỉ gửi tin mời mua từ ${GIA_DINH.marketingHours[0]} tới ${GIA_DINH.marketingHours[1]} giờ.`);
  return db.write(async (w) => {
    const p = await planInvite(w, now, i.cropId) ?? fail("Rau này vừa hết hoặc đợt đã khóa.");
    if (p.crop.id !== i.cropId) fail("Rau này vừa hết. Hãy chọn loại khác.");
    const problem = messageProblem(m, p.facts);
    if (problem) fail(problem);
    const id = newId("MOI"), want = new Set(i.homes), rule = inviteByRule(p.facts), by = m.title === rule.title && m.body === rule.body ? "luat" : i.by === "ai" ? "ai" : "nguoi";
    let sent = 0;
    // Danh sách chọn trên màn hình có thể đã cũ, nên lọc lại đúng lúc gửi.
    for (const x of p.people.filter((y) => want.has(y.home.id) && !y.busy)) if (await notify(w, now, { household_id: x.home.id, kind: "invite", ref: id, title: m.title, body: m.body, link: "/cho", marketing: true, why: x.fit.reasons.slice(0, 2).join(". ") })) sent++;
    if (!sent) fail("Không còn nhà nào trong danh sách nhận được tin lúc này.");
    await w.insert("campaigns", { id, round_id: p.round.id, crop_id: p.crop.id, title: m.title, body: m.body, written_by: by, sent, created_by: user.id, created_at: now.toISOString() });
    await audit(w, now, user, { entity: "campaign", entity_id: id, action: "Gửi lời mời mua", reason: `${p.crop.name}, ${sent} nhà đã đồng ý nhận tin` });
    return sent;
  });
}

// ----- Tin tự động -----
/** Soạn một tin mời mua theo cách gửi đã chọn. Trả về true nếu có tin mới. */
export async function inviteAuto(w: Writer, now: Date, s: Settings, cap: Awaited<ReturnType<typeof capOf>>, flow: FlowId, n: { household_id: string; ref: string; title: string; body: string; link: string; why: string }): Promise<boolean> {
  const mode = s.marketing.flows[flow];
  if (mode === "off" || (mode === "auto" && (!cap.free(n.household_id) || !inHours(now, GIA_DINH.marketingHours)))) return false;
  const ok = await notify(w, now, { ...n, kind: flow, marketing: true, status: mode === "draft" ? "draft" : "sent" });
  if (ok && mode === "auto") cap.used(n.household_id);
  return ok;
}
/** Mỗi ngày một lần: chào nhà mới, hỏi thăm nhà lâu chưa đặt, mời gói tuần, hỏi thăm sau khi nhận rau. */
export async function careFlows(w: Writer, now: Date) {
  const s = await getSettings(w), today = vnDate(now), out: Record<"after" | "welcome" | "winback" | "plan" | "favorite" | "last", number> = { after: 0, welcome: 0, winback: 0, plan: 0, favorite: 0, last: 0 };
  const orders = (await w.list("preorders")).filter((o) => o.status !== "cancelled"), reviewed = new Set((await w.list("reviews")).map((r) => r.preorder_id)), homes = await w.list("households"), byHome = Map.groupBy(orders, (o) => o.household_id);
  // Hỏi thăm về đơn vừa nhận là tin về đơn hàng, không phải lời mời mua.
  if (s.marketing.flows.after !== "off") for (const o of orders.filter((x) => x.status === "delivered" && x.delivered_at && !reviewed.has(x.id) && vnDate(x.delivered_at) < today && vnDate(x.delivered_at) >= addDays(today, -3)))
    if (await notify(w, now, { household_id: o.household_id, kind: "after", ref: o.id, title: "Rau hôm trước nhà mình thấy sao?", body: "Chấm điểm giúp HTX một cái. Rau có vấn đề thì báo ngay trong đơn, chợ xem và hoàn tiền.", link: `/cho/don/${o.id}` })) out.after++;
  const { round } = await openRound(w, now), plans = new Set((await w.list("weekly_plans", { status: "active" })).map((p) => p.household_id)), cap = await capOf(w, now, s), past = await w.list("notices", { kind: ["winback", "plan"] });
  const lately = (home: string, kind: string, days: number) => past.some((n) => n.household_id === home && n.kind === kind && Date.parse(n.created_at) > now.getTime() - days * DAY);
  if (!round) return out;
  const p = await planInvite(w, now), list = p ? p.left.slice(0, 3).map((x) => x.name.toLowerCase()).join(", ") : "";
  if (!list) return out;
  const names = await nameMaps(w), items = Map.groupBy(await w.list("preorder_items"), (i) => i.preorder_id);
  for (const h of homes.filter((x) => x.accepts_messages)) {
    const mine = [...(byHome.get(h.id) ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)), last = mine.at(-1), n = { household_id: h.id };
    if (!last) {
      if (vnDate(h.created_at) < today && vnDate(h.created_at) >= addDays(today, -30) && await inviteAuto(w, now, s, cap, "welcome", { ...n, ref: "chao", title: "Rau tuần này đang chờ nhà mình", body: `Đang có ${list}, hái ${thuNgay(round.harvest_on)}. Đặt trước để HTX hái đúng phần của bạn, hủy được tới ${gioNgay(round.lock_at)}.`, link: "/cho", why: "Nhà mình mới đăng ký và chưa đặt lần nào" })) out.welcome++;
    } else if (vnDate(last.created_at) <= addDays(today, -GIA_DINH.winbackDays)) {
      const usual = items.get(last.id)?.map((i) => names.crop(i.crop_id).toLowerCase()).join(", ");
      if (!lately(h.id, "winback", 30) && await inviteAuto(w, now, s, cap, "winback", { ...n, ref: round.id, title: "Lâu rồi chưa thấy nhà mình ghé chợ", body: `Tuần này có ${list}, hái ${thuNgay(round.harvest_on)}.${usual ? ` Lần trước nhà mình đặt ${usual}.` : ""}`, link: "/cho", why: `Đơn gần nhất của nhà mình là ngày ${ngay(vnDate(last.created_at))}` })) out.winback++;
    } else {
      const chua = !mine.some((o) => o.round_id === round.id), deu = mine.filter((o) => vnDate(o.created_at) >= addDays(today, -GIA_DINH.planWithinDays)).length >= 2, con = Date.parse(round.lock_at) - now.getTime();
      if (chua && deu && con > 2 * 3600000 && con <= GIA_DINH.lastCallHours * 3600000 && await inviteAuto(w, now, s, cap, "last", { ...n, ref: round.id, title: "Sắp khóa đơn, nhà mình đặt chưa?", body: `Chợ khóa lúc ${gioNgay(round.lock_at)}, rồi HTX hái đúng số đã đặt. Còn ${list}.`, link: "/cho", why: "Nhà mình hay đặt mà đợt này chưa thấy" })) { out.last++; continue; }
      const tim = chua ? p!.left.filter((x) => h.favorites.includes(x.cropId)).slice(0, 2).map((x) => x.name.toLowerCase()) : [];
      if (tim.length && await inviteAuto(w, now, s, cap, "favorite", { ...n, ref: round.id, title: `${tim[0][0].toUpperCase()}${tim.join(" và ").slice(1)} nhà mình thích đang có`, body: `Hái ${thuNgay(round.harvest_on)}, đặt được tới ${gioNgay(round.lock_at)}.`, link: "/cho", why: `Nhà mình đã thả tim ${tim.join(", ")}` })) { out.favorite++; continue; }
      const near = mine.filter((o) => vnDate(o.created_at) >= addDays(today, -GIA_DINH.planWithinDays)).length;
      if (near >= GIA_DINH.planAfterOrders && !plans.has(h.id) && !lately(h.id, "plan", 60) && await inviteAuto(w, now, s, cap, "plan", { ...n, ref: today, title: "Nhà mình đặt rau đều, thử gói tuần nhé", body: "Chọn một lần, mỗi đợt mới chợ giữ sẵn phần rau của nhà mình. HTX biết trước để gieo cho đủ. Dừng lúc nào cũng được.", link: "/cho/goi-tuan", why: `Nhà mình đặt ${near} đơn trong ${GIA_DINH.planWithinDays} ngày qua` })) out.plan++;
    }
  }
  return out;
}

// ----- Bản nháp chờ người bấm -----
export interface DraftGroup { kind: string; ref: string; homes: { id: string; name: string; why: string | null; title: string; body: string }[] }
export async function draftGroups(r: Reader): Promise<DraftGroup[]> {
  const list = await r.list("notices", { status: "draft" }), names = new Map((await r.list("households")).map((h) => [h.id, h.name]));
  return [...Map.groupBy(list, (n) => `${n.kind}|${n.ref}`).values()].map((g) => ({ kind: g[0].kind, ref: g[0].ref, homes: g.map((n) => ({ id: n.household_id!, name: names.get(n.household_id!) ?? "", why: n.why, title: n.title, body: n.body })) }));
}
/** Gửi một nhóm bản nháp. Người đã đổi ý, hoặc đã nhận đủ tin hôm nay thì bỏ qua. */
export async function releaseDrafts(w: Writer, now: Date, actor: Actor, kind: string, ref: string) {
  const s = await getSettings(w), cap = await capOf(w, now, s), list: Notice[] = await w.list("notices", { kind, ref, status: "draft" });
  let sent = 0, waiting = 0;
  // Đợt đã khóa thì lời mời không còn đúng nữa.
  const round = await w.get("sale_rounds", ref.split(":")[0]);
  if (round && (round.status !== "open" || round.lock_at <= now.toISOString())) { for (const n of list) await w.remove("notices", n.id); return { sent: 0, waiting: 0 }; }
  if (list.length && !inHours(now, GIA_DINH.marketingHours)) fail(`Chỉ gửi tin mời mua từ ${GIA_DINH.marketingHours[0]} tới ${GIA_DINH.marketingHours[1]} giờ.`);
  for (const n of list) {
    if (!(await w.get("households", n.household_id!))?.accepts_messages) { await w.remove("notices", n.id); continue; }
    if (!cap.free(n.household_id!)) { waiting++; continue; }
    await w.update("notices", n.id, { status: "sent", created_at: now.toISOString() }); cap.used(n.household_id!); sent++;
  }
  if (list.length) await audit(w, now, actor, { entity: "notice", entity_id: ref, action: `Gửi tin ${(KIND_LABEL[kind] ?? kind).toLowerCase()}`, reason: `Gửi cho ${sent} gia đình đã đồng ý nhận tin${waiting ? `, ${waiting} nhà để lại vì hôm nay đã nhận đủ tin` : ""}` });
  return { sent, waiting };
}
export async function sendGroup(db: Database, user: User, kind: string, ref: string) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write((w) => releaseDrafts(w, now, user, kind, ref));
}
export async function dropGroup(db: Database, user: User, kind: string, ref: string) {
  requireRole(user, "coordinator");
  const now = await db.now();
  return db.write(async (w) => { const list = await w.list("notices", { kind, ref, status: "draft" }); for (const n of list) await w.remove("notices", n.id); await audit(w, now, user, { entity: "notice", entity_id: ref, action: "Bỏ tin nháp", reason: `${KIND_LABEL[kind] ?? kind}, ${list.length} nhà` }); return list.length; });
}

/** Bỏ các bản nháp không còn đúng: đợt đã khóa, hoặc để quá 5 ngày. */
export async function clearStaleDrafts(w: Writer, now: Date) {
  let n = 0;
  for (const x of await w.list("notices", { status: "draft" })) {
    const round = await w.get("sale_rounds", x.ref.split(":")[0]);
    if (Date.parse(x.created_at) < now.getTime() - 5 * DAY || (round && (round.status !== "open" || round.lock_at <= now.toISOString()))) { await w.remove("notices", x.id); n++; }
  }
  return n;
}

// ----- Đo kết quả -----
export interface FlowStat { kind: string; name: string; sent: number; mailed: number; clicked: number; ordered: number }
/** Đặt hàng trong vài ngày sau khi bấm vào tin thì tính là đơn nhờ tin. Chỉ là liên hệ theo thời gian, không chứng minh tin là nguyên nhân. */
export async function flowStats(r: Reader, now: Date, days = 28): Promise<FlowStat[]> {
  const from = new Date(now.getTime() - days * DAY).toISOString(), list = (await r.list("notices", { marketing: true, status: "sent" })).filter((n) => n.created_at >= from), orders = (await r.list("preorders")).filter((o) => o.status !== "cancelled" && !o.weekly_plan_id && o.created_at >= from), mails = new Set((await r.list("emails", { status: ["sent", "preview"] })).map((e) => e.notice_id)), counted = new Set<string>();
  const stat = new Map<string, FlowStat>();
  for (const n of list) {
    const x = stat.get(n.kind) ?? { kind: n.kind, name: KIND_LABEL[n.kind] ?? n.kind, sent: 0, mailed: 0, clicked: 0, ordered: 0 };
    x.sent++; if (mails.has(n.id)) x.mailed++;
    if (n.clicked_at) {
      x.clicked++;
      const until = new Date(Date.parse(n.clicked_at) + GIA_DINH.orderAfterClickDays * DAY).toISOString(), o = orders.find((y) => y.household_id === n.household_id && y.created_at > n.clicked_at! && y.created_at <= until && !counted.has(y.id));
      if (o) { counted.add(o.id); x.ordered++; }
    }
    stat.set(n.kind, x);
  }
  return [...stat.values()].sort((a, b) => b.sent - a.sent);
}
