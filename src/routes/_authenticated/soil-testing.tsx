import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Field, SelectField, toNumber } from "@/components/FormParts";
import { Page, PageHeading, RouteError, RouteNotFound } from "@/components/PageParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceField } from "@/components/VoiceField";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { centresQueryOptions, meQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/soil-testing")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(meQueryOptions),
      context.queryClient.ensureQueryData(centresQueryOptions),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Request Soil Testing — Vyavasaya Sahayak" },
      { name: "description", content: "Request a soil test through your RBK: enter land details or upload an existing soil report." },
      { property: "og:title", content: "Request Soil Testing — Vyavasaya Sahayak" },
      { property: "og:description", content: "Request a soil test through your RBK: enter land details or upload an existing soil report." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SoilTesting,
});

const NO_CENTRE = "none";

function SoilTesting() {
  const { L } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me } = useSuspenseQuery(meQueryOptions);
  const { data: centres } = useSuspenseQuery(centresQueryOptions);

  const [village, setVillage] = useState(me?.profile?.village ?? "");
  const [mandal, setMandal] = useState(me?.profile?.mandal ?? "");
  const [district, setDistrict] = useState(me?.profile?.district ?? "");
  const [survey, setSurvey] = useState("");
  const [area, setArea] = useState("");
  const [crop, setCrop] = useState("");
  const [soilType, setSoilType] = useState("");
  const [irrigation, setIrrigation] = useState("");
  const [centreId, setCentreId] = useState(NO_CENTRE);
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!me) return;
    if (!village.trim()) {
      toast.error(L("Enter the village where your land is.", "మీ భూమి ఉన్న గ్రామం నమోదు చేయండి."));
      return;
    }
    const acres = toNumber(area);
    if (area.trim() && (acres == null || acres <= 0 || acres > 1000)) {
      toast.error(L("Enter the land area in acres as a number.", "భూమి విస్తీర్ణాన్ని ఎకరాల్లో సంఖ్యగా నమోదు చేయండి."));
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      toast.error(L("The file is too big. Maximum is 10 MB.", "ఫైల్ చాలా పెద్దది. గరిష్ఠం 10 MB."));
      return;
    }
    setBusy(true);
    try {
      let reportPath: string | null = null;
      if (file) {
        const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
        reportPath = `${me.id}/${crypto.randomUUID()}-${safe}`;
        const up = await supabase.storage.from("soil-reports").upload(reportPath, file);
        if (up.error) throw new Error(up.error.message);
      }
      const { data, error } = await supabase
        .from("soil_requests")
        .insert({
          farmer_id: me.id,
          centre_id: centreId === NO_CENTRE ? null : centreId,
          village: village.trim().slice(0, 100),
          mandal: mandal.trim().slice(0, 100),
          district: district.trim().slice(0, 100),
          survey_number: survey.trim().slice(0, 50),
          land_area_acres: acres ?? null,
          current_crop: crop.trim().slice(0, 80),
          soil_type: soilType,
          irrigation,
          notes: notes.trim().slice(0, 1000),
          existing_report_path: reportPath,
        })
        .select("id, request_code")
        .single();
      if (error) throw new Error(error.message);
      await queryClient.invalidateQueries({ queryKey: ["soil-requests"] });
      toast.success(L(`Request sent. Your request ID is ${data.request_code}.`, `అభ్యర్థన పంపబడింది. మీ అభ్యర్థన ఐడీ ${data.request_code}.`));
      await navigate({ to: "/soil-requests/$id", params: { id: data.id } });
    } catch (err) {
      console.error(err);
      toast.error(L("Could not send the request. Please try again.", "అభ్యర్థన పంపలేకపోయాం. మళ్లీ ప్రయత్నించండి."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page narrow>
      <PageHeading
        title={L("Soil Testing", "మట్టి పరీక్ష")}
        subtitle={L(
          "Tell us about your land. Your RBK will collect a sample and send it to the lab.",
          "మీ భూమి గురించి చెప్పండి. మీ ఆర్బీకే నమూనా సేకరించి ల్యాబ్‌కు పంపుతుంది.",
        )}
      />
      <form onSubmit={(e) => void submit(e)} className="space-y-5 rounded-3xl border bg-card p-6 sm:p-8">
        <Field label={L("Village of the land", "భూమి ఉన్న గ్రామం")} htmlFor="village">
          <VoiceField id="village" value={village} onValueChange={setVillage} maxLength={100} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={L("Mandal", "మండలం")} htmlFor="mandal">
            <Input id="mandal" value={mandal} maxLength={100} onChange={(e) => setMandal(e.target.value)} className="h-12 text-base" />
          </Field>
          <Field label={L("District", "జిల్లా")} htmlFor="district">
            <Input id="district" value={district} maxLength={100} onChange={(e) => setDistrict(e.target.value)} className="h-12 text-base" />
          </Field>
          <Field label={L("Survey number (if known)", "సర్వే నంబర్ (తెలిస్తే)")} htmlFor="survey">
            <Input id="survey" value={survey} maxLength={50} onChange={(e) => setSurvey(e.target.value)} className="h-12 text-base" />
          </Field>
          <Field label={L("Land area (acres)", "భూమి విస్తీర్ణం (ఎకరాలు)")} htmlFor="area">
            <Input id="area" inputMode="decimal" value={area} maxLength={8} onChange={(e) => setArea(e.target.value)} className="h-12 text-base" />
          </Field>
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
          <SelectField
            label={L("Water source", "నీటి వసతి")}
            value={irrigation}
            onChange={setIrrigation}
            options={[
              { value: "canal", label: L("Canal", "కాలువ") },
              { value: "borewell", label: L("Borewell", "బోరు బావి") },
              { value: "tank", label: L("Tank or pond", "చెరువు") },
              { value: "rainfed", label: L("Rain only", "వర్షాధారం") },
            ]}
          />
        </div>
        <Field label={L("Crop grown now or last season", "ఇప్పుడు లేదా గత సీజన్‌లో వేసిన పంట")} htmlFor="crop">
          <VoiceField id="crop" value={crop} onValueChange={setCrop} maxLength={80} />
        </Field>
        <SelectField
          label={L("Your RBK centre", "మీ ఆర్బీకే కేంద్రం")}
          value={centreId}
          onChange={setCentreId}
          options={[
            { value: NO_CENTRE, label: L("I do not know — please choose for me", "నాకు తెలియదు — మీరే ఎంచుకోండి") },
            ...centres.map((c) => ({ value: c.id, label: `${c.name} — ${c.mandal}, ${c.district}` })),
          ]}
        />
        <Field
          label={L("Old soil report (if you have one)", "పాత మట్టి నివేదిక (ఉంటే)")}
          htmlFor="report"
          hint={L("Photo or PDF, up to 10 MB. Leave empty if you have none.", "ఫోటో లేదా PDF, 10 MB వరకు. లేకపోతే ఖాళీగా వదిలేయండి.")}
        >
          <Input
            id="report"
            type="file"
            accept="application/pdf,image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="h-12 text-base file:mr-3 file:font-semibold"
          />
        </Field>
        <Field label={L("Anything else to tell the RBK", "ఆర్బీకేకు చెప్పదలచినది ఏదైనా")} htmlFor="notes">
          <VoiceField id="notes" multiline value={notes} onValueChange={setNotes} maxLength={1000} />
        </Field>
        <Button type="submit" size="lg" disabled={busy} className="h-14 w-full text-lg">
          {busy ? L("Sending…", "పంపుతున్నాం…") : L("Send soil-testing request", "మట్టి పరీక్ష అభ్యర్థన పంపు")}
        </Button>
      </form>
    </Page>
  );
}
