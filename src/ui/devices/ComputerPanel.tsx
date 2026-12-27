import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Runtime } from "../../runtime/session";
import {
  computerBoot, computerCommand, computerFiles, computerHints, computerJobs, computerMail, computerPrompt,
  type BasicMemory, type ComputerApp, type ComputerGame, type ComputerModel, type ComputerWorld,
} from "../../content/computers";
import { DESK_TASK_NAMES, deskAside, deskRounds, typedRight, type DeskRound, type DeskTask } from "../../content/desk-work";
import { en } from "../../content/device-text";
import { talkOf } from "../../content/history/tidings";
import { amountIn } from "../../content/economy/money";
import { skySeed, weatherAt } from "../../core/weather";
import { knowsPlayer } from "../../narrator/dialogue";
import type { Sound } from "../../audio/sfx";
import { timeLabel } from "../components";
import { beeps, GameScreen } from "./DevicePanel";
import { games, type Pad } from "./games";
import { JP, USSR, inRegion } from "../../content/interiors/regions";
import { Adding, Composing, Keypunch, Loom, Switchboard, Telegraph, Typewriter } from "./machines";
import { Observatory } from "./Observatory";
import { ClinicPanel } from "./ClinicPanel";
import { ApothecaryMachine, AuctionMachine, BakeMachine, BeamPressMachine, ClockmakerMachine, CraftKilnMachine, DairyMachine, FoundryMachine, GovArchiveMachine, GovAssemblyMachine, JoineryMachine, KilnMachine, LatheMachine, MillMachine, NurseryMachine, RefineryMachine, ScaleMachine, ScriptoriumMachine, SluiceMachine, SpinMachine, TeahouseMachine, ThreshMachine, TurbineMachine, VatMachine } from "./factory-machines";
import "./devices.css";

export type ComputerAudio = { sound(cue: Sound, key?: string): Promise<void> };
/** The step of the day's work waiting at this screen, and what to do with the score. */
export type Job = { job: string; stage: number; step: string; task: DeskTask; done: (right: number, of: number) => void };
export type Shell = {
  model: ComputerModel;
  world: ComputerWorld;
  audio?: ComputerAudio | null;
  onClose: () => void;
  job?: Job;
  onOutcome?: (ok: boolean, label: string) => void;
};

/** Keys go to the computer while it is open, not to the game behind it. `on` says whether it used the key. */
export function useKeys(on: (e: KeyboardEvent) => boolean) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (on(e)) e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", down, true);
    return () => window.removeEventListener("keydown", down, true);
  });
}
const ARROWS: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

function Play({ name, mono, round, pad }: { name: ComputerGame; mono: boolean; round: number; pad: { current: Pad } }) {
  const game = useMemo(() => games[name]!(Date.now() + round), [name, round]);
  return <GameScreen key={round} game={game} mono={mono} pad={pad} help={en.help[name]} gameOver={en.gameOver} />;
}

