import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";

import {
  CHANGE_TYPES,
  CONFIDENCE_LEVELS,
  assessmentSchema,
  type AnalysisResult,
} from "./location-report";

const INSTRUCTIONS = `You are a coastal geomorphology analyst for a shoreline monitoring dashboard.
Given WGS84 coordinates, assess shoreline change risk for that spot from your general knowledge of the area.
You have no live satellite feed: every number is an informed estimate, so set confidence honestly and say in the summary what is uncertain.
- placeName: nearest recognisable place, with country.
- waterBody: nearest sea, ocean or large lake.
- coastType: e.g. sandy beach, delta, cliff, urban waterfront, wetland, open water, inland.
- distanceToShoreKm: estimated distance from the point to the nearest shoreline (0 if on it).
- riskScore: 0-100 for shoreline-change risk to land, people and ecosystems at this spot.
- changeType: "Water retreat" (water body shrinking, bed exposed), "Land loss" (erosion or flooding), "Land gain" (accretion), "Stable" or "Uncertain".
- changeRateMPerYear: typical horizontal shoreline movement in metres per year, as a positive number (0 if stable).
- summary: 2-3 sentences. drivers: 2-4 short items. ecosystemsAtRisk: 0-4 short items. recommendations: 3 concrete actions.
If the point is more than about 50 km from any sea or large lake, say it is inland, give a low score, changeType "Stable" and rate 0.
If the point is in open water, describe the nearest coast.
Write in English using plain Latin letters only.`;

const stringList = { type: "array", items: { type: "string" } } as const;

export async function assessLocation(lat: number, lng: number): Promise<AnalysisResult> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input: `Latitude ${lat.toFixed(5)}, longitude ${lng.toFixed(5)}.`,
      reasoning: { effort: "low" },
      text: {
        format: {
          type: "json_schema",
          name: "shoreline_assessment",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: [
              "placeName",
              "waterBody",
              "coastType",
              "distanceToShoreKm",
              "riskScore",
              "changeType",
              "changeRateMPerYear",
              "confidence",
              "summary",
              "drivers",
              "ecosystemsAtRisk",
              "recommendations",
            ],
            properties: {
              placeName: { type: "string" },
              waterBody: { type: "string" },
              coastType: { type: "string" },
              distanceToShoreKm: { type: "number" },
              riskScore: { type: "number" },
              changeType: { type: "string", enum: [...CHANGE_TYPES] },
              changeRateMPerYear: { type: "number" },
              confidence: { type: "string", enum: [...CONFIDENCE_LEVELS] },
              summary: { type: "string" },
              drivers: stringList,
              ecosystemsAtRisk: stringList,
              recommendations: stringList,
            },
          },
        },
      },
    });

    let text = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
    }

    const parsed = assessmentSchema.safeParse(JSON.parse(text));
    if (!parsed.success) {
      console.error("Location analysis: unexpected AI output", parsed.error.message);
      return { ok: false, error: "The AI returned an unreadable answer. Please try again." };
    }
    const a = parsed.data;
    return {
      ok: true,
      report: {
        ...a,
        riskScore: Math.round(Math.min(100, Math.max(0, a.riskScore))),
        distanceToShoreKm: Math.max(0, Math.round(a.distanceToShoreKm * 10) / 10),
        changeRateMPerYear: Math.max(0, Math.round(a.changeRateMPerYear * 10) / 10),
        lat,
        lng,
        generatedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    if (error instanceof PaymentRequiredError) {
      return {
        ok: false,
        error: "AI analysis is paused because the workspace is out of AI credits.",
      };
    }
    if (error instanceof RateLimitError) {
      return {
        ok: false,
        error: "Too many analyses right now. Please wait a moment and try again.",
      };
    }
    if (error instanceof GatewayError) {
      console.error("Location analysis failed", error.code, error.httpStatus, error.ids);
    } else {
      console.error("Location analysis failed", error);
    }
    return { ok: false, error: "The analysis could not be completed. Please try again." };
  }
}
