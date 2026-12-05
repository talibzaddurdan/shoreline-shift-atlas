import type { LatLng, Region, Zone } from "./coast-data";

export const START_YEAR = 2016;
export const CURRENT_YEAR = 2026;
export const END_YEAR = 2035;

export type RiskLevel = "Low" | "Moderate" | "High" | "Critical";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Share (0-1) of the 2016-2026 change that had happened by the given year. */
export function progress(region: Region, year: number): number {
  const t = clamp((year - START_YEAR) / (CURRENT_YEAR - START_YEAR), 0, 1);
  return Math.pow(t, region.curve);
}

function rawRetreat(region: Region, year: number): number {
  return region.retreat2026M * progress(region, year);
}

export function observedAt(region: Region, year: number) {
  const f = progress(region, year);
  return {
    areaKm2: Math.round(region.areaLost2026Km2 * f),
    retreatM: Math.round(region.retreat2026M * f),
    carbonMt: Math.round(region.carbon2026Mt * f * 10) / 10,
    riskScore: Math.round(region.riskBase + (region.riskPeak - region.riskBase) * f),
  };
}

export function riskLevel(score: number): RiskLevel {
  if (score < 35) return "Low";
  if (score < 60) return "Moderate";
  if (score < 80) return "High";
  return "Critical";
}

export type ForecastRow = {
  year: number;
  observed: number | null;
  projected: number | null;
  mitigated: number | null;
  band: [number, number] | null;
};

/** Observed retreat 2016-2026, then a trend projection to 2035 with and without mitigation. */
export function forecast(region: Region): ForecastRow[] {
  const rows: ForecastRow[] = [];
  for (let y = START_YEAR; y <= CURRENT_YEAR; y++) {
    const v = Math.round(rawRetreat(region, y));
    const last = y === CURRENT_YEAR;
    rows.push({
      year: y,
      observed: v,
      projected: last ? v : null,
      mitigated: last ? v : null,
      band: last ? [v, v] : null,
    });
  }
  const rate = rawRetreat(region, CURRENT_YEAR) - rawRetreat(region, CURRENT_YEAR - 1);
  let base = rawRetreat(region, CURRENT_YEAR);
  let mitigated = base;
  for (let k = 1; k <= END_YEAR - CURRENT_YEAR; k++) {
    const step = rate * Math.pow(region.acceleration, k);
    base += step;
    mitigated += step * (1 - region.mitigationEffect * Math.min(1, k / 3));
    const spread = 0.03 + 0.02 * k;
    rows.push({
      year: CURRENT_YEAR + k,
      observed: null,
      projected: Math.round(base),
      mitigated: Math.round(mitigated),
      band: [Math.round(base * (1 - spread)), Math.round(base * (1 + spread))],
    });
  }
  return rows;
}

function smooth(points: LatLng[], rounds: number): LatLng[] {
  let pts = points;
  for (let r = 0; r < rounds; r++) {
    const first = pts[0];
    const end = pts[pts.length - 1];
    if (!first || !end || pts.length < 3) return pts;
    const next: LatLng[] = [first];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (!a || !b) continue;
      next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    next.push(end);
    pts = next;
  }
  return pts;
}

/** Map shapes for one zone: the 2016 line, the line at `share` of the change, and the area between. */
export function zoneGeometry(zone: Zone, share: number) {
  const baseline = smooth(zone.shore, 3);
  const n = baseline.length;
  const current: LatLng[] = baseline.map((p, i) => {
    const w = Math.pow(Math.sin((Math.PI * i) / (n - 1)), 0.6);
    return [p[0] + zone.shift[0] * share * w, p[1] + zone.shift[1] * share * w];
  });
  return { baseline, current, changed: [...baseline, ...[...current].reverse()] };
}
