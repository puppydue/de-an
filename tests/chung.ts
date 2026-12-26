import { afterAll } from "vitest";
import { Client } from "pg";
import type { Database } from "@/data/db";
import { DemoDatabase, type State } from "@/data/demo";
import { EmbeddedDatabase } from "@/data/embedded";
import { PostgresDatabase, type SqlDatabase } from "@/data/postgres";
import { buildSeed } from "@/data/seed";
import { TABLE_NAMES, type User } from "@/data/types";

/** Bản nào cũng có đồng hồ chỉnh được để thử "ngày hái", "giờ khóa". */
export interface Bench { db: Database; setDays(n: number): void; user(id: string): User; seed: State }
export const START = new Date("2026-03-04T02:00:00Z"); // 9 giờ sáng 04/03/2026 giờ Việt Nam
const uuid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;

/** Các bài về tiền và kg tính không phí giao. Bài giao-hang.test.ts tự bật phí. */
const noFee = (db: Database) => db.write((w) => w.remove("settings", "chung"));
export async function demoBench(): Promise<Bench> {
  let days = 0;
  const seed = buildSeed(START), db = new DemoDatabase(null, () => new Date(START.getTime() + days * 86400000));
  await noFee(db);
  return { db, setDays: (n) => { days = n; }, seed, user: (id) => seed.users.find((u) => u.id === id)! };
}
/** Nạp dữ liệu mẫu vào một cơ sở dữ liệu thật và gắn đồng hồ chỉnh được. */
async function fill(db: SqlDatabase): Promise<Bench> {
  const seed = buildSeed(START);
  seed.users = seed.users.map((x, i) => ({ ...x, auth_user_id: uuid(i + 1) }));
  let days = 0;
  db.now = async () => new Date(START.getTime() + days * 86400000);
  await db.write(async (w) => { for (const t of TABLE_NAMES) if (seed[t].length) await w.insert(t, seed[t]); });
  await noFee(db);
  return { db, setDays: (n) => { days = n; }, seed, user: (id) => seed.users.find((x) => x.id === id)! };
}
/** PostgreSQL chạy sẵn trong ứng dụng: đúng thứ bản thật dùng khi không khai DATABASE_URL. */
export async function embeddedBench(): Promise<Bench> { const db = new EmbeddedDatabase(null); closing.push(() => db.end()); return fill(db); }
const closing: (() => Promise<void>)[] = [];
afterAll(async () => { for (const f of closing.splice(0)) await f(); });
let count = 0;
export async function pgBench(url: string): Promise<Bench> {
  const name = `cl_${process.pid}_${count++}`, admin = new Client({ connectionString: url });
  await admin.connect(); await admin.query(`create database ${name}`); await admin.end();
  const u = new URL(url); u.pathname = `/${name}`;
  const db = new PostgresDatabase(u.toString());
  closing.push(async () => { await db.end(); const a = new Client({ connectionString: url }); await a.connect(); await a.query(`drop database ${name}`); await a.end(); });
  return fill(db);
}
type Entry = [string, () => Promise<Bench>];
const url = process.env.TEST_DATABASE_URL;
/** Có TEST_DATABASE_URL thì chỉ chạy trên PostgreSQL ở ngoài, phần còn lại do lệnh "npm test" lo. */
export const REAL: Entry[] = url ? [["PostgreSQL ở ngoài", () => pgBench(url)]] : [["PostgreSQL trong ứng dụng", embeddedBench]];
export const BENCHES: Entry[] = url ? REAL : [["demo", demoBench], ...REAL];
