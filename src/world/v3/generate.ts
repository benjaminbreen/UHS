import { seasonAt } from "../../core/livelihood";
import { isDockworker } from "../../content/characters/city-work";
import { characterLivelihood, characterSex } from "../../content/characters/generate";
import { carLength, parkedCar, vehiclePool } from "../../content/settlements/vehicles";
import { fishingWaterfront } from "../../content/settlements/waterfronts";
import { assignGender } from "../../content/characters/gender";
import { herdersFor } from "./herders";
import { isWayfarer, lampRound, wayfarerDay, type Way, type Passing } from "./wayfarers";
import { agendaOf, festivalOf, type Person } from "../../core/agenda";
import type { HouseholdCondition } from "../../core/household";
import { lifeAimOf } from "../../core/life-aim";
import { carryKit } from "../../content/economy/carrying";
import { commutes, isVisitor, railDaySteps } from "./rail-travellers";
import { bindWorkStations, dayStations, dogWalk, livelihoodOf, placeFor, relief } from "./routines";
import { kinGraves } from "../../core/graves";
import { adjacentTerrain } from "../travel/terrain-preview";
import { waterDepthAt, MAX_WADING_DEPTH, QUAY_APRON, RIVER_WALK } from "../../core/water-field";
import { mapEntrances, type MapEntrance } from "../travel/entrances";
import { plantClass, understorySize } from "../../content/ecology/vegetation";
import {
  broadleafAge,
  crownRadius,
  retainsTree,
  type TreeCandidate,
} from "./vegetation-spacing";
import {
  vegetationPattern,
  vegetationTree,
  vegetationUnderstory,
} from "../../content/ecology/vegetation";
import { trimCache } from "../../core/cache";
import type { Decoration } from "../../core/types";
import { preparedSite, type PreparedSettlement } from "./prepared";
import { propState, withProps } from "../../content/props/place";
import { pathArt } from "./path-art";
import { trunkRoads } from "./trunk";
import { urbanSite } from "./urban";
import {
  blacktopLine,
  roadMarkings,
} from "../../content/settlements/streets/markings";
import { industrialized, motorized } from "../../content/settlements/modernity";
import { poleStyle } from "../../content/settlements/streets/control";
import { highwayLampFor } from "../../content/settlements/ornaments";
import { keptTrees } from "../../content/settlements/yards";
import { streetMaterial } from "../../content/settlements/streets";
import {
  pavingReach,
  wheeledTraffic,
} from "../../content/settlements/streets/reach";
import { crossingStyle, edgeStyle } from "../../content/settlements/terraces";
import { gravelBar, oasis, outcrop, saltPan, shrubColony } from "./features";
import { formSurface, terrainFormOf } from "./terrain-forms";
import type { LandSample } from "../geography/landscape";
import type { Habitat } from "./habitats";
import { groveAt, groveEdge, habitatAt, habitatTree } from "./habitats";
import { classifyCommunity } from "../../content/ecology/communities";
import { createRegionalContext } from "../regional/context";
import { regionalSettlements, shorePreference } from "../regional/settlements";
import { regionalTransport } from "../regional/transport";
import type { GeographicArea } from "../../core/geography";
import { harborRoutine, porterRoutine, type Harbor } from "./harbor";
import { createEnvironment, localEcology } from "./environment";
import { ecologyProfiles } from "../../content/ecology/profiles";
import { floraRegion, speciesAt } from "../../content/ecology/flora";
import { rockAt } from "../../content/geography/rock";
import { populateHouseholds, newWildernessBlocks, addWildResources, resourceSpots } from "./population";
import { addBoulders } from "./boulders";
import { forgetFaunaBlock, prepareWildlife, scoutFauna, spawnFauna } from "./fauna";
import { faunaAt, faunaProfile } from "../../content/fauna";
import type { FaunaGroup } from "../../core/fauna";
import {
  directions,
  reliefCell,
  terrainStep,
  type HeightTier,
  type TopographyCell,
} from "../../core/topography";
import type { Actor, Pack, Place, Point, Terrain, WorldModel, WorldObject } from "../../core/types";
import {
  buildItinerary,
  DAY_MINUTES,
  itineraryAt,
  PACE,
  destination,
  siestaOf,
  type Itinerary,
  type Station,
} from "../../core/itinerary";
import { route, routeSteps } from "../../core/routing";
import { CHUNK_SIZE } from "../../core/types";
import { random } from "../../core/random";
import { waterscape, type Waterscape } from "../../content/geography/waterscapes";
import { crops } from "../../content/agriculture/crops";
import { settlementProfile } from "../../content/settlements/profiles";
import { noise } from "../geography/noise";
import { cellKey, type Road, type SettlementPlan, type Site } from "./types";
import { crossing, planRoad, roadCells, simplifyPath, spanOffsets } from "./roads";
import { streetsOf, streetWalkSteps } from "./streets";
import { planSettlement, terraceBox, townTerraces } from "./plan";
import { siteForm, siteGate } from "./urban";
import { earthFinish } from "../../content/settlements/urban-form";
import type { UrbanForm } from "../../content/settlements/urban-form/types";
import { territoryReach, type FieldCell } from "./farmland";
import { cropStage } from "../../content/agriculture";
import { propDefs } from "../../content/props/catalog";
import { landPotential } from "./land-potential";
import { cultivatedAt, treePlacementEnvelope } from "./placement";
const seasons = ["spring", "summer", "autumn", "winter"] as const;
export const DISTRICT_SIZE = 384;
/** Residents per settlement given a full daily routine. Past this the rest keep
 * the simpler needs-driven behaviour; routing every resident of a large town
 * costs more than a frame has. */
const ROUTINE_BUDGET = 96;
export type SettlementWorld = WorldModel & {
  /** Trunk roads and railways crossing this map, in its own cells. */
  trunk?: ReturnType<typeof trunkRoads> & { crossings: string[] };
  planAt(x: number, y: number): SettlementPlan | undefined;
  /** A site's plan by its id, once it has been built. */
  planOf(siteId: string): SettlementPlan | undefined;
  entrances(): MapEntrance[];
  atOpeningTerrain(read: () => void): void;
  prepare(): PreparedSettlement;
};
/** A camp keeps no road to its neighbours: herders move across open grass. */
const roadless = (p: Pack) =>
  p.setting!.settlement === "camp" ||
  ["encampment", "band"].includes(settlementProfile(p.setting!).pattern);

/** The cells of one parcel are equal records. Shared, they stay shared through
 * the structured clone to each thread, where they were most of a plan's
 * weight. Receivers only read them. */
function sharedCells<V>(cells: Map<string, V>) {
  const seen = new Map<string, V>();
  return new Map([...cells].map(([k, v]) => {
    const id = JSON.stringify(v);
    return [k, seen.get(id) ?? (seen.set(id, v), v)] as const;
  }));
}
/** What the browser worker hands the main thread: the props already placed and
 * the routines searched around them, so arrival neither places them again
 * (0.8s in Surat) nor spends a second and a half on path searches. */
