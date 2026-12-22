import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { listenOnce } from "@/lib/speech";

type Props = {
  value: string;
  onValueChange: (value: string) => void;
  multiline?: boolean;
} & Omit<ComponentProps<"input">, "value" | "onChange" | "ref">;

/** A text box the farmer can type into or fill by speaking. */
export function VoiceField({ value, onValueChange, multiline = false, ...rest }: Props) {
  const { lang, L } = useI18n();
  const [listening, setListening] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  const toggle = () => {
    if (listening) {
      stopRef.current?.();
      return;
    }
    setListening(true);
    stopRef.current = listenOnce(lang, {
      onText: (text) => onValueChange(value ? `${value} ${text}` : text),
      onError: (code) => {
        if (code === "unsupported") {
          toast.error(L("Voice typing is not available in this browser. Please use Chrome.", "ఈ బ్రౌజర్‌లో వాయిస్ టైపింగ్ లేదు. దయచేసి Chrome వాడండి."));
        } else if (code === "not-allowed") {
          toast.error(L("Please allow the microphone.", "దయచేసి మైక్రోఫోన్‌కు అనుమతి ఇవ్వండి."));
        }
      },
      onEnd: () => setListening(false),
    });
  };

  return (
    <div className="flex gap-2">
      {multiline ? (
        <Textarea
          id={rest.id}
          value={value}
          maxLength={rest.maxLength}
          placeholder={rest.placeholder}
          onChange={(e) => onValueChange(e.target.value)}
          className="min-h-24 text-base"
        />
      ) : (
        <Input {...rest} value={value} onChange={(e) => onValueChange(e.target.value)} className="h-12 text-base" />
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={listening ? L("Stop listening", "వినడం ఆపు") : L("Speak to fill this box", "ఈ పెట్టె నింపడానికి మాట్లాడండి")}
        className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg border transition-colors ${
          listening ? "border-destructive bg-destructive text-destructive-foreground" : "border-input bg-secondary text-secondary-foreground hover:bg-accent"
        }`}
      >
        {listening ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
      </button>
    </div>
  );
}
