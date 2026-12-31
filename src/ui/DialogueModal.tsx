import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { BookOpen, CircleHelp, History, Languages, Send, X } from "lucide-react";
import { setRealLanguage, useRealLanguage } from "./real-language";
import { sexFromName } from "../content/characters/name-sex";
import type { Runtime } from "../runtime/session";
import { dialogueTurn, commitDialogue, explainDialogue, knowsPlayer, type DialogueReply, type DialogueLine } from "../narrator/dialogue";
import { npcFacing } from "./CharacterSprite";
import { Likeness } from "./Likeness";
import { LifeStorySheet } from "./CharacterPanel";
import type { Expression } from "../render/portraits/constructed";
import { calm, useTypewriter } from "./motion";
import { visemeFor, type Viseme } from "../render/portraits/constructed";
import { CueMark } from "./CueMark";
import { gameAudio } from "../audio/director";
import { greet, voice, type Sound } from "../audio/sfx";
import { talkerOf, voiceOf } from "../audio/voices";
import { improved } from "../audio/soundscape";
import { spoken } from "../audio/speech";
import { tongueAt, tongueNamed } from "../audio/tongues";
import type { CueKind } from "../core/combat";
import type { CallIn } from "../core/types";
import { Board, Choices, plotColours, type SpeechLook } from "./PlotCard";
import { plotTemplate } from "../core/plot";
import { regardCue, regardLabel, regardNotches, REGARD_NOTCHES } from "../core/regard";
import { hash } from "../core/random";
import type { Engine } from "../core/engine";

export function ReadingToast({runtime, heard, look, solid = false}: {runtime: Runtime; heard: ReturnType<Engine["overheardReading"]>; look: SpeechLook; /** Faces are the 3D view's. */ solid?: boolean}) {
  const [cursor, setCursor] = useState<{key: string; index: number}>();
  const state = runtime.engine.state;
  const key = heard && JSON.stringify([state.manifest.seed, runtime.engine.world.pack.setting?.year, state.player.pos.space, Math.floor(state.clock / 3600), heard.passage.title]);
  const lines = heard?.passage.lines;
  const index = key && lines ? (cursor?.key === key ? cursor.index : hash(key) % lines.length) : 0;
  const line = lines?.[index];
  useEffect(() => {
    if (!key || !line || !lines) return;
    let timer: number;
    const schedule = () => {
      window.clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(() => setCursor({key, index:(index + 1) % lines.length}),
        Math.min(20000, 10000 + line[1].length * 55));
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", schedule); };
  }, [key, lines, line, index]);
  if (!heard || !line) return null;
  const {reader, passage} = heard;
  const speech = <div className="reading-line">
    <div className="plot-portrait"><Likeness appearance={runtime.appearanceFor(reader)} age={reader.age ?? 30} id={reader.id} solid={solid} speaking motion="npc" facing={npcFacing(reader.id)} /></div>
    <div role="status" aria-live="polite" aria-atomic="true">
      <strong>{reader.name}</strong> <small>{passage.title} {line[0]} · translated</small>
      <p>{line[1]}</p>
    </div>
  </div>;
  return <div className="plot-floor reading-toast" data-look={look} style={look === "new" ? undefined : plotColours(runtime)}>
    <div className="plot-speech"><Board look={look}>{speech}</Board></div>
  </div>;
}

function Action({ text }: { text: string }) {
  return <em className="dialogue-action">{/[.!?]$/.test(text) ? text : `${text}.`}</em>;
}

/** A line spoken in its own language. A click fades to the English and back. */
function Glossed({ line, name }: { line: DialogueLine; name?: string }) {
  const [english, setEnglish] = useState(false);
  const action = line.action && <Action text={line.action} />;
  const label = name && <strong>{name}: </strong>;
  if (!line.original) return <>{action}{label}{line.text}</>;
  return (<>{action}
    <span
      className="dialogue-glossed"
      data-english={english || undefined}
      role="button"
      tabIndex={0}
      title={english ? "Show original" : line.language ? `${line.language}. Show English` : "Show English"}
      onClick={() => setEnglish(!english)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setEnglish(!english);
        }
      }}
    >
      <span lang="und" aria-hidden={english}>{label}{line.original}</span>
      <span aria-hidden={!english}>{label}{line.text}</span>
    </span>
  </>);
}

