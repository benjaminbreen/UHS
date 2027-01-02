import type { CharacterAppearance, OrnamentMetal } from "../../../core/character";
import type { WorldSetting } from "../../geography/types";
import { random } from "../../../core/random";
import { matchesCharacterScope } from "../resolve";
import { garmentKits } from "./kits";
import { livelihoodById } from "../livelihoods";
import type { Cloth, DyeId, Material } from "./cloth";
import { dyeAt, dyes } from "./cloth";
import {
  ageBandOf,
  wardrobeSlots,
  type Accessory,
  type GarmentKit,
  type Means,
  type Option,
  type WardrobeSlot,
  type Sex,
  type Wearer,
  type WearerScope,
} from "./types";

export * from "./types";
export * from "./cloth";
export * from "./roles";
export { garmentKits, eraFloors, regionalKits } from "./kits";

/** How many axes a kit constrains. A culture-scoped kit beats a global one
 * outright rather than on score: a floor spanning a narrow band of years is
 * still a floor, and folding culture into a years-times-degrees number lets it
 * win on arithmetic. Beliefs prefer a culture match the same way. */
function rank(k: GarmentKit) {
  const s = k.scope;
  return (
    (s.places ? 8 : 0) +
    (s.bounds ? 4 : 0) +
    (s.communities ? 2 : 0) +
    (s.cultures ? 1 : 0)
  );
}
/** Years times degrees, to order kits that constrain the same axes. */
function specificity(k: GarmentKit) {
  const box = k.scope.bounds;
  const area = box ? (box[2] - box[0]) * (box[3] - box[1]) : 360 * 180;
  return (k.scope.years[1] - k.scope.years[0]) * Math.max(1, area);
}
function fits(o: WearerScope, w: Wearer, band: ReturnType<typeof ageBandOf>) {
  return (
    (!o.sex || o.sex.includes(w.sex ?? "unspecified")) &&
    (!o.ages || o.ages.includes(band)) &&
    (!o.under || (w.age ?? 30) < o.under) &&
    // Anything a merchant could buy, a monarch could too.
    (!o.means ||
      o.means.includes(w.means ?? "common") ||
      (w.means === "elite" && o.means.includes("wealthy"))) &&
    (!o.ranks || (!!w.rank && o.ranks.includes(w.rank))) &&
    (!o.standing || (!!w.standing && o.standing.includes(w.standing))) &&
    (!o.livelihoods ||
      (!!w.livelihood && o.livelihoods.includes(w.livelihood))) &&
    (!o.roles || (w.roles ?? []).some((r) => o.roles!.includes(r)))
  );
}
/** Most people are neither poor nor rich. Seeded per person so a street has a
 * spread without the world model carrying a wealth field. */
/** Dressing needs something to key on. Where the record says nothing, a
 * seeded answer keeps the whole outfit coherent — better than letting one
 * person draw a veil from one pool and a loincloth from another. It decides
 * only what this figure wears. */
function sexOf(w: Wearer): Sex {
  if (w.sex && w.sex !== "unspecified") return w.sex;
  return random(w.id, "wardrobe-sex") < 0.5 ? "female" : "male";
}
export function meansOf(w: Wearer): Means {
  if (w.means) return w.means;
  if (w.standing === "unfree") return "poor";
  if ((w.roles ?? []).includes("aristocrat")) return "elite";
  if ((w.roles ?? []).includes("gentleman")) return "wealthy";
  const r = random(w.id, "wardrobe-means");
  // Rank is not wealth, but a day labourer in kermes silk is the wrong person.
  if (w.rank === "destitute") return "poor";
  if (w.rank === "labouring") return r < 0.4 ? "poor" : "common";
  if (w.rank === "middling") return r < 0.7 ? "common" : "wealthy";
  if (w.rank === "gentry" || w.rank === "elite") return "wealthy";
  // One in five hundred. A world of a thousand people holds a couple of them,
  // which is about right for the people who got painted.
  if (r > 0.998) return "elite";
  return r < 0.28 ? "poor" : r < 0.88 ? "common" : "wealthy";
}
/**
 * The narrowest kit with something to say about this slot *to this person*.
 * A kit whose options are all gated behind a role or a rank the wearer does
 * not have has nothing to say to them, and must not shadow the kit below —
 * otherwise a pressure suit's white paint becomes everyone's palette.
 */
