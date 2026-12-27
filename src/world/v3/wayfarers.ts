import { BASKET_SIZE, foodPatch, seasonAt } from "../../core/livelihood";
import { borne, carryKit } from "../../content/economy/carrying";
import { characterLivelihood, generateCharacter } from "../../content/characters/generate";
import { resolveCharacterContext, workAt } from "../../content/characters/resolve";
import { proceduralName } from "../../content/geography/character";
import { wayfarersAt, type Wayfarer } from "../../content/wayfarers";
import { DAY_MINUTES, PACE, shopOpen, siestaOf, type Itinerary, type StationActivity } from "../../core/itinerary";
import { random } from "../../core/random";
import { cycleLookFor, cycleLookOf } from "../../core/cycles";
import { modernity } from "../../content/settlements/modernity";
import { route } from "../../core/routing";
import type { Actor, Pack, Point, WorldModel, WorldObject } from "../../core/types";
import type { MapEntrance } from "../travel/entrances";
import { habitatTagsAt } from "./fauna";
import { faunaProfiles } from "../../content/fauna";
import { matchesCharacterScope } from "../../content/characters/resolve";
import { DIRECTIONS, endowmentFor, resourceName, tradeOf, type Resource } from "../../content/economy/endowments";
import { stallSeller } from "../../content/economy/market";
import { marketDay } from "../../core/agenda";
import { streetTradesAt, type StreetTrade } from "../../content/street-trades";

/** A border crossing as a passer-by sees it: where it is, and what lies past it. */
export type Way = MapEntrance & { point: Point };
/** `animals` are the pack train's own walks, one per beast, behind the party. */
export type Passing = { actor: Actor; itinerary: Itinerary; animals?: Itinerary[] };
type Segment = Itinerary["segments"][number];

export const isWayfarer = (id: string) => id.startsWith("wayfarer-");
export const isStallholder = (id: string) => id.startsWith("wayfarer-stall-");

/** Parties a day, by how many people live round here. */
const DAILY = { settled: 3, sparse: 2, none: 1 } as const;
/** And by what lies over the border: a town draws traffic past an empty map. */
const DRAW: Record<string, number> = { city: 2, town: 1.2, village: 0.6 };
/** Kinds of country each sort of work in the wild goes looking for. */
const COVER: [RegExp, string[]][] = [
  [/wood|timber|charcoal|bee|honey|hunt|trap/, ["woodland", "scrub"]],
  [/fowl|shell|reed|peat/, ["wetland", "shore"]],
  [/root|forag|gather|herb/, ["scrub", "open-grass", "woodland"]],
];

/** The day's passers-by: people who come in over one border and go out over
 * another, and people from a neighbouring place out working the country here.
 * Same seed, same day, same people. */
export function wayfarerDay(
  world: WorldModel,
  seed: string,
  pack: Pack,
  ways: Way[],
  day: number,
  locals?: Passing[],
): Passing[] {
  const setting = pack.setting;
  if (!setting?.environment) return [];
  const stalls = locals ?? [...stallholders(world, seed, setting, day), ...yardHands(world,seed,setting,day), ...streetTraders(world, seed, setting, day)];
  if (!ways.length) return stalls;
  const roll = (...k: (string | number)[]) => random(seed, "wayfarers", day, ...k);
  const population = setting.environment.population ?? "none";
  const deep = setting.year < -10000 ? 0.6 : 1;
  const expected =
    (DAILY[population] + ways.reduce((n, w) => n + (DRAW[w.settlement ?? ""] ?? 0), 0)) *
    deep *
    Math.min(1.5, ways.length / 3);
  const count = Math.floor(expected + roll("count"));
  const kinds = wayfarersAt(setting);
  const context = setting.characterRevision ? resolveCharacterContext(setting) : undefined;
  const kit = carryKit(pack);
  const out: Passing[] = [];
  for (let n = 0; n < count; n++) {
    const id = `wayfarer-${day}-${n}`;
    const r = (...k: (string | number)[]) => roll(n, ...k);
    // A town's own people work its woods; a stranger out cutting wood comes
    // from somewhere with none of its own.
    const wild = !world.settlements.length && r("wild") < 0.45;
    const party = wild
      ? wildParty(world, seed, setting, context, ways, id, day, r, kit)
      : roadParty(world, seed, setting, kinds, ways, id, day, r, kit);
    if (party) out.push(...party);
  }
  const caravan = kinds.filter(trades);
  if (caravan.length && roll("caravan") < 0.7)
    out.push(...(roadParty(world, seed, setting, caravan, ways, `wayfarer-${day}-c`, day, (...k) => roll("c", ...k), kit) ?? []));
  if (context)
    for (let d = day - 4; d <= day; d++)
      for (let n = 0; n < 2; n++)
        out.push(...(trip(world, seed, setting, context, ways, d, n, day, kit) ?? []));
  out.push(...callers(world, seed, setting, ways, day));
  return [...stalls, ...out];
}

/** A seller at each market stall most days, selling what the stall is set
 * up for: walks up at seven or so, sells till late afternoon, packs up and
 * goes. Where the market keeps a day, nearly every stall is taken on it and
 * few between. The town's own people are mostly past the routine budget, so the
 * market keeps its own. */
