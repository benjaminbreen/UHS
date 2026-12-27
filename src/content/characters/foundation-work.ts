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
  // Observers of the sky, calendar-keepers and later observatory fellows.
  { id: "astronomer", label: "Astronomer", activity: "Keeping the record", tier: "town", years: [-2200, 10001],
    capabilities: ["writing"], weight: 0.025, sex: "male", sexUntil: 1880, sexShare: 0.25, rank: "gentry",
    inventory: { water: 1, ledger: 1 },
    labels: [
      { scope: { years: [-2200, -200], bounds: [28, 22, 60, 40] }, label: "Stargazer" },
      { scope: { years: [-300, 1912], bounds: [100, 18, 146, 46] }, label: "Taishi Astronomer" },
      { scope: { years: [-300, 1850], bounds: [66, 5, 98, 35] }, label: "Jyotishi" },
      { scope: { years: [700, 1910], bounds: ISLAMIC }, label: "Munajjim" },
      { scope: { years: [1650, 1945], bounds: [-11, 35, 40, 62] }, label: "Observatory Fellow" },
      { scope: { years: [1950, 10001] }, label: "Astrophysicist" },
    ] },
  // Keepers of tablet houses, papyrus scrolls, monastic armaria and research libraries.
  { id: "librarian", label: "Librarian", activity: "Keeping the record", tier: "town", years: [-2200, 10001],
    capabilities: ["writing"], weight: 0.03, sex: "male", sexUntil: 1875, sexShare: 0.55, rank: "middling",
    inventory: { water: 1, ledger: 1 },
    labels: [
      { scope: { years: [-2200, -300], bounds: [28, 22, 60, 40] }, label: "Keeper of Tablets" },
      { scope: { years: [-400, 550], bounds: [-10, 29, 38, 48] }, label: "Keeper of Scrolls" },
      { scope: { years: [500, 1550], bounds: [-11, 35, 40, 62] }, label: "Armarius" },
      { scope: { years: [700, 1910], bounds: ISLAMIC }, label: "Khazin al-Kutub" },
      { scope: { years: [-200, 1850], bounds: [66, 5, 110, 35] }, label: "Sutra Keeper" },
    ] },
  // Masters, lecturers, mudarrisin, acharyas and university professors.
  { id: "professor", label: "Professor", activity: "Keeping the record", tier: "town", years: [-400, 10001],
    capabilities: ["writing"], weight: 0.035, sex: "male", sexUntil: 1900, sexShare: 0.35, rank: "gentry",
    inventory: { water: 1, ledger: 1 },
    labels: [
      { scope: { years: [-450, 550], bounds: [-10, 29, 38, 48] }, label: "Philosopher" },
      { scope: { years: [-300, 1850], bounds: [66, 5, 110, 35] }, label: "Acharya" },
      { scope: { years: [-200, 1912], bounds: [100, 18, 128, 46] }, label: "Boshi" },
      { scope: { years: [1100, 1920], bounds: [128, 30, 146, 46] }, label: "Sensei" },
      { scope: { years: [700, 1920], bounds: ISLAMIC }, label: "Mudarris" },
      { scope: { years: [1150, 1650], bounds: [-11, 35, 35, 62] }, label: "Master of Arts" },
    ] },
  // Apprentices of letters, novices, madrasa talibs and university undergraduates.
  { id: "student", label: "Student", activity: "Keeping the record", tier: "town", years: [-400, 10001],
    capabilities: ["writing"], weight: 0.05, ages: [15, 29], sex: "male", sexUntil: 1890, sexShare: 0.45, rank: "middling",
    inventory: { water: 1, bread: 1, ledger: 1 },
    labels: [
      { scope: { years: [-450, 550], bounds: [-10, 29, 38, 48] }, label: "Disciple" },
      { scope: { years: [500, 1550], bounds: [-11, 35, 40, 62] }, label: "Novice" },
      { scope: { years: [700, 1920], bounds: ISLAMIC }, label: "Talib" },
      { scope: { years: [-200, 1912], bounds: [100, 18, 146, 46] }, label: "Academy Scholar" },
      { scope: { years: [1200, 1945], bounds: [-85, 25, 35, 62] }, label: "Undergraduate" },
    ] },
  // Keepers of monastic physic gardens, herbalists and botanical naturalists.
  { id: "botanist", label: "Botanist", activity: "At the workbench", tier: "town", years: [1000, 10001],
    capabilities: ["writing"], weight: 0.02, sex: "male", sexUntil: 1870, sexShare: 0.35, rank: "middling",
    inventory: { water: 1, tool: 1 },
    labels: [
      { scope: { years: [1000, 1600], bounds: [-11, 35, 40, 62] }, label: "Monastic Herbalist" },
      { scope: { years: [1550, 1850], bounds: [-85, 25, 40, 62] }, label: "Physic Gardener" },
    ] },
  // Bone-setters, barber-surgeons, Islamic jarrahs and operating-theatre surgeons.
  { id: "surgeon", label: "Surgeon", activity: "Tending the sick", tier: "town", years: [-500, 10001],
    capabilities: ["urban_settlement"], weight: 0.03, sex: "male", sexUntil: 1890, sexShare: 0.3, rank: "middling",
    inventory: { water: 1, "doctor-bag": 1 },
    labels: [
      { scope: { years: [-500, 1100] }, label: "Bone-setter" },
      { scope: { years: [750, 1900], bounds: ISLAMIC }, label: "Jarrah" },
      { scope: { years: [1100, 1800], bounds: [-11, 35, 35, 62] }, label: "Barber-Surgeon" },
      { scope: { years: [1950, 10001] }, label: "Hospital Surgeon" },
    ] },
  // Resident Christian and Buddhist monastics inside self-contained monastic communities.
  { id: "monastic", label: "Monk", activity: "At the rite", tier: "town", years: [-400, 10001],
    weight: 0, rank: "middling",
    inventory: { water: 1, bread: 1, ledger: 1 },
    labels: [
      { scope: { years: [500, 1900], bounds: [-11, 35, 19, 62] }, label: "Benedictine Monk" },
      { scope: { years: [400, 10001], bounds: [19, 34, 48, 64] }, label: "Orthodox Monk" },
      { scope: { years: [-300, 10001], bounds: [68, 5, 108, 30] }, label: "Bhikkhu Monk" },
      { scope: { years: [400, 10001], bounds: [100, 18, 146, 46] }, label: "Buddhist Monk" },
      { scope: { years: [750, 10001], bounds: [76, 27, 104, 37] }, label: "Tibetan Monk" },
    ] },
];
