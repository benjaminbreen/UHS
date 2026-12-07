/** The machines before the computer, as shells of `ComputerPanel`: the
 * typewriter, the ledger desk and adding machine, the telegraph, the
 * switchboard and the type case. Each plays the day's work when a job is
 * waiting and is free to use when not. */

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MORSE, cardHoles, exchangeLines, trayOf, weaveDesign } from "../../content/desk-work";
import { machineSound, type MachineCue } from "../../audio/sfx";
import { useKeys, WorkTask, type ComputerAudio, type Shell, type WorkEntry } from "./ComputerPanel";

type Typed = { typed: string; setTyped: (next: (old: string) => string) => void };

/** Keys struck on a machine go into `typed`. `strike` hears each one, and says with false that the key did nothing. */
function useStrikes({ typed, setTyped }: Typed, o: { on: boolean; caps?: boolean; erase?: boolean; allow?: RegExp; layout?: Record<string, string>; strike?: (key: string) => void }) {
  useKeys((e) => {
    if (!o.on || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (e.key === "Backspace") {
      if (o.erase && typed) setTyped((old) => old.slice(0, -1)), o.strike?.("Backspace");
      return true;
    }
    if (e.key.length !== 1) return false;
    // A layout puts its own letters on the keys by where they sit; a line starts with a capital.
    const laid = o.layout && (o.layout[e.key.toLowerCase()] ?? e.key.toLowerCase());
    const key = laid ? (e.shiftKey || !typed ? laid.toUpperCase() : laid) : o.caps ? e.key.toUpperCase() : e.key;
    if (o.allow && !o.allow.test(key)) return true;
    setTyped((old) => old + key);
    o.strike?.(key);
    return true;
  });
}
function useOwn(): Typed & { clear: () => void } {
  const [typed, set] = useState("");
  return { typed, setTyped: (next) => set(next), clear: () => set("") };
}
const play = (audio: ComputerAudio | null | undefined, cue: MachineCue, n = 0) => void audio?.sound(machineSound(cue, n), `machine-${cue}`);

const QWERTY = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
// The Russian layout, by where each letter sits on a QWERTY keyboard.
const JCUKEN = ["ЙЦУКЕНГШЩЗХЪ", "ФЫВАПРОЛДЖЭ", "ЯЧСМИТЬБЮ"];
const CYRILLIC = Object.fromEntries(["qwertyuiop[]", "asdfghjkl;'", "zxcvbnm,."].flatMap((row, r) => [...row].map((k, i) => [k, JCUKEN[r][i].toLowerCase()])));
/** A key clicked on the screen is struck like one on the keyboard. */
const press = (key: string) => window.dispatchEvent(new KeyboardEvent("keydown", { key }));
function Keyboard({ rows, last, press }: { rows: readonly string[]; last?: string; press?: (key: string) => void }) {
  return (
    <div className="machine-keys">
      {rows.map((row) => <div key={row}>{[...row].map((k) => <i key={k} data-down={last === k || undefined} onClick={() => press?.(k)}>{k === " " ? "␣" : k}</i>)}</div>)}
    </div>
  );
}

/** One line on the paper. The earliest machines struck under the roller, so the line shows only once the carriage is returned. */
function TypedLine({ text, hidden, live }: { text: string; hidden?: boolean; live?: boolean }) {
  return <div className="machine-typed">{hidden ? "·".repeat(text.length) : text}{live && <i className="machine-caret" />}</div>;
}

const MARGIN = 44;
/** The tray of a character typewriter: the arm picks one slug of type from the bed, prints it and puts it back. */
function Tray({ setTyped, on, script, strike }: Typed & { on: boolean; script: "ja" | "hant" | "hans"; strike: (key: string) => void }) {
  const chars = useMemo(() => trayOf(script), [script]), [at, setAt] = useState(0), wide = 12;
  const pick = (i: number) => { if (!on) return; setAt(i); setTyped((old) => old + chars[i]); strike(chars[i]); };
  useKeys((e) => {
    if (!on) return false;
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -wide, ArrowDown: wide }[e.key];
    if (move) return setAt((old) => Math.max(0, Math.min(chars.length - 1, old + move))), true;
    if (e.key === " ") return pick(at), true;
    if (e.key === "Backspace") return setTyped((old) => [...old].slice(0, -1).join("")), true;
    return false;
  });
  return <div className="machine-tray">{chars.map((c, i) => <i key={c} data-at={i === at || undefined} onClick={() => pick(i)}>{c}</i>)}</div>;
}
export function Typewriter({ model, world, audio, onClose, job }: Shell) {
  const caps = model.look === "caps", erase = model.look === "correcting", tray = model.look === "tray" && world.script && world.script !== "cyrillic" ? world.script : undefined;
  const layout = world.script === "cyrillic" ? CYRILLIC : undefined;
  const own = useOwn(), [lines, setLines] = useState<string[]>([]), [last, setLast] = useState<string>();
  const strike = (length: number) => (key: string) => {
    setLast(key.toUpperCase());
    play(audio, model.look === "electric" || erase ? "key-electric" : "key", key.charCodeAt(0));
    if (length === MARGIN) play(audio, "bell");
  };
  useStrikes(own, { on: !job && !tray, caps, erase, layout, strike: strike(own.typed.length + 1) });
  useKeys((e) => {
    if (job) return false;
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "Enter") return play(audio, "return"), setLines((old) => [...old, own.typed].slice(-9)), own.clear(), true;
    return false;
  });
  const entry: WorkEntry = (p) => tray
    ? <><TypedLine text={p.typed} live={!p.done} /><Tray typed={p.typed} setTyped={p.setTyped} on={!p.done} script={tray} strike={strike(0)} />{!p.done && <p className="machine-hint">Click a character, or move with the arrows and strike with Space. Enter when the word is done.</p>}</>
    : <WorkLine {...p} caps={caps} erase={erase} layout={layout} strike={strike(p.typed.length + 1)} />;
  const typedNow = job ? 0 : [...own.typed].length;
  return (
    <div className="machine machine-typewriter">
      <div className="machine-paper" data-struck={last ? typedNow % 2 : undefined}>
        {job ? <WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={onClose} entry={entry} /> : (
          <>
            {!lines.length && !own.typed && <p className="machine-idle">{tray ? "A sheet is on the drum. Each character is its own slug of type in the tray: pick one and the arm prints it. A trained typist knew where a couple of thousand of them lay." : `A clean sheet is in the machine. Type, and press Enter to return the carriage.${caps ? " It has capitals only, and the line stays hidden under the roller until the carriage comes back." : erase ? "" : " There is no rubbing out: a mistake stays on the paper."}${layout ? " The keys are in the Russian layout." : ""}`}</p>}
            {lines.map((l, i) => <TypedLine key={i} text={l} />)}
            <TypedLine text={own.typed} hidden={caps} live />
            {tray && <Tray {...own} on script={tray} strike={strike(0)} />}
          </>
        )}
      </div>
      <div className="machine-platen"><i style={{ left: `${Math.min(96, 4 + (typedNow / MARGIN) * 80)}%` }} /></div>
      {!tray && <Keyboard rows={layout ? JCUKEN : QWERTY} last={last} press={press} />}
    </div>
  );
}
/** The line being typed for a round of work, taken by the machine's own keys. */
function WorkLine({ typed, setTyped, done, caps, erase, allow, layout, strike, render }: Parameters<WorkEntry>[0] & { caps?: boolean; erase?: boolean; allow?: RegExp; layout?: Record<string, string>; strike?: (key: string) => void; render?: (typed: string) => ReactNode }) {
  useStrikes({ typed, setTyped }, { on: !done, caps, erase, allow, layout, strike });
  return <>{render ? render(typed) : <TypedLine text={typed} hidden={caps && !done} live={!done} />}{!done && <p className="machine-hint">Enter when the line is done.</p>}</>;
}

