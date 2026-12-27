import type { Actor, Pack, Point } from "../../core/types";
import {
  institutionFor,
  processingInstitution,
  type Institution,
} from "../../content/characters/workplace";
import { townWorkContext } from "../../content/characters/resolve";
import { generateCharacter } from "../../content/characters/generate";
import { beliefsForActor } from "../../content/beliefs";
import { sanctuaryAt } from "../../content/settlements/religious";
import { communityForWork, officeAtSanctuary } from "../../content/characters/officiant";
import { livelihoodById } from "../../content/characters/livelihoods";
import { DESK_JOBS, isDeskJob } from "../../content/characters/city-work";
import { OFFICE_NAME, officeFor } from "../../content/interiors/offices";
import { worksitesFor } from "../../content/settlements/worksites";
import type { SettlementPlan, WorkSite } from "./types";
import { floorName, floorSpace, towerPlan } from "../tower";
import { random } from "../../core/random";

/** Lay people a temple, church, mosque or monastery kept on: its scribes and
 * illuminators and binders, teachers, kitchen, bakehouse and brewhouse, sweepers, porters and masons. */
const FOUNDATION_STAFF = new Set(["scribe", "illuminator", "bookbinder", "scholar", "astronomer", "librarian", "professor", "student", "botanist", "schoolteacher", "sweeper", "cleaner", "charwoman", "servant", "domestic-servant", "cook", "baker",
  "brewer", "night-watchman", "musician", "porter", "mason", "stonemason", "candle-maker", "healer", "herbalist", "market-gardener"]);

export type WorkplaceOffer = {
  id: string;
  kind: Institution;
  label: string;
  pos: Point;
  capacity: number;
  roles?: readonly string[];
  owner?:string;
};

function institutionAt(l: Parameters<typeof institutionFor>[0], pack: Pack, plan:SettlementPlan, id:string, available = availableWork(plan, id)) {
  if(l.id==="fisher" && plan.waterfront?.members.some(m=>id===m.owner || id.startsWith(`${m.owner}-member-`)))return "fishery" as const;
  const open = plan.employment?.find(o=>o.roles?.includes(l.id) && (id === "player" || available(o.kind,l.id).length))?.kind;
  const expected = processingInstitution[l.id];
  const processing = (pack.setting?.worksiteRevision ?? 1) >= 2 && !!expected && worksitesFor(pack.setting!)
    .some(p=>p.revision && p.kind === expected && p.roles?.includes(l.id));
  return open ?? institutionFor(l,processing);
}

