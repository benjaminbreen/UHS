import type { Livelihood } from "./context-types";

// Work at and for the houses of worship: digging their graves, visiting their
// shrines, and making their books. The copying itself is the scribe's. Their
// days are in economy/foundation-recipes.ts.

const ISLAMIC: Livelihood["bounds"] = [-17, 12, 63, 45];

export const foundationLivelihoods: readonly Livelihood[] = [
  // Rome's fossores dug the catacomb galleries and sold the graves in them
  // from the late 100s until burial there stopped in the 400s.
  { id: "fossor", label: "Gravedigger", activity: "At the rite", tier: "town", years: [150, 10001],
    bounds: [-11, 30, 45, 62], capabilities: ["urban_settlement"], weight: 0.04, sex: "male", rank: "labouring",
    inventory: { water: 1, bread: 1, tool: 1 },
    labels: [{ scope: { years: [150, 500], bounds: [6, 36, 19, 47] }, label: "Fossor" }] },
  // A visitor, not a resident: the road's pilgrims are wayfarers. This is the
  // start for someone who asks to be one.
  { id: "pilgrim", label: "Pilgrim", activity: "Traveling", tier: "village", years: [-1500, 10001], weight: 0, rank: "labouring",
    inventory: { water: 2, bread: 1, coin: 2 },
    labels: [
      { scope: { years: [630, 10001], bounds: [38, 20, 41, 25] }, label: "Hajji" },
      // The 88 temples of Shikoku, walked by ordinary people from the 1600s.
      { scope: { years: [1600, 10001], bounds: [132, 32.7, 134.8, 34.5] }, label: "Henro" },
    ] },
  // Gold leaf and colour on the page, in monasteries and the lay workshops
  // that took the trade over from the 1200s; muzahhib in Arabic, naqqash at
  // the Persian and Ottoman courts.
  { id: "illuminator", label: "Illuminator", activity: "At the workbench", tier: "town", years: [400, 1850],
    bounds: [-18, 3, 146, 62], capabilities: ["writing"], weight: 0.03, sex: "male", sexUntil: 1300, sexShare: 0.15, rank: "middling",
    inventory: { water: 1, tool: 1 },
    labels: [
      { scope: { years: [1300, 1650], bounds: [-8.5, 49.8, 2, 61] }, label: "Limner" },
      { scope: { years: [900, 1850], bounds: ISLAMIC }, label: "Muzahhib" },
      { scope: { years: [1300, 1850], bounds: [26, 25, 68, 42] }, label: "Naqqash" },
      { scope: { years: [1550, 1850], bounds: [68, 20, 90, 34] }, label: "Miniature Painter" },
      // Goryeo and Heian sutras in gold and silver on indigo paper.
      { scope: { years: [700, 1600], bounds: [124, 30, 146, 46] }, label: "Sutra Illuminator" },
    ] },
  // Codices sewn onto cords between wooden boards, then pasteboard and gold
  // tooling; in China and Japan, printed sheets folded and stitched.
  { id: "bookbinder", label: "Bookbinder", activity: "At the workbench", tier: "town", years: [300, 10001],
    bounds: [-18, -35, 146, 72], capabilities: ["writing"], weight: 0.03, sex: "male", sexUntil: 1850, sexShare: 0.4, rank: "labouring",
    inventory: { water: 1, tool: 1 },
    labels: [{ scope: { years: [800, 1900], bounds: ISLAMIC }, label: "Mujallid" }] },
];
