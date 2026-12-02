import type { WorldSetting } from "../geography/types";

/** What can happen in a house that serves the public. Each is played out by
 * what the keeper does (`src/core/hosting.ts`), never by a question. */
export type HouseEventId = "hawker" | "official" | "quarrel" | "dice" | "rat";

/** A trade whose day is whoever comes in and what they ask for. A recipe
 * names one in `hosts`. The keeper owns the house where it is their own
 * home, and then has its prices, stock, till and standing to mind; in
 * someone else's they have a wage and what callers leave them. */
export type HouseKind = {
  /** Travellers ask for a place to sleep. */
  lodges?: true;
  events: readonly HouseEventId[];
  /** What the work station says at the end of the day. */
  close: string;
};
export const houseKinds = {
  taproom: { lodges: true, events: ["hawker", "official", "quarrel", "dice", "rat"], close: "Count the till and close up" },
  service: { events: ["quarrel", "dice"], close: "Finish your shift" },
} as const satisfies Record<string, HouseKind>;
export type HouseKindId = keyof typeof houseKinds;

/** Who came round to check a house's measures and prices: the title, and a
 * gloss where the word needs one. Reconstructed from the assize of ale, the
 * hisba and the market offices of Chinese and Japanese towns. */
export function inspectorFor({ lon, lat, year }: Pick<WorldSetting, "lon" | "lat" | "year">): { title: string; gloss?: string } {
  if (lon > -11 && lon < 2 && lat > 49.5 && lat < 59 && year >= 1200 && year < 1800) return { title: "Ale-conner", gloss: "the town's sworn taster of ale" };
  if (lon >= -18 && lon < 75 && lat >= 12 && lat <= 45 && year >= 750 && year < 1900 && !(lat > 36 && lon < 20)) return { title: "Muhtasib", gloss: "the market inspector" };
  if (year >= 1850) return { title: "Licensing inspector" };
  return { title: "Market warden" };
}

/** What a seller brings to a keeper's door, and who they are. `potfuls` go
 * into the larder; the rest is carried. */
export const hawkers = [
  { item: "fish", label: "Fish seller", fine: true },
  { item: "meat", label: "Butcher's boy", fine: true },
  { item: "eggs", label: "Egg seller" },
  { item: "grain", label: "Miller's carter" },
  { item: "herbs", label: "Herb gatherer", carried: true },
  { item: "salt", label: "Salt pedlar", carried: true },
] as const;
