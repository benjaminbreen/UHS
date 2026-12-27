import { gathersPlants } from "../../content/characters/livelihoods";
import { worksiteStationFamily } from "../../render/characters/poses";
import { foodPatch, seasonAt } from "../../core/livelihood";
import { crops as farmCrops } from "../../content/agriculture/crops";
import { waterfrontProfiles } from "../../content/settlements/waterfronts";
import { catchFate, crewRole, fishingWords, preserveWords, type CrewRole } from "../../content/economy/fishing";
import { huntFate } from "../../content/economy/hunting";
import { sexOf } from "../../core/brief";
import { beliefsForActor } from "../../content/beliefs";
import { localCongregation } from "../../content/settlements/religious";
import { livelihoodById } from "../../content/characters/livelihoods";
import { clinicalDuties, dispensaryDuties, wardDuties } from "../../content/settlements/worksites/hospitals";
import { monasticProfile } from "../../content/settlements/monasteries";
import { prepareLocalWork } from "./employment";
import { carryKit, withLoads } from "../../content/economy/carrying";
import { goodsOf } from "../../content/economy/goods";
import type { Station } from "../../core/itinerary";
import type { Actor, Pack, Point, WorldModel, WorldObject } from "../../core/types";
import type { Livelihood } from "../../content/characters/context-types";
import {
  workplaceFor,
  type Workplace,
} from "../../content/characters/workplace";
import { resolveCharacterContext } from "../../content/characters/resolve";
import type { Sample } from "./roads";
import { random } from "../../core/random";
import { outlookOf } from "../../core/outlook";
import { standingOf } from "../../core/standing";
import { venuesFor, type Venue } from "../../content/venues";
import { groundFor, type Ground } from "../../content/plots/scenes";
import { civicProfile } from "../../content/settlements/civic";
import { landmarkTree } from "../../content/settlements/landmark-trees";
import { propSprite } from "../../content/props/place";
import { keeperLivesIn, publicInteriorFor } from "../../content/interiors/select";
import type { Rank } from "../../content/characters/context-types";
import type { StanceTag } from "../../content/outlook/types";
import type { WorldSetting } from "../../content/geography/types";
import { waterscape } from "../../content/geography/waterscapes";
import { cellKey, type Plot, type SettlementPlan, type WorkSite } from "./types";
import { propDefs, propVisualCells } from "../../content/props/catalog";
import { processFor } from "../../content/economy/processes";
import { MAX_WADING_DEPTH, waterDepthAt } from "../../core/water-field";
import { buildingRoofCells } from "../../content/graphics/models";
import { asDoing, type AgendaItem } from "../../core/agenda";
import type { Festival, PlaceWant } from "../../content/days/types";
function monasticRoutine(
  plan: SettlementPlan,
  seed: string,
  id: string,
  home: Point,
  role: string,
  tradition: "christian" | "buddhist",
): Station[] {
  const sanctuary = plan.places.find((p) => p.claim.startsWith("religious-"));
  const cloister = plan.places.find((p) => p.claim.startsWith("scholar-"));
  const hospital = plan.places.find((p) => p.institution === "hospital");
  const gate = plan.enclosures[0]?.gate ?? sanctuary?.entrance ?? home;
  const well = wellAt(plan, home);
  const r = role.toLowerCase();

  const dawnOffice: Station = sanctuary
    ? inside(plan, sanctuary.entrance, tradition === "christian" ? "Chanting Matins and Lauds" : "Dawn chanting and meditation", 80, sanctuary.id)
    : { pos: home, activity: "rest", label: tradition === "christian" ? "Chanting Matins and Lauds" : "Dawn chanting and meditation", minutes: 80 };

  const secondHour: Station = tradition === "buddhist"
    ? { pos: nearby(plan, seed, `${id}-alms`, gate), activity: "visit", label: "Walking the morning alms round", minutes: 75 }
    : cloister
      ? inside(plan, cloister.entrance, "Attending Chapter in the cloister", 75, cloister.id)
      : sanctuary
        ? inside(plan, sanctuary.entrance, "Attending morning Chapter", 75, sanctuary.id)
        : { pos: nearby(plan, seed, `${id}-chap`, home), activity: "visit", label: "Attending morning Chapter", minutes: 75 };

  const dutyStation = (minutes: number): Station => {
    if (hospital && /infirm|amchi|physician|herbal/.test(r)) {
      return inside(plan, hospital.entrance, "Tending the sick in the monastic infirmary", minutes, hospital.id);
    }
    if (cloister && /scriptorium|armarius|sutra|woodblock|thangka|iconograph|geshe|dharma|teacher|cantor|prior|abbot|abbess|hegumen|khenpo|lama/.test(r)) {
      const label = tradition === "buddhist" ? "Copying sutras and debating in the vihara" : "Copying manuscripts in the scriptorium";
      return inside(plan, cloister.entrance, label, minutes, cloister.id);
    }
    if (/gate|almoner|bell/.test(r)) {
      return { pos: nearby(plan, seed, `${id}-gate`, gate), activity: "work", label: "Keeping the monastery gate and almonry", minutes };
    }
    if (well && /garden|herbal|kitchen|tenzo|cellar|bake|lay/.test(r)) {
      return { pos: nearby(plan, seed, `${id}-garden`, well), activity: "work", label: "Tending the monastery garden and stores", minutes };
    }
    const field = plan.plots.find((p) => p.kind === "field");
    if (field) {
      return { pos: nearby(plan, seed, `${id}-field`, field.access), activity: "work", label: "Working the monastery grounds", minutes };
    }
    return cloister
      ? inside(plan, cloister.entrance, tradition === "buddhist" ? "Sweeping the court and studying sutras" : "Reading in the abbey cloister", minutes, cloister.id)
      : { pos: nearby(plan, seed, `${id}-work`, sanctuary?.entrance ?? home), activity: "work", label: "Keeping monastery duties", minutes };
  };

  const refectory: Station = {
    pos: nearby(plan, seed, `${id}-refectory`, home),
    activity: "rest",
    label: tradition === "christian" ? "Taking the silent refectory meal" : "Taking the midday sangha meal",
    minutes: 55,
  };

  const vespers: Station = sanctuary
    ? inside(plan, sanctuary.entrance, tradition === "christian" ? "Singing Vespers in the choir" : "Evening chanting and lighting the lamps", 85, sanctuary.id)
    : { pos: home, activity: "rest", label: tradition === "christian" ? "Singing Vespers in the choir" : "Evening chanting and lighting the lamps", minutes: 85 };

  return [
    dawnOffice,
    secondHour,
    dutyStation(175),
    refectory,
    dutyStation(155),
    vespers,
    night(home),
  ];
}

/** Ordered from the evening rest, so the leftover hours of a short routine
 * lengthen the night instead of padding an errand. */
const night = (home: Point): Station => ({
  pos: home,
  activity: "rest",
  label: "At home",
  minutes: 420,
});
const store = (plan: SettlementPlan, owner: string) =>
  plan.objects.find(
    (o) =>
      o.owner === owner &&
      o.kind === "container" &&
      o.pos.space === "outside" &&
      !o.prop,
  )?.pos;
function wellAt(plan: SettlementPlan, near: Point, field = false) {
  let best: WorldObject | undefined;
  let distance = Infinity;
  for (const o of plan.objects) {
    if (o.kind !== "well" || (!field && o.name === "Irrigation well")) continue;
    const d = (o.pos.x - near.x) ** 2 + (o.pos.y - near.y) ** 2;
    if (d < distance) { best = o; distance = d; }
  }
  return best?.pos;
}
const hearthAt = (plan: SettlementPlan) =>
  plan.objects.find((o) => o.kind === "fire")?.pos;
/** How far from the fire a household still cooks and sits at it. A village
 * gathers whole; in a city only the quarter round the hearth does. */
const HEARTH_REACH = 30;
function hearthFor(plan: SettlementPlan, home: Point, year: number) {
  const fire = hearthAt(plan);
  if (!fire || era(year) === "modern") return undefined;
  return Math.hypot(fire.x - home.x, fire.y - home.y) <= HEARTH_REACH
    ? fire
    : undefined;
}
/** Sat round the shared fire at the end of the day, before going in. */
function fireside(
  plan: SettlementPlan,
  seed: string,
  id: string,
  home: Point,
  year: number,
): Station[] {
  const fire = hearthFor(plan, home, year);
  return fire
    ? [
        {
          pos: nearby(plan, seed, `${id}-fire`, fire),
          activity: "warm",
          label: "Sitting by the fire",
          minutes: 40,
        },
      ]
    : [];
}
/** The morning pot at the shared fire, for the household's cook. */
function cooking(
  plan: SettlementPlan,
  seed: string,
  id: string,
  home: Point,
  year: number,
): Station[] {
  const fire = hearthFor(plan, home, year);
  return fire
    ? [
        {
          pos: nearby(plan, seed, `${id}-cook`, fire),
          activity: "cook",
          label: "Cooking at the hearth",
          minutes: 30,
        },
      ]
    : [];
}
/** Doors other than this actor's own, nearest first: the errand that actually
 * carries somebody across the settlement rather than round their own yard. */
function neighbours(plan: SettlementPlan, owner: string, home: Point) {
  return [...plan.work]
    .filter(([id, w]) => id !== owner && w.gateId === undefined)
    .map(([, w]) => w.home)
    .filter((p) => Math.hypot(p.x - home.x, p.y - home.y) > 6)
    .sort(
      (a, b) =>
        Math.hypot(a.x - home.x, a.y - home.y) -
        Math.hypot(b.x - home.x, b.y - home.y),
    );
}
function farmerRoutine(
  plan: SettlementPlan,
  seed: string,
  id: string,
  owner: string,
  field: Plot,
): Station[] {
  const parcel = plan.parcels?.find(p => p.access.x === field.access.x && p.access.y === field.access.y)
    ?? plan.parcels?.find(p => p.owner === field.owner);
  const crops: Point[] = [];
  if (parcel) {
    const r = parcel.rect;
    for (let y = r.y; y < r.y+r.h; y++) for (let x = r.x; x < r.x+r.w; x++) {
      const k = cellKey(x,y), f = plan.fields?.get(k);
      if (f?.parcel === parcel.id && f.edges && !plan.solid.has(k)) crops.push({x,y});
    }
  }
  const offset = Math.floor(random(seed,"field-row",id)*Math.max(1,crops.length));
  const picked = crops.length ? Array.from({length:Math.min(6,crops.length)}, (_,i) =>
    crops[(offset+i*Math.max(1,Math.floor(crops.length/6)))%crops.length]) : [field.access];
  const load = parcel ? farmCrops[parcel.crop].yields : plan.objects.find(o => o.kind === "crop" && o.owner === field.owner)?.resource?.item;
  const water = wellAt(plan, field.access, true);
  const depot = store(plan, owner);
  return [
    {
      pos: nearby(plan, seed, id, field.access),
      activity: "work",
      label: "At the field",
      toward: "the field",
      minutes: 15,
      carry: "tool" as const,
    },
    ...picked.map((target, i): Station => {
      const pos = parcel && [[0, 1], [1, 0], [0, -1], [-1, 0]]
        .map(([dx, dy]) => ({ x: target.x + dx, y: target.y + dy }))
        .find(q => {
          const key = cellKey(q.x, q.y);
          return plan.fields?.get(key)?.parcel === parcel.id && !plan.solid.has(key) && !plan.canals?.has(key);
        });
      return { pos: pos ?? target, activity: "tend", label: i % 2 ? "Tending the field edge" : "Working a planting row",
        target: { ...target, family: "crop" }, minutes: 45, carry: "tool" };
    }),
    // Down the far side for birds and beasts before going in.
    ...(crops.length
      ? [{
          pos: crops[crops.length - 1],
          activity: "work" as const,
          label: "Looking the crop over for pests",
          minutes: 15,
        }]
      : []),
    ...(water
      ? [
          {
            pos: nearby(plan, seed, id, water),
            activity: "draw-water" as const,
            label: "Drawing water",
            minutes: 12,
          },
        ]
      : []),
    ...(depot
      ? [
          {
            pos: nearby(plan, seed, id, depot),
            activity: "haul" as const,
            label: "Carrying the load home",
            minutes: 15,
            ...(load ? { carry: load } : {}),
          },
        ]
      : []),
  ];
}
/** Someone paid to keep pests off other people's fields: a round of the
 * nearest ones, standing a while at each corner where the view is widest. */
