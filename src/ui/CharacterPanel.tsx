import { describeAdornment, type WearSlot } from "../core/character";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import {
  Amphora,
  BarChart3,
  BedDouble,
  BookOpen,
  Crown,
  Droplet,
  Flame,
  Footprints,
  HeartPulse,
  Moon,
  Sprout,
  Users,
  Cog,
  Compass,
  Crosshair,
  Fish,
  Grid2x2,
  Hammer,
  Hand,
  Heart,
  Home,
  Leaf,
  MessageCircle,
  Mountain,
  Package,
  Rabbit,
  Sailboat,
  Scissors,
  ScrollText,
  ShoppingBag,
  Soup,
  TreePine,
  Waves,
  Wheat,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CharacterSprite, npcFacing } from "./CharacterSprite";
import { accentFor, patternFor, sceneFor } from "./culture-theme";
import { ItemIcon, timeLabel } from "./components";
import { ItemInspect } from "./ItemInspect";
import { dayPlan } from "../core/itinerary";
import { asDoing } from "../core/agenda";
import type { TaskSource } from "./task-view";
import { dispositionOf, standingOf, householdLine } from "../core/persona";
import { statsOf, statKeys, describeStats, statWords } from "../core/stats";
import { random } from "../core/random";
import { sayingFor } from "../content/characters/sayings";
import { reputation } from "../core/word";
import { abilitiesOf } from "../content/characters/abilities";
import { livelihoodById } from "../content/characters/livelihoods";
import {
  practiceText,
  beliefOf,
  beliefsForActor,
  wikiFor,
} from "../content/beliefs";
import { glyphForPower } from "../content/beliefs/icons";
import { hopeFor } from "../content/beliefs/afterlife";
import { deityIconFor } from "../content/beliefs/deity-icons";
import { GlyphIcon } from "./GlyphIcon";
import { stanceIcon } from "./StanceIcon";
import { useWikiSummary } from "./useWikiSummary";
import { outlookOf, outlookSentence, shortLabel } from "../core/outlook";
import type { Stance, StanceTag } from "../content/outlook/types";
import { sexFromName } from "../content/characters/name-sex";
import type { Runtime } from "../runtime/session";
import { wordCount } from "../narrator/life";
import { formatHistoricalYear } from "../core/calendar";
import type { CharacterAppearance } from "../core/character";
import {
  parseCloth,
  rarityColors,
  rarityLabels,
  rarityOf,
} from "../content/characters/wardrobe/cloth";
import type { Actor, HouseholdEvent, PlayerCommand } from "../core/types";
import type { StationActivity } from "../core/itinerary";
import type { PersonalBelief } from "../content/beliefs";
import type { Power, RelationKind } from "../content/beliefs/types";

const dayIcons: Record<StationActivity, LucideIcon> = {
  rest: Moon,
  work: Hammer,
  tend: Sprout,
  haul: Package,
  "haul-catch": Package,
  fish: Waves,
  hunt: Crosshair,
  "draw-water": Waves,
  gather: Leaf,
  visit: Users,
  graze: Rabbit,
  play: Footprints,
  cook: Soup,
  warm: Flame,
  skate: Footprints,
};
const conditionIcons: Record<string, LucideIcon> = {
  healthy: HeartPulse,
  unwell: HeartPulse,
  rested: BedDouble,
  tired: BedDouble,
  hungry: Soup,
  fed: Soup,
  thirsty: Droplet,
};

const icons: Record<string, LucideIcon> = {
  Amphora,
  Cog,
  Compass,
  Crosshair,
  Fish,
  Grid2x2,
  Hammer,
  Heart,
  Home,
  Leaf,
  Mountain,
  Package,
  Rabbit,
  Sailboat,
  Scissors,
  ScrollText,
  ShoppingBag,
  Soup,
  TreePine,
  Waves,
  Wheat,
};
const relationLabels: Record<string, string> = {
  partner: "partner",
  parent: "parent",
  child: "child",
  "co-resident": "household",
  "parent-in-law": "parent-in-law",
  "child-in-law": "child-in-law",
  "ritual-kin": "kin by ceremony",
};
type HouseholdRow = {
  person: Actor;
  note: string;
  isSelf: boolean;
  isHead: boolean;
};
type HouseholdGroup = { label: string; rows: HouseholdRow[] };

function roleOf(person: Actor): string {
  if (person.age !== undefined && person.age < 2) return "Infant";
  if (person.age !== undefined && person.age < 14) return "Child";
  return (
    person.origin?.roleLabel ??
    (person.origin
      ? (livelihoodById(person.origin.livelihood)?.label ?? person.role)
      : person.role)
  );
}

/* Groups the roof-sharers the way a household reads from the inside: the couple
 * at its head, then the generation above, then the children. */
function groupHousehold(
  actor: Actor,
  members: string[],
  everyone: Actor[],
): { groups: HouseholdGroup[]; hidden: number } {
  const by = (id: string) => everyone.find((a) => a.id === id);
  const kind = new Map(
    (actor.relations ?? []).map((r) => [r.other, r.kind] as const),
  );
  const partner = members
    .filter((id) => kind.get(id) === "partner")
    .map(by)
    .find(Boolean);
  const parentNames = [actor.name, partner?.name].filter(Boolean).join(" and ");
  const sexOf = (p: Actor) => p.origin?.sex ?? sexFromName(p.name);
  const head = members[0];

  const row = (person: Actor, note: string): HouseholdRow => ({
    person,
    note,
    isSelf: person.id === actor.id,
    isHead: person.id === head,
  });

  const parents: HouseholdRow[] = [];
  const elders: HouseholdRow[] = [];
  const children: HouseholdRow[] = [];
  const rest: HouseholdRow[] = [];
  for (const id of members) {
    const person = by(id);
    if (!person) continue;
    if (id === actor.id) {
      parents.push(row(person, ""));
      continue;
    }
    switch (kind.get(id)) {
      case "partner":
        // Only the first counts as the partner; the generator can list more.
        if (person.id === partner?.id)
          parents.push(row(person, `Partner of ${actor.name}`));
        else rest.push(row(person, "Shares the hearth"));
        break;
      case "parent": {
        const sex = sexOf(person);
        const word =
          sex === "female" ? "Mother" : sex === "male" ? "Father" : "Parent";
        elders.push(row(person, `${word} of ${actor.name}`));
        break;
      }
      case "child":
        children.push(row(person, `Child of ${parentNames}`));
        break;
      default:
        rest.push(row(person, "Shares the hearth"));
    }
  }
  children.sort((a, b) => (b.person.age ?? 0) - (a.person.age ?? 0));
  const ordered: HouseholdGroup[] = [
    { label: parents.length > 1 ? "Parents" : "Household", rows: parents },
    { label: "Elder kin", rows: elders },
    { label: "Children", rows: children },
    { label: "Also here", rows: rest },
  ].filter((g) => g.rows.length > 0);

  // Eight is as many faces as the card holds; the rest are counted, not listed.
  let left = 8;
  const groups: HouseholdGroup[] = [];
  let hidden = 0;
  for (const group of ordered) {
    if (left <= 0) {
      hidden += group.rows.length;
      continue;
    }
    groups.push({ label: group.label, rows: group.rows.slice(0, left) });
    hidden += Math.max(0, group.rows.length - left);
    left -= group.rows.length;
  }
  return { groups, hidden };
}

