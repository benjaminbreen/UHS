import type { GarmentKit } from "../types";

const japan = {
  cultures: ["east-asian"], bounds: [128, 30, 146, 46],
  except: [[124, 34.2, 129.6, 43.5], [128, 42.3, 139.5, 46]],
} as const;
const outdoor = ["farmer", "farm-hand", "farm-labourer", "fisher", "boatman", "porter"] as const;
const handwork = [...outdoor, "weaver", "dyer", "carpenter", "potter", "blacksmith", "spinner"] as const;
const bast: GarmentKit["material"] = [
  { value: "hemp", weight: 7 }, { value: "ramie", weight: 3 },
  { value: "silk", weight: 18, means: ["wealthy"] },
];
const japanDyes: GarmentKit["dye"] = [
  { value: "indigo", weight: 5 }, { value: "undyed", weight: 4 }, { value: "ash", weight: 2 },
  { value: "bark", weight: 2 }, { value: "kariyasu", weight: 2 }, { value: "safflower", weight: 2 },
  { value: "murasaki", weight: 5, means: ["wealthy"] }, { value: "bleached", weight: 3, means: ["wealthy"] },
];
/**
 * East Asia. The constant is a cross-collar robe wrapped left over right and
 * held with a sash — shenyi, hanfu, kimono, hanbok, ao dai's ancestors — so
 * `open-robe` carries the region in every band, and the sash rather than a
 * buckled belt holds it shut. Trousers sit under the robe rather than instead
 * of it, which is why `wide` runs alongside the robe rather than against it.
 *
 * Fibre is the status axis here more than cut: hemp and ramie for most people
 * for most of the record, cotton spreading late, silk marking the few.
 */
