import type { WorldSetting } from "../geography/types";

/** The one tree a place plants or spares on purpose: by its well or on its
 * meeting ground ("common"), or at its church, temple or shrine ("shrine").
 * First match wins, so narrower places come before the broad ones. */
type LandmarkRule = {
  /** [west, south, east, north] in degrees. */
  bounds: readonly [number, number, number, number];
  from?: number;
  to?: number;
  common?: string;
  shrine?: string;
  status: "documented" | "inferred";
  note: string;
};

const rules: readonly LandmarkRule[] = [
  {
    bounds: [129, 30, 146, 46],
    from: 1200,
    common: "nature-cherry",
    shrine: "nature-ginkgo",
    status: "documented",
    note: "Ginkgo stands at Japanese temples and shrines from the Kamakura period; mountain cherries were planted and admired by villages and temples from the Heian period.",
  },
  {
    bounds: [129, 30, 146, 46],
    from: 700,
    common: "nature-cherry",
    shrine: "nature-japanese-maple",
    status: "inferred",
    note: "Before the ginkgo was common in Japan, temple grounds are drawn with the native maple.",
  },
  {
    bounds: [124, 33, 131, 43],
    from: 400,
    common: "nature-ginkgo",
    shrine: "nature-ginkgo",
    status: "documented",
    note: "Korean villages kept a guardian tree (dangsan namu), often a ginkgo or zelkova, and ginkgos stand at Confucian schools and temples.",
  },
  {
    bounds: [97, 18, 123, 27],
    common: "nature-banyan",
    shrine: "nature-ginkgo",
    status: "documented",
    note: "South China villages kept a banyan or camphor at the entrance as a fengshui tree; ginkgos were planted at Buddhist temples.",
  },
  {
    bounds: [97, 27, 125, 42],
    shrine: "nature-ginkgo",
    status: "documented",
    note: "Ginkgos survive mostly as temple plantings in north China.",
  },
  {
    bounds: [66, 5, 125, 30],
    common: "nature-banyan",
    shrine: "nature-banyan",
    status: "documented",
    note: "The banyan or pipal on its raised platform is the South Asian village's meeting place and shrine; the same fig trees are sacred across mainland and island Southeast Asia.",
  },
  {
    bounds: [-18, 12, 40, 18],
    common: "nature-baobab",
    shrine: "nature-baobab",
    status: "documented",
    note: "Sahelian villages meet under a baobab, which is also a shrine and burial tree for griots.",
  },
  {
    bounds: [-18, -10, 30, 12],
    common: "nature-ceiba",
    shrine: "nature-ceiba",
    status: "documented",
    note: "The silk-cotton tree is the West and Central African palaver tree, spared when the bush is cleared and home to spirits.",
  },
  {
    bounds: [-118, 7, -59, 24],
    to: 1600,
    common: "nature-ceiba",
    shrine: "nature-ceiba",
    status: "documented",
    note: "The ceiba (Maya yaxche) was the world tree and stood in plazas; the Taíno held it sacred as well.",
  },
  {
    bounds: [34, 29, 50, 34],
    common: "nature-date-palm",
    status: "inferred",
    note: "Lowland Mesopotamian and Levantine villages are drawn with a date palm at the well.",
  },
  {
    bounds: [19, 29, 78, 45],
    common: "nature-plane",
    shrine: "nature-cypress",
    status: "documented",
    note: "The oriental plane (chinar, platanos) shades squares and springs from Greece and Anatolia to Persia and Kashmir; cypresses stand at mosques, churches and graves.",
  },
  {
    bounds: [-17, 15, 60, 32],
    common: "nature-date-palm",
    shrine: "nature-date-palm",
    status: "inferred",
    note: "North African and Arabian villages are drawn with a date palm at the well and mosque.",
  },
  {
    bounds: [-11, 49, 2, 61],
    from: 600,
    common: "nature-oak",
    shrine: "nature-yew",
    status: "documented",
    note: "British and Irish churchyards keep yews, some older than the churches; the village oak marked meeting and boundary places.",
  },
  {
    bounds: [-5, 46, 8, 51.5],
    from: 600,
    common: "nature-oak",
    shrine: "nature-yew",
    status: "documented",
    note: "Normandy and northern France plant yews in churchyards; a great oak or lime stood on the village green.",
  },
  {
    bounds: [-10, 35, 19, 46],
    common: "nature-olive",
    shrine: "nature-cypress",
    status: "inferred",
    note: "Iberian and Italian villages are drawn with an olive in the square and cypresses at church and cemetery.",
  },
  {
    bounds: [-10, 46, 40, 60],
    from: 600,
    common: "nature-oak",
    shrine: "nature-yew",
    status: "inferred",
    note: "The village lime or oak of central Europe is drawn as an oak; yews were planted in churchyards there too.",
  },
];

