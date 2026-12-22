import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { one } from "@/components/FormParts";
import { Page, PageHeading, RouteError, RouteNotFound } from "@/components/PageParts";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { myRequestsQueryOptions } from "@/lib/queries";
import { statusSteps } from "@/lib/soil";

export const Route = createFileRoute("/_authenticated/soil-requests/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(myRequestsQueryOptions),
  head: () => ({
    meta: [
      { title: "My Soil Requests & Reports — Vyavasaya Sahayak" },
      { name: "description", content: "Track each soil-testing request by its request ID and open the soil report when it is ready." },
      { property: "og:title", content: "My Soil Requests & Reports — Vyavasaya Sahayak" },
      { property: "og:description", content: "Track each soil-testing request by its request ID and open the soil report when it is ready." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: MyRequests,
});

function MyRequests() {
  const { L, lang } = useI18n();
  const { data: requests } = useSuspenseQuery(myRequestsQueryOptions);

  return (
    <Page narrow>
      <PageHeading
        title={L("My Soil Requests", "నా మట్టి పరీక్ష అభ్యర్థనలు")}
        subtitle={L("See the progress of each request and open the report when it is ready.", "ప్రతి అభ్యర్థన పురోగతి చూడండి, నివేదిక సిద్ధమైనప్పుడు తెరవండి.")}
      />
      {requests.length === 0 ? (
        <div className="rounded-3xl border bg-card p-8 text-center">
          <p className="text-lg">{L("You have not asked for a soil test yet.", "మీరు ఇంకా మట్టి పరీక్ష కోసం అభ్యర్థించలేదు.")}</p>
          <Button asChild size="lg" className="mt-4 h-14 px-8 text-lg">
            <Link to="/soil-testing">{L("Request soil testing", "మట్టి పరీక్ష కోసం అభ్యర్థించు")}</Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => {
            const step = statusSteps.find((s) => s.status === r.status);
            const ready = r.status === "report_ready";
            return (
              <li key={r.id}>
                <Link
                  to="/soil-requests/$id"
                  params={{ id: r.id }}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5 transition-shadow hover:shadow-soft"
                >
                  <span className="min-w-0">
                    <span className="block font-display text-2xl font-bold text-primary-deep">{r.request_code}</span>
                    <span className="block text-sm text-muted-foreground">
                      {r.village} · {new Date(r.created_at).toLocaleDateString(lang === "te" ? "te-IN" : "en-IN")}
                      {one(r.centre) ? ` · ${one(r.centre)?.name}` : ""}
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-4 py-1.5 text-sm font-bold ${
                      ready ? "bg-primary text-primary-foreground" : "bg-turmeric text-turmeric-foreground"
                    }`}
                  >
                    {step ? L(step.en, step.te) : r.status}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
