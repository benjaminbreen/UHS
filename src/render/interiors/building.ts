import { setOutRows } from "../../world/room-rows";
import { buildOverlookBuilding } from "../../content/interiors/overlook";
import { pickBackroom, pickHouseholdQuirk, varyRoomPalette, type HouseholdQuirk, type SecretBackroom } from "../../content/interiors/backrooms";
import { resolveRoom, type RoomChoice } from "../../content/interiors/resolve";
import type { InteriorProfile, RoomRole, RoomTemplate } from "../../content/interiors/types";
import { planRoom, roomMask, type Fire, type Kind, type Prop, type RoomParams, type Shape } from "./room";

/** Rooms laid out on one grid: which room each cell belongs to, and each
 * room's own look. Cells of a doorway between rooms are floor too. */
export type RoomPlan = {
  w: number;
  d: number;
  /** 0 outside, 1 floor, 2 open court: the mask the renderers draw. */
  mask: ReturnType<typeof roomMask>;
  /** The room each cell belongs to, -1 outside. */
  cells: Int16Array;
  rooms: RoomParams[];
  /** The cell the building is entered by, on its bottom edge. */
  entrance: [number, number];
  doorways: Doorway[];
};
export type PlacedRoom = { label: string; role: RoomRole; x: number; y: number; w: number; d: number; private: boolean };
/** `stairs` counts the rows of a flight from its head; `side` is a neck between neighbours, not a way through a back wall. */
export type Doorway = { cells: [number, number][]; from: number; to: number; private: boolean; stairs?: number; side?: boolean; secret?: boolean };
export type Building = { plan: RoomPlan; props: Prop[]; rooms: PlacedRoom[]; doorways: Doorway[]; backroom?: SecretBackroom };

/** A wall seen face-on is three tiles tall and capped: that many rows lie
 * between a room and the one behind it. Rooms round a court share a side
 * wall a column thick; other neighbours stand `GAP` columns apart, joined by
 * a short neck, and a floor stands `RISE` rows clear of the one below it. */
const BEHIND = 4;
const BESIDE = 1;
const GAP = 3;
const RISE = 7;
const BACK: RoomRole[] = ["sleep", "store", "sanctum"];

/** Which of a profile's rooms a household has: the humble make do with the
 * first living room and somewhere to sleep, the comfortable add the rest. */
function roomsFor(profile: InteriorProfile, status: RoomChoice["status"], storeys = 1) {
  const all = (profile.rooms ?? []).map((t, i) => ({ t, i, role: t.role ?? (i === 0 ? "entry" : "hall") })).filter((r) => r.role !== "lobby");
  if (all.length < 2 || profile.uses) return all;
  // Nobody sleeps in the court.
  const sleeps = (r: (typeof all)[number]) => (r.t.sleep ?? profile.sleep) !== "none" && r.t.shapes?.[0] !== "courtyard";
  const keep = [all[0]];
  const bed = all.find((r) => r !== all[0] && sleeps(r));
  if (!sleeps(all[0]) && bed) keep.push(bed);
  const rest = all.filter((r) => !keep.includes(r));
  keep.push(...rest.slice(0, [1, 2, rest.length][status]));
  // A house with an upper floor has its chamber up there, whatever its means.
  if (storeys > 1) keep.push(...all.filter((r) => r.role === "sleep" && !keep.includes(r)));
  return all.filter((r) => keep.includes(r));
}

function applyQuirk(params: RoomParams, quirk: HouseholdQuirk | undefined, withFixture: boolean) {
  if (!quirk) return;
  if (quirk.clutter.length) params.clutter = [...new Set([...params.clutter, ...quirk.clutter])];
  if (quirk.furnish?.length && !params.program) params.furnish = [...new Set([...params.furnish, ...quirk.furnish])];
  if (quirk.wearScale !== undefined) params.wear = Math.min(1, Math.max(0, params.wear * quirk.wearScale));
  if (withFixture && quirk.fixtures?.length) params.quirkFixtures = quirk.fixtures;
}

/** A profile used in a later year than it describes gets that year's light and
 * appliances, so a courtyard house or a tower flat in 2010 has them too. */
function ofItsTime(profile: InteriorProfile, site: RoomChoice["site"]): InteriorProfile {
  const year = site?.year ?? 0;
  if (year < 1950 || site?.camp) return profile;
  const town = site?.settlement === "city" || site?.settlement === "town" || site?.settlement === "port";
  const wired = town && year >= 1975;
  const swap = (k: Kind): Kind =>
    k === "icebox" ? "fridge" : k === "range" && year >= 1960 && !profile.observance ? "cooker" : k === "radio" && year >= 1965 ? "tv"
    : wired && k === "lantern" ? "lamp" : wired && k === "quern" ? "cooker" : k;
  // A town kitchen on the mains: a sink where the water jars stood, a fridge for the sacks.
  const fitted = (k: Kind): Kind => (wired && k === "jars" ? "sink" : wired && k === "sacks" ? "fridge" : swap(k));
  const list = (ks?: Kind[], cook = false) => {
    if (!ks) return ks;
    const mapped = ks.map(cook ? fitted : swap);
    if (!cook) return mapped;
    const appliance = (k: Kind) => k === "cooker" || k === "fridge" || k === "sink";
    return [...mapped.filter(appliance), ...mapped.filter((k) => !appliance(k))];
  };
  const kits = (ks?: InteriorProfile["kits"]) => ks && (Object.fromEntries(Object.entries(ks).map(([t, v]) => [t, v.map(swap)])) as InteriorProfile["kits"]);
  const unlit = <F extends Fire | undefined>(f: F) => (wired && (f === "brazier" || f === "firepit") ? ("none" as const) : f);
  const rooms = profile.rooms?.map((r) => ({ ...r, furnish: list(r.furnish, r.role === "kitchen"), kits: kits(r.kits), fire: unlit(r.fire) }));
  // A town household that had neither by its profile has a set and a fridge by now.
  const dwelling = !profile.uses && !profile.institution && !profile.program && !rooms?.some((r) => r.program) && profile.trades.includes("household");
  const has = (k: Kind) => [list(profile.furnish), ...(rooms ?? []).flatMap((r) => [r.furnish, ...Object.values(r.kits ?? {})])].some((l) => l?.includes(k));
  const more: Kind[] = dwelling && town && year >= 1985 ? (["tv", "fridge"] as Kind[]).filter((k) => !has(k)) : [];
  // In a room, not out in the court.
  const at = rooms?.findIndex((r) => r.shapes?.[0] !== "courtyard" && r.role !== "lobby") ?? -1;
  if (more.length && at >= 0 && rooms![at].furnish) rooms![at] = { ...rooms![at], furnish: [...more, ...rooms![at].furnish!] };
  return {
    ...profile,
    furnish: [...list(profile.furnish)!, ...more],
    kits: kits(profile.kits),
    rooms,
    fire: unlit(profile.fire),
    looks: profile.looks?.map((l) => ({ ...l, furnish: list(l.furnish) })) as InteriorProfile["looks"],
    styles: {
      lamp: year >= 1975 ? "modern" : "electric",
      desk: year >= 1995 ? "computer" : "lamp",
      tv: year >= 2005 ? "flat" : year >= 1978 ? "crt" : "console",
      fridge: year >= 1975 ? "tall" : "round",
      cooker: year >= 1985 ? "hob" : "enamel",
      ...profile.styles,
    },
  };
}

