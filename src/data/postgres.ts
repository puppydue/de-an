import { motLan } from "./mot-lan";
import { Pool, types } from "pg";
import type { Database, Reader, Writer } from "./db";
import { migrate } from "./migrate";
import { JSON_COLUMNS, TABLE_NAMES, type TableName, type Tables, type User } from "./types";

/** Đổi kiểu của PostgreSQL sang kiểu dùng trong code. Khóa là mã kiểu (OID). */
export const PARSERS: Record<number, (v: string) => unknown> = {
  1082: (v) => v, // date: giữ nguyên chuỗi YYYY-MM-DD
  1700: Number, // numeric
  20: Number, // bigint
  1184: (v) => new Date(v).toISOString(), // timestamptz
};
for (const [oid, f] of Object.entries(PARSERS)) types.setTypeParser(Number(oid), f as (v: string) => string);

export interface Conn { query(sql: string, params?: unknown[]): Promise<{ rows: never[]; count: number }>; /** Chạy một tệp nhiều lệnh. */ exec(sql: string): Promise<void> }
export interface Driver { tx<R>(fn: (c: Conn) => Promise<R>): Promise<R>; end(): Promise<void> }

const IDENT = /^[a-z_0-9]+$/;
const ident = (s: string) => { if (!IDENT.test(s)) throw new Error("Tên cột không hợp lệ"); return `"${s}"`; };
const HIDDEN_ROUND = "id, name, open_at, lock_at, harvest_on, deliver_on, status, locked_at, null::jsonb as match_input";

/** Luật đọc ghi chung cho mọi loại PostgreSQL. Lần dùng đầu tự tạo bảng còn thiếu. */
export class SqlDatabase implements Database {
  mode = "that" as const;
  private ready: Promise<unknown> | null = null;
  constructor(private driver: Driver) {}
  async now() { return new Date(); }
  async end() { await this.driver.end(); }
  private async tx<R>(before: (c: Conn) => Promise<unknown>, fn: (c: Conn) => Promise<R>): Promise<R> {
    this.ready ??= migrate(this.driver);
    try { await this.ready; } catch (e) { this.ready = null; throw e; }
    return motLan(() => this.driver.tx(async (c) => { await before(c); return fn(c); }));
  }
  read<R>(user: User, fn: (r: Reader) => Promise<R>) {
    if (!user.auth_user_id) throw new Error("Tài khoản chưa được nối");
    // Đóng vai người dùng để luật phân quyền (RLS) của PostgreSQL có hiệu lực.
    return this.tx(
      async (c) => {
        await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: user.auth_user_id, role: "authenticated" })]);
        await c.query("set local role authenticated");
      },
      (c) => fn(reader(c, true)));
  }
  system<R>(fn: (r: Reader) => Promise<R>) { return this.tx((c) => c.query("set transaction isolation level repeatable read, read only"), (c) => fn(reader(c, false))); }
  write<R>(fn: (w: Writer) => Promise<R>) {
    // Khóa chung: các lần ghi xếp hàng, nên hai người đặt cùng lúc không thể cùng lấy một kg.
    return this.tx((c) => c.query("select pg_advisory_xact_lock(20260301)"), (c) => fn(writer(c)));
  }
  /** Nạp lại cả bản sao lưu vào cơ sở dữ liệu còn trống. Tạm tắt luật chặn từng dòng vì đang chép lịch sử đã đúng sẵn. */
  restore(state: Tables extends infer T ? { [K in keyof T]: T[K][] } : never) {
    return this.tx((c) => c.query("select pg_advisory_xact_lock(20260301)"), async (c) => {
      const w = writer(c);
      if ((await w.list("users")).length) throw new Error("Cơ sở dữ liệu đang có dữ liệu. Chỉ nạp lại được vào cơ sở dữ liệu trống.");
      for (const t of TABLE_NAMES) await c.query(`alter table public.${ident(t)} disable trigger user`);
      for (const t of TABLE_NAMES) if (state[t].length) await w.insert(t, state[t]);
      await c.exec("set constraints all immediate");
      for (const t of TABLE_NAMES) await c.query(`alter table public.${ident(t)} enable trigger user`);
    });
  }
}