export function landmarkTree(
  s: WorldSetting | undefined,
  role: "common" | "shrine",
): string | undefined {
  if (!s) return;
  for (const r of rules) {
    const [w, south, e, n] = r.bounds;
    if (s.lon < w || s.lon > e || s.lat < south || s.lat > n) continue;
    if ((r.from !== undefined && s.year < r.from) || (r.to !== undefined && s.year > r.to)) continue;
    if (r[role]) return r[role];
  }
}

type ParkRule = {
  bounds: readonly [number, number, number, number];
  shade: readonly string[];
  accent?: string;
};

// Ornamental shade and flowering species planted in formal urban parks by region.
const parkRules: readonly ParkRule[] = [
  // Rio de la Plata and the Southern Cone: planes, oaks and blooming jacarandas.
  { bounds: [-74, -42, -52, -24], shade: ["nature-plane", "nature-oak", "nature-broadleaf-mature"], accent: "nature-jacaranda" },
  // Southern Africa: Pretoria/Johannesburg/Cape Town avenues and parks.
  { bounds: [16, -35, 34, -20], shade: ["nature-plane", "nature-oak", "nature-broadleaf-mature"], accent: "nature-jacaranda" },
  // Eastern Australia and New Zealand.
  { bounds: [140, -45, 179, -20], shade: ["nature-plane", "nature-fig", "nature-broadleaf-mature"], accent: "nature-jacaranda" },
  // Central Mexico and southern California.
  { bounds: [-122, 16, -96, 35], shade: ["nature-plane", "nature-ahuehuete", "nature-oak"], accent: "nature-jacaranda" },
  // Iberia: Lisbon, Seville, Madrid, Barcelona.
  { bounds: [-10, 36, 4, 44], shade: ["nature-plane", "nature-olive", "nature-stone-pine"], accent: "nature-jacaranda" },
  // Japan, Korea and China.
  { bounds: [128, 30, 146, 46], shade: ["nature-ginkgo", "nature-japanese-maple", "nature-plane"], accent: "nature-cherry" },
  { bounds: [124, 33, 131, 43], shade: ["nature-ginkgo", "nature-plane", "nature-oak"], accent: "nature-cherry" },
  { bounds: [97, 18, 125, 45], shade: ["nature-plane", "nature-ginkgo", "nature-banyan"], accent: "nature-cherry" },
  // Caribbean, Brazil and tropical Latin America.
  { bounds: [-90, -25, -34, 25], shade: ["nature-ceiba", "nature-fig", "nature-coconut-palm"], accent: "nature-flamboyant" },
  // Sub-Saharan and East Africa.
  { bounds: [-18, -20, 52, 16], shade: ["nature-fig", "nature-umbrella-tree", "nature-acacia"], accent: "nature-flamboyant" },
  // South Asia: banyan, neem and gulmohar.
  { bounds: [65, 5, 97, 35], shade: ["nature-banyan", "nature-neem", "nature-fig"], accent: "nature-flamboyant" },
  // Southeast Asia.
  { bounds: [92, -11, 141, 23], shade: ["nature-banyan", "nature-fig", "nature-coconut-palm"], accent: "nature-flamboyant" },
  // Middle East and North Africa.
  { bounds: [-18, 15, 65, 38], shade: ["nature-date-palm", "nature-plane", "nature-olive"], accent: "nature-cypress" },
  // Mediterranean Europe.
  { bounds: [4, 35, 29, 46], shade: ["nature-plane", "nature-stone-pine", "nature-chestnut"], accent: "nature-cypress" },
  // Temperate and northern Europe.
  { bounds: [-11, 44, 60, 65], shade: ["nature-plane", "nature-oak", "nature-chestnut", "nature-beech"], accent: "nature-maple" },
  // North America.
  { bounds: [-140, 25, -52, 60], shade: ["nature-oak", "nature-maple", "nature-plane", "nature-chestnut"], accent: "nature-cherry" },
];

export function parkTrees(
  s: WorldSetting | undefined,
): { shade: readonly string[]; accent?: string } | undefined {
  if (!s) return;
  for (const r of parkRules) {
    const [w, south, e, n] = r.bounds;
    if (s.lon >= w && s.lon <= e && s.lat >= south && s.lat <= n)
      return { shade: r.shade, accent: r.accent };
  }
  if (s.climate === "arid") return { shade: ["nature-date-palm", "nature-olive"] };
  if (s.climate === "tropical" || s.climate === "monsoon")
    return { shade: ["nature-fig", "nature-coconut-palm"], accent: "nature-flamboyant" };
  return { shade: ["nature-plane", "nature-oak", "nature-broadleaf-mature"] };
}
