import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { Region } from "@/lib/coast-data";
import { CURRENT_YEAR, END_YEAR, forecast, type ForecastRow } from "@/lib/coast-model";

const fmt = (n: number) => n.toLocaleString("en-US");

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: ForecastRow }[];
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const future = row.year > CURRENT_YEAR;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-panel">
      <p className="font-mono text-muted-foreground">{row.year}</p>
      {!future && row.observed !== null && (
        <p className="mt-1 text-foreground">Observed: {fmt(row.observed)} m</p>
      )}
      {future && row.projected !== null && (
        <p className="mt-1 text-loss">Projected: {fmt(row.projected)} m</p>
      )}
      {future && row.band && (
        <p className="text-muted-foreground">
          Range: {fmt(row.band[0])} – {fmt(row.band[1])} m
        </p>
      )}
      {future && row.mitigated !== null && (
        <p className="text-safe">With mitigation: {fmt(row.mitigated)} m</p>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-lg border bg-secondary/40 px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 font-display text-2xl font-semibold tabular-nums ${tone}`}>{value}</p>
    </div>
  );
}

export function ForecastChart({ region }: { region: Region }) {
  const rows = forecast(region);
  const last = rows[rows.length - 1];
  const projected = last?.projected ?? 0;
  const mitigated = last?.mitigated ?? 0;

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label={`Projected retreat by ${END_YEAR}`}
          value={`${fmt(projected)} m`}
          tone="text-loss"
        />
        <Stat label="With recommended actions" value={`${fmt(mitigated)} m`} tone="text-safe" />
        <Stat
          label="Retreat avoided"
          value={`${fmt(projected - mitigated)} m`}
          tone="text-primary"
        />
      </div>

      <div className="mt-5 h-[25rem]" data-testid="forecast-chart">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 16, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              interval={1}
            />
            <YAxis
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(v: number) => fmt(v)}
              unit=" m"
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border)" }} />
            <ReferenceLine
              x={CURRENT_YEAR}
              stroke="var(--muted-foreground)"
              strokeDasharray="3 4"
              label={{
                value: "Today",
                position: "top",
                fill: "var(--muted-foreground)",
                fontSize: 11,
              }}
            />
            <Area
              dataKey="band"
              stroke="none"
              fill="var(--loss)"
              fillOpacity={0.16}
              isAnimationActive={false}
              connectNulls={false}
            />
            <Line
              dataKey="observed"
              stroke="var(--primary)"
              strokeWidth={2.5}
              dot={{ r: 2.5, fill: "var(--primary)", strokeWidth: 0 }}
              isAnimationActive={false}
            />
            <Line
              dataKey="projected"
              stroke="var(--loss)"
              strokeWidth={2.5}
              strokeDasharray="6 5"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="mitigated"
              stroke="var(--safe)"
              strokeWidth={2}
              strokeDasharray="2 4"
              dot={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-5 rounded bg-primary" /> Observed 2016 – 2026
        </li>
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-5 rounded bg-loss" /> Projected, no action
        </li>
        <li className="flex items-center gap-2">
          <span className="h-2.5 w-5 rounded-sm bg-loss/25" /> Uncertainty range
        </li>
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-5 rounded bg-safe" /> With mitigation
        </li>
      </ul>
    </div>
  );
}
