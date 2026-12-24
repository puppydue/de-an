import type { CropBatch, Plot } from "@/data/types";
/** Diện tích còn trống của từng luống vào một ngày. */
export const freePlots = (plots: Plot[], batches: CropBatch[], on: string) => plots.map((p) => ({ id: p.id, name: p.name, free: Math.max(0, p.area_m2 - batches.filter((b) => b.plot_id === p.id && b.status === "growing" && b.harvest_to >= on).reduce((s, b) => s + b.area_m2, 0)) }));
