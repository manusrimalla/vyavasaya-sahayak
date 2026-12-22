import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { runYieldPrediction } from "./yield.server";

const schema = z.object({
  cropId: z.string().min(1).max(40),
  areaAcres: z.number().positive().max(1000),
  irrigation: z.enum(["irrigated", "rainfed"]),
  season: z.enum(["kharif", "rabi", "summer"]),
  fertiliser: z.enum(["recommended", "less", "none"]),
  district: z.string().max(80),
  soilType: z.string().max(40),
  ph: z.number().min(0).max(14).optional(),
  nitrogen: z.number().min(0).max(5000).optional(),
  phosphorus: z.number().min(0).max(5000).optional(),
  potassium: z.number().min(0).max(5000).optional(),
  lang: z.enum(["en", "te"]),
});

export const predictYield = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data }) => runYieldPrediction(data));