function watcherRoutine(plan: SettlementPlan, seed: string, id: string, home: Point): Station[] {
  const fields = plan.plots
    .filter((p) => p.kind === "field" && p.state !== "abandoned")
    .sort((a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y))
    .slice(0, 3);
  if (!fields.length) return [];
  const turn = Math.floor(random(seed, "routine", id, "watch") * 4);
  return fields.flatMap((f) => {
    const corners = [
      { x: f.x, y: f.y },
      { x: f.x + f.w - 1, y: f.y },
      { x: f.x + f.w - 1, y: f.y + f.h - 1 },
      { x: f.x, y: f.y + f.h - 1 },
    ];
    return [0, 2].map((k) => ({
      pos: nearby(plan, seed, id, corners[(k + turn) % 4]),
      activity: "work" as const,
      label: "Watching the crop",
      minutes: 50,
    }));
  });
}
function herderRoutine(
  plan: SettlementPlan,
  seed: string,
  id: string,
  gatePos: Point,
  pasture: Point | undefined,
): Station[] {
  const water = wellAt(plan, gatePos);
  return [
    {
      pos: gatePos,
      activity: "work",
      label: "Opening the pen",
      toward: "the pen",
      minutes: 15,
    },
    {
      pos: pasture ?? gatePos,
      activity: "graze",
      label: "Watching the flock",
      minutes: 240,
    },
    ...(water
      ? [
          {
            pos: nearby(plan, seed, id, water),
            activity: "draw-water" as const,
            label: "Watering the flock",
            minutes: 20,
          },
        ]
      : []),
    {
      pos: gatePos,
      activity: "work",
      label: "Penning the flock",
      toward: "the pen",
      minutes: 20,
    },
  ];
}
function craftRoutine(
  plan: SettlementPlan,
  seed: string,
  id: string,
  owner: string,
  home: Point,
  work: Point,
  label: string,
): Station[] {
  const water = wellAt(plan, home);
  const depot = store(plan, owner);
  const doors = neighbours(plan, owner, home);
  const call =
    doors[Math.floor(random(seed, "routine", id, "call") * doors.length)];
  return [
    { pos: work, activity: "work", label, minutes: 150 },
    ...(water
      ? [
          {
            pos: nearby(plan, seed, id, water),
            activity: "draw-water" as const,
            label: "Drawing water",
            minutes: 12,
          },
        ]
      : []),
    ...(call
      ? [
          {
            pos: nearby(plan, seed, id, call),
            activity: "visit" as const,
            label: "Calling on a neighbour",
            minutes: 35,
          },
        ]
      : []),
    { pos: work, activity: "work", label, minutes: 110 },
    ...(depot
      ? [
          {
            pos: nearby(plan, seed, id, depot),
            activity: "haul" as const,
            label: "Putting the day's work away",
            minutes: 15,
          },
        ]
      : []),
  ];
}
/** Era bands for the errands people run when they are not at a trade. */
const era = (year: number) =>
  year < 1750 ? "premodern" : year < 1900 ? "industrial" : "modern";
/** Somebody else's door a real walk away, or the square if there is none. */
function farDoor(plan: SettlementPlan, seed: string, id: string, home: Point) {
  const doors = neighbours(plan, id, home);
  const far = doors.slice(Math.floor(doors.length / 2));
  return (
    far[Math.floor(random(seed, "routine", id, "far") * far.length)] ??
    doors[0] ??
    plan.gatherings?.[0]
  );
}
/** The building an indoor activity belongs in. */
function doorFor(
  plan: SettlementPlan,
  seed: string,
  id: string,
  activity: string,
  home: Point,
  work: Point,
): Point | undefined {
  const nearest = (places: typeof plan.places) => places.sort(
    (a, b) => Math.hypot(a.entrance.x - home.x, a.entrance.y - home.y) -
      Math.hypot(b.entrance.x - home.x, b.entrance.y - home.y),
  )[0];
  const hall = nearest(plan.places.filter((p) => p.claim.startsWith("civic-")));
  const assigned = plan.places.find((p) => p.access === "public" &&
    p.entrance.x === work.x && p.entrance.y === work.y);
  const shops = plan.places
    .filter(
      (p) =>
        p.access === "public" &&
        !p.claim.startsWith("civic-") &&
        p.trade !== undefined,
    )
    .sort((a, b) => Math.hypot(a.entrance.x - home.x, a.entrance.y - home.y) -
      Math.hypot(b.entrance.x - home.x, b.entrance.y - home.y))
    .slice(0, 3);
  const pickShop = () =>
    shops.length
      ? shops[Math.floor(random(seed, "routine", id, "shop") * shops.length)].entrance
      : undefined;
  if (/rite/i.test(activity)) return plan.work.get(id)?.employment?.kind === "worship" ? work : home;
  if (/record|watch|sick/i.test(activity)) return hall?.entrance;
  if (/machine|line|building|roof/i.test(activity))
    return assigned?.entrance ?? pickShop() ?? hall?.entrance;
  return assigned?.entrance ?? pickShop();
}
/** Indoors somewhere that is not home: drawn walking there and back, hidden
 * while inside. The same rule that hides a resident at rest hides them at
 * the office, the school or the shop floor. */
const inside = (plan: SettlementPlan, pos: Point, label: string, minutes: number, placeId?: string): Station => ({
  pos,
  activity: "rest",
  label,
  minutes,
  placeId: placeId ?? plan.places.find((p) => p.entrance.x === pos.x && p.entrance.y === pos.y)?.id,
});
/** Residents whose day is spent under a roof: their own house, or the house
 * they keep for someone else. One short errand outside, chosen by era, and
 * the rest of the day indoors where nobody is drawn. */
export function memberRoutine(
  plan: SettlementPlan,
  seed: string,
  id: string,
  home: Point,
  year: number,
  child: boolean,
  /** The shop the household buys from, where it has one. */
  market?: { pos: Point; label: string },
): Station[] {
  const mon = plan.site.pack?.setting?.monastic ? monasticProfile(plan.site.pack.setting.monastic) : undefined;
  if (mon) {
    const actor = plan.actors.find((a) => a.id === id);
    const site = plan.work.get(id);
    return monasticRoutine(plan, seed, id, home, actor?.role ?? site?.role ?? mon.noviceRole, mon.tradition);
  }
  const when = era(year);
  const water = wellAt(plan, home);
  const doors = neighbours(plan, id, home);
  const call =
    doors[Math.floor(random(seed, "routine", id, "call") * Math.min(5, doors.length))];
  const square = plan.plots.find((p) => p.kind === "public");
  const shop = square
    ? { x: square.x + Math.floor(square.w / 2), y: square.y + square.h - 1 }
    : call;
  const pick = random(seed, "routine", id, "errand");
  const rest = (share: number): Station => ({ ...night(home), share });
  if (child) {
    const run: Station = { ...night(home), share: 0.3, pace: 0.18 };
    const meeting = [...(plan.gatherings ?? [])].sort(
      (a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y),
    )[0] ?? square?.access;
    const neighbour = doors[0];
    const play: Station[] = [
      { pos: nearby(plan, seed, `${id}-play-home`, home), activity: "play",
        label: "Playing near home", toward: "home", minutes: 20 },
      { pos: nearby(plan, seed, `${id}-play-houses`, neighbour ?? meeting ?? home), activity: "play",
        label: neighbour ? "Running between houses" : meeting ? "Playing by the meeting place" : "Playing near home",
        toward: neighbour ? "the neighbouring houses" : meeting ? "the meeting place" : "home", minutes: 20 },
      { pos: nearby(plan, seed, `${id}-play-meeting`, meeting ?? doors[1] ?? home), activity: "play",
        label: meeting ? "Playing at the meeting place" : doors[1] ? "Chasing between houses" : "Playing near home",
        toward: meeting ? "the meeting place" : doors[1] ? "the neighbouring houses" : "home", minutes: 20 },
    ];
    const school = when === "modern" ? plan.venues
      ?.filter((v) => v.venue.kind === "school")
      .sort((a, b) => Math.hypot(a.pos.x - home.x, a.pos.y - home.y) -
        Math.hypot(b.pos.x - home.x, b.pos.y - home.y))[0] : undefined;
    return [
      ...(school && Math.hypot(school.pos.x - home.x, school.pos.y - home.y) <= 60
        ? [{ ...inside(plan, school.pos, "At school", 180, school.placeId), toward: school.venue.label.toLowerCase(), part: "midday" as const }]
        : []),
      ...play,
      ...(when !== "modern" && water
        ? [
            {
              pos: nearby(plan, seed, id, water),
              activity: "draw-water" as const,
              label: "Sent for water",
              part: "morning" as const,
              minutes: 8,
            },
          ]
        : []),
      run,
    ];
  }
  // One errand a day. Water before there is piped water; then the shop or
  // the market; a neighbour when the settlement has neither; the nearest
  // corner as a last resort, so the routine always has its three stations.
  const corner = plan.gatherings?.[0];
  const errand: Station | undefined =
    when === "premodern" && water && pick < 0.5
      ? {
          pos: nearby(plan, seed, id, water),
          activity: "draw-water",
          label: "Fetching water",
          minutes: 20,
        }
      : market && pick < 0.8
        ? {
            pos: nearby(plan, seed, id, market.pos),
            activity: "visit",
            label: market.label,
            minutes: 25,
          }
      : shop && pick < 0.8
        ? {
            pos: nearby(plan, seed, id, shop),
            activity: "visit",
            label:
              when === "modern"
                ? "Going to the shop"
                : when === "industrial"
                  ? "At the market"
                  : "Trading at the square",
            toward: when === "premodern" ? "the square" : "the market",
            minutes: 30,
          }
        : call
          ? {
              pos: nearby(plan, seed, id, call),
              activity: "visit",
              label: "Calling on a neighbour",
              minutes: 35,
            }
          : corner
            ? {
                pos: nearby(plan, seed, id, corner),
                activity: "visit",
                label: "Out for air",
                minutes: 20,
              }
          : undefined;
  const shore = plan.outdoors?.shore;
  const laundry = when === "premodern" && shore &&
    Math.hypot(shore.x - home.x, shore.y - home.y) < 55 &&
    random(seed, "laundry", id) < 0.35
      ? { pos: nearby(plan, seed, `${id}-laundry`, shore), activity: "work" as const,
          label: "Washing clothes at the water", toward: "the washing place", minutes: 20 }
      : undefined;
  return [
    ...cooking(plan, seed, id, home, year),
    ...(errand ? [{ ...errand, part: "morning" as const }] : []),
    ...(laundry ? [{ ...laundry, part: "midday" as const }] : []),
    socialStop(plan, seed, id, home),
    {
      pos: nearby(plan, seed, `${id}-step`, home),
      activity: "visit",
      label: "On the doorstep",
      toward: "their own door",
      minutes: 10,
    },
    ...fireside(plan, seed, id, home, year),
    rest(0.07),
  ];
}
/** Places people actually stop to talk: a well, a corner, a stretch of street
 * away from the middle. One common at the centre of the map gathers the whole
 * settlement into a single knot; several small ones read as a town. */