function stallholders(world: WorldModel, seed: string, setting: NonNullable<Pack["setting"]>, day: number): Passing[] {
  const ground = { ...setting, ecology: setting.environment?.ecology };
  const market = marketDay(setting, day * DAY_MINUTES * 60);
  const taken = market === undefined ? 0.85 : market ? 0.97 : 0.25;
  return (world.initialObjects ?? [])
    .filter((o) => o.prop === "marketCounter" && o.sells)
    .slice(0, 24)
    .flatMap((o, k) => {
      const r = (...key: (string | number)[]) => random(seed, "stalls", day, o.id, ...key);
      const who = stallSeller(o.sells!, ground);
      const stand = o.sellerStand ?? [{x:o.pos.x-2,y:o.pos.y},{x:o.pos.x-2,y:o.pos.y+1},{x:o.pos.x,y:o.pos.y+1}]
        .find(p=>!world.blocked(p.x,p.y,"outside"));
      if (!who || !stand || world.blocked(stand.x,stand.y,"outside") || r("open") > taken) return [];
      const from = [[0, 9], [9, 2], [-9, 2], [0, 12]].map(([dx, dy]) => ({ x: stand.x + dx, y: stand.y + dy }))
        .find((p) => !world.blocked(p.x, p.y, "outside"));
      const there = (from && across(world, from, stand)) ?? [stand];
      // The shops' clock, but a market packs up in the afternoon, or at the siesta.
      const siesta = siestaOf(setting);
      let open = 7 * 60;
      while (!shopOpen((k) => r(k), open / 60, siesta)) open += 15;
      const close = siesta ? siesta[0] : (16 + r("close-at") * 1.5) * 60;
      const start = day * DAY_MINUTES + open;
      const selling = close - open - there.length * PACE * 2;
      const target=(family:string)=>({id:o.id,x:o.pos.x,y:o.pos.y,family});
      const bundle=carryKit(world.pack).bundle;
      const itinerary = journey(
        [
          { path: there, carry:bundle, label: `Bringing ${who.noun} to market`, stop:{activity:"haul",label:"Unpacking the stall",minutes:12,target:target("market-unpack")} },
          { path: [stand], label: `Selling ${who.noun}`, stop: { activity: "work", label: `Selling ${who.noun}`, minutes: Math.max(30, selling-24),target:target("market-open") } },
          { path:[stand], label:"Packing up",stop:{activity:"haul",label:"Packing unsold wares",minutes:12,target:target("market-close")} },
          { path: [...there].reverse(),carry:bundle,label:"Taking the wares home" },
        ],
        start,
        PACE,
      );
      const done = itinerary.segments[itinerary.segments.length - 1].from;
      const sex = who.dress === "smith" ? "male" : r("sex") < 0.5 ? "female" : "male";
      const actor = person(seed, setting, `wayfarer-stall-${day}-${k}`, who.dress, who.seller, sex, 20 + Math.floor(r("age") * 35), there[0], (start + done + 10) * 60);
      if (o.marketDisplay) {
        actor.stockroom=o.id;
        const ware=Object.keys(o.marketReserve??{})[0];
        if (ware) actor.inventory[ware]=(actor.inventory[ware]??0)+2;
      }
      return [{ actor, itinerary }];
    });
}

function yardHands(world:WorldModel,seed:string,setting:NonNullable<Pack["setting"]>,day:number):Passing[] {
  const objects=world.initialObjects ?? [];
  return objects.flatMap(o=>{
    const job=o.workshop;
    if (!job) return [];
    const store=objects.find(box=>box.id===job.store);
    if (!store) return [];
    const inbound=across(world,job.gate,job.door);
    const shelf=[[0,1],[-1,0],[1,0],[0,-1]].map(([dx,dy])=>({x:store.pos.x+dx,y:store.pos.y+dy}))
      .filter(p=>!world.blocked(p.x,p.y,"outside")).sort((a,b)=>Math.hypot(a.x-job.door.x,a.y-job.door.y)-Math.hypot(b.x-job.door.x,b.y-job.door.y))
      .reduce<Point[]|undefined>((path,p)=>path??across(world,job.door,p),undefined);
    const bin=shelf?.at(-1),toBench=bin && across(world,bin,job.stand);
    if (!inbound || !shelf || !bin || !toBench) return [];
    const bundle=carryKit(world.pack).bundle, back=[...toBench].reverse();
    const stop=(path:Point[],label:string,activity:StationActivity,minutes:number,family:string,carry?:string)=>({
      path,label,carry,stop:{activity,minutes,label,target:{x:o.pos.x,y:o.pos.y,id:o.id,family}},
    });
    const start=day*DAY_MINUTES+390+Math.floor(random(seed,o.id,"delivery-hour")*45);
    const legs=[stop(inbound,"Delivering materials to the store","haul",20,"yard-deliver",bundle)];
    legs.push(stop([job.door],"Lifting the delivery bundle","haul",2,"yard-unload",bundle));
    legs.push(stop(shelf,"Putting the delivery into storage","haul",12,"yard-receive",bundle));
    for(let shift=0;shift<2;shift++) legs.push(
      stop([bin],"Collecting materials","haul",8,"yard-draw"),
      stop(toBench,"Working at the "+o.name.toLowerCase(),"work",155,o.sprite,bundle),
      stop([job.stand],"Bundling finished goods","haul",10,"yard-lift"),
      stop(back,"Storing the finished goods","haul",shift ? 12 : 50,"yard-store",bundle));
    const itinerary=journey([...legs,{path:[...shelf].reverse().concat([...inbound].reverse().slice(1)),label:"Leaving the yard"}],start,PACE);
    const actor=person(seed,setting,`wayfarer-yard-${day}-${o.id}`,job.trade,job.output==="paper-quire" ? "Papermaker" : undefined,
      random(seed,o.id,"yard-hand-sex")<.5?"female":"male",32,job.gate,(start+itinerary.segments.at(-1)!.from+5)*60);
    actor.wayfarer!.workshop=o.id;
    actor.inventory[job.input]=8;
    return [{actor,itinerary}];
  });
}

const GOODS = /(?<!small )goods/;
const trades = (k: Wayfarer) => k.halt === "trade" || (!!k.going && (GOODS.test(k.going) || /caravan/.test(k.going)));
/** What a merchant on this road carries: what the country behind them has
 * plenty of and the country ahead has none of. */
