/** What a player smells or hears on coming near a room's things. Each line
 * is about one prop of the catalogue, alight or not as it stands. */
export type SenseContext = {
  prop: string;
  lit: boolean;
  /** The room's style for that kind of piece: `stand` for an incense stand, a shop's stock. */
  style?: string;
  profile?: string;
  tradition?: string;
  year: number;
  hour: number;
};

const meal = (h: number) => (h >= 6 && h < 8) || (h >= 11 && h < 13) || (h >= 17 && h < 20);

/** Brazier styles that burn incense rather than heat a room. */
export const INCENSE = ["stand", "censer", "effigy"];

function incense(c: SenseContext) {
  if (c.profile === "mesopotamian-temple") return "Smoke from the incense stands smells of cedar and juniper.";
  if (c.style === "effigy") return "Copal smoke rises thick and resinous from the censers.";
  const t = c.tradition ?? "";
  if (/hindu/i.test(t)) return "Sandalwood and camphor smoke hang in the air.";
  if (/buddh/i.test(t)) return "Sandalwood incense drifts from the altar.";
  if (/christian|orthodox/i.test(t)) return "The air smells of frankincense.";
  return "Sweet incense smoke hangs in the air.";
}

const LINES: Record<string, (c: SenseContext) => string | undefined> = {
  "room-brazier": (c) => !c.lit ? undefined : INCENSE.includes(c.style ?? "") ? incense(c) : "The brazier gives off a dry heat and a faint smell of charcoal.",
  "room-hearth": (c) => !c.lit ? undefined : meal(c.hour) ? "Woodsmoke, and something cooking over the fire." : "The room smells of woodsmoke.",
  "room-firepit": (c) => !c.lit ? undefined : meal(c.hour) ? "Smoke from the fire pit carries the smell of something cooking." : "Smoke from the fire pit hangs under the roof.",
  "room-irori": (c) => c.lit ? "Smoke from the sunken hearth drifts up into the rafters." : undefined,
  "room-stove": (c) => c.lit ? "The stove ticks as it heats." : undefined,
  "room-range": (c) => c.lit && meal(c.hour) ? "Something is cooking on the range." : undefined,
  "room-tapers": (c) => c.lit ? "The candles give off a warm smell of wax." : undefined,
  "room-offering": (c) =>
    c.style === "fruit" ? "The offering table smells of ripe fruit." :
    c.style === "flowers" ? "Marigolds and jasmine on the offering tray scent the air." :
    c.style === "libation" ? "The altar smells of spilt wine." :
    c.style === "chicha" ?"The offering jar smells of sour maize beer." :
    c.style === "kola" || c.style === "maize" || c.style === "spondylus" ? undefined :
    "The god's table smells of fresh bread and beer.",
  "room-well": () => "Cool, damp air rises from the well.",
  "room-fountain": () => "Water splashes in the fountain.",
  "room-clock": () => "A clock ticks on the wall.",
  "room-casks": () => "The casks smell of spilled drink and damp wood.",
  "room-vat": () => "The dye vat gives off a sharp, sour smell.",
  "room-hides": () => "The hides give off a strong smell of tanning.",
  "room-stall": () => "The air is thick with the smell of animals, dung and hay.",
  "room-manger": () => "The air is thick with the smell of animals, dung and hay.",
  "room-nestbox": () => "The henhouse smells of straw and droppings.",
  "room-roost": () => "The henhouse smells of straw and droppings.",
  "room-quern": () => "Flour dust has settled around the quern.",
  "room-claybin": () => "The clay bin smells of wet earth.",
  "room-stock": (c) =>
    c.style === "bread" ? "The shop smells of warm bread." :
    c.style === "fish" ? "A strong smell of fish fills the shop." :
    c.style === "meat" ? "The shop smells of raw meat and sawdust." :
    c.style === "tobacco" ? "The shop smells of pipe tobacco." :
    c.style === "apothecary" ? "The shop smells of dried herbs and vinegar." :
    c.style === "tea" ? "The shop smells of dry tea leaves." :
    c.style === "leather" ? "The shop smells of new leather." :
    c.style === "candles" ? "The shop smells of tallow and wax." : undefined,
};

/** The line for a prop, if it has one as it stands now. */
export const senseLine = (c: SenseContext) => LINES[c.prop]?.(c);
export const sensed = (prop: string) => prop in LINES;
/** How near the player must come, in tiles. Smoke and incense carry further. */
export const senseRange = (prop: string) => (prop === "room-brazier" || prop === "room-hearth" || prop === "room-firepit" || prop === "room-stall" ? 4 : 2);