function gatherings(plan: SettlementPlan, seed: string) {
  const c = plan.site.center,
    r = plan.site.profile.radius;
  const roads = [...plan.traffic].map((k) => {
    const [x, y] = k.split(",");
    return { x: +x, y: +y };
  });
  if (!roads.length) return [];
  const count = Math.min(8, Math.max(3, Math.round(plan.work.size / 3)));
  // The shared fire is the first knot; the others keep their distance.
  const fire = hearthAt(plan);
  const spots: Point[] = fire ? [fire] : [];
  for (let i = 0; i < count; i++) {
    const angle =
      ((i + random(seed, "knot", plan.site.id, i, "angle") * 0.6) / count) *
      Math.PI *
      2;
    const reach =
      r * (0.2 + random(seed, "knot", plan.site.id, i, "reach") * 0.55);
    const want = {
      x: c.x + Math.round(Math.cos(angle) * reach),
      y: c.y + Math.round(Math.sin(angle) * reach),
    };
    // Snap onto the street network: a gathering belongs on a road, not in the
    // middle of somebody's yard.
    let best: Point | undefined,
      score = 20;
    for (const cell of roads) {
      const d = Math.hypot(cell.x - want.x, cell.y - want.y);
      if (
        d < score &&
        !spots.some((s) => Math.hypot(s.x - cell.x, s.y - cell.y) < 14)
      ) {
        score = d;
        best = cell;
      }
    }
    if (best) spots.push(best);
  }
  return spots;
}
/** Standing on the same tile as four other people is what makes a crowd read
 * as a stack. Each resident gets their own spot a step or two off the mark. */
function nearby(plan: SettlementPlan, seed: string, id: string, at: Point) {
  for (let i = 0; i < 8; i++) {
    const angle = random(seed, "spot", id, i, "angle") * Math.PI * 2;
    const reach = 1 + Math.floor(random(seed, "spot", id, i, "reach") * 3);
    const p = {
      x: at.x + Math.round(Math.cos(angle) * reach),
      y: at.y + Math.round(Math.sin(angle) * reach),
    };
    const key = cellKey(p.x, p.y);
    if (Math.hypot(p.x - at.x, p.y - at.y) <= reach && !plan.solid.has(key) && plan.surface.get(key) !== "water") return p;
  }
  return at;
}
/** Traders use planned market pitches before falling back to the common. */
function stall(plan: SettlementPlan, seed: string, id: string) {
  const home = plan.work.get(id)?.home ?? plan.site.center;
  const pitches = plan.objects.filter((o) => o.prop === "marketCounter")
    .sort((a, b) => Math.hypot(a.pos.x - home.x, a.pos.y - home.y) - Math.hypot(b.pos.x - home.x, b.pos.y - home.y));
  if (pitches.length) {
    const pitch = pitches[Math.floor(random(seed, "routine", id, "stall-slot") * Math.min(3, pitches.length))];
    return pitch.sellerStand ?? { x: pitch.pos.x, y: pitch.pos.y + 1 };
  }
  const pub = plan.plots.find((p) => p.kind === "public");
  if (!pub || pub.w < 5 || pub.h < 5) return undefined;
  const rim = Math.floor(
    random(seed, "routine", id, "stall-slot") * (pub.w - 2) * 2,
  );
  return rim < pub.w - 2
    ? { x: pub.x + 1 + rim, y: pub.y + 1 }
    : { x: pub.x + 1 + (rim - (pub.w - 2)), y: pub.y + pub.h - 2 };
}
/** Places outside the built area: the woods people forage and cut in, the
 * shore, the quarry, the road out of town. Without these every livelihood ends
 * up circling the market square. */
function outdoorSites(plan: SettlementPlan, seed: string, sample: Sample) {
  const c = plan.site.center,
    r = plan.site.profile.radius;
  const dry = (x: number, y: number) =>
    sample(x, y).water >= 4 &&
    !plan.solid.has(cellKey(x, y)) &&
    !plan.reserved.has(cellKey(x, y)) &&
    (!plan.site.accepts || plan.site.accepts(x, y));
  const outward = (key: string, near: number, far: number, tries = 14) => {
    for (let i = 0; i < tries; i++) {
      const angle =
        random(seed, "out", plan.site.id, key, i, "a") * Math.PI * 2;
      const reach =
        r *
        (near + random(seed, "out", plan.site.id, key, i, "r") * (far - near));
      const p = {
        x: c.x + Math.round(Math.cos(angle) * reach),
        y: c.y + Math.round(Math.sin(angle) * reach),
      };
      if (dry(p.x, p.y)) return p;
    }
    return undefined;
  };
  const wild: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const p = outward(`wild${i}`, 1.1, 2.1);
    if (p) wild.push(p);
  }
  // A shore is worth a wider search than a clearing: there may not be one.
  let shore: Point | undefined;
  for (let ring = 20; ring < r * 2.4 && !shore; ring += 10)
    for (let i = 0; i < 24 && !shore; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const x = c.x + Math.round(Math.cos(angle) * ring),
        y = c.y + Math.round(Math.sin(angle) * ring);
      if (sample(x, y).water >= 4) continue;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!shore && dry(x + dx, y + dy)) shore = { x: x + dx, y: y + dy };
    }
  // Water a little way off that shore, where a winter's ice is soundest.
  const ice: Point[] = [];
  if (shore)
    for (let dy = -8; dy <= 8 && ice.length < 8; dy++)
      for (let dx = -8; dx <= 8 && ice.length < 8; dx++) {
        const p = { x: shore.x + dx, y: shore.y + dy }, w = sample(p.x, p.y).water;
        if (w <= -0.8 && w >= -4.5 && !plan.solid.has(cellKey(p.x, p.y)) && ice.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= 2.5)) ice.push(p);
      }
  const quarry = outward("quarry", 1.2, 1.8);
  // The far end of the longest road: where a carter's load is going.
  let roadOut: Point | undefined,
    best = r * 0.9;
  for (const road of plan.roads)
    for (const p of [road.points[0], road.points[road.points.length - 1]]) {
      const d = p && Math.hypot(p.x - c.x, p.y - c.y);
      if (p && d && d > best && dry(p.x, p.y)) {
        best = d;
        roadOut = p;
      }
    }
  return { wild, shore, ...(ice.length ? { ice } : {}), quarry, roadOut };
}
type Outdoors = NonNullable<SettlementPlan["outdoors"]>;
/** Three spots in the same stretch of country, walked in a stable order: the
 * tree-to-tree circuit rather than a wander. */
function circuit(
  plan: SettlementPlan,
  seed: string,
  id: string,
  spots: Point[],
  label: string,
  activity: Station["activity"],
): Station[] {
  if (!spots.length) return [];
  const first = Math.floor(random(seed, "circuit", id) * spots.length);
  return [0, 1, 2].map((i) => ({
    pos: nearby(plan, seed, `${id}-${i}`, spots[(first + i) % spots.length]),
    activity,
    label,
    minutes: 20,
  }));
}
/** A household that works the water keeps a drying rack in its yard. Placed
 * here rather than by the prop overlay because a routine has to be able to
 * walk to it, and the overlay runs after the plan is closed. */
function attachRack(
  plan: SettlementPlan,
  seed: string,
  pack: Pack,
  id: string,
  site: WorkSite,
  sample: Sample,
) {
  if (site.rackId) return;
  // Open-air racks belong to a waterside that still cures its own catch. A
  // modern city buys its fish already dried.
  const form = pack.setting?.settlement;
  if (
    pack.year >= 1900 &&
    form !== "port" &&
    form !== "farm" &&
    form !== "village"
  )
    return;
  const taken = new Set(
    plan.objects.flatMap((o) =>
      o.prop
        ? propVisualCells(o.prop, o.pos).map((p) => cellKey(p.x, p.y))
        : [cellKey(o.pos.x, o.pos.y)],
    ),
  );
  for (const place of plan.places)
    for (const p of buildingRoofCells(place.sprite, place))
      taken.add(cellKey(p.x, p.y));
  const free = (p: Point) => {
    const anchor = cellKey(p.x, p.y);
    if (plan.reserved.has(anchor) || sample(p.x, p.y).water < 1) return false;
    return propVisualCells("dryingRack", p).every((q) => {
      const k = cellKey(q.x, q.y);
      return !plan.solid.has(k) && !plan.traffic.has(k) && !taken.has(k);
    });
  };
  // A yard if the household has one. A dense quarter has none, so fall back to
  // the ground beside their work, then to the waterside itself.
  const ring = (centre: Point) => {
    const out: Point[] = [];
    for (let r = 1; r <= 3; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++)
          if (Math.max(Math.abs(dx), Math.abs(dy)) === r)
            out.push({ x: centre.x + dx, y: centre.y + dy });
    return out;
  };
  const spot = [
    ...(plan.slots.get(id)?.yard ?? []),
    ...ring(site.work),
    ...(plan.outdoors?.shore ? ring(plan.outdoors.shore) : []),
  ].find(free);
  if (!spot) return;
  const rackId = `${id}-rack`;
  site.rackId = rackId;
  plan.solid.add(cellKey(spot.x, spot.y));
  plan.objects.push({
    id: rackId,
    name: "Drying rack",
    kind: "container",
    prop: "dryingRack",
    pos: { ...spot, space: "outside" },
    sprite: `study-propb-drying-rack-${Math.floor(random(seed, "rack-art", id) * 4)}`,
    inventory: {},
    open: true,
    owner: id,
    claim: "landscape",
  });
}

