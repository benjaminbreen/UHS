import type { Engine } from "../core/engine";
import type { PlayerCommand } from "../core/types";
import { bodySummary, severity } from "../core/health";
import { INJURY_SCENE_MS, injuryDef, type InjuryPart } from "../content/health/injuries";
import { dangerSummary } from "../core/danger";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Axe,
  Bandage,
  Crosshair,
  ChevronDown,
  Footprints,
  Hammer,
  Leaf,
  MessageCircle,
  Moon,
  PawPrint,
  Pickaxe,
  Scale,
  Shield,
  ShieldAlert,
  Swords,
  Target,
  Thermometer,
  Soup,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import {
  GROUPS,
  MAX_LEVEL,
  SKILLS,
  progress,
  rankOf,
  skillIds,
  type SkillGain,
  type SkillId,
  type Skills,
} from "../core/skills";
import {
  TIERS,
  optionsAt,
  type TechniqueId,
  type Tier,
} from "../core/techniques";

const ICONS: Record<SkillId, LucideIcon> = {
  hunting: Crosshair,
  foraging: Leaf,
  farming: Wheat,
  animals: PawPrint,
  marksmanship: Target,
  arms: Swords,
  woodcraft: Axe,
  stonework: Pickaxe,
  crafting: Hammer,
  speech: MessageCircle,
  trade: Scale,
  wayfaring: Footprints,
};

/** Ten pips: filled to the level, the next one filling as experience comes. */
function Pips({ xp }: { xp: number }) {
  const { level, into, span } = progress(xp);
  return (
    <span className="skill-pips" aria-hidden="true">
      {Array.from({ length: MAX_LEVEL }, (_, i) => (
        <i
          key={i}
          className={i < level ? "full" : undefined}
          style={
            i === level
              ? ({ "--fill": `${Math.round((into / span) * 100)}%` } as object)
              : undefined
          }
        />
      ))}
    </span>
  );
}

/** Sickness, hunger, tiredness and danger, in a word each. */
export function bodySigns(engine: Engine): { id: string; label: string; Icon: LucideIcon; warn?: boolean; alarm?: boolean }[] {
  const player = engine.state.player, danger = engine.danger(), hungry = player.hunger >= 70, tired = player.fatigue >= 70;
  const ill = engine.state.ailments?.some((a) => a.who === player.id && severity(a, engine.state.clock) > 0);
  return [
    ...(ill ? [{ id: "ill", label: "Ill", Icon: Thermometer, warn: true }] : []),
    { id: "food", label: hungry ? "Hungry" : "Fed", Icon: Soup, warn: hungry },
    { id: "rest", label: tired ? "Tired" : "Rested", Icon: Moon, warn: tired },
    { id: "danger", label: DANGER_LABEL[danger.level] ?? danger.level, Icon: danger.score > 0 ? ShieldAlert : Shield, warn: danger.level === "raised", alarm: danger.level === "high" || danger.level === "immediate" },
  ];
}
export function Vitals({
  health,
  injury,
  clock,
  engine,
  onCare,
  compact,
  hearts: drawn,
}: {
  /** In place of the pixel hearts. */
  hearts?: ReactNode;
  compact?: boolean;
  health: number;
  injury?: { name: string; until: number };
  clock: number;
  engine?: Engine;
  onCare?: (command: PlayerCommand) => void;
}) {
  const [details, setDetails] = useState(false);
  const danger = engine?.danger();
  const player = engine?.state.player;
  const days = injury ? Math.ceil((injury.until - clock) / 86400) : 0;
  const was = useRef(health);
  const [flash, setFlash] = useState<{ kind: "hurt" | "heal"; n: number }>();
  useEffect(() => {
    const delta = Math.round(health) - Math.round(was.current);
    was.current = health;
    if (delta)
      setFlash((f) => ({ kind: delta < 0 ? "hurt" : "heal", n: (f?.n ?? 0) + 1 }));
  }, [health]);
  const hp = Math.round(health);
  const tip = `Health ${hp} / 100${injury && days > 0 ? ` · ${injury.name}` : ""}`;
  const hearts = <>
    {drawn ?? <span className="hearts" data-tip={details ? undefined : tip}>
      {HEARTS.map((i) => (
        <HeartContainer key={i} fill={Math.max(0, Math.min(1, (health - i * 20) / 20))} />
      ))}
    </span>}
    {injury && days > 0 && (
      <span className="vitals-injury">
        <Bandage size={12} /> {days}d
      </span>
    )}
  </>;
  return (
    <div
      key={flash?.n}
      className="vitals"
      data-low={health < 35 || undefined}
      data-flash={flash?.kind}
      data-open={details || undefined}
      role="status"
      aria-label={`Health ${hp} of 100`}
    >
      {(!compact || !engine || !player || !danger) && hearts}
      {engine && player && danger && <>
        <button className="survival-toggle" aria-expanded={details} aria-label="Body and danger" onClick={() => setDetails(!details)}>
          {compact && hearts}
          {bodySigns(engine).map((s) => (
            <span className="pip" key={s.id} data-warn={s.warn || undefined} data-alarm={s.alarm || undefined}><s.Icon size={13} /><span>{s.label}</span></span>
          ))}
          <ChevronDown className="survival-chevron" size={13} />
        </button>
        {details && <div className="survival-details" role="region" aria-label="Body and danger details">
          <p>{bodySummary(engine.state, engine.world.pack.setting)}</p>
          {onCare && engine.careOptions().filter((o) => o.fits).map((o) => <div className="care-option" key={o.treatment}><button disabled={!!o.unavailable} onClick={() => onCare(o.command)}>{o.label} · {o.minutes}m{o.coin ? ` · ${o.coin} coins` : ""}</button><small>{o.unavailable ?? o.note}</small></div>)}
          <p>{dangerSummary(danger)}</p>
          {engine.nearbyDanger().filter((d) => d.level !== danger.level).map((d) =>
            <p key={d.bearing}>To the {d.bearing}: {(DANGER_LABEL[d.level] ?? d.level).toLowerCase()}. {d.reasons.join("; ")}</p>)}
        </div>}
      </>}
    </div>
  );
}

