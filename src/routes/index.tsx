import { createFileRoute, Link } from "@tanstack/react-router";
import { Languages, Mic, ShieldCheck, Sprout } from "lucide-react";
import farmerField from "@/assets/farmer-field.jpg";
import { LogoMark } from "@/components/Logo";
import { LanguageToggle } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-auth";
import { useI18n } from "@/lib/i18n";
import { services } from "@/lib/services";

const description =
  "Vyavasaya Sahayak helps farmers in Telugu and English: soil testing through RBKs, crop recommendations, AI yield prediction and weather, all usable by voice.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vyavasaya Sahayak — Farming help in Telugu and English" },
      { name: "description", content: description },
      { property: "og:title", content: "Vyavasaya Sahayak — Farming help in Telugu and English" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { L } = useI18n();
  const { data: me } = useMe();

  const steps = [
    L("Choose Telugu or English.", "తెలుగు లేదా English ఎంచుకోండి."),
    L("Tap the mic and say what you need, or use the buttons.", "మైక్ నొక్కి మీకు కావలసింది చెప్పండి, లేదా బటన్లు వాడండి."),
    L("Request a soil test. Your RBK collects the sample.", "మట్టి పరీక్ష కోసం అభ్యర్థించండి. మీ ఆర్బీకే నమూనా సేకరిస్తుంది."),
    L("Read your soil report in simple words.", "మీ మట్టి నివేదికను సులభమైన మాటల్లో చదవండి."),
    L("See which crops suit you and how much they may yield.", "మీకు తగిన పంటలు, వాటి దిగుబడి అంచనా చూడండి."),
    L("Check the weather before you work in the field.", "పొలం పనులకు ముందు వాతావరణం చూడండి."),
  ];

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 md:grid-cols-[1.1fr_0.9fr] md:py-16">
        <div>
          <div className="flex items-center gap-3">
            <LogoMark className="h-14 w-14" />
            <p className="font-display text-xl font-bold text-earth">వ్యవసాయ సహాయక్</p>
          </div>
          <h1 className="mt-4 font-display text-5xl font-extrabold text-primary-deep sm:text-6xl">Vyavasaya Sahayak</h1>
          <p className="mt-4 max-w-xl text-xl text-muted-foreground">
            {L(
              "Soil testing, crop advice, yield estimates and weather for every farmer — in your language, and by voice.",
              "ప్రతి రైతుకు మట్టి పరీక్ష, పంట సలహా, దిగుబడి అంచనా, వాతావరణ సమాచారం — మీ భాషలో, మీ మాటతో.",
            )}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-muted-foreground">{L("Choose language", "భాష ఎంచుకోండి")}</span>
            <LanguageToggle />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {me ? (
              <Button asChild size="lg" className="h-14 px-8 text-lg">
                <Link to="/dashboard">{L("Open my dashboard", "నా డాష్‌బోర్డ్ తెరువు")}</Link>
              </Button>
            ) : (
              <>
                <Button asChild size="lg" className="h-14 px-8 text-lg">
                  <Link to="/auth" search={{ mode: "register" }}>
                    {L("Register", "నమోదు")}
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-14 px-8 text-lg">
                  <Link to="/auth" search={{ mode: "login" }}>
                    {L("Login", "లాగిన్")}
                  </Link>
                </Button>
              </>
            )}
          </div>

          <p className="mt-6 flex items-center gap-3 rounded-2xl bg-accent px-4 py-3 text-accent-foreground">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-turmeric text-turmeric-foreground">
              <Mic className="h-5 w-5" />
            </span>
            <span>
              {L(
                "Cannot type? Tap the yellow mic at the bottom right and speak.",
                "టైప్ చేయలేరా? కుడివైపు కింద ఉన్న పసుపు మైక్ నొక్కి మాట్లాడండి.",
              )}
            </span>
          </p>
        </div>

        <div className="relative">
          <img
            src={farmerField}
            alt={L("A farmer holding soil in his paddy field", "వరి పొలంలో మట్టిని చేతిలో పట్టుకున్న రైతు")}
            width={1152}
            height={1440}
            loading="eager"
            fetchPriority="high"
            className="aspect-[4/5] w-full rounded-[2.5rem] rounded-tr-[6rem] object-cover shadow-soft"
          />
        </div>
      </section>

      <section className="bg-secondary/60 py-12">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-extrabold text-primary-deep">{L("Agriculture services", "వ్యవసాయ సేవలు")}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <Link
                key={s.to}
                to={s.to}
                className="group flex gap-4 rounded-2xl border bg-card p-5 transition-shadow hover:shadow-soft"
              >
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
                  <s.icon className="h-7 w-7" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-xl font-bold group-hover:text-primary">{L(s.en, s.te)}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{L(s.descEn, s.descTe)}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-2">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-primary-deep">{L("How it works", "ఇది ఎలా పనిచేస్తుంది")}</h2>
          <ol className="mt-5 space-y-3">
            {steps.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-turmeric font-bold text-turmeric-foreground">{i + 1}</span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="space-y-4">
          {[
            { icon: Languages, t: L("Telugu and English", "తెలుగు మరియు English"), d: L("Every page works in both languages.", "ప్రతి పేజీ రెండు భాషల్లో పనిచేస్తుంది.") },
            { icon: Mic, t: L("Speak instead of typing", "టైప్ బదులు మాట్లాడండి"), d: L("Open pages and fill forms with your voice.", "మీ మాటతో పేజీలు తెరవండి, ఫారాలు నింపండి.") },
            { icon: ShieldCheck, t: L("Soil testing through your RBK", "మీ ఆర్బీకే ద్వారా మట్టి పరీక్ష"), d: L("RBK staff collect the sample and upload the lab report.", "ఆర్బీకే సిబ్బంది నమూనా సేకరించి ల్యాబ్ నివేదిక అప్‌లోడ్ చేస్తారు.") },
            { icon: Sprout, t: L("Advice you can act on", "ఆచరించగల సలహా"), d: L("Crop suggestions and yield estimates explained simply.", "పంట సూచనలు, దిగుబడి అంచనాలు సులభంగా వివరించబడతాయి.") },
          ].map((a) => (
            <div key={a.t} className="flex gap-4 rounded-2xl border bg-card p-4">
              <a.icon className="mt-1 h-6 w-6 shrink-0 text-primary" />
              <div>
                <p className="font-display text-lg font-bold">{a.t}</p>
                <p className="text-sm text-muted-foreground">{a.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
