import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { Check, Coins, HeartCrack, Hourglass, TrendingDown, TrendingUp, UserRound, X } from "lucide-react";
import { createPortal } from "react-dom";
import { CharacterSprite, npcFacing } from "./CharacterSprite";
import { Likeness } from "./Likeness";
import { formatHistoricalYear } from "../core/calendar";
import { seasonFor } from "../core/season";
import { sexOf } from "../core/brief";
import { kinOf } from "../core/kin";
import { plotKnown, plotLine, plotRoleKnown, plotTemplate, type PlotCard as Card } from "../core/plot";
import { settlementName, type IntroSpan } from "../core/intro";
import type { Actor } from "../core/types";
import type { PlotLook } from "../content/plots/types";
import type { TaskLore } from "../content/task-lore/types";
import { gameAudio } from "../audio/director";
import { improved } from "../audio/soundscape";
import { nextPhrase, spoken } from "../audio/speech";
import { tongueAt } from "../audio/tongues";
import { talkerOf } from "../audio/voices";
import { drawEmblem, EMBLEM_H, EMBLEM_W } from "./plot-emblems";
import { patternFor } from "./culture-theme";
import type { Runtime } from "../runtime/session";
import { dialogueTurn } from "../narrator/dialogue";
import "./plot-card.css";

/** Which dress the story cards wear: the framed slate, or the first pixel card. */
export type StoryLook = "framed" | "pixel";
/** What someone says is worn plain in the New interface; the full story cards keep the look chosen for them. */
export type SpeechLook = StoryLook | "new";
export const STORY_LOOK_KEY = "uhs.storyCards";

/** A life with no plot gets first light over the hills, in the game's own blues. */
const DAWN: PlotLook = {
  emblem: "dawn",
  palette: { ink: "#0c1226", fill: "#1b2547", edge: "#7a5c34", light: "#eee8dc", accent: "#e3b455" },
};
const KIN: Record<string, [string, string, string]> = {
  partner: ["wife", "husband", "partner"],
  child: ["daughter", "son", "child"],
  parent: ["mother", "father", "parent"],
  sibling: ["sister", "brother", "sibling"],
};
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Emblem({ look, marks, ending }: { look: PlotLook; marks: number; ending?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const start = performance.now();
    let frame = 0, wait = 0;
    const draw = (now: number) => {
      const t = still() ? 1e5 : now - start;
      drawEmblem(ctx, look, t, { marks, ending });
      if (still()) return;
      // Past the opening only the flame moves, and it needs a few frames a second.
      if (t < 5000) frame = requestAnimationFrame(draw);
      else wait = window.setTimeout(() => (frame = requestAnimationFrame(draw)), 110);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(wait);
    };
  }, [look, marks, ending]);
  return <canvas ref={ref} className="plot-emblem" width={EMBLEM_W} height={EMBLEM_H} aria-hidden="true" />;
}

/** The card's title in Silkscreen, cream over pale blue, a navy block under
 * it, at native pixels. */
function Wordmark({ text }: { text: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [pick, setPick] = useState(0);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const bump = () => setPick((n) => n + 1);
    window.addEventListener("fontpick", bump);
    return () => window.removeEventListener("fontpick", bump);
  }, []);
  useEffect(() => {
    let live = true;
    // The dev font picker can swap the face; Rye is drawn condensed, pixel faces are not.
    const root = getComputedStyle(document.documentElement);
    const face = root.getPropertyValue("--wordmark").trim() || "Silkscreen";
    const squeeze = Number(root.getPropertyValue("--wordmark-squeeze")) || 1;
    // Silkscreen sits on an 8px grid and its lower case is already small capitals.
    const pixel = squeeze === 1, H = pixel ? 16 : 22;
    const font = (px: number) => `${px}px ${face}`;
    void document.fonts.load(font(H)).catch(() => {}).then(() => {
      const c = ref.current;
      if (!live || !c) return;
      // Small capitals: each word's first letter full height, the rest smaller.
      const parts = pixel ? [{ t: text, px: H }] : text.split(" ").flatMap((word, i) => [
        ...(i ? [{ t: " ", px: Math.round(H * 0.8) }] : []),
        { t: word.charAt(0).toUpperCase(), px: H },
        { t: word.slice(1).toUpperCase(), px: Math.round(H * 0.8) },
      ]);
      const ink = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const width = parts.reduce((w, p) => ((ink.font = font(p.px)), w + ink.measureText(p.t).width + 0.6), 0);
      const W = Math.ceil(width * squeeze) + 6, HT = H + 7;
      ink.canvas.width = W;
      ink.canvas.height = HT;
      ink.scale(squeeze, 1);
      ink.fillStyle = "#fff";
      let at = 2 / squeeze;
      for (const p of parts) {
        ink.font = font(p.px);
        ink.fillText(p.t, at, H + 1);
        at += ink.measureText(p.t).width + 0.6;
      }
      const mask = ink.getImageData(0, 0, W, HT).data;
      const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < HT && mask[(y * W + x) * 4 + 3] > 100;
      c.width = W;
      c.height = HT;
      const ctx = c.getContext("2d")!;
      const out = ctx.createImageData(W, HT);
      const put = (x: number, y: number, rgb: number[]) => out.data.set([...rgb, 255], (y * W + x) * 4);
      for (let y = 0; y < HT; y++)
        for (let x = 0; x < W; x++) {
          if (on(x, y)) put(x, y, y < H * 0.55 ? [241, 234, 215] : [201, 208, 222]);
          else if (on(x, y - 1) || on(x, y - 2) || on(x, y - 3)) put(x, y, [44, 47, 110]);
          else if (on(x - 1, y) || on(x + 1, y) || on(x, y + 1)) put(x, y, [22, 24, 46]);
        }
      ctx.putImageData(out, 0, 0);
      c.style.width = `${W * 2}px`;
    });
    return () => {
      live = false;
    };
  }, [text, pick]);
  return (
    <h1 className="plot-title">
      <canvas ref={ref} aria-hidden="true" />
      <span className="visually-hidden">{text}</span>
    </h1>
  );
}