const abilityTip = (stat: string, rank: number) =>
  `${["Learning", "Practised", "Expert"][Math.max(0, Math.min(2, rank - 1))]}. Leans on ${stat}.`;

const Pips = ({ rank, tone }: { rank: number; tone: string }) => (
  <span className="pips" data-tone={tone} aria-label={`${rank} of 3`}>
    {[1, 2, 3].map((i) => (
      <i key={i} className={i <= rank ? "on" : ""} />
    ))}
  </span>
);

function PowerIcon({
  power,
  large = false,
}: {
  power: Power;
  large?: boolean;
}) {
  const source = deityIconFor(power.name);
  return source ? (
    <img
      className="deity-icon"
      src={source}
      alt=""
      width={large ? 96 : 64}
      height={large ? 96 : 64}
    />
  ) : (
    <GlyphIcon
      glyph={glyphForPower(power)}
      rank={power.rank}
      scale={large ? 6 : 4}
    />
  );
}

type PowerNode = {
  power: Power;
  x: number;
  y: number;
  tier: "primary" | "secondary";
};

const OBSERVANCE: Record<PersonalBelief["observance"], string> = {
  devout: "keeps the faith devoutly",
  regular: "keeps the observances regularly",
  occasional: "keeps the observances now and then",
  indifferent: "pays the observances little mind",
};

/** A reconstructed name's asterisk, drawn in a face that has one. */
function PowerName({ name }: { name: string }) {
  return name.startsWith("*") ? (
    <>
      <span className="reconstructed" title="Reconstructed name">*</span>
      {name.slice(1)}
    </>
  ) : (
    <>{name}</>
  );
}

export function beliefHierarchy(belief: PersonalBelief) {
  const featured = belief.system.powers
    .filter((power) => power.rank === "paramount")
    .slice(0, 3);
  if (!featured.length && belief.system.powers[0])
    featured.push(belief.system.powers[0]);
  const secondary = belief.system.powers
    .filter(
      (power) =>
        power.rank === "major" &&
        !featured.some((candidate) => candidate.name === power.name),
    )
    .slice(0, 5);
  // Rows span most of the width rather than bunching in the middle; a lone
  // node still sits centred.
  const spread = (index: number, count: number) =>
    count > 1 ? 120 + (index * 760) / (count - 1) : 500;
  const nodes: PowerNode[] = [
    ...featured.map((power, index) => ({
      power,
      x: spread(index, featured.length),
      y: 60,
      tier: "primary" as const,
    })),
    ...secondary.map((power, index) => ({
      power,
      x: spread(index, secondary.length),
      y: 212,
      tier: "secondary" as const,
    })),
  ];
  const positions = new Map(nodes.map((node) => [node.power.name, node]));
  // Map units: the 268px map is 300 tall, so these clear the boxes (120 and 112px).
  const edge = (node: PowerNode) => (node.tier === "primary" ? node.y + 68 : node.y - 63);
  const edges: { key: string; kind: RelationKind | "tier"; path: string }[] =
    nodes.flatMap((node) =>
      (node.power.relations ?? []).flatMap((relation) => {
        const target = positions.get(relation.of);
        if (!target || target.power.name === node.power.name) return [];
        // Between rows the line leaves from the facing edges. Within a row it
        // leaves from the far side and loops clear, so it never crosses the
        // icons sitting between the two ends.
        const sameRow = node.tier === target.tier;
        const startY = edge(node);
        const endY = edge(target);
        // Within a row the line runs through the gap between the rows, clear of
        // the icons standing between its two ends.
        const midY = sameRow
          ? startY + (node.tier === "primary" ? 20 : -20)
          : Math.round((startY + endY) / 2);
        return [
          {
            key: `${node.power.name}-${relation.kind}-${target.power.name}`,
            kind: relation.kind,
            path: `M ${node.x} ${startY} V ${midY} H ${target.x} V ${endY}`,
          },
        ];
      }),
    );
  // Some systems record no relations at all. The tiers are still a claim
  // worth drawing, so fall back to linking each secondary to the nearest
  // primary rather than leaving the icons floating loose.
  if (!edges.length) {
    const primaries = nodes.filter((node) => node.tier === "primary");
    for (const node of nodes.filter((n) => n.tier === "secondary")) {
      const parent = primaries.reduce<PowerNode | undefined>(
        (best, candidate) =>
          !best || Math.abs(candidate.x - node.x) < Math.abs(best.x - node.x)
            ? candidate
            : best,
        undefined,
      );
      if (!parent) continue;
      const midY = Math.round((edge(parent) + edge(node)) / 2);
      edges.push({
        key: `${parent.power.name}-tier-${node.power.name}`,
        kind: "tier",
        path: `M ${parent.x} ${edge(parent)} V ${midY} H ${node.x} V ${edge(node)}`,
      });
    }
  }
  return { nodes, edges, hidden: belief.system.powers.length - nodes.length };
}

/** One panel for the player and for anybody else: the same derived facts read
 * the same way whoever is being looked at. */

/** What tier a worn item is, from the cloth carried in its id. */
function rarityFor(id: string | undefined) {
  const q = id ? parseCloth(id) : undefined;
  return q ? rarityOf(q.cloth) : "common";
}
const EQUIP_SLOTS = [
  { slot: "head", label: "Head" },
  { slot: "ears", label: "Ears" },
  { slot: "nose", label: "Nose" },
  { slot: "lip", label: "Lip" },
  { slot: "face", label: "Face" },
  { slot: "neckwear", label: "Neckwear" },
  { slot: "neck", label: "Neck" },
  { slot: "layer", label: "Jacket or vest" },
  { slot: "over", label: "Over" },
  { slot: "eyes", label: "Eyes" },
  { slot: "body", label: "Torso" },
  { slot: "belt", label: "Belt" },
  { slot: "legs", label: "Legs" },
  { slot: "feet", label: "Feet" },
  { slot: "hand", label: "Hand" },
] as const;
type EquipSlot = (typeof EQUIP_SLOTS)[number]["slot"];