const CARGO: Resource[] = ["salt", "ore", "oil", "timber", "fish", "herds", "grain"];
function cargoOf(setting: NonNullable<Pack["setting"]>, from: Way, to: Way) {
  if (!from.neighbor || !to.neighbor) return;
  const a = endowmentFor({ ...from.neighbor, year: setting.year }), b = endowmentFor({ ...to.neighbor, year: setting.year });
  const g = { ...from.neighbor, year: setting.year };
  // Failing that, what the country behind is known for, where the country
  // ahead has less of it or is a town, which buys from all round.
  const market = to.settlement === "town" || to.settlement === "city";
  const r = CARGO.find((r) => a[r] === 2 && !b[r] && (r !== "ore" || setting.year >= -1200)) ??
    tradeOf(g).known.find((r) => CARGO.includes(r) && (market || b[r] < 2));
  if (!r) return;
  return r === "fish" ? "salt fish" : r === "herds" ? "wool and hides" : r === "ore" && resourceName(r, g) === "ore" ? "iron" : resourceName(r, g);
}

/** What each kind of work in the wild goes out for, and comes back with. */
const TRIPS: [RegExp, { doing: string; with: string; carry: string; eco: string[] }][] = [
  [/snar|falcon|fowl|bird|rabbit|hare/, { doing: "hunting", with: "game and skins", carry: "hide", eco: ["grassland", "savanna", "dry-scrub", "wetland"] }],
  [/hunt|trap|stalk/, { doing: "hunting", with: "hides and meat", carry: "hide", eco: ["temperate-woodland", "boreal-woodland", "tropical-woodland", "grassland", "savanna"] }],
  [/charcoal/, { doing: "burning charcoal", with: "charcoal", carry: "wood", eco: ["temperate-woodland", "boreal-woodland", "tropical-woodland"] }],
  [/wood|timber/, { doing: "cutting timber", with: "timber", carry: "wood", eco: ["temperate-woodland", "boreal-woodland", "tropical-woodland"] }],
];
const DAYS = ["", "", "two", "three", "four"];

/** Someone off for days to country past the border: seen leaving on the day
 * they set out, and coming back loaded a few days later. Rolled from the day
 * they left, so both walks are the same people. */
function trip(
  world: WorldModel,
  seed: string,
  setting: NonNullable<Pack["setting"]>,
  context: ReturnType<typeof resolveCharacterContext>,
  ways: Way[],
  left: number,
  n: number,
  today: number,
  kit: ReturnType<typeof carryKit>,
): Passing[] | undefined {
  const r = (...k: (string | number)[]) => random(seed, "trips", left, n, ...k);
  const away = 2 + Math.floor(r("days") * 3);
  if ((today !== left && today !== left + away) || r("go") > (world.settlements.length ? 0.6 : 0.4)) return;
  const sex = r("sex") < 0.85 ? "male" : "female";
  const open = workAt(context, "wild", sex).filter((l) => TRIPS.some(([re]) => re.test(l.id)));
  if (!open.length) return;
  const work = pick(open, (l) => l.weight ?? 1, r("work"));
  const livelihood = characterLivelihood(setting, seed, `wayfarer-trip-${left}-${n}-0`, work.id, context, sex);
  const what = TRIPS.find(([re]) => re.test(`${work.id} ${livelihood.label}`.toLowerCase()))![1];
  const town = world.settlements[0];
  const home = town ? undefined : pick(ways, () => 1, r("from"));
  const choices = ways.filter((w) => w !== home);
  if (!choices.length) return;
  const to = pick(choices, (w) => (w.neighbor && what.eco.includes(w.neighbor.ecology) ? 3 : 1) * (w.settlement === "city" || w.settlement === "town" ? 0.3 : 1), r("to"));
  const path = home ? road(world, home, to) ?? joined(home, to) : to.path;
  if (path.length < 8) return;
  const homeName = home ? (home.settlement && home.settlement !== "none" ? home.name : undefined) : town && !/ km /.test(town.name) ? town.name : undefined;
  const where = DIRECTIONS[to.bearing] ?? to.bearing.toLowerCase();
  const back = today !== left;
  const label = back
    ? `${homeName ? `Coming home to ${homeName}` : "Coming home"} after ${DAYS[away]} days ${what.doing}, with ${what.with}`
    : `Off ${what.doing} to the ${where}${homeName ? ` from ${homeName}` : ""}, for ${DAYS[away]} days`;
  const walk = back ? [...path].reverse() : path;
  const leave = ((back ? 13 : 5.5) + r(back ? "home" : "out") * 3) * 60;
  const party = r("party") < 0.6 ? 1 : 2;
  return Array.from({ length: party }, (_, i) => {
    const start = today * DAY_MINUTES + leave + 2 * i * PACE;
    const itinerary = journey([{ path: walk, label, carry: back ? what.carry : kit.bundle }], start, PACE);
    const done = itinerary.segments[itinerary.segments.length - 1].from;
    const actor = person(seed, setting, `wayfarer-trip-${left}-${n}-${i}`, livelihood.id, livelihood.label, sex, 20 + Math.floor(r(i, "age") * 30), walk[0], (start + done + 10) * 60);
    return { actor, itinerary };
  });
}