function slotOptions<T>(
  kits: readonly GarmentKit[],
  key: WardrobeSlot,
  usable: (o: Option<T>) => boolean,
): readonly Option<T>[] {
  for (const kit of kits) {
    const options = (kit[key] ?? []) as readonly Option<T>[];
    const mine = options.filter(usable);
    if (mine.length) return mine;
  }
  return [];
}
/** What goes under a skirt or a gown: a stocking or nothing, never trousers. */
function skirted(
  garment: CharacterAppearance["wearing"]["garment"],
  legs: NonNullable<CharacterAppearance["wearing"]["leggings"]>,
  id: string,
) {
  if (garment !== "dress" && garment !== "skirt" && garment !== "gown")
    return legs;
  if (legs === "none" || legs === "hose" || legs === "wrapped" || legs === "fishnet") return legs;
  return random(id, "under-skirt") < 0.55 ? "hose" : "none";
}
/** Cloth that repays fine work, best first. A masterpiece is made of the best
 * thing the place had, not merely of something better than jute. */
const FINE_FIBRES: readonly Material[] = [
  "silk",
  "cotton",
  "linen",
  "ramie",
  "camelid",
  "wool",
];
function weighted<T>(
  options: readonly Option<T>[],
  id: string,
  key: string,
): T | undefined {
  if (!options.length) return undefined;
  const total = options.reduce((n, o) => n + (o.weight ?? 1), 0);
  let roll = random(id, "wardrobe-v3", key) * total;
  for (const o of options) if ((roll -= o.weight ?? 1) < 0) return o.value;
  return options[options.length - 1].value;
}
function shared(share: Option<unknown>["share"], w: Wearer) {
  if (share === undefined) return true;
  const roll = random(w.id, "wardrobe-share");
  return typeof share === "number" ? roll < share : roll >= share[0] && roll < share[1];
}
function eligible(o: Option<unknown>, w: Wearer, band: ReturnType<typeof ageBandOf>, garment = w.garment) {
  return fits(o, w, band) && shared(o.share, w) && (!o.garments || !!garment && o.garments.includes(garment));
}

/** Choose an edge or a second bolt from the same eligible dyes. At village
 * scale a dark-light change is easier to read than two browns of equal value. */
const pigments = Object.fromEntries(Object.entries(dyes).map(([id, { hex }]) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return [id, { r, g, b, light: (r * 3 + g * 6 + b) / 10, chroma: Math.max(r, g, b) - Math.min(r, g, b) }];
})) as Record<DyeId, { r: number; g: number; b: number; light: number; chroma: number }>;

