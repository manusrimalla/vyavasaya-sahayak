import { useState, type FormEvent } from "react";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Field, one, SelectField, toNumber } from "@/components/FormParts";
import { Page, PageHeading, RouteError, RouteNotFound } from "@/components/PageParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { crops, seasonForMonth, seasons, type Irrigation, type Season } from "@/lib/crops";
import { useI18n } from "@/lib/i18n";
import { meQueryOptions, myRequestsQueryOptions } from "@/lib/queries";
import type { FertiliserUse } from "@/lib/yield";
import { predictYield } from "@/lib/yield.functions";

export const Route = createFileRoute("/_authenticated/yield-prediction")({
  validateSearch: (s: Record<string, unknown>): { crop?: string } => {
    const crop = s["crop"];
    return typeof crop === "string" && crops.some((c) => c.id === crop) ? { crop } : {};
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(meQueryOptions),
      context.queryClient.ensureQueryData(myRequestsQueryOptions),
    ]);
  },
  head: () => ({
    meta: [
      { title: "AI Yield Prediction — Vyavasaya Sahayak" },
      { name: "description", content: "Choose a crop, enter your farming details and get an AI estimate of the yield you can expect." },
      { property: "og:title", content: "AI Yield Prediction — Vyavasaya Sahayak" },
      { property: "og:description", content: "Choose a crop, enter your farming details and get an AI estimate of the yield you can expect." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: YieldPrediction,
});

function YieldPrediction() {
  const { L, lang } = useI18n();
  const search = Route.useSearch();
  const { data: me } = useSuspenseQuery(meQueryOptions);
  const { data: requests } = useSuspenseQuery(myRequestsQueryOptions);
  const withReport = requests.find((r) => one(r.report));
  const report = withReport ? one(withReport.report) : null;

  const [cropId, setCropId] = useState(search.crop ?? "");
  const [area, setArea] = useState("");
  const [district, setDistrict] = useState(me?.profile?.district ?? "");
  const [season, setSeason] = useState<Season>(() => seasonForMonth(new Date().getMonth()));
  const [irrigation, setIrrigation] = useState<Irrigation>("irrigated");
  const [fertiliser, setFertiliser] = useState<FertiliserUse>("recommended");
  const [soilType, setSoilType] = useState("unknown");

  const predict = useServerFn(predictYield);
  const mutation = useMutation({
    mutationFn: predict,
    onError: () => toast.error(L("Could not estimate the yield. Please try again.", "దిగుబడి అంచనా వేయలేకపోయాం. మళ్లీ ప్రయత్నించండి.")),
  });
  const result = mutation.data;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const acres = toNumber(area);
    if (!cropId) {
      toast.error(L("Choose a crop.", "ఒక పంటను ఎంచుకోండి."));
      return;
    }
    if (acres == null || acres <= 0 || acres > 1000) {
      toast.error(L("Enter the land area in acres as a number.", "భూమి విస్తీర్ణాన్ని ఎకరాల్లో సంఖ్యగా నమోదు చేయండి."));
      return;
    }
    mutation.mutate({
      data: {
        cropId,
        areaAcres: acres,
        irrigation,
        season,
        fertiliser,
        district: district.trim().slice(0, 80),
        soilType,
        lang,
        ...(report
          ? { ph: report.ph, nitrogen: report.nitrogen_kg_ha, phosphorus: report.phosphorus_kg_ha, potassium: report.potassium_kg_ha }
          : {}),
      },
    });
  };

  return (
    <Page>
      <PageHeading
        title={L("AI Yield Prediction", "AI దిగుబడి అంచనా")}
        subtitle={L("Choose a crop and tell us about your farm. We estimate how much it may yield.", "ఒక పంటను ఎంచుకుని మీ పొలం వివరాలు చెప్పండి. ఎంత దిగుబడి రావచ్చో అంచనా వేస్తాం.")}
      />
      <div className="grid gap-8 lg:grid-cols-2">
        <form onSubmit={submit} className="space-y-4 rounded-3xl border bg-card p-6">
          <SelectField
            label={L("Crop", "పంట")}
            value={cropId}
            onChange={setCropId}
            placeholder={L("Choose a crop", "పంటను ఎంచుకోండి")}
            options={crops.map((c) => ({ value: c.id, label: L(c.en, c.te) }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={L("Land area (acres)", "భూమి విస్తీర్ణం (ఎకరాలు)")} htmlFor="area">
              <Input id="area" inputMode="decimal" value={area} maxLength={8} onChange={(e) => setArea(e.target.value)} className="h-12 text-base" />
            </Field>
            <Field label={L("District", "జిల్లా")} htmlFor="district">
              <Input id="district" value={district} maxLength={80} onChange={(e) => setDistrict(e.target.value)} className="h-12 text-base" />
            </Field>
          </div>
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
              { value: "irrigated", label: L("I have irrigation", "సాగునీరు ఉంది") },
              { value: "rainfed", label: L("Rain only", "వర్షాధారం") },
            ]}
          />
          <SelectField
            label={L("Fertiliser use", "ఎరువుల వాడకం")}
            value={fertiliser}
            onChange={(v) => setFertiliser(v as FertiliserUse)}
            options={[
              { value: "recommended", label: L("Full recommended dose", "సిఫార్సు చేసిన పూర్తి మోతాదు") },
              { value: "less", label: L("Less than recommended", "సిఫార్సు కంటే తక్కువ") },
              { value: "none", label: L("No fertiliser", "ఎరువులు వాడను") },
            ]}
          />
          <SelectField
            label={L("Soil type", "మట్టి రకం")}
            value={soilType}
            onChange={setSoilType}
            options={[
              { value: "black", label: L("Black soil", "నల్ల రేగడి") },
              { value: "red", label: L("Red soil", "ఎర్ర నేల") },
              { value: "alluvial", label: L("Alluvial (river) soil", "ఒండ్రు నేల") },
              { value: "sandy", label: L("Sandy soil", "ఇసుక నేల") },
              { value: "unknown", label: L("I do not know", "నాకు తెలియదు") },
            ]}
          />
          {report && withReport && (
            <p className="rounded-xl bg-secondary px-4 py-3 text-sm text-secondary-foreground">
              {L(`Your soil report ${withReport.request_code} will be used.`, `మీ మట్టి నివేదిక ${withReport.request_code} ఉపయోగించబడుతుంది.`)}
            </p>
          )}
          <Button type="submit" size="lg" disabled={mutation.isPending} className="h-14 w-full text-lg">
            <Sparkles className="h-5 w-5" />
            {mutation.isPending ? L("Estimating… this can take a minute", "అంచనా వేస్తున్నాం… ఒక నిమిషం పట్టవచ్చు") : L("Estimate yield", "దిగుబడి అంచనా వేయి")}
          </Button>
        </form>

        <section aria-live="polite">
          {!result ? (
            <p className="rounded-3xl border border-dashed bg-card p-8 text-lg text-muted-foreground">
              {mutation.isPending
                ? L("The AI is studying your details…", "AI మీ వివరాలను పరిశీలిస్తోంది…")
                : L("Your estimated yield will appear here.", "మీ దిగుబడి అంచనా ఇక్కడ కనిపిస్తుంది.")}
            </p>
          ) : (
            <div className="rounded-3xl bg-primary p-6 text-primary-foreground shadow-soft sm:p-8">
              <p className="text-lg opacity-90">{L(result.cropEn, result.cropTe)}</p>
              <p className="mt-1 text-sm opacity-90">{L("Estimated total yield", "అంచనా మొత్తం దిగుబడి")}</p>
              <p className="font-display text-6xl font-extrabold leading-tight">
                {result.total} <span className="text-2xl">{L("quintals", "క్వింటాళ్లు")}</span>
              </p>
              <p className="opacity-90">
                {L(`Likely between ${result.low} and ${result.high} quintals`, `${result.low} నుండి ${result.high} క్వింటాళ్ల మధ్య ఉండవచ్చు`)} ·{" "}
                {result.perAcre} {L("per acre", "ఎకరానికి")}
              </p>
              <p className="mt-4">{result.explanation}</p>
              {result.tips.length > 0 && (
                <ul className="mt-4 list-disc space-y-1 pl-6">
                  {result.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-sm opacity-80">
                {result.source === "ai"
                  ? L("Estimated by AI. Real yield depends on weather, pests and care.", "AI అంచనా. అసలు దిగుబడి వాతావరణం, తెగుళ్లు, సంరక్షణపై ఆధారపడి ఉంటుంది.")
                  : L("The AI was not available, so this is a standard estimate.", "AI అందుబాటులో లేదు, కాబట్టి ఇది సాధారణ అంచనా.")}
              </p>
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}
