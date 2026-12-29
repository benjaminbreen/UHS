import { plantParterre, GRAVEL, BED, WATER } from "../fair";
import { wares } from "../../content/economy/wares";
import { markets, squareMarket } from "../../content/economy/exchanges";
import { person } from "./wayfarers";
import { harborStaff, planHarbor } from "./harbor";
import { planWorksites } from "./worksites";
import { towerStyleFor } from "../../content/towers";
import { planWaterfront } from "./waterfront";
import { modernBuildingSince } from "../../content/settlements/modern-buildings";
import { regionalLook } from "../../content/graphics/regional-looks";
import { mediterraneanShrineFrame, mediterraneanProp } from "../../content/graphics/mediterranean-buildings";
import { resolveJunctions } from "./junctions";
import { kerbsideFor } from "../../content/settlements/streets/kerbside";
import { CYCLE_SPECS, cycleKindsFor, cycleLabel, cycleLookFor, cycleLookOf, rickshawsAt } from "../../core/cycles";
import { SITES, siteLayout } from "./sites";
import { composeStreetGeometry } from "./street-geometry";
import { planCamp } from "./camps";
import { railStaff, railVisitors } from "./rail-travellers";
import { planConveyances, planSoldiers, watchman } from "./conveyances";
import { govSecurityFor, type GovComplexId } from "../../content/settlements/government";
import { monasticBuildingName, monasticProfile, monasticRoleAt } from "../../content/settlements/monasteries";
import { religiousProfile, religiousScale, sanctuarySchool } from "../../content/settlements/religious";
import {
  generateCharacter,
  characterLivelihood,
  characterSex,
  eligibleInventory,
} from "../../content/characters/generate";
import { atWork } from "../../core/brief";
import {
  matchesCharacterScope,
  subsistenceFor,
  characterCommunity,
  characterStanding,
  townWorkContext,
  resolveCharacterContext,
  workAt,
  sexOdds,
} from "../../content/characters/resolve";
import { workplaceFor } from "../../content/characters/workplace";
import type { Livelihood, Rank } from "../../content/characters/context-types";
import {
  ageStructure,
  roofless,
  structureBlocks,
  conditionOf,
  fabricOf,
  weatherStructure,
} from "../../core/time/structure";
import { venuesFor } from "../../content/venues";
import { aboutBuilding } from "../../content/settlements/about-buildings";
import { establishmentName } from "../../content/settlements/inn-names";
import {
  streetPalette,
  chooseStreetSurface,
  infillStone,
  oldCorePalette,
} from "../../content/settlements/streets/palettes";
import {
  BOULEVARD,
  PARKING,
  STALL,
  roadMarkings,
} from "../../content/settlements/streets/markings";
import { tramways } from "../../content/settlements/streets/trams";
import type { StreetMaterial } from "../../content/settlements/streets";
import { industrialized, modernity, motorized } from "../../content/settlements/modernity";
import { trafficControl } from "../../content/settlements/streets/control";
import {
  carLength,
  parkedCar,
  parkingShare,
  vehiclePool,
} from "../../content/settlements/vehicles";
import { urbanForm } from "../../content/settlements/urban-form";
import { waysideFor } from "../../content/settlements/wayside";
import { yardKit, type WalkSurface, type YardCompanion, type YardProp } from "../../content/settlements/yards";
import type { EarthFinish } from "../../content/settlements/urban-form/types";
import { choose, treeMix } from "../../content/ecology/vegetation";
import { facingPropFrame, propDefs, propVisualCells, spriteVisualCells } from "../../content/props/catalog";
import { propKit, techFor } from "../../content/props/selection";
import { processFor } from "../../content/economy/processes";
import { shopKind, shopKinds } from "../../content/interiors/shops";
import { isDeskJob } from "../../content/characters/city-work";
import { keptSpecies } from "../../content/fauna/herding";
import {
  penBoundary as localPen,
  pickBoundary,
  yardBoundaries,
  frontBoundaries,
  grandBoundaries,
} from "../../content/settlements/boundaries";
import type { Boundary, CropId } from "../../content/agriculture/types";
import {
  plottedTown,
  compoundCity,
  urbanNeighborhood,
  urbanSite,
  siteForm,
  type Quarter,
  type UrbanLot,
} from "./urban";
import type { Furniture, PrecinctGround } from "./blocks";
import { urbanBuildingLimit } from "../../content/settlements/scale";
import {
  eraEnclosure,
  planFarmland,
  territoryReach,
  type FieldCell,
} from "./farmland";
import { faunaAt, faunaProfile } from "../../content/fauna";
import type { FaunaGroup, FaunaMember } from "../../core/fauna";
import { crops } from "../../content/agriculture/crops";
import { cropStage, farmComplexesFor, farmSystem } from "../../content/agriculture";
import { propSprite } from "../../content/props/place";
import { farms } from "../../content/geography/onsets";
import { route } from "../../core/routing";
import { stallGood } from "../../content/economy/market";
import { stallSignFor } from "../../content/props/signage";
import {
  focusFor,
  ornamentArt,
  lampFor,
  marketTrades,
  ornaments,
  stallFor,
  streetFurnitureFor,
} from "../../content/settlements/ornaments";
import { plazaKitFor, squareKind, type PlazaPiece } from "../../content/settlements/plaza";
import type { Actor, Pack, Place, Point, Position, Terrain, WorldObject } from "../../core/types";
import { proceduralName } from "../../content/geography/character";
import { pickWeighted, random } from "../../core/random";
import { noise } from "../geography/noise";
import { KEEPERS, SHOP_TRADES } from "../../content/settlements/signs";
import {
  buildingModel,
  buildingModels,
  shopArt,
  buildingRoofCells,
  buildingArtCells,
} from "../../content/graphics/models";
import {
  buildingScale,
  buildingWealthTier,
  chooseBuildingFrame,
  isServiceFrame,
} from "../../content/graphics/building-scale";
import {
  crossing,
  directLine,
  line,
  planRoad,
  planAccess,
  joinNetwork,
  footTraffic,
  roadCells,
  spanOffsets,
  type Sample,
} from "./roads";
import { planRoutines } from "./routines";
import {
  cellKey,
  eachCell,
  inside,
  type Rect,
  type Pavement,
  type Road,
  type SettlementPlan,
  type Site,
} from "./types";
import { clearDoorsteps, makeDoor, paintedDoor } from "../../core/doors";
import { boundaryGraph, type FieldAt } from "../../render/fence-pass";
import {
  genericBand,
  genericCamp,
  lifeway,
} from "../../content/settlements/lifeways";
import { landmarkTree, parkTrees } from "../../content/settlements/landmark-trees";
import { planLot } from "../../content/settlements/lots";
import { docklands, portProfileFor } from "../../content/settlements/waterfronts";
import { crownRadius } from "./vegetation-spacing";
import { QUAY_APRON, QUAY_STREET, RIVER_WALK } from "../../core/water-field";
import {
  buildingPlacementEnvelope,
  claimEnvelope,
  createPlacementClaims,
  cultivatedAt,
  envelopeConflicts,
  treePlacementEnvelope,
} from "./placement";

// Shops whose name is the trade's own, whoever keeps them.
const NAMED_SHOPS = new Set(["bread", "meat", "tools", "pots", "apothecary", "candles", "music", "pet"]);
function keeperShop(kit: Livelihood) {
  // "Bookkeeper" would match the bookshop by name, and a power-loom weaver the weaver's shop.
  if (isDeskJob(kit.id) || kit.id === "power-loom-weaver") return undefined;
  return kit.shopKind ? shopKinds.find(shop => shop.id === kit.shopKind) : shopKind(kit.label);
}

/** The livelihood activity that keeps animals, as the character tables name it. */
const HERDING = "Tending animals";
// The longest water a town's line bridges, in 2 m cells.
const RAIL_BRIDGE = 60;

const now = () =>
  typeof performance !== "undefined" ? performance.now() : Date.now();
/** What a household has to spend, on its house and on its stock alike. */
export const MEANS: Record<Rank, number> = {
  destitute: 0.1,
  labouring: 0.35,
  middling: 0.6,
  gentry: 0.8,
  elite: 0.92,
};
export function planSettlement(
  site: Site,
  pack: Pack,
  seed: string,
  sample: Sample,
  connections: Road[],
  /** Ground inside another settlement's claim, which fields keep off. */
  foreign: (x: number, y: number) => boolean = () => false,
  /** This town's terraces where the world graded them with its neighbours';
   * `sample` then already carries the neighbours' and these stay out of
   * `groundLevels`, which the world resolves across every plan itself. */
  terraces?: Map<string, number>,
  piers: readonly import("./shoreline").QuayPier[] = [],
  railbed: (x: number, y: number) => boolean = () => false,
  terminal?: import("./harbor").TerminalDistrict,
): SettlementPlan {
  // The soft ground look wears dooryards into the turf instead of laying squares of kept earth.
  const soft = !!pack.setting?.softGround;
  const softCroft = (yards: { id: string }) => soft && yards.id === "croft";
  const c = site.center,
    profile = site.profile,
    r = profile.radius;
  const placed = pack.setting?.placementRevision === 1;
  const characterContext = pack.setting?.characterRevision
    ? resolveCharacterContext(pack.setting)
    : undefined;
  /* Ask what work is actually available rather than guessing at ids: the
   * planner used to request "farmer" and match `role === "Farmer"`, so where
   * the pool held no cultivator it laid fields nobody could work. */
  const canFarm =
    !characterContext || workAt(characterContext, "field").length > 0;
  const canHerd =
    !characterContext || workAt(characterContext, "pasture").length > 0;
  // A town before the railway still eats what walks in on its own legs: no
  // household pens among the houses, but a stockyard at the edge and a few
  // people whose work is the animals in it.
  const stockyard =
    !profile.livestock &&
    canHerd &&
    !!pack.setting &&
    pack.setting.settlement !== "camp" &&
    pack.setting.year < 1850 &&
    (subsistenceFor(pack.setting)?.shares.herding ?? 0) >= 0.05;
  const sharedRoads = !!pack.setting?.roadRevision;
  const urban = urbanSite(site, pack);
  /** Resolved once: the lookup scans every dated rule, and both the square's
   * furniture and the building budget ask for it. */
  const fabric = siteForm(site, pack);
  const organic = !!pack.setting?.environment && profile.pattern !== "planned";
  const camp =
    profile.pattern === "encampment" || profile.pattern === "band"
      ? (lifeway(pack.setting) ??
        (profile.pattern === "band" ? genericBand : genericCamp))
      : undefined;
  const campLots: { point: Point; nx: number; ny: number; frame?: string }[] =
    [];
  const campFences: (() => void)[] = [];
  const oval = (cx: number, cy: number, rx: number, ry: number) =>
    (x: number, y: number) =>
      ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  /** A camp fence round an oval, laid with the yard fences once the houses
   * stand, gated to the south and broken wherever a path crosses. */
  const thorn = (
    inside: (x: number, y: number) => boolean,
    band: (x: number, y: number) => boolean,
    area: Rect,
    gateX: number,
    gateY: number,
    boundary: Boundary,
    parcel: number,
  ) =>
    campFences.push(() =>
      encloseYard(
        area,
        (x, y) => !inside(x, y) || !band(x, y),
        (x, y) =>
          !inside(x, y) &&
          !(y > gateY && Math.abs(x - gateX) <= 1) &&
          !roads.has(cellKey(x, y)),
        () => undefined,
        parcel,
        "x",
        boundary,
      ),
    );
  /** A fence round an oval of ground, drawn as a band just inside its edge. */
  const fenceOval = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    boundary: Boundary,
    parcel: number,
  ) => {
    const inside = oval(cx, cy, rx, ry),
      inner = oval(cx, cy, rx - 2, ry - 2);
    thorn(
      inside,
      (x, y) => !inner(x, y),
      { x: cx - rx - 1, y: cy - ry - 1, w: rx * 2 + 3, h: ry * 2 + 3 },
      cx,
      cy,
      boundary,
      parcel,
    );
  };
  // Farmland reaches past the claim, and so must the ground a path may use.
  // A town farms once its region does, whatever its own profile says of
  // household fields; a camp or a hunting band does not.
  const farmed =
    !!pack.setting?.environment &&
    farms(pack.setting) &&
    (profile.fields !== "none" || urban || !!profile.outfields);
  const margin = 40 + (farmed ? territoryReach(r, pack) : 0);
  const coreBounds = {
    x: c.x - r - 40,
    y: c.y - r - 40,
    w: (r + 40) * 2,
    h: (r + 40) * 2,
  };
  const bounds = {
    x: c.x - r - margin,
    y: c.y - r - margin,
    w: (r + margin) * 2,
    h: (r + margin) * 2,
  };
  const tPlan = now();
  const placement = createPlacementClaims();
  const plan: SettlementPlan = {
    site,
    roads: [],
    plots: [],
    places: [],
    objects: [],
    actors: [],
    enclosures: [],
    surface: new Map(),
    pavement: new Map(),
    streetSurfaces: new Map(),
    traffic: placement.access,
    reserved: new Set(),
    solid: placement.occupied,
    placement,
    built: new Set(),
    work: new Map(),
    stations: new Map(),
    slots: new Map(),
    spawn: { ...c },
    diagnostics: { routeFailures: 0, rejectedBuildings: 0, timing: {} },
  };
  if (pack.setting?.situation && pack.setting.situation.camp !== "none") return planCamp(plan, pack, seed);
  if (urban) {
    const graded = terraces ?? townTerraces(sample, c, r, !!pack.setting && industrialized(pack.setting));
    if (graded.size) {
      if (!terraces) plan.groundLevels = graded;
      const raw = sample;
      sample = (x, y) => {
        const f = raw(x, y), t = graded.get(cellKey(x, y));
        return t === undefined ? f : { ...f, elevation: t * 14 };
      };
    }
  }
  const centers = new Set<string>();
  const roads = plan.traffic,
    bridges = new Set<string>(),
    noRoad = new Set<string>(),
    blacktopReserve = new Set<string>();
  // A view, not a copy: with the fields in, noRoad holds tens of thousands
  // of cells and a copy per doorstep search cost seconds.
  const blockedForRoads = {
    has: (k: string) => plan.solid.has(k) || noRoad.has(k),
  } as Set<string>;
  const rand = (...k: (string | number)[]) =>
    random(seed, "settlement-3", site.id, ...k);
  const pos = (p: Point): Position => ({ ...p, space: "outside" });
  const sheaves = (
    id: string,
    rect: { x: number; y: number; w: number; h: number },
    access: Point,
    free: (x: number, y: number) => boolean,
    crop: CropId = "wheat",
  ) => {
    const seasons = (["spring", "summer", "autumn", "winter"] as const).filter(s =>
      ["ripe", "stubble"].includes(cropStage(crop, s, pack.setting?.lat ?? 0)));
    const occupied = new Set<string>();
    for (let i = 0; i < 9 && occupied.size < 3; i++) {
      const along = Math.floor(rand(id, "sheaf-x", i) * rect.w);
      const x = rect.x + along;
      const near = access.y > rect.y + rect.h / 2;
      const row = i % 3;
      const y = near ? rect.y + rect.h - 1 - row : rect.y + row;
      const key = cellKey(x, y);
      if (!free(x, y) || occupied.has(key) || x === access.x && y === access.y) continue;
      occupied.add(key);
      plan.objects.push({
        id: `${id}-sheaf${i}`,
        name: "Sheaf of grain",
        kind: "container",
        prop: "sheaf",
        pos: pos({ x, y }),
        sprite: `study-propb-sheaf-${Math.floor(rand(id, "sheaf-art", i) * 3)}`,
        inventory: { grain: 2 },
        seasons,
        claim: "landscape",
      });
    }
  };
  /** Surfaces are painted by rank, not by paint order: a footway, a yard or
   * an access path never overwrites the street it meets. Bridge 10, square 9,
   * main street 8, street 7, paved lane 6, footway 5, earth path 4, yard 3,
   * block ground 2. A planted bed forces itself at 11. */
  const ranks = new Map<string, number>();
  const setSurface = (k: string, t: Terrain, rank: number) => {
    const old = ranks.get(k) ?? -1;
    if (old > rank) return false;
    if (old < rank) {
      plan.pavement?.delete(k);
      plan.streetSurfaces?.delete(k);
    }
    ranks.set(k, rank);
    plan.surface.set(k, t);
    return true;
  };
  const paint = (rect: Rect, t: Terrain, reserve = true, rank = 3, role?: Pavement) =>
    eachCell(rect, (x, y) => {
      if (setSurface(cellKey(x, y), t, rank) && role)
        plan.pavement!.set(cellKey(x, y), role);
      if (reserve) plan.reserved.add(cellKey(x, y));
    });
  const palette = pack.setting ? streetPalette(pack.setting) : undefined;
  // One stone for the whole town, drawn once: a street-by-street lottery of
  // materials read as patches. Lanes are all earth or all stone, and the
  // square may take a dressed slab of its own.
  const stone = palette && chooseStreetSurface(palette, "main", rand("paving"));
  const laneSurface =
    palette && chooseStreetSurface(palette, "lane", rand("lanes"));
  const localSurface =
    palette && chooseStreetSurface(palette, "local", rand("locals"));
  const squareStone =
    palette && chooseStreetSurface(palette, "square", rand("square-paving"));
  // Footways in the square's dressed stone where the town has it to hand.
  const footwaySurface =
    palette && (squareStone && palette.footway.includes(squareStone)
      ? squareStone
      : chooseStreetSurface(palette, "footway", rand("footways")));
  // Timber revetment where the port builds in timber; masonry everywhere else.
  const riverWall = pack.setting && portProfileFor(pack.setting)?.bulkhead === "timber" ? "plank" as const : "sett" as const;
  // A city claim is not a single paved surface. Roads, footways, yards and
  // planted spaces add their own higher-ranked surfaces over this base.
  // Worn earth between an old town's streets; lawn in a modern one.
  const plotted = plottedTown(pack);
  const churchyards: { yard: Rect; church: Rect }[] = [];
  // How far down the street tiers the cobbles go: the form's own answer.
  const pavedFrom = { arterial: 3, streets: 2, all: 0 }[
    (pack.setting && urbanForm(pack.setting).plots?.paved) || "arterial"
  ];
  // A plotted town is gardens between its streets, so it is green too.
  const cityGround =
    profile.radius < 45
      ? undefined
      // An industrial city's unbuilt ground is yard and garden, not street stone.
      : !!pack.setting && industrialized(pack.setting) && !plotted && pack.setting.climate !== "arid"
        ? "grass"
        : (pack.setting?.year ?? 0) >= 1900 || (plotted && !compoundCity(pack))
        ? "grass"
        : "dirt";
  const motorAge = !!pack.setting && motorized(pack.setting);
  const industrialAge = !!pack.setting && industrialized(pack.setting);
  // Meiji and Taisho Tokyo, before the earthquake and the war rebuilt it.
  const meiji = !!pack.setting && modernity(pack.setting).id === "japan" && pack.setting.year < 1945;
  const furniture = streetFurnitureFor(pack);
  /** A town's standing by its extent: 0 provincial, 1 a city, 2 a capital. */
  const townRank = profile.radius >= 95 ? 2 : profile.radius >= 50 ? 1 : 0;
  const kit = plazaKitFor(pack, townRank);
  /** Railings round a garden square's lawns, stood once the yards' fences can be. */
  const squareRails: (() => void)[] = [];
  /** Footway and verge a paved square took over, by what each cell was. */
  const squareEdge = new Map<string, Pavement>();
  const nativeOrnament = (key: string) => {
    const name = ({ well: "wellhead", fountain: "fountain", bench: "bench", planter: "olive-planter", altar: "votive-altar" } as Record<string, string>)[key];
    return name && mediterraneanProp(pack.setting, name);
  };
  const municipal = (key: string) =>
    key === "bench" ? kit?.bench?.sprite ?? furniture?.bench
    : key === "planter" ? kit?.planter?.sprite ?? furniture?.planter
    : key === "kiosk" ? furniture?.kiosk
    : key === "post" ? furniture?.bollard
    : key === "lamp" && furniture ? lampFor(pack).sprite
    : undefined;
  const addRoad = (road: Road, surface?: typeof stone, composed = false) => {
    road = {
      ...road,
      baselineYear: road.baselineYear ?? pack.setting?.year ?? 0,
      state: road.state ?? "used",
      condition: road.condition ?? 1,
    };
    const material = surface ?? (road.kind === "lane" ? laneSurface : stone);
    // A motor road crosses a stream on a culvert: the street's own surface
    // runs over it, not a timber deck.
    const culvert = motorAge && road.kind === "bridge" && (road.span ?? 0) >= 4;
    plan.roads.push(road);
    for (const p of road.points) centers.add(cellKey(p.x, p.y));
    // Reserve the full drawn corridor of a motor-age blacktop/gravel road so
    // fences, yards, fields and props stay outside the shoulders and ditches.
    if (motorAge && !composed && road.width >= 1 && road.kind !== "bridge") {
      const r = road.kind === "lane" && road.id.includes("-field") ? 2 : 3;
      const maxD2 = r * r + 1;
      for (const p of road.points)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (dx * dx + dy * dy > maxD2) continue;
            const gx = p.x + dx,
              gy = p.y + dy,
              k = cellKey(gx, gy);
            if (plan.solid.has(k) || sample(gx, gy).water < 0) continue;
            plan.reserved.add(k);
            blacktopReserve.add(k);
            plan.placement.clearance.add(k);
          }
    }
    roadCells(road, (x, y) => {
      const k = cellKey(x, y),
        f = sample(x, y);
      if (f.water < 0 && !bridges.has(k)) return;
      roads.add(k);
      plan.reserved.add(k);
      // Non-composed motor-age roads are drawn as blacktop strokes from their
      // routes, not stamped with paving stones over the middle of the asphalt.
      if (
        f.water >= 0 &&
        motorAge &&
        !composed &&
        road.width >= 1 &&
        road.kind !== "bridge"
      )
        return;
      // Composed lanes are paved in a paved town; access paths and doorsteps
      // are not.
      // A plotted town cobbles its main street and square; the rest is earth.
      const stone =
        profile.paved &&
        (plotted
          ? (road.span ?? 0) >= pavedFrom
          : road.width >= 1 || road.kind === "lane");
      const rank =
        f.water < 0
          ? 10
          : road.width >= 2
            ? 8
            : road.width >= 1
              ? 7
              : stone
                ? 6
                : 4;
      if (
        !setSurface(k, f.water < 0 && !culvert ? "bridge" : stone ? "paving" : "dirt", rank)
      )
        return;
      if (material && stone && !plan.streetSurfaces!.has(k))
        plan.streetSurfaces!.set(k, material);
      if (urban && stone && road.width < 1 && !plan.pavement!.has(k))
        plan.pavement!.set(k, "lane");
    });
  };
  const selected =
    sharedRoads && connections.some((p) => p.kind === "bridge")
      ? undefined
      : crossing(`${site.id}-bridge`, c, sample, r);
  for (const bridge of [
    ...connections.filter((p) => p.kind === "bridge"),
    ...(selected ? [selected] : []),
  ]) {
    roadCells(bridge, (x, y) => bridges.add(cellKey(x, y)));
    addRoad(bridge);
  }
  for (const road of connections.filter((p) => p.kind !== "bridge"))
    addRoad(road);
  const connect = (
    a: Point,
    b: Point,
    label: string,
    width = 1,
    area?: Rect,
    preview = false,
    goal?: Set<string>,
  ) => {
    const access = /^(door|yard-access|field-access|pen-access)/.test(label);
    // A doorstep path searches the town, not the fields round it.
    area ??= access ? coreBounds : bounds;
    const road = access
      ? (sharedRoads ? joinNetwork : planAccess)(
          `${site.id}-${label}`,
          label.startsWith("field-access") || label.startsWith("pen-access")
            ? b
            : a,
          sample,
          goal ?? (sharedRoads ? centers : roads),
          bridges,
          blockedForRoads,
          area,
        )
      : sharedRoads &&
          /^(neighborhood|bridge-approach)/.test(label) &&
          roads.size
        ? joinNetwork(
            `${site.id}-${label}`,
            b,
            sample,
            label.startsWith("bridge-approach")
              ? new Set([...centers].filter((k) => !bridges.has(k)))
              : centers,
            bridges,
            blockedForRoads,
            area,
            width,
          )
        : planRoad(
            `${site.id}-${label}`,
            a,
            b,
            sample,
            roads,
            bridges,
            blockedForRoads,
            area,
            width,
            width ? 2 : 1,
            organic && !label.startsWith("worksite-") ? seed : undefined,
          );
    // A track that reaches the network ends there, rather than riding the
    // street's edge to its goal as a second ribbon beside it.
    if (road && !access && !road.width && road.kind !== "bridge" && !roads.has(cellKey(road.points[0].x, road.points[0].y))) {
      const join = road.points.findIndex((p) => roads.has(cellKey(p.x, p.y)));
      const at = road.points[join];
      let centre: Point | undefined;
      for (let r = 0; join > 0 && r <= 2 && !centre; r++)
        for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]])
          if (!centre && centers.has(cellKey(at.x + dx, at.y + dy))) centre = { x: at.x + dx, y: at.y + dy };
      if (centre) road.points = [...road.points.slice(0, join), ...line(at, centre)];
    }
    if(preview)return road;
    // A composed town's footway already serves the door; an access path
    // painted over it only cut dirt notches into the street.
    if (
      road &&
      !((sharedRoads || urban) && label.startsWith("yard-access"))
    )
      addRoad(road);
    else if (!road) plan.diagnostics.routeFailures++;
    return road;
  };
  const marks = pack.setting && roadMarkings(pack.setting);
  const kerb = pack.setting && urban ? kerbsideFor(pack.setting) : undefined;
  /** Each paved cell of a straight composed street records where it sits
   * across the road; where two streets overlap it is a junction. */
  // A city's arterials carry the trams, where it ran them; a village beside it has none.
  const trams =
    !!pack.setting && tramways(pack.setting) && profile.radius >= 50;
  const carriageway = (road: Road, tram = false) => {
    if (!marks || !profile.paved || !road.span) return;
    const a = road.points[0],
      b = road.points.at(-1)!;
    // A diagonal avenue is a staircase of cells with no cross-section.
    if (a.x !== b.x && a.y !== b.y) return;
    const axis = a.y === b.y ? "x" : "y";
    const [lo] = spanOffsets(road.span);
    const lanes = (plan.lanes ??= new Map());
    roadCells(road, (x, y) => {
      const k = cellKey(x, y);
      if (plan.surface.get(k) !== "paving") return;
      const old = lanes.get(k);
      const at = (axis === "x" ? y - a.y : x - a.x) + lo;
      if (old && old.axis !== axis) {
        old.junction = true;
        if (tram) old.tramCross = { at, span: road.span! };
        return;
      }
      if (old && old.span >= road.span!) {
        if (tram) {
          old.tram = true;
          delete old.boulevard;
        }
        return;
      }
      lanes.set(k, {
        axis,
        at,
        span: road.span!,
        marks,
        ...(tram && { tram: true }),
        ...(!tram && road.span! >= BOULEVARD && { boulevard: true }),
      });
    });
  };
  const controlCrossings = () => {
    if (!pack.setting || !marks) return;
    const { signal, sign } = trafficControl(pack.setting);
    // A post never stands where any junction's crossing lands.
    const landed = new Set((plan.junctions ?? []).flatMap((j) =>
      j.approaches.filter((a) => a.crossing).flatMap((a) => a.landings.map((p) => cellKey(p.x, p.y)))));
    for (const junction of plan.junctions ?? []) {
      if (junction.approaches.length < 3) continue;
      const widest = Math.max(...junction.approaches.map((a) => a.span));
      const busy = junction.approaches.filter((a) => a.span >= 6).length >= 3;
      for (const a of junction.approaches) {
        if (!busy && a.span > widest / 2) continue;
        for (let d = 0; d < 4; d++)
          for (let u = a.start; u < a.start + a.span; u++) {
            const k = a.axis === "x" ? cellKey(a.edge - a.toward * d, u) : cellKey(u, a.edge - a.toward * d);
            const lane = plan.lanes?.get(k);
            if (lane) lane.stopLine = true;
          }
        const index = (a.axis === "x" ? a.toward > 0 : a.toward < 0) === (marks.drive === "right") ? 1 : 0;
        const landing = a.landings[index];
        const side = index ? 1 : -1;
        const at = [0, 1, 2, 3, 4].map((d) => a.axis === "x"
          ? { x: landing.x - a.toward * 2, y: landing.y + side * d }
          : { x: landing.x + side * d, y: landing.y - a.toward * 2 })
          .find((p) => plan.pavement?.get(cellKey(p.x, p.y)) === "footway" && !plan.solid.has(cellKey(p.x, p.y)) &&
            !landed.has(cellKey(p.x, p.y)));
        if (!at) continue;
        const k = cellKey(at.x, at.y);
        if (plan.pavement?.get(k) !== "footway" || plan.solid.has(k)) continue;
        const sprite = busy && signal !== undefined ? `study-propb-traffic-signal-${signal}`
          : sign !== undefined ? `study-propb-traffic-sign-${sign}` : undefined;
        if (!sprite) continue;
        plan.objects.push({
          id: `${site.id}-control-${at.x}-${at.y}`,
          name: busy ? "Traffic signal" : sign === 1 ? "Give way sign" : "Stop sign",
          kind: "monument", sprite, pos: pos(at), inventory: {}, claim: "landscape",
        });
        plan.solid.add(k);
        plan.reserved.add(k);
      }
    }
  };
  /** Cars along the kerb, one to a stall, facing the way traffic runs on
   * their side of the street. Stalls are world-aligned, as their painted
   * ticks are, and a stall with a crossing, a junction or anything standing
   * in it stays empty. */
  const parkCars = () => {
    const setting = pack.setting;
    if (!setting || !marks?.parking || !plan.lanes) return;
    const pool = vehiclePool(setting);
    if (!pool.length) return;
    const share = parkingShare(setting);
    const mod = (n: number, d: number) => ((n % d) + d) % d;
    for (const [k, lane] of plan.lanes) {
      if (lane.junction || lane.span < 6 || lane.toJunction !== undefined) continue;
      const alongX = lane.axis === "x";
      // The stall's anchor: on an east-west street its south row, on a
      // north-south one its west column; first cell along the street.
      const low = lane.at === (alongX ? PARKING - 1 : 0);
      const high = lane.at === (alongX ? lane.span - 1 : lane.span - PARKING);
      if (!low && !high) continue;
      const [x, y] = k.split(",").map(Number);
      if (mod(alongX ? x : y, STALL)) continue;
      const cells: string[] = [];
      for (let i = 0; i < STALL; i++)
        for (let j = 0; j < PARKING; j++)
          cells.push(
            alongX ? cellKey(x + i, y - j) : cellKey(x + j, y + i),
          );
      const clear = cells.every((c) => {
        const l = plan.lanes!.get(c);
        return (
          l &&
          l.axis === lane.axis &&
          !l.junction &&
          l.toJunction === undefined &&
          !plan.solid.has(c)
        );
      });
      if (!clear || rand("park", x, y) >= share) continue;
      const car = parkedCar(pool, rand("car", x, y), rand("paint", x, y));
      if (!car) continue;
      // Traffic keeps to the right: on an east-west street the north kerb's
      // cars point west, on a north-south one the west kerb's point south.
      const keepsRight = marks.drive === "right";
      const heading = alongX
        ? low === keepsRight ? "w" : "e"
        : low === keepsRight ? "s" : "n";
      const length = carLength(car.model, lane.axis);
      const at = alongX
        ? { x: x + (STALL >> 1) - 1, y }
        : { x, y: y + ((STALL + length) >> 1) - 1 };
      plan.objects.push({
        id: `${site.id}-car-${x}-${y}`,
        name: car.label,
        description: car.about,
        kind: "monument",
        sprite: `vehicle-${car.model}-${car.paint}-${heading}`,
        pos: pos(at),
        inventory: {},
        claim: "landscape",
        car: { model: car.model, paint: car.paint, rect: alongX
          ? [x + ((STALL - length) >> 1), y - PARKING + 1, x + ((STALL - length) >> 1) + length - 1, y]
          : [x, y + ((STALL - length) >> 1), x + PARKING - 1, y + ((STALL - length) >> 1) + length - 1] },
      });
      const start = (STALL - length) >> 1;
      for (let i = start; i < start + length; i++)
        for (let j = 0; j < PARKING; j++) {
          const c = alongX ? cellKey(x + i, y - j) : cellKey(x + j, y + i);
          plan.solid.add(c);
          plan.reserved.add(c);
        }
    }
  };
  /** A composed street is already known to be straight and on chosen ground,
   * so it needs validating, not searching. A wet or reserved cell clips the
   * street rather than refusing it: the runs either side still serve their
   * blocks, where refusing the whole segment left them with no street at all.
   * `span` is the total width in cells. */
  /** Cells of the main streets, however narrow. */
  const mains = new Set<string>();
  const lay = (
    a: Point,
    b: Point,
    label: string,
    span: number,
    /** A field track runs past the claim the streets are held to. */
    outside = false,
    /** An earth track keeps its kind whatever the town paves. */
    kind?: Road["kind"],
  ) => {
    const width = span >= 4 ? 2 : span >= 2 ? 1 : 0;
    const usable = (p: Point) => {
      let valid = true;
      roadCells(
        { id: "", points: [p], width, span, kind: "street", cost: 0 },
        (x, y) => {
          const k = cellKey(x, y);
          if (
            sample(x, y).water < 4 ||
            (!outside && site.accepts && !site.accepts(x, y)) ||
            plan.solid.has(k) ||
            noRoad.has(k)
          )
            valid = false;
        },
      );
      return valid;
    };
    const runs: Point[][] = [];
    let run: Point[] = [];
    for (const p of line(a, b)) {
      if (usable(p)) run.push(p);
      else if (run.length) {
        runs.push(run);
        run = [];
      }
    }
    if (run.length) runs.push(run);
    let first: Road | undefined;
    for (const [i, points] of runs.entries()) {
      if (points.length < 2 || (points.length < 3 && runs.length > 1)) continue;
      const road: Road = {
        id: `${site.id}-${label}${i ? `-${i}` : ""}`,
        points,
        width,
        span,
        kind: kind ?? (span >= 2 ? "street" : "lane"),
        cost: points.length,
      };
      // A composed town's side streets take their own surface: setts on the
      // high street and brick or earth round the corner.
      const old = label.startsWith("old-") && pack.setting ? oldCorePalette(pack.setting) : undefined;
      addRoad(
        road,
        old
          ? label.startsWith("old-1") ? old.street : old.lane
          : label.startsWith("street-1")
            ? localSurface
            : label.startsWith("street-2")
              ? laneSurface
              : undefined,
        !(outside && width),
      );
      if (!outside && !kind && !old)
        carriageway(road, trams && label.startsWith("street-0"));
      if (label.startsWith("street-0")) roadCells(road, (x, y) => mains.add(cellKey(x, y)));
      first ??= road;
      // A street that meets a creek crosses it: the wet gap to the next run
      // is decked over, so the network is not cut in two by a stream.
      const next = runs[i + 1];
      if (!next || span < 2) continue;
      const gap = line(points.at(-1)!, next[0]);
      // A road bridge carries the whole street over, on whatever bank
      // lies between; a footbridge spans only the water.
      const roadBridge = motorAge && urban && !outside && span >= 4;
      const wet = gap.slice(1, -1).every((p) => {
        const f = sample(p.x, p.y);
        const k = cellKey(p.x, p.y);
        return (
          (roadBridge ? f.water >= 4 || f.kind === "river" : f.water < 4 && f.kind === "river") &&
          !plan.solid.has(k) &&
          !noRoad.has(k)
        );
      });
      if (gap.length > (roadBridge ? 42 : 12) || !wet) continue;
      const deck: Road = {
        id: `${site.id}-${label}-bridge-${i}`,
        points: gap,
        width: roadBridge ? width : Math.min(1, width),
        span: roadBridge ? span : Math.min(3, span),
        kind: "bridge",
        cost: gap.length,
      };
      roadCells(deck, (x, y) => bridges.add(cellKey(x, y)));
      addRoad(deck);
      if (roadBridge) carriageway({ ...deck, kind: "street" });
    }
    if (!first && !label.startsWith("field-")) plan.diagnostics.routeFailures++;
    return first;
  };
  const tier = (x: number, y: number) =>
    plan.groundLevels?.get(cellKey(x, y)) ?? Math.round(sample(x, y).elevation / 14);
  /** A cell a bank's rim or face crosses; the face hangs more than a cell
   * south of its rim, so the cell two above counts too. */
  const onStep = (x: number, y: number) => {
    const t = tier(x, y);
    return [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, -2]].some(([dx, dy]) => tier(x + dx, y + dy) !== t);
  };
  /** Rural foundations stay level; urban parcels can be graded through one tier. */
  const dry = (rect: Rect, occupied = true, core: Rect = rect, hinterland = false) => {
    let lo = Infinity,
      hi = -Infinity,
      valid = true;
    eachCell(rect, (x, y) => {
      const f = sample(x, y);
      if (
        x >= core.x &&
        x < core.x + core.w &&
        y >= core.y &&
        y < core.y + core.h
      ) {
        lo = Math.min(lo, f.elevation);
        hi = Math.max(hi, f.elevation);
      }
      if (
        f.water < 4 ||
        (site.accepts && !site.accepts(x, y) && (!hinterland || foreign(x, y))) ||
        (occupied && plan.reserved.has(cellKey(x, y)))
      )
        valid = false;
    });
    return valid && hi - lo <= (urban || hinterland ? 14 : 0);
  };
  const gradeGround = (rect: Rect, level?: number, worksite = false) => {
    if ((!urban && !worksite) || !dry(rect, false, rect, worksite)) return;
    plan.groundLevels ??= new Map();
    level ??= Math.round(sample(rect.x + (rect.w >> 1), rect.y + (rect.h >> 1)).elevation / 14);
    eachCell(rect, (x, y) => plan.groundLevels!.set(cellKey(x, y), level!));
  };
  const aisles = new Set<string>();
  const keepOpen = (p: Point) => {
    const k = cellKey(p.x,p.y);
    aisles.add(k);
    plan.traffic.add(k);
    plan.reserved.add(k);
  };
  const marketPitch = (at: Point, id: string, index: number, trade?: number) => {
    const body = { x: at.x - 1, y: at.y, w: 3, h: 1 };
    if (!dry({ ...body, h: 2 }, false)) return;
    let blocked = false;
    eachCell(body, (x, y) => {
      const k = cellKey(x, y), role = plan.pavement?.get(k);
      if (plan.solid.has(k) || plan.lanes?.has(k) || (role && role !== "square" && role !== "court")) blocked = true;
    });
    if (blocked || plan.objects.some((o) => Math.abs(o.pos.x - at.x) < 4 && Math.abs(o.pos.y - at.y) < 3 &&
      (o.prop === "marketCounter" || o.kind === "monument" || o.kind === "tree"))) return;
    const free = (p: Point) => {
      const k = cellKey(p.x,p.y);
      return !plan.solid.has(k) && !plan.lanes?.has(k) && !aisles.has(k) &&
        dry({ ...p,w:1,h:1 },false) && !plan.objects.some(o => o.pos.space === "outside" && o.pos.x === p.x && o.pos.y === p.y);
    };
    const front = [-1,0,1].map(dx => ({x:at.x+dx,y:at.y+1}));
    if (!front.every(free) || ![-1,0,1].every(dx => !aisles.has(cellKey(at.x+dx,at.y)))) return;
    const outward = at.x < c.x ? -1 : 1;
    const layouts = [outward,-outward].map(side => ({
      stand:{x:at.x+2*side,y:at.y}, stock:{x:at.x+2*side,y:at.y-1}, sign:{x:at.x-2*side,y:at.y},
    })).filter(l => free(l.stand));
    layouts.sort((a,b) => Number(free(b.stock)) - Number(free(a.stock)));
    const layout = layouts[0];
    if (!layout) return;
    [...front,layout.stand].forEach(keepOpen);
    const setting = pack.setting;
    const sells = setting && stallGood({ ...setting, ecology: setting.environment?.ecology }, seed, id, marketTrades(pack));
    const stall = stallFor(pack, index, sells?.trade ?? trade);
    eachCell(body, (x, y) => { plan.solid.add(cellKey(x, y)); plan.reserved.add(cellKey(x, y)); });
    gradeGround({ ...body, h: 2 }, plan.groundLevels?.get(cellKey(at.x, at.y)) ?? Math.round(sample(at.x, at.y).elevation / 14));
    const staple = sells?.good ?? "grain";
    const item = setting && wares.find(w => w.good === staple && matchesCharacterScope(w.scope,setting))?.id ||
      (["grain","bread","fish","meat","milk","oil"].includes(staple) ? staple : undefined);
    plan.objects.push({ id, name: stall.label, prop: "marketCounter", kind: "container", sprite: stall.sprite,
      pos: pos(at), inventory: !sells && item ? { [item]:6 } : {},
      owner: `${site.id}-community`, sells: sells?.good, sellerStand: layout.stand, ...(sells && {marketDisplay:"packed" as const, marketReserve:item ? {[item]:6} : {}}),
      ...(sells && { description: `Where the ${sells.seller.toLowerCase()} sets out the day's goods.` }) });
    const stock = sells?.good === "grain" || sells?.good === "salt" ? ["grainSacks","study-propb-grain-sacks-0"] :
      sells?.good === "pots" || sells?.good === "oil" ? ["pot","study-propb-earthen-pot-0"] :
      sells?.good === "fish" || sells?.good === "bread" ? ["basket","study-propb-open-basket-0"] : undefined;
    if (sells && stock && propVisualCells(stock[0],layout.stock,stock[1]).every(free)) {
      plan.objects.push({id:id+"-stock",name:sells.good==="salt" ? "Salt sacks" : propDefs[stock[0]].name,prop:stock[0],kind:"container",sprite:stock[1],away:true,
        inventory:item ? {[item]:3} : {},pos:pos(layout.stock),owner:`${site.id}-community`});
      plan.reserved.add(cellKey(layout.stock.x,layout.stock.y));
    }
    const sign = stallSignFor(pack, sells?.mark), post = layout.sign;
    if (sign && sells && free(post)) {
      plan.solid.add(cellKey(post.x, post.y));
      plan.reserved.add(cellKey(post.x, post.y));
      plan.objects.push({ id: `${id}-sign`, name: `${sign.label} sign · ${sells.seller}`, prop: sign.prop, kind: "monument",
        sprite: sign.sprite, pos: pos(post), inventory: {}, description: `A board on a post, showing what the stall beside it sells.` });
    }
  };
  /** Nearest usable landing water. Sampled once; both the quay and the public
   * space that faces it ask the same question. */
  let shoreFound: Point | null | undefined;
  const urbanShore = () => {
    if (shoreFound !== undefined) return shoreFound ?? undefined;
    let best = Infinity;
    shoreFound = null;
    for (let y = c.y - r; y < c.y + r; y += 2)
      for (let x = c.x - r; x < c.x + r; x += 2) {
        const f = sample(x, y),
          d = Math.hypot(x - c.x, y - c.y);
        if (f.water >= 4 && f.water < 8 && d < best) {
          best = d;
          shoreFound = { x, y };
        }
      }
    return shoreFound ?? undefined;
  };
  // Reserve the common first. Its water/hearth objects sit at the edge, never in the through route.
  const half = 2;
  const publicArea = {
    x: c.x - half,
    y: c.y - half,
    w: half * 2 + 1,
    h: half * 2 + 1,
  };
  // A composed town has its square; a second common at the centre only cost
  // the block it landed in.
  eachCell(
    urban ? { ...publicArea, w: 0, h: 0 } : publicArea,
    (x, y) => {
      if (sample(x, y).water >= 0 && (!site.accepts || site.accepts(x, y))) {
        // A camp's middle is trodden grass round the fire, not a square; so is
        // an unpaved village's common, and a motor-age village's blacktop junction.
        if (!camp && (urban || (profile.paved && !motorAge)))
          setSurface(cellKey(x, y), profile.paved ? "paving" : "dirt", 9);
        plan.reserved.add(cellKey(x, y));
        roads.add(cellKey(x, y));
      }
    },
  );
  if (sample(c.x, c.y).water >= 0) centers.add(cellKey(c.x, c.y));
  plan.plots.push({
    ...publicArea,
    id: `${site.id}-public`,
    kind: "public",
    access: { ...c },
  });
  const socialCenter = { ...c };
  const waterFree = (wx: number, wy: number) =>
    sample(wx, wy).water >= 0 &&
    !plan.solid.has(cellKey(wx, wy)) &&
    !blacktopReserve.has(cellKey(wx, wy)) &&
    !roads.has(cellKey(wx, wy)) &&
    [[-1, 0], [1, 0], [0, -1], [0, 1]].every(
      ([dx, dy]) => !blacktopReserve.has(cellKey(wx + dx, wy + dy)),
    );
  const water = { x: c.x + 4, y: c.y - 3 };
  if (!waterFree(water.x, water.y)) {
    outer: for (let dist = 4; dist <= 12; dist++)
      for (let dy = -dist; dy <= dist; dy++)
        for (let dx = -dist; dx <= dist; dx++) {
          if (Math.abs(dx) !== dist && Math.abs(dy) !== dist) continue;
          if (waterFree(c.x + dx, c.y + dy)) {
            water.x = c.x + dx;
            water.y = c.y + dy;
            break outer;
          }
        }
  }
  const standCandidate = [
    { x: water.x, y: water.y + 1 },
    { x: water.x - 1, y: water.y },
    { x: water.x + 1, y: water.y },
    { x: water.x, y: water.y - 1 },
  ].find((p) => sample(p.x, p.y).water >= 0 && !plan.solid.has(cellKey(p.x, p.y)));
  const waterStand = standCandidate ?? { x: water.x - 1, y: water.y + 1 };
  const modernPiped = motorAge && !camp;
  plan.objects.push({
    id: `${site.id}-water`,
    name:
      camp?.mode === "nomadic-pastoral"
        ? "Watering place"
        : camp && camp.mode !== "mixed-farming"
          ? "Waterhole"
          : modernPiped
            ? "Drinking fountain"
            : "Shared water source",
    kind: "well",
    pos: pos(water),
    sprite: modernPiped
      ? "study-propb-street-fountain-0"
      : nativeOrnament("well") || "well",
    inventory: {},
  });
  plan.objects.push({
    id: `${site.id}-hearth`,
    name: "Shared hearth",
    kind: "fire",
    pos: pos({ x: c.x - 4, y: c.y + 3 }),
    sprite: "fire",
    inventory: {},
  });
  if (piers.length || terminal) planHarbor(plan,pack,piers,sample,r=>paint(r,"paving",true,13,"apron"),railbed,seed,terminal);
  for (const way of plan.harbor?.cartways ?? []) {
    for (let i=1;i<way.points.length;i++) {
      const a=way.points[i-1], b=way.points[i];
      for (const p of directLine({x:Math.round(a.x),y:Math.round(a.y)},{x:Math.round(b.x),y:Math.round(b.y)}))
        if (!plan.solid.has(cellKey(p.x,p.y))) keepOpen(p);
    }
  }
  planWorksites(plan, pack, seed, sample, dry, paint, (rect) => gradeGround(rect, undefined, true), connect, (rect) =>
    eachCell(rect, (x, y) => noRoad.add(cellKey(x, y))));
  planWaterfront(plan, pack, seed, sample, dry, paint, (rect)=>gradeGround(rect,undefined,true),connect,(rect)=>
    eachCell(rect,(x,y)=>{if((pack.setting?.worksiteRevision??1)<5 || !plan.traffic.has(cellKey(x,y)))noRoad.add(cellKey(x,y));}));
  // A street-wall city builds over the tracks its works were first reached
  // by: its own streets pass their gates.
  if (urban && fabric.streetWall) {
    const yards = plan.plots.filter((p) => p.id.includes("-worksite-") || p.id.includes("-waterfront-"));
    for (const road of plan.roads)
      if (road.id.includes("-worksite-"))
        roadCells(road, (x, y) => {
          if (!yards.some((p) => x >= p.x - 1 && x <= p.x + p.w && y >= p.y - 1 && y <= p.y + p.h)) plan.reserved.delete(cellKey(x, y));
        });
  }
  // Mills, kilns and quays are not households: counted against the house
  // limit, three worksites left a farmstead of five with nobody living in it.
  const worksites = plan.places.length;
  let urbanLots: UrbanLot[] = [];
  const precinctGrounds: PrecinctGround[] = [];
  const groundVenues: {
    venue: import("../../content/venues").Venue;
    pos: Point;
  }[] = [];
  if (urban) {
    /** The kit round the monument. Both axes through the centre stay clear
     * for people crossing; tall pieces keep to the south half, where they do
     * not stand in front of the buildings on the north side. */
    const dressSquare = (court: Rect, cx: number, cy: number) => {
      if (!kit) return;
      const min = Math.min(court.w, court.h);
      const aisle = min >= 13 ? 1 : 0;
      const x0 = court.x + 1, x1 = court.x + court.w - 2, y0 = court.y + 1, y1 = court.y + court.h - 2;
      // A band of setts frames a paved square, as the motor-age one has its kerb.
      if (!fabric.motor && profile.paved && squareStone && min >= 13)
        eachCell(court, (x, y) => {
          if ((x === court.x || x === x1 + 1 || y === court.y || y === y1 + 1) && plan.pavement!.get(cellKey(x, y)) !== "park")
            plan.streetSurfaces!.set(cellKey(x, y), squareStone === "sett" ? "slab" : "sett");
        });
      const held = new Set<string>();
      for (const o of plan.objects)
        if (o.pos.x >= court.x && o.pos.x < court.x + court.w && o.pos.y >= court.y && o.pos.y < court.y + court.h)
          for (let dx = -1; dx <= 1; dx++)
            for (let dy = -1; dy <= 1; dy++) held.add(cellKey(Math.round(o.pos.x) + dx, Math.round(o.pos.y) + dy));
      const open = (x: number, y: number, crossing = false) => {
        const k = cellKey(x, y), role = plan.pavement!.get(k);
        return x >= x0 && x <= x1 && y >= y0 && y <= y1 &&
          (crossing || (Math.abs(x - cx) > aisle && Math.abs(y - cy) > aisle)) &&
          !plan.solid.has(k) && !held.has(k) && role !== "garden" && role !== "park" && role !== "verge" && role !== "dais" &&
          dry({ x, y, w: 1, h: 1 }, false);
      };
      const put = (tag: string, piece: PlazaPiece | undefined, x: number, y: number, solid = true) => {
        if (!piece) return false;
        const left = x - (piece.w >> 1);
        for (let i = 0; i < piece.w; i++) if (!open(left + i, y, !solid)) return false;
        if (solid && (plan.solid.has(cellKey(left - 1, y)) || plan.solid.has(cellKey(left + piece.w, y)))) return false;
        for (let i = -1; i <= piece.w; i++)
          for (let dy = -1; dy <= 1; dy++) held.add(cellKey(left + i, y + dy));
        if (solid) for (let i = 0; i < piece.w; i++) plan.solid.add(cellKey(left + i, y));
        plan.objects.push({ id: `${site.id}-plaza-${tag}`, name: piece.label, kind: "monument",
          sprite: piece.sprite, pos: pos({ x, y }), inventory: {}, claim: "landscape" });
        return true;
      };
      /** The nearest free spot to the one asked for, trying sideways first. */
      const near = (tag: string, piece: PlazaPiece | undefined, x: number, y: number, solid = true) =>
        [0, 1, -1].some((dy) => [0, 1, -1, 2, -2, 3, -3].some((dx) => put(tag, piece, x + dx, y + dy, solid)));
      // A terrace is several tables against the north frontage, east side first.
      if (kit.terrace.length) {
        const pitch = Math.max(...kit.terrace.map((t) => t.w)) + 2;
        const want = min >= 19 ? 5 : min >= 15 ? 3 : min >= 13 ? 2 : 1;
        let n = 0;
        for (const side of [1, -1]) {
          for (const y of [y0 + 2, y0 + 6])
            for (let i = 0; n < want && y < cy - aisle; i++) {
              const x = side > 0 ? x1 - 1 - i * pitch : x0 + 2 + i * pitch;
              if (side > 0 ? x < cx + aisle + 2 : x > cx - aisle - 2) break;
              if (near(`table-${n}`, kit.terrace[n % kit.terrace.length], x, y)) n++;
            }
          if (n) break;
        }
      }
      // What stands in rows down the two sides: a forum's statues, a
      // crossing's lanterns, the carved stones of a ceremonial ground.
      if (kit.lined.length && min >= 13) {
        const each = min >= 19 ? 4 : 2;
        let n = 0;
        for (const x of [x0 + 1, x1 - 1])
          for (let i = 0; i < each; i++) {
            const y = i % 2 ? cy + aisle + 2 + 5 * (i >> 1) : cy - aisle - 2 - 5 * (i >> 1);
            if (put(`lined-${n}`, kit.lined[(i >> 1) % kit.lined.length], x, y)) n++;
          }
      }
      // A market square is pitches in rows across its south half, an aisle between.
      for (let row = 0, n = 0; n < kit.pitches && min >= 11; row++) {
        const y = y1 - 3 - row * 3;
        if (y <= cy + aisle + 1) break;
        for (let x = x0 + 2; x <= x1 - 2 && n < kit.pitches; x += 5) {
          if (![-1, 0, 1].every((dx) => open(x + dx, y))) continue;
          marketPitch({ x, y }, `${site.id}-market-row-${row}-${x}`, n + Math.floor(rand("stall") * 3), row);
          for (let dx = -2; dx <= 3; dx++) for (let dy = -1; dy <= 1; dy++) held.add(cellKey(x + dx, y + dy));
          n++;
        }
      }
      // Sellers work the south side, then the north-west corner.
      const quarter = Math.max(2, court.w >> 2);
      const pitches: [number, number][] = [
        [court.x + quarter, y1 - 1], [x1 - quarter + 1, y1 - 1], [court.x + quarter, y0 + 3], [x1 - quarter + 1, y1 - 4],
      ];
      const sellers = min >= 19 ? 4 : min >= 15 ? 3 : min >= 13 ? 2 : min >= 9 ? 1 : 0;
      const first = Math.floor(rand("vendor") * kit.vendors.length);
      for (let i = 0, n = 0; i < pitches.length && n < Math.min(sellers, kit.vendors.length); i++)
        if (near(`vendor-${n}`, kit.vendors[(first + n) % kit.vendors.length], ...pitches[i])) n++;
      if (min >= 13) {
        near("games", kit.games, cx - aisle - 3, cy - aisle - 2);
        if (min >= 15) near("trade", kit.trade, cx + aisle + 3, cy + aisle + 2);
        const corners: [number, number][] = [[cx - aisle - 3, cy + aisle + 2], [x0 + 1, cy - aisle - 3], [x1 - 1, cy + aisle + 3]];
        kit.fixtures.slice(0, min >= 19 ? 3 : 1).forEach((piece, i) => near(`fixture-${i}`, piece, ...corners[i]));
      }
      // Planters stand in pairs at the ways in; a tree of the square's own beyond them.
      const gates: [number, number, number, number][] = [[cx, y1, 1, 0], [x0, cy, 0, 1], [x1, cy, 0, 1]];
      for (const [i, [gx, gy, dx, dy]] of gates.slice(0, min >= 13 ? 3 : 1).entries()) {
        const d = aisle + 1;
        if (open(gx - dx * d, gy - dy * d) && open(gx + dx * d, gy + dy * d))
          for (const side of [-1, 1]) put(`planter-${i}-${side}`, kit.planter, gx + side * dx * d, gy + side * dy * d);
        if (kit.tree && min >= 15 && dy)
          for (const side of [-1, 1]) put(`tree-${i}-${side}`, kit.tree, gx, gy + side * (d + 3));
      }
      if (kit.pigeons) {
        near("pigeons-0", kit.pigeons, cx + 3, socialCenter.y + 1, false);
        if (min >= 15) near("pigeons-1", kit.pigeons, cx - aisle - 4, cy - aisle - 3, false);
      }
    };
    const composeModernSquare = (court: Rect) => {
      const cx = court.x + (court.w >> 1), cy = court.y + (court.h >> 1) - 2;
      plan.objects = plan.objects.filter((o) => o.id !== `${site.id}-hearth`);
      eachCell(court, (x, y) => {
        const k = cellKey(x, y);
        const border = x === court.x || x === court.x + court.w - 1 || y === court.y || y === court.y + court.h - 1;
        if (plan.pavement!.get(k) !== "park") plan.streetSurfaces!.set(k, border ? "basalt" : "concrete");
        plan.lanes?.delete(k);
      });
      const place = (tag: string, name: string, sprite: string, at: Point, width = 1) => {
        const rect = { x: at.x - (width >> 1), y: at.y, w: width, h: 1 };
        if (!dry(rect, false)) return;
        eachCell(rect, (x, y) => { plan.solid.add(cellKey(x, y)); plan.reserved.add(cellKey(x, y)); });
        const prop = kerbProp(sprite);
        plan.objects.push({ id: `${site.id}-square-${tag}`, name, sprite, prop,
          kind: prop ? "container" : "monument", pos: pos(at), inventory: {}, claim: "landscape" });
      };
      const focus = focusFor(pack, rand("monument"), true, townRank);
      const ornament = fabric.square.focus ? ornaments[fabric.square.focus] : undefined;
      if (focus || ornament) {
        const half = Math.max(1, (focus?.w ?? 1) >> 1);
        for (let dx = -half + 1; dx < half; dx++) plan.solid.add(cellKey(cx + dx, cy));
        eachCell({ x: cx - half, y: cy - half, w: 2 * half + 1, h: 2 * half + 1 }, (x, y) => {
          const k = cellKey(x, y);
          plan.pavement!.set(k, "dais");
          plan.streetSurfaces!.set(k, "slab");
        });
        place("focus", focus?.label ?? ornament!.label,
          focus?.sprite ?? ornamentArt(pack, ornament!.id, true, rand("monument"), townRank)?.sprite ?? ornament!.focusSprite ?? ornament!.sprite, { x: cx, y: cy });
      }
      for (const [i, x] of [court.x + 2, court.x + court.w - 5].entries()) {
        for (const [j, y] of [court.y + 3, court.y + court.h - 7].entries()) {
          const bed = { x, y, w: 3, h: 3 };
          if (!dry(bed, false)) continue;
          eachCell(bed, (bx, by) => {
            const k = cellKey(bx, by);
            setSurface(k, "grass", 11);
            plan.pavement!.set(k, "verge");
            plan.reserved.add(k);
          });
          const at = { x: x + 1, y: y + 1 };
          plan.solid.add(cellKey(at.x, at.y));
          plan.objects.push({ id: `${site.id}-square-tree-${i}-${j}`, name: "Square tree",
            kind: "tree", pos: pos(at), sprite: landmarkTree(pack.setting, "common") ?? pack.trees[0], inventory: {}, claim: "landscape" });
          place(`bench-${i}-${j}`, "Park bench", furniture?.bench ?? "study-propb-park-bench-0", { x: x + 1, y: y + 4 }, 3);
        }
        const lamp = lampFor(pack);
        place(`lamp-${i}`, lamp.label, lamp.sprite, { x: x + 1, y: court.y + (court.h >> 1) });
        if (furniture) place(`bin-${i}`, "Litter bin", furniture.bin, { x: x + 3, y: court.y + court.h - 3 });
      }
      const source = plan.objects.find((o) => o.id === `${site.id}-water`)!;
      const piped = (pack.setting?.year ?? 0) >= 1900;
      source.name = kit?.water?.label ?? (piped ? "Drinking fountain" : "Public water pump");
      source.sprite = kit?.water?.sprite ?? (piped ? "study-propb-street-fountain-0" : "study-propb-pump-0");
      source.pos = pos({ x: court.x + 1, y: court.y + court.h - 2 });
      waterStand.x = source.pos.x + 1; waterStand.y = source.pos.y;
      place("newsstand", "Newspaper kiosk", furniture?.kiosk ?? "study-propb-newsstand-2",
        { x: court.x + court.w - 3, y: court.y + court.h - 2 }, 3);
      socialCenter.x = cx; socialCenter.y = cy + Math.max(3, ((focus?.w ?? 1) >> 1) + 2);
      plan.spawn = { ...socialCenter };
      dressSquare(court, cx, cy);
    };
    /** A square is composed from the fabric's spec: one centrepiece on a dais
     * scaled to the square, four corners, stalls along the lower edge. The
     * shared water and hearth objects already exist for routines; the first
     * water piece and the brazier become them rather than duplicating them. */
    const composeSquare = (court: Rect, civicRect?: Rect) => {
      const spec = fabric.square;
      const min = Math.min(court.w, court.h);
      const cx = court.x + Math.floor(court.w / 2),
        cy = court.y + Math.floor(court.h / 2);
      const source = plan.objects.find((o) => o.id === `${site.id}-water`)!;
      const hearth = plan.objects.find((o) => o.id === `${site.id}-hearth`)!;
      let water = false,
        fire = false;
      // Gas and coal cooked indoors: an industrial city's square keeps no open fire.
      const brazier = spec.hearth === "brazier" && !industrialAge;
      if (industrialAge && (spec.hearth !== "hidden" || !civicRect))
        plan.objects = plan.objects.filter((o) => o !== hearth);
      const bed = (rect: Rect, tag: string) => {
        if (!dry(rect, false)) return false;
        eachCell(rect, (x, y) => {
          const k = cellKey(x, y);
          setSurface(k, "grass", 11);
          plan.pavement!.set(k, "garden");
          plan.streetSurfaces!.delete(k);
        });
        const at = { x: rect.x + (rect.w >> 1), y: rect.y + (rect.h >> 1) };
        plan.solid.add(cellKey(at.x, at.y));
        plan.objects.push({
          id: `${site.id}-square-tree-${tag}`,
          name: "Square tree",
          kind: "tree",
          pos: pos(at),
          sprite: landmarkTree(pack.setting, "common") ?? pack.trees[0],
          inventory: {},
        });
        return true;
      };
      const place = (key: string, spot: Point, tag: string, focus = false) => {
        const piece = ornaments[key];
        if (!piece) return;
        if (!dry({ ...spot, w: piece.size, h: piece.size }, false)) return;
        if (piece.kind === "well") {
          if (water) return;
          water = true;
          const local = focus ? undefined : kit?.water;
          source.name = local?.label ?? piece.label;
          source.sprite = local?.sprite ?? (nativeOrnament(key) || ornamentArt(pack, key, focus, rand("water-art"), townRank)?.sprite || (focus && piece.focusSprite) || piece.sprite);
          source.pos = pos(spot);
          waterStand.x = spot.x + 1;
          waterStand.y = spot.y;
          return;
        }
        if (piece.kind === "fire") {
          if (fire || !brazier) return;
          fire = true;
          hearth.name = piece.label;
          hearth.pos = pos(spot);
          return;
        }
        if (focus) plan.solid.add(cellKey(spot.x, spot.y));
        // A square's centrepiece is the one ornament that has to be local.
        const local = focus ? focusFor(pack, rand("monument"), min >= 13, townRank) : undefined;
        if (local?.w) for (let dx = 1 - (local.w >> 1); dx < local.w >> 1; dx++) plan.solid.add(cellKey(spot.x + dx, spot.y));
        const art = ornamentArt(pack, key, focus, rand("ornament", tag), townRank);
        plan.objects.push({
          id: `${site.id}-${piece.id}-${tag}`,
          name: local?.label ?? art?.label ?? piece.label,
          kind: piece.kind,
          sprite:
            local?.sprite ??
            (focus ? undefined : municipal(key)) ??
            (nativeOrnament(key) || undefined) ??
            art?.sprite ??
            ((focus && piece.focusSprite) || piece.sprite),
          pos: pos(spot),
          inventory: {},
        });
      };
      // Centrepiece. The dais is a paving grade the raster raises, so it fits
      // any footprint; the piece itself is the only solid cell.
      let daisHalf = 0;
      if (spec.focus === "tree") {
        bed({ x: cx - 1, y: cy - 1, w: 3, h: 3 }, "focus");
        daisHalf = 1;
      } else if (spec.focus) {
        const piece = ornaments[spec.focus];
        if (piece && !piece.grounded) {
          const size = Math.min(7, 2 * Math.floor((min + 1) / 7) + 1);
          daisHalf = size >> 1;
          eachCell(
            { x: cx - daisHalf, y: cy - daisHalf, w: size, h: size },
            (x, y) => {
              // The platform is stone even where the square around it is earth.
              const k = cellKey(x, y);
              setSurface(k, "paving", 9);
              plan.pavement!.set(k, "dais");
              if (!plan.streetSurfaces!.has(k))
                plan.streetSurfaces!.set(k, "slab");
            },
          );
        }
        place(spec.focus, { x: cx, y: cy }, "focus", true);
        const corner = spec.daisCorners ?? "post";
        if (daisHalf >= 2 && min >= 15 && corner !== "none")
          for (const [i, [dx, dy]] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].entries())
            place(
              corner,
              { x: cx + dx * daisHalf, y: cy + dy * daisHalf },
              `dais-${i}`,
            );
      }
      // Talk, and the player's first step, happen at the foot of the
      // monument, not inside it.
      socialCenter.y = cy + Math.max(1, daisHalf) + 1;
      plan.spawn = { x: cx, y: socialCenter.y };
      // Corners. Every square gets water; a brazier fabric gets its fire.
      const list = spec.corners.filter((k) => brazier || k !== "brazier");
      const waterKeys = ["well", "fountain"];
      if (!water && !list.some((k) => waterKeys.includes(k)))
        list.splice(Math.min(3, list.length), 0, "well");
      if (brazier && !list.includes("brazier"))
        list.splice(Math.min(3, list.length), 0, "brazier");
      const anchors: [number, number, number, number][] = [
        [court.x, court.y, 1, 1],
        [court.x + court.w - 1, court.y, -1, 1],
        [court.x, court.y + court.h - 1, 1, -1],
        [court.x + court.w - 1, court.y + court.h - 1, -1, -1],
      ];
      for (const [i, [x0, y0, dx, dy]] of anchors.entries()) {
        if (!list.length) break;
        let key = list[i % list.length];
        if (key === "tree") {
          const rect = {
            x: dx > 0 ? x0 + 1 : x0 - 3,
            y: dy > 0 ? y0 + 1 : y0 - 3,
            w: 3,
            h: 3,
          };
          if (min >= 15 && bed(rect, `corner-${i}`)) continue;
          key = "planter";
        }
        place(key, { x: x0 + dx * 2, y: y0 + dy * 2 }, `corner-${i}`);
      }
      if (furniture?.column && min >= 11) {
        const at = { x: court.x + 2, y: cy + 2 };
        if (dry({ ...at, w: 1, h: 1 }, false) && !plan.solid.has(cellKey(at.x, at.y))) {
          plan.solid.add(cellKey(at.x, at.y));
          plan.objects.push({ id: `${site.id}-square-column`, name: "Advertising column", kind: "monument",
            sprite: furniture.column, pos: pos(at), inventory: {} });
        }
      }
      // A hidden hearth goes behind the civic range: still reachable for the
      // routines that cook and gather there, but off the square.
      if (spec.hearth === "hidden" && civicRect) {
        const r = civicRect;
        const rcx = r.x + (r.w >> 1),
          rcy = r.y + (r.h >> 1);
        const away =
          Math.abs(rcx - cx) > Math.abs(rcy - cy)
            ? { x: Math.sign(rcx - cx), y: 0 }
            : { x: 0, y: Math.sign(rcy - cy) };
        const behind = (t: number) =>
          away.x
            ? { x: away.x > 0 ? r.x + r.w : r.x - 1, y: r.y + t }
            : { x: r.x + t, y: away.y > 0 ? r.y + r.h : r.y - 1 };
        const span = away.x ? r.h : r.w;
        const spot = [span >> 1, 1, span - 2]
          .map(behind)
          .find(
            (q) =>
              dry({ ...q, w: 1, h: 1 }, false) &&
              !plan.solid.has(cellKey(q.x, q.y)) &&
              !roads.has(cellKey(q.x, q.y)),
          );
        if (spot) {
          hearth.pos = pos(spot);
          plan.reserved.add(cellKey(spot.x, spot.y));
        }
      }
      // Market counters line the square's lower edge, clear of the corners.
      const inset = min >= 13 ? 5 : 2;
      for (const [i, x] of [
        court.x + inset,
        court.x + court.w - inset - 1,
      ].entries()) {
        marketPitch({ x, y: court.y + court.h - 2 }, `${site.id}-market-${i}`, i + Math.floor(rand("stall") * 3));
      }
      // Costermongers' barrows work the square's upper edge; where rickshaws
      // ply for hire they wait there for fares, and can be taken out.
      const stand = pack.setting && rickshawsAt(pack.setting.year, modernity(pack.setting).id) ? pack.setting : undefined;
      if (stand && min >= 9)
        for (const [i, x] of [court.x + inset + 1, court.x + court.w - inset - 3].entries()) {
          const at = { x, y: court.y + 2 }, id = `${site.id}-square-rickshaw-${i}`;
          if (plan.solid.has(cellKey(x, at.y)) || !dry({ ...at, w: 1, h: 1 }, false)) continue;
          plan.objects.push({ id, name: "Rickshaw", kind: "monument", sprite: "cycle", cycle: cycleLookOf("rickshaw", stand.year, modernity(stand).id, `${seed}:${id}`),
            pos: pos(at), inventory: {}, claim: "landscape" });
        }
      dressSquare(court, cx, cy);
      if (!kit && industrialAge && pack.setting?.culture === "european" && min >= 11)
        for (const [i, x] of [court.x + inset + 1, court.x + court.w - inset - 2].entries()) {
          const at = { x, y: court.y + 2 };
          if (plan.solid.has(cellKey(x, at.y)) || !dry({ ...at, w: 1, h: 1 }, false)) continue;
          plan.solid.add(cellKey(x, at.y));
          plan.objects.push({ id: `${site.id}-square-barrow-${i}`, name: "Street barrow", kind: "monument",
            sprite: `study-propb-street-barrow-${Math.floor(rand("barrow", i) * 3)}`, pos: pos(at), inventory: {} });
        }
    };
    // Earth where feet wear it; ground nobody crosses grows over unless the
    // climate is too dry for it.
    const openGround: Terrain = pack.setting?.climate === "arid" ? "dirt" : "grass";
    const paintForecourt = (rect: Rect, stone?: StreetMaterial) => {
      if (!stone) gradeGround(rect);
      const material = stone ?? squareStone;
      eachCell(rect, (x, y) => {
        const key = cellKey(x, y);
        if (!dry({ x, y, w: 1, h: 1 }, false)) return;
        plan.reserved.add(key);
        roads.add(key);
        if (!setSurface(key, stone || profile.paved ? "paving" : "dirt", stone ? 11 : 8)) return;
        plan.pavement!.set(key, "court");
        if ((stone || profile.paved) && material) plan.streetSurfaces!.set(key, material);
      });
    };
    /** Lawns in the four quarters of a square, between walks that cross at
     * its centrepiece and a ring round it. Railed, each lawn has a gate on
     * the walk that runs north and south. */
    const gardenSquare = (court: Rect, railed: boolean) => {
      const mx = court.x + (court.w >> 1), my = court.y + (court.h >> 1) - (fabric.motor ? 2 : 0);
      const ring = Math.min(court.w, court.h) >= 19 ? 4 : 3;
      const lawn = new Set<string>();
      eachCell(court, (x, y) => {
        const ax = Math.abs(x - mx), ay = Math.abs(y - my), k = cellKey(x, y);
        // Railed, the lawns run to the footway; open, a paved walk goes round them.
        const rim = railed ? 0 : 2;
        if (x < court.x + rim || y < court.y + rim || x >= court.x + court.w - rim || y >= court.y + court.h - rim) return;
        if (ax <= 1 || ay <= 1 || Math.max(ax, ay) <= ring || !dry({ x, y, w: 1, h: 1 }, false) || !setSurface(k, "grass", 11)) return;
        plan.pavement!.set(k, "park");
        plan.streetSurfaces!.delete(k);
        // Lawn, not the square's public paving.
        roads.delete(k);
        lawn.add(k);
      });
      if (!railed) return;
      const inLawn = (x: number, y: number) => lawn.has(cellKey(x, y));
      const fenced = (x: number, y: number) => inLawn(x, y) &&
        [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !inLawn(x + dx, y + dy)) &&
        !(Math.abs(x - mx) === 2 && Math.abs(y - my) === ring + 2);
      squareRails.push(() => encloseYard(court, (x, y) => !inLawn(x, y), fenced, () => undefined, 100800, "x", "railing", undefined, true));
    };
    /** A paved square runs out over the footway and the verge to the kerb of
     * each street that passes it, so the street's trees stand on the square. */
    const reachKerb = (court: Rect) => {
      const carriageway = (k: string) => roads.has(k) && !plan.pavement!.get(k);
      const depth = (dx: number, dy: number) => {
        const from = { x: dx ? (dx < 0 ? court.x - 1 : court.x + court.w) : court.x + (court.w >> 1),
          y: dy ? (dy < 0 ? court.y - 1 : court.y + court.h) : court.y + (court.h >> 1) };
        for (let n = 0; n <= 5; n++) if (carriageway(cellKey(from.x + dx * n, from.y + dy * n))) return n;
        return 0;
      };
      const w = depth(-1, 0), e = depth(1, 0), n = depth(0, -1), south = depth(0, 1);
      eachCell({ x: court.x - w, y: court.y - n, w: court.w + w + e, h: court.h + n + south }, (x, y) => {
        const k = cellKey(x, y);
        if ((x >= court.x && x < court.x + court.w && y >= court.y && y < court.y + court.h) || carriageway(k) ||
          plan.solid.has(k) || !dry({ x, y, w: 1, h: 1 }, false)) return;
        const was = plan.pavement!.get(k);
        if (!setSurface(k, "paving", 9)) return;
        if (was) squareEdge.set(k, was);
        plan.pavement!.set(k, "square");
        if (squareStone) plan.streetSurfaces!.set(k, squareStone);
        plan.reserved.add(k);
        roads.add(k);
      });
    };
    const paintCourt = (court: Rect, square?: string, civicRect?: Rect) => {
      gradeGround(court);
      const material = squareStone;
      eachCell(court, (x, y) => {
        // Paving stops at the bank: a court laid over the river was a slab in the water.
        if (sample(x, y).water < 0) return;
        const key = cellKey(x, y);
        plan.reserved.add(key);
        if (!square) {
          if (setSurface(key, openGround, 3)) plan.pavement!.set(key, "court");
        }
        else {
          roads.add(key);
          if (
            setSurface(key, profile.paved ? "paving" : "dirt", 9)
          ) {
            plan.pavement!.set(key, "square");
            if (profile.paved && material) plan.streetSurfaces!.set(key, material);
          }
        }
      });
      plan.plots.push({
        ...court,
        id: `${site.id}-${square ? "square" : "urban-court"}-${plan.plots.length}`,
        kind: "public",
        access: {
          x: court.x + Math.floor(court.w / 2),
          y: court.y + Math.floor(court.h / 2),
        },
      });
      if (square) {
        socialCenter.x = court.x + Math.floor(court.w / 2);
        socialCenter.y = court.y + Math.floor(court.h / 2);
        // A city of kerbed streets builds its square to one of two patterns.
        const kind = pack.setting && profile.paved && (fabric.streetWall || (fabric.motor && !fabric.oldCore))
          ? squareKind(pack.setting) : undefined;
        if (kind?.form === "garden" && Math.min(court.w, court.h) >= 13) gardenSquare(court, kind.railed);
        if (fabric.motor) composeModernSquare(court);
        else composeSquare(court, civicRect);
        if (kind?.form === "place") reachKerb(court);
        // The centre is now the monument; anything that entered there
        // enters at its foot instead.
        for (const plot of plan.plots)
          if (plan.solid.has(cellKey(plot.access.x, plot.access.y)))
            plot.access = { ...socialCenter };
      }
      // Trees belong to planted court corners; the central passage stays clear.
      const garden = { x: court.x, y: court.y, w: 3, h: 3 };
      if (
        !square &&
        dry(garden, false) &&
        !roads.has(cellKey(garden.x + 1, garden.y + 1))
      ) {
        paint(garden, "grass", true, 11, "garden");
        plan.objects.push({
          id: `${site.id}-court-tree-${plan.plots.length}`,
          name: "Courtyard tree",
          kind: "tree",
          pos: pos({ x: garden.x + 1, y: garden.y + 1 }),
          sprite: pack.trees[0],
          inventory: {},
        });
      }
    };
    // A small town's block ground is grass; a city's is its own beaten earth
    // or paving, with grass only as edging round the houses.
    // A modern block is yard between its buildings; an older one is earth.
    const blockGround =
      (pack.setting?.year ?? 0) >= 1900 ? "grass" : (cityGround ?? "grass");
    const paintBlock = (block: Rect, given: Terrain = blockGround, role: Pavement = "yard") =>
      eachCell(block, (x, y) => {
        // Behind a Tokyo street front the yards and lanes were beaten earth.
        const ground = (meiji || role === "vacant") && given === "paving" ? "dirt" : given;
        const k = cellKey(x, y);
        if (dry({ x, y, w: 1, h: 1 }, false) && setSurface(k, ground, 2)) {
          plan.pavement!.set(k, role);
          if (ground === "paving") plan.streetSurfaces!.set(k, footwaySurface ?? "slab");
        }
      });
    const paintFootway = (rect: Rect) => {
      // A town of house plots had no sidewalks until the industrial age.
      if (!profile.paved || (plotted && !industrialAge)) return;
      eachCell(rect, (x, y) => {
        const k = cellKey(x, y);
        if (
          plan.solid.has(k) ||
          roads.has(k) ||
          !dry({ x, y, w: 1, h: 1 }, false)
        )
          return;
        if (setSurface(k, "paving", 5)) {
          plan.pavement!.set(k, "footway");
          plan.reserved.add(k);
          if (footwaySurface) plan.streetSurfaces!.set(k, footwaySurface);
        }
      });
    };
    const paintVerge = (rect: Rect) =>
      eachCell(rect, (x, y) => {
        const k = cellKey(x, y);
        if (plan.solid.has(k) || !dry({ x, y, w: 1, h: 1 }, false)) return;
        // An industrial city's boulevard trees stand in pits in the paving.
        const pavedVerge = industrialAge && !plotted;
        const verge = pavedVerge ? "paving" : cityGround === "dirt" ? "dirt" : "grass";
        if (setSurface(k, verge, 4)) {
          plan.pavement!.set(k, "verge");
          plan.reserved.add(k);
          if (pavedVerge && footwaySurface) plan.streetSurfaces!.set(k, footwaySurface);
        }
      });
    const paintVergeWalk = (rect: import("./blocks").Verge) => {
      if (!profile.paved) return;
      const horizontal = rect.axis === "x",
        before = rect.side < 0,
        walk = horizontal
          ? {
              x: rect.x,
              y: before ? rect.y - 2 : rect.y + rect.h,
              w: rect.w,
              h: 2,
            }
          : {
              x: before ? rect.x - 2 : rect.x + rect.w,
              y: rect.y,
              w: 2,
              h: rect.h,
            };
      eachCell(walk, (x, y) => {
        const k = cellKey(x, y);
        if (
          plan.solid.has(k) ||
          roads.has(k) ||
          !dry({ x, y, w: 1, h: 1 }, false)
        )
          return;
        if (setSurface(k, "paving", 5)) {
          plan.pavement!.set(k, "footway");
          if (footwaySurface) plan.streetSurfaces!.set(k, footwaySurface);
          plan.reserved.add(k);
        }
      });
    };
    const paintPark = (rect: Rect, index: number) => {
      let usable = 0;
      eachCell(rect, (x, y) => {
        const k = cellKey(x, y);
        if (
          plan.solid.has(k) ||
          roads.has(k) ||
          !dry({ x, y, w: 1, h: 1 }, false)
        )
          return;
        if (setSurface(k, "grass", 11)) {
          plan.pavement!.set(k, "park");
          plan.streetSurfaces!.delete(k);
          plan.reserved.add(k);
          usable++;
        }
      });
      if (usable < 6) return;
      const parkFlora = parkTrees(pack.setting);
      const shade = parkFlora?.shade.length ? parkFlora.shade : pack.trees;
      const formalPark = fabric.motor || industrialAge;
      if (formalPark && rect.w >= 8 && rect.h >= 8) {
        const cx = rect.x + (rect.w >> 1),
          cy = rect.y + (rect.h >> 1),
          minDim = Math.min(rect.w, rect.h);
        const doubleWalk = minDim >= 10;
        const walkX = (x: number) => doubleWalk ? (x === cx - 1 || x === cx) : x === cx;
        const walkY = (y: number) => doubleWalk ? (y === cy - 1 || y === cy) : y === cy;
        const rcx = doubleWalk ? cx - 0.5 : cx,
          rcy = doubleWalk ? cy - 0.5 : cy,
          roundelR = minDim >= 13 ? 2.55 : 1.75;
        const pathMaterial = footwaySurface ?? "concrete";
        const path = (x: number, y: number) => {
          const k = cellKey(x, y);
          if (plan.solid.has(k) || !dry({ x, y, w: 1, h: 1 }, false)) return;
          setSurface(k, "paving", 12);
          plan.pavement!.set(k, "footway");
          plan.streetSurfaces!.set(k, pathMaterial);
          plan.traffic.add(k);
          plan.reserved.add(k);
        };
        eachCell(rect, (x, y) => {
          const d2 = (x - rcx) ** 2 + (y - rcy) ** 2;
          if (walkX(x) || walkY(y) || d2 <= roundelR * roundelR) path(x, y);
        });
        for (const x of doubleWalk ? [cx - 1, cx] : [cx]) {
          path(x, rect.y - 1);
          path(x, rect.y + rect.h);
        }
        for (const y of doubleWalk ? [cy - 1, cy] : [cy]) {
          path(rect.x - 1, y);
          path(rect.x + rect.w, y);
        }
        const access = { x: cx, y: Math.min(rect.y + rect.h - 1, cy + (minDim >= 13 ? 3 : 2)) };
        plan.plots.push({ ...rect, id: `${site.id}-park-${index}`, kind: "public", access });
        // Central stone urn or regional planter on the paved roundel.
        const centreAt = { x: cx, y: cy };
        const centreKey = cellKey(centreAt.x, centreAt.y);
        if (!plan.solid.has(centreKey) && (centreAt.x !== access.x || centreAt.y !== access.y)) {
          const centrePiece = kit?.planter ?? { sprite: "study-propb-street-planter-3", label: "Stone urn" };
          plan.solid.add(centreKey);
          plan.objects.push({
            id: `${site.id}-park-${index}-centre`,
            name: centrePiece.label,
            kind: "monument",
            sprite: centrePiece.sprite,
            pos: pos(centreAt),
            inventory: {},
            claim: "landscape",
          });
        }
        // Four quadrant shade trees, with one regional ornamental/flowering accent tree.
        const xLeft = Math.max(rect.x + 2, Math.floor((rect.x + (doubleWalk ? cx - 1 : cx)) / 2));
        const xRight = Math.min(rect.x + rect.w - 3, Math.floor((cx + 1 + rect.x + rect.w - 1) / 2));
        const yTop = Math.max(rect.y + 2, Math.floor((rect.y + (doubleWalk ? cy - 1 : cy)) / 2));
        const yBot = Math.min(rect.y + rect.h - 3, Math.max(cy + 3, Math.floor((cy + 1 + rect.y + rect.h - 2) / 2)));
        const accentQuad = parkFlora?.accent ? (rand("park-accent", index) < 0.5 ? 2 : 3) : -1;
        const quads: [number, number][] = [
          [xLeft, yTop],
          [xRight, yTop],
          [xLeft, yBot],
          [xRight, yBot],
        ];
        for (const [q, [tx, ty]] of quads.entries()) {
          const k = cellKey(tx, ty);
          if (plan.pavement!.get(k) !== "park" || plan.solid.has(k)) continue;
          if (Math.hypot(tx - rcx, ty - rcy) < roundelR + 1.2) continue;
          const sprite = q === accentQuad ? parkFlora!.accent! : shade[(index + q) % shade.length];
          if (!sprite) continue;
          plan.solid.add(k);
          plan.objects.push({
            id: `${site.id}-park-${index}-tree-${q}`,
            name: q === accentQuad ? "Ornamental park tree" : "Park tree",
            kind: "tree",
            sprite,
            pos: pos({ x: tx, y: ty }),
            inventory: {},
          });
        }
        // Benches bordering the north side of the cross-walk and the south lawn edge
        // (kept clear in front of tree canopies).
        const benchSprite = kit?.bench?.sprite ?? furniture?.bench ?? "study-propb-park-bench-0";
        const southBenchY = Math.min(rect.y + rect.h - 2, Math.max(cy + 2, yBot + 2));
        const benchRows = minDim >= 11 ? [cy - 2, southBenchY] : [southBenchY];
        const benchCols = [Math.max(rect.x + 2, cx - 4), Math.min(rect.x + rect.w - 3, cx + 3)];
        let bCount = 0;
        for (const by of benchRows)
          for (const bx of benchCols) {
            if (by <= rect.y || by >= rect.y + rect.h - 1 || bx <= rect.x + 1 || bx >= rect.x + rect.w - 2) continue;
            if ([-1, 0, 1].some((dx) => plan.solid.has(cellKey(bx + dx, by)) || plan.pavement!.get(cellKey(bx + dx, by)) !== "park"))
              continue;
            plan.objects.push({
              id: `${site.id}-park-${index}-bench-${bCount++}`,
              name: "Park bench",
              kind: "monument",
              sprite: benchSprite,
              pos: pos({ x: bx, y: by }),
              inventory: {},
            });
            for (let dx = -1; dx <= 1; dx++) plan.solid.add(cellKey(bx + dx, by));
          }
        // Low corner flower/shrub bed on larger parks.
        if (minDim >= 12 && pack.setting?.climate !== "arid") {
          const fx = rect.x + 2, fy = rect.y + rect.h - 2, fk = cellKey(fx, fy);
          if (plan.pavement!.get(fk) === "park" && !plan.solid.has(fk))
            plan.objects.push({
              id: `${site.id}-park-${index}-shrub`,
              name: "Park border",
              kind: "monument",
              sprite: "nature-understory-flowering-heath",
              pos: pos({ x: fx, y: fy }),
              inventory: {},
              claim: "landscape",
            });
        }
        const bin = { x: cx + 2, y: rect.y + rect.h - 2 };
        if (furniture && !plan.solid.has(cellKey(bin.x, bin.y)) && bin.x < rect.x + rect.w - 1) {
          const prop = kerbProp(furniture.bin);
          plan.objects.push({ id: `${site.id}-park-${index}-bin`, name: "Litter bin", kind: prop ? "container" : "monument", prop,
            sprite: furniture.bin, pos: pos(bin), inventory: {} });
          plan.solid.add(cellKey(bin.x, bin.y));
        }
        return;
      }
      const at = { x: rect.x + (rect.w >> 1), y: rect.y + (rect.h >> 1) },
        treeKey = cellKey(at.x, at.y);
      const pocketAccess = { x: at.x, y: Math.min(rect.y + rect.h - 1, at.y + 1) };
      plan.plots.push({
        ...rect,
        id: `${site.id}-park-${index}`,
        kind: "public",
        access: pocketAccess,
      });
      const pocketTree = (industrialAge ? shade[index % shade.length] : undefined) ?? pack.trees[0];
      if (!plan.solid.has(treeKey) && pocketTree) {
        plan.solid.add(treeKey);
        plan.objects.push({
          id: `${site.id}-park-tree-${index}`,
          name: "Pocket park tree",
          kind: "tree",
          pos: pos(at),
          sprite: pocketTree,
          inventory: {},
        });
      }
      const bench = ornaments.bench,
        benchAt = { x: at.x + 2, y: at.y };
      if (
        bench &&
        !plan.solid.has(cellKey(benchAt.x, benchAt.y)) &&
        dry({ ...benchAt, w: 1, h: 1 }, false)
      )
        plan.objects.push({
          id: `${site.id}-park-bench-${index}`,
          name: bench.label,
          kind: bench.kind,
          sprite: kit?.bench?.sprite ?? furniture?.bench ?? mediterraneanProp(pack.setting, "bench") ?? bench.sprite,
          pos: pos(benchAt),
          inventory: {},
        });
    };
    const paintSquare = (court: Rect, index: number) => {
      gradeGround(court);
      const material = squareStone;
      eachCell(court, (x, y) => {
        if (sample(x, y).water < 0) return;
        const k = cellKey(x, y);
        plan.reserved.add(k);
        roads.add(k);
        if (
          setSurface(k, profile.paved ? "paving" : "dirt", 9) &&
          profile.paved
        ) {
          plan.pavement!.set(k, "square");
          if (material) plan.streetSurfaces!.set(k, material);
        }
      });
      const cx = court.x + (court.w >> 1),
        cy = court.y + (court.h >> 1);
      plan.plots.push({
        ...court,
        id: `${site.id}-square-${index + 2}`,
        kind: "public",
        access: { x: cx, y: cy + 2 },
      });
      const spec = fabric.square;
      const put = (key: string, at: Point, tag: string) => {
        const piece = ornaments[key];
        if (!piece || piece.kind === "well" || piece.kind === "fire") return;
        if (plan.solid.has(cellKey(at.x, at.y))) return;
        plan.objects.push({
          id: `${site.id}-square-${index + 2}-${piece.id}-${tag}`,
          name: piece.label,
          kind: piece.kind,
          sprite: nativeOrnament(key) || ornamentArt(pack, key, false, rand("ornament", key), townRank)?.sprite || piece.sprite,
          pos: pos(at),
          inventory: {},
        });
      };
      // A lesser centrepiece on a three-cell dais; a planted square keeps a tree.
      if (spec.focus === "tree") {
        const k = cellKey(cx, cy);
        setSurface(k, "grass", 11);
        plan.pavement!.set(k, "garden");
        plan.solid.add(k);
        plan.objects.push({
          id: `${site.id}-square-${index + 2}-tree`,
          name: "Square tree",
          kind: "tree",
          pos: pos({ x: cx, y: cy }),
          sprite: landmarkTree(pack.setting, "common") ?? pack.trees[0],
          inventory: {},
        });
      } else if (spec.focus && ornaments[spec.focus]) {
        if (!ornaments[spec.focus].grounded)
          eachCell({ x: cx - 1, y: cy - 1, w: 3, h: 3 }, (x, y) => {
            const k = cellKey(x, y);
            setSurface(k, "paving", 9);
            plan.pavement!.set(k, "dais");
            if (!plan.streetSurfaces!.has(k))
              plan.streetSurfaces!.set(k, "slab");
          });
        plan.solid.add(cellKey(cx, cy));
        put(spec.focus, { x: cx, y: cy }, "focus");
      }
      for (const [i, [dx, dy]] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].entries()) {
        const key = spec.corners[i % spec.corners.length];
        if (key === "tree") continue;
        put(
          key,
          {
            x: cx + dx * ((court.w >> 1) - 1),
            y: cy + dy * ((court.h >> 1) - 1),
          },
          `corner-${i}`,
        );
      }
    };
    const paintCity = (holds: (x: number, y: number) => boolean) => {
      if (!cityGround) return;
      const reach = r + 12;
      for (let y = c.y - reach; y <= c.y + reach; y++)
        for (let x = c.x - reach; x <= c.x + reach; x++) {
          if (!holds(x, y) || !dry({ x, y, w: 1, h: 1 }, false)) continue;
          const k = cellKey(x, y);
          if (setSurface(k, cityGround === "dirt" ? openGround : cityGround, 1))
            plan.pavement!.set(k, "vacant");
          const besideRoad =
            !roads.has(k) &&
            [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ].some(([dx, dy]) => {
              const n = cellKey(x + dx, y + dy);
              // An earth street has no kerb.
              const laid = plan.surface.get(n);
              return roads.has(n) && (plotted ? laid === "paving" : laid !== "dirt");
            });
          if (
            profile.paved &&
            besideRoad &&
            plan.pavement!.get(k) !== "verge" &&
            setSurface(k, "paving", 5)
          ) {
            plan.pavement!.set(k, "footway");
            if (footwaySurface) plan.streetSurfaces!.set(k, footwaySurface);
          }
        }
    };
    const workGear = new Set(plan.objects.filter(o => o.freight || o.prop === "lotWheelbarrow")
      .flatMap(o => spriteVisualCells(o.sprite, o.pos).map(p => cellKey(p.x, p.y))));
    const streetLamps: Furniture[] = [];
    const furnish = (piece: Furniture, street = false) => {
      if (street && piece.kind === "lamp") { streetLamps.push(piece); return; }
      const k = cellKey(piece.x, piece.y);
      if (
        plan.solid.has(k) || aisles.has(k) ||
        !dry({ x: piece.x, y: piece.y, w: 1, h: 1 }, false)
      )
        return;
      const pavement = plan.pavement!.get(k);
      // Not in the roadway: a lamp stands on the footway, a tree in the verge.
      if (roads.has(k) && pavement !== "footway" && pavement !== "verge" && !squareEdge.has(k))
        return;
      if (piece.kind === "tree") {
        if (plan.placement.clearance.has(k)) return;
        if (pavement !== "verge" && squareEdge.get(k) !== "verge") return;
        const sprite = industrialAge && meiji
          ? `study-propb-city-willow-${Math.floor(rand("plane", piece.x, piece.y) * 2)}`
          : industrialAge && !plotted
          ? `study-propb-city-plane-${Math.floor(rand("plane", piece.x, piece.y) * 3)}`
          : pack.trees[0];
        if (workGear.size && treePlacementEnvelope(sprite, piece).clearance.some(p => workGear.has(cellKey(p.x,p.y)))) return;
        plan.solid.add(k);
        plan.reserved.add(k);
        plan.objects.push({
          id: `${site.id}-street-tree-${piece.x}-${piece.y}`,
          name: "Street tree",
          kind: "tree",
          pos: pos(piece),
          sprite,
          inventory: {},
        });
        return;
      }
      const item = ornaments[piece.kind === "lamp" ? "lamp" : "planter"];
      if (!item) return;
      // A lamp is whatever this place and date lit its streets with.
      const lamp = piece.kind === "lamp" ? lampFor(pack) : undefined;
      plan.objects.push({
        id: `${site.id}-${item.id}-${piece.x}-${piece.y}`,
        name: lamp?.label ?? item.label,
        kind: item.kind,
        sprite: lamp?.sprite ?? furniture?.planter ?? (nativeOrnament("planter") || undefined) ?? (fabric.motor ? "study-propb-municipal-planter-0" : ornamentArt(pack, item.id, false, 0, townRank)?.sprite ?? item.sprite),
        pos: pos(piece),
        inventory: {},
      });
      return true;
    };
    const campuses = plan.plots.filter(p => p.id.includes("-worksite-") || p.id.includes("-waterfront-"));
    const urbanDry = (rect: Rect, occupied = true) => dry(rect, occupied) &&
      !campuses.some(p => rect.x < p.x+p.w && rect.x+rect.w > p.x && rect.y < p.y+p.h && rect.y+rect.h > p.y);
    urbanLots = urbanNeighborhood(site, pack, seed, {
        lay,
        dry: urbanDry,
        elevation: (x, y) => sample(x, y).elevation,
        shore: urbanShore(),
        bank: (x, y) => {
          const f = sample(x, y);
          return f.water >= 4 && f.water < 6.5 && f.kind !== "lake";
        },
        river: (x, y) => {
          const f = sample(x, y);
          return f.water < 4 && f.kind === "river";
        },
        paintQuay: (rect) =>
          eachCell(rect, (x, y) => {
            const k = cellKey(x, y);
            if (plan.solid.has(k) || roads.has(k)) return;
            plan.reserved.add(k);
            roads.add(k);
            if (
              setSurface(k, profile.paved ? "paving" : "dirt", 5) &&
              profile.paved
            )
              plan.pavement!.set(k, "footway");
          }),
        // A town that paves its streets walls the river it is built along:
        // stone to the water, not a paved corner ending in mud.
        embank: profile.paved
          ? (x, y) => {
              const f = sample(x, y);
              if (f.quay || f.kind !== "river" || f.water <= -8 || f.water >= RIVER_WALK) return;
              const k = cellKey(x, y);
              (plan.embankment ??= new Map()).set(k, riverWall);
              // Blocks stop four cells from water; the walk takes the half by the wall.
              if (f.water < 0 || plan.solid.has(k) || roads.has(k)) return;
              plan.reserved.add(k);
              roads.add(k);
              if (setSurface(k, "paving", 5)) {
                plan.pavement!.set(k, "footway");
                if (footwaySurface) plan.streetSurfaces!.set(k, footwaySurface);
              }
            }
          : undefined,
        bridge: (() => {
          const ends = [
            ...connections.filter((p) => p.kind === "bridge"),
            ...(selected ? [selected] : []),
          ].flatMap((b) => [b.points[0], b.points.at(-1)!]);
          return ends.sort(
            (a, b) =>
              Math.hypot(a.x - c.x, a.y - c.y) -
              Math.hypot(b.x - c.x, b.y - c.y),
          )[0];
        })(),
        paintCourt,
        paintForecourt,
        paintSquare,
        paintVerge,
        paintVergeWalk,
        paintFootway,
        paintPark,
        paintIndustrial: (rect, buildings, index) => {
          const year = pack.setting?.year ?? 1950;
          const built = (x: number, y: number) => buildings.some((b) => inside(b, x, y));
          const sited = [...buildings]
            .map((b) => {
              const door = b.sprite ? paintedDoor({ ...b, sprite: b.sprite }) : undefined;
              const entrance = door ? { x: door.x, y: door.y + 1 } : { x: b.x + (b.w >> 1), y: b.y + b.h };
              return { ...b, entrance };
            })
            .sort((a, b) => b.w * b.h - a.w * a.h);
          const main = sited[0];
          const kindMatch = /^modern-ind-(power|refinery|steelworks|gasworks|cement|freight|grain|auto|logistics|tech)-/.exec(main?.sprite ?? "");
          const plantKind = kindMatch ? kindMatch[1] : "works";
          const yardMat = year < 1920 ? "sett" : "concrete";
          const driveMat = year < 1920 ? "cobble" : "asphalt";
          const gateX = Math.max(
            rect.x + 3,
            Math.min(rect.x + rect.w - 4, main ? Math.round(main.entrance.x) : rect.x + (rect.w >> 1)),
          );
          const gateY = rect.y + rect.h - 1;
          const access = rect.x + rect.w - 2;

          // Keep every plant entrance, its loading apron, and a drive aisle to the street clear.
          const keepClear = new Set<string>();
          for (let dx = -2; dx <= 2; dx++)
            for (let dy = -2; dy <= 0; dy++) keepClear.add(cellKey(gateX + dx, gateY + dy));
          // Keep a continuous service aisle along the east drive so multi-building yards stay routable.
          const driveX = rect.x + rect.w - 2;
          for (let y = rect.y; y <= gateY; y++) {
            keepClear.add(cellKey(driveX, y));
            if (rect.w >= 22) keepClear.add(cellKey(driveX - 1, y));
          }
          for (const b of sited) {
            const ex = Math.round(b.entrance.x), ey = Math.round(b.entrance.y);
            for (let dx = -1; dx <= 1; dx++) {
              for (let dy = 0; dy <= 2; dy++) keepClear.add(cellKey(ex + dx, ey + dy));
              for (let y = ey; y <= gateY; y++) keepClear.add(cellKey(ex + dx, y));
            }
            // Horizontal connector from each building's door apron to the east service aisle and main gate.
            const yWalk = Math.min(gateY - 1, Math.max(rect.y + 1, ey));
            const loX = Math.min(ex, gateX, driveX), hiX = Math.max(ex, gateX, driveX);
            for (let x = loX; x <= hiX; x++) {
              keepClear.add(cellKey(x, yWalk));
              keepClear.add(cellKey(x, Math.min(gateY - 1, yWalk + 1)));
            }
          }

          // Paint compound yard concrete/sett and access lanes asphalt/cobble.
          eachCell(rect, (x, y) => {
            const k = cellKey(x, y);
            if (plan.solid.has(k) || plan.lanes?.has(k) || plan.tracks?.has(k)) return;
            setSurface(k, "paving", 12);
            plan.pavement!.set(k, "yard");
            const inDrive = (x >= access - 2 || (Math.abs(x - gateX) <= 2 && y >= gateY - 4)) && !built(x, y);
            plan.streetSurfaces!.set(k, inDrive ? driveMat : yardMat);
            plan.reserved.add(k);
          });

          // Loading bays south of each industrial building.
          plan.loadingBays ??= new Map();
          for (const b of buildings) {
            const bayY = b.y + b.h + 1 < rect.y + rect.h ? b.y + b.h + 1 : b.y + b.h;
            const avail = rect.y + rect.h - bayY;
            const bayH = Math.min(3, Math.max(0, avail));
            const bay = { x: b.x + 2, y: bayY, w: Math.min(5, Math.max(1, b.w - 4)), h: bayH };
            if (bay.h > 0 && bay.y + bay.h <= rect.y + rect.h)
              eachCell(bay, (x, y) => {
                const k = cellKey(x, y);
                if (!built(x, y) && !plan.solid.has(k)) {
                  plan.loadingBays!.set(k, bay);
                  keepClear.add(k);
                }
              });
          }

          // Short single-track freight spur when the compound borders the city railway.
          const rail = plan.railway;
          if (rail && year >= 1845) {
            const tracks = (plan.tracks ??= new Map());
            if (rail.axis === "x" && rect.x + rect.w > rail.lo + 4 && rect.x < rail.hi - 4) {
              const northDist = rect.y - (rail.level + rail.span);
              const southDist = rail.level - (rect.y + rect.h);
              const fromNorth = northDist >= 0 && northDist <= 10;
              const fromSouth = !fromNorth && southDist >= 0 && southDist <= 10;
              if (fromNorth || fromSouth) {
                const candidates = [rect.x + rect.w - 4, rect.x + 2, rect.x + rect.w - 6, rect.x + 4];
                for (const sx of candidates) {
                  if (sx <= rect.x || sx + 1 >= rect.x + rect.w - 1) continue;
                  const yStart = fromNorth ? rail.level + rail.span : rect.y + rect.h - Math.min(rect.h - 2, 10);
                  const yEnd = fromNorth ? rect.y + Math.min(rect.h - 2, 10) : rail.level - 1;
                  let ok = true;
                  for (let y = yStart; y <= yEnd && ok; y++)
                    for (let a = 0; a < 2; a++) {
                      const k = cellKey(sx + a, y);
                      if (built(sx + a, y) || plan.solid.has(k) || keepClear.has(k) || plan.lanes?.has(k)) ok = false;
                    }
                  if (!ok) continue;
                  for (let y = yStart; y <= yEnd; y++)
                    for (let a = 0; a < 2; a++) {
                      const k = cellKey(sx + a, y);
                      tracks.set(k, { axis: "y", at: a });
                      setSurface(k, "paving", 7);
                      plan.pavement!.set(k, "rail");
                      plan.streetSurfaces!.delete(k);
                      keepClear.add(k);
                    }
                  break;
                }
              }
            } else if (rail.axis === "y" && rect.y + rect.h > rail.lo + 4 && rect.y < rail.hi - 4) {
              const westDist = rect.x - (rail.level + rail.span);
              const eastDist = rail.level - (rect.x + rect.w);
              const fromWest = westDist >= 0 && westDist <= 10;
              const fromEast = !fromWest && eastDist >= 0 && eastDist <= 10;
              if (fromWest || fromEast) {
                const candidates = [rect.y + rect.h - 4, rect.y + 2, rect.y + (rect.h >> 1)];
                for (const sy of candidates) {
                  if (sy <= rect.y || sy + 1 >= rect.y + rect.h - 1) continue;
                  const xStart = fromWest ? rail.level + rail.span : rect.x + rect.w - Math.min(rect.w - 2, 12);
                  const xEnd = fromWest ? rect.x + Math.min(rect.w - 2, 12) : rail.level - 1;
                  let ok = true;
                  for (let x = xStart; x <= xEnd && ok; x++)
                    for (let a = 0; a < 2; a++) {
                      const k = cellKey(x, sy + a);
                      if (built(x, sy + a) || plan.solid.has(k) || keepClear.has(k) || plan.lanes?.has(k)) ok = false;
                    }
                  if (!ok) continue;
                  for (let x = xStart; x <= xEnd; x++)
                    for (let a = 0; a < 2; a++) {
                      const k = cellKey(x, sy + a);
                      tracks.set(k, { axis: "x", at: a });
                      setSurface(k, "paving", 7);
                      plan.pavement!.set(k, "rail");
                      plan.streetSurfaces!.delete(k);
                      keepClear.add(k);
                    }
                  break;
                }
              }
            }
          }

          // Perimeter chain-link fence (1920+) or Victorian brick perimeter wall (<1920).
          const fenceFamily = year < 1920 ? "brick-works-wall" : "works-fence";
          const midY = rect.y + (rect.h >> 1);
          const eastGateOpen = rect.w >= 24 && !built(rect.x + rect.w - 1, midY);
          const parts: { x: number; y: number; frame: string }[] = [];
          eachCell(rect, (x, y) => {
            const horizontal = y === rect.y || y === gateY;
            if (!horizontal && x !== rect.x && x !== rect.x + rect.w - 1) return;
            const k = cellKey(x, y);
            if (built(x, y) || plan.solid.has(k) || keepClear.has(k) || plan.tracks?.has(k)) return;
            if (y === gateY && Math.abs(x - gateX) <= 2) return;
            if (eastGateOpen && x === rect.x + rect.w - 1 && Math.abs(y - midY) <= 1) return;
            parts.push({ x, y, frame: `study-propb-${fenceFamily}-${horizontal ? 0 : 1}` });
            plan.solid.add(k);
          });
          if (parts.length > 0) plan.enclosures.push({ ...rect, gate: { x: gateX, y: gateY }, parts });

          const interior = (x: number, y: number) =>
            x > rect.x && x < rect.x + rect.w - 1 && y > rect.y && y < gateY;
          const canPlace = (x0: number, y0: number, w: number, h: number, pad = 0) => {
            for (let y = y0 - pad; y < y0 + h + pad; y++)
              for (let x = x0 - pad; x < x0 + w + pad; x++) {
                if (!interior(x, y)) return false;
                const k = cellKey(x, y);
                if (built(x, y) || plan.solid.has(k) || keepClear.has(k) || plan.tracks?.has(k)) return false;
              }
            return true;
          };
          const claim = (x0: number, y0: number, w: number, h: number) => {
            for (let y = y0; y < y0 + h; y++)
              for (let x = x0; x < x0 + w; x++) plan.solid.add(cellKey(x, y));
          };
          let propSeq = 0;
          const placeProp = (name: string, sprite: string, x0: number, y0: number, w: number, h: number, pad = 0) => {
            if (!canPlace(x0, y0, w, h, pad)) return false;
            plan.objects.push({
              id: `${site.id}-works-${index}-p${propSeq++}`,
              name,
              kind: "monument",
              sprite,
              pos: pos({ x: x0 + (w >> 1), y: y0 + h - 1 }),
              inventory: {},
              claim: "landscape",
            });
            claim(x0, y0, w, h);
            return true;
          };

          // Gatehouse & striped boom barrier guarding the main south vehicle gate or drive throat.
          const gateVariant = year < 1920 ? 0 : year < 1975 ? 1 : 2;
          const gateTries: [number, number][] = [
            [gateX - 5, gateY - 2],
            [gateX + 3, gateY - 2],
            ...(main ? [[main.x - 4, gateY - 2] as [number, number], [main.x + main.w + 1, gateY - 2] as [number, number]] : []),
            [rect.x + rect.w - 5, midY - 3],
            [gateX - 6, gateY - 3],
          ];
          for (const [gx, gy] of gateTries) {
            if (placeProp("Factory gatehouse", `study-propb-gatehouse-${gateVariant}`, gx, gy, 3, 2)) break;
          }

          // Worker parking bay with era-matched vehicles (1925+) and commuter bike racks.
          const pool = year >= 1925 && pack.setting ? vehiclePool(pack.setting) : [];
          if (pool.length) {
            let parked = 0;
            const maxCars = rect.w >= 34 ? 5 : rect.w >= 24 ? 4 : 2;
            const tryParkRow = (xStart: number, xEnd: number, yBase: number) => {
              for (let x = xStart; x + 2 <= xEnd && parked < maxCars; x += 3) {
                const car = parkedCar(pool, rand("works-car", index, x, yBase), rand("works-paint", index, x, yBase));
                if (!car) continue;
                const len = carLength(car.model, "y");
                const yTop = yBase - len + 1;
                if (!canPlace(x, yTop, 2, len)) continue;
                for (let py = yTop - 1; py <= yBase + 1; py++)
                  for (let px = x - 1; px <= x + 2; px++)
                    if (interior(px, py) && !built(px, py) && !plan.tracks?.has(cellKey(px, py)))
                      plan.streetSurfaces!.set(cellKey(px, py), "asphalt");
                const face = parked % 2 === 0 ? "n" : "s";
                plan.objects.push({
                  id: `${site.id}-works-${index}-car-${parked++}`,
                  name: car.label,
                  description: car.about,
                  kind: "monument",
                  sprite: `vehicle-${car.model}-${car.paint}-${face}`,
                  pos: pos({ x, y: yBase }),
                  inventory: {},
                  claim: "landscape",
                  car: { model: car.model, paint: car.paint, rect: [x, yTop, x + 1, yBase] },
                });
                claim(x, yTop, 2, len);
              }
            };
            // Prefer open south apron flanks, then east/west flanks.
            tryParkRow(rect.x + 2, gateX - 6, gateY - 1);
            tryParkRow(gateX + 4, rect.x + rect.w - 3, gateY - 1);
            if (parked < 2) tryParkRow(rect.x + 2, rect.x + rect.w - 3, rect.y + 5);
          }
          if (year >= 1920 && year <= 1995) {
            let racks = 0;
            for (const [bx, by] of [
              [gateX + 3, gateY - 1],
              [gateX - 6, gateY - 1],
              [gateX + 3, gateY - 3],
              [gateX - 6, gateY - 3],
            ] as [number, number][]) {
              if (racks >= 2) break;
              if (placeProp("Workers' bicycle rack", `study-propb-bike-rack-${racks % 2}`, bx, by, 3, 1)) racks++;
            }
          }

          // Compact yard outbuilding (substation, corrugated tool shed, or Victorian boiler annex).
          const shedVariant = (plantKind === "power" || plantKind === "tech") ? 1 : (plantKind === "gasworks" || plantKind === "freight" || year < 1920) ? 2 : index % 2;
          const shedName = shedVariant === 1 ? "Electrical substation" : shedVariant === 2 ? "Boiler annex" : "Maintenance shed";
          const shedCandidates: [number, number][] = [
            [rect.x + rect.w - 6, rect.y + 2],
            [rect.x + 2, rect.y + 2],
            [rect.x + rect.w - 6, gateY - 5],
            [rect.x + 2, gateY - 5],
            [rect.x + rect.w - 6, midY - 1],
            [rect.x + 2, midY - 1],
          ];
          for (const [sx, sy] of shedCandidates) {
            if (placeProp(shedName, `study-propb-yard-shed-${shedVariant}`, sx, sy, 4, 3, 1)) break;
          }

          // Plant-tailored yard staging props (stockpiles, containers, pipes, skips, drums, crates).
          type StageSpec = { name: string; sprite: string; w: number; h: number };
          const staging: StageSpec[] = [];
          const containerV = (index + Math.floor(rand("cont", index) * 3)) % 3;
          if (plantKind === "power") {
            staging.push(
              { name: "Coal stockpile", sprite: "study-propb-bulk-heap-0", w: 3, h: 2 },
              { name: "Armoured cable reels", sprite: "study-propb-pipe-stack-2", w: 3, h: 2 },
              { name: "Yard waste skip", sprite: "study-propb-industrial-dumpster-0", w: 3, h: 2 },
              { name: "Stacked crates", sprite: "study-propb-crate-stack-0", w: 2, h: 2 },
            );
          } else if (plantKind === "steelworks") {
            staging.push(
              { name: "Iron ore and scrap heap", sprite: "study-propb-bulk-heap-1", w: 3, h: 2 },
              { name: "Rolled steel I-beams", sprite: "study-propb-pipe-stack-1", w: 3, h: 2 },
              { name: "Scrap metal skip", sprite: "study-propb-industrial-dumpster-1", w: 3, h: 2 },
              { name: "Stacked crates", sprite: "study-propb-crate-stack-1", w: 2, h: 2 },
            );
          } else if (plantKind === "refinery") {
            staging.push(
              { name: "Flanged steel pipes", sprite: "study-propb-pipe-stack-0", w: 3, h: 2 },
              ...(year >= 1960 ? [{ name: "Shipping container", sprite: `study-propb-shipping-container-${containerV}`, w: 3, h: 2 }] : []),
              { name: "Industrial waste skip", sprite: "study-propb-industrial-dumpster-2", w: 3, h: 2 },
              { name: "Steel oil drum", sprite: "study-propb-steel-drum-0", w: 1, h: 1 },
              { name: "Steel oil drum", sprite: "study-propb-steel-drum-1", w: 1, h: 1 },
            );
          } else if (plantKind === "cement") {
            staging.push(
              { name: "Limestone aggregate mound", sprite: "study-propb-bulk-heap-2", w: 3, h: 2 },
              ...(year >= 1960 ? [{ name: "Shipping container", sprite: `study-propb-shipping-container-${containerV}`, w: 3, h: 2 }] : []),
              { name: "Stacked cement pallets", sprite: "study-propb-crate-stack-2", w: 2, h: 2 },
              { name: "Yard waste skip", sprite: "study-propb-industrial-dumpster-0", w: 3, h: 2 },
            );
          } else if (plantKind === "gasworks") {
            staging.push(
              { name: "Gas coal stockpile", sprite: "study-propb-bulk-heap-0", w: 3, h: 2 },
              { name: "Cast-iron gas mains", sprite: "study-propb-pipe-stack-0", w: 3, h: 2 },
              { name: "Coal sacks", sprite: "study-propb-coal-sacks-0", w: 2, h: 1 },
              { name: "Tar drum", sprite: "study-propb-steel-drum-1", w: 1, h: 1 },
            );
          } else if (plantKind === "freight") {
            staging.push(
              { name: "Crated railway freight", sprite: "study-propb-crate-stack-0", w: 2, h: 2 },
              { name: "Crated goods", sprite: "study-propb-crate-stack-1", w: 2, h: 2 },
              { name: "Coal sacks", sprite: "study-propb-coal-sacks-0", w: 2, h: 1 },
              { name: "Iron rail pipes", sprite: "study-propb-pipe-stack-0", w: 3, h: 2 },
            );
          } else if (plantKind === "grain") {
            staging.push(
              { name: "Grain & chaff hopper mound", sprite: "study-propb-bulk-heap-2", w: 3, h: 2 },
              { name: "Bagged grain pallets", sprite: "study-propb-crate-stack-2", w: 2, h: 2 },
              { name: "Yard waste skip", sprite: "study-propb-industrial-dumpster-0", w: 3, h: 2 },
            );
          } else if (plantKind === "auto") {
            staging.push(
              ...(year >= 1960 ? [{ name: "Parts shipping container", sprite: `study-propb-shipping-container-${containerV}`, w: 3, h: 2 }] : []),
              { name: "Stamped chassis steel", sprite: "study-propb-pipe-stack-1", w: 3, h: 2 },
              { name: "Crated engine assemblies", sprite: "study-propb-crate-stack-1", w: 2, h: 2 },
              { name: "Press-shop scrap skip", sprite: "study-propb-industrial-dumpster-1", w: 3, h: 2 },
            );
          } else if (plantKind === "logistics") {
            staging.push(
              { name: "Intermodal shipping container", sprite: `study-propb-shipping-container-${containerV}`, w: 3, h: 2 },
              { name: "Intermodal shipping container", sprite: `study-propb-shipping-container-${(containerV + 1) % 3}`, w: 3, h: 2 },
              { name: "Palletized freight", sprite: "study-propb-crate-stack-2", w: 2, h: 2 },
              { name: "Dock compactor skip", sprite: "study-propb-industrial-dumpster-2", w: 3, h: 2 },
            );
          } else if (plantKind === "tech") {
            staging.push(
              { name: "Clean-room supply container", sprite: "study-propb-shipping-container-1", w: 3, h: 2 },
              { name: "Chilled-water conduit stack", sprite: "study-propb-pipe-stack-2", w: 3, h: 2 },
              { name: "Sealed equipment crates", sprite: "study-propb-crate-stack-0", w: 2, h: 2 },
            );
          } else {
            staging.push(
              ...(year >= 1960 ? [{ name: "Shipping container", sprite: `study-propb-shipping-container-${containerV}`, w: 3, h: 2 }] : []),
              { name: "Stacked steel pipes", sprite: `study-propb-pipe-stack-${index % 2}`, w: 3, h: 2 },
              { name: "Factory waste skip", sprite: `study-propb-industrial-dumpster-${index % 3}`, w: 3, h: 2 },
              { name: "Packed factory supplies", sprite: `study-propb-crate-stack-${index % 3}`, w: 2, h: 2 },
            );
          }
          // Add extra shipping container + pipe/beam rack on wide yards so east & west aprons feel active.
          if (year >= 1965 && rect.w >= 30) {
            staging.push(
              { name: "Shipping container", sprite: `study-propb-shipping-container-${(containerV + 1) % 3}`, w: 3, h: 2 },
              { name: "Stacked steel pipes", sprite: `study-propb-pipe-stack-${(index + 1) % 3}`, w: 3, h: 2 },
            );
          }
          staging.push(
            { name: "Factory oil drum", sprite: `study-propb-steel-drum-${index % 3}`, w: 1, h: 1 },
            { name: "Factory oil drum", sprite: `study-propb-steel-drum-${(index + 1) % 3}`, w: 1, h: 1 },
          );

          // Scan open interior slots so yard clusters breathe cleanly; relax padding only if needed.
          const slots: [number, number][] = [];
          for (let y = rect.y + 2; y <= gateY - 2; y += 2)
            for (let x = rect.x + 2; x <= rect.x + rect.w - 4; x += 3)
              slots.push([x, y]);
          // Deterministic shuffle per compound so every yard reads organically.
          slots.sort((a, b) => rand("stage", index, a[0], a[1]) - rand("stage", index, b[0], b[1]));
          for (const item of staging) {
            let placedItem = false;
            for (const pad of item.w >= 3 ? [1, 0] : [0]) {
              for (const [sx, sy] of slots) {
                if (placeProp(item.name, item.sprite, sx, sy, item.w, item.h, pad)) {
                  placedItem = true;
                  break;
                }
              }
              if (placedItem) break;
            }
          }

          // Tall corner yard floodlight towers (illuminated at night via fire.ts).
          const mastSprite = `study-propb-floodlight-mast-${year < 1920 ? 1 : 0}`;
          const mastName = year < 1920 ? "Factory arc-lamp mast" : "Yard floodlight tower";
          let masts = 0;
          for (const [lx, ly] of [
            [rect.x + 1, rect.y + 1],
            [rect.x + rect.w - 2, rect.y + 1],
            [rect.x + 1, gateY - 1],
            [rect.x + rect.w - 2, gateY - 1],
            [rect.x + 2, gateY - 1],
            [rect.x + rect.w - 3, gateY - 1],
          ] as [number, number][]) {
            if (masts >= 4) break;
            if (placeProp(mastName, mastSprite, lx, ly, 1, 1)) masts++;
          }
        },
        churchyard: (yard, church) => churchyards.push({ yard, church }),
        plant: (at, key) => {
          const k = cellKey(at.x, at.y);
          const sprite = pack.trees[key % pack.trees.length],
            envelope = treePlacementEnvelope(sprite, at);
          if (
            plan.solid.has(k) ||
            roads.has(k) ||
            plan.reserved.has(k) ||
            envelopeConflicts(plan.placement, envelope) ||
            !dry({ ...at, w: 1, h: 1 }, false)
          )
            return false;
          claimEnvelope(plan.placement, envelope);
          plan.reserved.add(k);
          plan.objects.push({
            id: `${site.id}-plot-tree-${at.x}-${at.y}`,
            name: "Tree",
            kind: "tree",
            pos: pos(at),
            sprite,
            inventory: {},
          });
          return true;
        },
        furnish,
        courtWell: (at, id) => {
          plan.solid.add(cellKey(at.x, at.y));
          plan.objects.push({ id: `${site.id}-${id}-well`, name: "Courtyard well", kind: "well",
            pos: pos(at), sprite: nativeOrnament("well") || "well", inventory: {} });
        },
        paintGround: (ground, surface, id, name, garden, ward) => {
          const { x, y, w, h } = ground;
          const rect = { x, y, w, h };
          precinctGrounds.push(ground);
          const planting = garden && plantParterre(garden);
          if (garden) {
            plan.parterre = garden;
            const gateX = x + w - 1, cy = ground.entry.y, screen = gateX - 2;
            const parts: { x: number; y: number; frame: string }[] = [];
            const put = (kind: string, px: number, py: number) => {
              parts.push({ frame: `made:palace:${id}:forecourt:${kind}:0`, x: px, y: py });
              plan.solid.add(cellKey(px, py));
            };
            for (let py = y + 1; py < y + h - 1; py++) {
              if (Math.abs(py - cy) < 3) continue;
              put(py === y + 1 || py === y + h - 2 ? "gate-pier" : "grille-ns", screen, py);
              if (Math.abs(py - cy) === 3) {
                put("grille-ew", screen + 1, py);
                put("gate-pier", gateX, py);
              }
            }
            // Close the palace forecourt & garden grounds along north, south, and west edges with iron railings and stone piers.
            for (let px = x; px < screen; px++) {
              const pier = px === x || (px - x) % 8 === 0;
              put(pier ? "gate-pier" : "grille-ew", px, y);
              put(pier ? "gate-pier" : "grille-ew", px, y + h - 1);
            }
            for (let py = y + 1; py < y + h - 1; py++) {
              put((py - y) % 8 === 0 ? "gate-pier" : "grille-ns", x, py);
            }
            plan.enclosures.push({ ...rect, gate: ground.entry, parts });
            const ornament = (kind: "orange" | "bust", px: number, py: number) => {
              const prop = `palace-${kind}`;
              plan.objects.push({ id: `${site.id}-${kind}-${px}-${py}`, name: propDefs[prop].name, kind: "monument", prop,
                pos: pos({ x: px, y: py }), inventory: {}, sprite: `made:palace:${id}:forecourt:${kind}:${garden.seed}` });
            };
            for (const py of [y + 2, y + h - 3])
              for (let px = garden.x + garden.w + 2; px < screen - 1; px += garden.royal ? 5 : 6)
                ornament("orange", px, py);
            for (const py of [cy - 2, cy + 2]) ornament("bust", garden.x + garden.w, py);

            // Post royal/household sentries flanking the main palace iron gates + an usher inside the forecourt.
            const sec = govSecurityFor(pack.setting, undefined, "palace");
            const canPost = (q: Point) => {
              const k = cellKey(q.x, q.y);
              return !plan.solid.has(k) && plan.surface.get(k) !== "water" && dry({ ...q, w: 1, h: 1 }, false);
            };
            for (const [j, py] of [cy - 2, cy + 2].entries()) {
              const at = [{ x: gateX - 1, y: py }, { x: screen - 1, y: py }].find(canPost);
              if (!at) continue;
              const rest = { x: Math.max(x + 2, at.x - 3), y: py };
              for (const night of [false, true]) {
                const sentry = watchman(seed, pack, `${site.id}-${id}-palace-sentry-${j}${night ? "-n" : ""}`, [at, at],
                  { at, rest, night, torch: night && j === 0, face: 1, doing: "Guarding the palace gates",
                    precinct: { id, name, kind: "palace", strict: true } }, false, true);
                sentry.role = sec.guardTitle;
                plan.actors.push(sentry);
              }
            }
            const usherAt = [{ x: screen - 3, y: cy - 1 }, { x: screen - 3, y: cy + 1 }].find(canPost);
            if (usherAt) {
              const usher = person(seed, pack.setting!, `${site.id}-${id}-palace-usher`, "civil-servant", sec.bureaucratTitle,
                characterSex(seed, `${site.id}-${id}-usher`) === "female" ? "female" : "male", 34 + Math.floor(rand("usher-age") * 22), usherAt, Number.MAX_SAFE_INTEGER);
              delete usher.wayfarer;
              usher.post = { at: usherAt, rest: { x: usherAt.x - 2, y: usherAt.y }, night: false, face: 1,
                doing: "Attending callers at the forecourt", precinct: { id, name, kind: "palace", strict: true, bureaucrat: true } };
              plan.actors.push(usher);
            }
          }
          eachCell(rect, (x, y) => {
            const k = cellKey(x, y);
            plan.reserved.add(k);
            if (ward && !inside(ward, x, y)) {
              if (setSurface(k, openGround, 9)) plan.pavement!.set(k, openGround === "grass" ? "verge" : "yard");
              return;
            }
            if (garden && planting && inside(garden, x, y)) {
              const plant = planting.cells[(y - garden.y) * garden.w + x - garden.x];
              if (setSurface(k, plant === GRAVEL ? "dirt" : "grass", 11)) plan.pavement!.set(k, plant === GRAVEL ? "court" : "park");
              if (plant === WATER || plant === BED) plan.solid.add(k);
              return;
            }
            if (garden) {
              const edge = Math.min(y - rect.y, rect.y + rect.h - 1 - y);
              const lawn = edge >= 1 && edge <= (garden.royal ? 4 : 2) && x > garden.x + garden.w && x < rect.x + rect.w - 3;
              if (setSurface(k, lawn ? "grass" : "dirt", 10)) {
                plan.pavement!.set(k, lawn ? "park" : "court");
                if (!lawn) (plan.earth ??= new Map()).set(k, "gravel");
              }
              return;
            }
            roads.add(k);
            const paved = surface === "paving" && profile.paved;
            if (!setSurface(k, surface === "paving" && !paved ? "dirt" : surface, 9)) return;
            plan.pavement!.set(k, "court");
            if (paved && squareStone) plan.streetSurfaces!.set(k, squareStone);
          });
          plan.plots.push({ ...rect, id: `${site.id}-precinct-${id}-${x}-${y}`, kind: "public",
            access: ground.entry, precinct: { id, name, street: ground.street, garden } });
        },
        paintGovDistrict: ({
          ground, ward, gate, id, govId, name, archetype, enclosure, paving,
          heroRect, heroDoor, wingRects, wingDoors, courtProps, seed: gSeed,
        }) => {
          const rect: Rect = { x: ground.x, y: ground.y, w: ground.w, h: ground.h };
          precinctGrounds.push(ground);
          const inner: Rect = ward
            ? { x: ward.x + 1, y: ward.y + 1, w: ward.w - 2, h: ward.h - 2 }
            : { x: rect.x + 1, y: rect.y + 1, w: rect.w - 2, h: rect.h - 2 };
          const cuts = (plan.canals ??= new Map());
          const decks = (plan.culverts ??= new Set());
          const baseStone = paving === "cobble" ? "cobble" : paving === "slab" ? "slab" : squareStone ?? "slab";
          const entryPt = gate ?? ground.entry;
          const axisX = heroDoor.x;

          const buildingFoot = (px: number, py: number) =>
            inside(heroRect, px, py) || wingRects.some((wr) => inside(wr, px, py));

          // Walkable avenues connecting the street entry, hero door, and flanking wing doors.
          const walk = new Set<string>();
          const markWalk = (r: Rect) => eachCell(r, (x, y) => walk.add(cellKey(x, y)));
          markWalk({ x: ground.entry.x - 2, y: ground.entry.y - 2, w: 5, h: 5 });
          markWalk({ x: entryPt.x - 2, y: entryPt.y - 2, w: 5, h: 5 });
          markWalk({ x: heroRect.x, y: heroDoor.y, w: heroRect.w, h: 2 });
          markWalk({ x: axisX - 2, y: heroDoor.y, w: 5, h: Math.max(1, inner.y + inner.h - heroDoor.y) });
          // Connect horizontal entry (east/west) to central axis cleanly.
          const linkY = Math.min(inner.y + inner.h - 2, Math.max(heroDoor.y + 1, entryPt.y));
          markWalk({
            x: Math.min(entryPt.x, axisX) - 1,
            y: linkY - 1,
            w: Math.abs(entryPt.x - axisX) + 3,
            h: 3,
          });
          // Connect outer ground entry to ward gate across the outer approach.
          markWalk({
            x: Math.min(ground.entry.x, entryPt.x) - 2,
            y: Math.min(ground.entry.y, entryPt.y) - 2,
            w: Math.abs(ground.entry.x - entryPt.x) + 5,
            h: Math.abs(ground.entry.y - entryPt.y) + 5,
          });
          for (const wd of wingDoors) {
            markWalk({ x: wd.x - 2, y: wd.y, w: 5, h: 2 });
            markWalk({
              x: Math.min(wd.x, axisX),
              y: wd.y,
              w: Math.abs(wd.x - axisX) + 1,
              h: 2,
            });
          }

          // 1. Paint base precinct ground and outer verge.
          eachCell(rect, (x, y) => {
            const k = cellKey(x, y);
            plan.reserved.add(k);
            if (ward && !inside(ward, x, y)) {
              const onApproach = walk.has(k);
              if (onApproach) {
                roads.add(k);
                if (setSurface(k, "paving", 10)) {
                  plan.pavement!.set(k, "court");
                  plan.streetSurfaces!.set(k, baseStone);
                }
              } else if (setSurface(k, openGround, 9)) {
                plan.pavement!.set(k, openGround === "grass" ? "verge" : "yard");
              }
              return;
            }
            roads.add(k);
            if (paving === "sand") {
              if (setSurface(k, "sand", 10)) plan.pavement!.set(k, "court");
            } else {
              if (setSurface(k, "paving", 10)) {
                plan.pavement!.set(k, "court");
                plan.streetSurfaces!.set(k, baseStone);
              }
            }
          });

          // Helper to paint crisp lawn panels, marble paving, water basins, and bridges.
          const paintLawn = (r: Rect) =>
            eachCell(r, (x, y) => {
              if (!inside(inner, x, y) || buildingFoot(x, y)) return;
              const k = cellKey(x, y);
              if (walk.has(k)) return;
              roads.delete(k);
              if (setSurface(k, "grass", 11)) {
                plan.pavement!.set(k, "park");
                plan.streetSurfaces?.delete(k);
              }
            });
          const paintStone = (r: Rect, mat: "slab" | "cobble" | "basalt" = "slab") =>
            eachCell(r, (x, y) => {
              if (!inside(inner, x, y) || buildingFoot(x, y)) return;
              const k = cellKey(x, y);
              roads.add(k);
              if (setSurface(k, "paving", 12)) {
                plan.pavement!.set(k, "court");
                plan.streetSurfaces!.set(k, mat);
              }
            });
          const paintBasin = (r: Rect, asCanal: "wet" | "moat" = "moat") => {
            // 1-cell dressed stone coping frame around the water.
            paintStone({ x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }, "slab");
            eachCell(r, (x, y) => {
              if (!inside(inner, x, y) || buildingFoot(x, y)) return;
              const k = cellKey(x, y);
              roads.delete(k);
              if (setSurface(k, "water", 12)) {
                plan.pavement?.delete(k);
                plan.streetSurfaces?.delete(k);
                plan.solid.add(k);
                cuts.set(k, asCanal);
              }
            });
          };
          const paintBridge = (r: Rect) =>
            eachCell(r, (x, y) => {
              if (!inside(inner, x, y)) return;
              const k = cellKey(x, y);
              cuts.delete(k);
              plan.solid.delete(k);
              roads.add(k);
              if (setSurface(k, "bridge", 13)) {
                decks.add(k);
                plan.pavement!.set(k, "court");
              }
            });

          const placedKeys = new Set<string>();
          const placeMonument = (
            px: number,
            py: number,
            sprite: string,
            label: string,
            tag: string,
            prop?: string,
            allowOnWalk = false,
          ) => {
            if (!inside(inner, px, py) || buildingFoot(px, py)) return false;
            const k = cellKey(px, py);
            if ((!allowOnWalk && walk.has(k)) || plan.solid.has(k) || placedKeys.has(k)) return false;
            if (plan.objects.some((o) => Math.abs(o.pos.x - px) <= 1 && Math.abs(o.pos.y - py) <= 1)) return false;
            placedKeys.add(k);
            plan.solid.add(k);
            plan.objects.push({
              id: `${site.id}-gov-${id}-${tag}-${px}-${py}`,
              name: label,
              kind: "monument",
              ...(prop ? { prop } : {}),
              sprite,
              pos: pos({ x: px, y: py }),
              inventory: {},
              claim: "landscape",
            });
            return true;
          };

          const plantGovTree = (px: number, py: number, key: number) => {
            if (!pack.trees.length || !inside(inner, px, py) || buildingFoot(px, py)) return false;
            const k = cellKey(px, py);
            if (walk.has(k) || plan.solid.has(k) || placedKeys.has(k)) return false;
            const sprite = pack.trees[Math.abs(key) % pack.trees.length];
            const envelope = treePlacementEnvelope(sprite, { x: px, y: py });
            if (envelopeConflicts(plan.placement, envelope)) return false;
            claimEnvelope(plan.placement, envelope);
            placedKeys.add(k);
            plan.objects.push({
              id: `${site.id}-gov-tree-${px}-${py}`,
              name: "Tree",
              kind: "tree",
              pos: pos({ x: px, y: py }),
              sprite,
              inventory: {},
            });
            return true;
          };

          // 2. Ceremonial court region below hero steps (between wings and down to entrance).
          const courtTop = heroDoor.y + 2;
          const courtBot = inner.y + inner.h - 2;
          const courtH = courtBot - courtTop + 1;
          const courtLeft = wingRects.length
            ? Math.max(inner.x + 2, ...wingRects.filter((w) => w.x + w.w <= axisX).map((w) => w.x + w.w + 2))
            : inner.x + 3;
          const courtRight = wingRects.length
            ? Math.min(inner.x + inner.w - 3, ...wingRects.filter((w) => w.x >= axisX).map((w) => w.x - 2))
            : inner.x + inner.w - 4;
          const courtW = courtRight - courtLeft + 1;
          const midY = courtTop + Math.floor(courtH / 2);

          if (archetype === "mall-axis") {
            // Flanking emerald mall lawns on left and right + central marble reflecting pool.
            const lawnTop = wingRects.length ? Math.max(...wingRects.map((w) => w.y + w.h + 2)) : courtTop + 1;
            const leftW = axisX - 5 - (inner.x + 1);
            const rightX = axisX + 6;
            const rightW = inner.x + inner.w - 2 - rightX;
            if (courtBot - lawnTop >= 3) {
              if (leftW >= 3) paintLawn({ x: inner.x + 1, y: lawnTop, w: leftW, h: courtBot - lawnTop });
              if (rightW >= 3) paintLawn({ x: rightX, y: lawnTop, w: rightW, h: courtBot - lawnTop });
            }
            // Reflecting pool centered on axis with clear 2-cell marble promenades around all 4 sides.
            const poolTop = courtTop + 1;
            const poolBot = courtBot - 4;
            const poolH = poolBot - poolTop + 1;
            const poolW = courtW >= 11 ? 5 : courtW >= 9 ? 3 : 0;
            if (poolW > 0 && poolH >= 4) {
              const px0 = axisX - (poolW >> 1);
              eachCell({ x: px0, y: poolTop, w: poolW, h: poolH }, (x, y) => walk.delete(cellKey(x, y)));
              paintBasin({ x: px0, y: poolTop, w: poolW, h: poolH }, "moat");
              markWalk({ x: px0 - 2, y: poolTop - 1, w: 2, h: poolH + 2 });
              markWalk({ x: px0 + poolW, y: poolTop - 1, w: 2, h: poolH + 2 });
            }
            // Civic obelisk (Washington Monument / civic spire) or modernist sculpture on a paved plinth south of the pool.
            const modernCivic = id.includes("modern");
            const obeliskY = Math.min(courtBot - 1, Math.max(courtTop + 1, poolH >= 4 ? poolBot + 2 : midY));
            paintStone({ x: axisX - 2, y: obeliskY - 1, w: 5, h: 3 }, "slab");
            placeMonument(
              axisX,
              obeliskY,
              modernCivic ? "study-propb-monument-11" : "study-propb-monument-25",
              modernCivic ? "Civic monument" : "Civic obelisk",
              "obelisk",
              undefined,
              true,
            );
            // Symmetrical shade trees set cleanly inside both green mall lawns.
            const leftTreeX = inner.x + 1 + Math.max(2, Math.floor(leftW / 2));
            const rightTreeX = rightX + Math.max(2, Math.floor(rightW / 2));
            for (const ty of [lawnTop + 2, courtBot - 3]) {
              if (ty < lawnTop + 1 || ty > courtBot - 2) continue;
              if (leftW >= 5) plantGovTree(leftTreeX, ty, gSeed + ty);
              if (rightW >= 5) plantGovTree(rightTreeX, ty, gSeed + ty + 3);
            }
          } else if (archetype === "cour-honneur") {
            // Checkered marble & basalt Cour d'Honneur directly before the Palais.
            const checkerBot = Math.min(courtBot - 1, courtTop + Math.max(4, Math.floor(courtH * 0.45)));
            for (let y = courtTop; y <= checkerBot; y++) {
              for (let x = courtLeft; x <= courtRight; x++) {
                paintStone({ x, y, w: 1, h: 1 }, (x + y) % 2 === 0 ? "slab" : "basalt");
              }
            }
            // Formal parterre lawn beds framing the lower esplanade + baroque fountain / equestrian statue.
            const parTop = checkerBot + 2;
            if (courtBot - parTop >= 3) {
              const lw = axisX - 4 - (inner.x + 2);
              if (lw >= 3) paintLawn({ x: inner.x + 2, y: parTop, w: lw, h: courtBot - parTop });
              const rx = axisX + 5;
              const rw = inner.x + inner.w - 3 - rx;
              if (rw >= 3) paintLawn({ x: rx, y: parTop, w: rw, h: courtBot - parTop });
            }
            const monY = Math.min(courtBot - 1, checkerBot + 2);
            placeMonument(
              axisX,
              monY,
              gSeed % 2 === 0 ? "study-propb-monument-5" : "study-propb-monument-0",
              gSeed % 2 === 0 ? "Grand state fountain" : "Equestrian monument",
              "centrepiece",
              undefined,
              true,
            );
            // Potted orange trees and carved stone busts lining the Cour d'Honneur.
            for (let ox = courtLeft + 1; ox <= courtRight - 1; ox += 4) {
              if (Math.abs(ox - axisX) <= 3) continue;
              placeMonument(ox, heroDoor.y + 1, `made:palace:${id}:forecourt:orange:${gSeed}`, "Potted orange tree", "orange", undefined, true);
            }
            placeMonument(axisX - 4, heroDoor.y + 1, `made:palace:${id}:forecourt:bust:${gSeed}`, "Marble bust", "bust-l", undefined, true);
            placeMonument(axisX + 4, heroDoor.y + 1, `made:palace:${id}:forecourt:bust:${gSeed}`, "Marble bust", "bust-r", undefined, true);
          } else if (archetype === "sacred-dromos") {
            // Crisp sandstone-slab processional dromos bisecting the golden sand temenos court.
            paintStone({ x: axisX - 2, y: heroDoor.y, w: 5, h: inner.y + inner.h - heroDoor.y }, "slab");
            // Twin granite obelisks flanking the Great Pylon steps.
            placeMonument(axisX - 5, heroDoor.y + 1, "study-propb-monument-24", "Granite obelisk", "obelisk-l", undefined, true);
            placeMonument(axisX + 5, heroDoor.y + 1, "study-propb-monument-24", "Granite obelisk", "obelisk-r", undefined, true);
            // Processional brazier columns lining the dromos.
            for (let dy = courtTop + 2; dy <= courtBot - 1; dy += 4) {
              placeMonument(axisX - 3, dy, "study-propb-brazier-post-0", "Temple brazier", `brazier-l-${dy}`);
              placeMonument(axisX + 3, dy, "study-propb-brazier-post-0", "Temple brazier", `brazier-r-${dy}`);
            }
            // Stepped Sacred Lake off to one side of the inner temenos + date palms.
            const lakeTop = wingRects.length ? Math.max(...wingRects.map((w) => w.y + w.h + 2)) : courtTop + 2;
            const lakeH = Math.min(5, courtBot - lakeTop - 1);
            const lakeW = Math.min(7, axisX - 5 - (inner.x + 2));
            if (lakeW >= 4 && lakeH >= 3) {
              const lx = inner.x + 2;
              paintBasin({ x: lx, y: lakeTop, w: lakeW, h: lakeH });
              plantGovTree(lx + lakeW + 1, lakeTop, gSeed + 1);
              plantGovTree(lx + lakeW + 1, lakeTop + lakeH - 1, gSeed + 2);
            }
            for (let ty = courtTop + 1; ty <= courtBot - 1; ty += 5) {
              plantGovTree(inner.x + inner.w - 3, ty, gSeed + ty);
            }
          } else if (archetype === "imperial-court") {
            // Transverse Golden Water Canal bridged by 3 ceremonial marble bridges.
            const canalY = Math.min(courtBot - 3, Math.max(courtTop + 3, midY + 1));
            if (courtH >= 7 && inner.w >= 20) {
              const cx0 = inner.x + 2, cw = inner.w - 4;
              for (let y = canalY; y <= canalY + 1; y++) {
                for (let x = cx0; x < cx0 + cw; x++) {
                  if (buildingFoot(x, y)) continue;
                  const k = cellKey(x, y);
                  roads.delete(k);
                  if (setSurface(k, "water", 12)) {
                    plan.pavement?.delete(k);
                    plan.streetSurfaces?.delete(k);
                    plan.solid.add(k);
                    cuts.set(k, "moat");
                  }
                }
              }
              // Central Imperial Bridge + left & right Minister Bridges.
              paintBridge({ x: axisX - 1, y: canalY, w: 3, h: 2 });
              if (axisX - 7 > cx0 + 1) paintBridge({ x: axisX - 7, y: canalY, w: 2, h: 2 });
              if (axisX + 6 < cx0 + cw - 2) paintBridge({ x: axisX + 6, y: canalY, w: 2, h: 2 });
            }
            // Tortoise steles & stone lanterns flanking the marble terrace.
            placeMonument(axisX - 5, heroDoor.y + 1, "study-propb-monument-20", "Imperial stele on a tortoise", "stele-l", undefined, true);
            placeMonument(axisX + 5, heroDoor.y + 1, "study-propb-monument-20", "Imperial stele on a tortoise", "stele-r", undefined, true);
            placeMonument(axisX - 3, courtBot - 1, "study-propb-monument-19", "Carved stone lantern", "lantern-l");
            placeMonument(axisX + 3, courtBot - 1, "study-propb-monument-19", "Carved stone lantern", "lantern-r");
            if (courtTop + 1 < canalY - 1) {
              placeMonument(axisX - 5, courtTop + 1, "study-propb-street-planter-7", "Imperial pine jar", "pine-l");
              placeMonument(axisX + 5, courtTop + 1, "study-propb-street-planter-7", "Imperial pine jar", "pine-r");
            }
          } else if (archetype === "charbagh-divan") {
            // Classic four-fold Charbagh garden quadrants separated by stone-lined water channels.
            const gTop = wingRects.length ? Math.max(...wingRects.map((w) => w.y + w.h + 2)) : courtTop + 1;
            const gBot = courtBot - 1;
            const gMidY = gTop + Math.floor((gBot - gTop) / 2);
            if (gBot - gTop >= 5 && inner.w >= 18) {
              const qLeftW = axisX - 3 - (inner.x + 2);
              const qRightX = axisX + 4;
              const qRightW = inner.x + inner.w - 3 - qRightX;
              const qTopH = gMidY - 1 - gTop;
              const qBotY = gMidY + 2;
              const qBotH = gBot - qBotY + 1;
              if (qLeftW >= 3 && qTopH >= 2) paintLawn({ x: inner.x + 2, y: gTop, w: qLeftW, h: qTopH });
              if (qRightW >= 3 && qTopH >= 2) paintLawn({ x: qRightX, y: gTop, w: qRightW, h: qTopH });
              if (qLeftW >= 3 && qBotH >= 2) paintLawn({ x: inner.x + 2, y: qBotY, w: qLeftW, h: qBotH });
              if (qRightW >= 3 && qBotH >= 2) paintLawn({ x: qRightX, y: qBotY, w: qRightW, h: qBotH });
              // Transverse water runnel bridged at the central axis.
              for (let x = inner.x + 2; x <= inner.x + inner.w - 3; x++) {
                if (Math.abs(x - axisX) <= 2 || buildingFoot(x, gMidY)) continue;
                const k = cellKey(x, gMidY);
                if (walk.has(k)) continue;
                roads.delete(k);
                if (setSurface(k, "water", 12)) {
                  plan.pavement?.delete(k);
                  plan.solid.add(k);
                  cuts.set(k, "wet");
                }
              }
              paintBridge({ x: axisX - 1, y: gMidY, w: 3, h: 1 });
              // Cypress / citrus trees in the 4 quadrants.
              for (const tx of [inner.x + 3, inner.x + inner.w - 4]) {
                plantGovTree(tx, gTop + 1, gSeed + tx);
                plantGovTree(tx, gBot - 1, gSeed + tx + 5);
              }
            }
            const southAsian = pack.setting?.culture === "south-asian";
            placeMonument(
              axisX,
              gMidY,
              southAsian ? "study-propb-monument-21" : "study-propb-monument-18",
              southAsian ? "Carved chhatri pavilion" : "Marble courtyard fountain",
              "charbagh-focus",
              undefined,
              true,
            );
            placeMonument(axisX - 4, heroDoor.y + 1, "study-propb-street-planter-4", "Potted bitter-orange tree", "citrus-l", undefined, true);
            placeMonument(axisX + 4, heroDoor.y + 1, "study-propb-street-planter-4", "Potted bitter-orange tree", "citrus-r", undefined, true);
          } else if (archetype === "forum-plaza") {
            // Broad sunlit forum / Plaza Mayor with green corner parterres + honorific column or statue fountain.
            const classical = pack.year < 650;
            const pTop = wingRects.length ? Math.max(...wingRects.map((w) => w.y + w.h + 2)) : courtTop + 2;
            if (courtBot - pTop >= 4 && inner.w >= 20) {
              // A forum is paved from wall to wall; a later plaza is two lawns under trees, a walk between.
              const lawnW = classical ? 4 : Math.max(4, Math.floor(inner.w / 2) - 7), lawnH = classical ? Math.min(4, courtBot - pTop) : courtBot - pTop - 1;
              for (const [i, x] of [inner.x + 2, inner.x + inner.w - 2 - lawnW].entries()) {
                paintLawn({ x, y: pTop, w: lawnW, h: lawnH });
                for (let n = 0, tx = x + 1; tx < x + lawnW; tx += 5, n++)
                  for (const ty of lawnH > 6 ? [pTop + 1, pTop + lawnH - 2] : [pTop + 1]) plantGovTree(tx, ty, gSeed + i * 20 + n * 2 + ty);
              }
            }
            placeMonument(
              axisX,
              midY,
              classical ? "study-propb-monument-13" : "study-propb-monument-5",
              classical ? "Honorific column" : "Civic plaza fountain",
              "forum-centre",
              undefined,
              true,
            );
            placeMonument(
              axisX - 5,
              Math.min(heroDoor.y + 6, midY),
              classical ? "study-propb-monument-14" : "study-propb-monument-2",
              classical ? "Statue of a magistrate" : "Bronze civic statue",
              "statue-l",
              undefined,
              true,
            );
            placeMonument(
              axisX + 5,
              Math.min(heroDoor.y + 6, midY),
              classical ? "study-propb-monument-14" : "study-propb-monument-3",
              classical ? "Statue of a magistrate" : "Bronze civic statue",
              "statue-r",
              undefined,
              true,
            );
          } else {
            // Ceremonial precinct (Mesoamerican / Andean stepped pyramid-palace & African royal court).
            const african = pack.setting?.culture === "west-central-african" || pack.setting?.culture === "east-southern-african";
            if (paving === "sand") {
              paintStone({ x: axisX - 2, y: heroDoor.y, w: 5, h: inner.y + inner.h - heroDoor.y }, "slab");
            }
            placeMonument(
              axisX,
              midY,
              african
                ? "study-propb-square-focus-4"
                : pack.setting?.culture === "andean"
                  ? "study-propb-square-focus-6"
                  : pack.year < 950
                    ? "study-propb-monument-23"
                    : "study-propb-square-focus-5",
              african ? "Royal assembly tree" : "Ceremonial stone dais",
              "ceremonial-focus",
              undefined,
              true,
            );
            // Four corner braziers framing the ceremonial axis.
            for (const [bx, by, tag] of [
              [axisX - 5, heroDoor.y + 1, "nw"],
              [axisX + 5, heroDoor.y + 1, "ne"],
              [axisX - 4, courtBot - 1, "sw"],
              [axisX + 4, courtBot - 1, "se"],
            ] as const) {
              placeMonument(bx, by, "study-propb-brazier-post-0", "Ceremonial brazier", `brazier-${tag}`, undefined, true);
            }
          }

          // 3. Full 4-sided wrought-iron grille & gate piers (or perimeter stone piers/bollards for open civic plazas).
          if ((enclosure === "grille" || enclosure === "open-curb") && !ward) {
            const parts: { x: number; y: number; frame: string }[] = [];
            const putPart = (frame: string, px: number, py: number) => {
              if (buildingFoot(px, py)) return;
              const k = cellKey(px, py);
              if (walk.has(k) || plan.solid.has(k)) return;
              parts.push({ frame, x: px, y: py });
              plan.solid.add(k);
            };
            const x0 = rect.x, x1 = rect.x + rect.w - 1, y0 = rect.y, y1 = rect.y + rect.h - 1;
            if (enclosure === "grille") {
              for (let px = x0; px <= x1; px++) {
                const corner = px === x0 || px === x1;
                const rhythm = (px - x0) % 8 === 0;
                const gapS = Math.abs(px - ground.entry.x) <= 2 && ground.entry.y >= y1 - 1;
                const gatePierS = Math.abs(px - ground.entry.x) === 3 && ground.entry.y >= y1 - 1;
                if (!gapS) putPart(`made:palace:${id}:forecourt:${corner || gatePierS || rhythm ? "gate-pier" : "grille-ew"}:0`, px, y1);
                putPart(`made:palace:${id}:forecourt:${corner || rhythm ? "gate-pier" : "grille-ew"}:0`, px, y0);
              }
              for (let py = y0 + 1; py < y1; py++) {
                const rhythm = (py - y0) % 8 === 0;
                const gapE = Math.abs(py - ground.entry.y) <= 2 && ground.entry.x >= x1 - 1;
                const gapW = Math.abs(py - ground.entry.y) <= 2 && ground.entry.x <= x0 + 1;
                const pierE = Math.abs(py - ground.entry.y) === 3 && ground.entry.x >= x1 - 1;
                const pierW = Math.abs(py - ground.entry.y) === 3 && ground.entry.x <= x0 + 1;
                if (!gapE) putPart(`made:palace:${id}:forecourt:${pierE || rhythm ? "gate-pier" : "grille-ns"}:0`, x1, py);
                if (!gapW) putPart(`made:palace:${id}:forecourt:${pierW || rhythm ? "gate-pier" : "grille-ns"}:0`, x0, py);
              }
            } else {
              // Architectural perimeter piers / civic bollards framing open plazas and forums cleanly.
              const bollard = govId === "modern-civic" ? "study-propb-street-bollard-1" : `made:palace:${id}:forecourt:gate-pier:0`;
              const step = govId === "modern-civic" ? 3 : 4;
              for (let px = x0; px <= x1; px += step) {
                const gapS = Math.abs(px - ground.entry.x) <= 3 && ground.entry.y >= y1 - 1;
                if (!gapS) putPart(bollard, px, y1);
                putPart(bollard, px, y0);
              }
              for (let py = y0 + step; py < y1; py += step) {
                if (!(Math.abs(py - ground.entry.y) <= 3 && ground.entry.x >= x1 - 1)) putPart(bollard, x1, py);
                if (!(Math.abs(py - ground.entry.y) <= 3 && ground.entry.x <= x0 + 1)) putPart(bollard, x0, py);
              }
            }
            if (parts.length) plan.enclosures.push({ ...rect, gate: ground.entry, parts });
          }

          // 4. Period boulevard/court lighting along the approach + hero steps + notice kiosk + curated court props.
          const lamp = lampFor(pack);
          if (lamp) {
            placeMonument(heroDoor.x - 3, heroDoor.y + 1, lamp.sprite, lamp.label, "lamp-l", undefined, true);
            placeMonument(heroDoor.x + 3, heroDoor.y + 1, lamp.sprite, lamp.label, "lamp-r", undefined, true);
            // Flanking gate & approach lights so the precinct reads unmistakably at dusk and dawn.
            if (courtBot - courtTop >= 5) {
              placeMonument(axisX - 3, courtBot - 1, lamp.sprite, lamp.label, "gate-lamp-l", undefined, true);
              placeMonument(axisX + 3, courtBot - 1, lamp.sprite, lamp.label, "gate-lamp-r", undefined, true);
            }
          }
          const propSpots: [number, number][] = [
            [axisX - 5, courtTop + 2],
            [axisX + 5, courtTop + 2],
            [axisX - 5, courtBot - 2],
            [axisX + 5, courtBot - 2],
          ];
          for (let i = 0; i < propSpots.length && courtProps.length; i++) {
            const specProp = courtProps[i % courtProps.length];
            const sp = propSprite(specProp.prop);
            if (!sp) continue;
            placeMonument(propSpots[i][0], propSpots[i][1], sp, specProp.label, `prop-${i}`, specProp.prop);
          }

          // 5. Post culture- and era-specific outdoor sentries at the gate and hero steps + a protocol bureaucrat.
          const sec = govSecurityFor(pack.setting, govId, "gov");
          const canStand = (q: Point) => {
            if (!inside(rect, q.x, q.y) || buildingFoot(q.x, q.y)) return false;
            const k = cellKey(q.x, q.y);
            return !plan.solid.has(k) && plan.surface.get(k) !== "water" && dry({ ...q, w: 1, h: 1 }, false);
          };
          const postSentry = (tag: string, at: Point, rest: Point, face: number, doing: string, idx: number) => {
            if (!canStand(at)) return;
            const rPos = canStand(rest) ? rest : at;
            for (const night of [false, true]) {
              const sentry = watchman(seed, pack, `${site.id}-gov-${id}-${tag}${night ? "-n" : ""}`, [at, at],
                {
                  at, rest: rPos, night, torch: night && idx === 0, face, doing,
                  precinct: { id, name, kind: "gov", govId, strict: sec.strictPrecinct },
                }, false, true);
              sentry.role = sec.guardTitle;
              plan.actors.push(sentry);
            }
          };
          // Gate sentries (for non-walled precincts; walled precincts already station day/night watchmen on the gatehouse jambs).
          if (!ward) {
            const sideGate = ground.entry.x <= rect.x + 1 || ground.entry.x >= rect.x + rect.w - 2;
            if (sideGate) {
              const gx = ground.entry.x <= rect.x + 1 ? rect.x + 1 : rect.x + rect.w - 2;
              const face = ground.entry.x <= rect.x + 1 ? 3 : 1;
              const rx = gx + (face === 3 ? 2 : -2);
              postSentry("gate-l", { x: gx, y: ground.entry.y - 2 }, { x: rx, y: ground.entry.y - 2 }, face, `Guarding the entrance to ${name}`, 0);
              postSentry("gate-r", { x: gx, y: ground.entry.y + 2 }, { x: rx, y: ground.entry.y + 2 }, face, `Guarding the entrance to ${name}`, 1);
            } else {
              postSentry("gate-l", { x: ground.entry.x - 2, y: Math.max(inner.y + 1, ground.entry.y - 1) },
                { x: ground.entry.x - 4, y: Math.max(inner.y + 1, ground.entry.y - 2) }, 2, `Guarding the entrance to ${name}`, 0);
              postSentry("gate-r", { x: ground.entry.x + 2, y: Math.max(inner.y + 1, ground.entry.y - 1) },
                { x: ground.entry.x + 4, y: Math.max(inner.y + 1, ground.entry.y - 2) }, 2, `Guarding the entrance to ${name}`, 1);
            }
          }
          // Hero edifice threshold honour guards.
          postSentry("door-l", { x: heroDoor.x - 2, y: heroDoor.y + 1 }, { x: heroDoor.x - 4, y: heroDoor.y + 1 }, 2, `Standing watch before ${name}`, 0);
          postSentry("door-r", { x: heroDoor.x + 2, y: heroDoor.y + 1 }, { x: heroDoor.x + 4, y: heroDoor.y + 1 }, 2, `Standing watch before ${name}`, 1);
          // Culture-specific protocol bureaucrat / clerk greeting visitors and checking business at the steps.
          const clerkSpot = [
            { x: heroDoor.x + 4, y: heroDoor.y + 2 },
            { x: heroDoor.x - 4, y: heroDoor.y + 2 },
            { x: axisX + 2, y: courtTop + 1 },
          ].find(canStand);
          if (clerkSpot && pack.setting) {
            const clerkJob = govId === "egyptian-karnak" || govId === "meso-ceremonial" ? "scribe" : "civil-servant";
            const clerk = person(seed, pack.setting, `${site.id}-gov-${id}-bureaucrat`, clerkJob, sec.bureaucratTitle,
              characterSex(seed, `${site.id}-gov-${id}-clerk`) === "female" ? "female" : "male", 30 + Math.floor(rand("gov-clerk-age") * 26), clerkSpot, Number.MAX_SAFE_INTEGER);
            delete clerk.wayfarer;
            clerk.post = {
              at: clerkSpot,
              rest: { x: clerkSpot.x, y: Math.max(inner.y + 1, clerkSpot.y - 1) },
              night: false,
              face: 2,
              doing: `Checking petitioners at ${name}`,
              precinct: { id, name, kind: "gov", govId, strict: sec.strictPrecinct, bureaucrat: true },
            };
            plan.actors.push(clerk);
          }

          plan.plots.push({
            ...rect,
            id: `${site.id}-precinct-${id}-${rect.x}-${rect.y}`,
            kind: "public",
            access: ground.entry,
            precinct: { id, name, street: ground.street },
          });
        },
        paintScholarDistrict: ({
          ground, ward, gate, id, venueId, scholarId, name, archetype, enclosure, paving,
          heroRect, heroDoor, outbuildingRects, outbuildingDoors, courtProps, keeperRole, scholarRoles, seed: sSeed,
        }) => {
          const rect: Rect = { x: ground.x, y: ground.y, w: ground.w, h: ground.h };
          precinctGrounds.push(ground);
          const inner: Rect = ward
            ? { x: ward.x + 1, y: ward.y + 1, w: ward.w - 2, h: ward.h - 2 }
            : { x: rect.x + 1, y: rect.y + 1, w: rect.w - 2, h: rect.h - 2 };
          const cuts = (plan.canals ??= new Map());
          const baseStone = paving === "cobble" ? "cobble" : paving === "slab" ? "slab" : squareStone ?? "slab";
          const entryPt = gate ?? ground.entry;
          const axisX = heroDoor.x;
          const buildingFoot = (px: number, py: number) =>
            inside(heroRect, px, py) || outbuildingRects.some((r) => inside(r, px, py));

          const walk = new Set<string>();
          const markWalk = (r: Rect) => eachCell(r, (x, y) => walk.add(cellKey(x, y)));
          markWalk({ x: ground.entry.x - 2, y: ground.entry.y - 2, w: 5, h: 5 });
          markWalk({ x: entryPt.x - 2, y: entryPt.y - 2, w: 5, h: 5 });
          markWalk({ x: heroRect.x, y: heroDoor.y, w: heroRect.w, h: 2 });
          markWalk({ x: axisX - 1, y: heroDoor.y, w: 3, h: Math.max(1, inner.y + inner.h - heroDoor.y) });
          const linkY = Math.min(inner.y + inner.h - 2, Math.max(heroDoor.y + 1, entryPt.y));
          markWalk({ x: Math.min(entryPt.x, axisX) - 1, y: linkY - 1, w: Math.abs(entryPt.x - axisX) + 3, h: 3 });
          for (const od of outbuildingDoors) {
            markWalk({ x: od.x - 2, y: od.y, w: 5, h: 2 });
            markWalk({ x: Math.min(od.x, axisX), y: od.y, w: Math.abs(od.x - axisX) + 1, h: 2 });
          }

          // 1. Base scholarly paving or swept earth courtyard (pedestrian-only: clear vehicle lanes).
          eachCell(rect, (x, y) => {
            const k = cellKey(x, y);
            plan.reserved.add(k);
            plan.lanes?.delete(k);
            roads.delete(k);
            if (ward && !inside(ward, x, y)) {
              if (walk.has(k)) {
                if (setSurface(k, "paving", 10)) { plan.pavement!.set(k, "court"); plan.streetSurfaces!.set(k, baseStone); }
              } else if (setSurface(k, openGround, 9)) {
                plan.pavement!.set(k, openGround === "grass" ? "verge" : "yard");
              }
              return;
            }
            if (paving === "sand") {
              if (setSurface(k, "sand", 10)) plan.pavement!.set(k, "court");
            } else if (setSurface(k, "paving", 10)) {
              plan.pavement!.set(k, "court");
              plan.streetSurfaces!.set(k, baseStone);
            }
          });

          const buildingApron = (px: number, py: number) =>
            (px >= heroRect.x - 1 && px <= heroRect.x + heroRect.w && py >= heroRect.y - 1 && py <= heroRect.y + heroRect.h + 1) ||
            outbuildingRects.some((r) => px >= r.x - 1 && px <= r.x + r.w && py >= r.y - 1 && py <= r.y + r.h + 1);
          const paintLawn = (r: Rect) =>
            eachCell(r, (x, y) => {
              if (!inside(inner, x, y) || buildingApron(x, y)) return;
              const k = cellKey(x, y);
              if (walk.has(k)) return;
              if (setSurface(k, "grass", 11)) { plan.pavement!.set(k, "park"); plan.streetSurfaces?.delete(k); }
            });
          const paintBasin = (r: Rect) => {
            eachCell({ x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }, (x, y) => {
              if (!inside(inner, x, y) || buildingFoot(x, y)) return;
              const k = cellKey(x, y);
              if (setSurface(k, "paving", 12)) { plan.pavement!.set(k, "court"); plan.streetSurfaces!.set(k, "slab"); }
            });
            eachCell(r, (x, y) => {
              if (!inside(inner, x, y) || buildingFoot(x, y)) return;
              const k = cellKey(x, y);
              if (setSurface(k, "water", 12)) {
                plan.pavement?.delete(k); plan.streetSurfaces?.delete(k);
                plan.solid.add(k); cuts.set(k, "wet");
              }
            });
          };

          const placedKeys = new Set<string>();
          const placeScholarProp = (px: number, py: number, sprite: string, label: string, tag: string, prop?: string, allowOnWalk = false) => {
            if (!inside(inner, px, py) || buildingFoot(px, py)) return false;
            const k = cellKey(px, py);
            if ((!allowOnWalk && walk.has(k)) || plan.solid.has(k) || placedKeys.has(k)) return false;
            if (plan.objects.some((o) => Math.abs(o.pos.x - px) <= 1 && Math.abs(o.pos.y - py) <= 1)) return false;
            placedKeys.add(k);
            plan.solid.add(k);
            plan.objects.push({
              id: `${site.id}-scholar-${id}-${tag}-${px}-${py}`,
              name: label,
              kind: "monument",
              ...(prop ? { prop } : {}),
              sprite,
              pos: pos({ x: px, y: py }),
              inventory: {},
              claim: "landscape",
            });
            return true;
          };
          const plantScholarTree = (px: number, py: number, key: number) => {
            if (!pack.trees.length || !inside(inner, px, py) || buildingApron(px, py)) return false;
            const k = cellKey(px, py);
            if (walk.has(k) || plan.solid.has(k) || placedKeys.has(k)) return false;
            const sprite = pack.trees[Math.abs(key) % pack.trees.length];
            const env = treePlacementEnvelope(sprite, { x: px, y: py });
            if (envelopeConflicts(plan.placement, env)) return false;
            claimEnvelope(plan.placement, env);
            placedKeys.add(k);
            plan.objects.push({ id: `${site.id}-scholar-tree-${px}-${py}`, name: "Tree", kind: "tree", pos: pos({ x: px, y: py }), sprite, inventory: {} });
            return true;
          };

          const courtTop = heroDoor.y + 2;
          const courtBot = inner.y + inner.h - 2;
          const courtH = courtBot - courtTop + 1;
          const midY = courtTop + Math.floor(courtH / 2);
          const centerX = inner.x + (inner.w >> 1);

          // 2. Era- and culture-specific campus quadrangle / garden court composition.
          if (archetype === "quad-cloister" || archetype === "peristyle-grove") {
            const lw = Math.max(0, centerX - 3 - (inner.x + 1));
            const rx = centerX + 3, rw = Math.max(0, inner.x + inner.w - 1 - rx);
            const lawnTop = courtTop + 1;
            if (courtBot - lawnTop >= 2) {
              if (lw >= 2) paintLawn({ x: inner.x + 1, y: lawnTop, w: lw, h: courtBot - lawnTop });
              if (rw >= 2) paintLawn({ x: rx, y: lawnTop, w: rw, h: courtBot - lawnTop });
              if (lw >= 3) plantScholarTree(inner.x + 1 + Math.floor(lw / 2), lawnTop + 1, sSeed + 1);
              if (rw >= 3) plantScholarTree(rx + Math.floor(rw / 2), lawnTop + 1, sSeed + 5);
            }
            const focusSprite = archetype === "peristyle-grove" ? "study-propb-monument-13" : "study-propb-monument-5";
            placeScholarProp(centerX, midY, focusSprite, archetype === "peristyle-grove" ? "Marble peristyle column" : "Quadrangle fountain & sundial", "quad-focus", undefined, true);
          } else if (archetype === "fountain-court" || archetype === "academy-garden") {
            const bw = inner.w >= 20 ? 5 : 3;
            const bh = courtH >= 7 ? 3 : 2;
            if (courtH >= 4 && bw >= 3) {
              const bx = centerX - (bw >> 1), by = Math.max(courtTop + 1, midY - 1);
              eachCell({ x: bx, y: by, w: bw, h: bh }, (x, y) => walk.delete(cellKey(x, y)));
              paintBasin({ x: bx, y: by, w: bw, h: bh });
              markWalk({ x: bx - 2, y: by - 1, w: 2, h: bh + 2 });
              markWalk({ x: bx + bw, y: by - 1, w: 2, h: bh + 2 });
            }
            plantScholarTree(inner.x + 2, courtBot - 2, sSeed + 3);
            plantScholarTree(inner.x + inner.w - 3, courtBot - 2, sSeed + 7);
          } else {
            placeScholarProp(centerX, midY, "study-propb-monument-18", "Courtyard stone basin", "terrace-focus", undefined, true);
            plantScholarTree(inner.x + 2, courtBot - 2, sSeed + 2);
            plantScholarTree(inner.x + inner.w - 3, courtBot - 2, sSeed + 6);
          }

          // 3. Collegiate wrought-iron fencing & stone gate piers around fenced university quadrangles.
          if (enclosure === "grille" && !ward) {
            const parts: { x: number; y: number; frame: string }[] = [];
            const putPart = (frame: string, px: number, py: number) => {
              if (buildingFoot(px, py)) return;
              const k = cellKey(px, py);
              if (walk.has(k) || plan.solid.has(k)) return;
              parts.push({ frame, x: px, y: py });
              plan.solid.add(k);
            };
            const x0 = rect.x, x1 = rect.x + rect.w - 1, y0 = rect.y, y1 = rect.y + rect.h - 1;
            for (let px = x0; px <= x1; px++) {
              const corner = px === x0 || px === x1;
              const rhythm = (px - x0) % 7 === 0;
              const gapS = Math.abs(px - ground.entry.x) <= 2 && ground.entry.y >= y1 - 1;
              const pierS = Math.abs(px - ground.entry.x) === 3 && ground.entry.y >= y1 - 1;
              if (!gapS) putPart(`made:palace:${venueId}:cloister:${corner || pierS || rhythm ? "gate-pier" : "grille-ew"}:0`, px, y1);
              putPart(`made:palace:${venueId}:cloister:${corner || rhythm ? "gate-pier" : "grille-ew"}:0`, px, y0);
            }
            for (let py = y0 + 1; py < y1; py++) {
              const rhythm = (py - y0) % 7 === 0;
              const gapE = Math.abs(py - ground.entry.y) <= 2 && ground.entry.x >= x1 - 1;
              const gapW = Math.abs(py - ground.entry.y) <= 2 && ground.entry.x <= x0 + 1;
              if (!gapE) putPart(`made:palace:${venueId}:cloister:${rhythm ? "gate-pier" : "grille-ns"}:0`, x1, py);
              if (!gapW) putPart(`made:palace:${venueId}:cloister:${rhythm ? "gate-pier" : "grille-ns"}:0`, x0, py);
            }
            if (parts.length) plan.enclosures.push({ ...rect, gate: ground.entry, parts });
          }

          // 4. Period lamps & curated scholarly courtyard props (benches, notice boards, planters).
          const lamp = lampFor(pack);
          if (lamp) {
            placeScholarProp(heroDoor.x - 3, heroDoor.y + 1, lamp.sprite, lamp.label, "lamp-l", undefined, true);
            placeScholarProp(heroDoor.x + 3, heroDoor.y + 1, lamp.sprite, lamp.label, "lamp-r", undefined, true);
          }
          const propSpots: [number, number][] = [
            [axisX - 4, courtTop + 1],
            [axisX + 4, courtTop + 1],
            [axisX - 4, courtBot - 1],
            [axisX + 4, courtBot - 1],
          ];
          for (let i = 0; i < propSpots.length && courtProps.length; i++) {
            const specProp = courtProps[i % courtProps.length];
            const sp = propSprite(specProp.prop);
            if (!sp) continue;
            placeScholarProp(propSpots[i][0], propSpots[i][1], sp, specProp.label, `prop-${i}`, specProp.prop);
          }

          // 5. Post a Campus Beadle / Library Keeper + 3 active outdoor Scholars, Astronomers & Students.
          const canStand = (q: Point) => {
            if (!inside(rect, q.x, q.y) || buildingFoot(q.x, q.y)) return false;
            const k = cellKey(q.x, q.y);
            return !plan.solid.has(k) && plan.surface.get(k) !== "water" && dry({ ...q, w: 1, h: 1 }, false);
          };
          if (pack.setting) {
            const keeperAt = [{ x: heroDoor.x - 2, y: heroDoor.y + 1 }, { x: heroDoor.x + 2, y: heroDoor.y + 1 }, { x: axisX, y: courtTop }].find(canStand);
            if (keeperAt) {
              const keeper = person(seed, pack.setting, `${site.id}-scholar-${scholarId}-keeper`, "librarian", keeperRole,
                characterSex(seed, `${site.id}-scholar-keeper`) === "female" ? "female" : "male", 38 + (sSeed % 22), keeperAt, Number.MAX_SAFE_INTEGER);
              delete keeper.wayfarer;
              keeper.post = {
                at: keeperAt,
                rest: { x: keeperAt.x, y: Math.max(inner.y + 1, keeperAt.y - 1) },
                night: false,
                face: 2,
                doing: `Keeping order at ${name}`,
                precinct: { id, name, kind: "scholar", strict: false, bureaucrat: true },
              };
              plan.actors.push(keeper);
            }
            const jobs = ["professor", "astronomer", "student"] as const;
            const scholarSpots: Point[] = [
              { x: heroDoor.x + 2, y: heroDoor.y + 2 },
              { x: centerX - 2, y: midY },
              { x: centerX + 2, y: midY },
              { x: centerX - 2, y: courtBot - 1 },
              { x: centerX + 2, y: courtBot - 1 },
            ];
            let spawned = 0;
            for (const spot of scholarSpots) {
              if (spawned >= 3 || !canStand(spot)) continue;
              const job = jobs[spawned % jobs.length];
              const title = scholarRoles[spawned % scholarRoles.length] ?? "Scholar";
              const a = person(seed, pack.setting, `${site.id}-scholar-${scholarId}-fellow-${spawned}`, job, title,
                characterSex(seed, `${site.id}-scholar-${spawned}`) === "female" ? "female" : "male",
                job === "student" ? 18 + (sSeed % 7) : 28 + ((sSeed + spawned * 9) % 30), spot, Number.MAX_SAFE_INTEGER);
              delete a.wayfarer;
              const doing = job === "astronomer" ? "Checking star charts" : job === "student" ? "Studying in the court" : `Conversing at ${name}`;
              a.activity = doing;
              a.post = { at: spot, rest: { x: heroDoor.x, y: heroDoor.y + 1 }, night: false, face: spawned % 2 === 0 ? 1 : 3, doing };
              plan.actors.push(a);
              spawned++;
            }
          }

          plan.plots.push({
            ...rect,
            id: `${site.id}-precinct-${id}-${rect.x}-${rect.y}`,
            kind: "public",
            access: ground.entry,
            precinct: { id, name, street: ground.street },
          });
        },
        wardDitch: (grounds, ward, gate, out, wet) => {
          const frontage = out.x < 0 ? ward.x - grounds.x : out.x > 0 ? grounds.x + grounds.w - ward.x - ward.w :
            grounds.y + grounds.h - ward.y - ward.h;
          if (frontage < 2) return;
          const near = frontage >= 3 ? 2 : 1, far = Math.min(4, frontage);
          const cuts = plan.canals ??= new Map(), decks = plan.culverts ??= new Set();
          eachCell(grounds, (x, y) => {
            const along = (x - gate.x) * out.x + (y - gate.y) * out.y;
            const across = Math.abs((y - gate.y) * out.x + (x - gate.x) * out.y);
            const dx = Math.max(0, ward.x - x, x - ward.x - ward.w + 1);
            const dy = Math.max(0, ward.y - y, y - ward.y - ward.h + 1);
            const distance = dx && dy ? dx + dy - 1 : dx + dy;
            if (!wet && along < -3 || distance > far) return;
            const k = cellKey(x, y);
            if (across < 2 && along >= 1 && along <= far) {
              setSurface(k, "bridge", 13);
              decks.add(k);
            } else if (distance >= (!wet && (out.x ? dy : dx) > 0 ? 1 : near)) {
              setSurface(k, wet ? "water" : "dirt", 12);
              cuts.set(k, wet ? "moat" : "ditch");
            }
          });
        },
        stall: (at, i, trade) => {
          marketPitch(at, `${site.id}-pitch-${at.x}-${at.y}`, i, trade);
        },
        marketProp: (at, propKey, label, tag) => {
          const sprite = propSprite(propKey);
          if (!sprite) return;
          const k = cellKey(at.x, at.y);
          if (
            !dry({ x: at.x, y: at.y, w: 1, h: 1 }, false) ||
            plan.solid.has(k) ||
            plan.lanes?.has(k) ||
            plan.objects.some((o) => Math.abs(o.pos.x - at.x) < 2 && Math.abs(o.pos.y - at.y) < 3)
          )
            return;
          plan.solid.add(k);
          plan.reserved.add(k);
          plan.objects.push({
            id: `${site.id}-market-prop-${tag}`,
            name: label,
            kind: "monument",
            prop: propKey,
            sprite,
            pos: pos(at),
            inventory: {},
            claim: "landscape",
          });
        },
        marker: (at, i) =>
          plan.objects.push({
            id: `${site.id}-court-marker-${at.x}-${at.y}`,
            name: "Court marker",
            description:
              "A carved stone disc set in the floor of the court, where the play was judged.",
            kind: "monument",
            sprite: `precinct-marker-${i % 3}`,
            pos: pos(at),
            inventory: {},
          }),
        venueAt: (venue, at) => groundVenues.push({ venue, pos: at }),
        paintCity,
        paintBlock,
        reserveGround: (rect) =>
          eachCell(rect, (x, y) => noRoad.add(cellKey(x, y))),
        reserveClearance: (rect) =>
          eachCell(rect, (x, y) =>
            plan.placement.clearance.add(cellKey(x, y)),
          ),
        railway: (rail) => {
          const tracks = (plan.tracks ??= new Map());
          const at = (v: number, a: number) =>
            rail.axis === "x"
              ? { x: v, y: rail.level + a }
              : { x: rail.level + a, y: v };
          const wet = (v: number) => {
            const q = at(v, rail.span >> 1);
            return sample(q.x, q.y).water < 0;
          };
          // A river is bridged; open sea or a lake too wide to span ends
          // the line at the shore.
          const reach = (from: number, end: number, step: number) => {
            let run = 0;
            for (let v = from; v !== end + step; v += step) {
              run = wet(v) ? run + 1 : 0;
              if (run > RAIL_BRIDGE) return v - step * run;
            }
            return end;
          };
          const mid = (rail.lo + rail.hi) >> 1;
          const lo = reach(mid, rail.lo, -1),
            hi = reach(mid, rail.hi, 1);
          plan.railway = { axis: rail.axis, level: rail.level, lo, hi, span: rail.span };
          for (let v = lo; v <= hi; v++)
            for (let a = 0; a < rail.span; a++) {
              const { x, y } = at(v, a),
                k = cellKey(x, y);
              if (plan.solid.has(k)) continue;
              tracks.set(k, { axis: rail.axis, at: a });
              // A level crossing keeps its street; the rails lie in it.
              if (plan.lanes?.has(k)) continue;
              const water = sample(x, y).water < 0;
              if (!setSurface(k, water ? "bridge" : "paving", 7)) continue;
              if (!water) plan.pavement!.set(k, "rail");
              plan.streetSurfaces!.delete(k);
              plan.reserved.add(k);
              noRoad.add(k);
            }
        },
        platform: (rect, alongX, door, building) => {
          if (plan.railway)
            plan.railway.station = {
              door: { x: door.x, y: door.y },
              platform: { ...rect },
              building: { ...building },
              side: (alongX ? rect.y : rect.x) < plan.railway.level ? -1 : 1,
            };
          eachCell(rect, (x, y) => {
            const k = cellKey(x, y);
            if (plan.solid.has(k) || plan.lanes?.has(k) || plan.tracks?.has(k))
              return;
            if (!dry({ x, y, w: 1, h: 1 }, false)) return;
            if (!setSurface(k, "paving", 8)) return;
            plan.pavement!.set(k, "platform");
            plan.streetSurfaces!.set(k, footwaySurface ?? "concrete");
            plan.reserved.add(k);
            noRoad.add(k);
          });
          // Lamps down the back of the platform, clear of the edge.
          const back = alongX
            ? plan.tracks?.has(cellKey(rect.x, rect.y - 1)) ? rect.y + rect.h - 1 : rect.y
            : plan.tracks?.has(cellKey(rect.x - 1, rect.y)) ? rect.x + rect.w - 1 : rect.x;
          const [start, end] = alongX
            ? [rect.x + 2, rect.x + rect.w - 2]
            : [rect.y + 2, rect.y + rect.h - 2];
          for (let v = start; v < end; v += 6)
            furnish({
                kind: "lamp",
                ...(alongX ? { x: v, y: back } : { x: back, y: v }),
              });
        },
        buildWall: (wall, parts, overlays, stairs, beats) => {
          for (const part of parts) {
            const k = cellKey(part.x, part.y);
            plan.solid.add(k);
            plan.reserved.add(k);
            noRoad.add(k);
          }
          for (const q of stairs) {
            plan.reserved.add(cellKey(q.x, q.y));
            noRoad.add(cellKey(q.x, q.y));
          }
          const circuit = wall.precinct ? `${site.id}-${wall.precinct}` : site.id;
          for (const [i, beat] of beats.entries())
            plan.actors.push(watchman(seed, pack, `${circuit}-watch-${i}`, beat));
          // Two guards at each gate, one either side of the road: outside it
          // where the ground is dry, inside where the gate opens on water.
          // A night pair relieves the day pair; whoever is off rests inside.
          const { gates } = wall;
          const open = (q: Point) => {
            const k = cellKey(q.x, q.y);
            return !plan.solid.has(k) && plan.surface.get(k) !== "water" && dry({ ...q, w: 1, h: 1 }, false);
          };
          const rests: Point[] = [];
          for (const [i, gate] of gates.slice(0, 4).entries()) {
            const { x: dx, y: dy } = gate.outward;
            const face = dx ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
            for (const [j, jamb] of gate.jambs.entries()) {
              const at = (d: number) => ({ x: jamb.x + dx * d, y: jamb.y + dy * d });
              const post = [at(1), at(-1)].find(open);
              if (!post) continue;
              const rest = [at(-3), at(-4), at(-2)].find(open) ?? post;
              rests.push(rest);
              for (const night of [false, true]) {
                // A gate had one porter on a shift; the pair flanks only a town's main gate by day.
                if (j > 0 && (night || (!wall.precinct && i > 0))) continue;
                const isGovWall = !!wall.precinct && wall.precinct.startsWith("gov-");
                const wallGovId = isGovWall ? (wall.precinct!.slice(4) as GovComplexId) : undefined;
                const wallSec = wall.precinct ? govSecurityFor(pack.setting, wallGovId, isGovWall ? "gov" : "castle") : undefined;
                const wActor = watchman(seed, pack, `${circuit}-gate-${i}-${j}${night ? "-n" : ""}`, [post, post],
                  {
                    at: post,
                    rest: night ? rest : [{ ...rest, x: rest.x + Math.abs(dx), y: rest.y + Math.abs(dy) }].find(open) ?? rest,
                    night,
                    torch: night && j === 0,
                    face,
                    ...(wall.precinct ? {
                      precinct: {
                        id: wall.precinct,
                        name: wall.precinct.replace(/^gov-/, "").replace(/-/g, " "),
                        kind: isGovWall ? "gov" : "castle",
                        govId: wallGovId,
                        strict: true,
                      },
                    } : {}),
                  },
                  !wall.precinct && !night && j === 0 && rests.length === 1,
                  !!wall.precinct);
                if (wallSec) wActor.role = wallSec.guardTitle;
                plan.actors.push(wActor);
              }
            }
          }
          // The night watch goes round from gate to gate inside the walls.
          if (!wall.precinct && rests.length > 1)
            for (let k = 0; k < 2; k++) {
              const round = [...rests.slice(k * 2), ...rests.slice(0, k * 2)].filter((_, n) => n % 2 === 0);
              const home = rests[(k * 2 + 1) % rests.length];
              plan.actors.push(watchman(seed, pack, `${site.id}-round-${k}`, [home, home],
                { at: round[0], rest: { ...home, x: home.x + 1 }, night: true, torch: true, round: round.length > 1 ? round : [...round, home], leg: 0 }));
            }
          plan.enclosures.push({
            ...wall.rect,
            precinct: wall.precinct,
            gate: gates[0]?.opening[0] ?? { ...c },
            parts: [...parts, ...overlays],
            gates,
          });
        },
      });
    composeStreetGeometry(plan, urbanLots.flatMap((lot) => lot.rect ? [lot.rect] : []), motorAge);
    // Composed buildings are installed later; crossings must already respect them.
    const crossingObstacles = new Set(plan.solid);
    for (const lot of urbanLots)
      eachCell(lot.rect, (x, y) => crossingObstacles.add(cellKey(x, y)));
    plan.junctions = resolveJunctions(plan, crossingObstacles);
    // A boulevard's median is planted and kerbed, and stops short of each
    // junction so the crossing and the turn have room.
    for (const [k, lane] of plan.lanes ?? []) {
      if (!lane.boulevard || lane.junction || lane.toJunction !== undefined)
        continue;
      const mid = lane.span >> 1;
      if (lane.at !== mid - 1 && lane.at !== mid) continue;
      if (!setSurface(k, "grass", 9)) continue;
      plan.pavement!.set(k, "verge");
      plan.reserved.add(k);
      const [x, y] = k.split(",").map(Number);
      if (lane.at === mid - 1 && (((lane.axis === "x" ? x : y) % 6) + 6) % 6 === 3)
        furnish({ kind: "tree", x, y });
    }
    if (streetLamps.length) {
      const lamp = lampFor(pack);
      const lights = plan.objects.filter(o => o.pos.space === "outside" && (o.sprite === lamp.sprite || o.name === lamp.label)).map(o => o.pos as Point);
      const landings = (plan.junctions ?? []).flatMap(j => j.approaches.filter(a=>a.crossing).flatMap(a=>a.landings));
      const destinations = [...landings, ...plan.places.filter(p=>p.access === "public").map(p=>p.entrance)];
      const priority = new Map<string,number>();
      for (const p of destinations) for (let dy=-5;dy<=5;dy++) for (let dx=-5;dx<=5;dx++) {
        const k=cellKey(p.x+dx,p.y+dy), d=dx*dx+dy*dy;
        priority.set(k,Math.min(d,priority.get(k) ?? Infinity));
      }
      const landing = new Set(landings.map(p=>cellKey(p.x,p.y)));
      const distance = (p:Point)=>priority.get(cellKey(p.x,p.y)) ?? Infinity;
      for (const p of streetLamps.sort((a,b)=>distance(a)-distance(b))) {
        if (!lamp.street || landing.has(cellKey(p.x,p.y))) continue;
        const gap = distance(p)<=16 ? 6 : 10;
        if (lights.some(q => (p.x-q.x)**2 + (p.y-q.y)**2 <= gap*gap)) continue;
        if (furnish(p)) lights.push(p);
      }
      for (const p of landings) keepOpen(p);
    }
    controlCrossings();
    parkCars();
    for (const lot of urbanLots)
      eachCell(lot.rect, (x, y) => noRoad.add(cellKey(x, y)));
    if (selected) {
      connect(c, selected.points[0], "bridge-approach-a");
      connect(c, selected.points.at(-1)!, "bridge-approach-b");
    }
  } else if (camp?.camp.form === "palisade") {
    // Longhouses in parallel rows, doors at their east ends, inside a ring of
    // palisade gated to the south; the cornfields lie outside.
    const { groups, perGroup, perimeter } = camp.camp;
    const width = buildingModel(pack.buildings[0]).footprint[0];
    const rows =
      groups[0] + Math.floor(rand("rows") * (groups[1] - groups[0] + 1));
    let widest = 0;
    for (let row = 0; row < rows; row++) {
      const k =
        perGroup[0] +
        Math.floor(rand("row-houses", row) * (perGroup[1] - perGroup[0] + 1));
      widest = Math.max(widest, k);
      for (let t = 0; t < k; t++) {
        const point = {
          x: c.x + Math.round((t - (k - 1) / 2) * (width + 4) + (row % 2) * 3),
          y: c.y - 4 - row * 9,
        };
        for (const dx of [0, -2, 2])
          campLots.push({ point: { x: point.x + dx, y: point.y }, nx: 0, ny: -1 });
      }
    }
    if (perimeter)
      fenceOval(
        c.x,
        c.y - 8 - Math.round(((rows - 1) * 9) / 2),
        Math.round((widest * (width + 4)) / 2) + 8,
        Math.round((rows * 9) / 2) + 9,
        perimeter,
        90003,
      );
  } else if (camp?.camp.form === "hamlets") {
    // Farms spread over their land: a few houses together, each group with
    // its gardens beside it and, where the rule has one, its own bank.
    const { groups, perGroup, spacing, enclosure } = camp.camp;
    const n =
      groups[0] + Math.floor(rand("hamlets") * (groups[1] - groups[0] + 1));
    const start = rand("hamlet-angle") * Math.PI * 2;
    for (let g = 0, placed = 0; g < n * 3 && placed < n; g++) {
      const a = start + g * ((Math.PI * 2) / n + 0.4);
      const d = g === 0 ? 16 : spacing * (0.8 + rand("hamlet-reach", g) * 0.6);
      const q = {
        x: c.x + Math.round(Math.cos(a) * d * 1.2),
        y: c.y + Math.round(Math.sin(a) * d),
      };
      if (!dry({ x: q.x - 1, y: q.y - 1, w: 3, h: 3 }, false, { ...q, w: 1, h: 1 }))
        continue;
      if (!connect(c, q, `hamlet-track${g}`, 0)) continue;
      placed++;
      const k =
        perGroup[0] +
        Math.floor(rand("hamlet-houses", g) * (perGroup[1] - perGroup[0] + 1));
      for (let t = 0; t < k; t++) {
        const point = { x: q.x + Math.round((t - (k - 1) / 2) * 8), y: q.y };
        for (const dx of [0, -2, 2])
          campLots.push({ point: { x: point.x + dx, y: point.y }, nx: 0, ny: -1 });
      }
      if (enclosure)
        fenceOval(q.x, q.y - 4, Math.round((k * 8) / 2) + 6, 9, enclosure, 90100 + g);
    }
  } else if (camp?.camp.form === "ring") {
    // Houses round the plaza or the fold, as a horseshoe open to the south
    // (see CampForm); the men's house, where there is one, at the middle.
    const { perGroup, centre } = camp.camp;
    const k =
      perGroup[0] +
      Math.floor(rand("ring-size") * (perGroup[1] - perGroup[0] + 1));
    // Big enough round for k houses of this width, and no bigger.
    const width = buildingModel(pack.buildings[0]).footprint[0];
    const rho = Math.max(10, Math.round((k * (width + 3)) / 4.4));
    for (let t = 0; t < k; t++) {
      const a =
        Math.PI * (0.9 + (1.2 * (t + 0.5)) / k) +
        (rand("ring-angle", t) - 0.5) * 0.08;
      const point = {
        x: c.x + Math.round(Math.cos(a) * rho * 1.35),
        y: c.y + Math.round(Math.sin(a) * rho),
      };
      for (const dx of [0, -2, 2])
        campLots.push({ point: { x: point.x + dx, y: point.y }, nx: 0, ny: -1 });
    }
    // Queued behind the fences, which lay pasture inside themselves.
    const bare = (inside: (x: number, y: number) => boolean, area: Rect) =>
      camp.camp.plaza && campFences.push(() => eachCell(area, (x, y) => {
        const k = cellKey(x, y);
        // A track across it is the same kept ground, not a strip of its own.
        if (!inside(x, y) || onStep(x, y) || !dry({ x, y, w: 1, h: 1 }, false) || !setSurface(k, "dirt", 3) && plan.surface.get(k) !== "dirt") return;
        plan.pavement!.set(k, "yard");
        (plan.earth ??= new Map()).set(k, camp.camp.plaza!);
      }));
    if (!camp.camp.fold) {
      const rx = Math.round(rho * 0.95), ry = Math.max(4, Math.round(rho * 0.5)), cy = c.y - Math.round(rho * 0.35);
      bare(oval(c.x, cy, rx, ry), { x: c.x - rx, y: cy - ry, w: rx * 2 + 1, h: ry * 2 + 1 });
    }
    // The fold is kept clear before any house is set; its thorn, and the
    // fence round the whole homestead, go up with the yard fences.
    if (camp.camp.fold) {
      const fx = c.x,
        fy = c.y - Math.round(rho * 0.45),
        rx = Math.round(rho * 0.6),
        ry = Math.max(3, Math.round(rho * 0.32));
      const fold = oval(fx, fy, rx, ry);
      const area = { x: fx - rx - 1, y: fy - ry - 1, w: rx * 2 + 3, h: ry * 2 + 3 };
      eachCell(area, (x, y) => {
        if (fold(x, y)) plan.reserved.add(cellKey(x, y));
      });
      thorn(fold, () => true, area, fx, fy, camp.camp.fold, 90001);
      bare(fold, area);
    }
    // Round the houses, which stand from the hearth's line up to a house's
    // depth past the top of the ring.
    if (camp.camp.perimeter)
      fenceOval(
        c.x,
        c.y - Math.round(rho / 2) - 3,
        Math.round(rho * 1.35) + 7,
        Math.round(rho / 2) + 9,
        camp.camp.perimeter,
        90002,
      );
    const large = pack.buildings.find((b) => b.includes("-large-"));
    if (centre && large)
      campLots.push({ point: { x: c.x, y: c.y - 4 }, nx: 0, ny: -1, frame: large });
  } else if (camp?.camp.form === "shore-row") {
    // One row of houses above the beach, fronts to the water.
    let shore: [number, number, number] | undefined;
    for (const [dx, dy] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ])
      for (let d = 6; d < r + 30; d++)
        if (sample(c.x + dx * d, c.y + dy * d).water < 0) {
          if (!shore || d < shore[2]) shore = [dx, dy, d];
          break;
        }
    const [dx, dy, d] = shore ?? [0, 1, 24];
    const back = Math.max(8, d - 7);
    const { perGroup } = camp.camp;
    const k =
      perGroup[0] +
      Math.floor(rand("row-size") * (perGroup[1] - perGroup[0] + 1));
    for (let t = 0; t < k; t++) {
      const off = Math.round((t - (k - 1) / 2) * 10);
      const point = {
        x: c.x + dx * back - dy * off,
        y: c.y + dy * back + dx * off,
      };
      for (const s of [0, -2, 2])
        campLots.push({
          point: { x: point.x - dy * s, y: point.y + dx * s },
          nx: -dx,
          ny: -dy,
        });
    }
  } else if (camp?.camp.form === "band") {
    // Each family's shelter on an arc north of the shared hearth, opening
    // south toward it; where the rule has one, a smaller camp apart for the
    // unmarried, joined by a worn path.
    const { groups, perGroup, spacing } = camp.camp;
    const camps = [
      {
        at: c,
        k:
          perGroup[0] +
          Math.floor(rand("band-size") * (perGroup[1] - perGroup[0] + 1)),
        rho: 10,
      },
    ];
    if (groups[1] > 1 && rand("band-apart") < 0.7) {
      const at = {
        x: c.x + (rand("band-side") < 0.5 ? -1 : 1) * spacing,
        y: c.y + 3,
      };
      if (
        dry({ x: at.x - 1, y: at.y - 1, w: 3, h: 3 }, false, {
          ...at,
          w: 1,
          h: 1,
        }) &&
        connect(c, at, "band-apart", 0)
      )
        camps.push({ at, k: 2 + Math.floor(rand("apart-size") * 2), rho: 6 });
    }
    camps.forEach(({ at, k, rho }, g) => {
      for (let t = 0; t < k; t++) {
        const a =
          Math.PI * (1.08 + (0.84 * (t + 0.5)) / k) +
          (rand("band-angle", g, t) - 0.5) * 0.12;
        const point = {
          x: at.x + Math.round(Math.cos(a) * rho * 1.5),
          y: at.y + Math.round(Math.sin(a) * rho),
        };
        for (const dx of [0, -2, 2])
          campLots.push({ point: { x: point.x + dx, y: point.y }, nx: 0, ny: -1 });
      }
    });
  } else if (camp) {
    // Household groups well apart, each a loose row of tents with their doors
    // to the south, joined to the middle by tracks and nothing wider.
    const { groups, perGroup, spacing } = camp.camp;
    const n =
      groups[0] + Math.floor(rand("camp-groups") * (groups[1] - groups[0] + 1));
    const start = rand("camp-angle") * Math.PI * 2;
    const rows: Rect[] = [];
    for (let g = 0; g < n * 4 && rows.length < n; g++) {
      const a =
        start +
        g * ((Math.PI * 2) / n + 0.35) +
        (rand("camp-bearing", g) - 0.5) * 0.5;
      // The first group stands just off the hearth, the rest out on the grass.
      const d = g === 0 ? 22 : spacing * (0.7 + rand("camp-reach", g) * 0.6);
      const q = {
        x: c.x + Math.round(Math.cos(a) * d),
        y: c.y + Math.round(Math.sin(a) * d * 0.8),
      };
      const k =
        perGroup[0] +
        Math.floor(rand("camp-tents", g) * (perGroup[1] - perGroup[0] + 1));
      const row = Array.from({ length: k }, (_, t) => ({
        x:
          q.x +
          Math.round((t - (k - 1) / 2) * 12 + (rand("tent-x", g, t) - 0.5) * 3),
        y: q.y,
      }));
      // The ground the group takes: its tents above the row, a margin round.
      const taken = {
        x: row[0].x - 6,
        y: q.y - 12,
        w: row.at(-1)!.x - row[0].x + 12,
        h: 15,
      };
      if (
        rows.some(
          (o) =>
            taken.x < o.x + o.w &&
            o.x < taken.x + taken.w &&
            taken.y < o.y + o.h &&
            o.y < taken.y + taken.h,
        ) ||
        Math.hypot(q.x - c.x, q.y - c.y) > r + 16
      )
        continue;
      // The track comes in at the west end, clear of the tents above it.
      const end = { x: row[0].x - 6, y: q.y };
      if (
        !dry({ x: end.x - 1, y: end.y - 1, w: 3, h: 3 }, false, {
          ...end,
          w: 1,
          h: 1,
        })
      )
        continue;
      if (!connect(c, end, `camp-track${g}`, 0)) continue;
      connect(end, row.at(-1)!, `camp-row${g}`, 0);
      rows.push(taken);
      // Two fallbacks either side for ground that will not take a tent; a
      // placed tent reserves its ground, so only one of the three stands.
      for (const point of row)
        for (const dx of [0, -3, 3])
          campLots.push({
            point: { x: point.x + dx, y: point.y },
            nx: 0,
            ny: -1,
          });
    }
  } else if (organic) {
    // Local anchors precede buildings: dry courts/terraces, access to a crossing,
    // and a small number of neighborhood centers. Density does not imply a grid.
    const anchors: Point[] = [{ ...c }];
    if (selected) {
      for (const [i, end] of [
        selected.points[0],
        selected.points.at(-1)!,
      ].entries()) {
        if (connect(c, end, `bridge-approach${i}`, 0)) anchors.push(end);
      }
    }
    const candidates = Array.from({ length: 72 }, (_, i) => {
      const angle = rand("anchor-angle", i) * Math.PI * 2;
      const radius = (0.28 + rand("anchor-radius", i) * 0.66) * r;
      const p = {
        x: c.x + Math.round(Math.cos(angle) * radius),
        y: c.y + Math.round(Math.sin(angle) * radius),
      };
      const f = sample(p.x, p.y);
      const fit = dry({ x: p.x - 5, y: p.y - 5, w: 11, h: 11 }, false);
      return {
        p,
        fit,
        score:
          rand("anchor-score", i) * 18 +
          Math.abs(f.water - 24) * 0.05 +
          Math.abs(f.moisture - 0.5) * 8,
      };
    })
      .filter((a) => a.fit)
      .sort((a, b) => a.score - b.score);
    const count =
      profile.pattern === "dense"
        ? 8
        : profile.pattern === "waterfront"
          ? 6
          : profile.pattern === "farmstead"
            ? 3
            : sharedRoads
              ? 3
              : 5;
    let accepted = 0;
    for (const { p } of candidates) {
      if (accepted >= count) break;
      if (
        anchors.some(
          (a) =>
            Math.hypot(a.x - p.x, a.y - p.y) <
            (profile.pattern === "dense" ? 23 : 26),
        )
      )
        continue;
      const nearest = [...anchors].sort(
        (a, b) =>
          Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y),
      )[0];
      if (
        !connect(
          nearest,
          p,
          `neighborhood${accepted}`,
          accepted === 0 && pack.setting?.settlement !== "camp" ? 1 : 0,
        )
      )
        continue;
      anchors.push(p);
      accepted++;
      if (accepted % 2 === 1 && profile.pattern !== "roadside") {
        const size = 2 + Math.floor(rand("court-size", accepted) * 2);
        if (
          dry(
            { x: p.x - size, y: p.y - size, w: size * 2 + 1, h: size * 2 + 1 },
            false,
          )
        ) {
          for (let y = p.y - size; y <= p.y + size; y++)
            for (let x = p.x - size; x <= p.x + size; x++) {
              if (Math.hypot(x - p.x, (y - p.y) * 1.15) > size + 0.5) continue;
              plan.surface.set(
                cellKey(x, y),
                profile.paved ? "paving" : "dirt",
              );
              plan.reserved.add(cellKey(x, y));
              roads.add(cellKey(x, y));
            }
        }
      }
    }
    // A few cross-links form blocks; ordinary hamlets retain branching paths.
    if (profile.pattern === "dense" || profile.pattern === "waterfront")
      for (let i = 2; i < anchors.length; i += 2) {
        const a = anchors[i],
          b = anchors
            .filter((_, j) => j !== i && j !== 0)
            .sort(
              (u, v) =>
                Math.hypot(u.x - a.x, u.y - a.y) -
                Math.hypot(v.x - a.x, v.y - a.y),
            )[1];
        if (b && Math.hypot(a.x - b.x, a.y - b.y) < r)
          connect(a, b, `cross-lane${i}`, 0);
      }
  } else {
    for (const [i, dx, dy] of [
      [0, -1, 0],
      [1, 1, 0],
      [2, 0, -1],
      [3, 0, 1],
    ]) {
      if (profile.pattern === "farmstead" && i === 2) continue;
      let goal: Point | undefined;
      for (
        let distance =
          profile.pattern === "farmstead"
            ? i === 3
              ? r - 10
              : 32
            : profile.pattern === "roadside" && i > 1
              ? 32
              : r - 10;
        distance >= 18;
        distance -= 6
      ) {
        const q = { x: c.x + dx * distance, y: c.y + dy * distance };
        if (dry({ x: q.x - 2, y: q.y - 2, w: 5, h: 5 }, false)) {
          goal = q;
          break;
        }
      }
      if (goal)
        connect(
          c,
          goal,
          `approach${i}`,
          pack.setting?.settlement === "camp" ? 0 : 1,
        );
    }
    if (selected) {
      connect(c, selected.points[0], "bridge-approach-a");
      connect(c, selected.points.at(-1)!, "bridge-approach-b");
    }
    if (
      profile.pattern === "planned" ||
      profile.pattern === "dense" ||
      profile.pattern === "waterfront"
    ) {
      for (const offset of profile.pattern === "dense"
        ? [-47, -22, 19, 49]
        : [-52, -26, 26, 52])
        for (const vertical of [false, true]) {
          const bend =
            profile.pattern === "dense"
              ? Math.round(
                  (rand("lane-bend", offset, Number(vertical)) - 0.5) * 12,
                )
              : 0;
          const a = {
              x: c.x + (vertical ? offset : -r + 20),
              y: c.y + (vertical ? -r + 20 : offset),
            },
            b = {
              x: c.x + (vertical ? offset + bend : r - 20),
              y: c.y + (vertical ? r - 20 : offset + bend),
            };
          if (
            !dry({ x: a.x - 1, y: a.y - 1, w: 3, h: 3 }, false) ||
            !dry({ x: b.x - 1, y: b.y - 1, w: 3, h: 3 }, false)
          )
            continue;
          const band = vertical
            ? { x: a.x - 8, y: a.y, w: 24, h: b.y - a.y }
            : { x: a.x, y: a.y - 8, w: b.x - a.x, h: 24 };
          connect(a, b, `lane-${offset}-${vertical}`, 0, band);
        }
    } else if (profile.pattern === "clustered") {
      // Small household courts create several centers instead of a single street cross.
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + rand("court-angle"),
          q = {
            x: c.x + Math.round(Math.cos(a) * 30),
            y: c.y + Math.round(Math.sin(a) * 30),
          };
        const court = { x: q.x - 3, y: q.y - 3, w: 7, h: 7 };
        if (dry(court) && connect(c, q, `court${i}`, 0)) {
          paint(court, "dirt");
          eachCell(court, (x, y) => roads.add(cellKey(x, y)));
          plan.plots.push({
            ...court,
            id: `${site.id}-court${i}`,
            kind: "public",
            access: q,
          });
        }
      }
    }
  }
  if (profile.pattern === "waterfront") {
    const shore = urbanShore();
    if (shore && connect(c, shore, "landing")) {
      const landing = { x: shore.x - 4, y: shore.y - 3, w: 9, h: 7 };
      eachCell(landing, (x, y) => {
        if (sample(x, y).water >= 0) {
          plan.surface.set(cellKey(x, y), "paving");
          plan.reserved.add(cellKey(x, y));
        }
      });
      plan.plots.push({
        ...landing,
        id: `${site.id}-landing`,
        kind: "public",
        access: shore,
      });
    }
  }
  // Sample street frontage; fit the entire building and yard before accepting an entrance.
  const frontage: ({
    point: Point;
    nx: number;
    ny: number;
    road?: string;
    /** Cells further back from the street than its neighbours stand. */
    deep?: number;
  } & Partial<UrbanLot>)[] = [...urbanLots, ...campLots];
  for (const road of urban || camp
    ? []
    : plan.roads.filter((p) => p.kind !== "bridge" && p.kind !== "rail"))
    for (
      let j = profile.frontage;
      j < road.points.length;
      j += organic
        ? Math.max(
            5,
            profile.frontage - 3 + Math.floor(rand(road.id, "spacing", j) * 7),
          )
        : profile.frontage
    ) {
      const p = road.points[j],
        a = road.points[organic ? Math.max(0, j - 4) : j - 1];
      if (
        Math.hypot(p.x - c.x, p.y - c.y) > r - 10 ||
        Math.hypot(p.x - c.x, p.y - c.y) < 10
      )
        continue;
      const vx = p.x - a.x,
        vy = p.y - a.y;
      const dx = organic
          ? Math.abs(vx) >= Math.abs(vy)
            ? Math.sign(vx)
            : 0
          : Math.sign(vx),
        dy = organic
          ? Math.abs(vy) > Math.abs(vx)
            ? Math.sign(vy)
            : 0
          : Math.sign(vy);
      if (!dx && !dy) continue;
      for (const sign of [-1, 1]) {
        if (!organic) {
        frontage.push({ point: p, nx: -dy * sign, ny: dx * sign, road: road.id });
          continue;
        }
        // Houses across the way do not face each other door to door, and the
        // odd plot is left open so the row has gaps.
        if (rand(road.id, "gap", j, sign) < 0.15) continue;
        const k = sign > 0 ? Math.min(road.points.length - 1, j + 2 + Math.floor(rand(road.id, "stagger", j) * 4)) : j;
        frontage.push({ point: road.points[k], nx: -dy * sign, ny: dx * sign, road: road.id });
        // A second house close beside the first, to share its platform.
        // Along a street that runs east-west, behind the first on one that
        // runs north-south: side by side either way, as the art faces south.
        const twin = dx ? road.points[k + 7] : road.points[k];
        if (twin && rand(road.id, "twin", j, sign) < (yardKit(pack.setting).group ?? 0))
          frontage.push({ point: twin, nx: -dy * sign, ny: dx * sign, road: road.id, deep: dx ? 0 : 7 });
      }
    }
  // Composed parcels already arrive in the order their own fabric implies, one
  // round per block. Re-sorting them by distance would spend the whole capacity
  // on the quarter beside the plaza.
  if (!urban)
    frontage.sort(
      (a, b) =>
        Math.hypot(a.point.x - c.x, a.point.y - c.y) -
          Math.hypot(b.point.x - c.x, b.point.y - c.y) ||
        a.point.x - b.point.x ||
        a.point.y - b.point.y,
    );
  const owners: string[] = [...plan.work.keys()];
  let playerTrade = pack.role;
  const playerKit = pack.setting?.characterRevision
    ? characterLivelihood(pack.setting, seed, "player", pack.role, undefined, characterSex(seed, "player"))
    : undefined;
  const playerFamily = playerKit && processFor(playerKit)?.family;
  // "Rice Farmer", "Barley Farmer": the crop the player's trade is named for.
  const playerCrop = playerKit && (Object.keys(crops) as CropId[]).find((id) =>
    id !== "pasture" && id !== "fallow" && new RegExp(`\\b${crops[id].label.split(" ").at(-1)}\\b`, "i").test(playerKit.label));
  // A trade that keeps a shop keeps it on the street, named for it.
  const playerShop = playerKit && (playerKit.shopKind || playerFamily === "transform" || playerFamily === "serve") ? keeperShop(playerKit) : undefined;
  const tStreets = tPlan;
  /** Households whose work is keeping animals, so a pen has someone to tend it. */
  const herders = new Set<string>();
  /** Households whose work is the fields, so a parcel has someone to till it. */
  const tillers = new Set<string>();
  /** Parcels a tilling household works, by the standing its trade carries: a
   * yeoman holds several strips where a cottager holds one. */
  const HOLDING: Record<Rank, number> = {
    destitute: 1,
    labouring: 2,
    middling: 3,
    gentry: 5,
    elite: 6,
  };
  const holdings = new Map<string, number>();
  /** Traffic past the door. The quarter is the layout's own account of it. */
  const TRAFFIC: Record<string, number> = {
    market: 0.9,
    craft: 0.7,
    elite: 0.5,
    residential: 0.45,
    edge: 0.25,
  };
  // A composed settlement's capacity comes from its own extent and fabric; the
  // flat profile count still governs villages and the older layouts.
  const limit =
    urban
      ? urbanBuildingLimit(
          profile.radius,
          fabric,
          profile.buildings,
          pack.setting?.year ?? 0,
        )
      : profile.buildings;
  plan.diagnostics.timing!.streets = Math.round(now() - tStreets);
  // Venues before the houses, so the ones that need a door take the lots
  // nearest the centre. A venue with no building of its own is recorded
  // straight away against a gathering point.
  // A village or an unplanned town still has its sanctuary: the lot nearest
  // the centre that will hold its precinct. A composed town sets its own
  // against the square.
  const sacred = !urban && !camp && pack.setting ? religiousProfile(pack.setting) : undefined;
  if (sacred) {
    const scale = sacred.drawnAt ?? religiousScale(profile.radius);
    const look =
      regionalLook(`religious-${sacred.recipe}`, pack.setting) ??
      Math.floor(rand("religious-look") * 3);
    const shrine = (scale === "small" || sacred.recipe === "mediterranean-shrine") && mediterraneanShrineFrame(pack.setting, scale);
    const base = shrine && buildingModels[shrine] ? shrine : buildingModels[`religious-${sacred.recipe}-${scale}-${look}`]
      ? `religious-${sacred.recipe}-${scale}-${look}`
      : `religious-${sacred.recipe}-${scale}-0`;
    for (const lot of frontage) {
      if (lot.religious || lot.venue || lot.civic) continue;
      // The precinct's gate is drawn in its south wall, so it takes a lot
      // whose door faces south, where the gate is.
      if (lot.nx || lot.ny > 0) continue;
      const frame = base;
      if (!buildingModels[frame]) continue;
      const model = buildingModel(frame),
        [w, h] = model.footprint;
      const door = { x: lot.point.x + lot.nx * 2, y: lot.point.y + lot.ny * 2 };
      const rect = { x: door.x - model.entrance[0], y: door.y - model.entrance[1], w, h };
      const yard = { x: rect.x - 1, y: rect.y - 1, w: w + 2, h: h + 2 };
      if (!dry(yard, true, rect)) continue;
      Object.assign(lot, { religious: { ...sacred, scale, school: sanctuarySchool(sacred, pack.year, seed, `${site.id}-religious`) }, frame, rect, yard, point: door });
      // Second in the queue, so the houses cannot use up the settlement's
      // count before it is built; the first lot is the player's own house.
      frontage.splice(frontage.indexOf(lot), 1);
      frontage.splice(Math.min(1, frontage.length), 0, lot);
      break;
    }
  }
  const wanted = venuesFor(pack.setting, limit);
  plan.venues = [...groundVenues];
  const already = new Set([
    ...frontage.flatMap((lot) => (lot.venue ? [lot.venue.id] : [])),
    ...groundVenues.map((v) => v.venue.id),
  ]);
  const central = frontage
    .filter((lot) => !lot.religious && !lot.civic && !lot.venue && !lot.piece)
    .sort(
      (a, b) =>
        Math.hypot(a.point.x - site.cx, a.point.y - site.cy) -
        Math.hypot(b.point.x - site.cx, b.point.y - site.cy),
    );
  const residence = (pack.setting?.worksiteRevision ?? 1) >= 2 && site.home &&
    pack.setting?.environment?.start === "resident" ? central.find(lot =>
      lot.quarter !== "elite" && lot.use !== "downtown" && lot.use !== "industrial" &&
      (!!playerShop || lot.quarter !== "market" && lot.use !== "commercial")) : undefined;
  const taken = new Set<(typeof central)[number]>();
  // A venue with a building of its own needs ground that will hold it. Those
  // go first and take the nearest lot big enough; the rest, which are houses
  // with a mark at the door, fit anywhere and take what is left.
  const housed = wanted
    .filter((v) => !v.open && !already.has(v.id))
    .sort((a, b) => (b.building ? 1 : 0) - (a.building ? 1 : 0));
  for (const venue of housed) {
    // Its own building where the ground allows; otherwise the nearest lot and
    // the mark at the door, which is better than the venue not existing.
    // Not a building whose own art names another business: a chapel behind a cafe front.
    const named = (frame?: string) => !!frame && (shopArt(frame) ?? "shop") !== "shop";
    const lot = central.find((candidate) => candidate !== residence && !taken.has(candidate) && candidate.use !== "industrial" && !named(candidate.frame));
    if (!lot) continue;
    taken.add(lot);
    lot.venue = venue;
  }
  const tBuildings = now();
  const yards = yardKit(pack.setting);
  const yardChoices = yardBoundaries(pack.setting);
  const yardTree = (i: number, n = 0) => {
    const roll = n ? rand("yard-tree-kind", i, n) : rand("yard-tree-kind", i),
      own = yards.tree?.sprites;
    if (own?.length) return own[Math.floor(roll * own.length)];
    const mix = pack.setting ? treeMix(pack.setting).filter(([t]) => pack.trees.includes(t)) : [];
    return choose(mix, roll) ?? pack.trees[0];
  };
  /** Each household fences its own way, from what its place and day offer. */
  const yardBoundary = (i: number): Boundary =>
    yards.boundary === "era"
      ? pickBoundary(yardChoices, rand("yard-boundary", i))
      : yards.boundary;
  /** Stand a public building on the kit's tall platform, two cells proud of
   * it at the sides and front, wherever that ground is free. */
  const raise = (rect: Rect) => {
    const mound = yards.mound;
    if (!mound || urban) return;
    eachCell({ x: rect.x - 2, y: rect.y, w: rect.w + 4, h: rect.h + 2 }, (x, y) => {
      const k = cellKey(x, y), own = x >= rect.x && x < rect.x + rect.w && y < rect.y + rect.h;
      if (!own && (plan.solid.has(k) || plan.lanes?.has(k) || !dry({ x, y, w: 1, h: 1 }, false))) return;
      (plan.plinths ??= new Map()).set(k, { face: mound.face, rise: mound.rise });
      plan.reserved.add(k);
    });
  };
  /** Fence and plant one yard. Every yard in the game comes through here: the
   * caller says which cells are fenced and which are bed, and this lays the
   * fence bits, the soil, the garden rows and the solid ring the same way. */
  const encloseYard = (
    area: Rect,
    skip: (x: number, y: number) => boolean,
    fenced: (x: number, y: number) => boolean,
    bedCrop: (x: number, y: number) => CropId | undefined,
    parcel: number,
    axis: "x" | "y",
    boundary: Boundary,
    owner?: string,
    // A town lot keeps its own ground, and its low wall may stand in a
    // building's clearance.
    townLot = false,
    allowClear?: (x: number, y: number) => boolean,
  ) => {
    const drawn = boundary !== "none";
    eachCell(area, (x, y) => {
      const k = cellKey(x, y);
      if (skip(x, y) || blacktopReserve.has(k) || placed && !townLot && !allowClear?.(x, y) && plan.placement.clearance.has(k)) return;
      if (drawn && fenced(x, y)) {
        if (!plan.solid.has(k)) fenceCells.add(k);
        plan.solid.add(k);
        return;
      }
      let bits = 0;
      if (drawn) {
        if (fenced(x, y - 1)) bits |= 1;
        if (fenced(x + 1, y)) bits |= 2;
        if (fenced(x, y + 1)) bits |= 4;
        if (fenced(x - 1, y)) bits |= 8;
      }
      const crop = bedCrop(x, y);
      toftFields.push([
        k,
        {
          parcel: parcel + (crop ? 1 : 0),
          crop: crop ?? "pasture",
          axis,
          edges: bits,
          fence: bits,
          boundary,
          wet: false,
          garden: !!crop,
          ...(crop && yards.bed && { bed: yards.bed }),
          yard: true,
          owner,
        },
      ]);
      if (!townLot && setSurface(k, crop ? "field" : "grass", 3) && urban)
        plan.pavement!.set(k, "garden");
    });
  };
  /** Stand one of the kit's props on a free cell, and its companions beside
   * it where their cells are free too. */
  const yardProp = (
    item: YardProp | YardCompanion,
    at: Point,
    id: string,
    i: number,
    n: number,
    inYard?: (x: number, y: number) => boolean,
    support?: Point,
  ): boolean => {
    const variant =
      "variant" in item && item.variant !== undefined
        ? item.variant
        : Math.floor(rand("yard-art", i, n) * (propDefs[item.prop]?.variants ?? ("variants" in item ? item.variants : undefined) ?? 3));
    const sprite = facingPropFrame(propDefs[item.prop]?.sprite ?? `study-propb-${item.family}-${variant}`, at, support);
    if (inYard && !inYard(at.x, at.y)) return false;
    const visual = propVisualCells(item.prop, at, sprite);
    const cells = visual.map((p) => cellKey(p.x, p.y));
    if (
      cells.some((k) => plan.solid.has(k) || roads.has(k) || propCells.has(k)) ||
      visual.some((p) => onStep(p.x, p.y) || sample(p.x, p.y).water < 1)
    )
      return false;
    cells.forEach((k) => propCells.add(k));
    plan.objects.push({
      id: `${id}-yard-${item.family}-${n}`,
      name: item.name,
      kind: "container",
      prop: item.prop,
      sprite,
      inventory: item.contents ?? {},
      pos: pos(at),
    });
    const flip = rand("yard-flip", i, n) < 0.5 ? -1 : 1;
    if ("with" in item) item.with?.forEach((c, k) => {
      for (const side of c.dx ? [flip, -flip] : [1]) {
        const spot = { x: at.x + c.dx * side, y: at.y + c.dy };
        // A wide variant can occupy the neighbour named by the yard kit.
        if (c.dx && cells.includes(cellKey(spot.x, spot.y))) spot.x += Math.sign(c.dx) * side;
        if (yardProp(c, spot, id, i, n * 10 + 100 + k, inYard, at)) break;
      }
    });
    return true;
  };
  /** A walk-in henhouse or byre on free cells behind the house, its door to
   * the south. False where the yard has no room. */
  const ELITE_STABLE_ROLE = /noble|lord|lady|knight|magistrate|mandarin|merchant|gentry|patrician|senator|squire|baron|count|emir|pasha|zamindar|daimyo|samurai|courtier|official|prince|governor/i;
  const stableArchetype = (form: string, ownerRole?: string) => {
    if (ownerRole && ELITE_STABLE_ROLE.test(ownerRole)) {
      return form === "east" ? "gentry-east" : "gentry-mews";
    }
    return form === "brick" || form === "stone"
      ? "masonry"
      : form === "med" || form === "adobe"
        ? "arcade"
        : form === "east"
          ? "east"
          : form === "wattle" || form === "bamboo"
            ? "shed"
            : "timber";
  };
  const outbuilding = ({ kind, form }: NonNullable<YardProp["building"]>, free: Point[], id: string, owner: string, name: string, ownerRole?: string) => {
    if (plan.places.some((p) => p.id === `${id}-${kind}`)) return false;
    const frame = kind === "stable" ? `yard-stable-${stableArchetype(form, ownerRole)}` : `yard-${kind}-${form}`;
    const [w, h] = buildingModel(frame).footprint;
    const open = new Set(free.map((p) => cellKey(p.x, p.y)));
    const clear = (x: number, y: number) => {
      const k = cellKey(x, y);
      return open.has(k) && !plan.solid.has(k) && !roads.has(k) && (!propCells.has(k) || buildingClearance.has(k)) &&
        !(placed && plan.placement.clearance.has(k));
    };
    const description =
      kind === "stable"
        ? "A stable with stalls, a hay manger, and tack. The household's horses stand here at night."
        : kind === "byre"
          ? "A shed where the cattle stand at night, with a manger for their hay. They are milked here in the morning."
          : kind === "shelter"
            ? form === "work"
              ? "An open-sided timber shelter with a stone quern and grain baskets, shaded from sun and rain."
              : form === "bark"
                ? "An open bark-roofed arbor for drying maize and keeping baskets off the wet ground."
                : "An open-sided timber shelter for stacked hay, tools, and dry work out of the rain."
            : kind === "granary"
              ? form === "staddle"
                ? "A timber granary raised on mushroom-shaped staddle stones to keep mice out of the grain."
                : form === "clay"
                  ? "A raised clay-plastered granary under a wide thatch cap, keeping grain dry above the ground."
                  : form === "stilt"
                    ? "A stilt granary with wooden rat-guards on its posts, holding the household's grain above the damp."
                    : form === "qullqa"
                      ? "A stone storehouse with high vent slits for keeping dried tubers and grain cool and dry."
                      : "A plastered storehouse with heavy doors and stone footings, built to keep grain and goods safe from fire and damp."
              : "A small house for the hens, with nest boxes and a perch. They are shut in here at night.";
    for (const at of free) {
      let fits = true;
      const baseTier = tier(at.x, at.y);
      for (let y = at.y; y <= at.y + h && fits; y++)
        for (let x = at.x; x < at.x + w && fits; x++)
          fits = clear(x, y) && tier(x, y) === baseTier;
      if (!fits) continue;
      const p: Place = {
        id: `${id}-${kind}`, name,
        description,
        x: at.x, y: at.y, w, h, sprite: frame, entrance: { x: at.x + (w >> 1), y: at.y + h },
        owner, access: "household", claim: `yard-${kind}`, entranceLabel: "Enter",
      };
      const door = paintedDoor(p);
      if (door) (p.door = door), (p.entrance = { x: door.x, y: door.y + 1 });
      if (onStep(p.entrance.x, p.entrance.y)) continue;
      if (kind === "henhouse" && !clear(p.x+p.w-1,p.y+p.h+1)) continue;
      const art = buildingArtCells(frame, p);
      if (art.some(({ x, y }) => plan.built?.has(cellKey(x, y)))) continue;
      if ((kind === "byre" || kind === "stable" || kind === "shelter" || kind === "granary") && art.some(({ x, y }) => propCells.has(cellKey(x, y)) && !buildingClearance.has(cellKey(x, y)))) continue;
      if (placed) {
        const env = buildingPlacementEnvelope(frame, p, [p.entrance]);
        if (
          envelopeConflicts(plan.placement, env, true, true) ||
          env.clearance.some((q) => cultivatedAt(plan, q.x, q.y))
        )
          continue;
        reserveBuilding(frame, p, p.entrance);
      }
      eachCell(p, (x, y) => {
        plan.solid.add(cellKey(x, y));
        plan.built?.add(cellKey(x, y));
        propCells.add(cellKey(x, y));
        plan.reserved.add(cellKey(x, y));
      });
      for (const q of art) propCells.add(cellKey(q.x, q.y));
      propCells.add(cellKey(p.entrance.x, p.entrance.y));
      const pavedApron: StreetMaterial | undefined =
        form === "brick"
          ? "cobble"
          : form === "east" || form === "med" || form === "kura" || (form === "stone" && (pack.setting?.year ?? 0) >= 400)
            ? "slab"
            : undefined;
      const organicRural = soft && !pavedApron && !urban && (!yards.ground || yards.ground === "beaten" || yards.ground === "swept") && yards.styles.open >= 0.4;
      const earthApron: EarthFinish =
        form === "bamboo" || form === "adobe" ? "daub" : "beaten";
      const apronCells: Point[] = [];
      for (let x = p.x; x < p.x + p.w; x++) apronCells.push({ x, y: p.y + p.h });
      if (kind === "henhouse") {
        const ramp = { x:p.x+p.w-1, y:p.y+p.h };
        for (const q of [ramp,{...ramp,y:ramp.y+1}]) {
          keepOpen(q); apronCells.push(q);
        }
      }
      if (kind === "byre" || kind === "stable") apronCells.push({ x: p.entrance.x, y: p.entrance.y + 1 });
      for (const q of organicRural ? [] : apronCells) {
        const k = cellKey(q.x, q.y);
        if (plan.solid.has(k) || onStep(q.x, q.y) || sample(q.x, q.y).water < 4 || cultivatedAt(plan, q.x, q.y)) continue;
        if (pavedApron) {
          if (setSurface(k, "paving", 4)) {
            plan.pavement!.set(k, "apron");
            plan.streetSurfaces!.set(k, pavedApron);
          }
        } else if (setSurface(k, "dirt", 4)) {
          plan.pavement!.set(k, "yard");
          (plan.earth ??= new Map()).set(k, earthApron);
        }
      }
      if (kind === "henhouse") {
        const x=p.x+p.w-1,y=p.y+p.h+1;
        for (const dx of [0,1,-1]) if (!roads.has(cellKey(x+dx,y)) && !plan.solid.has(cellKey(x+dx,y)) &&
          !cultivatedAt(plan,x+dx,y) && clear(x+dx,y) && setSurface(cellKey(x+dx,y),"dirt",5)) {
          (plan.earth ??= new Map()).set(cellKey(x+dx,y),"beaten");
        }
      }
      plan.places.push(p);
      plan.objects.push({ id: `${p.id}-exit`, kind: "exit", name: "Back to the yard", sprite: "door-open", pos: { x: 6, y: 9, space: p.id }, inventory: {}, owner });
      if (kind === "stable") {
        // Place a hitching post beside the stable apron when a clear yard cell is open.
        for (const [dx, dy] of [[2, 0], [-2, 0], [2, 1], [-2, 1]]) {
          const hx = p.entrance.x + dx, hy = p.entrance.y + dy;
          const hk = cellKey(hx, hy);
          if (!plan.solid.has(hk) && !roads.has(hk) && !propCells.has(hk) && sample(hx, hy).water >= 4) {
            propCells.add(hk);
            plan.objects.push({
              id: `${p.id}-hitching-post`,
              name: "Hitching post",
              kind: "container",
              prop: "lotHitchingPost",
              sprite: propDefs.lotHitchingPost?.sprite ?? "study-propb-hitching-post-0",
              inventory: {},
              pos: pos({ x: hx, y: hy }),
              owner,
            });
            break;
          }
        }
      }
      return true;
    }
    return false;
  };
  const propCells = new Set<string>();
  /** Byres wanted: the yard's back corner first, else the nearest clear ground. */
  const byres: { item: YardProp; id: string; owner: string; rect: Rect; door: Point; i: number; role?: string }[] = [];
  const tofts = new Map<string, Rect>();
  const buildingClearance = new Set<string>();
  const reserveBuilding = (sprite: string, rect: Rect, entrance: Point, work?: Point) => {
    if (!placed) return;
    const envelope = buildingPlacementEnvelope(sprite, rect, work ? [entrance, work] : [entrance]);
    claimEnvelope(plan.placement, envelope);
    for (const p of [...envelope.occupied, ...envelope.access, ...envelope.clearance])
      plan.reserved.add(cellKey(p.x, p.y));
    for (const p of envelope.clearance) {
      const key = cellKey(p.x, p.y);
      buildingClearance.add(key);
      propCells.add(key);
    }
  };
  const localProps = [...Object.values(propKit(pack).contexts).flat(), ...(techFor(pack).iron ? ["anvil"] : [])];
  const privies = propKit(pack).contexts.privy;
  /** An indoor trade's station, inside the house; the workbench stands in
   * for a family whose interior art is not drawn yet. */
  const indoorStation = (id: string, owner: string, kit: Parameters<typeof processFor>[0] | undefined) => {
    const process = kit && processFor(kit);
    if (!kit || !(process?.indoors || process?.bench ||
      (process?.skill === "woodcraft" && localProps.some(k=>propDefs[k]?.family === "workbench")))) return [];
    // From what this place and period had, not the catalogue's first match:
    // a treadle loom in Tenochtitlan is the error.
    const prop = (process.bench ?? process.stations)
      .map((f) => localProps.find((k) => propDefs[k]?.family === f))
      .find(Boolean);
    if (process.bench && !prop) return [];
    const family = prop && propDefs[prop].family;
    return [{
      id: `${id}-work`,
      name: process.bench && prop && !propDefs[prop].sprite ? family![0].toUpperCase()+family!.slice(1).replace(/-/g," ") : prop ? propDefs[prop].name : `Where the ${kit.activity.toLowerCase()} is done`,
      kind: "container" as const,
      prop,
      pos: { x: 6, y: 5, space: id },
      sprite: prop ? propDefs[prop].sprite ?? `study-propb-${propDefs[prop].family}-0` : "study-prop-workbench-0",
      inventory: {},
      owner,
    }];
  };
  let highHouse = false;
  /** A household's yard: the ground in front, a bed to one side, and what the
   * kit and the resident's trade put in it. Three shapes, by the kit's
   * shares: fenced right round, fenced round the bed only, or open. */
  const layToft = (
    rect: Rect,
    door: Point,
    doorPts: readonly Point[],
    work: Point,
    id: string,
    i: number,
    role: string,
    lot: Rect,
    owner?: string,
  ) => {
    const atWork = (x: number, y: number) =>
      Math.abs(x - work.x) <= 1 && Math.abs(y - work.y) <= 1;
    const southDoor = door.y === rect.y + rect.h;
    const walkSet = new Set(doorPts.map((p) => cellKey(p.x, p.y)));
    const walkPts =
      doorPts.length <= 9
        ? doorPts.slice(0, Math.max(1, doorPts.length - 1))
        : doorPts.slice(0, 4);
    // The platform goes down with the house, as deep in front as the street
    // allows; the yard is fitted round it afterwards.
    // Where no public building takes the tall platform, the first house
    // that is not the player's does: the chief's, or the leading family's.
    // A shrine takes it only where one was actually given a lot.
    const high = !!yards.mound && !highHouse && owner !== "player" && !(yards.mound.sacred && frontage.some((l) => l.religious));
    const houseTier = tier(rect.x + (rect.w >> 1), rect.y + rect.h - 1);
    const slopeStep =
      !yards.plinth &&
      !high &&
      Array.from({ length: rect.w }, (_, n) => rect.x + n).some(
        (x) => tier(x, rect.y + rect.h + 1) < houseTier,
      );
    const stand = high
      ? { face: yards.mound!.face, apron: 2, rise: yards.mound!.rise }
      : yards.plinth ??
        (slopeStep
          ? { face: ((pack.setting?.year ?? 0) >= 1800 ? "dressed" : "drystone") as "dressed" | "drystone", apron: 1 }
          : undefined);
    const margin = high ? 2 : 1;
    let apron = 0;
    if (stand)
      while (apron < stand.apron &&
        // The door's own walk comes down the stair; any other way across bars it.
        !Array.from({ length: rect.w + margin * 2 }, (_, n) => rect.x - margin + n).some((x) =>
          x !== door.x && (roads.has(cellKey(x, rect.y + rect.h + apron)) || plan.solid.has(cellKey(x, rect.y + rect.h + apron)))))
        apron++;
    const base = apron ? { x: rect.x - margin, y: rect.y, w: rect.w + margin * 2, h: rect.h + apron } : rect;
    if (apron) {
      highHouse ||= high;
      eachCell(base, (x, y) => {
        const k = cellKey(x, y);
        const insideHouse = x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
        if (plan.solid.has(k) && !(x >= rect.x && x < rect.x + rect.w)) return;
        if (!insideHouse && tier(x, y) !== houseTier) return;
        (plan.plinths ??= new Map()).set(k, { face: stand!.face, ...(high && { rise: yards.mound!.rise }) });
        plan.reserved.add(k);
      });
    }
    const hasEquines = pack.setting ? faunaAt(pack.setting).some((f) => f.id === "horse" || f.id === "pony") : false;
    const kitHasLivestock = yards.props.some(
      (p) => p.building && (p.building.kind === "byre" || p.building.kind === "henhouse" || p.building.kind === "stable"),
    );
    const rolled = yards.props.filter(
      (p, n) =>
        !(p.building?.kind === "stable" && !hasEquines) &&
        // The player's household keeps hens/stock wherever neighbours might; kits without stock sheds still grant a shelter.
        (!p.role || p.role.test(role)) &&
        (rand("yard-prop", i, n) < p.chance ||
          (!!p.building &&
            ((owner === "player" &&
              (p.building.kind === "henhouse" ||
                p.building.kind === "byre" ||
                p.building.kind === "stable" ||
                (!kitHasLivestock && p.building.kind === "shelter"))) ||
              (p.building.kind === "byre"
                ? /dairy|milk/i
                : p.building.kind === "stable"
                  ? /courier|ostler|carter|groom|farrier|knight|cavalry|muleteer/i
                  : p.building.kind === "granary"
                    ? /mill|grain|steward|reeve|bailiff/i
                    : p.building.kind === "shelter"
                      ? /shepherd|pastor|thatcher/i
                      : /cottager|crofter/i).test(role)))) &&
        // A town with sewers has no privies.
        !(motorAge && urban && /privy/.test(p.family)),
    );
    // Keep at most one form per outbuilding kind, and cap granary/shelter so no yard crowds past 2 outbuildings.
    const kindChoices = new Map<string, YardProp[]>();
    for (const p of rolled)
      if (p.building) {
        const list = kindChoices.get(p.building.kind) ?? [];
        list.push(p);
        kindChoices.set(p.building.kind, list);
      }
    const chosenBuildings = new Set<YardProp>();
    for (const [kind, list] of kindChoices) {
      const specialist =
        (kind === "granary" && /mill|grain|steward|reeve|bailiff/i.test(role)) ||
        (kind === "shelter" && /shepherd|pastor|thatcher/i.test(role));
      if ((kind === "granary" || kind === "shelter") && chosenBuildings.size >= 2 && !specialist) continue;
      chosenBuildings.add(list[i % list.length]);
    }
    const items = rolled.filter((p) => !p.building || chosenBuildings.has(p));
    for (const p of items) if (p.building && owner) byres.push({ item: p, id, owner, rect, door, i, role });
    const privy = privies[Math.floor(rand("privy-kind", i) * privies.length)];
    if (privy && !(motorAge && urban) && rand("privy-here", i) < 0.55)
      items.push({ prop: privy, family: propDefs[privy].family, name: propDefs[privy].name, where: "back", chance: 1 });
    // Stores stand hard against the wall, clear of the door.
    const wallSpots: Point[] = [
      { x: rect.x - 1, y: rect.y + rect.h - 1 },
      { x: door.x - 2, y: rect.y + rect.h },
      { x: door.x + 2, y: rect.y + rect.h },
      { x: door.x + 3, y: rect.y + rect.h },
    ].filter(
      (p) =>
        !atWork(p.x, p.y) &&
        Math.abs(p.x - door.x) + Math.abs(p.y - door.y) > 1 &&
        (p.x < rect.x || (southDoor && p.x < rect.x + rect.w)),
    );
    items
      .filter((p) => p.where === "wall")
      .forEach((item, n) => {
        wallSpots.some(at => yardProp(item, at, id, i, n));
      });
    if (southDoor)
      items
        .filter((p) => p.where === "door")
        .slice(0, 2)
        .forEach((item, n) =>
          yardProp(
            item,
            { x: door.x + (rand("tub-side", i) < 0.5 === !n ? -1 : 1), y: door.y },
            id,
            i,
            20 + n,
          ),
        );
    // An unresearched setting still gets the container of its day by the door.
    // A kit with no props at all is researched and means it.
    if (
      yards.props.length &&
      !items.some((p) => p.where === "wall" && p.prop !== "woodpile") &&
      wallSpots[1]
    ) {
      const at = wallSpots[1];
      const k = cellKey(at.x, at.y);
      if (
        !plan.solid.has(k) &&
        !roads.has(k) &&
        !propCells.has(k) &&
        !onStep(at.x, at.y) &&
        rand("clutter", i) < 0.6
      ) {
        propCells.add(k);
        plan.objects.push({
          id: `${id}-store-0`,
          name: "Household store",
          kind: "container",
          pos: pos(at),
          sprite: "basket",
          inventory: {},
        });
      }
    }

    const roll = rand("yard-style", i);
    const style =
      roll < yards.styles.wrap
        ? "wrap"
        : roll < yards.styles.wrap + yards.styles.side
          ? "side"
          : "open";
    const [fmin, fmax] = yards.front;
    const deepest =
      fmin + Math.floor(rand("toft-front", i) * (fmax - fmin + 1));
    const [bmin, bmax] = yards.back ?? [0, 0];
    // An animal house wants three rows behind the house and one to reach its door.
    const rear = Math.max(bmin + Math.floor(rand("toft-back", i) * (bmax - bmin + 1)), bmax && items.some((p) => p.building) ? 5 : 0);
    const first = rand("toft-side", i) < 0.5 ? -1 : 1;
    const tries: [number, number, number, number, number, number][] = [];
    // Extra width for an animal house in the back corner, given up where it will not fit.
    const wing = items.some((p) => p.building?.kind === "byre" || p.building?.kind === "stable") ? 3 : items.some((p) => p.building) ? 2 : 0;
    // A platform's own apron and stair need a row clear of the fence.
    const least = apron + 1;
    for (const wide of wing ? [wing, 0] : [0])
    for (const back of rear ? [rear, 0] : [0])
      for (const pad of [2, 1])
      for (let front = Math.max(least, deepest); front >= least; front--)
        // A bed to one side, then the other, then behind the house where
        // neighbours stand too close for either.
        for (const side of [first, -first, 0])
          // Widest bed that will fit, narrowing as the tries fall back.
          for (const bed of [8, 7, 6, 5, 4].slice(
            Math.floor(rand("toft-bed", i) * 3),
          ))
            tries.push([front, side, bed, back, wide, pad]);
    yardPlans.push(() => {
      // A wall right round stands clear of the art's sides, which may be
      // wider than the footprint.
      const sprite = placed ? plan.places.find((p) => p.id === id)?.sprite : undefined;
      const art = sprite ? buildingArtCells(sprite, rect) : [];
      const ownArt = new Set(art.map((p) => cellKey(p.x, p.y)));
      let el = 0, er = 0, top = rect.y;
      for (const p of art) {
        if (p.y < top) top = p.y;
        if (p.x < rect.x) el = Math.max(el, rect.x - p.x);
        if (p.x >= rect.x + rect.w) er = Math.max(er, p.x - (rect.x + rect.w - 1));
      }
      const wl = style === "wrap" ? el : 0, wr = style === "wrap" ? er : 0;
      // Ground under the house's own roof and eaves is its own.
      const underRoof = (x: number, y: number) =>
        ownArt.has(cellKey(x, y)) ||
        (y >= top && y < rect.y + rect.h && x >= rect.x - el && x < rect.x + rect.w + er);
      for (const [front, side, bed, back, wide, pad] of tries) {
        // A back yard starts where the roof as drawn ends.
        const depth = 3 + (bed >> 1);
        // An animal house stands in the back corner on the side without the
        // bed, which is widened to hold it.
        const hen = back ? wide : 0;
        const xl = rect.x - wl - (side < 0 ? bed + least + 1 : pad + (side > 0 ? hen : 0)),
          xr = rect.x + rect.w + wr + (side > 0 ? bed + pad : pad + hen),
          yt = Math.min(back ? top - back - 1 : rect.y + rect.h - 2, side ? Infinity : top - depth),
          yb = rect.y + rect.h + front;
        const toft = { x: xl, y: yt, w: xr - xl + 1, h: yb - yt + 1 };
        const inHouse = (x: number, y: number) =>
          x >= rect.x &&
          x < rect.x + rect.w &&
          y >= rect.y &&
          y < rect.y + rect.h;
        const onWalk = (x: number, y: number) => walkSet.has(cellKey(x, y));
        const open = (x: number, y: number) =>
          roads.has(cellKey(x, y)) ||
          onWalk(x, y) ||
          atWork(x, y) ||
          Math.abs(x - door.x) + Math.abs(y - door.y) <= 1;
        // The bed's own plot, at the garden end.
        const plot = side
          ? { x: side < 0 ? xl : rect.x + rect.w + wr + 1, y: rect.y + rect.h - 2, w: bed + 2, h: yb - rect.y - rect.h + 3 }
          : { x: rect.x - 1, y: top - depth, w: rect.w + 2, h: depth };
        const inPlot = (x: number, y: number) =>
          x >= plot.x && x < plot.x + plot.w && y >= plot.y && y < plot.y + plot.h;
        let fits = true;
        for (let y = toft.y; y < toft.y + toft.h && fits; y++)
          for (let x = toft.x; x < toft.x + toft.w && fits; x++) {
            if (inHouse(x, y)) continue;
            const k = cellKey(x, y);
            const frontBand = y >= rect.y - 1;
            const splitsFrontWall =
              style === "wrap" && y === yb && x > xl && x < xr && Math.abs(x - door.x) > 1;
            const ownWork = x === work.x && y === work.y && !centers.has(k);
            if (roads.has(k) && !ownWork && (inPlot(x, y) || (splitsFrontWall && !onWalk(x, y)))) {
              fits = false;
              break;
            }
            if (!open(x, y)) {
              // The lot's own yard was reserved when the house went up.
              const own = underRoof(x, y) ||
                x >= lot.x && x < lot.x + lot.w && y >= lot.y && y < lot.y + lot.h ||
                x >= base.x && x < base.x + base.w && y >= base.y && y < base.y + base.h;
              if (plan.solid.has(k) || (plan.reserved.has(k) && !own)) {
                fits = false;
                break;
              }
            }
            const f = sample(x, y);
            if (!open(x, y) && f.water < 4) {
              fits = false;
              break;
            }
            if ((frontBand || inPlot(x, y)) && (plan.groundLevels?.get(k) ?? Math.round(f.elevation / 14)) !== houseTier) {
              fits = false;
              break;
            }
          }
        if (!fits) continue;
        tofts.set(id, toft);
        eachCell(toft, (x, y) => {
          if (!inHouse(x, y)) plan.reserved.add(cellKey(x, y));
        });
        // Lanes laid later go round the bed.
        eachCell(plot, (x, y) => noRoad.add(cellKey(x, y)));
        plan.slots.get(id)!.furnished = true;
        const crop =
          yards.beds[Math.floor(rand("yard-crop", i) * yards.beds.length)];
        const altBeds = yards.beds.filter((b) => b !== crop);
        const crop2 = altBeds.length
          ? altBeds[Math.floor(rand("yard-crop-2", i) * altBeds.length)]
          : crop;
        // Fenced once every lane is laid, so the fence breaks for each of them.
        toftQueue.push(() => {
          const area = style === "wrap" ? toft : plot;
          const ring = (x: number, y: number) =>
            x === area.x ||
            x === area.x + area.w - 1 ||
            y === area.y ||
            y === area.y + area.h - 1;
          const inside = (x: number, y: number) =>
            x >= area.x &&
            x < area.x + area.w &&
            y >= area.y &&
            y < area.y + area.h;
          let crossed = false;
          let walkGate: Point | undefined;
          eachCell(area, (x, y) => {
            if (ring(x, y) && !inHouse(x, y) && open(x, y)) {
              crossed = true;
              if (
                onWalk(x, y) &&
                (!walkGate ||
                  (y === area.y + area.h - 1 && walkGate.y !== area.y + area.h - 1) ||
                  Math.abs(x - door.x) < Math.abs(walkGate.x - door.x))
              )
                walkGate = { x, y };
            }
          });
          // Gate where the front walk crosses the fence, or a front-run gate if none crosses.
          const gate =
            style === "open"
              ? undefined
              : walkGate ??
                (crossed
                  ? undefined
                  : {
                      x:
                        style === "wrap"
                          ? side < 0
                            ? rect.x + 1
                            : rect.x + rect.w - 2
                          : plot.x + (plot.w >> 1),
                      y: area.y + area.h - 1,
                    });
          const fenced = (x: number, y: number) =>
            style !== "open" &&
            inside(x, y) &&
            ring(x, y) &&
            !inHouse(x, y) &&
            !open(x, y) &&
            !propCells.has(cellKey(x, y)) &&
            !(gate && gate.x === x && gate.y === y);
          const rows = { x: plot.x + 1, y: plot.y + 1, w: plot.w - 2, h: plot.h - 3 };
          const from = gate ?? work;
          const alongX = rows.w >= rows.h;
          const width = alongX ? rows.w : rows.h, depth = alongX ? rows.h : rows.w;
          const cross = Math.max(1,Math.min(width-2,(alongX ? from.x-rows.x : from.y-rows.y)));
          const planted = (x: number, y: number) =>
            x >= rows.x && x < rows.x+rows.w && y >= rows.y && y < rows.y+rows.h &&
            !(depth >= 4 && (depth < 6 ? (alongX ? y-rows.y : x-rows.x) === (depth>>1) :
              (alongX ? y-rows.y : x-rows.x)%3 === 2)) &&
            !(width >= 6 && (alongX ? x-rows.x : y-rows.y) === cross) &&
            !open(x, y) &&
            !underRoof(x, y) &&
            !propCells.has(cellKey(x, y));
          // Allow this house's own side/front flank clearance to hold its yard and
          // side fences so fences tie flush into the house walls instead of clipping.
          const ownFlank = (x: number, y: number) =>
            y >= rect.y &&
            y <= rect.y + rect.h + 1 &&
            x >= rect.x - el - 1 &&
            x <= rect.x + rect.w + er;
          const yardSkip = (x: number, y: number) =>
            inHouse(x, y) || (y < rect.y && underRoof(x, y));
          const bedItem = items.find(p => p.where === "bed");
          const bed: Point[] = [];
          const bnd = yardBoundary(i);
          encloseYard(
            style === "open" ? rows : area,
            yardSkip,
            fenced,
            (x, y) => {
              if (!planted(x, y)) return undefined;
              if (bedItem) bed.push({ x, y });
              const second =
                rows.w >= 6
                  ? x > rows.x + (rows.w >> 1)
                  : rows.h >= 4 && y > rows.y + (rows.h >> 1);
              return second ? crop2 : crop;
            },
            100200 + i * 2,
            "x",
            bnd,
            owner,
            false,
            ownFlank,
          );
          const gateSprite =
            bnd === "picket"
              ? "gate-picket-open"
              : bnd === "bamboo"
                ? "gate-bamboo-open"
                : bnd === "wattle"
                  ? "gate-wattle-open"
                  : bnd === "fence" || bnd === "paling"
                    ? "gate-open"
                    : undefined;
          if (gate && gateSprite) {
            const k = cellKey(gate.x, gate.y);
            if (!plan.solid.has(k) && (!roads.has(k) || !!walkGate))
              plan.objects.push({
                id: `${id}-yard-gate`,
                name: "Garden gate",
                kind: "gate",
                pos: pos(gate),
                sprite: gateSprite,
                inventory: {},
                open: true,
              });
          }
          const isPavedWalk = (m?: WalkSurface): m is StreetMaterial =>
            !!m && ["asphalt", "concrete", "baldosa", "calcada", "ashlar", "terracotta", "basalt", "cobble", "slab", "brick", "sett", "plank", "macadam"].includes(m);
          const walkMat = yards.walk?.length
            ? softCroft(yards) ? "beaten" : yards.walk[Math.floor(rand("yard-walk", i) * yards.walk.length)]
            : undefined;
          const layWalkCell = (x: number, y: number, mat: WalkSurface, rank: number) => {
            const k = cellKey(x, y);
            if (inHouse(x, y) || plan.solid.has(k) || onStep(x, y) || sample(x, y).water < 4) return;
            if (mat === "stepping") {
              if (setSurface(k, "paving", rank)) {
                plan.pavement!.set(k, "stepping");
                plan.streetSurfaces!.set(k, "slab");
                if (yards.ground) (plan.earth ??= new Map()).set(k, yards.ground);
              }
            } else if (isPavedWalk(mat)) {
              if (setSurface(k, "paving", rank)) {
                plan.pavement!.set(k, "apron");
                plan.streetSurfaces!.set(k, mat);
              }
            } else if (setSurface(k, "dirt", rank)) {
              plan.pavement!.set(k, "yard");
              (plan.earth ??= new Map()).set(k, mat as EarthFinish);
            }
          };
          const organicEarth = soft && !urban && (yards.ground === "beaten" || yards.ground === "swept") && style !== "wrap";
          if (yards.ground && !organicEarth)
            eachCell(toft, (x, y) => {
              // Kept ground is what the household's feet and broom reach.
              const dx = Math.max(base.x - x, 0, x - base.x - base.w + 1),
                dy = Math.max(base.y - y, 0, y - base.y - base.h + 1);
              const k = cellKey(x, y);
              if (dx * dx + dy * dy > 12 || inHouse(x, y) || inPlot(x, y) || onStep(x, y) || !setSurface(k, "dirt", 3) && plan.surface.get(k) !== "dirt") return;
              plan.pavement!.set(k, "yard");
              (plan.earth ??= new Map()).set(k, yards.ground!);
            });
          // Threshold apron right under the visual front door (always on the south face),
          // and foundation flower/herb/shrub borders hugging the wall under the windows.
          const frontDoorX = southDoor ? door.x : rect.x + (rect.w >> 1);
          const apronDepth = !apron ? (yards.apron ?? 0) : 0;
          if (apronDepth && walkMat !== "stepping") {
            const apronMat: WalkSurface = walkMat ?? yards.ground ?? "beaten";
            if (!organicEarth || isPavedWalk(apronMat)) {
              const ax0 = yards.border ? Math.max(rect.x, frontDoorX - 1) : rect.x;
              const ax1 = yards.border ? Math.min(rect.x + rect.w - 1, frontDoorX + 1) : rect.x + rect.w - 1;
              for (let dy = 0; dy < apronDepth; dy++)
                for (let x = ax0; x <= ax1; x++) {
                  const y = rect.y + rect.h + dy;
                  if (inPlot(x, y) || fenced(x, y)) continue;
                  layWalkCell(x, y, apronMat, 4);
                }
            }
          }
          // Follow the actual door path to the street; rank 5 beats the door spur (4) without overwriting a main street (7+).
          if (walkMat && southDoor && (!organicEarth || isPavedWalk(walkMat) || walkMat === "stepping")) {
            for (const p of walkPts)
              if (!inHouse(p.x, p.y) && !fenced(p.x, p.y))
                layWalkCell(p.x, p.y, walkMat, 5);
          } else if (style === "wrap" && southDoor)
            eachCell(toft, (x, y) => {
              if (onWalk(x, y) && !inHouse(x, y))
                setSurface(cellKey(x, y), "dirt", 4);
            });
          // Low ornamental or herb borders hugging the front wall under the windows,
          // keeping at least one clear row between the bed and any front wrap wall.
          if (yards.border && style !== "open") {
            const by = rect.y + rect.h + apron;
            if (!(style === "wrap" && by >= area.y + area.h - 2)) {
              for (let x = rect.x; x < rect.x + rect.w; x++) {
                if (Math.abs(x - frontDoorX) <= 1) continue;
                const k = cellKey(x, by);
                if (
                  inPlot(x, by) ||
                  fenced(x, by) ||
                  fenced(x, by + 1) ||
                  onWalk(x, by) ||
                  plan.solid.has(k) ||
                  roads.has(k) ||
                  (propCells.has(k) && !buildingClearance.has(k)) ||
                  onStep(x, by) ||
                  plan.plinths?.has(k) ||
                  plan.surface.get(k) === "paving"
                )
                  continue;
                (plan.borders ??= new Map()).set(k, yards.border);
              }
            }
          }
          // What stands in the bed and the open yard.
          if (bedItem) {
            const cx = rows.x + (rows.w >> 1), cy = rows.y + (rows.h >> 1);
            bed.sort((a, b) => Math.abs(a.x - cx) + Math.abs(a.y - cy) - Math.abs(b.x - cx) - Math.abs(b.y - cy));
            bed.some(at => yardProp(bedItem, at, id, i, 30));
          }
          if (crop && style !== "open" && rand("garden-tool", i) < .45) {
            const tools = ["rake", "spade"].filter(key => localProps.includes(key));
            const tool = tools[Math.floor(rand("garden-tool-kind", i) * tools.length)];
            if (tool) {
              const store = { prop: tool, family: tool, name: propDefs[tool].name, where: "bed" as const, chance: 1 };
              const edges: Point[] = [];
              eachCell(area,(x,y) => {
                if (inside(x,y) && !ring(x,y) && !inHouse(x,y) && !planted(x,y) && !open(x,y) &&
                  !underRoof(x,y) && !plan.traffic.has(cellKey(x,y)) && Math.hypot(x-from.x,y-from.y)>1)
                  edges.push({x,y});
              });
              edges.sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y));
              edges.some(p=>{
                const support=N4.map(([dx,dy])=>({x:p.x+dx,y:p.y+dy})).find(q=>fenceCells.has(cellKey(q.x,q.y)));
                return !!support && yardProp(store,p,id,i,31,undefined,support);
              });
            }
          }
          const free: Point[] = [],
            behind: Point[] = [],
            back: Point[] = [];
          eachCell(toft, (x, y) => {
            if (inHouse(x, y) || ring(x, y) || open(x, y) || inPlot(x, y)) return;
            // Props keep off the strip behind the roof; a henhouse may stand there.
            if (y < top) back.push({ x, y });
            if (propCells.has(cellKey(x, y))) return;
            if (y < top - 1) behind.push({ x, y });
            if (y < top - 1 || y > rect.y + rect.h) free.push({ x, y });
          });
          // Work things gather where the work is done; the coop and the hives
          // go to the far end of the back yard.
          const near = (a: Point, b: Point) => Math.hypot(a.x - work.x, a.y - work.y) - Math.hypot(b.x - work.x, b.y - work.y);
          const yardCells = new Set(free.map(p => cellKey(p.x, p.y)));
          free.sort(near);
          behind.sort((a, b) => a.y - b.y || near(a, b));
          const serviceTargets: Point[] = [];
          let backBuilt = false;
          items
            .filter((p) => p.where === "yard" || p.where === "back" || p.where === "apron")
            .forEach((item, n) => {
              if (item.building && owner && !backBuilt && outbuilding(item.building, back.sort((a, b) => b.y - a.y || a.x - b.x), id, owner, item.name, role)) {
                backBuilt = true;
                serviceTargets.push(plan.places[plan.places.length - 1].entrance);
                return;
              }
              // An animal house that will not fit behind gets a second look with the byres.
              if (item.building) return;
              // A privy goes at the bottom of the back yard or not at all.
              const spots = item.where === "back" && (behind.length || propDefs[item.prop]?.where === "privy") ? behind : free;
              const inYard = (x: number, y: number) => yardCells.has(cellKey(x, y));
              const hit = spots.find((at) => (item.where !== "apron" || at.y >= rect.y + rect.h) && yardProp(item, at, id, i, 40 + n, inYard));
              if (hit && /privy|oven/i.test(item.family)) serviceTargets.push(hit);
            });
          // Organic desire-line footpath from back-yard outbuildings downstream to the house door centerline.
          if (centers.has(cellKey(door.x, door.y)))
          serviceTargets.forEach((target, idx) => {
            const sx = target.x < door.x ? rect.x - 1 : rect.x + rect.w;
            const sy = rect.y + rect.h;
            const canStep = (x: number, y: number) => {
              const k = cellKey(x, y);
              return (
                !inHouse(x, y) &&
                !inPlot(x, y) &&
                !fenced(x, y) &&
                !plan.borders?.has(k) &&
                tier(x, y) === houseTier &&
                sample(x, y).water >= 4 &&
                (!plan.solid.has(k) || (x === target.x && y === target.y))
              );
            };
            // Step from door around the front/side corner to (sx, sy), then to target.
            let cx = door.x, cy = door.y;
            const points: Point[] = [{ x: cx, y: cy }];
            const walkTo = (gx: number, gy: number, skirtHouse: boolean) => {
              for (let step = 0; step < 36 && (cx !== gx || cy !== gy); step++) {
                const dx = gx - cx, dy = gy - cy;
                let nx = cx, ny = cy;
                if (skirtHouse && dy < 0 && cy >= rect.y) ny--;
                else if (Math.abs(dx) > Math.abs(dy)) nx += Math.sign(dx);
                else if (dy !== 0) ny += Math.sign(dy);
                else nx += Math.sign(dx);
                if (!canStep(nx, ny)) {
                  if (nx !== cx && dy !== 0 && canStep(cx, cy + Math.sign(dy))) {
                    nx = cx;
                    ny = cy + Math.sign(dy);
                  } else if (ny !== cy && dx !== 0 && canStep(cx + Math.sign(dx), cy)) {
                    nx = cx + Math.sign(dx);
                    ny = cy;
                  } else return false;
                }
                cx = nx;
                cy = ny;
                points.push({ x: cx, y: cy });
              }
              return Math.abs(cx - gx) + Math.abs(cy - gy) <= 1;
            };
            if (!walkTo(sx, sy, false) || !walkTo(target.x, target.y, true)) return;
            if (points.length >= 2) {
              // End on `door` so wear flows downstream into the road network.
              points.reverse();
              plan.roads.push({
                id: `${id}-svc-${idx}`,
                points,
                width: 0,
                kind: "path",
                cost: points.length,
                baselineYear: pack.setting?.year ?? 0,
                state: "used",
                condition: 1,
              });
            }
          });
          if (yards.tree && rand("yard-tree", i) < yards.tree.chance) {
            const placedTrees: Point[] = [];
            const candidates: Point[] = [
              // Prefer back-yard and far-side corners so trees frame the house without blocking the front facade.
              { x: toft.x + 1, y: top - 1 },
              { x: toft.x + toft.w - 2, y: top - 1 },
              { x: side < 0 ? plot.x + 1 : plot.x + plot.w - 2, y: plot.y + plot.h - 2 },
              { x: side < 0 ? plot.x + 1 : plot.x + plot.w - 2, y: plot.y + 1 },
              ...behind,
              { x: toft.x + 1, y: toft.y + toft.h - 2 },
              { x: toft.x + toft.w - 2, y: toft.y + toft.h - 2 },
              ...free.slice().reverse(),
              // Outer flank corners frame compact yards whose interiors hold outbuildings.
              { x: rect.x - el - 2, y: top },
              { x: rect.x + rect.w + er + 1, y: top },
              { x: toft.x - 1, y: toft.y + toft.h - 2 },
              { x: toft.x + toft.w, y: toft.y + toft.h - 2 },
            ];
            const treeCount = toft.w >= 11 && rand("yard-tree-2", i) < 0.42 ? 2 : 1;
            for (let t = 0; t < treeCount; t++) {
              const sprite = yardTree(i, t);
              const at = candidates.find((p) => {
                const k = cellKey(p.x, p.y);
                if (
                  plan.solid.has(k) ||
                  roads.has(k) ||
                  propCells.has(k) ||
                  plan.borders?.has(k) ||
                  onStep(p.x, p.y) ||
                  inHouse(p.x, p.y) ||
                  planted(p.x, p.y) ||
                  fenced(p.x, p.y) ||
                  onWalk(p.x, p.y) ||
                  sample(p.x, p.y).water < 4 ||
                  tier(p.x, p.y) !== houseTier ||
                  Math.abs(p.x - door.x) + Math.abs(p.y - door.y) <= 2 ||
                  (p.y >= rect.y + rect.h && p.x >= rect.x - 1 && p.x <= rect.x + rect.w) ||
                  placedTrees.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 4)
                )
                  return false;
                return !treePlacementEnvelope(sprite, p).clearance.some(
                  (c) => plan.built?.has(cellKey(c.x, c.y)) || ownArt.has(cellKey(c.x, c.y)),
                );
              });
              if (!at) break;
              const k = cellKey(at.x, at.y);
              plan.solid.add(k);
              propCells.add(k);
              placedTrees.push(at);
              plan.objects.push({
                id: t ? `${id}-yard-tree-${t}` : `${id}-yard-tree`,
                name: "Garden tree",
                kind: "tree",
                pos: pos(at),
                sprite,
                inventory: {},
              });
            }
          }
        });
        return;
      }
      // No room for a yard: the ground at the walls is kept all the same.
      if (yards.ground || apron || yards.walk || yards.apron || yards.border)
        toftQueue.push(() => {
          const front: Point[] = [];
          const frontDoorX = southDoor ? door.x : rect.x + (rect.w >> 1);
          const walkMat = yards.walk?.length
            ? softCroft(yards) ? "beaten" : yards.walk[Math.floor(rand("yard-walk", i) * yards.walk.length)]
            : undefined;
          const pavedWalk =
            !!walkMat &&
            ["asphalt", "concrete", "baldosa", "calcada", "ashlar", "terracotta", "basalt", "cobble", "slab", "brick", "sett", "plank", "macadam"].includes(walkMat);
          const organicEarth = soft && !urban && (yards.ground === "beaten" || yards.ground === "swept");
          eachCell({ x: base.x - 2, y: base.y - 1, w: base.w + 4, h: base.h + 3 }, (x, y) => {
            const k = cellKey(x, y),
              atFront = !apron && y >= rect.y + rect.h && y < rect.y + rect.h + (yards.apron ?? 0) && x >= rect.x && x < rect.x + rect.w && (!yards.border || Math.abs(x - frontDoorX) <= 1),
              mine = (x >= base.x && x < base.x + base.w && y >= base.y && y < base.y + base.h) || (atFront && !roads.has(k));
            if (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h || plan.solid.has(k) ||
              plan.reserved.has(k) && !mine || onStep(x, y) || sample(x, y).water < 4) return;
            if (atFront && walkMat === "stepping") {
              if (x === frontDoorX && setSurface(k, "paving", 4)) {
                plan.pavement!.set(k, "stepping");
                plan.streetSurfaces!.set(k, "slab");
                if (yards.ground) (plan.earth ??= new Map()).set(k, yards.ground);
              }
            } else if (atFront && walkMat && pavedWalk) {
              if (setSurface(k, "paving", 4)) {
                plan.pavement!.set(k, "apron");
                plan.streetSurfaces!.set(k, walkMat as StreetMaterial);
              }
            } else if (yards.ground || atFront) {
              if (!organicEarth) {
                if (!setSurface(k, "dirt", 3) && plan.surface.get(k) !== "dirt") return;
                plan.pavement!.set(k, "yard");
                const earth = yards.ground ?? (walkMat && !pavedWalk && walkMat !== "stepping" ? (walkMat as EarthFinish) : undefined);
                if (earth) (plan.earth ??= new Map()).set(k, earth);
              }
            } else return;
            if (y >= rect.y + rect.h && !atWork(x, y) && Math.abs(x - door.x) > 1)
              front.push({ x, y });
          });
          if (walkMat && southDoor && (!organicEarth || pavedWalk || walkMat === "stepping")) {
            for (const p of walkPts) {
              const k = cellKey(p.x, p.y);
              if (
                !(p.x >= rect.x && p.x < rect.x + rect.w && p.y >= rect.y && p.y < rect.y + rect.h) &&
                !plan.solid.has(k) &&
                !onStep(p.x, p.y) &&
                sample(p.x, p.y).water >= 4
              ) {
                if (walkMat === "stepping") {
                  if (setSurface(k, "paving", 5)) {
                    plan.pavement!.set(k, "stepping");
                    plan.streetSurfaces!.set(k, "slab");
                    if (yards.ground) (plan.earth ??= new Map()).set(k, yards.ground);
                  }
                } else if (pavedWalk) {
                  if (setSurface(k, "paving", 5)) {
                    plan.pavement!.set(k, "apron");
                    plan.streetSurfaces!.set(k, walkMat as StreetMaterial);
                  }
                } else if (setSurface(k, "dirt", 5)) {
                  plan.pavement!.set(k, "yard");
                  (plan.earth ??= new Map()).set(k, walkMat as EarthFinish);
                }
              }
            }
          }
          if (yards.border) {
            const by = rect.y + rect.h + apron;
            for (let x = rect.x; x < rect.x + rect.w; x++) {
              if (Math.abs(x - frontDoorX) <= 1) continue;
              const k = cellKey(x, by);
              if (
                plan.solid.has(k) ||
                roads.has(k) ||
                (propCells.has(k) && !buildingClearance.has(k)) ||
                onStep(x, by) ||
                plan.plinths?.has(k) ||
                plan.surface.get(k) === "paving"
              )
                continue;
              (plan.borders ??= new Map()).set(k, yards.border);
            }
          }
          items.filter((p) => p.where === "apron").forEach((item, n) =>
            front.some((at) => yardProp(item, at, id, i, 40 + n)));
          if (yards.tree && rand("yard-tree", i) < yards.tree.chance * 0.85) {
            const sprite = yardTree(i);
            const flanks: Point[] = [
              { x: rect.x - el - 2, y: top },
              { x: rect.x + rect.w + er + 1, y: top },
              { x: rect.x - 1, y: top - 2 },
              { x: rect.x + rect.w, y: top - 2 },
            ];
            const at = flanks.find((p) => {
              const k = cellKey(p.x, p.y);
              return (
                !plan.solid.has(k) &&
                !roads.has(k) &&
                !propCells.has(k) &&
                !plan.borders?.has(k) &&
                !onStep(p.x, p.y) &&
                sample(p.x, p.y).water >= 4 &&
                tier(p.x, p.y) === houseTier &&
                Math.abs(p.x - door.x) + Math.abs(p.y - door.y) > 2 &&
                !treePlacementEnvelope(sprite, p).clearance.some(
                  (c) => plan.built?.has(cellKey(c.x, c.y)) || ownArt.has(cellKey(c.x, c.y)),
                )
              );
            });
            if (at) {
              const k = cellKey(at.x, at.y);
              plan.solid.add(k);
              propCells.add(k);
              plan.objects.push({
                id: `${id}-yard-tree`,
                name: "Garden tree",
                kind: "tree",
                pos: pos(at),
                sprite,
                inventory: {},
              });
            }
          }
        });
    });
  };
  /** A town plot's back garden. Fenced on its low side and, where it shows,
   * its rear; the next plot's fence closes the other side. The bed and the
   * tree stand at the far end, clear of the roof that overhangs the near one. */
  const layGarden = (
    g: Rect & { last: boolean },
    house: Rect,
    id: string,
    i: number,
    owner?: string,
    use?: import("../../content/settlements/zoning").LandUse,
  ) => {
    eachCell(g, (x, y) => {
      plan.reserved.add(cellKey(x, y));
      gardenCells.add(cellKey(x, y));
    });
    const crop =
      yards.beds[Math.floor(rand("yard-crop", i) * yards.beds.length)];
    const altBeds = yards.beds.filter((b) => b !== crop);
    const crop2 = altBeds.length
      ? altBeds[Math.floor(rand("yard-crop-2", i) * altBeds.length)]
      : crop;
    toftQueue.push(() => {
      const south = house.y + house.h === g.y,
        north = g.y + g.h === house.y,
        east = house.x + house.w === g.x;
      const rows = south || north;
      // Distance from the house, in cells: 0 is hard against its wall.
      const away = (x: number, y: number) =>
        south
          ? y - g.y
          : north
            ? g.y + g.h - 1 - y
            : east
              ? x - g.x
              : g.x + g.w - 1 - x;
      const depth = rows ? g.h : g.w;
      // Only a garden in front of the drawn house shows its rear fence; one
      // behind leaves it to the plot it backs onto.
      const rear = south || east;
      const gap = rows
        ? g.x + 1 + Math.floor(rand("garden-gap", i) * Math.max(1, g.w - 2))
        : g.y + 1 + Math.floor(rand("garden-gap", i) * Math.max(1, g.h - 2));
      const taken = (x: number, y: number) => {
        const k = cellKey(x, y);
        return roads.has(k) || !!plan.built?.has(k);
      };
      // A side the next garden does not close is this one's to fence.
      const unshared = (x: number, y: number) => !gardenCells.has(cellKey(x, y));
      const fenced = (x: number, y: number) => {
        if (x < g.x || y < g.y || x >= g.x + g.w || y >= g.y + g.h)
          return false;
        if (taken(x, y)) return false;
        const low = rows ? x === g.x : y === g.y,
          high =
            (rows ? x === g.x + g.w - 1 : y === g.y + g.h - 1) &&
            (g.last || unshared(rows ? x + 1 : x, rows ? y : y + 1)),
          back =
            away(x, y) === depth - 1 &&
            (rows ? x : y) !== gap &&
            (rear ||
              unshared(
                x + (east ? 1 : !rows ? -1 : 0),
                y + (south ? 1 : north ? -1 : 0),
              ));
        return low || high || back;
      };
      const modernUrban = urban && industrialAge && (pack.setting?.year ?? 0) >= 1910;
      const bedChance = !modernUrban
        ? 0.7
        : use === "downtown" || use === "commercial" || use === "tenement" || use === "estate"
          ? 0
          : 0.12;
      const bed = rand("garden-bed", i) < bedChance;
      const from = Math.max(1, depth - 4);
      encloseYard(
        g,
        (x, y) => taken(x, y) || plan.solid.has(cellKey(x, y)),
        fenced,
        (x, y) => {
          const along = rows ? x - g.x : y - g.y,
            span = rows ? g.w : g.h,
            mid = Math.min(span - 1, 8) >> 1;
          return bed &&
            away(x, y) >= from &&
            away(x, y) < depth - (rear ? 1 : 0) &&
            along >= 1 &&
            along < Math.min(span - 1, 8) &&
            // A path down the middle of a wide bed.
            !(span >= 8 && along === mid)
            ? span >= 8 && along > mid
              ? crop2
              : crop
            : undefined;
        },
        100400 + i * 2,
        rows ? "x" : "y",
        yardBoundary(i),
        owner,
      );
      if (yards.tree && rand("garden-tree", i) < yards.tree.chance) {
        const sprite = yardTree(i);
        const corners: Point[] = rows
          ? [
              { x: g.x + g.w - 2, y: south ? g.y + depth - 2 : g.y + 1 },
              { x: g.x + 1, y: south ? g.y + depth - 2 : g.y + 1 },
            ]
          : [
              { x: east ? g.x + depth - 2 : g.x + 1, y: g.y + g.h - 2 },
              { x: east ? g.x + depth - 2 : g.x + 1, y: g.y + 1 },
            ];
        const at = corners.find((p) => {
          const k = cellKey(p.x, p.y);
          return (
            !plan.solid.has(k) &&
            !roads.has(k) &&
            !onStep(p.x, p.y) &&
            dry({ ...p, w: 1, h: 1 }, false) &&
            !treePlacementEnvelope(sprite, p).clearance.some((c) => plan.built?.has(cellKey(c.x, c.y)))
          );
        });
        if (at) {
          plan.solid.add(cellKey(at.x, at.y));
          plan.objects.push({
            id: `${id}-garden-tree`,
            name: "Garden tree",
            kind: "tree",
            pos: pos(at),
            sprite,
            inventory: {},
          });
        }
      }
    });
  };
  /** Household garden cells, merged with the pens after the farmland. */
  const toftFields: [string, FieldCell][] = [];
  const fenceCells = new Set<string>();
  const toftQueue: (() => void)[] = [];
  const gardenCells = new Set<string>();
  // What each town house's lot was laid out as: its quarter, and whether it stands in a terrace.
  const lotRanks = new Map<string, { quarter?: Quarter; tight?: boolean; use?: string }>();
  const yardPlans: (() => void)[] = [];
  if (placed) {
    for (const place of plan.places) reserveBuilding(place.sprite, place, place.entrance);
    for (const object of plan.objects)
      if (object.kind === "tree") claimEnvelope(plan.placement, treePlacementEnvelope(object.sprite, object.pos));
  }
  // A built worksite asks for one of its trades, as a pasture asks for a
  // herder: drawn freely, a caravanserai's keeper was too rare to turn up.
  const unstaffed = plan.places.slice(0, worksites).flatMap((p) =>
    p.workRoles?.find((r) => characterContext?.livelihoods.some((l) => l.id === r)) ?? []);
  const portYards=plan.terminal ? [plan.terminal.yard] : plan.harbor?.yard ?? plan.plots.filter(p=>p.id.endsWith("-waterfront-loading-bay"));
  const settlementKind =
    profile.pattern === "farmstead"
      ? "farm"
      : profile.pattern === "band" || profile.pattern === "encampment"
        ? "camp"
        : pack.setting?.settlement;
  for (let j = 0; j < frontage.length && plan.places.length - worksites < limit; j++) {
    const lot = frontage[j];
    const { point: frontagePoint, nx, ny } = lot,
      i = plan.places.length - worksites;
    const lotReach = Math.min(
      1,
      Math.hypot(frontagePoint.x - c.x, frontagePoint.y - c.y) /
        Math.max(1, profile.radius),
    );
    const ruralLot =
      settlementKind === "farm" ||
      (!urban &&
        !lot.quarter &&
        ((profile.fields !== "none" && canFarm && i % 3 === 0) ||
          (profile.livestock && canHerd && i % 3 === 1) ||
          lotReach > 0.65));
    const lotWealth =
      lot.quarter === "elite"
        ? 78 + rand("building-means", j) * 22
        : lot.quarter === "market"
          ? 48 + rand("building-means", j) * 32
          : lot.quarter === "craft"
            ? 35 + rand("building-means", j) * 32
            : lot.quarter === "edge"
              ? 10 + rand("building-means", j) * 30
              : ruralLot
                ? 14 + rand("building-means", j) * 40
                : !urban && lotReach < 0.35
                  ? 42 + rand("building-means", j) * 44
                  : 20 + rand("building-means", j) * 48;
    const base = chooseBuildingFrame(
      pack.buildings,
      {
        settlement: settlementKind,
        density: urban
          ? Math.max(0.25, 1 - j / Math.max(1, frontage.length))
          : Math.max(0.15, 0.45 - lotReach * 0.3),
        wealth: lotWealth,
        quarter: lot.quarter ?? (!urban && lotReach > 0.72 ? "edge" : undefined),
        rural: ruralLot,
        year: pack.setting?.year,
      },
      rand("building-scale", j),
      rand("building", j),
    );
    const facing =
      nx > 0 ? "west" : nx < 0 ? "east" : ny > 0 ? "north" : "south";
    // A venue's own building comes from the plaza placement in urban.ts,
    // which fits the ground to the model. Swapping a landmark onto a lot
    // sized for a house here put its body across the path to its own door,
    // so a lot-assigned venue is the house with a mark at the door.
    const preferred =
        lot.frame ??
        (buildingModels[`${base}-${facing}`] ? `${base}-${facing}` : base);
    // Old assets are only used south-facing until their oriented recipes are available.
    if (preferred === base && facing !== "south") continue;
    const alternatives = placed && organic && !urban && !camp && !lot.rect && buildingModel(preferred).opening !== "roof-hatch";
    const toft = organic && !urban && !lot.rect && ((pack.setting?.year ?? 0) < 1950 || ruralLot), yardLot = placed && toft;
    // One building line to a street, with the odd house set a step back.
    const setback = (lot.deep ?? 0) + (alternatives
      ? 3 + Math.floor(rand("lane-setback", lot.road ?? "local") * 2) + (rand("setback", j) < 0.3 ? 1 : 0)
      : organic
      ? placed
        ? 2 + Math.floor(rand("lane-setback", lot.road ?? "local") * 3) + (rand("setback", j) < 0.3 ? 1 : 0)
        : 2 + Math.floor(rand("setback", j) * 5)
      : profile.paved
        ? 3
        : 4);
    const fit = (frame: string, back = setback, shift = 0) => {
      const model = buildingModel(frame), [w, h] = model.footprint;
      const point = { x: frontagePoint.x + ny * shift, y: frontagePoint.y - nx * shift };
      const door = lot.rect ? point : { x: point.x + nx * back, y: point.y + ny * back };
      const rect = lot.rect ?? { x: door.x - model.entrance[0], y: door.y - model.entrance[1], w, h };
      const cells = buildingArtCells(frame, rect), art = new Set(cells.map((p) => cellKey(p.x, p.y)));
      // A village house holds its yard from the start, two steps past its
      // roof and eaves, so the next house leaves room for it.
      const left = Math.min(rect.x, ...cells.map((p) => p.x)), right = Math.max(rect.x + w - 1, ...cells.map((p) => p.x)),
        top = Math.min(rect.y, ...cells.map((p) => p.y)), m = 1;
      const yard = lot.yard ?? (yardLot
        ? { x: left - m, y: top - m, w: right - left + 1 + m * 2, h: rect.y + h + 1 - (top - m) }
        : { x: rect.x - 1 + (nx < 0 ? -4 : 0), y: rect.y - 1 + (ny < 0 ? -4 : 0),
          w: w + 2 + (nx ? 4 : 0), h: h + 2 + (ny ? 4 : 0) });
      // Behind the house, or beside it where the roof as drawn would hide
      // the work, which keeps the ground behind free for a garden.
      let workPoint = lot.workPoint ?? (yardLot && ny < 0
        ? { x: rand("work-side", j) < 0.5 ? left - 2 : right + 2, y: rect.y + h - 1 }
        : { x: rect.x + (nx > 0 ? w + 2 : nx < 0 ? -2 : Math.floor(w / 2)), y: rect.y + (ny > 0 ? h + 2 : Math.floor(h / 2)) });
      while (!lot.workPoint && (nx || ny) && art.has(cellKey(workPoint.x, workPoint.y)))
        workPoint = { x: workPoint.x + nx, y: workPoint.y + ny };
      const coversPort=portYards.some(row=>row.y+row.h>top && row.y<rect.y+h &&
        left<row.x+row.w && right>=row.x);
      return { frame, model, point, door, rect, yard, workPoint, coversPort };
    };
    const fits = (f: ReturnType<typeof fit>) => {
      // A country house wants level ground behind its roof and before its
      // door: both overhang the footprint, and a bank there cuts them.
      const level = urban || lot.rect ? f.rect : { ...f.rect, y: f.rect.y - 1, h: f.rect.h + 2 };
      if (f.coversPort || !dry(f.yard, !lot.rect, level)) return false;
      if (!placed || lot.rect) return true;
      const envelope = buildingPlacementEnvelope(f.frame, f.rect, [f.door, f.workPoint]);
      if (envelope.occupied.some(p => plan.placement.clearance.has(cellKey(p.x, p.y))) ||
        envelopeConflicts(plan.placement, envelope, true)) return false;
      if (!alternatives) return true;
      for (const p of envelope.occupied) plan.solid.add(cellKey(p.x, p.y));
      try {
        return !!connect(f.door, f.point, `door${i}`, 0, undefined, true) &&
          !!connect(f.workPoint, f.door, `yard-access${i}`, 0, undefined, true);
      } finally {
        for (const p of envelope.occupied) plan.solid.delete(cellKey(p.x, p.y));
      }
    };
    let chosen = fit(preferred);
    let accepted = fits(chosen);
    if (!accepted && alternatives) {
      const [pw, ph] = chosen.model.footprint;
      const smaller = pack.buildings.map(frame => facing === "south" ? frame : `${frame}-${facing}`)
        .filter(frame => {
          const m = buildingModels[frame];
          return m && m.footprint[0] * m.footprint[1] < pw * ph && m.footprint[ny ? 0 : 1] <= (ny ? pw : ph);
        }).sort((a, b) => {
          const am = buildingModel(a), bm = buildingModel(b);
          return Number(bm.wall === chosen.model.wall) - Number(am.wall === chosen.model.wall) ||
            bm.footprint[0] * bm.footprint[1] - am.footprint[0] * am.footprint[1] || a.localeCompare(b);
        })[0];
      const candidates = [preferred, ...(smaller ? [smaller] : [])].flatMap((frame, n) =>
        [[setback, 0, n * 2], [setback + 1, 0, n * 2 + 1], [setback, -2, n * 2 + 1.5], [setback, 2, n * 2 + 1.5]]
          .map(([back, shift, score]) => ({ ...fit(frame, back, shift), score })))
        .sort((a, b) => a.score - b.score);
      const fallback = candidates.find(fits);
      if (fallback) { chosen = fallback; accepted = true; }
    }
    if (!accepted) {
      plan.diagnostics.rejectedBuildings++;
      continue;
    }
    const { frame, model, point, door, rect, yard, workPoint } = chosen, [w, h] = model.footprint;
    if (urban && lot.rect) {
      const level = Math.round(sample(lot.workPoint?.x ?? door.x, lot.workPoint?.y ?? door.y).elevation / 14);
      gradeGround(rect, level);
      gradeGround({ x: door.x, y: door.y, w: 1, h: 1 }, level);
    }
    if (lot.religious) {
      const { school, secondary } = lot.religious;
      const id = secondary ? `${site.id}-religious-${school?.id ?? lot.religious.id}` : `${site.id}-religious`;
      eachCell(rect, (x, y) => {
        plan.solid.add(cellKey(x, y));
        plan.built!.add(cellKey(x, y));
      });
      reserveBuilding(frame, rect, door);
      paint(rect, "dirt");
      if (yards.mound?.sacred) raise(rect);
      // An apron rings the sanctuary, so its precinct reads on the ground and
      // a way round it always exists.
      const apronMaterial = stone;
      eachCell(
        { x: rect.x - 1, y: rect.y - 1, w: rect.w + 2, h: rect.h + 2 },
        (x, y) => {
          const k = cellKey(x, y);
          if (plan.solid.has(k) || !dry({ x, y, w: 1, h: 1 }, false)) return;
          plan.reserved.add(k);
          roads.add(k);
          if (
            !setSurface(k, profile.paved ? "paving" : "dirt", 5)
          )
            return;
          plan.pavement!.set(k, "court");
          if (profile.paved && apronMaterial) plan.streetSurfaces!.set(k, apronMaterial);
        },
      );
      plan.places.push({
        id,
        worshipSchool: school?.id,
        name: school?.label ?? lot.religious.label ?? lot.religious.labels[lot.religious.scale],
        owner: `${site.id}-community`,
        description: lot.religious.about,
        ...rect,
        sprite: frame,
        entrance: door,
        access: "public",
        claim: `religious-${lot.religious.id}`,
        entranceLabel: "Enter",
      });
      if (lot.religious.warded)
        (plan.wards ??= []).push({
          id: `${id}-ward`,
          label: lot.religious.labels[lot.religious.scale],
          rect: { ...rect },
          gate: { ...door },
          placeId: id,
        });
      plan.objects.push({
        id: `${id}-exit`,
        name: secondary ? "Return to the street" : "Return to the square",
        kind: "exit",
        pos: { x: 6, y: 9, space: id },
        sprite: "door-open",
        inventory: {},
      });
      plan.plots.push({
        ...rect,
        id: `${id}-plot`,
        kind: "public",
        access: door,
      });
      continue;
    }
    if (lot.piece) {
      const baseId = lot.piece.claim ? `${site.id}-${lot.piece.claim}` : `${site.id}-piece-${i}`;
      const id = plan.places.some((p) => p.id === baseId) ? `${baseId}-${i}` : baseId;
      eachCell(rect, (x, y) => {
        plan.solid.add(cellKey(x, y));
        plan.built!.add(cellKey(x, y));
      });
      reserveBuilding(frame, rect, door);
      plan.places.push({
        id,
        name: lot.piece.name,
        owner: `${site.id}-community`,
        description: lot.piece.about,
        ...rect,
        sprite: frame,
        entrance: door,
        access: "public",
        claim: lot.piece.claim ?? "landscape",
        ...(lot.piece.venueRoom && { venueRoom: lot.piece.venueRoom }),
        entranceLabel: "Enter",
      });
      plan.objects.push({
        id: `${id}-exit`,
        name: "Return outside",
        kind: "exit",
        pos: { x: 6, y: 9, space: id },
        sprite: "door-open",
        inventory: {},
      });
      continue;
    }
    if (lot.civic) {
      if(plan.places.some(p=>p.claim==="civic-"+lot.civic!.id))continue;
      const id = `${site.id}-civic`;
      eachCell(rect, (x, y) => {
        plan.solid.add(cellKey(x, y));
        plan.built!.add(cellKey(x, y));
      });
      reserveBuilding(frame, rect, door);
      paint(rect, "dirt");
      raise(rect);
      plan.places.push({
        id,
        name: lot.civic.label,
        ...(motorAge ? { condition: 0.98 } : {}),
        owner: `${site.id}-community`,
        description: lot.civic.about,
        ...rect,
        sprite: frame,
        entrance: door,
        access: "public",
        claim: `civic-${lot.civic.id}`,
        ...(lot.venueRoom && { venueRoom: lot.venueRoom }),
        entranceLabel: "Enter",
      });
      plan.objects.push({
        id: `${id}-exit`,
        name: "Return to the square",
        kind: "exit",
        pos: { x: 6, y: 9, space: id },
        sprite: "door-open",
        inventory: {},
      });
      plan.plots.push({
        ...rect,
        id: `${id}-plot`,
        kind: "public",
        access: door,
      });
      continue;
    }
    const id = `${site.id}-h${i}`,
      owner =
        // The first ordinary house: not a venue, a townhouse or an office, and
        // on the shopping street only for someone with a shop to keep.
        site.home &&
        !lot.venue &&
        lot.quarter !== "elite" &&
        lot.use !== "downtown" && lot.use !== "industrial" &&
        (!playerShop || !isServiceFrame(frame)) &&
        (!!playerShop || (lot.quarter !== "market" && lot.use !== "commercial" && !shopArt(frame))) &&
        !owners.includes("player") &&
        (!pack.setting?.environment ||
          pack.setting.environment.start === "resident")
          ? "player"
          : profile.pattern === "farmstead" && i % 3 !== 0 && owners.length > 0
            ? owners.at(-1)!
            : `${id}-person`;
    // Some lots have been given up: one in twenty at the crossroads, one in
    // ten at the edge, where a failed holding is not taken up again.
    const edge = Math.min(
      1,
      Math.hypot(rect.x - c.x, rect.y - c.y) / (profile.radius || 1),
    );
    if (
      !camp &&
      owner !== "player" &&
      owner !== owners.at(-1) &&
      !lot.venue &&
      !(motorAge && (edge < 0.4 || lot.use === "industrial")) &&
      // A curtain wall is too young to have been abandoned decades ago.
      (model as { obliqueModern?: string }).obliqueModern !== "tower" &&
      !towerStyleFor(frame) &&
      (modernBuildingSince(frame) ?? -Infinity) < (pack.setting?.year ?? 0) - 85 &&
      rand("ruin", i) < 0.05 + 0.05 * edge
    ) {
      const year = pack.setting?.year ?? 0;
      const abandoned = year - 25 - Math.round(rand("abandoned", i) * 60);
      const climate = pack.setting?.climate;
      const place: Place = {
        id,
        name: "Remains of a house",
        description:
          "Its roof is gone and its walls are going; nobody has taken the lot up.",
        x: rect.x,
        y: rect.y,
        w,
        h,
        sprite: frame,
        entrance: door,
        access: "public",
        owner: `${site.id}-community`,
        claim: "landscape",
        entranceLabel: "",
        structure: ageStructure(
          seed,
          id,
          fabricOf(model.wall),
          Math.max(modernBuildingSince(frame) ?? -Infinity, abandoned - 20 - Math.round(rand("built", i) * 80)),
          abandoned,
          year,
          climate === "arid"
            ? 0.18
            : climate === "tropical" || climate === "monsoon"
              ? 0.95
              : 0.68,
        ),
      };
      place.condition = conditionOf(place.structure);
      plan.places.push(place);
      reserveBuilding(frame, rect, door);
      eachCell(rect, (x, y) => {
        plan.built!.add(cellKey(x, y));
        if (structureBlocks(place, x, y)) plan.solid.add(cellKey(x, y));
      });
      eachCell(yard, (x, y) => plan.reserved.add(cellKey(x, y)));
      continue;
    }
    if (placed) eachCell(rect, (x, y) => plan.solid.add(cellKey(x, y)));
    // A garden path runs straight out from the door to the street it faces;
    // the search only takes over where something stands in the way.
    const straight = (() => {
      const goal = sharedRoads ? centers : roads, points = [door];
      for (let s = 1; s <= 10; s++) {
        const p = { x: door.x - nx * s, y: door.y - ny * s }, k = cellKey(p.x, p.y);
        if (blockedForRoads.has(k) || sample(p.x, p.y).water < 0) return undefined;
        points.push(p);
        if (goal.has(k)) return { id: `${site.id}-door${i}`, points, width: 0, kind: "path" as const, cost: s };
      }
    })();
    // A camp has no street to front: its tracks are worn by feet between the
    // fires, the water and the bush, which the ground's desire lines draw.
    const trackless = profile.pattern === "band" || profile.pattern === "encampment";
    if (straight && !trackless) addRoad(straight);
    const doorPath = straight ?? connect(door, point, `door${i}`, 0, undefined, trackless);
    if (!doorPath) {
      if (placed) eachCell(rect, (x, y) => plan.solid.delete(cellKey(x, y)));
      continue;
    }
    const entranceLabel =
      model.opening === "roof-hatch" ? "Climb inside" : "Enter";
    // A settlement that keeps animals asks for someone to keep them. Drawing
    // every household freely from the dozens of trades on offer left a farm
    // with livestock and nobody whose work was livestock, so no pen was built.
    // What the building's own art shows at the door decides who keeps it: a
    // cafe is kept by someone who would, an unnamed shop by one of the
    // shopkeeping trades, and neither is a farmer's private house.
    // A downtown is office blocks: most lots offices, some a bank or a department store.
    const officeRoll = rand("office", i);
    const business = lot.use === "downtown" && (pack.setting?.year ?? 0) >= 1870;
    // Firms also take rooms behind a downtown shopfront, or a street of old fronts has no office in it.
    // A few of a downtown's offices are the paper, the exchange and the wire, each in its years.
    const year = pack.setting?.year ?? 0, officeSlot = officeRoll < 0.25 ? officeRoll - 0.13 : officeRoll - 0.33;
    const kind = !business || officeSlot < 0 || officeSlot >= 0.12 || (officeRoll >= 0.25 && shopArt(frame)) ? -1 : Math.floor(officeSlot / 0.04);
    const house = kind === 0 && year >= 1850 ? "newspaper office" : kind === 1 && year >= 1885 && year < 1975 ? "telephone exchange" : kind === 2 && year >= 1850 && year < 1965 ? "telegraph office" : undefined;
    const art = lot.venue ? undefined : towerStyleFor(frame) ? "offices" : house ? house : business && officeRoll < 0.25 ? "offices" : shopArt(frame) ??
      (business && officeRoll < 0.7
        ? officeRoll < 0.45 ? "offices" : officeRoll < 0.6 ? "bank" : "department store"
        : undefined);
    const has = (id: string) => !!characterContext?.livelihoods.some((l) => l.id === id);
    const keeper = art && owner !== "player" && !(lot.use === "industrial" && industrialAge)
      ? art === "shop"
        ? (() => {
            const open = SHOP_TRADES.filter(has);
            return open[Math.floor(rand("keeper", i) * open.length)] ?? "trader";
          })()
        : (KEEPERS[art]?.find(has) ?? (has("shopkeeper") ? "shopkeeper" : "trader"))
      : undefined;
    const placedScale = buildingScale(frame);
    const placedTier = buildingWealthTier(frame);
    const grandHouse =
      lot.quarter === "elite" ||
      placedScale === "large" ||
      placedTier === 2;
    const humbleHouse =
      lot.quarter === "edge" ||
      (placedScale === "small" && (placedTier ?? 0) === 0);
    const ruralAllowed =
      !grandHouse &&
      lot.quarter !== "market" &&
      lot.quarter !== "craft" &&
      (!urban || lot.quarter === "edge" || lotReach > 0.55);
    const takeUnstaffed = () => {
      if (grandHouse) return undefined;
      const deferLabour = (placedTier ?? 0) >= 1 && frontage.length - j > unstaffed.length + 2;
      const idx = unstaffed.findIndex((roleId) => {
        const rank = characterContext?.livelihoods.find((l) => l.id === roleId)?.rank;
        return !(deferLabour && (rank === "labouring" || rank === "destitute"));
      });
      return idx >= 0 ? unstaffed.splice(idx, 1)[0] : undefined;
    };
    const wanted =
      owner === "player"
        ? pack.role
        : lot.use === "industrial" && industrialAge
          ? "factory-hand"
        : keeper
          ? keeper
        : lot.quarter === "market"
          ? "trader"
          : lot.quarter === "craft"
            ? pickWeighted(() => rand("craft", i), workAt(characterContext!, "workshop", characterSex(seed, owner)), (l) => l.weight ?? 1)?.id ?? "craftsperson"
            : ruralAllowed &&
                ((profile.livestock && canHerd && i % 3 === 1) ||
                  (stockyard && i % 9 === 4))
              ? (workAt(
                  characterContext!,
                  "pasture",
                  characterSex(seed, owner),
                )[0]?.id ?? "herder")
              : ruralAllowed &&
                  profile.fields !== "none" &&
                  canFarm &&
                  (i % 3 === 0 || (settlementKind === "farm" && i % 3 !== 1))
                ? (workAt(
                    characterContext!,
                    "field",
                    characterSex(seed, owner),
                  )[0]?.id ?? "farmer")
                : settlementKind === "camp" && characterContext
                  ? pickWeighted(() => rand("band", i), workAt(characterContext, "wild", characterSex(seed, owner)),
                      (l) => (l.weight ?? 1) * sexOdds(l, characterSex(seed, owner)))?.id
                : takeUnstaffed();
    const preferredRanks: readonly Rank[] | undefined =
      owner === "player" || settlementKind === "camp"
        ? undefined
        : grandHouse
          ? ["elite", "gentry"]
          : lot.quarter === "market"
            ? ["middling", "gentry"]
            : lot.quarter === "craft"
              ? ["labouring", "middling"]
              : humbleHouse || (!urban && lotReach > 0.72)
                ? ["destitute", "labouring"]
                : placedTier === 1 || (!urban && settlementKind !== "farm" && lotReach < 0.32)
                  ? ["middling", "gentry"]
                  : undefined;
    // The person's own community and standing, as generateCharacter will see
    // them, so the trade on the door is the trade they end up with.
    const community = pack.setting?.characterRevision ? characterCommunity(pack.setting, seed, owner) : undefined;
    const personal = community === undefined ? undefined : townWorkContext(pack.setting!, community);
    const livelihood = personal
      ? characterLivelihood(
          pack.setting!,
          seed,
          owner,
          wanted,
          personal,
          characterSex(seed, owner),
          characterStanding(pack.setting!, seed, owner, community),
          pack.setting!.character?.age ?? 34,
          undefined,
          preferredRanks,
        )
      : undefined;
    const role = livelihood
      ? livelihood.label
      : owner === "player"
        ? pack.role
        : profile.fields !== "none"
          ? i % 3 === 0
            ? "Farmer"
            : i % 3 === 1
              ? "Herder"
              : pack.roles[i % pack.roles.length]
          : pack.roles[i % pack.roles.length];
    // Who keeps animals is a question about the work, not about one label. The
    // livelihood tables name dozens of trades, so matching "Herder" by name
    // left a farmstead with no pen, no gate and no animals at all.
    if (livelihood ? livelihood.activity === HERDING : role === "Herder")
      herders.add(owner);
    if (
      livelihood
        ? (livelihood.workplace ?? workplaceFor(livelihood.activity)) ===
          "field"
        : role === "Farmer"
    ) {
      tillers.add(owner);
      holdings.set(owner, HOLDING[livelihood?.rank ?? "labouring"]);
    }
    eachCell(rect, (x, y) => {
      plan.solid.add(cellKey(x, y));
      plan.built!.add(cellKey(x, y));
    });
    // The yard is reached by the house's own path, not a second one to
    // whichever street is nearest, which looped round the neighbours.
    const own = new Set([door, ...doorPath.points].map((p) => cellKey(p.x, p.y)));
    if (!connect(workPoint, door, `yard-access${i}`, 0, undefined, false, own) &&
      !connect(workPoint, door, `yard-access${i}`, 0)) {
      eachCell(rect, (x, y) => {
        plan.solid.delete(cellKey(x, y));
        if (placed) plan.built!.delete(cellKey(x, y));
      });
      continue;
    }
    reserveBuilding(frame, rect, door, workPoint);
    if (owner === "player") playerTrade = role;
    const shop = owner === "player" ? playerShop : livelihood && keeperShop(livelihood);
    // Only bench crafts without their own worksite in town keep a workshop at home.
    const workplace = livelihood
      ? (livelihood.workplace ?? workplaceFor(livelihood.activity))
      : undefined;
    const worksiteRole =
      !!livelihood &&
      plan.places.slice(0, worksites).some((p) => p.workRoles?.includes(livelihood.id));
    const homeWorkshop = livelihood
      ? workplace === "workshop" &&
        !worksiteRole &&
        livelihood.id !== "apprentice" &&
        livelihood.rank !== "elite" &&
        livelihood.rank !== "gentry"
      : role !== "Farmer" && role !== "Herder";
    const shopfront = isServiceFrame(frame)
      ? false
      : owner === "player"
        ? !!shop
        : !!keeper ||
          !!livelihood?.shopKind ||
          lot.quarter === "market" ||
          (lot.quarter === "craft" && homeWorkshop) ||
          (i % 4 === 1 && homeWorkshop && !grandHouse && placedTier !== 1);
    // In a camp a house is called what it is: a felt tent, a shelter, a
    // longhouse, whoever's trade is practised in it.
    const dwelling = model.label.split(" · ")[0];
    if (lot.venue)
      plan.venues!.push({ venue: lot.venue, pos: door, placeId: id });
    // Age out from the middle: the lots by the crossroads were built on first
    // and rebuilt on since, and the edge is this generation's work.
    const central =
      1 -
      Math.min(1, Math.hypot(rect.x - c.x, rect.y - c.y) / (profile.radius || 1));
    const earliest = modernBuildingSince(frame);
    const age = Math.min(
      earliest === undefined ? Infinity : Math.max(0, (pack.setting?.year ?? 0) - earliest),
      Math.round((4 + rand("built", i) ** 2 * 150) * (0.35 + central * 0.85)),
    );
    const means = MEANS[livelihood?.rank ?? "labouring"];
    const structure = weatherStructure(
      seed,
      id,
      fabricOf(model.wall),
      (pack.setting?.year ?? 0) - age,
      pack.setting?.year ?? 0,
      means,
    );
    if (motorAge) structure.vegetation *= 0.15;
    const signboard = (kind: string) => establishmentName(kind, pack.setting, pack.names, (k) => random(seed, id, "inn-name", k),
      (name) => plan.places.some((p) => p.name === name));
    plan.places.push({
      structure,
      condition: conditionOf(structure),
      ...(shopfront && !lot.venue
        ? {
            ...((!art || art === "shop" || owner === "player") && shop ? { shopKind: shop.id } : {}),
            trade:
              means * 0.5 +
              (TRAFFIC[lot.quarter ?? "residential"] ?? 0.4) * 0.5,
          }
        : {}),
      ...(lot.use ? { landUse: lot.use } : {}),
      id,
      name: lot.venue
        ? signboard(lot.venue.id) ?? lot.venue.label
        : lot.use === "industrial"
          ? model.label.split(" · ")[0]
        : camp
          ? shopfront
            ? `${role}'s ${dwelling.toLowerCase()}`
            : dwelling
          : (owner === "player" || !art || art === "shop") && shop?.serves && shopfront
          ? signboard(shop.id === "eatery" ? "diner" : shop.id) ?? shop.label
          : owner === "player" && shop && shopfront
          ? NAMED_SHOPS.has(shop.id) ? `The ${shop.label.toLowerCase()}` : shop.id === "general" ? `${role}'s shop` : `${role}'s workshop`
          : keeper && art !== "shop"
          ? signboard(art!) ?? art![0].toUpperCase() + art!.slice(1)
          : keeper || lot.quarter === "market"
          ? `${role}'s shop`
          : lot.quarter === "elite"
            ? "Townhouse"
            : shopfront
              ? `${role}'s workshop`
              : "Household",
      description: aboutBuilding(frame, model.wall, model.description),
      x: rect.x,
      y: rect.y,
      w,
      h,
      sprite: frame,
      entrance: door,
      access: lot.venue || shopfront || lot.use === "industrial" ? "public" : "household",
      owner,
      claim: lot.venue ? `venue-${lot.venue.id}` : "landscape",
      ...(pack.setting?.employmentRevision && !lot.venue && shopfront && livelihood?.id === "printer"
        ? { institution: "printing" as const } : {}),
      entranceLabel,
    });
    if (urban) {
      const pavedLot = profile.paved && !meiji && !!lot.use &&
        (motorAge ? ["downtown", "commercial"] : ["downtown", "commercial", "tenement", "rowhouse"]).includes(lot.use);
      // A garden town's house stands in grass; only its doorstep and back strip wear.
      paint(yard, pavedLot ? "paving" : cityGround === "grass" ? "grass" : "dirt", true, 3, "yard");
      if (pavedLot) eachCell(yard, (x, y) => {
        const k = cellKey(x, y);
        if (plan.pavement!.get(k) === "yard" && !plan.streetSurfaces!.has(k))
          plan.streetSurfaces!.set(k, footwaySurface ?? "slab");
      });
      // Grass is edging: a ring round the house, not a field between them.
      if (cityGround && (pack.setting?.year ?? 0) >= 1900 && pack.setting?.climate !== "arid")
        eachCell(
          { x: rect.x - 1, y: rect.y - 1, w: rect.w + 2, h: rect.h + 2 },
          (x, y) => {
            const k = cellKey(x, y);
            if (plan.solid.has(k) || roads.has(k)) return;
            if (dry({ x, y, w: 1, h: 1 }, false) && setSurface(k, pavedLot ? "paving" : "grass", 3)) {
              plan.pavement!.set(k, pavedLot ? "yard" : "garden");
              if (pavedLot) plan.streetSurfaces!.set(k, footwaySurface ?? "concrete");
            }
          },
        );
      // The strip behind a house is worn to earth; the block stays grass.
      const back = ny
        ? {
            x: rect.x,
            y: ny > 0 ? rect.y + rect.h : rect.y - 1,
            w: rect.w,
            h: 1,
          }
        : {
            x: nx > 0 ? rect.x + rect.w : rect.x - 1,
            y: rect.y,
            w: 1,
            h: rect.h,
          };
      if (cityGround !== "grass" && !pavedLot)
        eachCell(back, (x, y) => {
          const k = cellKey(x, y);
          if (!plan.solid.has(k) && dry({ x, y, w: 1, h: 1 }, false) && setSurface(k, "dirt", 3))
            plan.pavement!.set(k, "yard");
        });
      if (!pavedLot && yards.tree && rand("lot-tree", i) < yards.tree.chance * 0.5) {
        // Off the ends of the back strip first, so the crown clears the roof.
        const along = ny ? back.w : back.h;
        const at = [-1, along, 0, along - 1]
          .map((t) => (ny ? { x: back.x + t, y: back.y } : { x: back.x, y: back.y + t }))
          .find(
            (p) =>
              !plan.solid.has(cellKey(p.x, p.y)) &&
              !roads.has(cellKey(p.x, p.y)) &&
              dry({ ...p, w: 1, h: 1 }, false),
          );
        if (at) {
          plan.solid.add(cellKey(at.x, at.y));
          plan.objects.push({
            id: `${id}-lot-tree`,
            name: "Yard tree",
            kind: "tree",
            pos: pos(at),
            sprite: yardTree(i),
            inventory: {},
          });
        }
      }
      if (lot.site) {
        const { kind, rect: ground } = lot.site, plot = siteLayout(kind, ground, rect, door, pack.setting?.year ?? 0, (key) => rand("site", i, key));
        eachCell(ground, (x, y) => {
          const k = cellKey(x, y);
          if ((x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) || plan.solid.has(k)) return;
          if (!setSurface(k, "paving", 5)) return;
          plan.pavement!.set(k, "court");
          plan.streetSurfaces!.set(k, SITES[kind].surface);
          plan.reserved.add(k);
        });
        // The apron runs out to the sidewalk, across whatever strip the block left.
        for (let x = ground.x; x < ground.x + ground.w; x++)
          for (let y = ground.y + ground.h; y < ground.y + ground.h + 4; y++) {
            const k = cellKey(x, y);
            if (plan.pavement!.get(k) === "footway" || plan.lanes?.has(k) || plan.solid.has(k) || !setSurface(k, "paving", 5)) break;
            plan.pavement!.set(k, "court");
            plan.streetSurfaces!.set(k, SITES[kind].surface);
            plan.reserved.add(k);
          }
        plan.loadingBays ??= new Map();
        for (const bay of plot.bays) eachCell(bay, (x, y) => plan.loadingBays!.set(cellKey(x, y), bay));
        for (const [n, p] of plot.props.entries())
          plan.objects.push({ id: `${id}-site-${n}`, name: p.name, kind: "monument", sprite: p.sprite, prop: p.prop, pos: pos(p), inventory: {}, claim: "landscape" });
        const pool = pack.setting ? vehiclePool(pack.setting) : [];
        for (const [n, c] of plot.cars.entries()) {
          const car = pool.length ? parkedCar(pool, rand("site-car", i, n), rand("site-paint", i, n)) : undefined;
          if (!car) continue;
          const length = carLength(car.model, c.heading === "n" ? "y" : "x");
          plan.objects.push({ id: `${id}-site-car-${n}`, name: car.label, description: car.about, kind: "monument",
            sprite: `vehicle-${car.model}-${car.paint}-${c.heading}`, pos: pos(c), inventory: {}, claim: "landscape",
            car: { model: car.model, paint: car.paint, rect: c.heading === "n" ? [c.x, c.y - length + 1, c.x + 1, c.y] : [c.x, c.y - 1, c.x + length - 1, c.y] } });
          for (let d = 0; d < length; d++)
            for (const e of [0, 1]) plan.solid.add(c.heading === "n" ? cellKey(c.x + e, c.y - d) : cellKey(c.x + d, c.y - e));
        }
      }
      const fc = lot.forecourt;
      if (fc) {
        paint(fc, cityGround === "grass" || (motorAge && pack.setting?.climate !== "arid") ? "grass" : "dirt", true, 3, "yard");
        eachCell(fc, (x, y) => plan.reserved.add(cellKey(x, y)));
      }
      // Beyond a forecourt, the footway runs at the street, not at the wall.
      const footway = fc
        ? fc.y + fc.h === rect.y ? { x: rect.x, y: fc.y - 2, w: rect.w, h: 2 }
        : fc.y === rect.y + rect.h ? { x: rect.x, y: fc.y + fc.h, w: rect.w, h: 2 }
        : fc.x + fc.w === rect.x ? { x: fc.x - 2, y: rect.y, w: 2, h: rect.h }
        : { x: fc.x + fc.w, y: rect.y, w: 2, h: rect.h }
        : ny
        ? {
            x: rect.x,
            y: ny > 0 ? rect.y - 2 : rect.y + rect.h,
            w: rect.w,
            h: 2,
          }
        : {
            x: nx > 0 ? rect.x - 2 : rect.x + rect.w,
            y: rect.y,
            w: 2,
            h: rect.h,
          };
      const material = footwaySurface ?? stone;
      // A footway runs beside a street; a house on open ground gets none, so
      // no stone patches stand alone.
      const streetNear = (x: number, y: number) => {
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            const k = cellKey(x + dx, y + dy);
            const p = plan.pavement!.get(k);
            if (roads.has(k) && p !== "footway" && p !== "verge") return true;
          }
        return false;
      };
      // A motor-age house has a lawn to the sidewalk, not a slab at its wall.
      const fronted = !motorAge || pavedLot;
      if (fronted) eachCell(footway, (x, y) => {
        const k = cellKey(x, y);
        if (plotted || !streetNear(x, y)) return;
        if (!plan.solid.has(k) && dry({ x, y, w: 1, h: 1 }, false)) {
          roads.add(k);
          if (
            !setSurface(k, profile.paved ? "paving" : "dirt", 5) ||
            !profile.paved
          )
            return;
          plan.pavement!.set(k, "footway");
          if (material) plan.streetSurfaces!.set(k, material);
        }
      });
      // Across its lawn, a walk from the door to the sidewalk; beside some
      // houses a drive, with the car on it.
      if (!fronted && lot.use !== "industrial" && !lot.venue) {
        const open = (k: string) => !plan.solid.has(k) && ["yard", "garden", undefined].includes(plan.pavement!.get(k)) &&
          !urbanLots.some((l) => l !== lot && l.rect && ((x, y) => x >= l.rect!.x && x < l.rect!.x + l.rect!.w && y >= l.rect!.y && y < l.rect!.y + l.rect!.h)(...(k.split(",").map(Number) as [number, number])));
        /** Cells from here out to the footway, or nothing if the way is shut. */
        const reach = (x: number, y: number, dx: number, dy: number) => {
          const cells: string[] = [];
          for (let d = 0; d < 6; d++) {
            const k = cellKey(x + dx * d, y + dy * d);
            if (plan.pavement!.get(k) === "footway") return cells;
            if (!open(k)) return undefined;
            cells.push(k);
          }
          return undefined;
        };
        const pave = (cells: string[]) => {
          for (const c of cells)
            if (setSurface(c, "paving", 5)) {
              plan.pavement!.set(c, "yard");
              plan.streetSurfaces!.set(c, footwaySurface ?? "concrete");
              plan.reserved.add(c);
            }
        };
        const walk = reach(door.x, door.y, -nx, -ny) ?? [];
        pave(walk);
        const thing = (sprite: string | undefined, name: string, x: number, y: number, tag: string) => {
          const c = cellKey(x, y);
          if (!sprite || !open(c) || plan.surface.get(c) === "paving") return;
          plan.reserved.add(c);
          plan.objects.push({ id: `${id}-${tag}`, name, kind: "monument", sprite, pos: pos({ x, y }), inventory: {}, claim: "landscape" });
        };
        const pickOf = (list: string[] | undefined, key: string) => list?.[Math.floor(rand(key, i) * list.length)];
        // Its box stands where the walk meets the sidewalk.
        const end = walk.at(-1)?.split(",").map(Number);
        if (end) thing(pickOf(kerb?.mailbox, "mailbox"), "Mailbox", end[0] + (ny ? 1 : 0), end[1] + (nx ? 1 : 0), "mailbox");
        const pool = pack.setting && ny && rand("drive", i) < 0.6 ? vehiclePool(pack.setting) : [];
        const car = pool.length ? parkedCar(pool, rand("drive-car", i), rand("drive-paint", i)) : undefined;
        if (car) {
          const length = carLength(car.model, "y"), front = ny < 0 ? rect.y + rect.h : rect.y - 1;
          for (const x0 of [rect.x + rect.w + 1, rect.x - 3]) {
            const out = [reach(x0, front, 0, -ny), reach(x0 + 1, front, 0, -ny)];
            const beside = Array.from({ length }, (_, d) => [cellKey(x0, front + ny * (d + 1)), cellKey(x0 + 1, front + ny * (d + 1))]).flat();
            if (!out[0] || !out[1] || !beside.every(open)) continue;
            pave([...out[0], ...out[1], ...beside]);
            for (const c of beside) plan.solid.add(c);
            if (rand("hoop", i) < 0.3) thing(kerb?.hoop, "Basketball hoop", x0, front + ny * (length + 1), "hoop");
            plan.objects.push({
              id: `${id}-car`, name: car.label, description: car.about, kind: "monument",
              sprite: `vehicle-${car.model}-${car.paint}-${ny < 0 ? "n" : "s"}`,
              pos: pos({ x: x0, y: Math.max(front + ny, front + ny * length) }), inventory: {}, claim: "landscape",
              car: { model: car.model, paint: car.paint, rect: [x0, Math.min(front + ny, front + ny * length), x0 + 1, Math.max(front + ny, front + ny * length)] },
            });
            break;
          }
        }
      }
      if (fronted && fabric.furniture?.includes("planter") && ny)
        for (const dx of [-2, 2]) {
          const at = { x: point.x + dx, y: point.y };
          const k = cellKey(at.x, at.y);
          if (plan.solid.has(k) || plan.pavement!.get(k) !== "footway")
            continue;
          if (at.x < rect.x || at.x >= rect.x + rect.w) continue;
          plan.objects.push({
            id: `${id}-planter-${dx < 0 ? "l" : "r"}`,
            name: ornaments.planter.label,
            kind: ornaments.planter.kind,
            sprite: furniture?.planter ?? (nativeOrnament("planter") || ornamentArt(pack, "planter")?.sprite || ornaments.planter.sprite),
            pos: pos(at),
            inventory: {},
          });
        }
    } else if (organic)
      eachCell(yard, (x, y) => {
        plan.reserved.add(cellKey(x, y));
        if (
          Math.hypot(x - door.x, y - door.y) <
          (sharedRoads ? 1.4 : 2 + rand("yard-wear", i) * 2)
        )
          plan.surface.set(cellKey(x, y), "dirt");
      });
    else paint(yard, "dirt");

    lotRanks.set(`${id}-plot`, { quarter: lot.quarter, tight: lot.tight, use: lot.use });
    plan.plots.push({
      ...yard,
      id: `${id}-plot`,
      kind: "household",
      owner,
      access: door,
    });
    buildingRoofCells(frame, rect).forEach((p) =>
      propCells.add(cellKey(p.x, p.y)),
    );
    if (toft)
      layToft(rect, door, doorPath.points, workPoint, id, i, role, yard, owner);
    if (lot.garden) layGarden(lot.garden, rect, id, i, owner, lot.use);
    // Nobody keeps a churn on the front walk of a house with a lawn.
    const side = motorAge && urban && lot.use === "suburb" && ny
      ? { x: rect.x + 1, y: ny < 0 ? rect.y - 1 : rect.y + rect.h }
      : {
          x: workPoint.x + (ny ? (urban ? -1 : 2) : 0),
          y: workPoint.y + (nx ? (urban ? -1 : 2) : 0),
        };
    const slot = {
      yard: [side],
      work: [{ x: workPoint.x - (ny ? 2 : 0), y: workPoint.y - (nx ? 2 : 0) }],
    };
    plan.slots.set(id, slot);
    // Also under the resident, so callers that have a person rather than a
    // building can find their yard.
    plan.slots.set(owner, slot);
    if (!owners.includes(owner)) {
      owners.push(owner);
      const home = pos(door);
      const a: Actor = {
        id: owner,
        name: proceduralName(pack.setting!, seed, owner),
        role,
        kind: "human",
        pos: { ...home },
        home,
        work: pos(workPoint),
        sprite: `human-${i % 3}-${i % 6}`,
        inventory:
          role === "Farmer"
            ? { grain: 8, water: 2, tool: 1 }
            : role === "Herder"
              ? { wool: 4, water: 2 }
              : role === "Weaver"
                ? { flax: 5, wool: 3, water: 2 }
                : { [pack.trade.take]: 4, [pack.trade.give]: 3, water: 2 },
        activity: "Household work",
        fatigue: 0,
        hunger: 5,
        trust: i % 3 === 0 ? 2 : 1,
        memories: [],
        direction: 2,
      };
      if (pack.setting?.characterRevision)
        Object.assign(
          a,
          generateCharacter(pack.setting, seed, owner, pack.setting.character?.age ?? 34, role,
            undefined, undefined, undefined, undefined, undefined, personal),
        );
      if (owner !== "player") plan.actors.push(a);
      // The threshold and the work pocket are held against scattered decoration.
      // A rock dropped on a work point is a resident who cannot reach their own
      // work, and the decoration layer only skips reserved ground.
      plan.reserved.add(cellKey(door.x, door.y));
      plan.reserved.add(cellKey(workPoint.x, workPoint.y));
      plan.work.set(owner, {
        home: door,
        work: workPoint,
        water: waterStand,
        social: {
          x: socialCenter.x - 2 + (i % 4),
          y: socialCenter.y + 1 + (Math.floor(i / 4) % 3),
        },
        label:
          role === "Weaver"
            ? "Weaving"
            : role === "Merchant"
              ? "Trading"
              : atWork(role),
        offset: Math.floor(rand(owner, "schedule") * 150),
      });
    }
    plan.objects.push(
      {
        id: `${id}-store`,
        name: "Household stores",
        kind: "container",
        pos: pos(side),
        // A house on a lawn keeps its things in the bin by the back door.
        ...(() => {
          const bin = motorAge && urban && lot.use === "suburb" && kerb?.bin?.[Math.floor(rand("bin", i) * kerb.bin.length)];
          return bin ? { sprite: bin, prop: kerbProp(bin) } : { sprite: "basket" };
        })(),
        inventory: pack.setting?.characterRevision
          ? eligibleInventory(
              { grain: 4, wood: 2 },
              resolveCharacterContext(pack.setting),
            )
          : { grain: 4, wood: 2 },
        owner,
      },
      {
        id: `${id}-exit`,
        name:
          model.opening === "roof-hatch"
            ? "Roof ladder"
            : camp
              ? "Way out"
              : "Door to the street",
        kind: "exit",
        pos: { x: 6, y: 9, space: id },
        sprite: model.opening === "roof-hatch" ? "ladder" : "door-open",
        inventory: {},
        owner,
      },
      {
        id: `${id}-bed`,
        name: "Sleeping place",
        kind: "bed",
        pos: { x: 4, y: 3, space: id },
        sprite: "bed",
        inventory: {},
        owner,
      },
      {
        id: `${id}-chest`,
        name: "Household chest",
        kind: "container",
        pos: { x: 8, y: 3, space: id },
        sprite: "basket",
        inventory: pack.setting?.characterRevision
          ? eligibleInventory(
              { grain: 3, wood: 2 },
              resolveCharacterContext(pack.setting),
            )
          : { grain: 3, wood: 2 },
        owner,
      },
      ...indoorStation(id, owner, livelihood),
    );
  }
  // Ground no block, street or yard claimed in an earth city is earth too,
  // or the region's grass shows through as strips along the streets.
  if (urban && cityGround === "dirt" && pack.setting?.climate !== "arid")
    eachCell({ x: c.x - r, y: c.y - r, w: r * 2, h: r * 2 }, (x, y) => {
      const k = cellKey(x, y);
      if (ranks.has(k) || plan.solid.has(k) || roads.has(k)) return;
      // The town's earth ends where its streets and blocks do, not in a ring.
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++)
        for (let dx = -2; dx <= 2 && !near; dx++) near = (ranks.get(cellKey(x + dx, y + dy)) ?? 0) >= 2;
      if (!near) return;
      if (dry({ x, y, w: 1, h: 1 }, false) && setSurface(k, "dirt", 1))
        (plan.pavement ??= new Map()).set(k, "yard");
    });
  // Yards take what ground the houses left, so they never cost a house.
  for (const lay of yardPlans) lay();
  function landPlot(w: number, h: number, label: string): Rect | undefined {
    let best: Rect | undefined,
      score = Infinity,
      fits = 0;
    for (let ring = 45; ring <= r + 22; ring += 12)
      for (let i = 0; i < 20; i++) {
        const angle = organic
            ? rand(label, ring, i, "angle") * Math.PI * 2
            : (i * Math.PI) / 10 + rand(label, "angle"),
          rect = {
            x: c.x + Math.round(Math.cos(angle) * ring) - Math.floor(w / 2),
            y: c.y + Math.round(Math.sin(angle) * ring) - Math.floor(h / 2),
            w,
            h,
          };
        // The footprint and the row its gate opens onto must be level.
        if (
          dry({ x: rect.x - 2, y: rect.y - 2, w: w + 4, h: h + 4 }, true, {
            ...rect,
            h: h + 1,
          })
        ) {
          if (!organic) return rect;
          const f = sample(rect.x + w / 2, rect.y + h / 2);
          const value =
            Math.abs(f.moisture - 0.62) * 60 +
            Math.hypot(rect.x - c.x, rect.y - c.y) * 0.1;
          if (value < score) {
            score = value;
            best = rect;
          }
          if (++fits >= 6) return best;
        }
      }
    return best;
  }
  // By the work, not the label: the livelihood tables name dozens of trades,
  // so matching "Farmer" by name left every parcel unowned.
  const fieldOwners = characterContext
    ? owners.filter((id) => tillers.has(id))
    : owners;
  const farmable =
    profile.fields !== "none" &&
    fieldOwners.length > 0 &&
    (!characterContext ||
      characterContext.profile.allowedItems.includes("grain"));
  /** Fields, lanes and canals round the town. Laid after the pens and
   * yards, which want the near ground, and before routines. */
  /** A line that steps up and down more often than its ends differ runs
   * along a brink rather than across it. */
  const alongStep = (points: Point[]) => {
    const tier = (q: Point) => Math.round(sample(q.x, q.y).elevation / 14);
    let changes = 0;
    for (let i = 1; i < points.length; i++) if (tier(points[i]) !== tier(points[i - 1])) changes++;
    return changes > Math.abs(tier(points.at(-1)!) - tier(points[0]));
  };
  const layFarmland = () => {
    const tFields = now();
    // The regional roads through the territory are laid after the fields,
    // so the fields have to know where they will run.
    const throughRoads = new Set<string>();
    for (const road of connections)
      roadCells(road, (x, y) => throughRoads.add(cellKey(x, y)));
    // A street that reaches the town's edge without meeting another runs on
    // as a gravel road, as a street does where the houses stop.
    if (motorAge && urban)
      for (const [i, r] of plan.roads.filter((r) => /-street-[12]/.test(r.id) && r.span).entries())
        for (const [end, from] of [[r.points[0], r.points[1]], [r.points.at(-1)!, r.points.at(-2)!]]) {
          if (!from) continue;
          const dx = Math.sign(end.x - from.x), dy = Math.sign(end.y - from.y);
          if (Math.hypot(end.x - c.x, end.y - c.y) < profile.radius * 0.6) continue;
          if (plan.roads.some((o) => o !== r && /-street-/.test(o.id) &&
            o.points.some((q) => Math.abs(q.x - end.x) <= 1 && Math.abs(q.y - end.y) <= 1))) continue;
          let open = true;
          for (let d = r.span!; d <= r.span! + 3 && open; d++)
            for (let v = -r.span!; v <= r.span!; v++)
              if (roads.has(cellKey(end.x + dx * d - dy * v, end.y + dy * d + dx * v))) open = false;
          if (open) lay(end, { x: end.x + dx * 14, y: end.y + dy * 14 }, `field-end-${i}-${dx}${dy}`, 2, true, "lane");
        }
    let centerlines: Set<string> | undefined;
    const farmland = planFarmland({
      grows: playerCrop ? { player: playerCrop } : undefined,
      site,
      pack,
      seed,
      sample,
      urban,
      connections,
      motor: motorAge && urban,
      taken: (x, y) => {
        const k = cellKey(x, y);
        return (
          plan.reserved.has(k) ||
          plan.solid.has(k) ||
          placed && plan.placement.clearance.has(k) ||
          roads.has(k) ||
          throughRoads.has(k)
        );
      },
      solid: (x, y) => plan.solid.has(cellKey(x, y)),
      foreign,
      // A town gets about a hundred parcels. A village tills about a third of
      // the forty cells beyond its edge, however few its houses or large its plots.
      cap: urban
        ? Math.max(40, Math.min(110, Math.round(plan.places.length * 0.4)))
        : villageFieldCap(profile.radius, pack.setting ? farmSystem(pack.setting).module : [8, 8], plan.places.length),
      // Lanes are straight and laid from the far end in, so each ends on
      // the lane or spoke it serves; a spoke's inner end is routed the last
      // few cells onto the town's own streets.
      // A fence or plot tree can split the straight line; route round it so
      // the lane still reaches the spoke it serves.
      // A fence or plot tree across the line would split it into pieces that
      // join nothing, so route round it.
      lane: (a, b, label) =>
        line(a, b).some((p) => plan.solid.has(cellKey(p.x, p.y))) || alongStep(line(a, b))
          ? connect(a, b, `field-${label}`, 0, bounds)?.points
          // Motor traffic leaves town on a two-lane road and reaches the
          // fields on graded gravel, not on a cart track.
          : motorAge && urban
            ? lay(a, b, `field-${label}`, label.startsWith("spoke") ? 3 : 2, true, label.startsWith("spoke") ? "street" : "lane")?.points
            : lay(a, b, `field-${label}`, 1, true, "path")?.points,
      join: (a, label) => connect(a, c, `field-${label}`, 0, bounds)?.points,
      street: (x, y) => {
        centerlines ??= new Set(
          plan.roads.flatMap((r) => r.points.map((q) => cellKey(q.x, q.y))),
        );
        return centerlines.has(cellKey(x, y));
      },
      owners: fieldOwners,
      homeOf: (owner) => plan.work.get(owner)?.home,
      holding: (owner) => holdings.get(owner) ?? 1,
      reachable: (home, access) =>
        route(
          home,
          access,
          (to) => (plan.solid.has(cellKey(to.x, to.y)) ? Infinity : 1),
          { maxNodes: 9000 },
        ).status === "found",
    });
    if (farmland) {
      plan.fields = farmland.fields;
      plan.canals ??= new Map();
      plan.culverts ??= new Set();
      plan.parcels = farmland.parcels;
      plan.territory = farmland.territory;
      for (const [k, cell] of farmland.fields) {
        // Pasture is grass with a fence round it; everything else is worked soil.
        setSurface(k, cell.crop === "pasture" ? "grass" : "field", 3);
        noRoad.add(k);
      }
      // A canal is water a cell wide; a track crosses it on a culvert deck.
      // A dry one is walkable ground, so it keeps the field surface.
      for (const k of farmland.canals) {
        if (plan.canals.has(k) || plan.culverts.has(k)) continue;
        plan.canals.set(k, farmland.canalsDry ? "dry" : "wet");
        if (!farmland.canalsDry) setSurface(k, "water", 6);
        plan.reserved.add(k);
        noRoad.add(k);
      }
      for (const k of farmland.culverts) {
        if (plan.canals.has(k)) continue;
        plan.culverts.add(k);
        // Over whatever the lane laid: an outranked deck drew as a gap.
        plan.surface.set(k, "bridge");
        plan.reserved.add(k);
      }
      for (const [i, w] of farmland.wells.entries()) {
        const k = cellKey(w.x, w.y);
        plan.solid.add(k);
        plan.reserved.add(k);
        plan.objects.push({
          id: `${site.id}-field-well-${i}`,
          name: "Irrigation well",
          kind: "well",
          sprite: "farm-well-shadoof",
          pos: pos(w),
          inventory: { water: 20 },
        });
      }
      // Only a worked parcel is a plot: the sim routes to plots, and the
      // far fields are scenery until someone is given them.
      for (const parcel of farmland.parcels) {
        if (!parcel.owner) continue;
        const id = `${site.id}-parcel${parcel.id}`;
        plan.plots.push({
          ...parcel.rect,
          id,
          kind: "field",
          owner: parcel.owner,
          access: parcel.access,
        });
        const crop = crops[parcel.crop];
        if (crop.kind === "grain")
          sheaves(id, parcel.rect, parcel.access, (x, y) =>
            farmland.fields.get(cellKey(x, y))?.parcel === parcel.id, crop.id,
          );

      }
    }
    plan.diagnostics.timing!.fields = Math.round(now() - tFields);
  };
  if (!farmed && farmable)
    for (let i = 0; i < (profile.pattern === "farmstead" ? 5 : 4); i++) {
      const w =
          profile.fields === "strips"
            ? 6
            : profile.fields === "household"
              ? 9
              : 20,
        h =
          profile.fields === "strips"
            ? 24
            : profile.fields === "household"
              ? 10
              : 13;
      const field = landPlot(w, h, `field${i}`);
      if (!field) continue;
      const access = { x: field.x + Math.floor(w / 2), y: field.y + h + 1 };
      eachCell(field, (x, y) => noRoad.add(cellKey(x, y)));
      if (!connect(c, access, `field-access${i}`, 0)) {
        eachCell(field, (x, y) => noRoad.delete(cellKey(x, y)));
        continue;
      }
      const owner = fieldOwners[i % fieldOwners.length],
        id = `${site.id}-field${i}`;
      paint(field, "field");
      eachCell(field, (x, y) => noRoad.add(cellKey(x, y)));
      plan.plots.push({ ...field, id, kind: "field", owner, access });
      for (let y = field.y + 2; y < field.y + h - 2; y += 6)
        for (let x = field.x + 2; x < field.x + w - 2; x += 6)
          plan.objects.push({
            id: `${id}-crop-${x - field.x}-${y - field.y}`,
            name: "Cultivated grain",
            kind: "crop",
            pos: pos({ x, y }),
            sprite: "wheat",
            inventory: { grain: 3 },
            ...(pack.setting?.environment
              ? {
                  resource: {
                    item: "grain" as const,
                    capacity: 3,
                    regrowSeconds: 28 * 86400,
                    seasons: ["summer", "autumn"],
                    readyAt: 0,
                  },
                }
              : {}),
            owner,
            claim: "landscape",
          });
      sheaves(id, field, access, (x, y) => !plan.solid.has(cellKey(x, y)));
      const a = plan.actors.find((a) => a.id === owner)!;
      if (a) {
        a.role = "Farmer";
        a.work = pos(access);
      }
      const work = plan.work.get(owner)!;
      work.work = access;
      work.label = "Tending the field";
    }
  // A herding player keeps their own animals, in the first pen.
  const herdOwners = [
    ...(herders.has("player") && owners.includes("player") ? ["player"] : []),
    ...owners.filter((id) => id !== "player" && herders.has(id)).slice(-2),
  ].slice(0, 2);
  const kept = pack.setting ? faunaAt(pack.setting) : [];
  /** The species a settlement of this date keeps in a given place. Order is
   * the seed's, not the catalogue's, so two towns of the same period do not
   * both get the first animal in the file. */
  const keptFor = (place: "pen" | "yard" | "paddock" | "tether" | "run") =>
    kept
      .filter(
        (k) =>
          k.keeping?.place === place &&
          (pack.setting?.year ?? 0) >= (k.keeping.from ?? -Infinity),
      )
      .map(
        (k) =>
          [
            k,
            random(seed, site.id, "keep", place, k.id) /
              (k.keeping?.share ?? 1),
          ] as const,
      )
      .sort((a, b) => a[1] - b[1])
      .map(([k]) => k);
  const penStock = keptFor("pen");
  // A dog is not an alternative to hens: it has a pass of its own below.
  // Hog laws cleared an industrial city's streets of pigs and loose fowl
  // (New York's by the 1860s); hens stay where a house has a henhouse.
  const cityStock = urban && industrialAge;
  const yardStock = keptFor("yard").filter(
    (k) => k.id !== "dog" && k.id !== "cat" && (!cityStock || k.id === "chicken"),
  );
  const dog = kept.find((k) => k.id === "dog");
  const cat = kept.find((k) => k.id === "cat");
  const paddockStock = keptFor("paddock");
  const tethered = keptFor("tether");
  /** Pen and paddock cells drawn by the field raster, so a pen wears the same
   * wall, rails or wire as the fields of its day. Merged after the farmland so
   * they never count as cropland. */
  const penFields: [string, FieldCell][] = [];
  const year = pack.setting?.year ?? 0;
  const penBoundary =
    localPen(pack.setting) ?? (year < -800 ? "wall" : eraEnclosure(year));
  const fenceCell = (parcel: number, fence: number): FieldCell => ({
    parcel,
    crop: "pasture",
    axis: "x",
    edges: fence,
    fence,
    boundary: penBoundary,
    wet: false,
  });
  if ((profile.livestock || stockyard || herdOwners[0] === "player") && herdOwners.length)
    for (let i = 0; i < Math.min(2, herdOwners.length); i++) {
      // Terraced ground rarely offers a full-size level plot; a smaller pen
      // beats no herder at all.
      const pen =
        landPlot(12, 11, `pen${i}`) ??
        landPlot(9, 8, `pen${i}`) ??
        landPlot(7, 6, `pen${i}`);
      if (!pen) continue;
      const gate = { x: pen.x + Math.floor(pen.w / 2), y: pen.y + pen.h - 1 },
        outside = { x: gate.x, y: gate.y + 1 };
      eachCell(pen, (x, y) => noRoad.add(cellKey(x, y)));
      if (!connect(c, outside, `pen-access${i}`, 0)) {
        eachCell(pen, (x, y) => noRoad.delete(cellKey(x, y)));
        continue;
      }
      const owner = herdOwners[i],
        id = `${site.id}-pen${i}`,
        gateId = `${id}-gate`;
      // The raster draws the fence; the enclosure only keeps trees off the gate.
      plan.enclosures.push({ ...pen, gate, parts: [] });
      eachCell(pen, (x, y) => {
        const k = cellKey(x, y);
        plan.reserved.add(k);
        const edge =
          x === pen.x ||
          x === pen.x + pen.w - 1 ||
          y === pen.y ||
          y === pen.y + pen.h - 1;
        if (edge && (x !== gate.x || y !== gate.y)) plan.solid.add(k);
        if (edge) return;
        // The fence stands on the solid ring, so the bits sit on the cells
        // just inside it; the run breaks above the gate.
        let bits = 0;
        if (y === pen.y + 1) bits |= 1;
        if (x === pen.x + pen.w - 2) bits |= 2;
        if (y === pen.y + pen.h - 2 && x !== gate.x) bits |= 4;
        if (x === pen.x + 1) bits |= 8;
        penFields.push([k, fenceCell(100000 + i * 2, bits)]);
        setSurface(k, "grass", 3);
      });
      plan.objects.push({
        id: gateId,
        name: "Livestock gate",
        kind: "gate",
        pos: pos(gate),
        sprite: "gate",
        inventory: {},
        open: false,
        owner,
      });
      plan.objects.push({
        id: `${id}-trough`,
        name: "Animal trough",
        kind: "container",
        prop: "trough",
        sprite: `study-propb-trough-${Math.floor(rand(id, "trough-art") * 3)}`,
        inventory: { water: 4 },
        owner,
        pos: pos({ x: pen.x + 3, y: pen.y + 2 }),
      });
      const pasture = { x: gate.x - 3, y: gate.y + 3, w: 7, h: 6 };
      const hasPasture = dry(pasture);
      if (hasPasture) {
        // A paddock fenced on three sides, its open mouth toward the gate,
        // with a trough by the far fence.
        eachCell(pasture, (x, y) => {
          const k = cellKey(x, y);
          plan.reserved.add(k);
          let bits = 0;
          if (x === pasture.x + pasture.w - 1) bits |= 2;
          if (y === pasture.y + pasture.h - 1) bits |= 4;
          if (x === pasture.x) bits |= 8;
          penFields.push([k, fenceCell(100001 + i * 2, bits)]);
          setSurface(k, "grass", 3);
        });
        for (let x = pasture.x - 1; x <= pasture.x + pasture.w; x++)
          for (let y = pasture.y - 1; y <= pasture.y + pasture.h; y++)
            noRoad.add(cellKey(x, y));
        plan.plots.push({
          ...pasture,
          id: `${id}-pasture`,
          kind: "pasture",
          owner,
          access: outside,
        });
        plan.objects.push({
          id: `${id}-paddock-trough`,
          name: "Feeding trough",
          kind: "container",
          prop: "trough",
          sprite: `study-propb-trough-${Math.floor(rand(id, "paddock-trough-art") * 3)}`,
          inventory: { fodder: 3, water: 2 },
          owner,
          pos: pos({
            x: pasture.x + Math.floor(pasture.w / 2),
            y: pasture.y + pasture.h - 2,
          }),
        });
      }
      plan.plots.push({ ...pen, id, kind: "pasture", owner, access: outside });
      const herder = plan.actors.find((a) => a.id === owner);
      if (herder) {
        herder.role = "Herder";
        herder.work = pos(outside);
      }
      const hw = plan.work.get(owner)!;
      hw.work = outside;
      hw.gateId = gateId;
      hw.label = "Tending livestock";
      const mine = owner === "player" && pack.setting ? keptSpecies(pack.setting, seed, playerTrade) : undefined;
      const penSpecies = (mine && faunaProfile(mine)) || penStock[i % Math.max(1, penStock.length)];
      if (penSpecies) {
        // One group for the pen: the engine moves it as a herd.
        const interior: Point[] = [];
        eachCell(pen, (x, y) => {
          if (
            x > pen.x &&
            x < pen.x + pen.w - 1 &&
            y > pen.y &&
            y < pen.y + pen.h - 1 &&
            !(x === pen.x + 2 && y === pen.y + 2)
          )
            interior.push({ x, y });
        });
        const count = Math.min(
          interior.length,
          3 + Math.floor(random(seed, id, "herd") * 2),
        );
        const stride = Math.max(1, Math.floor(interior.length / count));
        const members: FaunaMember[] = Array.from(
          { length: count },
          (_, j) => ({
            ...interior[(j * stride + 1) % interior.length],
            direction: j % 2 ? 3 : 1,
          }),
        );
        const middle = {
          x: pen.x + Math.floor(pen.w / 2),
          y: pen.y + Math.floor(pen.h / 2),
        };
        (plan.fauna ??= []).push({
          id: `${id}-herd`,
          speciesId: penSpecies.id,
          members,
          pos: pos(members[0]),
          home: pos(middle),
          homeRadius: Math.max(pen.w, pen.h),
          state: "rest",
          nextDecisionAt: 0,
          stride: 0,
          since: 0,
          owner,
          gateId,
          pasture: hasPasture
            ? pos({ x: pasture.x + 3, y: pasture.y + 2 })
            : undefined,
        });
      }
    }
  // A paddock: bigger than a livestock pen, no herder routine and no gate to
  // open, because animals at grass are left at grass. Horses where horses are
  // kept, a coney-garth of rabbits where and when warrens were built.
  const paddockSpecies = paddockStock[0];
  const paddockYoung =
    paddockSpecies?.young && faunaProfile(paddockSpecies.young.id);
  if (paddockSpecies && owners.length && rand("paddock") < 0.7) {
    const paddock =
      landPlot(20, 16, "paddock") ??
      landPlot(16, 13, "paddock") ??
      landPlot(13, 11, "paddock");
    if (paddock) {
      const gate = {
        x: paddock.x + Math.floor(paddock.w / 2),
        y: paddock.y + paddock.h - 1,
      };
      const outside = { x: gate.x, y: gate.y + 1 };
      eachCell(paddock, (x, y) => noRoad.add(cellKey(x, y)));
      if (!connect(c, outside, "pen-access-paddock", 0))
        eachCell(paddock, (x, y) => noRoad.delete(cellKey(x, y)));
      else {
        const owner = herdOwners[0] ?? owners[0];
        const id = `${site.id}-paddock`;
        plan.enclosures.push({ ...paddock, gate, parts: [] });
        const interior: Point[] = [];
        eachCell(paddock, (x, y) => {
          const k = cellKey(x, y);
          plan.reserved.add(k);
          const edge =
            x === paddock.x ||
            x === paddock.x + paddock.w - 1 ||
            y === paddock.y ||
            y === paddock.y + paddock.h - 1;
          if (edge && (x !== gate.x || y !== gate.y)) plan.solid.add(k);
          if (edge) return;
          let bits = 0;
          if (y === paddock.y + 1) bits |= 1;
          if (x === paddock.x + paddock.w - 2) bits |= 2;
          if (y === paddock.y + paddock.h - 2 && x !== gate.x) bits |= 4;
          if (x === paddock.x + 1) bits |= 8;
          penFields.push([k, fenceCell(100020, bits)]);
          setSurface(k, "grass", 3);
          interior.push({ x, y });
        });
        plan.objects.push({
          id: `${id}-gate`,
          name: "Paddock gate",
          kind: "gate",
          pos: pos(gate),
          sprite: "gate",
          inventory: {},
          open: false,
          owner,
        });
        plan.objects.push({
          id: `${id}-trough`,
          name: "Water trough",
          kind: "container",
          prop: "trough",
          sprite: `study-propb-trough-${Math.floor(rand(id, "trough-art") * 3)}`,
          inventory: { water: 5 },
          owner,
          pos: pos({ x: paddock.x + 3, y: paddock.y + 2 }),
        });
        plan.plots.push({
          ...paddock,
          id,
          kind: "pasture",
          owner,
          access: outside,
        });
        const middle = {
          x: paddock.x + Math.floor(paddock.w / 2),
          y: paddock.y + Math.floor(paddock.h / 2),
        };
        const spread = (count: number, from: number) => {
          const stride = Math.max(1, Math.floor(interior.length / (count + 1)));
          return Array.from({ length: count }, (_, j) => ({
            ...interior[(from + j * stride) % interior.length],
            direction: (j % 4) as 0 | 1 | 2 | 3,
          }));
        };
        const [low, high] = paddockSpecies.groupSize;
        const count = Math.min(
          interior.length,
          low + Math.floor(rand(id, "stock") * (high - low + 1)),
        );
        (plan.fauna ??= []).push({
          id: `${id}-stock`,
          speciesId: paddockSpecies.id,
          members: spread(count, 1),
          pos: pos(middle),
          home: pos(middle),
          homeRadius: Math.max(paddock.w, paddock.h),
          state: paddockSpecies.art.graze ? "graze" : "forage",
          nextDecisionAt: 0,
          stride: 0,
          since: 0,
          owner,
        });
        // The young keep to the adults, never a paddock of their own.
        if (paddockYoung && rand(id, "young") < paddockSpecies.young!.chance)
          plan.fauna.push({
            id: `${id}-young`,
            speciesId: paddockYoung.id,
            members: spread(1 + Math.floor(rand(id, "young-count") * 2), 5),
            pos: pos(middle),
            home: pos(middle),
            homeRadius: Math.max(paddock.w, paddock.h),
            follows: `${id}-stock`,
            state: "idle",
            nextDecisionAt: 0,
            stride: 0,
            since: 0,
            owner,
          });
      }
    }
  }
  // A duck run: a fenced strip of bank whose open side is on fresh water, so
  // the ducks go down to swim and come back up to be shut in.
  const runSpecies = keptFor("run")[0];
  if (runSpecies && owners.length && rand("duck-run") < 0.75) {
    let run: (Rect & { side: Point }) | undefined,
      near = Infinity;
    for (let y = c.y - r - 16; y <= c.y + r + 16; y += 2)
      for (let x = c.x - r - 16; x <= c.x + r + 16; x += 2)
        for (const side of [{ x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 }]) {
          const d = Math.hypot(x - c.x, y - c.y);
          if (d >= near) continue;
          const w = side.x ? 5 : 7,
            h = side.x ? 7 : 5;
          const beyond =
            side.y > 0 ? { x, y: y + h, w, h: 1 }
            : side.y < 0 ? { x, y: y - 1, w, h: 1 }
            : side.x > 0 ? { x: x + w, y, w: 1, h }
            : { x: x - 1, y, w: 1, h };
          const mid = sample(beyond.x + (beyond.w >> 1), beyond.y + (beyond.h >> 1));
          if (mid.water >= 0 || mid.kind === "sea") continue;
          let wet = 0;
          eachCell(beyond, (bx, by) => {
            const f = sample(bx, by);
            if (f.water < 0 && f.kind !== "sea") wet++;
          });
          if (wet * 2 < beyond.w * beyond.h) continue;
          let ok = true;
          const tier = Math.round(sample(x + (w >> 1), y + (h >> 1)).elevation / 14);
          // One level throughout, and the ground round it too, so no side of
          // the fence stands on a terrace edge.
          eachCell({ x: x - 1, y: y - 1, w: w + 2, h: h + 2 }, (rx, ry) => {
            if (!ok) return;
            const f = sample(rx, ry),
              k = cellKey(rx, ry);
            if (f.water >= 0 && Math.round(f.elevation / 14) !== tier) ok = false;
            if (rx < x || ry < y || rx >= x + w || ry >= y + h) return;
            // The open edge may dip into the water; the rest is bank.
            const edge =
              (side.y > 0 && ry === y + h - 1) ||
              (side.y < 0 && ry === y) ||
              (side.x > 0 && rx === x + w - 1) ||
              (side.x < 0 && rx === x);
            if ((f.water < 0 && !edge) || plan.reserved.has(k) || plan.solid.has(k) || (site.accepts && !site.accepts(rx, ry)))
              ok = false;
          });
          if (!ok) continue;
          run = { x, y, w, h, side };
          near = d;
        }
    if (run) {
      const id = `${site.id}-duck-run`;
      const owner = owners[Math.floor(rand(id, "owner") * owners.length)];
      const open = (x: number, y: number) =>
        (run.side.y > 0 && y === run.y + run.h - 1) ||
        (run.side.y < 0 && y === run.y) ||
        (run.side.x > 0 && x === run.x + run.w - 1) ||
        (run.side.x < 0 && x === run.x);
      const wet = (x: number, y: number) => sample(x, y).water < 0;
      const fenced = (x: number, y: number) =>
        inside(run, x, y) &&
        (x === run.x || y === run.y || x === run.x + run.w - 1 || y === run.y + run.h - 1) &&
        !open(x, y) &&
        !wet(x, y);
      eachCell(run, (x, y) => {
        plan.reserved.add(cellKey(x, y));
        noRoad.add(cellKey(x, y));
      });
      encloseYard(run, wet, fenced, () => undefined, 100021, "x", "fence", owner);
      const interior: Point[] = [];
      eachCell(run, (x, y) => {
        if (!fenced(x, y) && !wet(x, y)) interior.push({ x, y });
      });
      const shore = {
        x: run.side.x > 0 ? run.x + run.w - 1 : run.side.x < 0 ? run.x : run.x + (run.w >> 1),
        y: run.side.y > 0 ? run.y + run.h - 1 : run.side.y < 0 ? run.y : run.y + (run.h >> 1),
      };
      const [low, high] = runSpecies.groupSize;
      const count = Math.min(interior.length, low + Math.floor(rand(id, "stock") * (high - low + 1)));
      const step = Math.max(1, Math.floor(interior.length / count));
      (plan.fauna ??= []).push({
        id: `${id}-stock`,
        speciesId: runSpecies.id,
        members: Array.from({ length: count }, (_, j) => ({
          ...interior[(j * step) % interior.length],
          direction: (j % 2 ? 1 : 3) as 1 | 3,
        })),
        pos: pos(shore),
        home: pos(shore),
        homeRadius: 7,
        state: "forage",
        nextDecisionAt: 0,
        stride: 0,
        since: 0,
        owner,
      });
    }
  }
  if (farmed) layFarmland();
  // Era- and region-authentic agricultural complexes placed on hinterland field slots
  // (or an arable roadside clearing when valleys leave no wide spoke slot).
  if (farmed && plan.territory && pack.setting) {
    const system = farmSystem(pack.setting);
    const desired = profile.pattern === "farmstead" ? 1 : 2;
    const picks = farmComplexesFor(
      pack.setting,
      system,
      (tag) => rand("farm-complex", tag),
      desired,
    );
    const slotOrder = [...plan.territory.slots]
      .filter((s) => !s.taken)
      .sort(
        (a, b) =>
          Number(b.rect.w >= 23 && b.rect.h >= 19) -
            Number(a.rect.w >= 23 && a.rect.h >= 19) ||
          Math.hypot(a.at.x - c.x, a.at.y - c.y) -
            Math.hypot(b.at.x - c.x, b.at.y - c.y),
      );
    const farmArea: Rect = {
      x: c.x - plan.territory.outer - 20,
      y: c.y - plan.territory.outer - 20,
      w: (plan.territory.outer + 20) * 2,
      h: (plan.territory.outer + 20) * 2,
    };
    let placedFarms = 0;
    for (const [fi, pick] of picks.entries()) {
      const { spec, frame } = pick;
      if (!buildingModels[frame]) continue;
      const model = buildingModel(frame);
      const [bw, bh] = model.footprint;
      const needW = bw + 2;
      const needH = bh + 6;
      let targetRect: Rect | undefined;
      let roadJoin: Point | undefined;
      const slotRoadFree = (r: Rect) => {
        for (let y = r.y; y < r.y + r.h; y++)
          for (let x = r.x; x < r.x + r.w; x++) {
            const k = cellKey(x, y);
            if (roads.has(k) || plan.traffic.has(k)) return false;
          }
        return true;
      };
      let chosenSlot =
        slotOrder.find((s) => !s.taken && s.rect.w >= needW && s.rect.h >= needH && slotRoadFree(s.rect)) ??
        slotOrder.find((s) => !s.taken && s.rect.w >= needW && s.rect.h >= needH);
      if (chosenSlot) {
        targetRect = chosenSlot.rect;
        roadJoin = chosenSlot.road;
      } else if (placedFarms === 0) {
        // Fallback clearing along the nearest arable ring when steep terrain carved no wide slot.
        const fallback = landPlot(needW + 2, needH + 2, `farm-complex-${fi}`);
        if (fallback) {
          targetRect = fallback;
          roadJoin = c;
        }
      }
      if (!targetRect || !roadJoin) continue;

      const id = `${site.id}-farm-${spec.id}-${fi}`;
      const bx = targetRect.x + Math.floor((targetRect.w - bw) / 2);
      const by = targetRect.y + 2;
      const owner = fieldOwners[fi % Math.max(1, fieldOwners.length)] ?? `${site.id}-community`;
      const farmPlace: Place = {
        id,
        name: spec.label,
        sprite: frame,
        x: bx,
        y: by,
        w: bw,
        h: bh,
        entrance: { x: bx + model.entrance[0], y: by + model.entrance[1] },
        owner,
        access: "public",
        claim: `farm-complex-${spec.id}`,
        entranceLabel: "Enter",
        description: spec.description,
      };
      const door = paintedDoor(farmPlace);
      if (door) {
        farmPlace.door = door;
        farmPlace.entrance = { x: door.x, y: door.y + 1 };
      }

      // Reserve solid footprint + yard perimeter temporarily so the approach lane routes cleanly
      // outside the fenced compound rather than cutting through the north fence or barn roof.
      const footKeys: string[] = [];
      const tempYardKeys: string[] = [];
      eachCell(farmPlace, (x, y) => {
        const k = cellKey(x, y);
        if (!plan.solid.has(k)) {
          plan.solid.add(k);
          footKeys.push(k);
        }
      });
      for (let y = farmPlace.entrance.y; y < farmPlace.y + farmPlace.h; y++) {
        plan.solid.delete(cellKey(farmPlace.entrance.x, y));
      }
      const yardGate = {
        x: Math.max(targetRect.x + 2, Math.min(targetRect.x + targetRect.w - 3, farmPlace.entrance.x)),
        y: targetRect.y + targetRect.h - 1,
      };
      const innerYard: Rect = {
        x: targetRect.x + 1,
        y: targetRect.y + 1,
        w: Math.max(1, targetRect.w - 2),
        h: Math.max(1, targetRect.h - 2),
      };
      eachCell(innerYard, (x, y) => {
        const k = cellKey(x, y);
        if (plan.solid.has(k)) return;
        if (x === farmPlace.entrance.x && y >= farmPlace.entrance.y) return;
        if (x === yardGate.x && y >= farmPlace.entrance.y) return;
        if (Math.abs(x - farmPlace.entrance.x) <= 1 && y === farmPlace.entrance.y) return;
        if (Math.abs(x - roadJoin.x) <= 1 && Math.abs(y - roadJoin.y) <= 1) return;
        plan.solid.add(k);
        tempYardKeys.push(k);
      });
      const laneBox: Rect = {
        x: Math.max(farmArea.x, Math.min(yardGate.x, roadJoin.x) - 24),
        y: Math.max(farmArea.y, Math.min(yardGate.y, roadJoin.y) - 24),
        w: 0,
        h: 0,
      };
      laneBox.w = Math.min(farmArea.x + farmArea.w, Math.max(yardGate.x, roadJoin.x) + 25) - laneBox.x;
      laneBox.h = Math.min(farmArea.y + farmArea.h, Math.max(yardGate.y, roadJoin.y) + 25) - laneBox.y;
      const linked =
        connect(farmPlace.entrance, yardGate, `farm-drive-${fi}`, 0, targetRect) &&
        connect(yardGate, roadJoin, `farm-lane-${fi}`, 0, laneBox);
      for (const k of tempYardKeys) plan.solid.delete(k);
      if (!linked) {
        for (const k of footKeys) plan.solid.delete(k);
        continue;
      }

      if (chosenSlot) chosenSlot.taken = id;
      placedFarms++;

      // Grade the whole farmyard compound flat so no elevation step cuts across the yard,
      // keep natural meadow grass around the flanks, and paint a worn earth/gravel apron
      // only in front of the main doors.
      gradeGround(targetRect, undefined, true);
      eachCell(targetRect, (x, y) => {
        const k = cellKey(x, y);
        plan.fields?.delete(k);
        plan.reserved.add(k);
        noRoad.add(k);
        if (!(x === yardGate.x && y >= farmPlace.entrance.y)) {
          roads.delete(k);
          plan.traffic.delete(k);
        }
        setSurface(k, "grass", 3);
      });
      const apronRect: Rect = {
        x: Math.max(targetRect.x + 2, farmPlace.entrance.x - 3),
        y: farmPlace.y + farmPlace.h,
        w: Math.min(7, targetRect.x + targetRect.w - 2 - Math.max(targetRect.x + 2, farmPlace.entrance.x - 3)),
        h: Math.max(1, targetRect.y + targetRect.h - (farmPlace.y + farmPlace.h)),
      };
      eachCell(apronRect, (x, y) => {
        const k = cellKey(x, y);
        setSurface(k, "dirt", 4);
        plan.pavement?.set(k, "yard");
        if (spec.apron === "gravel") (plan.earth ??= new Map()).set(k, "gravel");
      });

      // Frame the farmyard perimeter with a single clean era-appropriate yard fence,
      // leaving the south driveway wide open.
      const yardParcelId = 100200 + fi * 2;
      eachCell(targetRect, (x, y) => {
        const inBuilding =
          x >= farmPlace.x &&
          x < farmPlace.x + farmPlace.w &&
          y >= farmPlace.y &&
          y < farmPlace.y + farmPlace.h;
        const k = cellKey(x, y);
        if (inBuilding || plan.solid.has(k) || plan.traffic.has(k)) return;
        let bits = 0;
        if (y === targetRect.y) bits |= 1;
        if (x === targetRect.x + targetRect.w - 1) bits |= 2;
        if (y === targetRect.y + targetRect.h - 1 && Math.abs(x - yardGate.x) > 2) bits |= 4;
        if (x === targetRect.x) bits |= 8;
        if (bits) toftFields.push([k, { ...fenceCell(yardParcelId, bits), yard: true }]);
      });

      eachCell(farmPlace, (x, y) => plan.built?.add(cellKey(x, y)));
      for (const at of buildingArtCells(frame, farmPlace)) {
        plan.placement.clearance.add(cellKey(at.x, at.y));
        plan.reserved.add(cellKey(at.x, at.y));
      }
      plan.places.push(farmPlace);
      plan.plots.push({
        ...targetRect,
        id: `${id}-yard`,
        kind: "public",
        owner,
        access: yardGate,
      });
      plan.objects.push({
        id: `${id}-exit`,
        name: "Return to the farmyard",
        kind: "exit",
        pos: { x: 6, y: 9, space: id },
        sprite: "door-open",
        inventory: {},
      });

      // Dress the south working yard with curated props clear of the doorway, barn wall, and one another.
      const yardY0 = farmPlace.y + farmPlace.h + 1;
      const yardY1 = targetRect.y + targetRect.h - 2;
      const propSpots: Point[] = [
        { x: targetRect.x + 4, y: yardY0 + 1 },
        { x: targetRect.x + targetRect.w - 5, y: yardY0 + 1 },
        ...(yardY1 >= yardY0 + 4
          ? [
              { x: targetRect.x + 4, y: yardY1 },
              { x: targetRect.x + targetRect.w - 5, y: yardY1 },
            ]
          : []),
      ];
      const spotClear = (p: Point) => {
        if (Math.abs(p.x - farmPlace.entrance.x) <= 3 || p.y > yardY1) return false;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            const k = cellKey(p.x + dx, p.y + dy);
            if (propCells.has(k) || plan.built?.has(k)) return false;
          }
        const k = cellKey(p.x, p.y);
        return !plan.solid.has(k) && !plan.traffic.has(k) && !roads.has(k);
      };
      let placedProps = 0;
      for (const item of spec.props) {
        if (placedProps >= propSpots.length) break;
        const sprite = propSprite(item.prop);
        if (!sprite) continue;
        const spot = propSpots[placedProps];
        if (!spotClear(spot)) {
          placedProps++;
          continue;
        }
        plan.solid.add(cellKey(spot.x, spot.y));
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) propCells.add(cellKey(spot.x + dx, spot.y + dy));
        plan.objects.push({
          id: `${id}-prop-${placedProps}`,
          name: item.label,
          kind: "container",
          prop: item.prop,
          sprite,
          pos: pos(spot),
          inventory: item.inventory ? { ...item.inventory } : {},
          owner,
        });
        placedProps++;
      }

      // Add a small grazing farmyard herd or flock where the region keeps livestock.
      if (spec.livestock) {
        const stockSpecies =
          spec.id === "ranch-windpump"
            ? paddockStock[0] ?? penStock[0] ?? yardStock[0]
            : penStock[fi % Math.max(1, penStock.length)] ?? yardStock[0] ?? paddockStock[0];
        if (stockSpecies) {
          const grassSpots: Point[] = [];
          for (let y = yardY0; y <= yardY1; y++)
            for (let x = targetRect.x + 2; x <= targetRect.x + targetRect.w - 3; x++) {
              const k = cellKey(x, y);
              if (
                Math.abs(x - farmPlace.entrance.x) >= 3 &&
                !plan.solid.has(k) &&
                !plan.traffic.has(k) &&
                !propCells.has(k)
              )
                grassSpots.push({ x, y });
            }
          if (grassSpots.length >= 2) {
            const count = Math.min(3, grassSpots.length);
            const stride = Math.max(1, Math.floor(grassSpots.length / count));
            const members: FaunaMember[] = Array.from({ length: count }, (_, j) => ({
              ...grassSpots[(j * stride) % grassSpots.length],
              direction: (j % 2 ? 1 : 3) as 1 | 3,
            }));
            (plan.fauna ??= []).push({
              id: `${id}-stock`,
              speciesId: stockSpecies.id,
              members,
              pos: pos(members[0]),
              home: pos(members[0]),
              homeRadius: 6,
              state: "forage",
              nextDecisionAt: 0,
              stride: 0,
              since: 0,
              owner,
            });
          }
        }
      }
    }
  }
  // Wayside furniture, once every road is down: a waymark where three ways
  // meet, farthest out first, and a shrine beside the road into the place,
  // grounded on a worn/cobbled pocket with a regional companion or shade tree.
  {
    const wayside = waysideFor(pack.setting);
    const arms = (x: number, y: number) =>
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].filter(([dx, dy]) => centers.has(cellKey(x + dx, y + dy))).length;
    const pocketClear = (at: Point) => {
      const k = cellKey(at.x, at.y);
      return (
        !roads.has(k) &&
        !plan.solid.has(k) &&
        !plan.reserved.has(k) &&
        !propCells.has(k) &&
        !onStep(at.x, at.y) &&
        dry({ ...at, w: 1, h: 1 }, false)
      );
    };
    const beside = (x: number, y: number): Point | undefined =>
      [
        [1, -1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ]
        .map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
        .find(pocketClear);
    const paintPocket = (at: Point, finish?: EarthFinish) => {
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1]]) {
        const k = cellKey(at.x + dx, at.y + dy);
        if (plan.solid.has(k) || plan.built?.has(k) || plan.fields?.has(k) || !dry({ x: at.x + dx, y: at.y + dy, w: 1, h: 1 }, false))
          continue;
        if (dx === 0 && dy === 0 || (roads.has(k) && !urban)) {
          plan.surface.set(k, "dirt");
          if (finish) (plan.earth ??= new Map()).set(k, finish);
        }
      }
    };
    const stand = (
      at: Point,
      family: string,
      prop: string,
      name: string,
      variant: number,
      n: number,
      withCompanion = true,
    ) => {
      const k = cellKey(at.x, at.y);
      plan.solid.add(k);
      plan.reserved.add(k);
      propCells.add(k);
      paintPocket(at, wayside.pocketFinish);
      plan.objects.push({
        id: `${site.id}-${family}-${n}`,
        name,
        kind: "container",
        prop,
        sprite: `study-propb-${family}-${variant}`,
        inventory: {},
        pos: pos(at),
      });
      if (!withCompanion || urban) return;
      const comp = wayside.companion;
      const sideSpot = [
        { x: at.x + 2, y: at.y },
        { x: at.x - 2, y: at.y },
        { x: at.x, y: at.y + 2 },
        { x: at.x, y: at.y - 2 },
      ].find(
        (p) =>
          pocketClear(p) &&
          pocketClear({ x: (at.x + p.x) >> 1, y: (at.y + p.y) >> 1 }) &&
          tier(p.x, p.y) === tier(at.x, at.y),
      );
      if (comp && sideSpot && rand("wayside-comp", at.x, at.y) < 0.75) {
        const ck = cellKey(sideSpot.x, sideSpot.y);
        plan.solid.add(ck);
        plan.reserved.add(ck);
        propCells.add(ck);
        paintPocket(sideSpot, wayside.pocketFinish);
        plan.objects.push({
          id: `${site.id}-${comp.family}-wayside-${n}`,
          name: comp.name,
          kind: "container",
          prop: comp.prop,
          sprite: `study-propb-${comp.family}-${comp.variant}`,
          inventory: {},
          pos: pos(sideSpot),
        });
      }
      const treeSpot = [
        { x: at.x + 1, y: at.y - 1 },
        { x: at.x - 1, y: at.y - 1 },
      ].find((p) => pocketClear(p) && tier(p.x, p.y) === tier(at.x, at.y));
      if (treeSpot && pack.trees.length && rand("wayside-tree", at.x, at.y) < 0.55) {
        const tk = cellKey(treeSpot.x, treeSpot.y);
        plan.solid.add(tk);
        plan.reserved.add(tk);
        propCells.add(tk);
        plan.objects.push({
          id: `${site.id}-wayside-tree-${n}`,
          name: "Wayside tree",
          kind: "tree",
          sprite: yardTree(900 + n, at.x + at.y),
          inventory: { wood: 2 },
          pos: pos(treeSpot),
        });
      }
    };
    const junctions = [...centers]
      .map((k) => {
        const [x, y] = k.split(",").map(Number);
        return { x, y, d: Math.hypot(x - c.x, y - c.y) };
      })
      .filter((j) => j.d > 10 && arms(j.x, j.y) >= 3)
      .sort((a, b) => b.d - a.d || a.x - b.x || a.y - b.y);
    let marked = 0;
    const placed: Point[] = [];
    for (const j of junctions) {
      if (
        (wayside.waymark ?? wayside.stone) === undefined ||
        marked >= (urban ? 1 : 2)
      )
        break;
      if (placed.some((p) => Math.hypot(p.x - j.x, p.y - j.y) < 14)) continue;
      const at = beside(j.x, j.y);
      if (!at) continue;
      if (wayside.waymark !== undefined)
        stand(at, "waymark", "waymark", "Waymark", wayside.waymark, marked++, true);
      else
        stand(
          at,
          "standing-stone",
          "standingStone",
          "Standing stone",
          wayside.stone!,
          marked++,
          true,
        );
      placed.push(j);
    }
    if (
      (wayside.shrine !== undefined || wayside.altShrine !== undefined) &&
      !urban &&
      rand("wayside-shrine") < 0.78
    ) {
      const road = [...centers]
        .map((k) => {
          const [x, y] = k.split(",").map(Number);
          return { x, y, d: Math.hypot(x - c.x, y - c.y) };
        })
        .filter((j) => j.d > r * 0.45 && j.d < r * 0.85 && arms(j.x, j.y) === 2)
        .sort(
          (a, b) => rand("shrine-at", a.x, a.y) - rand("shrine-at", b.x, b.y),
        );
      for (const j of road) {
        if (placed.some((p) => Math.hypot(p.x - j.x, p.y - j.y) < 10)) continue;
        const at = beside(j.x, j.y);
        if (!at) continue;
        const useAlt = wayside.altShrine && (wayside.shrine === undefined || rand("wayside-alt-shrine", j.x, j.y) < 0.5);
        if (useAlt && wayside.altShrine) {
          stand(
            at,
            wayside.altShrine.family,
            wayside.altShrine.prop,
            wayside.altShrine.name,
            wayside.altShrine.variant,
            0,
            true,
          );
        } else if (wayside.shrine !== undefined) {
          stand(
            at,
            "wayside-shrine",
            "waysideShrine",
            "Wayside shrine",
            wayside.shrine,
            0,
            true,
          );
        }
        break;
      }
    }
  }
  // Each town house holds a lot in its own way: a shop or a terrace house
  // gives straight onto the street and keeps its yard behind, a cottage
  // keeps a front garden, a grand house a walled compound, a hut nothing.
  if (urban) {
    const fronts = frontBoundaries(pack.setting), grand = grandBoundaries(pack.setting);
    const claimed = new Set<string>();
    // Every building's doorstep, painted or not, so one lot never walls a neighbour's.
    const steps = new Set<string>();
    for (const p of plan.places) {
      const d = paintedDoor(p);
      for (const s of [p.entrance, d && { x: d.x, y: d.y + 1 }])
        if (s) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) steps.add(cellKey(s.x + dx, s.y + dy));
    }
    const open = (k: string) => {
      const t = plan.surface.get(k), role = plan.pavement?.get(k);
      return (t === undefined || t === "dirt" || t === "grass") && !plan.solid.has(k) && !claimed.has(k) &&
        !plan.built?.has(k) && !plan.fields?.has(k) && !gardenCells.has(k) && !plan.lanes?.has(k) &&
        !plan.streetGeometry?.get(k)?.edge === false && (!role || ["yard", "court", "garden", "vacant"].includes(role));
    };
    const ways = new Set<string>();
    for (const road of plan.roads)
      if (road.kind !== "path")
        for (const p of road.points)
          for (let dy = -road.width; dy <= road.width; dy++)
            for (let dx = -road.width; dx <= road.width; dx++) ways.add(cellKey(p.x + dx, p.y + dy));
    const street = (k: string) => plan.surface.get(k) === "paving" || ways.has(k) || !!plan.lanes?.has(k) ||
      !!plan.streetSurfaces?.has(k) || ["footway", "lane", "square"].includes(plan.pavement?.get(k) ?? "");
    // A quarter keeps one way of walling; one house in four goes its own way.
    const quarterly = (choices: typeof fronts, x: number, y: number, n: number) =>
      pickBoundary(choices, rand("front-boundary", rand("front-own", n) < 0.25 ? n : Math.floor(x / 24) * 977 + Math.floor(y / 24)));
    type Side = "n" | "s" | "e" | "w";
    const across = { n: "s", s: "n", e: "w", w: "e" } as const;
    const sideOf = (r: Rect, p: Point): Side =>
      p.y >= r.y + r.h ? "s" : p.y < r.y ? "n" : p.x < r.x ? "w" : "e";
    const lots: { h: (typeof plan.plots)[number]; i: number; lot: Rect; wall: Set<string>; house: Place; step?: Point;
      boundary: Boundary; grandly: boolean; path: Point[]; out?: Point; crossings: (Point & { side: Side })[] }[] = [];
    // Where a sanctuary or a hall stood in a walled precinct of its own.
    const precincts = ["east-asian", "south-asian", "southeast-asian", "north-african-west-asian"].includes(pack.setting?.culture ?? "");
    plan.plots.filter((p) => p.kind === "household" || precincts && p.kind === "public" && /-(religious|civic)-plot$/.test(p.id)).forEach((h, i) => {
      const house = plan.places.find((p) => `${p.id}-plot` === h.id);
      if (!house) return;
      const precinct = h.kind === "public";
      const rank = lotRanks.get(h.id), form = house.sprite;
      const hovel = /-(hut|stall)\b/.test(form);
      const shopfront = /-(shop|inn)\b/.test(form);
      // A Japanese town house gives onto the street whatever its plan.
      const terrace = /-(row|tall)\b|townhouse/.test(form) || !!rank?.tight || pack.setting?.culture === "east-asian";
      const grandly = precinct || rank?.quarter === "elite" && !hovel && !shopfront;
      if (hovel && rand("hovel-yard", i) < 0.7) return;
      const painted = paintedDoor(house);
      const door = painted ?? house.entrance;
      const streetSide = sideOf(house, house.entrance);
      const doorSide = painted ? "s" : streetSide;
      const boundary = motorAge && rank?.use === "suburb" ? pickBoundary([["picket", 0.6], ["hedge", 0.4]], rand("home-fence", Math.floor(h.y / 12)))
        : hovel ? pickBoundary(yardChoices, rand("hovel-fence", i))
        : grandly ? quarterly(grand, h.x, h.y, i) : quarterly(fronts, h.x, h.y, i);
      // Wide enough that the wall stands clear of the eaves.
      const reach: Record<Side, number> = { n: 2, s: 2, e: 2, w: 2 };
      for (const side of ["n", "s", "e", "w"] as const) reach[side] = 2 + (rand("lot-side", i, side) < 0.4 ? 1 : 0);
      reach[across[streetSide]] = 2 + Math.floor(rand("lot-back", i) * 3);
      reach[streetSide] = 2 + Math.floor(rand("lot-front", i) * 3);
      // Railings round a Georgian area: one step out, the rest is pavement.
      // A house in a town of cars keeps an open lawn to the sidewalk and
      // fences the yard behind it.
      const homeLot = motorAge && rank?.use === "suburb";
      const shut = (shopfront || terrace || homeLot) && !grandly;
      if (homeLot) {
        for (const side of ["n", "s", "e", "w"] as const) reach[side] = 1;
        reach[across[streetSide]] = 4;
      }
      if (shut) reach[streetSide] = boundary === "railing" && terrace && !homeLot ? 1 : 0;
      if (grandly) for (const side of ["n", "s", "e", "w"] as const) reach[side] += 1 + Math.floor(rand("grand-reach", i, side) * 2);
      if (hovel) for (const side of ["n", "s", "e", "w"] as const) reach[side] = Math.min(reach[side], 2);
      const lot = { ...house };
      const row = (side: Side) =>
        side === "n" ? { x: lot.x, y: lot.y - 1, w: lot.w, h: 1 }
        : side === "s" ? { x: lot.x, y: lot.y + lot.h, w: lot.w, h: 1 }
        : side === "w" ? { x: lot.x - 1, y: lot.y, w: 1, h: lot.h }
        : { x: lot.x + lot.w, y: lot.y, w: 1, h: lot.h };
      // The roof the art draws above the footprint hides any wall under it, so
      // the back of the lot reaches past it.
      const roof = new Set(buildingRoofCells(house.sprite, house).map((p) => cellKey(p.x, p.y)));
      const underRoof = (r: Rect) => { let any = false; eachCell(r, (x, y) => { any ||= roof.has(cellKey(x, y)); }); return any; };
      // Grow a side a row at a time while the whole row is open ground or a path.
      for (const side of ["n", "s", "e", "w"] as const)
        for (let d = 0; d < reach[side] || side === "n" && d < reach.n + 8 && underRoof({ ...lot, h: 1 }); d++) {
          let ok = true, crossed = 0, cells = 0, trodden = 0;
          // A path crossing the lot is fine; the street is where it stops. A
          // compound's wall takes in a street that only clips it, gapped.
          eachCell(row(side), (x, y) => {
            const k = cellKey(x, y);
            cells++;
            // A precinct takes in the apron round its own sanctuary.
            const apron = precinct && x >= house.x - 1 && y >= house.y - 1 && x <= house.x + house.w && y <= house.y + house.h;
            if (open(k) || apron) return;
            if (roads.has(k) && !plan.solid.has(k) && !street(k)) {
              const [ox, oy] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[side];
              if (!roads.has(cellKey(x + ox, y + oy))) trodden++;
              return;
            }
            if (grandly && !plan.solid.has(k) && !plan.built?.has(k) && !claimed.has(k) && street(k)) crossed++;
            else ok = false;
          });
          // A compound's wall may take the inner lane of a path running along
          // it, but never the whole of it.
          if (crossed > cells * 0.3 || grandly && trodden > cells * 0.5) ok = false;
          if (!ok) break;
          if (side === "n") { lot.y--; lot.h++; } else if (side === "s") lot.h++;
          else if (side === "w") { lot.x--; lot.w++; } else lot.w++;
        }
      // A gate on the line of each door, and one to the street when the door
      // the art paints opens away from it. A grand gate is three cells wide.
      const half = grandly ? 1 : 0;
      const gates = [{ side: doorSide, at: doorSide === "n" || doorSide === "s" ? door.x : door.y }];
      // The street a lot meets is the side with most street along it, which
      // for a house set back in its grounds need not be the door's.
      let out: Point | undefined;
      const meets = (["n", "s", "e", "w"] as const).map((side) => {
        const cells: Point[] = [];
        eachCell(row(side), (x, y) => { if (street(cellKey(x, y))) cells.push({ x, y }); });
        return { side, cells };
      }).sort((a, b) => b.cells.length - a.cells.length)[0];
      const front = grandly && meets.cells.length >= 3 ? meets.side : streetSide;
      if (front !== doorSide) {
        const ns = front === "n" || front === "s";
        const along = ns ? door.x : door.y;
        const at = along > (ns ? lot.x : lot.y) && along < (ns ? lot.x + lot.w - 1 : lot.y + lot.h - 1) ? along
          : ns ? house.entrance.x : house.entrance.y;
        gates.push({ side: front, at });
      }
      if (grandly && meets.cells.length >= 3) {
        const g = gates.find((g) => g.side === meets.side);
        out = g && meets.cells.find((c) => (meets.side === "n" || meets.side === "s" ? c.x : c.y) === g.at);
      }
      const onSide = (x: number, y: number, side: Side) =>
        side === "n" ? y === lot.y : side === "s" ? y === lot.y + lot.h - 1 : side === "w" ? x === lot.x : x === lot.x + lot.w - 1;
      const wall = new Set<string>();
      const crossings: (Point & { side: Side })[] = [];
      eachCell(lot, (x, y) => {
        const k = cellKey(x, y);
        if (inside(house, x, y)) return;
        claimed.add(k);
        const ring = x === lot.x || y === lot.y || x === lot.x + lot.w - 1 || y === lot.y + lot.h - 1;
        const near = (p?: Point) => !!p && Math.abs(x - p.x) + Math.abs(y - p.y) <= 1;
        const gate = gates.some((g) => onSide(x, y, g.side) &&
          Math.abs((g.side === "n" || g.side === "s" ? x : y) - g.at) <= half);
        // A shop's front stays open to the street.
        const opening = shut && reach[streetSide] === 0 && onSide(x, y, streetSide);
        if (!ring || gate || opening || roof.has(k) || steps.has(k) || street(k) || near(door) || near(house.entrance) || plan.gatherings?.some(near)) return;
        if (!roads.has(k)) wall.add(k);
        else if (grandly) {
          const side = (["n", "s", "e", "w"] as const).filter((sd) => onSide(x, y, sd));
          if (side.length === 1) crossings.push({ x, y, side: side[0] });
        }
      });
      if (wall.size < 3) return;
      const step = painted ? { x: door.x, y: door.y + 1 } : undefined;
      // The walk from a grand gate to the door, straight.
      const path: Point[] = [];
      if (grandly && step)
        for (let y = step.y; y < lot.y + lot.h; y++) path.push({ x: door.x, y });
      lots.push({ h, i, lot, wall, house, step, boundary, grandly, path, out, crossings });
    });
    // Drop any lot whose wall, with the others standing, shuts a painted door off from its street.
    const walled = () => new Set(lots.flatMap((l) => [...l.wall]));
    for (let changed = true, all = walled(); changed; all = walled()) {
      changed = false;
      for (const l of [...lots]) {
        const cost = (p: Point) => plan.solid.has(cellKey(p.x, p.y)) || all.has(cellKey(p.x, p.y)) ? Infinity : 1;
        const bounds = { x: l.house.x - 12, y: l.house.y - 12, w: l.house.w + 24, h: l.house.h + 24 };
        const reaches = (a: Point, b: Point) => route(a, b, cost, { maxNodes: 2048, bounds }).status === "found";
        if (l.step && !reaches(l.house.entrance, l.step) || l.out && !reaches(l.step ?? l.house.entrance, l.out))
          lots.splice(lots.indexOf(l), 1), (changed = true);
      }
    }
    // A path that ran across a compound now comes to its wall, so long as
    // there is still a way round through a gate.
    const all = walled();
    for (const l of lots)
      for (const c of l.crossings) {
        const k = cellKey(c.x, c.y);
        const [dx, dy] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[c.side];
        const outer = { x: c.x + dx, y: c.y + dy }, inner = { x: c.x - dx, y: c.y - dy };
        all.add(k);
        const cost = (p: Point) => plan.solid.has(cellKey(p.x, p.y)) || all.has(cellKey(p.x, p.y)) ? Infinity : 1;
        const bounds = { x: l.lot.x - 16, y: l.lot.y - 16, w: l.lot.w + 32, h: l.lot.h + 32 };
        const round = route(outer, inner, cost, { maxNodes: 8192, bounds });
        const kept = !l.out || route(l.step ?? l.house.entrance, l.out, cost, { maxNodes: 2048, bounds }).status === "found";
        if (round.status !== "found" || !kept) {
          all.delete(k);
          continue;
        }
        l.wall.add(k);
        roads.delete(k);
        // The run needs a yard cell inside to stand against.
        if (!inside(l.house, inner.x, inner.y) && !steps.has(cellKey(inner.x, inner.y))) roads.delete(cellKey(inner.x, inner.y));
      }
    const eastAsian = pack.setting?.culture === "east-asian";
    for (const { h, i, lot, wall, house, boundary, grandly, path } of lots) {
      encloseYard(
        lot,
        (x, y) => inside(house, x, y) || roads.has(cellKey(x, y)),
        (x, y) => wall.has(cellKey(x, y)),
        () => undefined,
        100900 + i,
        "x",
        boundary,
        h.owner,
        true,
      );
      for (const p of path) {
        const k = cellKey(p.x, p.y);
        if (plan.solid.has(k) || street(k)) continue;
        plan.surface.set(k, "dirt");
        plan.pavement!.set(k, "court");
        (plan.earth ??= new Map()).set(k, "gravel");
      }
      // Inner corners, where two runs of wall meet: out of every way through.
      const corners = [[lot.x + 1, lot.y + 1], [lot.x + lot.w - 2, lot.y + 1], [lot.x + 1, lot.y + lot.h - 2], [lot.x + lot.w - 2, lot.y + lot.h - 2]]
        .filter(([x, y]) => {
          const k = cellKey(x, y);
          // The cell in from it stays free, so the walk round the corner does.
          const ix = x + (x === lot.x + 1 ? 1 : -1), iy = y + (y === lot.y + 1 ? 1 : -1);
          return !inside(house, x, y) && !plan.solid.has(k) && !roads.has(k) && !propCells.has(k) && !steps.has(k) &&
            !inside(house, ix, iy) && !plan.solid.has(cellKey(ix, iy)) &&
            wall.has(cellKey(x === lot.x + 1 ? lot.x : lot.x + lot.w - 1, y)) &&
            wall.has(cellKey(x, y === lot.y + 1 ? lot.y : lot.y + lot.h - 1));
        });
      if (grandly) {
        // A pair inside the gate, either side of the walk: stone lanterns in
        // Japan, planted tubs elsewhere.
        const gate = path.at(-1);
        const pair = eastAsian
          ? { prop: "stoneLantern", family: "stone-lantern", name: "Stone lantern", where: "yard" as const, chance: 1 }
          : { prop: "flowerTub", family: "flower-tub", name: "Planted tub", where: "yard" as const, chance: 1 };
        if (gate && path.length >= 3)
          for (const dx of [-2, 2]) yardProp(pair, { x: gate.x + dx, y: gate.y - 1 }, house.id, i, 70 + dx);
        // One shade tree, in whichever corner its crown clears the house.
        const tree = yardTree(i), roof = new Set(buildingRoofCells(house.sprite, house).map((p) => cellKey(p.x, p.y)));
        const shade = corners.findIndex(([x, y], n) => rand("grand-tree", i, n) < 0.6 &&
          !treePlacementEnvelope(tree, { x, y }).clearance.some((p) => plan.built?.has(cellKey(p.x, p.y)) || roof.has(cellKey(p.x, p.y))));
        corners.forEach(([x, y], n) => {
          if (n !== shade) return;
          plan.solid.add(cellKey(x, y));
          propCells.add(cellKey(x, y));
          plan.objects.push({ id: `${house.id}-compound-tree-${n}`, name: "Garden tree", kind: "tree", pos: pos({ x, y }), sprite: tree, inventory: {} });
        });
        continue;
      }
      // An ordinary yard keeps a store or two against its wall.
      const stores = yards.props.filter((p) => !p.role && (p.where === "wall" || p.where === "back" || p.where === "yard"));
      corners.slice(0, 2).forEach(([x, y], n) => {
        const item = stores[Math.floor(rand("lot-store", i, n) * stores.length)];
        if (item && rand("lot-store-roll", i, n) < item.chance)
          // A wide prop steps in from the corner until it clears the wall.
          [0, 1, 2].some((d) => {
            const at = { x: x + (x === lot.x + 1 ? d : -d), y };
            return !inside(house, at.x, at.y) && yardProp({ ...item, with: undefined }, at, house.id, i, 80 + n);
          });
      });
    }
  }
  // A churchyard: a stone wall broken where the paths come in, grass, a few
  // trees along the wall and the stones of the dead.
  for (const [n, { yard, church }] of churchyards.entries()) {
    const inChurch = (x: number, y: number) =>
      x >= church.x &&
      x < church.x + church.w &&
      y >= church.y &&
      y < church.y + church.h;
    const open = (x: number, y: number) => {
      const k = cellKey(x, y);
      return (
        roads.has(k) ||
        ["footway", "lane", "square", "dais", "verge", "platform", "rail", "court"].includes(plan.pavement?.get(k) ?? "") ||
        plan.surface.get(k) === "paving"
      );
    };
    const ring = (x: number, y: number) =>
      x === yard.x ||
      x === yard.x + yard.w - 1 ||
      y === yard.y ||
      y === yard.y + yard.h - 1;
    encloseYard(
      yard,
      (x, y) => inChurch(x, y) || open(x, y) || plan.solid.has(cellKey(x, y)),
      (x, y) =>
        x >= yard.x &&
        y >= yard.y &&
        x < yard.x + yard.w &&
        y < yard.y + yard.h &&
        ring(x, y) &&
        !open(x, y) &&
        !inChurch(x, y),
      () => undefined,
      100800 + n,
      "x",
      "wall",
    );
    const spots: Point[] = [];
    eachCell(yard, (x, y) => {
      const k = cellKey(x, y);
      if (!ring(x, y) && !inChurch(x, y) && !open(x, y) && !plan.solid.has(k))
        spots.push({ x, y });
    });
    // Nothing in front of the door or under the roof behind.
    const clear = spots.filter(
      (at) =>
        at.y > church.y && (at.x < church.x - 1 || at.x > church.x + church.w),
    );
    clear.forEach((at, m) => {
      const roll = rand("churchyard", n, m);
      if (roll > 0.45) return;
      const k = cellKey(at.x, at.y);
      plan.solid.add(k);
      plan.objects.push(
        roll < 0.1
          ? {
              id: `${site.id}-churchyard-tree-${m}`,
              name: "Churchyard tree",
              kind: "tree",
              pos: pos(at),
              sprite: landmarkTree(pack.setting, "shrine") ?? pack.trees[m % pack.trees.length],
              inventory: {},
            }
          : {
              id: `${site.id}-gravestone-${m}`,
              name: "Gravestone",
              kind: ornaments.stele.kind,
              pos: pos(at),
              prop: "graveMound",
              // Mostly wooden crosses until headstones became usual, about 1600.
              sprite: `study-propb-grave-mound-${(pack.setting?.year ?? 1600) < 1600 ? (roll < 0.22 ? 8 : 7) : roll < 0.22 ? 7 : 8}`,
              inventory: {},
            },
      );
    });
  }
  // What a camp that lives off the water leaves at the shore: a weir staked
  // out at the water's edge, and middens of the shells it has eaten.
  if (camp && camp.mode !== "nomadic-pastoral") {
    const shares = subsistenceFor(pack.setting!)?.shares;
    const fishing = shares?.fishing ?? 0;
    const shore: (Point & { inland: Point })[] = [];
    for (let d = 4; d < r + 60 && shore.length < 24; d++)
      for (let a = 0, n = Math.ceil(d * 6.3); a < n; a++) {
        const x = c.x + Math.round(Math.cos((a / n) * Math.PI * 2) * d),
          y = c.y + Math.round(Math.sin((a / n) * Math.PI * 2) * d);
        const k = cellKey(x, y);
        if (
          sample(x, y).water >= 0 &&
          !plan.solid.has(k) &&
          !plan.reserved.has(k) &&
          !roads.has(k) &&
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([dx, dy]) => sample(x + dx, y + dy).water < 0)
        ) {
          const [dx, dy] = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].find(([dx, dy]) => sample(x + dx, y + dy).water < 0)!;
          shore.push({ x, y, inland: { x: x - dx * 3, y: y - dy * 3 } });
        }
      }
    const leave = (at: Point, family: string, prop: string, name: string, n: number) => {
      plan.reserved.add(cellKey(at.x, at.y));
      if (propDefs[prop]?.solid) plan.solid.add(cellKey(at.x, at.y));
      plan.objects.push({
        id: `${site.id}-${family}-${n}`,
        name,
        kind: "monument",
        prop,
        sprite: `study-propb-${family}-${Math.floor(rand(family, n) * 3)}`,
        inventory: {},
        pos: pos(at),
      });
    };
    if (fishing >= 0.15 && shore[0]) leave(shore[0], "fish-weir", "fishWeir", "Fish weir", 0);
    if (fishing >= 0.1)
      shore
        .filter((s, i) => i % 5 === 2 && sample(s.inland.x, s.inland.y).water >= 0)
        .slice(0, 2)
        .forEach((s, n) =>
          leave(s.inland, "shell-midden", "shellMidden", "Shell midden", n),
        );
  }
  // Open lots: ground a block left unbuilt gets a use of its own, from the
  // place's facts, laid out to fit the shape it has.
  if (urban && placed && pack.setting) {
    const free = (k: string) => plan.pavement?.get(k) === "vacant" && !plan.solid.has(k) && !roads.has(k) && !plan.reserved.has(k);
    const seen = new Set<string>();
    let n = 0;
    /** A city of rows cuts its open ground into plots: the largest rectangle
     * left, again and again, each no wider than a few house fronts. */
    const plots = (ground: Set<string>) => {
      const left = new Set(ground), out: Set<string>[] = [];
      const all = [...ground].map((k) => k.split(",").map(Number));
      const ax = Math.min(...all.map((p) => p[0])), ay = Math.min(...all.map((p) => p[1]));
      const aw = Math.max(...all.map((p) => p[0])) - ax + 1, ah = Math.max(...all.map((p) => p[1])) - ay + 1;
      for (let guard = 0; guard < 40; guard++) {
        const heights = new Int16Array(aw);
        let best: Rect | undefined;
        for (let y = 0; y < ah; y++) {
          for (let x = 0; x < aw; x++) heights[x] = left.has(cellKey(ax + x, ay + y)) ? heights[x] + 1 : 0;
          const stack: number[] = [];
          for (let x = 0; x <= aw; x++) {
            const hNow = x < aw ? heights[x] : 0;
            while (stack.length && heights[stack[stack.length - 1]] >= hNow) {
              const top = stack.pop()!, height = heights[top], from = stack.length ? stack[stack.length - 1] + 1 : 0;
              if (height >= 4 && x - from >= 5 && (x - from) * height > (best ? best.w * best.h : 0))
                best = { x: ax + from, y: ay + y - height + 1, w: x - from, h: height };
            }
            stack.push(x);
          }
        }
        if (!best) break;
        eachCell(best, (x, y) => left.delete(cellKey(x, y)));
        const n = Math.max(1, Math.round(best.w / 16)), rows = Math.max(1, Math.round(best.h / 12));
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < n; c++) {
            const from = best.x + Math.round((best.w * c) / n), to = best.x + Math.round((best.w * (c + 1)) / n);
            const top = best.y + Math.round((best.h * r) / rows), base = best.y + Math.round((best.h * (r + 1)) / rows);
            const part = new Set<string>();
            eachCell({ x: from, y: top, w: to - from, h: base - top }, (x, y) => part.add(cellKey(x, y)));
            out.push(part);
          }
      }
      return out;
    };
    for (const [start] of plan.pavement ?? []) {
      if (seen.has(start) || !free(start)) continue;
      const ground = new Set([start]), todo = [start];
      seen.add(start);
      while (todo.length) {
        const [x, y] = todo.pop()!.split(",").map(Number);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = cellKey(x + dx, y + dy);
          if (!seen.has(k) && free(k)) { seen.add(k); ground.add(k); todo.push(k); }
        }
      }
      for (const cells of fabric.streetWall ? plots(ground) : [ground]) layLot(cells);
    }
    function layLot(cells: Set<string>) {
      const pts = [...cells].map((k) => k.split(",").map(Number));
      const x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1]));
      const w = Math.max(...pts.map((p) => p[0])) - x0 + 1, h = Math.max(...pts.map((p) => p[1])) - y0 + 1;
      if (w < 4 || h < 4 || cells.size < w * h * 0.7) return;
      // In a city of rows, the nearest buildings say what the lot is for.
      const near = fabric.streetWall
        ? plan.places.filter((b) => b.x < x0 + w + 8 && b.x + b.w > x0 - 8 && b.y < y0 + h + 8 && b.y + b.h > y0 - 8)
        : undefined;
      const beside = !near ? undefined
        : !near.length ? "open"
        : near.some((b) => b.name === "Railway station") ? "station"
        : near.some((b) => b.landUse === "industrial") ? "works"
        // Round the square nobody dug allotments or hung washing.
        : near.some((b) => b.landUse === "commercial" || b.landUse === "downtown") ||
          Math.hypot(x0 + w / 2 - c.x, y0 + h / 2 - c.y) < profile.radius * 0.3 ? "shops" : "homes";
      const lot = planLot(pack.setting!, w, h, `${seed}:${x0},${y0}`, beside), id = `lot-${x0}-${y0}`, i = 100900 + n++ * 2;
      const inLot = (x: number, y: number) => cells.has(cellKey(x, y));
      if (lot.lawn)
        for (const [x, y] of pts)
          if (lot.lawn(y - y0) && setSurface(cellKey(x, y), "grass", 11)) plan.pavement!.set(cellKey(x, y), "garden");
      let items = lot.items.map(item => ({...item,x:x0+item.x,y:y0+item.y}));
      const aisle = new Set<string>(), relief = new Map<string,boolean>();
      const stepped = (x:number,y:number) => {
        const k=cellKey(x,y);
        if (!relief.has(k)) relief.set(k,onStep(x,y));
        return relief.get(k)!;
      };
      let entry: Point | undefined;
      if (["yard","court","fuel","drying","stand","pen"].includes(lot.use)) {
        const mid = {x:x0+(w>>1),y:y0+(h>>1)};
        const doors = (near ?? []).filter(b => b.landUse === "industrial" || b.name === "Railway station").map(b => b.entrance);
        const gates = pts.flatMap(([x,y]) => N4.flatMap(([dx,dy]) => {
          const k = cellKey(x+dx,y+dy);
          if (cells.has(k) || plan.solid.has(k) || !(roads.has(k) || plan.pavement?.get(k) === "footway")) return [];
          const distance = doors.length && lot.use === "yard" ? Math.min(...doors.map(p => Math.hypot(x-p.x,y-p.y))) : 0;
          return [{x,y,dx,dy,score:distance + Math.abs(dx ? y-mid.y : x-mid.x)}];
        })).sort((a,b) => a.score-b.score);
        const tested = new Map<string,number>();
        let best: {items:typeof items; path:Point[]; score:number} | undefined;
        for (const gate of gates) {
          const face=cellKey(gate.dx,gate.dy);
          if ((tested.get(face) ?? 0)>=2) continue;
          const strip: Point[] = [];
          for (let n=0;n<Math.max(3,Math.ceil((gate.dx ? w : h)/2));n++) {
            const p = {x:gate.x-gate.dx*n,y:gate.y-gate.dy*n}, k=cellKey(p.x,p.y);
            if (!cells.has(k) || plan.solid.has(k) || propCells.has(k) || stepped(p.x,p.y)) break;
            strip.push(p);
          }
          if (strip.length < 3) continue;
          if (lot.use === "yard" || lot.use === "stand") {
            const wide = [-1,1].map(side=>strip.map(p=>({x:p.x+gate.dy*side,y:p.y+gate.dx*side}))).find(row=>
              row.every(p=>inLot(p.x,p.y) && !plan.solid.has(cellKey(p.x,p.y)) && !propCells.has(cellKey(p.x,p.y)) && !stepped(p.x,p.y)));
            if (!wide) continue;
            strip.push(...wide);
          }
          tested.set(face,(tested.get(face) ?? 0)+1);
          const width = gate.dx ? h : w, depth = gate.dx ? w : h;
          const template = planLot(pack.setting!,width,depth,`${seed}:${x0},${y0}`,beside,lot.use);
          const lane = new Set(strip.map(p=>cellKey(p.x,p.y)));
          const layouts = [false,true].map(mirror => {
            const fitted: typeof items = [], used = new Set(lane);
            for (const item of template.items) {
              const u=mirror ? width-1-item.x : item.x, v=item.y;
              const x=x0+(gate.dx ? gate.dx>0 ? v : w-1-v : u);
              const y=y0+(gate.dy ? gate.dy>0 ? v : h-1-v : u);
              const visual=propVisualCells(item.prop,{x,y},propDefs[item.prop].sprite);
              if (visual.some(q=>!inLot(q.x,q.y) || used.has(cellKey(q.x,q.y)) || propCells.has(cellKey(q.x,q.y)) || stepped(q.x,q.y))) continue;
              fitted.push({...item,x,y}); visual.forEach(q=>used.add(cellKey(q.x,q.y)));
            }
            return fitted;
          });
          const fitted=layouts.sort((a,b)=>b.length-a.length)[0];
          const score=4*fitted.length-gate.score;
          if (fitted.length && (!best || score>best.score)) best={items:fitted,path:strip,score};
        }
        if (best) {
          items=best.items; entry=best.path[0];
          for (const p of best.path) {
            const k=cellKey(p.x,p.y);
            aisle.add(k); keepOpen(p);
            if (plan.surface.get(k)!=="paving" && setSurface(k,"dirt",5)) {
              plan.pavement!.set(k,"yard");
              (plan.earth ??= new Map()).set(k,"beaten");
            }
          }
        } else if (lot.use === "yard" || lot.use === "stand") return;
      }
      const loads: Point[] = [];
      items.forEach((item, j) => {
        const at = { x: item.x, y: item.y }, def = propDefs[item.prop];
        if (!def?.sprite) return;
        const load = item.prop === "lotWheelbarrow" ? loads.sort((a,b)=>Math.hypot(a.x-at.x,a.y-at.y)-Math.hypot(b.x-at.x,b.y-at.y))[0] : undefined;
        const sprite = facingPropFrame(def.sprite, at, load);
        const visual = propVisualCells(item.prop, at, sprite), span = def.span?.[0] ?? 0;
        const own = Array.from({ length: span * 2 + 1 }, (_, d) => ({ x: at.x + d - span, y: at.y }));
        if ([...visual, ...own].some((p) => !inLot(p.x, p.y) || aisle.has(cellKey(p.x,p.y)) || propCells.has(cellKey(p.x, p.y)) || onStep(p.x, p.y))) return;
        visual.forEach((p) => propCells.add(cellKey(p.x, p.y)));
        for (const p of own) {
          plan.reserved.add(cellKey(p.x, p.y));
          if (def.solid && !def.shove) plan.solid.add(cellKey(p.x, p.y));
        }
        plan.objects.push({ id: `${id}-${j}`, name: def.name, kind: "monument", prop: item.prop, sprite, inventory: {}, pos: pos(at) });
        if (lot.use === "yard" && !["lotCart","lotHandcart","lotWheelbarrow"].includes(item.prop)) loads.push(...own);
      });

      if (lot.use === "yard" && entry && loads.length) {
        const loading = loads.flatMap(p=>N4.map(([dx,dy])=>({x:p.x+dx,y:p.y+dy})))
          .find(p=>aisle.has(cellKey(p.x,p.y)));
        if (loading) plan.plots.push({id,kind:"freight",x:x0,y:y0,w,h,access:entry,loading});
      }
      if (!lot.fenced && !lot.garden) return;
      // Fenced against its neighbours; a gap where it meets the street.
      const fenced = (x: number, y: number) => inLot(x, y) && !aisle.has(cellKey(x,y)) &&
        [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          if (inLot(x + dx, y + dy)) return false;
          if (!roads.has(cellKey(x + dx, y + dy))) return true;
          return dx ? Math.abs(y - (y0 + (h >> 1))) > 1 : Math.abs(x - (x0 + (w >> 1))) > 1;
        });
      const crop = yards.beds[Math.floor(rand("lot-crop", x0, y0) * yards.beds.length)];
      encloseYard(
        { x: x0, y: y0, w, h },
        (x, y) => !inLot(x, y) || plan.solid.has(cellKey(x, y)),
        fenced,
        (x, y) => lot.garden && crop && !fenced(x, y) && y > y0 + 1 && (y - y0) % 3 !== 1 &&
          !propCells.has(cellKey(x, y)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => inLot(x + dx, y + dy)) ? crop : undefined,
        i,
        "x",
        yardBoundary(i),
        undefined,
        true,
      );
    }
  }
  for (const fence of [...toftQueue, ...campFences, ...squareRails]) fence();
  // A stock-keeping household has a lot rather than a garden yard: its byre
  // stands behind or beside the house on the same level, never blocking the front facade.
  for (const want of byres) {
    if (plan.places.some((p) => p.id === `${want.id}-${want.item.building!.kind}`)) continue;
    const { rect, door } = want, near: Point[] = [], toft = tofts.get(want.id);
    const ownYard = (x: number, y: number) => !!toft && x >= toft.x && x < toft.x + toft.w && y >= toft.y && y < toft.y + toft.h;
    const houseTier = tier(rect.x + (rect.w >> 1), rect.y + rect.h - 1);
    for (let y = rect.y - 16; y <= rect.y + rect.h + 1; y++)
      for (let x = rect.x - 14; x <= rect.x + rect.w + 13; x++) {
        // Keep the front approach and south facade clear of cowsheds.
        if (y >= rect.y + rect.h - 1 && x >= rect.x - 3 && x <= rect.x + rect.w + 2) continue;
        const k = cellKey(x, y);
        if (
          (!plan.reserved.has(k) || ownYard(x, y)) &&
          !plan.traffic.has(k) &&
          tier(x, y) === houseTier &&
          sample(x, y).water >= 4
        )
          near.push({ x, y });
      }
    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    const score = (p: Point) => {
      const d = Math.hypot(p.x - cx, p.y - cy);
      // Prefer behind the house, then flanking the sides; avoid forward corners.
      const zone = p.y + 2 <= rect.y ? -4 : p.y < rect.y + rect.h - 1 ? 0 : 8;
      return d + zone;
    };
    near.sort((a, b) => score(a) - score(b));
    const built = outbuilding(want.item.building!, near, want.id, want.owner, want.item.name, want.role);
    // No room for a henhouse: the hens make do with a coop in the yard.
    if (!built && want.item.building!.kind === "henhouse") near.find((at) => yardProp(want.item, at, want.id, want.i, 60));
    if (built && centers.has(cellKey(door.x, door.y))) {
      const placedByre = plan.places[plan.places.length - 1];
      const target = placedByre.entrance;
      let cxp = door.x, cyp = door.y;
      const pts: Point[] = [{ x: cxp, y: cyp }];
      const canStep = (x: number, y: number) => {
        const k = cellKey(x, y);
        return (
          !(x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) &&
          !(x >= placedByre.x && x < placedByre.x + placedByre.w && y >= placedByre.y && y < placedByre.y + placedByre.h) &&
          !plan.solid.has(k) &&
          !plan.borders?.has(k) &&
          !cultivatedAt(plan, x, y) &&
          tier(x, y) === houseTier &&
          sample(x, y).water >= 4
        );
      };
      for (let step = 0; step < 36 && (cxp !== target.x || cyp !== target.y); step++) {
        const dx = target.x - cxp, dy = target.y - cyp;
        let nx = cxp, ny = cyp;
        if (Math.abs(dx) > Math.abs(dy)) nx += Math.sign(dx);
        else ny += Math.sign(dy);
        if (!canStep(nx, ny)) {
          if (nx !== cxp && dy !== 0 && canStep(cxp, cyp + Math.sign(dy))) {
            nx = cxp;
            ny = cyp + Math.sign(dy);
          } else if (ny !== cyp && dx !== 0 && canStep(cxp + Math.sign(dx), cyp)) {
            nx = cxp + Math.sign(dx);
            ny = cyp;
          } else break;
        }
        cxp = nx;
        cyp = ny;
        pts.push({ x: cxp, y: cyp });
      }
      if (pts.length >= 2 && Math.abs(cxp - target.x) + Math.abs(cyp - target.y) <= 1) {
        pts.reverse();
        plan.roads.push({
          id: `${want.id}-byre-path`,
          points: pts,
          width: 0,
          kind: "path",
          cost: pts.length,
          baselineYear: pack.setting?.year ?? 0,
          state: "used",
          condition: 1,
        });
      }
    }
  }
  dropStubFences([...penFields, ...toftFields], fenceCells, plan);
  if (penFields.length || toftFields.length) {
    plan.fields ??= new Map();
    for (const [k, cell] of [...penFields, ...toftFields])
      plan.fields.set(k, cell);
  }
  // A town does not share one wellhead: each quarter draws from its own.
  // Placed off a doorstep rather than in a yard slot, because a dense city
  // has no spare yard, and the prop kit gives an urban site the big well.
  if (urban) {
    const wells: Point[] = [];
    for (const b of plan.places) {
      if (wells.length >= 3) break;
      const out = [
        { x: b.entrance.x, y: b.entrance.y + 2 },
        { x: b.entrance.x + 2, y: b.entrance.y },
        { x: b.entrance.x - 2, y: b.entrance.y },
        { x: b.entrance.x, y: b.entrance.y - 2 },
      ].find(
        (p) =>
          !plan.solid.has(cellKey(p.x, p.y)) &&
          !plan.traffic.has(cellKey(p.x, p.y)) &&
          !plan.reserved.has(cellKey(p.x, p.y)) &&
          (!fabric.motor || plan.pavement?.get(cellKey(p.x, p.y)) === "footway") &&
          dry({ ...p, w: 1, h: 1 }, false),
      );
      if (!out) continue;
      const far = (p: Point, d: number) =>
        Math.abs(p.x - out.x) + Math.abs(p.y - out.y) >= d;
      if (!far(socialCenter, 16) || !wells.every((w) => far(w, 20))) continue;
      wells.push({ ...out });
      plan.solid.add(cellKey(out.x, out.y));
      plan.objects.push({
        id: `${site.id}-quarter-well${wells.length}`,
        name: fabric.motor ? (motorAge ? "Drinking fountain" : "Public water pump") : "Shared water source",
        kind: "well",
        pos: pos(out),
        sprite: fabric.motor ? (motorAge ? "study-propb-street-fountain-0" : "study-propb-pump-0") : nativeOrnament("well") || "well",
        inventory: {},
      });
    }
  }
  // Ground wells, shared ovens, hearths and privies onto era/culture-matched aprons.
  {
    const stoneTradition =
      urban ||
      (!yards.ground &&
        !!yards.walk?.some((m) => m === "stepping" || ["cobble", "slab", "brick", "sett", "basalt", "concrete"].includes(m))) ||
      yards.ground === "lime" ||
      yards.ground === "gravel" ||
      (!!stone && stone !== "earth");
    const infraStone: StreetMaterial =
      stone === "cobble" || stone === "brick" || stone === "sett" || stone === "slab" || stone === "basalt"
        ? stone
        : yards.walk?.find((m): m is StreetMaterial => ["cobble", "slab", "brick", "sett"].includes(m)) ?? "cobble";
    const infraEarth: EarthFinish = yards.ground ?? "beaten";
    const paintPad = (x: number, y: number, allowBase: boolean, mode: "stone" | "earth" | "step") => {
      const k = cellKey(x, y);
      if ((!allowBase && plan.solid.has(k)) || blacktopReserve.has(k) || roads.has(k) || onStep(x, y) || sample(x, y).water < 4 || cultivatedAt(plan, x, y)) return;
      if (mode === "step") {
        if (setSurface(k, "paving", 3)) {
          plan.pavement!.set(k, "stepping");
          plan.streetSurfaces!.set(k, "slab");
          if (yards.ground) (plan.earth ??= new Map()).set(k, yards.ground);
        }
      } else if (mode === "stone") {
        if (setSurface(k, "paving", 3)) {
          plan.pavement!.set(k, "apron");
          plan.streetSurfaces!.set(k, infraStone);
        }
      } else if (setSurface(k, "dirt", 3)) {
        plan.pavement!.set(k, "yard");
        (plan.earth ??= new Map()).set(k, infraEarth);
      }
    };
    for (const o of plan.objects) {
      if (o.pos.space !== "outside") continue;
      const { x, y } = o.pos;
      const def = o.prop ? propDefs[o.prop] : undefined;
      const isWell = o.kind === "well";
      const isOven = def?.family === "oven" || o.sprite.includes("oven");
      const isFire = o.kind === "fire";
      const isPrivy = def?.where === "privy" || /privy/i.test(o.prop ?? "");
      if (isWell) {
        const mode = stoneTradition && !o.sprite.includes("shadoof") ? "stone" : "earth";
        // Under the soft look an earthen well or hearth sits in worn ground, not on a pad.
        if (mode === "stone" || !soft)
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              if (mode === "earth" && Math.abs(dx) + Math.abs(dy) > 1 && dy !== 1) continue;
              paintPad(x + dx, y + dy, dx === 0 && dy === 0, mode);
            }
      } else if (isOven) {
        const mode = stoneTradition ? "stone" : "earth";
        for (let dy = 0; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            paintPad(x + dx, y + dy, dx === 0 && dy === 0, mode);
      } else if (isFire) {
        const mode = urban && stoneTradition ? "stone" : "earth";
        if (mode === "stone" || !soft)
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++)
              if (Math.abs(dx) + Math.abs(dy) <= 1)
                paintPad(x + dx, y + dy, dx === 0 && dy === 0, mode);
      } else if (isPrivy) {
        paintPad(x, y + 1, false, stoneTradition ? "step" : "earth");
      }
    }
  }
  // Hens scratching about the yard, or a pig or two rooting by the door, for
  // the households that keep them. Neighbours need not keep the same animal.
  if (yardStock.length) {
    let flocks = 0;
    const yardWeight = yardStock.reduce((t, k) => t + (k.keeping?.share ?? 1), 0);
    const henhouseOf = (owner: string) => plan.places.find((b) => b.claim === "yard-henhouse" && b.owner === owner);
    // Households with a henhouse first, so the cap never leaves one empty.
    for (const owner of [...owners].sort((a, b) => +!henhouseOf(a) - +!henhouseOf(b))) {
      const roost = henhouseOf(owner);
      if (!roost && (cityStock || owner === "player" || flocks >= Math.max(3, Math.round(owners.length / 8)))) continue;
      // A household with a henhouse keeps hens, and they scratch about it.
      const house = plan.places.find((b) => b.owner === owner);
      const coop = roost
        ? { pos: pos({x:roost.x+roost.w-1,y:roost.y+roost.h}) }
        : house && plan.objects.find((o) => propDefs[o.prop ?? ""]?.family === "chicken-coop" && o.id.startsWith(`${house.id}-yard-`));
      const hens = coop && yardStock.find((k) => k.id === "chicken");
      const yard = hens ? coop.pos : plan.slots.get(owner)?.yard[0];
      if (!yard || (!hens && plan.solid.has(cellKey(yard.x, yard.y)))) continue;
      if (!hens && random(seed, owner, "hens") > 0.6) continue;
      let pick = random(seed, owner, "yard-species") * yardWeight;
      const species =
        hens ??
        yardStock.find((k) => (pick -= k.keeping?.share ?? 1) < 0) ??
        yardStock[0];
      // Kept indoors: this house has them, you just do not see them.
      if (!roost && random(seed, owner, "yard-seen") > (species.keeping?.seen ?? 1)) {
        flocks++;
        continue;
      }
      const most = species.groupSize[1];
      const members: FaunaMember[] = [];
      const offsets = roost ? [0,-1,1,-2,2] : [-1,0,1];
      for (const dy of roost ? [1,0,2,-1,3] : hens ? [-1,0,1,2] : [-1,0,1])
        for (const dx of offsets) {
          if (members.length >= most) break;
          const x = yard.x + dx,
            y = yard.y + dy;
          if (
            (hens && propCells.has(cellKey(x, y))) ||
            plan.solid.has(cellKey(x, y)) ||
            plan.traffic.has(cellKey(x, y)) ||
            random(seed, owner, "hen", dx, dy) > (roost ? 0.8 : 0.55)
          )
            continue;
          members.push({ x, y, direction: dx < 0 ? 3 : 1 });
        }
      if (members.length < 2) continue;
      (plan.fauna ??= []).push({
        id: `${site.id}-flock-${owner}`,
        speciesId: species.id,
        members,
        pos: pos(members[0]),
        home: pos(yard),
        homeRadius: 4,
        state: species.art.forage ? "forage" : "graze",
        nextDecisionAt: 0,
        stride: 0,
        since: 0,
        owner,
        ...(roost && species.social === "flock" ? { house: roost.id, roost: pos({ x: roost.x + 1, y: roost.y + 1 }) } : {}),
      } satisfies FaunaGroup);
      flocks++;
    }
  }
  // A household with a byre keeps a cow or two in it: out in the yard by
  // day, in at dusk, milked there morning and evening.
  const milker = penStock.find((k) => ["cattle", "water-buffalo", "yak", "goat", "sheep", "camel"].includes(k.id));
  for (const byre of milker ? plan.places.filter((b) => b.claim === "yard-byre" && b.owner) : []) {
    const members: FaunaMember[] = [];
    for (const [dx, dy] of [[0, 1], [1, 2], [-1, 2], [0, 3]]) {
      const x = byre.entrance.x + dx, y = byre.entrance.y + dy;
      if (members.length < 2 + (random(seed, byre.id, "third-cow") < 0.3 ? 1 : 0) && !plan.solid.has(cellKey(x, y)) && !plan.traffic.has(cellKey(x, y)))
        members.push({ x, y, direction: dx < 0 ? 3 : 1 });
    }
    if (!members.length) continue;
    (plan.fauna ??= []).push({
      id: `${site.id}-byre-${byre.owner}`,
      speciesId: milker!.id,
      members,
      pos: pos(members[0]),
      home: pos(byre.entrance),
      homeRadius: 5,
      state: "graze",
      nextDecisionAt: 0,
      stride: 0,
      since: 0,
      owner: byre.owner,
      house: byre.id,
      roost: pos({ x: byre.x + 1, y: byre.y + 1 }),
    } satisfies FaunaGroup);
  }
  // A household or hostelry with a stable keeps horses in it: out by day, in at dusk.
  const stableMount = penStock.find((k) => k.id === "horse") ?? penStock.find((k) => k.id === "pony") ?? (pack.setting ? faunaAt(pack.setting).find((k) => k.id === "horse" || k.id === "pony") : undefined);
  for (const stable of stableMount ? plan.places.filter((b) => b.claim === "yard-stable" && b.owner) : []) {
    const isRelay = /mansio|yizhan|yam/.test(stable.id);
    const isRoyal = /palace/.test(stable.sprite);
    const isGentry = /gentry/.test(stable.sprite);
    const isPublic = stable.access === "public";
    const cap = isRoyal ? 3 : isPublic || isGentry ? 2 : 1 + (random(seed, stable.id, "second-horse") < 0.45 ? 1 : 0);
    const members: FaunaMember[] = [];
    for (const [dx, dy] of [[0, 1], [2, 1], [-2, 1], [1, 2], [-1, 2], [0, 3]]) {
      const x = stable.entrance.x + dx, y = stable.entrance.y + dy;
      if (members.length < cap && !plan.solid.has(cellKey(x, y)) && !plan.traffic.has(cellKey(x, y)))
        members.push({ x, y, direction: dx < 0 ? 3 : 1 });
    }
    if (!members.length) continue;
    const pinnedForm =
      stableMount!.id !== "horse"
        ? undefined
        : isRoyal
          ? (random(seed, stable.id, "royal-build") < 0.6 ? "war" : "race")
          : isRelay
            ? "race"
            : isGentry
              ? (random(seed, stable.id, "gentry-build") < 0.45 ? "race" : "horse")
              : undefined;
    (plan.fauna ??= []).push({
      id: `${site.id}-stable-${stable.id}`,
      speciesId: stableMount!.id,
      members,
      pos: pos(members[0]),
      home: pos(stable.entrance),
      homeRadius: isPublic ? 6 : 5,
      state: "graze",
      nextDecisionAt: 0,
      stride: 0,
      since: 0,
      owner: stable.owner,
      house: stable.id,
      roost: pos({ x: stable.x + 1, y: stable.y + 1 }),
      ...(pinnedForm ? { form: pinnedForm } : {}),
    } satisfies FaunaGroup);
  }
  // Most places have dogs about, whatever else they keep: lying by a
  // door, or a pair of them together.
  if (dog) {
    let dogs = 0;
    for (const owner of owners) {
      // About one household in ten keeps one; a city's worth would crowd the fauna sim.
      if (dogs >= Math.min(12, Math.max(2, Math.round(owners.length / 10)))) break;
      if (owner === "player" || random(seed, owner, "dog") > 0.35) continue;
      const yard = plan.slots.get(owner)?.yard.at(-1);
      if (!yard) continue;
      const members: FaunaMember[] = [];
      const most = random(seed, owner, "dog-pair") < 0.3 ? 2 : 1;
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [-1, 0],
      ]) {
        const x = yard.x + dx,
          y = yard.y + dy;
        if (
          members.length >= most ||
          plan.solid.has(cellKey(x, y)) ||
          plan.traffic.has(cellKey(x, y)) ||
          plan.fauna?.some((g) => g.members.some((m) => m.x === x && m.y === y))
        )
          continue;
        members.push({ x, y, direction: dx < 0 ? 3 : 1 });
      }
      if (!members.length) continue;
      (plan.fauna ??= []).push({
        id: `${site.id}-dog-${owner}`,
        speciesId: dog.id,
        members,
        pos: pos(members[0]),
        home: pos(yard),
        homeRadius: 6,
        state: "idle",
        nextDecisionAt: 0,
        stride: 0,
        since: 0,
        owner,
      } satisfies FaunaGroup);
      dogs++;
    }
  }
  // A donkey tied by the door of the households that carry for a living, or
  // just carry: water, fuel, grain to the mill.
  if (tethered.length) {
    let tied = 0;
    for (const owner of owners) {
      if (tied >= Math.max(1, Math.round(owners.length / 6))) break;
      if (owner === "player" || random(seed, owner, "tether") > 0.3) continue;
      const at = plan.slots
        .get(owner)
        ?.yard.find(
          (p) =>
            !plan.solid.has(cellKey(p.x, p.y)) &&
            !plan.traffic.has(cellKey(p.x, p.y)) &&
            !plan.fauna?.some((g) =>
              g.members.some((m) => m.x === p.x && m.y === p.y),
            ),
        );
      if (!at) continue;
      const species = tethered[0];
      (plan.fauna ??= []).push({
        id: `${site.id}-tether-${owner}`,
        speciesId: species.id,
        members: [{ ...at, direction: 1 }],
        pos: pos(at),
        home: pos(at),
        homeRadius: 1,
        state: species.art.graze ? "graze" : "idle",
        nextDecisionAt: 0,
        stride: 0,
        since: 0,
        owner,
      } satisfies FaunaGroup);
      tied++;
    }
  }
  // Mice where grain is kept, and the cats kept for them: a baker's, a
  // miller's or an inn first, then a farmer's store. Every house had mice,
  // but by day you see a few at the grain stores, not one at every door, and
  // a street has a cat or two, not one per house. The cat lives by the mice,
  // so a hunt is something you can come on by the bakehouse at dusk.
  const roleOf = new Map(plan.actors.map((a) => [a.id, a.role ?? ""]));
  const grain = (owner: string) =>
    /bak|mill|brew|inn|tavern|granar|grain|merchant|store|cook/i.test(
      roleOf.get(owner) ?? "",
    )
      ? 1
      : /farm|cultiv|peasant/i.test(roleOf.get(owner) ?? "")
        ? 0.6
        : 0.35;
  const freeBeside = (owner: string, skip = 0) => {
    const slot = plan.slots.get(owner);
    // A town house's yard is one cell by the work spot, often built over:
    // the cells round it and the work spot will do.
    return [...(slot?.yard ?? []), ...(slot?.work ?? [])]
      .flatMap((p) =>
        [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [-1, -1],
        ].map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })),
      )
      .filter(
        (p) =>
          !plan.solid.has(cellKey(p.x, p.y)) &&
          !plan.traffic.has(cellKey(p.x, p.y)) &&
          !plan.fauna?.some((g) =>
            g.members.some((m) => m.x === p.x && m.y === p.y),
          ),
      )
      .slice(skip);
  };
  const byGrain = owners
    .filter((o) => o !== "player")
    .sort((a, b) => grain(b) - grain(a) || a.localeCompare(b));
  const households = byGrain.length;
  const mouse = kept.find((k) => k.id === "mouse");
  if (mouse) {
    let nests = 0;
    for (const owner of byGrain) {
      if (nests >= Math.max(2, Math.round(households / 10))) break;
      if (random(seed, owner, "mice") > grain(owner) * 0.8) continue;
      // Along the far wall from the door, where the sacks are.
      const far = freeBeside(owner, 2);
      const cells = (far.length ? far : freeBeside(owner)).slice(0, 4);
      const count = 1 + Math.floor(random(seed, owner, "mice-count") * 2);
      const members = cells
        .slice(0, count)
        .map((p) => ({ ...p, direction: 1 as const }));
      if (!members.length) continue;
      (plan.fauna ??= []).push({
        id: `${site.id}-mice-${owner}`,
        speciesId: mouse.id,
        members,
        pos: pos(members[0]),
        home: pos(members[0]),
        homeRadius: 3,
        state: "forage",
        nextDecisionAt: 0,
        stride: 0,
        since: 0,
      } satisfies FaunaGroup);
      nests++;
    }
  }
  if (cat) {
    let cats = 0;
    for (const owner of byGrain) {
      if (cats >= Math.max(1, Math.round(households / 15))) break;
      if (random(seed, owner, "cat") > 0.15 + grain(owner) * 0.5) continue;
      const yard = freeBeside(owner)[0];
      if (!yard) continue;
      // The step in front of the door, where a caller would stand.
      const door = plan.work.get(owner)?.home;
      (plan.fauna ??= []).push({
        id: `${site.id}-cat-${owner}`,
        speciesId: cat.id,
        members: [{ ...yard, direction: 1 }],
        pos: pos(yard),
        home: pos(door ? { x: door.x, y: door.y + 1 } : yard),
        homeRadius: 12,
        state: "rest",
        nextDecisionAt: 0,
        stride: 0,
        since: 0,
        owner,
      } satisfies FaunaGroup);
      cats++;
    }
  }
  if (pack.setting?.characterRevision) {
    for (const actor of plan.actors) {
      if (actor.kind !== "human") continue;
      const lacksWork =
        (actor.role === "Herder" && !plan.work.get(actor.id)?.gateId) ||
        (actor.role === "Farmer" &&
          !plan.plots.some((p) => p.kind === "field" && p.owner === actor.id));
      if (lacksWork)
        Object.assign(
          actor,
          generateCharacter(
            pack.setting,
            seed,
            actor.id,
            actor.age ?? 34,
            characterContext?.livelihoods.some((l) => l.id === "gatherer") ? "Gatherer" : undefined,
          ),
        );
    }
  }
  // A composed town builds over the old common at the centre; its public
  // plot gathers at the square instead.
  for (const plot of plan.plots)
    if (
      plot.kind === "public" &&
      plan.solid.has(cellKey(plot.access.x, plot.access.y))
    )
      plot.access = { ...socialCenter };
  // A lot can still be rejected after a venue was assigned to it — wet
  // ground, no route to the door. Rather than chase each cause, anything the
  // settlement was meant to have and has not falls back to open ground, so a
  // venue never silently disappears from a place that wanted one.
  for (const venue of wanted) {
    // Open venues are attached later, against the gathering points, which do
    // not exist yet.
    if (venue.open) continue;
    if (plan.venues!.some((v) => v.venue.id === venue.id)) continue;
    const spot = plan.gatherings?.[0] ?? plan.places[0]?.entrance;
    if (spot) plan.venues!.push({ venue, pos: spot });
  }
  plan.diagnostics.timing!.buildings = Math.round(now() - tBuildings);
  // Routes through the territory are searched after the fields are cut, so
  // a field cell a road ended up on gives way to it.
  if (plan.fields) {
    // A route crosses a canal on a deck; one that only strays onto its line
    // for a few cells leaves the water open.
    const dry = (x: number, y: number) => {
      const n = cellKey(x, y);
      return plan.traffic.has(n) && !plan.canals?.has(n) && !plan.culverts?.has(n);
    };
    for (const k of plan.traffic) {
      plan.fields.delete(k);
      const [x, y] = k.split(",").map(Number);
      const crosses = (dry(x - 1, y) && dry(x + 1, y)) || (dry(x, y - 1) && dry(x, y + 1));
      const cut = plan.canals?.get(k);
      if (crosses && (cut === "dry" || cut === "wet") && plan.canals!.delete(k)) {
        plan.culverts?.add(k);
        // Whatever the road laid here, it crosses on a deck.
        plan.surface.set(k, "bridge");
      }
    }
  }
  // Every place gets a door, last, so nothing placed earlier lands on the cell
  // and the hole it punches in the wall survives the rest of the build.
  if (placed) {
    for (const place of plan.places) reserveBuilding(place.sprite, place, place.entrance);
    plan.objects = plan.objects.filter(object => {
      if (object.kind !== "tree" || object.pos.space !== "outside") return true;
      const envelope = treePlacementEnvelope(object.sprite, object.pos);
      // A compound's own tree was placed clear of its house's walls and roof.
      const near = object.id.includes("-compound-tree-") ? plan.built : buildingClearance;
      if (![...envelope.occupied, ...envelope.clearance].some(p =>
        near?.has(cellKey(p.x, p.y)) || cultivatedAt(plan, p.x, p.y))) return true;
      plan.solid.delete(cellKey(object.pos.x, object.pos.y));
      return false;
    });
  }
  // Platforms that stand within two cells of each other are one platform.
  for (const [k, spec] of [...(plan.plinths ?? [])]) {
    const [x, y] = k.split(",").map(Number);
    for (const gap of [1, 2]) {
      const far = plan.plinths!.get(cellKey(x + gap + 1, y));
      const between = Array.from({ length: gap }, (_, n) => cellKey(x + 1 + n, y));
      if (far?.face !== spec.face || far.rise !== spec.rise || between.some((b) => plan.plinths!.has(b) || plan.solid.has(b) || plan.lanes?.has(b))) continue;
      for (const b of between) plan.plinths!.set(b, { face: spec.face, rise: spec.rise });
      break;
    }
  }
  for (const place of plan.places) {
    place.baselineYear ??= pack.setting?.year ?? 0;
    place.condition ??= 1;
    for (const p of buildingArtCells(place.sprite, place))
      plan.placement.clearance.add(cellKey(p.x, p.y));
    // The door the art paints, where the step in front of it is clear;
    // otherwise the wall beside the street entrance.
    const painted = paintedDoor(place);
    if (painted) {
      const step = { x: painted.x, y: painted.y + 1 };
      const inOther = plan.places.some((o) => o !== place && step.x >= o.x && step.x < o.x + o.w && step.y >= o.y && step.y < o.y + o.h);
      // The entrance is where a visitor stands: the step in front of the door.
      if (!inOther && !plan.solid.has(cellKey(step.x, step.y)) &&
        route(place.entrance, step, (p) => plan.solid.has(cellKey(p.x, p.y)) ? Infinity : 1,
          { maxNodes: 1024, bounds: { x: place.x - 12, y: place.y - 12, w: place.w + 24, h: place.h + 24 } }).status === "found")
        (place.door = painted), (place.entrance = step);
    }
    // The stair comes down off the platform straight out from the door.
    let foot = place.entrance.y;
    if (plan.plinths?.has(cellKey(place.entrance.x, foot))) {
      while (plan.plinths.has(cellKey(place.entrance.x, foot + 1))) foot++;
      plan.plinths.get(cellKey(place.entrance.x, foot))!.steps = true;
    }
    const level = plan.groundLevels?.get(cellKey(place.x, place.y));
    if (level !== undefined) gradeGround({ ...place.entrance, w: 1, h: 1 }, level);
    if (roofless(place)) continue;
    const door = makeDoor(place);
    plan.solid.delete(cellKey(door.pos.x, door.pos.y));
    plan.objects.push(door);
  }
  const access = new Set(plan.plots.map((p) => cellKey(p.access.x, p.access.y)));
  clearDoorsteps(plan.objects, plan.places, (x, y) => access.has(cellKey(x, y)) || plan.solid.has(cellKey(x, y)) || sample(x, y).water < 4);
  for (const plot of plan.plots) {
    plot.baselineYear ??= pack.setting?.year ?? 0;
    plot.state ??= "used";
  }
  for (const object of plan.objects) {
    if (object.kind === "tree") {
      claimEnvelope(
        plan.placement,
        treePlacementEnvelope(object.sprite, object.pos),
      );
      continue;
    }
    if (object.prop)
      claimEnvelope(plan.placement, {
        occupied:
          propDefs[object.prop]?.solid && !object.broken && !object.seasons ? [object.pos] : [],
        access: [],
        clearance: propVisualCells(object.prop, object.pos, object.sprite),
      });
  }
  /** Leftover ground a cell or two wide between a yard and a street is not a
   * lot; drawn as one it reads as a stray stripe. It joins the yard beside it,
   * or failing that the street. */
  function absorbVacantStrips() {
    const vacant = (x: number, y: number) => plan.pavement?.get(cellKey(x, y)) === "vacant";
    const run = (x: number, y: number, dx: number, dy: number) => {
      let n = 1;
      for (const s of [1, -1])
        for (let i = 1; i <= 2 && vacant(x + dx * i * s, y + dy * i * s); i++) n++;
      return n;
    };
    const change = new Map<string, string>();
    for (const [k, role] of plan.pavement ?? []) {
      if (role !== "vacant") continue;
      const [x, y] = k.split(",").map(Number);
      if (run(x, y, 1, 0) > 2 && run(x, y, 0, 1) > 2) continue;
      const sides = N4.map(([dx, dy]) => cellKey(x + dx, y + dy)).filter((n) =>
        plan.surface.has(n) && !plan.solid.has(n) && plan.pavement?.get(n) !== "vacant" &&
        ["yard", "court", "footway", undefined].includes(plan.pavement?.get(n)));
      const from = sides.find((n) => plan.pavement?.get(n) === "yard") ?? sides[0];
      if (from) change.set(k, from);
    }
    for (const [k, from] of change) {
      plan.surface.set(k, plan.surface.get(from)!);
      const role = plan.pavement?.get(from);
      if (role) plan.pavement!.set(k, role);
      else plan.pavement!.delete(k);
      const stone = plan.streetSurfaces?.get(from);
      if (stone) plan.streetSurfaces!.set(k, stone);
      else plan.streetSurfaces?.delete(k);
    }
  }
  /** The small things of a street, each where it belongs: the name sign,
   * hydrant, post box and telephone at corners, meters along the parked
   * cars, the rest thinly along the kerb, a board by some shop doors. None
   * is solid: the walk stays a walk. */
  function kerbFixtures(kit: NonNullable<typeof kerb>, plazaKit?: import("../../content/settlements/plaza").PlazaKit) {
    const taken = new Set(plan.objects.filter((o) => o.pos.space === "outside").map((o) => cellKey(o.pos.x, o.pos.y)));
    const doors = new Set(plan.places.flatMap((p) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => cellKey(p.entrance.x + dx, p.entrance.y + dy))));
    const stand = (sprite: string | undefined, name: string, x: number, y: number, clear = 1) => {
      const k = cellKey(x, y);
      const role = plan.pavement?.get(k);
      // The paved tree strip of a main street is part of its walk.
      if (!sprite || aisles.has(k) || !(role === "footway" || (role === "verge" && plan.surface.get(k) === "paving")) || plan.solid.has(k) || doors.has(k)) return false;
      for (let dy = -clear; dy <= clear; dy++)
        for (let dx = -clear; dx <= clear; dx++) if (taken.has(cellKey(x + dx, y + dy))) return false;
      taken.add(k);
      const prop = kerbProp(sprite);
      plan.objects.push({ id: `${site.id}-kerb-${x}-${y}`, name, kind: prop && propDefs[prop].container ? "container" : "monument", prop, sprite, pos: pos({ x, y }), inventory: {}, claim: "landscape" });
      return true;
    };
    for (const j of plan.junctions ?? []) {
      if (j.approaches.length < 3) continue;
      const main = j.approaches.some((a) => a.span >= 6);
      const corner = (n: number, d: number) => [[j.x - d, j.y - d], [j.x + j.w - 1 + d, j.y - d], [j.x - d, j.y + j.h - 1 + d], [j.x + j.w - 1 + d, j.y + j.h - 1 + d]][n] as [number, number];
      const at = (n: number, sprite: string | undefined, name: string) => stand(sprite, name, ...corner(n, 2)) || stand(sprite, name, ...corner(n, 1));
      if (main || rand("kerb-sign", j.x, j.y) < 0.5) at(0, kit.nameSign, "Street sign");
      if (rand("kerb-hydrant", j.x, j.y) < 0.35) at(3, kit.hydrant, "Fire hydrant");
      if (main && rand("kerb-post", j.x, j.y) < 0.45) at(1, kit.postBox, "Post box") || at(2, kit.postBox, "Post box");
      if (main && rand("kerb-phone", j.x, j.y) < 0.3) at(2, kit.phone, "Public telephone");
    }
    const total = kit.scatter.reduce((n, [, w]) => n + w, 0);
    // A street with no marked carriageway still has a kerb: the walk's edge
    // against the roadway's own stone.
    const roadway = (n: string) => roads.has(n) && !plan.pavement!.has(n) && plan.surface.get(n) === "paving";
    for (const [k, role] of [...plan.pavement!]) {
      if (role !== "footway" && role !== "verge") continue;
      const [x, y] = k.split(",").map(Number);
      const beside = N4.map(([dx, dy]) => cellKey(x + dx, y + dy));
      const lane = beside.map((n) => plan.lanes?.get(n)).find(Boolean);
      if (!lane) {
        if (beside.some(roadway) && total && rand("kerb-scatter", x, y) < 0.03) {
          let pick = rand("kerb-kind", x, y) * total;
          const [sprite] = kit.scatter.find(([, w]) => (pick -= w) < 0) ?? kit.scatter[0];
          stand(sprite, kerbName(sprite), x, y);
        }
        continue;
      }
      if (lane.junction || lane.toJunction !== undefined) continue;
      const along = lane.axis === "x" ? x : y;
      const r = rand("kerb-scatter", x, y);
      if (lane.tram && kit.tramStop && ((along % 26) + 26) % 26 === 4) {
        stand(kit.shelter && r < 0.4 ? kit.shelter : kit.tramStop, "Tram stop", x, y, 1);
        continue;
      }
      if (kit.meter && lane.marks.parking && lane.span >= 6) {
        if (((along % STALL) + STALL) % STALL === 0) stand(kit.meter, "Parking meter", x, y, 0);
        continue;
      }
      if (lane.span >= 5 && r < 0.02)
        stand(r < 0.008 ? kit.shelter ?? (lane.tram ? kit.tramStop ?? kit.busStop : kit.busStop) : lane.tram ? kit.tramStop ?? kit.busStop : kit.busStop, lane.tram ? "Tram stop" : "Bus stop", x, y, 2);
      else if (total && r < (lane.span >= 5 ? 0.05 : 0.025)) {
        let pick = rand("kerb-kind", x, y) * total;
        const [sprite] = kit.scatter.find(([, w]) => (pick -= w) < 0) ?? kit.scatter[0];
        stand(sprite, kerbName(sprite), x, y);
      }
    }
    if (kit.board)
      for (const p of plan.places) {
        if (p.access !== "public" || rand("kerb-board", p.x, p.y) > 0.35) continue;
        const e = p.entrance, k = cellKey(e.x + 1, e.y);
        if (plan.solid.has(k) || taken.has(k) || plan.surface.get(k) !== "paving" || plan.lanes?.has(k)) continue;
        taken.add(k);
        plan.objects.push({ id: `${p.id}-board`, name: "Shop board", kind: "monument",
          sprite: kit.board[Math.floor(rand("kerb-board-kind", p.x, p.y) * kit.board.length)], pos: pos({ x: e.x + 1, y: e.y }), inventory: {}, claim: "landscape" });
      }
    // Sidewalk cafe seating outside cafes, bakeries, taverns and arcade storefronts
    // wherever the pavement leaves a clear walk past the tables.
    if (plazaKit?.terrace.length && industrialAge) {
      const cafeStorefront = (p: Place) => {
        const art = shopArt(p.sprite);
        if (art && /^(cafe|pub|eatery|bakery|diner)$/.test(art)) return 1;
        if (/^mod-(porteno|habana|cornertavern|pub|diner)-/.test(p.sprite)) return 1;
        if (/caf[eé]|confiter|coffee|bistro|bakery|tea|pub|tavern|bar\b|eatery|diner/i.test(p.name)) return 0.75;
        return 0;
      };
      for (const p of plan.places) {
        if (p.access !== "public") continue;
        const odds = cafeStorefront(p);
        if (!odds || rand("sidewalk-terrace", p.x, p.y) >= odds) continue;
        const e = p.entrance;
        // Only along south-facing street fronts where tables sit under the front awning.
        if (e.y !== p.y + p.h) continue;
        const spots = [e.x + 3, e.x + 6, e.x - 3].filter((x) => x >= p.x + 1 && x <= p.x + p.w - 2);
        let placed = 0;
        for (const x of spots) {
          if (placed >= 2) break;
          const ok = [-1, 0, 1].every((dx) => {
            const k = cellKey(x + dx, e.y), front = cellKey(x + dx, e.y + 1);
            return !plan.solid.has(k) && !taken.has(k) && !doors.has(k) && !plan.lanes?.has(k) &&
              plan.surface.get(k) === "paving" && plan.surface.get(front) === "paving" && !plan.lanes?.has(front);
          });
          if (!ok) continue;
          const n = plazaKit.terrace.length;
          const piece = plazaKit.terrace[(((p.x + p.y + placed) % n) + n) % n];
          for (const dx of [-1, 0, 1]) taken.add(cellKey(x + dx, e.y));
          plan.objects.push({
            id: `${p.id}-terrace-${placed++}`,
            name: piece.label,
            kind: "monument",
            sprite: piece.sprite,
            pos: pos({ x, y: e.y }),
            inventory: {},
            claim: "landscape",
          });
        }
      }
    }
  }
  /** Bicycles and motorcycles where their riders left them: by a door, at a
   * rack, and for sale outside the one shop that deals in them, which keeps a
   * pump by its door. Once there were machines built for it, somewhere to jump. */
  function parkCycles() {
    const s = pack.setting;
    if (!s) return;
    const region = modernity(s).id, motor = modernity(s).motor;
    if (!cycleKindsFor(s.year, region, motor).length) return;
    const taken = new Set(plan.objects.filter((o) => o.pos.space === "outside").map((o) => cellKey(o.pos.x, o.pos.y)));
    const free = (x: number, y: number) => {
      const k = cellKey(x, y);
      return !plan.solid.has(k) && !taken.has(k) && !plan.lanes?.has(k) && plan.surface.get(k) !== "water" && dry({ x, y, w: 1, h: 1 }, false);
    };
    const park = (x: number, y: number, extra: Partial<WorldObject> = {}, want?: "pedal" | "motor") => {
      const look = cycleLookFor(s.year, region, `${seed}:${site.id}:${x},${y}`, motor, want);
      if (!look || !free(x, y)) return false;
      taken.add(cellKey(x, y));
      const noun = cycleLabel(look);
      plan.objects.push({ id: `${site.id}-cycle-${x}-${y}`, name: noun[0].toUpperCase() + noun.slice(1), kind: "monument", sprite: "cycle", cycle: look, pos: pos({ x, y }), inventory: {}, claim: "landscape", ...extra });
      return true;
    };
    const stand = (sprite: string, prop: string, name: string, x: number, y: number) => {
      taken.add(cellKey(x, y));
      plan.objects.push({ id: `${site.id}-${prop}-${x}-${y}`, name, kind: "monument", prop, sprite, pos: pos({ x, y }), inventory: {}, claim: "landscape" });
    };
    const lowCountries = region === "western-europe" && s.lon >= 3 && s.lon <= 13 && s.lat >= 50.5 && s.lat <= 58;
    const everyday = ["east-asia", "south-asia", "southeast-asia", "japan"].includes(region) && s.year >= 1930;
    const keen = s.year < 1890 ? 0.06 : lowCountries ? 0.45 : everyday ? 0.4 : s.year < 1920 ? 0.12 : 0.2;
    for (const o of [...plan.objects]) {
      if (!/bike-rack/.test(o.sprite)) continue;
      for (const dx of [-1, 0, 1]) if (rand("cycle-rack", o.pos.x + dx, o.pos.y) < 0.65) park(o.pos.x + dx, o.pos.y, {}, "pedal");
    }
    for (const p of plan.places) {
      if (rand("cycle-door", p.x, p.y) > keen) continue;
      const e = p.entrance;
      park(e.x - 1, e.y) || park(e.x + 2, e.y) || park(e.x - 2, e.y);
      // Where everyone rides there is a second machine at many doors.
      if ((everyday || lowCountries) && rand("cycle-door-2", p.x, p.y) < 0.5) park(e.x + 3, e.y) || park(e.x - 3, e.y);
    }
    // A shop and nothing grander; a general dealer's before a jeweller's or a baker's.
    const fronts = plan.places.filter((p) => p.access === "public" && !p.institution && /\bshop$/i.test(p.name) && free(p.entrance.x - 1, p.entrance.y) && free(p.entrance.x + 2, p.entrance.y) && free(p.entrance.x + 4, p.entrance.y));
    const general = fronts.filter((p) => /^(trader|shopkeeper|dealer|merchant|storekeeper|ironmonger)/i.test(p.name));
    const shops = general.length ? general : fronts;
    if (s.year >= 1890 && plan.places.length >= 10 && shops.length) {
      const shop = shops.reduce((a, b) => (rand("cycle-shop", a.x, a.y) < rand("cycle-shop", b.x, b.y) ? a : b));
      const e = shop.entrance;
      shop.name = s.year >= motor + 15 && rand("cycle-shop-kind", shop.x) < 0.3 ? "Cycle and motor works" : "Bicycle shop";
      shop.description = "Bicycles sold and mended. A pump stands by the door for anyone's tyres.";
      stand(`study-propb-bike-pump-${s.year >= 1990 ? 0 : 1}`, "bikePump", "Bicycle pump", e.x - 1, e.y);
      for (const dx of [2, 4, 6]) {
        const look = cycleLookFor(s.year, region, `${seed}:${site.id}:${e.x + dx},${e.y}`, motor);
        park(e.x + dx, e.y, { owner: shop.owner, price: look && CYCLE_SPECS[look.kind].motor ? 90 : 18 });
      }
    }
    if (s.year < 1972) return;
    // A line of jumps on open ground: up one, three cells of air, down, and on to the next.
    const open = (x: number, y: number) => free(x, y) && !roads.has(cellKey(x, y)) && !plan.pavement?.has(cellKey(x, y)) && !plan.places.some((p) => x >= p.x - 1 && x <= p.x + p.w && y >= p.y - 1 && y <= p.y + p.h + 1);
    let lines = 0;
    for (const p of [...plan.places].sort((a, b) => rand("cycle-jumps", a.x, a.y) - rand("cycle-jumps", b.x, b.y))) {
      for (const [ox, oy] of [[-14, 2], [p.w + 3, 2], [0, p.h + 5], [0, -6]]) {
        const x0 = p.x + ox, y0 = p.y + oy;
        let clear = true;
        for (let x = x0; x <= x0 + 11 && clear; x++) for (const dy of [-1, 0, 1]) if (!open(x, y0 + dy)) { clear = false; break; }
        if (!clear) continue;
        const paved = plan.surface.get(cellKey(x0, y0)) === "paving";
        for (const dx of [2, 7]) stand(`study-propb-bike-ramp-${paved ? 1 : 0}`, "bikeRamp", "Jump", x0 + dx, y0);
        lines++;
        break;
      }
      if (lines >= (plan.places.length > 40 ? 2 : 1)) break;
    }
  }
  /** Paved infill laid across a terrace step was drawn as a staircase through
   * the stones. Grade each piece to the street it opens off, so the bank
   * falls at its edge instead. */
  function levelAprons() {
    const tier = (k: string) => {
      const [x, y] = k.split(",").map(Number);
      return plan.groundLevels?.get(k) ?? Math.round(sample(x, y).elevation / 14);
    };
    const loose = (k: string) => plan.surface.get(k) === "paving" && !plan.solid.has(k) &&
      ["apron", "court", "yard"].includes(plan.pavement?.get(k) ?? "");
    const seen = new Set<string>();
    const commonest = (m: Map<number, number>) => [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
    for (const k of plan.surface.keys()) {
      if (seen.has(k) || !loose(k)) continue;
      const part = [k], tiers = new Map<number, number>(), off = new Map<number, number>();
      seen.add(k);
      for (let i = 0; i < part.length; i++) {
        const t = tier(part[i]);
        tiers.set(t, (tiers.get(t) ?? 0) + 1);
        const [x, y] = part[i].split(",").map(Number);
        for (const [dx, dy] of N4) {
          const n = cellKey(x + dx, y + dy);
          if (loose(n)) {
            if (!seen.has(n)) seen.add(n), part.push(n);
          } else if (plan.surface.get(n) === "paving") {
            const u = tier(n);
            off.set(u, (off.get(u) ?? 0) + 1);
          }
        }
      }
      const levels = [...tiers.keys()];
      // Only a single step; grading through two would raise a wall.
      if (levels.length < 2 || Math.max(...levels) - Math.min(...levels) > 1) continue;
      const level = commonest(off) ?? commonest(tiers)!;
      plan.groundLevels ??= new Map();
      for (const c of part) plan.groundLevels.set(c, level);
    }
  }
  /** Before the industrial age stone went where the traffic went: the
   * carriageway, the walk along its fronts, a square. Courts, back ground and
   * paved-over pockets were beaten earth, so the streets read as streets. */
  /** The palette is the town's one answer to what is paved. Earlier passes
   * lay streets, squares and yards as they go; this reads each cell's use
   * from its role and rank and gives it the palette's stone or earth. */
  function resolveGround() {
    const draw = { main: stone, local: localSurface, lane: laneSurface, square: squareStone, footway: footwaySurface };
    const paved = (s?: string): s is StreetMaterial => !!s && s !== "earth";
    // An earth street stays a street, drawn as worn soil; back ground is plain dirt.
    const lay = (k: string, s?: string, street = false) => {
      if (paved(s) || street) {
        plan.surface.set(k, "paving");
        plan.streetSurfaces!.set(k, paved(s) ? s : "earth");
      } else {
        plan.surface.set(k, "dirt");
        plan.streetSurfaces?.delete(k);
      }
    };
    const back = new Set<Pavement>(["yard", "vacant"]);
    const way = new Map<string, string | undefined>();
    const walks: string[] = [];
    for (const [k, t] of plan.surface) {
      if (t !== "paving" && t !== "dirt") continue;
      const [x, y] = k.split(",").map(Number);
      if (Math.hypot(x - c.x, y - c.y) > profile.radius) continue;
      const role = plan.pavement?.get(k), rank = ranks.get(k) ?? 0;
      if (rank >= 10) continue;
      if (role === "footway") walks.push(k);
      // Open ground in earth is the streets' own trodden earth, not a patch of its own.
      else if (role === "square") lay(k, draw.square, true);
      else if (role === "court" && t === "paving") lay(k, plan.streetSurfaces?.get(k) ?? draw.square, true);
      // A doorstep is paved like the walk it opens onto.
      else if (role === "apron") { if (t === "paving") lay(k, draw.footway); }
      // A town that paves its walks leaves its back ground as laid; earth there reads as a hole.
      // A town that paves its walks leaves its back ground as laid; earth there reads as a hole.
      else if (role && back.has(role)) { if (t === "paving" && !paved(draw.footway)) lay(k, "earth"); }
      else if (role === "lane" || (!role && rank === 6)) way.set(k, draw.lane);
      else if (!role && (rank === 7 || rank === 8)) way.set(k, rank === 8 || mains.has(k) ? draw.main : draw.local);
    }
    for (const [k, s] of way) lay(k, s, true);
    // No footway of its own: the house fronts the street, whatever it is.
    for (const k of walks) {
      if (paved(draw.footway)) { lay(k, draw.footway); continue; }
      const [x, y] = k.split(",").map(Number);
      let near: string | undefined;
      for (let d = 1; d <= 3 && near === undefined; d++)
        for (const [dx, dy] of N4) {
          const n = cellKey(x + dx * d, y + dy * d);
          if (way.has(n)) { near = n; break; }
        }
      lay(k, near && way.get(near), !!near);
    }
  }
  /** A working port has a street along its water: the ground between the last
   * houses and the quay's own apron is laid with the quay's setts, whatever
   * angle the shore runs at, and lit. */
  function quayStreet() {
    const buried = new Set(plan.plots.filter((p) => p.kind !== "public" || p.precinct).flatMap((p) => {
      const out: string[] = [];
      eachCell(p, (x, y) => out.push(cellKey(x, y)));
      return out;
    }));
    const open = new Set<Pavement | undefined>([undefined, "footway", "vacant", "yard", "verge"]);
    const lamp = lampFor(pack), lamps: Point[] = [];
    const reach = Math.ceil(profile.radius);
    for (let y = c.y - reach; y <= c.y + reach; y++)
      for (let x = c.x - reach; x <= c.x + reach; x++) {
        const k = cellKey(x, y), water = sample(x, y).water;
        if (water < QUAY_APRON - 0.75 || water >= QUAY_STREET || Math.hypot(x - c.x, y - c.y) > profile.radius || plan.solid.has(k) ||
          plan.lanes?.has(k) || buried.has(k) || plan.fields?.has(k) || plan.tracks?.has(k) || !open.has(plan.pavement?.get(k))) continue;
        plan.surface.set(k, "paving");
        plan.streetSurfaces!.set(k, "sett");
        plan.pavement!.set(k, "apron");
        plan.earth?.delete(k);
        plan.streetGeometry?.delete(k);
        if (water > 5 && water < 6 && lamp.sprite && !plan.reserved.has(k) && lamps.every((o) => Math.hypot(o.x - x, o.y - y) >= 14)) {
          lamps.push({ x, y });
          plan.objects.push({ id: `${site.id}-quay-lamp-${x}-${y}`, name: lamp.label, kind: "monument", sprite: lamp.sprite, pos: pos({ x, y }), inventory: {}, claim: "landscape" });
          plan.solid.add(k);
        }
        plan.reserved.add(k);
      }
  }
  /** The tracks a town's works were first reached by are older than its
   * streets: where a street has since been laid over one, the track is gone. */
  function clearTracks() {
    const street = new Set<string>();
    for (const r of plan.roads) if (/-(street|old)-\d/.test(r.id)) roadCells(r, (x, y) => street.add(cellKey(x, y)));
    plan.roads = plan.roads.flatMap((r) => {
      if (r.kind !== "path" || !/-(worksite|waterfront)-/.test(r.id)) return [r];
      const runs: Point[][] = [[]];
      for (const p of r.points) {
        if (!street.has(cellKey(p.x, p.y))) runs.at(-1)!.push(p);
        else if (runs.at(-1)!.length) {
          // One cell onto the street, so the track still joins it.
          runs.at(-1)!.push(p);
          runs.push([]);
        }
      }
      return runs.filter((points) => points.length > 1)
        .map((points, i) => ({ ...r, id: i ? `${r.id}-${i}` : r.id, points, cost: points.length }));
    });
  }
  /** A neighbourhood street is laid toward an anchor before any house; where
   * no house, work spot or other road came to it, the tail runs out in grass. */
  function pruneStubs() {
    const used = new Set<string>();
    const mark = (p: Point, reach: number) => {
      for (let dy = -reach; dy <= reach; dy++)
        for (let dx = -reach; dx <= reach; dx++) used.add(cellKey(p.x + dx, p.y + dy));
    };
    for (const b of plan.places) {
      mark(b.entrance, 2);
      eachCell({ x: b.x - 1, y: b.y - 1, w: b.w + 2, h: b.h + 2 }, (x, y) => used.add(cellKey(x, y)));
    }
    for (const w of plan.work.values()) for (const p of [w.work, w.water, w.social]) mark(p, 2);
    for (const k of plan.fields?.keys() ?? []) used.add(k);
    const stubs = plan.roads.filter((r) => r.kind !== "bridge" && /-neighborhood\d+$/.test(r.id));
    for (const road of stubs) {
      const others = new Set<string>();
      for (const r of plan.roads) if (r !== road) roadCells(r, (x, y) => others.add(cellKey(x, y)));
      const near = (p: Point) => {
        for (let dy = -road.width - 1; dy <= road.width + 1; dy++)
          for (let dx = -road.width - 1; dx <= road.width + 1; dx++) {
            const k = cellKey(p.x + dx, p.y + dy);
            if (used.has(k) || others.has(k)) return true;
          }
        return false;
      };
      // The anchor is whichever end nothing reached.
      const tailAtEnd = !near(road.points.at(-1)!);
      if (!tailAtEnd && near(road.points[0])) continue;
      const pts = tailAtEnd ? [...road.points].reverse() : [...road.points];
      let cut = 0;
      while (cut < pts.length - 1 && !near(pts[cut])) cut++;
      if (!cut) continue;
      const kept = pts.slice(cut);
      const drop = new Set<string>();
      roadCells({ ...road, points: pts.slice(0, cut + 1) }, (x, y) => drop.add(cellKey(x, y)));
      // A court laid round the anchor goes with it.
      const end = pts[0];
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) {
          const k = cellKey(end.x + dx, end.y + dy);
          if (roads.has(k) && !centers.has(k)) drop.add(k);
        }
      road.points = tailAtEnd ? kept.reverse() : kept;
      const keep = new Set(others);
      if (road.points.length > 1) roadCells(road, (x, y) => keep.add(cellKey(x, y)));
      else plan.roads.splice(plan.roads.indexOf(road), 1);
      for (const k of drop) {
        if (keep.has(k) || used.has(k) || plan.solid.has(k)) continue;
        roads.delete(k);
        centers.delete(k);
        ranks.delete(k);
        plan.surface.delete(k);
        plan.pavement?.delete(k);
        plan.streetSurfaces?.delete(k);
      }
    }
  }
  // The tree a place keeps on purpose: by its well or meeting ground, and at
  // its sanctuary. Herders and bands move on before one is theirs.
  if (!urban && !(camp && /mobile|nomadic/.test(camp.mode))) {
    const plant = (near: Point, role: "common" | "shrine") => {
      const sprite = landmarkTree(pack.setting, role);
      if (!sprite) return;
      const spots: Point[] = [];
      // A wide crown needs to look further out for room.
      const reach = 8 + Math.ceil(crownRadius(sprite));
      for (let dy = -reach; dy <= reach; dy++)
        for (let dx = -reach; dx <= reach; dx++)
          if (Math.hypot(dx, dy) >= 3 && Math.hypot(dx, dy) <= reach) spots.push({ x: near.x + dx, y: near.y + dy });
      const score = (p: Point) => Math.hypot(p.x - near.x, p.y - near.y) + rand("landmark", role, p.x, p.y) * 3;
      spots.sort((a, b) => score(a) - score(b));
      for (const at of spots) {
        const k = cellKey(at.x, at.y);
        if (roads.has(k) || plan.reserved.has(k) || plan.solid.has(k) || sample(at.x, at.y).water < 4) continue;
        const envelope = treePlacementEnvelope(sprite, at);
        if ([...envelope.occupied, ...envelope.clearance].some((p) => {
          const q = cellKey(p.x, p.y);
          return plan.built?.has(q) || plan.placement.occupied.has(q) || plan.placement.access.has(q) ||
            plan.placement.clearance.has(q) || cultivatedAt(plan, p.x, p.y);
        })) continue;
        plan.solid.add(k);
        claimEnvelope(plan.placement, envelope);
        (plan.landmarks ??= new Map()).set(k, sprite);
        return;
      }
    };
    plant(c, "common");
    const sanctuary = plan.places.find((p) => p.claim.startsWith("religious-"));
    if (sanctuary) plant({ x: sanctuary.x + (sanctuary.w >> 1), y: sanctuary.y + sanctuary.h }, "shrine");
  }
  if (organic && !urban) pruneStubs();
  if (urban) absorbVacantStrips();
  tidyGround(plan, roads, motorAge);
  // Paved pockets belong to a town that paves its walks; elsewhere ground off the street is earth.
  const pavesWalks = !!footwaySurface && footwaySurface !== "earth" && footwaySurface !== "plank";
  if (palette) stepGround(plan, roads, seed, motorAge || pavesWalks ? infillStone(palette) : undefined, pavesWalks ? squareStone : undefined);
  if (urban && fabric.streetWall) clearTracks();
  if (palette && urban && !motorAge) resolveGround();
  if (urban && profile.paved && pack.setting && docklands(pack.setting)) quayStreet();
  levelAprons();
  // The gate, the hall and the paving between them share one terrace.
  for (const ground of precinctGrounds) {
    const { x, y } = ground.street;
    const level = plan.groundLevels?.get(cellKey(x, y)) ?? Math.round(sample(x, y).elevation / 14);
    gradeGround(ground, level);
    gradeGround(ground.approach, level);
  }
  if (kerb) kerbFixtures(kerb, kit);
  parkCycles();
  // A city built up along its streets graded them: streets and blocks one
  // step off the centre's level are brought to it, so no bank crosses a road.
  if ((motorAge || fabric.streetWall) && urban) {
    const base = Math.round(sample(c.x, c.y).elevation / 14);
    plan.groundLevels ??= new Map();
    for (const k of new Set([...plan.groundLevels.keys(), ...plan.pavement!.keys(), ...(plan.lanes?.keys() ?? []), ...roads])) {
      const [x, y] = k.split(",").map(Number);
      if (Math.hypot(x - c.x, y - c.y) > profile.radius) continue;
      const own = plan.groundLevels.get(k) ?? Math.round(sample(x, y).elevation / 14);
      if (Math.abs(own - base) === 1) plan.groundLevels.set(k, base);
    }
  }
  footTraffic(plan.roads);
  const tRoutines = now();
  const setting=pack.setting, marketKind=setting && squareMarket(setting,site.namedId ?? (site.home ? setting.placeId : undefined));
  if(setting && marketKind && (site.home || site.namedId || profile.plaza==="market")){
    const market=markets[marketKind], id=site.id+"-market-square";
    const anchor=marketKind==="cloth" && plan.anchorage ? plan.anchorage.store : c;
    const points:Point[]=[];
    for(let radius=0;radius<=18;radius++)for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
      if(Math.max(Math.abs(x),Math.abs(y))===radius)points.push({x:anchor.x+x,y:anchor.y+y});
    }
    const publicCell=(p:Point)=>["square","court"].includes(plan.pavement?.get(cellKey(p.x,p.y)) ?? "");
    const occupied=new Set<string>();
    for(const o of plan.objects){
      if(o.pos.space!=="outside" || Math.hypot(o.pos.x-anchor.x,o.pos.y-anchor.y)>35)continue;
      for(const p of o.prop ? propVisualCells(o.prop,o.pos,o.sprite) : spriteVisualCells(o.sprite,o.pos))
        occupied.add(cellKey(p.x,p.y));
    }
    const free=(p:Point)=>{const k=cellKey(p.x,p.y);return !plan.solid.has(k) && !occupied.has(k) &&
      !plan.placement.clearance.has(k) && sample(p.x,p.y).water>3;};
    const stalls=plan.objects.filter(o=>o.prop==="marketCounter" && !o.shopSupply && !o.quayStock);
    const near=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.y-q.y);
    const frontage=(p:Point)=>publicCell(p) || stalls.some(o=>near(p,o.pos)<9);
    const roomy=(p:Point)=>{
      for(let dy=-1;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)if(!free({x:p.x+dx,y:p.y+dy}))return false;
      return true;
    };
    const boardAt=points.find(p=>roomy(p) && frontage(p)) ?? points.find(roomy) ??
      points.find(p=>free(p) && free({x:p.x,y:p.y+1}));
    if(boardAt){
      keepOpen({x:boardAt.x,y:boardAt.y+1});
      const counter:WorldObject={id,kind:"monument",prop:"marketCounter",sprite:stallFor(pack,1,marketKind==="cloth" ? 5 : 0).sprite,
        pos:pos(boardAt),name:market.name,inventory:{}};
      plan.objects.push(counter);plan.solid.add(cellKey(boardAt.x,boardAt.y));
      const court={x:boardAt.x-4,y:boardAt.y-1,w:9,h:6};
      if(dry(court,false,court,true)){
        gradeGround(court,undefined,true);
        eachCell(court,(x,y)=>{const k=cellKey(x,y);if(!plan.solid.has(k) && !plan.surface.has(k))paint({x,y,w:1,h:1},profile.paved ? "paving" : "dirt",false);});
      }
      const dock=plan.objects.find(o=>o.lighterage?.site===site.id)?.lighterage;
      const store=dock && ((marketKind==="cloth" && dock.cargo==="cloth") || (marketKind==="corn" && dock.cargo==="grain")) ?
        plan.objects.find(o=>o.id===dock.store) : undefined;

      counter.market={kind:marketKind,store:store?.id};
      counter.name=market.name;counter.kind="monument";delete counter.sells;
      counter.description=marketKind==="corn" ? "Growers sell grain by the sack. Drovers bring sheep and cattle here to meet the dealers." :
        marketKind==="dojima" ? "Brokers buy and sell bills that can be exchanged for rice from the warehouses." : "Merchants price bolts of cloth and measures of pepper at this counter.";
      const stock=store ?? counter;
      for(const l of market.listings)if(!l.animal && stock.inventory[l.id]===undefined)
        stock.inventory[l.id]=l.id==="pepper" ? 4 : l.id==="cloth-bolt" ? 5 : 16;
      const arriving=marketKind==="cloth" ? "pepper" : "grain";
      if(!store || marketKind==="cloth")stock.consignment={item:arriving,days:marketKind==="corn" ? 7 : 4,units:8};
      const stands:Point[]=[];
      for(let r=1;r<=5;r++)for(let dy=r;dy>=-r;dy--)for(let dx=-r;dx<=r;dx++){
        const at={x:boardAt.x+dx,y:boardAt.y+dy};
        if(Math.max(Math.abs(dx),Math.abs(dy))===r && free(at) && !aisles.has(cellKey(at.x,at.y)))stands.push(at);
      }
      for(const [i,l] of market.listings.entries()){
        const want={x:boardAt.x+[-3,0,3][i],y:boardAt.y+1};
        stands.sort((a,b)=>near(a,want)-near(b,want));const at=stands.shift();if(!at)break;
        const desk=counter.id+"-market-desk-"+i;
        const actor=person(seed,setting,desk,l.trade,l.desk,random(seed,desk,"sex")<.28 ? "female" : "male",31+i*6,at,0);
        delete actor.wayfarer;
        actor.activity=l.animal ? "Taking bids on livestock" : "Calling prices at the market";
        plan.actors.push(actor);
        plan.work.set(desk,{home:at,work:at,water:at,social:at,label:actor.activity,offset:0});
      }
      if(marketKind==="corn") for(const [i,speciesId] of ["sheep","sheep","cattle","cattle"].entries()){
        const want={x:boardAt.x+[-4,-2,2,4][i],y:boardAt.y+4};
        stands.sort((a,b)=>near(a,want)-near(b,want));const at=stands.shift();if(!at)break;
        (plan.fauna??=[]).push({id:counter.id+"-stock-"+i,market:counter.id,owner:counter.id,speciesId,members:[{...at,direction:([2,1,0,3] as const)[i]}],
          pos:pos(at),home:pos(at),homeRadius:1,state:"idle",nextDecisionAt:0,since:0,stride:0});
      }
    }
  }
  const applyMonasticActor = (a: Actor, mon: NonNullable<ReturnType<typeof monasticProfile>>, idx: number, hospital?: Place) => {
    const role = a.guard ? (mon.roles.find((r) => /gate|bell/i.test(r)) ?? monasticRoleAt(mon.id, idx, seed, a.id))
      : monasticRoleAt(mon.id, idx, seed, a.id);
    const age = a.age ?? (20 + Math.floor(random(seed, "monastic-age", a.id) * 48));
    const drawn = generateCharacter(pack.setting!, seed, a.id, age, role, undefined, undefined, mon.sex);
    Object.assign(a, drawn, { role, age });
    if (a.origin) {
      a.origin.livelihood = "monastic";
      a.origin.roleLabel = role;
    }
    const ws = plan.work.get(a.id);
    if (ws) {
      ws.role = role;
      ws.label = role;
      if (hospital && /infirm|amchi|physician|herbal/i.test(role)) {
        ws.employment = { id: hospital.id, kind: "hospital", label: hospital.name };
        ws.work = { ...hospital.entrance };
      }
    }
  };
  const monTown = pack.setting?.monastic ? monasticProfile(pack.setting.monastic) : undefined;
  const monHospital = monTown ? plan.places.find((p) => p.institution === "hospital") : undefined;
  let monConverted = new Set<string>();
  if (monTown) {
    let bIdx = 0;
    for (const p of plan.places) {
      if (p.access === "household" || !p.claim || /^house/.test(p.claim)) {
        p.name = monasticBuildingName(monTown.id, bIdx++);
        if (!p.description) p.description = monTown.note;
      }
    }
    let mIdx = 0;
    for (const a of plan.actors) {
      if (a.kind !== "human") continue;
      applyMonasticActor(a, monTown, mIdx++, monHospital);
      monConverted.add(a.id);
    }
  }
  planRoutines(plan, seed, pack, sample);
  harborStaff(plan,pack,seed);
  if (!monTown) {
    railVisitors(plan, seed, pack);
    railStaff(plan, seed, pack);
  }
  planConveyances(plan, seed, pack, sample);
  if (!monTown) planSoldiers(plan, seed, pack);
  if (monTown) {
    let mIdx = monConverted.size;
    for (const a of plan.actors) {
      if (a.kind !== "human" || monConverted.has(a.id)) continue;
      applyMonasticActor(a, monTown, mIdx++, monHospital);
    }
  }
  // Props and routine markers claim ground after the fields were planted.
  for (const k of plan.fields?.keys() ?? [])
    if (plan.solid.has(k)) plan.fields!.delete(k);
  plan.diagnostics.timing!.routines = Math.round(now() - tRoutines);
  plan.diagnostics.timing!.total = Math.round(now() - tPlan);
  return plan;
}

/** A yard fence that lost most of its run to a house's sprite or a road is
 * a stray stub of wall; drop runs under three cells that no building ends. */
function dropStubFences(
  fields: [string, FieldCell][],
  fences: Set<string>,
  plan: SettlementPlan,
) {
  const seen = new Set<string>(),
    drop = new Set<string>();
  for (const start of fences) {
    if (seen.has(start)) continue;
    const run = [start];
    seen.add(start);
    for (let i = 0; i < run.length; i++) {
      const [x, y] = run[i].split(",").map(Number);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const n = cellKey(x + dx, y + dy);
          if (fences.has(n) && !seen.has(n)) seen.add(n), run.push(n);
        }
    }
    const anchored = run.some((k) => {
      const [x, y] = k.split(",").map(Number);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          if (plan.built?.has(cellKey(x + dx, y + dy))) return true;
      return false;
    });
    if (run.length < 3 && !anchored) run.forEach((k) => drop.add(k));
  }
  const unsolid = (drop: Set<string>) => {
    for (const f of fields) {
      const [x, y] = f[0].split(",").map(Number);
      let bits = f[1].fence;
      for (const [dx, dy, bit] of [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]] as const)
        if (drop.has(cellKey(x + dx, y + dy))) bits &= ~bit;
      if (bits !== f[1].fence) f[1] = { ...f[1], fence: bits, edges: bits };
    }
    for (const k of drop) {
      plan.solid.delete(k);
      fences.delete(k);
    }
  };
  unsolid(drop);
  // The renderer draws a fence only where field edges link into a run through
  // its cell; any other fence cell would block with nothing to see.
  const at = new Map([...(plan.fields ?? []), ...fields]);
  if (!fences.size) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const k of fences) {
    const [x, y] = k.split(",").map(Number);
    x0 = Math.min(x0, x), y0 = Math.min(y0, y), x1 = Math.max(x1, x + 1), y1 = Math.max(y1, y + 1);
  }
  const drawn = new Set<string>();
  // The renderer reads only edges and fences, which a plan field already has.
  for (const n of boundaryGraph(((x, y) => at.get(cellKey(x, y))) as FieldAt, x0, y0, x1, y1).values())
    if (n.links) drawn.add(cellKey(n.cx, n.cy));
  unsolid(new Set([...fences].filter((k) => !drawn.has(k))));
}

const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

/** How far from a town's centre `townTerraces` may move ground. */
export const terraceBox = (r: number) => Math.ceil(Math.min(r * 1.3, r + 40));

/** Noise leaves a town scattered with terraces too small or narrow to build
 * on. Each dry patch of one level that has no room for a house, and does not
 * front water, takes the level it borders most. A lowland town, whose ground
 * spans three levels at most, is also brought to its commonest level wherever
 * a terrace lies mostly inside the town. An engineered city has cut and
 * filled its site: it is levelled the same way whatever the land spans,
 * except for a hill or hollow broad enough to be part of its shape. Whole
 * patches move, so every bank left still follows the land. The box stays inside the plan's
 * bounds and reaches past the town so a hill running out of it stays a hill. */
export function villageFieldCap(radius: number, module: readonly [number, number], places: number) {
  // The same edge planFarmland starts a village's fields at.
  const edge = Math.max(24, Math.round(radius * 0.55));
  const cells = Math.PI * ((edge + 40) ** 2 - edge ** 2) * 0.35;
  return Math.max(6, places * 2, Math.min(120, Math.round(cells / (module[0] * module[1]))));
}

export function townTerraces(sample: Sample, c: Point, r: number, engineered: boolean) {
  const reach = terraceBox(r), x0 = c.x - reach, y0 = c.y - reach, n = reach * 2 + 1;
  const level = new Int16Array(n * n), wet = new Uint8Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const f = sample(x0 + i, y0 + j);
      level[j * n + i] = Math.round(f.elevation / 14);
      wet[j * n + i] = f.water < 0 ? 1 : 0;
    }
  const raw = level.slice();
  // Each town cell takes the commonest level round it, so a bank crosses the
  // town in a few broad curves instead of wandering through every block. The
  // shore keeps its own low margin.
  const R = 5, SHORE = 3, count = new Int32Array(64);
  for (let pass = 0; pass < 2; pass++) {
    const from = level.slice();
    for (let j = R; j < n - R; j++)
      for (let i = R; i < n - R; i++) {
        const k = j * n + i;
        if (wet[k] || Math.hypot(x0 + i - c.x, y0 + j - c.y) > r) continue;
        count.fill(0);
        let shore = false;
        for (let dy = -R; dy <= R && !shore; dy++)
          for (let dx = -R; dx <= R; dx++) {
            const q = k + dy * n + dx;
            if (wet[q]) {
              if (Math.abs(dx) <= SHORE && Math.abs(dy) <= SHORE) shore = true;
            } else count[from[q] & 63]++;
          }
        if (shore) continue;
        let best = from[k];
        for (let t = 0; t < 64; t++) if (count[t] > count[best]) best = t;
        level[k] = best;
      }
  }
  const tiers = new Map<number, number>();
  for (let k = 0; k < n * n; k++)
    if (!wet[k] && Math.hypot(x0 + (k % n) - c.x, y0 + ((k / n) | 0) - c.y) <= r)
      tiers.set(level[k], (tiers.get(level[k]) ?? 0) + 1);
  // A level holding a sliver of the town does not make it hill country.
  const total = [...tiers.values()].reduce((a, b) => a + b, 0);
  const held = [...tiers].filter(([, n]) => n >= total * 0.02).map(([t]) => t);
  const lowland = held.length > 0 && Math.max(...held) - Math.min(...held) <= 2;
  const base = [...tiers].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
  // Ground off the city's level, as connected rises and hollows: one holding
  // a sixth of the town is a hill the streets climb, not a bank to grade out.
  const hill = new Uint8Array(n * n);
  if (engineered && !lowland) {
    const seen = new Uint8Array(n * n);
    for (let s = 0; s < n * n; s++) {
      if (seen[s] || wet[s] || level[s] === base) continue;
      const part = [s];
      let inside = 0;
      seen[s] = 1;
      for (let q = 0; q < part.length; q++) {
        const i = part[q] % n, j = (part[q] / n) | 0;
        if (Math.hypot(x0 + i - c.x, y0 + j - c.y) <= r) inside++;
        for (const [dx, dy] of N4) {
          const a = i + dx, b = j + dy, k = b * n + a;
          if (a < 0 || b < 0 || a >= n || b >= n || seen[k] || wet[k] || level[k] === base) continue;
          seen[k] = 1, part.push(k);
        }
      }
      if (inside * 6 >= total) for (const k of part) hill[k] = 1;
    }
  }
  // A five-cell square of one level: room for a house and its doorstep.
  const CORE = 2, MIN_CORE = 40;
  for (let pass = 0; pass < (engineered ? 8 : 4); pass++) {
    const seen = new Uint8Array(n * n);
    let merged = false;
    for (let s = 0; s < n * n; s++) {
      if (seen[s] || wet[s]) continue;
      const t = level[s], part = [s], border = new Map<number, number>();
      let cores = 0, inside = 0, shore = false, edge = false;
      seen[s] = 1;
      for (let q = 0; q < part.length; q++) {
        const i = part[q] % n, j = (part[q] / n) | 0;
        if (Math.hypot(x0 + i - c.x, y0 + j - c.y) <= r) inside++;
        let core = i >= CORE && j >= CORE && i < n - CORE && j < n - CORE;
        for (let dy = -CORE; core && dy <= CORE; dy++)
          for (let dx = -CORE; core && dx <= CORE; dx++) if (level[(j + dy) * n + i + dx] !== t) core = false;
        if (core) cores++;
        for (const [dx, dy] of N4) {
          const a = i + dx, b = j + dy;
          if (a < 0 || b < 0 || a >= n || b >= n) { edge = true; continue; }
          const k = b * n + a;
          if (wet[k]) shore = true;
          else if (level[k] !== t) border.set(level[k], (border.get(level[k]) ?? 0) + 1);
          else if (!seen[k]) seen[k] = 1, part.push(k);
        }
      }
      if (edge || !border.size) continue;
      // The low margin along water stays low.
      // A step toward the town's level each pass, so no bank doubles.
      const flatten = (lowland || (engineered && !hill[s])) && t !== base && inside * 2 >= part.length && !(shore && t < base);
      if ((shore || cores >= MIN_CORE) && !flatten) continue;
      const to = flatten ? t + Math.sign(base - t) : [...border].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
      for (const k of part) level[k] = to;
      merged = true;
    }
    if (!merged) break;
  }
  const out = new Map<string, number>();
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i, x = x0 + i, y = y0 + j;
      if (level[k] !== raw[k]) out.set(cellKey(x, y), level[k]);
    }
  return out;
}
/** The town's ground as one plan: a square's edge is trodden to earth before
 * it meets turf, and a sliver or hole one or two cells across takes the
 * ground round it. */
/** Leftover ground steps down from the stone it meets: a forecourt before a
 * public building, then loose setts, gravel and trodden earth, so dressed
 * paving never stops dead against turf. */
function stepGround(plan: SettlementPlan, routes: Set<string>, seed: string, infill?: StreetMaterial, plaza?: StreetMaterial | "earth") {
  const open = (k: string) => {
    const t = plan.surface.get(k), p = plan.pavement?.get(k);
    return (t === "grass" || t === "dirt") && !routes.has(k) && !plan.solid.has(k) && !plan.fields?.has(k) &&
      !plan.lanes?.has(k) && !plan.streetGeometry?.get(k)?.edge === false && (!p || p === "vacant" || (p === "court" && t === "grass"));
  };
  const stoneAt = (k: string) => plan.surface.get(k) === "paving" && plan.streetSurfaces?.get(k) !== "earth";
  const pave = (k: string, stone: StreetMaterial, role: Pavement) => {
    plan.surface.set(k, "paving");
    plan.pavement!.set(k, role);
    plan.streetSurfaces!.set(k, stone);
  };
  // Forecourts and paved-over pockets only where the footways are stone too.
  for (const place of plaza && plaza !== "earth" ? plan.places : []) {
    if (place.access !== "public" || /^(worksite|house)-/.test(place.sprite)) continue;
    const reach = Math.min(3, 1 + Math.floor(Math.sqrt(place.w * place.h) / 8));
    eachCell({ x: place.x - reach, y: place.y - reach, w: place.w + 2 * reach, h: place.h + 2 * reach }, (x, y) => {
      const k = cellKey(x, y), t = plan.surface.get(k);
      // Under the footprint too, for the corners a round building leaves.
      const under = inside(place, x, y) && (t === "grass" || t === "dirt" || t === "sand" || t === "dry");
      if (open(k) || under) pave(k, plaza as StreetMaterial, "square");
    });
  }
  // The floor a precinct's stands enclose is sand, raked, not turf.
  for (const [k, t] of plan.surface)
    if ((t === "sand" || t === "dry") && plan.pavement?.get(k) === "court") {
      plan.surface.set(k, "dirt");
      (plan.earth ??= new Map()).set(k, "sand");
    }
  if (!infill && !plan.embankment) return;
  // A small pocket shut in by paving and walls takes the stone round it.
  const seen = new Set<string>();
  for (const k of [...plan.surface.keys()]) {
    if (seen.has(k) || !open(k)) continue;
    const pocket = [k];
    let stone: string | undefined, bank: string | undefined;
    seen.add(k);
    for (let i = 0; i < pocket.length; i++) {
      const [x, y] = pocket[i].split(",").map(Number);
      for (const [dx, dy] of N4) {
        const n = cellKey(x + dx, y + dy);
        if (stoneAt(n) && ["footway", "square", "court"].includes(plan.pavement?.get(n) ?? "")) stone ??= n;
        if (stoneAt(n) && plan.embankment?.has(n)) bank ??= n;
        if (seen.has(n) || !open(n)) continue;
        seen.add(n);
        pocket.push(n);
      }
    }
    // A scrap behind a river walk is paved in any town, or the walk's edge is a row of holes.
    if (bank && pocket.length <= 8) for (const c of pocket) pave(c, (plan.streetSurfaces!.get(bank) ?? "slab") as StreetMaterial, "footway");
    // A larger one is a yard of worn setts, too small to grade out to earth.
    if (!infill || !plaza || (bank && pocket.length <= 8)) continue;
    if (stone && pocket.length <= 48)
      for (const c of pocket) pave(c, plan.streetSurfaces!.get(stone) as StreetMaterial, plan.pavement!.get(stone)!);
    else if (pocket.length <= 160) for (const c of pocket) pave(c, infill, "apron");
  }
  if (!infill) return;
  const step = new Map<string, number>();
  let front: string[] = [];
  for (const k of plan.surface.keys()) if (stoneAt(k)) front.push(k);
  for (let d = 1; d <= 4 && front.length; d++) {
    const next: string[] = [];
    for (const k of front) {
      const [x, y] = k.split(",").map(Number);
      for (const [dx, dy] of N4) {
        const n = cellKey(x + dx, y + dy);
        // A house's earth yard takes only the first worn setts off the street.
        const yard = d === 1 && plan.surface.get(n) === "dirt" && plan.pavement?.get(n) === "yard" &&
          !routes.has(n) && !plan.solid.has(n) && !plan.fields?.has(n);
        if (step.has(n) || !(open(n) || yard)) continue;
        if (yard) {
          if (noise(seed, x + dx, y + dy, 3, "yard-setts") < 0.55) pave(n, infill, "apron");
          continue;
        }
        step.set(n, d);
        next.push(n);
      }
    }
    front = next;
  }
  for (const [k, d] of step) {
    const [x, y] = k.split(",").map(Number);
    // Bands that wander, not rings: each cell is a little nearer or further.
    const e = d + (noise(seed, x, y, 4, "step-ground") - 0.5) * 1.4;
    if (e < 1.6) pave(k, infill, "apron");
    else if (e < 2.7) {
      plan.surface.set(k, "dirt");
      plan.pavement!.set(k, "court");
      (plan.earth ??= new Map()).set(k, "gravel");
    } else if (e < 3.6 && plan.surface.get(k) === "grass") {
      plan.surface.set(k, "dirt");
      plan.pavement!.set(k, "vacant");
    }
  }
}

function tidyGround(plan: SettlementPlan, routes: Set<string>, motorAge: boolean) {
  const at = (x: number, y: number) => plan.surface.get(cellKey(x, y));
  const open = (t?: Terrain) => t === "paving" || t === "dirt" || t === "grass";
  const fixed = (k: string) =>
    routes.has(k) || plan.solid.has(k) || !!plan.fields?.has(k) || !!plan.streetGeometry?.get(k)?.edge === false ||
    !!plan.lanes?.has(k) || ["dais", "platform", "rail", "garden", "verge", "park", "footway"].includes(plan.pavement?.get(k) ?? "");
  const take = (k: string, from: string) => {
    const t = plan.surface.get(from)!;
    plan.surface.set(k, t);
    const role = plan.pavement?.get(from);
    if (role) plan.pavement!.set(k, role);
    else if (t === "dirt") plan.pavement!.set(k, "yard");
    else plan.pavement?.delete(k);
    const stone = plan.streetSurfaces?.get(from);
    if (stone && t === "paving") plan.streetSurfaces!.set(k, stone);
    else plan.streetSurfaces?.delete(k);
  };
  const square = (k?: string) => !!k && ["square", "court"].includes(plan.pavement?.get(k) ?? "") && plan.surface.get(k) === "paving";
  for (const [k, t] of [...plan.surface]) {
    if (t !== "grass" || fixed(k)) continue;
    const [x, y] = k.split(",").map(Number);
    if (!N4.some(([dx, dy]) => square(cellKey(x + dx, y + dy)))) continue;
    plan.surface.set(k, "dirt");
    plan.pavement!.set(k, "yard");
  }
  for (let pass = 0; pass < 2; pass++) {
    const change = new Map<string, string>();
    for (const [k, t] of plan.surface) {
      if (!open(t) || fixed(k)) continue;
      const [x, y] = k.split(",").map(Number);
      const tally = new Map<Terrain, string[]>();
      for (const [dx, dy] of N4) {
        const n = cellKey(x + dx, y + dy), u = plan.surface.get(n);
        if (open(u) && u !== t) tally.set(u!, [...(tally.get(u!) ?? []), n]);
      }
      const most = [...tally.values()].sort((a, b) => b.length - a.length)[0];
      // A motor-age town's paving is laid where it is meant; it does not
      // creep into the green by majority.
      if (most && most.length >= 3 && !(motorAge && plan.surface.get(most[0]) === "paving")) {
        change.set(k, most[0]);
        continue;
      }
      // Two cells across between the same ground on both sides.
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const a = at(x - dx, y - dy), b = at(x + dx, y + dy);
        const sliver = (u?: Terrain) => open(u) && u !== t;
        if (sliver(a) && b === t && at(x + 2 * dx, y + 2 * dy) === a) change.set(k, cellKey(x - dx, y - dy));
        else if (sliver(b) && a === t && at(x - 2 * dx, y - 2 * dy) === b) change.set(k, cellKey(x + dx, y + dy));
      }
    }
    for (const [k, from] of change) take(k, from);
  }

}

const KERB_NAMES: [RegExp, string][] = [
  [/news-box/, "Newspaper box"], [/vending/, "Vending machine"], [/bike-rack/, "Bicycle rack"],
  [/utility-cabinet/, "Utility cabinet"], [/kerb-rubbish/, "Rubbish for collection"], [/street-bin/, "Litter bin"],
];
const kerbName = (sprite: string) => KERB_NAMES.find(([re]) => re.test(sprite))?.[1] ?? "Street furniture";
/** Street furniture that is still a thing to use: a bin can be looked into
 * and knocked over, a pavement board shouldered down. */
const KERB_PROPS: [RegExp, string][] = [[/bike-rack/, "bikeRack"], [/street-bin/, "streetBin"], [/wheelie-bin/, "wheelieBin"], [/dustbin/, "dustbin"], [/pavement-board/, "pavementBoard"]];
const kerbProp = (sprite: string) => KERB_PROPS.find(([re]) => re.test(sprite))?.[1];
