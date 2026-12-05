import { describe, expect, it } from "vitest";

import { parseCoordinates, reportCsv, type LocationReport } from "@/lib/location-report";

const report: LocationReport = {
  lat: 40.3777,
  lng: 49.892,
  generatedAt: "2026-12-05T12:00:00.000Z",
  placeName: "Baku, Azerbaijan",
  waterBody: "Caspian Sea",
  coastType: "Urban waterfront",
  distanceToShoreKm: 0.4,
  riskScore: 72,
  changeType: "Water retreat",
  changeRateMPerYear: 12,
  confidence: "Medium",
  summary: 'Sea level is falling; the "boulevard" is widening.',
  drivers: ["=Reduced Volga inflow"],
  ecosystemsAtRisk: [],
  recommendations: ["Monitor", "Adapt ports", "Protect wetlands"],
};

describe("coordinate entry", () => {
  it("reads latitude and longitude separated by a comma or a space", () => {
    expect(parseCoordinates("40.3777, 49.8920")).toEqual({ lat: 40.3777, lng: 49.892 });
    expect(parseCoordinates(" -33.9 18.4 ")).toEqual({ lat: -33.9, lng: 18.4 });
  });

  it("rejects text and values outside the globe", () => {
    expect(parseCoordinates("Baku")).toBeNull();
    expect(parseCoordinates("40.3")).toBeNull();
    expect(parseCoordinates("91, 10")).toBeNull();
    expect(parseCoordinates("10, 181")).toBeNull();
  });
});

describe("CSV report", () => {
  const lines = reportCsv(report, "High").trim().split("\r\n");

  it("lists the location, score and every recommendation", () => {
    expect(lines[0]).toBe("Field,Value");
    expect(lines).toContain("Latitude,40.3777");
    expect(lines).toContain("Risk score (0-100),72");
    expect(lines).toContain("Risk level,High");
    expect(lines).toContain("Recommendation 3,Protect wetlands");
  });

  it("quotes commas and quotes, and defuses spreadsheet formulas", () => {
    expect(lines).toContain('Location,"Baku, Azerbaijan"');
    expect(lines).toContain('Summary,"Sea level is falling; the ""boulevard"" is widening."');
    expect(lines).toContain("Driver 1,'=Reduced Volga inflow");
  });
});
