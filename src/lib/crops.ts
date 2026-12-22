import { nitrogenLevel, potassiumLevel } from "./soil";

export type Season = "kharif" | "rabi" | "summer";
export type Irrigation = "irrigated" | "rainfed";
type Water = "high" | "medium" | "low";

export interface Crop {
  id: string;
  en: string;
  te: string;
  seasons: Season[];
  phMin: number;
  phMax: number;
  water: Water;
  legume: boolean;
  /** Typical yield in quintals per acre under good management. */
  baseYield: number;
  districts: string[];
}

export const crops: Crop[] = [
  { id: "paddy", en: "Paddy (Rice)", te: "వరి", seasons: ["kharif", "rabi"], phMin: 5.5, phMax: 7.5, water: "high", legume: false, baseYield: 24, districts: ["krishna", "west godavari", "east godavari", "guntur", "nellore"] },
  { id: "maize", en: "Maize", te: "మొక్కజొన్న", seasons: ["kharif", "rabi"], phMin: 5.8, phMax: 7.8, water: "medium", legume: false, baseYield: 28, districts: ["guntur", "west godavari", "kurnool", "vizianagaram"] },
  { id: "cotton", en: "Cotton", te: "పత్తి", seasons: ["kharif"], phMin: 6.0, phMax: 8.2, water: "medium", legume: false, baseYield: 8, districts: ["guntur", "kurnool", "prakasam", "anantapur"] },
  { id: "chilli", en: "Chilli", te: "మిరప", seasons: ["kharif", "rabi"], phMin: 6.0, phMax: 7.5, water: "medium", legume: false, baseYield: 20, districts: ["guntur", "prakasam", "krishna"] },
  { id: "groundnut", en: "Groundnut", te: "వేరుశనగ", seasons: ["kharif", "rabi", "summer"], phMin: 6.0, phMax: 7.8, water: "low", legume: true, baseYield: 8, districts: ["anantapur", "chittoor", "kurnool", "kadapa"] },
  { id: "redgram", en: "Red gram (Kandi)", te: "కంది", seasons: ["kharif"], phMin: 6.0, phMax: 8.0, water: "low", legume: true, baseYield: 5, districts: ["prakasam", "kurnool", "anantapur", "guntur"] },
  { id: "blackgram", en: "Black gram (Minumu)", te: "మినుము", seasons: ["rabi", "summer"], phMin: 6.0, phMax: 7.8, water: "low", legume: true, baseYield: 4, districts: ["krishna", "guntur", "west godavari"] },
  { id: "bengalgram", en: "Bengal gram (Senaga)", te: "శనగ", seasons: ["rabi"], phMin: 6.0, phMax: 8.5, water: "low", legume: true, baseYield: 6, districts: ["kurnool", "prakasam", "kadapa", "anantapur"] },
  { id: "jowar", en: "Jowar (Sorghum)", te: "జొన్న", seasons: ["kharif", "rabi"], phMin: 6.0, phMax: 8.5, water: "low", legume: false, baseYield: 10, districts: ["kurnool", "anantapur", "guntur"] },
  { id: "sunflower", en: "Sunflower", te: "పొద్దుతిరుగుడు", seasons: ["rabi", "summer"], phMin: 6.5, phMax: 8.0, water: "medium", legume: false, baseYield: 6, districts: ["kurnool", "kadapa", "anantapur"] },
  { id: "sugarcane", en: "Sugarcane", te: "చెరకు", seasons: ["kharif", "rabi"], phMin: 6.0, phMax: 7.8, water: "high", legume: false, baseYield: 320, districts: ["west godavari", "krishna", "chittoor", "visakhapatnam"] },
  { id: "turmeric", en: "Turmeric", te: "పసుపు", seasons: ["kharif"], phMin: 5.5, phMax: 7.5, water: "high", legume: false, baseYield: 24, districts: ["guntur", "kadapa", "krishna"] },
  { id: "tomato", en: "Tomato", te: "టమాటా", seasons: ["kharif", "rabi", "summer"], phMin: 6.0, phMax: 7.5, water: "medium", legume: false, baseYield: 100, districts: ["chittoor", "anantapur", "kurnool"] },
  { id: "banana", en: "Banana", te: "అరటి", seasons: ["kharif", "summer"], phMin: 6.0, phMax: 7.8, water: "high", legume: false, baseYield: 240, districts: ["kadapa", "anantapur", "west godavari", "guntur"] },
];

