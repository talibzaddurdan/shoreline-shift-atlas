import { Crosshair, Download, FileSpreadsheet, FileText, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import type { LatLng } from "@/lib/coast-data";
import { riskLevel, type RiskLevel } from "@/lib/coast-model";
import { deliverFile } from "@/lib/download";
import {
  REPORT_DISCLAIMER,
  formatCoordinates,
  parseCoordinates,
  reportCsv,
  reportFilename,
  type AnalysisResult,
  type LocationReport,
} from "@/lib/location-report";
import { cn } from "@/lib/utils";

const RISK_TEXT: Record<RiskLevel, string> = {
  Low: "text-safe",
  Moderate: "text-warn",
  High: "text-loss",
  Critical: "text-critical",
};
const RISK_BAR: Record<RiskLevel, string> = {
  Low: "bg-safe",
  Moderate: "bg-warn",
  High: "bg-loss",
  Critical: "bg-critical",
};

const BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50";

function Report({ report }: { report: LocationReport }) {
  const level = riskLevel(report.riskScore);
  const [pdf, setPdf] = useState<{ blob: Blob; for: LocationReport } | null>(null);

  // The PDF is built ahead of the click so the browser still treats the click as the user's.
  useEffect(() => {
    let cancelled = false;
    void import("@/lib/location-report-pdf")
      .then((m) => m.buildReportPdf(report, level))
      .then((blob) => {
        if (!cancelled) setPdf({ blob, for: report });
      })
      .catch((e: unknown) => console.error("PDF report failed", e));
    return () => {
      cancelled = true;
    };
  }, [report, level]);

  const pdfBlob = pdf?.for === report ? pdf.blob : null;
  const facts: [string, string][] = [
    ["Shoreline change", report.changeType],
    ["Change rate", `${report.changeRateMPerYear} m/yr`],
    ["To shore", `${report.distanceToShoreKm} km`],
    ["Confidence", report.confidence],
  ];

  return (
    <div data-testid="analysis-report" className="mt-5 space-y-5">
      <div>
        <h3 className="font-display text-lg font-semibold leading-snug">{report.placeName}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {report.waterBody} · {report.coastType}
        </p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          {formatCoordinates(report.lat, report.lng)}
        </p>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <p className={cn("font-display text-3xl font-semibold", RISK_TEXT[level])}>{level}</p>
          <p className="font-mono text-sm tabular-nums text-muted-foreground">
            {report.riskScore}/100
          </p>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
          <div
            className={cn("h-full rounded-full transition-[width] duration-500", RISK_BAR[level])}
            style={{ width: `${report.riskScore}%` }}
          />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border">
        {facts.map(([label, value]) => (
          <div key={label} className="bg-card px-3 py-2.5">
            <dt className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              {label}
            </dt>
            <dd className="mt-0.5 text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="text-sm leading-relaxed text-muted-foreground">{report.summary}</p>

      <div>
        <h4 className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Main drivers
        </h4>
        <ul className="mt-2 space-y-1.5 text-sm">
          {report.drivers.map((d) => (
            <li key={d} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
              <span className="mt-2 size-1.5 rounded-full bg-loss" />
              {d}
            </li>
          ))}
        </ul>
      </div>

      {report.ecosystemsAtRisk.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {report.ecosystemsAtRisk.map((e) => (
            <li
              key={e}
              className="rounded-full border bg-secondary/60 px-2.5 py-0.5 text-xs text-muted-foreground"
            >
              {e}
            </li>
          ))}
        </ul>
      )}

      <div>
        <h4 className="text-xs font-medium uppercase tracking-[0.14em] text-safe">
          Recommended actions
        </h4>
        <ol className="mt-2 space-y-2 text-sm">
          {report.recommendations.map((rec, i) => (
            <li key={rec} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
              <span className="grid size-5 place-items-center rounded bg-secondary font-mono text-[11px] text-muted-foreground">
                {i + 1}
              </span>
              {rec}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid grid-cols-2 gap-2 border-t pt-4">
        <button
          type="button"
          disabled={!pdfBlob}
          onClick={() => pdfBlob && void deliverFile(pdfBlob, reportFilename(report, "pdf"))}
          className={cn(BUTTON, "bg-primary text-primary-foreground hover:opacity-90")}
        >
          {pdfBlob ? <FileText className="size-4" /> : <Loader2 className="size-4 animate-spin" />}
          PDF report
        </button>
        <button
          type="button"
          onClick={() =>
            void deliverFile(
              new Blob([reportCsv(report, level)], { type: "text/csv;charset=utf-8" }),
              reportFilename(report, "csv"),
            )
          }
          className={cn(BUTTON, "border bg-secondary/60 hover:bg-accent")}
        >
          <FileSpreadsheet className="size-4" />
          CSV data
        </button>
      </div>
      <p className="text-xs text-muted-foreground">{REPORT_DISCLAIMER}</p>
    </div>
  );
}

export function LocationAnalyzer({
  pin,
  pending,
  result,
  onAnalyze,
  onClose,
}: {
  pin: LatLng | null;
  pending: boolean;
  result: AnalysisResult | undefined;
  onAnalyze: (lat: number, lng: number) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const panel = useRef<HTMLElement>(null);

  // A map click fills the box and brings the panel into view on small screens.
  useEffect(() => {
    if (!pin) return;
    setText(formatCoordinates(pin[0], pin[1]));
    setInvalid(false);
    panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [pin]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const point = parseCoordinates(text);
    setInvalid(!point);
    if (point) onAnalyze(point.lat, point.lng);
  };

  return (
    <section
      ref={panel}
      data-testid="location-analyzer"
      aria-label="Custom location analyzer"
      className="rounded-xl border bg-card/80 p-5 shadow-panel backdrop-blur-sm"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-primary">
            <Crosshair className="size-3.5 shrink-0" /> Custom location analyzer
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Click anywhere on the map, or enter coordinates, for an AI shoreline risk assessment.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close analyzer"
          className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <X className="size-4" />
        </button>
      </div>

      <form onSubmit={submit} className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input
          aria-label="Coordinates (latitude, longitude)"
          aria-invalid={invalid}
          inputMode="text"
          placeholder="40.3777, 49.8920"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-w-0 rounded-lg border border-input bg-background/60 px-3 py-2 font-mono text-sm placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-critical"
        />
        <button
          type="submit"
          disabled={pending}
          className={cn(BUTTON, "bg-primary text-primary-foreground hover:opacity-90")}
        >
          Analyze
        </button>
      </form>
      {invalid && (
        <p role="alert" className="mt-2 text-xs text-critical">
          Enter latitude then longitude, for example 40.3777, 49.8920.
        </p>
      )}

      {pending ? (
        <p
          role="status"
          className="mt-5 flex items-center gap-2.5 rounded-lg border bg-secondary/40 px-3 py-3 text-sm text-muted-foreground"
        >
          <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
          Analyzing {pin ? formatCoordinates(pin[0], pin[1]) : "location"}…
        </p>
      ) : result?.ok ? (
        <Report report={result.report} />
      ) : result ? (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-critical/40 px-3 py-3 text-sm text-critical"
        >
          {result.error}
        </p>
      ) : (
        <p className="mt-5 flex items-center gap-2.5 rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground">
          <Download className="size-4 shrink-0" />
          Your assessment and its PDF and CSV reports will appear here.
        </p>
      )}
    </section>
  );
}
