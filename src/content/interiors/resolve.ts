import { shiftHue, type Finish, type RoomParams, type Shape, type Trade } from "../../render/interiors/room";
import type { BackroomSite } from "./backrooms";
import type { InteriorProfile } from "./types";

export type RoomChoice = {
  childResident?: boolean;
  /** Living residents sleeping in this dwelling; drives multi-bedroom scaling. */
  residents?: number;
  /** Living children (<14) sleeping in this dwelling. */
  children?: number;
  /** Partnered couples sharing a double bed in this dwelling. */
  couples?: number;
  seed: number;
  /** Index into the profile's rooms, if it has several. */
  room?: number;
  status: Finish;
  /** Index into the profile's colorways; -1 picks one from the seed. */
  colorway: number;
  w: number;
  d: number;
  shape?: Shape;
  trade?: Trade;
  hour: number;
  /** The building as it stands outside: its storeys, and the ground it covers in tiles. */
  storeys?: number;
  plot?: number;
  /** The sprite outside: its width in tiles, the column of its door, and whether it is built round a court. */
  outside?: { w: number; door: number; court: boolean };
  /** Geographic/era context used for organic secret back-rooms and era-appropriate quirks. */
  site?: BackroomSite;
  /** Optional forced secret back-room id (e.g. from a prompt asking for a speakeasy or wunderkammer). */
  secretRoom?: string;
  /** Head of household's profession label (e.g. "Piano Player", "Pet Shop Owner", "Speakeasy Proprietor"). */
  ownerRole?: string;
};

/** A profile plus a household's choices become the generic room the renderers draw. */
export function resolveRoom(base: InteriorProfile, c: RoomChoice): RoomParams {
  const t = base.rooms?.[c.room ?? 0];
  const pr: InteriorProfile = t
    ? {
        ...base, ...t,
        styles: { ...base.styles, ...t.styles },
        kits: { ...base.kits, ...t.kits },
        looks: base.looks.map((l, i) => ({ ...l, ...t.looks?.[i] })) as InteriorProfile["looks"],
        colorways: t.colorways ?? base.colorways,
        shapes: t.shapes ?? base.shapes,
        furnish: t.furnish ?? base.furnish,
        trades: t.trades ?? base.trades,
        clutter: t.clutter ?? base.clutter,
      }
    : base;
  const look = pr.looks[c.status];
  const trade = c.trade && pr.trades.includes(c.trade) ? c.trade : pr.trades[0];
  const ways = pr.colorways;
  const way = ways[c.colorway >= 0 ? c.colorway % ways.length : c.seed % ways.length];
  // Humble rooms lose a little saturation and light; elite ones gain it in the accent.
  const dim = [-0.05, 0, 0.03][c.status];
  const tone = (hex: string) => shiftHue(hex, 0, dim);
  // A colourway's floor is for laid floors; beaten earth, sand and rushes stay earth-coloured.
  const natural = look.floor === "earth" || look.floor === "sand" || look.floor === "rushes";
  const floor = natural ? blend(way.floor, look.floor === "sand" ? "#c8ac80" : "#7e6446", 0.75) : way.floor;
  return {
    seed: c.seed,
    w: c.w,
    d: c.d,
    shape: c.shape ?? pr.shapes[0],
    finish: c.status,
    wall: tone(way.wall),
    trim: tone(way.trim),
    floor: tone(floor),
    wood: tone(way.wood),
    accent: c.status === 2 ? shiftHue(way.accent, 0, 0.02) : tone(way.accent),
    wallPattern: look.wall,
    floorPattern: look.floor,
    dado: look.dado,
    door: pr.door,
    windows: t?.windows ?? look.windows ?? (pr.windowStyle === "none" ? 0 : 1 + c.status),
    windowStyle: pr.windowStyle,
    fire: pr.fire,
    smokehole: pr.smokehole,
    seating: pr.seating,
    sleep: pr.sleep,
    pole: !!pr.pole,
    furnish: [...(look.furnish ?? []), ...pr.furnish],
    trade,
    // Only the room that names it: a taproom's program is not its kitchen's.
    program: t ? t.program : base.program,
    styles: pr.styles ?? {},
    era: c.site && { lon: c.site.lon, lat: c.site.lat, year: c.site.year },
    kit: pr.kits?.[trade],
    clutter: pr.clutter ?? [],
    hour: c.hour,
    wear: look.wear,
    soot: look.soot,
  };
}

function blend(a: string, b: string, t: number) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return "#" + ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0");
}