/** One routine per resident, built from the features the plan placed and the
 * country around it, chosen by what the livelihood actually does. */
export function planRoutines(
  plan: SettlementPlan,
  seed: string,
  pack: Pack,
  sample: Sample,
) {
  plan.gatherings = gatherings(plan, seed);
  plan.outdoors = outdoorSites(plan, seed, sample);
  attachOpenVenues(plan, pack, sample);
  prepareLocalWork(plan, pack, seed);
  for (const [id, site] of plan.work) {
    const actor = plan.actors.find((a) => a.id === id);
    if (site.gateId && actor?.kind !== "human") continue;
    const kit = livelihoodOf(pack, actor);
    if (kit && site.employment?.kind !== "fishery" && workplaceFor(kit.activity) === "water" &&
      processFor(kit, pack.setting?.economyRevision)?.stations.includes("drying-rack"))
      attachRack(plan, seed, pack, id, site, sample);
    plan.stations.set(
      id,
      withLoads(
        routineFor(plan, seed, pack, id, site, actor),
        carryKit(pack),
        undefined,
        goodsOf(livelihoodOf(pack, actor), pack.setting?.economyRevision)[0],
        random(seed, "carry", id),
      ),
    );
  }
}
const kitsFor = new WeakMap<Pack, Map<string, Livelihood>>();
/** The livelihood kit an actor was generated with, if the setting has them. */
export function livelihoodOf(pack: Pack, actor?: Actor) {
  if (!pack.setting?.characterRevision || !actor?.origin?.livelihood)
    return undefined;
  let kits = kitsFor.get(pack);
  if (!kits) {
    kits = new Map(
      resolveCharacterContext(pack.setting).livelihoods.map((l) => [l.id, l]),
    );
    kitsFor.set(pack, kits);
  }
  const kit = kits.get(actor.origin.livelihood) ??
    (pack.setting.employmentRevision ? livelihoodById(actor.origin.livelihood) : undefined);
  if (!kit || !["apprentice", "journeyman", "guild-master"].includes(kit.id))
    return kit;
  const specialty = actor.origin.roleLabel?.replace(/^(Apprentice|Journeyman|Master) /, "").toLowerCase();
  const trade = kits.get(actor.origin.specialty ?? "") ??
    [...kits.values()].find((l) => l.label.toLowerCase() === specialty);
  return trade
    ? { ...kit, trade: trade.id, label: actor.origin.roleLabel ?? kit.label, activity: trade.activity, workplace: trade.workplace }
    : kit;
}

/** The prop overlay refreshes prewarmed routes so workshop fittings exist here. */
export function bindWorkStations(
  plan: SettlementPlan,
  id: string,
  actor: Actor | undefined,
  stations: Station[],
  world: WorldModel,
  day = 0,
) {
  const kit = livelihoodOf(world.pack, actor);
  const process = kit && processFor(kit, world.pack.setting?.economyRevision);
  const home = plan.work.get(id)?.home;
  const objects = world.initialObjects.filter((o) => o.pos.space === "outside" && !o.carriedBy && !o.broken);
  const occupied = new Set(objects.filter((o) => o.prop && propDefs[o.prop]?.solid)
    .map((o) => cellKey(o.pos.x, o.pos.y)));
  const free = (p: Point) => !world.blocked(p.x, p.y, "outside") && !occupied.has(cellKey(p.x, p.y));
  const beside = (o: WorldObject, from: Point) => {
    const cells = [o.pos];
    const footprint = new Set(cells.map((p) => cellKey(p.x, p.y)));
    return cells.flatMap((p) => [
      { x: p.x, y: p.y + 1 }, { x: p.x - 1, y: p.y },
      { x: p.x + 1, y: p.y }, { x: p.x, y: p.y - 1 },
    ]).filter((p) => !footprint.has(cellKey(p.x, p.y)) && free(p))
      .sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
  };
  // Washing is done kneeling at the bank, so any water will do; a fisher wades, so only shallows.
  const waterside = (from: Point, wading = true) => {
    if (!world.topography) return undefined;
    let best: { stand: Point; water: Point; distance: number } | undefined;
    // The town's shore point stands back from the water, so a washer looks further for the bank.
    const reach = wading ? 4 : 8;
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const stand = { x: from.x + dx, y: from.y + dy };
      if (world.terrain(stand.x, stand.y) === "water" || !free(stand)) continue;
      for (const [wx, wy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const water = { x: stand.x + wx, y: stand.y + wy };
        if (world.terrain(water.x, water.y) !== "water" || wading &&
            (world.topography(water.x, water.y).waterDepth !== "shallow" ||
            waterDepthAt(world.topography, water.x + 0.5, water.y + 0.5) > MAX_WADING_DEPTH)) continue;
        const distance = Math.hypot(dx, dy);
        if (!best || distance < best.distance) best = { stand, water, distance };
      }
    }
    return best;
  };
  const gathering = gathersPlants(kit);
  const season = seasonAt(world.pack.setting?.season ?? "spring", day * 86400 + 43200);
  const patches = gathering ? objects.filter(o => !o.owner && foodPatch(o,season)) : [];
  const used = new Set<string>();
  const storeId = gathering && world.households?.find(h => h.id === actor?.householdId)?.storeId;
  const depot = storeId && objects.find(o => o.id === storeId);
  if (depot && stations.some(s => s.activity === "gather") && !stations.some(s => s.activity === "haul")) {
    const last = stations.map(s => s.activity).lastIndexOf("gather") + 1;
    stations = [...stations.slice(0,last), { pos:depot.pos, activity:"haul", label:"Unloading the gathering basket", minutes:8 }, ...stations.slice(last)];
  }
  return stations.flatMap((s): Station[] | Station => {
    if (gathering && s.activity === "gather") {
      const patch = patches.filter(o => !used.has(o.id) && Math.hypot(o.pos.x-s.pos.x,o.pos.y-s.pos.y) < 65)
        .sort((a,b) => Math.hypot(a.pos.x-s.pos.x,a.pos.y-s.pos.y) - Math.hypot(b.pos.x-s.pos.x,b.pos.y-s.pos.y))[0];
      const stand = patch && beside(patch, s.pos);
      if (!stand) return [];
      used.add(patch.id);
      return { ...s, pos:stand, toward:patch.name.toLowerCase(), label:`Gathering at the ${patch.name.toLowerCase()}`,
        carry:carryKit(world.pack).basket, target:{ id:patch.id, x:patch.pos.x,y:patch.pos.y,family:"wild-food" } };
    }
    if (depot && s.activity === "haul") {
      const stand = beside(depot, s.pos);
      if (stand) return { ...s, pos:stand, label:"Unloading the gathering basket", toward:"the household store",
        target:{ id:depot.id,x:depot.pos.x,y:depot.pos.y,family:"food-store" } };
    }
    if (s.target?.family==="fish-sorting" || s.target?.family==="fish-counter" || s.activity === "tend" && s.target?.family === "crop") return s;
    if (!(["work", "tend", "cook", "haul-catch", "draw-water"] as string[]).includes(s.activity)) return s;
    const label = s.label.toLowerCase();
    const washing = /wash|launder|scrub.*cloth/.test(label);
    const fishing = /working (near )?(the )?water|fishing/.test(label);
    const tradeWork = label === kit?.activity.toLowerCase() || /showing .* how the work is done/.test(label);
    const families = s.activity === "draw-water" ? ["well", "framed-well", "town-well", "trough"]
      : washing ? ["wash-tub"]
      : fishing ? ["fish-weir"]
      : s.activity === "cook" ? ["cooking-pot", "hearth", "camp-hearth", "communal-hearth", "three-stone-hearth", "firepit", "stove"]
      : s.activity === "haul-catch" ? ["drying-rack"]
      : s.activity === "tend" || /\bfield\b|\bcrop\b/.test(label) ? [...(process?.stations ?? []), "crop", "stock-pen", "trough"]
      : tradeWork ? process?.stations ?? [] : [];
    const matched = objects.map((o) => {
      if (s.activity === "draw-water" && o.kind !== "well") return undefined;
      const family = o.kind === "crop" ? "crop"
        : o.kind === "well" ? propDefs[o.prop ?? ""]?.family ?? "well"
        : propDefs[o.prop ?? ""]?.family ?? worksiteStationFamily(o.sprite);
      const isWorksiteStation = !!family && family.startsWith("worksite-") && o.id.endsWith("-station");
      if (!family || (!isWorksiteStation && !families.includes(family))) return undefined;
      if (isWorksiteStation && s.activity !== "work") return undefined;
      if (o.owner && o.owner !== id && !o.owner.endsWith("-community") &&
          (!home || !plan.work.get(o.owner) ||
           cellKey(plan.work.get(o.owner)!.home.x, plan.work.get(o.owner)!.home.y) !== cellKey(home.x, home.y))) return undefined;
      const distance = Math.hypot(o.pos.x - s.pos.x, o.pos.y - s.pos.y);
      if (distance > (isWorksiteStation ? 10 : o.owner === id ? 12 : 7)) return undefined;
      const stand = isWorksiteStation
        ? ([0, -1, 1, -2, 2].map((dx) => ({ x: o.pos.x + dx, y: o.pos.y + 1 })).find(free) ?? beside(o, s.pos))
        : beside(o, s.pos);
      return stand && { o, family, stand, score: distance - (isWorksiteStation ? 6 : o.owner === id ? 2 : 0) };
    }).filter((v): v is NonNullable<typeof v> => !!v)
      .sort((a, b) => a.score - b.score)[0];
    if (matched) return { ...s, pos: matched.stand,
      target: { id: matched.o.id, x: matched.o.pos.x, y: matched.o.pos.y, family: matched.family } };
    if (washing || fishing) {
      const edge = waterside(s.pos, !washing);
      if (edge) return { ...s, pos: edge.stand,
        target: { x: edge.water.x, y: edge.water.y, family: "shallow-water" } };
    }
    return s;
  });
}
type Member = NonNullable<SettlementPlan["waterfront"]>["members"][number];
/** Putting the catch by: on the rack, in the salt, in the jar. */
function keepingStation(plan: SettlementPlan, seed: string, id: string, member: Member): Station[] {
  const preserve = plan.waterfront?.preserve, words = preserve && preserveWords[preserve];
  if (member.process && plan.objects.find(o=>o.id===member.process!.id)?.curing)
    return [{pos:{x:member.process.pos.x,y:member.process.pos.y+1},activity:"haul-catch",label:"Salting and hanging the catch",minutes:20,toward:"the curing shed",target:{...member.process.pos,family:"drying-rack"}}];
  return member.process && words
    ? [{ pos: nearby(plan, seed, `${id}-keeping`, member.process.pos), activity: "haul-catch", label: words.doing, minutes: 20, toward: words.name.toLowerCase() }]
    : [];
}
/** What a fishing household's member does, by their place in it. `slot` 0 is the head. */
export function fishingRole(plan: SettlementPlan, pack: Pack, seed: string, id: string, slot: number, actor: Actor): CrewRole | undefined {
  const member = plan.waterfront?.members.find((m) => id === m.owner || id.startsWith(`${m.owner}-member-`));
  if (!member?.practice || !pack.setting) return;
  return crewRole(member.practice, catchFate(pack.setting), slot, actor.age ?? 30, sexOf(actor) === "female", random(seed, id, "crew-role"));
}
/** A day on a fishing waterfront that is not spent in the boat. */
export function shoreRoutine(plan: SettlementPlan, seed: string, pack: Pack, id: string, member: Member, role: CrewRole | undefined, actor: Actor): Station[] {
  const basket = carryKit(pack).basket, h = member.handling;
  const fate = pack.setting && catchFate(pack.setting), gear = member.practice && fishingWords[member.practice.method].gear;
  const home = plan.work.get(id)?.home ?? member.landing;
  const counter = plan.objects.find(o=>o.id===member.catchId+"-counter");
  const sell: Station | undefined = counter && {pos:h!.sale, activity:"visit", label:"Taking fish to the seller", minutes:15, carry:basket, target:{...counter.pos,id:counter.id,family:"fish-counter"}};
  const catchObj = plan.objects.find(o=>o.id===member.catchId);
  const netObj = plan.objects.find(o=>o.pos.space==="outside" && (worksiteStationFamily(o.sprite)?.startsWith("worksite-net") || worksiteStationFamily(o.sprite)==="worksite-seine-pegs") && Math.hypot(o.pos.x-member.nets.x,o.pos.y-member.nets.y)<4);
  const sort: Station = { pos: counter ? member.sorting : nearby(plan, seed, `${id}-sort`, member.sorting),
    ...(counter ? { target:{...member.sorting,id:member.catchId,family:"fish-sorting"} } : catchObj ? { target:{...catchObj.pos,id:catchObj.id,family:worksiteStationFamily(catchObj.sprite) ?? "fish-sorting"} } : {}),
    activity: "work", label: "Gutting and sorting the catch", minutes: 40, toward: "the catch" };
  const mend: Station = { pos: nearby(plan, seed, `${id}-mend`, member.nets),
    ...(netObj ? { target:{...netObj.pos,id:netObj.id,family:worksiteStationFamily(netObj.sprite) ?? "worksite-net-frame"} } : {}),
    activity: "work", label: `Mending ${gear ?? "the nets"}`, minutes: 40, toward: "the nets" };
  const keep = keepingStation(plan, seed, id, member);
  if (role === "child") {
    const rack = keep[0] && propDefs[plan.objects.find(o=>o.id===member.process?.id)?.prop ?? ""]?.family==="drying-rack";
    return [
      { pos: nearby(plan, seed, `${id}-bait`, member.landing), activity: "haul", label: "Carrying bait and baskets at the landing", minutes: 15, carry: basket, toward: "the landing" },
      rack ? { ...keep[0], activity: "tend", label: "Keeping the birds off the drying fish" } : { ...sort, label: "Helping sort the catch" },
      { pos: nearby(plan, seed, `${id}-play`, home), activity: "play", label: "Playing near home", toward: "home", minutes: 20 },
      { ...night(home), share: 0.3, pace: 0.18 },
    ];
  }
  const market = plan.plots.find((p) => p.kind === "public" && !p.id.includes("-waterfront-"));
  const day: Station[] =
    role === "haul" ? [
      // At the water's edge, the rope running out past the launch.
      { pos: { x: member.launch.water.x - member.launch.direction.x, y: member.launch.water.y - member.launch.direction.y }, activity: "haul", label: "Hauling the seine ropes from the bank", minutes: 60, toward: "the landing",
        target: { x: member.launch.water.x + member.launch.direction.x, y: member.launch.water.y + member.launch.direction.y, family: "seine-rope" } },
      { pos: member.sorting, activity: "haul", label: "Carrying baskets of fish up from the landing", minutes: 12, carry: basket, toward: "the catch" },
      mend,
    ] : role === "sell" && fate?.sold ? [
      sort,
      sell ?? (market
        ? { pos: { x: market.x + Math.floor(market.w / 2), y: market.y + market.h - 1 }, activity: "visit", label: "Selling fish at the market", minutes: 60, carry: basket, toward: "the market" }
        : { pos: h?.sale ?? member.sorting, activity: "visit", label: "Selling fish at the landing", minutes: 60, carry: basket, toward: "the landing" }),
    ] : [sort, ...keep, ...(sell ? [sell] : []), mend];
  return [...day, socialStop(plan, seed, id, home, actor, pack.setting), { ...night(home), share: 0.5 }];
}
/** A hunter's day: out to the far country, back with the kill, and the meat
 * cut up and sold, handed over or shared round. */
