import { queryOptions } from "@tanstack/react-query";

export interface WeatherDay {
  date: string;
  max: number;
  min: number;
  rainMm: number;
  rainChance: number;
  code: number;
}

export interface Weather {
  place: string;
  temperature: number;
  humidity: number;
  rainNowMm: number;
  wind: number;
  code: number;
  days: WeatherDay[];
}

export interface WeatherQuery {
  place: string;
  lat?: number | undefined;
  lon?: number | undefined;
}

async function getJson(url: string): Promise<Record<string, unknown>> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather service returned ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}

const num = (v: unknown): number => (typeof v === "number" ? v : 0);
const numList = (v: unknown): number[] => (Array.isArray(v) ? v.map(num) : []);

export async function fetchWeather(q: WeatherQuery): Promise<Weather | null> {
  let lat = q.lat;
  let lon = q.lon;
  let place = q.place;

  if (lat == null || lon == null) {
    const geo = await getJson(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.place)}&count=5&language=en&format=json&countryCode=IN`,
    );
    const results = Array.isArray(geo["results"]) ? (geo["results"] as Record<string, unknown>[]) : [];
    const hit = results[0];
    if (!hit) return null;
    lat = num(hit["latitude"]);
    lon = num(hit["longitude"]);
    place = [hit["name"], hit["admin2"], hit["admin1"]].filter((x): x is string => typeof x === "string").join(", ");
  }

  const data = await getJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      "&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max" +
      "&timezone=auto&forecast_days=7",
  );
  const current = (data["current"] ?? {}) as Record<string, unknown>;
  const daily = (data["daily"] ?? {}) as Record<string, unknown>;
  const dates = Array.isArray(daily["time"]) ? (daily["time"] as unknown[]).map(String) : [];
  const max = numList(daily["temperature_2m_max"]);
  const min = numList(daily["temperature_2m_min"]);
  const rain = numList(daily["precipitation_sum"]);
  const chance = numList(daily["precipitation_probability_max"]);
  const codes = numList(daily["weather_code"]);

  return {
    place,
    temperature: num(current["temperature_2m"]),
    humidity: num(current["relative_humidity_2m"]),
    rainNowMm: num(current["precipitation"]),
    wind: num(current["wind_speed_10m"]),
    code: num(current["weather_code"]),
    days: dates.map((date, i) => ({
      date,
      max: max[i] ?? 0,
      min: min[i] ?? 0,
      rainMm: rain[i] ?? 0,
      rainChance: chance[i] ?? 0,
      code: codes[i] ?? 0,
    })),
  };
}

export const weatherQueryOptions = (q: WeatherQuery) =>
  queryOptions({
    queryKey: ["weather", q.place, q.lat ?? null, q.lon ?? null],
    queryFn: () => fetchWeather(q),
    staleTime: 15 * 60_000,
  });

export function describeWeather(code: number): { en: string; te: string } {
  if (code === 0) return { en: "Clear sky", te: "నిర్మలమైన ఆకాశం" };
  if (code <= 3) return { en: "Partly cloudy", te: "పాక్షికంగా మేఘావృతం" };
  if (code <= 48) return { en: "Fog", te: "పొగమంచు" };
  if (code <= 57) return { en: "Drizzle", te: "చిరుజల్లు" };
  if (code <= 67) return { en: "Rain", te: "వర్షం" };
  if (code <= 77) return { en: "Snow", te: "మంచు" };
  if (code <= 82) return { en: "Rain showers", te: "జల్లులు" };
  return { en: "Thunderstorm", te: "ఉరుములతో కూడిన వర్షం" };
}

/** Simple farming advice from the next three days of forecast. */
export function farmingAdvice(w: Weather): { en: string; te: string }[] {
  const next = w.days.slice(0, 3);
  const advice: { en: string; te: string }[] = [];
  const rainTotal = next.reduce((sum, d) => sum + d.rainMm, 0);
  const rainLikely = next.some((d) => d.rainChance >= 60);
  const hottest = Math.max(...next.map((d) => d.max), w.temperature);

  if (rainLikely || rainTotal >= 10) {
    advice.push({
      en: "Rain is likely in the next 3 days. Do not spray pesticide or spread fertiliser now — it will wash away.",
      te: "రాబోయే 3 రోజుల్లో వర్షం పడే అవకాశం ఉంది. ఇప్పుడు పురుగుమందు పిచికారీ, ఎరువు వేయడం వద్దు — కొట్టుకుపోతాయి.",
    });
    advice.push({
      en: "Keep harvested produce covered and clear the drainage channels in your field.",
      te: "కోసిన పంటను కప్పి ఉంచండి, పొలంలో మురుగు కాలువలు శుభ్రం చేయండి.",
    });
  } else {
    advice.push({
      en: "No heavy rain is expected in the next 3 days. It is a good time for spraying, weeding and harvesting.",
      te: "రాబోయే 3 రోజుల్లో భారీ వర్షం లేదు. పిచికారీ, కలుపు తీత, కోతకు ఇది మంచి సమయం.",
    });
  }
  if (hottest >= 38) {
    advice.push({
      en: "It will be very hot. Water crops in the early morning or evening and avoid field work at noon.",
      te: "ఎండ తీవ్రంగా ఉంటుంది. ఉదయం లేదా సాయంత్రం నీరు పెట్టండి, మధ్యాహ్నం పొలం పనులు మానుకోండి.",
    });
  }
  if (w.wind >= 25) {
    advice.push({
      en: "Strong wind today. Avoid spraying, and support tall crops like banana.",
      te: "ఈరోజు గాలి బలంగా ఉంది. పిచికారీ వద్దు, అరటి వంటి ఎత్తైన పంటలకు ఊతం ఇవ్వండి.",
    });
  }
  return advice;
}
