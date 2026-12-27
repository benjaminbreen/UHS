import type {
  Actor,
  Place,
  Point,
  Terrain,
  WorldModel,
  WorldObject,
} from "../../core/types";
import type { SettlementProfile } from "../../content/settlements/profiles";
export type Rect = Point & { w: number; h: number };
/** Ground use, independent of its material; gardens and verges can be grass. */
export type Pavement =
  | "square"
  | "dais"
  | "footway"
  | "lane"
  | "verge"
  | "court"
  /** Humbler stone laid where a town's dressed paving gives out. */
  | "apron"
  /** Hand-laid garden stepping stones / tobiishi set directly into turf or gravel. */
  | "stepping"
  | "yard"
  | "garden"
  | "park"
  | "vacant"
  | "rail"
  | "platform";
/** Where a cell sits across a railway: `at` counts from its west or north edge. */
export type Track = { axis: "x" | "y"; at: number };
export type Site = {
  id: string;
  cx: number;
  cy: number;
  center: Point;
  home: boolean;
  profile: SettlementProfile;
  name?: string;
  namedId?: string;
  /** Its place's claim held no ground, so it stands outside it and builds on unclaimed land. */
  moved?: boolean;
  pack?: import("../../core/types").Pack;
  accepts?(x: number, y: number): boolean;
  /** Where density concentrates, in local tile coordinates. Omitted, the
   * public square is the one core. */
  cores?: { x: number; y: number; radius: number; weight?: number }[];
  /** Built extent's width over its height, where the place says so. */
  aspect?: number;
  /** The strip a trunk railway takes through the town. */
  rail?: import("./blocks").Rail;
};
export type Road = {
  id: string;
  points: Point[];
  /** Half-width; a symmetric road covers `width` cells either side. */
  width: number;
  /** Total cells across, for even widths a half-width cannot express. */
  span?: number;
  /** `rail` is a trunk railway: reserved like a road, drawn as track. */
  kind: "street" | "lane" | "path" | "bridge" | "rail";
  cost: number;
  /** Footpaths only: how many paths' walkers pass each point, its own
   * included, so a path wears wider toward the street it feeds. */
  loads?: number[];
  /** Stable lifecycle seam for later paving, neglect and reuse. */
  baselineYear?: number;
  state?: "used" | "disused" | "ruined";
  condition?: number;
};
export type Plot = Rect & {
  precinct?: { id: string; name: string; street: Point; garden?: Rect };
  id: string;
  kind: "household" | "field" | "pasture" | "public" | "freight";
  loading?: Point;
  owner?: string;
  access: Point;
  baselineYear?: number;
  state?: "used" | "fallow" | "abandoned";
};
export type WorkSite = {
  domesticWork?: Point;
  employment?: { id: string; kind: import("../../content/characters/workplace").Institution; label: string };
  role?: string;
  home: Point;
  work: Point;
  water: Point;
  social: Point;
  pasture?: Point;
  gateId?: string;
  /** A drying rack this household keeps, if their work is on the water. */
  rackId?: string;
  label: string;
  offset: number;
};
export type SettlementPlan = {
  terminal?: import("./harbor").ContainerTerminal;
  anchorage?: import("./harbor").Anchorage;
  harbor?: import("./harbor").Harbor;
  tradingApron?: Rect;
  waterfront?: {
    id:string; profile:string; repairYardId?:string; landingId:string;
    preserve?:import("../../content/economy/fishing").Preserve;
    members:{owner:string; homeId:string; gearId:string; boatId:string; netsId:string; catchId:string;
      landing:Point; launch:import("./shoreline").Launch; nets:Point; sorting:Point;
      practice?:import("../../content/economy/fishing").FishingPractice; grounds?:Point[];
      process?:{id:string; pos:Point};
      handling?:{kind:"beach"|"timber-steps"|"earth-ramp"; yard:Rect; sale:Point; basketId?:string; gear:Point}}[];
  };
  launches?: import("./shoreline").Launch[];
  site: Site;
  roads: Road[];
  plots: Plot[];
  places: Place[];
  objects: WorldObject[];
  actors: Actor[];
  /** Kept animals as groups: the pen herd, the yard flock. */
  fauna?: import("../../core/fauna").FaunaGroup[];
  enclosures: WorldModel["enclosures"];
  surface: Map<string, Terrain>;
  streetSurfaces?: Map<
    string,
    import("../../content/settlements/streets/palettes").StreetSurface
  >;
  parterre?: Rect & import("../fair").Parterre;
  pavement?: Map<string, Pavement>;
  /** Bank cells a paved town has walled along its river, and what the wall is built of. */
  embankment?: Map<string, "sett" | "plank">;
  /** Open ground whose finish the plan chose, over the town form's default. */
  earth?: Map<string, import("../../content/settlements/urban-form/types").EarthFinish>;
  /** Cells of a house platform; `steps` is the one its stair comes down from. */
  plinths?: Map<string, NonNullable<import("../../core/topography").TopographyCell["plinth"]>>;
  /** Low ornamental or kitchen border beds bordering house yards. */
  borders?: Map<string, import("../../content/settlements/yards").GardenBorder>;
  lanes?: Map<string, Lane>;
  junctions?: Junction[];
  streetGeometry?: Map<string, import("./street-geometry").StreetGeometry>;
  groundLevels?: Map<string, number>;
  loadingBays?: Map<string, Rect>;
  tracks?: Map<string, Track>;
  railway?: import("./railway").Railway;
  vehicles?: import("./conveyances").Vehicle[];
  wards?: import("./conveyances").Ward[];
  traffic: Set<string>;
  reserved: Set<string>;
  solid: Set<string>;
  /** Shared interpretation of solid, traffic and visual keep-out cells. */
  placement: import("./placement").PlacementClaims;
  /** Trees the place keeps on purpose, by trunk cell; drawn as scenery. */
  landmarks?: Map<string, string>;
  /** Building footprints only: what wears the ground round it. */
  built?: Set<string>;
  work: Map<string, WorkSite>;
  employment?: import("./employment").WorkplaceOffer[];
  /** Places people stop to talk, spread through the settlement. */
  gatherings?: Point[];
  /** Somewhere to go when the work is done. Open venues have no building and
   * borrow a gathering point; the rest name a door. */
  venues?: {
    venue: import("../../content/venues").Venue;
    pos: Point;
    placeId?: string;
  }[];
  /** Country round the settlement, kept for routines built after planning. */
  outdoors?: { wild: Point[]; shore?: Point; ice?: Point[]; quarry?: Point; roadOut?: Point };
  /** Each household's own grave, from `kinGraves`, once someone has asked. */
  kinGraves?: Record<string, Point>;
  /** Farmland round the town: crop per cell, the parcels, and the territory
   * with its lanes and the slots kept free for outlying sites. */
  fields?: Map<string, import("./farmland").FieldCell>;
  /** Excavated field channels and defensive ditches, with separate crossing decks. */
  canals?: Map<string, "wet" | "dry" | "moat" | "ditch">;
  culverts?: Set<string>;
  parcels?: import("./farmland").Parcel[];
  territory?: import("./farmland").Territory;
  /** Ordered daily errands per resident; the world turns these into routes. */
  stations: Map<string, import("../../core/itinerary").Station[]>;
  slots: Map<string, { yard: Point[]; work: Point[]; furnished?: boolean }>;
  spawn: Point;
  diagnostics: {
    routeFailures: number;
    routineDrops?: number;
    rejectedBuildings: number;
    /** Milliseconds per planning phase. */
    timing?: Record<string, number>;
  };
};
/** Where a cell sits in a composed street's cross-section. */
export type Lane = {
  axis: "x" | "y";
  /** Cells from the west or north kerb, 0 to `span - 1`. */
  at: number;
  span: number;
  /** Two streets cross here: no lane paint. */
  junction?: boolean;
  /** Tram rails run down the middle. */
  tram?: boolean;
  /** Crossing tram street's position across itself inside a junction. */
  tramCross?: { at: number; span: number };
  /** A planted median divides the two directions. */
  boulevard?: boolean;
  /** Cells to the nearest junction along the street, signed toward it; set
   * only within the few cells where a crossing and stop line belong. */
  toJunction?: number;
  crossing?: boolean;
  stopLine?: boolean;
  marks: import("../../content/settlements/streets/markings").RoadMarkings;
};
export type Junction = Rect & {
  approaches: {
    axis: "x" | "y";
    start: number;
    edge: number;
    span: number;
    toward: -1 | 1;
    crossing: boolean;
    landings: Point[];
  }[];
};
export const cellKey = (x: number, y: number) => `${x},${y}`;
export const inside = (r: Rect, x: number, y: number) =>
  x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
export function eachCell(r: Rect, fn: (x: number, y: number) => void) {
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) fn(x, y);
}