/** The rooms of a household laid out on one grid, entered from below: round
 * a court where the house opens on one, else in rows. Planned once at the
 * rooms' own sizes, then again scaled to the building outside. */
export function planBuilding(given: InteriorProfile, c: RoomChoice): Building {
  if (given.institutionPlan === "overlook") return buildOverlookBuilding(given, c);
  const profile = ofItsTime(given, c.site);
  const first = laidOut(profile, c, 1);
  if (!c.outside) return first;
  // Roomier than the small sprite outside, but growing and shrinking with it: a front 6 tiles wide
  // holds about 100 tiles of floor on each storey, 12 wide about 290. Sprites draw depth too
  // unevenly to count it.
  const floors = 1 + Math.max(0, ...first.plan.rooms.map((r) => r.storey ?? 0));
  const floor = first.rooms.reduce((a, r) => a + r.w * r.d, 0);
  // A public room or shop never shrinks below what its trade needs.
  const s = Math.min(1.6, Math.max(profile.uses ? 1 : 0.85, Math.sqrt((0.6 * (4 + 1.5 * c.outside.w) ** 2 * floors) / floor)));
  return Math.abs(s - 1) < 0.1 ? first : laidOut(profile, c, s);
}

function laidOut(profile: InteriorProfile, c: RoomChoice, s: number): Building {
  const backroom = pickBackroom(profile, c.site, c.seed, c.status, c.secretRoom, c.ownerRole);
  const found = pickHouseholdQuirk(profile, c.site?.year ?? 1700, c.seed, c.status, c.ownerRole);
  const quirk = found && profile.styles?.lamp ? { ...found, clutter: found.clutter.filter((k) => k !== "candles") } : found;
  const chosen: { t: RoomTemplate; i: number; role: RoomRole }[] = roomsFor(profile, c.status, c.storeys);
  // A building with a court outside is entered through it, whether or not its household's rooms name one.
  if (c.outside?.court && ![profile.shapes, ...(profile.rooms ?? []).map((t) => t.shapes)].some((sh) => sh?.[0] === "courtyard")) {
    if (!chosen.length) chosen.push({ t: { id: profile.id, label: profile.label, role: profile.observance ? "sanctum" : "hall", size: profile.size, shapes: profile.shapes, program: profile.program }, i: -1, role: profile.observance ? "sanctum" : "hall" });
    else if (chosen[0].role === "entry") chosen[0].role = "hall";
    chosen.unshift({ t: COURT, i: -1, role: "entry" });
  }
  if (chosen.length < 2) return single(profile, { ...c, w: Math.max(6, Math.round(c.w * s)), d: Math.max(5, Math.round(c.d * s)) }, chosen[0]?.i, quirk, backroom);
  // A public room or a shop is sized for its trade, not its keeper's means.
  const k = s * (profile.uses ? 1 : [1.05, 1.15, 1.25][c.status]);
  const boxes: Box[] = chosen.map(({ t, i, role }) => {
    // Subtle seeded width/depth drift on residential rooms so neighbouring homes feel individually proportioned.
    const drift = !profile.uses && !t.program && t.shapes?.[0] !== "courtyard";
    const dw = drift ? (t.size[0] >= 8 ? ((c.seed >>> (i * 3)) % 3) - 1 : (c.seed >>> (i * 3)) % 2) : 0;
    const dd = drift ? (t.size[1] >= 7 ? ((c.seed >>> (i * 3 + 2)) % 3) - 1 : (c.seed >>> (i * 3 + 2)) % 2) : 0;
    return {
      i,
      ...(i < 0 ? { t } : {}),
      role,
      label: t.label,
      shape: t.shapes?.[0] ?? "rect",
      w: Math.max(6, Math.round(t.size[0] * (t.program ? s : k)) + dw),
      d: Math.max(5, Math.round(t.size[1] * (t.program ? s : k)) + dd),
      x: 0,
      y: 0,
    };
  });
  const court = boxes[0].shape === "courtyard" && boxes[0].w >= 9 && boxes[0].d >= 8 ? boxes[0] : undefined;
  const axial = profile.observance && boxes.length === 2 && boxes[1].role === "sanctum";
  // A building of two storeys or more sleeps upstairs: as many chambers as its size outside allows, three floors drawn at most.
  const floors = court || axial || profile.observance || profile.institutionPlan === "corridor" || profile.institutionPlan === "court" ? 1 : Math.min(3, c.storeys ?? 1);
  const residential = !profile.uses && !profile.institution && !profile.observance && !profile.program && !boxes.some((b) => profile.rooms?.[b.i]?.program);
  const residents = c.residents ?? 0;
  const children = c.children ?? (c.childResident ? 1 : 0);
  const couples = c.couples ?? (residents >= 2 && residents - children >= 2 ? 1 : 0);
  const singleAdults = Math.max(0, residents - children - couples * 2);
  type ExtraBed = { label: string; kind: "kids" | "guest" | "shared"; beds: number };
  const extraBeds: ExtraBed[] = [];
  if (residential && boxes.some((b) => b.role === "sleep")) {
    if (singleAdults > 0 && (couples > 0 || children > 0 || singleAdults >= 2)) {
      extraBeds.push({ label: "Second bedroom", kind: "guest", beds: Math.min(2, singleAdults) });
    }
    if (children > 0 && (residents === 0 ? false : residents >= 3)) {
      extraBeds.push({ label: "Children's bedroom", kind: "kids", beds: Math.max(1, Math.min(3, children)) });
    } else if (residents >= 3 && extraBeds.length === 0) {
      extraBeds.push({ label: "Second bedroom", kind: "shared", beds: Math.max(1, Math.min(2, residents - 2)) });
    }
  }
  const up = floors > 1 ? boxes.filter((b) => b.role === "sleep") : [];
  // How many chambers each upper floor has. A household: two, three in a large house, and a garret on a third floor. An inn fills each floor.
  const each = Math.min(4, Math.max(2, Math.round((c.plot ?? 40) / 20)));
  const minHomeUp = Math.min(3, Math.max((c.plot ?? 0) >= 90 ? 3 : 2, 1 + extraBeds.length));
  const levels = !up.length ? [] : profile.uses ? Array<number>(floors - 1).fill(each) : [minHomeUp, ...(floors > 2 ? [1] : [])];
  if (up.length) {
    const want = levels.reduce((a, n) => a + n, 0);
    for (let n = up.length; n < want; n++) up.push({ ...up[n % up.length], label: up[0].label.replace(/ ?\d+$/, "") + " " + (n + 1) });
    up.length = want;
    for (const [n, b] of up.entries()) {
      b.w = Math.min(Math.max(b.w, 8), Math.round(9 * Math.max(1, s)));
      b.d = Math.min(Math.max(b.d, 7), Math.round(7 * Math.max(1, s)));
      // The household's own bed, then a room for the children / second adult, then the garret under the roof.
      if (!profile.uses) {
        const spec = n > 0 ? extraBeds[n - 1] : undefined;
        if (spec) {
          b.kind = spec.kind;
          b.beds = spec.beds;
          b.label = spec.label;
          if (spec.beds >= 3) b.w = Math.max(b.w, 9);
        } else {
          b.kind = n === 0 ? undefined : floors > 2 && n === want - 1 ? "garret" : "shared";
          if (b.kind) b.label = b.kind === "garret" ? "Garret" : "Second chamber";
        }
      }
    }
  } else if (extraBeds.length) {
    const baseSleep = boxes.find((b) => b.role === "sleep");
    if (baseSleep) {
      for (const spec of extraBeds) {
        boxes.push({
          ...baseSleep,
          label: spec.label,
          kind: spec.kind,
          beds: spec.beds,
          w: Math.max(spec.beds >= 3 ? 9 : spec.beds >= 2 ? 8 : 7, Math.min(baseSleep.w, 9)),
          d: Math.max(7, Math.min(baseSleep.d, 7)),
        });
      }
    }
  }
  const ground = boxes.filter((b) => !up.includes(b));
  // A front of seven tiles or less has no width for two rooms abreast: they go one behind another.
  const narrow = !!c.outside && c.outside.w <= 7 && !profile.institutionPlan && !court && !axial;
  // A passage is for a house of some size and means: four rooms or more in its profile, and not the poorest.
  const hallway = !narrow && !profile.institutionPlan && !court && !axial && ground.length >= 3 && (profile.rooms?.length ?? 0) >= 4 && c.status > 0 && profile.seating === "chair" && !ground.some((b) => (b.t ?? profile.rooms?.[b.i])?.program) && c.seed % 3 !== 0;
  const laid: { doorways: Link[]; entry: Box; more?: Box[] } = axial ? (() => {
    const [front, rear] = boxes;
    front.x = Math.max(0, (rear.w-front.w) >> 1);
    rear.x = Math.max(0, (front.w-rear.w) >> 1);
    front.y = rear.d + BEHIND;
    return {entry:front,doorways:[through(front,rear)]};
  })() : ground.length === 1 ? { entry: ground[0], doorways: [] }
    : profile.institutionPlan === "corridor" ? corridorPlan(ground, c.seed) : profile.institutionPlan ? institutionRanges(ground, c.seed, profile.institutionPlan === "court")
    : court ? aroundCourt(ground, court, !!profile.observance) : hallway ? alongPassage(ground, c.seed) : narrow ? deep(ground) : inRows(ground, up.length > 0, c.seed);
  const { doorways, entry } = laid;
  boxes.length = 0;
  boxes.push(...ground, ...(laid.more ?? []));
  if (up.length) {
    const above = upstairs(boxes, up, levels, c.seed, narrow);
    doorways.push(...above.doorways);
    boxes.push(...above.boxes);
  }
  let secretBox: Box | undefined;
  let placedBackroom = backroom;
  if (backroom) {
    const [sw, sd] = backroom.template.size;
    const clearOf = (rx: number, ry: number, rw: number, rd: number) =>
      !boxes.some((o) => rx < o.x + o.w + 1 && rx + rw + 1 > o.x && ry < o.y + o.d + 1 && ry + rd + 1 > o.y);
    const tryAnchor = (list: Box[]): { anchor: Box; x: number; y: number; side: boolean } | undefined => {
      for (const b of list) {
        const nx = b.x + Math.floor((b.w - sw) / 2), ny = b.y - BEHIND - sd;
        if (clearOf(nx, ny, sw, sd)) return { anchor: b, x: nx, y: ny, side: false };
      }
      for (const b of list) {
        if (b.d < 5) continue;
        const ex = b.x + b.w + GAP, ey = b.y + Math.floor((b.d - sd) / 2);
        if (clearOf(ex, ey, sw, sd)) return { anchor: b, x: ex, y: ey, side: true };
      }
      return undefined;
    };
    const nonSleep = boxes.filter((b) => b.shape === "rect" && b.role !== "sleep").sort((a, b) => a.y - b.y || b.w - a.w);
    const wideSleep = boxes.filter((b) => b.shape === "rect" && b.role === "sleep" && b.w >= 7).sort((a, b) => a.y - b.y || b.w - a.w);
    const hit = tryAnchor(nonSleep) ?? tryAnchor(wideSleep);
    if (hit) {
      secretBox = {
        i: -1,
        t: backroom.template,
        role: backroom.template.role ?? "hall",
        label: backroom.label,
        shape: "rect",
        w: sw,
        d: sd,
        x: hit.x,
        y: hit.y,
        secret: backroom,
      };
      const link = hit.side ? beside(hit.anchor, secretBox) : through(hit.anchor, secretBox);
      link.secret = true;
      doorways.push(link);
      boxes.push(secretBox);
    } else {
      placedBackroom = undefined;
    }
  }
  const left = Math.min(...boxes.map((b) => b.x)), high = Math.min(...boxes.map((b) => b.y));
  for (const b of boxes) (b.x -= left), (b.y -= high);
  for (const dw of doorways) for (const cell of dw.cells) (cell[0] -= left), (cell[1] -= high);
  const w = Math.max(...boxes.map((b) => b.x + b.w)), d = Math.max(...boxes.map((b) => b.y + b.d));
  // Turned round where that puts the street door on the side it has outside.
  const door = c.outside && (c.outside.door + 0.5) / c.outside.w, mid = (entry.x + entry.w / 2) / w;
  if (door !== undefined && Math.abs(1 - mid - door) + 0.15 < Math.abs(mid - door)) {
    for (const b of boxes) b.x = w - b.x - b.w;
    for (const dw of doorways) for (const cell of dw.cells) cell[0] = w - 1 - cell[0];
  }
  const entrance = entry.x + Math.floor(entry.w / 2);
  // The household's trade is worked in one room, not at a bench in each: its workroom, else the front room.
  const works = boxes.find((b) => b.role === "work") ?? boxes.find((b) => b.role === "entry" && !b.t) ?? boxes[0];
  // Each room planned in its own coordinates, kept clear where a doorway meets it.
  const props: Prop[] = [];
  const mask = new Uint8Array(w * d), cells = new Int16Array(w * d).fill(-1);
  const rooms: RoomParams[] = [];
  const bedrooms = c.childResident || children > 0 ? boxes.filter(b => !b.secret && b !== court && ((b.t ?? profile.rooms?.[b.i])?.sleep ?? profile.sleep) !== "none") : [];
  const childRoom = bedrooms.find(b => b.kind === "kids") ?? bedrooms.find(b => b.kind === "shared") ?? bedrooms.find(b => b.role === "sleep") ?? bedrooms.find(b => b.role === "hall") ?? bedrooms[0];
  const quirkRoom = (quirk?.id === "pet-shop" || quirk?.id === "music-shop")
    ? boxes[0]
    : (boxes.find((b) => !b.secret && (b.t ?? profile.rooms?.[b.i])?.program !== "shop" && (b.role === "hall" || b.role === "entry")) ?? boxes[0]);
  for (const [ri, b] of boxes.entries()) {
    const openings: [number, number][] = [], ports: [number, number][] = [];
    for (const dw of doorways) {
      if (dw.a !== b && dw.b !== b) continue;
      for (const [cx, cy] of dw.cells)
        for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const lx = cx + ox - b.x, ly = cy + oy - b.y;
          if (lx < 0 || ly < 0 || lx >= b.w || ly >= b.d) continue;
          openings.push([lx, ly]);
          if (ox || oy) ports.push([lx, ly]);
        }
    }
    // A courtyard needs room to open: small ones are roofed over.
    const shape = b.shape === "courtyard" && (b.w < 9 || b.d < 8) ? "rect" : b.shape;
    // Each room planned from its own seed, so two chambers of one template are not furnished alike; the house keeps one colourway.
    let params = resolveRoom(b.t ? { ...profile, rooms: [b.t] } : profile, { ...c, trade: b === works ? c.trade : undefined, seed: c.seed + ri * 101, colorway: b.secret ? 0 : c.colorway >= 0 ? c.colorway : c.seed % 9973, room: b.t ? 0 : b.i, w: b.w, d: b.d, shape });
    if (b.storey) params.storey = b.storey;
    if (b.kind === "shared") (params.beds = b.beds ?? 2), (params.styles = { ...params.styles, bed: "single" });
    if (b.kind === "kids") {
      params.beds = b.beds ?? 2;
      params.styles = { ...params.styles, bed: "single" };
      const kidsFurnish: Kind[] = ["rug", "frame", "lamp", "shelf", "chest"];
      params.furnish = [...new Set([...kidsFurnish, ...params.furnish.filter((k) => k !== "clock")])];
      params.clutter = [...new Set(["toy", "book", "cloth", "shoes", ...params.clutter])];
    }
    if (b.kind === "guest") {
      params.beds = b.beds ?? 1;
      params.styles = { ...params.styles, bed: "single" };
      const guestFurnish: Kind[] = ["dresser", "rug", "lamp", "frame", "armchair", "plant"];
      params.furnish = [...new Set([...guestFurnish, ...params.furnish.filter((k) => k !== "clock")])];
    }
    if (b.kind === "garret") (params.styles = { ...params.styles, bed: "single" }), (params.furnish = ["crate", "sacks", "chest", "basket"]), (params.finish = 0), (params.windows = 1);
    // Where the house has a room to sleep in, the others keep no beds unless their own template says so.
    if ((boxes.some((o) => o.role === "sleep") && b.role !== "sleep" && (b.t ?? profile.rooms?.[b.i])?.sleep === undefined) || b === court) params.sleep = "none";
    params.openings = openings;
    params.ports = ports;
    params.role = b.role;
    if (b === childRoom && params.sleep !== "none") params.childSleepsHere = true;
    // The household eats in its kitchen or hall where it has one.
    params.dines = !b.secret && (b.role === "kitchen" || b.role === "hall" || (b.role === "entry" && !boxes.some((o) => o.role === "kitchen" || o.role === "hall")));
    if (b === entry) params.entrance = entrance - b.x;
    if (!b.secret && !profile.uses && !profile.observance) params = varyRoomPalette(params, b.role, c.seed + ri * 47);
    if (!b.secret && b === quirkRoom) applyQuirk(params, quirk, true);
    else if (!b.secret && quirk && b.role !== "store" && params.program !== "shop") applyQuirk(params, quirk, false);
    rooms.push(params);
    if (b.secret) {
      for (const [k, sp] of b.secret.props.entries()) {
        props.push({
          id: -1,
          kind: sp.kind,
          x: b.x + sp.lx,
          y: b.y + sp.ly,
          w: sp.w,
          d: sp.d,
          wall: sp.wall,
          on: !!sp.on,
          room: ri,
          ...(sp.item ? { item: sp.item } : {}),
          seed: c.seed + (ri + 1) * 97 + k * 31,
        });
      }
    } else {
      const planned = planRoom(params).filter((q) => q.kind !== "door");
      for (const q of planned) props.push({ ...q, x: q.x + b.x, y: q.y + b.y, room: ri });
    }
    const m = roomMask(params);
    for (let y = 0; y < b.d; y++)
      for (let x = 0; x < b.w; x++)
        if (m[y * b.w + x]) {
          mask[(y + b.y) * w + x + b.x] = m[y * b.w + x];
          cells[(y + b.y) * w + x + b.x] = ri;
        }
  }
  for (const dw of doorways)
    for (const [cx, cy] of dw.cells) {
      mask[cy * w + cx] = 1;
      cells[cy * w + cx] = boxes.indexOf(dw.b);
    }
  props.forEach((q, i) => (q.id = i));
  const ways = doorways.map((dw) => ({ cells: dw.cells, from: boxes.indexOf(dw.a), to: boxes.indexOf(dw.b), private: !dw.secret && (dw.b.role === "sleep" || dw.a.role === "sleep"), stairs: dw.stairs, side: dw.side, ...(dw.secret ? { secret: true } : {}) }));
  return {
    plan: { w, d, mask, cells, rooms, entrance: [entrance, entry.y + entry.d - 1], doorways: ways },
    props,
    rooms: boxes.map((b) => ({ label: b.label, role: b.role, x: b.x, y: b.y, w: b.w, d: b.d, private: !b.secret && b.role === "sleep" })),
    doorways: ways,
    ...(placedBackroom ? { backroom: placedBackroom } : {}),
  };
}