function huntRoutine(plan: SettlementPlan, seed: string, pack: Pack, id: string, home: Point, wild: Point[], actor?: Actor): Station[] {
  const depot = store(plan, id) ?? home;
  // Game keeps away from houses: most of the way out toward the farthest
  // spots. Any one of them may be past a route's reach, so there are several.
  const out = [...wild].sort((a, b) => Math.hypot(b.x - home.x, b.y - home.y) - Math.hypot(a.x - home.x, a.y - home.y)).slice(0, 3)
    .map((p) => ({ x: Math.round(home.x + (p.x - home.x) * 0.8), y: Math.round(home.y + (p.y - home.y) * 0.8) }));
  const weapon = actor?.inventory?.bow ? "bow" : actor?.inventory?.spear ? "spear" : undefined;
  const fate = pack.setting && huntFate(pack.setting);
  const market = plan.plots.find((p) => p.kind === "public" && !p.id.includes("-waterfront-"));
  const kin = [...plan.work.entries()].filter(([k, w]) => !k.startsWith(id) && (w.home.x !== home.x || w.home.y !== home.y))
    .map(([, w]) => w.home).sort((a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y))[0];
  const armed = weapon ? { carry: weapon } : {};
  return [
    ...out.map((at, i): Station => ({ pos: nearby(plan, seed, `${id}-hunt${i}`, at), activity: "hunt", label: i ? "Waiting by a game trail" : "Stalking game",
      minutes: i ? 60 : 120, toward: i ? "a game trail" : "the hunting grounds", ...armed })),
    { pos: nearby(plan, seed, `${id}-kill`, depot), activity: "haul", label: "Carrying the kill home", minutes: 12, carry: "meat", toward: "home" },
    { pos: nearby(plan, seed, `${id}-butcher`, depot), activity: "work", label: "Skinning and cutting up the kill", minutes: 40, toward: "the kill" },
    ...(fate?.owed ? [{ pos: nearby(plan, seed, `${id}-owed`, depot), activity: "work" as const, label: `Setting aside ${fate.owed.to}'s share of the meat`, minutes: 15, toward: "the kill" }] : []),
    fate?.sold && market
      ? { pos: { x: market.x + Math.floor(market.w / 2), y: market.y + market.h - 1 }, activity: "visit", label: "Selling meat at the market", minutes: 40, carry: "meat", toward: "the market" }
      : { pos: nearby(plan, seed, `${id}-share`, kin ?? home), activity: "visit", label: "Sharing out the meat with kin", minutes: 30, carry: "meat", toward: "a neighbour's house" },
    socialStop(plan, seed, id, home, actor, pack.setting), { ...night(home), share: 0.6 },
  ];
}
/** One resident's day, from what the plan gave them and what their
 * livelihood does. Used for owners at planning time and for household
 * members added afterwards. */
