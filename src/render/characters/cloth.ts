import type { CharacterAppearance } from "../../core/character";
import { dyes, layerDye, type Material } from "../../content/characters/wardrobe/cloth";
import { luma } from "./v2/pixels";

/** How each fibre takes dye, against cotton: wool and felt drink the light, hemp
 * and jute stay dull. Silk is barely above cotton: its glow is sheen
 * (`fabricLight`), and more chroma than this reads as an aniline dye. */
const fibre: Record<Material, number> = {
  hide: 0.78,
  fur: 0.82,
  barkcloth: 0.82,
  felt: 0.86,
  wool: 0.92,
  camelid: 0.96,
  agave: 0.82,
  linen: 0.94,
  hemp: 0.74,
  jute: 0.7,
  cotton: 1,
  ramie: 0.94,
  silk: 1.03,
  synthetic: 1.11,
};
const CLOTH_HATS = new Set(["headscarf", "veil", "hood", "turban", "wrap", "band", "kerchief"]);

/** How each fibre takes the light: silk and linen are crisp, wool and felt
 * drink it. How it takes dye is in `clothColours`. */
export const fabricLight: Record<Material, number> = {
  hide: 0.06,
  fur: 0.1,
  barkcloth: 0.1,
  felt: 0.04,
  wool: 0.08,
  camelid: 0.12,
  agave: 0.09,
  linen: 0.2,
  hemp: 0.1,
  jute: 0.08,
  cotton: 0.14,
  ramie: 0.2,
  silk: 0.28,
  synthetic: 0.24,
};

function saturate(hex: string, k: number) {
  const v = parseInt(hex.slice(1), 16),
    rgb = [v >> 16, (v >> 8) & 255, v & 255],
    l = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2];
  return `#${rgb.map((c) => Math.round(Math.max(0, Math.min(255, l + (c - l) * k))).toString(16).padStart(2, "0")).join("")}`;
}

export function jacketSleeves(w: CharacterAppearance["wearing"]) {
  return (w.waistcoat === "jacket" || w.waistcoat === "cardigan") && !w.shroud && w.garment !== "coat" && w.garment !== "poncho";
}

/** The colours a look is painted in, resolved once so the sprite and the
 * portrait of one person agree on the hat, the under-layer and the cloth. */
export function clothColours(w: CharacterAppearance["wearing"]) {
  const q = w.quality ?? 0;
  const n = [...(w.color + w.trim)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 3);
  const pick = (list: readonly string[], salt: number) => list[(n + salt) % list.length];
  // Metal helmets, powdered wigs, glass visors and straw cones keep their own colour.
  const hat = ["helmet", "nasal", "kettle", "galea", "morion"].includes(w.headwear) ? (w.armourColor ?? "#767d83")
    : w.headwear === "kabuto" ? (w.armourColor ?? "#7a2e24") : w.headwear === "jaguar" ? "#c8923a" : w.headwear === "eagle" ? "#6a4a30" : w.headwear === "official-cap" || w.headwear === "mian" || w.headwear === "kanmuri" || w.headwear === "gat" ? "#24222a" : w.headwear === "nemes" ? "#2f4a8a" : w.headwear === "wig" ? "#e4e0d8" : w.headwear === "visor" ? "#c8d8e0"
    : w.headwear === "conical" ? (w.headColor ?? "#c9a45c")
    : w.headColor ?? (CLOTH_HATS.has(w.headwear) ? w.trim : w.lowerColor);
  return {
    top: saturate(w.color, fibre[w.material ?? "cotton"] + (q >= 2 ? 0.03 : q < 0 ? -0.15 : 0)),
    lower: w.lowerColor,
    trim: w.trim,
    inner: w.innerColor ?? w.trim,
    hat,
    cloak: w.cloakColor,
    drape: w.drape === "toga" || w.drape === "praetexta" ? "#ebe3cc" : w.drapeColor ?? pick(["#6a2e4a", "#2e4a5e", "#8a3a28", "#4a5a34", "#d8c8a8", "#3a3040"], 6),
    vest: w.vestColor ?? dyes[layerDye(w)].hex,
    apron: pick(["#e8e1cf", "#d9cdb0", "#ece7da"], 0),
    shawl: pick(["#6a2e4a", "#2e4a5e", "#8a3a28", "#4a5a34", "#d8c8a8", "#3a3040"], 6),
    // A hat's trim: a dark ribbon band, a pale cockade, or a white, black or dyed feather.
    plume: w.hatTrim === "ribbon" ? (luma(hat) < 0.3 ? "#6a2a34" : "#2a2630") : w.hatTrim === "cockade" ? "#ece6d6"
      : pick(["#f2eee4", "#2a2630", "#b8342e", "#3a5aa0"], 3),
  };
}