// A pointing hand at native pixels: X outline, W glove, s its shade.
const HAND = [
  "...XXXXX......",
  "..XWWWWWXXXXX.",
  "XXWWWWWWWWWWWX",
  "XsWWWWWWXXXXX.",
  "XsWWWWWWWX....",
  "XsWWWWWWX.....",
  "XXsWWWWWX.....",
  "..XssssX......",
  "...XXXX.......",
];
// The sun on the horizon, for a goal with a deadline.
const SUN = ["......X......", "..X.......X..", "....XXXXX....", "...XXXXXXX...", "XX.XXXXXXX.XX", "..XXXXXXXXX..", "XXXXXXXXXXXXX"];

function Pixels({ rows, className, size }: { rows: string[]; className: string; size: [number, number] }) {
  return (
    <svg className={className} viewBox={`0 0 ${rows[0].length} ${rows.length}`} width={size[0]} height={size[1]} aria-hidden="true" shapeRendering="crispEdges">
      {rows.flatMap((row, y) => [...row].flatMap((c, x) =>
        c === "." ? [] : [<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className={`px-${c}`} />]))}
    </svg>
  );
}

/** Choices as a menu of words with the hand beside the one in play, the way
 * the old console games asked. The first `primary` choice takes focus. */
export function Choices({ items, focus }: {
  items: { label: string; pick: () => void; primary?: boolean; note?: string; odds?: number; unavailable?: string; /** The key that does the same. */ press?: string }[];
  focus: React.RefObject<HTMLButtonElement | null>;
}) {
  const first = Math.max(0, items.findIndex((i) => i.primary));
  const [on, setOn] = useState(first);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <div
      className="plot-choices"
      role="group"
      onKeyDown={(e) => {
        const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        e.stopPropagation();
        refs.current[(on + step + items.length) % items.length]?.focus();
      }}
    >
      {items.map((item, i) => (
        <button
          key={item.label}
          ref={(el) => {
            refs.current[i] = el;
            if (i === first) focus.current = el;
          }}
          className="plot-choice"
          data-on={i === on || undefined}
          onMouseEnter={() => setOn(i)}
          onFocus={() => setOn(i)}
          onClick={item.unavailable ? undefined : () => { void gameAudio()?.interfaceSound("commit"); item.pick(); }}
          aria-disabled={item.unavailable ? true : undefined}
          data-unavailable={item.unavailable ? true : undefined}
          title={item.odds === undefined ? undefined : `${Math.round(item.odds * 100)}%`}
        >
          {i === on && <Pixels rows={HAND} className="plot-hand" size={[28, 18]} />}
          {item.label}
          {(item.unavailable ?? item.note) && <small className="plot-choice-note">{item.unavailable ?? item.note}</small>}
          {item.press && <kbd>{item.press}</kbd>}
        </button>
      ))}
    </div>
  );
}

const hours = (minutes: number) => (minutes < 60 ? `${minutes}m` : `${Math.round((minutes / 60) * 2) / 2}h`.replace(".5", "½"));
const signed = (n: number) => (n > 0 ? `+${n}` : `\u2212${-n}`);

