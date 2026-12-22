import type { Lang } from "./i18n";

interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  abort(): void;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function recognitionCtor(): (new () => Recognition) | null {
  const w = window as unknown as Record<string, unknown>;
  const ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
  return typeof ctor === "function" ? (ctor as new () => Recognition) : null;
}

export function speechRecognitionSupported(): boolean {
  return typeof window !== "undefined" && recognitionCtor() !== null;
}

const locale = (lang: Lang) => (lang === "te" ? "te-IN" : "en-IN");

/** Listens for one spoken phrase. Returns a function that stops listening. */
export function listenOnce(
  lang: Lang,
  handlers: { onText: (text: string) => void; onError: (code: string) => void; onEnd: () => void },
): () => void {
  const Ctor = recognitionCtor();
  if (!Ctor) {
    handlers.onError("unsupported");
    handlers.onEnd();
    return () => {};
  }
  const rec = new Ctor();
  rec.lang = locale(lang);
  rec.interimResults = false;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => {
    const text = e.results[0]?.[0]?.transcript ?? "";
    if (text) handlers.onText(text);
  };
  rec.onerror = (e) => handlers.onError(e.error);
  rec.onend = () => handlers.onEnd();
  try {
    rec.start();
  } catch {
    handlers.onError("start-failed");
    handlers.onEnd();
  }
  return () => rec.abort();
}

export function speak(text: string, lang: Lang): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale(lang);
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