/** What the other person is saying, arriving as speech does. A click shows
 * the rest at once. */
function SpokenLine({ line, name, heard, onSpeaking, onLetter, voice: speaking, onPhrase, pending }: { onPhrase: (seconds: number, ends: string) => void; line: DialogueLine; name?: string; heard: Set<string>; onSpeaking: (speaking: boolean) => void; onLetter: (letter: string) => void; voice: () => Sound; /** More of the line is still on its way. */ pending?: boolean }) {
  const text = line.original ?? line.text;
  // Opening the reply box redraws the line; it has been said once already.
  const typed = useTypewriter(text, heard.has(text), speaking, onLetter, onPhrase);
  const done = typed.done && !pending;
  useEffect(() => {
    if (done) heard.add(text);
    onSpeaking(!done);
    return () => onSpeaking(false);
  }, [done, onSpeaking, heard, text]);
  if (done) return <p className="dialogue-line npc"><Glossed line={line} name={name} /></p>;
  return (
    <p className="dialogue-line npc" onClick={typed.skip} data-typing>
      {line.action && <Action text={line.action} />}
      {name && <strong>{name}: </strong>}
      {typed.text}
      {/* Holds the line's full height from the first letter, so nothing below it jumps. */}
      <span className="dialogue-unspoken" aria-hidden="true">{text.slice(typed.text.length)}</span>
    </p>
  );
}

const genderLabel = (actor: { name: string; origin?: { sex?: string }; appearance?: { physique?: { sex?: string } } }) => {
  const sex = actor.origin?.sex ?? actor.appearance?.physique?.sex ?? sexFromName(actor.name);
  return sex === "female" ? "Female" : sex === "male" ? "Male" : "Person";
};