/** The chance of a roll as a small pie, the number beside it. */
function Odds({ p }: { p: number }) {
  const a = p * Math.PI * 2, x = 7 + 6 * Math.sin(a), y = 7 - 6 * Math.cos(a);
  return (
    <span className="work-odds" title={`${Math.round(p * 100)}% chance`}>
      <svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true">
        <circle cx="7" cy="7" r="6" className="work-odds-bg" />
        {p >= 0.995 ? <circle cx="7" cy="7" r="6" /> : <path d={`M7 7 L7 1 A6 6 0 ${p > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`} />}
      </svg>
      {Math.round(p * 100)}%
    </span>
  );
}

type WorkChoice = NonNullable<Card["choose"]>["choices"][number];
/** A work card's answers: numbered, nothing chosen until a key or a click,
 * and not at all for a moment after the text has finished. */
function WorkChoices({ choices, ready, leaving, panel, onPick, onLater }: { choices: WorkChoice[]; ready: boolean; leaving?: boolean; panel: RefObject<HTMLElement | null>; onPick: (index: number) => void; onLater?: () => void }) {
  const [armed, setArmed] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => setArmed(true), 450);
    return () => window.clearTimeout(t);
  }, [ready]);
  useEffect(() => {
    if (!armed || leaving || cardKeyBlocked(document.activeElement, panel.current)) return;
    const active = document.activeElement as HTMLElement | null;
    if (!active || active === document.body || active === panel.current || !panel.current?.contains(active))
      list.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  }, [armed, leaving, panel]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const c = choices[Number(e.key) - 1];
      if (!armed || leaving || e.repeat || !c || c.unavailable || cardKeyBlocked(e.target, panel.current)) return;
      e.preventDefault();
      e.stopPropagation();
      onPick(c.index);
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });
  return (
    <ol ref={list} className="work-choices" data-armed={armed || undefined}>
      {choices.map((c, i) => (
        <li key={c.index}>
          <button disabled={!armed || !!c.unavailable} data-unavailable={c.unavailable ? true : undefined} onClick={() => onPick(c.index)}>
            <kbd>{i + 1}</kbd>
            <span className="work-choice-text">
              {c.label}
              {(c.unavailable ?? c.note) && <small>{c.unavailable ?? c.note}</small>}
            </span>
            <span className="work-choice-meta">
              {c.minutes ? <span><Hourglass size={11} />{hours(c.minutes)}</span> : null}
              {c.coin ? <span><Coins size={11} />{signed(c.coin)}</span> : null}
              {c.odds !== undefined && <Odds p={c.odds} />}
            </span>
          </button>
        </li>
      ))}
      {onLater && <li><button disabled={!armed} onClick={onLater}><kbd>Esc</kbd><span>Later</span></button></li>}
    </ol>
  );
}

type Outcome = NonNullable<Runtime["engine"]["lastChoice"]>;
/** What an answer changed, as small marks. */
function Changes({ changes }: { changes: Outcome["changes"] }) {
  const money = changes.filter((c) => c.kind === "coin" || c.kind === "pay").reduce((n, c) => n + c.delta, 0);
  const marks: { key: string; good: boolean; icon: ReactNode; text?: string; title: string }[] = [];
  for (const c of changes) {
    if (c.kind === "time") marks.push({ key: "time", good: c.delta < 0, icon: <Hourglass size={12} />, text: hours(Math.abs(c.delta)), title: "Time spent" });
    if (c.kind === "day") marks.push({ key: "day", good: c.delta > 0, icon: c.delta > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />, title: c.delta > 0 ? "The work goes better" : "The work goes worse" });
    if (c.kind === "regard") marks.push({ key: "regard", good: c.delta > 0, icon: <UserRound size={12} />, text: `${c.who ?? ""} ${c.delta > 0 ? "\u2191" : "\u2193"}`, title: c.delta > 0 ? "They think better of you" : "They think worse of you" });
    if (c.kind === "hurt") marks.push({ key: "hurt", good: false, icon: <HeartCrack size={12} />, title: "Hurt" });
  }
  if (money) marks.push({ key: "money", good: money > 0, icon: <Coins size={12} />, text: signed(money), title: "Money" });
  if (!marks.length) return null;
  return (
    <div className="work-changes">
      {marks.map((m) => <span key={m.key} data-good={m.good || undefined} title={m.title}>{m.icon}{m.text}</span>)}
    </div>
  );
}