/** A step of the day's work as rounds: pick the wrong line, choose what to do, or type a line. Digits answer; Enter moves on. */
export type WorkEntry = (p: { round: DeskRound; typed: string; setTyped: (next: (old: string) => string) => void; done: boolean }) => ReactNode;
export type WorkBoard = (p: { round: DeskRound; done: boolean; given?: number; answer: (i: number) => void }) => ReactNode;
/** `entry` replaces the typing line and `board` the list of choices, for a machine that takes them its own way. */
export function WorkTask({ job, world, audio, onLeave, entry, board }: { job: Job; world: ComputerWorld; audio?: ComputerAudio | null; onLeave: () => void; entry?: WorkEntry; board?: WorkBoard }) {
  const rounds = useMemo(() => deskRounds(job.task, world, job.stage, job.job), [job.task, job.stage, job.job, world]);
  const [at, setAt] = useState(-1);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [typed, setTyped] = useState("");
  const [given, setGiven] = useState<number>();
  const input = useRef<HTMLInputElement>(null);
  const round = rounds[at], answered = marks.length > at && at >= 0, finished = at >= rounds.length;
  const right = marks.filter(Boolean).length, names = DESK_TASK_NAMES[job.task];
  const aside = useMemo(() => deskAside(world, job.stage, at), [world, job.stage, at]);
  useEffect(() => { if (round?.pick === "type" && !answered) input.current?.focus(); });

  const answer = (given: number | string) => {
    if (!round || answered) return;
    const good = typeof round.answer === "string" ? typedRight(String(given), round.answer) : given === round.answer;
    void audio?.sound(beeps(good ? [76, 83] : [52, 47], 0.07), "computer-work");
    setMarks((old) => [...old, good]);
    setGiven(typeof given === "number" ? given : undefined);
  };
  const next = () => {
    if (finished) return job.done(right, rounds.length);
    if (at >= 0 && !answered) return;
    setTyped(""), setAt(at + 1);
  };
  useKeys((e) => {
    if (e.key === "Escape") return onLeave(), true;
    // A figure being keyed into the machine beside the work is not an answer.
    if (e.target instanceof HTMLElement && e.target.matches("input, textarea") && e.target !== input.current) return false;
    if (e.key === "Enter") return round?.pick === "type" && !answered ? answer(typed) : next(), true;
    if (round?.pick === "type" && !answered) return false;
    const n = Number(e.key) - 1, options = round?.pick === "line" ? round.lines : round?.choices;
    if (options && !answered && n >= 0 && n < options.length) return answer(n), true;
    if (e.key === " ") return next(), true;
    return false;
  });

  const option = (text: string, i: number) => (
    <li key={i} data-state={!answered ? undefined : i === round.answer ? "right" : "wrong"} onClick={() => answer(i)}><b>{i + 1}</b><span>{text || " "}</span></li>
  );
  return (
    <div className="computer-work">
      <header>
        <span>{names.title}</span>
        <span className="computer-marks">{rounds.map((_, i) => <i key={i} data-mark={marks[i] === undefined ? (i === at ? "now" : undefined) : marks[i] ? "right" : "wrong"} />)}</span>
      </header>
      {at < 0 ? (
        <div className="computer-brief">
          <p><b>{job.step}</b></p>
          <p>{names.brief}</p>
          <p>{rounds.length} to do. Press a number to answer, Enter to go on.</p>
          <button onClick={next}>Start</button>
        </div>
      ) : finished ? (
        <div className="computer-brief">
          <p><b>{right} of {rounds.length} right</b></p>
          <p>{right >= rounds.length * 0.8 ? "A good spell of work." : right < rounds.length / 2 ? "Someone will have to go over this again." : "It will do."}</p>
          <button onClick={next}>Hand it in</button>
        </div>
      ) : (
        <>
          <p className="computer-ask">{round.heading}</p>
          {round.pick === "line" ? <ol>{round.lines.map(option)}</ol> : <div className="computer-shown">{round.lines.map((l, i) => <div key={i}>{l || " "}</div>)}</div>}
          {round.pick === "choice" && (board ? board({ round, done: answered, given, answer }) : <ol>{round.choices!.map(option)}</ol>)}
          {round.pick === "type" && entry && entry({ round, typed, setTyped, done: answered })}
          {round.pick === "type" && !entry && (
            <label className="computer-line"><span>&gt; </span>
              <input ref={input} value={typed} disabled={answered} spellCheck={false} autoCapitalize="off" autoComplete="off" aria-label="Type the line" onChange={(e) => setTyped(e.target.value)} />
            </label>
          )}
          {answered && aside && <p className="computer-aside">{aside}</p>}
          {answered && <p className="computer-why" data-state={marks[at] ? "right" : "wrong"}>{marks[at] ? "Right." : "Wrong."} {round.pick === "type" ? "" : round.why} <button onClick={next}>Next</button></p>}
        </>
      )}
    </div>
  );
}

