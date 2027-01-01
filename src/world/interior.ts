import { sanctuaryAt } from "../content/settlements/religious";
import { buildingUse, interiorProfileFor, type InteriorSite } from "../content/interiors/select";
import { filmFor, playFor, type FilmScript, type PlayScript } from "../content/interiors/performances";
import { shopFor, shopKind, shopKinds, shopTool } from "../content/interiors/shops";
import { factoryFor } from "../content/interiors/factories";
import { officeFor } from "../content/interiors/offices";
import type { InteriorProfile } from "../content/interiors/types";
import { planBuilding, type PlacedRoom, type RoomPlan } from "../render/interiors/building";
import { computerModel } from "../content/computers";
import { ramp, type Finish, type Kind, type Prop, type RoomParams, type Trade } from "../render/interiors/room";
import type { Place, Point } from "../core/types";
import { buildingModels } from "../content/graphics/models";

/** A standing place and the way to face while there (0 N, 1 E, 2 S, 3 W). */
export type Spot = Point & {
  facing: number;
  kind: Kind;
  propId: number;
  /** On the piece itself rather than beside it: sat on a seat, sat on the floor, or lain in. */
  on?: "seat" | "floor" | "bed";
};
export type SpotRole = "bed" | "seat" | "work" | "fire";
/** Walkable raised wooden deck on a live theatre or opera stage, in game cells. */
export type StageDeck = {
  x0: number;
  x1: number;
  y: number;
  /** Vertical pixel lift to plant feet cleanly on the stage planks above the pit/apron. */
  rise: number;
  style: string;
  roomIndex: number;
};
export type InteriorLayout = {
  /** Profile id that built this interior (e.g. "overlook-hotel"). */
  profileId?: string;
  shopKind?: string;
  /** The house as a whole; each room's own look is in `plan.rooms`. */
  params: RoomParams;
  plan: RoomPlan;
  rooms: PlacedRoom[];
  institution?: InteriorProfile["institution"];
  observance?: InteriorProfile["observance"];
  /** Doorways into private rooms, as "x,y" game cells: shut to a stranger. */
  locks: Set<string>;
  props: Prop[];
  /** Room cells people can stand on as it is first furnished, as "x,y" in game cells. */
  walk: Set<string>;
  /** Cells clear of walls and built-in pieces; furniture stands on these. */
  floor: Set<string>;
  /** Standing pieces that can be shoved, knocked over or broken. */
  furniture: { propId: number; def: string; pos: Point; size: [number, number] }[];
  exit: Point;
  entry: Point;
  beds: Spot[];
  work: Spot[];
  craft: Spot[];
  fire: Spot[];
  seats: Spot[];
  /** From the profile: when residents off the routine budget come in anyway. */
  regulars?: { hours: [number, number]; fill: number };
  /** Specialist staff stationed inside this building (theatres, opera houses, cinemas). */
  staff?: InteriorProfile["staff"];
  /** Active stage play or opera script for live theatre venues. */
  play?: PlayScript;
  /** Active film script per room index for cinema screening rooms. */
  films?: Record<number, FilmScript>;
  /** Walkable stage deck for live theatre and opera venues. */
  stage?: StageDeck;
  /** Secret procedural back-room hidden inside this building, if any. */
  backroom?: { id: string; label: string; note: string };
  /** Where the household's chest, bed and work station sit: always a real
   * piece of the room where it has one, else a floor cell you can reach. */
  store: Point;
  bedCell: Point;
  workCell: Point;
  /** A shop's own fixture, its oven or forge, where the household's trade is worked. */
  benchCell?: Point;
};

/** Floor tile (0, 0) is game cell (1, 1), so a room never sits on the edge. */
export const ROOM_ORIGIN = 1;
const at = (x: number, y: number): Point => ({ x: x + ROOM_ORIGIN, y: y + ROOM_ORIGIN });
const key = (p: Point) => `${p.x},${p.y}`;

