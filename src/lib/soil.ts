export type Level = "low" | "medium" | "high";
export type PhClass = "acidic" | "neutral" | "alkaline";

export interface SoilValues {
  ph: number;
  nitrogen: number; // kg/ha
  phosphorus: number; // kg/ha
  potassium: number; // kg/ha
  organicCarbon?: number | null; // %
  ec?: number | null; // dS/m
}

export function phClass(ph: number): PhClass {
  if (ph < 6.5) return "acidic";
  if (ph > 7.5) return "alkaline";
  return "neutral";
}

const level = (value: number, low: number, high: number): Level =>
  value < low ? "low" : value > high ? "high" : "medium";

// Ranges used on Indian soil health cards.
export const nitrogenLevel = (kgHa: number) => level(kgHa, 280, 560);
export const phosphorusLevel = (kgHa: number) => level(kgHa, 10, 25);
export const potassiumLevel = (kgHa: number) => level(kgHa, 120, 280);
export const organicCarbonLevel = (pct: number) => level(pct, 0.5, 0.75);

export interface Explanation {
  key: string;
  titleEn: string;
  titleTe: string;
  value: string;
  tone: "good" | "warn";
  en: string;
  te: string;
}

const levelWord: Record<Level, { en: string; te: string }> = {
  low: { en: "Low", te: "తక్కువ" },
  medium: { en: "Medium", te: "మధ్యస్థం" },
  high: { en: "High", te: "ఎక్కువ" },
};

