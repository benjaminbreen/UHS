import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { HeldAbility } from "../content/characters/abilities";
import type { PersonalBelief } from "../content/beliefs";
import { practiceText, wikiFor } from "../content/beliefs";
import { hopeFor } from "../content/beliefs/afterlife";
import type { Power } from "../content/beliefs/types";
import type { Stance } from "../content/outlook/types";
import { formatHistoricalYear } from "../core/calendar";
import { dispositionOf, standingOf } from "../core/persona";
import { shortLabel } from "../core/outlook";
import { statKeys, statWords } from "../core/stats";
import type { Actor, Household, Stats } from "../core/types";
import { gameAudio } from "../audio/director";
import type { Runtime } from "../runtime/session";
import type { beliefHierarchy } from "./CharacterPanel";
import { abilityIcons, HOUSE_EVENTS, OBSERVANCE, PowerIcon, PowerName, roleOf, type HouseholdGroup } from "./character-parts";
import { npcFacing } from "./CharacterSprite";
import { patternFor } from "./culture-theme";
import { Hearts } from "./Hearts";
import { Figure, Likeness } from "./Likeness";
import { bodySigns } from "./Skills";
import { stanceIcon } from "./StanceIcon";
import { Hand, type LucideIcon } from "lucide-react";
import "./profile-screen.css";

export const PROFILE_TABS = [
  ["profile", "Profile"],
  ["household", "Household"],
  ["stats", "Stats"],
  ["beliefs", "Beliefs"],
  ["ideology", "Ideology"],
] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number][0];
/** Each tab turns the figure on by an hour: five o'clock, six, and so round to nine. */
export const hourOf = (tab: ProfileTab) => 5 + PROFILE_TABS.findIndex(([id]) => id === tab);
/** The tab `by` places along, going round at the ends. */
export function tabBeside(tab: ProfileTab, by: number): ProfileTab {
  const n = PROFILE_TABS.length, i = PROFILE_TABS.findIndex(([id]) => id === tab);
  return PROFILE_TABS[(i + by + n) % n][0];
}

const Diamonds = ({ n, of = 3, label }: { n: number; of?: number; label: string }) => (
  <span className="diamonds" role="img" aria-label={label}>
    {Array.from({ length: of }, (_, i) => <i key={i} data-on={i < n || undefined} />)}
  </span>
);

type Facts = { icon: LucideIcon; label: string; value: string }[];
type Tie = { relation: string; closeness: number; person: Actor | undefined };
type Props = {
  runtime: Runtime;
  actor: Actor;
  solid: boolean;
  tab: ProfileTab;
  onTab(tab: ProfileTab): void;
  doing: string;
  stats: Stats;
  abilities: HeldAbility[];
  household?: Household;
  groups: HouseholdGroup[];
  hidden: number;
  houseFacts: Facts;
  ties: Tie[];
  noHousehold: string;
  belief: PersonalBelief;
  hierarchy: ReturnType<typeof beliefHierarchy>;
  power?: Power;
  onPower(name: string): void;
  outlook?: string;
  stances: Stance[];
  stance?: Stance;
  onStance(id: string): void;
  excerpt?: string;
  saying: string;
  dayList: ReactNode;
  equipment: ReactNode;
  handActions: ReactNode;
  belongings: ReactNode;
  available?: ReactNode;
  talk?: ReactNode;
  lifeLink: ReactNode;
  followDay: ReactNode;
  onSelect(id: string): void;
  onClose(): void;
  /** Something is open over the profile, and has the keys. */
  sheetOpen: boolean;
};

