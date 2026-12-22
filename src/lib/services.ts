import { CloudSun, FlaskConical, HelpCircle, ListChecks, Sprout, TrendingUp, type LucideIcon } from "lucide-react";

export interface Service {
  to: "/soil-testing" | "/soil-requests" | "/crop-recommendation" | "/yield-prediction" | "/weather" | "/help";
  icon: LucideIcon;
  en: string;
  te: string;
  descEn: string;
  descTe: string;
}

export const services: Service[] = [
  {
    to: "/soil-testing",
    icon: FlaskConical,
    en: "Soil Testing",
    te: "మట్టి పరీక్ష",
    descEn: "Ask your RBK to collect and test a soil sample.",
    descTe: "మీ ఆర్బీకే ద్వారా మట్టి నమూనా పరీక్ష కోసం అభ్యర్థించండి.",
  },
  {
    to: "/soil-requests",
    icon: ListChecks,
    en: "Track Request & Soil Report",
    te: "అభ్యర్థన స్థితి & మట్టి నివేదిక",
    descEn: "See the progress of your request and read your report.",
    descTe: "మీ అభ్యర్థన పురోగతి చూడండి, నివేదిక చదవండి.",
  },
  {
    to: "/crop-recommendation",
    icon: Sprout,
    en: "Crop Recommendation",
    te: "పంట సిఫార్సు",
    descEn: "Find crops that suit your soil, place and season.",
    descTe: "మీ మట్టి, ప్రాంతం, సీజన్‌కు తగిన పంటలు తెలుసుకోండి.",
  },
  {
    to: "/yield-prediction",
    icon: TrendingUp,
    en: "Yield Prediction",
    te: "దిగుబడి అంచనా",
    descEn: "Get an AI estimate of how much your crop may yield.",
    descTe: "మీ పంట ఎంత దిగుబడి ఇస్తుందో AI అంచనా పొందండి.",
  },
  {
    to: "/weather",
    icon: CloudSun,
    en: "Weather",
    te: "వాతావరణం",
    descEn: "Temperature and rainfall for your village this week.",
    descTe: "ఈ వారం మీ గ్రామ ఉష్ణోగ్రత, వర్షపాతం వివరాలు.",
  },
  {
    to: "/help",
    icon: HelpCircle,
    en: "Help & Contact",
    te: "సహాయం & సంప్రదింపు",
    descEn: "How to use this website and who to call.",
    descTe: "ఈ వెబ్‌సైట్ వాడే విధానం, ఎవరిని సంప్రదించాలి.",
  },
];