/** PostgreSQL ở ngoài: Supabase, Neon, máy chủ riêng… nối bằng DATABASE_URL. */
export class PostgresDatabase extends SqlDatabase {
  constructor(connectionString: string) {
    const local = /@(localhost|127\.0\.0\.1|csdl)([:/]|$)|host=\//.test(connectionString);
    // Chứng chỉ riêng (Supabase) khai trong DATABASE_CA; không có thì vẫn kiểm chứng chỉ, không nối kiểu "tin bừa".
    const ca = process.env.DATABASE_CA?.replace(/\\n/g, "\n"), pool = new Pool({ connectionString, max: 5, ssl: local ? undefined : ca ? { ca } : true });
    pool.on("error", (e) => console.error("[CSDL] mất kết nối:", e.message));
    super({
      async tx(fn) {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const r = await fn({ async query(sql, params) { const x = await c.query(sql, params); return { rows: x.rows as never[], count: x.rowCount ?? 0 }; }, async exec(sql) { await c.query(sql); } });
          await c.query("commit");
          return r;
        } catch (e) { await c.query("rollback").catch(() => undefined); throw e; } finally { c.release(); }
      },
      end: () => pool.end(),
    });
  }
}

const BY_ID = new Set<TableName>(["weather_daily", "cooperatives", "crops", "dishes", "farmers", "plots", "households", "users", "dish_ingredients", "preorder_items", "contacts", "settings", "ai_usage", "coop_crops", "coop_banks"]);
function reader(c: Conn, restricted: boolean): Reader {
  return {
    async list(table, where, newest) {
      const params: unknown[] = [];
      const conds = Object.entries(where ?? {}).map(([k, v]) => {
        if (v === null) return `${ident(k)} is null`;
        params.push(v);
        return Array.isArray(v) ? `${ident(k)} = any($${params.length})` : `${ident(k)} = $${params.length}`;
      });
      const cols = restricted && table === "sale_rounds" ? HIDDEN_ROUND : "*";
      const order = BY_ID.has(table) ? ["id"] : table === "sale_rounds" ? ["open_at", "id"] : table === "audit_logs" ? ["at", "id"] : ["created_at", "id"];
      const tail = newest ? `order by ${order.map((o) => o + " desc").join(", ")} limit ${Math.floor(newest)}` : `order by ${order.join(", ")}`;
      const { rows } = await c.query(`select ${cols} from public.${ident(table)} ${conds.length ? "where " + conds.join(" and ") : ""} ${tail}`, params);
      return newest ? rows.reverse() : rows;
    },
    async get(table, id) { return (await this.list(table, { id } as never))[0] ?? null; },
  };
}
const pack = (table: TableName, col: string, v: unknown) => (JSON_COLUMNS.has(`${table}.${col}`) && v !== null ? JSON.stringify(v) : v);

function writer(c: Conn): Writer {
  return {
    ...reader(c, false),
    async insert(table, rows) {
      const list = Array.isArray(rows) ? rows : [rows];
      for (let i = 0; i < list.length; i += 200) {
        const part = list.slice(i, i + 200);
        const cols = Object.keys(part[0]);
        const params: unknown[] = [];
        const values = part.map((r) => `(${cols.map((k) => { params.push(pack(table, k, (r as unknown as Record<string, unknown>)[k])); return `$${params.length}`; }).join(",")})`);
        await c.query(`insert into public.${ident(table)} (${cols.map(ident).join(",")}) values ${values.join(",")}`, params);
      }
    },
    async update(table, id, patch) {
      const cols = Object.entries(patch).filter(([, v]) => v !== undefined);
      if (!cols.length) return;
      const r = await c.query(`update public.${ident(table)} set ${cols.map(([k], i) => `${ident(k)} = $${i + 2}`).join(", ")} where id = $1`, [id, ...cols.map(([k, v]) => pack(table, k, v))]);
      if (r.count !== 1) throw new Error(`Không thấy ${table} ${id}`);
    },
    async remove(table, id) { await c.query(`delete from public.${ident(table)} where id = $1`, [id]); },
  };
}
