import type { CultureId } from "../../history/types";

/** How the street network is organised, independent of art or material. */
export type UrbanPlan = "orthogonal" | "radial" | "organic" | "linear";

/** A square is composed, not scattered: one centrepiece, four corners, and a
 * decision about the shared fire. Ids are keys of
 * `src/content/settlements/ornaments.ts`, plus `tree` for a planted bed. */
export type SquareSpec = {
  /** Centrepiece. Monuments stand on a stepped dais scaled to the square;
   * `tree`, `well` and `altar` bring their own ground. */
  focus?: string;
  /** Corner pieces in order; a short list repeats. `tree` takes a 3x3 bed
   * where the square is wide enough and falls back to a planter. */
  corners: readonly string[];
  /** What stands at the four corners of the dais: chain posts unless the
   * fabric says planters or nothing. */
  daisCorners?: "post" | "planter" | "none";
  /** A brazier stands in the square; hidden puts the fire behind the civic
   * range, where a town's shared fire actually was. */
  hearth: "brazier" | "hidden";
};

/** How unpaved town ground is kept, drawn apart from the open country's dirt.
 * beaten: rammed and worn smooth. sand: beaten ground in an arid climate,
 * loose and rippled. swept: swept clean. gravel: fine gravel, raked. lime: lime
 * or stucco plaster. daub: earth smeared with clay and dung. */
export type EarthFinish = "beaten" | "sand" | "swept" | "gravel" | "lime" | "daub";
// Open ground only: a street is a drawn stroke, not cells, and keeps its own look.
export type GroundUse = "square" | "court" | "yard";

/** One part of a city with its own street pattern and block module. */
export type DistrictSpec = {
  plan: UrbanPlan;
  /** Target block size in cells. */
  block: readonly [number, number];
  /** 0 freely staggered and jittered, 1 snapped to a regular module. */
  regularity: number;
};

export type StreetFurniture = "lamp" | "tree" | "planter";

export type UrbanForm = {
  id: string;
  label: string;
  plan: UrbanPlan;
  /** Target block size in cells; subdivision stops near it. */
  block: readonly [number, number];
  /** 0 freely staggered and jittered, 1 snapped to a regular module. */
  regularity: number;
  /** Share of blocks that enclose a walkable interior court. */
  courts: number;
  /** Share of interior streets replaced by a dead end, merging two blocks. */
  deadEnds: number;
  /** Street width in cells for the arterial, street and lane tiers. One or
   * two cells is the norm; three for the roads that meet the square; four to
   * six only for the avenues of a large city, and the planner narrows the
   * arterial in a small town whatever the fabric asks. */
  tiers: readonly [number, number, number];
  /** Streets of beaten earth even in a town of city rank. Omitted, a
   * researched fabric paves its streets and square. */
  surface?: "paved" | "earth";
  /** Tallest ordinary house this fabric builds, in storeys. Caps which
   * building models the planner may use, so a single-storey fabric never
   * gets a three-storey urban range. */
  storeys: number;
  /** How many ways lead in through the built edge. */
  gates: number;
  /** A defensive circuit around the built edge, where one is attested. "none"
   * means this fabric is not described as walled, not that it was undefended. */
  wall: "none" | CircuitMaterial;
  /** Where the main public space sits relative to the arterials. */
  plaza: "crossing" | "offset" | "gate" | "waterfront";
  /** Plaza extent as a share of the settlement half-extent. */
  plazaScale: number;
  /** Which side of the plaza the civic range occupies. */
  civic: "head" | "side";
  /** How the public square is furnished. */
  square: SquareSpec;
  /** Districts composed side by side. The first is the core around the
   * square; each further one is an extension on another side of it with its
   * own pattern and module, so a city is an old core with newer quarters
   * rather than one shape. Omitted, the fabric is a single district using
   * `plan`, `block` and `regularity`. */
  districts?: readonly DistrictSpec[];
  /** Laid out for cars: built out into the corners between its extensions,
   * on streets wide enough to drive and park on. Set from the date, not by a
   * fabric entry. */
  motor?: boolean;
  /** Further public squares at street crossings away from the main square. */
  squares?: number;
  /** A boulevard round a grown core, where its walls came down. */
  ring?: boolean;
  /** The grown core stood when the city industrialised: new building went
   * round it, so it keeps its lanes and houses inside the ring. Set from the
   * region's zoning, not by a fabric entry. */
  oldCore?: boolean;
  /** A town built up to its frontage: houses along a street share their
   * side walls, and a block is one row deep, so every street has fronts
   * along it. Without it a row keeps a cell between neighbours and a block
   * holds two rows back to back. */
  partyWalls?: boolean;
  /** A dense core of continuous street fronts: each block is one row of
   * houses facing south, as deep as they are drawn, and the streets are the
   * gaps between rows. Set once the region has industrialised, or by an
   * older fabric whose towns were built up to every street. */
  streetWall?: boolean;
  /** Streets on one even lattice over all the ground there is, avenues one
   * way and cross streets the other: a gridded city short of land. */
  lattice?: boolean;
  /** Diagonal avenues cut from the square's corners to the built edge. */
  diagonals?: number;
  /** Houses stand in their own green plots rather than in rows on the street,
   * where the climate lets them (`settlementLayout`). The block is sized to
   * hold two rows of house and garden back to back; `paved` says how far down
   * the street tiers the cobbles go, the rest being earth. */
  /** Finish of unpaved open ground by use. Omitted, squares are beaten earth
   * and courts and yards swept. */
  ground?: Partial<Record<GroundUse, EarthFinish>>;
  /** Rows of houses on the street, each with a fenced lot behind it this many
   * cells deep: garden, well and outbuildings off the street, the rows
   * backing onto each other across a green block middle. Omitted, rows stand
   * back to back on bare ground. */
  backs?: number;
  /** In a street-wall city, the share of row streets that are alleys: a
   * narrow service lane behind a main row, fronted by a lower row of mews,
   * workshops or back houses. Omitted, every row has a street of its own. */
  alleys?: number;
  plots?: {
    block: readonly [number, number];
    garden: number;
    paved: "arterial" | "streets" | "all";
  };
  /** Building forms each quarter prefers, in the urban kit's form names.
   * `house` is the pack's own detached houses. Omitted, the planner's
   * defaults for the date. */
  quarters?: Partial<
    Record<
      "market" | "craft" | "elite" | "residential" | "edge",
      readonly string[]
    >
  >;
  /** Planted grass strip, in cells, between an arterial and its footway. */
  verge?: number;
  /** Which streets have footways once the city has any: all of them, or
   * only the main streets, the side streets left to the shop fronts. */
  footways?: "all" | "main";
  /** Share of untouched blocks reserved for pocket parks or vacant lots. */
  greenSpaces?: number;
  /** Street furniture this fabric places: lamps at block corners on the
   * arterials and the square, trees along the verges, planters by doors. */
  furniture?: readonly StreetFurniture[];
  evidence: {
    status: "inferred" | "fictional";
    sources: string[];
    note: string;
  };
};

/** What a town's defensive circuit is built of, which picks its face and its
 * battlement: square merlons on European masonry, stepped on Near Eastern
 * mudbrick, pointed on Islamic limestone, a plain parapet on Khmer laterite. */
export type CircuitMaterial =
  | "earth"
  | "palisade"
  | "masonry"
  | "mudbrick"
  | "brick"
  | "limestone"
  | "laterite"
  | "drystone";

export type UrbanFormRule = UrbanForm & {
  from: number;
  to: number;
  /** West, south, east, north degrees. */
  bounds: readonly [number, number, number, number];
  culture: CultureId;
};