/** The video terminal, the BASIC micro and the command prompt: a screen of lines and one to type on. */
function TextShell({ model, world, audio, onClose, job }: Shell) {
  const boot = useMemo(() => computerBoot(model, world), [model, world]);
  const [shown, setShown] = useState(0);
  const [lines, setLines] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [game, setGame] = useState<ComputerGame>();
  const [round, setRound] = useState(0);
  const [working, setWorking] = useState(!!job);
  const memory = useRef<BasicMemory>({});
  const pad = useRef<Pad>({ x: 0, y: 0, a: false });
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const prompt = computerPrompt(model);
  const booting = shown < boot.length;

  useEffect(() => {
    if (!booting) return;
    const timer = window.setTimeout(() => setShown((n) => n + 1), model.shell === "tty" ? 140 : 90);
    return () => window.clearTimeout(timer);
  }, [booting, shown, model.shell]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); input.current?.focus(); });

  const run = (line: string) => {
    if (booting) return;
    void audio?.sound(beeps([76], 0.04), "computer-key");
    if (/^work$/i.test(line.trim())) {
      setTyped("");
      return job ? setWorking(true) : setLines((old) => [...old, `${prompt}${line}`, "No work is waiting."]);
    }
    const reply = computerCommand(model, world, line, memory.current);
    if (reply.off) return onClose();
    if (reply.loaded) memory.current = { loaded: reply.loaded };
    setLines((old) => [...(reply.clear ? [] : [...old, `${prompt}${line}`]), ...reply.out]);
    setTyped("");
    if (reply.game) setGame(reply.game), setRound((n) => n + 1);
  };
  const atWork = working && !!job && !booting;
  useKeys((e) => {
    if (atWork) return false;
    if (e.key === "Escape") return game ? setGame(undefined) : onClose(), true;
    if (game) {
      const arrow = ARROWS[e.key];
      if (arrow) pad.current = { x: arrow[0], y: arrow[1], a: pad.current.a };
      else if (e.key === " " || e.key === "Enter") pad.current = { ...pad.current, a: true };
      else return false;
      return true;
    }
    if (e.key === "Enter") return run(typed), true;
    return false;
  });

  return (
    <>
      <div className="computer-screen computer-text" onClick={() => input.current?.focus()}>
        {atWork ? <WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={() => setWorking(false)} /> : game ? (
          <div className="computer-play">
            <Play name={game} mono round={round} pad={pad} />
            <button onClick={() => setRound((n) => n + 1)}>Again</button>
            <button onClick={() => setGame(undefined)}>Quit</button>
          </div>
        ) : (
          <>
            {[...boot.slice(0, shown), ...lines].map((line, i) => <div key={i}>{line || " "}</div>)}
            {!booting && (
              <label className="computer-line">
                <span>{prompt}</span>
                <input ref={input} value={typed} spellCheck={false} autoCapitalize="off" autoComplete="off" aria-label="Command" onChange={(e) => setTyped(e.target.value)} />
              </label>
            )}
            <div ref={end} />
          </>
        )}
      </div>
      {!game && !atWork && <div className="computer-hints">{[...(job ? ["WORK"] : []), ...computerHints(model)].map((hint) => <button key={hint} onClick={() => run(hint)}>{hint}</button>)}</div>}
    </>
  );
}