export const eastAsia: readonly GarmentKit[] = [
  {
    id: "japan-kosode",
    label: "Japan · kosode, obi and sandals",
    scope: { ...japan, years: [1580, 1900] },
    // Small stencilled repeats and larger pictorial designs share a palette, but read differently at play scale.
    // https://www.metmuseum.org/art/collection/search/61835
    dye: japanDyes,
    material: bast,
    motif: [
      { value: "plain", weight: 5 }, { value: "band", weight: 2 }, { value: "plaid", weight: 3 },
      { value: "stripes", weight: 3 }, { value: "floral", weight: 5, means: ["common", "wealthy"], sex: ["female"] },
      { value: "floral", weight: 3, means: ["wealthy"] },
    ],
    trimPattern: [{ value: "dots", weight: 4 }, { value: "diamond", weight: 3 }, { value: "none", weight: 5 }],
    trim: [{ value: "bleached", weight: 3 }, { value: "safflower", weight: 2 }, { value: "kuchinashi" }, { value: "goldthread", means: ["wealthy"] }],
    garment: [{ value: "open-robe", weight: 7 }, { value: "tunic", weight: 5, livelihoods: handwork }],
    front: [{ value: "cross" }],
    sleeves: [{ value: "loose", weight: 7, garments: ["open-robe"] }, { value: "long", weight: 2 }],
    cut: [{ value: "straight" }],
    leggings: [
      { value: "none", weight: 6, garments: ["open-robe"] },
      { value: "wide", weight: 2, sex: ["male"], garments: ["open-robe"] },
      { value: "wrapped", weight: 5, garments: ["tunic"] }, { value: "wide", weight: 2, garments: ["tunic"] },
    ],
    belt: [{ value: "obi", garments: ["open-robe"] }, { value: "sash", garments: ["tunic"] }],
    headwear: [{ value: "none", weight: 8 }, { value: "conical", weight: 8, livelihoods: outdoor }, { value: "band", weight: 4, livelihoods: handwork }],
    footwear: [{ value: "sandals", weight: 8 }, { value: "none", weight: 1, means: ["poor"] }],
    over: [{ value: "none" }],
    accessory: [{ value: "fan", weight: 8, roles: ["geisha"] }, { value: "fan", weight: 1, means: ["wealthy"], ages: ["adult", "elder"] },
      { value: "walking-cane", weight: 1, ages: ["elder"] }, { value: "none", weight: 4 }],
  },
  {
    // Cotton reached more households via coastal shipping in the later seventeenth century.
    // https://www.metmuseum.org/press/exhibitions/2022/kimono-style
    id: "japan-cotton",
    label: "Edo Japan · cotton work clothes and fine silk",
    scope: { ...japan, years: [1670, 1900] },
    material: [{ value: "cotton", weight: 14 }, { value: "cotton", weight: 6, livelihoods: handwork }, ...bast],
  },
  {
    // Ippen's scroll records crowds and travellers. The weights below express plausible alternatives.
    // https://emuseum.nich.go.jp/detail?content_base_id=100156&content_part_id=0&content_pict_id=0&langId=en&webView=
    // https://www.gov-online.go.jp/pdf/hlj/20200901/20200901all.pdf#page=6
    id: "japan-medieval",
    label: "Kamakura and Muromachi Japan · small-sleeved robes and hakama",
    scope: { ...japan, years: [1185, 1580] },
    garment: [
      { value: "open-robe", weight: 6 }, { value: "long-tunic", weight: 3, sex: ["male"] },
      { value: "tunic", weight: 9, livelihoods: handwork }, { value: "tunic", weight: 3, means: ["poor"] },
    ],
    front: [{ value: "cross" }], cut: [{ value: "straight" }],
    sleeves: [{ value: "long", weight: 6 }, { value: "short", weight: 4, garments: ["tunic"] },
      { value: "loose", weight: 5, means: ["wealthy"], garments: ["open-robe"] }],
    leggings: [
      { value: "none", weight: 5, garments: ["open-robe"] },
      { value: "wide", weight: 8, sex: ["male"] },
      { value: "wide", weight: 3, garments: ["tunic", "long-tunic"] },
      { value: "wrapped", weight: 4, garments: ["tunic"], livelihoods: outdoor },
    ],
    belt: [{ value: "sash", weight: 6 }, { value: "cord", weight: 3, means: ["poor"] }],
    headwear: [{ value: "none", weight: 6 }, { value: "conical", weight: 8, livelihoods: outdoor },
      { value: "band", weight: 4, livelihoods: handwork }, { value: "kerchief", weight: 2, sex: ["female"], livelihoods: handwork }],
    over: [{ value: "none" }],
    footwear: [{ value: "sandals", weight: 7 }, { value: "none", weight: 3, means: ["poor"] }],
    material: bast, dye: japanDyes,
    motif: [{ value: "plain", weight: 7 }, { value: "band", weight: 3 }, { value: "stitch", weight: 2 },
      { value: "floral", weight: 5, means: ["wealthy"] }],
    trimPattern: [{ value: "none", weight: 5 }, { value: "diamond", weight: 2 }, { value: "dots", weight: 3, means: ["common", "wealthy"] }],
  },
  {
    id: "japan-early",
    label: "Early Japan · bare heads and straw hats",
    scope: { ...japan, years: [300, 1185] },
    material: bast,
    // The continent's cloth cap was court dress here; working people went bareheaded or under straw.
    headwear: [{ value: "none", weight: 8 }, { value: "conical", weight: 3, livelihoods: ["farmer", "fisher"] }],
  },
  {
    id: "ea-early",
    label: "East Asia · hemp and the wrapped robe",
    scope: { years: [-2000, 600], cultures: ["east-asian"] },
    front: [{ value: "cross", garments: ["open-robe", "robe", "long-tunic"] }],
    sleeves: [{ value: "long", weight: 5 }, { value: "loose", weight: 4, garments: ["robe", "open-robe", "long-tunic"] }, { value: "short", weight: 2, garments: ["tunic", "shirt"] }],
    motif: [{ value: "plain", weight: 8 }, { value: "band", weight: 2, garments: ["robe", "open-robe", "long-tunic"] }],
    garment: [
      { value: "open-robe", weight: 5 },
      { value: "long-tunic", weight: 4 },
      { value: "tunic", weight: 3 },
      { value: "none", weight: 2, means: ["poor"], sex: ["male"] },
      { value: "loincloth", weight: 2, means: ["poor"], sex: ["male"] },
    ],
    leggings: [
      { value: "wide", weight: 5 },
      { value: "none", weight: 3 },
      { value: "wrapped", weight: 2 },
    ],
    headwear: [
      { value: "none", weight: 4 },
      { value: "cap", weight: 4 },
      { value: "band", weight: 3 },
      { value: "conical", weight: 3, livelihoods: ["farmer", "fisher"] },
      { value: "wrap", weight: 2 },
      { value: "fillet", weight: 1, means: ["wealthy"] },
    ],
    footwear: [
      { value: "sandals", weight: 5 },
      { value: "none", weight: 4 },
      { value: "shoes", weight: 3, means: ["common", "wealthy"] },
    ],
    // A sash, not a buckle: the robe is held shut rather than cinched.
    belt: [
      { value: "sash", weight: 7 },
      { value: "cord", weight: 2 },
      { value: "none", weight: 1 },
    ],
    over: [
      { value: "none", weight: 6 },
      { value: "mantle", weight: 2 },
      { value: "cloak", weight: 1 },
    ],
    // Cotton only becomes ordinary cloth here late. Before that the plain
    // stuff is bast fibre, and silk is what marks the few.
    material: [
      { value: "hemp", weight: 6 },
      { value: "ramie", weight: 5 },
      { value: "felt", weight: 2 },
      { value: "wool", weight: 2 },
      { value: "silk", weight: 3, means: ["wealthy"] },
    ],
  },
  {
    id: "ea-classical",
    label: "East Asia · the robe and the cap",
    scope: { years: [600, 1400], cultures: ["east-asian"] },
    front: [{ value: "cross", garments: ["open-robe", "robe", "long-tunic"] }],
    sleeves: [{ value: "long", weight: 5 }, { value: "loose", weight: 4, garments: ["robe", "open-robe", "long-tunic"] }, { value: "short", weight: 2, garments: ["tunic", "shirt"] }],
    motif: [{ value: "plain", weight: 8 }, { value: "band", weight: 2, garments: ["robe", "open-robe", "long-tunic"] }],
    garment: [
      { value: "open-robe", weight: 6 },
      { value: "long-tunic", weight: 4 },
      { value: "tunic", weight: 3 },
      { value: "none", weight: 1, means: ["poor"], sex: ["male"] },
    ],
    leggings: [
      { value: "wide", weight: 5 },
      { value: "hose", weight: 3 },
      { value: "none", weight: 2 },
    ],
    headwear: [
      { value: "cap", weight: 5 },
      { value: "none", weight: 3 },
      { value: "conical", weight: 3, livelihoods: ["farmer", "fisher"] },
      { value: "wrap", weight: 2 },
      { value: "veil", weight: 1, sex: ["female"], means: ["wealthy"] },
      { value: "fillet", weight: 1, means: ["wealthy"] },
    ],
    footwear: [
      { value: "shoes", weight: 6 },
      { value: "sandals", weight: 4 },
      { value: "none", weight: 2, means: ["poor"] },
    ],
    belt: [{ value: "sash", weight: 8 }, { value: "cord", weight: 2 }],
    // Cotton only becomes ordinary cloth here late. Before that the plain
    // stuff is bast fibre, and silk is what marks the few.
    material: [
      { value: "hemp", weight: 6 },
      { value: "ramie", weight: 5 },
      { value: "felt", weight: 2 },
      { value: "wool", weight: 2 },
      { value: "silk", weight: 3, means: ["wealthy"] },
    ],
  },
  {
    id: "ea-late-imperial",
    label: "East Asia · cotton spreads, the robe stays",
    scope: { years: [1400, 1900], cultures: ["east-asian"] },
    front: [{ value: "cross", garments: ["open-robe", "robe", "long-tunic"] }],
    sleeves: [{ value: "long", weight: 5 }, { value: "loose", weight: 4, garments: ["robe", "open-robe", "long-tunic"] }, { value: "short", weight: 2, garments: ["tunic", "shirt"] }],
    motif: [{ value: "plain", weight: 8 }, { value: "band", weight: 2, garments: ["robe", "open-robe", "long-tunic"] }],
    garment: [
      { value: "open-robe", weight: 6 },
      { value: "long-tunic", weight: 4 },
      { value: "tunic", weight: 4 },
      { value: "shirt", weight: 1 },
    ],
    leggings: [
      { value: "wide", weight: 6 },
      { value: "trousers", weight: 3 },
      { value: "hose", weight: 2 },
    ],
    headwear: [
      { value: "cap", weight: 5 },
      { value: "conical", weight: 4, livelihoods: ["farmer", "fisher"] },
      { value: "conical", weight: 2 },
      { value: "none", weight: 3 },
      { value: "wrap", weight: 2 },
      { value: "fillet", weight: 1, means: ["wealthy"] },
    ],
    footwear: [
      { value: "shoes", weight: 7 },
      { value: "sandals", weight: 3 },
      { value: "none", weight: 1, means: ["poor"] },
    ],
    belt: [{ value: "sash", weight: 7 }, { value: "leather", weight: 2 }],
  },
  {
    id: "ea-modern",
    label: "East Asia · the shirt, and the robe kept for occasions",
    scope: { years: [1900, 1950], cultures: ["east-asian"] },
    front: [{ value: "cross", garments: ["open-robe", "robe", "long-tunic"] }],
    sleeves: [{ value: "long", weight: 5 }, { value: "loose", weight: 4, garments: ["robe", "open-robe", "long-tunic"] }, { value: "short", weight: 2, garments: ["tunic", "shirt"] }],
    motif: [{ value: "plain", weight: 8 }, { value: "band", weight: 2, garments: ["robe", "open-robe", "long-tunic"] }],
    garment: [
      { value: "shirt", weight: 6 },
      { value: "coat", weight: 3 },
      { value: "open-robe", weight: 2 },
      { value: "tunic", weight: 2 },
      { value: "dress", weight: 2, sex: ["female"] },
    ],
    leggings: [
      { value: "trousers", weight: 7 },
      { value: "wide", weight: 2 },
      { value: "hose", weight: 2, sex: ["female"] },
    ],
    headwear: [
      { value: "none", weight: 5 },
      { value: "cap", weight: 3 },
      { value: "conical", weight: 3, livelihoods: ["farmer", "fisher"] },
      { value: "ball-cap", weight: 2, ages: ["child", "youth", "adult"] },
      { value: "brimmed", weight: 1 },
    ],
    footwear: [
      { value: "shoes", weight: 7 },
      { value: "sandals", weight: 3 },
      { value: "boots", weight: 2 },
    ],
  },
  {
    // After the revolutions and the war the robe left the street: shirts,
    // jackets and trousers for both sexes, the straw hat still in the fields.
    id: "ea-contemporary",
    label: "East Asia · shirt, jacket and trousers",
    scope: { years: [1950, 10001], cultures: ["east-asian"] },
    sleeves: [{ value: "long", weight: 5 }, { value: "short", weight: 3, garments: ["shirt"] }],
    motif: [{ value: "plain", weight: 8 }, { value: "placket", weight: 2, garments: ["shirt", "coat"] }],
    garment: [{ value: "shirt", weight: 7 }, { value: "coat", weight: 3 }, { value: "dress", weight: 2, sex: ["female"] }],
    leggings: [{ value: "trousers", weight: 8 }, { value: "hose", weight: 2, sex: ["female"] }],
    headwear: [
      { value: "none", weight: 6 },
      { value: "cap", weight: 2 },
      { value: "conical", weight: 3, livelihoods: ["farmer", "fisher"] },
      { value: "ball-cap", weight: 2, ages: ["child", "youth", "adult"] },
    ],
    footwear: [{ value: "shoes", weight: 7 }, { value: "sandals", weight: 2 }, { value: "boots", weight: 2 }],
  },
  {
    id: "south-korea-farm-work",
    label: "Postwar South Korea · field clothes",
    scope: { years: [1953, 1980], bounds: [125, 33, 130, 38.6], cultures: ["east-asian"] },
    priority: 1.2,
    headwear: [
      { value: "kerchief", weight: 4, livelihoods: ["farmer"], sex: ["female"] },
      { value: "conical", weight: 1, livelihoods: ["farmer"] },
      { value: "brimmed", weight: 2, livelihoods: ["farmer"] },
      { value: "none", weight: 4, livelihoods: ["farmer"] },
      { value: "cap", weight: 2, livelihoods: ["farmer"] },
    ],
    garment: [{ value: "shirt", weight: 5, livelihoods: ["farmer"] }, { value: "coat", weight: 2, livelihoods: ["farmer"] }],
    dye: [{ value: "bleached", weight: 4, livelihoods: ["farmer"] }, { value: "indigo", weight: 2, livelihoods: ["farmer"] },
      { value: "greige", weight: 2, livelihoods: ["farmer"] }, { value: "ash", livelihoods: ["farmer"] }],
  },
  {
    // Goguryeo tomb paintings to Goryeo: a short jacket over wide trousers for
    // men, a jacket over a long wrapped skirt for women, the head cloth or cap.
    id: "korea-early",
    label: "Korea · jacket, trousers and skirt",
    scope: { years: [-100, 1392], bounds: [124, 33, 131, 43.5] },
    garment: [{ value: "coat", weight: 5, sex: ["male"] }, { value: "tunic", weight: 4, sex: ["male"] }, { value: "dress", weight: 8, sex: ["female"] }],
    front: [{ value: "cross" }],
    leggings: [{ value: "wide", weight: 8 }],
    headwear: [{ value: "cap", weight: 5, sex: ["male"] }, { value: "band", weight: 2 }, { value: "none", weight: 4 }],
    footwear: [{ value: "shoes", weight: 5 }, { value: "sandals", weight: 4 }],
    belt: [{ value: "sash" }],
    dye: [{ value: "undyed", weight: 6 }, { value: "bleached", weight: 3 }, { value: "madder", weight: 2 }, { value: "indigo", weight: 2 }],
  },
  {
    // Joseon: the people "clothed in white", jeogori and baji or chima, the
    // durumagi coat outdoors, the black horsehair gat for married men, straw
    // sandals in the fields.
    id: "korea-joseon",
    label: "Joseon · white hanbok and the gat",
    scope: { years: [1392, 1910], bounds: [124, 33, 131, 43.5] },
    garment: [
      { value: "coat", weight: 5, sex: ["male"] },
      { value: "open-robe", weight: 3, sex: ["male"], means: ["common", "wealthy"] },
      { value: "dress", weight: 8, sex: ["female"] },
    ],
    front: [{ value: "cross" }],
    leggings: [{ value: "wide", weight: 8 }],
    headwear: [
      { value: "gat", weight: 6, sex: ["male"], ages: ["adult", "elder"] },
      { value: "band", weight: 3, sex: ["male"] },
      { value: "none", weight: 5, sex: ["female"] },
      { value: "headscarf", weight: 2, sex: ["female"] },
    ],
    footwear: [{ value: "sandals", weight: 5 }, { value: "shoes", weight: 4 }],
    belt: [{ value: "sash" }],
    material: [{ value: "hemp", weight: 4 }, { value: "ramie", weight: 3 }, { value: "cotton", weight: 4 }, { value: "silk", weight: 1, means: ["wealthy"] }],
    dye: [{ value: "bleached", weight: 7 }, { value: "undyed", weight: 5 }, { value: "indigo", weight: 1 }, { value: "safflower", weight: 1, sex: ["female"] }],
  },
  {
    // The Manchu cut, imposed on Han men in 1645 on pain of death and kept until 1912.
    id: "qing-queue",
    label: "Qing · the shaved brow and the queue",
    scope: { years: [1645, 1912], cultures: ["east-asian"], bounds: [73, 21.5, 124.5, 54] },
    hairdress: [{ value: "queue", weight: 1, sex: ["male"], ages: ["youth", "adult", "elder"] }],
  },
  {
    // Formal dress of the samurai and those who served the shogunate: the winged kataginu over a kimono, with hakama.
    id: "japan-kamishimo",
    label: "Edo Japan · the kamishimo",
    scope: { ...japan, years: [1600, 1868] },
    priority: 4.6,
    // Formal dress on duty; about the town, a plain kimono and hakama.
    over: [{ value: "kataginu", weight: 2, roles: ["samurai"], sex: ["male"], ages: ["youth", "adult", "elder"] },
      { value: "none", weight: 3, roles: ["samurai"], sex: ["male"], ages: ["youth", "adult", "elder"] },
      { value: "kataginu", weight: 1, roles: ["official"], sex: ["male"] },
      { value: "kataginu", weight: 1, livelihoods: ["magistrate", "scholar-official", "army-officer", "landowner"], sex: ["male"] }],
    // Hemp in indigo, brown or black, often in a fine stencilled pattern.
    overColor: (["#3b4a62", "#4a3a30", "#2c2c30"] as const).flatMap((value) => [
      { value, weight: 1, roles: ["samurai", "official"], sex: ["male" as const] },
      { value, weight: 1, livelihoods: ["magistrate", "scholar-official", "army-officer", "landowner"], sex: ["male" as const] },
    ]),
    leggings: [{ value: "wide", weight: 1, roles: ["samurai"], sex: ["male"] }, { value: "wide", weight: 1, roles: ["official"], sex: ["male"] },
      { value: "wide", weight: 1, livelihoods: ["magistrate", "scholar-official", "army-officer", "landowner"], sex: ["male"] }],
  },
  {
    // Samurai in the castle towns went armed with the two swords but without armour or spear.
    id: "japan-samurai-town",
    label: "Edo Japan · the samurai about town",
    scope: { years: [1600, 1872], bounds: [128, 30, 146, 46], except: [[124, 34.2, 129.6, 43.5], [128, 42.3, 139.5, 46]] },
    priority: 3.5,
    accessory: [{ value: "none", weight: 3, livelihoods: ["samurai"] }, { value: "fan", weight: 1, livelihoods: ["samurai"] }],
    armour: [{ value: "none", weight: 1, livelihoods: ["samurai"] }],
    headwear: [{ value: "none", weight: 5, livelihoods: ["samurai"] }, { value: "conical", weight: 1, livelihoods: ["samurai"] }],
    garment: [{ value: "open-robe", weight: 1, livelihoods: ["samurai"] }],
    leggings: [{ value: "wide", weight: 1, livelihoods: ["samurai"] }],
  },
  {
    // The shaved pate and topknot, for townsmen and samurai alike until the 1871 cropping edict.
    id: "japan-chonmage",
    label: "Edo Japan · the chonmage",
    scope: { years: [1600, 1872], bounds: [128, 30, 146, 46], except: [[124, 34.2, 129.6, 43.5], [128, 42.3, 139.5, 46]] },
    hairdress: [{ value: "chonmage", weight: 1, sex: ["male"], ages: ["youth", "adult", "elder"] }],
  },
];