export function routineFor(
  plan: SettlementPlan,
  seed: string,
  pack: Pack,
  id: string,
  site: WorkSite,
  actor?: Actor,
): Station[] {
  const outdoors = plan.outdoors ?? { wild: [] };
  const home = site.home;
  const kit = livelihoodOf(pack, actor);
  const label = kit?.activity ?? site.label;
  if(site.employment?.kind==="fishery") {
    const member=plan.waterfront?.members.find(m=>m.boatId===site.employment!.id);
    if(member?.handling && id!==member.owner && actor)
      return shoreRoutine(plan,seed,pack,id,member,fishingRole(plan,pack,seed,id,1,actor),actor);
    if(member?.handling) {
      const h=member.handling,basket=carryKit(pack).basket;
      const practice=waterfrontProfiles.find(p=>p.id===plan.waterfront!.profile)?.practice;
      const catchName=practice?.catch.toLowerCase() ?? "catch-sorting table";
      const words=member.practice && fishingWords[member.practice.method];
      const fate=pack.setting && catchFate(pack.setting);
      const counter=plan.objects.find(o=>o.id===member.catchId+"-counter");
      const keeping=(m:typeof member)=>keepingStation(plan,seed,id,m);
      // The household head takes the boat out; the rest work the shore, and
      // for a seine they are the shore end of it.
      const ground=id===member.owner && member.grounds?.length
        ? member.grounds[Math.floor(random(seed,id,"ground")*member.grounds.length)] : undefined;
      const trip:Station[]=ground ? [
        {pos:member.landing,activity:"work",label:"Launching the boat",minutes:8,toward:"the boat"},
        {pos:ground,activity:"fish",label:words?.fish ?? "Fishing from the boat",minutes:90,toward:"the fishing grounds",boat:member.boatId,
          ...(member.practice ? {target:{x:member.landing.x,y:member.landing.y,family:`fishing-${member.practice.method}`}} : {})},
      ] : [];
      return [
        inside(plan,h.gear,"Taking out fishing gear",20,member.gearId),
        {pos:member.nets,activity:"work",label:practice?.prepare ?? words?.ready ?? "Checking lines and mending nets",minutes:40,toward:practice?.nets.toLowerCase() ?? "the net frame"},
        ...trip,
        {pos:member.landing,activity:practice?.landingActivity ?? (member.practice?.method==="seine" ? "haul" : "work"),
          label:practice?.receive ?? (ground ? "Bringing the catch ashore" : member.practice?.method==="seine" ? "Hauling the seine ropes from the bank" : "Receiving the fresh catch"),minutes:ground ? 30 : 90,toward:"the fishing landing"},
        {pos:member.sorting,activity:"haul",label:practice ? `Carrying baskets of fish to the ${catchName}` : "Carrying baskets of fish to the sorting table",minutes:12,carry:basket,toward:`the ${catchName}`},
        {pos:member.sorting,activity:"work",...(counter && {target:{...member.sorting,id:member.catchId,family:"fish-sorting"}}),label:practice?.sort ?? "Sorting the fresh catch",minutes:40,toward:`the ${catchName}`},
        ...(fate?.owed ? [{pos:member.sorting,activity:"work" as const,label:`Counting out the share owed to ${fate.owed.to}`,minutes:15,toward:`the ${catchName}`}] : []),
        ...keeping(member),
        {pos:h.sale,activity:"visit",...(counter && {target:{...counter.pos,id:counter.id,family:"fish-counter"}}),label:practice?.share ?? (!fate?.sold ? "Sharing out the catch with family" : plan.waterfront?.preserve==="fresh" ? "Selling fresh fish at the landing" : "Selling fish at the landing"),minutes:40,carry:basket,toward:practice ? `the ${catchName}` : "the fish-selling table"},
        inside(plan,h.gear,"Putting away fishing gear",20,member.gearId),
        socialStop(plan,seed,id,home,actor,pack.setting),{...night(home),share:.65},
      ];
    }
    if(member)return [
      {pos:member.nets,activity:"work",label:"Checking lines and mending nets",minutes:50},
      {pos:member.landing,activity:"work",label:"Working the fishing landing",minutes:220},
      {pos:member.sorting,activity:"work",label:"Sorting and carrying the catch",minutes:50},
      {pos:member.nets,activity:"work",label:"Cleaning and stowing fishing gear",minutes:35},
      socialStop(plan,seed,id,home,actor,pack.setting),night(home),
    ];
  }
  const mon = pack.setting?.monastic ? monasticProfile(pack.setting.monastic) : undefined;
  if (mon) {
    return monasticRoutine(plan, seed, id, home, actor?.role ?? site.role ?? mon.noviceRole, mon.tradition);
  }
  if (site.employment?.kind === "hospital") {
    const ward = site.employment.id;
    const role = (actor?.role ?? "").toLowerCase();
    const duties = /pharmacist|apothecary|herbalist/.test(role)
      ? dispensaryDuties
      : /physician|doctor|surgeon|barber-surgeon|bone-setter|jarrah|healer|midwife/.test(role)
        ? clinicalDuties
        : wardDuties;
    return [...duties.map(duty => inside(plan, site.work, duty.label, duty.minutes, ward)),
      socialStop(plan, seed, id, home, actor, pack.setting), ...fireside(plan, seed, id, home, pack.year), night(home)];
  }
  if (site.employment && !["field", "pasture", "shore"].includes(site.employment.kind)) {
    const yard = plan.slots.get(site.employment.id);
    const station = yard?.furnished && plan.objects.find(o=>o.id===site.employment!.id+"-station");
    if (station && yard?.work.some(p=>p.x===site.work.x && p.y===site.work.y) && yard.yard[0]) {
      const bench: Station = {pos:site.work,activity:"work",label,minutes:135,
        target:{id:station.id,x:station.pos.x,y:station.pos.y,family:worksiteStationFamily(station.sprite) ?? station.sprite}};
      const stores: Station = {pos:yard.yard[0],activity:"haul",label:"Collecting supplies",minutes:15,carry:carryKit(pack).basket};
      return [stores,bench,{...stores,label:"Taking finished work to the store"},bench,
        socialStop(plan,seed,id,home,actor,pack.setting),...fireside(plan,seed,id,home,pack.year),night(home)];
    }
    return [inside(plan, site.work, label, 300, site.employment.id),
      socialStop(plan, seed, id, home, actor, pack.setting), ...fireside(plan, seed, id, home, pack.year), night(home)];
  }
  const field = plan.plots.find((p) => p.kind === "field" &&
    (site.employment?.kind === "field" ? p.id === site.employment.id : p.owner === id));
  const gate = plan.objects.find((o) => o.id === site.gateId);
  const pasture = plan.plots.find(
    (p) => p.kind === "pasture" && p.owner === id && p.id.endsWith("-pasture"),
  );
  // What the plan actually gave this person outranks the livelihood label: a
  // field or a pen is a real place, the keyword is only a hint.
  const place = field
    ? "field"
    : gate
      ? "pasture"
      : kit
        ? workplaceFor(kit.activity)
        : "workshop";
  if (place === "wild" && kit?.activity === "Looking for game" && outdoors.wild.length)
    return huntRoutine(plan, seed, pack, id, home, outdoors.wild, actor);
  // Whoever keeps the cows or the hens begins the day's work in their house.
  const keeps = !kit ? undefined : /dairy|milk/.test(kit.id) ? "byre" : kit.activity === "Working the smallholding" ? "henhouse" : undefined;
  const house = keeps && plan.places.find((p) => p.access === "household" && !p.claim.startsWith("yard-") && Math.hypot(p.entrance.x - home.x, p.entrance.y - home.y) <= 2);
  const shed = house && plan.places.find((p) => p.claim === `yard-${keeps}` && p.owner === house.owner);
  if (shed) {
    const rest = routineFor(plan, seed, pack, id, site);
    return [inside(plan, shed.entrance, `Working in the ${keeps}`, keeps === "byre" ? 90 : 45, shed.id), ...rest.slice(0, -1), inside(plan, shed.entrance, `Working in the ${keeps}`, 45, shed.id), rest[rest.length - 1]];
  }
  const errands = workdayFor(
    place,
    plan,
    seed,
    id,
    home,
    site,
    label,
    outdoors,
    pack,
    field,
    pasture,
    !!kit && processFor(kit, pack.setting?.economyRevision)?.indoors,
    actor?.relations?.find(r => r.kind === "master" && r.reciprocal === "apprentice")?.other ?? id,
  );
  const last = errands.at(-1);
  if (last?.activity === "rest" && !last.placeId)
    return errands;
  return [
    ...(errands.length
      ? errands
      : craftRoutine(plan, seed, id, id, home, site.work, label)),
    socialStop(plan, seed, id, home, actor, pack.setting),
    ...fireside(plan, seed, id, home, pack.year),
    field ? { ...night(home), share:0.53, rises:300 + Math.round(random(seed,"field-dawn",id)*45) } : night(home),
  ];
}
function workdayFor(
  place: Workplace,
  plan: SettlementPlan,
  seed: string,
  id: string,
  home: Point,
  site: WorkSite,
  label: string,
  outdoors: Outdoors,
  pack: Pack,
  field?: Plot,
  pasture?: { x: number; y: number; w: number; h: number },
  indoorTrade = false,
  owner = id,
): Station[] {
  const { year } = pack;
  const depot = store(plan, id);
  // From the factory age on, most trades happen under somebody else's roof:
  // walk there, vanish inside, walk home. Before that the yard is the shop.
  const indoorWork = era(year) !== "premodern";
  const haul = depot
    ? [
        {
          pos: nearby(plan, seed, id, depot),
          activity: "haul" as const,
          label: "Bringing the load home",
          minutes: 12,
        },
      ]
    : [];
  switch (place) {
    case "field":
      return field ? farmerRoutine(plan, seed, id, id, field) : watcherRoutine(plan, seed, id, home);
    case "pasture":
      return herderRoutine(
        plan,
        seed,
        id,
        site.work,
        pasture
          ? {
              x: pasture.x + Math.floor(pasture.w / 2),
              y: pasture.y + Math.floor(pasture.h / 2),
            }
          : site.pasture,
      );
    case "wild":
      return [
        ...circuit(plan, seed, id, outdoors.wild, label, "gather"),
        ...haul,
      ];
    case "extraction":
      return outdoors.quarry
        ? [
            ...circuit(plan, seed, id, [outdoors.quarry], label, "work"),
            ...haul,
          ]
        : [];
    case "water": {
      // Yesterday's catch comes down before the boat goes out, and today's
      // goes up on the way home. The rack itself shows which it is.
      const rack = plan.objects.find((o) => o.id === site.rackId);
      const atRack = (
        label: string,
        minutes: number,
        activity: Station["activity"] = "tend",
      ) =>
        rack
          ? [
              {
                pos: nearby(plan, seed, `${id}-rack`, rack.pos),
                activity,
                label,
                minutes,
              },
            ]
          : [];
      const water = outdoors.shore
        ? circuit(plan, seed, id, [outdoors.shore], label, "work")
        : [];
      // A waterside household with neither shore nor rack has no day here;
      // leave it to the craft fallback rather than inventing one.
      if (!water.length && !rack) return [];
      return [
        ...atRack("Taking down the dry fish", 12),
        ...water,
        ...atRack("Hanging the catch", 18, "haul-catch"),
        ...haul,
      ];
    }
    case "carrying": {
      if (label === "Running errands") {
        const doors = neighbours(plan, id, home);
        const stops =
          doors.length >= 3 ? doors : [...doors, ...(plan.gatherings ?? [])];
        return circuit(plan, seed, id, stops.slice(0, 6), label, "visit");
      }
      const yard=plan.plots.filter(p=>p.loading).sort((a,b)=>
        Math.hypot(a.access.x-home.x,a.access.y-home.y)-Math.hypot(b.access.x-home.x,b.access.y-home.y))[0];
      if (yard?.loading) return [
        {pos:yard.access,activity:"haul",label:"Entering the goods yard",minutes:3},
        {pos:yard.loading,activity:"haul",label:"Collecting a load",minutes:12},
        ...haul,
      ];
      return outdoors.roadOut
        ? [
            {
              pos: nearby(plan, seed, id, outdoors.roadOut),
              activity: "haul",
              label: "On the road out of town",
              toward: "the road out of town",
              minutes: 25,
            },
            ...haul,
          ]
        : [];
    }
    case "market": {
      const shop = plan.places.find(p => p.owner === owner && p.shopKind && p.access === "public");
      if (shop) return [inside(plan, shop.entrance, "Minding the shop counter", 300, shop.id)];
      const pitch = stall(plan, seed, id);
      return pitch
        ? [
            { pos: pitch, activity: "work", label, minutes: 45 },
            ...craftRoutine(plan, seed, id, id, home, pitch, label).slice(1),
          ]
        : [];
    }
    case "civic": {
      const civic = pack.setting && /record|holding (court|office)/i.test(label) ? civicProfile(pack.setting) : undefined;
      const office = civic?.interior === "magistracy" ? plan.places.find(p => p.claim === "civic-" + civic.id) : undefined;
      const roof = office?.entrance ?? doorFor(plan, seed, id, label, home, site.work);
      if ((office || indoorWork) && roof)
        return [
          inside(plan, roof, label, 300),
          socialStop(plan, seed, id, home),
          { ...night(home), share: 0.1 },
        ];
      const publicSite = roof ?? site.work;
      return publicSite
        ? [
            {
              pos: nearby(plan, seed, id, publicSite),
              activity: "work",
              label,
              minutes: 45,
            },
            ...haul,
          ]
        : [];
    }
    case "household":
      return memberRoutine(plan, seed, id, home, year, false);
    default: {
      // A trade worked indoors is worked at the bench in the house itself.
      const house = indoorTrade
        ? plan.places.find((p) => p.owner === owner && (p.access === "household" || !!p.shopKind))
        : undefined;
      if (house)
        return [
          inside(plan, house.entrance, label, 240, house.id),
          socialStop(plan, seed, id, home),
          { ...night(home), share: 0.15 },
        ];
      const bench = indoorWork
        ? doorFor(plan, seed, id, label, home, site.work)
        : undefined;
      if (bench)
        return [
          inside(plan, bench, label, 300),
          socialStop(plan, seed, id, home),
          { ...night(home), share: 0.1 },
        ];
      return craftRoutine(plan, seed, id, id, home, site.work, label);
    }
  }
}
/** The knot this resident drinks and gossips at: the nearest of the scattered
 * spots most of the time, a further one now and then, so the groups mix. */