type Entry = { text: string; value: number };
const figure = (n: number) => (Math.round(n * 100) / 100).toFixed(2);
/** Figures keyed in and added up: `18.75`, `-4`, or `10*18.75` for so many at a price. */
export function Adding({ model, world, audio, onClose, job }: Shell) {
  const [tape, setTape] = useState<Entry[]>([]), [keyed, setKeyed] = useState(""), input = useRef<HTMLInputElement>(null), end = useRef<HTMLDivElement>(null);
  const total = tape.reduce((t, e) => t + e.value, 0), book = model.look === "book";
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [tape]);
  const add = () => {
    const m = /^\s*(-?\d+(?:\.\d+)?)\s*(?:[*x@]\s*(\d+(?:\.\d+)?))?\s*$/.exec(keyed);
    if (!m) return;
    const value = Number(m[1]) * (m[2] ? Number(m[2]) : 1);
    play(audio, book ? "pen" : model.look === "calc" ? "button" : model.look === "crank" ? "crank" : "handle");
    setTape((old) => [...old, { text: m[2] ? `${m[1]} × ${m[2]}` : "", value }]);
    setKeyed("");
  };
  const clear = () => (setTape([]), setKeyed(""));
  useKeys((e) => {
    const here = document.activeElement === input.current;
    if (here && e.key === "Enter") return add(), true;
    if (here && e.key === "Escape") return input.current?.blur(), true;
    if (!job && e.key === "Escape") return onClose(), true;
    return false;
  });
  const press = (k: string) => (play(audio, model.look === "calc" ? "button" : "key-electric", k.charCodeAt(0)), k === "C" ? clear() : k === "+" ? add() : setKeyed((old) => old + k));
  return (
    <div className="machine machine-adding">
      <div className="machine-paper">
        {job ? <WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={onClose} /> : <p className="machine-idle">{model.description} Key a figure and add it; <b>10*18.75</b> adds ten at 18.75.</p>}
      </div>
      <div className="machine-adder">
        <div className="machine-total" aria-label="Total">{figure(total)}</div>
        <div className="machine-roll">
          {tape.map((e, i) => <div key={i} className="machine-printed"><span>{e.text}</span><b>{figure(e.value)}</b></div>)}
          {tape.length > 1 && <div className="machine-sum"><span>Total</span><b>{figure(total)}</b></div>}
          <div ref={end} />
        </div>
        <label className="machine-entry"><input ref={input} value={keyed} inputMode="decimal" spellCheck={false} autoComplete="off" placeholder={book ? "work it out here" : "key a figure"} aria-label="Figure" onChange={(e) => setKeyed(e.target.value)} /></label>
        {!book && model.look !== "crank" && <Keyboard rows={["789", "456", "123", "0.*"]} press={press} />}
        <p><button onClick={add}>{book ? "Add it in" : model.look === "crank" ? "Turn the crank" : model.look === "tape" ? "Pull the handle" : "+"}</button> <button onClick={clear}>{book ? "Fresh scrap" : "Clear"}</button></p>
      </div>
    </div>
  );
}

