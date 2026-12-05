import { Droplets, MoveHorizontal, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";

import type { Region } from "@/lib/coast-data";
import { START_YEAR, observedAt, riskLevel, type RiskLevel } from "@/lib/coast-model";
import { cn } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString("en-US");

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

function Panel({
  icon,
  label,
  children,
  testId,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  testId: string;
}) {
  return (
    <section
      data-testid={testId}
      className="rounded-xl border bg-card/80 p-5 shadow-panel backdrop-blur-sm"
    >
      <h3 className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-secondary text-primary">
          {icon}
        </span>
        {label}
      </h3>
      {children}
    </section>
  );
}

export function ImpactCards({ region, year }: { region: Region; year: number }) {
  const now = observedAt(region, year);
  const prev = observedAt(region, Math.max(START_YEAR, year - 1));
  const level = riskLevel(now.riskScore);
  const span = year === START_YEAR ? "Baseline year" : `${START_YEAR} – ${year}`;

  return (
    <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
      <Panel
        testId="card-area"
        icon={<Droplets className="size-4" />}
        label="Total water area lost"
      >
        <p className="mt-4 font-display text-4xl font-semibold tabular-nums text-foreground">
          {fmt(now.areaKm2)}
          <span className="ml-1.5 text-base font-medium text-muted-foreground">km²</span>
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {region.areaScope} · {span}
        </p>
        <p className="mt-1 font-mono text-xs text-loss">
          +{fmt(now.areaKm2 - prev.areaKm2)} km² in the last year
        </p>
      </Panel>

      <Panel
        testId="card-retreat"
        icon={<MoveHorizontal className="size-4" />}
        label="Average shoreline retreat"
      >
        <p className="mt-4 font-display text-4xl font-semibold tabular-nums text-foreground">
          {fmt(now.retreatM)}
          <span className="ml-1.5 text-base font-medium text-muted-foreground">m</span>
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Mean across monitored zones · {span}</p>
        <p className="mt-1 font-mono text-xs text-loss">
          {fmt(now.retreatM - prev.retreatM)} m/yr current rate
        </p>
      </Panel>

      <Panel
        testId="card-risk"
        icon={<ShieldAlert className="size-4" />}
        label="Carbon / ecosystem risk level"
      >
        <div className="mt-4 flex items-baseline justify-between gap-3">
          <p className={cn("font-display text-4xl font-semibold", RISK_TEXT[level])}>{level}</p>
          <p className="font-mono text-sm tabular-nums text-muted-foreground">
            {now.riskScore}/100
          </p>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
          <div
            className={cn("h-full rounded-full transition-[width] duration-500", RISK_BAR[level])}
            style={{ width: `${now.riskScore}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-mono text-foreground">{now.carbonMt} Mt CO₂e</span> of stored carbon
          exposed
        </p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {region.ecosystems.map((e) => (
            <li
              key={e}
              className="rounded-full border bg-secondary/60 px-2.5 py-0.5 text-xs text-muted-foreground"
            >
              {e}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
