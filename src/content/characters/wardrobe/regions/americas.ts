import type { GarmentKit } from "../types";

/**
 * The Andes and Mesoamerica. Both dress from rectangles taken straight off the
 * loom and never cut: a poncho or tunic with a slit for the head, a wound
 * lower cloth, and a mantle knotted at the shoulder. So `poncho`, `mantle` and
 * `loincloth` carry these regions, and the flared European silhouettes have no
 * business here.
 *
 * Colour is the other half of it. Cochineal, indigo, relbunium and q'olle were
 * local and abundant, so brilliant cloth was ordinary here rather than a
 * luxury — the opposite of the European case. Both kits therefore carry their
 * own palettes, vivid at every rung, and banded patterning as the default.
 */
const andeanDyes = [
  { value: "relbunium" as const, weight: 6 },
  { value: "qolle" as const, weight: 6 },
  { value: "undyed" as const, weight: 5 },
  { value: "ochre" as const, weight: 4 },
  { value: "umber" as const, weight: 3 },
  { value: "chilca" as const, weight: 4 },
  { value: "indigo" as const, weight: 5 },
  { value: "cochineal" as const, weight: 4, means: ["common", "wealthy"] as const },
  { value: "vermilion" as const, weight: 2, means: ["wealthy"] as const },
  { value: "goldthread" as const, weight: 1, means: ["wealthy"] as const },
];
const mesoDyes = [
  { value: "achiote" as const, weight: 6 },
  { value: "mayablue" as const, weight: 6 },
  { value: "undyed" as const, weight: 5 },
  { value: "indigo" as const, weight: 4 },
  { value: "ochre" as const, weight: 3 },
  { value: "logwood" as const, weight: 4 },
  { value: "cochineal" as const, weight: 5, means: ["common", "wealthy"] as const },
  { value: "purpura" as const, weight: 2, means: ["wealthy"] as const },
  { value: "goldthread" as const, weight: 1, means: ["wealthy"] as const },
];
/** Bands off the loom, because that is how the cloth came off it. */
const banded = [
  { value: "stripes" as const, weight: 6 },
  { value: "band" as const, weight: 3 },
  { value: "yoke" as const, weight: 2 },
  { value: "plain" as const, weight: 2 },
];