const LETTER_OF = Object.fromEntries(Object.entries(MORSE).map(([letter, code]) => [code, letter]));
/** A key: `.` or J sends a dot, `-` or K a dash, and a pause ends the letter. A needle instrument sends the same code as swings to the left and the right. */
function MorseKey({ typed, setTyped, on, next, audio, needle }: Typed & { on: boolean; next?: string; audio?: ComputerAudio | null; needle?: boolean }) {
  const [code, setCode] = useState(""), [swing, setSwing] = useState<{ mark: string; n: number }>();
  const send = (mark: "." | "-") => {
    play(audio, needle ? "needle" : mark === "." ? "dot" : "dash", mark === "." ? 0 : 1);
    setSwing((old) => ({ mark, n: (old?.n ?? 0) + 1 }));
    setCode((old) => (old + mark).slice(0, 5));
  };
  useEffect(() => {
    if (!code) return;
    const timer = window.setTimeout(() => { setTyped((old) => old + (LETTER_OF[code] ?? "?")); setCode(""); }, 750);
    return () => window.clearTimeout(timer);
  }, [code, setTyped]);
  useEffect(() => {
    if (!swing) return;
    const timer = window.setTimeout(() => setSwing(undefined), swing.mark === "." ? 110 : 260);
    return () => window.clearTimeout(timer);
  }, [swing]);
  useKeys((e) => {
    if (!on) return false;
    if (e.key === "." || e.key.toLowerCase() === "j" || (needle && e.key === "ArrowLeft")) return send("."), true;
    if (e.key === "-" || e.key.toLowerCase() === "k" || (needle && e.key === "ArrowRight")) return send("-"), true;
    if (e.key === " ") return setTyped((old) => old + " "), true;
    if (e.key === "Backspace") return code ? setCode("") : setTyped((old) => old.slice(0, -1)), true;
    return false;
  });
  const marks = (c: string) => needle ? c.replace(/\./g, "╲").replace(/-/g, "╱") : c.replace(/\./g, "•").replace(/-/g, "▬");
  return (
    <div className="machine-morse">
      <div className="machine-strip"><span>{typed}</span><b>{marks(code)}</b><i className="machine-caret" /></div>
      {needle ? (
        <div className="machine-needle" data-swing={swing?.mark === "." ? "left" : swing ? "right" : undefined}>
          <button disabled={!on} onClick={() => send(".")}>Left <kbd>←</kbd></button>
          <div className="machine-dial"><i /></div>
          <button disabled={!on} onClick={() => send("-")}>Right <kbd>→</kbd></button>
        </div>
      ) : (
        <div className="machine-key" data-down={swing ? true : undefined}>
          <i className="machine-sounder" />
          <button disabled={!on} onClick={() => send(".")}>Dot <kbd>.</kbd></button>
          <button disabled={!on} onClick={() => send("-")}>Dash <kbd>-</kbd></button>
        </div>
      )}
      <div className="machine-chart">{Object.entries(MORSE).map(([letter, c]) => <span key={letter} data-next={next === letter || undefined}><b>{letter}</b>{marks(c)}</span>)}</div>
    </div>
  );
}
export function Telegraph({ model, world, audio, onClose, job }: Shell) {
  const needle = model.look === "needle", key = model.look === "key" || needle, own = useOwn(), [wires, setWires] = useState<string[]>([]);
  const print = (k: string) => play(audio, "teleprinter", k.charCodeAt(0));
  useStrikes(own, { on: !job && !key, caps: true, erase: false, strike: print });
  useKeys((e) => {
    if (job) return false;
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "Enter" && own.typed.trim()) return setWires((old) => [...old, `SENT: ${own.typed.trim()}`].slice(-6)), own.clear(), true;
    return false;
  });
  const receive = () => {
    const beat = needle ? 130 : 190;
    [0, 1, 0, 0, 1, 1, 0].forEach((dash, i) => window.setTimeout(() => (key ? play(audio, needle ? "needle" : dash ? "dash" : "dot", dash) : print(String(i))), i * beat));
    const news = world.news[wires.length % Math.max(1, world.news.length)] ?? world.forecast[0] ?? "ALL WELL";
    setWires((old) => [...old, `RECEIVED: ${news.toUpperCase().replace(/[.,;:]/g, " STOP").slice(0, 120)}`].slice(-6));
  };
  const entry: WorkEntry = (p) => key
    ? <MorseKey typed={p.typed} setTyped={p.setTyped} on={!p.done} next={String(p.round.answer)[p.typed.length]} audio={audio} needle={needle} />
    : <WorkLine {...p} caps strike={print} render={(t) => <div className="machine-strip"><span>{t}</span>{!p.done && <i className="machine-caret" />}</div>} />;
  return (
    <div className="machine machine-telegraph">
      <div className="machine-paper">
        {job ? <WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={onClose} entry={entry} /> : (
          <>
            {wires.length ? wires.map((w, i) => <div key={i} className="machine-wire">{w}</div>) : <p className="machine-idle">{needle ? "The needle hangs straight. Swing it left and right with the arrow keys: left is the short mark and right the long. Stop a moment between letters. Enter files what you sent." : key ? "The sounder is quiet. Send with . and - (or J and K); stop a moment between letters. Enter files what you sent." : "The line is open. Type a message and press Enter to send it."}</p>}
            {key ? <MorseKey {...own} on audio={audio} needle={needle} /> : <div className="machine-strip"><span>{own.typed}</span><i className="machine-caret" /></div>}
            <p><button onClick={receive}>Take the wire coming in</button></p>
          </>
        )}
      </div>
    </div>
  );
}