function accent(palette: readonly Option<DyeId>[], id: string, key: string, ground?: DyeId, avoid?: DyeId) {
  if (!ground || !palette.length) return weighted(palette, id, key);
  const a = pigments[ground];
  const choices = palette.map((o) => {
    const b = pigments[o.value];
    const contrast = Math.abs(a.light - b.light) + 0.35 * Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));
    const weight = (o.weight ?? 1) * (0.08 + (contrast / 90) ** 2) * (1 + b.chroma / 95);
    return { value: o.value, weight: weight * (avoid === o.value ? 0.1 : 1) };
  });
  return weighted(choices, id, key);
}
/** Kits covering this place and date, narrowest first. */
export function kitsFor(
  setting: WorldSetting | undefined,
  year: number,
  pool: readonly GarmentKit[] = garmentKits,
  community?: string,
) {
  return pool
    .filter((k) =>
      setting
        ? matchesCharacterScope(k.scope, setting, community)
        : // No setting to match against: only kits that ask nothing of place.
          year >= k.scope.years[0] &&
          year < k.scope.years[1] &&
          !k.scope.cultures &&
          !k.scope.bounds &&
          !k.scope.places &&
          !k.scope.communities,
    )
    .sort(
      (a, b) =>
        (b.priority ?? 0) - (a.priority ?? 0) ||
        rank(b) - rank(a) ||
        specificity(a) - specificity(b),
    );
}
const townWork = new Set(["town", "industrial", "modern"]);
function forWearer(kits: readonly GarmentKit[], wearer: Wearer) {
  const tier = wearer.livelihood && livelihoodById(wearer.livelihood)?.tier;
  return tier && townWork.has(tier) ? kits.filter((k) => !k.village) : kits;
}
/**
 * What this person's cloth is: the fibre, the colour on it, and how well it
 * was made. Quality is seeded and skewed by means — most cloth anywhere was
 * ordinary, fine work was expensive, and a poor wearer's is often worn out.
 */
export function clothFor(
  wearer: Wearer,
  place: { year: number; setting?: WorldSetting },
  pool: readonly GarmentKit[] = garmentKits,
  /** The colour the figure is already drawn in. Cloth and appearance are
   * resolved separately, and two independent dye rolls put a yellow tunic in
   * the item list on a man drawn in brown. */
  drawn?: string,
  /** Rolls the fibre afresh for another piece of the same outfit. */
  part?: string,
): Cloth {
  const kits = forWearer(kitsFor(place.setting, place.year, pool, wearer.community), wearer);
  return clothFromKits(wearer, kits, drawn, part);
}
function clothFromKits(wearer: Wearer, kits: readonly GarmentKit[], drawn?: string, part?: string): Cloth {
  const band = ageBandOf(wearer.age);
  const w = { ...wearer, sex: sexOf(wearer), means: meansOf(wearer) };
  const r = random(w.id, "cloth-quality");
  const quality =
    w.means === "wealthy" || w.means === "elite"
      ? r < 0.18
        ? 3
        : r < 0.5
          ? 2
          : r < 0.82
            ? 1
            : 0
      : w.means === "poor"
        ? r < 0.42
          ? -1
          : r < 0.94
            ? 0
            : 1
        : r < 0.12
          ? -1
          : r < 0.86
            ? 0
            : r < 0.98
              ? 1
              : 2;
  // Fine work went onto good cloth: nobody spends a season on undyed hemp.
  // So a garment that came out rare or unique draws its fibre and its colour
  // from what money could reach, whoever ended up wearing it.
  const buyer = { ...w, means: quality >= 2 && w.means !== "elite" ? ("wealthy" as const) : w.means };
  const dyeOptions = slotOptions<DyeId>(kits, "dye", (x) =>
    eligible(x, buyer, band),
  );
  const fibreOptions = slotOptions<Material>(kits, "material", (x) =>
    eligible(x, buyer, band),
  );
  // Work worth naming went onto cloth worth the work: a season's weaving does
  // not end up undyed, and a masterpiece is not jute.
  const fineDyes = dyeOptions.filter((o) => dyes[o.value].tier !== "common");
  const best = FINE_FIBRES.find((m) => fibreOptions.some((o) => o.value === m));
  const fineFibres = fibreOptions.filter((o) =>
    quality >= 3
      ? o.value === best
      : FINE_FIBRES.includes(o.value),
  );
  const material =
    weighted(
      quality >= 2 && fineFibres.length ? fineFibres : fibreOptions,
      w.id,
      part ? `material:${part}` : "material",
    ) ?? "wool";
  let dye =
    weighted(
      quality >= 2 && fineDyes.length ? fineDyes : dyeOptions,
      w.id,
      "dye",
    ) ?? "undyed";
  const shown = dyeAt(drawn);
  if (shown && material !== "hide" && material !== "fur")
    return { material, dye: shown, quality };
  // A skin takes the colour it had. Bark cloth was painted and dyed; hide and
  // fur were not.
  if (material === "hide" || material === "fur") {
    const plain: DyeId[] = ["undyed", "bark", "umber", "walnut", "ochre"];
    dye = plain[Math.floor(random(w.id, "hide-tone") * plain.length)];
  }
  return { material, dye, quality };
}
/** What the hat, the legs and the over-garment are made of. Not one bolt:
 * a cotton wrap goes over a bark-cloth sarong. Skins are left out, because a
 * worn item takes the drawn colour and a hide is never dyed. */
