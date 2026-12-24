import { useEffect, useRef, useState } from "react";
import { ChevronRight, Clock3, Coins, EyeOff, MessageCircle, Pause, Play, Sparkles, Sprout } from "lucide-react";
import { workIcon } from "./task-icons";
import { BASKET_SIZE } from "../core/livelihood";
import type { Runtime } from "../runtime/session";

/** "½h", "7h", "1½h": a step's length at a glance. */
const span = (hours: number) => {
  const half = Math.round(hours * 2) / 2;
  if (half < 1) return "½h";
  return `${Math.floor(half)}${half % 1 ? "½" : ""}h`;
};
const seen = (hint: string) => {
  try {
    return localStorage.getItem(`uhs.hint.${hint}`) === "1";
  } catch {
    return true;
  }
};
const see = (hint: string) => {
  try {
    localStorage.setItem(`uhs.hint.${hint}`, "1");
  } catch {
    /* Hints come back without storage; nothing else depends on it. */
  }
};

/** Today's work: the step in hand, where, how long, and one thing to press.
 * Opened, the day's steps, how it is going and what it should pay. */
export function WorkCard({ runtime, onDetails, carded, onFieldAction }: { runtime: Runtime; onDetails: () => void; carded: boolean; onFieldAction: () => void }) {
  const [open, setOpen] = useState(false);
  const [closedOn, setClosedOn] = useState<number>();
  const [cheer, setCheer] = useState<number>();
  const engine = runtime.engine;
  const plan = engine.workPlan();
  const JobIcon = workIcon(engine.state.player.role);
  const day = Math.floor(engine.state.clock / 86400);
  const mainDone = !!plan && !plan.field && plan.done >= plan.stages.length && !plan.waiting;
  const side = plan?.side;
  // The trade first, then the garden; the day is done when both are.
  const garden = mainDone && side && !side.done ? side : undefined;
  const finished = mainDone && !garden;
  const was = useRef(finished);
  useEffect(() => {
    if (finished && was.current === false) setCheer(day);
    was.current = finished;
  }, [finished, day]);
  useEffect(() => {
    if (cheer === undefined) return;
    const t = setTimeout(() => setCheer(undefined), 3600);
    return () => clearTimeout(t);
  }, [cheer]);
  if (!plan || closedOn === day || (finished && cheer !== day)) return null;
  const p = engine.state.player.pos;
  const station = plan.station;
  const now = Math.min(plan.done, plan.steps.length - 1);
  const near = (at: { x: number; y: number; space: string }) => at.space === p.space && Math.hypot(at.x - p.x, at.y - p.y) < 1.6;
  const field = plan.field, gather = plan.gather, pass = field?.selected, house = finished ? undefined : plan.house;
  const hostAct = house?.here ? engine.workHere() : undefined;
  const round = pass?.id ?? (gather && !gather.choosing ? gather.id : undefined);
  const here = plan.scene ? false : gather ? gather.here : field ? field.here : garden ? near(garden.pos) : !!engine.workHere() || (!!station && near(station.pos));
  // Indoors, Go goes through the door to the bench itself.
  const target = plan.scene ? plan.scene.pos : garden ? garden.pos : station && station.pos.space !== "outside" ? station.pos : plan.door;
  const place = plan.scene ? plan.scene.label : garden ? "your garden" : plan.where;
  const first = house?.wants[0];
  const task = house ? (first ? `${first.name}: ${first.dish}${house.wants.length > 1 ? ` +${house.wants.length - 1}` : ""}` : house.closed ? "Closed for the night" : house.guests ? `${house.guests} in the house` : "A quiet house") : gather ? gather.title : field ? field.words?.title ?? (here ? "Choose fieldwork" : "Work your field") : finished ? "Done for today" : garden ? garden.task : plan.steps[now].task;
  const hours = gather || field || finished || garden || plan.steps[now].scene === "hunt" ? undefined : plan.hours[now] || undefined;
  const late = hours !== undefined && plan.deadline !== undefined && engine.state.clock < plan.deadline &&
    engine.state.clock + hours * 3600 > plan.deadline;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const progress = house?.here ? [house.tray.length ? `In hand: ${house.tray.join(", ").toLowerCase()}` : undefined, typeof house.pot === "number" ? `pot ready in ${house.pot} min` : `pot ${house.pot}`, `till ${house.till}`].filter(Boolean).join(" · ") : plan.coming ? `${plan.coming} is coming over` : gather && !gather.choosing ? `${gather.count}/${BASKET_SIZE} handfuls · ${gather.label}` : pass && field?.words && (coarse
    ? `${pass.count}/${pass.count + pass.cells.length} ${field.words.unit.split(" ")[0]}`
    : `${pass.count} of ${pass.count + pass.cells.length} ${field.words.unit}`);
  const walking = runtime.autopilot?.plan.kind === "go";
  const hint = finished || walking || carded || field || gather || house ? undefined
    : here ? (seen("hold") || plan.done > 0 ? undefined : "hold")
    : target && !seen("go") ? "go" : undefined;
  if (plan.done > 0 && !seen("hold")) see("hold");
  const go = () => {
    if (!target) return;
    see("go");
    if (field) runtime.setGuide("work");
    runtime.setOff({ kind: "go", to: target, label: place ?? task, field: !!field });
  };
  const hunting = plan.activity === "Looking for game" && !finished;
  const quick = hunting && !plan.waiting ? (
    <button className="primary" onClick={() => runtime.autopilot ? runtime.stop() : runtime.setOff({ kind: "workday" })}>
      {runtime.autopilot ? "Stop" : "Hunt"}
    </button>
  ) : finished || (plan.waiting && (carded || plan.coming)) ? undefined
    : plan.waiting && !plan.scene ? (
      <button className="primary" onClick={() => { engine.reofferCard(); runtime.emit(false); }} aria-label="Answer" title="Answer">
        <MessageCircle size={14} />
      </button>
    )
    : round ? <button className="primary" onClick={() => {
      if (runtime.autopilot?.plan.kind === "workday") runtime.stop();
      else { runtime.setOff({kind:"workday", workPass:round}); runtime.emit(false); onFieldAction(); }
    }} aria-pressed={runtime.autopilot?.plan.kind === "workday"} title={gather ? "Walk to the patch, gather and carry your basket home" : "Walk the row and work each patch until the pass is finished"}>
      {runtime.autopilot?.plan.kind === "workday" ? <Pause size={12} aria-hidden /> : <Play size={12} aria-hidden />}
      {runtime.autopilot?.plan.kind === "workday" ? "Stop" : gather ? (gather.home ? "Take home" : "Gather") : pass?.count ? "Resume row" : "Work row"}
    </button>
    : (field?.here || gather?.choosing) ? (!carded && <button className="primary" onClick={() => {
      const action = engine.workHere();
      if (action) { onFieldAction(); runtime.command(action.command); }
    }}>Choose</button>)
    : here && garden ? (
      <button className="primary" onClick={() => runtime.command({ type: "interact", target: garden.id, action: "tend-plot" })}>
        <Sprout size={13} />
        Tend
      </button>
    )
    : house?.here ? (hostAct?.command.type === "interact" ? <button className="primary" title={hostAct.label} onClick={() => runtime.command(hostAct.command)}>{hostAct.label.split(" ")[0]}</button> : undefined)
    : here && engine.fishingHere() ? <button className="primary" onClick={() => runtime.openFishing()}>Fish</button>
    : here && coarse ? (
      <button className="primary" data-hint={hint === "hold" || undefined} aria-pressed={runtime.workHold !== undefined} onClick={() => runtime.toggleWork()}>
        {runtime.workHold !== undefined ? "Stop" : "Work"}
      </button>
    )
    : here ? <span className="work-hold" data-hint={hint === "hold" || undefined}><kbd>F</kbd>hold</span>
    : walking ? <button onClick={() => runtime.stop()}>Stop</button>
    : target ? <button className="primary" data-hint={hint === "go" || undefined} onClick={go}>Go</button>
    : undefined;
  const earned = engine.state.today?.made.coin;
  return (
    <section
      className="work-card"
      data-open={open || undefined}
      data-here={here || undefined}
      data-field={field || gather ? true : undefined}
      data-holding={runtime.workHold !== undefined || undefined}
      data-finished={finished || undefined}
      aria-label="Today's work"
    >
      <div className="work-row">
        <button className="work-card-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className="work-icon">{finished ? <Sparkles size={15} /> : garden ? <Sprout size={15} /> : <JobIcon size={15} />}</span>
          <span className="work-title">
            <b key={task}>{coarse && pass && field?.words ? field.words.verb : task}</b>
            {!finished && place && <span className="work-sub">{progress || place}</span>}
          </span>
          {hours !== undefined && (
            <span className="work-span" data-late={late || undefined} title={late ? "This runs past your deadline" : undefined}>
              <Clock3 size={11} />
              {span(hours)}
            </span>
          )}
          {finished && earned ? <span className="work-span"><Coins size={11} />{earned}</span> : null}
        </button>
        {quick && <div className="work-quick work-actions">{quick}</div>}
      </div>
      {hint && <p className="work-hint" role="status">{hint === "go" ? "Start here" : coarse ? "Tap Work to start" : "Hold F to work"}</p>}
      <div className="work-body">
        <ol className="work-steps" aria-label={`${plan.done} of ${plan.stages.length} done`}>
          {house?.wants.map((w) => (
            <li key={w.id} data-now={w.sore || undefined}>
              <i />
              <span>{w.name}: {w.dish}</span>
              {w.minutes > 0 && <em>{w.minutes} min</em>}
              <small>{w.kind === "pot" ? "from the pot" : w.kind === "bar" ? "from the bar" : w.kind === "bed" ? "show them a place" : w.kind === "sell" ? "at the door" : "go to them"}</small>
            </li>
          ))}
          {house && (
            <li>
              <i />
              <span>{house.served} served{house.lost ? `, ${house.lost} left wanting` : ""}{house.owner ? ` · board ${house.board}${house.watered ? ", drink watered" : ""} · ${house.repute}` : ""}</span>
              <small>{house.drink !== undefined && `${house.drink} measures of drink · `}{house.larder} in the larder{house.fire ? "" : " · the fire is out"}</small>
            </li>
          )}
          {house?.chores.map((c) => (
            <li key={c}>
              <i />
              <span>{c[0].toUpperCase() + c.slice(1)}</span>
            </li>
          ))}
          {!house && plan.steps.map((s, i) => (
            <li key={s.name} data-done={i < plan.done || undefined} data-now={(i === plan.done && !garden) || undefined}>
              <i />
              <span>{s.task}</span>
              {!gather && plan.hours[i] > 0 && <em>{span(plan.hours[i])}</em>}
              {plan.places[i] && <small>{plan.places[i]!.label}</small>}
            </li>
          ))}
          {side && (
            <li data-done={side.done || undefined} data-now={garden ? true : undefined}>
              <i />
              <span>{side.task}</span>
            </li>
          )}
        </ol>
        <div className="work-foot">
          <span className="work-meter" title="How the day is going" aria-label={`How the day is going: ${plan.quality + 3} of 5`}>
            {[0, 1, 2, 3, 4].map((n) => <i key={n} data-on={n <= plan.quality + 2 || undefined} />)}
          </span>
          {plan.expect !== undefined && <span className="work-span" title="Expected pay"><Coins size={11} />{plan.expect}</span>}
          <button className="work-more" onClick={() => setClosedOn(day)} aria-label="Hide until tomorrow" title="Hide until tomorrow">
            <EyeOff size={14} />
          </button>
          <button className="work-more" onClick={onDetails} aria-label="About today's work" title="About today's work">
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}
