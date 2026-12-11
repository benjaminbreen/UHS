import type { Passage } from "./scripture";
import type { DateRange } from "../history/dates";
import type {
  Door, Fire, FloorPattern, Kind, RoomParams, Shape, Trade, WallPattern, WindowStyle,
} from "../../render/interiors/room";

export type Colorway = { name: string; wall: string; trim: string; floor: string; wood: string; accent: string };
/** How a humble, common or elite household of this profile finishes its room. */
export type Look = {
  wall: WallPattern;
  floor: FloorPattern;
  dado?: WallPattern;
  wear: number;
  soot: number;
  /** Added to the profile's furnishings, before them in priority. */
  furnish?: Kind[];
  windows?: number;
};
/** One room of a building: a lobby, a parlour, a kitchen. Anything it sets
 * replaces the profile's value; `looks` entries merge over the profile's. */
/** What a room is for. Entries, halls, kitchens and workrooms face the
 * street in a front row; sleeping rooms and stores lie behind them, and a
 * sleeping room is private. A lobby belongs to a building, not a household. */
export type RoomRole = "entry" | "hall" | "kitchen" | "work" | "sleep" | "store" | "lobby" | "sanctum" | "ward" | "classroom";
export type RoomTemplate = {
  id: string;
  label: string;
  role?: RoomRole;
  size: [number, number];
  shapes?: Shape[];
  door?: Door;
  windowStyle?: WindowStyle;
  windows?: number;
  fire?: Fire;
  smokehole?: boolean;
  seating?: RoomParams["seating"];
  sleep?: RoomParams["sleep"];
  pole?: boolean;
  trades?: Trade[];
  furnish?: Kind[];
  looks?: [Partial<Look>, Partial<Look>, Partial<Look>];
  colorways?: Colorway[];
  styles?: Partial<Record<Kind, string>>;
  kits?: Partial<Record<Trade, Kind[]>>;
  clutter?: string[];
  program?: RoomParams["program"];
};
export type WorshipSound = "unison" | "recitation" | "handbell" | "woodbeat" | "strings" | "wash" | "pages" | "cloth" | "cup" | "wood";
export type WorshipAct = { label: string; room: RoomRole; sound?: WorshipSound; at?: Kind; row?: boolean; passage?: Passage };
export type Observance = { tradition?: string; gathering: WorshipAct; visit: WorshipAct; service?: WorshipAct; diner?: WorshipAct; layLeader?: "adult" | "man"; weekday?: number; hours?: number[] };
export type Basis = "documented" | "archaeological" | "reconstructed" | "modern";
export type RoomStaff = {
  work: string;
  doing: string;
  room?: RoomRole;
  roomLabel?: string;
  spot?: "work" | "seat" | "stage";
  role?: string;
  name?: string;
  age?: number;
  sex?: "female" | "male";
  count?: number;
  hours?: [number, number];
};
/** Whom a temple belongs to. `before` gives an older name and the year it changed. */
export type Dedication = { name: string; before?: [number, string]; from?: number; at?: [number, number][]; styles?: Partial<Record<Kind, string>> };
/** A change to a profile for a period, a place or a building use. Styles and looks
 * merge over the profile's; `room` patches rooms by id the same way. */
export type ProfileVariant = {
  from?: number;
  before?: number;
  use?: RegExp;
  /** North of this latitude. */
  north?: number;
  school?: string;
  set?: Partial<Omit<InteriorProfile, "variants" | "looks">>;
  looks?: [Partial<Look>, Partial<Look>, Partial<Look>];
  room?: Record<string, Partial<RoomTemplate>>;
};
export type InteriorProfile = {
  shopKind?: string;
  id: string;
  label: string;
  region: string;
  period: string;
  when: DateRange;
  basis: Basis;
  /** What the look rests on and where it guesses. One or two sentences. */
  note: string;
  shapes: Shape[];
  /** Typical floor in tiles for a common household. */
  size: [number, number];
  door: Door;
  windowStyle: WindowStyle;
  fire: Fire;
  smokehole: boolean;
  seating: RoomParams["seating"];
  sleep: RoomParams["sleep"];
  pole?: boolean;
  trades: Trade[];
  furnish: Kind[];
  looks: [Look, Look, Look];
  colorways: Colorway[];
  styles?: Partial<Record<Kind, string>>;
  /** Culturally fitting work pieces for a trade, replacing the default kit. */
  kits?: Partial<Record<Trade, Kind[]>>;
  clutter?: string[];
  /** For a single-room public building; a building of rooms sets it on the room. */
  program?: RoomParams["program"];
  /** Rooms of a larger building; a profile without them is a single room. */
  rooms?: RoomTemplate[];
  institution?: "hospital" | "school" | "magistracy" | "bazaar" | "exchange" | "worship";
  observance?: Observance;
  institutionPlan?: "passage" | "court" | "corridor" | "overlook";
  /** The buildings this interior fills, as `venue.alehouse`, `religious.gothic-parish`,
   * `civic.english-market-hall` (see `buildingUse`); absent for a dwelling. */
  uses?: string[];
  /** When residents who are not being simulated still come in, and what
   * share of the seats they fill: the evening's drinkers, a service's
   * congregation. Hours may run past midnight, as [17, 1]. */
  regulars?: { hours: [number, number]; fill: number };
  /** Specialist professions that staff this venue indoors (e.g. actors,
   * ticket takers, concession sellers, projectionists, ballerinas, critics). */
  staff?: readonly RoomStaff[];
  /** Applied in order, so a later variant wins. */
  variants?: ProfileVariant[];
  /** The nearest within 120 km, else one chosen by the spot. `{god}` in labels becomes its name,
   * and its styles go to the sanctum. */
  dedications?: Dedication[];
};
