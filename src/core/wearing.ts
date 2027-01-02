import {
  wearSlots,
  type CharacterAppearance,
  type WearSlot,
} from "./character";
import type { ItemDef, ItemId } from "./types";
import {
  clothId,
  dyeAt,
  layerDye,
  dyes,
  parseCloth,
  type Cloth,
  type Material,
} from "../content/characters/wardrobe/cloth";

type Wearing = CharacterAppearance["wearing"];
export type Worn = Partial<Record<WearSlot, ItemId>>;

/** The look with nothing on but the base garment's colours. */
export function bareWearing(base: Wearing): Wearing {
  return {
    ...base,
    garment: "none",
    sleeves: "none",
    motif: undefined,
    cut: undefined,
    front: undefined,
    hem: undefined,
    headwear: "none",
    necklace: false,
    neckStyle: undefined,
    eyewear: "none",
    earrings: false,
    cloak: false,
    shroud: undefined,
    waistcoat: "none",
    vestColor: undefined,
    mask: undefined,
    neckwear: undefined,
    mantle: false,
    belt: "none",
    shoulderCloth: false,
    drape: undefined,
    leggings: "none",
    footwear: "none",
    material: undefined,
    quality: undefined,
  };
}

/** Base colours plus whatever the worn items add, slot by slot. */
export function composeWearing(
  base: Wearing,
  worn: Worn,
  item: (id: ItemId) => ItemDef | undefined,
): Wearing {
  let out = bareWearing(base);
  for (const slot of wearSlots) {
    const id = worn[slot];
    const def = id ? item(id) : undefined;
    if (def?.wear?.slot === slot) {
      out = { ...out, ...def.wear.look };
      if (slot === "body") {
        if (def.wear.look.garment === base.garment) {
          out.motif = def.wear.look.motif ?? base.motif;
          out.cut = def.wear.look.cut ?? base.cut;
          out.front = def.wear.look.front ?? base.front;
          out.hem = def.wear.look.hem ?? base.hem;
          if (base.cut || base.front) out.sleeves = base.sleeves ?? out.sleeves;
        }
      }
      const cloth = id ? parseCloth(id) : undefined;
      const color = cloth ? dyes[cloth.cloth.dye].hex : undefined;
      if (slot === "layer") out.vestColor = color ?? base.vestColor ?? dyes[layerDye({ ...base, waistcoat: out.waistcoat })].hex;
      if (color) {
        if (slot === "body") out.color = color;
        else if (slot === "head") out.headColor = color;
        else if (slot === "legs") out.lowerColor = color;
        else if (slot === "belt") out.trim = color;
        else if (slot === "over") out.cloakColor = color;
      }
    }
  }
  if (out.shroud) { out.headwear = "veil"; out.headColor = out.cloakColor; }
  // The body garment's cloth, carried out of the item id so the drawing and
  // the item's name describe the same thing.
  const body = worn.body ? parseCloth(worn.body) : undefined;
  if (body) return { ...out, material: body.cloth.material, quality: body.cloth.quality };
  // Ordinary undyed cotton has no suffix. Only restore the generated textile
  // when the matching garment is actually equipped.
  if (base.material === "cotton" && !base.quality && base.color === dyes.undyed.hex &&
      out.garment === base.garment && worn.body === `garment-${base.garment}`)
    return { ...out, material: base.material, quality: base.quality };
  return out;
}

/** Worn slots equivalent to an authored `wearing` record: saves made before
 * items were wearable, fresh characters, and the customizer. */
export function wornFromWearing(
  w: Wearing,
  cloth?: Cloth,
  fibres?: Partial<Record<WearSlot, Material>>,
  adornment?: CharacterAppearance["adornment"],
): Worn {
  // Cloth rides in the item id, so the inventory stays a plain count of ids
  // and nothing in the save format has to change to carry it.
  //
  // A person's clothes are not all cut from one bolt, and the drawn figure
  // already says so: the garment, the lower half and the trim each have their
  // own colour. Each worn item takes the dye of the part it covers, so the
  // item list and the figure agree.
  const of = (id: string, hex?: string, slot?: WearSlot) => {
    if (!cloth) return id;
    const dye = dyeAt(hex);
    const material = (slot && fibres?.[slot]) || cloth.material;
    return clothId(id, { ...cloth, material, ...(dye && { dye }) });
  };
  const worn: Worn = {};
  if (w.garment !== "none") worn.body = of(`garment-${w.garment}`, w.color);
  if (!w.shroud && w.headwear !== "none") worn.head = of(`headwear-${w.headwear}`, w.headColor ?? w.lowerColor, "head");
  if (w.waistcoat && w.waistcoat !== "none") worn.layer = of(`layer-${w.waistcoat}`, w.vestColor ?? dyes[layerDye(w)].hex, "layer");
  if (w.shroud) worn.over = dyeAt(w.cloakColor) ? of("street-wrap", w.cloakColor, "over") : "street-wrap";
  else if (w.cloak) worn.over = of("cloak", w.cloakColor, "over");
  else if (w.mantle) worn.over = of("mantle", w.cloakColor, "over");
  else if (w.drape && w.drape !== "none") worn.over = `drape-${w.drape}`;
  else if (w.shoulderCloth) worn.over = of("shoulder-cloth", w.cloakColor, "over");
  if (w.belt && w.belt !== "none") worn.belt = of(`belt-${w.belt}`, w.trim);
  if (w.necklace) worn.neck = !w.neckStyle || w.neckStyle === "beads" ? "necklace" : w.neckStyle === "chain" ? "chain" : `neck-${w.neckStyle}`;
  if (w.eyewear && w.eyewear !== "none") worn.eyes = w.eyewear;
  if (w.mask && w.mask !== "none") worn.face = `mask-${w.mask}`;
  if (w.neckwear && w.neckwear !== "none") worn.neckwear = `neckwear-${w.neckwear}`;
  if (adornment?.ears && adornment.ears !== "none") worn.ears = `ear-${adornment.ears}`;
  else if (w.earrings) worn.ears = "earrings";
  if (adornment?.nose && adornment.nose !== "none") worn.nose = `nose-${adornment.nose}`;
  if (adornment?.lip && adornment.lip !== "none") worn.lip = `lip-${adornment.lip}`;
  if (w.leggings && w.leggings !== "none") worn.legs = of(`leggings-${w.leggings}`, w.lowerColor, "legs");
  if (w.footwear && w.footwear !== "none")
    worn.feet = of(`footwear-${w.footwear}`, w.lowerColor);
  return worn;
}
