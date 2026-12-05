import { useMutation } from "@tanstack/react-query";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Crosshair, Map as MapIcon, Pause, Play, Satellite, Sparkles, Waves } from "lucide-react";
import { Suspense, lazy, useEffect, useState } from "react";

import { ForecastChart } from "@/components/coast/ForecastChart";
import { ImpactCards } from "@/components/coast/ImpactCards";
import { LocationAnalyzer } from "@/components/coast/LocationAnalyzer";
import { REGIONS, type LatLng, type Recommendation } from "@/lib/coast-data";
import { CURRENT_YEAR, START_YEAR } from "@/lib/coast-model";
import { analyzeLocation } from "@/lib/location-analysis.functions";
import { cn } from "@/lib/utils";

const CoastMap = lazy(() => import("@/components/coast/CoastMap"));

const DESCRIPTION =
  "Track shoreline retreat and water loss on the Caspian Sea, Aral Sea, Mediterranean and Great Lakes from 2016 to 2026, with projections to 2035.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CoastSense AI — Coastal change monitoring dashboard" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "CoastSense AI — Coastal change monitoring dashboard" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const YEARS = Array.from({ length: CURRENT_YEAR - START_YEAR + 1 }, (_, i) => START_YEAR + i);

const MAP_BUTTON =
  "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium backdrop-blur-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const PRIORITY_TONE: Record<Recommendation["priority"], string> = {
  Immediate: "border-critical/40 text-critical",
  "Near-term": "border-warn/40 text-warn",
  "Long-term": "border-primary/40 text-primary",
};

function MapFallback() {
  return (
    <div className="grid h-full place-items-center bg-muted/40 text-sm text-muted-foreground">
      Loading map…
    </div>
  );
}

