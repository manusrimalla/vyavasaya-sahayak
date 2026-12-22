import { streamResponse } from "@lovable.dev/ai-gateway";
import { crops } from "./crops";
import { estimateYield, type YieldInput } from "./yield";

export interface YieldPrediction {
  cropEn: string;
  cropTe: string;
  perAcre: number;
  total: number;
  low: number;
  high: number;
  explanation: string;
  tips: string[];
  source: "ai" | "baseline";
}

export interface YieldRequest extends YieldInput {
  district: string;
  soilType: string;
  nitrogen?: number | undefined;
  phosphorus?: number | undefined;
  potassium?: number | undefined;
  lang: "en" | "te";
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export async function runYieldPrediction(req: YieldRequest): Promise<YieldPrediction | null> {
  const crop = crops.find((c) => c.id === req.cropId);
  const base = estimateYield(req);
  if (!crop || !base) return null;

  const fallback: YieldPrediction = {
    cropEn: crop.en,
    cropTe: crop.te,
    ...base,
    explanation:
      req.lang === "te"
        ? "ఇది సాధారణ దిగుబడుల ఆధారంగా, మీ సాగునీరు, సీజన్, ఎరువుల వాడకాన్ని బట్టి లెక్కించిన అంచనా."
        : "This estimate is based on typical yields, adjusted for your irrigation, season and fertiliser use.",
    tips: [],
    source: "baseline",
  };

  const prompt = [
    "You are an agronomist for farmers in Andhra Pradesh, India. Estimate crop yield.",
    `Crop: ${crop.en}. Area: ${req.areaAcres} acres. District: ${req.district || "unknown"}. Season: ${req.season}.`,
    `Irrigation: ${req.irrigation}. Soil type: ${req.soilType || "unknown"}. Fertiliser use: ${req.fertiliser}.`,
    `Soil test: pH ${req.ph ?? "unknown"}, N ${req.nitrogen ?? "unknown"} kg/ha, P ${req.phosphorus ?? "unknown"} kg/ha, K ${req.potassium ?? "unknown"} kg/ha.`,
    `Typical well-managed yield for this crop is ${crop.baseYield} quintals per acre. A simple rule-based estimate for this farm is ${base.perAcre} quintals per acre.`,
    "Return your own estimate of yield in quintals per acre, taking every detail above into account.",
    `Write the explanation (2-3 short sentences) and exactly 3 practical tips in ${req.lang === "te" ? "simple Telugu (Telugu script)" : "simple English"} that a farmer with little schooling can understand.`,
  ].join("\n");

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      input: [{ role: "user", content: prompt }],
      text: {
        format: {
          type: "json_schema",
          name: "yield_prediction",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["per_acre_quintals", "explanation", "tips"],
            properties: {
              per_acre_quintals: { type: "number" },
              explanation: { type: "string" },
              tips: { type: "array", items: { type: "string" } },
            },
          },
        },
      },
    });
    let text = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
    }
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null) return fallback;
    const obj = parsed as Record<string, unknown>;
    const raw = obj["per_acre_quintals"];
    const explanation = obj["explanation"];
    const tips = obj["tips"];
    if (typeof raw !== "number" || !Number.isFinite(raw) || typeof explanation !== "string") return fallback;
    // Keep the AI estimate within a sensible band around the rule-based estimate.
    const perAcre = Math.min(Math.max(raw, base.perAcre * 0.6), base.perAcre * 1.3);
    const total = perAcre * req.areaAcres;
    return {
      cropEn: crop.en,
      cropTe: crop.te,
      perAcre: round1(perAcre),
      total: round1(total),
      low: round1(total * 0.85),
      high: round1(total * 1.15),
      explanation,
      tips: Array.isArray(tips) ? tips.filter((t): t is string => typeof t === "string").slice(0, 3) : [],
      source: "ai",
    };
  } catch (error) {
    console.error("Yield prediction AI call failed", error);
    return fallback;
  }
}
