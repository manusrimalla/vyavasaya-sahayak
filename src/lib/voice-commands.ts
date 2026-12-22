export type VoiceAction =
  | { type: "navigate"; to: VoiceRoute; mode?: "login" | "register" }
  | { type: "read" }
  | { type: "stop" }
  | { type: "logout" };

export type VoiceRoute =
  | "/"
  | "/auth"
  | "/dashboard"
  | "/soil-testing"
  | "/soil-requests"
  | "/crop-recommendation"
  | "/yield-prediction"
  | "/weather"
  | "/help"
  | "/rbk"
  | "/admin";

interface Rule {
  action: VoiceAction;
  words: string[];
}

// Order matters: the first rule with a matching word wins.
const rules: Rule[] = [
  { action: { type: "stop" }, words: ["stop", "ఆపు", "ఆపండి"] },
  { action: { type: "read" }, words: ["read", "చదువు", "చదవండి", "చదివి"] },
  { action: { type: "logout" }, words: ["logout", "log out", "sign out", "లాగౌట్", "లాగ్ అవుట్"] },
  {
    action: { type: "navigate", to: "/soil-requests" },
    words: ["track", "status", "progress", "report", "result", "స్థితి", "ట్రాక్", "పురోగతి", "నివేదిక", "రిపోర్ట్", "ఫలితా"],
  },
  { action: { type: "navigate", to: "/soil-testing" }, words: ["soil", "మట్టి", "భూసార"] },
  { action: { type: "navigate", to: "/yield-prediction" }, words: ["yield", "production", "దిగుబడి"] },
  { action: { type: "navigate", to: "/crop-recommendation" }, words: ["crop", "పంట"] },
  {
    action: { type: "navigate", to: "/weather" },
    words: ["weather", "rain", "temperature", "వాతావరణ", "వర్ష", "వాన", "ఉష్ణోగ్రత"],
  },
  { action: { type: "navigate", to: "/help" }, words: ["help", "contact", "support", "సహాయ", "సంప్రదిం"] },
  {
    action: { type: "navigate", to: "/auth", mode: "register" },
    words: ["register", "registration", "sign up", "new account", "నమోదు", "రిజిస్ట"],
  },
  {
    action: { type: "navigate", to: "/auth", mode: "login" },
    words: ["login", "log in", "sign in", "లాగిన్", "ప్రవేశ"],
  },
  { action: { type: "navigate", to: "/rbk" }, words: ["rbk", "staff", "ఆర్బీకే", "సిబ్బంది"] },
  { action: { type: "navigate", to: "/admin" }, words: ["admin", "అడ్మిన్", "నిర్వాహ"] },
  { action: { type: "navigate", to: "/dashboard" }, words: ["dashboard", "services", "డాష్", "సేవలు"] },
  { action: { type: "navigate", to: "/" }, words: ["home", "main page", "హోమ్", "ముఖ్య"] },
];

/** Turns what the farmer said, in English or Telugu, into something the website can do. */
export function matchVoiceCommand(spoken: string): VoiceAction | null {
  const text = spoken.toLowerCase().trim();
  if (!text) return null;
  for (const rule of rules) {
    if (rule.words.some((w) => text.includes(w))) return rule.action;
  }
  return null;
}
