import type { GroundKit, SeasonShift, TuftForm } from "../../render/ground-kit";

/** Ground-cover kits, one or more per grassy ecology the
 * world generates, each authored for its place rather than derived from a
 * shared colour law. Forms run largest to smallest: trodden ground keeps the
 * last. */

const season = (density: number, height: number, flowers: number, cure: number): SeasonShift => ({ density, height, flowers, cure });
const form = (weight: number, blades: number, height: number, spread: number, curl: number, stalk: number): TuftForm => ({
  weight,
  blades,
  height,
  spread,
  curl,
  stalk,
});
const asAuthored = season(1, 1, 1, 0);
const colourways = (ecology: string, names: string[]) => [ecology, ...names.map((n) => `${ecology}:${n}`)];

/** Colours sampled from the Haitian village mockup (Nov 2026). */
const tropicalVillage: GroundKit = {
  id: "tropical-village",
  name: "Tropical grass",
  note: "Guinea-grass clumps with arching blades on olive turf; orange and white weeds. Winter is the dry season. Target: the Haitian village mockup.",
  match: ["tropical-woodland:monsoon"],
  commons: { base: "#6b8444", grainLight: "#738b49", clearAt: 0.3, fringe: 3, flowers: 0.12 },
  wear: 1,
  // Spring is the hot dry season before the monsoon; winter the cool dry one.
  seasons: { spring: season(0.75, 0.8, 0.3, 0.6), summer: asAuthored, autumn: season(1, 1, 0.8, 0.1), winter: season(0.85, 0.9, 0.5, 0.4) },
  turf: { base: "#627c3f", grainDark: "#5b743a", grainLight: "#6a8442", grain: 0.22, grainSize: 2 },
  drifts: [
    { tone: "#6f8742", shade: "#566d37", coverage: 0.34, scale: 34, blade: 3, shadeDepth: 2 },
    { tone: "#7c9146", shade: "#647c3d", coverage: 0.1, scale: 22, blade: 3, shadeDepth: 1 },
  ],
  tufts: {
    heart: "#34482a",
    dark: "#4e6930",
    mid: "#7f9c3a",
    light: "#a9bb45",
    tip: "#d1d062",
    seedHead: "#d9cf8a",
    straw: "#b8a35c",
    shadow: "#2f4126",
    shadowAlpha: 0.45,
    density: 0.7,
    spacing: 18,
    colony: 0.55,
    colonyScale: 70,
    forms: [form(0.35, 9, 11, 5, 0.55, 0), form(0.4, 7, 8, 3.5, 0.45, 0.1), form(0.25, 4, 5, 1.75, 0.3, 0)],
  },
  flowers: { petals: ["#ea8a3a", "#f1ebdc"], center: "#f4d24c", stem: "#4e6930", density: 0.06, cluster: 3 },
  soil: { edge: "#a77a4c", shoulder: "#b48a58", tread: "#c49a66", centre: "#d6b07c", grit: "#9a7a5a" },
};