/** The machine room: lamps, tape reels, decks of cards and the printer. */
function Console({ model, world, audio, onClose, job }: Shell) {
  const jobs = useMemo(() => computerJobs(world), [world]);
  const [deck, setDeck] = useState(0);
  const [printed, setPrinted] = useState<string[]>([]);
  const [left, setLeft] = useState<string[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const running = left.length > 0;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      void audio?.sound(beeps([36 + (left.length % 5)], 0.03), "computer-print");
      setPrinted((old) => [...old, left[0]]);
      setLeft((old) => old.slice(1));
    }, 170);
    return () => window.clearTimeout(timer);
  }, [running, left, audio]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [printed]);
  const start = () => { if (!running) setPrinted((old) => (old.length ? [...old, "", ""] : old)), setLeft(jobs[deck].lines); };
  useKeys((e) => {
    if (job) return false;
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "Enter") return start(), true;
    const arrow = ARROWS[e.key];
    if (arrow && !running) return setDeck((d) => (d + (arrow[0] || arrow[1]) + jobs.length) % jobs.length), true;
    return false;
  });
  return (
    <div className="computer-room" data-running={running || undefined}>
      <div className="computer-cabinet">
        <div className="computer-lamps">{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ animationDelay: `${-((i * 37) % 23) / 10}s`, animationDuration: `${0.5 + ((i * 13) % 7) / 5}s` }} />)}</div>
        {model.from >= 1964 && <div className="device-reels" data-playing={running || undefined}><i /><i /></div>}
        <div className="computer-decks">
          {jobs.map((job, i) => <button key={job.deck} aria-pressed={i === deck} disabled={running} onClick={() => setDeck(i)}>{job.label}</button>)}
        </div>
        <button className="computer-run" disabled={running} onClick={start}>{running ? "Running" : "Load deck and run"}</button>
      </div>
      {job ? <div className="computer-paper"><WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={onClose} /></div> : <div className="computer-paper">
        {printed.length ? printed.map((line, i) => <div key={i}>{line || " "}</div>) : <div className="computer-idle">The printer is waiting. Pick a deck of cards and run it.</div>}
        <div ref={end} />
      </div>}
    </div>
  );
}

const ICONS: Record<ComputerApp, [string[], Record<string, string>]> = {
  work: [["........", "..kkkk..", ".kkkkkk.", "kbbbbbbk", "kbbyybbk", "kbbbbbbk", "kkkkkkkk", "........"], { k: "#3a2a1a", b: "#8a5a32", y: "#f0c85a" }],
  files: [["........", ".yy.....", "yYYyyyy.", "yYYYYYy.", "yYYYYYy.", "yYYYYYy.", "yyyyyyy.", "........"], { y: "#b8862a", Y: "#f0c85a" }],
  notes: [[".wwwww..", ".wkkwww.", ".wwwwww.", ".wkkkkw.", ".wwwwww.", ".wkkkww.", ".wwwwww.", "........"], { w: "#f4f0e4", k: "#5a6680" }],
  sheet: [["gggggggg", "gwwgwwgw", "gggggggg", "gwwgwwgw", "gggggggg", "gwwgwwgw", "gggggggg", "........"], { g: "#2a8a4a", w: "#f4f0e4" }],
  call: [["........", "kkkkk...", "kbbbk.k.", "kbbbkkk.", "kbbbkkk.", "kbbbk.k.", "kkkkk...", "........"], { k: "#2a3a5a", b: "#5ac8e8" }],
  mail: [["........", "wwwwwwww", "wkwwwwkw", "wwkwwkww", "wwwkkwww", "wwwwwwww", "wwwwwwww", "........"], { w: "#f4f0e4", k: "#8a6a4a" }],
  web: [["..bbbb..", ".bgbbgb.", "bggbbbgb", "bbgbbbbb", "bbbbggbb", "bgbbggbb", ".bbbgbb.", "..bbbb.."], { b: "#3a8ad8", g: "#5ac86a" }],
  game: [["........", ".kkkkkk.", "kkrkkkbk", "krrrkkkk", "kkrkkbkk", "kkkkkkkk", ".kk..kk.", "........"], { k: "#4a4a58", r: "#e85a4a", b: "#5ac8e8" }],
  assistant: [["...pp...", "..pPPp..", ".pPPPPp.", "pPPwwPPp", "pPPwwPPp", ".pPPPPp.", "..pPPp..", "...pp..."], { p: "#8a5ad8", P: "#c8a8f8", w: "#ffffff" }],
};
function Icon({ app }: { app: ComputerApp }) {
  const [grid, ink] = ICONS[app];
  return (
    <svg viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
      {grid.flatMap((row, y) => [...row].map((c, x) => (ink[c] ? <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={ink[c]} /> : null)))}
    </svg>
  );
}
/** What each program was called, before 2003 and after. */
const TITLES: Record<ComputerApp, [string, string]> = {
  work: ["Today's Work", "Work"],
  files: ["File Manager", "Files"], notes: ["Write", "Notes"], sheet: ["Spreadsheet", "Sheets"], call: ["Meeting", "Meeting"], mail: ["Electronic Mail", "Mail"], web: ["Web Browser", "Browser"], game: ["Games", "Games"], assistant: ["Assistant", "Assistant"],
};
const DIAL = [72, 72, 79, 67, 74, 70, 77, 65, 84, 60, 88, 62, 91, 58, 86, 61, 89];

