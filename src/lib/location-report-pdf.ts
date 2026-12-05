import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import { REPORT_DISCLAIMER, formatCoordinates, type LocationReport } from "./location-report";

const W = 595.28;
const H = 841.89;
const M = 48;

const INK = rgb(0.09, 0.13, 0.18);
const MUTED = rgb(0.38, 0.44, 0.5);
const BRAND = rgb(0.05, 0.42, 0.5);
const RULE = rgb(0.85, 0.88, 0.9);
const RISK_COLOR: Record<string, ReturnType<typeof rgb>> = {
  Low: rgb(0.1, 0.6, 0.4),
  Moderate: rgb(0.8, 0.6, 0.05),
  High: rgb(0.88, 0.45, 0.1),
  Critical: rgb(0.82, 0.2, 0.2),
};

const SWAP: Record<string, string> = {
  ə: "a",
  Ə: "A",
  ı: "i",
  "₂": "2",
  "→": "->",
  "≈": "~",
  "≤": "<=",
  "≥": ">=",
  "−": "-",
};

/** The built-in PDF fonts only cover Western characters; replace anything else. */
function plain(text: string): string {
  return text
    .replace(/[əƏı₂→≈≤≥−]/g, (c) => SWAP[c] ?? c)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7E°–—‘’“”•…]/g, "?");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of plain(text).split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function buildReportPdf(r: LocationReport, riskLevel: string): Promise<Blob> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  doc.setTitle(`CoastSense AI shoreline risk report - ${plain(r.placeName)}`);

  let page: PDFPage = doc.addPage([W, H]);
  let y = H;

  const room = (needed: number) => {
    if (y - needed < M + 40) {
      page = doc.addPage([W, H]);
      y = H - M;
    }
  };
  const paragraph = (
    text: string,
    opts: {
      size?: number;
      font?: PDFFont;
      color?: ReturnType<typeof rgb>;
      indent?: number;
      gap?: number;
    } = {},
  ) => {
    const size = opts.size ?? 10.5;
    const font = opts.font ?? regular;
    const indent = opts.indent ?? 0;
    for (const line of wrap(text, font, size, W - 2 * M - indent)) {
      room(size * 1.45);
      y -= size * 1.45;
      page.drawText(line, { x: M + indent, y, size, font, color: opts.color ?? INK });
    }
    y -= opts.gap ?? 6;
  };
  const heading = (text: string) => {
    room(40);
    y -= 14;
    page.drawText(text.toUpperCase(), { x: M, y: y - 9, size: 9, font: bold, color: BRAND });
    y -= 15;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: RULE });
    y -= 4;
  };
  const list = (items: string[], numbered: boolean) => {
    items.forEach((item, i) => {
      room(18);
      const mark = numbered ? `${i + 1}.` : "•";
      page.drawText(mark, { x: M, y: y - 10.5 * 1.45, size: 10.5, font: bold, color: BRAND });
      paragraph(item, { indent: 16, gap: 3 });
    });
    y -= 4;
  };

  // Header band
  page.drawRectangle({ x: 0, y: H - 92, width: W, height: 92, color: rgb(0.06, 0.1, 0.15) });
  page.drawText("CoastSense AI", {
    x: M,
    y: H - 42,
    size: 20,
    font: bold,
    color: rgb(0.45, 0.88, 0.92),
  });
  page.drawText("Custom location shoreline risk assessment", {
    x: M,
    y: H - 64,
    size: 11,
    font: regular,
    color: rgb(0.85, 0.9, 0.93),
  });
  const stamp = `${r.generatedAt.slice(0, 16).replace("T", " ")} UTC`;
  page.drawText(stamp, {
    x: W - M - regular.widthOfTextAtSize(stamp, 9),
    y: H - 42,
    size: 9,
    font: regular,
    color: rgb(0.7, 0.76, 0.8),
  });
  y = H - 92 - 14;

  paragraph(r.placeName, { size: 17, font: bold, gap: 2 });
  paragraph(`${formatCoordinates(r.lat, r.lng)}  •  ${r.waterBody}  •  ${r.coastType}`, {
    size: 10,
    color: MUTED,
    gap: 12,
  });

  // Risk score
  const color = RISK_COLOR[riskLevel] ?? INK;
  page.drawText(`${riskLevel} risk`, { x: M, y: y - 20, size: 20, font: bold, color });
  const score = `${r.riskScore} / 100`;
  page.drawText(score, {
    x: W - M - bold.widthOfTextAtSize(score, 14),
    y: y - 18,
    size: 14,
    font: bold,
    color: INK,
  });
  y -= 32;
  page.drawRectangle({ x: M, y, width: W - 2 * M, height: 5, color: RULE });
  page.drawRectangle({ x: M, y, width: ((W - 2 * M) * r.riskScore) / 100, height: 5, color });
  y -= 22;

  // Key figures
  const facts: [string, string][] = [
    ["Shoreline change", r.changeType],
    ["Change rate", `${r.changeRateMPerYear} m / year`],
    ["Distance to shore", `${r.distanceToShoreKm} km`],
    ["Confidence", r.confidence],
  ];
  const col = (W - 2 * M) / facts.length;
  facts.forEach(([label, value], i) => {
    page.drawText(label.toUpperCase(), { x: M + col * i, y, size: 7.5, font: bold, color: MUTED });
    page.drawText(plain(value), { x: M + col * i, y: y - 15, size: 11.5, font: bold, color: INK });
  });
  y -= 26;

  heading("Assessment");
  paragraph(r.summary);
  heading("Main drivers");
  list(r.drivers, false);
  if (r.ecosystemsAtRisk.length > 0) {
    heading("Ecosystems at risk");
    list(r.ecosystemsAtRisk, false);
  }
  heading("Recommended actions");
  list(r.recommendations, true);

  y -= 8;
  paragraph(REPORT_DISCLAIMER, { size: 8.5, color: MUTED });

  const bytes = await doc.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}