const temperateMeadow: GroundKit = {
  id: "temperate-meadow",
  name: "Temperate meadow",
  note: "Hay meadow of cocksfoot and fescue under woodland: cool fresh green, mid-height clumps, daisy, buttercup and knapweed.",
  match: colourways("temperate-woodland", ["oak-hickory", "east-asian", "southern-beech", "conifer", "redwood", "pine-oak", "temperate-rain"]),
  commons: { base: "#6b9248", grainLight: "#74994f", clearAt: 0.3, fringe: 3, flowers: 0.15 },
  wear: 1,
  seasons: { spring: season(0.8, 0.75, 1.6, 0), summer: asAuthored, autumn: season(0.85, 0.95, 0.4, 0.35), winter: season(0.55, 0.6, 0, 0.7) },
  turf: { base: "#5f8a43", grainDark: "#57803e", grainLight: "#67924a", grain: 0.24, grainSize: 2 },
  drifts: [
    { tone: "#6c9649", shade: "#50773a", coverage: 0.3, scale: 38, blade: 3, shadeDepth: 2 },
    { tone: "#7aa253", shade: "#5f8642", coverage: 0.08, scale: 22, blade: 3, shadeDepth: 1 },
  ],
  tufts: {
    heart: "#2f4a27",
    dark: "#456b33",
    mid: "#6f9a42",
    light: "#96bd55",
    tip: "#bcd46d",
    seedHead: "#d8d2a0",
    straw: "#b7a76a",
    shadow: "#2c4226",
    shadowAlpha: 0.4,
    density: 0.45,
    spacing: 17,
    colony: 0.85,
    colonyScale: 70,
    forms: [form(0.4, 6, 7, 2.5, 0.2, 0.15), form(0.4, 4, 5, 1.5, 0.1, 0.1), form(0.2, 3, 3, 1, 0, 0)],
  },
  flowers: { petals: ["#f4f1e6", "#f0cf3a", "#b98ac8"], center: "#e8b830", stem: "#456b33", density: 0.09, cluster: 4 },
  soil: { edge: "#7b6448", shoulder: "#94795a", tread: "#a88c6a", centre: "#baa07c", grit: "#8a7f6e" },
};

const grazedSward: GroundKit = {
  id: "grazed-sward",
  name: "Grazed upland sward",
  note: "Sheepwalk on thin upland and Atlantic soils: short close turf, nibbled stubble, daisies.",
  match: ["grassland:montane", "boreal-woodland:coastal"],
  commons: { base: "#739350", grainLight: "#7b9a57", clearAt: 0.25, fringe: 1, flowers: 0.2 },
  wear: 1,
  seasons: { spring: season(0.8, 0.8, 1.6, 0), summer: asAuthored, autumn: season(0.8, 0.9, 0.4, 0.35), winter: season(0.5, 0.6, 0, 0.75) },
  turf: { base: "#6c8b4b", grainDark: "#648245", grainLight: "#759451", grain: 0.3, grainSize: 2 },
  drifts: [{ tone: "#789853", shade: "#5f7d43", coverage: 0.22, scale: 46, blade: 1, shadeDepth: 1 }],
  tufts: {
    heart: "#3f5a33",
    dark: "#56743d",
    mid: "#7f9d55",
    light: "#9cb866",
    tip: "#b9cc7c",
    seedHead: "#cfd3a0",
    straw: "#b9ad7a",
    shadow: "#3d5530",
    shadowAlpha: 0.3,
    density: 0.25,
    spacing: 15,
    colony: 0.9,
    colonyScale: 60,
    forms: [form(0.4, 3, 4, 1.5, 0.1, 0.15), form(0.6, 4, 3, 1, 0, 0)],
  },
  flowers: { petals: ["#f3f0e6"], center: "#e8c33a", stem: "#56743d", density: 0.1, cluster: 4 },
  soil: { edge: "#7d6a50", shoulder: "#917b5d", tread: "#a58c6a", centre: "#b9a07c", grit: "#8a8070" },
};