/** A small working spreadsheet: type in a cell and the totals follow. */
function Sheet({ seed }: { seed: number }) {
  const [cells, setCells] = useState(() => ["North", "South", "West"].map((_, r) => ["Jan", "Feb", "Mar"].map((_, c) => String(60 + ((seed * 31 + r * 47 + c * 29) % 140)))));
  const n = (v: string) => Number(v) || 0, row = (r: number) => cells[r].reduce((t, v) => t + n(v), 0), col = (c: number) => cells.reduce((t, r) => t + n(r[c]), 0);
  return (
    <table className="computer-sheet">
      <thead><tr><th /><th>Jan</th><th>Feb</th><th>Mar</th><th>Total</th></tr></thead>
      <tbody>
        {["North", "South", "West"].map((name, r) => (
          <tr key={name}><th>{name}</th>
            {cells[r].map((v, c) => <td key={c}><input value={v} inputMode="numeric" aria-label={`${name} ${c + 1}`} onChange={(e) => setCells((old) => old.map((line, i) => (i === r ? line.map((x, j) => (j === c ? e.target.value : x)) : line)))} /></td>)}
            <td><b>{row(r)}</b></td></tr>
        ))}
        <tr><th>Total</th>{[0, 1, 2].map((c) => <td key={c}><b>{col(c)}</b></td>)}<td><b>{[0, 1, 2].reduce((t, c) => t + col(c), 0)}</b></td></tr>
      </tbody>
    </table>
  );
}

const MEETING = ["Can everyone see my screen?", "You are on mute.", "Sorry, you go ahead.", "No, you go ahead.", "Let us take that offline.", "I have to drop at the hour.", "Is that a new background?", "Can you hear me now?"];
/** A video meeting: faces in boxes, one of them talking, and a mute button. */
function Call({ people, user, onLeave }: { people: readonly string[]; user: string; onLeave: () => void }) {
  const faces = [...people.slice(0, 5), user], [beat, setBeat] = useState(0), [muted, setMuted] = useState(true);
  useEffect(() => { const timer = window.setInterval(() => setBeat((b) => b + 1), 2600); return () => window.clearInterval(timer); }, []);
  const talking = (beat * 3) % Math.max(1, faces.length - 1);
  return (
    <div className="computer-call">
      <div className="computer-faces">{faces.map((name, i) => <div key={i} data-talking={i === talking || undefined}><i style={{ background: `hsl(${(i * 67 + name.length * 23) % 360} 45% 62%)` }} /><span>{i === faces.length - 1 ? `${name} (you)` : name}</span></div>)}</div>
      <p>{faces.length > 1 ? `${faces[talking]}: "${MEETING[beat % MEETING.length]}"` : "Nobody else has joined yet."}</p>
      <p><button aria-pressed={muted} onClick={() => setMuted(!muted)}>{muted ? "Unmute" : "Mute"}</button> <button onClick={onLeave}>Leave</button></p>
    </div>
  );
}