/** The New interface's profile: the person stands at the left and turns as the tabs go by. */
export function ProfileScreen(props: Props) {
  const { runtime, actor, tab, onTab, sheetOpen } = props;
  const pack = runtime.engine.world.pack, isPlayer = actor.id === runtime.engine.state.player.id;
  const keys = useRef({ tab, onTab, sheetOpen });
  keys.current = { tab, onTab, sheetOpen };
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const { tab, onTab, sheetOpen } = keys.current, by = e.code === "KeyQ" ? -1 : e.code === "KeyE" ? 1 : 0;
      if (!by || sheetOpen || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest?.("input, textarea, select")) return;
      e.preventDefault();
      void gameAudio()?.interfaceSound("tab");
      onTab(tabBeside(tab, by));
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  const turn = (by: number) => { void gameAudio()?.interfaceSound("tab"); onTab(tabBeside(tab, by)); };
  return (
    <div className="profile-screen" data-tab={tab} style={{
      "--culture-pattern": patternFor(pack.setting?.culture),
      "--hope": `url("/backdrops/${hopeFor(props.belief.system)}")`,
    } as CSSProperties}>
      <aside className="profile-who">
        <h1>{actor.name}</h1>
        <p>{actor.role}{actor.age !== undefined && `, ${actor.age}`}</p>
        {isPlayer && (
          <div className="profile-signs">
            <Hearts health={actor.health ?? 100} className="corner-hearts" />
            <span className="corner-signs">
              {bodySigns(runtime.engine).map((s) => <span key={s.id} title={s.label}><s.Icon size={19} aria-label={s.label} data-warn={s.warn || undefined} data-alarm={s.alarm || undefined} /></span>)}
            </span>
          </div>
        )}
        <div className="profile-figure">
          <Figure appearance={runtime.appearanceFor(actor)} age={actor.age} id={actor.id} solid={props.solid} hour={hourOf(tab)} />
        </div>
        {(props.lifeLink || props.followDay) && <div className="profile-links">{props.lifeLink}{props.followDay}</div>}
      </aside>
      <div className="profile-main">
        <div className="profile-tabs">
          <button className="profile-key" onClick={() => turn(-1)} aria-label="The tab before"><kbd>Q</kbd></button>
          <nav role="tablist" aria-label="Character sections">
            {PROFILE_TABS.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => { if (id !== tab) void gameAudio()?.interfaceSound("tab"); onTab(id); }}>{label}</button>
            ))}
          </nav>
          <button className="profile-key" onClick={() => turn(1)} aria-label="The next tab"><kbd>E</kbd></button>
        </div>
        <div className="profile-page" key={tab} role="tabpanel" aria-label={PROFILE_TABS.find(([id]) => id === tab)![1]}>
          {tab === "profile" ? <Day {...props} /> : tab === "household" ? <Home {...props} /> : tab === "stats" ? <Measure {...props} /> : tab === "beliefs" ? <Faith {...props} /> : <Views {...props} />}
        </div>
      </div>
      <button className="profile-back" onClick={props.onClose}><kbd>Esc</kbd>Back to {pack.setting?.location?.split(",")[0] ?? "the world"}</button>
    </div>
  );
}

function Day({ runtime, actor, doing, stats, household, saying, dayList, equipment, handActions, belongings, available, talk }: Props) {
  const seed = runtime.engine.state.manifest.seed;
  return (
    <div className="day-page">
      <section>
        <h3>Now</h3>
        <h2>{doing}</h2>
        {dayList}
        <p className="day-about">
          Known for {dispositionOf(stats).toLowerCase()} habits, and {standingOf(seed, actor, household).toLowerCase()} here.
        </p>
        <p className="day-saying">“{saying}”</p>
        {talk && <><h3>People say</h3>{talk}</>}
      </section>
      <section>
        <h3>Wearing</h3>
        {equipment}
        {handActions}
        <h3>Carrying</h3>
        {belongings}
        {available && <><h3>What you can do</h3>{available}</>}
      </section>
    </div>
  );
}

