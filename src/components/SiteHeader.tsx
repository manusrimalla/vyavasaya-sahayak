import { Link } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useMe, useSignOut } from "@/hooks/use-auth";
import { useI18n } from "@/lib/i18n";

export function LanguageToggle() {
  const { lang, setLang } = useI18n();
  const item = (code: "en" | "te", label: string) => (
    <button
      type="button"
      onClick={() => setLang(code)}
      aria-pressed={lang === code}
      className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
        lang === code ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-accent"
      }`}
    >
      {label}
    </button>
  );
  return (
    <div role="group" aria-label="Language / భాష" className="inline-flex rounded-full border bg-card p-1">
      {item("te", "తెలుగు")}
      {item("en", "English")}
    </div>
  );
}

export function SiteHeader() {
  const { L } = useI18n();
  const { data: me } = useMe();
  const signOut = useSignOut();
  const navClass = "rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground hover:bg-accent";
  const active = { className: "bg-secondary text-secondary-foreground" };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <LogoMark className="h-10 w-10 shrink-0" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-xl font-extrabold text-primary-deep">Vyavasaya Sahayak</span>
            <span className="block truncate text-xs text-muted-foreground">వ్యవసాయ సహాయక్</span>
          </span>
        </Link>
        <nav className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:ml-4 md:w-auto">
          <Link to="/" className={navClass} activeOptions={{ exact: true }} activeProps={active}>
            {L("Home", "హోమ్")}
          </Link>
          {me && (
            <Link to="/dashboard" className={navClass} activeProps={active}>
              {L("Dashboard", "డాష్‌బోర్డ్")}
            </Link>
          )}
          <Link to="/weather" className={navClass} activeProps={active}>
            {L("Weather", "వాతావరణం")}
          </Link>
          <Link to="/help" className={navClass} activeProps={active}>
            {L("Help", "సహాయం")}
          </Link>
          {me?.roles.some((r) => r === "rbk_staff" || r === "admin") && (
            <Link to="/rbk" className={navClass} activeProps={active}>
              {L("RBK Staff", "ఆర్బీకే సిబ్బంది")}
            </Link>
          )}
          {me?.roles.includes("admin") && (
            <Link to="/admin" className={navClass} activeProps={active}>
              {L("Admin", "అడ్మిన్")}
            </Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LanguageToggle />
          {me ? (
            <Button variant="outline" size="sm" onClick={() => void signOut()}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{L("Logout", "లాగౌట్")}</span>
            </Button>
          ) : (
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/auth" search={{ mode: "login" }}>
                {L("Login", "లాగిన్")}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { L } = useI18n();
  return (
    <footer className="mt-16 border-t bg-secondary/50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 pr-24 text-sm text-muted-foreground">
        <p>
          Vyavasaya Sahayak · {L("Farming help in your language, by voice.", "మీ భాషలో, మీ మాటతో వ్యవసాయ సహాయం.")}
        </p>
        <Link to="/help" className="font-medium text-primary hover:underline">
          {L("Help & Contact", "సహాయం & సంప్రదింపు")}
        </Link>
      </div>
    </footer>
  );
}
