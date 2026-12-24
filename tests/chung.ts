import { afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";
import type { Database } from "@/data/db";
import { DemoDatabase, type State } from "@/data/demo";
import { PostgresDatabase } from "@/data/postgres";
import { buildSeed } from "@/data/seed";
import { TABLE_NAMES, type User } from "@/data/types";

/** Bản nào cũng có đồng hồ chỉnh được để thử "ngày hái", "giờ khóa". */
export interface Bench { db: Database; setDays(n: number): void; user(id: string): User; seed: State }
export const START = new Date("2026-03-04T02:00:00Z"); // 9 giờ sáng 04/03/2026 giờ Việt Nam
const uuid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;

export async function demoBench(): Promise<Bench> {
  let days = 0;
  const seed = buildSeed(START);
  return { db: new DemoDatabase(null, () => new Date(START.getTime() + days * 86400000)), setDays: (n) => { days = n; }, seed, user: (id) => seed.users.find((u) => u.id === id)! };
}
let count = 0;
export async function pgBench(url: string): Promise<Bench> {
  const name = `cl_${process.pid}_${count++}`, admin = new Client({ connectionString: url });
  await admin.connect(); await admin.query(`create database ${name}`); await admin.end();
  const u = new URL(url); u.pathname = `/${name}`;
  const c = new Client({ connectionString: u.toString() });
  await c.connect();
  // Giả lập phần Supabase có sẵn: hai vai trò và hàm auth.uid().
  await c.query(`do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
    create schema auth; grant usage on schema auth to authenticated; create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub','')::uuid $$;`);
  const dir = path.join(import.meta.dirname, "../supabase/migrations");
  for (const f of fs.readdirSync(dir).sort()) await c.query(fs.readFileSync(path.join(dir, f), "utf8"));
  await c.end();
  const seed = buildSeed(START);
  seed.users = seed.users.map((x, i) => ({ ...x, auth_user_id: uuid(i + 1) }));
  let days = 0;
  const db = new PostgresDatabase(u.toString());
  db.now = async () => new Date(START.getTime() + days * 86400000);
  await db.write(async (w) => { for (const t of TABLE_NAMES) if (seed[t].length) await w.insert(t, seed[t]); });
  afterAll(async () => { await db.end(); const a = new Client({ connectionString: url }); await a.connect(); await a.query(`drop database ${name}`); await a.end(); });
  return { db, setDays: (n) => { days = n; }, seed, user: (id) => seed.users.find((x) => x.id === id)! };
}
export const BENCHES: [string, () => Promise<Bench>][] = [["demo", demoBench], ...(process.env.TEST_DATABASE_URL ? [["postgres", () => pgBench(process.env.TEST_DATABASE_URL!)] as [string, () => Promise<Bench>]] : [])];
