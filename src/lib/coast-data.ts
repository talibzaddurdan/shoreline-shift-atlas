// Illustrative demo dataset for CoastSense AI. Figures are plausible but NOT measurements.
export type LatLng = [number, number];

export type Zone = {
  name: string;
  /** 2016 shoreline, as a few [lat, lng] anchor points. */
  shore: LatLng[];
  /** Shoreline shift by 2026 in degrees [lat, lng], exaggerated so it is visible on the map. */
  shift: LatLng;
};

export type Recommendation = {
  title: string;
  detail: string;
  priority: "Immediate" | "Near-term" | "Long-term";
  impact: string;
};

export type Region = {
  id: string;
  name: string;
  focus: string;
  center: LatLng;
  zoom: number;
  changeLabel: string;
  areaScope: string;
  driver: string;
  areaLost2026Km2: number;
  retreat2026M: number;
  carbon2026Mt: number;
  /** Shape of the 2016-2026 curve: >1 accelerating, <1 slowing. */
  curve: number;
  riskBase: number;
  riskPeak: number;
  /** Yearly growth of the retreat rate after 2026. */
  acceleration: number;
  /** Share of future retreat the recommended actions could avoid. */
  mitigationEffect: number;
  ecosystems: string[];
  zones: Zone[];
  recommendations: Recommendation[];
};

