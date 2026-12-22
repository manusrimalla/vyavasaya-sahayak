import { useState, type FormEvent } from "react";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Field } from "@/components/FormParts";
import { Page } from "@/components/PageParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceField } from "@/components/VoiceField";
import { useMe } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { mobileToLoginEmail, normalizeMobile } from "@/lib/mobile-login";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "login" | "register" } => {
    const mode = s["mode"];
    return mode === "register" || mode === "login" ? { mode } : {};
  },
  head: () => ({
    meta: [
      { title: "Login or Register — Vyavasaya Sahayak" },
      { name: "description", content: "Farmers log in or create an account with their mobile number to use Vyavasaya Sahayak." },
      { property: "og:title", content: "Login or Register — Vyavasaya Sahayak" },
      { property: "og:description", content: "Farmers log in or create an account with their mobile number to use Vyavasaya Sahayak." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { L } = useI18n();
  const { mode = "login" } = Route.useSearch();
  const navigate = useNavigate();
  const { data: me } = useMe();

  const [busy, setBusy] = useState(false);
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [village, setVillage] = useState("");
  const [mandal, setMandal] = useState("");
  const [district, setDistrict] = useState("");

  if (me) return <Navigate to="/dashboard" replace />;

  const isRegister = mode === "register";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const number = normalizeMobile(mobile);
    if (!number) {
      toast.error(L("Enter a valid 10-digit mobile number.", "సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి."));
      return;
    }
    if (password.length < 6) {
      toast.error(L("Password must have at least 6 characters.", "పాస్‌వర్డ్‌లో కనీసం 6 అక్షరాలు ఉండాలి."));
      return;
    }
    if (isRegister && (!fullName.trim() || !village.trim())) {
      toast.error(L("Enter your name and village.", "మీ పేరు, గ్రామం నమోదు చేయండి."));
      return;
    }
    setBusy(true);
    const email = mobileToLoginEmail(number);
    const { error } = isRegister
      ? await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName.trim().slice(0, 100),
              mobile: number,
              village: village.trim().slice(0, 100),
              mandal: mandal.trim().slice(0, 100),
              district: district.trim().slice(0, 100),
            },
          },
        })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);

    if (error) {
      const already = /already|registered|exists/i.test(error.message);
      toast.error(
        isRegister
          ? already
            ? L("This mobile number is already registered. Please login.", "ఈ మొబైల్ నంబర్ ఇప్పటికే నమోదైంది. దయచేసి లాగిన్ అవ్వండి.")
            : L("Could not create the account. Please try again.", "ఖాతా సృష్టించలేకపోయాం. మళ్లీ ప్రయత్నించండి.")
          : L("Wrong mobile number or password.", "మొబైల్ నంబర్ లేదా పాస్‌వర్డ్ తప్పు."),
      );
      return;
    }
    toast.success(isRegister ? L("Account created. Welcome!", "ఖాతా సృష్టించబడింది. స్వాగతం!") : L("Welcome back!", "మళ్లీ స్వాగతం!"));
    await navigate({ to: "/dashboard" });
  };

  const tab = (value: "login" | "register", label: string) => (
    <button
      type="button"
      onClick={() => void navigate({ to: "/auth", search: { mode: value }, replace: true })}
      aria-pressed={mode === value}
      className={`flex-1 rounded-xl py-3 text-lg font-bold transition-colors ${
        mode === value ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-accent"
      }`}
    >
      {label}
    </button>
  );

  return (
    <Page narrow>
      <div className="mx-auto max-w-md rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
        <h1 className="font-display text-3xl font-extrabold text-primary-deep">
          {isRegister ? L("Farmer Registration", "రైతు నమోదు") : L("Farmer Login", "రైతు లాగిన్")}
        </h1>
        <div className="mt-4 flex gap-1 rounded-2xl border p-1">
          {tab("login", L("Login", "లాగిన్"))}
          {tab("register", L("Register", "నమోదు"))}
        </div>

        <form onSubmit={(e) => void submit(e)} className="mt-6 space-y-4">
          {isRegister && (
            <Field label={L("Your name", "మీ పేరు")} htmlFor="full_name">
              <VoiceField id="full_name" value={fullName} onValueChange={setFullName} maxLength={100} autoComplete="name" />
            </Field>
          )}
          <Field label={L("Mobile number", "మొబైల్ నంబర్")} htmlFor="mobile">
            <Input
              id="mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={14}
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="98765 43210"
              className="h-12 text-base"
            />
          </Field>
          {isRegister && (
            <>
              <Field label={L("Village", "గ్రామం")} htmlFor="village">
                <VoiceField id="village" value={village} onValueChange={setVillage} maxLength={100} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={L("Mandal", "మండలం")} htmlFor="mandal">
                  <Input id="mandal" value={mandal} maxLength={100} onChange={(e) => setMandal(e.target.value)} className="h-12 text-base" />
                </Field>
                <Field label={L("District", "జిల్లా")} htmlFor="district">
                  <Input id="district" value={district} maxLength={100} onChange={(e) => setDistrict(e.target.value)} className="h-12 text-base" />
                </Field>
              </div>
            </>
          )}
          <Field
            label={isRegister ? L("Create a password", "పాస్‌వర్డ్ సృష్టించండి") : L("Password", "పాస్‌వర్డ్")}
            htmlFor="password"
            {...(isRegister ? { hint: L("At least 6 characters. Remember it — it cannot be reset by SMS or email.", "కనీసం 6 అక్షరాలు. గుర్తుంచుకోండి — SMS లేదా ఇమెయిల్ ద్వారా మార్చలేరు.") } : {})}
          >
            <Input
              id="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              maxLength={72}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 text-base"
            />
          </Field>
          <Button type="submit" size="lg" disabled={busy} className="h-14 w-full text-lg">
            {busy ? L("Please wait…", "దయచేసి వేచి ఉండండి…") : isRegister ? L("Create account", "ఖాతా సృష్టించు") : L("Login", "లాగిన్")}
          </Button>
        </form>
      </div>
    </Page>
  );
}