/** A desk with windows and a pointer. */
function Desk({ model, world, audio, onClose, job }: Shell) {
  const apps: ComputerApp[] = [...(job ? ["work" as const] : []), ...(model.apps ?? [])];
  const [open, setOpen] = useState<ComputerApp | undefined>(job ? "work" : undefined);
  const [item, setItem] = useState<number>();
  const [menu, setMenu] = useState(false);
  const [dialling, setDialling] = useState(false);
  const online = useRef(!model.dialup);
  const [play, setPlay] = useState<ComputerGame>();
  const [round, setRound] = useState(0);
  const pad = useRef<Pad>({ x: 0, y: 0, a: false });
  const files = useMemo(() => computerFiles(model, world), [model, world]);
  const mail = useMemo(() => computerMail(model, world), [model, world]);
  const [note, setNote] = useState(() => files[0].lines.join("\n"));
  const late = model.from >= 2003;
  const title = (app: ComputerApp) => TITLES[app][late ? 1 : 0];

  const launch = (app: ComputerApp) => {
    void audio?.sound(beeps([79], 0.05), "computer-key");
    setMenu(false), setItem(undefined), setPlay(undefined), setOpen(app);
    if ((app === "web" || app === "mail") && !online.current) {
      setDialling(true);
      void audio?.sound(beeps(DIAL, 0.13), "computer-dial");
    }
  };
  useEffect(() => {
    if (!dialling) return;
    const timer = window.setTimeout(() => { online.current = true; setDialling(false); }, DIAL.length * 130 + 300);
    return () => window.clearTimeout(timer);
  }, [dialling]);
  const back = () => {
    if (menu) return setMenu(false);
    if (play) return setPlay(undefined);
    if (item !== undefined) return setItem(undefined);
    if (open) return setOpen(undefined);
    onClose();
  };
  const atWork = open === "work" && !!job;
  useKeys((e) => {
    if (atWork) return false;
    if (e.key === "Escape") return back(), true;
    if (play) {
      const arrow = ARROWS[e.key];
      if (arrow) pad.current = { x: arrow[0], y: arrow[1], a: pad.current.a };
      else if (e.key === " " || e.key === "Enter") pad.current = { ...pad.current, a: true };
      else return false;
      return true;
    }
    return false;
  });

  const list = (rows: string[], pick: (i: number) => void) => (
    <ul className="computer-rows">{rows.map((row, i) => <li key={i} onClick={() => pick(i)}>{row}</li>)}</ul>
  );
  const page = (children: ReactNode) => <div className="computer-page">{children}</div>;
  const body: ReactNode =
    !open ? null
    : open === "work" ? (job ? <WorkTask key={job.stage} job={job} world={world} audio={audio} onLeave={() => setOpen(undefined)} /> : page(<p>Nothing more to do at the screen for now.</p>))
    : dialling ? page(<p className="computer-dial">Dialling the provider…<br />Nobody can use the telephone until this is finished.</p>)
    : open === "files" ? (item === undefined ? list(files.map((f) => f.name), setItem) : page(files[item].lines.map((l, i) => <p key={i}>{l || " "}</p>)))
    : open === "notes" ? <textarea className="computer-note" value={note} spellCheck={false} aria-label="Notes" onChange={(e) => setNote(e.target.value)} />
    : open === "sheet" ? <Sheet seed={world.day} />
    : open === "call" ? <Call people={world.people} user={world.user} onLeave={() => setOpen(undefined)} />
    : open === "mail" ? (
      item === undefined
        ? mail.length ? list(mail.map((m) => `${m.from || "Unknown"} — ${m.text}`), setItem) : page(<p>No new mail.</p>)
        : page(<><p><b>From: {mail[item].from || "Unknown"}</b></p><p>{mail[item].text}</p></>)
    )
    : open === "web" ? page(
      <>
        <h3>{world.place} {late ? "Today" : "On-Line"}</h3>
        {!late && <p className="computer-marquee">Welcome to our home page! You are visitor number {String(1000 + world.day * 7).padStart(6, "0")}.</p>}
        <h4>News</h4>
        {world.news.length ? <ul>{world.news.map((n, i) => <li key={i}>{late ? n : <u>{n}</u>}</li>)}</ul> : <p>Nothing new today.</p>}
        <h4>Weather</h4>
        <ul>{world.forecast.map((f, i) => <li key={i}>{f}</li>)}</ul>
        {!late && <p className="computer-small">This page is best viewed at 640 by 480. Under construction.</p>}
      </>,
    )
    : open === "game" ? (
      play ? (
        <div className="computer-play">
          <Play name={play} mono={false} round={round} pad={pad} />
          <button onClick={() => setRound((n) => n + 1)}>Again</button>
        </div>
      ) : list(["Worm", "Catch", "Runner"], (i) => { setPlay((["worm", "catch", "runner"] as const)[i]); setRound((n) => n + 1); })
    )
    : page(
      <p>
        It is {world.time}. {world.forecast[0]}. {world.news[0] ? `People are talking about this: ${world.news[0]} ` : ""}
        {mail.length ? `You have ${mail.length} messages. ` : ""}{world.asks.length ? `You said you would: ${world.asks[0].what}.` : "Nothing is waiting on you."}
      </p>,
    );

  return (
    <div className="computer-screen computer-desktop">
      <div className="computer-icons">
        {apps.map((app) => <button key={app} onClick={() => launch(app)}><Icon app={app} /><span>{title(app)}</span></button>)}
      </div>
      {open && (
        <div className="computer-window" role="group" aria-label={title(open)}>
          <header>
            <span>{title(open)}{item !== undefined || play ? <button className="computer-up" onClick={() => (play ? setPlay(undefined) : setItem(undefined))}>Back</button> : null}</span>
            <button aria-label="Close window" onClick={() => { setOpen(undefined); setItem(undefined); setPlay(undefined); }}>×</button>
          </header>
          {body}
        </div>
      )}
      {menu && (
        <ul className="computer-menu">
          {apps.map((app) => <li key={app} onClick={() => launch(app)}><Icon app={app} />{title(app)}</li>)}
          <li onClick={onClose}>Shut down</li>
        </ul>
      )}
      <footer>
        <button aria-expanded={menu} onClick={() => setMenu(!menu)}>{late ? "Menu" : "Start"}</button>
        <span>{open ? title(open) : ""}</span>
        <b>{world.time}</b>
      </footer>
    </div>
  );
}

