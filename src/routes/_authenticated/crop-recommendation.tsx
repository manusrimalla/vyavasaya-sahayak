import { useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Field, one, SelectField, toNumber } from "@/components/FormParts";
import { Page, PageHeading, RouteError, RouteNotFound } from "@/components/PageParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recommendCrops, seasonForMonth, seasons, type Irrigation, type Season } from "@/lib/crops";
import { useI18n } from "@/lib/i18n";
import { meQueryOptions, myRequestsQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/crop-recommendation")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(meQueryOptions),
      context.queryClient.ensureQueryData(myRequestsQueryOptions),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Crop Recommendation — Vyavasaya Sahayak" },
      { name: "description", content: "Crops that suit your soil report, district and season, with the reasons explained in Telugu and English." },
      { property: "og:title", content: "Crop Recommendation — Vyavasaya Sahayak" },
      { property: "og:description", content: "Crops that suit your soil report, district and season, with the reasons explained in Telugu and English." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: CropRecommendation,
});

function CropRecommendation() {
  const { L } = useI18n();
  const { data: me } = useSuspenseQuery(meQueryOptions);
  const { data: requests } = useSuspenseQuery(myRequestsQueryOptions);
  const withReport = requests.find((r) => one(r.report));
  const report = withReport ? one(withReport.report) : null;

  const [ph, setPh] = useState(report ? String(report.ph) : "");
  const [nitrogen, setNitrogen] = useState(report ? String(report.nitrogen_kg_ha) : "");
  const [potassium, setPotassium] = useState(report ? String(report.potassium_kg_ha) : "");
  const [district, setDistrict] = useState(me?.profile?.district ?? "");
  const [season, setSeason] = useState<Season>(() => seasonForMonth(new Date().getMonth()));
  const [irrigation, setIrrigation] = useState<Irrigation>("irrigated");

  const phValue = toNumber(ph);
  const results = useMemo(() => {
    if (phValue == null || phValue < 3 || phValue > 11) return null;
    return recommendCrops({
      ph: phValue,
      // Without a test value, assume a medium level.
      nitrogen: toNumber(nitrogen) ?? 400,
      potassium: toNumber(potassium) ?? 200,
      season,
      irrigation,
      district,
    });
  }, [phValue, nitrogen, potassium, season, irrigation, district]);

  return (
    <Page>
      <PageHeading
        title={L("Crop Recommendation", "పంట సిఫార్సు")}
        subtitle={L("Crops that suit your soil, your place and the season.", "మీ మట్టి, మీ ప్రాంతం, సీజన్‌కు తగిన పంటలు.")}
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <section className="space-y-4 rounded-3xl border bg-card p-6">
          <p className={`rounded-xl px-4 py-3 text-sm ${report ? "bg-secondary text-secondary-foreground" : "bg-accent text-accent-foreground"}`}>
            {report && withReport
              ? L(`Using your soil report ${withReport.request_code}.`, `మీ మట్టి నివేదిక ${withReport.request_code} వాడుతున్నాం.`)
              : L("You have no soil report yet. Enter the values you know, or request a soil test.", "మీకు ఇంకా మట్టి నివేదిక లేదు. తెలిసిన విలువలు నమోదు చేయండి, లేదా మట్టి పరీక్ష కోసం అభ్యర్థించండి.")}
          </p>
          <Field label={L("Soil pH", "మట్టి pH")} htmlFor="ph" hint={L("Usually between 5 and 9.", "సాధారణంగా 5 నుండి 9 మధ్య ఉంటుంది.")}>
            <Input id="ph" inputMode="decimal" value={ph} maxLength={5} onChange={(e) => setPh(e.target.value)} className="h-12 text-base" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={L("Nitrogen (kg/ha)", "నత్రజని (kg/ha)")} htmlFor="n">
              <Input id="n" inputMode="decimal" value={nitrogen} maxLength={6} onChange={(e) => setNitrogen(e.target.value)} className="h-12 text-base" />
            </Field>
            <Field label={L("Potassium (kg/ha)", "పొటాష్ (kg/ha)")} htmlFor="k">
              <Input id="k" inputMode="decimal" value={potassium} maxLength={6} onChange={(e) => setPotassium(e.target.value)} className="h-12 text-base" />
            </Field>
          </div>
          <Field label={L("District", "జిల్లా")} htmlFor="district">
            <Input id="district" value={district} maxLength={80} onChange={(e) => setDistrict(e.target.value)} className="h-12 text-base" />
          </Field>
          <SelectField
            label={L("Season", "సీజన్")}
            value={season}
            onChange={(v) => setSeason(v as Season)}
            options={seasons.map((s) => ({ value: s.id, label: L(s.en, s.te) }))}
          />
          <SelectField
            label={L("Water", "నీటి వసతి")}
            value={irrigation}
            onChange={(v) => setIrrigation(v as Irrigation)}
            options={[
              { value: "irrigated", label: L("I have irrigation (canal, borewell, tank)", "సాగునీరు ఉంది (కాలువ, బోరు, చెరువు)") },
              { value: "rainfed", label: L("Rain only", "వర్షాధారం") },
            ]}
          />
          {!report && (
            <Button asChild variant="outline" className="w-full">
              <Link to="/soil-testing">{L("Request soil testing", "మట్టి పరీక్ష కోసం అభ్యర్థించు")}</Link>
            </Button>
          )}
        </section>

        <section>
          <h2 className="font-display text-2xl font-extrabold text-primary-deep">{L("Suggested crops", "సూచించిన పంటలు")}</h2>
          {!results ? (
            <p className="mt-3 rounded-2xl border bg-card p-6 text-lg">
              {L("Enter your soil pH to see suitable crops.", "తగిన పంటలు చూడటానికి మీ మట్టి pH నమోదు చేయండి.")}
            </p>
          ) : (
            <ol className="mt-3 space-y-3">
              {results.map((r, i) => (
                <li key={r.crop.id} className="rounded-2xl border bg-card p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-turmeric font-display text-xl font-extrabold text-turmeric-foreground">
                      {i + 1}
                    </span>
                    <h3 className="font-display text-2xl font-bold">{L(r.crop.en, r.crop.te)}</h3>
                    {i === 0 && (
                      <span className="rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">{L("Best match", "అత్యుత్తమం")}</span>
                    )}
                  </div>
                  <ul className="mt-3 list-disc space-y-1 pl-6 text-muted-foreground">
                    {r.reasons.map((reason) => (
                      <li key={reason.en}>{L(reason.en, reason.te)}</li>
                    ))}
                  </ul>
                  <Link to="/yield-prediction" search={{ crop: r.crop.id }} className="mt-3 inline-block font-semibold text-primary underline">
                    {L("Estimate yield for this crop", "ఈ పంట దిగుబడి అంచనా వేయి")}
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </Page>
  );
}