/** One resident's food run, on the two sides of the same entrance. All times are game minutes. */
export function gatheringJourney(home: WorldModel, away: WorldModel, exit: Way, entry: Way, worker: Actor,
  store: WorldObject, patches: WorldObject[], clock: number) {
  const season = seasonAt(away.pack.setting?.season ?? "spring", clock);
  const dryPath = (world: WorldModel, from: Point, target: Point) => {
    for (const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0],[0,0]]) {
      const to = { x:target.x+dx, y:target.y+dy };
      if (world.blocked(to.x,to.y,"outside")) continue;
      const path = across(world,from,to);
      if (path) return path;
    }
  };
  const ware = patches.filter(o => !o.owner && foodPatch(o,season) && !o.depleted && (o.inventory[o.resource!.item] ?? 0) > 0)
    .map(o => ({ o, d:Math.hypot(o.pos.x-entry.point.x,o.pos.y-entry.point.y) }))
    .filter(({d}) => d >= 3 && d <= 50).sort((a,b) => a.d-b.d);
  const from = worker.pos.space === "outside" ? worker.pos : home.place(worker.pos.space)?.entrance ?? worker.home;
  const intoRoad = (p: Point) => exit.path.reduce((best,q,i) =>
    Math.hypot(q.x-p.x,q.y-p.y) < Math.hypot(exit.path[best].x-p.x,exit.path[best].y-p.y) ? i : best, 0);
  const join = intoRoad(from), off = intoRoad(store.pos);
  const start = across(home,from,exit.path[join]), end = dryPath(home,exit.path[off],store.pos);
  if (!start || !end) return;
  const there = [...start,...exit.path.slice(join+1)], back = [...exit.path.slice(off+1).reverse(), ...end];
  const basket = carryKit(home.pack).basket;
  for (const {o} of ware.slice(0,5)) {
    const walk = dryPath(away,entry.point,o.pos);
    if (!walk) continue;
    const leave = clock/60, cross = leave+(there.length-1)*PACE;
    const pick = cross+(walk.length-1)*PACE, turn = pick+BASKET_SIZE*4;
    const again = turn+(walk.length-1)*PACE;
    const gather = journey([
      {path:walk,label:`Walking to the ${o.name.toLowerCase()}`,carry:basket, stop:{activity:"gather",label:`Gathering at the ${o.name.toLowerCase()}`,minutes:turn-pick,target:{id:o.id,...o.pos,family:"wild-food"}}},
      {path:[...walk].reverse(),label:"Taking the basket back to the settlement",carry:basket}
    ],cross,PACE);
    const town = journey([
      {path:there,label:`Going gathering beyond the ${DIRECTIONS[exit.bearing] ?? exit.bearing} road`,carry:basket,
        stop:{activity:"rest",label:"Gathering beyond the settlement",minutes:again-cross}},
      {path:back,label:"Bringing the basket home",carry:basket, stop:{activity:"haul",label:"Unloading the basket",minutes:4}}
    ],leave,PACE);
    return { town, gather, cross, pick, again, unload:again+(back.length-1)*PACE, patch:o.id, store:store.id, basket };
  }
}

/** How many of the rarer trades a place draws: a city has the custom for them. */
const STREET_DRAW: Partial<Record<string, number>> = { city: 1.6, port: 1.6, village: 0.4 };
const LIT_BY_HAND = /^study-propb-(torch-post|lantern-post|gas-lamp|city-lamp)-\d$/;
const LAMPS_A_ROUND = 22;

/** The street trades out today: each on a round of doors, corners or lamps,
 * from the hour they start till they have done or the light goes. */
function streetTraders(world: WorldModel, seed: string, setting: NonNullable<Pack["setting"]>, day: number): Passing[] {
  const draw = STREET_DRAW[setting.settlement] ?? 0;
  if (!draw || !world.settlements.length) return [];
  const season = seasonAt(setting.season ?? "spring", day * DAY_MINUTES * 60 + 43200);
  const doors = streetDoors(world);
  const out: Passing[] = [];
  for (const trade of streetTradesAt(setting)) {
    const r = (...k: (string | number)[]) => random(seed, "street", day, trade.id, ...k);
    if (trade.seasons && !trade.seasons.includes(season)) continue;
    if (trade.round === "lamps") {
      lampRounds(world).forEach((round, k) => out.push(lighter(seed, setting, trade, day, round, k)));
      continue;
    }
    const count = trade.civic ? (draw > 1 ? 2 : 1) : r("out") < Math.min(0.9, trade.weight * 0.22 * draw) ? 1 : 0;
    for (let k = 0; k < count && doors.length > 1; k++) {
      const q = (...key: (string | number)[]) => r(k, ...key);
      const stops = chain(doors, Math.floor(q("from") * doors.length), trade.stops, trade.round === "corners" ? 9 : 3);
      const hops = stops.slice(1).map((p, i) => across(world, stops[i], p)).filter((h): h is Point[] => !!h);
      if (!hops.length) continue;
      const first = hops[0][0];
      const pass = hops.reduce((n, h) => n + h.length * PACE, 0) + (hops.length + 1) * trade.minutes;
      const span = (trade.hours[1] - trade.hours[0]) * 60;
      // The watch keeps walking its beat till dawn; a seller goes round once.
      const passes = trade.civic ? Math.max(1, Math.floor(span / pass)) : 1;
      const stop = { activity: "work" as const, label: trade.stopping, minutes: trade.minutes };
      const legs: Parameters<typeof journey>[0] = [{ path: [first], label: trade.doing, stop }];
      for (let n = 0; n < passes; n++)
        for (const h of n % 2 ? [...hops].reverse().map((h) => [...h].reverse()) : hops) legs.push({ path: h, label: trade.doing, stop });
      const start = day * DAY_MINUTES + Math.round((trade.hours[0] + q("late") * 0.5) * 60);
      const itinerary = journey(legs, start, PACE);
      const done = itinerary.segments[itinerary.segments.length - 1].from;
      const sex = q("sex") < (trade.women ?? 0) ? "female" : "male";
      const actor = person(seed, setting, `wayfarer-street-${day}-${trade.id}-${k}`, trade.dress, trade.label, sex, 18 + Math.floor(q("age") * 40), first, (start + done + 10) * 60);
      out.push({ actor: kitted(actor, trade), itinerary });
    }
  }
  return out;
}

function kitted(actor: Actor, trade: StreetTrade) {
  actor.wayfarer!.street = trade.id;
  if (trade.kit) {
    actor.heldItem = trade.kit;
    actor.inventory[trade.kit] = 1;
  }
  return actor;
}

/** The lamplighter lights his round at dusk and puts it out at dawn by the
 * same way, so each lamp burns the same hours. */