/** `t` is the template of a room the plan adds itself: a passage, a landing. */
type Box = { i: number; t?: RoomTemplate; role: RoomRole; label: string; shape: Shape; w: number; d: number; x: number; y: number; storey?: number; kind?: "shared" | "kids" | "guest" | "garret"; beds?: number; secret?: SecretBackroom };
type Link = { a: Box; b: Box; cells: [number, number][]; stairs?: number; side?: boolean; secret?: boolean };
const COURT: RoomTemplate = { id: "court", label: "Court", role: "entry", size: [12, 9], shapes: ["courtyard"], sleep: "none", fire: "none", windows: 0, furnish: ["plant", "plant", "jars"], clutter: [] };
const PASSAGE: RoomTemplate = { id: "passage", label: "Passage", role: "hall", size: [4, 6], sleep: "none", fire: "none", windows: 0, program: "corridor", furnish: ["pegs", "frame"], clutter: [] };
const LANDING: RoomTemplate = { id: "landing", label: "Landing", role: "hall", size: [6, 3], sleep: "none", fire: "none", windows: 1, program: "corridor", furnish: ["frame", "chest"], clutter: [] };

/** A passage from the street door to the back of the house, the rooms opening
 * off it to either side: those kept for company by the door, the kitchen and
 * stores at the far end. */
