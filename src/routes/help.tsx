import { createFileRoute, Link } from "@tanstack/react-router";
import { Mic, Phone } from "lucide-react";
import { Page, PageHeading } from "@/components/PageParts";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help & Contact — Vyavasaya Sahayak" },
      { name: "description", content: "How to use Vyavasaya Sahayak, the voice commands you can say in Telugu and English, and who to call for support." },
      { property: "og:title", content: "Help & Contact — Vyavasaya Sahayak" },
      { property: "og:description", content: "How to use Vyavasaya Sahayak, the voice commands you can say in Telugu and English, and who to call for support." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HelpPage,
});

function HelpPage() {
  const { L } = useI18n();

  const guide = [
    {
      q: L("How do I start?", "ఎలా మొదలుపెట్టాలి?"),
      a: L("Tap Register, enter your name, mobile number, village and a password. Next time, tap Login.", "నమోదు నొక్కి మీ పేరు, మొబైల్ నంబర్, గ్రామం, పాస్‌వర్డ్ ఇవ్వండి. తర్వాతి సారి లాగిన్ నొక్కండి."),
    },
    {
      q: L("How do I get my soil tested?", "మట్టి పరీక్ష ఎలా చేయించుకోవాలి?"),
      a: L("Open Soil Testing, fill in your land details and choose your RBK. The RBK staff will call you and collect the sample.", "మట్టి పరీక్ష తెరిచి, మీ భూమి వివరాలు నింపి, మీ ఆర్బీకే ఎంచుకోండి. ఆర్బీకే సిబ్బంది మీకు ఫోన్ చేసి నమూనా సేకరిస్తారు."),
    },
    {
      q: L("Where is my report?", "నా నివేదిక ఎక్కడ ఉంది?"),
      a: L("Open Track Request. You will see your request ID, its progress and, when ready, the soil report explained in simple words.", "అభ్యర్థన స్థితి తెరవండి. మీ అభ్యర్థన ఐడీ, పురోగతి, సిద్ధమైనప్పుడు సులభమైన మాటల్లో మట్టి నివేదిక కనిపిస్తాయి."),
    },
    {
      q: L("I cannot type. What should I do?", "నాకు టైప్ చేయడం రాదు. ఏమి చేయాలి?"),
      a: L("Tap the yellow mic at the bottom right and speak. In forms, tap the small mic next to a box to fill it by voice.", "కుడివైపు కింద ఉన్న పసుపు మైక్ నొక్కి మాట్లాడండి. ఫారాల్లో పెట్టె పక్కన ఉన్న చిన్న మైక్ నొక్కి మాటతో నింపండి."),
    },
    {
      q: L("I forgot my password.", "నా పాస్‌వర్డ్ మర్చిపోయాను."),
      a: L("Passwords cannot be reset by SMS or email. Please contact your RBK or the website administrator.", "పాస్‌వర్డ్‌ను SMS లేదా ఇమెయిల్ ద్వారా మార్చలేరు. దయచేసి మీ ఆర్బీకే లేదా వెబ్‌సైట్ నిర్వాహకుడిని సంప్రదించండి."),
    },
  ];

  const commands = [
    ["Soil testing", "మట్టి పరీక్ష"],
    ["Soil report", "మట్టి నివేదిక"],
    ["Crop recommendation", "పంట సిఫార్సు"],
    ["Yield prediction", "దిగుబడి అంచనా"],
    ["Weather", "వాతావరణం"],
    ["Help", "సహాయం"],
    ["Dashboard", "డాష్‌బోర్డ్"],
    ["Read this page", "ఈ పేజీ చదువు"],
    ["Stop", "ఆపు"],
  ] as const;

  return (
    <Page>
      <PageHeading
        title={L("Help & Contact", "సహాయం & సంప్రదింపు")}
        subtitle={L("How to use this website, and who to ask.", "ఈ వెబ్‌సైట్ ఎలా వాడాలి, ఎవరిని అడగాలి.")}
      />
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <section className="space-y-3">
          {guide.map((g) => (
            <div key={g.q} className="rounded-2xl border bg-card p-5">
              <h2 className="font-display text-xl font-bold">{g.q}</h2>
              <p className="mt-1 text-muted-foreground">{g.a}</p>
            </div>
          ))}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl bg-accent p-5 text-accent-foreground">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold">
              <Mic className="h-5 w-5" />
              {L("Things you can say", "మీరు చెప్పగలిగే మాటలు")}
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {commands.map(([en, te]) => (
                <li key={en} className="rounded-lg bg-card px-3 py-2 text-card-foreground">
                  <span className="block font-semibold">{te}</span>
                  <span className="text-muted-foreground">{en}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border bg-card p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold">
              <Phone className="h-5 w-5 text-primary" />
              {L("Support", "మద్దతు")}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {L("For farming questions, call the Kisan Call Centre (free):", "వ్యవసాయ సందేహాలకు కిసాన్ కాల్ సెంటర్‌కు (ఉచితం) ఫోన్ చేయండి:")}
            </p>
            <a href="tel:18001801551" className="mt-1 block font-display text-3xl font-extrabold text-primary">
              1800-180-1551
            </a>
            <p className="mt-3 text-muted-foreground">
              {L("For your soil-testing request, contact the RBK shown on your request page.", "మీ మట్టి పరీక్ష అభ్యర్థన కోసం, అభ్యర్థన పేజీలో చూపిన ఆర్బీకేని సంప్రదించండి.")}
            </p>
            <Link to="/soil-requests" className="mt-3 inline-block font-semibold text-primary underline">
              {L("Open my requests", "నా అభ్యర్థనలు తెరువు")}
            </Link>
          </section>
        </div>
      </div>
    </Page>
  );
}