function lighter(seed: string, setting: NonNullable<Pack["setting"]>, trade: StreetTrade, day: number, round: LampRound, k: number): Passing {
  const legs = (label: string, stopping: string) => round.hops.map((h, i) => ({
    path: i ? h : [h[h.length - 1]], label, stop: { activity: "work" as const, label: stopping, minutes: trade.minutes },
  }));
  const dusk = journey(legs(trade.doing, trade.stopping), day * DAY_MINUTES + LIGHT_UP * 60, PACE * LIGHTER_PACE);
  const id = `wayfarer-street-${day}-${trade.id}-${k}`;
  const age = 18 + Math.floor(random(seed, id, "age") * 40);
  const actor = person(seed, setting, id, trade.dress, trade.label, "male", age, round.hops[0][0], 0);
  // One walk from dusk to the dawn round's end, resting between at home off the map.
  const dawn = journey(legs("Putting out the lamps", "Putting out a lamp"), 0, PACE * LIGHTER_PACE);
  const offset = (24 - LIGHT_UP + PUT_OUT) * 60;
  const tail = dusk.segments.pop()!;
  const gone = { ...tail, to: offset, label: "Home till dawn" };
  const segments = [...dusk.segments, gone, ...dawn.segments.map((s) => ({ ...s, from: s.from + offset, to: s.to === Number.MAX_SAFE_INTEGER ? s.to : s.to + offset }))];
  const end = segments[segments.length - 1].from;
  actor.wayfarer!.until = (dusk.start + end + 10) * 60;
  return { actor: kitted(actor, trade), itinerary: { ...dusk, segments } };
}

/** Hours `lampOn` lights and douses a hand-lit lamp at, before its round order. */
const LIGHT_UP = 17.5, PUT_OUT = 5.4, ROUND_HOURS = 0.6;
/** A lighter goes at a trot between lamps. */
const LIGHTER_PACE = 0.7;
type LampRound = { hops: Point[][]; lamps: string[] };
const lampMemo = new WeakMap<WorldModel, { rounds: LampRound[]; order: Map<string, number> }>();
function lampWork(world: WorldModel) {
  let memo = lampMemo.get(world);
  if (memo) return memo;
  const lamps = (world.initialObjects ?? [])
    .filter((o) => LIT_BY_HAND.test(o.sprite) && o.pos.space === "outside")
    .map((o) => ({ id: o.id, at: [{ x: o.pos.x, y: o.pos.y + 1 }, { x: o.pos.x + 1, y: o.pos.y }, { x: o.pos.x - 1, y: o.pos.y }].find((p) => !world.blocked(p.x, p.y, "outside")) }))
    .filter((l): l is { id: string; at: Point } => !!l.at);
  const rounds: LampRound[] = [];
  const order = new Map<string, number>();
  const left = new Set(lamps.map((_, i) => i));
  while (left.size && rounds.length < 8) {
    // Each round starts from the westernmost lamp nobody has yet.
    let here = [...left].reduce((a, b) => (lamps[b].at.x < lamps[a].at.x ? b : a));
    left.delete(here);
    const round: LampRound = { hops: [[lamps[here].at]], lamps: [lamps[here].id] };
    let clock = 0;
    order.set(lamps[here].id, 0);
    while (round.lamps.length < LAMPS_A_ROUND) {
      // Past forty cells the next lamp belongs to someone else's round.
      const near = [...left].filter((i) => dist(lamps[i].at, lamps[here].at) <= 40);
      if (!near.length) break;
      const next = near.reduce((a, b) => (dist(lamps[b].at, lamps[here].at) < dist(lamps[a].at, lamps[here].at) ? b : a));
      left.delete(next);
      const hop = across(world, lamps[here].at, lamps[next].at);
      if (!hop) continue;
      clock += (hop.length - 1) * PACE * LIGHTER_PACE + 1;
      round.hops.push(hop);
      round.lamps.push(lamps[next].id);
      order.set(lamps[next].id, clock / 60 / ROUND_HOURS);
      here = next;
    }
    if (round.lamps.length > 1) rounds.push(round);
  }
  lampMemo.set(world, (memo = { rounds, order }));
  return memo;
}
const lampRounds = (world: WorldModel) => lampWork(world).rounds;
const dist = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Where a lamp falls in its lighter's round, in `lampOn`'s units, for the
 * lamps a lamplighter of this place and year goes round. */
export function lampRound(world: WorldModel, setting: Pack["setting"], id: string) {
  if (!setting || !streetTradesAt(setting).some((t) => t.round === "lamps")) return undefined;
  return lampWork(world).order.get(id);
}

const doorMemo = new WeakMap<WorldModel, Point[]>();
/** The step outside each street door. */
function streetDoors(world: WorldModel) {
  let doors = doorMemo.get(world);
  if (!doors) {
    doors = (world.initialObjects ?? [])
      .filter((o) => o.kind === "door" && o.pos.space === "outside")
      .map((o) => [{ x: o.pos.x, y: o.pos.y + 1 }, { x: o.pos.x, y: o.pos.y }].find((p) => !world.blocked(p.x, p.y, "outside")))
      .filter((p): p is Point => !!p);
    doorMemo.set(world, doors);
  }
  return doors;
}

/** Up to `n` stops from `start`, each the nearest not yet called at that is
 * at least `spacing` on from the last and no more than a street or two away. */
function chain(points: Point[], start: number, n: number, spacing: number) {
  const out = [points[start]];
  const used = new Set([start]);
  while (out.length < n) {
    const here = out[out.length - 1];
    let best = -1;
    points.forEach((p, i) => {
      const d = dist(p, here);
      if (!used.has(i) && d >= spacing && d < 30 && (best < 0 || d < dist(points[best], here))) best = i;
    });
    if (best < 0) break;
    used.add(best);
    out.push(points[best]);
  }
  return out;
}

function pick<T>(items: readonly T[], weight: (t: T) => number, u: number) {
  const total = items.reduce((s, t) => s + weight(t), 0);
  let x = u * total;
  for (const t of items) if ((x -= weight(t)) < 0) return t;
  return items[items.length - 1];
}

function across(world: WorldModel, from: Point, to: Point) {
  const result = route(
    from,
    to,
    (p, q) =>
      world.blocked(p.x, p.y, "outside") || (world.canCross && !world.canCross(q, p))
        ? Infinity
        : (world.navigationCost?.(p.x, p.y, "wayfarer") ?? 1),
    { maxNodes: 4000, minCost: 1 },
  );
  return result.status === "found" ? [from, ...result.path] : undefined;
}

/** People from a named place over the border who have business at a door
 * here: kin come to visit, and from the railway age people who come in to
 * work and go home at dusk. They walk in by the road, go in, and leave the
 * way they came. */