function alongPassage(rooms: Box[], seed: number) {
  const rank: Partial<Record<RoomRole, number>> = { entry: 0, hall: 1, work: 2, kitchen: 3, store: 4, sleep: 5 };
  const order = [...rooms].sort((a, b) => (rank[a.role] ?? 2) - (rank[b.role] ?? 2));
  const sides = [order.filter((_, n) => n % 2 === (seed >> 2) % 2), order.filter((_, n) => n % 2 !== (seed >> 2) % 2)];
  const tall = (list: Box[]) => list.reduce((n, b) => n + b.d + BEHIND, -BEHIND);
  const hall: Box = { i: -1, t: PASSAGE, role: "hall", label: PASSAGE.label, shape: "rect", w: 4, d: Math.max(6, ...sides.map(tall)), x: Math.max(0, ...sides[0].map((b) => b.w)) + BESIDE, y: 0 };
  const doorways: Link[] = [];
  sides.forEach((list, east) => {
    let foot = hall.d;
    for (const b of list) {
      b.y = foot - b.d;
      b.x = east ? hall.x + hall.w + BESIDE : hall.x - BESIDE - b.w;
      foot = b.y - BEHIND;
      doorways.push(east ? beside(hall, b) : beside(b, hall));
    }
  });
  // The passage ends two paces past its last door, not at the back of the deepest room.
  const head = Math.max(0, Math.min(...doorways.flatMap((dw) => dw.cells.map((cell) => cell[1]))) - 2);
  hall.y = head;
  hall.d -= head;
  return { entry: hall, doorways, more: [hall] };
}