function Index() {
  const [regionId, setRegionId] = useState("caspian");
  const [year, setYear] = useState(CURRENT_YEAR);
  const [playing, setPlaying] = useState(false);
  const [satellite, setSatellite] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [pin, setPin] = useState<LatLng | null>(null);
  const region = REGIONS.find((r) => r.id === regionId) ?? REGIONS[0];

  const analyzeFn = useServerFn(analyzeLocation);
  const analysis = useMutation({
    mutationFn: (point: { lat: number; lng: number }) => analyzeFn({ data: point }),
  });
  const runAnalysis = (lat: number, lng: number) => {
    // One assessment at a time: each one is a paid AI request.
    if (analysis.isPending) return;
    setPin([lat, lng]);
    analysis.mutate({ lat, lng });
  };
  const analysisResult = analysis.isError
    ? ({ ok: false, error: "The analysis could not be completed. Please try again." } as const)
    : analysis.data;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setYear((y) => {
        if (y >= CURRENT_YEAR) {
          setPlaying(false);
          return y;
        }
        return y + 1;
      });
    }, 800);
    return () => clearInterval(id);
  }, [playing]);

  if (!region) return null;

  const togglePlay = () => {
    if (!playing && year >= CURRENT_YEAR) setYear(START_YEAR);
    setPlaying((p) => !p);
  };

  return (
    <div className="min-h-screen bg-background bg-survey">
      <header className="border-b bg-background/70 backdrop-blur-md">
        <div className="mx-auto grid max-w-7xl items-center gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-glow">
              <Waves className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-semibold leading-tight">
                CoastSense <span className="text-primary">AI</span>
              </p>
              <p className="truncate text-xs text-muted-foreground">
                Coastal change monitoring & forecasting
              </p>
            </div>
          </div>
          <p className="flex w-fit shrink-0 items-center gap-2 rounded-full border bg-card/70 px-3 py-1.5 font-mono text-xs text-muted-foreground">
            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
            Copernicus Sentinel-2 & AI Telemetry
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Shoreline observatory
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {region.name}
              <span className="text-muted-foreground"> · {region.focus}</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Main driver: {region.driver}.
            </p>
          </div>
          <div
            role="group"
            aria-label="Coastal region"
            className="flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1"
          >
            {REGIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={r.id === region.id}
                onClick={() => setRegionId(r.id)}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  r.id === region.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                {r.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section
            aria-label="Shoreline map"
            className="overflow-hidden rounded-xl border bg-card/80 shadow-panel"
          >
            <div className="relative isolate h-[26rem] sm:h-[32rem]">
              <ClientOnly fallback={<MapFallback />}>
                <Suspense fallback={<MapFallback />}>
                  <CoastMap
                    region={region}
                    year={year}
                    basemap={satellite ? "satellite" : "dark"}
                    picking={analyzing}
                    pin={pin}
                    onPick={runAnalysis}
                  />
                </Suspense>
              </ClientOnly>
              <div className="absolute left-14 right-28 top-3 z-[1000] flex flex-wrap items-start gap-2">
                <button
                  type="button"
                  data-testid="basemap-toggle"
                  onClick={() => setSatellite((s) => !s)}
                  className={cn(MAP_BUTTON, "bg-background/85 text-foreground hover:bg-accent")}
                >
                  {satellite ? <MapIcon className="size-4" /> : <Satellite className="size-4" />}
                  {satellite ? "Dark map" : "Satellite view"}
                </button>
                <button
                  type="button"
                  data-testid="analyzer-toggle"
                  aria-pressed={analyzing}
                  onClick={() => setAnalyzing((a) => !a)}
                  className={cn(
                    MAP_BUTTON,
                    analyzing
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background/85 text-foreground hover:bg-accent",
                  )}
                >
                  <Crosshair className="size-4" />
                  Analyze a location
                </button>
              </div>
              <div className="pointer-events-none absolute right-3 top-3 z-[1000] rounded-lg border bg-background/85 px-3 py-2 text-right backdrop-blur-sm">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Showing
                </p>
                <p
                  data-testid="map-year"
                  className="font-display text-3xl font-semibold tabular-nums text-primary"
                >
                  {year}
                </p>
              </div>
              <ul className="pointer-events-none absolute bottom-7 left-3 z-[1000] space-y-1.5 rounded-lg border bg-background/85 px-3 py-2.5 text-xs text-muted-foreground backdrop-blur-sm">
                <li className="flex items-center gap-2">
                  <span className="w-5 border-t-2 border-dashed border-foreground/70" />
                  2016 shoreline
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-0.5 w-5 rounded bg-primary" />
                  {year} shoreline
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-2.5 w-5 rounded-sm bg-loss/50" />
                  {region.changeLabel}
                </li>
                <li className="pt-0.5 text-[10px]">Overlay widened for visibility</li>
              </ul>
            </div>

            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-t px-4 py-4 sm:px-5">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "Pause timeline" : "Play timeline"}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </button>
              <div className="min-w-0">
                <input
                  type="range"
                  aria-label="Timeline year"
                  className="cs-range w-full"
                  min={START_YEAR}
                  max={CURRENT_YEAR}
                  step={1}
                  value={year}
                  onChange={(e) => {
                    setPlaying(false);
                    setYear(Number(e.target.value));
                  }}
                />
                <div className="mt-1 flex justify-between font-mono text-[11px] text-muted-foreground">
                  {YEARS.map((y) => (
                    <span
                      key={y}
                      className={cn(
                        y === year && "text-primary",
                        y % 2 === 1 && "hidden sm:inline",
                      )}
                    >
                      {y}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {analyzing ? (
            <LocationAnalyzer
              pin={pin}
              pending={analysis.isPending}
              result={analysisResult}
              onAnalyze={runAnalysis}
              onClose={() => setAnalyzing(false)}
            />
          ) : (
            <ImpactCards region={region} year={year} />
          )}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <section className="rounded-xl border bg-card/80 p-5 shadow-panel sm:p-6">
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-primary">
              <Sparkles className="size-3.5" /> AI predictive analytics
            </p>
            <h2 className="mt-2 font-display text-xl font-semibold">
              Shoreline retreat projection to 2035
            </h2>
            <p className="mt-1 mb-5 text-sm text-muted-foreground">
              Trend model fitted to the 2016 – 2026 record for {region.name}, with the range
              widening further into the future.
            </p>
            <ForecastChart region={region} />
          </section>

          <section className="rounded-xl border bg-card/80 p-5 shadow-panel sm:p-6">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-safe">Action plan</p>
            <h2 className="mt-2 font-display text-xl font-semibold">Mitigation recommendations</h2>
            <ol className="mt-5 space-y-4">
              {region.recommendations.map((rec, i) => (
                <li key={rec.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span className="grid size-7 place-items-center rounded-md bg-secondary font-mono text-xs text-muted-foreground">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold leading-snug">{rec.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{rec.detail}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-medium",
                          PRIORITY_TONE[rec.priority],
                        )}
                      >
                        {rec.priority}
                      </span>
                      <span className="font-mono text-safe">{rec.impact}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Regional figures, map overlays and projections on this page are illustrative values for
          demonstration, not satellite measurements. Custom location assessments are AI-generated
          estimates.
        </p>
      </main>
    </div>
  );
}