/** A servant or lodger is not above the head of the house they live in. */
function headFirst(groups: HouseholdGroup[]): HouseholdGroup[] {
  const [own, others] = groups, head = groups.length === 2 && own.rows.length === 1 && !own.rows[0].isHead && others.label === "Also here" ? others.rows.find((r) => r.isHead) : undefined;
  return head ? [{ ...own, rows: [head] }, { ...others, rows: [...own.rows, ...others.rows.filter((r) => r !== head)] }] : groups;
}
function Home({ runtime, solid, household, groups: seen, hidden, houseFacts, ties, noHousehold, onSelect }: Props) {
  const groups = headFirst(seen);
  if (!household) return <p className="page-lead">{noHousehold}</p>;
  const closeness = new Map(ties.map((t) => [t.person?.id, t.closeness])), outside = ties.filter((t) => t.person && !household.members.includes(t.person.id));
  const most = Math.max(...groups.map((g) => g.rows.length), groups.length > 2 ? 4 : 0);
  const face = (person: Actor) => (
    <span className="medallion"><Likeness appearance={runtime.appearanceFor(person)} age={person.age} id={person.id} solid={solid} facing={npcFacing(person.id)} /></span>
  );
  const tie = (person: Actor) => closeness.has(person.id) && <Diamonds n={closeness.get(person.id)!} label={`Closeness ${closeness.get(person.id)} of 3`} />;
  return (
    <div className="home-page">
      <section className="kin" data-size={most > 5 ? "small" : most > 3 ? "middle" : undefined}>
        {groups.map((group, g) => (
          <div className="kin-row" key={group.label} data-below={g > 0 || undefined}>
            {g > 0 && <h3>{group.label}</h3>}
            <ul>
              {group.rows.map(({ person, note, isSelf, isHead }) => (
                <li key={person.id}>
                  <button onClick={() => onSelect(person.id)} aria-current={isSelf || undefined} title={isSelf ? undefined : note}>
                    {face(person)}
                    <b>{person.name.split(" ")[0]}</b>
                    <small>{roleOf(person)}{person.age !== undefined && `, ${person.age}`}</small>
                    {isHead && <em>Head of household</em>}
                    {!isSelf && tie(person)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {hidden > 0 && <p className="page-more">{hidden} more share the roof.</p>}
      </section>
      <section>
        <h3>Household</h3>
        <dl className="facts">{houseFacts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
        <h3>Family history</h3>
        {household.history?.length ? (
          <ul className="years">
            {household.history.slice(-6).map((event, i) => (
              <li key={i}><time>{formatHistoricalYear(event.year).replace(/ CE$/, "")}</time><span>{HOUSE_EVENTS[event.kind]}{event.name && `: ${event.name}`}{event.as && ` (${event.as})`}</span></li>
            ))}
          </ul>
        ) : <p>Nothing is recorded of this household's past.</p>}
        {outside.length > 0 && <>
          <h3>Beyond the house</h3>
          <ul className="friends">
            {outside.slice(0, 4).map(({ person, relation }) => (
              <li key={person!.id}><button onClick={() => onSelect(person!.id)}>{face(person!)}<span><b>{person!.name}</b><small>{relation[0].toUpperCase() + relation.slice(1)}, {roleOf(person!).toLowerCase()}</small></span></button></li>
            ))}
          </ul>
        </>}
      </section>
    </div>
  );
}

const NEEDS = 2 * Math.PI * 30;
function Need({ label, value, warn, Icon }: { label: string; value: number; warn: boolean; Icon: LucideIcon }) {
  return (
    <div className="body-need" data-warn={warn || undefined}>
      <span className="body-ring">
        <svg viewBox="0 0 70 70" role="img" aria-label={`${label} ${Math.round(value)} of 100`}>
          <circle cx="35" cy="35" r="30" />
          <circle cx="35" cy="35" r="30" className="on" strokeDasharray={`${(NEEDS * Math.min(100, value)) / 100} ${NEEDS}`} transform="rotate(-90 35 35)" />
        </svg>
        <Icon size={24} aria-hidden="true" />
      </span>
      <span><b>{Math.round(value)}</b>{label}</span>
    </div>
  );
}
/** A trait leans one way or the other from fifty, which is ordinary. The words that stand out are the ones people would use. */
function Trait({ name, value }: { name: keyof Stats; value: number }) {
  const [low, high] = statWords[name], out = value >= 68 ? "high" : value <= 32 ? "low" : undefined;
  return (
    <li className="trait" data-out={out}>
      <span>{name[0].toUpperCase() + name.slice(1)}</span>
      <em>{low}</em>
      <span className="trait-line" role="img" aria-label={`${Math.round(value)} of 100`}>
        <i style={{ left: `${Math.min(50, value)}%`, width: `${Math.abs(value - 50)}%` }} />
        <b style={{ left: `${value}%` }} />
      </span>
      <em>{high}</em>
    </li>
  );
}
function Measure({ runtime, actor, stats, abilities }: Props) {
  const icon = (id: string) => bodySigns(runtime.engine).find((s) => s.id === id)?.Icon ?? Hand;
  return (
    <div className="measure-page">
      <div className="body-needs">
        <Need label="Health" value={actor.health ?? 100} warn={(actor.health ?? 100) < 40} Icon={abilityIcons.Heart} />
        <Need label="Hunger" value={actor.hunger} warn={actor.hunger > 55} Icon={icon("food")} />
        <Need label="Fatigue" value={actor.fatigue} warn={actor.fatigue > 65} Icon={icon("rest")} />
      </div>
      <section>
        <h3>Body</h3>
        <ul>{statKeys.slice(0, 4).map((k) => <Trait key={k} name={k} value={stats[k]} />)}</ul>
        <h3>Temperament</h3>
        <ul>{statKeys.slice(4).map((k) => <Trait key={k} name={k} value={stats[k]} />)}</ul>
      </section>
      <section>
        <h3>What {actor.name.split(" ")[0]} can do</h3>
        <ul className="can-do">
          {abilities.map(({ ability, rank }) => {
            const Icon = abilityIcons[ability.icon] ?? Hand, word = ["Learning", "Practised", "Expert"][Math.max(0, Math.min(2, rank - 1))];
            return <li key={ability.id}><Icon size={21} aria-hidden="true" /><span>{ability.label}<small>{word}, leans on {ability.stat}</small></span><Diamonds n={rank} label={`${rank} of 3`} /></li>;
          })}
        </ul>
      </section>
    </div>
  );
}

function Faith({ actor, belief, hierarchy, power, onPower }: Props) {
  const first = actor.name.split(" ")[0], { nodes, edges, hidden } = hierarchy;
  const evidence = belief.system.evidence;
  const at = new Map(nodes.map((n) => [n.power.name, { x: n.x, y: n.tier === "primary" ? 44 : 214, tier: n.tier }]));
  const source = power && wikiFor(belief.system, power), practices = belief.system.practice.map(practiceText).filter((t) => t !== belief.keeps).slice(0, 2);
  return (
    <div className="faith-page">
      <h2>{belief.system.label}</h2>
      <p>{first} {OBSERVANCE[belief.observance]}.{belief.patron && ` ${first}’s own devotion is to ${belief.patron.name}.`}</p>
      {nodes.length > 0 && (
        <div className="faith-powers">
          <svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
            {edges.map((e) => {
              const a = at.get(e.from)!, b = at.get(e.to)!, dip = a.tier === b.tier ? (a.tier === "primary" ? 90 : -80) : 0;
              const d = dip ? `M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${a.y + dip} ${b.x} ${b.y}` : `M${a.x} ${a.y}C${a.x} ${(a.y + b.y) / 2} ${b.x} ${(a.y + b.y) / 2} ${b.x} ${b.y}`;
              return <g key={e.key}><path d={d} className="under" /><path d={d} /></g>;
            })}
          </svg>
          {nodes.map((n) => (
            <button key={n.power.name} data-tier={n.tier} aria-pressed={power?.name === n.power.name} style={{ left: `${n.x / 10}%`, top: `${at.get(n.power.name)!.y / 3}%` }} onClick={() => onPower(n.power.name)}>
              <span className="power-seat"><PowerIcon power={n.power} /></span>
              <b><PowerName name={n.power.name} /></b>
            </button>
          ))}
        </div>
      )}
      {hidden > 0 && (
        <p className="more-powers-line">Also {belief.system.powers.filter((p) => !nodes.some((n) => n.power === p)).slice(0, 6).map((p, i) => <span key={p.name}>{i > 0 && ", "}<button aria-pressed={power?.name === p.name} onClick={() => onPower(p.name)}><PowerName name={p.name} /></button></span>)}</p>
      )}
      <div className="faith-note">
        {power && <section>
          <h3><PowerName name={power.name} /></h3>
          <p>{power.domain[0].toUpperCase() + power.domain.slice(1)}. {power.gloss}</p>
          {!!power.relations?.length && <p className="quiet">{power.relations.map((r) => `${r.kind.replaceAll("-", " ")} ${r.of}`).join("; ").replace(/^./, (c) => c.toUpperCase())}.</p>}
          {belief.system.afterlife && <p className="quiet">After death: {belief.system.afterlife[0].toLowerCase() + belief.system.afterlife.slice(1)}</p>}
          {source && <p><a href={source} target="_blank" rel="noreferrer">Background on Wikipedia ↗</a></p>}
        </section>}
        <section>
          <h3>{belief.keeps ? `What ${first} keeps` : "What people do"}</h3>
          {belief.keeps && <p className="kept">{belief.keeps}</p>}
          {practices.map((text) => <p key={text} className={belief.keeps ? "quiet" : undefined}>{text}</p>)}
        </section>
        <details className="belief-evidence">
          <summary tabIndex={0}>Historical evidence · {evidence.status}</summary>
          <p>{evidence.claim}</p>
          {evidence.limitation && <p className="quiet">{evidence.limitation}</p>}
          {evidence.sources.length > 0 && <ul aria-label="Sources">
            {evidence.sources.map((ref) => (
              <li key={ref}>{/^https?:\/\//.test(ref)
                ? <a href={ref} target="_blank" rel="noreferrer">{ref.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]} ↗</a>
                : ref}</li>
            ))}
          </ul>}
        </details>
      </div>
    </div>
  );
}

function Views({ outlook, stances, stance, onStance, excerpt }: Props) {
  if (!stance) return <p className="page-lead">Nothing is recorded of what people here held, beyond their religious practice.</p>;
  return (
    <div className="views-page">
      {outlook && <p className="page-lead">{outlook}</p>}
      <div className="stances" role="group" aria-label="Positions">
        {stances.map((s) => {
          const Icon = stanceIcon(s.icon);
          return (
            <button key={s.id} aria-pressed={s.id === stance.id} onClick={() => onStance(s.id)}>
              <span className="stance-seat"><Icon size={44} strokeWidth={1.4} aria-hidden="true" /></span>
              <b>{shortLabel(s)}</b>
              <small>{s.kind[0].toUpperCase() + s.kind.slice(1)}</small>
            </button>
          );
        })}
      </div>
      <div className="stance-note">
        <section>
          <p>{stance.note}</p>
          {excerpt && <p className="quiet">{excerpt}</p>}
          <a href={stance.wiki} target="_blank" rel="noreferrer">{stance.fallback ? "Related reading ↗" : "See the source ↗"}</a>
        </section>
        <dl className="facts">
          <div><dt>Leaning</dt><dd>{stance.lean ?? "settled"}</dd></div>
          <div><dt>Held by</dt><dd>{stance.ranks ? stance.ranks.join(", ") : "every rank"}</dd></div>
          <div><dt>How common</dt><dd>{stance.weight >= 16 ? "ordinary" : stance.weight >= 8 ? "widely held" : "a minority"}</dd></div>
        </dl>
      </div>
    </div>
  );
}