function callers(world: WorldModel, seed: string, setting: NonNullable<Pack["setting"]>, ways: Way[], day: number): Passing[] {
  const town = setting.settlement === "city" || setting.settlement === "port";
  if (!world.settlements.length || ways.length < 2) return [];
  const named = ways.filter((w) => w.name && w.settlement && w.settlement !== "none");
  if (!named.length) return [];
  const step = (at: Point) => [at, { x: at.x, y: at.y + 1 }].find((p) => !world.blocked(p.x, p.y, "outside"));
  const doors = (access: "household" | "public") => world.places
    .filter((p) => p.access === access && !p.claim?.startsWith("yard-"))
    .map((p) => step(p.entrance)).filter((p): p is Point => !!p);
  const homes = doors("household"), works = doors("public");
  const commute = setting.year >= 1850 && town && works.length;
  const plans = [
    ...Array.from({ length: town ? 2 : 1 }, (_, k) => ({ k: `kin-${k}`, to: homes, work: false })),
    ...Array.from({ length: commute ? 3 : 0 }, (_, k) => ({ k: `work-${k}`, to: works, work: true })),
  ];
  const out: Passing[] = [];
  for (const { k, to, work } of plans) {
    const r = (...key: (string | number)[]) => random(seed, "callers", day, k, ...key);
    if (!to.length || r("comes") > (work ? 0.8 : 0.5)) continue;
    const from = named[Math.floor(r("from") * named.length)];
    const through = road(world, from, ways.find((w) => w !== from)!) ?? joined(from, ways.find((w) => w !== from)!);
    const door = to[Math.floor(r("door") * to.length)];
    let near = 0;
    through.forEach((p, i) => { if (dist(p, door) < dist(through[near], door)) near = i; });
    if (dist(through[near], door) > 40) continue;
    const last = across(world, through[near], door);
    if (!last) continue;
    const there = [...through.slice(0, near), ...last];
    const back = [...there].reverse();
    const year = setting.year;
    const dress = work ? (year >= 1900 && r("desk") < 0.5 ? "office-worker" : r("desk") < 0.3 ? "clerk" : "factory-hand") : "traveler";
    const label = work ? `Coming in from ${from.name} to work` : `Come from ${from.name} to see family`;
    const stay = work ? 510 + r("late") * 30 : 90 + r("long") * 150;
    const start = day * DAY_MINUTES + Math.round((work ? 6.6 + r("arrive") * 0.8 : 9 + r("arrive") * 4) * 60);
    const itinerary = journey([
      { path: there, label, stop: { activity: "rest", label: work ? "At work" : "Visiting family", minutes: Math.round(stay) } },
      { path: back, label: `Going home to ${from.name}` },
    ], start, PACE);
    const done = itinerary.segments[itinerary.segments.length - 1].from;
    const sex = r("sex") < (work && year < 1900 ? 0.3 : 0.5) ? "female" : "male";
    const actor = person(seed, setting, `wayfarer-${day}-${k}`, dress, undefined, sex, 18 + Math.floor(r("age") * 45), there[0], (start + done + 10) * 60);
    out.push({ actor, itinerary });
  }
  return out;
}

const STEP = 3;
const routes = new WeakMap<WorldModel, Map<string, Point[] | null>>();
/** Border to border, keeping to the roads where there are any, once per pair
 * of borders. Searched on a three-cell lattice, about twenty times cheaper
 * than cell by cell. */
function road(world: WorldModel, a: Way, b: Way) {
  let cache = routes.get(world);
  if (!cache) routes.set(world, (cache = new Map()));
  const key = `${a.id}>${b.id}`;
  if (cache.has(key)) return cache.get(key) ?? undefined;
  const back = cache.get(`${b.id}>${a.id}`);
  if (back !== undefined) return back ? [...back].reverse() : undefined;
  const open = (p: Point, q: Point) =>
    !world.blocked(p.x, p.y, "outside") && (!world.canCross || world.canCross(q, p));
  const along = (from: Point, to: Point) => {
    const cells: Point[] = [];
    let p = from;
    while (p.x !== to.x || p.y !== to.y) {
      const q = p.x !== to.x ? { x: p.x + Math.sign(to.x - p.x), y: p.y } : { x: p.x, y: p.y + Math.sign(to.y - p.y) };
      if (!open(q, p)) return undefined;
      cells.push(q);
      p = q;
    }
    return cells;
  };
  // Nobody walks the map's own edge: it is a line on a map, not a road.
  const edge = Math.max(Math.abs(a.point.x), Math.abs(a.point.y)) - 8;
  const goal = b.point;
  // The lattice point nearest the far crossing: a goal test instead would
  // switch off the search's heuristic.
  const snap = (v: number, o: number) => o + Math.round((v - o) / STEP) * STEP;
  const near = { x: snap(goal.x, a.point.x), y: snap(goal.y, a.point.y) };
  const result = route(
    a.point,
    near,
    (p, q) => {
      const cells = along(q, p);
      return cells
        ? cells.reduce((n, c) => n + (world.navigationCost?.(c.x, c.y, "wayfarer") ?? 1) + (Math.max(Math.abs(c.x), Math.abs(c.y)) > edge ? 3 : 0), 0)
        : Infinity;
    },
    {
      // A route that is there is found in a few hundred; past this it is cliffs
      // or a lake, and the border paths will do.
      maxNodes: 3000,
      minCost: STEP,
      heuristicWeight: 1.4,
    },
  );
  let path: Point[] | undefined;
  if (result.status === "found") {
    path = [a.point];
    for (const p of result.path) path.push(...along(path[path.length - 1], p)!);
    const rest = along(path[path.length - 1], goal);
    path = rest ? [...path, ...rest] : undefined;
  }
  cache.set(key, path ?? null);
  return path;
}

/** Two border paths, which both start at the spawn, joined where they part. */
function joined(a: Way, b: Way) {
  let shared = 0;
  while (
    shared < a.path.length - 1 &&
    shared < b.path.length - 1 &&
    a.path[shared + 1].x === b.path[shared + 1].x &&
    a.path[shared + 1].y === b.path[shared + 1].y
  )
    shared++;
  return [...a.path.slice(shared).reverse(), ...b.path.slice(shared + 1)];
}