/** Text that types itself out with a voice under it; a press finishes it. */
function useTyped(text: string, onPhrase?: (seconds: number, ends: string) => void) {
  const [shown, setShown] = useState(() => (still() ? text.length : 0));
  const spokenTo = useRef(0);
  const voiced = !!onPhrase && improved("speech");
  useEffect(() => () => { if (voiced) gameAudio()?.quiet(); }, [voiced]);
  useEffect(() => {
    if (shown >= text.length) return;
    const id = window.setTimeout(() => {
      setShown((n) => n + 1);
      const said = voiced && nextPhrase(text, shown, spokenTo.current);
      if (said) {
        spokenTo.current = shown + said.length;
        onPhrase((said.length * 29) / 1000, said.ends);
      } else if (!voiced && shown % 3 === 0 && /\w/.test(text[shown])) void gameAudio()?.event("blip");
    }, /[,.;:?!”]/.test(text[shown - 1] ?? "") ? 170 : 26);
    return () => window.clearTimeout(id);
  }, [shown, text]);
  return [text.slice(0, shown), shown >= text.length, () => { if (voiced) gameAudio()?.quiet(); setShown(text.length); }] as const;
}

/** The wooden frame of the framed look: four stepped rims, outermost first. */
export function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="pf">
      <div className="pf-lit">
        <div className="pf-wood">
          <div className="pf-dark">
            <div className="pf-body">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** What a line is written on. */
export function Board({ look, children }: { look: SpeechLook; children: ReactNode }) {
  return look === "framed" ? <Frame>{children}</Frame> : <div className={look === "new" ? "speech-slab" : "plot-frame"}>{children}</div>;
}

type Asked = { span: IntroSpan; x: number; y: number };

/** What a named person or a glossed term is, under the word that named it. */
function Ask({ runtime, asked }: { runtime: Runtime; asked: Asked }) {
  const s = runtime.engine.state, plot = s.plot;
  const a = asked.span.ref ? s.actors.find((x) => x.id === asked.span.ref) : undefined;
  const role = plot && a && plotRoleKnown(plot, a.id) && Object.entries(plot.cast).find(([, id]) => id === a.id)?.[0];
  const kin = a && kinOf(s).find((k) => k.actor.id === a.id);
  const sex = a && sexOf(a);
  const line = role ? plotLine(plot!, `cast-${role}`)
    : kin ? `Your ${KIN[kin.kind][sex === "female" ? 0 : sex === "male" ? 1 : 2]}.` : asked.span.note;
  return (
    <div className="plot-ask" data-mark={asked.span.mark} style={{ left: asked.x, top: asked.y }} role="note">
      {a && (
        <div className="plot-ask-face">
          <CharacterSprite appearance={runtime.appearanceFor(a)} age={a.age} portrait facing={npcFacing(a.id)} />
        </div>
      )}
      <div>
        <strong>{a?.name ?? asked.span.text}</strong>
        {a && <small>{a.role}{a.age === undefined ? "" : `, ${a.age}`}</small>}
        {line && <p>{line}</p>}
      </div>
    </div>
  );
}

function Prose({ body, uncommon, selected, onAsk }: {
  body: IntroSpan[][];
  uncommon?: string;
  selected?: IntroSpan;
  onAsk: (span: IntroSpan, at: HTMLElement) => void;
}) {
  return (
    <div className="plot-prose">
      {body.map((p, i) => (
        <p key={i}>
          {p.map((span, j) =>
            span.ref || span.note ? (
              <button key={j} type="button" className="plot-ref" data-mark={span.mark} aria-expanded={selected === span} onClick={(e) => onAsk(span, e.currentTarget)}>
                {span.text}
              </button>
            ) : (
              span.text
            ))}
        </p>
      ))}
      {uncommon && <p className="plot-uncommon">{uncommon}</p>}
    </div>
  );
}

/** The goal, with its deadline picked out. */
function Goal({ aim, due, people = [], selected, onAsk }: {
  aim: string;
  due?: string;
  people?: Actor[];
  selected?: IntroSpan;
  onAsk?: (span: IntroSpan, at: HTMLElement) => void;
}) {
  const at = due ? aim.lastIndexOf(due) : -1;
  const named = people.filter((a) => a.name && aim.includes(a.name));
  const linked = (text: string) => !onAsk || !named.length ? text
    : text.split(new RegExp(`(${named.map((a) => a.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`)).map((part, i) => {
      const who = named.find((a) => a.name === part);
      if (!who) return part;
      const span = selected?.ref === who.id ? selected : { text: part, ref: who.id, mark: "person" as const };
      return <button key={i} type="button" className="plot-ref" data-mark={span.mark} aria-expanded={selected === span} onClick={(e) => onAsk(span, e.currentTarget)}>{part}</button>;
    });
  return (
    <p className="plot-goal">
      {at < 0 ? linked(aim) : <>{linked(aim.slice(0, at))}<em>{due}</em>{linked(aim.slice(at + due!.length))}</>}
    </p>
  );
}

