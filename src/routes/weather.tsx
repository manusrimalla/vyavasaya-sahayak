import { useState, type FormEvent } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CloudRain, Droplets, LocateFixed, Thermometer, Wind } from "lucide-react";
import { toast } from "sonner";
import { Page, PageHeading, RouteError, RouteNotFound } from "@/components/PageParts";
import { Button } from "@/components/ui/button";
import { VoiceField } from "@/components/VoiceField";
import { useI18n } from "@/lib/i18n";
import { describeWeather, farmingAdvice, weatherQueryOptions } from "@/lib/weather";

const DEFAULT_PLACE = "Guntur";

export const Route = createFileRoute("/weather")({
  validateSearch: (s: Record<string, unknown>): { place?: string; lat?: number; lon?: number } => {
    const out: { place?: string; lat?: number; lon?: number } = {};
    const place = s["place"];
    const lat = Number(s["lat"]);
    const lon = Number(s["lon"]);
    if (typeof place === "string" && place.trim()) out.place = place.trim().slice(0, 80);
    if (s["lat"] != null && s["lon"] != null && Number.isFinite(lat) && Number.isFinite(lon)) {
      out.lat = lat;
      out.lon = lon;
    }
    return out;
  },
  loaderDeps: ({ search }) => ({ place: search.place ?? DEFAULT_PLACE, lat: search.lat, lon: search.lon }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(weatherQueryOptions(deps)),
  head: () => ({
    meta: [
      { title: "Weather for farmers — Vyavasaya Sahayak" },
      { name: "description", content: "Temperature, rainfall and a 7-day forecast for your village, with simple farming advice in Telugu and English." },
      { property: "og:title", content: "Weather for farmers — Vyavasaya Sahayak" },
      { property: "og:description", content: "Temperature, rainfall and a 7-day forecast for your village, with simple farming advice in Telugu and English." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: WeatherPage,
});

function WeatherPage() {
  const { L, lang } = useI18n();
  const deps = Route.useLoaderDeps();
  const navigate = Route.useNavigate();
  const { data: weather } = useSuspenseQuery(weatherQueryOptions(deps));
  const [place, setPlace] = useState(deps.lat == null ? deps.place : "");

  const search = (e: FormEvent) => {
    e.preventDefault();
    if (place.trim()) void navigate({ to: ".", search: { place: place.trim() } });
  };

  const locate = () => {
    if (!("geolocation" in navigator)) {
      toast.error(L("Location is not available on this device.", "ఈ పరికరంలో లొకేషన్ అందుబాటులో లేదు."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        void navigate({
          to: ".",
          search: {
            place: L("My location", "నా ప్రాంతం"),
            lat: Number(pos.coords.latitude.toFixed(3)),
            lon: Number(pos.coords.longitude.toFixed(3)),
          },
        }),
      () => toast.error(L("Please allow location, or type your village name.", "లొకేషన్‌కు అనుమతి ఇవ్వండి, లేదా మీ గ్రామం పేరు టైప్ చేయండి.")),
    );
  };

  const dayName = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString(lang === "te" ? "te-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short" });

  return (
    <Page>
      <PageHeading
        title={L("Weather", "వాతావరణం")}
        subtitle={L("Temperature and rainfall for your place, to plan your farm work.", "పొలం పనులు ప్రణాళిక చేసుకోవడానికి మీ ప్రాంత ఉష్ణోగ్రత, వర్షపాతం.")}
      />
      <form onSubmit={search} className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <VoiceField
            value={place}
            onValueChange={setPlace}
            maxLength={80}
            aria-label={L("Village or town", "గ్రామం లేదా పట్టణం")}
            placeholder={L("Type or say your village or town", "మీ గ్రామం లేదా పట్టణం టైప్ చేయండి లేదా చెప్పండి")}
          />
        </div>
        <Button type="submit" size="lg" className="h-12">
          {L("Show weather", "వాతావరణం చూపు")}
        </Button>
        <Button type="button" size="lg" variant="outline" className="h-12" onClick={locate}>
          <LocateFixed className="h-5 w-5" />
          {L("Use my location", "నా లొకేషన్ వాడు")}
        </Button>
      </form>

      {!weather ? (
        <p className="mt-8 rounded-2xl border bg-card p-6 text-lg">
          {L(`We could not find "${deps.place}". Try the nearest town or your district name.`, `"${deps.place}" కనబడలేదు. దగ్గరలోని పట్టణం లేదా జిల్లా పేరు ప్రయత్నించండి.`)}
        </p>
      ) : (
        <>
          <section className="mt-8 rounded-3xl bg-primary p-6 text-primary-foreground shadow-soft sm:p-8">
            <p className="text-lg opacity-90">{weather.place}</p>
            <div className="mt-2 flex flex-wrap items-end gap-x-8 gap-y-3">
              <p className="font-display text-7xl font-extrabold leading-none">{Math.round(weather.temperature)}°C</p>
              <p className="pb-2 text-2xl font-semibold">{L(describeWeather(weather.code).en, describeWeather(weather.code).te)}</p>
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="flex items-center gap-3">
                <CloudRain className="h-6 w-6" />
                <div>
                  <dt className="text-sm opacity-80">{L("Rain today", "ఈరోజు వర్షం")}</dt>
                  <dd className="text-xl font-bold">{weather.days[0]?.rainMm ?? 0} mm</dd>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Droplets className="h-6 w-6" />
                <div>
                  <dt className="text-sm opacity-80">{L("Humidity", "తేమ")}</dt>
                  <dd className="text-xl font-bold">{weather.humidity}%</dd>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Wind className="h-6 w-6" />
                <div>
                  <dt className="text-sm opacity-80">{L("Wind", "గాలి")}</dt>
                  <dd className="text-xl font-bold">{Math.round(weather.wind)} km/h</dd>
                </div>
              </div>
            </dl>
          </section>

          <section className="mt-8">
            <h2 className="font-display text-2xl font-extrabold text-primary-deep">{L("What to do on the farm", "పొలంలో ఏమి చేయాలి")}</h2>
            <ul className="mt-3 space-y-2">
              {farmingAdvice(weather).map((a) => (
                <li key={a.en} className="rounded-xl border-l-4 border-turmeric bg-accent px-4 py-3 text-accent-foreground">
                  {L(a.en, a.te)}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-8">
            <h2 className="font-display text-2xl font-extrabold text-primary-deep">{L("Next 7 days", "రాబోయే 7 రోజులు")}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {weather.days.map((d) => (
                <div key={d.date} className="rounded-2xl border bg-card p-4">
                  <p className="font-semibold">{dayName(d.date)}</p>
                  <p className="text-sm text-muted-foreground">{L(describeWeather(d.code).en, describeWeather(d.code).te)}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-lg font-bold">
                    <Thermometer className="h-5 w-5 text-earth" />
                    {Math.round(d.max)}° / {Math.round(d.min)}°
                  </p>
                  <p className="flex items-center gap-1.5 text-sm">
                    <CloudRain className="h-4 w-4 text-primary" />
                    {d.rainMm} mm · {d.rainChance}%
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </Page>
  );
}