const prairie: GroundKit = {
  id: "prairie",
  name: "Tallgrass prairie",
  note: "Big bluestem and switchgrass: busy golden-green bunchgrass with seed stalks, coneflower and goldenrod.",
  match: ["grassland", "grassland:prairie", "grassland:pampas"],
  commons: { base: "#839450", grainLight: "#8b9b57", clearAt: 0.3, fringe: 4, flowers: 0.1 },
  wear: 1,
  seasons: { spring: season(0.7, 0.6, 1.3, 0), summer: asAuthored, autumn: season(1, 1.1, 0.5, 0.65), winter: season(0.8, 0.9, 0, 0.9) },
  turf: { base: "#788a45", grainDark: "#6e7f3f", grainLight: "#84944c", grain: 0.3, grainSize: 2 },
  drifts: [
    { tone: "#8c9a4c", shade: "#66773b", coverage: 0.38, scale: 28, blade: 4, shadeDepth: 2 },
    { tone: "#a3a456", shade: "#7c8a44", coverage: 0.12, scale: 18, blade: 4, shadeDepth: 1 },
  ],
  tufts: {
    heart: "#3f4f27",
    dark: "#5a6c33",
    mid: "#8f9a47",
    light: "#bdb75a",
    tip: "#e2d47e",
    seedHead: "#ead9a2",
    straw: "#c8a96a",
    shadow: "#3e4c28",
    shadowAlpha: 0.4,
    density: 0.8,
    spacing: 13,
    colony: 0.4,
    colonyScale: 50,
    forms: [form(0.35, 7, 10, 2.5, 0.15, 0.6), form(0.4, 5, 7, 2, 0.1, 0.35), form(0.25, 3, 4, 1, 0, 0)],
  },
  flowers: { petals: ["#9b5b8e", "#e3b83a"], center: "#5b3a28", stem: "#5a6c33", density: 0.12, cluster: 4 },
  soil: { edge: "#8e7550", shoulder: "#a2885f", tread: "#b59b70", centre: "#c8b084", grit: "#93846a" },
};

const steppe: GroundKit = {
  id: "steppe",
  name: "Feather-grass steppe",
  note: "Dry Eurasian steppe: tawny turf, sparse feather-grass tussocks with silver plumes, short-lived spring tulips and iris.",
  match: ["grassland:steppe", "vegetation:steppe"],
  commons: { base: "#969664", grainLight: "#a0a06c", clearAt: 0.3, fringe: 2, flowers: 0.05 },
  wear: 1,
  seasons: { spring: season(0.8, 0.7, 1.8, 0), summer: asAuthored, autumn: season(0.9, 1, 0.3, 0.6), winter: season(0.7, 0.8, 0, 0.85) },
  turf: { base: "#8c8d55", grainDark: "#818250", grainLight: "#979860", grain: 0.3, grainSize: 2 },
  drifts: [{ tone: "#a19e63", shade: "#78794a", coverage: 0.3, scale: 30, blade: 3, shadeDepth: 1 }],
  tufts: {
    heart: "#4e4f30",
    dark: "#6c6c3f",
    mid: "#9a9558",
    light: "#c3b97a",
    tip: "#e4dcae",
    seedHead: "#f0ecd8",
    straw: "#c9b47c",
    shadow: "#46462b",
    shadowAlpha: 0.4,
    density: 0.5,
    spacing: 15,
    colony: 0.75,
    colonyScale: 60,
    forms: [form(0.5, 5, 8, 1.5, 0.35, 0.5), form(0.5, 3, 5, 1, 0.2, 0.2)],
  },
  flowers: { petals: ["#d9c64a", "#a08ac0"], center: "#8a6a2a", stem: "#6c6c3f", density: 0.04, cluster: 3 },
  soil: { edge: "#8a7454", shoulder: "#a08a66", tread: "#b39c75", centre: "#c4ad86", grit: "#8e8571" },
};

