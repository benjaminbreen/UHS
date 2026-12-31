import { formatHistoricalYear } from "../../core/calendar";
import type { InteriorProfile, Look, RoomStaff, RoomTemplate } from "./types";
import { worksiteProfiles } from "../settlements/worksites";
import { FARM_COMPLEXES, type FarmComplexId } from "../agriculture/complexes";
import { factoryFor } from "./factories";

const made = new Map<string, InteriorProfile>();
export function worksiteInterior(use: string, home: InteriorProfile, year?: number): InteriorProfile | undefined {
  const store = use.endsWith("-store"), id = use.slice(9).replace(/-store$/, "");
  const site = worksiteProfiles.find(p => p.id === id);
  if (!site) return;
  const y = year ?? site.scope.years[0];
  const key = site.kind === "factory" ? `${use}-${home.id}-${y >= 1950 ? 2 : y >= 1880 ? 1 : 0}` : `${use}-${home.id}`;
  if (made.has(key)) return made.get(key);
  const hospital = site.kind === "hospital" && !store;
  const inn = !!site.inn && !store;
  const period = `${formatHistoricalYear(site.scope.years[0])} – ${formatHistoricalYear(site.scope.years[1]-1)}`;
  const when = { start: { year: site.scope.years[0] }, end: { year: site.scope.years[1]-1 } };
  if (site.kind === "factory" && !store) {
    const seed = [...site.id].reduce((h, c) => ((h * 31 + c.charCodeAt(0)) | 0), 7) >>> 0;
    const base = factoryFor(site.id.includes("filature") ? "Silk filature" : site.label, Math.max(y, site.scope.years[0]), seed);
    const staff = site.id.includes("filature") && base.staff?.length
      ? [{ ...base.staff[0], role: "Silk reeler", doing: "reeling silk cocoons" }, ...base.staff.slice(1)]
      : base.staff;
    const pr: InteriorProfile = {
      ...base, id: key, label: site.label, uses: [use], period, when, basis: site.basis, note: site.note, staff,
    };
    made.set(key, pr);
    return pr;
  }
  const mat = (hospital ? site.ward?.bedding : site.inn?.bedding) === "mat";
  const pr: InteriorProfile = {
    ...home, id: key, label: store ? site.outbuilding.label : site.label,
    period, when,
    uses: [use], basis: site.basis, note: site.note, shapes: ["rect"],
    size: [12,10], rooms: undefined, program: hospital || inn ? undefined : "passage", sleep: "none",
    fire: inn && site.inn ? site.inn.fire : "none", smokehole: false, pole: false,
    trades: inn ? ["host"] : ["household"],
    kits: {household:[]}, clutter: inn ? ["cup", "bowl", "book"] : [], regulars: undefined,
    furnish: site.kind === "mill" ? ["quern","sacks","crate","basket","lamp"] : ["table","crate","lamp"],
    styles: hospital ? { bed: "linen", shelf: mat ? "tansu" : "open" }
      : inn ? { shelf: mat ? "tansu" : "open", ...(mat ? { screen: "privacy" } : {}) }
      : {},
  };
  if (site.revision) {
    pr.furnish = store ? ["shelf","crate","basket","lamp"] :
      site.kind === "boatyard" ? ["table","shelf","crate","lamp"] :
      site.kind === "pottery" ? ["throw","shelf","jars","table","lamp"] :
      ["table","basin","jars","crate","lamp"];
    pr.styles = {shelf:"open"};
  }
  if (site.kind === "factory" && store) {
    pr.windowStyle = "glazed";
    pr.furnish = ["shelf", "crate", "sacks", "clock", "lamp"];
    pr.styles = { window: "factory", shelf: "open", ...(y >= 1900 ? { clock: "wall" } : {}) };
  }
  if (site.kind === "mine" && !store) {
    pr.looks = pr.looks.map((l): Look=>({...l,wall:"stone",floor:"earth",windows:0,wear:.7,soot:.1,furnish:[]})) as InteriorProfile["looks"];
    pr.windowStyle = "none";
  } else pr.looks = pr.looks.map((l): Look=>({...l,furnish:[],
    ...(hospital && site.ward ? {wall:site.ward.wall,floor:site.ward.floor,windows:4,soot:0,wear:.25} : {}),
    ...(inn && site.inn ? {wall:site.inn.wall,floor:site.inn.floor,windows:3,soot:.08,wear:.2} : {}),
  })) as InteriorProfile["looks"];
  // Spacious multi-room pre-industrial workshops with interactive cultural craft stations.
  if (!hospital && !inn && !store) {
    const k = site.kind;
    type Kit = { hall: InteriorProfile["furnish"]; store: InteriorProfile["furnish"]; styles?: InteriorProfile["styles"]; work: string; role: string; doing: string; storeLabel: string };
    const kit: Kit | undefined =
      k === "mill" ? { hall: ["quern", "quern", "sacks", "sacks", "crate", "basket", "lamp"], store: ["sacks", "crate", "basket", "counter", "broom"], work: "miller", role: "Miller", doing: "minding the millstones", storeLabel: "Flour & Grain Store" }
      : ["pottery", "brickworks", "limeworks", "glassworks", "charcoal"].includes(k)
        ? { hall: ["furnace", ...(k === "pottery" ? ["throw" as const, "claybin" as const, "potrack" as const] : ["crate" as const, "sacks" as const]), "firewood", "jars", "lamp"], store: ["shelf", "jars", "crate", "sacks", "broom"], styles: { furnace: k === "pottery" ? "potterykiln" : k === "glassworks" ? "glasskiln" : "limekiln", shelf: "open" }, work: k === "glassworks" ? "glassblower" : k === "pottery" ? "potter" : k === "brickworks" ? "brickmaker" : "lime-burner", role: k === "glassworks" ? "Glassblower" : k === "pottery" ? "Potter" : "Kiln burner", doing: "tending the kiln", storeLabel: k === "pottery" ? "Drying & Glaze Shed" : "Fuel & Stock Shed" }
      : ["forge", "foundry"].includes(k)
        ? { hall: ["furnace", "anvil", "anvil", "firewood", "crate", "sacks", "lamp"], store: ["sacks", "crate", "shelf", "broom"], styles: { furnace: "foundry", shelf: "open" }, work: k === "foundry" ? "ironworker" : "smith", role: k === "foundry" ? "Smelter" : "Smith", doing: "working the bellows", storeLabel: "Charcoal & Ore Store" }
      : ["dyehouse", "fullery", "tannery", "soapworks", "saltworks", "brewhouse"].includes(k)
        ? { hall: ["vat", "vat", "vat", "basin", "jars", ...(k === "dyehouse" ? ["potrack" as const] : []), ...(k === "tannery" ? ["hides" as const] : ["bolts" as const]), "firewood", "lamp"], store: ["jars", "crate", "sacks", ...(k === "tannery" ? ["hides" as const] : ["bolts" as const]), "broom"], styles: { vat: k === "dyehouse" ? "dyevat" : k === "fullery" || k === "tannery" ? "tanpit" : "boiler" }, work: k === "tannery" ? "tanner" : k === "dyehouse" ? "dyer" : k === "fullery" ? "fuller" : k === "brewhouse" ? "brewer" : k === "saltworks" ? "salt-worker" : "soap-boiler", role: k === "tannery" ? "Tanner" : k === "dyehouse" ? "Dyer" : k === "fullery" ? "Fuller" : "Boiler hand", doing: "stirring the vats", storeLabel: "Drying & Curing Room" }
      : ["oilpress", "papermill", "sugarworks", "mine"].includes(k)
        ? { hall: ["counter", ...(k === "sugarworks" ? ["vat" as const] : []), ...(k === "papermill" ? ["vat" as const, "scrolls" as const] : ["jars" as const]), "sacks", "crate", "lantern"], store: ["sacks", "crate", "jars", "shelf", "broom"], styles: { counter: k === "oilpress" ? "oilpress" : k === "papermill" ? "papermill" : k === "sugarworks" ? "sugarpress" : "minehoist", ...(k === "sugarworks" || k === "papermill" ? { vat: "boiler" } : {}), shelf: "open" }, work: k === "mine" ? "miner" : k === "oilpress" ? "oil-presser" : k === "sugarworks" ? "sugar-boiler" : "craftsperson", role: k === "mine" ? "Miner" : k === "papermill" ? "Papermaker" : "Press hand", doing: k === "mine" ? "working the ore hoist" : "working the press", storeLabel: k === "mine" ? "Ore & Tool Shed" : "Cask & Stock Store" }
      : ["weaving", "sericulture", "ropewalk"].includes(k)
        ? { hall: ["loom", "loom", "spinwheel", ...(k === "sericulture" ? ["vat" as const] : []), "bolts", "basket", "lamp"], store: ["bolts", "basket", "shelf", "crate", "broom"], styles: { ...(k === "sericulture" ? { vat: "boiler" } : {}), shelf: "open" }, work: k === "sericulture" ? "silk-farmer" : k === "ropewalk" ? "rope-maker" : "weaver", role: k === "sericulture" ? "Silk reeler" : "Weaver", doing: "working the loom", storeLabel: "Yarn & Cloth Store" }
      : k === "plantation"
        ? site.id.includes("indigo")
          ? { hall: ["vat", "vat", "vat", "basin", "crate", "sacks", "lamp"], store: ["crate", "sacks", "jars", "broom"], styles: { vat: "dyevat" }, work: "indigo-worker", role: "Indigo worker", doing: "beating the indigo vats", storeLabel: "Indigo Drying House" }
          : { hall: ["counter", "crate", "sacks", "basket", "lantern"], store: ["crate", "sacks", "shelf", "broom"], styles: { counter: "oilpress", shelf: "open" }, work: "tobacco-worker", role: "Tobacco hand", doing: "prizing leaf into hogsheads", storeLabel: "Curing & Packing Shed" }
      : ["boatyard", "carpentry", "stoneworks"].includes(k)
        ? { hall: ["counter", "anvil", "crate", "sacks", "firewood", "lamp"], store: ["crate", "sacks", "shelf", "broom"], styles: { counter: k === "boatyard" ? "shipyard" : k === "stoneworks" ? "mason" : "joinery", shelf: "open" }, work: k === "stoneworks" ? "mason" : k === "boatyard" ? "shipwright" : "carpenter", role: k === "stoneworks" ? "Mason" : k === "boatyard" ? "Shipwright" : "Joiner", doing: k === "stoneworks" ? "dressing ashlar stone" : k === "boatyard" ? "caulking hull timbers" : "planing timber joints", storeLabel: k === "stoneworks" ? "Stone & Tool Shed" : "Timber & Tool Shed" }
      : undefined;
    if (kit) {
      pr.size = [16, 12];
      pr.furnish = kit.hall;
      pr.styles = { ...pr.styles, ...(kit.styles ?? {}) };
      pr.regulars = { hours: [6, 19], fill: 0.45 };
      pr.staff = [
        { work: kit.work, role: kit.role, doing: kit.doing, room: "entry", spot: "work", count: 2, hours: [6, 19] },
      ];
      pr.rooms = [
        { id: "workfloor", label: site.label, role: "entry", size: [16, 12], program: "passage", furnish: kit.hall, styles: pr.styles },
        { id: "store", label: kit.storeLabel, role: "store", size: [8, 6], program: "passage", furnish: kit.store, styles: { shelf: "open" } },
      ];
    }
  }
  if (inn && site.inn) {
    const { plan, rooms: count = 2, bedding, fire, seating, modern, endowment } = site.inn;
    pr.door = "door";
    pr.seating = seating;
    pr.regulars = { hours: [17, 23], fill: 0.3 };
    pr.windowStyle = site.inn.wall === "shoji" ? "shoji" : modern ? "glazed" : pr.windowStyle;
    pr.institutionPlan = plan === "court" ? "court" : plan === "corridor" ? "corridor" : "passage";
    if ((plan === "hall" || plan === "corridor") && !mat && !modern) {
      pr.colorways = [
        { name: "Hearth oak", wall: "#d7c3a1", trim: "#5e3d28", floor: "#8c5c38", wood: "#694025", accent: "#a33c32" },
        { name: "Lantern amber", wall: "#d8cbb0", trim: "#4f3a2c", floor: "#7e5534", wood: "#5c3b24", accent: "#396172" },
      ];
    } else if (modern) {
      pr.colorways = [
        { name: "Velvet lobby", wall: "#dfd6c4", trim: "#5b4234", floor: "#8a5a44", wood: "#5e3d2a", accent: "#8c3737" },
        { name: "Grand sage", wall: "#dcdcd0", trim: "#4e5c52", floor: "#7c654d", wood: "#5b4331", accent: "#3f6a5c" },
      ];
    }
    // Only European/Mediterranean/Colonial/East Asian drinking-hall inns have a taproom bar with casks.
    // Endowed caravanserais, dharamshalas, tambos & zongos have a hospitality gathering hall (no ale barrels);
    // modern hotels have a reception desk lobby.
    const taproom = !modern && endowment === "paid" && site.kind !== "caravanserai" && site.id !== "maghreb-funduq";
    const chamber = (i: number): RoomTemplate => ({
      id: `guest-${i}`,
      label: count > 1 ? `Guest chamber ${i + 1}` : "Guest chamber",
      role: "sleep",
      size: [9, 8],
      sleep: bedding,
      program: "inn",
      fire: "none",
      furnish: modern
        ? ["clock", "frame", "lamp", "plant"]
        : mat
          ? ["scrolls", "lantern", "chest", "basket"]
          : ["frame", "lamp", "chest", "shelf"],
      clutter: ["cup", "book"],
    });
    const common: RoomTemplate = {
      id: "common",
      label: modern ? "Hotel lobby" : taproom ? (mat ? "Front hall" : "Common room") : "Hospitality hall",
      role: "entry",
      size: plan === "court" ? [11, 8] : [14, 9],
      program: modern ? "shop" : taproom ? "serve" : "gather",
      fire,
      seating,
      ...(modern ? { styles: { shopcounter: "teller" } } : {}),
      furnish: modern
        ? ["clock", "frame", "armchair", "plant", "lamp", "lamp", "rug"]
        : taproom
          ? mat
            ? ["tally", "lantern", "lantern", "frame", "jars", "cat"]
            : ["tankards", "tally", "clock", "frame", "plates", "lamp", "rug", "cat"]
          : ["divan", "lantern", "lantern", "jars", "plates", "rug", "sacks"],
      clutter: ["cup", "cup", "bowl", "book"],
    };
    const court: RoomTemplate = {
      id: "court",
      label: "Inn courtyard",
      role: "entry",
      size: [11, 9],
      shapes: ["courtyard"],
      styles: { pole: "stone" },
      program: "passage",
      fire: fire === "firepit" ? "firepit" : "none",
      furnish: ["basin", "bench", "lantern", "lantern", "jars", "sacks"],
    };
    const privateRoom = (i: number): RoomTemplate => ({
      id: `room-${i + 1}`,
      label: `Room ${i + 1}`,
      role: "sleep",
      size: [6, 5],
      sleep: bedding,
      program: "inn",
      fire: "none",
      furnish: modern
        ? ["frame", "lamp"]
        : mat
          ? ["scrolls", "lantern"]
          : ["frame", "lamp"],
      clutter: ["cup", "book"],
    });
    const hallway: RoomTemplate = {
      id: "hallway",
      label: modern ? "Hotel corridor" : mat ? "Guest gallery" : "Inn hallway",
      role: "hall",
      size: [18, 4],
      sleep: "none",
      program: "corridor",
      fire: "none",
      windows: 0,
      furnish: modern
        ? ["frame", "plant", "bench", "lamp"]
        : mat
          ? ["scrolls", "lantern", "plant"]
          : ["frame", "clock", "bench", "lamp"],
    };
    const parlour: RoomTemplate = {
      id: "parlour",
      label: modern ? "Upper lounge" : mat ? "Tea landing" : "Guest parlour",
      role: "hall",
      size: [6, 5],
      sleep: "none",
      program: "passage",
      fire: "none",
      furnish: modern
        ? ["armchair", "plant", "frame", "lamp"]
        : mat
          ? ["lowtable", "cushions", "scrolls", "lantern"]
          : ["table", "stool", "frame", "lamp"],
    };
    const linen: RoomTemplate = {
      id: "linen",
      label: modern ? "Linen & baggage room" : "Linen store",
      role: "store",
      size: [6, 5],
      sleep: "none",
      program: "passage",
      fire: "none",
      furnish: ["shelf", "chest", "basket", "lamp"],
    };
    const chambers = Array.from({ length: plan === "court" ? Math.max(3, count) : count }, (_, i) =>
      plan === "corridor" ? privateRoom(i) : chamber(i),
    );
    pr.rooms = plan === "court"
      ? [court, chambers[0], common, chambers[1], chambers[2]]
      : plan === "corridor"
        ? [{ ...common, size: [10, 7] }, hallway, parlour, ...chambers, linen]
        : [common, ...chambers];
  }
  if (hospital && site.ward) {
    pr.institution = "hospital";
    const { plan, cells, bedding } = site.ward;
    const modern = site.id === "modern-ward";
    const pavilion = site.id === "pavilion-hospital";
    const bimaristan = site.id === "bimaristan";
    const chapelHall = site.id === "european-infirmary" || site.id === "roman-xenodochium";
    pr.regulars = {hours: [7,19], fill: 0};
    pr.door = "door";
    pr.windowStyle = mat ? "shoji" : modern || pavilion ? "glazed" : pr.windowStyle;
    pr.institutionPlan = plan === "court" ? "court" : "passage";
    if (modern) {
      pr.styles = { bed: "clinical", shelf: "linen", clock: "wall", counter: "utility", desk: "clinic", screen: "privacy" };
      pr.colorways = [
        { name: "Sea green", wall: "#e3e5d8", trim: "#638581", floor: "#a6b9b4", wood: "#aaa18b", accent: "#488884" },
        { name: "Ward blue", wall: "#e3e5df", trim: "#678392", floor: "#b9c5c6", wood: "#a59682", accent: "#537f9c" },
      ];
    } else if (pavilion) {
      pr.styles = { bed: "linen", shelf: "linen", clock: "wall", counter: "apothecary", desk: "clinic", screen: "privacy" };
      pr.colorways = [
        { name: "Nightingale cream", wall: "#ebe5d4", trim: "#4b5a58", floor: "#9e8566", wood: "#6e523a", accent: "#3f6a6c" },
        { name: "Hospital sage", wall: "#dfe4da", trim: "#43534c", floor: "#988264", wood: "#684e36", accent: "#4e6d60" },
      ];
    } else {
      pr.styles = { ...pr.styles, counter: "apothecary", desk: "clinic" };
    }
    const work: RoomTemplate = {
      id: "prep",
      label: modern ? "Nursing station & dispensary" : pavilion ? "Treatment room & dispensary" : "Dispensary & preparation room",
      role: "work",
      size: [9, 7],
      program: "passage",
      styles: { counter: modern ? "utility" : "apothecary", desk: "clinic" },
      furnish: modern
        ? ["basin", "shelf", "counter", "desk", "clock"]
        : ["basin", "shelf", "counter", "desk", "jars", "basket"],
    };
    const ward = (i: number): RoomTemplate => ({
      id: `ward-${i}`, label: cells ? "Patient room " + (i+1) : plan === "hall" ? "Infirmary hall" : "Ward " + (i+1),
      role: "ward", size: cells ? [6,6] : [12,11], sleep: bedding, program: cells ? "passage" : "ward",
      furnish: modern || pavilion ? ["clock","basin","lamp"] : chapelHall ? ["basin","lamp","shrine","tapers"] : ["basin","lamp"],
    });
    const entry: RoomTemplate = {
      id: "entrance",
      label: bimaristan ? "Bimaristan fountain court" : plan === "court" ? "Hospital courtyard" : "Ward corridor",
      role: "entry",
      ...(plan === "court" ? { styles: { pole: "stone", ...(bimaristan ? { fountain: "pool" } : {}) } } : {}),
      ...(bimaristan ? { looks: [{ wall: "taqcheh", dado: "zellige", floor: "tile" }, { wall: "taqcheh", dado: "zellige", floor: "tile" }, { wall: "taqcheh", dado: "zellige", floor: "tile" }] } : {}),
      size: plan === "court" ? [12,11] : [14,5],
      shapes: [plan === "court" ? "courtyard" : "rect"],
      program: "passage",
      furnish: modern || pavilion ? ["bench","clock","plant"] : bimaristan ? ["bench","plant","plant","lantern"] : ["bench","lantern"],
    };
    const rooms = Array.from({length: cells ?? (plan === "hall" ? 1 : 2)}, (_, i) => ward(i));
    pr.rooms = plan === "hall" ? [rooms[0], work, {id:"store",label:"Linen & herb store",role:"store",size:[7,6],program:"passage",furnish:["shelf","chest","basket","jars"]}]
      : [entry, rooms[0], work, ...rooms.slice(1)];
  }
  made.set(key,pr);
  return pr;
}