const DANGER_LABEL: Record<string, string> = { low: "Safe", raised: "Uneasy", high: "Danger", immediate: "In danger" };
const HEARTS = [0, 1, 2, 3, 4];
// 7x6 pixel heart; each container holds 20 health, filled in quarters.
const HEART_PATH = "M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z";

function HeartContainer({ fill }: { fill: number }) {
  const q = Math.ceil(fill * 4) / 4;
  return (
    <svg className="heart" viewBox="0 0 7 6" data-empty={q === 0 || undefined}>
      <path d={HEART_PATH} className="heart-empty" />
      <path d={HEART_PATH} className="heart-full" style={{ clipPath: `inset(0 ${100 - q * 100}% 0 0)` }} />
    </svg>
  );
}

/** A gain slides in, shows the bar move, and leaves. A new level stays longer
 * and says what it is worth. */
export function SkillToast({
  gains,
  onOpen,
}: {
  gains: readonly SkillGain[];
  onOpen: () => void;
}) {
  const seen = useRef(gains.at(-1)?.serial ?? 0);
  const [shown, setShown] = useState<SkillGain>();
  const latest = gains.at(-1);
  useEffect(() => {
    // A new map is a new engine, and its count starts again.
    if (!latest) seen.current = 0;
    if (!latest || latest.serial <= seen.current) return;
    // A level-up is not pushed off screen by the next ordinary gain.
    const fresh = gains.filter((g) => g.serial > seen.current);
    seen.current = latest.serial;
    const pick = fresh.find((g) => g.level !== undefined) ?? latest;
    setShown((now) =>
      now?.level !== undefined && pick.level === undefined ? now : pick,
    );
  }, [latest, gains]);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(
      () => setShown(undefined),
      shown.level !== undefined ? 5200 : 2200,
    );
    return () => clearTimeout(t);
  }, [shown]);
  if (!shown) return null;
  const def = SKILLS[shown.skill];
  const Icon = ICONS[shown.skill];
  const { level } = progress(shown.xp);
  return (
    <button
      key={shown.serial}
      className="skill-toast"
      data-level-up={shown.level !== undefined || undefined}
      onClick={onOpen}
    >
      <span className="skill-icon">
        <Icon size={shown.level !== undefined ? 20 : 15} />
      </span>
      <span className="skill-toast-body">
        {shown.level !== undefined ? (
          <>
            <small>
              {def.name} · level {shown.level}
            </small>
            <strong>{rankOf(shown.level)}</strong>
            <em>{def.perk(shown.level)}</em>
          </>
        ) : (
          <small>
            {def.name} {level} <b>+{Math.max(1, Math.round(shown.amount))}</b>
          </small>
        )}
        <Pips xp={shown.xp} />
      </span>
    </button>
  );
}

