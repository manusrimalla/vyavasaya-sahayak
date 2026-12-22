import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check, FileText, Phone } from "lucide-react";
import { toast } from "sonner";
import { one } from "@/components/FormParts";
import { Page, RouteError, RouteNotFound } from "@/components/PageParts";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { requestDetailQueryOptions } from "@/lib/queries";
import { explainSoil, statusIndex, statusSteps } from "@/lib/soil";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/_authenticated/soil-requests/$id")({
  loader: async ({ context, params }) => {
    if (!UUID.test(params.id)) throw notFound();
    const data = await context.queryClient.ensureQueryData(requestDetailQueryOptions(params.id));
    if (!data) throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Soil Request & Report — Vyavasaya Sahayak" },
      { name: "description", content: "Progress of a soil-testing request and the soil report explained in simple Telugu and English." },
      { property: "og:title", content: "Soil Request & Report — Vyavasaya Sahayak" },
      { property: "og:description", content: "Progress of a soil-testing request and the soil report explained in simple Telugu and English." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: RequestDetail,
});

export async function openSoilFile(path: string, failMessage: string) {
  const { data, error } = await supabase.storage.from("soil-reports").createSignedUrl(path, 600);
  if (error || !data) {
    toast.error(failMessage);
    return;
  }
  window.open(data.signedUrl, "_blank", "noopener");
}

function RequestDetail() {
  const { L, lang } = useI18n();
  const { id } = Route.useParams();
  const { data: request } = useSuspenseQuery(requestDetailQueryOptions(id));
  if (!request) return <RouteNotFound />;

  const centre = one(request.centre);
  const report = one(request.report);
  const current = statusIndex(request.status);
  const fileFail = L("Could not open the file.", "ఫైల్ తెరవలేకపోయాం.");
  const when = (iso: string) =>
    new Date(iso).toLocaleString(lang === "te" ? "te-IN" : "en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <Page narrow>
      <Link to="/soil-requests" className="text-sm font-semibold text-primary underline">
        {L("← All my requests", "← నా అభ్యర్థనలన్నీ")}
      </Link>
      <div className="mt-3 rounded-3xl bg-primary p-6 text-primary-foreground shadow-soft">
        <p className="text-sm opacity-90">{L("Request ID", "అభ్యర్థన ఐడీ")}</p>
        <h1 className="font-display text-4xl font-extrabold">{request.request_code}</h1>
        <p className="mt-1 opacity-90">
          {[request.village, request.mandal, request.district].filter(Boolean).join(", ")}
          {request.land_area_acres != null ? ` · ${request.land_area_acres} ${L("acres", "ఎకరాలు")}` : ""}
        </p>
      </div>

      <section className="mt-6 rounded-3xl border bg-card p-6">
        <h2 className="font-display text-2xl font-extrabold text-primary-deep">{L("Progress", "పురోగతి")}</h2>
        <ol className="mt-4 space-y-0">
          {statusSteps.map((step, i) => {
            const done = i <= current;
            const update = [...request.updates].reverse().find((u) => u.status === step.status);
            return (
              <li key={step.status} className="relative flex gap-4 pb-6 last:pb-0">
                {i < statusSteps.length - 1 && (
                  <span className={`absolute left-[15px] top-8 h-full w-0.5 ${i < current ? "bg-primary" : "bg-border"}`} />
                )}
                <span
                  className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 ${
                    done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className={`text-lg font-semibold ${done ? "" : "text-muted-foreground"}`}>{L(step.en, step.te)}</p>
                  {update && <p className="text-sm text-muted-foreground">{when(update.created_at)}</p>}
                  {update?.note && <p className="mt-1 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">{update.note}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-6 rounded-3xl border bg-card p-6">
        <h2 className="font-display text-2xl font-extrabold text-primary-deep">{L("Your RBK", "మీ ఆర్బీకే")}</h2>
        {centre ? (
          <div className="mt-2">
            <p className="text-lg font-semibold">{centre.name}</p>
            <p className="text-muted-foreground">{[centre.village, centre.district].filter(Boolean).join(", ")}</p>
            {centre.phone && (
              <a href={`tel:${centre.phone}`} className="mt-2 inline-flex items-center gap-2 font-semibold text-primary underline">
                <Phone className="h-4 w-4" />
                {centre.phone}
              </a>
            )}
          </div>
        ) : (
          <p className="mt-2 text-muted-foreground">
            {L("Your request will be sent to the nearest RBK soon.", "మీ అభ్యర్థన త్వరలో దగ్గరలోని ఆర్బీకేకు పంపబడుతుంది.")}
          </p>
        )}
        {request.existing_report_path && (
          <Button variant="outline" className="mt-4" onClick={() => void openSoilFile(request.existing_report_path ?? "", fileFail)}>
            <FileText className="h-4 w-4" />
            {L("Open the old report I uploaded", "నేను అప్‌లోడ్ చేసిన పాత నివేదిక తెరువు")}
          </Button>
        )}
      </section>

      <section className="mt-6 rounded-3xl border bg-card p-6">
        <h2 className="font-display text-2xl font-extrabold text-primary-deep">{L("Soil Report", "మట్టి నివేదిక")}</h2>
        {!report ? (
          <p className="mt-2 text-muted-foreground">
            {L("The report is not ready yet. It will appear here after the lab test.", "నివేదిక ఇంకా సిద్ధం కాలేదు. ల్యాబ్ పరీక్ష తర్వాత ఇక్కడ కనిపిస్తుంది.")}
          </p>
        ) : (
          <>
            <ul className="mt-4 space-y-3">
              {explainSoil({
                ph: report.ph,
                nitrogen: report.nitrogen_kg_ha,
                phosphorus: report.phosphorus_kg_ha,
                potassium: report.potassium_kg_ha,
                organicCarbon: report.organic_carbon_pct,
                ec: report.ec_ds_m,
              }).map((row) => (
                <li
                  key={row.key}
                  className={`rounded-2xl border-l-4 p-4 ${row.tone === "good" ? "border-primary bg-secondary/60" : "border-turmeric bg-accent"}`}
                >
                  <p className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-display text-xl font-bold">{L(row.titleEn, row.titleTe)}</span>
                    <span className="font-semibold">{row.value}</span>
                  </p>
                  <p className="mt-1">{L(row.en, row.te)}</p>
                </li>
              ))}
            </ul>
            {report.remarks && (
              <p className="mt-4 rounded-xl bg-muted px-4 py-3">
                <span className="font-semibold">{L("RBK remarks: ", "ఆర్బీకే సూచనలు: ")}</span>
                {report.remarks}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              {report.report_file_path && (
                <Button variant="outline" onClick={() => void openSoilFile(report.report_file_path ?? "", fileFail)}>
                  <FileText className="h-4 w-4" />
                  {L("Open lab report file", "ల్యాబ్ నివేదిక ఫైల్ తెరువు")}
                </Button>
              )}
              <Button asChild>
                <Link to="/crop-recommendation">{L("See crops for this soil", "ఈ మట్టికి తగిన పంటలు చూడు")}</Link>
              </Button>
            </div>
          </>
        )}
      </section>
    </Page>
  );
}