/** Authored green; the dry season, the world's winter, cures it gold. */
const savanna: GroundKit = {
  id: "savanna",
  name: "Savanna grass",
  note: "Tall tussock grass over laterite: green-gold in the rains, straw in the dry season, few flowers.",
  match: [...colourways("savanna", ["acacia", "cerrado", "eucalypt", "monsoon"]), "vegetation:savanna"],
  commons: { base: "#97914f", grainLight: "#a09a57", clearAt: 0.3, fringe: 4, flowers: 0.05 },
  wear: 1,
  seasons: { spring: season(0.9, 0.8, 0.8, 0.3), summer: season(1, 1, 1, 0.15), autumn: season(1, 1, 0.5, 0.55), winter: season(0.85, 0.9, 0.15, 0.8) },
  turf: { base: "#8a8c4a", grainDark: "#7f8144", grainLight: "#949651", grain: 0.28, grainSize: 2 },
  drifts: [
    { tone: "#9c9a52", shade: "#76773f", coverage: 0.35, scale: 34, blade: 4, shadeDepth: 2 },
    { tone: "#b0a85c", shade: "#8a8546", coverage: 0.12, scale: 20, blade: 4, shadeDepth: 1 },
  ],
  tufts: {
    heart: "#46421f",
    dark: "#6c6a34",
    mid: "#9e9850",
    light: "#c8bc68",
    tip: "#e6d592",
    seedHead: "#efe0ac",
    straw: "#d4bc7c",
    shadow: "#423e22",
    shadowAlpha: 0.45,
    density: 0.6,
    spacing: 16,
    colony: 0.75,
    colonyScale: 80,
    forms: [form(0.4, 8, 12, 3, 0.35, 0.4), form(0.4, 6, 8, 2.5, 0.3, 0.25), form(0.2, 3, 4, 1, 0.1, 0)],
  },
  flowers: { petals: ["#e07a3a"], center: "#f2c040", stem: "#6c6a34", density: 0.02, cluster: 2 },
  soil: { edge: "#8e5232", shoulder: "#a8643c", tread: "#b8744a", centre: "#c98a5e", grit: "#7e5a44" },
};

/** Authored green as in winter and spring; summer cures it to straw. */
const mediterranean: GroundKit = {
  id: "mediterranean",
  name: "Mediterranean grass",
  note: "Annual grasses among scrub on limestone: green in winter and spring, bleached straw by high summer; lavender, chamomile, crocus.",
  match: colourways("dry-scrub", ["maquis", "chaparral", "mallee", "fynbos", "matorral"]),
  commons: { base: "#86935a", grainLight: "#8e9b61", clearAt: 0.28, fringe: 2, flowers: 0.08 },
  wear: 1,
  seasons: { spring: season(1, 1, 1.6, 0), summer: season(0.8, 0.9, 0.2, 0.75), autumn: season(0.85, 0.9, 0.3, 0.55), winter: season(1, 0.85, 0.8, 0.05) },
  turf: { base: "#7a8a4e", grainDark: "#708049", grainLight: "#839455", grain: 0.3, grainSize: 2 },
  drifts: [{ tone: "#88975a", shade: "#66753f", coverage: 0.25, scale: 26, blade: 2, shadeDepth: 1 }],
  tufts: {
    heart: "#3e4826",
    dark: "#5c6c38",
    mid: "#8a9a52",
    light: "#b2bb6c",
    tip: "#d2d38a",
    seedHead: "#efe6c2",
    straw: "#cdbd86",
    shadow: "#3a4226",
    shadowAlpha: 0.42,
    density: 0.35,
    spacing: 17,
    colony: 0.85,
    colonyScale: 50,
    forms: [form(0.5, 5, 6, 2, 0.2, 0.45), form(0.5, 3, 4, 1, 0.1, 0.2)],
  },
  flowers: { petals: ["#b48ad0", "#f2efe2", "#e8c840"], center: "#d8b030", stem: "#5c6c38", density: 0.06, cluster: 3 },
  soil: { edge: "#9a8a6c", shoulder: "#b4a482", tread: "#c8b896", centre: "#d8caa8", grit: "#a39a88" },
};

const sahel: GroundKit = {
  id: "sahel",
  name: "Sahel grass",
  note: "Desert-edge grassland: pale sandy ground, scattered cram-cram tussocks, almost no flowers.",
  match: ["dry-scrub:sahel"],
  commons: { base: "#bba270", grainLight: "#c4ab78", clearAt: 0.25, fringe: 2, flowers: 0 },
  wear: 1,
  seasons: { spring: season(0.8, 0.8, 0.5, 0.6), summer: season(1, 1, 1, 0.2), autumn: season(1, 1, 0.6, 0.45), winter: season(0.8, 0.9, 0.2, 0.75) },
  turf: { base: "#a89a62", grainDark: "#9c8e5b", grainLight: "#b3a56c", grain: 0.32, grainSize: 2 },
  drifts: [{ tone: "#b6a66c", shade: "#8e8152", coverage: 0.2, scale: 30, blade: 2, shadeDepth: 1 }],
  tufts: {
    heart: "#584a2c",
    dark: "#7f7446",
    mid: "#ab9e66",
    light: "#d0c28a",
    tip: "#eadcac",
    seedHead: "#f2e6c4",
    straw: "#d8c48e",
    shadow: "#54482c",
    shadowAlpha: 0.45,
    density: 0.3,
    spacing: 20,
    colony: 0.85,
    colonyScale: 50,
    forms: [form(0.6, 5, 6, 2, 0.4, 0.3), form(0.4, 3, 4, 1, 0.2, 0)],
  },
  flowers: { petals: ["#e8c040"], center: "#c88a2a", stem: "#7f7446", density: 0.01, cluster: 2 },
  soil: { edge: "#a07648", shoulder: "#b88a58", tread: "#c89c68", centre: "#d6b07c", grit: "#8e7458" },
};

