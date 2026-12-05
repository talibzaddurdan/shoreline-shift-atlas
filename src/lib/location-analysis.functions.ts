import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { assessLocation } from "./location-analysis.server";

const input = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const analyzeLocation = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }) => assessLocation(data.lat, data.lng));
