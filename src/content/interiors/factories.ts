import type { InteriorProfile, RoomStaff, RoomTemplate } from "./types";
import { hash } from "../../render/interiors/room";

/**
 * The works of an industrial-age town: spacious multi-room factory halls from
 * 17th-century manufactories and Victorian mills to 20th-century power
 * stations, oil refineries, steelworks, gasworks and cement plants.
 */
type Works = {
  machine: string;
  label: string;
  from: number;
  to?: number;
  weight: number;
  match?: RegExp;
  floor: "plank" | "flag" | "terrazzo";
  size: [number, number];
  console?: string;
  officeLabel: string;
  storeLabel: string;
  staffWork: string;
  staffRole: string;
  staffDoing: string;
  note: string;
};
const WORKS: Works[] = [
  { machine: "turbine", label: "Clean-room and server hall", from: 1995, to: 2060, weight: 0.4, match: /clean-room|data|fab|solar|semiconductor/, floor: "terrazzo", size: [22, 15], console: "switchgear",
    officeLabel: "Operations & Telemetry Room", storeLabel: "Clean-Room Parts & Rack Store", staffWork: "engineer", staffRole: "Clean-room engineer", staffDoing: "checking the solar and cooling load",
    note: "A contemporary clean-room and server campus: bright terrazzo aisles, sealed processing bays, rooftop solar switchgear telemetry, and an operations office." },
  { machine: "turbine", label: "Turbine hall", from: 1882, to: 2060, weight: 0.6, match: /power|generat|electr|turbine/, floor: "terrazzo", size: [22, 15], console: "switchgear",
    officeLabel: "Control & Dispatch Office", storeLabel: "Switchgear & Tool Store", staffWork: "engineer", staffRole: "Turbine engineer", staffDoing: "checking the steam gauges",
    note: "A thermal power station turbine hall: giant steel steam-turbine generators along a concrete walkway, tall iron-mullioned clerestory windows, and a panoramic switchgear and synchroscope board at the head." },
  { machine: "still", label: "Control and pump house", from: 1910, to: 2060, weight: 0.5, match: /refin|petro|oil|distill|chemical/, floor: "terrazzo", size: [22, 15], console: "switchgear",
    officeLabel: "Testing Lab & Log Office", storeLabel: "Valve & Pipe Store", staffWork: "oil-worker", staffRole: "Refinery operator", staffDoing: "reading column pressures",
    note: "A refinery pump and control house: pressurized transfer-pump skids, red handwheel gate valves, a panoramic mimic-diagram telemetry board, and an adjoining sample-testing office." },
  { machine: "retort", label: "Retort house", from: 1812, to: 1975, weight: 0.5, match: /gasworks|gas|coke/, floor: "flag", size: [22, 15],
    officeLabel: "Governor & Meter Room", storeLabel: "Coal & Coke Store", staffWork: "boilermaker", staffRole: "Gasworks stoker", staffDoing: "tending the coal retorts",
    note: "A town gasworks retort house: iron-bound brick benches of horizontal coal-gas retorts glowing at the mouth, tall ascension pipes, and an adjoining meter and governor office." },
  { machine: "kiln", label: "Grain elevator and mill floor", from: 1900, to: 2060, weight: 0.5, match: /grain|elevator|silo|flour/, floor: "terrazzo", size: [22, 15], console: "switchgear",
    officeLabel: "Scale & Grading Office", storeLabel: "Bagging & Sack Bay", staffWork: "mill-worker", staffRole: "Elevator operator", staffDoing: "checking grain chutes and scales",
    note: "A concrete grain elevator workhouse: dust-coated hopper legs, weigh scales, elevator-belt switchgear, and a grading office overlooking the rail siding." },
  { machine: "kiln", label: "Mill and kiln floor", from: 1885, to: 2060, weight: 0.5, match: /cement|kiln|lime/, floor: "terrazzo", size: [22, 15],
    officeLabel: "Quarry & Dispatch Office", storeLabel: "Bagging & Sack Bay", staffWork: "lime-burner", staffRole: "Kiln burner", staffDoing: "watching the clinker firing",
    note: "A cement works grinding and firing floor: ribbed cast-iron tube ball mills on concrete piers, limestone-dusted hoppers, a glowing rotary kiln burner hood, and a bagging bay." },
  { machine: "loom", label: "Weaving shed", from: 1785, weight: 3, match: /weav|cotton|textile|mill/, floor: "plank", size: [20, 14],
    officeLabel: "Overseer's Counting House", storeLabel: "Yarn & Cloth Store", staffWork: "power-loom-weaver", staffRole: "Power-loom weaver", staffDoing: "minding the warps",
    note: "A weaving hall of draw looms or belt-driven power looms in long rows under tall factory windows, with an overseer's counting house and cloth store." },
  { machine: "frame", label: "Spinning room", from: 1770, weight: 2, match: /spin|filature|silk/, floor: "plank", size: [20, 14],
    officeLabel: "Overseer's Office", storeLabel: "Bale & Bobbin Store", staffWork: "mill-worker", staffRole: "Spinner", staffDoing: "piecing broken ends",
    note: "A spinning room of frames and mules after Arkwright and Crompton: long rows of bobbins turning, belted to the shafting overhead." },
  { machine: "lathe", label: "Assembly and machine hall", from: 1915, to: 2060, weight: 1.5, match: /auto|assembly|daylight|chassis|motor/, floor: "terrazzo", size: [22, 15],
    officeLabel: "Production Engineering Office", storeLabel: "Chassis & Tool Crib", staffWork: "machine-operator", staffRole: "Assembly machinist", staffDoing: "machining engine blocks",
    note: "A daylight reinforced-concrete engineering and automobile plant: rows of precision lathes and jigs under tall steel-sash glazing, with an adjoining tool crib and engineering office." },
  { machine: "lathe", label: "Machine shop", from: 1800, to: 2060, weight: 2, match: /engine|machine|tool|lathe|turn/, floor: "plank", size: [20, 14],
    officeLabel: "Draughtsman's Office", storeLabel: "Stock & Tool Crib", staffWork: "machine-operator", staffRole: "Machinist", staffDoing: "turning an iron shaft",
    note: "A turning and engineering shop of treadle, belt-driven engine, or CNC lathes in long rows lit by high factory windows, with a tool crib and draughting room." },
  { machine: "terminal", label: "Freight and logistics floor", from: 1845, to: 2060, weight: 0.6, match: /freight|goods|warehouse|logistics|fulfillment|distribution/, floor: "flag", size: [22, 15],
    officeLabel: "Waybill & Dispatch Office", storeLabel: "Bonded Crate & Pallet Bay", staffWork: "clerk", staffRole: "Freight clerk", staffDoing: "checking waybills and pallets",
    note: "A railway goods shed or modern logistics hub: wide loading bays lined with crated freight, pallets, and a dispatch terminal where shipments are tallied and routed." },
  { machine: "moulds", label: "Foundry", from: 1709, to: 2050, weight: 1.5, match: /foundr|iron|steel|smelt/, floor: "flag", size: [22, 15],
    officeLabel: "Weigh & Tally Office", storeLabel: "Pattern & Coke Store", staffWork: "ironworker", staffRole: "Foundryman", staffDoing: "skimming molten iron",
    note: "A foundry and steelworks casting hall: a towering iron-banded furnace hearth tapped into runners, wide sand-mould casting beds, and a pattern shop." },
  { machine: "press", label: "Printing works", from: 1800, to: 2050, weight: 1, match: /print|press/, floor: "plank", size: [20, 14],
    officeLabel: "Proofreader's Desk", storeLabel: "Paper & Ink Store", staffWork: "printer", staffRole: "Compositor", staffDoing: "setting lines of type",
    note: "A printing works of type cases, composing frames and iron presses, lit by tall factory windows, with an adjoining paper store and proofreader's office." },
];