function Equipment({
  runtime,
  hand,
  worn,
  wearing,
  dragging,
  onEquip,
  onClear,
}: {
  runtime: Runtime;
  hand?: { sprite: string; name: string };
  dragging?: string;
  worn: Partial<Record<string, string>>;
  /** The colours the sprite is actually drawn in. The item icons are one
   * generic shape per slot, so the swatch is what tells a purple tunic from
   * a russet one. */
  wearing?: CharacterAppearance["wearing"];
  /** The dropped item, and the slot it landed on. */
  onEquip: (item: string, slot: EquipSlot) => void;
  onClear: (slot: EquipSlot) => void;
}) {
  const [over, setOver] = useState<EquipSlot | undefined>(undefined);
  /** Where an item is allowed to go: its wear slot, or the hand. Anything a
   * person can carry can be held, whether or not it swings. */
  const slotFor = (item: string): EquipSlot | undefined => {
    const def = runtime.item(item);
    return def?.wear?.slot ?? (def ? "hand" : undefined);
  };
  return (
    <div className="equipment" data-dragging={dragging ? true : undefined}>
      {EQUIP_SLOTS.map(({ slot, label }) => {
        const id = slot === "hand" ? undefined : worn[slot];
        const filled =
          slot === "hand" ? hand : id ? runtime.item(id) : undefined;
        const tier = rarityFor(slot === "hand" ? undefined : id);
        const tint =
          !filled || !wearing
            ? undefined
            : slot === "body"
              ? wearing.color
              : slot === "over"
                ? wearing.cloakColor
                : slot === "belt" || slot === "neck" || slot === "ears"
                  ? wearing.trim
                  : slot === "head"
                    ? wearing.lowerColor
                    : slot === "legs" || slot === "feet"
                      ? wearing.lowerColor
                      : undefined;
        return (
          <div
            key={slot}
            className="equip-slot"
            data-slot={slot}
            data-over={over === slot || undefined}
            data-filled={!!filled || undefined}
            data-fits={(dragging && slotFor(dragging) === slot) || undefined}
            onDragOver={(e) => {
              const item = e.dataTransfer.types.includes("text/plain");
              if (!item) return;
              e.preventDefault();
              setOver(slot);
            }}
            onDragLeave={() => setOver((s) => (s === slot ? undefined : s))}
            onDrop={(e) => {
              e.preventDefault();
              setOver(undefined);
              const item = e.dataTransfer.getData("text/plain");
              if (item && slotFor(item) === slot) onEquip(item, slot);
            }}
          >
            <button
              type="button"
              // Not `disabled`: a disabled button swallows the drag events an
              // empty slot needs to take a drop.
              aria-disabled={!filled || undefined}
              title={
                filled ? `Take off ${filled.name.toLowerCase()}` : undefined
              }
              aria-label={
                filled ? `Take off ${filled.name}` : `${label}: empty`
              }
              onClick={() => filled && onClear(slot)}
              style={
                tier !== "common"
                  ? {
                      background: `${rarityColors[tier]}22`,
                      borderColor: rarityColors[tier],
                    }
                  : tint
                    ? { background: `${tint}2e`, borderColor: tint }
                    : undefined
              }
            >
              {filled ? (
                <ItemIcon id={id ?? ""} sprite={filled.sprite} scale={2} />
              ) : null}
            </button>
            <small>{label}</small>
          </div>
        );
      })}
    </div>
  );
}

const HOUSE_EVENTS: Record<HouseholdEvent["kind"], string> = {
  wed: "A wedding",
  born: "A birth",
  died: "A death",
  left: "Left the household",
  joined: "Joined the household",
  built: "The house was built",
  inherited: "The house was inherited",
  moved: "The household moved",
  fire: "A fire",
  "good-year": "A good year",
  "bad-year": "A hard year",
  robbed: "Robbed",
};