/** The plot's palette as the CSS variables the frames are drawn in. */
export function plotColours(runtime: Runtime) {
  const plot = runtime.engine.state.plot;
  const look = (plot && plotKnown(plot) && plotTemplate(plot)?.look) || DAWN;
  return {
    "--ink": look.palette.ink,
    "--fill": look.palette.fill,
    "--edge": look.palette.edge,
    "--light": look.palette.light,
    "--accent": look.palette.accent,
    "--culture-pattern": patternFor(runtime.engine.world.pack.setting?.culture),
  } as CSSProperties;
}

function cardKeyBlocked(target: EventTarget | null, panel: HTMLElement | null) {
  const el = target as { tagName?: string; isContentEditable?: boolean } | null;
  if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable))
    return true;
  if (!panel || typeof document === "undefined") return false;
  const modals = [...document.querySelectorAll<HTMLElement>('[data-modal="true"]')];
  if (!modals.length) return false;
  const host = panel.closest<HTMLElement>('[data-modal="true"]') ?? panel;
  const zOf = (node: HTMLElement) => {
    const z = Number(getComputedStyle(node).zIndex);
    return Number.isFinite(z) ? z : 0;
  };
  const top = modals.reduce((best, cur) => (zOf(cur) >= zOf(best) ? cur : best));
  return top !== host && !host.contains(top);
}

export function cardCloseGate(
  onClose: () => void,
  schedule = (fn: () => void, ms: number) => window.setTimeout(fn, ms),
  cancel = (id: number) => window.clearTimeout(id),
) {
  let closed = false, timer: number | undefined, pending: (() => void) | undefined;
  const finish = (then?: () => void) => {
    if (closed) return;
    closed = true;
    onClose();
    then?.();
  };
  return {
    get closed() { return closed; },
    now(then?: () => void) { finish(then); },
    later(ms: number, then?: () => void) {
      if (closed || timer !== undefined) return false;
      pending = then;
      timer = schedule(() => {
        timer = undefined;
        const next = pending;
        pending = undefined;
        finish(next);
      }, ms);
      return true;
    },
    flush() {
      if (timer === undefined) return;
      cancel(timer);
      timer = undefined;
      const next = pending;
      pending = undefined;
      finish(next);
    },
  };
}