/** Explains a soil report in simple words, in both languages. */
export function explainSoil(v: SoilValues): Explanation[] {
  const out: Explanation[] = [];
  const pc = phClass(v.ph);
  out.push({
    key: "ph",
    titleEn: "pH (sourness of soil)",
    titleTe: "pH (మట్టి ఆమ్ల గుణం)",
    value: v.ph.toFixed(1),
    tone: pc === "neutral" ? "good" : "warn",
    en:
      pc === "neutral"
        ? "Your soil is balanced. Most crops grow well in it."
        : pc === "acidic"
          ? "Your soil is sour (acidic). Adding lime as advised by the RBK will help crops take up food."
          : "Your soil is salty-sweet (alkaline). Adding gypsum and farmyard manure as advised by the RBK will help.",
    te:
      pc === "neutral"
        ? "మీ మట్టి సమతుల్యంగా ఉంది. చాలా పంటలు బాగా పెరుగుతాయి."
        : pc === "acidic"
          ? "మీ మట్టి ఆమ్ల స్వభావం కలిగి ఉంది. ఆర్బీకే సూచన మేరకు సున్నం వేస్తే పంటకు పోషకాలు బాగా అందుతాయి."
          : "మీ మట్టి క్షార స్వభావం కలిగి ఉంది. ఆర్బీకే సూచన మేరకు జిప్సం, పశువుల ఎరువు వేయండి.",
  });

  const nutrient = (
    key: string,
    titleEn: string,
    titleTe: string,
    value: number,
    lv: Level,
    roleEn: string,
    roleTe: string,
    fixEn: string,
    fixTe: string,
  ) => {
    out.push({
      key,
      titleEn,
      titleTe,
      value: `${value} kg/ha · ${levelWord[lv].en} / ${levelWord[lv].te}`,
      tone: lv === "low" ? "warn" : "good",
      en:
        lv === "low"
          ? `${roleEn} It is low in your soil. ${fixEn}`
          : lv === "medium"
            ? `${roleEn} It is at a medium level. Use the normal recommended dose.`
            : `${roleEn} It is high in your soil. You can use less of this fertiliser and save money.`,
      te:
        lv === "low"
          ? `${roleTe} మీ మట్టిలో ఇది తక్కువగా ఉంది. ${fixTe}`
          : lv === "medium"
            ? `${roleTe} ఇది మధ్యస్థంగా ఉంది. సిఫార్సు చేసిన మోతాదు వాడండి.`
            : `${roleTe} మీ మట్టిలో ఇది ఎక్కువగా ఉంది. ఈ ఎరువు తగ్గించి ఖర్చు ఆదా చేయవచ్చు.`,
    });
  };

  nutrient(
    "n",
    "Nitrogen (N)",
    "నత్రజని (N)",
    v.nitrogen,
    nitrogenLevel(v.nitrogen),
    "Nitrogen makes leaves green and plants grow.",
    "నత్రజని ఆకులను పచ్చగా ఉంచి మొక్క పెరుగుదలకు సహాయపడుతుంది.",
    "Add urea in split doses, or grow a pulse crop.",
    "యూరియాను విడతలుగా వేయండి లేదా పప్పు ధాన్యాల పంట వేయండి.",
  );
  nutrient(
    "p",
    "Phosphorus (P)",
    "భాస్వరం (P)",
    v.phosphorus,
    phosphorusLevel(v.phosphorus),
    "Phosphorus builds strong roots and helps flowering.",
    "భాస్వరం వేర్లను బలంగా చేసి పూతకు సహాయపడుతుంది.",
    "Add DAP or single super phosphate at sowing.",
    "విత్తే సమయంలో డీఏపీ లేదా సింగిల్ సూపర్ ఫాస్ఫేట్ వేయండి.",
  );
  nutrient(
    "k",
    "Potassium (K)",
    "పొటాష్ (K)",
    v.potassium,
    potassiumLevel(v.potassium),
    "Potassium improves grain filling and resistance to disease.",
    "పొటాష్ గింజ నాణ్యతను, తెగుళ్లను తట్టుకునే శక్తిని పెంచుతుంది.",
    "Add muriate of potash (MOP).",
    "మ్యూరియేట్ ఆఫ్ పొటాష్ (MOP) వేయండి.",
  );

  if (v.organicCarbon != null) {
    const lv = organicCarbonLevel(v.organicCarbon);
    out.push({
      key: "oc",
      titleEn: "Organic carbon (life of soil)",
      titleTe: "సేంద్రియ కర్బనం (మట్టి జీవం)",
      value: `${v.organicCarbon}% · ${levelWord[lv].en} / ${levelWord[lv].te}`,
      tone: lv === "low" ? "warn" : "good",
      en:
        lv === "low"
          ? "Your soil has little organic matter. Add farmyard manure, compost or green manure."
          : "Your soil has enough organic matter. Keep adding compost every year.",
      te:
        lv === "low"
          ? "మీ మట్టిలో సేంద్రియ పదార్థం తక్కువగా ఉంది. పశువుల ఎరువు, కంపోస్ట్ లేదా పచ్చిరొట్ట ఎరువు వేయండి."
          : "మీ మట్టిలో సేంద్రియ పదార్థం సరిపడా ఉంది. ప్రతి ఏటా కంపోస్ట్ వేస్తూ ఉండండి.",
    });
  }
  if (v.ec != null) {
    const salty = v.ec > 1;
    out.push({
      key: "ec",
      titleEn: "Salt level (EC)",
      titleTe: "లవణ స్థాయి (EC)",
      value: `${v.ec} dS/m`,
      tone: salty ? "warn" : "good",
      en: salty
        ? "Your soil has too much salt. Improve drainage and choose salt-tolerant crops."
        : "The salt level is normal. It will not harm your crops.",
      te: salty
        ? "మీ మట్టిలో లవణాలు ఎక్కువగా ఉన్నాయి. మురుగు నీటి పారుదల మెరుగుపరచి, లవణాన్ని తట్టుకునే పంటలు వేయండి."
        : "లవణ స్థాయి సాధారణంగా ఉంది. పంటలకు హాని లేదు.",
    });
  }
  return out;
}

export type RequestStatus = "submitted" | "assigned" | "sample_collected" | "in_lab" | "report_ready";

export const statusSteps: { status: RequestStatus; en: string; te: string }[] = [
  { status: "submitted", en: "Request received", te: "అభ్యర్థన అందింది" },
  { status: "assigned", en: "Sent to RBK", te: "ఆర్బీకేకు పంపబడింది" },
  { status: "sample_collected", en: "Sample collected", te: "నమూనా సేకరించారు" },
  { status: "in_lab", en: "Testing in lab", te: "ల్యాబ్‌లో పరీక్ష జరుగుతోంది" },
  { status: "report_ready", en: "Report ready", te: "నివేదిక సిద్ధం" },
];

export const statusIndex = (s: RequestStatus) => statusSteps.findIndex((x) => x.status === s);