// Things people walk over or lie on; everything else on the floor is in the way.
const FLAT: Kind[] = ["prayer", "sipapu", "rug", "cat", "clutter", "mat", "cushions", "ladder", "door", "window", "tapestry", "pegs", "plates", "map", "shrine", "horns", "clock", "elevator", "frame"];
// Everything else standing in a room is built in: beds, fires, wall pieces.
const FURNITURE: Partial<Record<Kind, string>> = {
  stool: "room-stool", table: "room-table", lowtable: "room-lowtable", desk: "room-desk", counter: "room-counter",
  chest: "room-chest", dresser: "room-dresser", crate: "room-crate", armchair: "room-armchair", sofa: "room-sofa", divan: "room-divan", settle: "room-settle",
  loom: "room-loom", spinwheel: "room-spinwheel", throw: "room-throw", radio: "room-radio", icebox: "room-icebox", tv: "room-tv", fridge: "room-fridge", sink: "room-sink",
  potrack: "room-potrack", firewood: "room-firewood", broom: "room-broom", bolts: "room-bolts", hides: "room-hides", vat: "room-vat", scrolls: "room-scrolls",
  quern: "room-quern", jars: "room-jars", claybin: "room-claybin", anvil: "room-anvil",
  plant: "room-plant", lamp: "room-lamp", lantern: "room-lantern", tapers: "room-tapers", brazier: "room-brazier",
  fountain: "room-fountain", basin: "room-basin", casks: "room-casks", tankards: "room-tankards",
  shrine: "room-shrine", map: "room-map", clock: "room-clock", cat: "room-cat",
  basket: "room-basket", sacks: "room-sacks", pack: "room-pack",
  coolamon: "coolamon",
  bench: "room-bench", screen: "palace-screen", stock: "room-stock", display: "room-goods", effigy: "room-effigy",
  well: "room-well", votive: "room-votive", standard: "room-standard", offering: "room-offering", guardian: "room-guardian",
  nestbox: "room-nestbox", roost: "room-roost", stall: "room-stall", manger: "room-manger",
};
const BUILTIN_PROPS: Partial<Record<Kind, string>> = {
  hearth: "room-hearth", firepit: "room-firepit", irori: "room-irori", stove: "room-stove", range: "room-range", cooker: "room-cooker",
  mainframe: "room-mainframe", window: "room-window", bed: "room-bed", boxbed: "room-boxbed", mat: "room-mat",
};
const FIXTURE_PROPS: Record<string, string> = {
  "quirk:birdcage": "room-birdcage",
  "quirk:terrarium": "room-terrarium",
  "quirk:fishtank": "room-fishtank",
  "quirk:fan": "room-fan",
  "quirk:dog": "room-dog",
  "quirk:piano": "room-piano",
  "backroom:speakeasy-piano": "room-piano",
  "overlook:piano": "room-piano",
  "quirk:lute": "room-lute",
  "quirk:guitar": "room-guitar",
};
const WALL_FURNITURE: Kind[] = ["shrine", "map", "clock", "tankards", "window"];
// Shops whose stock is kept in banks of drawers.
const DRAWERS = /^(tobacco|apothecary|tea)$/;
const SEATS: Kind[] = ["stool", "cushions", "armchair", "sofa", "divan", "bench", "settle", "ledge", "slab", "pew", "prayer"];
const FIRES: Kind[] = ["hearth", "firepit", "irori", "brazier", "stove", "range", "cooker"];
const WORK: Record<Trade, Kind[]> = {
  weaver: ["loom", "spinwheel", "basket"],
  potter: ["throw", "claybin", "potrack"],
  scholar: ["desk", "scrolls"],
  merchant: ["counter", "sacks", "jars", "crate"],
  hunter: ["hides"],
  household: ["stall", "nestbox", "quern", "table", "lowtable", "basket"],
  host: ["bar"],
  shopkeep: ["shopcounter"],
};

/** The interior trade a livelihood's activity reads as. */
export function tradeFor(activity = ""): Trade {
  const a = activity.toLowerCase();
  if (/weav|spin|textile|cloth|dye|tailor|sew|embroider/.test(a)) return "weaver";
  if (/pot|ceram|kiln/.test(a)) return "potter";
  if (/scribe|clerk|scholar|teach|copy|account|record|priest|monk|astrolog/.test(a)) return "scholar";
  if (/trad|merchant|sell|shop|market|peddl|money|lend/.test(a)) return "merchant";
  if (/hunt|trap|tann|skin|furr/.test(a)) return "hunter";
  return "household";
}

function seedOf(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0) % 99991;
}