/** The floors above, each standing clear of the one below and joined to it
 * by a flight in its own neck. A floor of one or two chambers is a landing
 * with a chamber to either side; a floor of more is a gallery with its
 * chambers in a row behind it, parted in the middle where the next flight
 * goes up between them. */
function upstairs(ground: Box[], up: Box[], levels: number[], seed: number, narrow = false) {
  const top = Math.min(...ground.map((b) => b.y));
  const tops = ground.filter((b) => b.y === top && b.shape === "rect");
  let below = ground.find((b) => b.t === PASSAGE) ?? tops.find((b) => b.role === "hall" || b.role === "entry") ?? tops[seed % tops.length] ?? ground[0];
  // The flight leaves by the back wall: from the head of a passage, else clear of the room's corners.
  let px = below.t === PASSAGE ? below.x + 1 : below.x + 2 + ((seed >> 3) % Math.max(1, below.w - 5));
  let roof = top, taken = 0;
  const boxes: Box[] = [], doorways: Link[] = [];
  for (const [n, count] of levels.entries()) {
    const f = n + 1, rooms = up.slice(taken, taken + count), more = n + 1 < levels.length, foot = roof - RISE;
    taken += count;
    const landing: Box = { i: -1, t: LANDING, role: "hall", label: LANDING.label, shape: "rect", w: 6, d: 5, x: px - 2, y: foot - 5, storey: f };
    let next = landing.x + 2;
    if (narrow) {
      // Each chamber behind the last, the next flight going up from the back one.
      let under = landing;
      for (const b of rooms) {
        b.x = landing.x + ((landing.w - b.w) >> 1);
        b.y = under.y - BEHIND - b.d;
        doorways.push(through(under, b));
        under = b;
      }
      next = under.x + 2;
    } else if (rooms.length <= 2) {
      rooms.forEach((b, east) => {
        b.x = east ? landing.x + landing.w + BESIDE : landing.x - BESIDE - b.w;
        b.y = foot - b.d;
        doorways.push(east ? beside(landing, b) : beside(b, landing));
      });
    } else {
      // A slot four columns wide between the middle chambers leaves the next flight its way up.
      const half = Math.ceil(rooms.length / 2), slot = more ? 4 : BESIDE;
      const wide = rooms.reduce((a, b) => a + b.w + BESIDE, -BESIDE) - BESIDE + slot;
      const before = rooms.slice(0, half).reduce((a, b) => a + b.w + BESIDE, -BESIDE);
      landing.d = 4;
      landing.y = foot - 4;
      landing.w = Math.max(wide, 8);
      landing.x = more ? px - before - 1 : px + 1 - (landing.w >> 1);
      let x = landing.x;
      rooms.forEach((b, k) => {
        b.x = x;
        b.y = landing.y - BEHIND - b.d;
        x += b.w + (k === half - 1 ? slot : BESIDE);
        doorways.push(through(landing, b));
      });
      next = landing.x + before + 1;
    }
    for (const b of rooms) b.storey = f;
    const head = Math.min(landing.y, ...rooms.map((b) => b.y));
    // Up from the room below: along a passage between the chambers where it has them behind it, then the flight.
    const cells: [number, number][] = [];
    for (let y = foot; y < below.y; y++) cells.push([px, y], [px + 1, y]);
    doorways.push({ a: below, b: landing, cells, stairs: RISE });
    boxes.push(landing, ...rooms);
    below = narrow && rooms.length ? rooms[rooms.length - 1] : landing;
    px = next;
    roof = head;
  }
  return { boxes, doorways };
}
/** A doorway up through the wall between a room and the one behind it. */
function through(under: Box, b: Box): Link {
  const lo = Math.max(b.x, under.x) + 1, hi = Math.min(b.x + b.w, under.x + under.w) - 3;
  const px = hi >= lo ? Math.floor((lo + hi) / 2) : under.x + 1;
  return { a: under, b, cells: Array.from({ length: BEHIND }, (_, j) => [[px, b.y + b.d + j], [px + 1, b.y + b.d + j]] as [number, number][]).flat() };
}
/** A doorway through the side wall between neighbours, near the foot of the shorter. */
function beside(a: Box, b: Box): Link {
  const y = Math.max(a.y, b.y) + Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y) - 2;
  return { a, b, side: true, cells: Array.from({ length: b.x - a.x - a.w }, (_, g) => [[a.x + a.w + g, y - 1], [a.x + a.w + g, y]] as [number, number][]).flat() };
}
/** Whichever of these a room behind them most overlaps. */
function below(b: Box, under: Box[]) {
  const span = (f: Box) => Math.min(b.x + b.w, f.x + f.w) - Math.max(b.x, f.x);
  return under.reduce((best, f) => (span(f) > span(best) ? f : best), under[0]);
}