const made = new Map<string, InteriorProfile>();
export function factoryFor(name: string, year: number, seed: number): InteriorProfile {
  const fits = WORKS.filter((w) => year >= w.from);
  const named = fits.find((w) => w.match?.test(name.toLowerCase()));
  const current = fits.filter((w) => year <= (w.to ?? 1960));
  const pool = current.length ? current : fits;
  let roll = hash(seed, 3, 11) * pool.reduce((n, w) => n + w.weight, 0);
  const works = named ?? pool.find((w) => (roll -= w.weight) < 0) ?? pool[0] ?? WORKS[4];
  const machine = works.machine === "terminal"
    ? (year >= 1970 ? "terminal" : year >= 1890 ? "typewriter" : "desk-high")
    : works.machine;
  const modern = machine === "turbine" || machine === "still" || machine === "kiln" || machine === "terminal";
  const key = `${works.label}:${machine}:${year >= 1950 ? 2 : year >= 1880 ? 1 : 0}`;
  const known = made.get(key);
  if (known) return known;
  const end = works.to ?? 1960;
  const wallLook = modern ? "plaster" : "brick";
  const clockStyle = year >= 1900 ? { clock: "wall" } : {};
  const rooms: RoomTemplate[] = [
    {
      id: "hall",
      label: works.label,
      role: "entry",
      size: works.size,
      program: "works",
      windowStyle: "glazed",
      windows: 6,
      furnish: ["clock", "crate", "sacks"],
      styles: { window: "factory", ...clockStyle, machine, ...(works.console ? { mainframe: works.console } : {}) },
    },
    {
      id: "office",
      label: works.officeLabel,
      role: "hall",
      size: [9, 7],
      program: "passage",
      windowStyle: "glazed",
      windows: 2,
      furnish: ["desk", "stool", "shelf", "clock", ...(year >= 1928 ? ["radio" as const] : ["lantern" as const])],
      styles: { window: "factory", ...clockStyle, desk: year >= 1990 ? "computer" : year >= 1890 ? "typewriter" : "desk-high", shelf: "bookcase" },
    },
    {
      id: "store",
      label: works.storeLabel,
      role: "store",
      size: [9, 7],
      program: "passage",
      windowStyle: "glazed",
      windows: 1,
      furnish: ["crate", "sacks", "shelf", "counter", "broom"],
      styles: { window: "factory", counter: "utility" },
    },
  ];
  const staff: RoomStaff[] = [
    { work: works.staffWork, role: works.staffRole, doing: works.staffDoing, room: "entry", spot: "seat", count: 3, hours: [6, 20] },
    { work: "clerk", role: "Foreman", doing: "checking the shift log", room: "hall", spot: "work", count: 1, hours: [7, 19] },
  ];
  const profile: InteriorProfile = {
    id: `works-${machine}`,
    uses: ["works"],
    program: "works",
    regulars: { hours: [6, 20], fill: 0.7 },
    staff,
    rooms,
    styles: { window: "factory", ...clockStyle, machine, ...(works.console ? { mainframe: works.console } : {}) },
    label: works.label,
    region: "Industrial world",
    period: `${works.from} – ${end >= 2050 ? "present" : end}`,
    when: { start: { year: works.from }, end: { year: end } },
    basis: "documented",
    note: works.note,
    shapes: ["rect"],
    size: works.size,
    door: "door",
    windowStyle: "glazed",
    fire: "none",
    smokehole: false,
    seating: "chair",
    sleep: "none",
    trades: ["household"],
    furnish: ["clock", "crate", "sacks"],
    looks: [
      { wall: wallLook, dado: modern ? "brick" : undefined, floor: works.floor, wear: 0.5, soot: modern ? 0.22 : 0.55, windows: 6 },
      { wall: wallLook, dado: modern ? "brick" : undefined, floor: works.floor, wear: 0.35, soot: modern ? 0.16 : 0.4, windows: 6 },
      { wall: "plaster", dado: "brick", floor: works.floor, wear: 0.25, soot: 0.18, windows: 6 },
    ],
    colorways: modern
      ? [
          { name: "Concrete and enamel", wall: "#96a0a6", trim: "#2d373f", floor: "#6c7276", wood: "#4c565e", accent: "#2d6d66" },
          { name: "Turbine tile and steel", wall: "#a8b0ae", trim: "#2a343a", floor: "#787e7c", wood: "#52585c", accent: "#3a5c78" },
        ]
      : [
          { name: "Soot and brick", wall: "#8a4a36", trim: "#2a2420", floor: "#6a5a48", wood: "#5a4030", accent: "#3a4a5a" },
          { name: "Limewashed mill", wall: "#c6beb0", trim: "#383430", floor: "#786854", wood: "#5a4632", accent: "#5a2a2a" },
        ],
  };
  made.set(key, profile);
  return profile;
}
