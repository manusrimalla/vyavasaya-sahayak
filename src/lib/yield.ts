import { crops, type Irrigation, type Season } from "./crops";

export type FertiliserUse = "recommended" | "less" | "none";

export interface YieldInput {
  cropId: string;
  areaAcres: number;
  irrigation: Irrigation;
  season: Season;
  fertiliser: FertiliserUse;
  ph?: number | undefined;
}

export interface YieldEstimate {
  perAcre: number; // quintals
  total: number; // quintals
  low: number;
  high: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Baseline estimate from typical yields, adjusted for water, season, fertiliser and soil pH. */
export function estimateYield(input: YieldInput): YieldEstimate | null {
  const crop = crops.find((c) => c.id === input.cropId);
  if (!crop || !(input.areaAcres > 0)) return null;

  let factor = 1;
  if (input.irrigation === "rainfed") {
    factor *= crop.water === "high" ? 0.55 : crop.water === "medium" ? 0.75 : 0.9;
  }
  if (!crop.seasons.includes(input.season)) factor *= 0.8;
  factor *= input.fertiliser === "recommended" ? 1 : input.fertiliser === "less" ? 0.88 : 0.75;
  if (input.ph != null && (input.ph < crop.phMin || input.ph > crop.phMax)) factor *= 0.85;

  const perAcre = crop.baseYield * factor;
  const total = perAcre * input.areaAcres;
  return { perAcre: round1(perAcre), total: round1(total), low: round1(total * 0.85), high: round1(total * 1.15) };
}