/** Nine jacks, a lamp over each. The caller's lamp is lit; a cord goes from it to the line asked for. */
function Jacks({ lines, lamp, joined, right, press }: { lines: readonly string[]; lamp?: number; joined?: number; right?: number; press: (i: number) => void }) {
  return (
    <div className="machine-jacks">
      {lines.map((name, i) => (
        <button key={i} data-lamp={i === lamp || undefined} data-cord={i === joined || (joined !== undefined && i === lamp) || undefined} data-right={joined !== undefined && i === right ? true : undefined} onClick={() => press(i)}>
          <i /><b>{i + 1}</b><span>{name}</span>
        </button>
      ))}
    </div>
  );
}
export function Switchboard({ world, audio, onClose, job }: Shell) {
  const lines = exchangeLines(world), [heard, setHeard] = useState<{ at: number; says: string }>();
  useKeys((e) => (!job && e.key === "Escape" ? (onClose(), true) : false));
  const listen = (i: number) => {
    play(audio, "plug");
    const talk = [...world.news, ...world.forecast, "No, you hang up first.", "Is that you? This line is terrible."];
    setHeard({ at: i, says: talk[(i * 5 + world.day) % talk.length] });
  };
  return (
    <div className="machine machine-switchboard">
      {job ? (
        <WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={onClose}
          board={({ round, done, given, answer }) => <Jacks lines={lines} lamp={round.lamp} joined={done ? given : undefined} right={Number(round.answer)} press={(i) => (play(audio, "plug"), answer(i))} />} />
      ) : (
        <>
          <p className="machine-idle">{heard ? `${lines[heard.at]}'s line: "${heard.says}"` : "No lamps are lit. Plug in to a line to hear what is on it."}</p>
          <Jacks lines={lines} joined={undefined} lamp={heard?.at} press={listen} />
        </>
      )}
    </div>
  );
}