/** Only placed workplaces count; a venue that failed to fit supplies no jobs. */
export function workplacesIn(
  plan: SettlementPlan,
  pack: Pack,
  seed?: string,
): WorkplaceOffer[] {
  const offers: WorkplaceOffer[] = [];
  const add = (
    id: string,
    kind: Institution,
    label: string,
    pos: Point,
    capacity: number,
    roles?: readonly string[],
  ) => offers.push({ id, kind, label, pos, capacity, ...(roles ? {roles} : {}) });
  for (const p of plan.places) {
    if (p.structure?.abandoned !== undefined) continue;
    if (p.institution) add(p.id, p.institution, p.name, p.entrance, p.workCapacity ?? 2, p.workRoles);
    if (p.landUse === "industrial")
      add(
        p.id,
        "factory",
        p.name,
        p.entrance,
        Math.max(4, Math.min(24, Math.floor((p.w * p.h) / 12))),
      );
    // Each storey of a tower is let to a firm, which hires its own staff.
    const tower = seed && pack.setting ? towerPlan(p, seed, pack.setting) : undefined;
    // Flats keep a cleaner, not a staff to hire.
    for (const f of tower?.floors ?? []) if (f.staff.length && f.stay !== "home")
      add(floorSpace(p.id, f.n), f.kind === "bank" ? "bank" : "administration", f.n ? `${f.name}, ${floorName(f.n)}` : p.name, p.entrance, f.kind === "offices" ? 6 : 2,
        [...new Set([...f.staff.filter((w) => !w.night).map((w) => w.work), ...(f.kind === "offices" ? DESK_JOBS : [])])]);
    const office = !tower && officeFor(p.name, pack.year);
    if (office) {
      if (office.id === "banking-hall")
        add(p.id, "bank", p.name, p.entrance, 4);
      else if (OFFICE_NAME.test(p.name))
        add(p.id, "administration", p.name, p.entrance, Math.max(6, Math.min(24, Math.floor((p.w * p.h) / 8))));
    }
    if (
      p.claim.startsWith("civic-") &&
      p.claim !== "civic-illustrative-public-hall"
    )
      add(p.id, "administration", p.name, p.entrance, 4);
    if (p.claim.startsWith("religious-")) {
      add(p.id, "worship", p.name, p.entrance, 2);
      add(p.id, "foundation", p.name, p.entrance, 2);
    }
    if (p.claim.startsWith("scholar-")) {
      add(p.id, "school", p.name, p.entrance, 4, ["professor", "schoolteacher", "student", "scholar"]);
      add(p.id, "foundation", p.name, p.entrance, 4, ["astronomer", "librarian", "scribe", "illuminator", "bookbinder", "botanist", "scholar"]);
    }
  }
  for (const v of plan.venues ?? []) {
    if (!v.placeId || !plan.places.some((p) => p.id === v.placeId)) continue;
    if (v.venue.id === "venue.town-hall")
      add(v.placeId, "administration", v.venue.label, v.pos, 4);
    if (v.venue.kind !== "school") continue;
    add(v.placeId, "school", v.venue.label, v.pos, 2);
    add(v.placeId, "administration", v.venue.label, v.pos, 1);
  }
  for (const p of plan.plots) {
    if (p.kind === "field")
      add(p.id, "field", "the cultivated fields", p.access, 6);
    if (p.kind === "pasture" && p.id.endsWith("-pasture"))
      add(p.id, "pasture", "the pasture", p.access, 6);
  }
  if (plan.outdoors?.shore)
    add(
      `${plan.site.id}-shore`,
      "shore",
      "the waterside",
      plan.outdoors.shore,
      24,
    );
  const berth = plan.terminal ?? plan.harbor;
  if (berth) {
    const desk = plan.objects.find(o => o.id === berth.manifest);
    if (desk) add(desk.id, "shore", desk.name, desk.pos, 6, ["dockworker"]);
  }
  const station = plan.railway?.station;
  for(const m of plan.waterfront?.members ?? []) offers.push({id:m.boatId,kind:"fishery",label:"the household's fishing landing",
    pos:m.landing,capacity:2,roles:["fisher"],owner:m.owner});
  if (station?.building)
    add(
      `${plan.site.id}-station`,
      "railway",
      "the railway station",
      station.door,
      1,
    );
  return offers;
}

