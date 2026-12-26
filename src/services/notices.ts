/** Hộp thông báo của từng người và thông báo đẩy ra màn hình điện thoại. */
import { createHash } from "node:crypto";
import { generateVAPIDKeys, sendNotification } from "web-push";
import type { Database, Reader } from "@/data/db";
import type { Notice, User } from "@/data/types";
import { hookOut } from "./connections";
import { fail } from "./core";
import { getSecrets, saveSecrets } from "./settings";

export async function ownNotices(r: Reader, u: User, unread = false): Promise<Notice[]> {
  const who = u.role === "coordinator" ? { for_role: "coordinator" as const } : u.role === "manager" ? { cooperative_id: u.cooperative_id } : u.role === "farmer" ? { farmer_id: u.farmer_id } : { household_id: u.household_id };
  return r.list("notices", { ...who, status: "sent", ...(unread ? { read_at: null } : {}) }, 60);
}
export async function markRead(db: Database, user: User) {
  const list = await db.read(user, (r) => ownNotices(r, user, true)), t = (await db.now()).toISOString();
  if (list.length) await db.write(async (w) => { for (const n of list) await w.update("notices", n.id, { read_at: t }); });
}

// ----- Đẩy ra điện thoại -----
export async function pushKeys(db: Database) {
  const s = await getSecrets(db);
  if (s.vapid) return s.vapid;
  return (await saveSecrets(db, (now) => (now.vapid ? {} : { vapid: generateVAPIDKeys() }))).vapid!;
}
/** Chỉ gửi tới máy chủ thông báo của các trình duyệt, để không ai mượn web gọi vào địa chỉ khác. */
const HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /\.push\.apple\.com$/];
export async function subscribe(db: Database, user: User, i: { endpoint: string; p256dh: string; auth: string }) {
  let host = "";
  try { const u = new URL(i.endpoint); host = u.protocol === "https:" && !u.port ? u.hostname : ""; } catch { /* địa chỉ hỏng */ }
  if (!HOSTS.some((h) => h.test(host)) || i.endpoint.length > 1000 || !/^[\w-]{80,100}=*$/.test(i.p256dh) || !/^[\w-]{20,30}=*$/.test(i.auth)) fail("Trình duyệt này chưa hỗ trợ nhận thông báo.");
  const id = createHash("sha256").update(i.endpoint).digest("hex").slice(0, 40), created_at = (await db.now()).toISOString();
  await db.write(async (w) => { await w.remove("push_subscriptions", id); await w.insert("push_subscriptions", { id, user_id: user.id, endpoint: i.endpoint, p256dh: i.p256dh, auth: i.auth, created_at }); });
}
export async function unsubscribe(db: Database, user: User, endpoint: string) {
  const id = createHash("sha256").update(endpoint).digest("hex").slice(0, 40);
  await db.write(async (w) => { if ((await w.get("push_subscriptions", id))?.user_id === user.id) await w.remove("push_subscriptions", id); });
}
export type Send = (sub: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: string) => Promise<unknown>;
/** Gửi các tin chưa đẩy. Tin cũ hơn một ngày thì bỏ qua, khỏi làm phiền. */
export async function pushPending(db: Database, send?: Send): Promise<{ notices: number; sent: number }> {
  const now = await db.now(), old = new Date(now.getTime() - 86400000).toISOString();
  const x = await db.system(async (r) => ({ list: await r.list("notices", { pushed_at: null, status: "sent" }, 300), subs: await r.list("push_subscriptions"), users: await r.list("users", { active: true }) }));
  if (!x.list.length) return { notices: 0, sent: 0 };
  await db.write(async (w) => { for (const n of x.list) await w.update("notices", n.id, { pushed_at: now.toISOString() }); });
  await hookOut(db, x.list.filter((n) => n.created_at > old));
  if (!x.subs.length) return { notices: x.list.length, sent: 0 };
  if (!send) {
    const keys = await pushKeys(db), site = process.env.DIA_CHI_WEB ?? "";
    const vapidDetails = { subject: site.startsWith("https://") ? site : "mailto:lien-he@example.com", ...keys };
    send = (sub, payload) => sendNotification(sub, payload, { vapidDetails, TTL: 43200, timeout: 10000 });
  }
  const mine = (n: Notice, u: User) => (n.household_id && u.household_id === n.household_id) || (n.farmer_id && u.farmer_id === n.farmer_id) || (n.cooperative_id && u.role === "manager" && u.cooperative_id === n.cooperative_id) || (n.for_role && u.role === n.for_role);
  let sent = 0;
  for (const n of x.list.filter((y) => y.created_at > old)) {
    const to = new Set(x.users.filter((u) => mine(n, u)).map((u) => u.id));
    for (const s of x.subs.filter((y) => to.has(y.user_id))) try { await send({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: n.title, body: n.body, link: n.marketing ? `/thong-bao/${n.id}` : n.link ?? "/thong-bao", tag: n.id })); sent++; }
    catch (e) { const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await db.write((w) => w.remove("push_subscriptions", s.id)); else console.warn("[THÔNG BÁO] không gửi được:", code ?? (e as Error).message); }
  }
  return { notices: x.list.length, sent };
}