const boreal: GroundKit = {
  id: "boreal",
  name: "Boreal clearing",
  note: "Taiga clearing: cool dark turf, low hair-grass, wood anemone and lingonberry.",
  match: colourways("boreal-woodland", ["larch"]),
  commons: { base: "#66804c", grainLight: "#6e8853", clearAt: 0.3, fringe: 2, flowers: 0.1 },
  wear: 1,
  seasons: { spring: season(0.7, 0.6, 1.4, 0.15), summer: asAuthored, autumn: season(0.8, 0.9, 0.3, 0.55), winter: season(0.4, 0.5, 0, 0.85) },
  turf: { base: "#5c7444", grainDark: "#546b3f", grainLight: "#657d4b", grain: 0.26, grainSize: 2 },
  drifts: [{ tone: "#6a804c", shade: "#4b6139", coverage: 0.25, scale: 30, blade: 2, shadeDepth: 1 }],
  tufts: {
    heart: "#2a3a24",
    dark: "#3e5530",
    mid: "#5f7a40",
    light: "#86a052",
    tip: "#a8b866",
    seedHead: "#c8b890",
    straw: "#a89a68",
    shadow: "#26341f",
    shadowAlpha: 0.45,
    density: 0.35,
    spacing: 17,
    colony: 0.85,
    colonyScale: 50,
    forms: [form(0.5, 5, 5, 2, 0.25, 0.2), form(0.5, 3, 3, 1, 0.1, 0)],
  },
  flowers: { petals: ["#e8e4f2", "#c0406a"], center: "#e0c040", stem: "#3e5530", density: 0.05, cluster: 3 },
  soil: { edge: "#5e5040", shoulder: "#75644e", tread: "#887660", centre: "#9a8870", grit: "#7a7468" },
};

const tundra: GroundKit = {
  id: "tundra",
  name: "Tundra sedge",
  note: "Olive-brown sedge with rust heath and grey lichen patches, low tussocks, cottongrass heads, lichen-grey paths.",
  match: [...colourways("tundra", ["alpine", "polar"]), "vegetation:alpine"],
  commons: { base: "#757650", grainLight: "#7d7e57", clearAt: 0.3, fringe: 2, flowers: 0.1 },
  wear: 1,
  seasons: { spring: season(0.6, 0.5, 0.6, 0.3), summer: asAuthored, autumn: season(0.8, 0.8, 0.2, 0.7), winter: season(0.5, 0.5, 0, 0.9) },
  turf: { base: "#6f7248", grainDark: "#666942", grainLight: "#797c50", grain: 0.3, grainSize: 2 },
  drifts: [
    { tone: "#7d7c4e", shade: "#5b5e3c", coverage: 0.3, scale: 22, blade: 2, shadeDepth: 1 },
    { tone: "#8a6e4a", shade: "#6a553a", coverage: 0.1, scale: 18, blade: 1, shadeDepth: 1 },
    { tone: "#9a9a84", shade: "#76765e", coverage: 0.14, scale: 26, blade: 0, shadeDepth: 1 },
  ],
  tufts: {
    heart: "#33351f",
    dark: "#4f5430",
    mid: "#78784a",
    light: "#a29a62",
    tip: "#c4b882",
    seedHead: "#f4f2ea",
    straw: "#b4a476",
    shadow: "#2e301e",
    shadowAlpha: 0.45,
    density: 0.45,
    spacing: 14,
    colony: 0.8,
    colonyScale: 40,
    forms: [form(0.5, 5, 5, 1.5, 0.15, 0.5), form(0.5, 4, 3, 1, 0, 0.1)],
  },
  flowers: { petals: ["#f2f0e8", "#d880b0"], center: "#e8d040", stem: "#4f5430", density: 0.06, cluster: 3 },
  soil: { edge: "#5a5044", shoulder: "#6e6454", tread: "#807666", centre: "#928878", grit: "#8a8a84" },
};