function availableWork(plan: SettlementPlan, id: string) {
  const occupied = new Map<string, Map<Institution, number>>();
  for (const [worker, site] of plan.work) {
    if (worker === id || !site.employment) continue;
    const { id: workplace, kind } = site.employment;
    let counts = occupied.get(workplace);
    if (!counts) occupied.set(workplace, counts = new Map());
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  const vacancies = (plan.employment ?? []).filter((o) =>
    (!o.owner || id === o.owner || id.startsWith(`${o.owner}-member-`)) &&
    (occupied.get(o.id)?.get(o.kind) ?? 0) < o.capacity,
  );
  // Asked once for every trade a person might hold, and every office floor takes every desk trade.
  const asked = new Map<string, WorkplaceOffer[]>();
  return (kind: Institution, role?: string) => {
    const key = `${kind}|${role ?? ""}`;
    let open = asked.get(key);
    if (!open) asked.set(key, open = vacancies.filter((o) => o.kind === kind && (!o.roles || !role || o.roles.includes(role))));
    return open;
  };
}

/** Whoever keeps a shop or workshop of their own works in it; no other place has to take them on.
 * A granary complex or a gasholder they own is not a shop, and a print shop or works that is
 * itself a workplace takes them on as staff. */
const keepsShop = (plan: SettlementPlan, id: string) =>
  plan.places.some((p) => p.owner === id && p.access === "public" && p.claim === "landscape" &&
    !plan.employment?.some((o) => o.id === p.id));
/** An apprentice living in the master's house works in the master's shop. */
const apprenticedAtHome = (plan: SettlementPlan, actor: Actor) =>
  /^Apprentice /.test(actor.role) && !!actor.id.match(/^(.*)-member-\d+$/) && keepsShop(plan, actor.id.replace(/-member-\d+$/, ""));

export function localWorkContext(
  plan: SettlementPlan,
  pack: Pack,
  id: string,
  community?: string,
  seed?: string,
) {
  const available = availableWork(plan, id);
  const localRequirements = new Set<string>();
  const supplied: Partial<Record<Institution, string>> = {
    school: "schools", administration: "office", factory: "factories", railway: "railways", printing: "print", mill: "mills",
  };
  for (const offer of plan.employment ?? []) {
    localRequirements.add(offer.kind);
    if((pack.setting?.worksiteRevision ?? 1)>=3 && ["shore","boatyard","fishery"].includes(offer.kind)) localRequirements.add("water");
    const requirement = supplied[offer.kind];
    if (requirement) localRequirements.add(requirement);
  }
  community ??= seed && communityForWork(pack.setting!,seed,id,id === "player" ? pack.role : undefined);
  const keeps = keepsShop(plan, id);
  const context = townWorkContext(pack.setting!, community, localRequirements);
  return {
    ...context,
    livelihoods: context.livelihoods.filter((l) => {
      if (keeps && !processingInstitution[l.id]) return true;
      const kind = institutionAt(l,pack,plan,id,available);
      return !kind || available(kind, l.id).length > 0;
    }).map((l) => {
      // Weights sum to 100; a worksite's trades are often a fraction of one,
      // which left a placed caravanserai empty in a town of forty.
      const hiring = plan.employment?.some((o) => !o.owner && o.roles?.includes(l.id) && available(o.kind, l.id).length);
      // An office floor takes every desk trade; the census desk share already sets how many.
      return hiring && !isDeskJob(l.id) && (l.weight ?? 1) < 3 ? { ...l, weight: 3 } : l;
    }),
  };
}

/** Keep identities and family names when the initial regional draw has no local work. */
export function assignLocalWork(
  plan: SettlementPlan,
  pack: Pack,
  seed: string,
  actor: Actor,
  site: WorkSite,
) {
  if (!pack.setting?.employmentRevision || actor.role === "Child" || actor.stockroom) return;
  const offers = availableWork(plan, actor.id);
  const available: typeof offers = (kind,role) => {
    const open = offers(kind,role);
    if (kind !== "worship" && kind !== "foundation") return open;
    const system = beliefsForActor(pack.setting,actor);
    return open.filter(o => {
      const place = plan.places.find(p => p.id === o.id), site = sanctuaryAt(place);
      // A sexton, and a fossor in the catacombs, served the church whatever the town's other gods.
      const church = role === "sexton" || role === "fossor" && pack.year < 600;
      return kind === "foundation" ? !!site && (church ? /Christian|Catholic|Orthodox|Anglican/i.test(site.faith) : !!system.worship?.includes(place?.worshipSchool ?? site.faith))
        : officeAtSanctuary(pack.setting!,actor.role,system,site,place?.worshipSchool);
    });
  };
  let kit = livelihoodById(
    actor.origin?.specialty ?? actor.origin?.livelihood ?? "",
  );
  const employer = () => kit?.fromBeliefs && available("worship",kit.id).length ? "worship" as const
    : kit && FOUNDATION_STAFF.has(kit.id) && random(seed, actor.id, "foundation") < 0.35 && available("foundation",kit.id).length ? "foundation" as const
    : kit && institutionAt(kit,pack,plan,actor.id,available);
  let kind = employer();
  // A dyer or tanner with a shop of their own still works at the dyehouse or tannery.
  if ((keepsShop(plan, actor.id) || apprenticedAtHome(plan, actor)) && !(kit && (processingInstitution[kit.id] === kind || kind === "hospital"))) kind = undefined;
  if (actor.id !== "player" && kind && !available(kind, kit!.id).length) {
    const replacement = generateCharacter(
      pack.setting,
      seed,
      actor.id,
      actor.age ?? 34,
      undefined,
      undefined,
      undefined,
      actor.origin?.sex,
      undefined,
      {belief:actor.origin?.belief},
      localWorkContext(plan, pack, actor.id, actor.origin?.community, seed),
    );
    const oldRole = actor.role;
    actor.role = replacement.role;
    actor.inventory = replacement.inventory;
    if (actor.origin)
      Object.assign(actor.origin, {
        livelihood: replacement.origin.livelihood,
        roleLabel: replacement.origin.roleLabel,
        specialty: replacement.origin.specialty,
      });
    actor.appearance = replacement.appearance;
    actor.worn = replacement.worn;
    for (const p of plan.places) {
      if (p.owner === actor.id && p.name.startsWith(`${oldRole}'s `))
        p.name = p.name.replace(`${oldRole}'s `, `${actor.role}'s `);
    }
    kit = livelihoodById(actor.origin?.livelihood ?? "");
    kind = employer();
  }
  site.role = actor.role;
  delete site.employment;
  if (!kind) {
    actor.work = { ...site.work, space: "outside" };
    return;
  }
  const owns = (id: string) => plan.plots.some(p => p.id === id && p.owner === actor.id) ||
    plan.places.some(p => p.id === id && p.owner === actor.id);
  // A desk job takes a desk in an office before a place at the town hall.
  // A plain office block is furnished for its year; a tower floor keeps its tenant's rooms.
  // The wire, the exchange, the paper and the weaving shed take their own trades first.
  const own = ({ telegraphist: /^Telegraph office/, "telephone-operator": /^Telephone exchange/, "sub-editor": /^Newspaper office/, "power-loom-weaver": /weaving shed/i, "mill-worker": /weaving shed/i } as Record<string, RegExp>)[kit!.id];
  const desk = isDeskJob(kit!.id), office = (o: WorkplaceOffer) => own?.test(o.label) ? -1 : OFFICE_NAME.test(o.label) ? 0 : o.id.includes("@") ? 1 : 2;
  const open = available(kind, kit!.id);
  // The player's job is the one they asked for: a full office still finds them a desk.
  const options = (open.length || actor.id !== "player" ? [...open]
    : (plan.employment ?? []).filter((o) => o.kind === kind && !o.owner && (!o.roles || o.roles.includes(kit!.id)))).sort(
    (a, b) =>
      Number(!owns(a.id)) - Number(!owns(b.id)) ||
      (desk || own ? office(a) - office(b) : 0) ||
      Math.hypot(a.pos.x - site.home.x, a.pos.y - site.home.y) -
        Math.hypot(b.pos.x - site.home.x, b.pos.y - site.home.y) ||
      a.id.localeCompare(b.id),
  );
  const offer = options[0];
  if (!offer) return;
  const yard = plan.places.find(p=>p.id===offer.id)?.claim.startsWith("worksite-") && plan.slots.get(offer.id);
  const stand = yard && yard.work.find(p=>![...plan.work.values()].some(other=>other!==site &&
    other.employment?.id===offer.id && other.work.x===p.x && other.work.y===p.y));
  site.work = { ...(stand || offer.pos) };
  if (kind === "pasture") {
    const plot = plan.plots.find((p) => p.id === offer.id);
    const keeper = plot?.owner && plan.work.get(plot.owner);
    site.gateId = keeper ? keeper.gateId : undefined;
    site.pasture = keeper ? keeper.pasture : undefined;
  }
  if(kind==="fishery") {
    actor.role=kit!.label;
    if(actor.origin)actor.origin.roleLabel=actor.role;
    site.role=actor.role;
  }
  site.label = kit!.activity;
  site.employment = { id: offer.id, kind, label: offer.label };
  actor.work = { ...site.work, space: "outside" };
}

export function prepareLocalWork(
  plan: SettlementPlan,
  pack: Pack,
  seed: string,
) {
  if (!pack.setting?.employmentRevision) return;
  plan.employment = workplacesIn(plan, pack, seed);
  // The player's requested work has first claim; ordinary residents follow stable plan order.
  const owners = [...plan.work].sort(
    ([a], [b]) => Number(b === "player") - Number(a === "player"),
  );
  for (const [id, site] of owners) {
    let actor = plan.actors.find((a) => a.id === id);
    if (!actor && id === "player") {
      actor = {id,kind:"human",...generateCharacter(
        pack.setting,pack.setting.character?.appearanceSeed ?? seed,id,
        pack.setting.character?.age ?? 34,pack.role,
      )} as Actor;
    }
    site.domesticWork ??= { ...site.work };
    if (actor) assignLocalWork(plan, pack, seed, actor, site);
  }
}