const farmMade = new Map<string, InteriorProfile>();
export function farmComplexInterior(id: string, home: InteriorProfile): InteriorProfile | undefined {
  const spec = FARM_COMPLEXES[id as FarmComplexId];
  if (!spec) return;
  const key = `farm.${id}-${home.id}`;
  if (farmMade.has(key)) return farmMade.get(key);

  type FarmKit = {
    wall: Look["wall"];
    floor: Look["floor"];
    windows: number;
    windowStyle?: InteriorProfile["windowStyle"];
    program?: InteriorProfile["program"];
    size?: [number, number];
    storeSize?: [number, number];
    hallLabel: string;
    storeLabel: string;
    hall: InteriorProfile["furnish"];
    store: InteriorProfile["furnish"];
    styles?: InteriorProfile["styles"];
    storeStyles?: InteriorProfile["styles"];
    work: string;
    role: string;
    doing: string;
    spot?: "work" | "seat";
    extraStaff?: readonly RoomStaff[];
    colorways?: InteriorProfile["colorways"];
  };

  const kits: Record<FarmComplexId, FarmKit> = {
    "tithe-barn": {
      wall: "timber",
      floor: "rushes",
      windows: 2,
      hallLabel: "Threshing floor and bays",
      storeLabel: "Dovecote and grain loft",
      hall: ["counter", "stall", "manger", "sacks", "quern", "crate", "lantern", "cat"],
      store: ["sacks", "nestbox", "basket", "shelf", "broom", "lantern"],
      styles: { counter: "thresh", shelf: "open" },
      work: "farm-hand",
      role: "Farmhand",
      doing: "threshing sheaves on the barn floor",
    },
    fattoria: {
      wall: "stone",
      floor: "tile",
      windows: 3,
      hallLabel: "Oil and wine press hall",
      storeLabel: "Cellar and amphora store",
      hall: ["counter", "casks", "jars", "jars", "sacks", "basket", "lantern", "cat"],
      store: ["casks", "jars", "crate", "shelf", "broom", "lantern"],
      styles: { counter: "oilpress", shelf: "open" },
      work: "farmer",
      role: "Estate cellarer",
      doing: "pressing olives and racking casks",
    },
    "noria-granary": {
      wall: "mud",
      floor: "earth",
      windows: 2,
      windowStyle: "lattice",
      hallLabel: "Granary court and sluice hall",
      storeLabel: "Seed and water-jar store",
      hall: ["counter", "quern", "sacks", "jars", "jars", "basket", "lantern"],
      store: ["jars", "sacks", "basket", "shelf", "broom"],
      styles: { counter: "sluice", shelf: "open" },
      work: "farmer",
      role: "Granary keeper",
      doing: "balancing the irrigation sluice and measuring grain",
    },
    "rice-kura": {
      wall: "plaster",
      floor: "plank",
      windows: 2,
      windowStyle: "lattice",
      hallLabel: "Kura storehouse and hulling floor",
      storeLabel: "Bale and seed room",
      hall: ["counter", "quern", "sacks", "casks", "basket", "lantern", "cat"],
      store: ["sacks", "crate", "shelf", "broom", "lantern"],
      styles: { counter: "thresh", shelf: "tansu" },
      work: "rice-farmer",
      role: "Rice storekeeper",
      doing: "threshing rice panicles and stacking straw bales",
    },
    "andean-qullqa": {
      wall: "stone",
      floor: "earth",
      windows: 2,
      hallLabel: "Qullqa storehouse and acequia weir",
      storeLabel: "Dried tuber and seed room",
      hall: ["counter", "quern", "sacks", "jars", "basket", "lantern"],
      store: ["sacks", "jars", "basket", "shelf"],
      styles: { counter: "sluice", shelf: "open" },
      work: "terrace-farmer",
      role: "Storehouse keeper",
      doing: "regulating the terrace canal and tallying maize",
    },
    "dairy-barn": {
      wall: "timber",
      floor: "plank",
      windows: 4,
      windowStyle: "glazed",
      hallLabel: "Dairy stalls and hay bay",
      storeLabel: "Milk house and feed room",
      hall: ["counter", "stall", "manger", "stall", "sacks", "casks", "lantern", "cat"],
      store: ["basin", "casks", "sacks", "shelf", "clock", "broom", "lamp"],
      styles: { window: "factory", clock: "wall", counter: "dairy", shelf: "open" },
      storeStyles: { window: "factory", clock: "wall", shelf: "open" },
      work: "dairy-farmer",
      role: "Dairy farmer",
      doing: "tending the dairy stalls and churning cream",
      colorways: [
        { name: "Barn timber", wall: "#d4c3a6", trim: "#6b3328", floor: "#866242", wood: "#69462a", accent: "#a3382e" },
      ],
    },
    "ranch-windpump": {
      wall: "timber",
      floor: "plank",
      windows: 3,
      windowStyle: "glazed",
      hallLabel: "Ranch stalls and tack floor",
      storeLabel: "Feed and harness room",
      hall: ["counter", "stall", "manger", "stall", "sacks", "crate", "lantern", "cat"],
      store: ["shelf", "sacks", "crate", "casks", "broom", "lantern"],
      styles: { window: "factory", counter: "dairy", shelf: "open" },
      storeStyles: { window: "factory", shelf: "open" },
      work: "ranch-hand",
      role: "Ranch hand",
      doing: "milking the barn stock and mending tack",
    },
    glasshouse: {
      wall: "brick",
      floor: "tile",
      windows: 5,
      windowStyle: "glazed",
      program: "works",
      size: [18, 12],
      storeSize: [9, 6],
      hallLabel: "Glasshouse conservatory",
      storeLabel: "Potting and boiler room",
      hall: ["plant", "basin", "crate", "lantern", "cat"],
      store: ["table", "jars", "shelf", "firewood", "crate", "broom", "lantern"],
      styles: { window: "factory", machine: "growbed", shelf: "open" },
      storeStyles: { window: "factory", shelf: "open" },
      work: "market-gardener",
      role: "Nursery grower",
      doing: "tending potted seedlings under the glass",
      spot: "seat",
      colorways: [
        { name: "Conservatory white", wall: "#e2e7df", trim: "#4f6b56", floor: "#9e7c64", wood: "#6b5442", accent: "#4e8057" },
      ],
    },
    "grain-bins": {
      wall: "plaster",
      floor: "terrazzo",
      windows: 3,
      windowStyle: "glazed",
      hallLabel: "Machinery and auger control bay",
      storeLabel: "Seed and parts store",
      hall: ["counter", "sacks", "sacks", "crate", "clock", "lamp"],
      store: ["shelf", "crate", "sacks", "casks", "broom", "lamp"],
      styles: { window: "factory", clock: "wall", counter: "graincontrol", shelf: "open" },
      storeStyles: { window: "factory", clock: "wall", shelf: "open" },
      work: "farm-worker",
      role: "Farm operator",
      doing: "checking grain moisture and auger controls",
      colorways: [
        { name: "Steel barn", wall: "#d8dee2", trim: "#3c5448", floor: "#8c9398", wood: "#5d6870", accent: "#3d6e52" },
      ],
    },
    hydroponic: {
      wall: "plaster",
      floor: "terrazzo",
      windows: 6,
      windowStyle: "glazed",
      program: "works",
      size: [18, 12],
      storeSize: [9, 6],
      hallLabel: "Hydroponic grow bay",
      storeLabel: "Climate control and packing room",
      hall: ["clock", "crate", "basin"],
      store: ["counter", "shelf", "crate", "basin", "clock"],
      styles: { window: "factory", clock: "wall", machine: "hydroponic", mainframe: "climate", shelf: "open" },
      storeStyles: { window: "factory", clock: "wall", counter: "utility", shelf: "open" },
      work: "market-gardener",
      role: "Hydroponic grower",
      doing: "balancing nutrient trays under the grow lights",
      spot: "seat",
      extraStaff: [
        { work: "engineer", role: "Climate technician", doing: "checking the dosing pumps and LED timers", room: "store", spot: "work", count: 1, hours: [6, 19] },
      ],
      colorways: [
        { name: "Grow house", wall: "#e4ecea", trim: "#3e5a60", floor: "#9ba7ad", wood: "#5d6e74", accent: "#3d8568" },
      ],
    },
  };

  const k = kits[id as FarmComplexId];
  const hallSize = k.size ?? [16, 12];
  const storeSize = k.storeSize ?? [8, 6];
  const pr: InteriorProfile = {
    ...home,
    id: key,
    label: spec.label,
    uses: [`farm.${id}`],
    basis: "reconstructed",
    note: spec.description,
    shapes: ["rect"],
    size: hallSize,
    program: k.program ?? "passage",
    door: "door",
    windowStyle: k.windowStyle ?? home.windowStyle,
    fire: "none",
    smokehole: false,
    pole: false,
    sleep: "none",
    trades: ["household"],
    kits: { household: [] },
    clutter: [],
    furnish: k.hall,
    styles: k.styles ?? {},
    ...(k.colorways ? { colorways: k.colorways } : {}),
    looks: home.looks.map((l): Look => ({
      ...l,
      wall: k.wall,
      floor: k.floor,
      windows: k.windows,
      soot: 0.04,
      wear: 0.25,
      furnish: [],
    })) as InteriorProfile["looks"],
    regulars: { hours: [6, 19], fill: 0.35 },
    staff: [
      { work: k.work, role: k.role, doing: k.doing, room: "entry", spot: k.spot ?? "work", count: 2, hours: [6, 19] },
      ...(k.extraStaff ?? []),
    ],
    rooms: [
      { id: "main", label: k.hallLabel, role: "entry", size: hallSize, program: k.program ?? "passage", furnish: k.hall, styles: k.styles },
      { id: "store", label: k.storeLabel, role: "store", size: storeSize, program: "passage", furnish: k.store, styles: k.storeStyles ?? { shelf: "open" } },
    ],
  };
  farmMade.set(key, pr);
  return pr;
}