export function PlotCard({ runtime, card, look: dress, fresh, solid = false, onLook, onAnswer, onClose }: {
  runtime: Runtime;
  card: Card;
  look: StoryLook;
  /** The New interface, and whether faces are the 3D view's. */
  fresh?: boolean;
  solid?: boolean;
  /** Points the camera at someone, or back at the player with none. */
  onLook: (id?: string) => void;
  /** Opens the conversation with whoever just spoke. */
  onAnswer: (id: string, line: string) => void;
  onClose: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const [asked, setAsked] = useState<Asked>();
  const [outcome, setOutcome] = useState<Outcome>();
  const begin = useRef<HTMLButtonElement>(null);
  const section = useRef<HTMLElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const sounded = useRef<Card | undefined>(undefined);
  const callbacks = useRef({ onLook, onClose });
  callbacks.current = { onLook, onClose };
  const gate = useRef<ReturnType<typeof cardCloseGate> | undefined>(undefined);
  gate.current ??= cardCloseGate(() => callbacks.current.onClose());
  const withdrawnRef = useRef(false);
  const plot = runtime.engine.state.plot;
  const look = (plot && plotKnown(plot) && plotTemplate(plot)?.look) || DAWN;
  const setting = runtime.engine.world.pack.setting;
  const colours = plotColours(runtime), speech: SpeechLook = fresh ? "new" : dress;
  const season = setting && seasonFor(setting.climate, setting.season, runtime.engine.state.clock).label.toLowerCase();
  const name = settlementName(runtime.engine.world.pack.name);
  const when = setting ? `${season ? `${season}, ` : ""}${formatHistoricalYear(setting.year)}` : "";
  // A card titled with the place need not name it twice.
  const where = setting ? (card.title === name ? when.charAt(0).toUpperCase() + when.slice(1) : `${name} · ${when}`) : "";
  const speaker = card.speaker ? runtime.engine.state.actors.find((a) => a.id === card.speaker) : undefined;
  const help = card.choose?.card.startsWith("help:");
  const withdrawn = help && !outcome && !leaving && !runtime.canShowCard(card);
  withdrawnRef.current = !!withdrawn;
  useEffect(() => {
    if (!withdrawn && outcome) begin.current?.focus({ preventScroll: true });
  }, [withdrawn, outcome]);
  useEffect(() => {
    if (!withdrawn && sounded.current !== card) {
      sounded.current = card;
      void gameAudio()?.interfaceSound("card");
    }
  }, [card, withdrawn]);
  useEffect(() => {
    if (withdrawn) {
      callbacks.current.onLook();
      gate.current!.now();
    }
  }, [withdrawn]);
  useEffect(() => () => gate.current!.flush(), []);
  // Helping someone at their work: what was written about that work, here and then.
  const [lore, setLore] = useState<TaskLore>();
  useEffect(() => {
    if (withdrawn || !speaker || !card.choose?.card.startsWith("help:")) return;
    let live = true;
    void import("./task-view").then((m) => live && setLore(m.workLore(runtime, speaker)));
    return () => { live = false; };
  }, [runtime, speaker, card, withdrawn]);
  // Someone walking up with a demand says it in their own words, about what is in front of them;
  // the written line is the fallback and holds the facts.
  const approached = (() => {
    const ap = runtime.engine.approacher;
    return !!speaker && ap?.id === speaker.id && runtime.engine.state.clock < ap.until;
  })();
  const tailor = !withdrawn && card.kind === "speech" && approached;
  const [line, setLine] = useState(tailor ? "" : card.text);
  // Why the written line is standing in for their own words, when it is.
  const [written, setWritten] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!tailor) return;
    const controller = new AbortController();
    const late = window.setTimeout(() => { controller.abort(); setLine(card.text); setWritten("They took too long to answer."); }, 5000);
    const situation = `You have walked up to the player to say this, in substance: “${card.text}” Say it now in your own words, one or two sentences, keeping every fact: names, amounts, the deadline. If something in front of you is striking (what they are carrying and whose it is, where you are, how they look), react to that first, then make your demand.`;
    void dialogueTurn(runtime, speaker!.id, "", [], controller.signal, false, situation).then((result) => {
      if (controller.signal.aborted) return;
      window.clearTimeout(late);
      const own = result.error ? "" : result.text?.trim();
      const said = own || card.text;
      const ap = runtime.engine.approacher;
      if (ap?.id === speaker!.id) ap.situation = `You have just walked up to the player and said: “${said}” You want an answer.`;
      setLine(said);
      setWritten(own ? "" : result.error ?? "The conversation is unavailable.");
    });
    return () => { window.clearTimeout(late); controller.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);
  const home = runtime.engine.world.pack.setting;
  const [typed, typedAll, finish] = useTyped(card.kind === "speech" || card.kind === "turn" ? line : "",
    speaker && card.kind === "speech" ? (seconds, ends) => void gameAudio()?.speak(spoken(tongueAt(home?.lon, home?.lat, home?.year), talkerOf(speaker), seconds, ends)) : undefined);
  const done = typedAll && (!tailor || !!line);
  const close = (then?: () => void) => {
    if (leaving || gate.current!.closed) return;
    setLeaving(true);
    onLook();
    gate.current!.later(still() ? 0 : 180, then);
  };
  const ask = (span: IntroSpan, at: HTMLElement) => {
    if (asked?.span === span) return setAsked(undefined);
    const area = reader.current ?? section.current!;
    const box = area.getBoundingClientRect(), r = at.getBoundingClientRect();
    setAsked({ span, x: Math.max(8, Math.min(r.left - box.left, box.width - 288)),
      y: reader.current ? Math.max(area.scrollTop + 8, Math.min(r.bottom - box.top + area.scrollTop + 6, area.scrollTop + area.clientHeight - 208)) : r.bottom - box.top + 6 });
    if (span.ref) onLook(span.ref);
  };
  useEffect(() => {
    if (withdrawnRef.current) return;
    const previous = document.activeElement as HTMLElement | null;
    const page = reader.current;
    const start = fresh && page && page.scrollHeight > page.clientHeight ? page : begin.current ?? section.current;
    start?.focus({ preventScroll: true });
    onLook(card.focus ?? card.speaker);
    return () => {
      const active = document.activeElement;
      if (!active || active === document.body) {
        const target = previous?.isConnected && previous !== document.body
          ? previous
          : document.querySelector<HTMLElement>(".game-container");
        target?.focus({ preventScroll: true });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (withdrawn || cardKeyBlocked(e.target, section.current)) return;
      if (leaving) {
        if (e.key === "Tab" || (!e.metaKey && !e.ctrlKey && !e.altKey && (e.key === "Enter" || e.key === " " || e.key === "Escape"))) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }
      if (e.key === "Tab" && section.current) {
        const controls = [...section.current.querySelectorAll<HTMLElement>('button:not(:disabled), summary, a[href], [tabindex="0"]')]
          .filter((el) => el.getClientRects().length);
        if (!controls.length) {
          e.preventDefault();
          section.current.focus({ preventScroll: true });
          return;
        }
        const first = controls[0], last = controls.at(-1)!;
        const active = document.activeElement as HTMLElement | null;
        if (!active || !section.current.contains(active) || active === section.current) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus({ preventScroll: !fresh });
        } else if (e.shiftKey && active === first) { e.preventDefault(); last.focus({ preventScroll: !fresh }); }
        else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus({ preventScroll: !fresh }); }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        if (!e.repeat) asked ? setAsked(undefined) : close();
      } else if (!done && (e.key === "Enter" || e.key === " ")) {
        if (!e.repeat) finish();
      } else if (done && (e.key === "Enter" || e.key === " ") && begin.current && (outcome || !card.choose)) {
        const target = e.target as HTMLElement | null;
        if (target?.closest?.("summary, a[href]")) return;
        const button = target?.closest?.("button");
        if (button && button !== begin.current) {
          if (!e.repeat) return;
        } else if (!e.repeat) {
          begin.current.click();
        }
      }
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    const away = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.(".plot-ask, .plot-ref")) setAsked(undefined);
    };
    window.addEventListener("keydown", key, true);
    window.addEventListener("mousedown", away);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("mousedown", away);
    };
  });

  if (withdrawn) return null;
  if (card.kind === "speech" || card.kind === "turn") {
    const moment = card.moment && (
      <div className="plot-scene">
        <Emblem look={look} marks={Math.max(1, Math.min(15, plot?.total ?? 5))} ending={card.moment} />
      </div>
    );
    const body = (
      <>
        {speaker && (
          <div className="plot-portrait">
            <Likeness appearance={runtime.appearanceFor(speaker)} age={speaker.age} id={speaker.id} solid={solid} speaking={!done} facing={npcFacing(speaker.id)} />
          </div>
        )}
        <div className="plot-speech-body" data-fieldwork={card.choose && /^(field|patch):/.test(card.choose.card) || undefined}>
          <span className="plot-name">{speaker?.name ?? card.title}{speaker && card.choose && <small>{card.title}</small>}</span>
          {outcome ? (
            <p className="work-outcome" aria-live="polite">
              {outcome.won !== undefined && <span className="work-roll" data-won={outcome.won || undefined}>{outcome.won ? <Check size={13} /> : <X size={13} />}</span>}
              {outcome.line}
            </p>
          ) : (
            <p aria-live="polite">
              {line ? typed : "…"}
              {!done && <span className="plot-rest" aria-hidden="true">{line.slice(typed.length)}</span>}
            </p>
          )}
          {written && !outcome && (
            <small className="plot-written" role="status">
              {written} This is the written line, not their own words.{" "}
              <button onClick={(e) => { e.stopPropagation(); setWritten(""); setLine(""); setAttempt(attempt + 1); }}>Try again</button>
            </small>
          )}
          {card.choose && /^(field|patch):/.test(card.choose.card) && !outcome && (
            <small className="field-controls">
              {matchMedia("(pointer: coarse)").matches ? "Walk to a patch and tap the action." : <>Walk to a patch and press <kbd>F</kbd>.</>}
              {" "}Choose <b>{card.choose.card.startsWith("patch:") ? "Gather" : "Work row"}</b> to finish it automatically.
            </small>
          )}
          {outcome && <Changes changes={outcome.changes} />}
          {lore && done && (
            <details className="plot-lore" onClick={(e) => e.stopPropagation()}>
              <summary>{lore.title}</summary>
              <p>{lore.text}</p>
            </details>
          )}
          {card.choose && !outcome ? (
            <div className="plot-speech-actions" data-ready={done || undefined} data-choose>
              <WorkChoices
                choices={card.choose.choices}
                onLater={help ? () => close() : undefined}
                ready={done}
                leaving={leaving}
                panel={section}
                onPick={(index) => {
                  if (leaving) return;
                  void gameAudio()?.interfaceSound("commit");
                  runtime.command({ type: "choose", card: card.choose!.card, choice: index });
                  const last = runtime.engine.lastChoice;
                  // A choice that starts a fight leaves the screen to it.
                  if (last?.card === card.choose!.card && !runtime.engine.fighting()) setOutcome(last);
                  else close();
                }}
              />
            </div>
          ) : (
          <div className="plot-speech-actions" data-ready={done || outcome ? true : undefined}>
            <Choices
              focus={begin}
              items={outcome ? [{ label: "Continue", pick: () => close(outcome.go ? () => runtime.setOff({ kind: "seek", actor: outcome.go!, label: runtime.engine.state.actors.find((a) => a.id === outcome.go)?.name ?? "them" }) : undefined), primary: true, press: fresh ? "Enter" : undefined }] : [
                ...(speaker && approached
                  ? [{ label: "Answer", pick: () => { if (leaving || gate.current!.closed) return; onLook(); gate.current!.now(); onAnswer(speaker.id, line || card.text); }, primary: true, press: fresh ? "Enter" : undefined }]
                  : []),
                { label: speaker ? "Later" : "Continue", pick: () => (done ? close() : finish()), press: fresh ? (speaker ? "Esc" : "Enter") : undefined },
              ]}
            />
          </div>
          )}
        </div>
      </>
    );
    return (
      <div
        className="plot-floor"
        data-modal="true"
        data-look={speech}
        style={fresh ? undefined : colours}
        data-leaving={leaving || undefined}
        inert={leaving}
        onKeyDown={(e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.stopPropagation(); e.nativeEvent.stopPropagation(); } }}
      >
        <section
          ref={section}
          tabIndex={-1}
          className="plot-speech"
          data-portrait={speaker ? true : undefined}
          role="dialog"
          aria-modal="true"
          aria-label={speaker ? `${speaker.name} speaks` : card.title}
          onClick={() => !done && finish()}
        >
          <Board look={speech}>{moment}<div className="plot-speech-row">{body}</div></Board>
        </section>
      </div>
    );
  }

  const aimSubjects = new Set((plot?.aim ?? runtime.engine.state.lifeAim)?.subjects);
  const aimPeople = runtime.engine.state.actors.filter((a) => aimSubjects.has(a.id));
  const intro = card.intro;
  const text = intro
    ? <Prose body={intro.body} uncommon={intro.uncommon} selected={asked?.span} onAsk={ask} />
    : <div className="plot-prose"><p>{card.text}</p></div>;
  const choices = (
    <Choices
      focus={begin}
      items={[{ label: card.kind === "ending" ? "Go on living" : "Return to game", pick: () => close(), primary: true }]}
    />
  );
  const emblem = (
    <div className="plot-scene">
      <Emblem look={look} marks={Math.max(1, Math.min(15, plot?.total ?? 5))} ending={card.ending} />
    </div>
  );
  const place = card.kind === "ending" ? `${where} · the end` : where;
  return createPortal(
    <div
      className="plot-veil"
      data-interface={fresh ? "new" : undefined}
      data-modal="true"
      data-look={dress}
      style={colours}
      data-leaving={leaving || undefined}
      inert={leaving}
      onKeyDown={(e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.stopPropagation(); e.nativeEvent.stopPropagation(); } }}
    >
      <section ref={section} tabIndex={-1} className="plot-card" data-kind={card.kind} role="dialog" aria-modal="true" aria-label={card.title}>
        {dress === "framed" ? (
          <Frame>
            <i className="plot-band" aria-hidden="true" />
            <div ref={reader} className="plot-reader" tabIndex={fresh ? 0 : undefined}>
              {emblem}
              <div className="plot-copy">
                <header className="plot-head">
                  <h1 className="plot-heading">{card.title}</h1>
                  {place && <small>{place}</small>}
                </header>
                {text}
                {card.aim && <section className="plot-intent" aria-label="Your life aim">
                  <div className="plot-intent-label"><Pixels rows={SUN} className="plot-sun" size={[26, 14]} /><small>Your life aim</small></div>
                  <Goal aim={card.aim} due={plot?.words.due} people={aimPeople} selected={asked?.span} onAsk={ask} />
                </section>}
              </div>
              {asked && <Ask runtime={runtime} asked={asked} />}
            </div>
            <footer className="plot-foot">
              <small className="plot-key">Enter to continue</small>
              {choices}
            </footer>
            <i className="plot-band" aria-hidden="true" />
          </Frame>
        ) : (
          <div ref={fresh ? reader : undefined} className="plot-frame plot-old" tabIndex={fresh ? 0 : undefined}>
            {emblem}
            {place && <small className="plot-where">{place}</small>}
            <Wordmark text={card.title} />
            {text}
            {card.aim && <div className="plot-aim"><small>What you must do</small><Goal aim={card.aim} due={plot?.words.due} /></div>}
            <div className="plot-actions">{choices}</div>
            {asked && <Ask runtime={runtime} asked={asked} />}
          </div>
        )}
      </section>
    </div>, document.body,
  );
}