export function DialogueModal({ runtime, actorId, situation, said, look, solid = false, onClose, onTrade }: { runtime: Runtime; actorId: string; /** What the conversation opens on, when the player did not start it. */ situation?: string; /** A line they already spoke in the world, which the conversation picks up from. */ said?: string; look: SpeechLook; /** Faces are the 3D view's. */ solid?: boolean; onClose: () => void; /** The person agreed to show their goods or look at yours. */ onTrade?: () => void }) {
  const actor = runtime.engine.state.actors.find((candidate) => candidate.id === actorId);
  const houses = runtime.engine.state.households, mine = houses?.find((h) => h.members.includes(runtime.engine.state.player.id));
  const owesHouse = !!mine && !!houses?.some((h) => h.members.includes(actorId) && h.credit?.from === mine.id);
  const [history, setHistory] = useState<DialogueLine[]>(() => said ? [{ speaker: "npc", text: said }] : []);
  const [input, setInput] = useState("");
  const [responding, setResponding] = useState(true);
  const [full, setFull] = useState(false);
  const [calling, setCalling] = useState(false);
  const firstChoice = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(!said);
  // Read once: meeting them in this conversation should not change the header mid-talk.
  const [known] = useState(() => !!actor && knowsPlayer(runtime, actor));
  const [lastTime] = useState(() =>
    actor?.memories.filter((m) => /^spoke:[^:]*:\s*\S/.test(m)).at(-1)?.split(":").slice(2).join(":").trim(),
  );
  const [error, setError] = useState("");
  // The turn itself failed, as against a reply that arrived and whose gift did not.
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Their life story, read over the conversation without ending it.
  const [reading, setReading] = useState(false);
  const readingRef = useRef(reading);
  readingRef.current = reading;
  const [explanation, setExplanation] = useState("");
  const [explainOpen, setExplainOpen] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const explainAbort = useRef<AbortController>(null);
  const [left, setLeft] = useState(false);
  // Someone keeping a counter is there to sell: no need to talk them round first.
  const [trading, setTrading] = useState(() => runtime.engine.traders(a => a.id === actorId).some((t) => t.actor.pos.space !== "outside" && runtime.engine.shopKeeper(t.actor.pos.space) === actorId));
  const [giftNotice, setGiftNotice] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  // The face the NPC wears. The model names it with the line; failing that,
  // how they already feel about the player is a better guess than nothing.
  const [mood, setMood] = useState<Expression | undefined>(undefined);
  // How they took what was just said. The world already pops this mark over
  // their head; while the conversation is open, the portrait is where it can
  // actually be seen. The serial restarts the animation on a repeat.
  const [took, setTook] = useState<{ cue: CueKind; serial: number } | null>(
    null,
  );
  const heard = useRef(new Set<string>(said ? [said] : [])).current;
  // Cancels a line waiting on its beat, so closing mid-reply says nothing.
  const beat = useRef<(() => void) | null>(null);
  // Which mouth shape the portrait holds, written per letter as the line
  // arrives. A ref, not state: the canvas samples it, and a re-render of the
  // whole conversation for every character is not worth a moving lip.
  const viseme = useRef<Viseme>("closed");
  const scrollRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const reply = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController>(null);
  const inFlight = useRef(false);
  const closedRef = useRef(false);
  const leadTimer = useRef<number | null>(null);
  const anchoredTurn = useRef<string | null>(null);
  const [viewport, setViewport] = useState<{ height: number; top: number; keyboard: boolean } | null>(null);
  const latest = history.at(-1);
  // The reply while it is still being written; it joins `history` when it is whole.
  const [arriving, setArriving] = useState<DialogueLine | undefined>(undefined);
  const lines = arriving ? [...history, arriving] : history;
  const started = useRef(false);
  const hear = (signal: AbortSignal) => (partial: { text: string; mood?: Expression; action?: string }) => {
    if (signal.aborted) return;
    if (partial.mood) setMood(partial.mood);
    if (!partial.text) return;
    started.current = true;
    setArriving({ speaker: "npc", text: partial.text, action: partial.action });
  };
  /** Puts the finished line up, without the beat when its start is already showing. */
  const land = (line: DialogueLine[]) => {
    if (!started.current) return say(() => setHistory(line));
    started.current = false;
    setArriving(undefined);
    setHistory(line);
  };
  /** A reply that never arrived leaves nothing of itself on screen: no half line, no face made for it. */
  const fail = (reason: string) => {
    started.current = false;
    setArriving(undefined);
    setMood(undefined);
    setError(reason);
    setFailed(true);
  };
  const realLanguage = useRealLanguage();
  // Read at request time, so toggling mid-conversation takes effect on the next line.
  const realRef = useRef(realLanguage);
  realRef.current = realLanguage;
  const situationRef = useRef(situation);

  const commit = (said: string, reply: DialogueReply) => {
    const { before, after, received } = commitDialogue(runtime, actorId, said, reply);
    if (before !== undefined && after !== undefined && before !== after) show(regardCue(after - before, after));
    if (received?.result?.status === "completed" && reply.receive) {
      setGiftNotice(`${actor?.name ?? "NPC"} gave you ${reply.receive.name}!`);
      setMood("smile");
      void gameAudio()?.event("gather");
    } else if (received?.result?.reason) setError(received.result.reason);
  };
  /**
   * A beat between the face changing and the words starting. People react
   * before they speak, and landing both on the same frame reads as a card
   * being turned over rather than as someone taking something in.
   */
  const mouth = (letter: string) => {
    viseme.current = visemeFor(letter);
  };
  const say = (speak: () => void) => {
    if (calm()) return speak();
    const timer = window.setTimeout(speak, 200);
    beat.current = () => window.clearTimeout(timer);
  };
  /** Plays the mark, and the small movement and note that sell it. */
  const show = (cue: CueKind) => {
    setTook({ cue, serial: Date.now() });
    if (cue === "warm") void gameAudio()?.event("warm");
    else if (cue === "anger") void gameAudio()?.event("anger");
  };

  useEffect(() => {
    if (said) {
      heard.add(said);
      return () => { abort.current?.abort(); explainAbort.current?.abort(); };
    }
    const controller = new AbortController();
    abort.current = controller;
    void dialogueTurn(runtime, actorId, "", [], controller.signal, realRef.current, situationRef.current, hear(controller.signal)).then((result) => {
      if (controller.signal.aborted) return;
      runtime.onRecord?.("dialogue", { actorId, opening: result.text, error: result.error });
      setBusy(false);
      if (result.error) fail(result.error);
      else {
        setMood(result.mood);
        commit("", result);
        if (result.trade) setTrading(true);
        if (result.leave || result.ended) setLeft(true);
        land([{ speaker: "npc", text: result.text, original: result.original, language: result.language, action: result.action, context: result.context }]);
      }
    });
    // Closing the conversation stops the request rather than paying for a
    // reply nobody will read.
    return () => { abort.current?.abort(); explainAbort.current?.abort(); };
  }, [actorId, runtime, attempt]);

  useLayoutEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const sync = () => {
      const height = Math.round(vv.height);
      const top = Math.round(vv.offsetTop);
      const keyboard = window.innerHeight - vv.height > 100 || vv.offsetTop > 0;
      setViewport((prev) =>
        prev && prev.height === height && prev.top === top && prev.keyboard === keyboard
          ? prev
          : { height, top, keyboard },
      );
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const npcLines = box.querySelectorAll<HTMLElement>(".dialogue-line.npc");
    const replyLine = !error && (!busy || !!arriving) && npcLines.length
      ? npcLines[npcLines.length - 1]
      : null;
    const turnKey = `${lines.length}:${full ? "full" : "turn"}`;
    const tall = !!replyLine && replyLine.offsetHeight > box.clientHeight;
    // Keep the reader's scroll position once a tall reply anchors, including when streaming finishes.
    if (tall && anchoredTurn.current === turnKey) return;
    const top = tall
      ? Math.max(0, replyLine.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop)
      : box.scrollHeight;
    if (tall) anchoredTurn.current = turnKey;
    else anchoredTurn.current = null;
    box.scrollTo({ top, behavior: full && !arriving && !viewport?.keyboard ? "smooth" : "instant" });
  }, [history, arriving, full, busy, error, viewport?.height, viewport?.keyboard]);

  // Cleared on a clock rather than on the animation ending, because with
  // reduced motion there is no animation to end.
  useEffect(() => {
    if (!took) return;
    const timer = window.setTimeout(() => setTook(null), 1400);
    return () => window.clearTimeout(timer);
  }, [took]);

  // A face does not hold one expression until the next thing is said. Once
  // the line is out and a few seconds have passed, it settles back to
  // whatever this person's resting face is.
  useEffect(() => {
    if (!mood || speaking) return;
    const timer = window.setTimeout(() => setMood(undefined), 5000);
    return () => window.clearTimeout(timer);
  }, [mood, speaking]);
  useEffect(() => {
    runtime.conversingMood = mood;
    return () => { runtime.conversingMood = undefined; };
  }, [runtime, mood]);

  useEffect(() => () => {
    beat.current?.();
    if (leadTimer.current !== null) window.clearTimeout(leadTimer.current);
  }, []);
  // They have asked for a hand with their work; the answer is a choice, not something to type.
  const helpAsked = !!actor && !busy && !left && latest?.speaker === "npc" && runtime.engine.canWorkTogether(actor)
    ? runtime.engine.state.asks?.find((x) => x.by === actorId && x.kind === "help" && !x.accepted)
    : undefined;
  // Keep focus inside the dialogue modal across turns (input uses readOnly while busy).
  useEffect(() => {
    if (readingRef.current) return;
    if (reply.current) {
      if (document.activeElement !== reply.current) reply.current.focus({ preventScroll: true });
    } else if (!dialogRef.current?.contains(document.activeElement)) {
      (firstChoice.current ?? dialogRef.current)?.focus({ preventScroll: true });
    }
  }, [busy, responding, left, calling, !!helpAsked]);

  if (!actor) return null;
  const names = { player: runtime.engine.state.player.name, npc: actor.name };
  const last = lines.length - 1;
  const start = full ? 0 : lines[last]?.speaker === "npc" && lines[last - 1]?.speaker === "player" ? last - 1 : last;
  const recent = actor.encounters?.at(-1);
  const appearance = runtime.appearanceFor(actor);
  const resting: Expression =
    actor.trust < 0 ? "stern" : actor.trust > 2 ? "smile" : "neutral";
  const expression = busy && !arriving ? "thoughtful" : (mood ?? resting);
  // The voice follows the face: a cross line is spoken in a cross voice.
  const cross = ["angry", "stern", "disgust", "scowl"].includes(expression);
  const speaks = () => voice(voiceOf(actor), cross);
  const setting = runtime.engine.world.pack.setting;
  const aloud = (seconds: number, ends: string, language = "") => spoken(tongueNamed(language) ?? tongueAt(setting?.lon, setting?.lat, setting?.year), talkerOf(actor, cross), seconds, ends);
  useEffect(() => void gameAudio()?.sound(() => improved("speech") ? aloud(0.35, "!") : greet(voiceOf(actor)), "greet", 0, 2000), [actorId]);
  /** `again` resends the line already at the end of the history, so a retry is not said twice. */
  const submit = async (said = input, again = false) => {
    const text = said.trim();
    if (!text || busy || left || inFlight.current) return;
    inFlight.current = true;
    void gameAudio()?.interfaceSound("send");
    const next = again ? history : [...history, { speaker: "player" as const, text }];
    setHistory(next);
    if (!again) setInput("");
    setBusy(true);
    setError("");
    setFailed(false);
    setExplainOpen(false);
    setExplanation("");
    explainAbort.current?.abort();
    setExplaining(false);
    const controller = new AbortController();
    abort.current = controller;
    try {
      const result = await dialogueTurn(runtime, actorId, text, next, controller.signal, realRef.current, situationRef.current, hear(controller.signal));
      runtime.onRecord?.("dialogue", { actorId, input: text, response: result.text, error: result.error, aborted: result.aborted });
      if (controller.signal.aborted) return;
      setBusy(false);
      if (result.error) fail(result.error);
      else {
        setMood(result.mood);
        commit(text, result);
        if (!result.receive && result.ask === "accepted" && actor && runtime.engine.canWorkTogether(actor)) {
          const help = runtime.engine.state.asks?.find((x) => x.by === actorId && x.kind === "help" && x.accepted);
          if (help) setGiftNotice(`Meet ${actor.name} at work to ${help.what}. Choose how to help there.`);
        }
        if (result.trade) setTrading(true);
        if (result.leave || result.ended) {
          setLeft(true);
          setResponding(false);
          // Leave the line up a moment, then get out of the way of the walk.
          if (result.lead && actor?.errand?.label.startsWith("Showing you")) {
            if (leadTimer.current !== null) window.clearTimeout(leadTimer.current);
            leadTimer.current = window.setTimeout(() => { if (!readingRef.current) close(); }, 2200);
          }
        }
        land([...next, { speaker: "npc", text: result.text, original: result.original, language: result.language, action: result.action, context: result.context }]);
      }
    } finally {
      inFlight.current = false;
    }
  };
  const close = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    abort.current?.abort();
    explainAbort.current?.abort();
    beat.current?.();
    if (leadTimer.current !== null) {
      window.clearTimeout(leadTimer.current);
      leadTimer.current = null;
    }
    onClose();
  };
  // Asks the failed turn again: the player's line still waiting on an answer, or else the opening.
  const retry = failed && !busy && !left ? () => {
    if (latest?.speaker === "player") return void submit(latest.text, true);
    setError("");
    setFailed(false);
    setBusy(true);
    setAttempt(attempt + 1);
  } : undefined;
  const explain = async () => {
    const line = history.at(-1);
    if (explainOpen) { setExplainOpen(false); return; }
    if (!line || line.speaker !== "npc" || !line.context) return;
    setExplainOpen(true);
    if (explanation || explaining) return;
    const controller = new AbortController();
    explainAbort.current = controller;
    setExplaining(true);
    const result = await explainDialogue(line, controller.signal);
    if (controller.signal.aborted) return;
    setExplaining(false);
    setExplanation(result.explanation ?? result.error ?? "The explanation is unavailable.");
  };
  const callIn = (kind: CallIn) => {
    runtime.narrate([{ type: "converse", with: actorId, said: "", delta: 0, callIn: kind }]);
    setGiftNotice(runtime.engine.state.events.at(-1)?.text ?? null);
    setCalling(false);
    setMood("smile");
  };
  const first = actor?.name.split(" ")[0];
  const owed = actor ? ([["work", "Work beside me today"], ["lend", "Lend me something"], ["speak", "Speak for me"]] as const)
    .filter(([kind]) => !runtime.engine.callInProblem(actor, kind)) : [];
  const choices = calling ? [
    ...owed.map(([kind, label]) => ({ label, pick: () => callIn(kind) })),
    { label: "Never mind", pick: () => setCalling(false) },
  ] : undefined;
  const plot = runtime.engine.state.plot;
  const owing = !!plot && !plot.ended && (plot.owed ?? 0) > 0 && plot.cast[plotTemplate(plot)?.payee ?? "creditor"] === actorId;
  const pay = () => {
    const result = runtime.command({ type: "interact", target: actorId, action: "pay" });
    setGiftNotice(result?.status === "completed" ? runtime.engine.state.events.at(-1)?.text ?? null : result?.reason ?? "You have nothing they will take.");
  };
  const plotChoices = owing && !busy && !left && latest?.speaker === "npc" ? [
    { label: "Pay", pick: pay, primary: true },
    { label: "Soon", pick: () => void submit("I need more time.") },
    { label: "No", pick: () => void submit("No. I won't pay you.") },
  ] : [];

  const face = <div className="plot-portrait dialogue-portrait" data-took={took && !calm() ? took.cue : undefined}><Likeness appearance={appearance} age={actor.age ?? 30} id={actor.id} solid={solid} speaking={speaking} expression={expression} viseme={viseme} motion="npc" facing={npcFacing(actor.id)} /></div>;
  const showLastTime = !!lastTime && !full && history.length <= 1;
  const hasNotices = !!giftNotice || explainOpen || showLastTime;
  const floorStyle = {
    ...(look === "new" ? {} : plotColours(runtime)),
    ...(viewport ? { "--dialogue-vh": `${viewport.height}px`, "--dialogue-vtop": `${viewport.top}px` } : {}),
  } as CSSProperties;
  const inner = (
    <div className="dialogue-panel">
      <div className="dialogue-face">
        {actor.kind === "human"
          ? <button type="button" className="dialogue-life" aria-label={`Read ${actor.name}'s life story`} title="Life story" onClick={() => setReading(true)}>{face}<BookOpen size={12} /></button>
          : face}
        {took && (
          <span key={took.serial} className="dialogue-took" role="status">
            <CueMark cue={took.cue} />
            <b className="visually-hidden">
              {took.cue === "anger"
                ? `${actor.name} takes offence.`
                : took.cue === "warm"
                  ? `${actor.name} warms to you.`
                  : `${actor.name} takes it well.`}
            </b>
          </span>
        )}
      </div>
      <div className="dialogue-head">
        <div className="dialogue-title">
          <span className="plot-name">{actor.name}</span>
          {known && (
            <p className="dialogue-meta">
              {genderLabel(actor)} · {actor.age ?? "adult"} · {actor.role}
              {/* Where you stand with them. The mark that pops over the portrait
                  has to move something, or it is only a flourish. */}
              <span className="dialogue-regard" data-moved={took ? took.cue : undefined}>
                <span className="regard-notches" aria-hidden="true">
                  {Array.from({ length: REGARD_NOTCHES }, (_, i) => (
                    <i key={i} className={i < regardNotches(actor.trust) ? "on" : ""} />
                  ))}
                </span>
                {regardLabel(actor.trust)}
              </span>
              {(actor.owes || owesHouse) && <span>Owes you</span>}
            </p>
          )}
        </div>
        <div className="dialogue-tools">
          {history.length > 1 && <button type="button" className="icon-button" aria-label="Show the whole conversation" title="Earlier in this conversation" aria-pressed={full} onClick={() => setFull(!full)}><History size={16} /></button>}
          <button type="button" className="icon-button" aria-label="Explain this line" title="Why did they say this?" aria-expanded={explainOpen} disabled={busy || latest?.speaker !== "npc" || !latest.context} onClick={() => void explain()}><CircleHelp size={16} /></button>
          <button
            type="button"
            className="icon-button"
            aria-pressed={realLanguage}
            aria-label="Real language mode"
            title={realLanguage ? "Real language: on (click a line for English)" : "Real language: off"}
            onClick={() => setRealLanguage(!realLanguage)}
          >
            <Languages size={16} />
          </button>
          <button type="button" className="icon-button" aria-label="Close conversation" onClick={close}><X size={16} /></button>
        </div>
      </div>
      {hasNotices && (
        <div className="dialogue-notices">
          {giftNotice && <div className="dialogue-gift" role="status">{giftNotice}</div>}
          {explainOpen && <aside className="dialogue-explanation" role="status"><strong>Why this line?</strong> {explaining ? "Thinking…" : explanation}</aside>}
          {showLastTime && <p className="dialogue-last">Last time {names.player} said “{lastTime}”</p>}
        </div>
      )}
      <div className={`dialogue-history${full ? " is-full" : ""}`} ref={scrollRef} aria-live="polite">
        {lines.slice(start).map((line, i) => {
          const index = start + i;
          return line.speaker === "npc" && index === last ? (
            <SpokenLine key={index} line={line} name={last ? actor.name : undefined} heard={heard} onSpeaking={setSpeaking} onLetter={mouth} voice={speaks} onPhrase={(seconds, ends) => void gameAudio()?.speak(aloud(seconds, ends, line.language))} pending={!!arriving} />
          ) : (
            <p className={`dialogue-line ${line.speaker}${index < last - 1 ? " past" : ""}`} key={index}><Glossed line={line} name={names[line.speaker]} /></p>
          );
        })}
        {busy && !arriving && (
          <div className="dialogue-thinking" role="status">
            {latest && <strong>{actor.name}:</strong>}
            <span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" />
            <b className="visually-hidden">{latest ? " thinking" : `${actor.name} is thinking`}</b>
          </div>
        )}
        {error && !history.length && recent && runtime.engine.state.clock - recent.time < 300 && <p className="dialogue-last">{recent.text}</p>}
        {error && <p className="dialogue-error" role="alert">{error}{retry && <> Nothing has changed. <button type="button" onClick={retry}>Try again</button></>}</p>}
      </div>
      <div className="dialogue-foot">
        {responding && !left && !helpAsked && !calling && (
          <form className="dialogue-input" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            <input
              ref={reply}
              autoFocus
              data-walkable={busy ? undefined : ""}
              value={input}
              onChange={(event) => { if (!busy) setInput(event.target.value); }}
              placeholder={`Speak to ${actor.name}…`}
              aria-label="Your response"
              readOnly={busy}
              aria-busy={busy || undefined}
            />
            <button type="submit" aria-label="Send response" disabled={!input.trim() || busy}>{look === "new" ? <kbd>Enter</kbd> : <Send size={16} />}</button>
          </form>
        )}
        <div className="plot-speech-actions" data-ready>
          <Choices
            focus={firstChoice}
            items={choices ?? (helpAsked ? [
              { label: `Help: ${helpAsked.task}`, pick: () => { commit("I'll help you.", { text: "", ask: "accepted" }); close(); }, primary: true },
              { label: "Not now", pick: () => { commit("Not now.", { text: "", ask: "declined" }); setResponding(true); } },
            ] : [
              ...plotChoices,
              ...(!responding && !left ? [{ label: "Respond", pick: () => setResponding(true), primary: !plotChoices.length }] : []),
              ...(trading && onTrade && !busy && !left ? [{ label: "See what they have", pick: () => { abort.current?.abort(); onTrade(); }, primary: true }] : []),
              ...(owed.length && !busy && !left ? [{ label: `Call in ${first}'s debt`, pick: () => setCalling(true) }] : []),
              { label: left && !actor.terror?.fight ? `${first} has gone` : responding || left ? "Leave" : "Continue", pick: close, press: look === "new" ? "Esc" : undefined },
            ])}
          />
        </div>
      </div>
    </div>
  );
  return (
    <div
      className="plot-floor dialogue-floor"
      data-look={look}
      data-picked-up={said ? true : undefined}
      data-keyboard={viewport?.keyboard ? "true" : undefined}
      style={floorStyle}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="plot-speech dialogue-speech"
        role="dialog"
        aria-label={`Conversation with ${actor.name}`}
      >
        <Board look={look}>{inner}</Board>
      </section>
      {reading && <LifeStorySheet runtime={runtime} actor={actor} onClose={() => setReading(false)} />}
    </div>
  );
}
