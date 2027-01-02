import { motLan } from "./mot-lan";
import fs from "node:fs";
import path from "node:path";
import { buildSeed } from "./seed";
import { canSee } from "./policy";
import type { Database, Reader, Writer } from "./db";
import { SERVER_ONLY, TABLE_NAMES, type TableName, type Tables, type User } from "./types";

export type State = { [T in TableName]: Tables[T][] };
interface Saved { version: number; clockOffsetDays: number; tables: State }
const VERSION = 5;

/** Bản demo: giữ dữ liệu trong bộ nhớ, chép ra tệp để tắt máy mở lại vẫn còn. */
export class DemoDatabase implements Database {
  mode = "demo" as const;
  private saved: Saved;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private file: string | null, private clock: () => Date = () => new Date(), private them: (s: State, now: Date) => State = (s) => s) {
    this.saved = this.load() ?? { version: VERSION, clockOffsetDays: 0, tables: this.them(buildSeed(this.clock()), this.clock()) };
  }
  private load(): Saved | null {
    if (!this.file || !fs.existsSync(this.file)) return null;
    try {
      const s = JSON.parse(fs.readFileSync(this.file, "utf8")) as Saved;
      return s.version === VERSION ? s : null;
    } catch { return null; }
  }
  private persist() {
    if (!this.file) return;
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file + ".tmp", JSON.stringify(this.saved));
      fs.renameSync(this.file + ".tmp", this.file);
    } catch { /* ổ đĩa chỉ đọc (ví dụ trên Vercel): chỉ giữ trong bộ nhớ */ }
  }
  async now() { return new Date(this.clock().getTime() + this.saved.clockOffsetDays * 86400000); }

  async read<R>(user: User, fn: (r: Reader) => Promise<R>) {
    const t = this.saved.tables;
    const owner = new Map(t.preorders.map((p) => [p.id, p.household_id]));
    const r = reader(t, (table, row) => canSee(user, table, row, (id) => owner.get(id)), true), shut = (table: TableName) => { if (SERVER_ONLY.has(table)) throw new Error(`Không có quyền đọc bảng ${table}`); };
    // Bản thật từ chối hẳn các bảng này, nên bản xem thử cũng báo lỗi, để trang đọc nhầm lộ ra ngay.
    return motLan(() => fn({ get: async (table, id) => { shut(table); return r.get(table, id); }, list: async (table, ...rest) => { shut(table); return r.list(table, ...rest); } }));
  }
  async system<R>(fn: (r: Reader) => Promise<R>) { return motLan(() => fn(reader(this.saved.tables, () => true))); }
  write<R>(fn: (w: Writer) => Promise<R>): Promise<R> {
    const run = async () => {
      const draft = structuredClone(this.saved.tables);
      const result = await fn(writer(draft));
      this.saved.tables = draft; // chỉ thay khi mọi bước đã xong
      this.persist();
      return result;
    };
    return motLan(() => { const p = this.queue.then(run, run); this.queue = p.catch(() => undefined); return p; });
  }
  /** Chỉ dùng khi xem thử: tua ngày, đặt lại dữ liệu mẫu. */
  async shiftClock(days: number) { this.saved.clockOffsetDays += days; this.persist(); }
  async reset() { this.saved = { version: VERSION, clockOffsetDays: 0, tables: this.them(buildSeed(this.clock()), this.clock()) }; this.persist(); }
  get offsetDays() { return this.saved.clockOffsetDays; }
}

function reader(t: State, allow: <T extends TableName>(table: T, row: Tables[T]) => boolean, hideSnapshot = false): Reader {
  return {
    async list(table, where, newest) {
      const conds = Object.entries(where ?? {});
      const rows = (t[table] as Tables[typeof table][]).filter((row) =>
        conds.every(([k, v]) => { const x = (row as unknown as Record<string, unknown>)[k]; return Array.isArray(v) ? v.includes(x) : x === v; }) && allow(table, row));
      return structuredClone(newest ? rows.slice(-newest) : rows).map((r) => (hideSnapshot && table === "sale_rounds" ? { ...r, match_input: null } : r));
    },
    async get(table, id) { return (await this.list(table, { id } as never))[0] ?? null; },
  };
}
function writer(t: State): Writer {
  return {
    ...reader(t, () => true),
    async insert(table, rows) {
      for (const r of Array.isArray(rows) ? rows : [rows]) {
        if (t[table].some((x) => x.id === r.id)) throw new Error(`Trùng mã ${table} ${r.id}`);
        (t[table] as unknown[]).push(structuredClone(r));
      }
    },
    async update(table, id, patch) {
      const row = t[table].find((x) => x.id === id);
      if (!row) throw new Error(`Không thấy ${table} ${id}`);
      Object.assign(row, structuredClone(patch));
    },
    async remove(table, id) { (t as Record<string, { id: string }[]>)[table] = t[table].filter((x) => x.id !== id); },
  };
}
export const emptyState = () => Object.fromEntries(TABLE_NAMES.map((n) => [n, []])) as unknown as State;