export function prepareSettlement(pack: Pack, seed: string, cached?: PreparedSettlement, retire = false, deferEntrances = false) {
  // Not warmed here: withProps clears and searches every routine again.
  const world = createSettlementWorld(pack, seed, cached, false);
  if (cached?.props) {
    if (!deferEntrances && !cached.entrances) return { world, prepared: { ...cached, entrances: world.entrances() } };
    return { world, prepared: cached };
  }
  if (!deferEntrances) world.entrances();
  // Only a worker staying on to paint terrain needs to keep its original world.
  const town = retire ? world : createSettlementWorld(pack, seed, structuredClone(cached ?? world.prepare()));
  const props = propState();
  const placed = (withProps(town, seed, props) as SettlementWorld).prepare();
  const wildlife = !pack.setting?.situation ? prepareWildlife(town, seed) : undefined;
  return { world, prepared: { ...placed, props, wildlife } };
}
export function createSettlementWorld(
  pack: Pack,
  seed: string,
  prepared?: PreparedSettlement,
  warm = true,
): SettlementWorld {
  // Routines already searched around the props: withProps need not search again.
  let routedAroundProps = !!prepared?.props;
  let openingWildlife = prepared?.wildlife && new Map(prepared.wildlife);
  const regional = pack.setting?.geographyRevision && !pack.setting.situation
    ? createRegionalContext(pack.setting)
    : undefined;
  if (!pack.setting?.environment) throw Error("A local scene needs an integrated setting with an environment.");
  const environment = pack.setting.environment;
  const land = createEnvironment(pack.setting!, seed, regional),
    sites = new Map<string, Site | null>(prepared?.sites),
    plans = new Map<string, SettlementPlan>(prepared?.plans),
    links = new Map<string, Road[]>(prepared?.links),
    active = new Set<string>(prepared?.active);
  const wildernessBlocks = new Set(prepared?.wildernessBlocks);
  let terminalSite=prepared?.plans.find(([,p])=>p.terminal)?.[0];
  const half = pack.setting?.playableMap
    ? pack.setting.playableMap.size / 2
    : undefined;
  const inside = (x: number, y: number) =>
    half === undefined || (x >= -half && x < half && y >= -half && y < half);
  const rawPlanner = regional
    ? regionalSettlements(
        regional,
        land.sample,
        seed,
        prepared?.regionalSites,
      )
    : undefined;
  const regionalPlanner =
    rawPlanner && half !== undefined
      ? {
          ...rawPlanner,
          sitesIn: (cx: number, cy: number) => {
            if (pack.setting?.environment?.population === "none") return [];
            const x = cx * DISTRICT_SIZE - land.origin.x,
              y = cy * DISTRICT_SIZE - land.origin.y;
            if (
              x >= half ||
              x + DISTRICT_SIZE < -half ||
              y >= half ||
              y + DISTRICT_SIZE < -half
            )
              return [];
            // A city that overhangs the map edge is cut down to fit, not
            // dropped: a metropolis on a small map is still a city.
            return rawPlanner.sitesIn(cx, cy).flatMap((s) => {
              const fit =
                half - 5 - Math.max(Math.abs(s.center.x), Math.abs(s.center.y));
              if (s.profile.radius <= fit) return [s];
              return fit >= 24
                ? [{ ...s, profile: { ...s.profile, radius: fit } }]
                : [];
            });
          },
        }
      : rawPlanner;
  const transport =
    regional && regionalPlanner
      ? regionalTransport(regional, regionalPlanner.sitesIn, land.sample)
      : undefined;
  // Trunk railways and highways cross a playable map on their own line of
  // the atlas, so both sides of every border agree where they run.
  const trunkTowns = (half: number) => {
    const towns: { id: string; x: number; y: number; r: number; urban: boolean }[] = [];
    if (!regionalPlanner) return towns;
    const lo = (v: number) => Math.floor((v - half) / DISTRICT_SIZE), hi = (v: number) => Math.floor((v + half) / DISTRICT_SIZE);
    for (let cy = lo(land.origin.y); cy <= hi(land.origin.y); cy++)
      for (let cx = lo(land.origin.x); cx <= hi(land.origin.x); cx++)
        for (const site of regionalPlanner.sitesIn(cx, cy))
          towns.push({ id: site.id, x: site.center.x, y: site.center.y, r: site.profile.radius + 6, urban: urbanSite(site, site.pack ?? pack) });
    return towns;
  };
  const trunk =
    half !== undefined && pack.setting
      ? trunkRoads(land.origin, half, pack.setting.year, land.sample, trunkTowns(half))
      : undefined;
  /** Track segments near each cell, in map coordinates. */
  const trunkArt = new Map<string, [number, number, number, number][]>();
  const indexTrack = (line: readonly Point[], remove=false) => {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i];
      for (let y = Math.floor(Math.min(a.y, b.y)) - 3; y <= Math.max(a.y, b.y) + 3; y++)
        for (let x = Math.floor(Math.min(a.x, b.x)) - 3; x <= Math.max(a.x, b.x) + 3; x++) {
          const k = cellKey(x, y);
          const segments=trunkArt.get(k) ?? [];
          if (remove) {
            const keep=segments.filter(([x,y,u,v])=>x!==a.x || y!==a.y || u!==b.x || v!==b.y);
            if (keep.length) trunkArt.set(k,keep); else trunkArt.delete(k);
          } else trunkArt.set(k,[...segments,[a.x,a.y,b.x,b.y]]);
        }
    }
  };
  for (const line of trunk?.rails ?? []) indexTrack(line);
  const yardLeads=new Set<string>();
  const connectYard=(plan: SettlementPlan) => {
    const h=plan.harbor;
    if (!h?.rails || !trunk || yardLeads.has(plan.site.id)) return;
    yardLeads.add(plan.site.id);
    const dir=-h.sign, start={x:h.rails.x+dir*3,y:h.rails.y+2};
    let nearest: {p:Point; ux:number; uy:number} | undefined, best=Infinity;
    for(const line of trunk.rails) for(let i=1;i<line.length;i++) {
      const p=line[i], prev=line[i-1], forward=(p.x-start.x)*dir;
      const dx=p.x-prev.x, dy=p.y-prev.y, len=Math.hypot(dx,dy);
      if(forward<6 || forward>24 || Math.abs(p.y-start.y)>26 || len<.01) continue;
      const score=Math.abs(forward-12)+Math.abs(p.y-start.y);
      if(score>=best) continue;
      best=score;
      const face=dx*dir<0 ? -1 : 1;
      nearest={p,ux:face*dx/len,uy:face*dy/len};
    }
    if(!nearest) return;
    const {p,ux,uy}=nearest, reach=Math.min(7,Math.abs(p.x-start.x)*.48);
    const bend=Array.from({length:13},(_,i)=>{
      const t=i/12,u=1-t;
      return {x:u**3*start.x+3*u*u*t*(start.x+dir*reach)+3*u*t*t*(p.x-ux*reach)+t**3*p.x,
        y:(u**3+3*u*u*t)*start.y+3*u*t*t*(p.y-uy*reach)+t**3*p.y};
    });
    if(bend.some(q=>land.sample(Math.round(q.x),Math.round(q.y)).water<0 ||
      plan.places.some(b=>q.x>b.x-2 && q.x<b.x+b.w+2 && q.y>b.y-2 && q.y<b.y+b.h+2)))return;
    for(let y=0;y<4;y++) for(let i=3;i<=10;i++)
      plan.tracks?.delete(cellKey(h.rails.x+dir*i,h.rails.y+y));
    // Several atlas routes can share the last few metres into a port. Bring each terminal arm into the yard lead.
    const inYard=(q:Point)=>h.yard.some(r=>r.y===Math.round(q.y) && q.x>=r.x-1 && q.x<r.x+r.w+1);
    for (const line of trunk.rails) {
      const reverse=inYard(line[line.length-1]);
      if (!reverse && !inYard(line[0])) continue;
      const away=reverse ? [...line].reverse() : line;
      if (Math.hypot(away[0].x-p.x,away[0].y-p.y)>48) continue;
      const join=away.findIndex(q=>(q.x-p.x)*ux+(q.y-p.y)*uy>=-.01);
      if (join<1 || join>=away.length-1) continue;
      const a=away[join-1], b=away[join];
      const length=Math.hypot(b.x-a.x,b.y-a.y);
      if (!length || Math.abs((p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x))/length>3) continue;
      if (trunk.stations.some(st=>away.slice(0,join).some(q=>Math.hypot(st.x-q.x,st.y-q.y)<6))) continue;
      indexTrack(line,true);
      const rest=away.slice(join);
      if (Math.hypot(rest[0].x-p.x,rest[0].y-p.y)<.25) rest.shift();
      rest.unshift(p);
      line.splice(0,line.length,...(reverse ? rest.reverse() : rest));
      indexTrack(line);
    }
    indexTrack(bend);
  };
  for(const plan of plans.values())connectYard(plan);
  /** Cells of the trunk roads, as against the railways. */
  const highway = new Set<string>();
  for (const r of trunk?.roads ?? []) if (r.kind === "street") roadCells(r, (x, y) => highway.add(cellKey(x, y)));
  /** Cells where a road crosses a trunk railway on the level. */
  const crossings = new Set<string>();
  if (trunk?.rails.length) {
    const lines = new Set<string>();
    for (const r of trunk.roads) if (r.kind === "rail") for (const p of r.points) lines.add(cellKey(p.x, p.y));
    const mark = (r: Road) =>
      r.kind !== "rail" && r.kind !== "bridge" &&
      roadCells(r, (x, y) => { if (lines.has(cellKey(x, y))) crossings.add(cellKey(x, y)); });
    trunk.roads.forEach(mark);
    transport?.roadsIn({ x: -half!, y: -half!, w: half! * 2, h: half! * 2 }).forEach(mark);
  }
  /** Country roads in an area: the regional network and any trunk route. */
  const countryRoads = (area: { x: number; y: number; w: number; h: number }) => [
    ...(transport?.roadsIn(area) ?? []),
    ...(trunk?.roads.filter((r) =>
      r.points.some((p) => p.x >= area.x && p.x < area.x + area.w && p.y >= area.y && p.y < area.y + area.h)) ?? []),
  ];
  const home = {
    x: Math.floor(land.origin.x / DISTRICT_SIZE),
    y: Math.floor(land.origin.y / DISTRICT_SIZE),
  };
  const startingSite = regionalPlanner
    ? [-1, 0, 1]
        .flatMap((dy) =>
          [-1, 0, 1].flatMap((dx) =>
            regionalPlanner.sitesIn(home.x + dx, home.y + dy),
          ),
        )
        .filter((s) => Math.hypot(s.center.x, s.center.y) < 384)
        .sort(
          (a, b) =>
            // The place the player asked for, before the nearest; and its
            // city proper before one of its outlying quarters.
            Number(b.namedId === pack.setting?.placeId) -
              Number(a.namedId === pack.setting?.placeId) ||
            b.profile.radius - a.profile.radius ||
            Math.hypot(a.center.x, a.center.y) -
              Math.hypot(b.center.x, b.center.y) ||
            a.id.localeCompare(b.id),
        )[0]
    : undefined;
  if (startingSite) regionalPlanner!.setHome(startingSite.id);
  // Towns grade their own plots and streets on the land's terraces.
  const terraces = !!pack.setting?.terraceRevision;
  /* A metropolis is several overlapping sites. Graded each on its own, a
   * street of one quarter kept the raw level through ground another had
   * levelled. So they grade in rank order, each on the ground the larger
   * ones left, and every plan reads the one result. */
  const gradesGround = (s: Site) => urbanSite(s, s.pack ?? pack);
  const outranks = (a: Site, b: Site) => a.profile.radius > b.profile.radius || (a.profile.radius === b.profile.radius && a.id < b.id);
  /** Graded towns whose reach meets this box, smallest first: the last to grade. */
  function gradedTowns(x: number, y: number, reach: number, but?: Site) {
    const c = coord(x, y), out: Site[] = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        for (const s of sitesIn(c.x + dx, c.y + dy)) {
          const d = reach + terraceBox(s.profile.radius);
          if (s.id !== but?.id && Math.abs(s.center.x - x) <= d && Math.abs(s.center.y - y) <= d && gradesGround(s)) out.push(s);
        }
    return out.sort((a, b) => (outranks(a, b) ? 1 : -1));
  }
  const townGrades = new Map<string, Map<string, number>>();
  function townGrade(s: Site): Map<string, number> {
    let grade = townGrades.get(s.id);
    if (grade) return grade;
    const setting = (s.pack ?? pack).setting;
    grade = townTerraces(gradedSample(s), s.center, s.profile.radius, !!setting && industrialized(setting));
    if (townGrades.size > 48) townGrades.delete(townGrades.keys().next().value!);
    townGrades.set(s.id, grade);
    return grade;
  }
  /** The land as the larger towns over this one have left it. */
  function gradedSample(s: Site): typeof land.sample {
    const above = gradedTowns(s.center.x, s.center.y, terraceBox(s.profile.radius), s).filter((o) => outranks(o, s)).map(townGrade);
    if (!above.length) return land.sample;
    return (x, y) => {
      const f = land.sample(x, y), k = cellKey(x, y);
      for (const m of above) {
        const t = m.get(k);
        if (t !== undefined) return { ...f, elevation: t * 14 };
      }
      return f;
    };
  }
  const gradeBuckets = new Map<string, Site[]>();
  /** The level the towns have graded a cell to, if any moved it. */
  function townLevel(x: number, y: number): number | undefined {
    if (!terraces) return;
    const key = cellKey(Math.floor(x / 64), Math.floor(y / 64));
    let near = gradeBuckets.get(key);
    if (!near) gradeBuckets.set(key, near = gradedTowns(Math.floor(x / 64) * 64 + 32, Math.floor(y / 64) * 64 + 32, 32));
    const k = cellKey(x, y);
    for (const s of near) {
      const t = townGrade(s).get(k);
      if (t !== undefined) return t;
    }
  }
  const groundTier = (x: number, y: number) => townLevel(x, y) ?? Math.round(land.sample(x, y).elevation / 14);
  const terraceReach = (s: Site) => Math.max(14, s.profile.radius * 0.62);
  const townBuckets = new Map<string, Site[]>();
  /** The settlement whose built ground covers this cell, if any. */
  function townAt(x: number, y: number): Site | undefined {
    const bx = Math.floor(x / 32),
      by = Math.floor(y / 32),
      key = cellKey(bx, by);
    let near = townBuckets.get(key);
    if (!near) {
      const c = coord(bx * 32 + 16, by * 32 + 16);
      near = [];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          for (const s of sitesIn(c.x + dx, c.y + dy))
            if (
              // Only a town is graded into blocks: a camp or a farmstead
              // takes the ground as it lies.
              !["encampment", "band", "farmstead"].includes(s.profile.pattern) &&
              Math.hypot(s.center.x - bx * 32 - 16, s.center.y - by * 32 - 16) <
              terraceReach(s) + 24
            )
              near.push(s);
      townBuckets.set(key, near);
    }
    let best: Site | undefined,
      distance = Infinity;
    for (const s of near) {
      const d = Math.hypot(x - s.center.x, y - s.center.y);
      if (d < terraceReach(s) && d < distance) {
        best = s;
        distance = d;
      }
    }
    return best;
  }
  const coord = (x: number, y: number) => ({
    x: Math.floor((x + land.origin.x) / DISTRICT_SIZE),
    y: Math.floor((y + land.origin.y) / DISTRICT_SIZE),
  });
  function sitesIn(cx: number, cy: number): Site[] {
    if (regionalPlanner) return regionalPlanner.sitesIn(cx, cy);
    const s = site(cx, cy);
    return s ? [s] : [];
  }
  function site(cx: number, cy: number): Site | undefined {
    if (regionalPlanner) return regionalPlanner.sitesIn(cx, cy)[0];
    if (environment.population === "none") return;
    if (pack.setting?.situation && (cx !== home.x || cy !== home.y)) return;
    const id = `s${cx}_${cy}`;
    if (sites.has(id)) return sites.get(id) ?? undefined;
    const isHome = cx === home.x && cy === home.y;
    if (
      !isHome &&
      random(seed, "settlement-sites", cx, cy) >
        (environment.population === "sparse" ? 0.24 : 0.62)
    ) {
      sites.set(id, null);
      return;
    }
    const center = isHome
      ? { x: 0, y: 0 }
      : {
          x: cx * 384 + 192 - land.origin.x,
          y: cy * 384 + 192 - land.origin.y,
        };
    // A configured shore sits about 35 tiles out; the ring must reach past it.
    const locations = Array.from({ length: 45 }, (_, i) => {
      const angle = i * 2.4,
        radius = i ? 8 + Math.floor(i / 5) * 6 : 0;
      return {
        x: Math.round((center.x + Math.cos(angle) * radius) / 2) * 2,
        y: Math.round((center.y + Math.sin(angle) * radius) / 2) * 2,
      };
    });
    {
      const suitability = (p: { x: number; y: number }) => {
        const f = land.sample(p.x, p.y),
          near = [
            [-6, -6],
            [6, -6],
            [-6, 6],
            [6, 6],
          ].map(([dx, dy]) => land.sample(p.x + dx, p.y + dy));
        return (
          near.reduce(
            (n, q) =>
              n +
              (q.water < 5 ? 1000 : 0) +
              Math.abs(q.elevation - f.elevation) * 4,
            0,
          ) +
          shorePreference(f.water) * 0.15 +
          Math.hypot(p.x - center.x, p.y - center.y) * 0.12
        );
      };
      locations.sort((a, b) => suitability(a) - suitability(b));
    }
    for (const p of locations) {
      const samples = [
        [-6, -6],
        [6, -6],
        [-6, 6],
        [6, 6],
        [0, 0],
      ].map(([x, y]) => land.sample(p.x + x, p.y + y));
      if (
        samples.some((f) => f.water < 5) ||
        Math.max(...samples.map((f) => f.elevation)) -
          Math.min(...samples.map((f) => f.elevation)) >
          0
      )
        continue;
      const s = {
        id,
        cx,
        cy,
        center: p,
        home: isHome,
        profile: {
          ...settlementProfile(pack.setting!, isHome),
          ...(environment.population === "sparse"
            ? { buildings: 5, radius: 62 }
            : {}),
        },
      };
      sites.set(id, s);
      return s;
    }
    sites.set(id, null);
    return;
  }
  function link(a: Site, b: Site): Road[] {
    if (a.id > b.id) [a, b] = [b, a];
    const id = `${a.id}:${b.id}`,
      old = links.get(id);
    if (old) return old;
    const center = {
      x: Math.round((a.center.x + b.center.x) / 2),
      y: Math.round((a.center.y + b.center.y) / 2),
    };
    const crossesWater = Array.from({ length: 33 }, (_, i) =>
      land.sample(
        Math.round(a.center.x + ((b.center.x - a.center.x) * i) / 32),
        Math.round(a.center.y + ((b.center.y - a.center.y) * i) / 32),
      ),
    ).some((f) => f.water < 4);
    const bridge = crossesWater
        ? crossing(`${id}-bridge`, center, land.sample, 90)
        : undefined,
      allowed = new Set<string>();
    if (bridge) roadCells(bridge, (x, y) => allowed.add(cellKey(x, y)));
    const bounds = {
      x: Math.min(a.center.x, b.center.x) - 60,
      y: Math.min(a.center.y, b.center.y) - 60,
      w: Math.abs(a.center.x - b.center.x) + 120,
      h: Math.abs(a.center.y - b.center.y) + 120,
    };
    // Aim at the built edge. A route to the centre of a town becomes its widest
    // street, on whatever bearing the neighbouring district happened to sit.
    const from = siteGate(a, a.pack ?? pack, b.center)?.point ?? a.center,
      to = siteGate(b, b.pack ?? pack, a.center)?.point ?? b.center;
    const r = planRoad(
      `${id}-road`,
      from,
      to,
      land.sample,
      new Set(),
      allowed,
      new Set(),
      bounds,
      1,
      4,
    );
    const result = r ? [...(bridge ? [bridge] : []), r] : [];
    trimCache(links, 128);
    links.set(id, result);
    return result;
  }
  const routines = new Map<string, Itinerary | undefined>();
  const routineSearches = new Map<string, Generator<void, Itinerary | undefined>>();
  /** The game day each built routine was built for. */
  const routineDay = new Map<string, number>();
  /** Each built routine's dayKey, so a death or an illness since shows as a change. */
  const routineKey = new Map<string, string>();
  let conditions: Map<string, HouseholdCondition> | undefined;
  const conditionSeen = new Map<string, string>();
  const recheck = new Set<string>();
  /** Residents whose day turns on a household: its own people, and kin living elsewhere. */
  let dependants: Map<string, string[]> | undefined;
  function dependantsOf(household: string) {
    if (!dependants) {
      dependants = new Map();
      const house = new Map(world.initialActors.map((a) => [a.id, a.householdId]));
      const add = (h: string | undefined, id: string) => h && dependants!.set(h, [...(dependants!.get(h) ?? []), id]);
      for (const a of world.initialActors) {
        add(a.householdId, a.id);
        for (const r of a.relations ?? []) if (house.get(r.other) !== a.householdId) add(house.get(r.other), a.id);
      }
    }
    return dependants.get(household) ?? [];
  }
  let today = 0;
  const aims = new Map<string, ReturnType<typeof lifeAimOf>>();
  /** Who a resident is to the day's picker: their household, kin and aim. */
  function personOf(actor: Actor): Person {
    const byId = (id: string) => world.initialActors.find((a) => a.id === id);
    const household = world.households?.find((h) => h.members.includes(actor.id));
    const kin = (actor.relations ?? []).flatMap((r) => {
      const other = byId(r.other);
      return other && other.kind === "human" ? [{ actor: other, kind: r.kind }] : [];
    });
    let aim = aims.get(actor.id);
    if (!aim && actor.id !== "player") {
      aim = lifeAimOf(seed, pack.setting, actor, world.initialActors, world.households);
      aims.set(actor.id, aim);
    }
    const kit = livelihoodOf(pack, actor);
    return {
      actor,
      household,
      kin,
      aim,
      work: `${kit?.label ?? ""} ${kit?.activity ?? ""} ${actor.role}`,
      conditions: (id) => conditions?.get(id),
    };
  }
  /** The day's own doings for one resident, placed in their settlement. */
  function dayOf(actor: Actor, plan: SettlementPlan, clock: number) {
    const site = plan.work.get(actor.id);
    if (!site) return undefined;
    plan.kinGraves ??= kinGraves(world.households ?? [], plan.objects);
    const person = personOf(actor);
    const subjectAt = (subject?: string) => {
      const other = person.kin.find((k) => k.actor.id === subject)?.actor ?? world.initialActors.find((a) => a.id === subject);
      if (!other) return undefined;
      const same = other.householdId && other.householdId === actor.householdId;
      return { home: plan.work.get(other.id)?.home ?? (same ? site.home : undefined), name: other.name.split(" ")[0] };
    };
    const can = (want: Parameters<typeof placeFor>[6]) =>
      typeof want === "object" && ("kin" in want || "subject" in want) ||
      !!placeFor(plan, seed, actor.id, site.home, site.work, pack.year, want, undefined, false, actor);
    const items = agendaOf(seed, pack.setting, clock, person, can).map((item) => ({
      ...item,
      subjectAt: subjectAt(item.subject),
    }));
    return { site, items, festival: festivalOf(pack.setting, clock) };
  }
  /** A key for what makes one day's routine differ from another's. */
  function dayKey(actor: Actor | undefined, plan: SettlementPlan | undefined, day: number) {
    if (!actor || !plan) return "";
    const d = dayOf(actor, plan, day * 86400 + 43200);
    return [d?.festival?.id ?? "", ...(d?.items.map((i) => `${i.id}:${i.subject ?? ""}`) ?? [])].join("|");
  }
  function getPlan(
    cx: number,
    cy: number,
    id?: string,
  ): SettlementPlan | undefined {
    const s = id ? sitesIn(cx, cy).find((p) => p.id === id) : site(cx, cy);
    if (!s) return;
    const old = plans.get(s.id);
    if (old) return old;
    const connections: Road[] = [];
    if (transport || trunk)
      connections.push(
        // A railway or a motorway is no street: the town does not build along it.
        ...countryRoads({
          x: s.center.x - s.profile.radius - 40,
          y: s.center.y - s.profile.radius - 40,
          w: s.profile.radius * 2 + 80,
          h: s.profile.radius * 2 + 80,
        }).filter((r) => r.kind !== "rail" && !trunk?.motorways.has(r.id)),
      );
    const others = [-1, 0, 1]
      .flatMap((dy) => [-1, 0, 1].flatMap((dx) => sitesIn(cx + dx, cy + dy)))
      .filter((o) => o.id !== s.id && o.accepts);
    const coastal=(pack.setting?.worksiteRevision??1)>=5 && !!fishingWaterfront(pack.setting!);
    // Scale fringe claims so a small neighbouring quarter cannot consume a city's waterfront.
    const foreign=(x:number,y:number)=>{
      const own=((x-s.center.x)**2+(y-s.center.y)**2)/s.profile.radius**2;
      return others.some(o=>o.accepts!(x,y) || coastal &&
        (((x-o.center.x)**2+(y-o.center.y)**2)/o.profile.radius**2<own ||
          ((x-o.center.x)**2+(y-o.center.y)**2)/o.profile.radius**2===own && o.id<s.id));
    };
    const strip = trunk?.through.get(s.id);
    const plan = planSettlement(
      strip ? { ...s, rail: strip } : s,
      s.pack ?? pack,
      seed,
      terraces && gradesGround(s) ? gradedSample(s) : land.sample,
      connections,
      foreign,
      terraces && gradesGround(s) ? townGrade(s) : undefined,
      s.home ? land.piers?.() : undefined,
      (x, y) => trunkArt.get(cellKey(x,y))?.some(([ax,ay,bx,by]) => {
        const dx=bx-ax, dy=by-ay;
        const t=Math.max(0,Math.min(1,((x+.5-ax)*dx+(y+.5-ay)*dy)/(dx*dx+dy*dy || 1)));
        return Math.hypot(x+.5-ax-t*dx,y+.5-ay-t*dy)<2.6;
      }) ?? false,
      land.terminal?.siteId===s.namedId ? land.terminal : undefined,
    );
    connectYard(plan);
    if(plan.terminal)terminalSite=s.id;
    plans.set(s.id, plan);
    // Cells near this plan were decorated while it was still being drawn.
    decorations.clear();
    eligibleTrees.clear();
    neighborCache.clear();
    if (plans.size > 48)
      for (const id of plans.keys())
        if (!active.has(id) && id !== s.id) {
          plans.delete(id);
          // Routines belong to the plan they were searched against. Kept past
          // it they are an unbounded leak, one entry per resident of every
          // settlement ever walked through; rebuilt after it they come from the
          // same seeded plan and the same terrain, so they come back identical.
          for (const rid of routines.keys())
            if (rid.startsWith(`${id}-`)) routines.delete(rid);
          for (const rid of dormant)
            if (rid.startsWith(`${id}-`)) dormant.delete(rid);
          routineRank.delete(id);
          routineOffset.delete(id);
          break;
        }
    return plan;
  }
  const yardIndex = new WeakMap<SettlementPlan, Map<string, string>>();
  /** Household plot cells by owner, built once per plan: a route search asks
   * for thousands of cells and a city has hundreds of plots. */
  function yardOwners(p: SettlementPlan) {
    let index = yardIndex.get(p);
    if (!index) {
      index = new Map();
      for (const plot of p.plots) {
        if (plot.kind !== "household" || !plot.owner) continue;
        for (let y = plot.y; y < plot.y + plot.h; y++)
          for (let x = plot.x; x < plot.x + plot.w; x++)
            index.set(cellKey(x, y), plot.owner);
      }
      yardIndex.set(p, index);
    }
    return index;
  }
  const neighborCache = new Map<string, SettlementPlan[]>();
  function nearby(x: number, y: number) {
    const bx = Math.floor(x / 64),
      by = Math.floor(y / 64),
      key = cellKey(bx, by),
      old = neighborCache.get(key);
    if (old) return old;
    const c = coord(x, y),
      result: SettlementPlan[] = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        for (const s of sitesIn(c.x + dx, c.y + dy)) {
          // Coastal homes and work areas can stand beyond the town's fields.
          const reach = Math.max(
            s.profile.radius + 8 + (s.profile.fields !== "none" || s.profile.outfields
              ? Math.max(64, territoryReach(s.profile.radius, s.pack ?? pack)) : 64),
            (pack.setting?.worksiteRevision??1)>=5 && !!fishingWaterfront((s.pack??pack).setting!) ? s.profile.radius+180 : 0,
          );
          // Measured to the block's centre, so half a block further; a
          // feeder canal runs up to 24 cells past the fields.
          if (
            Math.abs(s.center.x - (bx * 64 + 32)) > reach + 56 ||
            Math.abs(s.center.y - (by * 64 + 32)) > reach + 56
          )
            continue;
          const p = getPlan(s.cx, s.cy, s.id);
          if (p) result.push(p);
        }
      }
    trimCache(neighborCache, 96);
    neighborCache.set(key, result);
    return result;
  }
  // In the motor age the country roads between towns are blacktop, drawn
  // from their routes as strokes like any town's roads.
  const blacktop =
    pack.setting && motorized(pack.setting)
      ? blacktopLine(roadMarkings(pack.setting).centre)
      : undefined;
  const regionalArt = new Map<string, ReturnType<typeof pathArt>>();
  function regionalStrokes(x: number, y: number) {
    if (!blacktop || !(transport || trunk)) return [];
    const c = coord(x, y),
      key = cellKey(c.x, c.y);
    let index = regionalArt.get(key);
    if (!index) {
      const area = {
        x: c.x * DISTRICT_SIZE - land.origin.x - 8,
        y: c.y * DISTRICT_SIZE - land.origin.y - 8,
        w: DISTRICT_SIZE + 16,
        h: DISTRICT_SIZE + 16,
      };
      const made = countryRoads(area).filter((r) => r.kind !== "bridge" && r.kind !== "rail");
      index = pathArt(made.filter((r) => !trunk?.motorways.has(r.id)), true, false, false, blacktop,
        roadMarkings(pack.setting!).drive === "left");
      // A carriageway runs one way: its middle line divides two lanes.
      for (const [k, strokes] of pathArt(made.filter((r) => trunk?.motorways.has(r.id)), true, false, false, "white"))
        index.set(k, [...(index.get(k) ?? []), ...strokes]);
      trimCache(regionalArt, 32);
      regionalArt.set(key, index);
    }
    return index.get(cellKey(x, y)) ?? [];
  }
  /** Every road stroke drawn on a cell: its settlements' roads and, in the
   * motor age, the country roads between them. */
  function strokesAt(x: number, y: number) {
    return nearby(x, y)
      .flatMap((p) => {
        let index = pathArtCache.get(p);
        if (!index) {
          const revised = !!pack.setting?.streetRevision;
          const streetCells = new Set<string>();
          for (const r of p.roads) {
            if (r.width < 1) continue;
            for (const pt of r.points)
              for (let dy = -r.width; dy <= r.width; dy++)
                for (let dx = -r.width; dx <= r.width; dx++)
                  streetCells.add(cellKey(pt.x + dx, pt.y + dy));
          }
          // A stepping-stone front walk replaces the bare dirt stroke on its door spur.
          const steppingWalk = (r: (typeof p.roads)[number]) =>
            r.kind === "path" &&
            r.points.length >= 2 &&
            r.points.some((pt) => p.pavement?.get(cellKey(pt.x, pt.y)) === "stepping") &&
            r.points.slice(0, -1).every((pt) => {
              const k = cellKey(pt.x, pt.y);
              return p.pavement?.get(k) === "stepping" || streetCells.has(k) || !!p.plinths?.has(k);
            });
          const drawnRoads = p.roads.filter((r) => !steppingWalk(r));
          index = pathArt(
            p.site.profile.paved && !revised && !blacktop
              ? []
              : blacktop
                ? // Composed streets are drawn as paving, and regional country
                  // roads are drawn once by `regionalStrokes` — drawing them
                  // again here simplified them differently and split the road.
                  drawnRoads.filter(
                    (r) =>
                      !/-(street|avenue|row)-/.test(r.id) &&
                      (!(transport || trunk) || r.id.startsWith(`${p.site.id}-`)),
                  )
                : drawnRoads,
            !!pack.setting?.roadRevision,
            revised && !wheeledTraffic(pack.setting!) ? false : undefined,
            // Motor traffic had cleared horses off most streets by about 1920.
            (pack.setting?.year ?? 0) >= 1920 ? false : undefined,
            blacktop,
          );
          pathArtCache.set(p, index);
        }
        return index.get(cellKey(x, y)) ?? [];
      })
      .concat(regionalStrokes(x, y));
  }
  /** True when cell `(x, y)` lies on a paved/gravel road's drawn surface or shoulder. */
  function onBlacktop(x: number, y: number, pad = 0.5) {
    if (!blacktop) return false;
    const px = x + 0.5,
      py = y + 0.5;
    for (const s of strokesAt(x, y)) {
      if (!s.paved) continue;
      const dx = s.b[0] - s.a[0],
        dy = s.b[1] - s.a[1];
      const t = Math.max(
        0,
        Math.min(1, ((px - s.a[0]) * dx + (py - s.a[1]) * dy) / (dx * dx + dy * dy || 1)),
      );
      if (Math.hypot(px - (s.a[0] + t * dx), py - (s.a[1] + t * dy)) <= s.radius + pad)
        return true;
    }
    return false;
  }
  const poles = pack.setting ? poleStyle(pack.setting) : 0;
  const roadLamp = highwayLampFor(pack);
  /** Poles stand just past the ditch of a country road, one every ten cells
   * along its polyline, linked directly to the next pole in the chain; highway
   * street lamps stand on the opposite shoulder facing inward over the lanes. */
  const POLE_SPACING = 10;
  const LAMP_SPACING = 14;
  type Pole = {
    id: string;
    x: number;
    y: number;
    sprite: string;
    solid: true;
    wire?: { x: number; y: number };
    flipX?: boolean;
  };
  function buildPoles(
    roads: readonly Road[],
    area?: { x: number; y: number; w: number; h: number },
  ) {
    const out = new Map<string, Pole>();
    if (!blacktop) return out;
    const placed: { x: number; y: number }[] = [];
    // Chains run past the area so a span crossing its edge still finds its far pole.
    const inArea = (x: number, y: number, pad = 0) =>
      !area || (x >= area.x - pad && x < area.x + area.w + pad && y >= area.y - pad && y < area.y + area.h + pad);
    const freePole = (x: number, y: number, pad = 0.65) => {
      const f = land.sample(x, y), k = cellKey(x, y);
      if (f.quay || Math.min(f.water, ...(f.seasonal ?? [])) < 0 || onStep(x, y)) return false;
      if (onBlacktop(x, y, pad)) return false;
      // Nothing stands in the mouth of a junction.
      if (strokesAt(x, y).some((s) => s.stop && Math.hypot(x + 0.5 - s.stop.at[0], y + 0.5 - s.stop.at[1]) < 9)) return false;
      if (nearby(x, y).some((p) => p.solid.has(k) || p.reserved.has(k) || p.built?.has(k))) return false;
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < 5)) return false;
      return true;
    };
    for (const road of roads) {
      if (
        road.kind === "bridge" ||
        road.kind === "rail" ||
        road.width < 1 ||
        road.points.length < 2 ||
        (road.kind === "lane" && road.id.includes("-field")) ||
        /-(street|avenue|row)-/.test(road.id)
      )
        continue;
      const pts = simplifyPath(road.points, 2.0);
      if (pts.length < 2) continue;
      // Pick one canonical side of the road regardless of routing direction.
      const first = pts[0],
        last = pts[pts.length - 1];
      const sideSign =
        last.x < first.x || (last.x === first.x && last.y < first.y) ? -1 : 1;
      const chain: Pole[] = [];
      let dist = 0,
        nextAt = POLE_SPACING * 0.5;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1],
          b = pts[i],
          seg = Math.hypot(b.x - a.x, b.y - a.y);
        if (seg < 0.01) continue;
        const ux = (b.x - a.x) / seg,
          uy = (b.y - a.y) / seg;
        const nx = -uy * sideSign,
          ny = ux * sideSign;
        while (nextAt <= dist + seg) {
          const t = (nextAt - dist) / seg;
          const px = a.x + (b.x - a.x) * t + 0.5 + nx * 3.8,
            py = a.y + (b.y - a.y) * t + 0.5 + ny * 3.8;
          const bx = Math.floor(px),
            by = Math.floor(py);
          const nudges: [number, number][] = [
            [0, 0],
            [Math.round(nx), Math.round(ny)],
            [Math.round(ux), Math.round(uy)],
            [-Math.round(ux), -Math.round(uy)],
          ];
          for (const [dx, dy] of nudges) {
            const x = bx + dx,
              y = by + dy;
            if (!inArea(x, y, POLE_SPACING * 2)) continue;
            if (!freePole(x, y)) continue;
            const variant =
              poles === 0 && random(seed, "pole", x, y) < 0.2 ? 2 : poles;
            const pole: Pole = {
              id: `pole-${x}-${y}`,
              x,
              y,
              sprite: `study-propb-utility-pole-${variant}`,
              solid: true,
            };
            placed.push({ x, y });
            chain.push(pole);
            break;
          }
          nextAt += POLE_SPACING;
        }
        dist += seg;
      }
      for (let i = 0; i < chain.length - 1; i++) {
        const cur = chain[i],
          nxt = chain[i + 1];
        if (Math.hypot(nxt.x - cur.x, nxt.y - cur.y) <= POLE_SPACING * 1.8)
          cur.wire = { x: nxt.x, y: nxt.y };
      }
      for (const pole of chain) if (inArea(pole.x, pole.y)) out.set(cellKey(pole.x, pole.y), pole);
      // Highway-style street lights along the opposite shoulder, arms turned
      // inward over the asphalt so their cones pool onto the carriageway.
      if (roadLamp) {
        let ldist = 0,
          nextLamp = LAMP_SPACING * 0.5;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1],
            b = pts[i],
            seg = Math.hypot(b.x - a.x, b.y - a.y);
          if (seg < 0.01) continue;
          const ux = (b.x - a.x) / seg,
            uy = (b.y - a.y) / seg;
          const nx = uy * sideSign,
            ny = -ux * sideSign;
          while (nextLamp <= ldist + seg) {
            const t = (nextLamp - ldist) / seg;
            const px = a.x + (b.x - a.x) * t + 0.5 + nx * 3.25,
              py = a.y + (b.y - a.y) * t + 0.5 + ny * 3.25;
            const bx = Math.floor(px),
              by = Math.floor(py);
            const nudges: [number, number][] = [
              [0, 0],
              [Math.round(nx), Math.round(ny)],
              [Math.round(ux), Math.round(uy)],
              [-Math.round(ux), -Math.round(uy)],
            ];
            for (const [dx, dy] of nudges) {
              const x = bx + dx,
                y = by + dy;
              if (
                area &&
                (x < area.x || x >= area.x + area.w || y < area.y || y >= area.y + area.h)
              )
                continue;
              if (!freePole(x, y, 0.55)) continue;
              const lamp: Pole = {
                id: `road-lamp-${x}-${y}`,
                x,
                y,
                sprite: roadLamp.sprite,
                solid: true,
                // Unflipped lamp arms reach right (+x): flip when standing on
                // the east/right side of the road so the head overhangs asphalt.
                flipX: nx > 0.2 || (Math.abs(nx) <= 0.2 && ny > 0),
              };
              placed.push({ x, y });
              out.set(cellKey(x, y), lamp);
              break;
            }
            nextLamp += LAMP_SPACING;
          }
          ldist += seg;
        }
      }
    }
    return out;
  }
  const settlementPoles = new WeakMap<SettlementPlan, Map<string, Pole>>();
  const regionalPoleCache = new Map<string, Map<string, Pole>>();
  function regionalPoles(x: number, y: number) {
    if (!blacktop || !(transport || trunk)) return undefined;
    const c = coord(x, y),
      key = cellKey(c.x, c.y);
    let index = regionalPoleCache.get(key);
    if (!index) {
      const box = {
        x: c.x * DISTRICT_SIZE - land.origin.x,
        y: c.y * DISTRICT_SIZE - land.origin.y,
        w: DISTRICT_SIZE,
        h: DISTRICT_SIZE,
      };
      const area = { x: box.x - 16, y: box.y - 16, w: box.w + 32, h: box.h + 32 };
      index = buildPoles(countryRoads(area), box);
      trimCache(regionalPoleCache, 32);
      regionalPoleCache.set(key, index);
    }
    return index.get(cellKey(x, y));
  }
  function poleAt(x: number, y: number) {
    if (!blacktop) return undefined;
    const key = cellKey(x, y);
    for (const p of nearby(x, y)) {
      let index = settlementPoles.get(p);
      if (!index) {
        const local =
          transport || trunk
            ? p.roads.filter((r) => r.id.startsWith(`${p.site.id}-`))
            : p.roads;
        index = buildPoles(local);
        settlementPoles.set(p, index);
      }
      const found = index.get(key);
      if (found) return found;
    }
    return regionalPoles(x, y);
  }
  const roadCache = new Map<string, Map<string, Terrain>>(prepared?.roads);
  function regionalRoads(x: number, y: number) {
    if (!regional) return new Map<string, Terrain>();
    const c = coord(x, y),
      key = cellKey(c.x, c.y),
      old = roadCache.get(key);
    if (old) return old;
    const tiles = new Map<string, Terrain>();
    if (transport || trunk) {
      const area = {
        x: c.x * DISTRICT_SIZE - land.origin.x,
        y: c.y * DISTRICT_SIZE - land.origin.y,
        w: DISTRICT_SIZE,
        h: DISTRICT_SIZE,
      };
      for (const r of countryRoads(area))
        roadCells(r, (px, py) => {
          if (
            px >= area.x &&
            px < area.x + area.w &&
            py >= area.y &&
            py < area.y + area.h
          )
            tiles.set(cellKey(px, py), r.kind === "bridge" ? "bridge" : "dirt");
        });
      trimCache(roadCache, 32);
      roadCache.set(key, tiles);
      return tiles;
    }
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        for (const a of sitesIn(c.x + dx, c.y + dy)) {
          for (const [ex, ey] of [
            [0, 0],
            [1, 0],
            [0, 1],
          ]) {
            for (const b of sitesIn(a.cx + ex, a.cy + ey)) {
              if (a.id === b.id || (ex === 0 && ey === 0 && a.id > b.id))
                continue;
              if (roadless(a.pack ?? pack) || roadless(b.pack ?? pack))
                continue;
              for (const r of link(a, b))
                roadCells(r, (px, py) => {
                  if (coord(px, py).x === c.x && coord(px, py).y === c.y)
                    tiles.set(
                      cellKey(px, py),
                      land.sample(px, py).water < 0 ? "bridge" : "dirt",
                    );
                });
            }
          }
        }
      }
    trimCache(roadCache, 32);
    roadCache.set(key, tiles);
    return tiles;
  }
  const previewNeighbor = pack.setting
    ? adjacentTerrain(pack.setting)
    : undefined;
  const waters = pack.setting?.lon !== undefined ? waterscape(pack.setting) : undefined;
  const settingAt = (x: number, y: number) =>
    pack.setting?.geographyMode === "configured"
      ? pack.setting
      : (regional?.settingAt(x, y) ?? pack.setting!);
  const habitatCache = new Map<string, ReturnType<typeof habitatAt>>();
  /** A settlement stands in a clearing: without this a woodland village is
   * drawn on forest-floor litter and never shows its grass. Reads sites, not
   * plans, because planning itself samples habitat. */
  function clearing(x: number, y: number) {
    const c = coord(x, y);
    let best = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        for (const s of sitesIn(c.x + dx, c.y + dy)) {
          const r = s.profile.radius,
            d = Math.hypot(x - s.center.x, y - s.center.y);
          best = Math.max(best, Math.min(1, (r + 14 - d) / 18));
        }
    return best;
  }
  /** `wild` is the ground as it was before anyone cleared it: standing trees
   * are chosen from that, so a village keeps some of the wood it was cut from. */
  /** +1 on the brow just above a bank, -1 at its foot, fading to 0 three
   * cells away, so communities change along the step rather than across it. */
  function brink(x: number, y: number) {
    const tier = Math.round(land.sample(x, y).elevation / 14);
    for (let d = 1; d <= 3; d++) {
      let above = false,
        below = false;
      for (let dy = -d; dy <= d; dy++)
        for (let dx = -d; dx <= d; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
          const t = Math.round(land.sample(x + dx, y + dy).elevation / 14);
          if (t > tier) above = true;
          else if (t < tier) below = true;
        }
      if (above !== below) return (below ? 1 : -1) * (1 - (d - 1) / 3);
      if (above) return 0;
    }
    return 0;
  }
  function habitat(x: number, y: number, wild = false) {
    const key = wild ? `w${cellKey(x, y)}` : cellKey(x, y);
    let value = habitatCache.get(key);
    if (!value) {
      const setting = settingAt(x, y);
      const cleared = wild ? 0 : clearing(x, y);
      value = habitatAt(
        setting.environment!.ecology,
        setting.season,
        seed,
        x + land.origin.x,
        y + land.origin.y,
        land.sample(x, y),
        setting.environment!.colorway,
        cleared,
        brink(x, y),
      );
      if (pack.setting?.ecologyRevision === 1 && regional)
        value.blend = regional.ecologyAt(x, y).parts;
      if (setting.climate === "arid" && value.wet < 0.5) value.dry = true;
      const pattern = value.site
        ? undefined
        : vegetationPattern(setting, land.sample(x, y));
      if (pattern) value.vegetation = pattern;
      if (value.vegetation === "savanna" || value.vegetation === "steppe") {
        value.exposed *= 0.55;
        value.cover = Math.min(1, value.cover * 1.3 + 0.12);
      } else if (value.vegetation === "alpine") {
        value.exposed = Math.min(1, value.exposed + 0.2);
        value.cover *= 0.45;
      }
      if (!value.vegetation &&
        (value.ecology.includes("woodland") || value.colorway === "swamp"))
        value.grove = groveAt(seed, x + land.origin.x, y + land.origin.y) * (1 - cleared * 0.95);
      {
        const ax = x + land.origin.x, ay = y + land.origin.y;
        const prairie = value.colorway === "prairie";
        const growth = 0.82 * noise(seed, ax, ay, 30, "ground-growth") +
          0.18 * noise(seed, ax, ay, 9, "ground-growth-fringe") +
          (prairie ? 0.12 : 0) + value.wet * 0.14 - value.exposed * 0.18;
        value.lushness = Math.min(1, Math.max(0, (growth - 0.38) / 0.45)) ** 1.8;
        const region = value.site?.region ?? value;
        value.rainSeasonBlooms = setting.climate === "monsoon" || region.ecology === "savanna" ||
          region.colorway === "sahel" || region.colorway === "monsoon";
      }
      trimCache(habitatCache, 65536);
      habitatCache.set(key, value);
    }
    return value;
  }
  function ground(x: number, y: number): Terrain {
    const f = land.sample(x, y);
    if (f.quay && f.water >= 0 && f.water < QUAY_APRON - 0.75) return "paving";
    if (
      !f.ecologyParts &&
      regional &&
      f.water >= (f.shoreWidth ?? 3) &&
      (regional.landUse(x, y) === "rock" ||
        ((f.summit ? f.elevation / f.summit >= 0.6 : f.elevation >= 28) &&
          f.moisture < 0.6 &&
          noise(
            seed,
            x + land.origin.x,
            y + land.origin.y,
            45,
            "exposed-rock",
          ) > 0.56))
    )
      return "rock";
    if (regional?.landUse(x, y) === "fields" && f.water >= 0) return "field";
    if (f.ecologyParts) {
      if (f.water < 0) return "water";
      if (f.snow) return "snow";
      const id = habitat(x, y).site!.primary;
      return id === "rocky"
        ? "rock"
        : id === "barren" || id === "shore"
          ? "sand"
          : ["marsh", "swamp", "bog"].includes(id)
            ? "marsh"
            : id === "scrub"
              ? "dry"
              : "grass";
    }
    const profile =
      ecologyProfiles[
        localEcology(
          settingAt(x, y),
          seed,
          x + (regional ? land.origin.x : 0),
          y + (regional ? land.origin.y : 0),
          f,
        )
      ];
    return f.water < 0
      ? "water"
      : f.water < (f.shoreWidth ?? 3)
        ? "sand"
        : f.snow
          ? "snow"
          : profile.surface === "sand"
            ? "sand"
            : profile.surface === "damp"
              ? "marsh"
              : profile.surface === "dry"
                ? "dry"
                : "grass";
  }
  /** The season on the clock, set by the engine as the year turns: fields
   * are drawn and worked at the stage this season gives their crop. */
  let liveSeason = (pack.setting?.season ?? "summer") as import("../../content/agriculture/types").Season;
  const seasonalWaters = waters && seasons.map((season) => waterscape({ ...pack.setting!, season }));
  // Water whose ice or colour changes with the season is resolved live everywhere.
  const waterTurns = !!seasonalWaters && (seasonalWaters.some((w) => w.ice) || new Set(seasonalWaters.map((w) => w.tint)).size > 1);
  let liveWaters = waters,
    liveTide = 0,
    waterStamp = 0;
  /** The crop on a cell, with its stage for this world's season, or the
   * ditch beside a lane. */
  function fieldAt(
    x: number,
    y: number,
  ):
    | (FieldCell & {
        stage: import("../../content/agriculture/types").CropStage;
        ditch?: boolean;
      })
    | undefined {
    const k = cellKey(x, y);
    for (const p of nearby(x, y)) {
      const cell = p.fields?.get(k);
      if (cell)
        return {
          ...cell,
          stage: cropStage(cell.crop, liveSeason, pack.setting?.lat ?? 0),
        };
    }
  }
  /** A canal cell: which way the water runs, from its neighbours, and
   * whether the channel has any water in it this season. */
  function canalAt(
    x: number,
    y: number,
  ): { axis: "x" | "y"; dry: boolean; wide: boolean } | undefined {
    for (const p of nearby(x, y)) {
      const cut = p.canals?.get(cellKey(x, y));
      if (!cut) continue;
      const along =
        p.canals!.has(cellKey(x + 1, y)) || p.canals!.has(cellKey(x - 1, y));
      return { axis: along ? "x" : "y", dry: cut === "dry" || cut === "ditch", wide: cut === "ditch" || cut === "moat" };
    }
  }
  const forms = new WeakMap<SettlementPlan, UrbanForm>();
  function terrain(x: number, y: number, space = "outside"): Terrain {
    if (space !== "outside") return "floor";
    const k = cellKey(x, y);
    let selected: Terrain | undefined;
    for (const p of nearby(x, y)) {
      const t = p.surface.get(k);
      if (t === "bridge") return t;
      if (t) selected = t;
    }
    return selected ?? regionalRoads(x, y).get(k) ?? ground(x, y);
  }
  const treeCandidates = new Map<string, TreeCandidate | null>();
  const eligibleTrees = new Map<string, TreeCandidate | null>();
  const keptTree = (x: number, y: number, h: { ecology: string }) =>
    h.ecology === "tropical-woodland" && clearing(x, y) > 0.3 ? keptTrees(settingAt(x, y)) : [];
  function candidate(x: number, y: number): TreeCandidate | undefined {
    const key = cellKey(x, y);
    if (treeCandidates.has(key)) return treeCandidates.get(key) ?? undefined;
    const ax = x + land.origin.x,
      ay = y + land.origin.y;
    const bx = Math.floor(ax / 2),
      by = Math.floor(ay / 2);
    let value: TreeCandidate | undefined;
    if (
      ax === bx * 2 + Math.floor(random(seed, "tree-x", bx, by) * 2) &&
      ay === by * 2 + Math.floor(random(seed, "tree-y", bx, by) * 2)
    ) {
      const f = land.sample(x, y),
        felled = clearing(x, y) * 0.6,
        h = habitat(x, y, true);
      if (
        f.water > (f.shoreWidth ?? 3) &&
        random(seed, "tree-felled", ax, ay) >= felled &&
        habitatTree(
          h,
          seed,
          ax,
          ay,
          h.blend?.reduce(
            (sum, p) => sum + ecologyProfiles[p.ecology].trees * p.weight,
            0,
          ) ?? ecologyProfiles[h.ecology].trees,
          true,
        )
      ) {
        let sprite = vegetationTree(
          settingAt(x, y),
          h,
          f,
          random(seed, "vegetation-species", ax, ay),
        );
        if (sprite === "nature-tropical-broadleaf")
          sprite = broadleafAge(random(seed, "tree-age", ax, ay));
        // Forest villages spare and plant oil palms and fruit trees: old
        // palm stands still mark where Congo villages once were.
        const kept = keptTree(x, y, h);
        if (kept.length) sprite = kept[Math.floor(random(seed, "kept-tree", ax, ay) * kept.length)];
        if (sprite)
          value = {
            sprite,
            radius: crownRadius(sprite),
            priority:
              random(seed, "tree-priority", ax, ay) +
              (sprite.endsWith("giant") ? 0.3 : 0),
          };
      }
    }
    trimCache(treeCandidates, 65536);
    treeCandidates.set(key, value ?? null);
    return value;
  }
  const placeBuckets = new WeakMap<SettlementPlan, Map<string, Place[]>>();
  /** Places of a plan within a 32-cell bucket and its neighbours. */
  function placesNear(plan: SettlementPlan, x: number, y: number) {
    let buckets = placeBuckets.get(plan);
    if (!buckets) {
      buckets = new Map();
      for (const b of plan.places)
        for (
          let by = Math.floor(b.y / 32);
          by <= Math.floor((b.y + b.h) / 32);
          by++
        )
          for (
            let bx = Math.floor(b.x / 32);
            bx <= Math.floor((b.x + b.w) / 32);
            bx++
          ) {
            const key = cellKey(bx, by),
              list = buckets.get(key) ?? [];
            list.push(b);
            buckets.set(key, list);
          }
      placeBuckets.set(plan, buckets);
    }
    const bx = Math.floor(x / 32),
      by = Math.floor(y / 32),
      out: Place[] = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const list = buckets.get(cellKey(bx + dx, by + dy));
        if (list) out.push(...list);
      }
    return out;
  }
  function settledTree(x: number, y: number, tree: TreeCandidate) {
    let near = false;
    for (const plan of nearby(x, y))
      for (const b of placesNear(plan, x, y)) {
        const distance = Math.hypot(
          Math.max(b.x - x, 0, x - (b.x + b.w)),
          Math.max(b.y - y, 0, y - (b.y + b.h)),
        );
        if (distance < tree.radius + 2) return false;
        if (distance < tree.radius + 12) near = true;
      }
    {
      const envelope = treePlacementEnvelope(tree.sprite, { x, y }),
        visible = [...envelope.occupied, ...envelope.clearance];
      for (const p of visible) {
        const k = cellKey(p.x, p.y);
        if (
          onBlacktop(p.x, p.y, 0.3) ||
          regionalRoads(p.x, p.y).has(k) ||
          nearby(p.x, p.y).some((plan) => {
            const claims = plan.placement;
            return (
              (claims?.occupied ?? plan.solid).has(k) ||
              (claims?.access ?? plan.traffic).has(k) ||
              claims?.clearance.has(k) ||
              pack.setting?.placementRevision === 1 && cultivatedAt(plan, p.x, p.y)
            );
          })
        )
          return false;
      }
      return (
        !near ||
        random(seed, "settlement-tree", x + land.origin.x, y + land.origin.y) <
          0.6
      );
    }
    // Trees must not lean across a road immediately beside their trunk.
    for (const [dx, dy] of [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
    ]) {
      if (
        regionalRoads(x + dx, y + dy).has(cellKey(x + dx, y + dy)) ||
        nearby(x, y).some((p) =>
          ["dirt", "paving", "bridge"].includes(
            p.surface.get(cellKey(x + dx, y + dy)) ?? "",
          ),
        )
      )
        return false;
    }
    return (
      !near ||
      random(seed, "settlement-tree", x + land.origin.x, y + land.origin.y) <
        0.35
    );
  }
  function shelterAt(x: number, y: number) {
    const f = land.sample(x, y);
    let around = 0;
    for (const [dx, dy] of [[5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4]])
      around += land.sample(x + dx, y + dy).elevation;
    const rise = (f.elevation - around / 8) / 14;
    return Math.max(0.25, Math.min(2, 1 - rise * 0.8));
  }
  function eligibleTree(x: number, y: number): TreeCandidate | undefined {
    const key = cellKey(x, y);
    if (eligibleTrees.has(key)) return eligibleTrees.get(key) ?? undefined;
    const tree = candidate(x, y);
    let value: TreeCandidate | undefined;
    if (tree) {
      const f = land.sample(x, y), h = habitat(x, y),
        ax = x + land.origin.x, ay = y + land.origin.y,
        n = random(seed, "v3-decoration", ax, ay);
      const situation = pack.setting?.situation;
      const blocked = situation?.landform === "islet" || situation?.landform === "open-ocean" ||
        situation?.camp && situation.camp !== "none" && Math.hypot(x, y) < 25 ||
        blacktop && poleAt(x, y) ||
        saltPan(seed, ax, ay, h.colorway, f.elevation === 0, h.wet, f.water) > 0.3;
      const kept = keptTree(x, y, h).length > 0;
      const stand = h.grove === undefined ? 1 : Math.max(kept ? 0.35 : 0, Math.min(1, (h.grove - 0.3) / 0.4));
      // A tall crown just south of a house would hide its front and door.
      const front = kept && nearby(x, y).some((plan) =>
        placesNear(plan, x, y).some((b) => x >= b.x - 1 && x <= b.x + b.w && y >= b.y + b.h && y < b.y + b.h + 6));
      const opening = h.grove !== undefined || h.site || noise(seed, ax, ay, 22, "vegetation-openings") >= 0.4;
      if (!blocked && !front && sceneryAllowed(x, y, key, f) && ground(x, y) !== "rock" && opening &&
        !(f.water < 3 && n < 0.05 || f.water < 8 && f.moisture > 0.68 && n < 0.12) &&
        random(seed, "tree-density-thinning", ax, ay) < (h.site ? 0.75 : 0.34) * shelterAt(x, y) * stand &&
        settledTree(x, y, tree)) value = tree;
    }
    trimCache(eligibleTrees, 65536);
    eligibleTrees.set(key, value ?? null);
    return value;
  }
  const decorations = new Map<string, ReturnType<typeof decorate> | null>();
  /** Per cell, once: the renderer, the collision test and every route search
   * ask the same cell many times, and the answer only depends on plans that
   * nearby() has already built. */
  let decorationEdit:
    | ((
        x: number,
        y: number,
        base: Decoration | undefined,
      ) => Decoration | undefined)
    | undefined;
  function decoration(x: number, y: number) {
    const grown = generated(x, y);
    return decorationEdit ? decorationEdit(x, y, grown) : grown;
  }
  function generated(x: number, y: number) {
    const k = cellKey(x, y);
    const old = decorations.get(k);
    if (old !== undefined) return old ?? undefined;
    const value = decorate(x, y, k);
    trimCache(decorations, 131072);
    decorations.set(k, value ?? null);
    return value;
  }
  /** Grass thinned under a lone tree or big bush. Closed wood is left to the
   * raster's litter floor, or every forest would turn to bare earth. */
  function crownWear(x: number, y: number) {
    let wear = 0, crowns = 0;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const d = decoration(x + dx, y + dy);
        if (!d?.solid || d.sprite === "rock" || /cypress|poplar|palm|sapling/.test(d.sprite)) continue;
        crowns++;
        const reach = Math.min(2.6, Math.max(1.8, crownRadius(d.sprite) * 0.8));
        const lobe = reach * (0.8 + noise(seed, x + land.origin.x, y + land.origin.y, 2, "crown-wear") * 0.4);
        // Held under the raster's 0.48 turf edge, so it thins steadily to the trunk
        // instead of turning to rimmed bare earth like a path.
        wear = Math.max(wear, 0.47 * Math.min(1, 1.3 - 1.3 * Math.hypot(dx, dy) / lobe));
      }
    return crowns > 3 ? 0 : wear;
  }
  function sceneryAllowed(x: number, y: number, k: string, f: ReturnType<typeof land.sample>) {
    if (f.quay || f.landscape?.kind === "arroyo" && f.landscape.strength > 0.35) return false;
    if (onBlacktop(x, y, 0.5)) return false;
    // Nothing stands where the flood or the winter playa comes.
    return !(Math.min(f.water, ...(f.seasonal ?? [])) < 0 || nearby(x, y).some(p =>
      p.reserved.has(k) || p.solid.has(k) ||
      pack.setting?.placementRevision === 1 && cultivatedAt(p, x, y) ||
      p.enclosures.some(pen => Math.hypot(x - pen.gate.x, y - pen.gate.y) < 4) ||
      p.site.profile.paved && Math.hypot(x - p.site.center.x, y - p.site.center.y) < p.site.profile.radius * 0.65
    ) || regionalRoads(x, y).has(k));
  }
  const tendAnchors = new WeakMap<SettlementPlan, Map<string, Point[]>>();
  /** 0 in wild country, up to the profile's `bare` at a door or hearth. */
  function tendedAt(x: number, y: number) {
    let tended = 0;
    for (const p of nearby(x, y)) {
      const { reach, bare } = p.site.profile.clearing;
      let buckets = tendAnchors.get(p);
      if (!buckets) {
        buckets = new Map();
        const points = [p.site.center, ...p.places.map((b) => b.entrance), ...(p.gatherings ?? []),
          ...[...p.work.values()].flatMap((w) => [w.work, w.water, w.social])];
        for (const a of points) {
          const key = cellKey(Math.floor(a.x / 32), Math.floor(a.y / 32));
          buckets.set(key, [...(buckets.get(key) ?? []), a]);
        }
        tendAnchors.set(p, buckets);
      }
      let d = Infinity;
      for (let by = -1; by <= 1; by++)
        for (let bx = -1; bx <= 1; bx++)
          for (const a of buckets.get(cellKey(Math.floor(x / 32) + bx, Math.floor(y / 32) + by)) ?? [])
            d = Math.min(d, Math.hypot(a.x - x, a.y - y));
      // Lobed so the cleared ground ends in bays and spurs, not a ring.
      const t = 1 - d * (0.8 + 0.4 * noise(seed, x + land.origin.x, y + land.origin.y, 6, "tended-edge")) / reach;
      if (t > 0) tended = Math.max(tended, bare * t * t * (3 - 2 * t));
    }
    return tended;
  }
  /** A cell a bank's rim or face crosses. The face hangs more than a cell
   * south of its rim, so the cell two above counts too. */
  function onStep(x: number, y: number) {
    const tier = tierAt(x, y);
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, -2]])
      if (tierAt(x + dx, y + dy) !== tier) return true;
    return false;
  }
  function decorate(x: number, y: number, k: string) {
    const situation = pack.setting?.situation;
    if (situation?.landform === "islet") {
      const palms = Math.min(situation.palms, Math.max(1, Math.floor(situation.width / 5)));
      for (let i = 0; i < palms; i++) {
        const px = Math.round((i - (palms - 1) / 2) * 4), py = -1;
        if (x === px && y === py && land.sample(x, y).water >= 0)
          return { id: `islet-palm-${i}`, x, y, sprite: "nature-feather-palm", solid: true };
      }
      return;
    }
    if (situation?.landform === "open-ocean") return;
    for (const p of nearby(x, y)) {
      const planted = p.landmarks?.get(k);
      if (planted) return { id: `landmark-${x}-${y}`, x, y, sprite: planted, solid: true };
      const edge = p.fields?.get(k);
      if (edge?.edges && !p.canals?.has(k) && !edge.garden && !edge.yard && edge.crop !== "pasture" && !p.solid.has(k)) {
        const dry = !edge.wet && (environment?.ecology === "desert" || environment?.ecology === "dry-scrub");
        const patch = noise(seed, x, y, 4, "field-weeds") + random(seed, "field-weeds", x, y) * 0.24;
        const threshold = edge.margin ? (dry ? 0.66 : 0.58) :
          edge.rowSlope !== undefined && !edge.riser && !edge.footway ? 0.79 : 0.68;
        if (patch > threshold)
          return { id: `decor-${x}-${y}`, x, y, sprite: dry ? "dry-grass-tuft" : "grass-tuft", solid: false };
      }
    }
    if (situation?.camp && situation.camp !== "none" && Math.hypot(x, y) < 25) return;
    const f = land.sample(x, y);
    const scape = f.landscape;
    // Mangroves stand out on tidal mud or shallow sea margins on their prop roots.
    if (
      waters?.mangrove &&
      !f.quay &&
      f.kind === "sea" &&
      f.water < 0 &&
      (f.shelf !== undefined ? 1 + f.water / f.shelf > 0.2 : f.water > -2.6) &&
      noise(seed, x + land.origin.x, y + land.origin.y, 14, "mangrove-stand") > 0.42 &&
      random(seed, "mangrove", x + land.origin.x, y + land.origin.y) < 0.3 &&
      !nearby(x, y).some((p) => p.reserved.has(k) || p.solid.has(k))
    )
      return { id: `mangrove-${x}-${y}`, x, y, sprite: "nature-mangrove", solid: true };
    const pole = blacktop && poleAt(x, y);
    if (pole) return pole;
    // Coastal dune-grass / sea-oat tufts along the sand-to-turf rim, plus a
    // light sprinkle of untrodden grass tufts on quiet village sward.
    if (!f.snow && !f.quay && Math.min(f.water, ...(f.seasonal ?? [])) >= 0 && scape?.kind !== "trail") {
      const h0 = habitat(x, y);
      const t0 = terrain(x, y);
      const shoreW = f.shoreWidth ?? 3;
      const coastalRim =
        f.kind === "sea" &&
        f.water >= shoreW - 0.8 &&
        f.water <= shoreW + 2.2 &&
        ["grass", "dry", "sand"].includes(t0);
      const blocked = onBlacktop(x, y, 0.5) || nearby(x, y).some(
        (p) =>
          p.solid.has(k) ||
          p.traffic.has(k) ||
          p.built?.has(k) ||
          (p.surface.has(k) && p.surface.get(k) !== "grass") ||
          p.fields?.has(k) ||
          ((desirePaths.get(p) ?? desireLines(p)).get(k) ?? 0) > 0.15,
      );
      if (!blocked && h0 && h0.ecology !== "desert" && h0.ecology !== "tundra") {
        const ax = x + land.origin.x,
          ay = y + land.origin.y;
        const tier = tierAt(x, y);
        const onCliffFace = tierAt(x, y - 1) > tier || tierAt(x, y - 2) > tier;
        if (coastalRim && !onCliffFace) {
          const patch = noise(seed, ax, ay, 4, "dune-tuft-patch");
          if (random(seed, "dune-tuft", ax, ay) < 0.1 + patch * 0.28) {
            const dry = t0 === "sand" || f.water < shoreW + 0.55 || h0.dry;
            return { id: `decor-${x}-${y}`, x, y, sprite: dry ? "dry-grass-tuft" : "grass-tuft", solid: false };
          }
        } else if (
          ["grass", "dry"].includes(t0) &&
          !onCliffFace &&
          f.water > shoreW + 2.2 &&
          tendedAt(x, y) > 0.15
        ) {
          const patch = noise(seed, ax, ay, 5, "yard-tuft-patch");
          if (random(seed, "yard-tuft", ax, ay) < 0.045 + patch * 0.1) {
            const dry = h0.dry || h0.ecology === "dry-scrub" || h0.vegetation === "steppe";
            return { id: `decor-${x}-${y}`, x, y, sprite: dry ? "dry-grass-tuft" : "grass-tuft", solid: false };
          }
        }
      }
    }
    if (!sceneryAllowed(x, y, k, f)) return;
    // Reeds and shore scrub may stand at a stream's cut bank; nothing else on a face.
    if (f.water > 3 && onStep(x, y)) return;
    const h = habitat(x, y);
    if (
      saltPan(
        seed,
        x + land.origin.x,
        y + land.origin.y,
        h.colorway,
        f.elevation === 0,
        h.wet,
        f.water,
      ) > 0.3
    )
      return;
    const n = random(
        seed,
        "v3-decoration",
        x + land.origin.x,
        y + land.origin.y,
      );
    const proposed = eligibleTree(x, y);
    const tree = !!proposed && retainsTree(x, y, proposed, eligibleTree, 0.72);
    let colony = h.grove === undefined
      ? shrubColony(seed, x + land.origin.x, y + land.origin.y)
      : 0.12 + groveEdge(h.grove) * 2.8;
    // Brush thickens where open ground meets woods, and in dry country it
    // gathers in the shade round a tree's foot.
    if (h.site && h.grove === undefined && !tree) {
      const w = h.site.weights,
        woods = (w.woodland ?? 0) + (w["riparian-woodland"] ?? 0);
      const nurse = ["savanna", "dry-scrub"].includes(h.site.region.ecology) &&
        [[-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [0, -1], [-2, 0], [2, 0]].some(([dx, dy]) => eligibleTree(x + dx, y + dy));
      colony = Math.max(colony, 0.12 + woods * (1 - woods) * 14, nurse ? 4 : 0);
    }
    const sprite =
      f.water < 3 && n < 0.05
        ? "rock"
        : f.water < 8 && f.moisture > 0.68 && n < 0.12
          ? "reeds"
          : tree
            ? ecologyProfiles[
                localEcology(
                  settingAt(x, y),
                  seed,
                  x + (regional ? land.origin.x : 0),
                  y + (regional ? land.origin.y : 0),
                  f,
                )
              ].tree
            : n <
                // Rocks belong to rocky ground: a trace elsewhere,
                // real scatter only where exposure is high.
                (0.0007 +
                  Math.max(0, h.exposed - 0.3) * 0.03 +
                  outcrop(
                    seed,
                    x + land.origin.x,
                    y + land.origin.y,
                    h.exposed,
                    f.summit ? f.elevation / f.summit : 0,
                  ) *
                    0.12) *
                // Scree: what falls off a bank collects at its foot.
                ([1, 2].some(
                  (d) => land.sample(x, y - d).elevation > f.elevation,
                )
                  ? 3
                  : 1)
              ? "rock"
              : n <
                  (0.003 +
                    Math.max(0, h.cover - 0.35) *
                      0.16 *
                      (h.ecology === "desert" ? 0.2 : 1)) *
                  colony *
                  (scape?.kind === "arroyo" ? (scape.strength < 1 ? 4 : 0.2) : 1)
                ? "bush"
                : n < 0.008 && f.moisture > 0.5 && f.moisture < 0.73
                  ? "flowers"
                  : undefined;
    let selected = sprite;
    {
      const local = settingAt(x, y);
      const roll = random(
        seed,
        "vegetation-species",
        x + land.origin.x,
        y + land.origin.y,
      );
      const patch = noise(seed, x + land.origin.x, y + land.origin.y, 9, "cover-patch");
      if (tree && sprite !== "rock" && sprite !== "reeds")
        selected = proposed?.sprite;
      else if (sprite === "bush" || sprite === "flowers")
        selected = vegetationUnderstory(local, h!, f, roll, patch);
      else if (
        !sprite &&
        f.water > (f.shoreWidth ?? 3) &&
        ground(x, y) !== "rock"
      ) {
        // Connected low vegetation patches share habitat cover, but independent
        // sampling keeps them from replacing rocks or changing tree collisions.
        // Colonies: whole patches of scrub with little between them. Open
        // ground clumps on its own field: shrubColony's band is too rare to
        // carry all the ground cover.
        const clump = h!.site
          ? Math.max(colony, 0.06 + 3 * Math.min(1, Math.max(0, (noise(seed, x + land.origin.x, y + land.origin.y, 14, "cover-clump") - 0.57) / 0.18)))
          : colony;
        const density =
          ((h!.ecology === "desert"
            ? 0.02
            : h!.ecology === "tundra"
              ? 0.035
              : 0.05) +
            h!.cover * 0.08) *
          clump *
          // Scrub lines a wash's banks; the bed itself is scoured bare.
          (scape?.kind === "arroyo" ? (scape.strength < 1 ? 4 : 0.2) : scape?.kind === "trail" ? 0.2 : 1);
        if (
          random(
            seed,
            "understory-presence",
            x + land.origin.x,
            y + land.origin.y,
          ) < density
        )
          selected = vegetationUnderstory(local, h!, f, roll, patch);
      }
    }
    if (
      h.grove === undefined &&
      !tree &&
      selected &&
      selected !== "rock" &&
      h?.kind === "woodland" &&
      random(seed, "forest-understory", x + land.origin.x, y + land.origin.y) >
        0.3
    )
      selected = undefined;
    // Ridges and brows are windswept and drained; hollows hold water and
    // shelter. Height against the ground five cells round, in tiers, scales
    // how much of the vegetation below survives, so relief reads in it.
    const shelter = selected && selected !== "rock" && selected !== "reeds" ? shelterAt(x, y) : 1;
    // Thin all low scenery, including open ground outside woodland patches.
    if (
      !tree &&
      selected &&
      selected !== "rock" &&
      random(
        seed,
        "low-vegetation-thinning",
        x + land.origin.x,
        y + land.origin.y,
      ) >
        (h?.grove !== undefined ? 0.18 : h?.site
          ? 0.4
          : selected.includes("heath") || selected === "flowers"
            ? 0.1
            : 0.15) *
          shelter *
          (h?.lushness !== undefined && plantClass(selected) === "shrub"
            ? 0.2 + 0.65 * h.lushness
            : 1)
    )
      selected = undefined;
    if (
      selected &&
      !tree &&
      selected !== "rock"
    )
      selected = understorySize(
        selected,
        random(seed, "understory-size", x + land.origin.x, y + land.origin.y),
      );
    // Shared low-frequency gaps keep clear ground between vegetation groups.
    if (
      h.grove === undefined && !tree &&
      selected &&
      selected !== "rock"
    ) {
      const patch = h?.site
        ? 1
        : noise(
            seed,
            x + land.origin.x,
            y + land.origin.y,
            22,
            "vegetation-openings",
          );
      if (
        patch < 0.4 ||
        (!tree &&
          !h?.site &&
          random(
            seed,
            "quiet-understory",
            x + land.origin.x,
            y + land.origin.y,
          ) > 0.55)
      )
        selected = undefined;
    }
    // Woodland floor: a log or stump now and then under a closed canopy.
    if (!selected && !tree) {
      if (
        h?.kind === "woodland" &&
        h.cover > 0.6 &&
        (h.grove === undefined || h.grove > 0.65) &&
        random(seed, "woodland-floor", x + land.origin.x, y + land.origin.y) <
          0.012 * (h.grove === undefined ? shrubColony(seed, x + land.origin.x + 37, y + land.origin.y) : h.grove * 0.3)
      )
        selected =
          random(
            seed,
            "woodland-floor-kind",
            x + land.origin.x,
            y + land.origin.y,
          ) < 0.5
            ? "log"
            : "nature-stump";
    }
    // Near the houses low growth is trodden, grazed or cut for kindling. The
    // weeds of disturbed ground hold on: it is what they live on.
    if (!tree && selected && selected !== "rock" && selected !== "reeds" &&
      random(seed, "tended", x + land.origin.x, y + land.origin.y) <
        tendedAt(x, y) * (/flower/.test(selected) ? 0.5 : 1))
      selected = undefined;
    if (h?.lushness !== undefined && selected === "flowers") selected = undefined;
    if (!selected && !tree && h?.lushness !== undefined && !f.snow &&
      h.ecology !== "desert" && h.ecology !== "tundra" && h.exposed < 0.58 &&
      f.water > (f.shoreWidth ?? 3) && scape?.kind !== "trail") {
      const ax = x + land.origin.x, ay = y + land.origin.y;
      const patch = noise(seed, ax, ay, 4, "grass-tuft-patch");
      const open = h.grove === undefined ? 1 - h.cover * 0.7 : 1 - h.grove * 0.95;
      const density = (0.015 + h.lushness * (h.colorway === "prairie" ? 0.68 : 0.5)) *
        (0.15 + patch * 1.45) * open;
      if (random(seed, "grass-tuft", ax, ay) < density &&
        ["grass", "dry"].includes(terrain(x, y)) &&
        random(seed, "tended", ax, ay) >= tendedAt(x, y)) {
        const dry = h.dry || h.rainSeasonBlooms || h.ecology === "dry-scrub" || h.vegetation === "steppe";
        selected = dry ? "dry-grass-tuft" : "grass-tuft";
      }
    }
    return selected
      ? {
          id: `decor-${x}-${y}`,
          x,
          y,
          sprite: selected,
          solid:
            tree ||
            selected === "rock" ||
            selected === "nature-stump" ||
            (selected === "nature-understory-fungi" && termiteMound(x, y)),
        }
      : undefined;
  }
  const flora = pack.anchor
    ? floraRegion(pack.anchor.lon, pack.anchor.lat)
    : "europe";
  // The engine names the same species from the same hash; a mound is walked round.
  const termiteMound = (x: number, y: number) =>
    speciesAt(
      "nature-understory-fungi",
      flora,
      habitat(x, y).ecology ?? "grassland",
      x,
      y,
    )?.id === "termite-mushroom";
  const reliefCache = new Map<string, TopographyCell>(prepared?.relief);
  const pathArtCache = new WeakMap<
    SettlementPlan,
    ReturnType<typeof pathArt>
  >();
  const roadCenters = new WeakMap<SettlementPlan, Set<string>>();
  const builtGround = new WeakMap<SettlementPlan, Set<string>>();
  /** Streets, and the ground within a few cells of a building: where a step is worth walling. */
  const builtNear = (x: number, y: number) =>
    nearby(x, y).some((p) => {
      let zone = builtGround.get(p);
      if (!zone) {
        zone = new Set(p.pavement?.keys());
        for (const b of p.places)
          for (let yy = b.y - 4; yy < b.y + b.h + 4; yy++)
            for (let xx = b.x - 4; xx < b.x + b.w + 4; xx++) zone.add(cellKey(xx, yy));
        builtGround.set(p, zone);
      }
      return zone.has(cellKey(x, y));
    });
  const desirePaths = new WeakMap<SettlementPlan, Map<string, number>>();
  const desireTracks = new WeakMap<SettlementPlan, ReturnType<typeof pathArt>>();
  /** Presentation-only wear follows entrances and outdoor activity, not every wall. */
  function desireLines(p: SettlementPlan) {
    const soft = !!pack.setting?.softGround;
    const wear = new Map<string, number>();
    desirePaths.set(p, wear);
    const tracks: Road[] = [];
    const road = new Map<string, Point>();
    for (const r of p.roads) roadCells(r, (x, y) => road.set(cellKey(x, y), { x, y }));
    const planted = (key: string) => {
      const field = p.fields?.get(key);
      return (field && !(field.yard && field.crop === "pasture" && !field.garden)) ||
        ["garden", "park", "verge"].includes(p.pavement?.get(key) ?? "");
    };
    const open = (at: Point) => !p.solid.has(cellKey(at.x, at.y)) &&
      !planted(cellKey(at.x, at.y)) && land.sample(at.x, at.y).water >= 0;
    const stamp = (at: Point, radius: number, strength: number) => {
      for (let dy = -Math.ceil(radius); dy <= Math.ceil(radius); dy++)
        for (let dx = -Math.ceil(radius); dx <= Math.ceil(radius); dx++) {
          const to = { x: at.x + dx, y: at.y + dy }, key = cellKey(to.x, to.y);
          if (!open(to)) continue;
          // Lobed, not a disc: trodden ground spreads where feet actually go.
          const reach = radius * (0.75 + noise(seed, to.x + land.origin.x, to.y + land.origin.y, 3, "dooryard") * 0.5);
          let value = strength * Math.max(0, 1 - Math.hypot(dx, dy) / reach);
          // Planted ground takes no wear, so ease off beside it or the patch ends in a square edge.
          if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => planted(cellKey(to.x + ox, to.y + oy))))
            value *= 0.4;
          if (value > (wear.get(key) ?? 0)) wear.set(key, value);
        }
    };
    const anchors = new Map<string, { at: Point; radius: number; strength: number }>();
    // Households share a well and a gathering spot a cell or two apart; one
    // stamp each, or a dozen overlapping discs spread into a shapeless blot.
    const anchor = (at: Point, radius: number, strength: number) => {
      const old = [...anchors].find(([, a]) => Math.abs(a.at.x - at.x) <= 2 && Math.abs(a.at.y - at.y) <= 2);
      if (!old) anchors.set(cellKey(at.x, at.y), { at, radius, strength });
      else if (strength > old[1].strength) {
        anchors.delete(old[0]);
        anchors.set(cellKey(at.x, at.y), { at, radius, strength });
      }
    };
    // Before lawns, ground between three or more close houses wore through in patches.
    if ((pack.setting?.year ?? 0) < 1900) {
      const crowd = new Map<string, number>();
      for (const b of p.places)
        for (let y = b.y - 3; y < b.y + b.h + 3; y++)
          for (let x = b.x - 3; x < b.x + b.w + 3; x++)
            crowd.set(cellKey(x, y), (crowd.get(cellKey(x, y)) ?? 0) + 1);
      for (const [k, n] of crowd) {
        if (n < 3) continue;
        const [x, y] = k.split(",").map(Number);
        const value = 0.25 + 0.12 * n - noise(seed, x + land.origin.x, y + land.origin.y, 5, "trodden");
        if (value > 0.3 && open({ x, y })) wear.set(k, Math.min(0.75, value));
      }
    }
    // An unpaved common is trodden ground where its roads meet, not a square of earth.
    if (!p.streetSurfaces?.size) anchor(p.site.center, 3.6, 1);
    for (const place of p.places) {
      anchor(place.entrance, 3.2, 1);
      // Organic elliptical dooryard wear hugging unpaved rural walls instead of a rectangular carpet.
      const ek = cellKey(place.entrance.x, place.entrance.y);
      if (soft && p.surface.get(ek) !== "paving" && p.pavement?.get(ek) !== "yard") {
        const cx = place.x + (place.w - 1) / 2,
          cy = place.y + place.h + 0.15;
        const rx = Math.max(2.9, place.w * 0.68 + 0.9),
          ry = 2.2;
        for (let dy = -Math.ceil(ry) - 1; dy <= Math.ceil(ry) + 1; dy++)
          for (let dx = -Math.ceil(rx) - 1; dx <= Math.ceil(rx) + 1; dx++) {
            const tx = Math.round(cx + dx),
              ty = Math.round(cy + dy),
              k = cellKey(tx, ty);
            if (planted(k) || p.surface.get(k) === "paving" || land.sample(tx, ty).water < 0) continue;
            // Allow subtle wear directly under the south wall edge so dirt hugs the plinth smoothly.
            const insideWall = tx >= place.x && tx < place.x + place.w && ty >= place.y && ty < place.y + place.h;
            if (p.solid.has(k) && !(insideWall && ty >= place.y + place.h - 2)) continue;
            const lobe = 0.8 + noise(seed, tx + land.origin.x, ty + land.origin.y, 4, "dooryard") * 0.42;
            const d = Math.hypot((tx - cx) / (rx * lobe), (ty - cy) / (ry * lobe));
            if (d >= 1) continue;
            let value = Math.min(1, 1.08 * (1 - d * 0.62));
            if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => planted(cellKey(tx + ox, ty + oy))))
              value *= 0.4;
            if (value > (wear.get(k) ?? 0)) wear.set(k, value);
          }
      }
    }
    for (const work of p.work.values()) {
      anchor(work.work, 3.2, 0.85);
      anchor(work.water, 2.8, 0.95);
      anchor(work.social, 2.4, 0.7);
    }
    const nearest = (at: Point) => {
      let best: Point | undefined, bestD = 256;
      for (const point of road.values()) {
        const d = (point.x - at.x) ** 2 + (point.y - at.y) ** 2;
        if (d < bestD) { best = point; bestD = d; }
      }
      return { best, bestD };
    };
    // Nearest first, and each track joins the ones before it, so neighbouring
    // doors share a branching path instead of running parallel to the road.
    const order = [...anchors.values()].map((a) => ({ ...a, d: nearest(a.at).bestD })).sort((a, b) => a.d - b.d);
    for (const { at, radius, strength } of order) {
      if (!open(at)) continue;
      const { best, bestD } = nearest(at);
      if (!best || bestD < 1) {
        // A patch with no track to it reads as a stray blot; keep only the doorstep.
        stamp(at, best ? radius : Math.min(radius, 1.4), strength);
        continue;
      }
      const tier = (point: Point) => p.groundLevels?.get(cellKey(point.x, point.y)) ?? groundTier(point.x, point.y);
      const found = route(at, best, (to, from) =>
        open(to) && tier(to) === tier(from) ? 1 : Infinity, {
        maxNodes: 600,
        diagonal: false,
        isGoal: (point) => road.has(cellKey(point.x, point.y)),
        bounds: { x: at.x - 16, y: at.y - 16, w: 33, h: 33 },
      });
      const joined = found.status === "found" && found.path.length > 1;
      stamp(at, joined ? radius : Math.min(radius, 1.4), strength);
      if (joined) {
        tracks.push({ id: `track-${tracks.length}`, points: found.path, width: 0, kind: "path", cost: 0 });
        for (const point of found.path) road.set(cellKey(point.x, point.y), point);
      }
    }
    // Drawn as footpaths, so a doorstep runs out in a curving track rather
    // than a staircase of worn cells.
    const art = pathArt(tracks, false, false, false);
    for (const list of art.values()) for (const s of list) s.radius = 0.55;
    desireTracks.set(p, art);
    // Grass thins under a spreading crown; a narrow cypress or poplar shades too little.
    for (const o of p.objects) {
      if (o.kind !== "tree") continue;
      const narrow = /cypress|poplar|palm|young|sapling/.test(o.sprite ?? "");
      if (!narrow) stamp({ x: Math.floor(o.pos.x), y: Math.floor(o.pos.y) }, /bamboo/.test(o.sprite ?? "") ? 1.4 : 1.8, 0.55);
    }
    // Outdoor work stations (mats, drying racks, net frames, counters) wear a
    // soft patch of trodden earth underneath and around them; under the soft
    // ground look hearths and earthen wells do too.
    for (const o of p.objects) {
      if (o.pos.space !== "outside" || o.kind === "tree") continue;
      const sprite = o.sprite ?? "";
      const wide = /^worksite-(fish|net|seine|dye-racks|pottery-rack|tanner-rack|loom-frame|smith-bench|carpenter-bench|mason-bench|press-yard|paper-yard|ropewalk|foundry-yard|soap-yard|silk-yard|charcoal-yard)|^harbor-(fish|quay-mat)|drying-rack/.test(sprite);
      const isFire = soft && o.kind === "fire";
      const isWell = soft && o.kind === "well";
      if (!wide && !isFire && !isWell && /boat|skiff|canoe|ship|rock|stone|shrine|bench|lamp|post|sign/.test(sprite)) continue;
      const work = wide || isFire || isWell || ["dryingRack", "fishCounter", "fishCuringShed", "loom", "kiln", "forge", "vat", "trough", "well"].includes(o.prop ?? "");
      if (!work) continue;
      const cx = Math.floor(o.pos.x), cy = Math.floor(o.pos.y);
      if ((isFire || isWell) && p.surface.get(cellKey(cx, cy)) === "paving") continue;
      const rx = wide ? 3.2 : isFire ? 3.1 : isWell ? 2.15 : 1.9,
        ry = wide ? 2 : isFire ? 2.45 : isWell ? 1.75 : 1.6;
      for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++)
        for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
          const to = { x: cx + dx, y: cy + dy }, k = cellKey(to.x, to.y);
          if (planted(k) || (soft && p.surface.get(k) === "paving") || land.sample(to.x, to.y).water < 0) continue;
          const wobble = isFire || isWell ? 0.84 + noise(seed, to.x + land.origin.x, to.y + land.origin.y, 3, "dooryard") * 0.34 : 1;
          const d = Math.hypot(dx / (rx * wobble), dy / (ry * wobble));
          if (d >= 1) continue;
          const value = Math.min(1, 0.98 * (1 - d * (isFire ? 0.48 : 0.65)));
          if (value > (wear.get(k) ?? 0)) wear.set(k, value);
        }
    }
    return wear;
  }
  const bridgeDecks = new WeakMap<SettlementPlan, Map<string, HeightTier>>();
  /** A deck sits at its higher bank's tier, and the road runs level for a few
   * cells off each end, so the only step is one road ramp beyond the approach. */
  function deckLevels(p: SettlementPlan) {
    const levels = new Map<string, HeightTier>();
    bridgeDecks.set(p, levels);
    const tier = (q: { x: number; y: number }) =>
      Math.round(land.sample(q.x, q.y).elevation / 14);
    for (const road of p.roads) {
      if (road.kind !== "bridge" || road.points.length < 2) continue;
      const a = road.points[0],
        b = road.points.at(-1)!;
      const level = Math.max(tier(a), tier(b)) as HeightTier;
      const dx = Math.sign(b.x - a.x),
        dy = Math.sign(b.y - a.y);
      const approach = [];
      for (let d = 1; d <= 3; d++)
        approach.push(
          { x: a.x - dx * d, y: a.y - dy * d },
          { x: b.x + dx * d, y: b.y + dy * d },
        );
      roadCells({ ...road, points: [...road.points, ...approach] }, (x, y) => {
        const k = cellKey(x, y);
        if (!levels.has(k)) levels.set(k, level);
      });
    }
    for (const {pier} of p.launches ?? []) if (pier) {
      for (let y=pier.y;y<pier.y+pier.h;y++) for (let x=pier.x;x<pier.x+pier.w;x++)
        levels.set(cellKey(x,y),pier.level);
    }
    // A rail deck runs level between the banks it spans.
    for (const [k, track] of p.tracks ?? []) {
      if (p.surface.get(k) !== "bridge" || levels.has(k)) continue;
      const [x, y] = k.split(",").map(Number);
      const [dx, dy] = track.axis === "x" ? [1, 0] : [0, 1];
      const run: string[] = [];
      let a = { x, y };
      while (p.surface.get(cellKey(a.x - dx, a.y - dy)) === "bridge")
        a = { x: a.x - dx, y: a.y - dy };
      let b = a;
      for (; p.surface.get(cellKey(b.x, b.y)) === "bridge"; b = { x: b.x + dx, y: b.y + dy })
        run.push(cellKey(b.x, b.y));
      const level = Math.max(
        tier({ x: a.x - dx, y: a.y - dy }),
        tier(b),
      ) as HeightTier;
      for (const r of run) levels.set(r, level);
    }
    return levels;
  }
  const isBlacktopRoad = (r: Road) =>
    !!blacktop && r.width >= 1 && !r.span && !/-(street|avenue|row)-/.test(r.id);
  const roadGradeRadius = (r: Road) =>
    isBlacktopRoad(r)
      ? r.kind === "lane" && r.id.includes("-field")
        ? 2
        : 3
      : Math.max(1, r.width);
  function gradeRoadCorridor(
    roads: readonly Road[],
    tierOf: (x: number, y: number) => number | undefined,
    levels: Map<string, number>,
    nearest: Map<string, number>,
    bounds?: { x: number; y: number; w: number; h: number },
  ) {
    for (const road of roads) {
      if (road.kind === "bridge" || road.kind === "rail" || !road.points.length) continue;
      const tiers = road.points.map((pt) => {
        if (land.sample(pt.x, pt.y).water < 0) return undefined;
        return tierOf(pt.x, pt.y);
      });
      // Flatten 1–3 cell tier blips along the centreline so grazing a contour
      // does not create back-to-back steps.
      for (let i = 1; i < tiers.length - 1; i++) {
        const prev = tiers[i - 1],
          cur = tiers[i];
        if (prev === undefined || cur === undefined || cur === prev) continue;
        for (let j = i + 1; j <= Math.min(tiers.length - 1, i + 3); j++) {
          if (tiers[j] === prev) {
            for (let k = i; k < j; k++) tiers[k] = prev;
            i = j;
            break;
          }
          if (tiers[j] !== cur) break;
        }
      }
      const circular = isBlacktopRoad(road);
      const radius = roadGradeRadius(road);
      const [lo, hi] = road.span ? spanOffsets(road.span) : [radius, radius];
      const maxD2 = radius * radius + 1;
      for (let i = 0; i < road.points.length; i++) {
        const tier = tiers[i];
        if (tier === undefined) continue;
        const pt = road.points[i];
        for (let dy = -lo; dy <= hi; dy++)
          for (let dx = -lo; dx <= hi; dx++) {
            const d = dx * dx + dy * dy;
            if (circular && d > maxD2) continue;
            const gx = pt.x + dx,
              gy = pt.y + dy;
            if (
              bounds &&
              (gx < bounds.x || gx >= bounds.x + bounds.w || gy < bounds.y || gy >= bounds.y + bounds.h)
            )
              continue;
            const key = cellKey(gx, gy);
            if ((nearest.get(key) ?? Infinity) <= d) continue;
            nearest.set(key, d);
            levels.set(key, tier);
          }
      }
    }
  }
  const regionalLevelCache = new Map<string, Map<string, number>>();
  function regionalRoadLevels(x: number, y: number) {
    if (!regional) return new Map<string, number>();
    const c = coord(x, y),
      key = cellKey(c.x, c.y),
      old = regionalLevelCache.get(key);
    if (old) return old;
    const levels = new Map<string, number>();
    const nearest = new Map<string, number>();
    const box = {
      x: c.x * DISTRICT_SIZE - land.origin.x,
      y: c.y * DISTRICT_SIZE - land.origin.y,
      w: DISTRICT_SIZE,
      h: DISTRICT_SIZE,
    };
    const area = { x: box.x - 8, y: box.y - 8, w: box.w + 16, h: box.h + 16 };
    const roads: Road[] = [];
    if (transport || trunk) {
      roads.push(...countryRoads(area));
    } else {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          for (const a of sitesIn(c.x + dx, c.y + dy))
            for (const [ex, ey] of [[0, 0], [1, 0], [0, 1]])
              for (const b of sitesIn(a.cx + ex, a.cy + ey)) {
                if (a.id === b.id || (ex === 0 && ey === 0 && a.id > b.id)) continue;
                if (roadless(a.pack ?? pack) || roadless(b.pack ?? pack)) continue;
                roads.push(...link(a, b));
              }
    }
    gradeRoadCorridor(
      roads,
      (px, py) => Math.round(land.sample(px, py).elevation / 14),
      levels,
      nearest,
      box,
    );
    trimCache(regionalLevelCache, 32);
    regionalLevelCache.set(key, levels);
    return levels;
  }
  const streetLevelCache = new WeakMap<SettlementPlan, Map<string, number>>();
  /** A street is level across its width: every cell of a cross-section takes
   * the centreline's tier, so a step meets a street square-on at a kerb and
   * never runs down the middle of one. */
  function streetLevels(p: SettlementPlan) {
    let levels = streetLevelCache.get(p);
    if (levels) return levels;
    levels = new Map();
    streetLevelCache.set(p, levels);
    // Each cell takes its nearest centreline point's tier, so where the level
    // changes along a road the step crosses it square-on.
    const nearest = new Map<string, number>();
    gradeRoadCorridor(
      p.roads,
      (px, py) => {
        const owner = townAt(px, py);
        if (owner && owner.id !== p.site.id) return undefined;
        return p.groundLevels?.get(cellKey(px, py)) ?? groundTier(px, py);
      },
      levels,
      nearest,
    );
    // Footways beside the carriageway take its level.
    for (let pass = 0; pass < 2; pass++) {
      const next: [string, number][] = [];
      for (const [key, role] of p.pavement ?? []) {
        if (!["footway", "verge", "square", "dais", "platform"].includes(role)) continue;
        if (levels.has(key)) continue;
        const [a, b] = key.split(",").map(Number);
        for (const [dx, dy] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ]) {
          const near = levels.get(cellKey(a + dx, b + dy));
          if (near === undefined) continue;
          next.push([key, near]);
          break;
        }
      }
      for (const [key, tier] of next) levels.set(key, tier);
    }
    return levels;
  }
  /** Tier of the last land cell on the way down the water distance field:
   * the level the water actually meets. */
  function shoreTier(x: number, y: number) {
    let f = land.sample(x, y),
      tier = Math.round(f.elevation / 14);
    for (let i = 0; i < 12 && f.water >= 0; i++) {
      let next = f,
        nx = x,
        ny = y;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n = land.sample(x + dx, y + dy);
        if (n.water < next.water) [next, nx, ny] = [n, x + dx, y + dy];
      }
      if (next === f) break;
      [f, x, y] = [next, nx, ny];
      if (f.water >= 0) tier = Math.round(f.elevation / 14);
    }
    return tier;
  }
  /** A cell's final tier: the landform's, levelled across streams and set
   * by graded plots, streets and bridge decks. */
  const form = terrainFormOf(pack.setting!);
  /** Scree fans under the faces of high bare country, thinning downslope. */
  function screeAt(x: number, y: number, f: LandSample, h: Habitat) {
    if ((f.summit ?? 0) < 70 || !(h.exposed > 0.3 || h.ecology === "tundra" || h.vegetation === "alpine" || form === "karst" || form === "volcanic"))
      return 0;
    for (let k = 1; k <= 3; k++)
      for (const dx of [0, -1, 1]) {
        const g = land.sample(x + dx * Math.min(k, 2), y - k);
        if (g.water >= 0 && g.elevation - f.elevation >= 28) {
          const lobe = noise(seed, x + land.origin.x, y + land.origin.y, 6, "scree-lobe");
          return Math.max(0, (1.25 - k * 0.3 - Math.abs(dx) * 0.2) * (0.5 + lobe));
        }
      }
    return 0;
  }
  function tierAt(x: number, y: number, t = terrain(x, y)) {
    const f = land.sample(x, y);
    if (t === "bridge" && f.water >= 0) t = "dirt";
    let height = Math.round(f.elevation / 14) as HeightTier;
    // A stream is level across its width: taking the lowest bed nearby puts
    // each drop across the flow, not down the middle of the channel.
    if (f.water < 0 && t !== "bridge")
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const g = land.sample(x + dx, y + dy);
          if (g.water < 0)
            height = Math.min(height, Math.round(g.elevation / 14)) as HeightTier;
        }
    let graded = false;
    if (terraces && f.water >= 0) {
      const town = townLevel(x, y);
      if (town !== undefined) height = town as HeightTier, graded = true;
      for (const p of nearby(x, y)) {
        const level = p.groundLevels?.get(cellKey(x, y)) ?? streetLevels(p).get(cellKey(x, y));
        if (level === undefined) continue;
        height = level;
        graded = true;
        break;
      }
    }
    // A country road is level across its full visual width from its centreline.
    if (!graded && regional && f.water >= 0) {
      const level = regionalRoadLevels(x, y).get(cellKey(x, y));
      if (level !== undefined) height = level as HeightTier;
    }
    let decked = false;
    for (const p of nearby(x, y)) {
      let deck = bridgeDecks.get(p);
      if (!deck) deck = deckLevels(p);
      const level = deck.get(cellKey(x, y));
      if (level === undefined) continue;
      height = level;
      decked = true;
      break;
    }
    if (t === "bridge" && !decked) height = 1;
    return height;
  }
  const cartWear = new WeakMap<Harbor, ReturnType<typeof pathArt>>();
  function rawCell(x: number, y: number): TopographyCell {
    const f = land.sample(x, y);
    let t = terrain(x, y);
    // A deck's ends rest on the banks; only the span over water is timber.
    let pier:TopographyCell["pier"];
    if (t==="bridge") for (const p of nearby(x,y)) {
      const deck=p.launches?.find(({pier:r})=>r && x>=r.x && y>=r.y && x<r.x+r.w && y<r.y+r.h)?.pier;
      if(deck){pier=deck.steps ?? true;break;}
    }
    if (t === "bridge" && f.water >= 0 && !pier && !nearby(x,y).some(p => p.culverts?.has(cellKey(x,y)))) t = "dirt";
    const height = tierAt(x, y, t);
    const cell = reliefCell(height, f.water, f.moisture);
    const baseHabitat = habitat(x, y);
    // A settlement terrace raised above sea level is upland ground, not beach.
    const site =
      height > 0 && baseHabitat.site?.primary === "shore"
        ? classifyCommunity(
            baseHabitat.site.region,
            { ...f, elevation: height * 14 },
            baseHabitat.cover,
            baseHabitat.exposed,
          )
        : baseHabitat.site;
    cell.habitat = { ...baseHabitat, ...(site && { site }), layeredForest: true };
    const env = settingAt(x, y).environment!;
    cell.rock = rockAt(pack.anchor?.lon, pack.anchor?.lat, env.ecology, env.colorway);
    {
      const h = cell.habitat;
      const ax = x + land.origin.x,
        ay = y + land.origin.y;
      let scape = f.landscape;
      if (!scape && f.glacier) scape = { kind: "glacier", strength: 1 };
      if (!scape && f.water >= (f.shoreWidth ?? 3)) {
        const pan = saltPan(
          seed,
          ax,
          ay,
          h.colorway,
          f.elevation === 0,
          h.wet,
          f.water,
        );
        const rocky = outcrop(
          seed,
          ax,
          ay,
          h.exposed,
          f.summit ? f.elevation / f.summit : 0,
        );
        const pond = oasis(seed, ax, ay, h.ecology, f.elevation === 0);
        const surface = townAt(x, y) ? undefined : formSurface(form, seed, ax, ay, h.exposed);
        if (pond) scape = { kind: "oasis", strength: pond };
        else if (pan) scape = { kind: "pan", strength: pan };
        else if (surface) scape = surface;
        else {
          const scree = screeAt(x, y, f, h);
          if (scree) scape = { kind: "scree", strength: scree };
          else if (rocky) scape = { kind: "outcrop", strength: rocky };
        }
      }
      if (scape && t !== "paving" && t !== "bridge") cell.landscape = scape;
    }
    let quay = f.quay;
    if (!quay && f.water < RIVER_WALK && f.water > -8)
      for (const p of nearby(x, y)) quay ??= p.embankment?.get(cellKey(x, y));
    cell.waterVisual = {
      distance: f.water,
      kind: f.kind,
      ecology: cell.habitat?.ecology ?? settingAt(x, y).environment!.ecology,
      shoreWidth: f.shoreWidth ?? 3,
      flow: f.waterFlow ?? [0, 1],
      frozenMargin: f.snow,
      ...(quay ? { quay } : {}),
      ...(quay && !f.quay ? { embanked: true as const } : {}),
      ...(f.waterGradient ? { gradient: f.waterGradient } : {}),
    };
    if (waters && (f.water < 0 || f.seasonal || f.shelf !== undefined)) {
      const v = cell.waterVisual;
      if (waters.icebergs && f.kind === "sea" && f.water < 0) v.icebergs = true;
      if (f.reef) v.reef = f.reef;
      // Ice, tint, tide and flood are resolved from the live season in `topography`.
      let seasonal = f.seasonal;
      if (seasonal && f.kind === "river" && f.water >= 0) {
        for (const plan of nearby(x, y)) {
          const apron = plan.tradingApron;
          if (!apron) continue;
          const dx = Math.max(apron.x - x, x - (apron.x + apron.w - 1), 0);
          const dy = Math.max(apron.y - y, y - (apron.y + apron.h - 1), 0);
          if (dx >= 10 || dy >= 10) continue;
          const margin = Math.min(1, Math.max(0, (10 - Math.hypot(dx, dy)) / 7));
          seasonal = seasonal.map(d => d + Math.max(0, f.water - d) * margin);
        }
      }
      if (waterTurns || seasonal || f.shelf !== undefined)
        cell.live = { ...(seasonal && { water: seasonal }), ...(f.shelf !== undefined && { shelf: f.shelf }) };
      else if (f.kind !== "sea" && waters.tint) v.tint = waters.tint;
    }
    cell.biome = cell.habitat.site
      ? cell.habitat.ecology
      : localEcology(
          settingAt(x, y),
          seed,
          x + (regional ? land.origin.x : 0),
          y + (regional ? land.origin.y : 0),
          f,
        );
    const eco = ecologyProfiles[cell.biome];
    if (f.water >= 0)
      cell.surface = f.snow
        ? "snow"
        : cell.habitat.site
          ? t === "rock"
            ? "gravel"
            : t === "marsh"
              ? "damp"
              : t === "sand"
                ? "sand"
                : t === "dry"
                  ? "dry"
                  : "grass"
          : eco.surface;
    // A creek's edge is painted per pixel by the ground raster (a dark wet
    // line and stones on turf); marking whole cells as gravel drew a
    // stepped grey band along it.
    if (
      f.water >= 0 &&
      f.water < (f.shoreWidth ?? 3) &&
      (f.shoreWidth ?? 3) >= 1.2
    ) {
      const shoreEcology = settingAt(x, y).environment!.ecology;
      const stonyShore =
        shoreEcology === "tundra" ||
        shoreEcology === "boreal-woodland" ||
        (f.kind === "sea" &&
          shoreEcology !== "desert" &&
          shoreEcology !== "tropical-woodland" &&
          (f.shoreWidth ?? 3) < 5);
      cell.surface =
        f.kind === "river" ||
        stonyShore ||
        gravelBar(seed, x + land.origin.x, y + land.origin.y)
          ? "gravel"
          : "sand";
      if (cell.surface === "gravel") cell.feature = "bank";
    }
    // Shore distance ignores relief: without this, a beach's width of sand
    // is laid over the top of the cliff above it too.
    if (
      cell.biome &&
      (cell.surface === "sand" || cell.surface === "gravel") &&
      f.water >= 0 &&
      height > shoreTier(x, y)
    ) {
      cell.surface =
        ecologyProfiles[cell.biome as keyof typeof ecologyProfiles]?.surface ??
        "grass";
      if (cell.feature === "bank") delete cell.feature;
    }
    if (t === "bridge") {
      const track = nearby(x, y)
        .map((p) => p.tracks?.get(cellKey(x, y)))
        .find(Boolean);
      return { ...cell, surface: "soil", bridge: true, ...(pier && {pier}), ...(track && { track }) };
    }
    if (t === "field") {
      cell.surface = "soil";
      cell.feature = "field";
    }
    const farmed = fieldAt(x, y);
    if (farmed) cell.field = farmed;
    const canal = canalAt(x, y);
    if (canal && cell.waterVisual) {
      // A dry channel keeps walkable ground: only the bed's art changes.
      if (canal.dry) cell.dryChannel = true;
      else {
        cell.surface = "water";
        cell.waterDepth = canal.wide ? "deep" : "shallow";
      }
      cell.waterVisual = {
        ...cell.waterVisual,
        distance: canal.dry ? 1 : -1,
        kind: "canal",
        shoreWidth: 1,
        ...(canal.wide && { wideChannel: true }),
        flow: canal.axis === "x" ? [1, 0] : [0, 1],
      };
      if (canal.wide) {
        delete cell.live;
        delete cell.feature;
        delete cell.landscape;
        if (canal.dry) {
          cell.surface = "soil";
          delete cell.waterDepth;
        }
        return cell;
      }
    }
    if (t === "rock") cell.surface = "gravel";
    if (t === "paving") {
      cell.surface = "gravel";
      cell.feature = "paving";
      cell.streetMaterial = f.quay ?? streetMaterial(settingAt(x, y));
    }
    if (regional && regionalRoads(x, y).has(cellKey(x, y)) && t !== "paving") {
      const local = regional.settingAt(x, y);
      if (
        !blacktop &&
        !trunkArt.has(cellKey(x, y)) &&
        regional.placeAt(x, y) &&
        settlementProfile(local).paved &&
        (!local.streetRevision ||
          ["main", "streets"].includes(pavingReach(local)))
      ) {
        cell.surface = "gravel";
        cell.feature = "paving";
        cell.streetMaterial = streetMaterial(local);
      } else if (!blacktop) cell.surface = "soil";
    }
    for (const p of nearby(x, y)) {
      const key = cellKey(x, y);
      const material = p.streetSurfaces?.get(key);
      if (material && cell.feature === "paving") {
        if (material === "earth") {
          cell.surface = "soil";
          delete cell.feature;
          delete cell.streetMaterial;
        } else cell.streetMaterial = material;
      }
      const garden = p.parterre;
      if (garden && x >= garden.x && y >= garden.y && x < garden.x + garden.w && y < garden.y + garden.h)
        cell.parterre = { plan: garden, u: x - garden.x, v: y - garden.y };
      const pavement = p.pavement?.get(key);
      if (pavement) cell.pavement = pavement;
      // An earth street is drawn as the ground it reserves, like its footways.
      else if (material === "earth") cell.pavement = "lane";
      if ((pavement === "apron" || pavement === "stepping") && p.earth?.has(key))
        cell.earth = p.earth.get(key);
      const plinth = p.plinths?.get(key);
      if (plinth) cell.plinth = plinth;
      const border = p.borders?.get(key);
      if (border) cell.gardenBorder = border;
      const lane = p.lanes?.get(key);
      if (lane && cell.feature === "paving") cell.lane = lane;
      const geometry = p.streetGeometry?.get(key);
      if (geometry && (cell.feature === "paving" || geometry.edge)) cell.streetGeometry = geometry;
      const bay = p.loadingBays?.get(key);
      if (bay && cell.feature === "paving") cell.loadingBay = bay;
      const track = p.tracks?.get(key);
      if (track && cell.feature === "paving") cell.track = track;
      // Authored block ground and courts are areas, not thin paths. Preserve
      // their extent instead of reinterpreting only road centers as worn soil.
      if (t === "dirt" && p.surface.get(key) === "dirt" && !!p.pavement?.size) {
        cell.surface = "soil";
        const use = pavement === "square" || pavement === "court" || pavement === "yard" ? pavement : undefined;
        if (use) {
          let form = forms.get(p);
          if (!form) forms.set(p, (form = siteForm(p.site, pack)));
          cell.earth = p.earth?.get(key) ?? earthFinish(form, use, pack.setting?.climate);
        }
        // No turf survives between the houses of a dry-country city.
        // Except at the foot of a wall, where roof and wall runoff gathers out of the way of feet.
        if (pack.setting?.climate === "arid" && (pavement === "yard" || pavement === "vacant"))
          cell.groundWear = [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => p.solid.has(cellKey(x + dx, y + dy))) &&
            noise(seed, x + land.origin.x, y + land.origin.y, 3, "wallfoot") > 0.35 ? 0.3 : 1;
      }
    }
    if (t === "dirt")
      for (const p of nearby(x, y)) {
        let center = roadCenters.get(p);
        if (!center) {
          center = new Set<string>();
          for (const road of p.roads)
            roadCells(road, (a, b) => center!.add(cellKey(a, b)));
          roadCenters.set(p, center);
        }
        const doorstep = p.places.some(
          (b) =>
            x >= b.x - 1 &&
            x < b.x + b.w + 1 &&
            y >= b.y - 1 &&
            y < b.y + b.h + 1,
        );
        // A blacktop trunk road is drawn from its strokes, not as worn earth.
        if ((center.has(cellKey(x, y)) || doorstep) && !(blacktop && highway.has(cellKey(x, y)))) cell.surface = "soil";
      }
    const track = trunkArt.get(cellKey(x, y));
    if (track) {
      cell.rail = track.map(([ax, ay, bx, by]) => [ax - x, ay - y, bx - x, by - y]);
      if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) =>
        crossings.has(cellKey(x + dx, y + dy)) || nearby(x + dx, y + dy).some((p) => p.traffic.has(cellKey(x + dx, y + dy)))))
        cell.crossing = true;
      // Animated water is held back from under the trestle, not from the
      // whole reach the track's segments are indexed over.
      if (cell.surface === "water" && track.some(([ax, ay, bx, by]) => {
        const dx = bx - ax, dy = by - ay,
          t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(x + 0.5 - ax - t * dx, y + 0.5 - ay - t * dy) <= 2.5;
      }))
        cell.trestle = true;
      const halt = trunk!.stations.find((s) => Math.hypot(s.x - x, s.y - y) < 8);
      if (halt) cell.platform = halt.toward;
    }
    if (
      cell.surface !== "water" &&
      !cell.bridge &&
      (!cell.feature || cell.feature === "bank")
    ) {
      // Soil already draws its own ground, and a cell with strokes draws only them.
      const strokes = cell.surface === "soil" ? strokesAt(x, y) : strokesAt(x, y).concat(nearby(x, y).flatMap((p) => {
        if (!desireTracks.has(p)) desireLines(p);
        return desireTracks.get(p)!.get(cellKey(x, y)) ?? [];
      }));
      if (strokes.length)
        cell.pathArt = strokes.map((s) => ({
          a: [s.a[0] - x, s.a[1] - y],
          b: [s.b[0] - x, s.b[1] - y],
          radius: s.radius,
          ...(s.ruts === false && { ruts: s.ruts }),
          ...(s.dung === false && { dung: s.dung }),
          ...(s.paved && { paved: s.paved }),
          ...(s.stop && { stop: { at: [s.stop.at[0] - x, s.stop.at[1] - y] as const, lane: s.stop.lane } }),
        }));
    }
    if (terraces && cell.surface !== "water") {
      const town = townAt(x, y);
      const tier = town ? tierAt(x, y) : 0;
      // A drop of two tiers or more is a natural cliff or bluff, not a wall anyone built;
      // nor is a step out in the bush.
      if (town && [[0, 1], [1, 0], [-1, 0]].every(([dx, dy]) => tierAt(x + dx, y + dy) > tier - 2) && builtNear(x, y)) {
        const eco = cell.habitat?.ecology;
        cell.edge = edgeStyle(
          town.pack?.setting ?? settingAt(x, y),
          eco === "boreal-woodland" || eco === "tundra",
        );
      }
    }
    if ((!cell.field || (cell.field.yard && cell.field.crop === "pasture" && !cell.field.garden)) && cell.surface !== "water" &&
      !["garden", "park", "verge"].includes(cell.pavement ?? "")) cell.wearPending = true;
    const port=startingSite && plans.get(startingSite.id)?.harbor, apron=terminalSite ? plans.get(terminalSite)?.terminal?.yard : undefined;
    if(apron && x>=apron.x && x<apron.x+apron.w && y>=apron.y && y<apron.y+apron.h){
      cell.surface="gravel";cell.feature="paving";cell.streetMaterial="concrete";cell.wharf=true;cell.pavement="yard";
      delete cell.streetGeometry;delete cell.pathArt;delete cell.lane;delete cell.wearPending;delete cell.field;delete cell.groundWear;
    }
    if(port && y>=port.yard[0].y && y<=port.yard[port.yard.length-1].y){
      if(f.water>=0 && port.yard.some(row=>row.y===y && x>=row.x && x<row.x+row.w)){
        cell.surface="gravel";cell.feature="paving";cell.streetMaterial="sett";
        cell.wharf=true;
        cell.pavement=cell.track ? "rail" : "yard";
        let index=cartWear.get(port);
        if (!index) {
          index=pathArt(port.cartways);
          cartWear.set(port,index);
        }
        cell.cartWear=index.get(cellKey(x,y));
        cell.wharfDrain=port.drains.find(({inlet,outlet})=>
          x+1>=Math.min(inlet.x,outlet.x)-.65 && x<=Math.max(inlet.x,outlet.x)+.65 &&
          y+1>=Math.min(inlet.y,outlet.y)-.65 && y<=Math.max(inlet.y,outlet.y)+.65);
        const beside=(r: {x:number;y:number;w:number;h:number})=>
          x>=r.x-1 && x<r.x+r.w+1 && y>=r.y-1 && y<r.y+r.h+1;
        cell.wharfPlatform=port.platforms.find(p=>beside(p) || p.approach && beside(p.approach));
        delete cell.streetGeometry;delete cell.lane;delete cell.loadingBay;
      }
    }
    return cell;
  }
  const slopePlans = new Map<string, Map<string, "n" | "s" | "e" | "w">>();
  function slopesFor(plan: SettlementPlan) {
    const old = slopePlans.get(plan.site.id);
    if (old) return old;
    const result = new Map<string, "n" | "s" | "e" | "w">();
    slopePlans.set(plan.site.id, result);
    // A ramp wherever a road actually steps up a bank, kerb to kerb: a road
    // running along the foot of one has the bank beside it at every cell.
    const dirOf = (dx: number, dy: number) => (dy < 0 ? "n" : dx > 0 ? "e" : dy > 0 ? "s" : "w");
    const climb = (lo: Point, hi: Point, half: number) => {
      const dx = hi.x - lo.x,
        dy = hi.y - lo.y;
      const steps = (x: number, y: number) => {
        const c = rawCell(x, y),
          up = rawCell(x + dx, y + dy);
        return up.height === c.height + 1 && c.surface !== "water" && up.surface !== "water" && !c.bridge && !up.bridge;
      };
      if (!steps(lo.x, lo.y)) return;
      const h = rawCell(lo.x, lo.y).height;
      result.set(cellKey(lo.x, lo.y), dirOf(dx, dy));
      for (const sign of [-1, 1])
        for (let k = 1; k <= half; k++) {
          const qx = lo.x + sign * k * Math.abs(dy),
            qy = lo.y + sign * k * Math.abs(dx);
          // The bank often crosses a road on the skew: each lane climbs where it meets it.
          const t = [0, -1, 1].find((t) => rawCell(qx + t * dx, qy + t * dy).height === h && steps(qx + t * dx, qy + t * dy));
          if (t === undefined) break;
          result.set(cellKey(qx + t * dx, qy + t * dy), dirOf(dx, dy));
        }
    };
    for (const r of plan.roads) {
      if (r.kind === "bridge") continue;
      // Match the road's full graded half-width so ramps span kerb to kerb.
      const half = r.span ? Math.max(...spanOffsets(r.span)) : roadGradeRadius(r);
      for (let i = 1; i < r.points.length; i++) {
        let a = r.points[i - 1],
          b = r.points[i];
        if (Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1) continue;
        if (rawCell(a.x, a.y).height > rawCell(b.x, b.y).height) [a, b] = [b, a];
        if (rawCell(b.x, b.y).height !== rawCell(a.x, a.y).height + 1) continue;
        if (a.x !== b.x && a.y !== b.y) {
          // A diagonal step takes the bank on whichever leg of the corner has it.
          const via = { x: b.x, y: a.y };
          if (rawCell(via.x, via.y).height === rawCell(a.x, a.y).height) climb(via, b, half);
          else climb(a, via, half);
        } else climb(a, b, half);
      }
    }
    for(const launch of plan.launches ?? []) {
      const {x:dx,y:dy,id}=launch.direction;
      const forward={north:"n",east:"e",south:"s",west:"w"} as const;
      const backward={north:"s",east:"w",south:"n",west:"e"} as const;
      for(const p of launch.dry) {
        const here=rawCell(p.x,p.y),next=rawCell(p.x+dx,p.y+dy);
        if(here.surface==="water" || next.surface==="water")continue;
        if(next.height===here.height+1) result.set(cellKey(p.x,p.y),forward[id]);
        if(next.height===here.height-1) result.set(cellKey(p.x+dx,p.y+dy),backward[id]);
      }
    }
    return result;
  }
  const naturalSlopes = new Map<
    string,
    Map<string, NonNullable<TopographyCell["ramp"]>>
  >();
  function naturalSlopesFor(x: number, y: number) {
    const bx = Math.floor(x / 32) * 32,
      by = Math.floor(y / 32) * 32,
      key = cellKey(bx, by);
    const old = naturalSlopes.get(key);
    if (old) return old;
    const result = new Map<string, NonNullable<TopographyCell["ramp"]>>();
    const best = new Map<
      number,
      {
        x: number;
        y: number;
        dx: number;
        dy: number;
        dir: NonNullable<TopographyCell["ramp"]>;
        score: number;
        width: number;
      }
    >();
    // Select stable openings on actual contours, never at fixed grid lines.
    // One to three cells wide, so passes are not all the same notch.
    for (let py = by; py < by + 32; py++)
      for (let px = bx; px < bx + 32; px++) {
        const c = land.sample(px, py);
        if (c.water < 0) continue;
        const roll = random(seed, "pass-width", px, py);
        // Terraced worlds favour broad grass slopes over notches.
        const width = terraces
          ? roll < 0.3
            ? 2
            : roll < 0.6
              ? 3
              : roll < 0.85
                ? 4
                : 6
          : roll < 0.25
            ? 1
            : roll < 0.75
              ? 2
              : 3;
        for (const [dx, dy, dir] of [
          [0, -1, "n"],
          [1, 0, "e"],
          [0, 1, "s"],
          [-1, 0, "w"],
        ] as const) {
          const tx = Math.abs(dy),
            ty = Math.abs(dx);
          if (
            px + tx * (width - 1) >= bx + 32 ||
            py + ty * (width - 1) >= by + 32
          )
            continue;
          const hi = land.sample(px + dx, py + dy);
          if (hi.elevation !== c.elevation + 14 || hi.water < 0) continue;
          if (
            !Array.from({ length: width }, (_, k) => k).every((k) =>
              [-2, -1, 0, 1, 2].every((d) => {
                const f = land.sample(
                  px + k * tx + d * dx,
                  py + k * ty + d * dy,
                );
                return (
                  f.water >= 0 &&
                  f.elevation === (d > 0 ? hi.elevation : c.elevation)
                );
              }),
            )
          )
            continue;
          const score = random(seed, "natural-pass", px, py, dir);
          if (score < (best.get(c.elevation)?.score ?? Infinity))
            best.set(c.elevation, { x: px, y: py, dx, dy, dir, score, width });
        }
      }
    for (const p of best.values())
      for (let k = 0; k < p.width; k++)
        result.set(
          cellKey(p.x + k * Math.abs(p.dy), p.y + k * Math.abs(p.dx)),
          p.dir,
        );
    if (naturalSlopes.size >= 96)
      naturalSlopes.delete(naturalSlopes.keys().next().value!);
    naturalSlopes.set(key, result);
    return result;
  }
  /** The cliff and the country decide the ramp's form: a grassy slope in
   * open country, a cut earth ramp for roads, stone steps in a paved town,
   * timber revetment in cold settlements, a sand slump in the desert. */
  function rampStyleFor(
    c: TopographyCell,
    use: "natural" | "road" | "town" | "paved",
    x: number,
    y: number,
  ): NonNullable<TopographyCell["rampStyle"]> {
    const eco = c.habitat?.ecology;
    // A metalled road climbs a bank on its own surface.
    if (use === "road" && c.pathArt?.some((s) => s.paved)) return "graded";
    if (eco === "desert") return "sand";
    if (use === "natural") return "slope";
    if (terraces) {
      const style = crossingStyle(
        settingAt(x, y),
        use === "paved" || c.feature === "paving",
      );
      if (style !== "cut") return style;
      if (use === "paved") return "cut";
    }
    if (use === "paved") return "steps";
    if (use === "town" && (eco === "boreal-woodland" || eco === "tundra"))
      return "timber";
    return "cut";
  }
  // Cells are cached for good; a field's stage and the water are read fresh
  // from the season and the tide.
  function topography(x: number, y: number): TopographyCell {
    const c = topographyCell(x, y);
    if (c.habitat?.lushness !== undefined) c.habitat.season = liveSeason;
    if (c.field) {
      c.field.stage = c.field.unplanted
        ? "bare" : cropStage(c.field.crop, liveSeason, pack.setting?.lat ?? 0);
      if (c.field.flood !== undefined) {
        c.field.flood = (liveWaters?.flood ?? 0) >= 0.6;
        c.field.wet = c.field.flood || crops[c.field.crop].wet === true;
      }
    }
    if (c.live && c.live.stamp !== waterStamp) liveWater(c, c.live, c.waterVisual!, liveWaters!);
    else if (!c.live && c.waterVisual && c.waterVisual.distance >= 0) c.waterVisual.frost = bankFrost(c.waterVisual);
    return c;
  }
  /** A bank beside frozen water carries its frost, so the shore is drawn frozen too. */
  function bankFrost(v: NonNullable<TopographyCell["waterVisual"]>) {
    return liveWaters?.ice && (v.kind !== "sea" || liveWaters.ice !== "lakes") ? liveWaters.frost : undefined;
  }
  function liveWater(c: TopographyCell, l: NonNullable<TopographyCell["live"]>, v: NonNullable<TopographyCell["waterVisual"]>, ws: Waterscape) {
    l.stamp = waterStamp;
    const dry = (l.dry ??= { surface: c.surface, waterDepth: c.waterDepth, landscape: c.landscape, distance: v.distance });
    // Roads, bridges and fields keep their ground; basins flood as fields.
    // A gravel bank is the stream's own shore and goes under with it.
    const d = l.water && !c.bridge && !c.ramp && (!c.feature || c.feature === "bank") && !c.field && !c.pathArt?.length
      ? l.water[seasons.indexOf(liveSeason)]
      : dry.distance;
    v.distance = d;
    if (d < 0 && dry.distance >= 0) Object.assign(c, { surface: "water", waterDepth: d > -2 ? "shallow" : "deep", landscape: undefined });
    else Object.assign(c, { surface: dry.surface, waterDepth: dry.waterDepth, landscape: dry.landscape });
    const tint = v.kind === "sea" ? undefined : d !== dry.distance && v.kind === "river" && ws.flood >= 0.5 ? "silt" : ws.tint;
    if (tint) v.tint = tint;
    else delete v.tint;
    // Shore ice reaches about seven cells out; pack floes drift beyond it.
    // Flagged past the raster's ragged -7 edge so that edge is drawn whole;
    // `iceAt` stops bearing short of it.
    const ice = d < 0 && ws.ice && (v.kind !== "sea" || (ws.ice !== "lakes" && d > -10.5) ? "solid" : ws.ice === "pack" ? "floes" : undefined);
    if (ice) Object.assign(v, { ice, frost: ws.frost });
    else (delete v.ice, (v.frost = d >= 0 ? bankFrost(v) : undefined));
    if (l.shelf !== undefined && !ice) Object.assign(v, { shelf: l.shelf, tide: liveTide });
    else {
      delete v.shelf;
      delete v.tide;
    }
  }
  function topographyCell(x: number, y: number): TopographyCell {
    if (
      half !== undefined &&
      (Math.abs(x) > half + 32 || Math.abs(y) > half + 32)
    )
      return { height: 0, surface: "water" };
    const key = cellKey(x, y),
      old = reliefCache.get(key);
    if (old) return old;
    const c = rawCell(x, y);
    if (c.surface === "water" || c.bridge) {
      reliefCache.set(key, c);
      return c;
    }
    if (regional && regionalRoadLevels(x, y).has(key)) {
      for (const [dx, dy, dir] of [
        [0, -1, "n"],
        [1, 0, "e"],
        [0, 1, "s"],
        [-1, 0, "w"],
      ] as const) {
        if (!regionalRoadLevels(x + dx, y + dy).has(cellKey(x + dx, y + dy)))
          continue;
        const hi = rawCell(x + dx, y + dy),
          lo = rawCell(x - dx, y - dy);
        if (
          hi.height === c.height + 1 &&
          lo.height === c.height &&
          hi.surface !== "water" &&
          lo.surface !== "water"
        ) {
          const result = {
            ...c,
            ramp: dir,
            rampStyle: rampStyleFor(c, "road", x, y),
          };
          reliefCache.set(key, result);
          return result;
        }
      }
    }
    for (const plan of nearby(x, y)) {
      const slope = slopesFor(plan).get(key);
      if (slope) {
        const launch=plan.launches?.find(l=>x>=l.lane.x && x<l.lane.x+l.lane.w && y>=l.lane.y && y<l.lane.y+l.lane.h);
        const result = {
          ...c,
          ramp: slope,
          rampStyle: launch ? (launch.pier ? "landing" : "timber") : rampStyleFor(
            c,
            c.feature === "paving"
              ? "paved"
              : c.pathArt?.some((s) => s.paved)
                ? "road"
                : plan.site.profile.paved
                  ? "paved"
                  : "town",
            x,
            y,
          ),
        };
        reliefCache.set(key, result);
        return result;
      }
    }
    if (!c.wharf &&
      [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ].some(
        ([dx, dy]) =>
          land.sample(x + dx, y + dy).elevation === c.height * 14 + 14,
      )
    ) {
      const slope = naturalSlopesFor(x, y).get(key);
      // A grass slope beside a road's ramp would step the bank twice.
      const roadRamp = () => [-2, -1, 0, 1, 2].some((dy) => [-2, -1, 0, 1, 2].some((dx) =>
        nearby(x + dx, y + dy).some((p) => slopesFor(p).has(cellKey(x + dx, y + dy)))));
      // A natural slope can cross the underlying contour at a building's door.
      const uphill = slope && directions[slope];
      if (slope && uphill && tierAt(x + uphill.x, y + uphill.y) === c.height + 1 &&
          !nearby(x, y).some((p) => p.built?.has(key)) && !roadRamp()) {
        c.ramp = slope;
        c.rampStyle = rampStyleFor(c, "natural", x, y);
      }
    }
    trimCache(reliefCache, 65536);
    reliefCache.set(key, c);
    return c;
  }
  const routineRank = new Map<string, string[]>();
  // Start of the active window over each settlement's ranked residents.
  const routineOffset = new Map<string, number>();
  const dormant = new Set<string>();
  /** Retires the oldest active resident once they are resting at home and
   * wakes the next dormant one, so the crowd turns over without anyone
   * vanishing mid-street. One swap per settlement per call. */
  function rotateRoutines(clock: number, live?: Map<string, HouseholdCondition>, opening = false) {
    const day = Math.floor(clock / 86400);
    routineSearches.clear();
    const openingKeys = new Map<string, string>();
    for (const h of new Set([...conditionSeen.keys(), ...(live?.keys() ?? [])])) {
      const now = JSON.stringify(live?.get(h) ?? "");
      if (now === (conditionSeen.get(h) ?? '""')) continue;
      if (live?.has(h)) conditionSeen.set(h, now);
      else conditionSeen.delete(h);
      for (const id of dependantsOf(h)) {
        if (!opening) recheck.add(id);
        else if (routines.get(id) && !openingKeys.has(id)) {
          const actor = world.initialActors.find(a => a.id === id);
          openingKeys.set(id, routineKey.get(id) ?? dayKey(actor, planForEntity(id), today));
        }
      }
    }
    conditions = live;
    for (const [id, before] of openingKeys) {
      const actor = world.initialActors.find(a => a.id === id);
      if (before === dayKey(actor, planForEntity(id), day)) continue;
      routines.delete(id);
      routineDay.delete(id);
      routineKey.delete(id);
    }
    if (day !== today) {
      // Yesterday's routine is kept until they are home for the night, so
      // nobody is lifted off the street when the date turns.
      today = day;
    }
    for (const [id, it] of routines) {
      const built = routineDay.get(id);
      if (!it || built === undefined || (built === today && !recheck.has(id))) continue;
      const at = itineraryAt(it, clock);
      const home = it.segments[0]?.pos;
      if (at.activity !== "rest" || at.moving || !home || at.x !== home.x || at.y !== home.y)
        continue;
      const actor = world.initialActors.find((a) => a.id === id);
      const plan = planForEntity(id);
      recheck.delete(id);
      if ((routineKey.get(id) ?? dayKey(actor, plan, built)) === dayKey(actor, plan, today) &&
          !(it.segments.some(s => s.target?.family === "wild-food") && seasonAt(pack.setting!.season, built * 86400 + 43200) !== seasonAt(pack.setting!.season, clock))) routineDay.set(id, today);
      else {
        routines.delete(id);
        routineDay.delete(id);
        routineKey.delete(id);
      }
    }
    retire(clock);
    for (const [key, ranked] of routineRank) {
      const n = ranked.length;
      if (n <= ROUTINE_BUDGET) continue;
      const offset = routineOffset.get(key) ?? 0;
      const retiring = ranked[offset];
      const it = routines.get(retiring);
      if (it && itineraryAt(it, clock).activity !== "rest") continue;
      routineOffset.set(key, (offset + 1) % n);
      routines.set(retiring, undefined);
      dormant.add(retiring);
      const waking = ranked[(offset + ROUTINE_BUDGET) % n];
      routines.delete(waking);
      dormant.delete(waking);
    }
  }
  /** Where the walking residents are counted from once the player has left
   * home: re-ranked each time they have come this far, so the high street
   * they walk to is as busy as the one they started in. */
  // Prop placement and newly active settlements add objects; the count says when.
  let furnitureCells: { count: number; cells: Set<string> } | undefined;
  let focus: Point | undefined;
  const FOCUS_STEP = 24;
  /** Out of the window but still on their way: they finish the walk home. */
  const leaving = new Set<string>();
  function focusRoutines(x: number, y: number, clock: number) {
    if (focus && Math.abs(x - focus.x) + Math.abs(y - focus.y) < FOCUS_STEP) return;
    focus = { x, y };
    routineSearches.clear();
    for (const key of [...routineRank.keys()]) {
      const plan = plans.get(key);
      if (!plan) continue;
      routineRank.delete(key);
      routineOffset.set(key, 0);
      const ranked = rankFor(plan);
      const window = new Set(ranked.slice(0, ROUTINE_BUDGET));
      for (const id of ranked) {
        if (window.has(id)) {
          leaving.delete(id);
          if (dormant.has(id)) {
            dormant.delete(id);
            routines.delete(id);
          }
        } else if (routines.get(id)) leaving.add(id);
      }
    }
    retire(clock);
  }
  /** Leavers who are home and resting, or far enough off that nobody sees
   * them stop, keep the simpler behaviour from here. */
  function retire(clock: number) {
    for (const id of leaving) {
      const it = routines.get(id);
      const at = it && itineraryAt(it, clock);
      const home = it?.segments[0]?.pos;
      const resting = at && at.activity === "rest" && !at.moving && home && at.x === home.x && at.y === home.y;
      const far = at && focus && Math.abs(at.x - focus.x) + Math.abs(at.y - focus.y) > 60;
      if (it && !resting && !far) continue;
      leaving.delete(id);
      routines.set(id, undefined);
      routineDay.delete(id);
      routineKey.delete(id);
      dormant.add(id);
    }
  }
  function rankFor(plan: SettlementPlan) {
    let ranked = routineRank.get(plan.site.id);
    if (ranked) return ranked;
    // Nearest the player first, so the budget is spent on the streets they
    // are in rather than scattered across a large town.
    const anchor = focus ?? plan.work.get("player")?.home ?? {
      x: plan.site.cx,
      y: plan.site.cy,
    };
    const from = (r: string) => {
      const h = plan.work.get(r)?.home;
      return h ? Math.hypot(h.x - anchor.x, h.y - anchor.y) : Infinity;
    };
    const shopkeepers=new Set(plan.actors.filter(a=>a.stockroom).map(a=>a.id));
    ranked = [...plan.stations.keys()].filter(id=>!shopkeepers.has(id)).sort(
      (a, b) => from(a) - from(b) || a.localeCompare(b),
    );
    routineRank.set(plan.site.id, ranked);
    return ranked;
  }
  /** Legs are searched once per resident and then never again: a routine is
   * read back with a binary search, so the crowd costs nothing per tick.
   *
   * Building them is budgeted, because a large town holds more residents than
   * a frame can afford to route. The budget counts residents and picks them in
   * a fixed order rather than measuring the wall clock: the simulation asks for
   * a routine every tick and moves the resident differently when there is none,
   * so a clock-based budget decided how a world evolved by how busy the machine
   * was, and `offRoutine` then wrote that into the saved state. */
  function routineFor(id: string, slices = Infinity) {
    if (routines.has(id) || slices === 0) return routines.get(id);
    const steps = routineSteps(id);
    for (let i = 0; i < slices; i++) {
      const step = steps.next();
      if (step.done) return step.value;
    }
  }
  function* routineSteps(id: string): Generator<void, Itinerary | undefined> {
    if (routines.has(id)) return routines.get(id);
    let search = routineSearches.get(id);
    if (!search) {
      search = buildRoutine(id);
      routineSearches.set(id, search);
    }
    while (!routines.has(id)) {
      const step = search.next();
      if (step.done) {
        routineSearches.delete(id);
        routines.set(id, step.value);
        return step.value;
      }
      yield;
    }
    return routines.get(id);
  }
  function* buildRoutine(id: string): Generator<void, Itinerary | undefined> {
    if (routines.has(id)) return routines.get(id);
    const plan =
      id === "player"
        ? getPlan(
            startingSite?.cx ?? home.x,
            startingSite?.cy ?? home.y,
            startingSite?.id,
          )
        : planForEntity(id);
    if(plan && id.includes("-market-desk-")){
      const site=plan.work.get(id);
      if(site){const schedule:Itinerary={period:1440,start:0,segments:[{from:0,to:1440,pos:site.work,activity:"work",label:site.label}]};
        routines.set(id,schedule);return schedule;}
    }
    if(plan && id.endsWith("-counter-seller")){
      const sites=plan.work.get(id), shop=plan.places.find(p=>id===p.id+"-counter-seller");
      if(sites && shop) {const schedule:Itinerary={period:1440,start:0,segments:[
        {from:0,to:360,pos:shop.entrance,placeId:shop.id,activity:"rest",label:"Resting indoors"},
        {from:360,to:1080,pos:sites.work,activity:"work",label:sites.label},
        {from:1080,to:1440,pos:shop.entrance,placeId:shop.id,activity:"rest",label:"Resting indoors"},
      ]};routines.set(id,schedule);return schedule;}
    }
    if (plan && (id.endsWith("-fishmonger") || id.endsWith("-quay-merchant") || id.includes("-river-market-") && id.endsWith("-merchant"))) {
      const fish = id.endsWith("-fishmonger");
      const resident=plan.actors.find(a=>a.id===id);
      const landing=fish && plan.waterfront?.members.find(m=>m.catchId+"-counter"===resident?.stockroom);
      const store=landing ? plan.places.find(p=>p.id===landing.homeId) : plan.places.find(p=>p.id+"-store-stock"===resident?.stockroom);
      const sites=plan.work.get(id), stand=sites?.work;
      if ((store || resident?.stockroom && id.includes("-river-market-")) && stand && sites) {
        const door=resident?.householdId || !store ? sites.home : store.entrance;
        const walk=yield* routeSteps(door,stand,p=>plan.solid.has(cellKey(p.x,p.y)) || land.sample(p.x,p.y).water<1
          ? Infinity : plan.traffic.has(cellKey(p.x,p.y)) ? 1 : 1.4,{maxNodes:4500});
        if (walk.status==="found") {
          const rest={pos:door,activity:"rest" as const,label:"Resting for the night",placeId:resident?.householdId ? undefined : store?.id};
          const counter=resident?.stockroom && plan.objects.find(o=>o.id===resident.stockroom);
          const label=counter ? counter.name : "the counter";
          const minutes=Math.min(90, Math.max(2,walk.path.length*0.5));
          const it:Itinerary={start:0,period:1440,segments:[
            {from:0,to:360-minutes,...rest},
            {from:360-minutes,to:360,pos:door,path:walk.path,activity:"work",label:"Opening "+label},
            {from:360,to:1080,pos:stand,activity:"work",label:fish ? "Selling the morning catch" : id.includes("-river-market-") ? "Trading at the river landing" : plan.anchorage?.cargo==="grain" ? "Selling grain at the warehouse" : "Measuring cloth for customers"},
            {from:1080,to:1080+minutes,pos:stand,path:[door,...walk.path].slice(0,-1).reverse(),activity:"work",label:"Closing "+label},
            {from:1080+minutes,to:1440,...rest},
          ]};
          if (counter && counter.quayStock) {
            const source=plan.objects.find(o=>o.id===counter.quayStock!.source);
            const pickup=source && {x:source.pos.x,y:source.pos.y+1};
            const walk=pickup && (yield* routeSteps(stand,pickup,p=>plan.solid.has(cellKey(p.x,p.y)) || land.sample(p.x,p.y).water<0 ? Infinity : 1,{maxNodes:500}));
            if (walk?.status==="found" && pickup) {
              const retail=it.segments[2],reverse=[stand,...walk.path].slice(0,-1).reverse();
              it.segments.splice(2,1,{...retail,to:420},
                {from:420,to:430,pos:stand,path:walk.path,activity:"work",label:"Meeting the boat at the quay"},
                {from:430,to:435,pos:pickup,activity:"work",label:"Counting the morning delivery"},
                {from:435,to:445,pos:pickup,path:reverse,carry:counter.quayStock.item,activity:"haul",label:"Carrying the delivery to the stall"},
                {...retail,from:445});
            }
          }
          routines.set(id,it);return it;
        }
      }
    }
    if (plan?.anchorage && id.endsWith("-lighter-porter")) {
      const itinerary=porterRoutine(plan.anchorage);
      routines.set(id,itinerary);return itinerary;
    }
    if (plan?.harbor && id.includes("-wharfhand-")) {
      const itinerary=harborRoutine(plan.harbor,Number(id.slice(id.lastIndexOf("-")+1)));
      routines.set(id,itinerary);return itinerary;
    }
    let stations = plan?.stations.get(id);
    const site = plan?.work.get(id);
    // Whether this resident is inside the settlement's budget, decided by a
    // fixed order over its own residents so the answer never depends on who
    // asked first or on how long the last search took.
    if (plan && id !== "player" && !isVisitor(id)) {
      const key = plan.site.id;
      const ranked = rankFor(plan);
      const rank = ranked.indexOf(id);
      const offset = routineOffset.get(key) ?? 0;
      if (
        rank < 0 ||
        (rank - offset + ranked.length) % ranked.length >= ROUTINE_BUDGET
      ) {
        routines.set(id, undefined);
        if (rank >= 0) dormant.add(id);
        return undefined;
      }
    }
    let built: Itinerary | undefined;
    let once: Station[] = [];
    const self = world.initialActors.find((a) => a.id === id);
    if (plan && stations && site && self) {
      const day = dayOf(self, plan, today * 86400 + 43200);
      if (day)
        ({ stations, once } = dayStations(
          plan,
          seed,
          id,
          site,
          pack.year,
          stations,
          day.items,
          day.festival,
          carryKit(pack),
          self,
        ));
      once = [...stations.filter((s) => s.part), ...once];
      stations = stations.filter((s) => !s.part);
      stations = bindWorkStations(plan, id, self, stations, world, today);
      const morning = relief(plan, seed, id, world);
      if (morning) {
        stations = [morning, ...stations];
        if (morning.activity === "rest") once.push({ ...morning, part: "evening" });
      }
      const walk = dogWalk(plan, seed, id, pack);
      if (walk) once.push(walk);
      once = bindWorkStations(plan, id, self, once, world, today);
    }
    if (stations && site && stations.length > 1) {
      // Buildings and terrain are in world.blocked; the furniture the plan puts
      // in a yard is not, and a routine that walked through a loom would be
      // worse than one that goes round it.
      if (furnitureCells?.count !== world.initialObjects.length) furnitureCells = { count: world.initialObjects.length, cells: new Set(
        world.initialObjects
          .filter(
            (o) =>
              o.pos.space === "outside" &&
              ((o.prop && propDefs[o.prop]?.solid && !o.broken) ||
                o.kind === "well" ||
                o.kind === "fire"),
          )
          .map((o) => cellKey(o.pos.x, o.pos.y)),
      ) };
      const furniture = furnitureCells.cells;
      let failed = false;
      const costs = new Map<string, number>();
      function* leg(from: Point, to: Point): Generator<void, Point[] | undefined> {
        if (from.x === to.x && from.y === to.y) return [];
        const goal = cellKey(to.x, to.y);
        const cost = (p: Point) => {
          const key = cellKey(p.x, p.y);
          if (key !== goal && furniture.has(key)) return Infinity;
          let value = costs.get(key);
          if (value === undefined) {
            value = world.blocked(p.x, p.y, "outside") ? Infinity : world.navigationCost?.(p.x, p.y, id) ?? 1;
            costs.set(key, value);
          }
          return value;
        };
        failed = true;
        if (!Number.isFinite(cost(to))) return undefined;
        // Next door is quicker searched cell by cell than by way of the street.
        if (Math.abs(from.x - to.x) + Math.abs(from.y - to.y) > 16) {
          const streets = yield* streetWalkSteps(streetsOf(plan!), from, to, cost);
          if (streets === null) return undefined;
          if (streets) {
            failed = false;
            return streets;
          }
        }
        const result = yield* routeSteps(
          from,
          to,
          cost,
          {
            // Work outside the settlement means legs of a hundred tiles or
            // more; a flat budget only ever found the ones close to home.
            maxNodes: Math.min(
              12000,
              1500 + (Math.abs(from.x - to.x) + Math.abs(from.y - to.y)) * 70,
            ),
            minCost: 1,
            bounds: {
              x: Math.min(from.x, to.x) - 40,
              y: Math.min(from.y, to.y) - 40,
              w: Math.abs(from.x - to.x) + 80,
              h: Math.abs(from.y - to.y) + 80,
            },
          },
        );
        failed = result.status !== "found";
        return result.status === "found" ? result.path : undefined;
      };
      const wet = (x: number, y: number) => world.topography
        ? waterDepthAt(world.topography, x + 0.5, y + 0.5) > 0.2
        : world.terrain(x, y, "outside") === "water";
      // Out across the water from a landing and back to it: a few dry steps
      // at the ends, the rest afloat.
      function* boatLeg(from: Point, to: Point) {
        const result = yield* routeSteps(from, to,
          (p) => wet(p.x, p.y) ? 1 : world.blocked(p.x, p.y, "outside") ? Infinity : 4,
          { maxNodes: 12000, minCost: 1, bounds: {
            x: Math.min(from.x, to.x) - 30, y: Math.min(from.y, to.y) - 30,
            w: Math.abs(from.x - to.x) + 60, h: Math.abs(from.y - to.y) + 60 } });
        return result.status === "found" ? result.path : undefined;
      };
      function* reach(from: Point, station: Station, returnHome = false, afloat = false) {
        if (afloat || station.boat) {
          const there = yield* boatLeg(from, station.pos);
          if (there) return { station, there, back: [] as Point[] };
          plan!.diagnostics.routineDrops = (plan!.diagnostics.routineDrops ?? 0) + 1;
          return undefined;
        }
        const at = station.pos;
        const offsets = station.placeId ? [] : [
          [0, 1], [1, 0], [0, -1], [-1, 0],
          [1, 1], [1, -1], [-1, 1], [-1, -1],
        ];
        for (const [dx, dy] of [[0, 0], ...offsets]) {
          const pos = { x: at.x + dx, y: at.y + dy };
          if (world.blocked(pos.x, pos.y, "outside") ||
              station.target && Math.hypot(pos.x - station.target.x, pos.y - station.target.y) > 2.5) continue;
          const there = yield* leg(from, pos);
          const back = returnHome && there ? yield* leg(pos, from) : [];
          if (there && (!returnHome || back))
            return { station: dx || dy ? { ...station, pos } : station, there, back: back ?? [] };
          // A search that ran out of budget or found no way runs the same one
          // cell over, at a full search each: in London about two in three of
          // the searches that found nothing were these retries.
          if (failed) break;
        }
        plan!.diagnostics.routineDrops = (plan!.diagnostics.routineDrops ?? 0) + 1;
        return undefined;
      };
      // A traveller's day is the timetable's, not a round of errands.
      if (isVisitor(id) || commutes(plan!, seed, pack.year, self)) {
        const rail = yield* railDaySteps(plan!, seed, pack, id, site.home, leg);
        if (rail || isVisitor(id)) {
          routines.set(id, rail);
          routineDay.set(id, today);
          return rail;
        }
      }
      // A friend close by who heads the same way first thing: call at their
      // door and set off together. The lower id leads, so nobody waits on
      // someone who is waiting on them.
      const bed = stations[stations.length - 1].pos;
      const near = (a: Point, b: Point, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r;
      const person = (who: string) => world.initialActors.find((a) => a.id === who);
      const friends = person(id)?.relations?.filter((r) => r.kind === "friend") ?? [];
      // The neighbour they call on is a friend, where they have one.
      const friendly = friends
        .map((r) => ({ door: plan!.work.get(r.other)?.home, name: person(r.other)?.name }))
        .find((f) => f.door && f.name);
      if (friendly)
        stations = stations.map((s) =>
          s.label === "Calling on a neighbour"
            ? { ...s, pos: { x: friendly.door!.x, y: friendly.door!.y + 1 }, label: `Calling on ${friendly.name}`, toward: `${friendly.name}'s door` }
            : s,
        );
      // A child goes out with a parent the same way.
      const child = (person(id)?.age ?? 30) < 12;
      const lead = person(id)
        ?.relations?.filter((r) => (r.kind === "friend" && r.other < id) || (child && r.kind === "parent"))
        .map((r) => r.other)
        .find((other) => {
          const theirs = plan!.stations.get(other)?.[0];
          const door = plan!.work.get(other)?.home;
          return !!theirs && !!door && near(theirs.pos, stations![0].pos, 40) && near(door, bed, 25);
        });
      // They walk the friend's own route, two tiles behind, as far as the
      // point on it nearest their own work, and turn off there.
      const theirDay = lead ? yield* routineSteps(lead) : undefined;
      // Someone already walking behind a friend does not lead another.
      const shared = theirDay?.segments.some((seg) => seg.label.startsWith("Calling for"))
        ? undefined
        : theirDay?.segments.find((seg) => seg.path);
      const route0 = shared?.path ?? [];
      let split = -1;
      for (const [i, p] of route0.entries())
        if (split < 0 || Math.hypot(p.x - stations[0].pos.x, p.y - stations[0].pos.y) < Math.hypot(route0[split].x - stations[0].pos.x, route0[split].y - stations[0].pos.y))
          split = i;
      const leader = shared && split >= 6 ? theirDay : undefined;
      const door = lead ? plan!.work.get(lead)!.home : undefined;
      const name = lead ? (person(lead)?.name ?? "a friend") : "";
      const meet: Station | undefined =
        leader && door
          ? door.x === bed.x && door.y === bed.y || near(door, bed, 2)
            ? { pos: { x: door.x + 1, y: door.y }, activity: "visit", label: `Waiting for ${name}`, toward: "the door", minutes: 3 }
            : { pos: { x: door.x + 1, y: door.y }, activity: "visit", label: `Calling for ${name}`, toward: `${name}'s door`, minutes: 3 }
          : undefined;
      const parting: Station | undefined = meet
        ? {
            pos: route0[split],
            activity: stations[0].activity,
            label: stations[0].label,
            toward: `${stations[0].toward ?? destination[stations[0].activity]} with ${name}`,
            minutes: 0,
          }
        : undefined;
      // A station the resident cannot actually walk to is dropped rather than
      // teleported through: the routine shortens, the route stays honest.
      const reachable: typeof stations = [];
      const legs: Point[][] = [];
      let at = bed;
      let afloat = false;
      for (const station of meet && parting ? [meet, parting, ...stations] : stations) {
        const found = station === parting
          ? { station, there: route0.slice(0, split + 1) }
          : yield* reach(at, station, false, afloat);
        if (!found) continue;
        afloat = !!station.boat;
        reachable.push(found.station);
        legs.push(found.there);
        at = found.station.pos;
      }
      const onceOut = new Map<Point, Point[]>(),
        onceBack = new Map<Point, Point[]>();
      const walked: Station[] = [];
      for (const station of once) {
        const found = yield* reach(bed, station, true);
        if (!found) continue;
        walked.push(found.station);
        onceOut.set(found.station.pos, found.there);
        onceBack.set(found.station.pos, found.back);
      }
      if (reachable.length > 1)
        built = buildItinerary(
          reachable,
          (1230 + site.offset) % DAY_MINUTES,
          (from, to) =>
            onceOut.get(to) ??
            onceBack.get(from) ??
            legs[reachable.findIndex((s) => s.pos === to)] ??
            [],
          random(seed, "day-phase", id),
          walked,
          siestaOf(pack.setting),
        );
      // Slide the whole day so they leave the friend's door just behind the
      // friend leaving it: two tiles back, near enough to be walking together.
      const out = leader?.segments.find((seg) => seg.path);
      const away = built?.segments.find((seg) => seg.path && seg.pos === meet?.pos);
      if (built && leader && out && away)
        built.start =
          (((leader.start + out.from + 2 * PACE - away.from) % built.period) + built.period) % built.period;
    }
    if (!built && (globalThis as Record<string, unknown>).__routineDebug)
      console.log(
        "no routine",
        id,
        "plan",
        !!plan,
        "stations",
        plan?.stations.get(id)?.length,
        "work",
        !!plan?.work.get(id),
      );
    routines.set(id, built);
    routineDay.set(id, today);
    routineKey.set(id, dayKey(self, plan, today));
    return built;
  }
  function planForEntity(id: string) {
    const m = /^s(-?\d+)_(-?\d+)/.exec(id);
    if (!m) return;
    const s = sitesIn(+m[1], +m[2]).find((s) => id.startsWith(`${s.id}-`));
    return s ? getPlan(s.cx, s.cy, s.id) : undefined;
  }
  function areaSites(area: GeographicArea) {
    const a = coord(area.x, area.y),
      b = coord(area.x + area.w, area.y + area.h);
    const out: Site[] = [];
    // A local query should not accidentally instantiate a continent's population.
    if ((b.x - a.x + 1) * (b.y - a.y + 1) > 256) return out;
    for (let cy = a.y; cy <= b.y; cy++)
      for (let cx = a.x; cx <= b.x; cx++) out.push(...sitesIn(cx, cy));
    return out;
  }
  let entranceCache = prepared?.entrances;
  const entrances = () =>
    (entranceCache ??= pack.setting?.playableMap
      ? mapEntrances(
          world,
          pack.setting.playableMap.size,
          pack.setting.playableMap.exits,
        )
      : []);
  const keptFauna: FaunaGroup[] = [];
  const passing = new Map<number, { people: Passing[]; waitingForExits: boolean }>();
  const journeys = new Map<string, Itinerary>();
  /** The day's passers-by, made once and kept with yesterday's, who may
   * still be on the road. */
  function passersBy(day: number) {
    const exits = pack.setting?.situation ? [] : entrances();
    const pending = exits.length < (pack.setting?.playableMap?.exits.length ?? 0);
    const cached = passing.get(day);
    if (cached && (!cached.waitingForExits || pending)) return cached.people;
    const ways = !pending
      ? exits.filter((e): e is Way => e.walkable && !!e.point && e.path.length > 1)
      : [];
    const list = wayfarerDay(world, seed, pack, ways, day, cached?.people);
    for (const [key, old] of passing)
      if (key < day - 1) {
        for (const p of old.people) {
          journeys.delete(p.actor.id);
          p.animals?.forEach((_, k) => journeys.delete(`${p.actor.id}-train-${k}`));
        }
        passing.delete(key);
      }
    passing.set(day, { people: list, waitingForExits: pending });
    for (const p of list) {
      journeys.set(p.actor.id, p.itinerary);
      p.animals?.forEach((it, k) => journeys.set(`${p.actor.id}-train-${k}`, it));
    }
    return list;
  }
  const world: SettlementWorld = {
    entrances,
    atOpeningTerrain(read) {
      // A tide turning or a tree felled between slices must not redraw a permanent crossing.
      const season = liveSeason, tide = liveTide, edit = decorationEdit;
      world.setSeason!(pack.setting?.season ?? "summer", 0);
      decorationEdit = undefined;
      try { read(); } finally {
        decorationEdit = edit;
        world.setSeason!(season, tide);
      }
    },
    prepare: () => ({
      entrances: entranceCache,
      // The starting town's routines are searched here, off the main thread,
      // so arrival costs a lookup rather than seconds of path searches.
      // All of them: warming the town also routes residents its plan does not
      // list, and a filter here left those to diverge on the main thread.
      routines: [...routines],
      dormant: [...dormant],
      sites: [...sites].map(([key, s]) => [key, s ? preparedSite(s) : null]),
      regionalSites: regionalPlanner?.prepare(),
      plans: [...plans].map(([key, p]) => [
        key,
        { ...p, fields: p.fields && sharedCells(p.fields), site: preparedSite(p.site) },
      ]),
      links: [...links],
      roads: [...roadCache],
      // Exit searches reach the map edges. Only send cached ground around arrival.
      relief: [...reliefCache].filter(([key]) => {
        const [x, y] = key.split(",").map(Number);
        return Math.abs(x - world.spawn.x) < CHUNK_SIZE / 2 && Math.abs(y - world.spawn.y) < CHUNK_SIZE / 2;
      }),
      active: [...active],
      wildernessBlocks: [...wildernessBlocks],
      initial: {
        spawn: world.spawn,
        settlements: world.settlements,
        places: world.places,
        initialActors: world.initialActors,
        initialObjects: world.initialObjects,
        enclosures: world.enclosures,
        households: world.households,
      },
    }),
    ...(regional
      ? {
          geography: {
            packAt: regional.packAt,
            placesIn: (area: GeographicArea) => {
              const named = regional.activePlaces
                .map((p) => ({
                  id: p.id,
                  name: p.name,
                  ...regional.local(p),
                  radius: p.radius,
                  origin: "named" as const,
                }))
                .filter(
                  (p) =>
                    p.x + p.radius >= area.x &&
                    p.x - p.radius <= area.x + area.w &&
                    p.y + p.radius >= area.y &&
                    p.y - p.radius <= area.y + area.h,
                );
              const generated =
                area.w <= 3200 && area.h <= 3200
                  ? areaSites(area).map((s) => ({
                      id: s.id,
                      parentId: s.namedId,
                      name: s.name ?? "Unnamed settlement",
                      ...s.center,
                      radius: s.profile.radius,
                      origin: s.namedId
                        ? ("named" as const)
                        : ("procedural" as const),
                    }))
                  : [];
              return [...named, ...generated];
            },
            connectionsIn: (area: GeographicArea) =>
              transport!.connectionsIn(area),
            resourcesAt: (x: number, y: number) => {
              const f = land.sample(x, y),
                setting = regional.settingAt(x, y);
              const habitat = localEcology(
                setting,
                seed,
                x + land.origin.x,
                y + land.origin.y,
                f,
              );
              return {
                habitat,
                water: f.water < 10 ? f.kind : ("none" as const),
                potentials: [
                  ...ecologyProfiles[habitat].resources,
                  ...(ground(x, y) === "rock" ? ["stone"] : []),
                ],
              };
            },
            landPotentialAt: (x: number, y: number) =>
              landPotential(land.sample(x, y), habitat(x, y)),
          },
        }
      : {}),
    households: [],
    generatorVersion: 3,
    setSeason: (season: string, tide = liveTide) => {
      if (season === liveSeason && tide === liveTide) return;
      liveSeason = season as typeof liveSeason;
      liveWaters = seasonalWaters?.[seasons.indexOf(liveSeason)];
      liveTide = tide;
      waterStamp++;
    },
    topography(x, y) {
      const cell = topography(x, y);
      if (cell.wearPending) {
        delete cell.wearPending;
        // A metalled highway keeps its verges.
        const metalled = blacktop && [-2, -1, 0, 1, 2].some((dx) => [-2, -1, 0, 1, 2].some((dy) => highway.has(cellKey(x + dx, y + dy))));
        if (!metalled) {
          let wear = cell.groundWear ?? 0;
          for (const p of nearby(x, y))
            wear = Math.max(wear, (desirePaths.get(p) ?? desireLines(p)).get(cellKey(x, y)) ?? 0);
          wear = Math.max(wear, crownWear(x, y));
          if (wear) cell.groundWear = wear;
        }
        const tended = tendedAt(x, y);
        if (tended) cell.tended = tended;
      }
      return cell;
    },
    canCross: (
      from: { x: number; y: number },
      to: { x: number; y: number },
    ) => inside(to.x, to.y) && terrainStep(topography, from, to).allowed,
    pack,
    settlements: [],
    places: [],
    initialActors: [],
    initialObjects: [],
    enclosures: [],
    spawn: { x: 0, y: 0, space: "outside" },
    trunk: trunk && { ...trunk, crossings: [...crossings] },
    anchorage: (site) => plans.get(site ?? startingSite?.id ?? "")?.anchorage,
    terminal: () => terminalSite ? plans.get(terminalSite)?.terminal : undefined,
    harbor: () => startingSite ? plans.get(startingSite.id)?.harbor : undefined,
    planOf: (siteId: string) => plans.get(siteId),
    planAt: (x, y) => {
      const c = coord(x, y);
      // A city reaches into the chunks round its own. The site whose claim
      // holds the cell comes first, then the one the cell lies deepest in:
      // a hamlet's centre can be nearer than the city it stands beside.
      let best: { id: string; cx: number; cy: number; key: number } | undefined;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          for (const s of sitesIn(c.x + dx, c.y + dy)) {
            const key = Math.hypot(s.center.x - x, s.center.y - y) / s.profile.radius - (s.accepts?.(x, y) ? 1000 : 0);
            if (!best || key < best.key) best = { id: s.id, cx: c.x + dx, cy: c.y + dy, key };
          }
      return best && getPlan(best.cx, best.cy, best.id);
    },
    terrain: (x, y, space = "outside") =>
      space !== "outside" || inside(x, y) ? terrain(x, y, space) : "water",
    decoration: (x, y) => (inside(x, y) ? decoration(x, y) : undefined),
    lampRound: (id) => lampRound(world, pack.setting, id),
    overrideDecoration: (fn) => {
      decorationEdit = fn;
    },
    habitatAt: (x, y) => {
      if (!inside(x, y)) return undefined;
      const site = habitat(x, y).site;
      if (!site) return undefined;
      const cell = world.topography!(x, y),
        t = terrain(x, y);
      return {
        ...site,
        landUse:
          cell.field || t === "field"
            ? "cultivated"
            : cell.solid || ["floor", "paving", "bridge", "dirt"].includes(t)
              ? "built"
              : "natural",
      };
    },
    mapTerrain: (x, y) => {
      const neighbor = previewNeighbor?.(x, y);
      if (neighbor) return neighbor;
      // Past the playable map with no neighbouring region sited here, there is
      // nothing to generate from: the caller paints coarse atlas ground rather
      // than pay a noise sample per pixel for terrain the region never covered.
      const half =
        pack.setting?.playableMap && pack.setting.playableMap.size / 2;
      if (half && (x < -half || x >= half || y < -half || y >= half))
        return undefined;
      return {
        terrain: ground(x, y),
        habitat: habitat(x, y),
      };
    },
    overview: (x, y) => {
      if (regional)
        return regional.placeAt(x, y) &&
          !regional.landUse(x, y) &&
          land.sample(x, y).water >= 0
          ? "paving"
          : ground(x, y);
      const p = coord(x, y),
        s = site(p.x, p.y);
      if (s && Math.hypot(x - s.center.x, y - s.center.y) < 5) return "paving";
      return ground(x, y);
    },
    regionExtent: half ?? 1600,
    elevation: (x, y) => land.sample(x, y).elevation,
    moisture: (x, y) => land.sample(x, y).moisture,
    riverX: () => Infinity,
    blocked: (x, y, space) =>
      space !== "outside"
        ? x < 1 || x > 11 || y < 1 || y > 9
        : !inside(x, y) ||
          Math.abs(x + land.origin.x) > 180 * 2048 ||
          Math.abs(y + land.origin.y) > 85 * 2048 ||
          waterDepthAt(topography, x + 0.5, y + 0.5) > MAX_WADING_DEPTH ||
          nearby(x, y).some((p) => p.solid.has(cellKey(x, y))) ||
          !!decoration(x, y)?.solid,
    chunk: (cx, cy) =>
      Array.from({ length: CHUNK_SIZE * CHUNK_SIZE }, (_, i) =>
        world.terrain(
          cx * CHUNK_SIZE + (i % CHUNK_SIZE),
          cy * CHUNK_SIZE + Math.floor(i / CHUNK_SIZE),
        ),
      ),
    place: (id) => planForEntity(id)?.places.find((p) => p.id === id),
    activitySites: (id) => {
      if (id === "player")
        return getPlan(
          startingSite?.cx ?? home.x,
          startingSite?.cy ?? home.y,
          startingSite?.id,
        )?.work.get(id);
      return planForEntity(id)?.work.get(id);
    },
    itinerary(id, searchSlices) {
      if (this.outing?.actor === id) return this.outing.route;
      if (!isWayfarer(id)) return routineFor(id, searchSlices);
      if (searchSlices !== 0 && !journeys.has(id)) passersBy(Number(id.split("-")[1]));
      return journeys.get(id);
    },
    wayfarers: (clock) => {
      const day = Math.floor(clock / 86400),
        now = clock / 60;
      return [...passersBy(day - 1), ...passersBy(day)]
        .filter((p) => p.itinerary.start <= now + 60 && p.actor.wayfarer!.until > clock)
        .map((p) => p.actor);
    },
    vehicle: (id) => planForEntity(id)?.vehicles?.find((v) => v.id === id),
    ward: (id) => planForEntity(id)?.wards?.find((w) => w.id === id),
    refreshRoutines: () => {
      if (routedAroundProps) return void (routedAroundProps = false);
      routines.clear();
      routineSearches.clear();
      routineDay.clear();
      routineKey.clear();
      routineRank.clear();
      dormant.clear();
      leaving.clear();
      warmRoutines();
    },
    agenda: (actor, clock) => {
      const plan =
        actor.id === "player"
          ? getPlan(startingSite?.cx ?? home.x, startingSite?.cy ?? home.y, startingSite?.id)
          : planForEntity(actor.id);
      const day = plan && dayOf(actor, plan, clock);
      if (!plan || !day) return undefined;
      const where = (want: Parameters<typeof placeFor>[6], subject?: { home?: Point; name: string }, shared = false) =>
        placeFor(plan, seed, actor.id, day.site.home, day.site.work, pack.year, want, subject, shared, actor)?.pos;
      return {
        festival: day.festival && { ...day.festival, pos: where(day.festival.place, undefined, true) },
        items: day.items.map((item) => ({ ...item, pos: where(item.place, item.subjectAt) })),
      };
    },
    routinePending(id) { return this.outing?.actor !== id && !isWayfarer(id) && !routines.has(id); },
    dormant(id) { return this.outing?.actor !== id && dormant.has(id); },
    rotateRoutines,
    focusRoutines,
    propSlots: (id) => {
      return planForEntity(id)?.slots.get(id);
    },
    yardOwner: (x, y) => {
      for (const p of nearby(x, y)) {
        const owner = yardOwners(p).get(cellKey(x, y));
        if (owner) return owner;
      }
    },
    protectedCell: (x, y) =>
      onBlacktop(x, y, 0.5) ||
      (!!regional && regionalRoads(x, y).has(cellKey(x, y))) ||
      nearby(x, y).some(
        (p) =>
          (pack.setting?.placementRevision === 1 &&
            (cultivatedAt(p, x, y) || p.reserved.has(cellKey(x, y)) || p.placement.clearance.has(cellKey(x, y)))) ||
          p.traffic.has(cellKey(x, y)) &&
          !p.objects.some(
            (o) => o.pos.space === "outside" && o.pos.x === x && o.pos.y === y,
          ),
      ),
    navigationCost: (x, y, actorId) => {
      const t = terrain(x, y);
      if (nearby(x, y).some((p) => p.traffic.has(cellKey(x, y)))) return 1;
      if (t === "field") return 4;
      const privateYard = nearby(x, y).some((p) => {
        const owner = yardOwners(p).get(cellKey(x, y));
        return owner !== undefined && owner !== actorId;
      });
      if (!privateYard && (t === "paving" || t === "dirt" || t === "bridge"))
        return 1;
      return (privateYard ? 2.8 : 1.8) + (t === "marsh" ? 2 : 0);
    },
    activate: (x, y) => {
      for (const p of nearby(x, y)) activate(p);
      if (!pack.setting?.situation) {
        const blocks = newWildernessBlocks(wildernessBlocks, x, y);
        addWildResources(world, seed, blocks, regional?.settingAt);
        addBoulders(world, seed, blocks);
      }
    },
    *scout(x, y) {
      if (pack.setting?.situation) return;
      for (const block of newWildernessBlocks(new Set(wildernessBlocks), x, y))
        for (const { px, py } of resourceSpots(seed, block)) { world.blocked(px, py, "outside"); yield; }
      yield* scoutFauna(world, seed, x, y);
    },
    fauna: (x, y, unchanged = !decorationEdit) => {
      if (pack.setting?.situation) return [...keptFauna];
      if (!unchanged || liveSeason !== pack.setting?.season || active.size !== prepared?.active.length)
        openingWildlife = undefined;
      return [...keptFauna, ...attended(spawnFauna(world, seed, x, y, openingWildlife, liveTide))];
    },
    forgetFauna: (block) => forgetFaunaBlock(world, block),
    restoreDistricts: (ids) => {
      for (const id of ids) {
        const p = planForEntity(id);
        if (p) activate(p);
      }
    },
  };
  /** Stock at grass has someone with it. The people go on the world's list of
   * actors, which the engine reads again after it has asked for the animals. */
  function attended(groups: FaunaGroup[]) {
    const out = [...groups];
    for (const herd of groups) {
      const profile = faunaProfile(herd.speciesId);
      if (!profile?.keeping?.ranging || profile.density > 0) continue;
      const setting = (
        world.geography?.packAt(herd.pos.x, herd.pos.y) ?? world.pack
      ).setting;
      if (!setting) continue;
      const { actors, dog } = herdersFor(world, seed, herd, setting);
      world.initialActors.push(...actors);
      if (dog) out.push(dog);
    }
    return out;
  }
  /** A well, hearth or planted tree that landed on a bank, a lane or another
   * prop's doorstep steps to the nearest open level cell. */
  function settleOffSteps(p: SettlementPlan) {
    const taken = new Set(p.objects.map((o) => cellKey(Math.floor(o.pos.x), Math.floor(o.pos.y))));
    const props = new Set(p.objects.filter((o) => o.kind !== "tree").map((o) => cellKey(Math.floor(o.pos.x), Math.floor(o.pos.y))));
    const open = (x: number, y: number) => {
      const k = cellKey(x, y);
      return !p.solid.has(k) && !p.traffic.has(k) && !taken.has(k) && land.sample(x, y).water >= 2 && !onStep(x, y);
    };
    for (const o of p.objects) {
      if (!["well", "fire", "tree"].includes(o.kind)) continue;
      const x = Math.floor(o.pos.x),
        y = Math.floor(o.pos.y);
      const k = cellKey(x, y);
      // A square is traffic too, and a well belongs in one; a lane is not a place to stand.
      let road = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (p.traffic.has(cellKey(x + dx, y + dy))) road++;
      // A crown spreads over the next cell, so a tree gives a neighbouring prop
      // room; orchard rows may still stand close.
      const crowded = (cx: number, cy: number) => o.kind === "tree" &&
        [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => (dx || dy) && props.has(cellKey(cx + dx, cy + dy))));
      if (!onStep(x, y) && !(road && road < 7) && !crowded(x, y)) continue;
      search: for (let r = 1; r <= 3; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !open(x + dx, y + dy)) continue;
            if (crowded(x + dx, y + dy)) continue;
            taken.delete(k);
            taken.add(cellKey(x + dx, y + dy));
            if (props.delete(k)) props.add(cellKey(x + dx, y + dy));
            o.pos = { ...o.pos, x: o.pos.x + dx, y: o.pos.y + dy };
            break search;
          }
    }
  }
  function activate(p: SettlementPlan) {
    if (active.has(p.site.id)) return;
    active.add(p.site.id);
    world.settlements.push({
      id: p.site.id,
      name:
        p.site.name ??
        (p.site.home ? pack.name : `${p.site.profile.pattern} settlement`),
      ...p.site.center,
      size: p.site.profile.radius,
    });
    world.places.push(...p.places);
    settleOffSteps(p);
    world.initialObjects.push(...p.objects);
    world.initialActors.push(...p.actors);
    keptFauna.push(...(p.fauna ?? []));
    populateHouseholds(world, p, seed);
    for (const a of p.actors) assignGender(a, pack, seed);
    world.enclosures.push(...p.enclosures);
  }
  /** The starting town's plan, once the world has one. */
  const startPlan = () =>
    startingSite ? plans.get(startingSite.id) : plans.get([...active][0] ?? "");
  /** Routines for the starting town are searched at creation, in both the
   * worker and the synchronous path, so the two agree on who has one from the
   * first tick and arrival costs a lookup rather than seconds of searches. */
  const warmRoutines = () => {
    for (const a of startPlan()?.actors ?? [])
      if (a.kind === "human") routineFor(a.id);
  };
  if (prepared) {
    Object.assign(world, prepared.initial);
    for (const [id, itinerary] of prepared.routines ?? []) {
      routines.set(id, itinerary);
      routineDay.set(id, 0);
    }
    for (const id of prepared.dormant ?? []) dormant.add(id);
    // Searching ranks the town as a side effect; turnover walks the ranks, so
    // loaded routines need them too or residents never rotate.
    const start = startPlan();
    if (prepared.routines && start) rankFor(start);
    // `active` came over already filled, so activate() will skip these plans.
    for (const id of active) keptFauna.push(...(plans.get(id)?.fauna ?? []));
    if (!prepared.routines) warmRoutines();
    return world;
  }
  const initial = getPlan(
    startingSite?.cx ?? home.x,
    startingSite?.cy ?? home.y,
    startingSite?.id,
  );
  // A resident starts on their own doorstep: the empty middle of the common
  // made a poor first frame.
  const door = initial?.places.find((p) => p.owner === "player")?.entrance;
  world.spawn = {
    ...(door && !world.blocked(door.x, door.y, "outside") ? door : (initial?.spawn ?? { x: 0, y: 0 })),
    space: "outside",
  };
  // Drivers start beside a parked car: their own if the work is driving one, someone else's for a thief.
  const driving = door && pack.setting?.characterRevision && !pack.setting.situation
    ? characterLivelihood(pack.setting, seed, "player", pack.role, undefined, characterSex(seed, "player")).id
    : undefined;
  if (driving && ["car-thief", "cab-driver", "chauffeur", "lorry-driver", "motor-mechanic"].includes(driving)) {
    const near = (o: WorldObject) => Math.hypot(o.pos.x - door!.x, o.pos.y - door!.y);
    const cars = initial!.objects.filter((o) => o.car?.rect && near(o) < 60).sort((a, b) => near(a) - near(b));
    // No car parked near home: park one on the nearest open ground facing east.
    const car = !cars.length && parkedCar(vehiclePool(pack.setting!), random(seed, "player-car"), random(seed, "player-car-paint"));
    if (car) {
      const length = carLength(car.model, "x"), open = (x: number, y: number) => !world.blocked(x, y, "outside") && !(x === door!.x && y === door!.y);
      let at: Point | undefined;
      for (let r = 2; r < 24 && !at; r++)
        for (let dy = -r; dy <= r && !at; dy++)
          for (let dx = -r; dx <= r && !at; dx++) {
            const x = door!.x + dx, y = door!.y + dy;
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            let clear = true;
            for (let i = -1; i <= length && clear; i++) for (let j = -2; j <= 1 && clear; j++) clear = open(x + i, y + j);
            if (clear) at = { x, y };
          }
      if (at) {
        for (let i = 0; i < length; i++) for (const j of [0, 1]) initial!.solid.add(cellKey(at.x + i, at.y - j));
        const o: WorldObject = { id: "player-car", name: car.label, description: car.about, kind: "monument", sprite: `vehicle-${car.model}-${car.paint}-e`,
          pos: { ...at, space: "outside" }, inventory: {}, claim: "landscape", car: { model: car.model, paint: car.paint, rect: [at.x, at.y - 1, at.x + length - 1, at.y] } };
        initial!.objects.push(o);
        cars.push(o);
      }
    }
    for (const car of cars) {
      const [x0, y0, x1, y1] = car.car!.rect!;
      const side = [...Array.from({ length: x1 - x0 + 1 }, (_, i) => [{ x: x0 + i, y: y0 - 1 }, { x: x0 + i, y: y1 + 1 }]).flat(),
        ...Array.from({ length: y1 - y0 + 1 }, (_, i) => [{ x: x0 - 1, y: y0 + i }, { x: x1 + 1, y: y0 + i }]).flat()]
        .find((c) => !world.blocked(c.x, c.y, "outside"));
      if (!side) continue;
      if (driving !== "car-thief") car.car!.yours = true;
      world.spawn = { ...side, space: "outside" };
      break;
    }
  }
  if (
    !pack.setting?.situation &&
    (environment.start !== "resident" ||
      !initial ||
      (regional && !initial.places.length))
  ) {
    let clear: { x: number; y: number } | undefined,
      anyDry: { x: number; y: number } | undefined;
    // A traveller arrives at the edge of the place they asked for, not at
    // whatever lies nearest the map origin. A world configured without people
    // has no such place: the nearest site is a neighbour outside the empty ring.
    const from =
      initial && pack.setting?.environment?.population !== "none"
        ? initial.site.center
        : { x: 0, y: 0 };
    for (let r = 0; r <= (regional ? 768 : 120) && !clear; r += 2) {
      // Probe count scales with circumference: at 0.8 rays per unit radius the
      // probes sit ~8 cells apart, which steps clean over a small island or a
      // spit between two bays. 3.2 keeps them ~2 cells apart.
      const steps = Math.max(24, Math.round(r * 3.2));
      for (let i = 0; i < steps; i++) {
        const a = (i * 2 * Math.PI) / steps,
          x = from.x + Math.round(Math.cos(a) * r),
          y = from.y + Math.round(Math.sin(a) * r);
        if (!inside(x, y) || land.sample(x, y).water <= 3) continue;
        if (world.blocked(x, y, "outside")) continue;
        // Outside the town, but not inside the neighbouring one.
        const claim = regional?.placeAt(x, y);
        if (claim && claim.id !== initial?.site.namedId) continue;
        if (
          !initial ||
          Math.hypot(x - initial.site.center.x, y - initial.site.center.y) >
            initial.site.profile.radius * 0.75
        ) {
          clear = { x, y };
          break;
        }
        // Islands and narrow coastal strips can have no dry ground outside the
        // settlement; standing in town beats refusing to start.
        if (!anyDry) anyDry = { x, y };
      }
    }
    // The rings still sample, not cover. On an island or a harbour shore the
    // dry ground can be a handful of cells that every ray misses, so fall back
    // to looking at each cell in turn near the target before giving up.
    if (!clear && !anyDry)
      for (let r = 1; r <= 96 && !anyDry; r++)
        for (let dx = -r; dx <= r && !anyDry; dx++)
          for (let dy = -r; dy <= r; dy++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = from.x + dx,
              y = from.y + dy;
            if (!inside(x, y) || land.sample(x, y).water <= 3) continue;
            if (world.blocked(x, y, "outside")) continue;
            anyDry = { x, y };
            break;
          }
    // Last resort: the settlement's own spawn is dry by construction.
    const spot = clear ?? anyDry ?? initial?.spawn;
    if (!spot)
      throw Error(
        "No dry starting location found; try another seed or water setting.",
      );
    world.spawn = { ...spot, space: "outside" };
  }
  const terminal=initial?.terminal;
  const watersideArrival=pack.setting?.settlementPattern==="waterfront" && !door && !pack.setting?.below;
  const quayStart=(watersideArrival || isDockworker(pack.setting?.role ?? "")) && !pack.setting?.situation;
  const landing=initial?.anchorage?.landing ?? initial?.waterfront?.members[0]?.sorting;
  if((watersideArrival || initial?.anchorage && pack.role.toLowerCase()==="porter" && !pack.setting?.below) && !pack.setting?.situation && landing && !world.blocked(landing.x,landing.y,"outside"))
    world.spawn={...landing,space:"outside"};
  if (terminal && quayStart && !world.blocked(terminal.x+3,terminal.y+7,"outside"))
    world.spawn={x:terminal.x+3,y:terminal.y+7,space:"outside"};
  const market=initial?.plots.find(p=>p.id.endsWith("-river-market"));
  if (market && /merchant|trader|beer seller/i.test(pack.role) && !pack.setting?.below && !pack.setting?.situation &&
      !world.blocked(market.access.x,market.access.y,"outside")) world.spawn={...market.access,space:"outside"};
  const square=initial?.objects.find(o=>o.market);
  if(square && /factor|broker|auctioneer|weighmaster|drover|dealer|merchant|trader/i.test(pack.role) && !pack.setting?.below && !pack.setting?.situation){
    const at=[{x:0,y:2},{x:1,y:2},{x:0,y:1},{x:-1,y:1}].map(d=>({x:square.pos.x+d.x,y:square.pos.y+d.y})).find(p=>!world.blocked(p.x,p.y,"outside"));
    if(at)world.spawn={...at,space:"outside"};
  }
  const exchange=initial?.places.find(p=>p.claim==="civic-amsterdam-beurs");
  if(exchange && /broker|moneylender|merchant|trader/i.test(pack.role) && !pack.setting?.below && !pack.setting?.situation &&
      !world.blocked(exchange.entrance.x,exchange.entrance.y,"outside")) world.spawn={...exchange.entrance,space:"outside"};
  const port = initial?.harbor;
  if (port && quayStart) {
    const apron={x:port.crane.x-port.sign*17,y:port.crane.y+1};
    if (!world.blocked(apron.x,apron.y,"outside")) world.spawn={...apron,space:"outside"};
  }
  if (pack.setting?.situation?.landform === "islet")
    world.spawn = { x: 0, y: 1, space: "outside" };
  if (pack.setting?.situation?.landform === "open-ocean")
    world.spawn = { x: 0, y: 0, space: "outside" };
  world.activate!(world.spawn.x, world.spawn.y);
  if (environment?.start === "shepherd") {
    // The player's own flock, as a fauna group rather than three actors: it is
    // the same animal the pens hold, drawn from the same art.
    const flockSpecies = (pack.setting ? faunaAt(pack.setting) : []).find(
      (k) => k.keeping?.place === "pen",
    );
    const members = [];
    for (let i = 0; i < 4; i++) {
      const p = { x: world.spawn.x + 2 + (i % 2), y: world.spawn.y + (i >> 1) };
      if (world.blocked(p.x, p.y, "outside")) continue;
      members.push({ ...p, direction: 1 as const });
    }
    if (flockSpecies && members.length)
      keptFauna.push({
        id: "travel-flock",
        speciesId: flockSpecies.id,
        members,
        pos: { ...members[0], space: "outside" },
        home: { ...world.spawn },
        homeRadius: 6,
        state: flockSpecies.art.graze ? "graze" : "forage",
        nextDecisionAt: 0,
        stride: 0,
        since: 0,
        owner: "player",
      });
  }
  // After the households are in, so the ranked list of residents is complete.
  if (warm) warmRoutines();
  return world;
}
