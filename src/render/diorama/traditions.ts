import type { Finish, Works } from "./kit";
import type { Flat, Site, Style } from "./assemble";
import type { RoofStyle } from "./roofs";

const TERRACOTTA = ["#b0603f", "#c67750", "#d69066", "#bb6a48"], PANTILE = ["#a5553c", "#b96748", "#cc7f5a"], SLATE = ["#46536b", "#586a86", "#6b7f9c", "#50607c"], SHINGLE = ["#6b4c36", "#7f5d42", "#94714f", "#5e4532"], KAWARA = ["#4b5058", "#5d636b", "#70767d"], GIWA = ["#4d5358", "#60676c", "#747c80"], STRAW = ["#cdb27c", "#e0cb9a", "#b0986a"], REED = ["#c4aa74", "#dcc592", "#a58b58"], PALM = ["#a8935c", "#c9b479", "#8a784a"], TURF = ["#4f7034", "#6a8a42", "#5d7a38"];
/** What the catalogue calls a wall, as a finish and a colour. Several colours: the building's own number picks. */
const WALLS: [RegExp, Finish, string[]][] = [
  [/half-timber/, "plaster", ["#f2e4c6", "#efdcb4", "#f6ead2", "#e8d3a6"]], [/machiya|timber|wood|bamboo/, "planks", ["#8a6242", "#7a5538", "#9a7350"]], [/weatherboard/, "boards", ["#b98a5a", "#a67a4e", "#c79c6c"]], [/clapboard/, "boards", ["#f3f0e6", "#e9e6da"]],
  [/bengal-brick|red-brick/, "brick", ["#b0644c", "#a55a45", "#bb7058"]], [/brown-brick|brownstone/, "brick", ["#7f5545", "#8b6250"]], [/london/, "brick", ["#c4a468", "#b8975c"]], [/grey-brick/, "brick", ["#8b9192", "#7d8587", "#989d9b"]], [/mud-brick/, "brick", ["#c0935f", "#b58653"]], [/theatre-brick/, "brick", ["#a9553c"]],
  [/field-stone/, "rubble", ["#b8a88c", "#a99a82", "#c4b494", "#a39a90"]], [/sandstone|theatre-stone/, "ashlar", ["#d8bb84", "#cfae78"]], [/grey-limestone/, "ashlar", ["#b9b5aa", "#aaa89e"]], [/limestone/, "ashlar", ["#e3d5b2", "#d9caa6"]],
  [/mud-plaster|wattle/, "mud", ["#c99a66", "#bd8c58", "#d3a773"]], [/ochre/, "plaster", ["#e2ab5a", "#dba04c", "#ebbd74"]], [/rose/, "plaster", ["#d98a72", "#e09a84", "#cf7c66"]], [/cream|theatre-stucco/, "plaster", ["#f0e2c0", "#eadab2"]],
  [/modern-mint/, "plaster", ["#a9d0bd"]], [/modern-sky/, "plaster", ["#a9c6dc"]], [/modern-ash/, "plaster", ["#c3c4c0"]], [/modern-rose/, "plaster", ["#dba79c"]], [/modern-ochre/, "plaster", ["#dfb673"]], [/concrete/, "plaster", ["#c4c1b8", "#b5b3ac"]], [/glass/, "plaster", ["#b9c4cc"]],
  [/modern/, "plaster", ["#ece4d2", "#e4d8c4", "#d8dcd4"]], [/bark/, "planks", ["#8f7354"]], [/./, "plaster", ["#f4eee0", "#efe6d2", "#f7f2e6"]],
];
const ROOFS: [RegExp, RoofStyle | Flat][] = [
  [/kawara/, { cover: "east", tones: KAWARA, pitch: 0.62, over: 0.52, verge: 0.42, sag: 0.05, flick: 0.1, rafters: true, wood: "#5a4030" }], [/giwa|grey-tile/, { cover: "east", tones: GIWA, pitch: 0.66, over: 0.62, verge: 0.46, sag: 0.17, flick: 0.32, rafters: true, wood: "#7a3a28" }],
  [/bengal/, { cover: "barrel", tones: TERRACOTTA, pitch: 0.86, over: 0.5, flick: -0.3, form: "hip" }], [/pantile|terracotta|tile/, { cover: "barrel", tones: TERRACOTTA, pitch: 0.62, over: 0.34, verge: 0.2 }], [/stone/, { cover: "slab", tones: ["#8f897c", "#a39c8c", "#7d786c"], pitch: 0.95, over: 0.3 }], [/slate/, { cover: "slab", tones: SLATE, pitch: 1.05, over: 0.32, verge: 0.24, barge: "#8a5a3a", ridge: "#a8643e" }],
  [/shingle|wood|bark/, { cover: "shingle", tones: SHINGLE, pitch: 0.98, over: 0.38 }], [/palm|pandanus/, { cover: "palm", tones: PALM, pitch: 1.12, over: 0.5 }], [/grass|ichu|reed/, { cover: "thatch", tones: REED, pitch: 1.12, over: 0.4, bow: 0.12 }], [/thatch/, { cover: "thatch", tones: STRAW, pitch: 1.12, over: 0.42, bow: 0.16 }], [/lead/, { cover: "lead", tones: ["#8b949c", "#9aa4ab"], pitch: 0.5, over: 0.2 }], [/./, { edge: "plain" }],
];
type Tweak = (c: { t: Site; w: Works; s: Style }) => Partial<Style>;
const pitched = (s: Style, r: Partial<RoofStyle>): RoofStyle => ({ ...("edge" in s.roof ? { cover: "barrel" as const, tones: TERRACOTTA, pitch: 0.6, over: 0.35 } : s.roof), ...r });
const level = (r: Partial<Flat>): Flat => ({ edge: "plain", ...r });
const SHUT = ["#3f7a58", "#3d6f94", "#7d4a34", "#4f8a86"], PAINT = ["#2f5d46", "#7a2f2a", "#274a6d", "#3a3a44", "#8a5a2c"];
/** Every tradition by the names its models carry. All that match are applied, later ones over earlier. */
const TRADITIONS: [RegExp, Tweak][] = [
  [/^house-cottage|^house-longhouse|^worksite-farm|^house-rural|^europe-service|^study-timber|^house-early-timber/, ({ w, s }) => ({ homely: true, win: "cottage", winW: 0.66, winH: 0.84, gap: 1.75, door: "cottage", doorW: 1.0, doorH: 1.84, stack: ["stone", 1], box: w.pick(["#b8433a", "#c9a03c", "#8a6fae", "#c76a8a"], 13), lamp: true, shop: ["#a8402f", "#e8d8b8"], wood: "#6b4a32", stone: "#b0a48c", plinth: "#9a9184", joint: { frame: "#6b4a32", leaf: w.pick(["#5d7a5c", "#4f6c7c", "#8c4a38", "#a1803f"], 7), stone: s.wall === "rubble" || s.wall === "ashlar" ? "#b8ab92" : undefined } })],
  [/^house-cottage-thatch/, ({ w, s }) => ({ roof: pitched(s, { pitch: 1.2, over: 0.42, thick: 0.44, bow: 0.2 }), brow: 0.42, storey: 2.85, ...(s.wall === "mud" ? { wall: "plaster", tone: w.pick(["#f1e3c4", "#ecd9b2", "#f5ecd8"], 3), frame: { brace: "corner", bay: 1.5, hewn: true } } : { corner: "quoin" }) })],
  [/^house-cottage-timber|^study-timber|^hall-moot|^europe-service|^house-early-timber/, ({ t, w, s }) => ({ wall: "plaster", tone: w.pick(["#efe0c0", "#ead5a8", "#f1e6cc"], 3), frame: { brace: w.pick(["corner", "corner", "cross"] as const, 5), mid: true, hewn: true, bay: 1.35 }, roof: pitched(s, { bow: 0.16, pitch: 0.98, over: 0.4 }), storey: 2.7, jetty: 0.26, wings: true, porch: t.role ? undefined : "gable", dormers: w.r(4) > 0.55 ? 1 : 0 })],
  [/^house-longhouse/, ({ s }) => ({ wall: "mud", tone: "#d2b07c", frame: { brace: "none", bay: 1.45, hewn: true }, roof: pitched(s, { pitch: 1.2, over: 0.5, thick: 0.44, form: "hip", bow: 0.2 }), brow: 0.42, storey: 2.85, win: "slit", stack: undefined, box: undefined })],
  [/^house-(cottage|longhouse)|^house-rural|^europe-service/, ({ t, w, s }) => {
    const early = (t.year ?? 1750) < 1550, plain = t.wealth === 0 || /hut|store|barn|cottage/.test(t.use ?? "");
    const open = early && ((t.year ?? 0) < 1350 || plain || w.r(54) < 0.7);
    return {
      storey: (plain ? 2.4 : 2.67) + w.r(44) * 0.28,
      door: open || plain ? "plank" : "cottage", win: open ? "mullion" : s.win,
      box: early || plain ? undefined : s.box, lamp: !early && !plain,
      stack: early && (plain || (t.year ?? 0) < 1350) ? undefined : s.stack,
      dormers: early || plain ? undefined : s.dormers, porch: plain || early ? undefined : s.porch,
      joint: open ? { frame: s.wood, leaf: w.pick(["#936842", "#6b4932", "#895334"], 24) } : s.joint,
    };
  }],
  [/^house-med|^casa|^house-roman|^roman|^religious-mission|^worksite-farm-fattoria/, ({ w }) => ({ win: "shutter", joint: { frame: "#e9dcc0", leaf: w.pick(SHUT, 7), stone: "#dccba6" }, door: "arched", stack: ["plaster", 1], lamp: true, shop: ["#c8743a", "#f3e6c8"], plinth: "#b7a588" })],
  [/^house-med/, ({ w, s }) => ({ corner: s.wall === "rubble" ? "quoin" : undefined, box: "#e2574a", wings: true, porch: w.r(8) > 0.6 ? "gable" : undefined })],
  [/^house-roman|^roman/, ({ t, w, s }) => ({ lower: t.storeys < 2 ? undefined : ["plaster", w.pick(["#a63c28", "#bc7939", "#9a4131"], 34)], string: "#e9dcc0", roof: pitched(s, { pitch: 0.46, over: 0.44, cover: "barrel", detail: "roman", tones: TERRACOTTA }), win: t.storeys > 1 ? "shutter" : "slit", low: "slit", balcony: t.storeys > 1 && w.r(23) < 0.65 ? "wood" : undefined, winW: 0.68, winH: 0.84, joint: { frame: "#7a4a30", leaf: w.pick(["#91432b", "#563520", "#b87042"], 73), stone: "#e2d5b8", transom: "timber" }, door: t.wealth === 0 ? "plank" : "double", doorW: 1.05, lamp: false, porch: /colonnade|hall|wide/.test(t.role) ? "arcade" : w.r(9) > 0.6 ? "canopy" : undefined, stack: undefined })],
  [/^casa-(mexico|puebla|oaxaca|andes|lima|caribe|brasil|bahay|castilla|andalucia)/, ({ t, w, s }) => ({ roof: pitched(s, { pitch: 0.42, over: 0.4, cover: "barrel" }), balcony: t.storeys > 1 ? "iron" : undefined, door: "arched", string: "#efe2c6", tone: w.pick(["#f3ede0", "#e9a94e", "#cf6a4a", "#6fa0a8", "#f0dcae", "#d98a6a"], 12), wall: "plaster", joint: { frame: "#6b4630", leaf: "#7d5236", stone: "#d6bd92" }, corner: undefined })],
  [/^casa-(portugal|lusa|brasil)/, ({ w }) => ({ tone: "#f6f2e8", joint: { frame: "#f1e8d4", leaf: w.pick(["#2f5f8a", "#c79a2e", "#3a7a56"], 7), stone: "#d9b04a" }, corner: "pilaster", stone: "#e0b850" })],
  [/^casa-puebla/, () => ({ wall: "brick", tone: "#c0573a", string: "#f2ead8", joint: { frame: "#f2ead8", leaf: "#2f6f8a", stone: "#f2ead8" } })],
  [/^casa-toscana/, ({ w, s }) => ({ roof: pitched(s, { pitch: 0.4, over: 0.5, form: w.r(3) > 0.5 ? "hip" : "gable", rafters: true }), tone: w.pick(["#e5b266", "#d99a5a", "#eac88e", "#c98a5c"], 3), wall: "plaster", string: "#d8c296" })],
  [/^casa-egeo|^house-aegean/, () => ({ wall: "plaster", tone: "#f8f7f2", roof: level({ edge: "rounded", tone: "#f8f7f2", tall: 0.22, clutter: ["pots", "dome"] }), joint: { frame: "#2f6fae", leaf: "#2f6fae", stone: "#f3f1ea" }, win: "shutter", door: "plank", box: "#e0408a", plinth: "#c9c2b2", stack: undefined, corner: undefined })],
  [/^casa-bahay/, ({ s }) => ({ lower: ["ashlar", "#d6c096"], wall: "planks", tone: "#8f6848", win: "paper", low: "arch", winW: 1.1, winH: 1.05, jetty: 0.2, roof: pitched(s, { form: "hip", pitch: 0.7, over: 0.6 }), balcony: undefined })],
  [/^casa-goa|malabar/, ({ t, w, s }) => ({ roof: pitched(s, { form: "hip", pitch: 0.86, over: 0.72, tones: PANTILE, rafters: true }), veranda: t.D > 2.6 ? 0.85 : undefined, tone: w.pick(["#f5f0e2", "#e8c06a", "#d98a6e"], 3), wood: "#6a4028", win: "shutter", joint: { frame: "#6a4028", leaf: "#7a4a2c", stone: "#e4d6b8" }, door: "double", stack: undefined })],
  [/^euro|^house-early|^period|^modern-(immeuble|townhouse|hotel|atelier|brickshop|gruender|ginza|institute)|^hall-(rathaus|grammar|charity|bagnio|town)/, ({ w }) => ({ win: "sash", winW: 0.7, winH: 1.12, gap: 1.35, joint: { frame: "#f4f1e8", leaf: w.pick(PAINT, 7), stone: "#e6dcc6" }, door: "panel", stack: ["brick", 2], string: "#e6dcc6", lamp: true, shop: [w.pick(["#2f5d46", "#7a2f2a", "#274a6d"], 8), "#efe6d2"], plinth: "#a8a296" })],
  [/^house-early-stone/, ({ w, s }) => ({ homely: true, corner: "quoin", win: "cottage", winW: 0.72, winH: 0.92, gap: 1.75, door: "cottage", doorW: 1.0, doorH: 1.84, stack: ["stone", 2], string: undefined, wings: true, porch: "gable", box: w.pick(["#b8433a", "#c9a03c", "#8a6fae"], 13), stone: "#c2b698", plinth: "#a39a88", roof: pitched(s, { bow: 0.12, pitch: 0.98, over: 0.34, barge: "#7a5a40", ridge: "#6b6d6c", tones: ["#5b6468", "#6c7476", "#7d827c", "#62696a"] }), storey: 2.7, joint: { frame: "#6b4a32", leaf: w.pick(["#4f6c7c", "#5d7a5c", "#8c4a38"], 7), stone: "#c2b698" } })], [/^house-early-stucco/, () => ({ cornice: "#efe7d6", dormers: 1, wings: false, porch: "canopy" })], [/^house-early-brick/, () => ({ corner: "quoin", stone: "#e2d6bc", win: "casement", winW: 0.86, dormers: 1, wings: true })],
  // Of an age with the brick and stucco houses, but still built and lived in as the village is.
  [/^house-early-timber/, ({ w, s }) => ({ win: "cottage", winW: 0.7, winH: 0.9, gap: 1.75, joint: { frame: "#6b4a32", leaf: w.pick(["#5d7a5c", "#4f6c7c", "#8c4a38"], 7) }, door: "cottage", string: undefined, cornice: undefined, porch: "gable", dormers: 1, stack: ["brick", 1], roof: pitched(s, { bow: 0.12 }) })],
  [/^euro-paris/, ({ w, s }) => ({ wall: w.r(4) > 0.4 ? "plaster" : "ashlar", tone: w.pick(["#ecdfc2", "#e2d2b0", "#d9cbb4"], 3), win: "shutter", joint: { frame: "#efe9dc", leaf: w.pick(["#8fa3a6", "#6d8a94", "#b9b2a0"], 7), stone: "#ded0b2" }, roof: pitched(s, { cover: "slab", tones: SLATE, pitch: 1.35, over: 0.24, barge: "#d8cbae", ridge: "#6a7480" }), dormers: 1 })],
  [/^euro-haussmann|^modern-(immeuble|hotel|gruender)/, ({ t, w, s }) => ({ wall: "ashlar", tone: w.pick(["#e8dcbc", "#dfd1ae"], 3), win: "shutter", winH: 1.2, joint: { frame: "#efe9dc", leaf: "#a9a492", stone: "#efe4c8" }, balcony: "iron", cornice: "#efe4c8", roof: pitched(s, { cover: "lead", tones: ["#76838f", "#84919c", "#6a7884"], pitch: 1.1, over: 0.14, verge: 0.04, form: "hip", detail: /^euro-haussmann|^modern-immeuble/.test(t.family) ? "mansard" : undefined }), dormers: 1 })],
  [/^modern-(brickshop|townhouse|institute)/, ({ t, w, s }) => ({ wall: "brick", tone: w.pick(["#b0604a", "#a5543f", "#bb7256", "#9a5746"], 3), stone: "#ecdfc4", corner: "quoin", cornice: "#ecdfc4", string: "#ecdfc4", winH: 1.2, joint: { frame: "#f4f1e8", leaf: w.pick(PAINT, 7), stone: "#ecdfc4" }, roof: pitched(s, { cover: "slab", tones: SLATE, pitch: 1.25, over: 0.12, verge: 0.04, form: "hip" }), dormers: 1, balcony: /brickshop/.test(t.family) ? "iron" : undefined, porch: /institute/.test(t.family) ? "portico" : undefined })],
  [/^modern-atelier/, ({ w, s }) => ({ wall: w.r(4) > 0.55 ? "brick" : "plaster", tone: w.r(4) > 0.55 ? w.pick(["#b0705a", "#a8644e"], 3) : w.pick(["#e2d2b0", "#d9c6a4", "#e8d8bc"], 3), storey: 2.3, win: "casement", winW: 1.15, winH: 1.2, gap: 1.6, door: "double", doorW: 1.35, doorH: 1.9, corner: undefined, string: undefined, dormers: undefined, joint: { frame: "#5a6a62", leaf: w.pick(["#3f6a5a", "#4a6a80", "#7a4a34", "#6a705a"], 7), stone: "#d9c8a4" }, roof: pitched(s, w.r(5) > 0.5 ? { cover: "lead", tones: ["#808c96", "#8f9ba4", "#74808a"], pitch: 0.5, over: 0.2 } : { cover: "barrel", tones: PANTILE, pitch: 0.55, over: 0.26 }), stack: ["brick", 1], lamp: true })],
  [/^modern-ginza/, ({ s }) => ({ wall: "brick", tone: "#b0604a", win: "shutter", joint: { frame: "#f4f1e8", leaf: "#3f7a5c", stone: "#ecdfc4" }, porch: "arcade", stone: "#f1e8d4", balcony: "iron", roof: pitched(s, { cover: "east", tones: KAWARA, pitch: 0.55, over: 0.4 }), dormers: undefined })],
  [/^euro-london/, ({ t, w, s }) => ({ wall: "brick", tone: w.pick(["#c2a166", "#a5603f", "#b08a58"], 3), roof: pitched(s, { cover: "slab", tones: SLATE, pitch: 0.7, over: 0.1, verge: 0.02 }), cornice: "#e6dcc6", lower: t.storeys > 2 ? ["plaster", "#efe8d8"] : undefined })],
  [/^euro-amsterdam|^hall-rathaus/, ({ w, s }) => ({ wall: "brick", tone: w.pick(["#7f4b3e", "#935748", "#644540", "#a2654f"], 3), gable: w.pick(["step", "neck", "bell"] as const, 5), stone: "#efe6d2", roof: pitched(s, { cover: "barrel", tones: ["#a4452c", "#c05a36", "#4c4a52"], pitch: 1.05, over: 0.16 }), box: "#e05a4a", string: "#efe6d2" })],
  [/^euro-(vienna|petersburg)/, ({ t, w, s }) => ({ wall: "plaster", tone: w.pick(/peters/.test(t.family) ? ["#edc45e", "#9ec4c0", "#e6a48c", "#b7cfa0"] : ["#f0d88e", "#e6cfa8", "#d9c0b4", "#c9d6b4"], 3), corner: "pilaster", stone: "#f8f3e6", cornice: "#f8f3e6", string: "#f8f3e6", joint: { frame: "#fbf8f0", leaf: "#5a4636", stone: "#f8f3e6" }, roof: pitched(s, { cover: /peters/.test(t.family) ? "lead" : "barrel", tones: /peters/.test(t.family) ? ["#5f8f78", "#6f9f88"] : PANTILE, pitch: 0.62, over: 0.22, form: "hip" }) })],
  [/^euro-ottoman/, ({ w, s }) => ({ lower: ["rubble", "#c4b290"], wall: "plaster", tone: w.pick(["#f3ecda", "#e2b7a0", "#c9d8d4", "#eccf8c"], 3), frame: { brace: "none", bay: 1.3 }, wood: "#6b442e", jetty: 0.46, win: "slats", winH: 1.1, gap: 1.1, roof: pitched(s, { cover: "barrel", tones: TERRACOTTA, pitch: 0.42, over: 0.72, form: "hip" }), door: "double", stack: ["plaster", 1], string: undefined })],
  [/^euro-venice/, ({ w, s }) => ({ wall: "plaster", tone: w.pick(["#c9624a", "#dd8f6a", "#e6b98a", "#b9543f"], 3), win: "arch", winH: 1.15, stone: "#f2ead8", joint: { frame: "#f2ead8", leaf: "#3f6a58", stone: "#f2ead8" }, door: "ogee", balcony: "stone", roof: pitched(s, { cover: "barrel", tones: TERRACOTTA, pitch: 0.42, over: 0.3, form: "hip" }), stack: ["plaster", 1] })],
  [/^euro-nordic/, ({ w, s }) => ({ wall: "boards", tone: w.pick(["#a14b3c", "#d5a852", "#8f4436", "#e8e2d0"], 3), corner: "post", wood: "#f4efe2", joint: { frame: "#f8f4ea", leaf: "#2f5d46", stone: "#f8f4ea" }, win: "casement", string: undefined, roof: pitched(s, { cover: w.r(5) > 0.6 ? "turf" : "barrel", tones: w.r(5) > 0.6 ? TURF : PANTILE, pitch: 0.95, barge: "#f4efe2" }), stack: ["brick", 1], porch: "canopy" })],
  [/^(euro|period)-brownstone/, () => ({ wall: "ashlar", tone: "#7a4a38", stone: "#8f5c48", joint: { frame: "#3a2a26", leaf: "#4a2f26", stone: "#93604c" }, cornice: "#4f3a34", roof: level({ edge: "cornice", tone: "#5a4038", clutter: ["tank"] }), stack: undefined })],
  [/^period-(georgian|regency|federal|greek|italianate|mansard|victorian)/, ({ t, s }) => ({ cornice: "#efe6d2", roof: /mansard/.test(t.family) ? pitched(s, { cover: "slab", tones: SLATE, pitch: 1.5, over: 0.1, form: "hip", detail: "mansard" }) : /greek|federal/.test(t.family) ? pitched(s, { cover: "shingle", tones: SHINGLE, pitch: 0.6 }) : pitched(s, { cover: "slab", tones: SLATE, pitch: 0.7, over: 0.12 }), porch: /greek|regency/.test(t.family) ? "portico" : undefined, balcony: /regency/.test(t.family) ? "iron" : undefined })],
  [/^orthodox-house-rus/, ({ s }) => ({ wall: "logs", tone: "#9a6a42", wood: "#8a5a36", corner: undefined, joint: { frame: "#f4ead2", leaf: "#3d7f9a", stone: "#f4ead2" }, win: "shutter", roof: pitched(s, { cover: "shingle", tones: SHINGLE, pitch: 1.1, barge: "#f0e2c2", ornament: "horns" }), door: "plank", porch: "canopy", stack: ["brick", 1], box: "#e0503f", plinth: "#9a9184" })],
  [/^orthodox-house-byz/, ({ t, s }) => ({ wall: "rubble", tone: "#cdb48c", string: "#b4523a", win: "arch", joint: { frame: "#7a4a30", stone: "#b9583c" }, door: "arched", roof: pitched(s, { cover: "barrel", pitch: 0.48 }), balcony: t.storeys > 1 ? "wood" : undefined })],
  [/^eastasian|^modern-(machiya|nagaya)|^period-machiya|^theatre-kabuki|^hall-sento|^study-courtyard/, () => ({ win: "paper", winW: 1.0, winH: 1.0, gap: 1.45, door: "paper", doorW: 1.2, wood: "#6a3f2a", corner: "post", joint: { frame: "#6a3f2a", leaf: "#7a4a30", stone: "#b3ada0" }, plinth: "#a9a498", stack: undefined, lamp: true, shop: ["#9a2f2a", "#e9d9b8"], frame: { brace: "none", bay: 1.45 } })],
  [/north-chinese/, ({ t, w }) => ({
    wall: "brick", tone: w.pick(["#797d7d", "#a19d94", "#949895"], 5), wood: "#96483a",
    joint: { frame: "#763827", leaf: w.pick(["#843c29", "#396956", "#643625", "#9b2921"], 9), stone: "#8e8171", transom: "timber" },
    frame: undefined, door: t.wealth === 0 ? "plank" : "double", low: t.wealth === 0 ? "slats" : "paper",
  })], [/south-chinese|early-chinese/, ({ s }) => ({ tone: "#f5f1e6", wood: "#5a3a2a", lower: undefined, roof: pitched(s, { flick: 0.44, sag: 0.2, ornament: "chiwen" }) })], [/yunnan/, () => ({ wall: "mud", tone: "#c99a62", upper: ["planks", "#8a5c3a"] })],
  [/korean/, ({ t, s, w }) => {
    const straw = t.wealth === 0 && /farm|widow|kitchen|cottage/.test(t.use ?? "");
    return { tone: straw ? "#d9bc8f" : "#f7f1e2", wood: "#8a5a3a", joint: { frame: "#7a5034", stone: "#b9b3a6" }, plinth: "#b5aea0",
      roof: straw ? pitched(s, { cover: "thatch", tones: STRAW, form: "hip", thick: 0.34, pitch: 0.82, flick: 0.03, sag: 0.03, over: 0.45, rafters: false })
        : pitched(s, { flick: 0.25 + w.r(64) * 0.13, sag: 0.2, form: t.W > 6 ? "irimoya" : "gable" }),
      veranda: t.D > 2.6 && t.W > 5 ? 0.6 : undefined };
  }],
  [/japanese|machiya|nagaya|sento|kabuki|noh/, ({ t, w, s }) => {
    const hall = /sento|noh|kabuki|grand/.test(t.family) || (t.wealth ?? 0) > 1, workshop = /store|artisan|shop/.test(t.use ?? t.role);
    const humble = t.wealth === 0, early = (t.year ?? 1800) < 1600;
    const hida = Math.abs((t.lon ?? 0) - 137.25) < 0.36 && Math.abs((t.lat ?? 0) - 36.15) < 0.32;
    const shingle = !hall && (hida || w.r(15) < (early ? 0.78 : humble ? 0.58 : /row/.test(t.family) ? 0.08 : 0.19));
    const weighted = shingle && (hida || early && w.r(48) < 0.55);
    const lattice = workshop || /merchant/.test(t.use ?? "") || /row/.test(t.family) || w.r(44) > 0.46;
    const loft = !hall && t.storeys === 2 && !early && w.r(22) < 0.56;
    const wood = w.pick(humble ? ["#714529", "#91603c", "#784a32"] : ["#65361f", "#773722", "#503027", "#503628"], 36);
    const plaster = w.pick(["#f8eacd", "#eac59c", "#f2d9ac", "#f6efdc"], 3);
    const tile = w.pick([KAWARA, ["#364658", "#50677b", "#8296a1"], ["#3f3e48", "#6f6973", "#8c8892"]], 24);
    const dye = w.pick(["#184c7a", "#b33338", "#1a6b67", "#bf6929", "#723961"], 9);
    return {
      wall: "plaster", tone: plaster, lower: w.r(14) < (humble ? 0.62 : 0.37) ? ["planks", w.pick(["#905733", "#ad774b", "#78513a"], 42)] : ["plaster", plaster],
      wood, joint: { frame: wood, leaf: w.pick(["#864523", "#a06239", "#6f4937"], 34), stone: "#a8a296" },
      storey: (hall ? 2.87 : humble ? 2.24 : 2.45) + w.r(43) * 0.29, win: t.storeys > 1 ? "slats" : "paper",
      loft: loft ? 1.47 : undefined, low: hall ? "paper" : lattice && !early ? "koshi" : "slats", doorW: hall ? 1.62 : workshop ? 1.36 : 1.04 + 0.16 * w.r(29),
      doorH: hall ? 1.98 : 1.8, cloth: workshop || hall || /merchant|shop/.test(t.use ?? "") || w.r(55) < 0.21 ? dye : undefined, shop: [dye, "#f4dfb0"],
      roof: shingle
        ? pitched(s, { cover: "shingle", tones: w.pick([SHINGLE, ["#735745", "#a07955", "#bd986d"], ["#796355", "#a6937d", "#756859"]], 22),
          detail: weighted ? "weighted" : undefined, pitch: weighted ? 0.34 + w.r(20) * 0.08 : 0.55 + w.r(20) * 0.29,
          over: 0.36, verge: 0.19, sag: weighted ? 0 : 0.02, flick: 0, rafters: true, wood, form: /farm/.test(t.use ?? "") ? "hip" : "gable" })
        : pitched(s, { cover: "east", tones: tile, pitch: 0.54 + w.r(21) * 0.26, flick: hall ? 0.34 : 0.11 + 0.1 * w.r(13),
          over: hall ? 0.62 : 0.4, verge: 0.23, sag: 0.06 + 0.065 * w.r(23), wood, rafters: true, form: hall || t.W >= 5 && w.r(20) < 0.38 ? "irimoya" : workshop && t.W < 5 && w.r(27) < 0.65 ? "front" : "gable" }),
    };
  }],
  [/^westasian|^house-mud|^africa-house-(sahel|swahili|hidmo)|^meso-(terrace|calmecac|telpoch)|^andes-house-moche|^southasian-(house|service|courtyard)-(early|sultanate|north|rajput|deccan)|^mod-(cairo|tehran)/, () => ({ roof: level({ edge: "plain", beams: "#7a5434", clutter: ["hatch", "pots", "awning"] }), win: "slit", door: "plank", wood: "#7a5434", stack: undefined, corner: undefined, plinth: false, gap: 1.7, batter: true, shop: ["#b9482f", "#f0dfb8"], joint: { frame: "#7a5434", leaf: "#6a7f5a", stone: "#d8c49a" } })],
  [/maghrebi/, () => ({ tone: "#f7f3e8", roof: level({ edge: "crenel", clutter: ["hatch", "plant", "pots"] }), door: "horseshoe", win: "mashrabiya", low: "slit", joint: { frame: "#5a7f5a", leaf: "#2f7a68", stone: "#d9b26a" } })], [/-nile|^house-mudbrick-egypt/, ({ t, w }) => {
    const medieval = (t.year ?? 1400) >= 1000 && !t.family.startsWith("house-mudbrick");
    const town = /courtyard|village-house/.test(t.family + (t.use ?? ""));
    const lime = w.pick(["#f5dfb4", "#efd09f", "#e5c797"], 47), wood = w.pick(["#683721", "#713d29", "#523223"], 21);
    return {
      wall: medieval && town ? "plaster" : "mud", tone: w.pick(["#cf9556", "#dba877", "#edc593", "#c9956d"], 30),
      string: lime, wood, stone: "#cba374", cornice: medieval ? lime : undefined,
      door: medieval ? "arched" : "open", doorW: town ? 1.18 : 0.98,
      joint: { frame: wood, leaf: w.pick(["#32666b", "#87482f", "#664533"], 7), stone: lime,
        band: medieval && (t.year ?? 1400) >= 1300 && town ? "#92553c" : undefined },
      win: medieval ? town ? "mashrabiya" : "slats" : "slit", low: t.storeys > 1 ? "slats" : undefined,
      winW: town ? 0.92 : 0.71, winH: town ? 1.11 : 0.74, gap: town ? 1.92 : 2.22,
      roof: level({ edge: "rounded", beams: town ? undefined : wood, tall: 0.29 + w.r(24) * 0.18, tone: lime,
        clutter: medieval && town && t.W > 7 && t.D >= 4 && w.r(9) < 0.6 ? ["room", "shade", "water"] : ["shade", "water"] }),
    };
  }],
  [/levantine/, () => ({ wall: "ashlar", tone: "#e0cba0", roof: level({ edge: "plain", clutter: ["dome", "pots", "plant"] }), win: "arch", winH: 0.9, door: "arched" })], [/iranian|^mod-tehran/, ({ t, w }) => {
    const early = (t.year ?? 1700) < 700, grand = (t.wealth ?? 0) >= 2;
    const desert = Math.abs((t.lon ?? 54) - 54.4) < 2.5 && Math.abs((t.lat ?? 32) - 31.9) < 2;
    const tower = (t.year ?? 1700) >= 1200 && t.W >= 4 && t.D >= 3 && t.wealth !== 0 && w.r(59) < (desert ? 0.8 : 0.16);
    return { wall: "mud", tone: w.pick(["#e1bb86", "#c38d5a", "#dcaa73"], 51),
      roof: level({ edge: "rounded", clutter: tower ? ["windcatcher", "pots"] : grand && !early ? ["dome", "pots"] : ["hatch", "awning"] }),
      door: early || t.wealth === 0 ? "plank" : grand ? "portal" : "arched", win: early || !grand ? "slit" : "arch", winH: 0.85,
      joint: { frame: "#6a4a34", leaf: early ? "#845131" : w.pick(["#3b817a", "#87502b", "#754334"], 66), stone: grand && !early ? "#4f9fae" : "#daa66e" } };
  }], [/arabian/, () => ({ wall: "mud", tone: "#c98e5a", string: "#f8f2e4", roof: level({ edge: "stepped", tone: "#f8f2e4", clutter: ["hatch", "pots"] }), win: "arch", winH: 0.8, joint: { frame: "#f8f2e4", leaf: "#7a5434", stone: "#f8f2e4" } })],
  [/^house-mudbrick-pueblo/, () => ({ wall: "mud", tone: "#c98c5c", roof: level({ edge: "rounded", beams: "#6b4a32", clutter: ["ladder", "room", "pots"] }), joint: { frame: "#4f9aa8", leaf: "#4f9aa8", stone: "#c98c5c" } })], [/^house-mudbrick-(catal|ob)|^house-mudbrick-\d/, () => ({ wall: "plaster", tone: "#ece0c6", roof: level({ edge: "rounded", tall: 0.16, clutter: ["ladder", "hatch", "pots", "awning"] }), low: "none" })], [/^house-mudbrick-indus/, () => ({ wall: "brick", tone: "#bf6f48", roof: level({ edge: "plain", clutter: ["awning", "pots", "hatch"] }) })],
  [/africa-house-sahel/, () => ({ wall: "mud", tone: "#c48a56", roof: level({ edge: "rounded", beams: "#6b4a32", clutter: ["room", "pots"] }), corner: undefined, door: "plank", pins: true, joint: { frame: "#5a3c28", leaf: "#6b4a32", stone: "#a9713f" } })], [/africa-house-swahili/, ({ t, w }) => ({
    wall: "plaster", tone: w.pick(["#e8d8be", "#f2ebdb", "#d6c4ae"], 45), roof: level({ edge: "plain", clutter: ["awning"] }),
    door: "double", doorW: t.wealth === 0 ? 1 : 1.25, storey: 2.45 + 0.24 * w.r(47),
    joint: { frame: "#57341e", leaf: w.pick(["#653622", "#945539", "#673b26"], 4), stone: "#845135", transom: t.wealth === 0 ? "timber" : "carved" },
    win: "slats", winH: 0.93, balcony: t.storeys > 1 ? "wood" : undefined,
  })], [/hidmo/, () => ({ wall: "rubble", tone: "#b59b7a", string: "#6b4a34", roof: level({ edge: "plain", beams: "#5f4230", clutter: ["hatch"] }) })],
  [/africa-house-kongo/, ({ s }) => ({ wall: "reed", tone: "#c9a766", corner: "post", wood: "#7a5836", win: "none", door: "plank", stack: undefined, roof: pitched(s, { cover: "palm", tones: PALM, pitch: 0.95, over: 0.55 }) })], [/africa-house-kay/, ({ w, s }) => ({ wall: "boards", tone: w.pick(["#5fa8b4", "#e0a040", "#d9685a", "#7fb06a"], 3), wood: "#f0e6cc", corner: "post", win: "shutter", joint: { frame: "#f4ecd8", leaf: "#c9483a", stone: "#d9cbb0" }, veranda: 0.7, stack: undefined, roof: pitched(s, { pitch: 1.15 }) })],
  [/^southasian/, ({ t, w }) => {
    const early = /early-north/.test(t.family) || (t.year ?? 1700) < 1200;
    const rural = /farm|cottage|granary/.test(t.use ?? ""), grand = (t.wealth ?? 0) >= 2;
    const carved = !early && !rural && (grand || t.wealth === 1 && w.r(52) > 0.28);
    const sandstone = w.pick(/deccan|sultanate/.test(t.family) ? ["#bb9873", "#d8cdb5"] : ["#b55c42", "#cb8060", "#ecbd87"], 22);
    const wood = w.pick(["#5a3927", "#743c28", "#523535"], 12);
    const paint = w.pick(["#375e63", "#913a2c", "#305784", "#a76b2f", "#497563"], 72);
    const tones = /rajput/.test(t.family) ? ["#dc9c70", "#edbf8e", "#e9d4a4"] : ["#f0dfbe", "#e5be8f", "#f4e8cd", "#ebd4b0"];
    return {
      wall: rural ? "mud" : /deccan|sultanate/.test(t.family) ? "rubble" : /rajput/.test(t.family) ? "ashlar" : "plaster",
      tone: w.pick(rural ? ["#d3aa76", "#b98253", "#dbb790"] : tones, 3), wood, stone: sandstone,
      joint: { frame: wood, leaf: rural || early ? wood : paint, stone: sandstone, hood: carved, transom: "timber" },
      roof: level({ edge: carved && grand ? "balustrade" : rural ? "rounded" : "plain",
        tone: carved ? "#f6ded0" : undefined, beams: rural ? wood : undefined, tall: rural ? 0.21 : 0.38,
        clutter: rural ? ["pots"] : grand && t.W > 4 && t.D > 3 ? ["room", "awning", "pots"] : w.r(83) < 0.5 ? ["hatch", "pots"] : ["awning"] }),
      door: early ? "open" : rural ? "plank" : carved ? "ogee" : "double", doorW: carved ? 1.17 : 0.98,
      win: carved ? "jali" : rural ? "slit" : "slats", low: carved && t.storeys > 1 ? "slats" : undefined,
      storey: (grand ? 2.65 : rural ? 2.18 : 2.39) + 0.21 * w.r(37),
      winW: carved ? 0.93 : 0.74, winH: carved ? 1.04 : 0.88, gap: carved ? 1.48 : 1.7,
      string: carved ? sandstone : undefined, cornice: carved ? sandstone : undefined,
      lamp: !early && grand, shop: [paint, "#ffdfa4"],
    };
  }],
  [/^southasian-.*bengali/, ({ t, w, s }) => {
    const reed = t.wealth === 0 || /farmhouse/.test(t.use ?? "");
    return {
      wall: reed ? "reed" : "brick", tone: w.pick(reed ? ["#d5bc83", "#b98c5a"] : ["#ba6546", "#9c4837", "#cc7956"], 38),
      roof: pitched(s, { cover: reed ? "thatch" : "barrel", tones: reed ? REED : TERRACOTTA, form: "hip", pitch: reed ? 1.15 : 0.84,
        flick: -0.31, over: 0.51, bow: -0.13 }), string: "#df9e6b", cornice: undefined, veranda: t.D > 3.1 && !reed ? 0.7 : undefined,
    };
  }],
  [/^southasian-.*malabar/, ({ t, s }) => ({ wall: "plaster", tone: "#f6f0e2", roof: pitched(s, { cover: "barrel", form: "hip", pitch: 0.9, over: 0.74, tones: PANTILE, rafters: true, flick: 0 }), win: "slats", door: "double", veranda: t.D > 2.6 ? 0.8 : undefined, joint: { frame: "#6a4028", leaf: "#6a4028", stone: "#d8c8a8", transom: "timber" }, cornice: undefined })],
  [/^meso-(jacal|service)/, ({ t, w, s }) => {
    const nahua = /nahua/.test(t.family), reed = t.wealth === 0 && w.r(3) > 0.4;
    const wood = w.pick(["#81533a", "#794630", "#674630"], 31);
    return {
      wall: reed ? "reed" : "mud", tone: reed ? "#c7a771" : w.pick(["#ecd7af", "#dfb580", "#f2e5c5"], 7),
      roof: pitched(s, { cover: "thatch", tones: nahua ? ["#d1ad62", "#f1cf86", "#af8443"] : REED, form: "hip",
        pitch: nahua ? 0.84 + 0.22 * w.r(3) : 1.24, over: nahua ? 0.36 : 0.5, thick: 0.29 }),
      storey: 2.25 + w.r(55) * 0.24, win: "none", door: nahua ? "mat" : "curtain",
      cloth: w.pick(["#b74a31", "#33796a", "#a4452d"], 4), stack: undefined, plinth: "#b5a080",
      corner: "post", wood, joint: { frame: wood }, frame: nahua ? { brace: "none", bay: 1.6 } : undefined,
    };
  }], [/^meso-(terrace|calmecac|telpoch)/, ({ t, w }) => {
    const hall = !t.family.startsWith("meso-terrace"), paint = w.pick(["#b5402c", "#ab472b", "#ad5938"], 5);
    return { wall: "plaster", tone: "#f4ead4", lower: hall ? ["plaster", paint] : undefined, string: paint,
      roof: level({ edge: hall ? "stepped" : "plain", tone: "#f4ead4", beams: hall ? undefined : "#735036", clutter: ["pots"] }),
      door: hall ? "curtain" : "mat", cloth: "#2f8a8a", win: "none", porch: hall ? "arcade" : undefined,
      shop: undefined, stone: paint, plinth: "#a59884", joint: { frame: hall ? "#c9472f" : "#734434" } };
  }],
  [/^meso-(temazcal|service-nahua)/, ({ t }) => t.family.startsWith("meso-temazcal") || t.use === "sweat-bath" ? {
    wall: "mud", tone: "#c7a780", stone: "#756058", plinth: "#806963", corner: undefined, frame: undefined,
    storey: 1.84, win: "none", door: "open", doorH: 1.35, doorW: 0.85, joint: { frame: "#875f48" },
    roof: level({ edge: "rounded", tall: 0.13, tone: "#cca774", beams: "#8a5a3c" }),
  } : {}],
  [/^seasia/, ({ t, w, s }) => ({ wall: "planks", tone: w.pick(["#a4724a", "#8f6240", "#b5875a"], 3), stilts: 1.05, veranda: t.D > 2.6 ? 0.75 : undefined, wood: "#7d5636", corner: "post", win: "shutter", joint: { frame: "#6b4830", leaf: "#8f6844", stone: "#8f6844" }, door: "plank", stack: undefined, plinth: false, roof: pitched(s, { cover: "palm", tones: PALM, pitch: 1.2, over: 0.6, sag: 0.16, flick: 0.14 }) })],
  [/seasia-house-(thai|khmer|burmese)/, ({ s }) => ({ roof: pitched(s, { cover: "palm", tones: PALM, pitch: 1.42, sag: 0.24, flick: 0.2, barge: "#9a5a30", ornament: "horns" }) })], [/seasia-house-javanese/, ({ s }) => ({ stilts: undefined, plinth: "#a59c8c", veranda: 0.8, roof: pitched(s, { form: "hip", pitch: 0.95, sag: 0.4, over: 0.6 }), wood: "#6a4028" })], [/seasia-house-vietnamese/, ({ s }) => ({ stilts: undefined, plinth: "#b0a694", wall: "reed", tone: "#c2a56e", roof: pitched(s, { cover: "thatch", tones: REED, pitch: 0.95 }) })], [/seasia-house-filipino/, ({ s }) => ({ wall: "reed", tone: "#cdb070", roof: pitched(s, { cover: "palm", form: "hip", pitch: 1.24, sag: 0.05, flick: 0 }), win: "slats" })],
  [/^andes-house/, ({ w, s }) => ({ wall: "rubble", tone: "#a59a8c", roof: pitched(s, { cover: "thatch", tones: ["#b99a52", "#d2b66c", "#93783f"], pitch: 1.24, over: 0.36, thick: 0.36 }), win: "slit", door: "curtain", cloth: w.pick(["#c2392f", "#d98a2c", "#4a5fa8"], 5), stack: undefined, plinth: "#8f867a", corner: undefined, joint: { frame: "#8f867a", stone: "#b3a898" } })], [/^andes-house-(cusco|andean-highland)/, ({ t, w, s }) => {
    const heartland = Math.abs((t.lon ?? 0) + 71.97) < 1.6 && Math.abs((t.lat ?? 0) + 13.52) < 1.45;
    if (!t.family.includes("cusco") && !(heartland && (t.year ?? 0) >= 1200 && (t.year ?? 0) < 1572)) return {};
    const dressed = (t.wealth ?? 0) > 0;
    return {
      wall: dressed ? "ashlar" : "rubble", tone: w.pick(["#aca999", "#998d82", "#818387"], 4), batter: true,
      joint: { frame: "#6a6059", stone: w.pick(["#d5c4a8", "#ccc1b2", "#b99c7a"], 14) },
      roof: pitched(s, { cover: "thatch", tones: ["#ac8050", "#d4a56a", "#825739"], pitch: 1.37 + 0.14 * w.r(31), over: 0.25, thick: 0.32, verge: 0.22 }),
      storey: 2.57 + 0.2 * w.r(21), win: "trapezoid", winW: 0.57, winH: 0.72, gap: 2.7,
      door: "trapezoid", doorW: 1.17, doorH: 1.78, plinth: "#766f65", stone: "#a1998a",
    };
  }], [/andes-house-moche/, () => ({ wall: "mud", tone: "#d3a46a", string: "#b5402c", roof: level({ edge: "stepped", tone: "#e6c890", clutter: ["awning", "pots"] }) })],
  [/^pacific-house-polynesian/, ({ s }) => ({ wall: "reed", tone: "#c4a262", roof: pitched(s, { cover: "palm", tones: PALM, form: "hip", pitch: 1.16, over: 0.62 }), win: "none", door: "open", plinth: "#8f8a84", wood: "#8a6240", corner: "post", stack: undefined })],
  [/^turf-house|^house-pit/, ({ s }) => ({ homely: true, wall: "turf", tone: "#7f7748", roof: pitched(s, { cover: "turf", tones: TURF, pitch: 0.92, over: 0.26, thick: 0.4, bow: 0.16 }), brow: 0.5, win: "slit", door: "cottage", doorW: 0.94, stack: undefined, storey: 2.1, wings: true, box: undefined, corner: undefined, plinth: "#8b8578", doorH: 1.6, joint: { frame: "#6b4a32", leaf: "#7d5a3c" } })],
  [/^mod-|^modern-(?!immeuble|townhouse|hotel|atelier|brickshop|gruender|machiya|nagaya|ginza|institute|works|opera|station-t|sawtooth)|^candidate/, ({ t, w }) => ({ win: "plate", winW: 1.05, winH: 1.05, gap: 1.42, joint: { frame: "#e9ebe8", leaf: "#4a5a66", stone: "#cfcdc6" }, door: "glass", doorW: 1.2, stack: undefined, corner: undefined, plinth: "#8f8f8a", shop: [w.pick(["#c9372f", "#2f6f9f", "#2f8a5a", "#e09a2c"], 8), "#f6f2e8"], roof: level({ edge: "plain", tall: 0.32, clutter: t.storeys > 2 ? ["vent", "tank"] : ["vent"] }), string: t.storeys > 2 ? "#d6d3ca" : undefined })],
  [/^candidate-modern|^modern-shop/, ({ t, w }) => { const brick = w.r(3) > 0.6, paint = w.pick(["#c9372f", "#2f6f9f", "#2f8a5a", "#e0962c", "#3f9a94", "#b5486a"], 6); return { wall: brick ? "brick" as const : "plaster" as const, tone: brick ? w.pick(["#b0644c", "#c4a07a", "#9a5746"], 4) : w.pick(["#f3dcb0", "#bfe0d4", "#f0bfa8", "#c4dcec", "#f3ecd8", "#e6d08a"], 4), string: paint, cornice: paint, fin: w.r(5) > 0.62 ? paint : undefined, shop: [paint, "#f6f2e8"] as [string, string], roof: level({ edge: "plain", tone: "#efe9da", tall: 0.4, clutter: t.W > 5 ? ["vent", "hatch"] : ["vent"] }) }; }],
  [/^mod-(suburban|bungalow|ranch|midbungalow|villa|mission|veranda|falsefront|cun|rendered|bokaap|moderno|delhi|duka|pub|motel)|^candidate-modern-(ranch|bungalow|cottage|duplex)/, ({ t, w, s }) => ({ roof: pitched(s, { cover: /mission|veranda|cun-tile/.test(t.family) ? "barrel" : /cun-brick/.test(t.family) ? "east" : "shingle", tones: /mission|veranda|cun-tile/.test(t.family) ? PANTILE : /cun-brick/.test(t.family) ? GIWA : [["#5a5f66", "#6b7078", "#4f545a"], ["#7a5a48", "#8d6b54", "#6a4e3e"], ["#4f6658", "#5f7868", "#435a4c"]][w.seed % 3], pitch: 0.58, over: 0.42, form: w.r(2) > 0.5 ? "hip" : "gable" }), win: "sash", winW: 1.0, door: "panel", porch: "canopy", stack: ["brick", 1], wings: true, box: "#e0584a", string: undefined, joint: { frame: "#fbfaf4", leaf: w.pick(PAINT, 7), stone: "#e9e4d8" }, tone: w.pick(["#f1ead8", "#dfe6e0", "#f0d9b8", "#cddbe4", "#e9c8b4"], 3) })],
  [/^mod-(chicagoloft|greystone|brick|walkup|cornertavern|highstreet|storey|tonglau|lilong|zakkyo|chambers|precinct|emporium|deptstore|bank)|^modern-commercial|^period-(tenement|cast-iron|italianate)/, ({ t }) => ({ win: "sash", winW: 0.86, winH: 1.2, gap: 1.2, cornice: "#d9ccb0", string: "#d9ccb0", roof: level({ edge: "cornice", tone: "#d2c4a6", clutter: ["tank", "vent", "hatch"] }), lower: t.storeys > 1 ? ["ashlar", "#d8caa8"] : undefined, low: "plate", joint: { frame: "#3f4a44", stone: "#e0d3b6", leaf: "#2f4a3c" } })],
  [/^modern-kampung/, ({ t, w, s }) => ({ wall: "boards", tone: w.pick(["#e6d8b4", "#a9cfc4", "#e0b48a", "#b9cfdd"], 3), win: "shutter", winW: 0.8, winH: 1, door: "double", wood: "#7a5638", corner: "post", string: undefined, plinth: "#a39a8c", veranda: t.D > 2.6 ? 0.8 : undefined, joint: { frame: "#fbf6ea", leaf: w.pick(SHUT, 7), stone: "#d8d0bc" }, roof: pitched(s, { cover: "metal", tones: ["#a8adab", "#b5793f", "#9aa29f"], pitch: 0.55, over: 0.5 }) })],
  [/^mod-(deco|moderne|googie|diner|picture|habana|storey-deco)|shophouse/, ({ w }) => ({ wall: "plaster", tone: w.pick(["#f2dcb4", "#a9d4cc", "#f0b8a4", "#c9dcea", "#f5efe0"], 3), stone: "#ffffff", string: w.pick(["#ffffff", "#e0705a", "#3f9a94"], 4), corner: "pilaster", roof: level({ edge: "plain", tone: "#fbf6ea", tall: 0.5, clutter: ["vent"] }), win: "ribbon", winW: 1.12, winH: 0.95, fin: w.pick(["#e0705a", "#3f9a94", "#d9a03a"], 6) })],
  [/shophouse/, ({ t, w, s }) => {
    // Use the town's dated street type. Older shop rows survive beside later fronts.
    const deco = /shophouse-deco/.test(t.family), late = /shophouse-late/.test(t.family);
    const leaf = w.pick(["#2d786d", "#486981", "#863f32", "#43654e", "#704833"], 7);
    const stone = w.pick(["#fff2d6", "#f7eedc", "#f8e6bd"], 11);
    const tone = w.pick(late || deco ? ["#efbb92", "#a6d6c4", "#efdb9c", "#abc9d6"] : ["#efd69d", "#d4dfca", "#f3e8d4", "#e5ba92"], 14);
    return { wall: "plaster", tone, stone, wood: leaf, string: stone, corner: late ? "pilaster" : undefined,
      win: "shutter", winH: late ? 1.31 : 1.13, winW: 0.76, gap: 1.76, low: deco ? "plate" : "slats",
      door: deco ? "glass" : "double", doorW: 1.04, storey: 2.34, joint: { frame: stone, leaf, stone, transom: "timber" },
      balcony: undefined, porch: undefined, walkway: deco ? "deco" : late ? "stucco" : "timber",
      cornice: late ? stone : undefined, fin: deco ? leaf : undefined, shop: [leaf, stone],
      roof: deco ? level({ edge: "cornice", tone: stone, clutter: (t.year ?? 1930) >= 1960 ? ["vent"] : [] })
        : pitched(s, { cover: "barrel", tones: w.r(46) < 0.32 ? PANTILE : TERRACOTTA, form: "gable",
          pitch: 0.48 + w.r(45) * 0.24, over: late ? 0.24 : 0.43, verge: 0.06, rafters: !late, wood: leaf }) };
  }],
  [/^mod-(slab|brise|panelka|stalinka|vysotka|office|courtyard|bubble)|^modern-(office|glass|curtain|khrush|apartment|walkup)/, ({ t, w }) => ({ win: "ribbon", winW: 1.24, winH: 1.15, gap: 1.42, storey: 1.95, tone: w.pick(["#d3d1c8", "#c4c8c8", "#dcd2bf"], 3), wall: "plaster", string: "#a9a8a2", balcony: /panelka|brise|apartment|walkup|khrush/.test(t.family) ? "stone" : undefined })], [/glass|curtain-tower|mod-office/, () => ({ win: "plate", winW: 1.36, winH: 1.5, gap: 1.42, joint: { frame: "#5a6a74", glass: "#5f9ab8", stone: "#5a6a74" }, tone: "#7f97a4" })],
  [/^theatre|^hall/, () => ({ win: "arch", winH: 1.4, gap: 1.5, joint: { frame: "#5a4030", stone: "#ecdfc0", leaf: "#6a3a2a" }, door: "portal", doorW: 1.4, doorH: 2, storey: 2.7, corner: "quoin", stone: "#ecdfc0", cornice: "#ecdfc0", stack: undefined, wings: true, lamp: true })],
  [/^worksite|^modern-ind|^modern-works|sawtooth/, () => ({ storey: 2.7, wall: "brick", tone: "#a5583f", win: "ribbon", winW: 1.3, winH: 1.3, door: "plank", doorW: 1.8, doorH: 2.2, stack: undefined })], [/^worksite-farm/, ({ s }) => ({ wall: "planks", tone: "#9c6b45", win: "slit", corner: "post", roof: pitched(s, { pitch: 1.1 }) })],
];
export function styleFor(t: Site, w: Works): Style {
  const [, wall, tones] = WALLS.find(([q]) => q.test(t.wall))!, roofing = ROOFS.find(([q]) => q.test(t.roofing))![1];
  let s: Style = { wall, tone: w.pick(tones, 1), stone: "#cbbd9e", wood: "#6d4a32", roof: roofing, win: "casement", joint: { frame: "#6d4a32", leaf: "#7a4f32", stone: "#d6c8a8" }, door: "plank" };
  for (const [q, f] of TRADITIONS) if (q.test(t.family)) s = { ...s, ...f({ t, w, s }) };
  // Small variations in construction keep rows of identical plots from sharing a single roofline.
  if (t.storeys === 1 && !s.storey && !s.stilts && !s.porch && !s.veranda && !s.homely) {
    s.storey = 2.38 + 0.31 * w.r(89) + 0.09 * Math.min(2, t.wealth ?? 0);
    if (!("edge" in s.roof)) s.roof = { ...s.roof, pitch: s.roof.pitch * (0.93 + 0.14 * w.r(91)) };
  }
  return s;
}
export { STRAW, REED, PALM, TURF, SLATE, TERRACOTTA, PANTILE, GIWA, KAWARA, SHINGLE };
