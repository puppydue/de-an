import "server-only";
import path from "node:path";
import type { Database } from "./db";
import { DemoDatabase } from "./demo";
import { themChuyenGiao } from "./demo-giao";
import { dataDir, openReal } from "./open";

const g = globalThis as unknown as { choLuongDb?: Database };
/** demo: dữ liệu giả trong một tệp, để xem thử. that: dữ liệu thật (xem open.ts). */
export function getDb(): Database {
  g.choLuongDb ??= process.env.DATA_MODE === "that" ? openReal() : new DemoDatabase(path.join(dataDir(), "demo.json"), undefined, themChuyenGiao);
  return g.choLuongDb;
}
export function demoDb(): DemoDatabase | null { const d = getDb(); return d.mode === "demo" ? (d as DemoDatabase) : null; }
export { dataDir };
export type { Database, Reader, Writer } from "./db";