function institutionRanges(boxes: Box[], seed: number, court: boolean) {
  const [entry, ...wings] = boxes;
  if (seed % 2) wings.reverse();
  for (const wing of wings) wing.d += (seed >>> (wing.i % 8)) % 3;
  const front = court && wings.length >= 3 ? [wings.shift()!, entry, wings.pop()!] : [entry];
  if (front.length === 1) entry.w = Math.max(entry.w, wings.reduce((n, b) => n + b.w + GAP, -GAP));
  for (const b of front) b.d = entry.d;
  const rows = [front, wings].map(row => ({
    deep: Math.max(...row.map(b => b.d)) + BEHIND,
    slots: row.map(b => ({ b, wide: b.w + GAP, deep: b.d + BEHIND, hold: "s" as const })),
  }));
  setOutRows(rows, 0, ({ b }, x, y) => { b.x = x; b.y = y; });
  const left = Math.min(...boxes.map(b => b.x));
  for (const b of boxes) b.x -= left;
  const doorways = wings.map(b => through(below(b, front), b));
  for (let i = 1; i < front.length; i++) doorways.push(beside(front[i-1], front[i]));
  return { entry, doorways };
}

/** Procedural grand inn / hotel floorplan: a lobby opening into a long hallway
 * (double-loaded, L-shaped, or twin-gallery by seed) with individual private rooms off it. */
function corridorPlan(boxes: Box[], seed: number) {
  const [entry, hall, ...rest] = boxes;
  // Seeded shuffle of private rooms so room types & sizes vary each building.
  const rooms = [...rest];
  let s = (seed * 2654435761) >>> 0;
  const next = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = rooms.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [rooms[i], rooms[j]] = [rooms[j], rooms[i]];
  }
  const variant = Math.abs(seed) % 3;
  const doorways: Link[] = [];

  if (variant === 1 && rooms.length >= 5) {
    // L-shaped winged corridor: south lobby + lower hall running east, with a parlour/landing
    // connecting cleanly up to a quiet upper suite wing (no walking through another bedroom).
    const landingIdx = rooms.findIndex((b) => b.role === "hall");
    const landing = landingIdx >= 0 ? rooms.splice(landingIdx, 1)[0] : rooms.pop()!;
    const upper = rooms.slice(0, 2);
    const midNorth = [...rooms.slice(2, 4), landing];
    const southSide = rooms.slice(4);
    const topD = Math.max(...upper.map((b) => b.d));
    const midD = Math.max(...midNorth.map((b) => b.d));
    const hallY = topD + BEHIND + midD + BEHIND;
    const hallW = midNorth.reduce((n, b) => n + b.w + GAP, -GAP);
    hall.x = 0; hall.y = hallY; hall.w = Math.max(hallW, entry.w + 6); hall.d = 4;
    let mx = 0;
    for (const b of midNorth) {
      b.x = mx; b.y = hallY - BEHIND - b.d; mx += b.w + GAP;
      doorways.push(through(hall, b));
    }
    // Upper wing sits above the landing: right suite opens through the landing, left suite opens beside it or through the landing.
    landing.w = Math.max(landing.w, upper[0].w);
    upper[1].x = landing.x;
    upper[1].y = landing.y - BEHIND - upper[1].d;
    upper[0].x = Math.max(0, upper[1].x - upper[0].w - GAP);
    upper[0].y = landing.y - BEHIND - upper[0].d;
    doorways.push(through(landing, upper[1]));
    doorways.push(beside(upper[0], upper[1]));
    const southRow = [entry, ...southSide];
    const southY = hallY + hall.d + BEHIND;
    let sx = 0;
    for (const b of southRow) {
      b.x = sx; b.y = southY; b.d = entry.d; sx += b.w + GAP;
      doorways.push(through(b, hall));
    }
    hall.w = Math.max(hall.w, sx - GAP);
    return { entry, doorways };
  }

  if (variant === 2 && rooms.length >= 5) {
    // Vertical-spine T-plan corridor: Lobby south -> tall North-South central hallway with private rooms
    // stacked along both West and East sides (opening via `beside`), plus an end suite at the north cap.
    const cap = rooms[0];
    const sideRooms = rooms.slice(1);
    const west = sideRooms.filter((_, i) => i % 2 === 0);
    const east = sideRooms.filter((_, i) => i % 2 === 1);
    const stackH = (list: Box[]) => list.reduce((n, b) => n + b.d + BEHIND, -BEHIND);
    const spineH = Math.max(stackH(west), stackH(east), 10);
    const westW = west.length ? Math.max(...west.map((b) => b.w)) : 0;
    const spineW = 4;
    const hallX = westW ? westW + GAP : 0;
    const hallY = cap.d + BEHIND;
    hall.x = hallX; hall.y = hallY; hall.w = spineW; hall.d = spineH;
    cap.x = hallX + Math.floor((spineW - cap.w) / 2);
    if (cap.x < 0) cap.x = 0;
    cap.y = 0;
    doorways.push(through(hall, cap));
    let wy = hallY;
    for (const b of west) {
      b.x = hallX - GAP - b.w; b.y = wy; wy += b.d + BEHIND;
      doorways.push(beside(b, hall));
    }
    let ey = hallY;
    for (const b of east) {
      b.x = hallX + spineW + GAP; b.y = ey; ey += b.d + BEHIND;
      doorways.push(beside(hall, b));
    }
    const totalW = Math.max(
      hallX + spineW + (east.length ? GAP + Math.max(...east.map((b) => b.w)) : 0),
      cap.x + cap.w,
      entry.w,
    );
    entry.x = Math.max(0, Math.min(totalW - entry.w, hallX + Math.floor((spineW - entry.w) / 2)));
    entry.y = hallY + spineH + BEHIND;
    doorways.push(through(entry, hall));
    return { entry, doorways };
  }

  // Variant 0 (default): Classic double-loaded hotel corridor — Lobby centered south, flanked by guest rooms,
  // opening north into a long corridor with a full row of individual guest rooms along the north wall.
  const northCount = Math.max(3, Math.ceil(rooms.length * 0.6));
  const north = rooms.slice(0, northCount);
  const south = rooms.slice(northCount);
  const left = south.slice(0, Math.floor(south.length / 2));
  const right = south.slice(left.length);
  const front = [...left, entry, ...right];
  const northW = north.reduce((n, b) => n + b.w + GAP, -GAP);
  const frontW = front.reduce((n, b) => n + b.w + GAP, -GAP);
  const totalW = Math.max(northW, frontW);
  const northD = Math.max(...north.map((b) => b.d));
  const hallY = northD + BEHIND;
  hall.x = 0; hall.y = hallY; hall.w = totalW; hall.d = 4;
  let nx = Math.floor((totalW - northW) / 2);
  for (const b of north) {
    b.x = nx; b.y = hallY - BEHIND - b.d; nx += b.w + GAP;
    doorways.push(through(hall, b));
  }
  const southY = hallY + hall.d + BEHIND;
  let fx = Math.floor((totalW - frontW) / 2);
  for (const b of front) {
    b.x = fx; b.y = southY; b.d = entry.d; fx += b.w + GAP;
    doorways.push(through(b, hall));
  }
  return { entry, doorways };
}

