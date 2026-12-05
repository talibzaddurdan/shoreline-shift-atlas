import { z } from "zod";

export const CHANGE_TYPES = [
  "Water retreat",
  "Land loss",
  "Land gain",
  "Stable",
  "Uncertain",
] as const;
export const CONFIDENCE_LEVELS = ["Low", "Medium", "High"] as const;

/** What the AI returns for one spot. Shared by the server call, the panel and the reports. */
export const assessmentSchema = z.object({
  placeName: z.string(),
  waterBody: z.string(),
  coastType: z.string(),
  distanceToShoreKm: z.number(),
  riskScore: z.number(),
  changeType: z.enum(CHANGE_TYPES),
  changeRateMPerYear: z.number(),
  confidence: z.enum(CONFIDENCE_LEVELS),
  summary: z.string(),
  drivers: z.array(z.string()),
  ecosystemsAtRisk: z.array(z.string()),
  recommendations: z.array(z.string()),
});

export type Assessment = z.infer<typeof assessmentSchema>;
export type LocationReport = Assessment & { lat: number; lng: number; generatedAt: string };
export type AnalysisResult = { ok: true; report: LocationReport } | { ok: false; error: string };

export const REPORT_DISCLAIMER =
  "AI-generated estimate based on general knowledge of the area. It is not a satellite measurement and must be verified before use in planning.";

/** Reads "lat, lng" text (comma, semicolon or space separated). Null when unreadable or out of range. */
export function parseCoordinates(text: string): { lat: number; lng: number } | null {
  const parts = text
    .trim()
    .split(/[\s,;]+/)
    .filter(Boolean);
  if (parts.length !== 2) return null;
  const [a, b] = parts;
  if (!a || !b || !/^[+-]?\d+(\.\d+)?$/.test(a) || !/^[+-]?\d+(\.\d+)?$/.test(b)) return null;
  const lat = Number(a);
  const lng = Number(b);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

function csvCell(value: string | number): string {
  if (typeof value === "number") return String(value);
  // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
  const text = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Field/value rows for the report, one row per list item. */
export function reportRows(r: LocationReport, riskLevel: string): [string, string | number][] {
  return [
    ["Generated (UTC)", r.generatedAt],
    ["Latitude", r.lat],
    ["Longitude", r.lng],
    ["Location", r.placeName],
    ["Nearest water body", r.waterBody],
    ["Coast type", r.coastType],
    ["Distance to shore (km)", r.distanceToShoreKm],
    ["Risk score (0-100)", r.riskScore],
    ["Risk level", riskLevel],
    ["Shoreline change", r.changeType],
    ["Change rate (m/year)", r.changeRateMPerYear],
    ["Confidence", r.confidence],
    ["Summary", r.summary],
    ...r.drivers.map((d, i): [string, string] => [`Driver ${i + 1}`, d]),
    ...r.ecosystemsAtRisk.map((e, i): [string, string] => [`Ecosystem at risk ${i + 1}`, e]),
    ...r.recommendations.map((x, i): [string, string] => [`Recommendation ${i + 1}`, x]),
    ["Note", REPORT_DISCLAIMER],
  ];
}

export function reportCsv(r: LocationReport, riskLevel: string): string {
  const rows: [string, string | number][] = [["Field", "Value"], ...reportRows(r, riskLevel)];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function reportFilename(r: LocationReport, ext: "pdf" | "csv"): string {
  return `coastsense-report_${r.lat.toFixed(4)}_${r.lng.toFixed(4)}.${ext}`;
}