/** Whether pots were thrown on a wheel here or built up by hand in coils.
 * Scoped guesses from the archaeology, not dates of invention: Mesopotamia
 * c. 3500 BCE, India and China c. 2500, Europe north of the Alps with the
 * La Tène c. 400 BCE, Japan with Sue ware c. 400 CE. The Americas until
 * contact, Africa south of the Sahara and Oceania coiled. */
function wheelThrown({ lon, lat, year }: InteriorSite) {
  if (lon < -30) return year >= 1550;
  if (lat < 12 && lon > -20 && lon < 52) return false;
  if (lon > 110 && lat < -8) return false;
  if (lon > 128 && lat > 30) return year >= 400;
  if (lon > 60) return year >= -2500;
  if (lon < 15 && lat > 44) return year >= -400;
  return year >= -3500;
}

/** The desk machines and wall machines of an office or works that can be sat down at. */
const MACHINE_PROPS: Record<string, string> = {
  terminal: "room-terminal", typewriter: "room-typewriter", "desk-high": "room-ledger-desk", press: "room-type-case",
  telegraph: "room-telegraph", switchboard: "room-switchboard", loom: "room-power-loom",
  lathe: "room-lathe", frame: "room-spinning-frame", moulds: "room-foundry",
  turbine: "room-turbine", still: "room-still", retort: "room-retort", kiln: "room-kiln",
  hydroponic: "room-nursery-bench", growbed: "room-nursery-bench",
};
const WALL_MACHINES: Record<string, string> = {
  switchboard: "room-switchboard", telegraph: "room-telegraph", switchgear: "room-switchgear", climate: "room-nursery-bench",
};

/** Builds the room a household lives in: its profile from place and date, its
 * finish from the household's fortune, its furniture from the trade. Rooms
 * are larger than the building outside; that is deliberate. */