/** Public rooms in a row along the front, top-aligned so the back wall runs
 * level; sleeping rooms and stores behind, stores behind the kitchen. */
function inRows(boxes: Box[], flat = false, seed = 0) {
  const front = boxes.filter((b) => flat || !BACK.includes(b.role));
  const back = boxes.filter((b) => !flat && BACK.includes(b.role));
  if (!front.length) front.push(back.shift()!);
  const entry = front.find(b => b.role === "entry") ?? front[0];
  // Seeded mirroring so neighbouring multi-room houses do not all put their parlour and kitchen on the same side.
  if (front.length > 1 && ((seed >>> 4) & 1)) front.reverse();
  if (back.length > 1 && ((seed >>> 5) & 1)) back.reverse();
  let x = 0;
  for (const b of front) (b.x = x), (x += b.w + BESIDE);
  const frontW = Math.max(0, x - BESIDE);
  const rowTop = back.length ? Math.max(...back.map((b) => b.d)) + BEHIND : 0;
  for (const b of front) b.y = rowTop;
  const parent = (b: Box) => (b.role === "store" && front.find((f) => f.role === "kitchen")) || front[0];
  back.sort((a, b) => parent(a).x - parent(b).x);
  const doorways: Link[] = [];
  const backW = back.reduce((n, b) => n + b.w + BESIDE, -BESIDE);
  let bx = back.length > 1 ? Math.max(0, Math.floor((frontW - backW) / 2)) : 0;
  const overlap = (a: Box, b: Box) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const linked = new Set<Box>();
  for (const b of back) {
    b.x = back.length === 1 ? Math.max(bx, parent(b).x) : bx;
    b.y = rowTop - BEHIND - b.d;
    bx = b.x + b.w + BESIDE;
    const under = below(b, front);
    if (overlap(under, b) >= 4) {
      doorways.push(through(under, b));
      linked.add(b);
    }
  }
  if (back.length && linked.size === 0) {
    // Ensure the back row always joins the front even if widths were skewed.
    const shift = front[0].x - back[0].x;
    for (const b of back) b.x += shift;
    doorways.push(through(front[0], back[0]));
    linked.add(back[0]);
  }
  for (let n = 1; n < front.length; n++)
    if (front[n].x === front[n - 1].x + front[n - 1].w + BESIDE) doorways.push(beside(front[n - 1], front[n]));
  for (let n = 1; n < back.length; n++)
    if (back[n].x === back[n - 1].x + back[n - 1].w + BESIDE && (!linked.has(back[n]) || !linked.has(back[n - 1])))
      doorways.push(beside(back[n - 1], back[n]));
  return { doorways, entry };
}

/** A narrow house: the room off the street, then each of the others behind the last. */
function deep(boxes: Box[]) {
  const rank: Partial<Record<RoomRole, number>> = { entry: 0, hall: 1, work: 2, kitchen: 3, store: 5, sleep: 6 };
  const order = [...boxes].sort((a, b) => (rank[a.role] ?? 4) - (rank[b.role] ?? 4));
  const wide = Math.max(...order.map((b) => b.w));
  const doorways: Link[] = [];
  let foot = 0;
  for (const [n, b] of order.entries()) {
    b.x = (wide - b.w) >> 1;
    b.y = foot - b.d;
    foot = b.y - BEHIND;
    if (n) doorways.push(through(order[n - 1], b));
  }
  return { entry: order[0], doorways };
}

/** A house turned inward on its court, as a domus on its atrium, a haveli on
 * its chowk, a dar on its wast: the court entered straight from the street,
 * a sleeping room to either side, and the rest across the back behind the
 * court's far wall, each opening onto the court or the room below it. */
function aroundCourt(boxes: Box[], court: Box, sacred: boolean) {
  const others = boxes.filter((b) => b !== court);
  const west = others.find((b) => b.role === "sleep");
  const east = others.find((b) => b !== west && (b.role === "sleep" || b.role === "kitchen" || b.role === "store" || sacred && b.role === "work"));
  const north = others.filter((b) => b !== west && b !== east);
  for (const side of [west, east]) if (side) side.d = Math.min(side.d, court.d);
  // A temple's antechamber and sanctum go one behind the other, on the court's axis.
  const shrine = sacred && north.length === 2 && north[1].role === "sanctum" ? north.pop() : undefined;
  const top = north.length ? Math.max(...north.map((b) => b.d)) + BEHIND : 0;
  court.x = west ? west.w + BESIDE : 0;
  court.y = top;
  if (west) (west.x = 0), (west.y = top);
  if (east) (east.x = court.x + court.w + BESIDE), (east.y = top);
  // The back range, centred on the whole front.
  const front = [west, court, east].filter((b): b is Box => !!b);
  const wide = front[front.length - 1].x + front[front.length - 1].w;
  const span = north.reduce((n, b) => n + b.w, 0) + BESIDE * Math.max(0, north.length - 1);
  let x = Math.max(0, Math.floor((wide - span) / 2));
  for (const b of north) (b.x = x), (b.y = top - BEHIND - b.d), (x += b.w + BESIDE);
  const doorways: Link[] = [];
  if (west) doorways.push(beside(west, court));
  if (east) doorways.push(beside(court, east));
  const overlap = (a: Box, b: Box) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  let linkedNorth = 0;
  for (const b of north) {
    const under = below(b, front);
    if (overlap(under, b) >= 4) {
      doorways.push(through(under, b));
      linkedNorth++;
    }
  }
  if (north.length && linkedNorth === 0) doorways.push(through(below(north[0], front), north[0]));
  for (let n = 1; n < north.length; n++) doorways.push(beside(north[n - 1], north[n]));
  if (shrine) {
    const ante = north[0];
    shrine.x = ante.x + ((ante.w - shrine.w) >> 1);
    shrine.y = ante.y - BEHIND - shrine.d;
    doorways.push(through(ante, shrine));
  }
  return { doorways, entry: court };
}