const wetMeadow: GroundKit = {
  id: "wet-meadow",
  name: "Wet meadow",
  note: "Lush damp grassland: upright rush and sedge clumps with brown heads, marsh marigold and ragged robin, dark peaty tracks.",
  match: colourways("wetland", ["marsh", "fen", "bog"]),
  commons: { base: "#61844b", grainLight: "#688b50", clearAt: 0.3, fringe: 3, flowers: 0.1 },
  wear: 1,
  seasons: { spring: season(0.8, 0.7, 1.4, 0), summer: asAuthored, autumn: season(0.9, 1, 0.3, 0.45), winter: season(0.6, 0.7, 0, 0.75) },
  turf: { base: "#557744", grainDark: "#4e6e3f", grainLight: "#5c7f4a", grain: 0.26, grainSize: 2 },
  drifts: [{ tone: "#62834a", shade: "#456439", coverage: 0.35, scale: 30, blade: 4, shadeDepth: 2 }],
  tufts: {
    heart: "#20361f",
    dark: "#2f5229",
    mid: "#4f7d3a",
    light: "#78a24c",
    tip: "#a4c066",
    seedHead: "#6a4a2a",
    straw: "#a69a62",
    shadow: "#1f321d",
    shadowAlpha: 0.5,
    density: 0.6,
    spacing: 15,
    colony: 0.5,
    colonyScale: 50,
    forms: [form(0.5, 7, 10, 1, 0, 0.4), form(0.5, 5, 7, 0.75, 0, 0.2)],
  },
  flowers: { petals: ["#f0c832", "#d070b0"], center: "#e8a020", stem: "#2f5229", density: 0.07, cluster: 3 },
  soil: { edge: "#4e4232", shoulder: "#645440", tread: "#74644c", centre: "#86765c", grit: "#6c6a5c" },
};

const evergreen = { spring: asAuthored, summer: asAuthored, autumn: asAuthored, winter: asAuthored };

/** Rainforest and cloud forest floor: no dry season to cure it. */
const rainforest: GroundKit = {
  ...tropicalVillage,
  id: "rainforest",
  name: "Rainforest floor",
  note: "Deep shade-green turf with broad arching clumps; no dry season, so it never cures.",
  match: colourways("tropical-woodland", ["rainforest", "cloud"]),
  seasons: evergreen,
  turf: { base: "#4f7438", grainDark: "#476a33", grainLight: "#577c3d", grain: 0.24, grainSize: 2 },
  drifts: [
    { tone: "#5a8040", shade: "#3e5f2e", coverage: 0.38, scale: 30, blade: 3, shadeDepth: 2 },
    { tone: "#679048", shade: "#4b6d35", coverage: 0.12, scale: 20, blade: 3, shadeDepth: 1 },
  ],
};

/** Papyrus, mangrove and swamp forest stay green the year round. */
const tropicalWet: GroundKit = {
  ...wetMeadow,
  id: "tropical-wet",
  name: "Tropical swamp",
  note: "Wet meadow with no winter: rush and sedge that stay green the year round.",
  match: ["wetland:papyrus", "wetland:mangrove", "wetland:swamp"],
  seasons: evergreen,
};

