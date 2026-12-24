import type { Reader } from "@/data/db";
import type { CropBatch, OrderStatus, Preorder, PreorderItem, SaleRound } from "@/data/types";
import { grams, kgOf } from "@/domain/dates";
import { matchOrders, type MatchBasket, type MatchBatch, type MatchResult } from "@/domain/matching";
import { fitsDate, roundForBatch, sellableKg, type SupplyBatch } from "@/domain/sellable";
import { nameMaps } from "./core";

export interface BatchSupply { batch: CropBatch; openKg: number; allocatedKg: number; committedKg: number; leftKg: number; round: SaleRound | null }
export interface Pool { roundId: string; cropId: string; capacityKg: number; reservedKg: number; leftKg: number }
export interface Supply { batches: BatchSupply[]; openRounds: SaleRound[]; pool: (roundId: string, cropId: string) => Pool; pools: Pool[]; openOrders: Preorder[]; openItems: PreorderItem[] }

/** Đơn đang giữ chỗ nhưng chưa khớp HTX. */
export const HOLDING: OrderStatus[] = ["placed", "paid", "locked"];
export const asSupply = (b: CropBatch): SupplyBatch => ({ id: b.id, cropId: b.crop_id, harvestFrom: b.harvest_from, harvestTo: b.harvest_to, quarantineUntil: b.quarantine_until, growing: b.status === "growing" });

/**
 * Tính số kg còn bán của từng lứa và của từng đợt.
 * Trước khi khóa, đơn giữ chỗ trong "bể chung" của đợt (gộp mọi HTX). Khóa rồi mới chia về từng lứa.
 */
export async function loadSupply(r: Reader): Promise<Supply> {
  const coops = new Map((await r.list("cooperatives")).map((c) => [c.id, c]));
  const growing = await r.list("crop_batches", { status: "growing" });
  const ids = growing.map((b) => b.id);
  const commits = await r.list("commitments", { status: "active", batch_id: ids });
  const allocs = await r.list("allocations", { status: "active", batch_id: ids });
  const openRounds = (await r.list("sale_rounds", { status: "open" })).sort((a, b) => a.harvest_on.localeCompare(b.harvest_on) || a.id.localeCompare(b.id));
  const sum = (rows: { batch_id: string | null; kg: number }[], id: string) => kgOf(rows.filter((x) => x.batch_id === id).reduce((s, x) => s + grams(x.kg), 0));

  const batches = growing.map((batch): BatchSupply => {
    const reserve = coops.get(batch.cooperative_id)!.reserve_rate, committedKg = sum(commits, batch.id), allocatedKg = sum(allocs, batch.id);
    const slot = roundForBatch(asSupply(batch), openRounds.map((x) => ({ id: x.id, harvestOn: x.harvest_on })));
    return { batch, committedKg, allocatedKg, openKg: sellableKg(batch.expected_kg, reserve, committedKg, 0), leftKg: sellableKg(batch.expected_kg, reserve, committedKg, allocatedKg), round: openRounds.find((x) => x.id === slot?.id) ?? null };
  });
  const openOrders = await r.list("preorders", { round_id: openRounds.map((x) => x.id), status: HOLDING });
  const openItems = (await r.list("preorder_items", { preorder_id: openOrders.map((o) => o.id) })).filter((i) => i.kg > 0);
  const roundOf = new Map(openOrders.map((o) => [o.id, o.round_id]));
  const pool = (roundId: string, cropId: string): Pool => {
    const cap = batches.filter((b) => b.round?.id === roundId && b.batch.crop_id === cropId).reduce((s, b) => s + grams(b.leftKg), 0);
    const held = openItems.filter((i) => i.crop_id === cropId && roundOf.get(i.preorder_id) === roundId).reduce((s, i) => s + grams(i.kg), 0);
    return { roundId, cropId, capacityKg: kgOf(cap), reservedKg: kgOf(held), leftKg: kgOf(Math.max(0, cap - held)) };
  };
  const crops = [...new Set([...batches.map((b) => b.batch.crop_id), ...openItems.map((i) => i.crop_id)])];
  return { batches, openRounds, pool, pools: openRounds.flatMap((x) => crops.map((c) => pool(x.id, c))), openOrders, openItems };
}

