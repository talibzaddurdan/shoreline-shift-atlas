import { describe, expect, it } from "vitest";
import { REGIONS } from "@/lib/coast-data";
import { forecast, observedAt, riskLevel } from "@/lib/coast-model";

describe("coast model", () => {
  it("starts at zero change in 2016 and reaches each region's 2026 figures", () => {
    for (const r of REGIONS) {
      expect(observedAt(r, 2016)).toMatchObject({ areaKm2: 0, retreatM: 0 });
      expect(observedAt(r, 2026)).toMatchObject({
        areaKm2: r.areaLost2026Km2,
        retreatM: r.retreat2026M,
      });
    }
  });

  it("maps risk scores to levels", () => {
    expect(riskLevel(34)).toBe("Low");
    expect(riskLevel(35)).toBe("Moderate");
    expect(riskLevel(60)).toBe("High");
    expect(riskLevel(80)).toBe("Critical");
  });

  it("projects to 2035 with mitigation always below the baseline", () => {
    for (const r of REGIONS) {
      const rows = forecast(r);
      const last = rows[rows.length - 1];
      expect(last?.year).toBe(2035);
      expect(last?.projected ?? 0).toBeGreaterThan(r.retreat2026M);
      expect(last?.mitigated ?? 0).toBeLessThan(last?.projected ?? 0);
      expect(last?.mitigated ?? 0).toBeGreaterThan(r.retreat2026M);
    }
  });
});