/** Flooded savanna and monsoon marsh dry out in the dry season, the world's winter. */
const seasonalWet: GroundKit = {
  ...wetMeadow,
  id: "seasonal-wet",
  name: "Seasonal flood meadow",
  note: "Green under the floods, curing gold as the water draws back in the dry season.",
  match: ["wetland:pantanal", "wetland:monsoon"],
  seasons: { spring: season(0.85, 0.85, 0.6, 0.35), summer: asAuthored, autumn: asAuthored, winter: season(0.8, 0.85, 0.3, 0.6) },
};

/** Ichu bunchgrass of the puna and the Tibetan alpine steppe: tawny tussocks on gravel. */
const highSteppe: GroundKit = {
  ...steppe,
  id: "high-steppe",
  name: "High-plateau bunchgrass",
  note: "Puna ichu and Tibetan Stipa: stiff straw-gold tussocks spaced over thin gravelly turf.",
  match: ["grassland:puna", "grassland:tibetan"],
  commons: { base: "#8e8a60", grainLight: "#989468", clearAt: 0.3, fringe: 2, flowers: 0.03 },
  turf: { base: "#86825a", grainDark: "#7b7853", grainLight: "#918d62", grain: 0.32, grainSize: 2 },
  drifts: [{ tone: "#a39a62", shade: "#76704a", coverage: 0.22, scale: 26, blade: 3, shadeDepth: 1 }],
  tufts: { ...steppe.tufts, mid: "#a89a5a", light: "#cdb878", tip: "#e8d8a0", density: 0.4, spacing: 17, colony: 0.6 },
  soil: { edge: "#7a6a54", shoulder: "#92806a", tread: "#a8957c", centre: "#bba98e", grit: "#8a8478" },
};

/** Páramo and afroalpine moorland: grey-green tussock, cold and wet. */
const moorland: GroundKit = {
  ...tundra,
  id: "moorland",
  name: "Tropical alpine moorland",
  note: "Páramo and afroalpine grass: silvery sage tussocks on dark wet peat, everlasting flowers, no seasons to speak of.",
  match: ["grassland:paramo", "grassland:afroalpine"],
  seasons: evergreen,
  turf: { base: "#6f7d58", grainDark: "#667352", grainLight: "#78865f", grain: 0.3, grainSize: 2 },
  drifts: [
    { tone: "#808c66", shade: "#5a6448", coverage: 0.3, scale: 24, blade: 3, shadeDepth: 1 },
    { tone: "#9aa088", shade: "#727866", coverage: 0.12, scale: 20, blade: 1, shadeDepth: 1 },
  ],
  tufts: { ...tundra.tufts, mid: "#8a9668", light: "#b4b892", tip: "#d4d6be", seedHead: "#eef0e4", density: 0.55 },
  flowers: { petals: ["#f2f0e8", "#e8d040"], center: "#c8a030", stem: "#4f5430", density: 0.05, cluster: 3 },
};

/** Loess: sparse grass on yellow earth. */
const loess: GroundKit = {
  ...steppe,
  id: "loess",
  name: "Loess grassland",
  note: "Thin bunchgrass and wormwood on yellow earth, much of it bare where it has been grazed and ploughed.",
  match: ["grassland:loess"],
  turf: { base: "#9a955a", grainDark: "#8e8953", grainLight: "#a5a062", grain: 0.3, grainSize: 2 },
  drifts: [{ tone: "#aaa264", shade: "#86804e", coverage: 0.24, scale: 28, blade: 2, shadeDepth: 1 }],
  tufts: { ...steppe.tufts, density: 0.35 },
  soil: { edge: "#a8844e", shoulder: "#bc9a60", tread: "#ccac72", centre: "#dcbe86", grit: "#a89a7a" },
};

export const groundKits: GroundKit[] = [
  rainforest,
  tropicalWet,
  seasonalWet,
  highSteppe,
  moorland,
  loess,
  temperateMeadow,
  grazedSward,
  prairie,
  steppe,
  wetMeadow,
  boreal,
  tundra,
  mediterranean,
  savanna,
  sahel,
  tropicalVillage,
];