export const matchBatchesOf = (s: Supply, roundId: string): MatchBatch[] => s.batches.filter((b) => b.round?.id === roundId && b.leftKg > 0).map((b) => ({ id: b.batch.id, cooperativeId: b.batch.cooperative_id, cropId: b.batch.crop_id, sellableKg: b.leftKg, harvestTo: b.batch.harvest_to }));
export function basketsOf(orders: Preorder[], items: PreorderItem[]): MatchBasket[] {
  return [...orders].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
    .map((o) => ({ id: o.id, items: items.filter((i) => i.preorder_id === o.id && i.kg > 0).map((i) => ({ itemId: i.id, cropId: i.crop_id, kg: i.kg })) })).filter((b) => b.items.length);
}
/** Khớp thử nếu khóa ngay bây giờ. Không ghi gì. */
export async function previewRound(r: Reader, s: Supply, roundId: string): Promise<{ batches: MatchBatch[]; baskets: MatchBasket[]; result: MatchResult }> {
  const batches = matchBatchesOf(s, roundId), baskets = basketsOf(s.openOrders.filter((o) => o.round_id === roundId), s.openItems);
  return { batches, baskets, result: matchOrders(batches, baskets, await nameMaps(r)) };
}

/** Những lứa còn dùng được cho một đợt ĐÃ khóa (để thay rau thiếu). Không lấy lạm vào phần khách đợt sau đã giữ. */
export function spareForLocked(s: Supply, round: SaleRound): MatchBatch[] {
  const budget = new Map<string, number>();
  return s.batches.filter((b) => b.leftKg > 0 && fitsDate(asSupply(b.batch), round.harvest_on)).flatMap((b) => {
    let kg = b.leftKg;
    if (b.round) {
      const key = `${b.round.id}|${b.batch.crop_id}`;
      const free = budget.get(key) ?? s.pool(b.round.id, b.batch.crop_id).leftKg;
      kg = Math.min(kg, free);
      budget.set(key, kgOf(grams(free) - grams(kg)));
    }
    return kg > 0 ? [{ id: b.batch.id, cooperativeId: b.batch.cooperative_id, cropId: b.batch.crop_id, sellableKg: kg, harvestTo: b.batch.harvest_to }] : [];
  });
}
export const leftByCrop = (batches: { cropId: string; sellableKg: number }[]) => batches.reduce<Record<string, number>>((m, b) => ({ ...m, [b.cropId]: kgOf(grams(m[b.cropId] ?? 0) + grams(b.sellableKg)) }), {});

export interface RescueItem { batch: CropBatch; kg: number; harvestOn: string; roundId: string | null }
/** Rau chưa có người đặt của từng lứa. Đợt chưa khóa thì tính theo kết quả khớp thử. */
export async function leftoversByBatch(r: Reader, s: Supply, today: string): Promise<RescueItem[]> {
  const left = new Map<string, number>();
  for (const round of s.openRounds) for (const l of (await previewRound(r, s, round.id)).result.leftovers) left.set(l.batchId, l.kg);
  const matched = (await r.list("sale_rounds", { status: "matched" })).filter((x) => x.harvest_on >= today).sort((a, b) => a.harvest_on.localeCompare(b.harvest_on));
  return s.batches.flatMap((b): RescueItem[] => {
    const round = b.round ?? matched.find((x) => fitsDate(asSupply(b.batch), x.harvest_on)) ?? null;
    const kg = b.round ? left.get(b.batch.id) ?? 0 : b.leftKg;
    return kg > 0 ? [{ batch: b.batch, kg, harvestOn: round?.harvest_on ?? (b.batch.harvest_from > today ? b.batch.harvest_from : today), roundId: round?.id ?? null }] : [];
  });
}