export const REGIONS: Region[] = [
  {
    id: "caspian",
    name: "Caspian Sea",
    focus: "Baku & Absheron Peninsula",
    center: [40.38, 49.95],
    zoom: 9,
    changeLabel: "Exposed seabed",
    areaScope: "Basin-wide open water",
    driver: "Falling sea level from reduced Volga inflow and rising evaporation",
    areaLost2026Km2: 15400,
    retreat2026M: 310,
    carbon2026Mt: 48,
    curve: 1.25,
    riskBase: 48,
    riskPeak: 86,
    acceleration: 1.04,
    mitigationEffect: 0.25,
    ecosystems: ["Caspian seal haul-outs", "Sturgeon spawning shallows", "Reed wetlands"],
    zones: [
      {
        name: "Northern Absheron coast",
        shore: [
          [40.6, 49.66],
          [40.62, 49.8],
          [40.6, 49.95],
          [40.58, 50.08],
          [40.52, 50.25],
        ],
        shift: [0.035, 0.008],
      },
      {
        name: "Baku Bay",
        shore: [
          [40.3, 49.82],
          [40.35, 49.84],
          [40.37, 49.9],
          [40.35, 49.97],
          [40.33, 50.02],
        ],
        shift: [-0.025, 0.012],
      },
      {
        name: "Sangachal – Alat shelf",
        shore: [
          [40.22, 49.56],
          [40.17, 49.49],
          [40.08, 49.45],
          [39.98, 49.44],
          [39.92, 49.43],
        ],
        shift: [0, 0.05],
      },
    ],
    recommendations: [
      {
        title: "Extend port and intake infrastructure seaward",
        detail:
          "Dredge approach channels at Baku and Alat and lengthen desalination and cooling intakes before they are stranded.",
        priority: "Immediate",
        impact: "Protects 70% of port capacity",
      },
      {
        title: "Protect newly exposed seabed from dust and salt",
        detail:
          "Stabilise dried shelf with salt-tolerant vegetation to stop saline dust reaching Absheron settlements.",
        priority: "Near-term",
        impact: "−40% dust emission",
      },
      {
        title: "Create moving refuges for seals and sturgeon",
        detail:
          "Shift protected-area boundaries with the shoreline and keep shallow spawning channels connected to the sea.",
        priority: "Near-term",
        impact: "Safeguards 3 key habitats",
      },
      {
        title: "Basin-wide water agreement on river inflow",
        detail:
          "Coordinate Volga and Kura withdrawals among the five littoral states with a shared sea-level target.",
        priority: "Long-term",
        impact: "Slows decline by up to 25%",
      },
    ],
  },
  {
    id: "aral",
    name: "Aral Sea",
    focus: "Western basin, Uzbekistan–Kazakhstan",
    center: [45.05, 58.6],
    zoom: 8,
    changeLabel: "Exposed seabed",
    areaScope: "Remaining southern basins",
    driver: "Irrigation diversion of the Amu Darya and Syr Darya",
    areaLost2026Km2: 2900,
    retreat2026M: 4200,
    carbon2026Mt: 21,
    curve: 0.85,
    riskBase: 78,
    riskPeak: 94,
    acceleration: 0.98,
    mitigationEffect: 0.35,
    ecosystems: ["Aralkum dust plain", "Amu Darya delta lakes", "Saxaul shrubland"],
    zones: [
      {
        name: "Western basin, east shore",
        shore: [
          [45.75, 58.85],
          [45.4, 58.75],
          [45.05, 58.62],
          [44.7, 58.55],
          [44.4, 58.5],
        ],
        shift: [0, -0.16],
      },
    ],
    recommendations: [
      {
        title: "Afforest the dry seabed with saxaul",
        detail:
          "Scale up planting on the Aralkum to bind toxic salt and pesticide dust before it reaches towns.",
        priority: "Immediate",
        impact: "−50% dust storms locally",
      },
      {
        title: "Modernise irrigation in the Amu Darya delta",
        detail:
          "Line canals and switch cotton fields to drip irrigation to return water to delta lakes.",
        priority: "Near-term",
        impact: "+3 km³ water per year",
      },
      {
        title: "Replicate the Kokaral dyke approach",
        detail:
          "Use small retaining structures to hold viable water bodies rather than chasing the former shoreline.",
        priority: "Long-term",
        impact: "Stabilises remaining lakes",
      },
    ],
  },
  {
    id: "mediterranean",
    name: "Mediterranean",
    focus: "Nile Delta coast, Egypt",
    center: [31.42, 31.05],
    zoom: 9,
    changeLabel: "Eroded shoreline",
    areaScope: "Coastal lagoons & wetlands",
    driver: "Sea-level rise, land subsidence and sediment trapped upstream",
    areaLost2026Km2: 310,
    retreat2026M: 140,
    carbon2026Mt: 12,
    curve: 1.1,
    riskBase: 40,
    riskPeak: 72,
    acceleration: 1.05,
    mitigationEffect: 0.5,
    ecosystems: ["Burullus lagoon", "Seagrass meadows", "Migratory bird wetlands"],
    zones: [
      {
        name: "Rosetta promontory",
        shore: [
          [31.4, 30.2],
          [31.45, 30.3],
          [31.47, 30.37],
          [31.45, 30.48],
          [31.47, 30.6],
        ],
        shift: [-0.03, 0],
      },
      {
        name: "Burullus barrier",
        shore: [
          [31.53, 30.8],
          [31.58, 30.95],
          [31.6, 31.08],
          [31.58, 31.22],
          [31.55, 31.35],
        ],
        shift: [-0.028, 0],
      },
      {
        name: "Damietta promontory",
        shore: [
          [31.48, 31.65],
          [31.52, 31.76],
          [31.53, 31.85],
          [31.47, 31.95],
          [31.4, 32.02],
        ],
        shift: [-0.03, -0.008],
      },
    ],
    recommendations: [
      {
        title: "Nourish beaches at Rosetta and Damietta",
        detail:
          "Bypass dredged sediment to the eroding promontories instead of dumping it offshore.",
        priority: "Immediate",
        impact: "−60% retreat at hotspots",
      },
      {
        title: "Restore dunes and barrier wetlands",
        detail:
          "Rebuild the natural barrier in front of Burullus lagoon with dune fencing and native planting.",
        priority: "Near-term",
        impact: "Protects 400 km² of lagoon",
      },
      {
        title: "Plan managed retreat for low-lying farmland",
        detail:
          "Zone the lowest delta land for salt-tolerant crops and aquaculture ahead of saltwater intrusion.",
        priority: "Long-term",
        impact: "Reduces exposure of 1.2M people",
      },
    ],
  },
  {
    id: "great-lakes",
    name: "Great Lakes",
    focus: "Southern Lake Michigan, USA",
    center: [42.25, -87.0],
    zoom: 8,
    changeLabel: "Eroded shoreline",
    areaScope: "Coastal wetlands",
    driver: "Swings in lake level, stronger storms and less winter ice cover",
    areaLost2026Km2: 120,
    retreat2026M: 38,
    carbon2026Mt: 4,
    curve: 0.7,
    riskBase: 28,
    riskPeak: 52,
    acceleration: 1.01,
    mitigationEffect: 0.6,
    ecosystems: ["Indiana Dunes", "Coastal marshes", "Bluff forests"],
    zones: [
      {
        name: "Michigan bluff coast",
        shore: [
          [42.8, -86.21],
          [42.6, -86.23],
          [42.4, -86.28],
          [42.22, -86.38],
          [42.08, -86.5],
        ],
        shift: [0, 0.06],
      },
      {
        name: "Illinois – Wisconsin shore",
        shore: [
          [42.62, -87.82],
          [42.45, -87.8],
          [42.3, -87.83],
          [42.12, -87.72],
          [41.95, -87.64],
        ],
        shift: [0, -0.06],
      },
      {
        name: "Indiana Dunes",
        shore: [
          [41.62, -87.3],
          [41.63, -87.18],
          [41.67, -87.05],
          [41.72, -86.92],
          [41.78, -86.8],
        ],
        shift: [-0.045, 0],
      },
    ],
    recommendations: [
      {
        title: "Replace failing seawalls with living shorelines",
        detail:
          "Use rock sills, native grasses and cobble beaches that absorb wave energy instead of reflecting it.",
        priority: "Immediate",
        impact: "−55% bluff erosion",
      },
      {
        title: "Set building setbacks from retreating bluffs",
        detail:
          "Update county setback lines using the 2035 projection so new homes stay behind the erosion line.",
        priority: "Near-term",
        impact: "Avoids $1.1B in damages",
      },
      {
        title: "Reconnect coastal wetlands to the lake",
        detail: "Remove dikes and culverts so marshes can migrate as water levels swing.",
        priority: "Long-term",
        impact: "+90 km² of resilient wetland",
      },
    ],
  },
];