export const americas: readonly GarmentKit[] = [
  {
    // An inference for the dry north, before the later loom traditions.
    id: "arid-mexico-early",
    label: "Northern Mexico · skins, plant fibre and cord",
    scope: { years: [-9000, -2000], bounds: [-115, 21, -98, 32] },
    ornament: [{ value: "shell", weight: 3 }, { value: "bone", weight: 3 }, { value: "jet" }],
    garment: [{ value: "wrap", weight: 4 }, { value: "skirt", weight: 2 }, { value: "loincloth", weight: 3, sex: ["male"] }],
    material: [{ value: "agave", weight: 5 }, { value: "hide", weight: 4 }],
    dye: [{ value: "undyed", weight: 4 }, { value: "ochre", weight: 3 }, { value: "umber" }, { value: "bark", weight: 2 }, { value: "clay" }],
    over: [{ value: "none", weight: 5 }, { value: "shoulder-cloth" }],
    headwear: [{ value: "band" }, { value: "none", weight: 4 }],
    neck: [{ value: "beads", weight: 2 }, { value: "pendant" }, { value: "none", weight: 3 }],
    leggings: [{ value: "none" }],
    belt: [{ value: "cord", weight: 3 }, { value: "none" }],
    footwear: [{ value: "sandals", weight: 2 }, { value: "none", weight: 5 }],
    sleeves: [{ value: "none" }],
    motif: [{ value: "plain", weight: 5 }, { value: "band" }],
    trimPattern: [{ value: "none", weight: 4 }, { value: "dots" }],
  },
  {
    // A rectangular top and wrapped layer stand for the huipil and skirt.
    id: "mexica-highlands",
    label: "Central Mexico · huipil, skirt and shoulder mantle",
    scope: { years: [1325, 1522], cultures: ["mesoamerican"], bounds: [-100.4, 18.2, -97.7, 20.3] },
    garment: [
      { value: "long-tunic", sex: ["female"], weight: 5 }, { value: "tunic", sex: ["female"], weight: 3 },
      { value: "loincloth", sex: ["male"], weight: 6 }, { value: "tunic", sex: ["male"], weight: 2 },
    ],
    material: [{ value: "agave", means: ["poor", "common"], weight: 6 },
      { value: "cotton", means: ["common"], weight: 3 }, { value: "cotton", means: ["wealthy"] }],
    sleeves: [{ value: "short", weight: 4 }, { value: "none", weight: 3 }],
    leggings: [{ value: "sarong", sex: ["female"] }, { value: "none", sex: ["male"] }],
    over: [{ value: "none", sex: ["female"], weight: 6 }, { value: "none", means: ["poor"], weight: 2 },
      { value: "mantle", sex: ["male"], weight: 6 }, { value: "shoulder-cloth", weight: 2 }],
    headwear: [{ value: "none", weight: 7 }, { value: "band", weight: 2 }, { value: "fillet", means: ["wealthy"] }],
    hairdress: [{ value: "braids", sex: ["female"], weight: 3 }, { value: "none", weight: 2 }],
    motif: [{ value: "yoke", sex: ["female"], weight: 4 }, { value: "band", weight: 2 }, { value: "plain", weight: 3 }],
    trimPattern: [{ value: "step", weight: 4 }, { value: "diamond", weight: 2 }, { value: "none", weight: 3 }],
    belt: [{ value: "sash", sex: ["female"], weight: 5 }, { value: "cord", weight: 2 }, { value: "none" }],
    dye: [{ value: "undyed", weight: 7 }, { value: "ochre", weight: 2 }, { value: "achiote", weight: 2 },
      { value: "indigo", weight: 3, means: ["common", "wealthy"] }, { value: "cochineal", weight: 4, means: ["wealthy"] }],
    trim: [{ value: "achiote", weight: 2 }, { value: "soot", weight: 3 }, { value: "indigo", weight: 3 }, { value: "cochineal", means: ["wealthy"], weight: 2 }],
  },
  {
    id: "inca-highlands",
    label: "Inca highlands · unku, wrapped dress and pinned mantle",
    scope: { years: [1438, 1534], cultures: ["andean"], bounds: [-76, -19, -68, -10] },
    garment: [{ value: "tunic", sex: ["male"] }, { value: "long-tunic", sex: ["female"], weight: 5 }, { value: "wrap", sex: ["female"], weight: 3 }],
    sleeves: [{ value: "none", weight: 6 }, { value: "short", weight: 2 }],
    over: [{ value: "mantle", sex: ["female"], weight: 6 }, { value: "none", sex: ["male"], weight: 5 }, { value: "shoulder-cloth", weight: 3 }],
    material: [{ value: "camelid", weight: 9 }, { value: "cotton", weight: 3 }],
    headwear: [{ value: "band", weight: 5, sex: ["male"] }, { value: "cap", sex: ["male"], weight: 2 }, { value: "none", weight: 3 }, { value: "fillet", means: ["wealthy"] }],
    belt: [{ value: "sash", weight: 6, sex: ["female"] }, { value: "cord" }, { value: "none", sex: ["male"], weight: 4 }],
    motif: [{ value: "plain", weight: 5 }, { value: "band", weight: 4 }, { value: "stripes", weight: 2 }, { value: "yoke", weight: 4, means: ["wealthy"] }],
    trimPattern: [{ value: "step", weight: 3 }, { value: "diamond", weight: 3 }, { value: "none", weight: 2 }],
    dye: andeanDyes.filter((o) => o.value !== "goldthread" && o.value !== "vermilion"),
  },
  {
    id: "andes",
    label: "Andes · the loomed rectangle",
    scope: { years: [-2500, 1550], cultures: ["andean"] },
    sleeves: [{ value: "short", weight: 7, garments: ["tunic", "long-tunic", "shirt", "dress", "skirt"] }, { value: "long", weight: 2, garments: ["shirt", "coat", "dress"] }],
    garment: [
      { value: "poncho", weight: 6 },
      { value: "tunic", weight: 5 },
      { value: "long-tunic", weight: 3, sex: ["female"] },
      { value: "loincloth", weight: 2, means: ["poor"], sex: ["male"] },
    ],
    leggings: [
      { value: "none", weight: 7 },
      { value: "wrapped", weight: 2 },
    ],
    headwear: [
      { value: "none", weight: 4 },
      { value: "cap", weight: 4 },
      { value: "band", weight: 4 },
      { value: "brimmed", weight: 2, livelihoods: ["farmer", "herder"] },
      { value: "fillet", weight: 2, means: ["wealthy"] },
      { value: "plume", weight: 2, means: ["wealthy"] },
    ],
    footwear: [
      { value: "sandals", weight: 6 },
      { value: "none", weight: 5 },
    ],
    belt: [
      { value: "sash", weight: 6 },
      { value: "cord", weight: 3 },
      { value: "none", weight: 2 },
    ],
    // The lliclla and its relatives: a rectangle pinned at the shoulder, and
    // usually the brightest thing anyone is wearing.
    over: [
      { value: "mantle", weight: 5 },
      { value: "none", weight: 4 },
      { value: "shoulder-cloth", weight: 2 },
    ],
    material: [
      { value: "camelid", weight: 7 },
      { value: "cotton", weight: 5 },
      { value: "hide", weight: 1 },
    ],
    dye: andeanDyes,
    motif: banded,
  },
  {
    // The bowler (1849) reached Andean market women in the 1920s.
    id: "andes-bombin",
    label: "Andes · the bowler",
    scope: { years: [1920, 10001], cultures: ["andean"] },
    headwear: [
      { value: "bowler", weight: 4, sex: ["female"] },
      { value: "brimmed", weight: 3, sex: ["female"] },
      { value: "none", weight: 2, sex: ["female"] },
    ],
  },
  {
    id: "andes-colonial",
    label: "Andes · the loom under the shirt",
    scope: { years: [1550, 10001], cultures: ["andean"] },
    sleeves: [{ value: "short", weight: 7, garments: ["tunic", "long-tunic", "shirt", "dress", "skirt"] }, { value: "long", weight: 2, garments: ["shirt", "coat", "dress"] }],
    garment: [
      { value: "shirt", weight: 5 },
      { value: "poncho", weight: 5 },
      { value: "tunic", weight: 3 },
      { value: "dress", weight: 3, sex: ["female"] },
    ],
    leggings: [
      { value: "trousers", weight: 5 },
      { value: "none", weight: 3 },
      { value: "wide", weight: 2 },
    ],
    headwear: [
      { value: "brimmed", weight: 5 },
      { value: "cap", weight: 3 },
      { value: "none", weight: 3 },
      { value: "band", weight: 2 },
    ],
    footwear: [
      { value: "sandals", weight: 5 },
      { value: "shoes", weight: 4 },
      { value: "none", weight: 2, means: ["poor"] },
    ],
    over: [
      { value: "mantle", weight: 4 },
      { value: "none", weight: 5 },
    ],
    material: [
      { value: "wool", weight: 7 },
      { value: "cotton", weight: 5 },
    ],
    dye: andeanDyes,
    motif: banded,
  },
  {
    id: "mesoamerica",
    label: "Mesoamerica · cotton off the backstrap loom",
    scope: { years: [-2000, 1550], cultures: ["mesoamerican"] },
    sleeves: [{ value: "short", weight: 7, garments: ["tunic", "long-tunic", "shirt", "dress", "skirt"] }, { value: "long", weight: 2, garments: ["shirt", "coat", "dress"] }],
    garment: [
      { value: "none", weight: 5, sex: ["male"] },
      { value: "poncho", weight: 4 },
      { value: "long-tunic", weight: 5, sex: ["female"] },
      { value: "tunic", weight: 3 },
      { value: "loincloth", weight: 5, means: ["poor", "common"], sex: ["male"] },
    ],
    leggings: [
      { value: "none", weight: 7 },
      { value: "sarong", weight: 3, sex: ["female"] },
    ],
    headwear: [
      { value: "none", weight: 5 },
      { value: "band", weight: 4 },
      { value: "brimmed", weight: 2, livelihoods: ["farmer"] },
      { value: "plume", weight: 3, means: ["wealthy"] },
      { value: "fillet", weight: 2, means: ["wealthy"] },
    ],
    footwear: [
      { value: "none", weight: 6 },
      { value: "sandals", weight: 5 },
    ],
    belt: [
      { value: "sash", weight: 6 },
      { value: "cord", weight: 3 },
      { value: "none", weight: 2 },
    ],
    // The tilmatli, knotted at the shoulder, and the rank it carried.
    over: [
      { value: "mantle", weight: 5 },
      { value: "none", weight: 4 },
      { value: "shoulder-cloth", weight: 2 },
    ],
    material: [
      { value: "cotton", weight: 7 },
      { value: "agave", weight: 4 },
      { value: "barkcloth", weight: 3 },
      { value: "hide", weight: 1 },
    ],
    dye: mesoDyes,
    motif: banded,
  },
  {
    id: "mesoamerica-colonial",
    label: "Mesoamerica · the shirt over the loom",
    scope: { years: [1550, 10001], cultures: ["mesoamerican"] },
    sleeves: [{ value: "short", weight: 7, garments: ["tunic", "long-tunic", "shirt", "dress", "skirt"] }, { value: "long", weight: 2, garments: ["shirt", "coat", "dress"] }],
    garment: [
      { value: "shirt", weight: 5 },
      { value: "long-tunic", weight: 4, sex: ["female"] },
      { value: "poncho", weight: 3 },
      { value: "tunic", weight: 3 },
    ],
    leggings: [
      { value: "trousers", weight: 5 },
      { value: "none", weight: 3 },
      { value: "sarong", weight: 2, sex: ["female"] },
    ],
    headwear: [
      { value: "brimmed", weight: 6 },
      { value: "none", weight: 3 },
      { value: "headscarf", weight: 3, sex: ["female"] },
      { value: "cap", weight: 2 },
    ],
    footwear: [
      { value: "sandals", weight: 6 },
      { value: "shoes", weight: 3 },
      { value: "none", weight: 2, means: ["poor"] },
    ],
    over: [
      { value: "mantle", weight: 3 },
      { value: "none", weight: 6 },
    ],
    material: [
      { value: "cotton", weight: 7 },
      { value: "wool", weight: 3 },
    ],
    dye: mesoDyes,
    motif: banded,
  },
];