export function fibresFor(
  wearer: Wearer,
  place: { year: number; setting?: WorldSetting },
): Partial<Record<"head" | "legs" | "over", Material>> {
  return fibresFromKits(wearer, forWearer(kitsFor(place.setting, place.year, garmentKits, wearer.community), wearer));
}
function fibresFromKits(wearer: Wearer, kits: readonly GarmentKit[]) {
  const out: Partial<Record<"head" | "legs" | "over", Material>> = {};
  for (const part of ["head", "legs", "over"] as const) {
    const m = clothFromKits(wearer, kits, undefined, part).material;
    if (m !== "hide" && m !== "fur") out[part] = m;
  }
  return out;
}
/** What the wardrobe asks of the person under it: a shave, a beard, powder. */
export function groomed<A extends CharacterAppearance>(a: A): A {
  const { shave, hairdress, hairDye, makeup } = a.wearing;
  const beard = shave === "clean" ? "none" : shave === "full" && a.beard === "none" ? "short" : a.beard;
  const hairColor = hairdress === "powdered" || hairdress === "pouf" ? "#e6e2d8" : hairDye ?? (makeup === "ochre" ? "#8e3f24" : a.hairColor);
  const skin = makeup === "goth" ? mixHex(a.skin, "#f4efe8", 0.4) : makeup === "ganguro" ? mixHex(a.skin, "#7a4a2a", 0.45)
    : makeup === "whitened" ? mixHex(a.skin, "#f6f1e8", 0.62) : makeup === "rouge" ? mixHex(a.skin, "#f6f1e8", 0.3) : makeup === "ochre" ? mixHex(a.skin, "#9c4426", 0.5) : a.skin;
  // An afro needs hair that will stand up into one.
  const wearing = hairdress === "afro" && a.face?.hairTexture !== "curly" && a.face?.hairTexture !== "coiled" ? { ...a.wearing, hairdress: "none" as const } : a.wearing;
  return beard === a.beard && hairColor === a.hairColor && skin === a.skin && wearing === a.wearing ? a : { ...a, beard, hairColor, skin, wearing };
}
function mixHex(a: string, b: string, t: number) {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
}
/**
 * Dress one person. Resolution is per slot, not per kit: the narrowest kit
 * that has something to say about hats decides the hat, and a kit that says
 * nothing about shoes leaves them to whatever covers this place more broadly.
 * That way a city kit can be three lines long.
 */
export function wardrobeFor(
  wearer: Wearer,
  place: { year: number; setting?: WorldSetting },
  base: CharacterAppearance["wearing"],
  /** Overridable so a kit can be resolved against without registering it. */
  pool: readonly GarmentKit[] = garmentKits,
): CharacterAppearance["wearing"] {
  const kits = forWearer(kitsFor(place.setting, place.year, pool, wearer.community), wearer);
  return dressFromKits(wearer, place.year, base, kits);
}

/** Resolve the expensive place and date match once for every layer. A body
 * cut can constrain the fibre. Natural skins also constrain the drawn dye. */
