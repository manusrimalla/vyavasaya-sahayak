import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { one, SelectField } from "@/components/FormParts";
import { Page, PageHeading, RouteError, RouteNotFound } from "@/components/PageParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { adminAccountsQueryOptions, adminOverviewQueryOptions, centresQueryOptions, meQueryOptions } from "@/lib/queries";
import { statusSteps } from "@/lib/soil";

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => {
    const q = s["q"];
    return typeof q === "string" && q.trim() ? { q: q.trim().slice(0, 60) } : {};
  },
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQueryOptions);
    if (!me?.roles.includes("admin")) throw redirect({ to: "/dashboard" });
    await Promise.all([
      context.queryClient.ensureQueryData(adminOverviewQueryOptions),
      context.queryClient.ensureQueryData(centresQueryOptions),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Admin Dashboard — Vyavasaya Sahayak" },
      { name: "description", content: "Administrators manage farmer accounts, RBK centres and staff, assign soil-testing requests and monitor activity." },
      { property: "og:title", content: "Admin Dashboard — Vyavasaya Sahayak" },
      { property: "og:description", content: "Administrators manage farmer accounts, RBK centres and staff, assign soil-testing requests and monitor activity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: AdminDashboard,
});

const NO_CENTRE = "none";

function AdminDashboard() {
  const { L, lang } = useI18n();
  const queryClient = useQueryClient();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: me } = useSuspenseQuery(meQueryOptions);
  const { data: overview } = useSuspenseQuery(adminOverviewQueryOptions);
  const { data: centres } = useSuspenseQuery(centresQueryOptions);
  const accounts = useQuery(adminAccountsQueryOptions(search.q ?? ""));
  const [term, setTerm] = useState(search.q ?? "");
  const [centre, setCentre] = useState({ name: "", village: "", mandal: "", district: "", phone: "" });
  const failed = L("Could not save. Please try again.", "సేవ్ చేయలేకపోయాం. మళ్లీ ప్రయత్నించండి.");

  const done = async (error: { message: string } | null, keys: string[][]) => {
    if (error) {
      console.error(error.message);
      toast.error(failed);
      return;
    }
    toast.success(L("Saved.", "సేవ్ అయింది."));
    await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  };

  const addCentre = async (e: FormEvent) => {
    e.preventDefault();
    if (!centre.name.trim()) {
      toast.error(L("Enter the centre name.", "కేంద్రం పేరు నమోదు చేయండి."));
      return;
    }
    const { error } = await supabase.from("rbk_centres").insert({
      name: centre.name.trim().slice(0, 100),
      village: centre.village.trim().slice(0, 100),
      mandal: centre.mandal.trim().slice(0, 100),
      district: centre.district.trim().slice(0, 100),
      phone: centre.phone.replace(/[^\d+ ]/g, "").slice(0, 20),
    });
    if (!error) setCentre({ name: "", village: "", mandal: "", district: "", phone: "" });
    await done(error, [["centres"], ["admin"]]);
  };

  const removeCentre = async (id: string, name: string) => {
    if (!window.confirm(L(`Remove ${name}? Its requests become unassigned.`, `${name} తొలగించాలా? దాని అభ్యర్థనలు కేటాయించనివిగా మారతాయి.`))) return;
    const { error } = await supabase.from("rbk_centres").delete().eq("id", id);
    await done(error, [["centres"], ["admin"], ["soil-requests"]]);
  };

  /** Makes an account RBK staff at a centre, or a plain farmer when the centre is "none". */
  const setStaffCentre = async (userId: string, centreId: string) => {
    if (centreId === NO_CENTRE) {
      const a = await supabase.from("rbk_staff").delete().eq("user_id", userId);
      const b = a.error ? a : await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", "rbk_staff");
      await done(b.error, [["admin"]]);
      return;
    }
    const a = await supabase.from("user_roles").upsert({ user_id: userId, role: "rbk_staff" }, { onConflict: "user_id,role", ignoreDuplicates: true });
    const b = a.error ? a : await supabase.from("rbk_staff").upsert({ user_id: userId, centre_id: centreId }, { onConflict: "user_id" });
    await done(b.error, [["admin"]]);
  };

  const setAdmin = async (userId: string, makeAdmin: boolean) => {
    const res = makeAdmin
      ? await supabase.from("user_roles").upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role", ignoreDuplicates: true })
      : await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", "admin");
    await done(res.error, [["admin"]]);
  };

  const stat = (label: string, value: number) => (
    <div className="rounded-2xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-display text-4xl font-extrabold text-primary-deep">{value}</p>
    </div>
  );
  const box = (key: keyof typeof centre, label: string) => (
    <Input
      aria-label={label}
      placeholder={label}
      value={centre[key]}
      maxLength={100}
      onChange={(e) => setCentre((c) => ({ ...c, [key]: e.target.value }))}
      className="h-11"
    />
  );

  return (
    <Page>
      <PageHeading
        title={L("Admin Dashboard", "అడ్మిన్ డాష్‌బోర్డ్")}
        subtitle={L("Manage accounts, RBK centres and staff, and watch what is happening.", "ఖాతాలు, ఆర్బీకే కేంద్రాలు, సిబ్బందిని నిర్వహించండి; జరుగుతున్నది గమనించండి.")}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stat(L("Accounts", "ఖాతాలు"), overview.accounts)}
        {stat(L("Soil requests", "మట్టి అభ్యర్థనలు"), overview.requests)}
        {stat(L("Reports uploaded", "అప్‌లోడ్ అయిన నివేదికలు"), overview.reports)}
        {stat(L("RBK centres", "ఆర్బీకే కేంద్రాలు"), overview.centres)}
      </div>
      <Button asChild size="lg" className="mt-5">
        <Link to="/rbk">{L("View and assign soil-testing requests", "మట్టి పరీక్ష అభ్యర్థనలు చూడు, కేటాయించు")}</Link>
      </Button>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-extrabold text-primary-deep">{L("Accounts and RBK staff", "ఖాతాలు మరియు ఆర్బీకే సిబ్బంది")}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void navigate({ to: ".", search: term.trim() ? { q: term.trim() } : {} });
          }}
          className="mt-3 flex max-w-lg gap-2"
        >
          <Input
            aria-label={L("Search accounts", "ఖాతాలు వెతుకు")}
            placeholder={L("Search by name, mobile or village", "పేరు, మొబైల్ లేదా గ్రామంతో వెతకండి")}
            value={term}
            maxLength={60}
            onChange={(e) => setTerm(e.target.value)}
            className="h-11"
          />
          <Button type="submit" className="h-11">
            {L("Search", "వెతుకు")}
          </Button>
        </form>
        {accounts.isPending ? (
          <p className="mt-4 text-muted-foreground">{L("Loading…", "లోడ్ అవుతోంది…")}</p>
        ) : accounts.isError ? (
          <p className="mt-4 text-destructive">{L("Could not load accounts.", "ఖాతాలు లోడ్ కాలేదు.")}</p>
        ) : accounts.data.length === 0 ? (
          <p className="mt-4 text-muted-foreground">{L("No accounts found.", "ఖాతాలు కనబడలేదు.")}</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {accounts.data.map((a) => {
              const isAdmin = a.roles.includes("admin");
              return (
                <li key={a.id} className="grid gap-3 rounded-2xl border bg-card p-4 md:grid-cols-[1.2fr_1.2fr_auto] md:items-end">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-semibold">{a.full_name || "—"}</p>
                    <p className="text-sm text-muted-foreground">
                      {a.mobile} · {[a.village, a.district].filter(Boolean).join(", ")}
                    </p>
                    <p className="mt-1 text-sm font-medium text-primary">
                      {isAdmin ? L("Admin", "అడ్మిన్") : a.roles.includes("rbk_staff") ? L("RBK staff", "ఆర్బీకే సిబ్బంది") : L("Farmer", "రైతు")}
                    </p>
                  </div>
                  <SelectField
                    label={L("RBK staff at", "ఆర్బీకే సిబ్బందిగా")}
                    value={a.centreId ?? NO_CENTRE}
                    onChange={(v) => void setStaffCentre(a.id, v)}
                    options={[
                      { value: NO_CENTRE, label: L("Not staff (farmer)", "సిబ్బంది కాదు (రైతు)") },
                      ...centres.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                  />
                  <Button variant="outline" className="h-12" disabled={a.id === me?.id} onClick={() => void setAdmin(a.id, !isAdmin)}>
                    {isAdmin ? L("Remove admin", "అడ్మిన్ తొలగించు") : L("Make admin", "అడ్మిన్‌గా చేయి")}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-extrabold text-primary-deep">{L("RBK centres", "ఆర్బీకే కేంద్రాలు")}</h2>
        <form onSubmit={(e) => void addCentre(e)} className="mt-3 grid gap-2 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6">
          {box("name", L("Centre name", "కేంద్రం పేరు"))}
          {box("village", L("Village", "గ్రామం"))}
          {box("mandal", L("Mandal", "మండలం"))}
          {box("district", L("District", "జిల్లా"))}
          {box("phone", L("Phone", "ఫోన్"))}
          <Button type="submit" className="h-11">
            {L("Add centre", "కేంద్రం చేర్చు")}
          </Button>
        </form>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {centres.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-3 rounded-2xl border bg-card p-4">
              <div className="min-w-0">
                <p className="truncate font-semibold">{c.name}</p>
                <p className="text-sm text-muted-foreground">{[c.village, c.mandal, c.district].filter(Boolean).join(", ")}</p>
                {c.phone && <p className="text-sm">{c.phone}</p>}
              </div>
              <button
                type="button"
                onClick={() => void removeCentre(c.id, c.name)}
                aria-label={L(`Remove ${c.name}`, `${c.name} తొలగించు`)}
                className="shrink-0 rounded-md p-2 text-destructive hover:bg-muted"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-extrabold text-primary-deep">{L("Recent activity", "ఇటీవలి కార్యకలాపాలు")}</h2>
        {overview.activity.length === 0 ? (
          <p className="mt-3 text-muted-foreground">{L("Nothing has happened yet.", "ఇంకా ఏమీ జరగలేదు.")}</p>
        ) : (
          <ul className="mt-3 divide-y rounded-2xl border bg-card">
            {overview.activity.map((u) => {
              const step = statusSteps.find((s) => s.status === u.status);
              const req = one(u.request);
              return (
                <li key={u.id} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
                  <span>
                    <span className="font-semibold">{req?.request_code ?? "—"}</span> · {step ? L(step.en, step.te) : u.status}
                    {req?.village ? ` · ${req.village}` : ""}
                  </span>
                  <span className="text-sm text-muted-foreground">{new Date(u.created_at).toLocaleString(lang === "te" ? "te-IN" : "en-IN")}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Page>
  );
}