export function buildInterior(place: Place, site: InteriorSite, o: { childResident?: boolean; residents?: number; children?: number; couples?: number; seed?: string; fortune?: number; activity?: string; ownerRole?: string; hour?: number; good?: string; bench?: string; profile?: InteriorProfile; colorway?: number; storey?: number; lift?: "lift" | "stair"; secretRoom?: string }): InteriorLayout {
  const seed = seedOf(place.id);
  const found = interiorProfileFor({...site, worshipSchool:place.worshipSchool});
  // Çatalhöyük's plan behind a street door, where the house outside has one.
  const home = found.door === "none" && !site.roofHatch && site.frame ? { ...found, door: "door" as const } : found;
  // An industrial lot is its works; a house open to the street is its keeper's shop, if their trade keeps one.
  const works = o.profile ?? (buildingUse(place.claim) || home.uses ? undefined : place.landUse === "industrial" ? factoryFor(place.name, site.year, seed) : place.landUse === "downtown" ? officeFor(place.name, site.year) : undefined);
  const tradeText = `${place.name} ${o.ownerRole ?? ""} ${o.activity ?? ""}`;
  const kind = !works && place.access === "public" && !buildingUse(place.claim) && !home.uses ? (place.shopKind ? shopKinds.find(k => k.id === place.shopKind) : shopKind(tradeText, o.good)) : undefined;
  const bench = kind?.id === "cloth" && (o.bench === "wash-tub" || /\bdye(?:r|ing|house|works)?\b/i.test(tradeText)) ? "dye-vats" : o.bench;
  const own = works ?? (kind ? shopFor(home, kind, site, bench) : home);
  // The ground floor of a block of flats: the way up beside the family's own rooms.
  const liftStyle = o.lift === "stair" ? { ...own.styles, elevator: "stair" } : own.styles;
  const liftRoom = o.lift && own.rooms ? own.rooms.findIndex((r) => (r.role ?? "entry") !== "lobby") : -1;
  const profile = o.lift
    ? {
        ...own,
        styles: liftStyle,
        ...(liftRoom >= 0
          ? {
              rooms: own.rooms!.map((r, i) =>
                i === liftRoom
                  ? {
                      ...r,
                      furnish: ["elevator" as const, ...(r.furnish ?? own.furnish ?? []).filter((k) => k !== "elevator")],
                      styles: o.lift === "stair" ? { ...r.styles, elevator: "stair" } : r.styles,
                    }
                  : r,
              ),
            }
          : { furnish: ["elevator" as const, ...(own.furnish ?? []).filter((k) => k !== "elevator")] }),
      }
    : own;
  const status: Finish = o.fortune === undefined ? 1 : o.fortune < 0.34 ? 0 : o.fortune < 0.72 ? 1 : 2;
  const [tw, td] = profile.rooms?.[0].size ?? profile.size;
  const k = [1, 1.15, 1.3][status];
  const shapes = profile.shapes;
  const whole = o.storey === undefined && !o.lift;
  const model = buildingModels[place.sprite] as { stories?: number; footprint?: number[]; entrance?: number[]; roofPlan?: string; description?: string } | undefined;
  const building = planBuilding(profile, {
    seed: (profile.institutionPlan || profile.observance) && o.seed ? seedOf(o.seed + "/" + place.id) : seed,
    status,
    colorway: o.colorway ?? -1,
    w: Math.max(6, Math.round(tw * k)),
    d: Math.max(5, Math.round(td * k)),
    shape: seed % 10 < 6 ? shapes[0] : shapes[seed % shapes.length],
    trade: tradeFor(o.activity),
    hour: o.hour ?? 12,
    // A floor of a tower is one storey of it; any other building is planned whole.
    storeys: whole ? model?.stories : 1,
    outside: whole && model?.footprint ? { w: model.footprint[0], door: model.entrance?.[0] ?? model.footprint[0] >> 1, court: /courtyard/.test(model.roofPlan ?? "") || /\b(a|the|its|first|inner|central) (court|courtyard|atrium)\b/i.test(model.description ?? "") } : undefined,
    childResident: o.childResident ?? ((o.children ?? 0) > 0),
    residents: o.residents,
    children: o.children,
    couples: o.couples,
    plot: place.w * place.h,
    site: { lon: site.lon, lat: site.lat, year: site.year, settlement: site.settlement, camp: site.camp, use: site.use },
    secretRoom: o.secretRoom,
    ownerRole: o.ownerRole,
  });
  const { plan, props } = building;
  if (!wheelThrown(site)) for (const r of plan.rooms) r.styles = { ...r.styles, throw: "coil" };
  if (o.storey !== undefined) for (const r of plan.rooms) r.storey = o.storey;
  const play = playFor(profile.id, seed, site);
  let films: Record<number, FilmScript> | undefined;
  const usedFilms = new Set<string>();
  plan.rooms.forEach((r, ri) => {
    if (r.styles.vat === "dyevat") r.vatDyes = computerModel("dyevat", site).dyes?.map(ramp);
    if (!r.styles.altar?.startsWith("stage-cinema")) return;
    const f = filmFor(site, seed + ri * 37, usedFilms);
    usedFilms.add(f.id);
    r.film = f.id;
    (films ??= {})[ri] = f;
  });
  // The house as a whole: its size, its way in, and the first room's look for what is not a room's own.
  const params: RoomParams = { ...plan.rooms[0], w: plan.w, d: plan.d, entrance: plan.entrance[0] >= 0 ? plan.entrance[0] : undefined };
  const mask = plan.mask;
  const walk = new Set<string>();
  for (let y = 0; y < params.d; y++) for (let x = 0; x < params.w; x++) if (mask[y * params.w + x]) walk.add(key(at(x, y)));
  const floor = new Set(walk);
  const loose = (q: Prop) => !q.wall && !!FURNITURE[q.kind];
  for (const q of props) {
    if (q.wall && q.d === 0) continue;
    if (FLAT.includes(q.kind)) continue;
    for (let y = q.y; y < q.y + Math.max(1, q.d); y++)
      for (let x = q.x; x < q.x + q.w; x++) {
        walk.delete(key(at(x, y)));
        if (!loose(q)) floor.delete(key(at(x, y)));
      }
  }
  let stage: StageDeck | undefined;
  for (const q of props) {
    if (q.kind !== "altar") continue;
    const style = plan.rooms[q.room ?? 0]?.styles.altar;
    if (!style || !style.startsWith("stage-") || style.startsWith("stage-cinema")) continue;
    const d = Math.max(1, q.d);
    const grand = style === "stage-opera-grand" || style === "stage-broadway";
    const deckY = q.y + ROOM_ORIGIN + (grand ? d - 2 : d - 1);
    const rise = style === "stage-opera-grand" ? 22 : style === "stage-broadway" ? 21 : style === "stage-noh" ? 15 : style === "stage-opera" ? 14 : 8;
    const x0 = q.x + ROOM_ORIGIN + 1, x1 = q.x + q.w + ROOM_ORIGIN - 2;
    stage = { x0, x1, y: deckY, rise, style, roomIndex: q.room ?? 0 };
    for (let x = x0; x <= x1; x++) walk.add(`${x},${deckY}`);
    // Stage-left and stage-right wing steps link the deck to the auditorium floor without crossing the orchestra pit.
    for (const wx of [q.x + ROOM_ORIGIN, q.x + q.w + ROOM_ORIGIN - 1])
      for (let y = deckY; y < q.y + ROOM_ORIGIN + d; y++) walk.add(`${wx},${y}`);
    break;
  }
  const open = (p: Point) => walk.has(key(p));
  /** Where to stand to use a piece, front first, facing it. */
  const stands = (q: Prop): Spot[] => {
    const out: Spot[] = [];
    const push = (x: number, y: number, facing: number) => {
      const p = at(x, y);
      if (open(p) && !out.some((s) => s.x === p.x && s.y === p.y)) out.push({ ...p, facing, kind: q.kind, propId: q.id });
    };
    const d = Math.max(1, q.d);
    for (let x = q.x; x < q.x + q.w; x++) push(x, q.y + d, 0);
    for (let y = q.y; y < q.y + d; y++) {
      push(q.x - 1, y, 1);
      push(q.x + q.w, y, 3);
    }
    for (let x = q.x; x < q.x + q.w; x++) push(x, q.y - 1, 2);
    return out;
  };
  const of = (kinds: Kind[]) => props.filter((q) => kinds.includes(q.kind));
  const door = props.find((q) => q.kind === "door");
  const ladder = props.find((q) => q.kind === "ladder");
  const elevator = props.find((q) => q.kind === "elevator");
  const exitProp = door ?? ladder ?? (plan.entrance[0] < 0 ? elevator : undefined);
  // The way out is the step below the entrance, outside the room, so no path across the room steps on it.
  let exit = plan.entrance[0] >= 0 ? at(plan.entrance[0], plan.entrance[1] + 1) : exitProp ? at(exitProp.x, exitProp.y) : at(Math.floor(params.w / 2), params.d - 1);
  if (plan.entrance[0] >= 0) (walk.add(key(exit)), floor.add(key(exit)));
  if (!open(exit)) exit = [...walk].map((s) => ({ x: +s.split(",")[0], y: +s.split(",")[1] }))[0] ?? exit;
  walk.add(key(exit));
  const inward = plan.entrance[0] >= 0 ? -1 : 1;
  const entry = [{ x: exit.x, y: exit.y + inward }, { x: exit.x - 1, y: exit.y }, { x: exit.x + 1, y: exit.y }, { x: exit.x, y: exit.y - inward }].find(open) ?? exit;
  // Whatever the door cannot lead to is not part of the room: no one stands in it.
  const reached = new Set([key(entry)]);
  for (const k of reached) {
    const [x, y] = k.split(",").map(Number);
    for (const n of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) if (walk.has(n)) reached.add(n);
  }
  for (const k of walk) if (!reached.has(k)) walk.delete(k);
  const sleepers = of(["bed", "boxbed", "mat"]);
  const beside = (p: Point) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => open({ x: p.x + dx, y: p.y + dy }));
  // A bedstead two rows deep is got into from either side or its foot: the pillow's cell first, then the foot's.
  // A deep modern sofa seats people on its front cushion row, centre cushions first inside the arms.
  const cells = (q: Prop) => {
    if ((q.kind === "sofa" || q.kind === "divan") && q.d >= 2) {
      const seatY = q.y + q.d - 1;
      const cols = q.w >= 4 ? [q.x + 1, q.x + 2, q.x, q.x + q.w - 1] : Array.from({ length: q.w }, (_, i) => q.x + i);
      return cols.map((cx) => at(cx, seatY)).filter(beside);
    }
    return Array.from({ length: q.w * (q.kind === "bed" ? Math.max(1, q.d) : 1) }, (_, i) => at(q.x + (i % q.w), q.y + Math.floor(i / q.w))).filter(beside);
  };
  // A bed sleeps two, as beds did; a mat or a box bed one.
  const beds = sleepers.flatMap((q) => cells(q).slice(0, q.kind === "bed" && building.rooms[q.room ?? 0].role !== "ward" && !(q.d > 1 && q.w < 3) ? 2 : 1).map((p): Spot => ({ ...p, facing: 2, kind: q.kind, propId: q.id, on: "bed" })));
  // The keeper works from behind the bar, facing the room.
  const craftKind = shopTool(bench) ?? (tradeFor(o.activity) === "potter" ? "throw" : undefined);
  const craft = craftKind ? props.filter(q => q.kind === craftKind && !q.item).flatMap(stands) : [];
  const stations = profile.observance ? of(["altar", "pulpit", "lectern", "basin", "range", "hearth"]) : profile.institutionPlan ? props.filter(q => {
    const role = building.rooms[q.room ?? 0].role;
    return role === "ward" ? ["bed","mat"].includes(q.kind) : role === "work" ? ["basin","desk","shopcounter"].includes(q.kind) :
      role === "hall" ? q.kind === "desk" : role === "classroom" && q.kind === "altar";
  }) : profile.uses?.some((u) => u.startsWith("worksite.") || u.startsWith("farm.")) ? of(["furnace", "anvil", "vat", "quern", "loom", "throw", "counter", "desk", "mainframe", "table"])
    : profile.uses?.includes("works") ? of(["desk", "mainframe", "counter", "machine"])
    : props.filter(q => WORK[plan.rooms[q.room ?? 0].trade].includes(q.kind));
  const work = stations.flatMap((q) => (q.kind === "bar" || q.kind === "shopcounter" ? stands(q).sort((a, b) => +(b.facing === 2) - +(a.facing === 2)) : stands(q)));
  const fixtures = of(["fixture", "anvil", "throw"]).flatMap(stands);
  const fire = of(FIRES).flatMap(stands);
  // A stool is turned to the table or the fire it stands at; anything with a back faces the room.
  const boards = of(["table", "lowtable", "desk", "counter", "display", ...FIRES]);
  const toward = (p: Point) => {
    const hit = (dx: number, dy: number) => boards.some((b) => p.x + dx - ROOM_ORIGIN >= b.x && p.x + dx - ROOM_ORIGIN < b.x + b.w && p.y + dy - ROOM_ORIGIN >= b.y && p.y + dy - ROOM_ORIGIN < b.y + Math.max(1, b.d));
    return hit(1, 0) ? 1 : hit(-1, 0) ? 3 : hit(0, -1) ? 0 : 2;
  };
  const seats = [
    ...of(SEATS).flatMap((q) =>
      cells(q).map((p): Spot => ({ ...p, facing: profile.observance && (q.kind === "cushions" || q.kind === "prayer") ? 0 : q.kind === "stool" || q.kind === "cushions" || q.kind === "bench" || q.kind === "ledge" ? toward(p) : q.kind === "pew" || q.kind === "prayer" ? 0 : 2, kind: q.kind, propId: q.id, on: q.kind === "cushions" || q.kind === "prayer" || (q.kind === "pew" && params.styles.pew === "lowdesk") ? "floor" : "seat" })),
    ),
    ...of(["table", "lowtable", "machine"]).flatMap(stands),
  ];
  // One spot per piece before a second at any, so a household spreads
  // round the room instead of queueing at one table.
  const spread = (list: Spot[]) => {
    const byProp = new Map<number, Spot[]>();
    for (const p of list) byProp.set(p.propId, [...(byProp.get(p.propId) ?? []), p]);
    const groups = [...byProp.values()];
    const out: Spot[] = [];
    for (let i = 0; out.length < list.length; i++) for (const g of groups) if (g[i]) out.push(g[i]);
    return out;
  };
  const storeSpots = of(["chest", "jars", "crate", "sacks", "shelf", "dresser"]).flatMap(stands);
  // The piece's cell nearest where someone can stand to use it.
  const cellOf = (spots: Spot[]) => {
    const q = props.find((p) => p.id === spots[0]?.propId);
    if (!q) return;
    const clamp = (v: number, lo: number, n: number) => Math.min(Math.max(v, lo), lo + n - 1);
    return at(clamp(spots[0].x - ROOM_ORIGIN, q.x, q.w), clamp(spots[0].y - ROOM_ORIGIN, q.y, Math.max(1, q.d)));
  };
  const cell = (s?: Spot) => s && { x: s.x, y: s.y };
  // The pieces the household's bed, chest and work objects sit on stay put;
  // worksite craft stations stay loose/reachable in `furniture` so players can operate them.
  const station = work[0];
  const isWorksite = !!profile.uses?.some((u) => u.startsWith("worksite.") || u.startsWith("farm.") || u === "works");
  const bound = new Set([
    beds[0]?.propId,
    isWorksite || station?.kind === "nestbox" || station?.kind === "stall" ? undefined : station?.propId,
    isWorksite ? undefined : storeSpots[0]?.propId,
  ]);
  for (const q of props) if (loose(q) && bound.has(q.id)) for (let y = q.y; y < q.y + Math.max(1, q.d); y++) for (let x = q.x; x < q.x + q.w; x++) floor.delete(key(at(x, y)));
  const canReach = (q: Prop) => {
    const p = at(q.x, q.y), qw = q.w, qd = Math.max(1, q.d);
    for (let x = p.x - 1; x <= p.x + qw; x++)
      for (let y = p.y - 1; y <= p.y + qd; y++)
        if ((x < p.x || x >= p.x + qw) !== (y < p.y || y >= p.y + qd) && walk.has(`${x},${y}`)) return true;
    return false;
  };
  const furniture = props
    .filter((q) => {
      if (bound.has(q.id)) return false;
      if (BUILTIN_PROPS[q.kind]) return canReach(q);
      if (q.kind === "fixture" && q.item && FIXTURE_PROPS[q.item]) return canReach(q);
      const rs = plan.rooms[q.room ?? 0]?.styles ?? params.styles;
      if (q.kind === "mainframe" || q.kind === "furnace" || (q.kind === "fixture" && (rs.fixture === "press" || ["bread", "apothecary", "fine", "timber", "tools"].includes(rs.stock ?? "")))) return canReach(q);
      if (q.kind === "cat" || (q.kind === "machine" && MACHINE_PROPS[rs.machine ?? ""])) return canReach(q);
      return loose(q) || ((q.wall && (WALL_FURNITURE.includes(q.kind) || q.kind === "dresser")) && canReach(q));
    })
    .map((q) => {
      const rs = plan.rooms[q.room ?? 0]?.styles ?? params.styles;
      const wallDef = q.kind === "mainframe"
        ? (rs.mainframe === "switchgear" && rs.machine === "still" ? "room-still" : WALL_MACHINES[rs.mainframe ?? ""])
        : q.kind === "furnace"
          ? (rs.furnace === "potterykiln" ? "room-pottery-kiln" : rs.furnace === "glasskiln" ? "room-glass-kiln" : rs.furnace === "limekiln" ? "room-lime-kiln" : rs.machine === "retort" ? "room-retort" : rs.machine === "kiln" ? "room-kiln" : "room-foundry")
          : q.kind === "vat"
            ? (rs.vat === "tanpit" ? "room-tan-pit" : rs.vat === "boiler" ? "room-boiler" : undefined)
            : q.kind === "counter"
              ? (rs.counter === "apothecary" || rs.counter === "utility" ? "room-apothecary-bench" : rs.counter === "oilpress" ? "room-oil-press" : rs.counter === "papermill" ? "room-paper-vat" : rs.counter === "sugarpress" ? "room-sugar-press" : rs.counter === "minehoist" ? "room-mine-hoist" : rs.counter === "joinery" ? "room-carpentry-bench" : rs.counter === "shipyard" ? "room-shipyard-bench" : rs.counter === "mason" ? "room-mason-bench" : rs.counter === "dairy" ? "room-dairy-bench" : rs.counter === "thresh" ? "room-thresh-floor" : rs.counter === "graincontrol" ? "room-grain-control" : rs.counter === "nursery" ? "room-nursery-bench" : rs.counter === "sluice" ? "room-sluice-gate" : rs.counter === "marketscale" ? "room-market-scale" : rs.counter === "marketauction" ? "room-market-auction" : rs.counter === "markettea" ? "room-market-tea" : undefined)
              : q.kind === "fixture" && !q.item
                ? (rs.fixture === "press" ? "room-type-case" : rs.stock === "bread" ? "room-bread-oven" : rs.stock === "apothecary" ? "room-apothecary-bench" : rs.stock === "fine" ? "room-clockmaker-bench" : rs.stock === "timber" ? "room-carpentry-bench" : rs.stock === "tools" ? "room-anvil" : undefined)
                : undefined;
      return {
        propId: q.id,
        def: (q.kind === "fixture" && q.item ? FIXTURE_PROPS[q.item] : undefined) ?? wallDef ?? (q.kind === "fixture" && rs.fixture === "press" ? "room-type-case" : undefined) ?? BUILTIN_PROPS[q.kind] ?? (q.kind === "machine" ? MACHINE_PROPS[rs.machine ?? ""] ?? "room-terminal" : q.kind === "desk" && rs.desk === "clinic" ? "room-clinic-desk" : q.kind === "desk" && rs.desk === "computer" ? "room-computer" : q.kind === "desk" && rs.desk === "typewriter" ? "room-typewriter" : q.kind === "desk" && rs.desk === "desk-high" ? "room-ledger-desk" : q.kind === "stool" && rs.stool === "chair" ? "room-chair" : q.kind === "stock" && DRAWERS.test(rs.stock ?? "") ? "room-drawers" : FURNITURE[q.kind]!),
        pos: at(q.x, q.y),
        size: [q.w, Math.max(1, q.d)] as [number, number],
      };
    })
    .filter((f) => !!f.def);
  const locks = new Set(building.doorways.filter((dw) => dw.private).flatMap((dw) => dw.cells.map(([x, y]) => key(at(x, y)))));
  const backroom = building.backroom ? { id: building.backroom.id, label: building.backroom.label, note: building.backroom.note } : undefined;
  const backroomStaff: InteriorProfile["staff"] = building.backroom?.staff?.length
    ? building.backroom.staff.map((st) => ({
        work: st.work,
        role: st.role,
        doing: st.doing,
        sex: st.sex,
        roomLabel: building.backroom!.label,
        spot: st.spot ?? "stage",
        hours: st.hours ?? [0, 24] as [number, number],
      }))
    : undefined;
  const staff = profile.staff || backroomStaff ? [...(profile.staff ?? []), ...(backroomStaff ?? [])] : undefined;
  return {
    profileId: profile.id,
    shopKind: profile.shopKind,
    params,
    regulars: profile.regulars,
    staff,
    play,
    films,
    stage,
    backroom,
    institution: profile.institution,
    observance: profile.observance && {...profile.observance,tradition: place.worshipSchool ?? sanctuaryAt(place)?.faith ?? profile.observance.tradition},
    plan,
    rooms: building.rooms,
    locks,
    props,
    walk,
    floor,
    furniture,
    exit,
    entry,
    beds: spread(beds),
    work,
    craft,
    fire: spread(fire),
    seats: spread(seats),
    store: cellOf(storeSpots) ?? cell(seats[0]) ?? cell(fire[0]) ?? entry,
    bedCell: cellOf(beds) ?? cell(seats[0]) ?? cell(fire[0]) ?? entry,
    workCell: cellOf(work) ?? cell(fire[0]) ?? cell(seats[0]) ?? entry,
    benchCell: cellOf(craft) ?? cellOf(fixtures.filter(p => !props[p.propId].item)),
  };
}

export function roomAt(layout: InteriorLayout | undefined, x: number, y: number) {
  return layout?.rooms.find(b => x >= b.x + ROOM_ORIGIN && x < b.x + b.w + ROOM_ORIGIN &&
    y >= b.y + ROOM_ORIGIN && y < b.y + b.d + ROOM_ORIGIN);
}

/** What the room offers at a cell, most particular first. */
export function spotsAt(room: InteriorLayout, x: number, y: number) {
  const roles: [SpotRole, Spot[]][] = [["bed", room.beds], ["work", room.work], ["fire", room.fire], ["seat", room.seats]];
  return roles.flatMap(([role, list]) => list.filter((s) => s.x === x && s.y === y).map((s) => ({ ...s, role })));
}
