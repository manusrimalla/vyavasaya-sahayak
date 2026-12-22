import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Mic, Square, Volume2, X } from "lucide-react";
import { useSignOut } from "@/hooks/use-auth";
import { useI18n } from "@/lib/i18n";
import { listenOnce, speak, stopSpeaking } from "@/lib/speech";
import { matchVoiceCommand, type VoiceRoute } from "@/lib/voice-commands";

const pageNames: Record<VoiceRoute, { en: string; te: string }> = {
  "/": { en: "Home", te: "హోమ్" },
  "/auth": { en: "Login and Registration", te: "లాగిన్ మరియు నమోదు" },
  "/dashboard": { en: "Dashboard", te: "డాష్‌బోర్డ్" },
  "/soil-testing": { en: "Soil Testing", te: "మట్టి పరీక్ష" },
  "/soil-requests": { en: "Request Tracking and Soil Report", te: "అభ్యర్థన స్థితి మరియు మట్టి నివేదిక" },
  "/crop-recommendation": { en: "Crop Recommendation", te: "పంట సిఫార్సు" },
  "/yield-prediction": { en: "Yield Prediction", te: "దిగుబడి అంచనా" },
  "/weather": { en: "Weather", te: "వాతావరణం" },
  "/help": { en: "Help and Contact", te: "సహాయం మరియు సంప్రదింపు" },
  "/rbk": { en: "RBK Staff Dashboard", te: "ఆర్బీకే సిబ్బంది డాష్‌బోర్డ్" },
  "/admin": { en: "Admin Dashboard", te: "అడ్మిన్ డాష్‌బోర్డ్" },
};

export function VoiceAssistant() {
  const { lang, L } = useI18n();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [reply, setReply] = useState("");
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  const say = (text: string) => {
    setReply(text);
    speak(text, lang);
  };

  const readPage = () => {
    const main = document.querySelector("main");
    const text = (main?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 1500);
    setReply(L("Reading this page aloud…", "ఈ పేజీని చదువుతున్నాను…"));
    if (text) speak(text, lang);
  };

  const handle = (spoken: string) => {
    setHeard(spoken);
    const action = matchVoiceCommand(spoken);
    if (!action) {
      say(
        L(
          "Sorry, I did not understand. Say soil testing, crop, yield, weather or help.",
          "క్షమించండి, అర్థం కాలేదు. మట్టి పరీక్ష, పంట, దిగుబడి, వాతావరణం లేదా సహాయం అని చెప్పండి.",
        ),
      );
      return;
    }
    if (action.type === "stop") {
      stopSpeaking();
      setReply(L("Stopped.", "ఆపాను."));
      return;
    }
    if (action.type === "read") {
      readPage();
      return;
    }
    if (action.type === "logout") {
      say(L("Logging you out.", "మిమ్మల్ని లాగౌట్ చేస్తున్నాను."));
      void signOut();
      return;
    }
    const name = pageNames[action.to];
    say(L(`Opening ${name.en}.`, `${name.te} తెరుస్తున్నాను.`));
    if (action.to === "/auth") {
      void navigate({ to: "/auth", search: action.mode ? { mode: action.mode } : {} });
    } else {
      void navigate({ to: action.to });
    }
  };

  const startListening = () => {
    stopSpeaking();
    setOpen(true);
    setHeard("");
    setReply("");
    setListening(true);
    stopRef.current = listenOnce(lang, {
      onText: handle,
      onError: (code) => {
        if (code === "unsupported") {
          setReply(L("Voice is not available in this browser. Please use Chrome.", "ఈ బ్రౌజర్‌లో వాయిస్ సదుపాయం లేదు. దయచేసి Chrome వాడండి."));
        } else if (code === "not-allowed") {
          setReply(L("Please allow the microphone and try again.", "మైక్రోఫోన్‌కు అనుమతి ఇచ్చి మళ్లీ ప్రయత్నించండి."));
        } else if (code === "no-speech") {
          setReply(L("I could not hear you. Tap the mic and speak.", "మీ మాట వినిపించలేదు. మైక్ నొక్కి మాట్లాడండి."));
        }
      },
      onEnd: () => setListening(false),
    });
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div role="status" className="w-72 rounded-2xl border bg-card p-4 text-card-foreground shadow-soft">
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-lg font-bold text-primary">{L("Voice Assistant", "వాయిస్ సహాయకుడు")}</p>
            <button type="button" onClick={() => setOpen(false)} aria-label={L("Close", "మూసివేయి")} className="rounded-md p-1 text-muted-foreground hover:bg-muted">
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {listening
              ? L("Listening… speak now.", "వింటున్నాను… ఇప్పుడు మాట్లాడండి.")
              : L("Tap the mic and say: soil testing, weather, help…", "మైక్ నొక్కి చెప్పండి: మట్టి పరీక్ష, వాతావరణం, సహాయం…")}
          </p>
          {heard && (
            <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm">
              <span className="text-muted-foreground">{L("You said: ", "మీరు చెప్పింది: ")}</span>
              {heard}
            </p>
          )}
          {reply && <p className="mt-2 rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">{reply}</p>}
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={readPage} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-input px-3 py-2 text-sm font-medium hover:bg-accent">
              <Volume2 className="h-4 w-4" />
              {L("Read page", "పేజీ చదువు")}
            </button>
            <button type="button" onClick={stopSpeaking} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-input px-3 py-2 text-sm font-medium hover:bg-accent">
              <Square className="h-4 w-4" />
              {L("Stop", "ఆపు")}
            </button>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => (listening ? stopRef.current?.() : startListening())}
        aria-label={L("Voice Assistant", "వాయిస్ సహాయకుడు")}
        className={`grid h-16 w-16 place-items-center rounded-full shadow-soft transition-transform hover:scale-105 ${
          listening ? "animate-pulse bg-destructive text-destructive-foreground" : "bg-turmeric text-turmeric-foreground"
        }`}
      >
        <Mic className="h-7 w-7" />
      </button>
    </div>
  );
}