export function outfitFor(wearer: Wearer, place: { year: number; setting?: WorldSetting }, base: CharacterAppearance["wearing"]) {
  const kits = forWearer(kitsFor(place.setting, place.year, garmentKits, wearer.community), wearer);
  const wearing = dressFromKits(wearer, place.year, base, kits);
  const dressed = { ...wearer, garment: wearing.garment };
  const cloth = clothFromKits(dressed, kits, wearing.color);
  wearing.material = cloth.material;
  wearing.quality = cloth.quality;
  if (cloth.material === "hide" || cloth.material === "fur") wearing.color = dyes[cloth.dye].hex;
  const w = { ...dressed, sex: sexOf(wearer), means: meansOf(wearer) };
  const ornaments = slotOptions<OrnamentMetal>(kits, "ornament", o => eligible(o, w, ageBandOf(w.age)));
  return { wearing, cloth, ornament: weighted(ornaments, w.id, "ornament"), fibres: () => fibresFromKits(dressed, kits) };
}

function dressFromKits(wearer: Wearer, year: number, base: CharacterAppearance["wearing"], kits: readonly GarmentKit[]): CharacterAppearance["wearing"] {
  const band = ageBandOf(wearer.age);
  const w = { ...wearer, sex: sexOf(wearer), means: meansOf(wearer) };
  const chosen: Partial<Record<WardrobeSlot, unknown>> = {};
  for (const slot of wardrobeSlots) {
    if (slot === "material" || slot === "ornament" || slot === "accessory") continue;
    const cut = (chosen.garment ?? base.garment) as typeof base.garment;
    const options = slotOptions<unknown>(kits, slot, (o) => eligible(o, w, band, cut));
    if (options.length) chosen[slot] = weighted(options, w.id, slot);
  }
  const garment =
    (chosen.garment as CharacterAppearance["wearing"]["garment"]) ??
    base.garment;
  const dye = chosen.dye as DyeId | undefined;
  const palette = slotOptions<DyeId>(kits, "dye", (o) => eligible(o, w, band, garment)).filter((o) => o.value !== dye);
  const leggings = skirted(
    garment,
    (chosen.leggings as CharacterAppearance["wearing"]["leggings"]) ?? "none",
    w.id,
  );
  // Trousers or a sarong under a wrap are their own cloth. A robe or dress
  // stays one colour to the hem, so what shows below it does too.
  const long = ["robe", "open-robe", "dress", "long-tunic", "gown"].includes(garment);
  const separateLower = (leggings !== "none" && !long) || ["tee", "shirt", "skirt", "coat", "none", "loincloth", "poncho"].includes(garment);
  const lower = separateLower ? accent(palette, w.id, "dye-lower", dye) ?? dye : dye;
  const trim = (chosen.trim as DyeId | undefined) ?? accent(palette, w.id, "dye-trim", dye, lower) ?? dye;
  const tailored = garment === "coat" || garment === "shirt";
  const headwear = (chosen.headwear as typeof base.headwear) ?? base.headwear;
  const straw = headwear === "conical" || (headwear === "brimmed" &&
    (year < 1500 || ["farmer", "herder", "fisher"].includes(w.livelihood ?? "")));
  const head = (random(w.id, "repeat-binding") < 0.38 ? trim : undefined) ?? accent(palette, w.id, "dye-head", dye) ?? lower;
  const outer = accent(palette, w.id, "dye-over", dye) ?? lower;
  // Sacrificing with the head covered was the toga itself drawn up.
  const headColor = headwear === "veil" && (chosen.drape === "toga" || chosen.drape === "praetexta") ? "#ebe3cc"
    : headwear === "fez" || headwear === "phrygian" ? dyes.madder.hex
    : headwear === "flat-cap" ? dyes[(["ash", "walnut", "soot"] as const)[Math.floor(random(w.id, "wardrobe-v3", "cap-color") * 3)]].hex
    // Men's felt came in a few sober shades: grey, brown, black, navy.
    : headwear === "fedora" ? dyes[(["ash", "walnut", "soot", "umber", "woad"] as const)[Math.floor(random(w.id, "wardrobe-v3", "cap-color") * 5)]].hex
    : headwear === "bowler" || headwear === "top-hat" || headwear === "tricorne" || headwear === "bicorne" || headwear === "capotain" || headwear === "shako" || headwear === "bearskin" || headwear === "eboshi" ? dyes.soot.hex
    : headwear === "wimple" || headwear === "bork" || headwear === "mobcap" ? "#ebe3cc"
    // White, or the red-and-white or black-and-white check as one flat tone.
    : headwear === "keffiyeh" ? (["#ebe3cc", "#ebe3cc", "#c9a59a", "#b9b6b2"] as const)[Math.floor(random(w.id, "wardrobe-v3", "cap-color") * 4)]
    : headwear === "fur-hat" ? (["#5b4331", "#3f3029", "#7a6248", "#8d8478"] as const)[Math.floor(random(w.id, "wardrobe-v3", "cap-color") * 4)]
    : chosen.mask === "beak" ? dyes.soot.hex
    : straw || headwear === "boater" || headwear === "pith-helmet" ? dyes.undyed.hex
    : head ? dyes[head].hex : base.lowerColor;
  const neck = chosen.neck as "none" | NonNullable<CharacterAppearance["wearing"]["neckStyle"]> | undefined;
  // A poncho already covers the shoulders; a cape over it hid all but a patch of it.
  const over = garment === "poncho" ? "none" : chosen.over as
    | "none"
    | "cloak"
    | "mantle"
    | "shoulder-cloth"
    | "kataginu"
    | "shroud"
    | undefined;
  return {
    ...base,
    // The kit's own dye beats the generic palette roll: that palette is what
    // put a saturated teal on a Neolithic villager.
    ...(dye ? { color: dyes[dye].hex } : {}),
    ...(lower ? { lowerColor: dyes[lower].hex } : {}),
    ...(trim ? { trim: dyes[trim].hex } : {}),
    ...(chosen.overColor ? { cloakColor: chosen.overColor as string } : outer ? { cloakColor: dyes[outer].hex } : {}),
    garment,
    cut: (chosen.cut as typeof base.cut) ?? (["coat", "dress", "gown"].includes(garment) ? "fitted" : "straight"),
    front: (chosen.front as typeof base.front) ?? (garment === "open-robe" || garment === "coat" ? "open" : "closed"),
    headColor,
    innerColor: tailored ? dyes.bleached.hex : dyes.undyed.hex,
    sleeves:
      ["wrap", "none", "poncho", "loincloth"].includes(garment) ? "none" :
      (chosen.sleeves as CharacterAppearance["wearing"]["sleeves"]) ??
      (garment === "robe"
          ? "loose"
          : ["coat", "open-robe", "suit", "dress", "gown"].includes(garment)
            ? "long"
            : random(w.id, "wardrobe-v3", "sleeves") < 0.34
              ? "long"
              : "short"),
    hem:
      garment === "wrap"
        ? "slanted"
        : year >= 1915 && (garment === "dress" || (garment === "skirt" && leggings !== "sarong"))
          ? "calf"
        : random(w.id, "wardrobe-v3", "hem") < 0.34
          ? "split"
          : "plain",
    // The wrap is drawn up over the head.
    headwear: over === "shroud" ? "veil" : headwear,
    // A flared skirt over a pair of trousers is nobody's dress, anywhere in
    // this atlas. The slots are resolved independently, so the pairing has to
    // be enforced here.
    leggings,
    footwear:
      (chosen.footwear as CharacterAppearance["wearing"]["footwear"]) ?? "none",
    belt: (chosen.belt as CharacterAppearance["wearing"]["belt"]) ?? base.belt,
    motif: chosen.motif as CharacterAppearance["wearing"]["motif"],
    eyewear:
      (chosen.eyewear as CharacterAppearance["wearing"]["eyewear"]) ?? "none",
    ...(neck && {
      necklace: neck !== "none",
      neckStyle: neck === "none" ? undefined : neck,
    }),
    cloak: over === "cloak",
    mantle: over === "mantle",
    shoulderCloth: over === "shoulder-cloth",
    kataginu: over === "kataginu" || undefined,
    shroud: over === "shroud" || undefined,
    // The wrap is drawn up over the head in one piece.
    ...(over === "shroud" ? { headColor: (chosen.overColor as string | undefined) ?? (lower ? dyes[lower].hex : base.lowerColor) } : {}),
    apron: chosen.apron as CharacterAppearance["wearing"]["apron"],
    bag: chosen.bag as CharacterAppearance["wearing"]["bag"],
    wrist: chosen.wrist as CharacterAppearance["wearing"]["wrist"],
    neckwear: chosen.neckwear as CharacterAppearance["wearing"]["neckwear"],
    trimPattern: chosen.trimPattern as CharacterAppearance["wearing"]["trimPattern"],
    // Nothing pins into a shaved head.
    hairOrnament: chosen.hairdress === "shaven" || chosen.hairdress === "sidelock" ? "none" : chosen.hairOrnament as CharacterAppearance["wearing"]["hairOrnament"],
    // A ribbon or feather needs a hat to sit on.
    hatTrim: ["none", "flat-cap", "ball-cap", "kerchief", "headscarf", "crown", "nemes", "mian", "kanmuri", "gat", "wimple", "bork", "dastar", "mobcap"].includes(headwear) ? undefined : (chosen.hatTrim as CharacterAppearance["wearing"]["hatTrim"]),
    waistcoat: chosen.waistcoat as CharacterAppearance["wearing"]["waistcoat"],
    shawl: chosen.shawl as CharacterAppearance["wearing"]["shawl"],
    drape: chosen.drape as CharacterAppearance["wearing"]["drape"],
    hairdress: chosen.hairdress as CharacterAppearance["wearing"]["hairdress"],
    shave: chosen.shave as CharacterAppearance["wearing"]["shave"],
    makeup: chosen.makeup as CharacterAppearance["wearing"]["makeup"],
    hairDye: chosen.hairDye as string | undefined,
    drapeColor: chosen.drapeDye as string | undefined,
    silhouette: chosen.silhouette as CharacterAppearance["wearing"]["silhouette"],
    mask: chosen.mask as CharacterAppearance["wearing"]["mask"],
    // A load rides on bare hair or a cloth, not on a crowned or brimmed hat.
    headLoad: ["none", "headscarf", "kerchief", "wrap", "turban", "veil"].includes(headwear) ? (chosen.headLoad as CharacterAppearance["wearing"]["headLoad"]) : undefined,
    handwork: chosen.handwork as CharacterAppearance["wearing"]["handwork"],
    // Worn up, a hood is headwear; it cannot also lie on the shoulders.
    hood: headwear === "hood" ? undefined : (chosen.hood as CharacterAppearance["wearing"]["hood"]),
    sidearm: chosen.sidearm as CharacterAppearance["wearing"]["sidearm"],
    armour: chosen.armour as CharacterAppearance["wearing"]["armour"],
    armourColor: chosen.armourColor as string | undefined,
    shield: chosen.shield as CharacterAppearance["wearing"]["shield"],
    shieldColor: chosen.shieldColor as string | undefined,
    shieldMark: chosen.shieldMark as CharacterAppearance["wearing"]["shieldMark"],
    backFlag: (chosen.backFlag as string | undefined) || undefined,
  };
}

export function accessoryFor(wearer: Wearer, place: { year: number; setting?: WorldSetting }, garment: CharacterAppearance["wearing"]["garment"]) {
  const w = { ...wearer, sex: sexOf(wearer), means: meansOf(wearer) }, band = ageBandOf(wearer.age);
  const options = slotOptions<Accessory>(forWearer(kitsFor(place.setting, place.year, undefined, wearer.community), wearer), "accessory",
    (o) => eligible(o, w, band, garment));
  const selected = weighted(options, w.id, "accessory");
  return selected === "none" ? undefined : selected;
}