/** One person's past on its own sheet, over whatever opened it. */
export function LifeStorySheet({ runtime, actor, onClose }: { runtime: Runtime; actor: Actor; onClose: () => void }) {
  const subscribe = useCallback((listener: () => void) => runtime.lives.subscribe(listener), [runtime]);
  const record = useSyncExternalStore(subscribe, () => runtime.lives.get(actor));
  const sheet = useRef<HTMLElement>(null), close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    runtime.lives.meet(actor);
  }, [runtime, actor]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    close.current?.focus({ preventScroll: true });
    return () => previous?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === "Tab" && sheet.current) {
        const controls = [...sheet.current.querySelectorAll<HTMLElement>("button, a[href], [tabindex]")];
        const first = controls[0], last = controls.at(-1), at = document.activeElement;
        if (!sheet.current.contains(at) || (!e.shiftKey && at === last)) { e.preventDefault(); first?.focus(); }
        else if (e.shiftKey && at === first) { e.preventDefault(); last?.focus(); }
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  const outline = record?.outline, story = record?.story;
  const sources = story?.sources.filter((s) => /^https:\/\//.test(s.url)) ?? [];
  return createPortal(
    <div className="life-story" role="dialog" aria-modal="true" data-modal="true" aria-label={`${actor.name}'s life story`} onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <section className="life-sheet" ref={sheet} onClick={(e) => e.stopPropagation()}>
        <header>
          <div className="life-portrait" aria-hidden="true">
            <CharacterSprite appearance={runtime.appearanceFor(actor)} age={actor.age} portrait facing={npcFacing(actor.id)} />
          </div>
          <div className="life-who">
            <span>Life story</span>
            <h2>{actor.name}</h2>
            {outline && (
              <p>
                {[outline.role, `Age ${outline.age}`, outline.community].filter(Boolean).join(" · ")}
                <br />
                {outline.place}, {formatHistoricalYear(Math.round(outline.year))}
              </p>
            )}
          </div>
          <button ref={close} className="life-close" onClick={onClose}>
            <X size={14} /> Close
          </button>
        </header>
        <p className="life-status" role="status">
          {!outline
            ? "Finding their story…"
            : !story
              ? "Writing their story… Here’s what we know so far."
              : [
                  outline.real ? "Reconstructed scenes" : "Fictional life",
                  story.local ? "Written locally" : "Written with Astra",
                  `${wordCount(story.paragraphs.join(" "))} words`,
                  record?.temporary && "This session only",
                ].filter(Boolean).join(" · ")}
        </p>
        <div className="life-body" tabIndex={0}>
          {story
            ? story.paragraphs.map((text, i) => <p key={i}>{text}</p>)
            : outline && (
                <>
                  <p>{outline.about}</p>
                  {outline.events.length > 0 && (
                    <ul>
                      {outline.events.map((event) => (
                        <li key={event}>{event}</li>
                      ))}
                    </ul>
                  )}
                </>
              )}
          {sources.length > 0 && (
            <aside className="life-sources">
              <h3>Setting context</h3>
              <p>Background on the time and place, not evidence for this person's life.</p>
              <ul>
                {sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noreferrer noopener">
                      {source.title}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      </section>
    </div>,
    document.body,
  );
}

export function CharacterPanel({
  runtime,
  actorId,
  onClose,
  onAction,
  onSelect,
  onTask,
}: {
  runtime: Runtime;
  actorId: string;
  onClose: () => void;
  onAction: (command: PlayerCommand) => void;
  onSelect: (id: string) => void;
  onTask?: (task: TaskSource) => void;
}) {
  const [tab, setTab] = useState<
    "profile" | "household" | "stats" | "beliefs" | "ideology"
  >("profile");
  const [selectedStanceId, setSelectedStanceId] = useState<string | undefined>(
    undefined,
  );
  const [shown, setShown] = useState<string | undefined>(undefined);
  const [inspecting, setInspecting] = useState<string>();
  const [dragging, setDragging] = useState<string>();
  const [selectedPowerName, setSelectedPowerName] = useState<
    string | undefined
  >(undefined);
  const [allPowers, setAllPowers] = useState(false);
  const [reading, setReading] = useState(false);
  const state = runtime.engine.state,
    seed = state.manifest.seed,
    pack = runtime.engine.world.pack;
  const everyone: Actor[] = [state.player, ...state.actors];
  const actor = everyone.find((a) => a.id === actorId);
  if (!actor) return null;
  const isPlayer = actor.id === state.player.id;
  const culture = pack.setting?.culture;
  const stats = statsOf(seed, actor),
    held = abilitiesOf(seed, actor),
    household = state.households?.find((h) => h.members.includes(actor.id) && (!actor.householdId || h.id === actor.householdId));
  const livelihood = actor.origin
    ? livelihoodById(actor.origin.livelihood)
    : undefined;
  // A religious office is named for the belief system in force, so the drawn
  // title is on the actor, not on the table row its id points at.
  const roleLabel = actor.origin?.roleLabel ?? livelihood?.label ?? actor.role;
  const sex = actor.origin?.sex ?? sexFromName(actor.name);
  const they = sex === "female" ? "She" : sex === "male" ? "He" : "They";
  const householdView = household
    ? groupHousehold(actor, household.members, everyone)
    : undefined;
  // Placeholder until households carry real stores, tools and a recorded past.
  const size = household?.members.length ?? 0;
  const householdStats = [
    {
      icon: Home,
      label: "Shelter",
      value: size > 6 ? "Longhouse" : "Wood-and-bark house",
    },
    {
      icon: Hammer,
      label: "Tools",
      value: size > 5 ? "Shared and varied" : "Basic",
    },
    { icon: BedDouble, label: "Sleeping places", value: String(size) },
    { icon: Package, label: "Craft goods", value: "Some" },
    {
      icon: Users,
      label: "Dependents",
      value: String(
        household?.members.filter((id) => {
          const age = everyone.find((a) => a.id === id)?.age;
          return age !== undefined && age < 14;
        }).length ?? 0,
      ),
    },
  ];
  const lifeLink = !isPlayer && actor.kind === "human" && (
    <button className="life-link" onClick={() => setReading(true)}>
      <BookOpen size={14} /> Life story
    </button>
  );
  const members = (actor.relations ?? [])
    .map((r) => ({
      relation: relationLabels[r.kind] ?? r.kind,
      // Blood and partnership read as closer than sharing a roof.
      closeness: r.kind === "friend" ? 1 : r.kind === "co-resident" ? 2 : 3,
      person: !household && actor.identity?.household?.people.some((a) => a.id === r.other)
        ? undefined : everyone.find((a) => a.id === r.other),
    }))
    .filter((m) => m.person && m.person.kind === "human");
  const belief = beliefOf(
    seed,
    actor,
    beliefsForActor(pack.setting,actor),
  );
  const hierarchy = beliefHierarchy(belief);
  const firstName = actor.name.split(" ")[0];
  const selectedPower =
    belief.system.powers.find((power) => power.name === selectedPowerName) ??
    belief.patron ??
    hierarchy.nodes[0]?.power ??
    belief.system.powers[0];
  const outlook = pack.setting
    ? outlookOf(seed, actor, pack.setting)
    : { stances: [] as Stance[], tags: new Set<StanceTag>() };
  const stance =
    outlook.stances.find((s) => s.id === selectedStanceId) ??
    outlook.stances[0];
  // Called here rather than in the tab body: a hook cannot sit behind a
  // condition, and the fetch is cheap and cached either way. A general's
  // article is the nearest one rather than one about the stance itself —
  // prosperity theology for "wealth is a sign of favour" — so it is offered
  // as a link and not quoted.
  const excerpt = useWikiSummary(stance?.fallback ? undefined : stance?.wiki);
  const routine = runtime.engine.world.itinerary?.(actor.id, isPlayer ? undefined : 0);
  const plan = routine ? dayPlan(routine, state.clock) : [];
  const agenda = runtime.engine.world.agenda?.(actor, state.clock);
  const doings = new Map(
    (agenda?.items ?? []).map((item) => [asDoing(item.text, isPlayer), item]),
  );
  // The player's own round is walked by the player, so their day's doings
  // are listed from the goals rather than read off an itinerary.
  const errands = isPlayer
    ? runtime.engine.dailyGoals().filter((g) => g.slot === "own")
    : [];
  const inspection = isPlayer ? undefined : runtime.engine.inspect(actor.id);
  // The mockup's one highlighted action; the rest stay in the Available list.
  const follow = inspection?.affordances.find(
    (a) => a.command.type === "interact" && a.command.action === "follow",
  );
  const available = (inspection?.affordances ?? []).filter((a) => a !== follow);
  const carrying = actor.held
    ? state.objects.find((o) => o.id === actor.held)
    : undefined;
  const goods = Object.entries(actor.inventory)
    .map(([id, n]) => [id, n ?? 0] as [string, number])
    .filter(([, n]) => n > 0);
  const inHand = actor.heldItem ? runtime.item(actor.heldItem) : undefined;
  const hand = carrying
    ? { id: carrying.id, sprite: carrying.sprite, name: carrying.name }
    : inHand
      ? { id: actor.heldItem!, sprite: inHand.sprite, name: inHand.name }
      : undefined;
  const shownId = shown ?? goods[0]?.[0];
  const shownDef =
    shownId && (actor.inventory[shownId] ?? 0) > 0
      ? runtime.item(shownId)
      : undefined;
  // Anything a person can carry can be held: the `hand` flag says whether it
  // swings, not whether it can be picked up.
  const equipAction = shownDef?.wear
    ? { label: "Wear", command: { type: "wear" as const, item: shownId! } }
    : shownDef
      ? {
          label: "Take in hand",
          command: { type: "hold" as const, item: shownId! },
        }
      : undefined;
  // All three needs always show; only a pressing one is coloured, so the
  // column reads at a glance instead of changing length.
  const condition = [
    (actor.health ?? 100) < 40
      ? { label: "Unwell", urgent: true }
      : { label: "Healthy", urgent: false },
    actor.fatigue > 65
      ? { label: "Tired", urgent: true }
      : { label: "Rested", urgent: false },
    actor.hunger > 70
      ? { label: "Hungry", urgent: true }
      : actor.hunger > 55
        ? { label: "Thirsty", urgent: true }
        : { label: "Fed", urgent: false },
  ];
  // The portrait shows what the condition column says. Worst thing first: a
  // wound outranks exhaustion, exhaustion outranks an empty stomach.
  const adornment = describeAdornment(runtime.appearanceFor(actor));
  const look =
    actor.injury || (actor.health ?? 100) < 40
      ? "sad"
      : actor.fatigue > 65
        ? "tired"
        : actor.hunger > 70
          ? "worried"
          : "neutral";

  return (
    <div
      className="character-panel"
      data-tab={tab}
      style={
        {
          "--panel-scene": `url("${tab === "beliefs" ? `/backdrops/${hopeFor(belief.system)}` : sceneFor(culture, pack.setting?.year)}")`,
          "--culture-accent": accentFor(culture),
          "--culture-pattern": patternFor(culture),
        } as CSSProperties
      }
    >
      {inspecting && runtime.item(inspecting) && (
        <ItemInspect
          id={inspecting}
          def={runtime.item(inspecting)!}
          count={actor.inventory[inspecting] ?? 0}
          rarity={
            rarityFor(inspecting) !== "common"
              ? {
                  label: rarityLabels[rarityFor(inspecting)],
                  color: rarityColors[rarityFor(inspecting)],
                }
              : undefined
          }
          actions={
            isPlayer && inspecting === shownId && equipAction
              ? [
                  {
                    label: equipAction.label,
                    onClick: () => runtime.command(equipAction.command),
                  },
                ]
              : undefined
          }
          onClose={() => setInspecting(undefined)}
        />
      )}
      {reading && <LifeStorySheet runtime={runtime} actor={actor} onClose={() => setReading(false)} />}
      <i className="culture-strip" aria-hidden="true" />
      <header className="character-header">
        <span className="header-avatar" aria-hidden="true">
          <CharacterSprite
            appearance={runtime.appearanceFor(actor)}
            age={actor.age}
          />
        </span>
        <h2>{actor.name}</h2>
        <p>
          {actor.role}
          {actor.age !== undefined && (
            <>
              {" · "}
              <span className="num">{actor.age}</span> years
            </>
          )}
        </p>
        <span className="where">
          {pack.region} · <span className="num">{pack.date}</span>
        </span>
      </header>
      <nav role="tablist" aria-label="Character sections">
        {(
          [
            ["profile", "Profile"],
            ["household", "Household"],
            ["stats", "Stats"],
            ["beliefs", "Beliefs"],
            ["ideology", "Ideology"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === "profile" && (
        <div className="character-body">
          <aside className="character-aside">
            <div className="portrait-frame corner-frame">
              <div className="character-portrait">
                <CharacterSprite
                  appearance={runtime.appearanceFor(actor)}
                  age={actor.age}
                  portrait
                  expression={look}
                  motion="profile"
                  facing={actor.id === "player" ? "right" : npcFacing(actor.id)}
                  framing="full"
                />
              </div>
            </div>
            {lifeLink}
            <ul className="condition">
              {condition.map((c) => {
                const Icon = conditionIcons[c.label.toLowerCase()] ?? HeartPulse;
                return (
                  <li key={c.label} data-urgent={c.urgent || undefined}>
                    <Icon size={18} />
                    {c.label}
                  </li>
                );
              })}
            </ul>
            {adornment.length > 0 && (
              <>
                <h3>Worn and marked</h3>
                <ul className="adornment">
                  {adornment.map((note) => (
                    <li key={note.label} data-kind={note.kind}>
                      {note.label}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <i className="rule-diamond" aria-hidden="true" />
            <p className="character-quote">
              &ldquo;{sayingFor(stats, pack.setting?.year, random(seed, "saying", actor.id))}&rdquo;
            </p>
            {follow && (
              <button
                className="follow-day"
                disabled={!follow.enabled}
                title={follow.reason}
                onClick={() => {
                  onAction(follow.command);
                  onClose();
                }}
              >
                <i />
                Follow {actor.name.split(" ")[0]}'s day
              </button>
            )}
          </aside>
          <div className="character-main">
            <h3 className="eyebrow">Currently</h3>
            <h1>
              {livelihood?.activity ??
                `${they} ${isPlayer ? "keep" : "keeps"} to the day's work.`}
            </h1>
            <p className="summary">
              {[
                roleLabel,
                actor.origin?.community,
                household && `household of ${household.members.length}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {lifeLink}
            <div className="panel-card">
              <h3>Today</h3>
              {plan.length > 0 ? (
                <ol className="day-plan">
                  {plan.map((entry, i) => {
                    const Icon = dayIcons[entry.activity] ?? Hand;
                    const next =
                      entry.state === "later" &&
                      !plan.some((e, j) => j < i && e.state === "later");
                    const doing = doings.get(entry.label);
                    return (
                      <li
                        key={entry.label}
                        data-state={entry.state}
                        data-activity={entry.activity}
                        title={doing?.note}
                        data-open={onTask ? true : undefined}
                        role={onTask ? "button" : undefined}
                        tabIndex={onTask ? 0 : undefined}
                        onClick={() => onTask?.({ kind: "plan", actorId: actor.id, label: entry.label, activity: entry.activity, minute: entry.minute })}
                        onKeyDown={(e) => {
                          if (onTask && (e.key === "Enter" || e.key === " ")) {
                            e.preventDefault();
                            onTask({ kind: "plan", actorId: actor.id, label: entry.label, activity: entry.activity, minute: entry.minute });
                          }
                        }}
                      >
                        <Icon size={22} />
                        <time>{timeLabel(entry.minute * 60)}</time>
                        <span>
                          {entry.label}
                          {doing && <small className="day-evidence">{doing.evidence}</small>}
                        </span>
                        <em>
                          {entry.state === "now"
                            ? "now"
                            : entry.state === "done"
                              ? "done"
                              : next
                                ? "next"
                                : "later"}
                        </em>
                      </li>
                    );
                  })}
                  {errands.map((g) => (
                    <li key={g.id} data-state={g.done ? "done" : "later"} data-activity="visit" data-open={onTask ? true : undefined} role={onTask ? "button" : undefined} tabIndex={onTask ? 0 : undefined} onClick={() => onTask?.({ kind: "goal", id: g.id })}
                      onKeyDown={(e) => {
                        if (onTask && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          onTask({ kind: "goal", id: g.id });
                        }
                      }}>
                      <Hand size={22} />
                      <time>today</time>
                      <span>{g.text}</span>
                      <em>{g.done ? "done" : ""}</em>
                    </li>
                  ))}
                </ol>
              ) : (
                <ol className="day-plan">
                  {[...state.events]
                    .reverse()
                    .slice(0, 4)
                    .map((e) => (
                      <li key={e.id} data-state="done">
                        <Moon size={17} />
                        <time>{timeLabel(e.time)}</time>
                        <span>{e.text}</span>
                      </li>
                    ))}
                </ol>
              )}
            </div>
            <div className="character-pair">
              <div className="panel-card">
                <h3>About</h3>
                <p className="character-about">
                  {actor.name.split(" ")[0]} is{" "}
                  {/^[aeiou]/i.test(roleLabel) ? "an" : "a"} {roleLabel.toLowerCase()}, known for{" "}
                  {dispositionOf(stats).toLowerCase()} habits. {they}{" "}
                  {they === "They" ? "take" : "takes"} part in the daily work of the settlement.
                </p>
              </div>
              <div className="panel-card">
                <h3>Abilities</h3>
                <ul className="ability-list">
                  {held.map(({ ability, rank }) => {
                    const Icon = icons[ability.icon] ?? Hand;
                    return (
                      <li key={ability.id} data-tone={ability.stat} data-tip={abilityTip(ability.stat, rank)}>
                        <Icon size={22} />
                        <span>{ability.label}</span>
                        <Pips rank={rank} tone={ability.stat} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
            <dl className="bearing panel-card">
              <div>
                <dt>Disposition</dt>
                <dd>{dispositionOf(stats)}</dd>
              </div>
              <div>
                <dt>Standing</dt>
                <dd>{standingOf(seed, actor, household)}</dd>
              </div>
            </dl>
            {isPlayer && (
              <div className="panel-card">
                <h3>People say</h3>
                {reputation(state).length ? (
                  <ul className="reputation">
                    {reputation(state).slice(0, 5).map((r) => (
                      <li key={r.what} data-tone={r.tone < 0 ? "ill" : "good"}>
                        You {r.what}
                        <small> · {r.people} {r.people === 1 ? "person has" : "people have"} heard</small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="character-about">Nobody here is talking about you yet.</p>
                )}
              </div>
            )}
          </div>
          <aside className="character-side">
            <h3>Household</h3>
            {members.length ? (
              <ul className="household-list">
                {members.map(({ relation, closeness, person }) => (
                  <li key={person!.id}>
                    <button onClick={() => onSelect(person!.id)}>
                      <CharacterSprite
                        appearance={runtime.appearanceFor(person!)}
                        scale={1.5}
                      />
                      <span>
                        {person!.name}
                        <small>
                          {relation} ·{" "}
                          {person!.origin?.roleLabel ??
                            (person!.origin
                              ? (livelihoodById(person!.origin.livelihood)
                                  ?.label ?? person!.role)
                              : person!.role)}
                        </small>
                      </span>
                      <b className="dots" aria-hidden="true">
                        {[1, 2, 3].map((i) => (
                          <i key={i} className={i <= closeness ? "on" : ""} />
                        ))}
                      </b>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{actor.identity?.household ? householdLine(state, actor) : "No household recorded here."}</p>
            )}
            <h3>Equipped</h3>
            <Equipment
              runtime={runtime}
              hand={hand}
              worn={actor.worn ?? {}}
              wearing={actor.appearance?.wearing}
              dragging={dragging}
              onEquip={(item, slot) =>
                isPlayer &&
                runtime.command(
                  slot === "hand"
                    ? { type: "hold", item }
                    : { type: "wear", item },
                )
              }
              onClear={(slot) =>
                isPlayer &&
                runtime.command(
                  slot === "hand"
                    ? { type: "stow" }
                    : { type: "remove", slot: slot as WearSlot },
                )
              }
            />
            {isPlayer && hand && (
              <div className="hand-actions">
                <span>{hand.name}</span>
                <button onClick={() => runtime.command({ type: "stow" })}>
                  Put away
                </button>
                {inHand && (
                  <button onClick={() => runtime.command({ type: "drop" })}>
                    Set down
                  </button>
                )}
              </div>
            )}
            <h3>Belongings</h3>
            <ul className="belongings">
              {goods.map(([id, n]) => (
                <li key={id}>
                  <button
                    aria-pressed={(shown ?? goods[0]?.[0]) === id}
                    draggable={isPlayer}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", id);
                      setDragging(id);
                    }}
                    onDragEnd={() => setDragging(undefined)}
                    onClick={() =>
                      (shown ?? goods[0]?.[0]) === id
                        ? setInspecting(id)
                        : setShown(id)
                    }
                    onDoubleClick={() => setInspecting(id)}
                    title="Click again to inspect"
                  >
                    <ItemIcon id={id} sprite={runtime.item(id)?.sprite} scale={3} />
                    {n > 1 && <b>×{n}</b>}
                  </button>
                </li>
              ))}
              {Array.from(
                { length: (3 - (goods.length % 3)) % 3 || (goods.length ? 0 : 3) },
                (_, i) => (
                  <li key={`empty-${i}`} className="empty" aria-hidden="true" />
                ),
              )}
            </ul>
            <div className="belonging-note">
              {shownId && rarityFor(shownId) !== "common" && (
                <b
                  className="rarity"
                  style={{ color: rarityColors[rarityFor(shownId)] }}
                >
                  {rarityLabels[rarityFor(shownId)]}
                </b>
              )}
              <strong>
                {goods.length
                  ? (runtime.item(shown ?? goods[0][0])?.name ?? "")
                  : "Carries nothing."}
              </strong>
              {goods.length > 0 && (
                <span>{runtime.item(shown ?? goods[0][0])?.description}</span>
              )}
              {shownDef && (
                <button className="wear-action" onClick={() => setInspecting(shownId)}>
                  Inspect
                </button>
              )}
              {isPlayer && equipAction && (
                <button
                  className="wear-action"
                  onClick={() => runtime.command(equipAction.command)}
                >
                  {equipAction.label}
                </button>
              )}
            </div>
            {inspection && (
              <>
                <h3>Available</h3>
                <ul className="available">
                  {available.map((a, i) => (
                    <li key={i}>
                      <button
                        disabled={!a.enabled}
                        title={a.reason}
                        onClick={() => {
                          onAction(a.command);
                          onClose();
                        }}
                      >
                        {a.command.type === "trade" ? (
                          <ShoppingBag size={14} />
                        ) : a.label.includes("Talk") ? (
                          <MessageCircle size={14} />
                        ) : (
                          <Hand size={14} />
                        )}
                        {a.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </aside>
        </div>
      )}
      {tab === "household" && (
        <div className="character-tab household-tab">
          {household && householdView ? (
            <>
              <p className="household-line">
                {household.members.length} people sharing one roof, one hearth,
                and stored provisions.
              </p>
              <div className="household-grid">
                <section className="panel-card household-card">
                  <h3>
                    <Home size={18} /> Household
                  </h3>
                  <div className="household-groups">
                    {householdView.groups.map((group) => (
                      <div className="household-group" key={group.label}>
                        <span className="household-group-label">
                          {group.label}
                        </span>
                        <i className="household-stem" aria-hidden="true" />
                        <ul className="household-rows">
                          {group.rows.map(
                            ({ person, note, isSelf, isHead }) => (
                              <li key={person.id}>
                                <button
                                  onClick={() => onSelect(person.id)}
                                  aria-current={isSelf ? "true" : undefined}
                                >
                                  <span
                                    className="household-portrait"
                                    aria-hidden="true"
                                  >
                                    <CharacterSprite
                                      appearance={runtime.appearanceFor(person)}
                                      scale={2}
                                    />
                                  </span>
                                  <span className="household-who">
                                    <b>{person.name}</b>
                                    <small>
                                      {person.age !== undefined && (
                                        <>
                                          Age {person.age}
                                          <i aria-hidden="true">·</i>
                                        </>
                                      )}
                                      {roleOf(person)}
                                    </small>
                                  </span>
                                  <span className="household-note">
                                    {isHead && (
                                      <em className="household-chip">
                                        <Crown size={13} /> Head of household
                                      </em>
                                    )}
                                    {isSelf && (
                                      <em className="household-chip is-self">
                                        <i
                                          className="rule-diamond"
                                          aria-hidden="true"
                                        />{" "}
                                        This person
                                      </em>
                                    )}
                                    {!isSelf && note && <i>{note}</i>}
                                  </span>
                                </button>
                              </li>
                            ),
                          )}
                        </ul>
                      </div>
                    ))}
                  </div>
                  {householdView.hidden > 0 && (
                    <p className="household-more">
                      {householdView.hidden} more share the roof.
                    </p>
                  )}
                </section>
                <div className="household-side">
                  <section className="panel-card">
                    <h3>
                      <BarChart3 size={18} /> Household stats
                      <em>Shared material conditions.</em>
                    </h3>
                    <dl className="household-stats">
                      {householdStats.map(({ icon: Icon, label, value }) => (
                        <div key={label}>
                          <Icon size={16} />
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                  <section className="panel-card">
                    <h3>
                      <BookOpen size={18} /> Family history
                      <em>What is recorded of the household's past.</em>
                    </h3>
                    {household.history?.length ? (
                      <ul className="household-history">
                        {household.history.slice(-6).map((event, i) => (
                          <li key={i}>
                            <span className="num">{formatHistoricalYear(event.year)}</span>{" "}
                            {HOUSE_EVENTS[event.kind]}
                            {event.name && `: ${event.name}`}
                            {event.as && ` (${event.as})`}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="household-history">Nothing is recorded of this household's past.</p>
                    )}
                    {lifeLink}
                  </section>
                </div>
              </div>
            </>
          ) : (
            <p>{actor.identity?.household ? householdLine(state, actor) : `No household is recorded for ${actor.name}.`}</p>
          )}
        </div>
      )}
      {tab === "stats" && (
        <div className="character-tab abilities-tab">
          <section className="panel-card">
            <p className="stat-summary">
              {isPlayer ? "You are" : `${actor.name.split(" ")[0]} is`}{" "}
              {describeStats(stats).join(", ") || "unremarkable"}.
            </p>
            {(
              [
                ["Needs", [
                  ["health", actor.health ?? 100, (actor.health ?? 100) < 40, "Lower is worse. Rest and food bring it back."],
                  ["hunger", actor.hunger, actor.hunger > 55, "Higher is hungrier."],
                  ["fatigue", actor.fatigue, actor.fatigue > 65, "Higher is more tired. Sleep clears it."],
                ]],
                ...([["Body", statKeys.slice(0, 4)], ["Temperament", statKeys.slice(4)]] as const).map(
                  ([title, keys]) => [title, keys.map((k) => [k, stats[k], false, `${statWords[k][0]} ↔ ${statWords[k][1]}. 50 is average.`])],
                ),
              ] as [string, [string, number, boolean, string][]][]
            ).map(([title, rows], g) => (
              <div key={title}>
                <h3>{title}</h3>
                <ul className="stat-bars" data-group={title.toLowerCase()}>
                  {rows.map(([key, value, urgent, tip], i) => (
                    <li
                      key={key}
                      data-urgent={urgent || undefined}
                      data-tip={tip}
                      style={{ "--i": g * 4 + i } as CSSProperties}
                    >
                      <span>{key}</span>
                      <i>
                        <b style={{ width: `${value}%` }} />
                      </i>
                      <em>{Math.round(value)}</em>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
          <section className="panel-card">
            <h3>What {actor.name.split(" ")[0]} can do</h3>
            <ul className="ability-list wide">
              {held.map(({ ability, rank }) => {
                const Icon = icons[ability.icon] ?? Hand;
                return (
                  <li key={ability.id} data-tone={ability.stat} data-tip={abilityTip(ability.stat, rank)}>
                    <Icon size={16} />
                    <span>{ability.label}</span>
                    <Pips rank={rank} tone={ability.stat} />
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
      {tab === "beliefs" && (
        <div className="belief-layout">
          <div className="belief-main">
            <div className="belief-intro">
              <div>
                <p className="belief-person">
                  {selectedPower ? firstName+" "+OBSERVANCE[belief.observance]+"." : firstName}
                  {belief.patron && ` ${firstName}'s own devotion is to ${belief.patron.name}.`}
                </p>
                <h1>{belief.system.label}</h1>
                <dl className="belief-measures">
                  {belief.system.afterlife && (
                    <div className="belief-after">
                      <dt>After death</dt>
                      <dd>{belief.system.afterlife}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
            {selectedPower && <><div className="power-map">
              <svg
                viewBox="0 0 1000 300"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {hierarchy.edges.map((edge) => (
                  <path
                    key={edge.key}
                    d={edge.path}
                    data-relation={edge.kind}
                  />
                ))}
              </svg>
              {hierarchy.nodes.map((node) => (
                <button
                  key={node.power.name}
                  className="power-node"
                  data-tier={node.tier}
                  data-selected={selectedPower.name === node.power.name}
                  style={{ left: `${node.x / 10}%`, top: `${node.y / 3}%` }}
                  onClick={() => setSelectedPowerName(node.power.name)}
                  aria-pressed={selectedPower.name === node.power.name}
                >
                  <PowerIcon power={node.power} />
                  <strong><PowerName name={node.power.name} /></strong>
                  <small>
                    {node.tier === "primary" ? "foundational" : "important"}
                  </small>
                </button>
              ))}
              {hierarchy.hidden > 0 && (
                <div className="more-powers">
                  <button onClick={() => setAllPowers((open) => !open)} aria-expanded={allPowers}>
                    +{hierarchy.hidden} more
                  </button>
                  {allPowers && (
                    <ul>
                      {belief.system.powers
                        .filter((power) => !hierarchy.nodes.some((node) => node.power === power))
                        .map((power) => (
                          <li key={power.name}>
                            <button
                              aria-pressed={selectedPower.name === power.name}
                              onClick={() => {
                                setSelectedPowerName(power.name);
                                setAllPowers(false);
                              }}
                            >
                              <PowerName name={power.name} />
                              <small>{power.domain}</small>
                            </button>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
            <div className="power-detail">
              <div className="power-identity">
                <h1><PowerName name={selectedPower.name} /></h1>
                <div className="power-portrait">
                  <PowerIcon power={selectedPower} large />
                </div>
              </div>
              <div className="power-copy">
                <span className="evidence-badge" data-status={belief.system.evidence.status}>
                  {belief.system.evidence.status}
                </span>
                <h2>{selectedPower.domain}.</h2>
                {selectedPower.gloss && <p>{selectedPower.gloss}</p>}
                <p>{belief.system.evidence.claim}</p>
                <dl>
                  <div>
                    <dt>Personal stance</dt>
                    <dd>
                      {selectedPower.name === belief.patron?.name
                        ? "Personally significant"
                        : "Central to this tradition"}
                    </dd>
                  </div>
                  {!!selectedPower.relations?.length && (
                    <div>
                      <dt>Relation</dt>
                      <dd>
                        {selectedPower.relations
                          .map((relation) => `${relation.kind.replaceAll("-", " ")} ${relation.of}`)
                          .join(" · ")}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
              <div className="belief-practices">
                <h3>Practices</h3>
                <ul>
                  {belief.keeps && (
                    <li className="kept">
                      <small>{firstName} keeps this</small>
                      {belief.keeps}
                    </li>
                  )}
                  {belief.system.practice
                    .map(practiceText)
                    .filter((text) => text !== belief.keeps)
                    .slice(0, belief.keeps ? 2 : 3)
                    .map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                </ul>
                {wikiFor(belief.system, selectedPower) && (
                  <a
                    href={wikiFor(belief.system, selectedPower)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View source ↗
                  </a>
                )}
              </div>
            </div>
            </>}
          </div>
        </div>
      )}
      {tab === "ideology" && (
        <div className="outlook-layout">
          <div className="outlook-main">
            <div className="outlook-intro">
              <div>
                <h3>Ideology and outlook</h3>
                <h1>{stance ? stance.label : "No recorded positions"}</h1>
              </div>
              <aside className="outlook-overview panel-card">
                <h3>Outlook</h3>
                <p>
                  {outlook.stances.length
                    ? outlookSentence(outlook)
                    : "Nothing is recorded of what people here held, beyond their religious practice."}
                </p>
              </aside>
            </div>
            <div className="stance-row">
              {outlook.stances.map((held) => {
                const Icon = stanceIcon(held.icon);
                return (
                  <button
                    key={held.id}
                    className="stance-card"
                    data-kind={held.kind}
                    data-selected={stance?.id === held.id}
                    onClick={() => setSelectedStanceId(held.id)}
                    aria-pressed={stance?.id === held.id}
                  >
                    <Icon size={28} strokeWidth={1.5} aria-hidden="true" />
                    <strong>{shortLabel(held)}</strong>
                    <small>{held.kind}</small>
                  </button>
                );
              })}
            </div>
            {stance && (
              <div className="stance-detail corner-frame">
                <div className="stance-identity">
                  <span className="stance-tile" data-kind={stance.kind}>
                    {(() => {
                      const Icon = stanceIcon(stance.icon);
                      return (
                        <Icon size={26} strokeWidth={1.5} aria-hidden="true" />
                      );
                    })()}
                  </span>
                  <h2>{stance.label}</h2>
                  <small>{stance.kind}</small>
                  <dl>
                    <div>
                      <dt>Leaning</dt>
                      <dd>{stance.lean ?? "settled"}</dd>
                    </div>
                    <div>
                      <dt>Held by</dt>
                      <dd>
                        {stance.ranks ? stance.ranks.join(", ") : "every rank"}
                      </dd>
                    </div>
                    <div>
                      <dt>Commonness</dt>
                      <dd>
                        {stance.weight >= 16
                          ? "ordinary"
                          : stance.weight >= 8
                            ? "widely held"
                            : "a minority"}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className="stance-copy">
                  <p>{stance.note}</p>
                  {excerpt && <p className="stance-excerpt">{excerpt}</p>}
                  <a href={stance.wiki} target="_blank" rel="noreferrer">
                    {stance.fallback ? "Related reading ↗" : "View source ↗"}
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
