import type { GarmentKit } from "../types";

/**
 * South Asia. The through-line is unstitched cloth: a length wound round the
 * lower body and a second over the upper, with stitched garments arriving
 * unevenly. The broad bands use `sarong` for the lower drape and `wrap`
 * for the upper. Northern tailored ensembles pair the jama with trousers.
 */
export const southAsia: readonly GarmentKit[] = [
  {
    // Portraits inform the formal silhouettes and contrasts. The mix with everyday
    // wound cloth and the weights by occupation are reconstructions.
    // https://www.metmuseum.org/art/collection/search/448215
    // https://www.clevelandart.org/art/1945.170
    // https://www.clevelandart.org/art/2013.325
    id: "delhi-jama",
    label: "Delhi and Agra · jama, patka and wrapped cotton",
    scope: { years: [1526, 1800], cultures: ["south-asian"], bounds: [74, 25, 80, 30.8] },
    garment: [
      { value: "long-tunic", weight: 4 },
      { value: "open-robe", weight: 14, means: ["wealthy"] },
      { value: "open-robe", weight: 6, means: ["common"], sex: ["male"] },
      { value: "wrap", weight: 9, sex: ["female"] },
      { value: "tunic", weight: 3, means: ["poor", "common"] },
      { value: "tunic", weight: 8, means: ["poor", "common"], livelihoods: ["farmer", "farm-hand", "farm-labourer", "dyer", "weaver", "potter", "porter"] },
      { value: "none", weight: 5, means: ["poor"], sex: ["male"] },
    ],
    leggings: [
      { value: "trousers", weight: 6, garments: ["open-robe", "long-tunic", "tunic"] },
      { value: "wide", weight: 3, garments: ["long-tunic", "tunic"] },
      { value: "sarong", weight: 9, garments: ["wrap", "none", "tunic"] },
    ],
    front: [{ value: "cross", garments: ["open-robe"] }, { value: "closed", garments: ["long-tunic", "tunic", "wrap", "none"] }],
    cut: [{ value: "full", garments: ["open-robe"] }, { value: "straight", garments: ["long-tunic", "tunic", "wrap", "none"] }],
    sleeves: [{ value: "long", weight: 6 }, { value: "short", weight: 7, garments: ["tunic"] }],
    belt: [{ value: "sash", garments: ["open-robe", "long-tunic"] }, { value: "none", garments: ["wrap", "none", "tunic"] }],
    headwear: [
      { value: "none", weight: 4 }, { value: "veil", weight: 6, sex: ["female"] },
      { value: "turban", weight: 14, sex: ["male"], means: ["wealthy"] },
      { value: "turban", weight: 7, sex: ["male"], means: ["common"] },
      { value: "wrap", weight: 7, sex: ["male"], means: ["poor", "common"] },
      { value: "band", weight: 3, sex: ["male"], means: ["poor"] },
    ],
    footwear: [{ value: "none", weight: 6, means: ["poor"] }, { value: "sandals", weight: 3 }, { value: "slippers", weight: 6, means: ["wealthy"] }],
    over: [{ value: "none", weight: 5 }, { value: "shoulder-cloth", weight: 3, sex: ["male"] }],
    material: [{ value: "cotton", weight: 8 }, { value: "silk", weight: 7, means: ["wealthy"] }],
    dye: [{ value: "bleached", weight: 5 }, { value: "bleached", weight: 5, garments: ["open-robe"] },
      { value: "undyed", weight: 4, means: ["poor"] }, { value: "madder", weight: 3 }, { value: "indigo", weight: 3 },
      { value: "turmeric", weight: 2 }, { value: "lac", weight: 3, means: ["wealthy"] }, { value: "saffron", means: ["wealthy"] }],
    motif: [{ value: "plain", weight: 6 }, { value: "placket", weight: 4, garments: ["long-tunic", "tunic"] },
      { value: "band", weight: 4, garments: ["wrap", "open-robe"] }, { value: "stripes", weight: 2, garments: ["wrap"] },
      { value: "floral", weight: 6, means: ["wealthy"] }],
    trimPattern: [{ value: "none", weight: 6 }, { value: "dots", weight: 3 }, { value: "diamond", weight: 3, means: ["common", "wealthy"] }],
    trim: [{ value: "lac", weight: 3 }, { value: "indigo", weight: 3 }, { value: "turmeric", weight: 2 }, { value: "goldthread", weight: 4, means: ["wealthy"] }],
  },
  {
    id: "sa-early",
    label: "South Asia · unstitched cloth",
    scope: { years: [-3000, 500], cultures: ["south-asian"] },
    sleeves: [{ value: "long", weight: 4 }, { value: "short", weight: 3, garments: ["tunic", "shirt"] }, { value: "loose", weight: 2, garments: ["open-robe", "robe"] }],
    motif: [{ value: "plain", weight: 7 }, { value: "band", weight: 3, garments: ["wrap", "long-tunic", "open-robe"] }],
    garment: [
      { value: "wrap", weight: 5 },
      { value: "none", weight: 4, sex: ["male"] },
      { value: "none", weight: 3, means: ["poor"], sex: ["male"] },
      { value: "loincloth", weight: 3, means: ["poor"], sex: ["male"] },
      { value: "long-tunic", weight: 1, means: ["wealthy"] },
    ],
    leggings: [
      { value: "sarong", weight: 7 },
      { value: "none", weight: 2, means: ["poor"] },
    ],
    headwear: [
      { value: "none", weight: 5 },
      { value: "wrap", weight: 4 },
      { value: "band", weight: 2 },
      { value: "brimmed", weight: 2, livelihoods: ["farmer", "herder"] },
      { value: "fillet", weight: 2, means: ["wealthy"] },
      { value: "veil", weight: 1, sex: ["female"], means: ["wealthy"] },
    ],
    footwear: [
      { value: "none", weight: 7 },
      { value: "sandals", weight: 3 },
    ],
    belt: [
      { value: "sash", weight: 3 },
      { value: "cord", weight: 3 },
      { value: "none", weight: 3 },
    ],
    over: [
      { value: "none", weight: 6 },
      { value: "shoulder-cloth", weight: 3 },
    ],
  },
  {
    id: "sa-medieval",
    label: "South Asia · wound cloth, stitched at the edges",
    scope: { years: [500, 1500], cultures: ["south-asian"] },
    sleeves: [{ value: "long", weight: 4 }, { value: "short", weight: 3, garments: ["tunic", "shirt"] }, { value: "loose", weight: 2, garments: ["open-robe", "robe"] }],
    motif: [{ value: "plain", weight: 7 }, { value: "band", weight: 3, garments: ["wrap", "long-tunic", "open-robe"] }],
    garment: [
      { value: "wrap", weight: 5 },
      { value: "none", weight: 3, sex: ["male"] },
      { value: "tunic", weight: 3 },
      { value: "long-tunic", weight: 2, means: ["common", "wealthy"] },
      { value: "loincloth", weight: 2, means: ["poor"], sex: ["male"] },
    ],
    leggings: [
      { value: "sarong", weight: 7 },
      { value: "none", weight: 2, means: ["poor"] },
      { value: "wide", weight: 1, means: ["wealthy"] },
    ],
    headwear: [
      { value: "wrap", weight: 5 },
      { value: "none", weight: 4 },
      { value: "band", weight: 2 },
      { value: "brimmed", weight: 2, livelihoods: ["farmer", "herder"] },
      { value: "fillet", weight: 2, means: ["wealthy"] },
      { value: "veil", weight: 2, sex: ["female"] },
    ],
    footwear: [
      { value: "none", weight: 5 },
      { value: "sandals", weight: 5 },
      { value: "shoes", weight: 2, means: ["wealthy"] },
    ],
    belt: [
      { value: "sash", weight: 4 },
      { value: "cord", weight: 2 },
      { value: "none", weight: 2 },
    ],
  },
  {
    id: "sa-early-modern",
    label: "South Asia · the jama and the turban",
    scope: { years: [1500, 1850], cultures: ["south-asian"] },
    sleeves: [{ value: "long", weight: 4 }, { value: "short", weight: 3, garments: ["tunic", "shirt"] }, { value: "loose", weight: 2, garments: ["open-robe", "robe"] }],
    motif: [{ value: "plain", weight: 7 }, { value: "band", weight: 3, garments: ["wrap", "long-tunic", "open-robe"] }],
    garment: [
      // The open-fronted jama and angarkha are the northern courtly form; the
      // wound cloth underneath never went away.
      { value: "open-robe", weight: 4, means: ["common", "wealthy"] },
      { value: "wrap", weight: 4 },
      { value: "long-tunic", weight: 3 },
      { value: "none", weight: 3, means: ["poor"], sex: ["male"] },
      { value: "loincloth", weight: 2, means: ["poor"], sex: ["male"] },
    ],
    leggings: [
      { value: "sarong", weight: 5 },
      { value: "wide", weight: 4, means: ["common", "wealthy"] },
      { value: "none", weight: 2, means: ["poor"] },
    ],
    headwear: [
      { value: "wrap", weight: 7 },
      { value: "none", weight: 2 },
      { value: "cap", weight: 2 },
      { value: "veil", weight: 3, sex: ["female"] },
      { value: "brimmed", weight: 1, livelihoods: ["farmer", "herder"] },
    ],
    footwear: [
      { value: "sandals", weight: 5 },
      { value: "shoes", weight: 3, means: ["common", "wealthy"] },
      { value: "none", weight: 4, means: ["poor"] },
    ],
    belt: [
      { value: "sash", weight: 6 },
      { value: "none", weight: 2 },
      { value: "cord", weight: 2 },
    ],
  },
  {
    id: "sa-modern",
    label: "South Asia · mill cloth over the dhoti",
    scope: { years: [1850, 10001], cultures: ["south-asian"] },
    sleeves: [{ value: "long", weight: 4 }, { value: "short", weight: 3, garments: ["tunic", "shirt"] }, { value: "loose", weight: 2, garments: ["open-robe", "robe"] }],
    motif: [{ value: "plain", weight: 7 }, { value: "band", weight: 3, garments: ["wrap", "long-tunic", "open-robe"] }],
    garment: [
      { value: "shirt", weight: 5 },
      { value: "long-tunic", weight: 4 },
      { value: "wrap", weight: 4, sex: ["female"] },
      { value: "none", weight: 2, means: ["poor"], sex: ["male"] },
      { value: "open-robe", weight: 1, means: ["wealthy"] },
    ],
    leggings: [
      { value: "sarong", weight: 5 },
      { value: "trousers", weight: 4 },
      { value: "wide", weight: 3 },
    ],
    headwear: [
      { value: "none", weight: 5 },
      { value: "cap", weight: 3 },
      { value: "wrap", weight: 3 },
      { value: "veil", weight: 2, sex: ["female"] },
      { value: "brimmed", weight: 1, livelihoods: ["farmer"] },
    ],
    footwear: [
      { value: "sandals", weight: 5 },
      { value: "shoes", weight: 4 },
      { value: "none", weight: 2, means: ["poor"] },
    ],
  },
];
