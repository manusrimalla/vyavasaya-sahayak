import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { FileText, Phone } from "lucide-react";
import { toast } from "sonner";
import { Field, one, SelectField, toNumber } from "@/components/FormParts";
import { Page, PageHeading, RouteError, RouteNotFound } from "@/components/PageParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { centresQueryOptions, meQueryOptions, staffRequestsQueryOptions } from "@/lib/queries";
import { statusSteps, type RequestStatus } from "@/lib/soil";
import { openSoilFile, uploadSoilFile } from "@/lib/soil-files";

export const Route = createFileRoute("/_authenticated/rbk")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQueryOptions);
    const isAdmin = me?.roles.includes("admin") ?? false;
    if (!me || !(isAdmin || me.roles.includes("rbk_staff"))) throw redirect({ to: "/dashboard" });
    await Promise.all([
      context.queryClient.ensureQueryData(staffRequestsQueryOptions(isAdmin ? null : (me.centreId ?? "00000000-0000-0000-0000-000000000000"))),
      context.queryClient.ensureQueryData(centresQueryOptions),
    ]);
  },
  head: () => ({
    meta: [
      { title: "RBK Staff Dashboard — Vyavasaya Sahayak" },
      { name: "description", content: "RBK staff view farmer soil-testing requests, contact farmers, update status and upload soil reports." },
      { property: "og:title", content: "RBK Staff Dashboard — Vyavasaya Sahayak" },
      { property: "og:description", content: "RBK staff view farmer soil-testing requests, contact farmers, update status and upload soil reports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: RbkDashboard,
});

const NO_CENTRE = "none";

function RbkDashboard() {
  const { L } = useI18n();
  const { data: me } = useSuspenseQuery(meQueryOptions);
  const isAdmin = me?.roles.includes("admin") ?? false;
  const centreId = isAdmin ? null : (me?.centreId ?? "00000000-0000-0000-0000-000000000000");
  const { data: requests } = useSuspenseQuery(staffRequestsQueryOptions(centreId));
  const { data: centres } = useSuspenseQuery(centresQueryOptions);
  const [filter, setFilter] = useState("open");
  const myCentre = centres.find((c) => c.id === me?.centreId);

  const shown = requests.filter((r) =>
    filter === "all" ? true : filter === "open" ? r.status !== "report_ready" : r.status === filter,
  );

  return (
    <Page>
      <PageHeading
        title={L("RBK Staff Dashboard", "ఆర్బీకే సిబ్బంది డాష్‌బోర్డ్")}
        subtitle={
          isAdmin
            ? L("All soil-testing requests from every centre.", "అన్ని కేంద్రాల మట్టి పరీక్ష అభ్యర్థనలు.")
            : myCentre
              ? `${myCentre.name} — ${myCentre.mandal}, ${myCentre.district}`
              : L("You are not assigned to an RBK centre yet. Ask the administrator.", "మీకు ఇంకా ఆర్బీకే కేంద్రం కేటాయించలేదు. నిర్వాహకుడిని అడగండి.")
        }
      />
      <div className="max-w-xs">
        <SelectField
          label={L("Show", "చూపు")}
          value={filter}
          onChange={setFilter}
          options={[
            { value: "open", label: L("Open requests", "పెండింగ్ అభ్యర్థనలు") },
            { value: "all", label: L("All requests", "అన్ని అభ్యర్థనలు") },
            ...statusSteps.map((s) => ({ value: s.status, label: L(s.en, s.te) })),
          ]}
        />
      </div>
      {shown.length === 0 ? (
        <p className="mt-6 rounded-2xl border bg-card p-6 text-lg">{L("No requests here.", "ఇక్కడ అభ్యర్థనలు లేవు.")}</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {shown.map((r) => (
            <RequestCard key={r.id} request={r} isAdmin={isAdmin} centres={centres} />
          ))}
        </ul>
      )}
    </Page>
  );
}

type StaffRequest = Awaited<ReturnType<NonNullable<ReturnType<typeof staffRequestsQueryOptions>["queryFn"]>>>[number];
type Centre = Awaited<ReturnType<NonNullable<(typeof centresQueryOptions)["queryFn"]>>>[number];

function RequestCard({ request, isAdmin, centres }: { request: StaffRequest; isAdmin: boolean; centres: Centre[] }) {
  const { L, lang } = useI18n();
  const queryClient = useQueryClient();
  const farmer = one(request.farmer);
  const hasReport = one(request.report) !== null;
  const [status, setStatus] = useState<RequestStatus>(request.status);
  const [note, setNote] = useState(request.staff_note);
  const [showReport, setShowReport] = useState(false);
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({ ph: "", n: "", p: "", k: "", oc: "", ec: "", remarks: "" });
  const [file, setFile] = useState<File | null>(null);
  const step = statusSteps.find((s) => s.status === request.status);
  const failed = L("Could not save. Please try again.", "సేవ్ చేయలేకపోయాం. మళ్లీ ప్రయత్నించండి.");

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["soil-requests"] });

  const saveStatus = async () => {
    setBusy(true);
    const { error } = await supabase.from("soil_requests").update({ status, staff_note: note.trim().slice(0, 500) }).eq("id", request.id);
    setBusy(false);
    if (error) {
      toast.error(failed);
      return;
    }
    toast.success(L("Status updated. The farmer can see it now.", "స్థితి మార్చబడింది. రైతు ఇప్పుడు చూడగలరు."));
    await refresh();
  };

  const assign = async (centreId: string) => {
    const { error } = await supabase.from("soil_requests").update({ centre_id: centreId === NO_CENTRE ? null : centreId }).eq("id", request.id);
    if (error) {
      toast.error(failed);
      return;
    }
    toast.success(L("Request assigned.", "అభ్యర్థన కేటాయించబడింది."));
    await refresh();
  };

  const saveReport = async () => {
    const ph = toNumber(values.ph);
    const n = toNumber(values.n);
    const p = toNumber(values.p);
    const k = toNumber(values.k);
    if (ph == null || ph < 0 || ph > 14 || n == null || p == null || k == null || n < 0 || p < 0 || k < 0) {
      toast.error(L("Enter pH (0–14), nitrogen, phosphorus and potassium as numbers.", "pH (0–14), నత్రజని, భాస్వరం, పొటాష్ సంఖ్యలుగా నమోదు చేయండి."));
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      toast.error(L("The file is too big. Maximum is 10 MB.", "ఫైల్ చాలా పెద్దది. గరిష్ఠం 10 MB."));
      return;
    }
    setBusy(true);
    try {
      const path = file ? await uploadSoilFile(request.farmer_id, file) : null;
      const { error } = await supabase.from("soil_reports").upsert(
        {
          request_id: request.id,
          ph,
          nitrogen_kg_ha: n,
          phosphorus_kg_ha: p,
          potassium_kg_ha: k,
          organic_carbon_pct: toNumber(values.oc) ?? null,
          ec_ds_m: toNumber(values.ec) ?? null,
          remarks: values.remarks.trim().slice(0, 1000),
          ...(path ? { report_file_path: path } : {}),
        },
        { onConflict: "request_id" },
      );
      if (error) throw new Error(error.message);
      toast.success(L("Soil report saved. The farmer can read it now.", "మట్టి నివేదిక సేవ్ అయింది. రైతు ఇప్పుడు చదవగలరు."));
      setShowReport(false);
      await refresh();
    } catch (err) {
      console.error(err);
      toast.error(failed);
    } finally {
      setBusy(false);
    }
  };

  const numberBox = (key: "ph" | "n" | "p" | "k" | "oc" | "ec", label: string) => (
    <Field label={label} htmlFor={`${request.id}-${key}`}>
      <Input
        id={`${request.id}-${key}`}
        inputMode="decimal"
        maxLength={8}
        value={values[key]}
        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
        className="h-11"
      />
    </Field>
  );

  return (
    <li className="rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl font-bold text-primary-deep">{request.request_code}</p>
          <p className="text-sm text-muted-foreground">
            {new Date(request.created_at).toLocaleDateString(lang === "te" ? "te-IN" : "en-IN")} ·{" "}
            {[request.village, request.mandal, request.district].filter(Boolean).join(", ")}
          </p>
        </div>
        <span
          className={`rounded-full px-4 py-1.5 text-sm font-bold ${
            request.status === "report_ready" ? "bg-primary text-primary-foreground" : "bg-turmeric text-turmeric-foreground"
          }`}
        >
          {step ? L(step.en, step.te) : request.status}
        </span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-muted p-4">
          <p className="text-sm text-muted-foreground">{L("Farmer", "రైతు")}</p>
          <p className="text-lg font-semibold">{farmer?.full_name || "—"}</p>
          {farmer?.mobile && (
            <a href={`tel:${farmer.mobile}`} className="mt-1 inline-flex items-center gap-2 font-semibold text-primary underline">
              <Phone className="h-4 w-4" />
              {L("Call", "ఫోన్ చేయి")} {farmer.mobile}
            </a>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{L("Land area", "విస్తీర్ణం")}</dt>
          <dd>{request.land_area_acres != null ? `${request.land_area_acres} ${L("acres", "ఎకరాలు")}` : "—"}</dd>
          <dt className="text-muted-foreground">{L("Survey no.", "సర్వే నం.")}</dt>
          <dd>{request.survey_number || "—"}</dd>
          <dt className="text-muted-foreground">{L("Crop", "పంట")}</dt>
          <dd>{request.current_crop || "—"}</dd>
          <dt className="text-muted-foreground">{L("Soil / water", "మట్టి / నీరు")}</dt>
          <dd>{[request.soil_type, request.irrigation].filter(Boolean).join(" / ") || "—"}</dd>
          <dt className="text-muted-foreground">{L("Centre", "కేంద్రం")}</dt>
          <dd>{one(request.centre)?.name ?? L("Not assigned", "కేటాయించలేదు")}</dd>
        </dl>
      </div>
      {request.notes && <p className="mt-3 rounded-xl bg-accent px-4 py-2 text-accent-foreground">{request.notes}</p>}
      {request.existing_report_path && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => void openSoilFile(request.existing_report_path ?? "", L("Could not open the file.", "ఫైల్ తెరవలేకపోయాం."))}
        >
          <FileText className="h-4 w-4" />
          {L("Farmer's old report", "రైతు పాత నివేదిక")}
        </Button>
      )}

      {isAdmin && (
        <div className="mt-4 max-w-md">
          <SelectField
            label={L("Assign to RBK centre", "ఆర్బీకే కేంద్రానికి కేటాయించు")}
            value={request.centre_id ?? NO_CENTRE}
            onChange={(v) => void assign(v)}
            options={[
              { value: NO_CENTRE, label: L("Not assigned", "కేటాయించలేదు") },
              ...centres.map((c) => ({ value: c.id, label: `${c.name} — ${c.district}` })),
            ]}
          />
        </div>
      )}

      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1.5fr_auto] md:items-end">
        <SelectField
          label={L("Status", "స్థితి")}
          value={status}
          onChange={(v) => setStatus(v as RequestStatus)}
          options={statusSteps.map((s) => ({ value: s.status, label: L(s.en, s.te) }))}
        />
        <Field label={L("Message to farmer", "రైతుకు సందేశం")} htmlFor={`${request.id}-note`}>
          <Input id={`${request.id}-note`} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className="h-12 text-base" />
        </Field>
        <Button onClick={() => void saveStatus()} disabled={busy} className="h-12">
          {L("Update status", "స్థితి మార్చు")}
        </Button>
      </div>

      <Button variant={hasReport ? "outline" : "secondary"} className="mt-4" onClick={() => setShowReport((s) => !s)}>
        {hasReport ? L("Replace soil report", "మట్టి నివేదిక మార్చు") : L("Upload soil report", "మట్టి నివేదిక అప్‌లోడ్ చేయి")}
      </Button>
      {showReport && (
        <div className="mt-4 space-y-4 rounded-2xl border p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {numberBox("ph", "pH")}
            {numberBox("n", L("Nitrogen (kg/ha)", "నత్రజని (kg/ha)"))}
            {numberBox("p", L("Phosphorus (kg/ha)", "భాస్వరం (kg/ha)"))}
            {numberBox("k", L("Potassium (kg/ha)", "పొటాష్ (kg/ha)"))}
            {numberBox("oc", L("Organic carbon (%)", "సేంద్రియ కర్బనం (%)"))}
            {numberBox("ec", "EC (dS/m)")}
          </div>
          <Field label={L("Lab report file (PDF or photo)", "ల్యాబ్ నివేదిక ఫైల్ (PDF లేదా ఫోటో)")} htmlFor={`${request.id}-file`}>
            <Input id={`${request.id}-file`} type="file" accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="h-11" />
          </Field>
          <Field label={L("Remarks for the farmer", "రైతుకు సూచనలు")} htmlFor={`${request.id}-remarks`}>
            <Textarea
              id={`${request.id}-remarks`}
              value={values.remarks}
              maxLength={1000}
              onChange={(e) => setValues((v) => ({ ...v, remarks: e.target.value }))}
            />
          </Field>
          <Button onClick={() => void saveReport()} disabled={busy}>
            {L("Save soil report", "మట్టి నివేదిక సేవ్ చేయి")}
          </Button>
        </div>
      )}
    </li>
  );
}