export const seasons: { id: Season; en: string; te: string }[] = [
  { id: "kharif", en: "Kharif (June–October)", te: "ఖరీఫ్ (జూన్–అక్టోబర్)" },
  { id: "rabi", en: "Rabi (November–February)", te: "రబీ (నవంబర్–ఫిబ్రవరి)" },
  { id: "summer", en: "Summer (March–May)", te: "వేసవి (మార్చి–మే)" },
];

export function seasonForMonth(month: number): Season {
  if (month >= 5 && month <= 9) return "kharif";
  if (month >= 10 || month <= 1) return "rabi";
  return "summer";
}

export interface RecommendInput {
  ph: number;
  nitrogen: number;
  potassium: number;
  season: Season;
  irrigation: Irrigation;
  district: string;
}

export interface Recommendation {
  crop: Crop;
  score: number;
  reasons: { en: string; te: string }[];
}

/** Suggests crops for a soil, place and season, best match first. */
export function recommendCrops(input: RecommendInput): Recommendation[] {
  const district = input.district.trim().toLowerCase();
  const nLevel = nitrogenLevel(input.nitrogen);
  const kLevel = potassiumLevel(input.potassium);
  const seasonName = seasons.find((s) => s.id === input.season);

  const list: Recommendation[] = [];
  for (const crop of crops) {
    if (!crop.seasons.includes(input.season)) continue;
    let score = 0;
    const reasons: { en: string; te: string }[] = [
      {
        en: `Grows in the ${seasonName?.en ?? input.season} season.`,
        te: `${seasonName?.te ?? input.season} సీజన్‌లో పండుతుంది.`,
      },
    ];

    if (input.ph >= crop.phMin && input.ph <= crop.phMax) {
      score += 3;
      reasons.push({
        en: `Your soil pH ${input.ph} suits this crop (${crop.phMin}–${crop.phMax}).`,
        te: `మీ మట్టి pH ${input.ph} ఈ పంటకు అనుకూలం (${crop.phMin}–${crop.phMax}).`,
      });
    } else {
      const gap = input.ph < crop.phMin ? crop.phMin - input.ph : input.ph - crop.phMax;
      score -= Math.ceil(gap * 3);
    }

    if (district && crop.districts.includes(district)) {
      score += 2;
      reasons.push({
        en: "Widely and successfully grown in your district.",
        te: "మీ జిల్లాలో ఎక్కువగా, విజయవంతంగా పండిస్తున్నారు.",
      });
    }

    if (input.irrigation === "rainfed") {
      if (crop.water === "high") score -= 4;
      if (crop.water === "low") {
        score += 2;
        reasons.push({ en: "Needs little water, so it suits rainfed land.", te: "తక్కువ నీరు చాలు, వర్షాధార భూమికి అనుకూలం." });
      }
    } else if (crop.water === "high") {
      score += 1;
      reasons.push({ en: "You have irrigation, which this crop needs.", te: "ఈ పంటకు అవసరమైన సాగునీరు మీకు ఉంది." });
    }

    if (nLevel === "low" && crop.legume) {
      score += 2;
      reasons.push({
        en: "Your soil is low in nitrogen; this pulse crop adds nitrogen back to the soil.",
        te: "మీ మట్టిలో నత్రజని తక్కువ; ఈ పప్పు పంట మట్టికి నత్రజనిని తిరిగి అందిస్తుంది.",
      });
    }
    if (nLevel === "high" && !crop.legume) score += 1;
    if (kLevel === "low" && (crop.id === "banana" || crop.id === "sugarcane")) score -= 2;

    list.push({ crop, score, reasons });
  }
  return list.sort((a, b) => b.score - a.score).slice(0, 5);
}
