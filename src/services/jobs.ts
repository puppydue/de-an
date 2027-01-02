/** Việc chạy tự động, mỗi việc gọi được qua /api/tu-dong/<tên>. Chạy lại nhiều lần không sinh trùng. */
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database } from "@/data/db";
import { addDays, thuNgay, vnDate } from "@/domain/dates";
import { notify, SYSTEM } from "./core";
import { runAuto } from "./auto";
import { shipJob } from "./delivery";
import { refreshNews } from "./bulletin";
import { mailJob } from "./email";
import { forecastAll } from "./farm";
import { capOf, careFlows, clearStaleDrafts, inviteAuto } from "./marketing";
import { proposeSowing } from "./planning";
import { pushPending } from "./notices";
import { prepareRescue } from "./rescue";
import { insertRound, lockAndMatch } from "./rounds";
import { getSettings, harvestDays } from "./settings";
import { claimJob } from "./complaints";
import { sepayJob } from "./sepay";
import { moneyJob } from "./transfers";
import { ruleSuggestions } from "./suggest";
import { loadSupply } from "./supply";
import { weeklySummary } from "./summary";
import { fetchWeather, type DayTemp } from "./weather";

export const JOBS = {
  /** Mỗi sáng: ghi thời tiết (nếu gửi kèm), dự báo lại, soạn tin cứu rau. */
  "du-bao": async (db: Database, body: unknown) => {
    const now = await db.now(), b = (body ?? {}) as Record<string, unknown>;
    let weather: DayTemp[] = [], weatherError = "";
    if ("tmin" in b && "tmax" in b) weather = [{ date: typeof b.date === "string" ? b.date : vnDate(now), tmin: Number(b.tmin), tmax: Number(b.tmax), source: String(b.source ?? "n8n").slice(0, 60) }];
    // Bản thật tự lấy nhiệt độ. Lấy không được thì vẫn dự báo bằng số đã có.
    else if (db.mode === "that") try { weather = await fetchWeather(db); } catch (e) { weatherError = (e as Error).message; }
    return db.write(async (w) => ({ ...(await forecastAll(w, now, weather)), rescue: await prepareRescue(w, now), weatherDays: weather.length, ...(weatherError ? { weatherError } : {}) }));
  },
  /** Nhắc chuyển tiền trước giờ khóa, nhắc ngày giao, gửi gợi ý món cho nhà đồng ý nhận tin. */
  "nhac-khach": async (db: Database) => {
    const now = await db.now(), t = now.toISOString(), soon = new Date(now.getTime() + 24 * 3600_000).toISOString(), today = vnDate(now);
    return db.write(async (w) => {
      let pay = 0, delivery = 0, dishes = 0;
      const rounds = await w.list("sale_rounds"), orders = await w.list("preorders");
      for (const r of rounds.filter((x) => x.status === "open" && x.lock_at > t && x.lock_at <= soon)) for (const o of orders.filter((x) => x.round_id === r.id && x.status === "placed"))
        if (await notify(w, now, { household_id: o.household_id, kind: "remind_pay", ref: o.id, title: "Sắp tới giờ khóa đơn", body: `${r.name} sẽ khóa trong 24 giờ tới. Đơn chưa được xác nhận tiền sẽ tự hủy.`, link: `/cho/don/${o.id}` })) pay++;
      for (const r of rounds.filter((x) => x.status === "matched" && x.deliver_on >= today && x.deliver_on <= addDays(today, 1))) for (const o of orders.filter((x) => x.round_id === r.id && ["matched", "harvesting", "delivering"].includes(x.status)))
        if (await notify(w, now, { household_id: o.household_id, kind: "remind_delivery", ref: o.id, title: `Rau giao ${thuNgay(r.deliver_on)}`, body: "Nhà mình nhớ có người nhận rau nhé.", link: `/cho/don/${o.id}` })) delivery++;
      const s = await loadSupply(w), next = s.openRounds.find((r) => r.open_at <= t && r.lock_at > t), settings = await getSettings(w);
      if (next && settings.marketing.flows.dishes !== "off") {
        const left = Object.fromEntries(s.pools.filter((p) => p.roundId === next.id).map((p) => [p.cropId, p.leftKg])), cap = await capOf(w, now, settings);
        for (const h of await w.list("households", { accepts_messages: true })) {
          if (orders.some((o) => o.household_id === h.id && o.round_id === next.id && o.status !== "cancelled")) continue;
          const names = await ruleSuggestions(w, today, h, left);
          if (names.length && await inviteAuto(w, now, settings, cap, "dishes", { household_id: h.id, ref: next.id, title: `Món cho tuần này: ${names[0]}`, body: `Rau hái ${thuNgay(next.harvest_on)} nấu được: ${names.join(", ")}.`, link: "/cho/mon", why: h.tastes.length ? `Nhà mình khai thích ${h.tastes.join(", ")}` : "Nhà mình đồng ý nhận gợi ý món và chưa đặt đợt này" })) dishes++;
        }
      }
      return { pay, delivery, dishes };
    });
  },
  /** Khóa và khớp mọi đợt đã tới giờ. Mỗi đợt một giao dịch riêng. */
  "khoa-don": async (db: Database) => {
    const now = await db.now(), due = (await db.system((r) => r.list("sale_rounds", { status: "open" }))).filter((r) => r.lock_at <= now.toISOString()).sort((a, b) => a.lock_at.localeCompare(b.lock_at)), done = [];
    for (const r of due) done.push(await db.write(async (w) => ((await w.get("sale_rounds", r.id))!.status === "open" ? { round: r.id, ...(await lockAndMatch(w, now, SYSTEM, r.id)) } : { round: r.id, skipped: true })));
    return { rounds: done };
  },
  /** Cuối tuần: tính kế hoạch gieo cho từng HTX, trạng thái "đề xuất". */
  "ke-hoach-gieo": async (db: Database) => {
    const now = await db.now(), coops = await db.system((r) => r.list("cooperatives", { active: true })), out = [];
    for (const c of coops) out.push(await db.write(async (w) => {
      const r = await proposeSowing(w, now, SYSTEM, c.id);
      await notify(w, now, { cooperative_id: c.id, kind: "sowing", ref: r.runId, title: "Có đề xuất gieo mới", body: `${r.proposed} luống chờ bạn xem và duyệt.`, link: "/htx/gieo" });
      return { cooperative: c.id, proposed: r.proposed };
    }));
    return { cooperatives: out };
  },
  /** Tự mở đợt của tuần tới nếu điều phối đã bật trong Cài đặt. */
  "mo-dot": async (db: Database) => {
    const now = await db.now(), today = vnDate(now);
    return db.write(async (w) => {
      const a = (await getSettings(w)).autoRound;
      if (!a.on) return { opened: [] as string[] };
      const day = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay(), rounds = await w.list("sale_rounds"), opened: string[] = [], days = harvestDays(a);
      for (let n = 2; n <= a.openDaysBefore; n++) {
        const harvestOn = addDays(today, n);
        if (!days.includes(day(harvestOn)) || rounds.some((r) => r.harvest_on === harvestOn)) continue;
        const r = await insertRound(w, now, SYSTEM, { harvestOn, deliverOn: addDays(harvestOn, a.deliverAfterDays), lockOn: addDays(harvestOn, -1), lockHour: a.lockHour });
        opened.push(r.id);
      }
      return { opened };
    });
  },
  /** Đẩy thông báo mới ra điện thoại của người đã bật. */
  "gui-thong-bao": async (db: Database) => pushPending(db),
  /** Chép thông báo sang email cho nhà đã xác nhận email, rồi gửi các thư đang chờ. */
  "gui-email": async (db: Database) => mailJob(db),
  /** Mỗi ngày: chào nhà mới, hỏi thăm nhà lâu chưa đặt, mời gói tuần, hỏi thăm sau khi nhận rau. */
  "cham-soc": async (db: Database) => { const now = await db.now(); return db.write((w) => careFlows(w, now)); },
  /** Mở phiếu, chốt phiếu, bắt đầu giao thay người, đúng phần đã bật. */
  "lam-thay": async (db: Database) => runAuto(db),
  /** Lấy tin báo cho bản tin nhà nông. */
  "tin-tuc": async (db: Database) => refreshNews(db, true),
  /** Đầu tuần: gửi mỗi HTX và điều phối bản tóm tắt tuần vừa qua. */
  "tong-ket-tuan": async (db: Database) => weeklySummary(db),
  /** Hỏi SePay có tiền vào không. */
  "doc-tien": async (db: Database) => sepayJob(db),
  /** Lập chuyến cho đơn đang giao, chia người giao, gọi tài xế Ahamove nếu đã nối. */
  "giao-hang": async (db: Database) => shipJob(db),
  /** Lập lệnh trả HTX và hoàn khách, gửi qua payOS, hỏi lại kết quả. */
  "chuyen-tien": async (db: Database) => moneyJob(db),
  /** Khiếu nại HTX không trả lời kịp thì hoàn cho khách. */
  "khieu-nai": async (db: Database) => ({ closed: await claimJob(db) }),
  /** Dọn phiên hết hạn, bản nháp cũ, thư và nhật ký AI để quá 90 ngày. */
  "don-dep": async (db: Database) => {
    const now = await db.now(), t = now.toISOString(), old90 = new Date(now.getTime() - 90 * 86400000).toISOString();
    return db.write(async (w) => {
      const old = (await w.list("sessions")).filter((s) => s.expires_at < t);
      for (const s of old) await w.remove("sessions", s.id);
      for (const table of ["emails", "ai_calls"] as const) for (const x of await w.list(table)) if (x.created_at < old90) await w.remove(table, x.id);
      const tooOld = new Date(now.getTime() - GIA_DINH.newsDays * 86400000).toISOString();
      for (const n of await w.list("news_items")) if (n.published_at < tooOld) await w.remove("news_items", n.id);
      return { sessions: old.length, drafts: await clearStaleDrafts(w, now) };
    });
  },
};
/** Bản xem thử không có n8n: mỗi lần tua một ngày thì chạy luôn các việc của ngày đó. */
export async function runDaily(db: Database) {
  for (const job of ["khoa-don", "lam-thay", "giao-hang", "khieu-nai", "chuyen-tien", "du-bao", "nhac-khach", "cham-soc", "don-dep", "gui-email"] as const) await JOBS[job](db, null);
  const day = new Date(`${vnDate(await db.now())}T00:00:00Z`).getUTCDay();
  if (day === 0) await JOBS["ke-hoach-gieo"](db);
  if (day === 1) await JOBS["tong-ket-tuan"](db);
}
export type JobName = keyof typeof JOBS;
export const isJob = (s: string): s is JobName => Object.hasOwn(JOBS, s);