/**
 * The venues with no building of their own — the crossroads, the market
 * ground, the wrestling pitch — take a gathering point each, so every
 * settlement has somewhere to go even where nothing is authored for it.
 */
function attachOpenVenues(plan: SettlementPlan, pack: Pack, sample: Sample) {
  const spots = plan.gatherings ?? [];
  if (!spots.length) return;
  plan.venues ??= [];
  const open = venuesFor(pack.setting, plan.places.length).filter(
    (v) => v.open && !plan.venues!.some((held) => held.venue.id === v.id),
  );
  const stalls = plan.objects.some((o) => o.prop === "marketCounter");
  open.forEach((venue, i) => {
    const pos = spots[i % spots.length];
    const ground = pack.setting && !(stalls && venue.kind === "market") ? groundFor(pack.setting, venue.id) : undefined;
    const marked = ground ? layGround(plan, pack, sample, venue.id, ground, pos) : venue.marker && markOpenVenue(plan, venue, pos);
    plan.venues!.push({ venue, pos: marked || pos });
  });
  // A burial ground where the town has no churchyard, past the houses.
  const burial = pack.setting && plan.places.length >= 6 && !plan.objects.some((o) => o.id.includes("-gravestone-")) && groundFor(pack.setting, "burial");
  if (burial) layGround(plan, pack, sample, "burial", burial, spots[spots.length - 1], 0.95);
}
/** Lays a ground's furniture on dry, level, unclaimed land out from `from`
 * towards the edge, and keeps its whole footprint clear; a crowded town
 * pushes it further out and round. Returns where visitors stand. */
function layGround(plan: SettlementPlan, pack: Pack, sample: Sample, id: string, ground: Ground, from: Point, reach = 0.7) {
  const c = plan.site.center,
    r = plan.site.profile.radius;
  const turn = Math.atan2(from.y - c.y, from.x - c.x);
  const wants = [reach, reach - 0.25, reach + 0.25, reach + 0.5, reach + 0.75].flatMap((k) => [0, 1, -1, 2, -2, 3, -3, 4].map((t) => ({
    x: Math.round(c.x + Math.cos(turn + (t * Math.PI) / 4) * r * k),
    y: Math.round(c.y + Math.sin(turn + (t * Math.PI) / 4) * r * k),
  })));
  const taken = new Set(plan.objects.map((o) => cellKey(o.pos.x, o.pos.y)));
  const [x0, y0, x1, y1] = ground.box;
  // Candidate footprints overlap almost entirely, so each cell is looked up
  // once: a crowded city otherwise builds millions of keys finding no room.
  const span = Math.ceil(r * (reach + 0.75)) + 20 + Math.max(-x0, x1, -y0, y1),
    side = span * 2 + 1,
    seen = new Uint8Array(side * side);
  const claimed = (x: number, y: number) => {
    const i = (y - Math.round(c.y) + span) * side + (x - Math.round(c.x) + span);
    if (!seen[i]) {
      const k = cellKey(x, y);
      seen[i] = plan.solid.has(k) || plan.traffic.has(k) || plan.reserved.has(k) || taken.has(k) || plan.fields?.has(k) ? 2 : 1;
    }
    return seen[i] === 2;
  };
  // Two cells to spare all round: a tomb draws wider than its cell, and a fence is no edge for a ground.
  const free = (x: number, y: number) => {
    for (let dy = y0 - 2; dy <= y1 + 2; dy++)
      for (let dx = x0 - 2; dx <= x1 + 2; dx++) if (claimed(x + dx, y + dy)) return false;
    const level = Math.round(sample(x, y).elevation / 14);
    for (let dy = y0; dy <= y1; dy++)
      for (let dx = x0; dx <= x1; dx++) {
        const f = sample(x + dx, y + dy);
        if (f.water < 4 || Math.round(f.elevation / 14) !== level || (plan.site.accepts && !plan.site.accepts(x + dx, y + dy))) return false;
      }
    return true;
  };
  for (const want of wants)
    for (let ring = 0; ring <= 16; ring++)
      for (let dy = -ring; dy <= ring; dy++)
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const x = want.x + dx,
            y = want.y + dy;
          if (!free(x, y)) continue;
          for (let by = y0; by <= y1; by++)
            for (let bx = x0; bx <= x1; bx++) {
              const k = cellKey(x + bx, y + by);
              plan.reserved.add(k);
              // Trodden bare in an oval, ragged at the edge, not a ruled plot.
              const u = (bx - (x0 + x1) / 2) / ((x1 - x0) / 2 + 0.5), w = (by - (y0 + y1) / 2) / ((y1 - y0) / 2 + 0.5);
              if (u * u + w * w > 1 - random(id, "worn", bx, by) * 0.3) continue;
              plan.surface.set(k, "dirt");
              (plan.pavement ??= new Map()).set(k, "yard");
            }
          ground.props.forEach(({ prop, dx: px, dy: py, v }, i) => {
            const at = { x: x + px, y: y + py, space: "outside" as const };
            const def = propDefs[prop];
            if (prop !== "tree" && !def) return;
            if (prop === "tree" || def.solid) plan.solid.add(cellKey(at.x, at.y));
            plan.objects.push({
              id: i ? `${id}-ground-${i}` : `${id}-ground`,
              ...(prop === "tree"
                ? { name: "Shade tree", kind: "tree", sprite: landmarkTree(pack.setting, "common") ?? pack.trees[0] }
                : { name: def.name, kind: "monument", prop, sprite: v === undefined ? propSprite(prop) : propSprite(prop)?.replace(/-\d+$/, `-${v}`) }),
              pos: at,
              inventory: {},
              claim: "landscape",
            } as WorldObject);
          });
          return { x, y: y + 2 };
        }
  return undefined;
}
/** Stands an open venue's marker on free ground off the street, out towards
 * the edge of the settlement: a grove is not in the lane. */
function markOpenVenue(plan: SettlementPlan, venue: Venue, from: Point) {
  const c = plan.site.center,
    r = plan.site.profile.radius;
  const d = Math.hypot(from.x - c.x, from.y - c.y) || 1;
  const want = {
    x: Math.round(c.x + ((from.x - c.x) / d) * r * 0.85),
    y: Math.round(c.y + ((from.y - c.y) / d) * r * 0.85),
  };
  const taken = new Set(plan.objects.map((o) => cellKey(o.pos.x, o.pos.y)));
  const free = (x: number, y: number) =>
    [0, 1].every((dy) =>
      [-1, 0, 1].every((dx) => {
        const k = cellKey(x + dx, y + dy);
        return (
          !plan.solid.has(k) &&
          !plan.traffic.has(k) &&
          !plan.reserved.has(k) &&
          !taken.has(k)
        );
      }),
    );
  for (let ring = 0; ring <= 12; ring++)
    for (let dy = -ring; dy <= ring; dy++)
      for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const x = want.x + dx,
          y = want.y + dy;
        if (!free(x, y)) continue;
        plan.solid.add(cellKey(x, y));
        plan.objects.push({
          id: `${venue.id}-marker`,
          name: venue.marker!.name,
          description: venue.marker!.description,
          kind: "monument",
          pos: { x, y, space: "outside" },
          sprite: `study-propb-sacred-marker-${venue.marker!.variant}`,
          inventory: {},
          claim: "landscape",
        });
        // Visitors stand in front of it, not on it.
        return { x, y: y + 1 };
      }
  return undefined;
}
/**
 * How strongly a venue draws this person. Admission is a gate; everything else
 * is a nudge, and the seeded draw in `socialStop` does the rest. Deliberately
 * crude: the interest is meant to come from the content, not from the scoring.
 */
function venueScore(
  venue: Venue,
  rank: Rank | undefined,
  tags: Set<StanceTag>,
  livelihood: string | undefined,
): number {
  if (venue.ranks && (!rank || !venue.ranks.includes(rank))) return 0;
  if (
    venue.livelihoods &&
    (!livelihood || !venue.livelihoods.includes(livelihood))
  )
    return 0;
  const shared = (venue.tags ?? []).filter((t) => tags.has(t)).length;
  return venue.weight + shared * 6;
}
export function socialStop(
  plan: SettlementPlan,
  seed: string,
  id: string,
  home: Point,
  actor?: Actor,
  setting?: WorldSetting,
): Station {
  // Whoever keeps a venue spends the evening keeping it.
  const kept = plan.venues?.find((v) => v.placeId && plan.places.find((p) => p.id === v.placeId)?.owner === id);
  const site = kept && setting && { lon: setting.lon, lat: setting.lat, year: setting.year, use: kept.venue.id };
  if (kept && site && publicInteriorFor(site) && keeperLivesIn(site))
    return {
      ...inside(plan, kept.pos, `Keeping ${the(kept.venue.label)}`, 180, kept.placeId),
      toward: the(kept.venue.label),
    };
  const drawn =
    actor && setting ? venueFor(plan, seed, actor, setting, home) : undefined;
  // A venue whose building has a room of its own is visited inside it.
  if (drawn?.placeId && setting && publicInteriorFor({ lon: setting.lon, lat: setting.lat, year: setting.year, use: drawn.venue.id }))
    return {
      ...inside(plan, drawn.pos, `At ${the(drawn.venue.label)}`, drawn.venue.minutes, drawn.placeId),
      toward: the(drawn.venue.label),
    };
  if (drawn)
    return {
      pos: nearby(plan, seed, id, drawn.pos),
      activity: drawn.venue.activity,
      label: `At ${drawn.venue.label.replace(/^The /, "the ")}`,
      toward: drawn.venue.label.replace(/^The /, "the "),
      minutes: drawn.venue.minutes,
    };
  return legacySocialStop(plan, seed, id, home);
}
/** Which venue draws this person tonight, if any does. */
function venueFor(
  plan: SettlementPlan,
  seed: string,
  actor: Actor,
  setting: WorldSetting,
  home: Point,
) {
  // This is the stop after work, so only the places that belong to the evening.
  const built = (plan.venues ?? []).filter((v) => v.venue.slot === "evening");
  if (!built.length) return undefined;
  const outlook = outlookOf(seed, actor, setting);
  const rank = standingOf(seed, actor)?.rank;
  const scored = built
    .map((entry) => ({
      ...entry,
      score: venueScore(
        entry.venue,
        rank,
        outlook.tags,
        actor.origin?.livelihood,
      ) / (1 + Math.hypot(entry.pos.x - home.x, entry.pos.y - home.y) / 20),
    }))
    .filter((entry) => entry.score > 0 && Math.hypot(entry.pos.x - home.x, entry.pos.y - home.y) <= 60);
  if (!scored.length) return undefined;
  const total = scored.reduce((n, entry) => n + entry.score, 0);
  let roll = random(seed, "venue", actor.id) * total;
  return scored.find((entry) => (roll -= entry.score) < 0) ?? scored[0];
}
function legacySocialStop(
  plan: SettlementPlan,
  seed: string,
  id: string,
  home: Point,
): Station {
  const spots = plan.gatherings ?? [];
  const ranked = [...spots].sort(
    (a, b) =>
      Math.hypot(a.x - home.x, a.y - home.y) -
      Math.hypot(b.x - home.x, b.y - home.y),
  );
  const pick =
    ranked[
      random(seed, "knot-pick", id) < 0.7
        ? 0
        : Math.floor(random(seed, "knot-far", id) * Math.min(3, ranked.length))
    ];
  return {
    pos: pick ? nearby(plan, seed, id, pick) : home,
    activity: "visit",
    label: "Stopping to talk",
    toward: "a corner where people stop to talk",
    minutes: 40,
  };
}

