import "server-only";
import path from "node:path";
import { DemoDatabase } from "./demo";
import { PostgresDatabase } from "./postgres";
import type { Database } from "./db";

const g = globalThis as unknown as { choLuongDb?: Database };

export function getDb(): Database {
  if (!g.choLuongDb) {
    if (process.env.DATA_MODE === "supabase") {
      if (!process.env.DATABASE_URL) throw new Error("Thiếu DATABASE_URL trong .env.local");
      g.choLuongDb = new PostgresDatabase(process.env.DATABASE_URL);
    } else g.choLuongDb = new DemoDatabase(path.join(process.cwd(), ".data", "demo.json"));
  }
  return g.choLuongDb;
}
export function demoDb(): DemoDatabase | null { const d = getDb(); return d instanceof DemoDatabase ? d : null; }
export type { Database, Reader, Writer } from "./db";
