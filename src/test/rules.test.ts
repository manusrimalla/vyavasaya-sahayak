import { describe, expect, it } from "vitest";
import { recommendCrops, seasonForMonth } from "@/lib/crops";
import { mobileToLoginEmail, normalizeMobile } from "@/lib/mobile-login";
import { explainSoil, nitrogenLevel, phClass } from "@/lib/soil";
import { matchVoiceCommand } from "@/lib/voice-commands";
import { estimateYield } from "@/lib/yield";

describe("mobile number login", () => {
  it("accepts a 10-digit Indian mobile number, with or without +91", () => {
    expect(normalizeMobile("98765 43210")).toBe("9876543210");
    expect(normalizeMobile("+91 9876543210")).toBe("9876543210");
    expect(normalizeMobile("12345")).toBeNull();
    expect(normalizeMobile("1234567890")).toBeNull();
  });
  it("derives the same login identity for the same number", () => {
    expect(mobileToLoginEmail("9876543210")).toBe("9876543210@app.local");
  });
});

describe("voice commands in Telugu and English", () => {
  it("opens pages from spoken English", () => {
    expect(matchVoiceCommand("open soil testing")).toEqual({ type: "navigate", to: "/soil-testing" });
    expect(matchVoiceCommand("show my soil report")).toEqual({ type: "navigate", to: "/soil-requests" });
    expect(matchVoiceCommand("what is the weather")).toEqual({ type: "navigate", to: "/weather" });
    expect(matchVoiceCommand("crop yield prediction")).toEqual({ type: "navigate", to: "/yield-prediction" });
    expect(matchVoiceCommand("I need help")).toEqual({ type: "navigate", to: "/help" });
  });
  it("opens pages from spoken Telugu", () => {
    expect(matchVoiceCommand("మట్టి పరీక్ష")).toEqual({ type: "navigate", to: "/soil-testing" });
    expect(matchVoiceCommand("పంట సిఫార్సు")).toEqual({ type: "navigate", to: "/crop-recommendation" });
    expect(matchVoiceCommand("వాతావరణం చూపించు")).toEqual({ type: "navigate", to: "/weather" });
    expect(matchVoiceCommand("సహాయం")).toEqual({ type: "navigate", to: "/help" });
    expect(matchVoiceCommand("నమోదు")).toEqual({ type: "navigate", to: "/auth", mode: "register" });
  });
  it("ignores speech it does not understand", () => {
    expect(matchVoiceCommand("hello there")).toBeNull();
  });
});

describe("soil report explanation", () => {
  it("classifies pH and nitrogen", () => {
    expect(phClass(5.8)).toBe("acidic");
    expect(phClass(7)).toBe("neutral");
    expect(phClass(8.2)).toBe("alkaline");
    expect(nitrogenLevel(200)).toBe("low");
    expect(nitrogenLevel(400)).toBe("medium");
  });
  it("explains pH and each nutrient in both languages", () => {
    const rows = explainSoil({ ph: 7, nitrogen: 200, phosphorus: 15, potassium: 300 });
    expect(rows.map((r) => r.key)).toEqual(["ph", "n", "p", "k"]);
    expect(rows.every((r) => r.en.length > 0 && r.te.length > 0)).toBe(true);
    expect(rows.find((r) => r.key === "n")?.tone).toBe("warn");
  });
});

describe("crop recommendation", () => {
  it("uses soil, location and season", () => {
    const delta = recommendCrops({ ph: 6.8, nitrogen: 400, potassium: 200, season: "kharif", irrigation: "irrigated", district: "Krishna" });
    expect(delta[0]?.crop.id).toBe("paddy");
    const dry = recommendCrops({ ph: 7.2, nitrogen: 150, potassium: 200, season: "kharif", irrigation: "rainfed", district: "Anantapur" });
    expect(dry[0]?.crop.id).toBe("groundnut");
    expect(dry.every((r) => r.crop.seasons.includes("kharif"))).toBe(true);
  });
  it("picks the season from the month", () => {
    expect(seasonForMonth(6)).toBe("kharif");
    expect(seasonForMonth(11)).toBe("rabi");
    expect(seasonForMonth(3)).toBe("summer");
  });
});

describe("yield estimate", () => {
  it("scales with area and drops without irrigation", () => {
    const irrigated = estimateYield({ cropId: "paddy", areaAcres: 2, irrigation: "irrigated", season: "kharif", fertiliser: "recommended" });
    expect(irrigated).toEqual({ perAcre: 24, total: 48, low: 40.8, high: 55.2 });
    const rainfed = estimateYield({ cropId: "paddy", areaAcres: 2, irrigation: "rainfed", season: "kharif", fertiliser: "recommended" });
    expect(rainfed?.total).toBeLessThan(48);
    expect(estimateYield({ cropId: "unknown", areaAcres: 1, irrigation: "irrigated", season: "kharif", fertiliser: "recommended" })).toBeNull();
  });
});