/** One member of a party: a walk, maybe a stop, and gone. `lag` puts them
 * that many tiles behind whoever leads. */
function journey(
  legs: { path: Point[]; label: string; carry?: string; stop?: { activity: StationActivity; label: string; minutes: number; target?: Segment["target"] } }[],
  start: number,
  pace: number,
): Itinerary {
  const segments: Segment[] = [];
  let at = 0;
  let last: Point = legs[0].path[0];
  for (const leg of legs) {
    const [from, ...path] = leg.path;
    if (path.length) {
      segments.push({ from: at, to: at + path.length * pace, pos: from, path, activity: "visit", label: leg.label, carry: leg.carry });
      at += path.length * pace;
    }
    last = leg.path[leg.path.length - 1];
    if (leg.stop) {
      segments.push({ from: at, to: at + leg.stop.minutes, pos: last, activity: leg.stop.activity, label: leg.stop.label, carry: leg.carry, target: leg.stop.target });
      at += leg.stop.minutes;
    }
  }
  // Past the border they are nobody's business: resting, and so not drawn.
  segments.push({ from: at, to: Number.MAX_SAFE_INTEGER, pos: last, activity: "rest", label: "Gone on" });
  return { segments, start, period: Number.MAX_SAFE_INTEGER };
}

export function person(
  seed: string,
  setting: NonNullable<Pack["setting"]>,
  id: string,
  dress: string,
  /** What they are called here; unset, the name their work generates with. */
  label: string | undefined,
  sex: "male" | "female",
  age: number,
  at: Point,
  until: number,
): Actor {
  const pos = { ...at, space: "outside" as const };
  const character = setting.characterRevision ? generateCharacter(setting, seed, id, age, dress, undefined, undefined, sex) : undefined;
  const actor: Actor = {
    id,
    name: character?.name ?? proceduralName(setting, seed, id),
    role: label ?? dress,
    age,
    kind: "human",
    pos: { ...pos },
    home: { ...pos },
    work: { ...pos },
    sprite: `human-${Math.floor(random(seed, id, "sprite") * 3)}-${Math.floor(random(seed, id, "shade") * 6)}`,
    inventory: { water: 1 },
    activity: label ?? dress,
    fatigue: 0,
    hunger: 5,
    trust: 1,
    memories: [],
    direction: 2,
    wayfarer: { until },
  };
  if (character) {
    Object.assign(actor, character);
    const origin = (actor as { origin?: { roleLabel?: string } }).origin;
    if (label) actor.role = label;
    if (origin && label) origin.roleLabel = label;
  }
  return actor;
}

function members(r: (...k: (string | number)[]) => number, w: Pick<Wayfarer, "party" | "women" | "youth">) {
  const u = r("party");
  const count = u < w.party[0] ? 1 : u < w.party[0] + w.party[1] ? 2 : 3;
  return Array.from({ length: count }, (_, i) => {
    const young = i > 0 && r(i, "young") < (w.youth ?? 0);
    return {
      sex: (r(i, "sex") < w.women ? "female" : "male") as "male" | "female",
      age: young ? 8 + Math.floor(r(i, "age") * 9) : 18 + Math.floor(r(i, "age") ** 1.4 * 45),
    };
  });
}

function roadParty(
  world: WorldModel,
  seed: string,
  setting: NonNullable<Pack["setting"]>,
  kinds: readonly Wayfarer[],
  ways: Way[],
  id: string,
  day: number,
  r: (...k: (string | number)[]) => number,
  kit: ReturnType<typeof carryKit>,
): Passing[] | undefined {
  if (ways.length < 2 || !kinds.length) return;
  const kind = pick(kinds, (w) => w.weight, r("kind"));
  // Travellers make for places: a border with a town past it draws more of them.
  const toward = (w: Way) => (w.settlement && w.settlement !== "none" ? 3 : 1);
  const from = pick(ways, toward, r("from"));
  const to = pick(ways.filter((w) => w !== from), toward, r("to"));
  const path = road(world, from, to) ?? joined(from, to);
  if (path.length < 8) return;
  const named = to.name && to.settlement && to.settlement !== "none";
  const cargo = trades(kind) ? cargoOf(setting, from, to) : undefined;
  const origin = from.name && from.settlement && from.settlement !== "none" ? ` from ${from.name}` : "";
  const label = named && kind.going
    ? GOODS.test(kind.going)
      ? kind.going.replace("{to}", to.name!).replace(GOODS, cargo ? `${cargo}${origin}` : "goods")
      : `${kind.going.replace("{to}", to.name!)}${cargo && !/small goods/.test(kind.going) ? `, carrying ${cargo}` : ""}`
    : kind.doing;
  // A seller stops where there are buyers: the place on this map, if the road
  // passes near it.
  let stopAt = Math.floor(path.length * (0.35 + r("halt") * 0.3));
  let stopLabel = kind.halt === "trade" ? "Showing their goods" : kind.halt === "talk" ? "Stopping to talk" : "Resting by the road";
  const town = world.settlements[0];
  if (kind.halt === "trade" && town) {
    let best = Infinity;
    path.forEach((p, i) => {
      const d = Math.hypot(p.x - town.x, p.y - town.y);
      if (d < best) [best, stopAt] = [d, i];
    });
    // A camp or hamlet is named after the map, which is no name to say.
    const named = town.name !== setting.playableMap?.name && !/ km /.test(town.name);
    if (best < town.size + 12) stopLabel = named ? `Selling at ${town.name}` : "Selling to the people here";
  }
  const stop = kind.halt && {
    activity: (kind.halt === "rest" ? "warm" : "visit") as StationActivity,
    label: stopLabel,
    minutes: (kind.halt === "trade" ? 40 : 15) + r("minutes") * 40,
  };
  const carry = kind.carry && borne(kit, kind.carry, r("carry"));
  const pace = PACE / (kind.speed ?? 1);
  const arrive = (6 + r("arrive") * 10) * 60;
  /** `lag` tiles behind whoever leads, and halting that much short of them. */
  const party = members(r, kind);
  const beast = kind.animal;
  const known =
    beast &&
    faunaProfiles.find((p) => p.id === beast.species)?.presence.some((scope) => matchesCharacterScope(scope, setting, "*"));
  const count = known ? beast.count[0] + Math.floor(r("animals") * (beast.count[1] - beast.count[0] + 1)) : 0;
  // A beast's length in tiles, nose to tail, so the string does not stand in a heap.
  const gap = beast && ["camel", "horse", "cattle"].includes(beast.species) ? 3 : 2;
  const tail = 2 * party.length + count * gap;
  // Halt far enough along that the whole train stands on the road behind the leader.
  stopAt = Math.min(path.length - 1, Math.max(stopAt, tail + 1));
  const walk = (lag: number) => {
    const halt = Math.max(1, stopAt - lag);
    const start = day * DAY_MINUTES + arrive + lag * pace;
    const itinerary = journey(
      stop
        ? [
            { path: path.slice(0, halt + 1), label, carry },
            { path: [path[halt]], label, carry, stop },
            { path: path.slice(halt), label, carry },
          ]
        : [{ path, label, carry }],
      start,
      pace,
    );
    return { itinerary, done: start + itinerary.segments[itinerary.segments.length - 1].from };
  };
  const animals = Array.from({ length: count }, (_, k) => walk(2 * party.length + k * gap).itinerary);
  return party.map((m, i) => {
    const { itinerary, done } = walk(2 * i);
    const actor = person(seed, setting, `${id}-${i}`, kind.dress, kind.label, m.sex, m.age, path[0], (done + 10) * 60);
    if (kind.ride === "rickshaw") actor.cycle = cycleLookOf("rickshaw", setting.year, modernity(setting).id, `${seed}:${id}-${i}`);
    else if (kind.ride) actor.cycle = cycleLookFor(setting.year, modernity(setting).id, `${seed}:${id}-${i}`, modernity(setting).motor, kind.ride);
    if (i || !animals.length) return { actor, itinerary };
    actor.wayfarer!.train = { species: beast!.species, count: animals.length };
    return { actor, itinerary, animals };
  });
}