const the = (label: string) => label.replace(/^The /, "the ");
/** Where one of the day's own doings happens in this settlement, if it has
 * anywhere for it. `shared` puts everyone on the same spot: a festival crowd
 * rather than a scatter. */
export function placeFor(
  plan: SettlementPlan,
  seed: string,
  id: string,
  home: Point,
  work: Point,
  year: number,
  want: PlaceWant,
  subject?: { home?: Point; name: string },
  shared = false,
  actor?: Actor,
): { pos: Point; toward: string } | undefined {
  const venue = (kinds: string[]) =>
    plan.venues?.find((v) => kinds.includes(v.venue.kind));
  const pick = <T,>(list: T[] | undefined, key: string) =>
    list?.length
      ? list[shared ? 0 : Math.floor(random(seed, "occasion", id, key) * list.length)]
      : undefined;
  if (typeof want === "object") {
    if ("worship" in want) {
      const site = localCongregation(plan.places, home, [want.worship]);
      return site && {pos:site.entrance,toward:site.name};
    }
    if ("venue" in want) {
      const v = venue([want.venue]);
      return v && { pos: v.pos, toward: the(v.venue.label) };
    }
    if (!subject) return undefined;
    return subject.home
      ? { pos: subject.home, toward: `${subject.name}'s door` }
      : undefined;
  }
  switch (want) {
    case "home":
      return { pos: home, toward: "their own door" };
    case "graves": {
      const own = actor?.householdId && plan.kinGraves?.[actor.householdId];
      if (own) return { pos: { ...own, y: own.y + 1 }, toward: "the family grave" };
      const grave = plan.objects.find((o) => /-gravestone-|^burial-ground/.test(o.id));
      return grave ? { pos: grave.pos, toward: "the burial ground" }
        : placeFor(plan, seed, id, home, work, year, "sanctuary", subject, shared, actor);
    }
    case "hearth": {
      const fire = hearthFor(plan, home, year);
      return { pos: fire ?? home, toward: fire ? "the fire" : "the hearth" };
    }
    case "well": {
      const w = wellAt(plan, home);
      return w && { pos: w, toward: "the well" };
    }
    case "sanctuary": {
      const sites = plan.places.filter(p => p.claim.startsWith("religious-"));
      if (actor && !shared && sites.length > 1) {
        const worship = beliefsForActor(plan.site.pack?.setting, actor).worship;
        const own = localCongregation(sites, home, worship);
        return own && {pos:own.entrance, toward:own.name};
      }
      const built = sites[0];
      if (built) return { pos: built.entrance, toward: built.name };
      const v = venue(["shrine", "temple-yard"]);
      return v && { pos: v.pos, toward: the(v.venue.label) };
    }
    case "market": {
      const v = venue(["market"]);
      if (v) return { pos: v.pos, toward: the(v.venue.label) };
      const square = plan.plots.find((p) => p.kind === "public");
      return square && {
        pos: { x: square.x + Math.floor(square.w / 2), y: square.y + square.h - 1 },
        toward: year < 1750 ? "the square" : "the market",
      };
    }
    case "gathering": {
      const g = pick(plan.gatherings, "gathering");
      return g && { pos: g, toward: "a corner where people stop to talk" };
    }
    case "wild": {
      const w = pick(plan.outdoors?.wild, "wild");
      return w && { pos: w, toward: "the edge of the settlement" };
    }
    case "ice": {
      const setting = plan.site.pack?.setting;
      const at = setting && (waterscape({ ...setting, season: "winter" }).frost ?? 0) >= 0.5 ? pick(plan.outdoors?.ice, "ice") : undefined;
      return at && { pos: at, toward: "the ice" };
    }
    case "edge": {
      const e = plan.outdoors?.roadOut ?? plan.outdoors?.wild[0];
      return e && { pos: e, toward: "the road out of town" };
    }
    case "work":
      return { pos: work, toward: "work" };
    case "door": {
      const d = farDoor(plan, seed, id, home);
      return d && { pos: d, toward: "a neighbour's door" };
    }
  }
}
/** Work that stops on a day of rest. Grazing does not: the flock still eats.
 * An errand spent under another roof is the office or the shop floor. */
const RESTS = new Set<Station["activity"]>(["work", "tend", "gather", "haul", "haul-catch", "rest"]);
/**
 * One resident's stations for one day: the usual round, with the day's own
 * doings walked once each, and on a day of rest the work taken out and the
 * gathering put in its place.
 */
export function dayStations(
  plan: SettlementPlan,
  seed: string,
  id: string,
  site: { home: Point; work: Point },
  year: number,
  base: Station[],
  items: (AgendaItem & { subjectAt?: { home?: Point; name: string } })[],
  festival: Festival | undefined,
  carry: ReturnType<typeof carryKit>,
  actor?: Actor,
) {
  const once: Station[] = [];
  let stations = base;
  const where = (want: PlaceWant, subject?: { home?: Point; name: string }, shared = false) =>
    placeFor(plan, seed, id, site.home, site.work, year, want, subject, shared, actor);
  if (festival) {
    const at = where(festival.place, undefined, true);
    if (at) {
      once.push({
        pos: nearby(plan, seed, `${id}-fest`, at.pos),
        activity: "visit",
        label: `Keeping ${festival.label}`,
        toward: at.toward,
        minutes: festival.minutes,
        part: "midday",
      });
    }
  }
  if (festival?.rest && once.length || items.some((i) => i.rest)) {
    const night = base[base.length - 1];
    const kept = base.slice(0, -1).filter((s) => !RESTS.has(s.activity) || s.activity === "graze");
    const step: Station = {
      pos: nearby(plan, seed, `${id}-step`, site.home),
      activity: "visit",
      label: "On the doorstep",
      toward: "their own door",
      minutes: 20,
    };
    while (kept.length < 2) kept.push(step);
    stations = [...kept, night];
  }
  for (const item of items) {
    const at = where(item.place, item.subjectAt);
    if (!at) continue;
    once.push({
      pos: item.place === "ice" ? at.pos : nearby(plan, seed, `${id}-${item.id}`, at.pos),
      activity: item.activity,
      label: asDoing(item.text, id === "player"),
      toward: at.toward,
      minutes: item.minutes,
      part: item.part,
      ...(item.carry ? { carry: carry[item.carry] } : {}),
    });
  }
  return { stations, once };
}

/** Where someone goes first thing out of the house: the yard's privy, which
 * hides them while they are in it, or in a town without one the slops tipped
 * into the gutter. Where there are neither (water closets, or the fields
 * outside a village) there is no stop. */
export function relief(plan: SettlementPlan, seed: string, id: string, world: WorldModel): Station | undefined {
  const home = plan.work.get(id)?.home;
  if (!home) return undefined;
  const privy = world.initialObjects
    .filter((o) => o.pos.space === "outside" && !o.broken && propDefs[o.prop ?? ""]?.where === "privy" &&
      Math.hypot(o.pos.x - home.x, o.pos.y - home.y) <= 12)
    .sort((a, b) => Math.hypot(a.pos.x - home.x, a.pos.y - home.y) - Math.hypot(b.pos.x - home.x, b.pos.y - home.y))[0];
  if (privy) {
    // Its door, and the pad the plan paints, are on the south side.
    const stand = [{ x: privy.pos.x, y: privy.pos.y + 1 }, { x: privy.pos.x - 1, y: privy.pos.y }, { x: privy.pos.x + 1, y: privy.pos.y }]
      .find((p) => !world.blocked(p.x, p.y, "outside"));
    if (stand) return { pos: stand, activity: "rest", label: "At the privy", toward: "the privy", minutes: 5,
      target: { id: privy.id, x: privy.pos.x, y: privy.pos.y, family: propDefs[privy.prop!].family } };
  }
  const setting = world.pack.setting;
  const town = setting?.settlement === "city" || setting?.settlement === "port";
  if (!town) return undefined;
  // Night soil was collected and sold to farmers in China and Japan into the
  // 1950s; in Europe the slops went in the gutter until mains drainage.
  const nightSoil = setting.culture === "east-asian";
  // One of a household empties the pots, not each of them.
  if (world.pack.year >= (nightSoil ? 1955 : 1880) || random(seed, id, "slops") > 0.3) return undefined;
  return { pos: nearby(plan, seed, `${id}-slops`, home), activity: "haul", minutes: 3,
    label: nightSoil ? "Setting out the night-soil pail" : "Emptying the slops into the gutter",
    toward: nightSoil ? "the collector's cart" : "the gutter", carry: carryKit(world.pack).vessel };
}

/** From about 1900 a city dog is walked in the evening: to the nearest square,
 * or to the end of the street and back. It follows on its own. */
export function dogWalk(plan: SettlementPlan, seed: string, id: string, pack: Pack): Station | undefined {
  const s = pack.setting;
  if ((s?.settlement !== "city" && s?.settlement !== "port") || pack.year < 1900) return undefined;
  const home = plan.work.get(id)?.home;
  if (!home || !plan.fauna?.some((g) => g.speciesId === "dog" && g.owner === id)) return undefined;
  const away = (p: Point) => Math.hypot(p.x - home.x, p.y - home.y);
  const square = (plan.gatherings ?? []).filter((p) => away(p) <= 40).sort((a, b) => away(a) - away(b))[0];
  const street = square ? undefined : [...plan.traffic].map((k) => {
    const [x, y] = k.split(",");
    return { x: +x, y: +y };
  }).filter((p) => away(p) >= 10 && away(p) <= 18);
  const pos = square ?? street?.[Math.floor(random(seed, id, "dog-walk") * street.length)];
  if (!pos) return undefined;
  return { pos: nearby(plan, seed, `${id}-dog`, pos), activity: "visit", label: "Walking the dog",
    toward: square ? "the square" : "the end of the street", minutes: 20, part: "evening" };
}
