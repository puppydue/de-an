/** Sao lưu toàn bộ bảng ra một tệp nén, và nạp lại từ tệp đó. Tệp có số điện thoại khách: giữ kín. */
import fs from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { GIA_DINH } from "@/config/gia-dinh";
import type { Database } from "@/data/db";
import type { State } from "@/data/demo";
import { TABLE_NAMES } from "@/data/types";
import { NO_AUTO } from "@/domain/auto";

export async function dump(db: Database): Promise<Buffer> {
  const at = (await db.now()).toISOString();
  const tables = await db.system(async (r) => { const out: Record<string, unknown[]> = {}; for (const t of TABLE_NAMES) out[t] = t === "sessions" ? [] : await r.list(t); return out; });
  return gzipSync(JSON.stringify({ ung_dung: "rau-ni", ban: 1, luc: at, tables }));
}
export async function saveBackup(db: Database, dir: string): Promise<string> {
  const folder = path.join(dir, "sao-luu"), name = `rau-ni-${(await db.now()).toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-")}.json.gz`;
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(folder, `${name}.tam`), await dump(db), { mode: 0o600 });
  fs.renameSync(path.join(folder, `${name}.tam`), path.join(folder, name));
  for (const old of fs.readdirSync(folder).filter((f) => /^(?:rau-ni|cho-luong)-.*\.json\.gz$/.test(f)).sort().slice(0, -GIA_DINH.backupsKept)) fs.unlinkSync(path.join(folder, old));
  return name;
}
export function readBackup(file: string): State {
  const x = JSON.parse(gunzipSync(fs.readFileSync(file)).toString("utf8")) as { ung_dung?: string; ban?: number; tables: Partial<State> };
  if (!["rau-ni", "cho-luong"].includes(x.ung_dung ?? "") || x.ban !== 1) throw new Error("Tệp này không phải bản sao lưu của Rau Ni.");
  const s = Object.fromEntries(TABLE_NAMES.map((t) => [t, x.tables[t] ?? []])) as unknown as State;
  // Bản sao lưu từ trước khi có các cột này.
  s.cooperatives = s.cooperatives.map((c) => ({ ...c, photo_id: c.photo_id ?? null, auto: c.auto ?? { ...NO_AUTO } }));
  s.households = s.households.map((h) => ({ ...h, favorites: h.favorites ?? [], addresses: h.addresses ?? [], gate_photo: h.gate_photo ?? null, refund_bank: h.refund_bank ?? null }));
  s.complaints = s.complaints.map((c) => ({ ...c, item_id: c.item_id ?? null, asked: c.asked ?? 0, stage: c.stage ?? "market", cooperative_id: c.cooperative_id ?? null, reply_by: c.reply_by ?? null, charged_to: c.charged_to ?? null, decided_by: c.decided_by ?? null, appealed: c.appealed ?? false }));
  s.couriers = s.couriers.map((c) => ({ ...c, cooperative_id: c.cooperative_id ?? null, pending: c.pending ?? false }));
  s.shipments = s.shipments.map((x) => ({ ...x, assigned_at: x.assigned_at ?? null, next_at: x.next_at ?? null, passed: x.passed ?? [] }));
  s.coop_applications = s.coop_applications.map((a) => ({ ...a, photos: a.photos ?? [] }));
  s.reviews = s.reviews.map((r) => ({ ...r, photo_id: r.photo_id ?? null }));
  return s;
}
