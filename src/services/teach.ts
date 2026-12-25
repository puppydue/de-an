/** Gom câu nói thật để dạy máy. Chỉ giữ câu mà nông hộ đồng ý, không ghi ai nói. */
import type { Database } from "@/data/db";
import type { User } from "@/data/types";
import { KINDS } from "@/domain/learn";
import type { DraftKind } from "@/domain/voice";
import { fail, newId, requireRole } from "./core";

const MAX = 5000;
export const isKind = (x: unknown): x is DraftKind => KINDS.includes(x as DraftKind);
/** Che dãy số dài như số điện thoại, số tài khoản. Tên người thì máy không nhận ra được, nên form nhắc người nói. */
export const hideNumbers = (t: string) => t.replace(/\d(?:[\s.\-]?\d){7,}/g, "[số]");
export async function teachVoice(db: Database, user: User, i: { text: string; guess: string; kind: string }) {
  requireRole(user, "farmer");
  const text = hideNumbers(i.text.trim()).slice(0, 300);
  if (!text || !isKind(i.guess) || !isKind(i.kind)) fail("Câu này chưa dùng để dạy máy được.");
  const row = { id: newId("CN"), text, guess: i.guess as DraftKind, kind: i.kind as DraftKind, created_at: new Date().toISOString() };
  await db.write(async (w) => { const list = await w.list("voice_samples"); if (list.length < MAX && !list.some((x) => x.text === text)) await w.insert("voice_samples", row); });
}
export async function voiceSamples(db: Database, user: User) { requireRole(user, "coordinator"); return db.system((r) => r.list("voice_samples")); }
export async function clearSamples(db: Database, user: User) { requireRole(user, "coordinator"); await db.write(async (w) => { for (const x of await w.list("voice_samples")) await w.remove("voice_samples", x.id); }); }