/** A one-room dwelling, entered from below. Tents, huts and a Çatalhöyük
 * house with its roof ladder keep their own way in. When a secret back-room
 * spawns behind a single-room shop or tavern, the front room stays index 0. */
function single(profile: InteriorProfile, c: RoomChoice, room?: number, quirk?: HouseholdQuirk, backroom?: SecretBackroom): Building {
  const params = resolveRoom(profile, { ...c, room });
  applyQuirk(params, quirk, true);
  if (c.childResident && params.sleep !== "none") params.childSleepsHere = true;
  if (!profile.uses && !profile.program && params.sleep !== "none" && (c.residents ?? 0) > 2) {
    params.beds = Math.min(5, Math.max(2, (c.residents ?? 2) - (c.couples ?? 0)));
  }
  const o = c.outside;
  if (params.door !== "none" && params.door !== "lift") params.entrance = o ? Math.min(params.w - 3, Math.max(2, Math.floor(((o.door + 0.5) / o.w) * params.w))) : Math.floor(params.w / 2);
  if (!backroom) {
    const props = planRoom(params).filter((q) => params.entrance === undefined || q.kind !== "door");
    props.forEach((q, i) => ((q.id = i), (q.room = 0)));
    const mask = roomMask(params);
    const cells = new Int16Array(params.w * params.d).map((_, i) => (mask[i] ? 0 : -1));
    let ey = params.d - 1;
    if (params.entrance !== undefined) while (ey > 0 && !mask[ey * params.w + params.entrance]) ey--;
    return {
      plan: { w: params.w, d: params.d, mask, cells, rooms: [params], entrance: [params.entrance ?? -1, ey], doorways: [] },
      props,
      rooms: [{ label: profile.label, role: "entry", x: 0, y: 0, w: params.w, d: params.d, private: false }],
      doorways: [],
    };
  }
  const [sw, sd] = backroom.template.size;
  const fw = params.w, fd = params.d;
  const totalW = Math.max(fw, sw), totalD = sd + BEHIND + fd;
  const fx = Math.floor((totalW - fw) / 2), fy = sd + BEHIND;
  const sx = Math.floor((totalW - sw) / 2), sy = 0;
  const frontBox: Box = { i: 0, role: "entry", label: profile.label, shape: params.shape, w: fw, d: fd, x: fx, y: fy };
  const secretBox: Box = { i: -1, t: backroom.template, role: backroom.template.role ?? "hall", label: backroom.label, shape: "rect", w: sw, d: sd, x: sx, y: sy, secret: backroom };
  const link = through(frontBox, secretBox);
  link.secret = true;
  const openings: [number, number][] = [], ports: [number, number][] = [];
  for (const [cx, cy] of link.cells) {
    for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const lx = cx + ox - fx, ly = cy + oy - fy;
      if (lx < 0 || ly < 0 || lx >= fw || ly >= fd) continue;
      openings.push([lx, ly]);
      if (ox || oy) ports.push([lx, ly]);
    }
  }
  params.openings = openings;
  params.ports = ports;
  const secretParams = resolveRoom({ ...profile, rooms: [backroom.template] }, { ...c, room: 0, colorway: 0, w: sw, d: sd, shape: "rect", seed: c.seed + 313 });
  secretParams.role = backroom.template.role ?? "hall";
  secretParams.dines = false;
  const frontProps = planRoom(params).filter((q) => params.entrance === undefined || q.kind !== "door")
    .map((q) => ({ ...q, x: q.x + fx, y: q.y + fy, room: 0 }));
  const secretProps: Prop[] = backroom.props.map((sp, k) => ({
    id: -1,
    kind: sp.kind,
    x: sx + sp.lx,
    y: sy + sp.ly,
    w: sp.w,
    d: sp.d,
    wall: sp.wall,
    on: !!sp.on,
    room: 1,
    ...(sp.item ? { item: sp.item } : {}),
    seed: c.seed + 313 + k * 31,
  }));
  const props = [...frontProps, ...secretProps];
  props.forEach((q, i) => (q.id = i));
  const mask = new Uint8Array(totalW * totalD), cells = new Int16Array(totalW * totalD).fill(-1);
  const fm = roomMask(params), sm = roomMask(secretParams);
  for (let y = 0; y < fd; y++) for (let x = 0; x < fw; x++) if (fm[y * fw + x]) (mask[(y + fy) * totalW + x + fx] = fm[y * fw + x]), (cells[(y + fy) * totalW + x + fx] = 0);
  for (let y = 0; y < sd; y++) for (let x = 0; x < sw; x++) if (sm[y * sw + x]) (mask[(y + sy) * totalW + x + sx] = sm[y * sw + x]), (cells[(y + sy) * totalW + x + sx] = 1);
  for (const [cx, cy] of link.cells) (mask[cy * totalW + cx] = 1), (cells[cy * totalW + cx] = 1);
  let ey = fd - 1;
  if (params.entrance !== undefined) while (ey > 0 && !fm[ey * fw + params.entrance]) ey--;
  const way: Doorway = { cells: link.cells, from: 0, to: 1, private: false, secret: true };
  return {
    plan: { w: totalW, d: totalD, mask, cells, rooms: [params, secretParams], entrance: [params.entrance !== undefined ? fx + params.entrance : -1, fy + ey], doorways: [way] },
    props,
    rooms: [
      { label: profile.label, role: "entry", x: fx, y: fy, w: fw, d: fd, private: false },
      { label: backroom.label, role: secretParams.role, x: sx, y: sy, w: sw, d: sd, private: false },
    ],
    doorways: [way],
    backroom,
  };
}