export function ComputerPanel({ runtime, model, audio, onClose }: { runtime: Runtime; model: ComputerModel; audio?: ComputerAudio | null; onClose: () => void }) {
  const { state } = runtime.engine, setting = runtime.engine.world.pack.setting, p = state.player;
  const world = useMemo((): ComputerWorld => {
    const people = state.actors.filter((a) => a.kind === "human" && !a.dead && a.id !== p.id && knowsPlayer(runtime, a)).slice(0, 12);
    const day = Math.floor(state.clock / 86400);
    return {
      seed: state.manifest.seed, day, year: setting?.year ?? 2000, culture: setting?.culture, place: setting?.location ?? "Town",
      user: p.name.split(" ")[0], time: timeLabel(state.clock),
      people: people.map((a) => a.name.split(" ")[0]),
      asks: (state.asks ?? []).flatMap((ask) => {
        const by = state.actors.find((a) => a.id === ask.by);
        return by ? [{ from: by.name.split(" ")[0], what: ask.what }] : [];
      }),
      // A typist's letters are in the script of the place; on a screen the work stays in the game's language.
      script: model.shell !== "typewriter" || !setting ? undefined
        : model.look === "tray" ? (inRegion(setting, [JP]) ? "ja" : (setting.year ?? 0) < 1956 ? "hant" : "hans") : inRegion(setting, [USSR]) ? "cyrillic" : undefined,
      news: setting ? talkOf(setting, "*") : [],
      balance: setting ? amountIn(setting, p.inventory.coin ?? 0, true) : undefined,
      forecast: setting
        ? ["Today", "Tomorrow", "The day after"].map((label, d) => {
            const w = weatherAt(skySeed(state.manifest), setting.climate, setting.season, (day + d) * 86400 + 13 * 3600);
            return `${label}: ${w.label}, ${Math.round(w.tempC)}°`;
          })
        : [],
    };
    // The clock moves while this is open; what the machine holds does not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runtime, model]);
  const [, refresh] = useState(0);
  const [feedback, setFeedback] = useState<{ who?: string; text: string; ok: boolean; payoff: string }>();
  const waiting = runtime.engine.deskJob();
  const fits = waiting && (waiting.site === model.site || (waiting.site === "office" && model.site === "mainframe"));
  const job: Job | undefined = waiting && fits ? { ...waiting, done: (right, of) => { runtime.command({ type: "deskwork", right, of }); refresh((n) => n + 1); } } : undefined;
  const onOutcome = useCallback((ok: boolean, label: string) => {
    // Defer out of child setState updaters so App never updates mid-render.
    queueMicrotask(() => {
      runtime.command({ type: "craftwork", site: model.site, ok, label });
      const fb = runtime.engine.craftFeedback;
      if (fb) setFeedback({ ...fb });
      refresh((n) => n + 1);
    });
  }, [runtime, model.site]);
  const shell = { model, world, audio, onClose, job, onOutcome };
  return createPortal(
    <div className="device-backdrop" role="dialog" aria-modal="true" data-modal="true" aria-label={model.name} onClick={onClose}>
      <div className={`computer computer-${model.shell} is-${model.look}`} onClick={(e) => e.stopPropagation()}>
        {model.shell === "console" ? <Console {...shell} /> : model.shell === "desk" ? <Desk {...shell} />
          : model.shell === "typewriter" ? <Typewriter {...shell} /> : model.shell === "adding" ? <Adding {...shell} /> : model.shell === "telegraph" ? <Telegraph {...shell} />
          : model.shell === "switchboard" ? <Switchboard {...shell} /> : model.shell === "composing" ? <Composing {...shell} />
          : model.shell === "keypunch" ? <Keypunch {...shell} /> : model.shell === "loom" ? <Loom {...shell} />
          : model.shell === "lathe" ? <LatheMachine {...shell} /> : model.shell === "spin" ? <SpinMachine {...shell} />
          : model.shell === "foundry" ? <FoundryMachine {...shell} /> : model.shell === "turbine" ? <TurbineMachine {...shell} />
          : model.shell === "refinery" ? <RefineryMachine {...shell} /> : model.shell === "kiln" ? <KilnMachine {...shell} />
          : model.shell === "mill" ? <MillMachine {...shell} /> : model.shell === "craftkiln" ? <CraftKilnMachine {...shell} />
          : model.shell === "vat" ? <VatMachine {...shell} /> : model.shell === "beampress" ? <BeamPressMachine {...shell} />
          : model.shell === "bake" ? <BakeMachine {...shell} /> : model.shell === "apothecary" ? <ApothecaryMachine {...shell} />
          : model.shell === "clockmaker" ? <ClockmakerMachine {...shell} /> : model.shell === "joinery" ? <JoineryMachine {...shell} />
          : model.shell === "dairy" ? <DairyMachine {...shell} /> : model.shell === "thresh" ? <ThreshMachine {...shell} />
          : model.shell === "nursery" ? <NurseryMachine {...shell} /> : model.shell === "sluice" ? <SluiceMachine {...shell} />
          : model.shell === "marketscale" ? <ScaleMachine {...shell} /> : model.shell === "marketauction" ? <AuctionMachine {...shell} />
          : model.shell === "markettea" ? <TeahouseMachine {...shell} />
          : model.shell === "govarchive" ? <GovArchiveMachine {...shell} /> : model.shell === "govassembly" ? <GovAssemblyMachine {...shell} />
          : model.shell === "scriptorium" ? <ScriptoriumMachine {...shell} /> : model.shell === "observatory" ? <Observatory runtime={runtime} {...shell} />
          : model.shell === "clinic" ? <ClinicPanel runtime={runtime} {...shell} />
          : <TextShell {...shell} />}
        {feedback && (
          <div className="fm-feedback" data-ok={feedback.ok ? "yes" : "no"} role="status">
            <b>{feedback.ok ? "★" : "✕"} {feedback.payoff}</b>
            {feedback.who && <span>{feedback.who}: “{feedback.text}”</span>}
          </div>
        )}
        <p className="computer-name">
          <span>{model.name} · {world.year}</span>
          <button onClick={onClose}>{["console", "tty", "basic", "dos", "desk", "turbine", "refinery"].includes(model.shell) || model.look === "electric" || model.look === "calc" || model.look === "cnc" || model.look === "arc" ? "Step away" : "Get up"}</button>
        </p>
      </div>
    </div>,
    document.body,
  );
}