/** What the soft look changes in a kit: brighter commons with more flowers,
 * warmer soil ramps, and the temperate meadow and grazed sward retoned. */
type Soft = { [K in "commons" | "turf" | "tufts" | "flowers" | "soil"]?: Partial<GroundKit[K]> } & { drifts?: GroundKit["drifts"] };
const softTropical: Soft = { commons: { grainLight: "#78924d", flowers: 0.2 } };
const softWet: Soft = {
  commons: { grainLight: "#6d9054", flowers: 0.18 },
  soil: { edge: "#544533", shoulder: "#6c5942", tread: "#806c52", centre: "#948064", grit: "#8a8574" },
};
const SOFT: Record<string, Soft> = {
  "tropical-village": softTropical,
  rainforest: softTropical,
  "wet-meadow": softWet,
  "tropical-wet": softWet,
  "seasonal-wet": softWet,
  "temperate-meadow": {
    commons: { base: "#6f923e", grainLight: "#7fa248", flowers: 0.26 },
    turf: { base: "#638638", grainDark: "#577830", grainLight: "#769a43" },
    drifts: [
      { tone: "#7d9f45", shade: "#53742e", coverage: 0.34, scale: 36, blade: 3, shadeDepth: 2 },
      { tone: "#8dad4f", shade: "#628336", coverage: 0.14, scale: 22, blade: 3, shadeDepth: 1 },
    ],
    tufts: { heart: "#365422", dark: "#496f2a", mid: "#759e3c", light: "#98be4e", tip: "#b7d164", shadow: "#3a5923", shadowAlpha: 0.32 },
    flowers: { petals: ["#faf7ee", "#faf7ee", "#f3d448"], center: "#e3ab28", stem: "#496f2a", density: 0.1 },
    soil: { edge: "#8d6b4a", shoulder: "#a8835c", tread: "#c09b71", centre: "#d3b288", grit: "#c2b398" },
  },
  "grazed-sward": {
    commons: { base: "#729144", grainLight: "#81a04f", flowers: 0.28 },
    turf: { base: "#65863d", grainDark: "#5a7936", grainLight: "#749546" },
    drifts: [
      { tone: "#7b9b49", shade: "#557435", coverage: 0.28, scale: 42, blade: 2, shadeDepth: 1 },
      { tone: "#8ba854", shade: "#65843d", coverage: 0.1, scale: 24, blade: 2, shadeDepth: 1 },
    ],
    soil: { edge: "#866a4c", shoulder: "#a0815e", tread: "#b79770", centre: "#ccb088", grit: "#b3a58e" },
  },
  prairie: {
    commons: { grainLight: "#8fa05a", flowers: 0.18 },
    soil: { shoulder: "#a68b61", tread: "#bd9f73", centre: "#d2b78a", grit: "#b3a488" },
  },
  savanna: {
    commons: { grainLight: "#a49e5a", flowers: 0.1 },
    soil: { shoulder: "#aa673f", tread: "#c07c50", centre: "#d49568", grit: "#a68066" },
  },
  mediterranean: { commons: { grainLight: "#929f64", flowers: 0.16 } },
  boreal: {
    commons: { grainLight: "#728c56", flowers: 0.18 },
    soil: { edge: "#62513e", shoulder: "#7c684f", tread: "#937d62", centre: "#a89275", grit: "#999080" },
  },
};
export const softGroundKits: GroundKit[] = groundKits.map((kit) => {
  const s = SOFT[kit.id] ?? {};
  return {
    ...kit,
    commons: { ...kit.commons, ...s.commons },
    turf: { ...kit.turf, ...s.turf },
    drifts: s.drifts ?? kit.drifts,
    tufts: { ...kit.tufts, ...s.tufts },
    flowers: { ...kit.flowers, ...s.flowers },
    soil: { ...kit.soil, ...s.soil },
  };
});