// The capitals of a type case ran A to Z without J and U, which came late to the alphabet and were put at the end.
const CASE = ["ABCDEFG", "HIKLMNO", "PQRSTVW", "XYZJU&", ".,:'- "];
// The Linotype keyboard ran down its columns in order of how often a letter is used.
const LINO = ["ETAOIN", "SHRDLU", "CMFWYP", "VBGKQJ", "XZ.,: "];
export function Composing({ model, world, audio, onClose, job }: Shell) {
  const own = useOwn(), [proofs, setProofs] = useState<string[]>([]), [last, setLast] = useState<string>();
  const hand = model.look === "case", rows = hand ? CASE : model.look === "lino" ? LINO : QWERTY;
  const strike = (key: string) => { setLast(key.toUpperCase()); play(audio, hand ? "sort" : model.look === "lino" ? "matrix" : "key-electric", key.charCodeAt(0)); };
  useStrikes(own, { on: !job, caps: true, erase: true, allow: /[A-Z0-9 .,:'&-]/, strike });
  useKeys((e) => {
    if (job) return false;
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "Enter" && own.typed) return play(audio, hand ? "pull" : model.look === "lino" ? "cast" : "feed"), setProofs((old) => [...old, own.typed].slice(-7)), own.clear(), true;
    return false;
  });
  // Set type is a mirror image; the film of a phototypesetter is not.
  const stick = (typed: string, live: boolean) => (
    <div className="machine-stick" data-mirror={model.look !== "photo" || undefined}>{[...typed].map((c, i) => <b key={i} data-space={c === " " || undefined}>{c === " " ? " " : c}</b>)}{live && <i className="machine-caret" />}</div>
  );
  const what = hand ? "Pull a proof" : model.look === "lino" ? "Cast the line" : "Expose the line";
  const entry: WorkEntry = (p) => <WorkLine {...p} caps erase strike={strike} render={(t) => stick(t, !p.done)} />;
  return (
    <div className="machine machine-composing">
      <div className="machine-paper">
        {job ? <WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={onClose} entry={entry} /> : (
          <>
            {proofs.length ? proofs.map((l, i) => <div key={i} className="machine-proof">{l}</div>) : <p className="machine-idle">{hand ? "Pick the letters out of the case into the stick. They go in backwards, so the line reads from right to left until it is printed." : model.look === "lino" ? "Each key drops a brass matrix into the line. Cast it and the machine pours the whole line in hot metal." : "Key the line and expose it on to the film."} Enter: {what.toLowerCase()}.</p>}
            {stick(own.typed, true)}
          </>
        )}
      </div>
      <Keyboard rows={rows} last={last} press={press} />
    </div>
  );
}

const CARD_COLUMNS = 26;
/** A card in the punch: one column a character, twelve rows, the holes cut as each key goes down. */
function Card({ text, printed, live }: { text: string; printed: boolean; live: boolean }) {
  return (
    <div className="machine-card">
      {Array.from({ length: CARD_COLUMNS }, (_, c) => {
        const holes = c < text.length ? cardHoles(text[c]) : [];
        return (
          <div key={c} data-now={(live && c === text.length) || undefined}>
            <b>{printed ? text[c] ?? "" : ""}</b>
            {Array.from({ length: 12 }, (_, r) => <i key={r} data-hole={holes.includes(r) || undefined}>{r < 2 ? "" : r - 2}</i>)}
          </div>
        );
      })}
    </div>
  );
}
export function Keypunch({ model, world, audio, onClose, job }: Shell) {
  const own = useOwn(), [stacked, setStacked] = useState(0), [last, setLast] = useState<string>(), printed = model.from >= 1949;
  const strike = (key: string) => { setLast(key.toUpperCase()); play(audio, "punch", key.charCodeAt(0)); };
  const allow = /[A-Z0-9 ]/;
  useStrikes(own, { on: !job && own.typed.length < CARD_COLUMNS, caps: true, allow, strike });
  useKeys((e) => {
    if (job) return false;
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "Enter" && own.typed) return play(audio, "feed"), setStacked((n) => n + 1), own.clear(), true;
    return false;
  });
  const entry: WorkEntry = (p) => <WorkLine {...p} caps allow={allow} strike={strike} render={(t) => <Card key={p.round.why} text={t} printed={printed} live={!p.done} />} />;
  return (
    <div className="machine machine-keypunch">
      <div className="machine-paper">
        {job ? <WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={onClose} entry={entry} /> : (
          <>
            <p className="machine-idle">{stacked ? `${stacked} ${stacked === 1 ? "card" : "cards"} in the stacker.` : "A blank card is in the punch."} Each key cuts one column: a digit is one hole, a letter two. Enter sends the card on. A wrong hole cannot be filled in; the card is thrown away and punched again.</p>
            <Card key={stacked} text={own.typed} printed={printed} live />
          </>
        )}
      </div>
      <Keyboard rows={["1234567890", ...QWERTY]} last={last} press={press} />
    </div>
  );
}

const flip = (row: string, i: number) => { const r = row.padEnd(8, "0"); return r.slice(0, i) + (r[i] === "1" ? "0" : "1") + r.slice(i + 1); };
/** Eight warp threads: the ones lifted let the weft pass under and show dark in the cloth. */
function Shed({ typed, setTyped, on, cards, audio }: Typed & { on: boolean; cards: boolean; audio?: ComputerAudio | null }) {
  const row = typed.padEnd(8, "0");
  const lift = (i: number) => { if (!on) return; play(audio, cards ? "punch" : "heddle", i); setTyped((old) => flip(old, i)); };
  useKeys((e) => {
    const i = Number(e.key) - 1;
    return on && i >= 0 && i < 8 ? (lift(i), true) : false;
  });
  return <div className="machine-shed" data-cards={cards || undefined}>{[...row].map((c, i) => <button key={i} disabled={!on} data-up={c === "1" || undefined} onClick={() => lift(i)}><i /><kbd>{i + 1}</kbd></button>)}</div>;
}
function Cloth({ rows, now }: { rows: readonly string[]; now?: number }) {
  return <div className="machine-cloth">{rows.map((row, r) => <div key={r} data-now={r === now || undefined}>{[...row.padEnd(8, "0")].map((c, i) => <i key={i} data-dark={c === "1" || undefined} />)}</div>)}</div>;
}
export function Loom({ model, world, audio, onClose, job }: Shell) {
  const own = useOwn(), [woven, setWoven] = useState<string[]>([]), cards = model.look === "cards";
  const design = useMemo(() => weaveDesign(world, job?.stage ?? 0), [world, job?.stage]);
  const throwShuttle = (row: string) => { play(audio, "shuttle"); setWoven((old) => [...old, row.padEnd(8, "0")].slice(-12)); };
  useKeys((e) => {
    if (job) return false;
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "Enter") return throwShuttle(own.typed), true;
    return false;
  });
  const entry: WorkEntry = (p) => <><Cloth rows={design} now={woven.length - (p.done ? 1 : 0)} /><LoomRow {...p} cards={cards} audio={audio} thrown={throwShuttle} /></>;
  const what = cards ? "Each row of the design is a card: a hole lifts its thread. Punch the row with 1 to 8, then Enter throws the shuttle." : "Call the cords for the draw boy to pull with 1 to 8: each lifts a thread. Enter throws the shuttle.";
  return (
    <div className="machine machine-loom">
      <div className="machine-paper">
        {job ? <WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={onClose} entry={entry} /> : (
          <>
            <p className="machine-idle">{what} Here is a figure to try.</p>
            <Cloth rows={design} now={woven.length % design.length} />
            <Shed {...own} on cards={cards} audio={audio} />
          </>
        )}
      </div>
      <div className="machine-web" data-rows={woven.length}>
        <Cloth rows={woven} />
        <i key={woven.length} className="machine-shuttle" data-back={woven.length % 2 ? true : undefined} />
      </div>
    </div>
  );
}
function LoomRow({ typed, setTyped, done, cards, audio, thrown }: Parameters<WorkEntry>[0] & { cards: boolean; audio?: ComputerAudio | null; thrown: (row: string) => void }) {
  useEffect(() => { if (done) thrown(typed); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [done]);
  return <><Shed typed={typed} setTyped={setTyped} on={!done} cards={cards} audio={audio} />{!done && <p className="machine-hint">1 to 8 lift the threads. Enter throws the shuttle.</p>}</>;
}