function wildParty(
  world: WorldModel,
  seed: string,
  setting: NonNullable<Pack["setting"]>,
  context: ReturnType<typeof resolveCharacterContext> | undefined,
  ways: Way[],
  id: string,
  day: number,
  r: (...k: (string | number)[]) => number,
  kit: ReturnType<typeof carryKit>,
): Passing[] | undefined {
  if (!context) return;
  const sex = r("sex") < 0.5 ? "female" : "male";
  const open = workAt(context, "wild", sex);
  if (!open.length) return;
  const work = pick(open, (l) => l.weight ?? 1, r("work"));
  const livelihood = characterLivelihood(setting, seed, `${id}-0`, work.id, context, sex);
  const home = pick(ways, () => 1, r("from"));
  // In from the border a way, then off the path into the kind of country the
  // work wants.
  const inward = [...home.path].reverse();
  if (inward.length < 30) return;
  const turn = inward[Math.min(inward.length - 1, 20 + Math.floor(r("depth") * 60))];
  const wants = COVER.find(([re]) => re.test(work.id))?.[1] ?? ["woodland", "scrub", "open-grass"];
  let site: Point | undefined;
  for (let i = 0; i < 24 && !site; i++) {
    const a = r("site", i, "a") * Math.PI * 2,
      d = 8 + r("site", i, "d") * 18;
    const p = { x: Math.round(turn.x + Math.cos(a) * d), y: Math.round(turn.y + Math.sin(a) * d) };
    if (world.blocked(p.x, p.y, "outside")) continue;
    const tags = habitatTagsAt(world, p.x, p.y);
    if (tags.has("field") || tags.has("settlement")) continue;
    if (i < 16 && !wants.some((t) => tags.has(t as never))) continue;
    site = p;
  }
  if (!site) return;
  const there = across(world, turn, site);
  if (!there) return;
  const back = [...there].reverse();
  const to = inward.slice(0, inward.indexOf(turn) + 1);
  const named = home.name && home.settlement && home.settlement !== "none";
  const working = livelihood.activity ?? work.activity;
  const carry = /wood|timber|charcoal/.test(work.id) ? "wood" : kit.basket;
  const hours = 2.5 + r("hours") * 2.5;
  const arrive = (6.5 + r("arrive") * 3) * 60;
  const kind = { party: [0.55, 0.35, 0.1] as const, women: livelihood.sex === "male" ? livelihood.sexShare ?? 0 : livelihood.sex === "female" ? 1 - (livelihood.sexShare ?? 0) : 0.4, youth: 0.3 };
  return members(r, kind).map((m, i) => {
    const start = day * DAY_MINUTES + arrive + 2 * i * PACE;
    // Each works a few paces from the others.
    const spot = { x: site!.x + (i % 2 ? 2 : -2) * Math.sign(i), y: site!.y + (i === 2 ? 2 : 0) };
    const stand = world.blocked(spot.x, spot.y, "outside") ? site! : spot;
    const itinerary = journey(
      [
        { path: to, label: `Walking out ${named ? `from ${home.name} ` : ""}to work` },
        { path: [...there.slice(0, -1), stand], label: "Walking out to work", stop: { activity: "gather", label: working, minutes: hours * 60 } },
        { path: [stand, ...back.slice(1)], label: named ? `Walking home to ${home.name}` : "Walking home", carry },
        { path: [...to].reverse(), label: named ? `Walking home to ${home.name}` : "Walking home", carry },
      ],
      start,
      PACE,
    );
    const done = itinerary.segments[itinerary.segments.length - 1].from;
    const actor = person(seed, setting, `${id}-${i}`, livelihood.id, livelihood.label, m.sex, m.age, to[0], (start + done + 10) * 60);
    return { actor, itinerary };
  });
}