export type Pick = { skill: SkillId; tier: Tier; options: TechniqueId[] };


function XpBar({ xp }: { xp: number }) {
  const { level, into, span } = progress(xp);
  const fill = level >= MAX_LEVEL ? 1 : into / span;
  return (
    <span className="skill-bar" aria-hidden="true">
      <i style={{ width: `${Math.round(fill * 100)}%` }} />
    </span>
  );
}

/** One pip per milestone: chosen, waiting to be chosen, or ahead. */
function Milestones({
  skill,
  level,
  known,
  pending,
}: {
  skill: SkillId;
  level: number;
  known: readonly TechniqueId[];
  pending: readonly Pick[];
}) {
  return (
    <span className="skill-milestones" aria-hidden="true">
      {TIERS.map((tier) => (
        <i
          key={tier}
          data-state={
            optionsAt(skill, tier).some((id) => known.includes(id))
              ? "chosen"
              : pending.some((p) => p.skill === skill && p.tier === tier)
                ? "waiting"
                : level >= tier
                  ? "reached"
                  : undefined
          }
        />
      ))}
    </span>
  );
}

/** The sidebar tab: every skill at a glance, and the way into the full view. */
export function SkillsPanel({
  skills,
  work,
  known,
  pending,
  onOpen,
}: {
  skills: Skills;
  /** What the character sheet calls abilities: the trade they arrived with. */
  work?: readonly { label: string; rank: number }[];
  known: readonly TechniqueId[];
  pending: readonly Pick[];
  onOpen: (skill?: SkillId) => void;
}) {
  const level = (id: SkillId) => progress(skills[id] ?? 0).level;
  return (
    <div className="skills-panel">
      {!!work?.length && (
        <section aria-label="Your work" data-group="Work">
          <h3>Your work</h3>
          {work.map((w) => (
            <p key={w.label} className="skill-work">
              <span>{w.label}</span>
              <b aria-label={`${w.rank} of 3`}>{"◆".repeat(w.rank)}<i>{"◆".repeat(3 - w.rank)}</i></b>
            </p>
          ))}
        </section>
      )}
      {GROUPS.map((group) => {
        // What is practised leads its group.
        const rows = skillIds
          .filter((id) => SKILLS[id].group === group)
          .sort((a, b) => level(b) - level(a));
        return (
        <section key={group} aria-label={group} data-group={group}>
          <h3>{group}</h3>
          {rows.map((id) => {
              const Icon = ICONS[id];
              const xp = skills[id] ?? 0;
              const level = progress(xp).level;
              return (
                <button
                  key={id}
                  className="skill-row"
                  data-untried={level === 0 || undefined}
                  data-waiting={
                    pending.some((p) => p.skill === id) || undefined
                  }
                  onClick={() => onOpen(id)}
                >
                  <span className="skill-icon">
                    <Icon size={15} />
                  </span>
                  <span className="skill-name">{SKILLS[id].name}</span>
                  <span className="skill-level">{level}</span>
                  <Milestones
                    skill={id}
                    level={level}
                    known={known}
                    pending={pending}
                  />
                  <XpBar xp={xp} />
                </button>
              );
            })}
        </section>
        );
      })}
      <button className="skills-more" onClick={() => onOpen()}>
        See all skills ›
      </button>
    </div>
  );
}

