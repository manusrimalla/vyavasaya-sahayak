import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, ShieldCheck } from "lucide-react";
import { Page, RouteError, RouteNotFound } from "@/components/PageParts";
import { useI18n } from "@/lib/i18n";
import { meQueryOptions, myRequestsQueryOptions } from "@/lib/queries";
import { services } from "@/lib/services";
import { statusSteps } from "@/lib/soil";

export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(meQueryOptions),
      context.queryClient.ensureQueryData(myRequestsQueryOptions),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Farmer Dashboard — Vyavasaya Sahayak" },
      { name: "description", content: "All Vyavasaya Sahayak agriculture services in one place for the signed-in farmer." },
      { property: "og:title", content: "Farmer Dashboard — Vyavasaya Sahayak" },
      { property: "og:description", content: "All Vyavasaya Sahayak agriculture services in one place for the signed-in farmer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Dashboard,
});

function Dashboard() {
  const { L } = useI18n();
  const { data: me } = useSuspenseQuery(meQueryOptions);
  const { data: requests } = useSuspenseQuery(myRequestsQueryOptions);
  const latest = requests[0];
  const latestStep = latest ? statusSteps.find((s) => s.status === latest.status) : undefined;
  const isStaff = me?.roles.some((r) => r === "rbk_staff" || r === "admin") ?? false;
  const isAdmin = me?.roles.includes("admin") ?? false;

  return (
    <Page>
      <div className="rounded-3xl bg-primary p-6 text-primary-foreground shadow-soft sm:p-8">
        <p className="text-lg opacity-90">{L("Namaskaram,", "నమస్కారం,")}</p>
        <h1 className="font-display text-4xl font-extrabold">{me?.profile?.full_name || L("Farmer", "రైతు")}</h1>
        <p className="mt-1 opacity-90">
          {[me?.profile?.village, me?.profile?.mandal, me?.profile?.district].filter(Boolean).join(", ")}
        </p>
        <p className="mt-3 text-sm opacity-90">
          {L("Choose a service below, or tap the yellow mic and say its name.", "కింద ఒక సేవను ఎంచుకోండి, లేదా పసుపు మైక్ నొక్కి దాని పేరు చెప్పండి.")}
        </p>
      </div>

      {latest && latestStep && (
        <Link
          to="/soil-requests/$id"
          params={{ id: latest.id }}
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-l-4 border-turmeric bg-accent px-5 py-4 text-accent-foreground"
        >
          <span>
            <span className="block text-sm">{L("Your latest soil request", "మీ తాజా మట్టి పరీక్ష అభ్యర్థన")}</span>
            <span className="font-display text-xl font-bold">
              {latest.request_code} · {L(latestStep.en, latestStep.te)}
            </span>
          </span>
          <span className="font-semibold underline">{L("View", "చూడు")}</span>
        </Link>
      )}

      <h2 className="mt-8 font-display text-2xl font-extrabold text-primary-deep">{L("Services", "సేవలు")}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <Link key={s.to} to={s.to} className="group rounded-2xl border bg-card p-6 transition-shadow hover:shadow-soft">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <s.icon className="h-8 w-8" />
            </span>
            <span className="mt-4 block font-display text-2xl font-bold group-hover:text-primary">{L(s.en, s.te)}</span>
            <span className="mt-1 block text-muted-foreground">{L(s.descEn, s.descTe)}</span>
          </Link>
        ))}
        {isStaff && (
          <Link to="/rbk" className="group rounded-2xl border-2 border-earth/40 bg-card p-6 transition-shadow hover:shadow-soft">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-earth text-primary-foreground">
              <ClipboardList className="h-8 w-8" />
            </span>
            <span className="mt-4 block font-display text-2xl font-bold">{L("RBK Staff Dashboard", "ఆర్బీకే సిబ్బంది డాష్‌బోర్డ్")}</span>
            <span className="mt-1 block text-muted-foreground">{L("Handle farmers' soil-testing requests.", "రైతుల మట్టి పరీక్ష అభ్యర్థనలు నిర్వహించండి.")}</span>
          </Link>
        )}
        {isAdmin && (
          <Link to="/admin" className="group rounded-2xl border-2 border-earth/40 bg-card p-6 transition-shadow hover:shadow-soft">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-earth text-primary-foreground">
              <ShieldCheck className="h-8 w-8" />
            </span>
            <span className="mt-4 block font-display text-2xl font-bold">{L("Admin Dashboard", "అడ్మిన్ డాష్‌బోర్డ్")}</span>
            <span className="mt-1 block text-muted-foreground">{L("Manage accounts, RBK centres and requests.", "ఖాతాలు, ఆర్బీకే కేంద్రాలు, అభ్యర్థనలు నిర్వహించండి.")}</span>
          </Link>
        )}
      </div>
    </Page>
  );
}
