import type { GarmentKit } from "../types";

/**
 * Inner Eurasia: the steppe and what borders it. Riding dress is the
 * organising fact, and it is the near-inverse of the Mediterranean — trousers
 * rather than a bare leg, boots rather than sandals, and a coat that wraps
 * across the body and is held with a sash. Felt does what linen does
 * elsewhere, and silk arrives along the routes as the thing that marks rank.
 *
 * Boots are close to universal here from the earliest band, which is unusual:
 * almost everywhere else in this atlas most people are barefoot or in sandals
 * for most of the record.
 */
export const innerEurasia: readonly GarmentKit[] = [
  {
    // Panjikent paintings and the surviving child's cotton kaftan from Sanjar-Shah.
    // The dotted borders stand in for woven roundels. Pattern also occurs on servants.
    // https://sogdians.si.edu/sidebars/sogdian-fashion/
    id: "sogdian-kaftan",
    label: "Sogdiana · belted kaftans and patterned tunics",
    scope: { years: [500, 801], cultures: ["inner-eurasian"], bounds: [63.1, 38, 69.7, 41.3] },
    garment: [{ value: "coat", weight: 6 }, { value: "coat", weight: 6, means: ["wealthy"] },
      { value: "tunic", weight: 5, sex: ["male"] }, { value: "long-tunic", weight: 4 },
      { value: "long-tunic", weight: 5, sex: ["female"] }, { value: "open-robe", weight: 7, sex: ["male"], livelihoods: ["herder", "soldier", "caravaneer"] }],
    cut: [{ value: "fitted", garments: ["coat", "open-robe"], sex: ["male"] },
      { value: "straight", garments: ["tunic", "long-tunic"] }, { value: "full", sex: ["female"] }],
    front: [{ value: "cross", garments: ["coat"] }, { value: "open", garments: ["open-robe"] },
      { value: "closed", garments: ["tunic", "long-tunic"] }],
    sleeves: [{ value: "long" }],
    belt: [{ value: "leather", weight: 6 }, { value: "sash", weight: 4, garments: ["tunic", "long-tunic"] }],
    leggings: [{ value: "trousers" }],
    footwear: [{ value: "boots", weight: 6 }, { value: "shoes", weight: 5, garments: ["tunic", "long-tunic"] }],
    headwear: [{ value: "none", weight: 7 }, { value: "cap", weight: 4 }, { value: "band", weight: 2 }, { value: "fillet", weight: 2, means: ["wealthy"] }],
    over: [{ value: "none" }],
    wrist: [{ value: "bangles", weight: 4, garments: ["coat"] }, { value: "none", weight: 3 }],
    material: [{ value: "cotton", weight: 6 }, { value: "wool", weight: 5 }, { value: "silk", weight: 3, means: ["common"] },
      { value: "silk", weight: 14, means: ["wealthy"] }],
    dye: [{ value: "madder", weight: 5 }, { value: "indigo", weight: 4 }, { value: "pomegranate", weight: 3 },
      { value: "undyed", weight: 2 }, { value: "lac", weight: 4, means: ["wealthy"] }],
    trim: [{ value: "bleached", weight: 4 }, { value: "madder", weight: 2 }, { value: "goldthread", weight: 4, means: ["wealthy"] }],
    motif: [{ value: "placket", weight: 5, garments: ["tunic", "long-tunic"] }, { value: "band", weight: 5 },
      { value: "floral", weight: 4 }, { value: "plain", weight: 2 }],
    trimPattern: [{ value: "dots", weight: 6 }, { value: "diamond", weight: 3 }, { value: "strip", weight: 2 }],
  },
  {
    id: "ie-early",
    label: "Inner Eurasia · riding dress",
    scope: { years: [-1500, 600], cultures: ["inner-eurasian"] },
    front: [{ value: "cross", garments: ["open-robe"] }],
    sleeves: [{ value: "long", weight: 8 }, { value: "short", weight: 1, garments: ["shirt", "tunic"] }],
    motif: [{ value: "plain", weight: 8 }, { value: "band", weight: 2, garments: ["open-robe", "long-tunic"] }],
    garment: [
      { value: "open-robe", weight: 5 },
      { value: "tunic", weight: 5 },
      { value: "coat", weight: 4 },
      { value: "long-tunic", weight: 2 },
    ],
    leggings: [
      { value: "trousers", weight: 7 },
      { value: "wide", weight: 3 },
      { value: "wrapped", weight: 2 },
    ],
    headwear: [
      { value: "cap", weight: 4 },
      { value: "fur-hat", weight: 2 },
      // The tall pointed felt hat of the Saka and their neighbours.
      { value: "conical", weight: 4 },
      { value: "wrap", weight: 3 },
      { value: "none", weight: 3 },
      { value: "hood", weight: 2 },
      { value: "fillet", weight: 1, means: ["wealthy"] },
    ],
    footwear: [
      { value: "boots", weight: 8 },
      { value: "shoes", weight: 3 },
      { value: "none", weight: 1, means: ["poor"] },
    ],
    belt: [
      { value: "sash", weight: 5 },
      { value: "leather", weight: 5 },
      { value: "cord", weight: 2 },
    ],
    over: [
      { value: "none", weight: 5 },
      { value: "cloak", weight: 3 },
      { value: "mantle", weight: 2 },
    ],
  },
  {
    id: "ie-medieval",
    label: "Inner Eurasia · the wrapped coat",
    scope: { years: [600, 1500], cultures: ["inner-eurasian"] },
    front: [{ value: "cross", garments: ["open-robe"] }],
    sleeves: [{ value: "long", weight: 8 }, { value: "short", weight: 1, garments: ["shirt", "tunic"] }],
    motif: [{ value: "plain", weight: 8 }, { value: "band", weight: 2, garments: ["open-robe", "long-tunic"] }],
    garment: [
      { value: "open-robe", weight: 7 },
      { value: "coat", weight: 4 },
      { value: "long-tunic", weight: 3 },
      { value: "tunic", weight: 2 },
    ],
    leggings: [
      { value: "trousers", weight: 7 },
      { value: "wide", weight: 4 },
      { value: "hose", weight: 1 },
    ],
    headwear: [
      { value: "cap", weight: 4 },
      // Fur turned up round a cloth crown: the Mongol and Turkic winter hat.
      { value: "fur-hat", weight: 5 },
      { value: "wrap", weight: 3 },
      { value: "hood", weight: 2 },
      { value: "none", weight: 2 },
      { value: "headscarf", weight: 3, sex: ["female"] },
      { value: "fillet", weight: 1, means: ["wealthy"] },
    ],
    footwear: [
      { value: "boots", weight: 8 },
      { value: "shoes", weight: 3 },
    ],
    belt: [
      { value: "sash", weight: 6 },
      { value: "leather", weight: 5 },
      { value: "wide", weight: 2 },
    ],
    over: [
      { value: "none", weight: 5 },
      { value: "cloak", weight: 3 },
      { value: "mantle", weight: 2 },
    ],
  },
  {
    id: "ie-early-modern",
    label: "Inner Eurasia · felt, fur and the sash",
    scope: { years: [1500, 1900], cultures: ["inner-eurasian"] },
    front: [{ value: "cross", garments: ["open-robe"] }],
    sleeves: [{ value: "long", weight: 8 }, { value: "short", weight: 1, garments: ["shirt", "tunic"] }],
    motif: [{ value: "plain", weight: 8 }, { value: "band", weight: 2, garments: ["open-robe", "long-tunic"] }],
    garment: [
      { value: "open-robe", weight: 6 },
      { value: "coat", weight: 5 },
      { value: "long-tunic", weight: 3 },
      { value: "shirt", weight: 2 },
    ],
    leggings: [
      { value: "trousers", weight: 7 },
      { value: "wide", weight: 4 },
    ],
    headwear: [
      { value: "cap", weight: 4 },
      { value: "fur-hat", weight: 4 },
      { value: "brimmed", weight: 2 },
      { value: "conical", weight: 2 },
      { value: "wrap", weight: 2 },
      { value: "headscarf", weight: 3, sex: ["female"] },
      { value: "none", weight: 2 },
    ],
    footwear: [
      { value: "boots", weight: 8 },
      { value: "shoes", weight: 3 },
    ],
    belt: [{ value: "sash", weight: 6 }, { value: "leather", weight: 5 }],
  },
  {
    id: "ie-modern",
    label: "Inner Eurasia · the coat over the shirt",
    scope: { years: [1900, 10001], cultures: ["inner-eurasian"] },
    front: [{ value: "cross", garments: ["open-robe"] }],
    sleeves: [{ value: "long", weight: 8 }, { value: "short", weight: 1, garments: ["shirt", "tunic"] }],
    motif: [{ value: "plain", weight: 8 }, { value: "band", weight: 2, garments: ["open-robe", "long-tunic"] }],
    garment: [
      { value: "shirt", weight: 6 },
      { value: "coat", weight: 5 },
      { value: "open-robe", weight: 3 },
      { value: "dress", weight: 3, sex: ["female"] },
    ],
    leggings: [
      { value: "trousers", weight: 8 },
      { value: "wide", weight: 2 },
    ],
    headwear: [
      { value: "cap", weight: 4 },
      { value: "fur-hat", weight: 2 },
      { value: "none", weight: 4 },
      { value: "headscarf", weight: 4, sex: ["female"] },
      { value: "brimmed", weight: 2 },
      { value: "ball-cap", weight: 2, ages: ["child", "youth", "adult"] },
    ],
    footwear: [
      { value: "boots", weight: 7 },
      { value: "shoes", weight: 5 },
    ],
  },
  {
    // The chuba: a long sheepskin or wool robe belted high so it bags over
    // the belt, one sleeve often off the shoulder, felt boots, a fur hat.
    id: "tibetan",
    label: "Tibet · the chuba",
    scope: { years: [600, 1950], bounds: [78, 27, 103, 38], except: [[80, 26, 88.2, 28.6]] },
    garment: [{ value: "robe", weight: 7 }, { value: "open-robe", weight: 3 }],
    sleeves: [{ value: "long", weight: 7 }, { value: "loose", weight: 3 }],
    leggings: [{ value: "trousers", weight: 6 }],
    headwear: [{ value: "cap", weight: 3 }, { value: "fur-hat", weight: 3 }, { value: "brimmed", weight: 2 }, { value: "none", weight: 3 }],
    footwear: [{ value: "boots" }],
    belt: [{ value: "sash" }],
    material: [{ value: "wool", weight: 6 }, { value: "fur", weight: 4 }],
    dye: [{ value: "undyed", weight: 5 }, { value: "madder", weight: 2 }, { value: "soot", weight: 2 }, { value: "bark", weight: 2 }],
    // Coral, turquoise and amber, and an amulet box on a cord.
    neck: [{ value: "strings", weight: 4, sex: ["female"] }, { value: "beads", weight: 3 }, { value: "pendant", weight: 2 }, { value: "none", weight: 3 }],
  },
  {
    // Nenets and Evenki: the closed hooded reindeer-skin coat (malitsa) and
    // fur boots; women's open coats edged with appliqué fur and beads.
    id: "siberian-reindeer",
    label: "Siberian herders · reindeer-skin coats",
    scope: { years: [1000, 1950], bounds: [60, 58, 180, 75] },
    village: true,
    garment: [{ value: "coat", weight: 8 }],
    sleeves: [{ value: "long" }],
    leggings: [{ value: "trousers" }],
    headwear: [{ value: "hood", weight: 7 }, { value: "fur-hat", weight: 3 }],
    footwear: [{ value: "boots" }],
    belt: [{ value: "leather" }],
    material: [{ value: "fur", weight: 7 }, { value: "hide", weight: 3 }],
    motif: [{ value: "band", weight: 5 }, { value: "plain", weight: 3 }],
    trimPattern: [{ value: "step", weight: 4 }, { value: "diamond", weight: 2 }],
  },
];