/** What the player reads on coming round. */
type Setback = { serial: number; kicker: string; title: string; text: string; lines?: string[]; injury?: string };

/** Where on the little figure each part is: [x, y] cells of a 7 by 13 body. */
const HURT_AT: Record<InjuryPart, readonly (readonly [number, number])[]> = {
  head: [[3, 0], [2, 1], [3, 1], [4, 1]],
  face: [[2, 1], [3, 1], [4, 1]],
  arm: [[0, 4], [0, 5], [0, 6]],
  hand: [[0, 7]],
  ribs: [[2, 4], [3, 4], [4, 4], [2, 5], [4, 5]],
  leg: [[2, 9], [2, 10], [2, 11], [2, 12]],
  skin: [[3, 5], [4, 6], [2, 7], [5, 4]],
};
const FIGURE = ["  ###  ", " ##### ", "  ###  ", " ##### ", "#######", "# ### #", "# ### #", "# ### #", "  # #  ", "  # #  ", "  # #  ", "  # #  ", " ## ## "];

/** A body in a few squares, the hurt part beating red. */
function HurtFigure({ part }: { part: InjuryPart }) {
  const hurt = new Set(HURT_AT[part].map(([x, y]) => `${x},${y}`));
  return (
    <svg className="hurt-figure" viewBox="0 0 7 13" width={42} height={78} shapeRendering="crispEdges" aria-hidden>
      {FIGURE.flatMap((row, y) => [...row].map((c, x) => c === "#" && (
        <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} className={hurt.has(`${x},${y}`) ? "hurt" : undefined} />
      )))}
    </svg>
  );
}

/** Coming round after a beating or a drowning, or the card after a bad
 * injury: what happened, and what it means now. */
export function SetbackCard({
  setback,
  dismissed: controlledDismissed,
  onDismiss,
}: {
  setback?: Setback;
  dismissed?: number;
  onDismiss?: (serial: number) => void;
}) {
  const [localDismissed, setLocalDismissed] = useState(setback?.serial ?? 0);
  const dismissed = controlledDismissed ?? localDismissed;
  const dismiss = (next: number) => {
    setLocalDismissed(next);
    onDismiss?.(next);
  };
  // Behind an injury the card waits out the scene; a key pressed then must not close it unseen.
  const [shown, setShown] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const serial = setback?.serial ?? 0;
  useEffect(() => {
    const t = setTimeout(() => setShown(serial), INJURY_SCENE_MS + 500);
    return () => clearTimeout(t);
  }, [serial]);
  const open = !!setback && setback.serial > dismissed;
  const scene = setback?.kicker === "INJURED";
  const ready = open && (!scene || shown === setback!.serial);
  useEffect(() => {
    if (!open) return;
    (ready ? panel.current?.querySelector<HTMLElement>("button:not(:disabled)") ?? panel.current : panel.current)?.focus({ preventScroll: true });
  }, [open, ready, serial]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        if (ready && !e.repeat && setback) dismiss(setback.serial);
      } else if (e.key === "Tab") {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [open, ready, setback]);
  if (!open || !setback) return null;
  const def = injuryDef(setback.injury);
  return createPortal(
    <div
      ref={panel}
      tabIndex={-1}
      className={`collapse-notice${scene ? " injury-card" : ""}`}
      role="alertdialog"
      aria-modal="true"
      aria-label={setback.title}
      data-modal="true"
      onKeyDown={(e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.stopPropagation(); e.nativeEvent.stopPropagation(); } }}
    >
      <div>
        <small>{setback.kicker}</small>
        {def && <HurtFigure part={def.part} />}
        <h2>{setback.title}</h2>
        <p>{setback.text}</p>
        {setback.lines && (
          <ul className="injury-lines">
            {setback.lines.map((line) => <li key={line}>{line}</li>)}
          </ul>
        )}
        {ready && (
          <button autoFocus onClick={() => dismiss(setback.serial)}>
            {scene ? "Carry on" : "Get up"}
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
