import { lazy, Suspense } from "react";
import type { Engine } from "../core/engine";
import type { WorldSetting } from "../content/geography/types";
import type { StartingCharacter } from "../runtime/preparation";
import { formatHistoricalYear } from "../core/calendar";
import { ArrivalPortrait } from "./ArrivalPortrait";
import { aimLabel } from "../content/goals/types";
import { useArrival } from "./use-arrival";
import { arrivalBackdrop, birthPercentile } from "./arrival-data";
import "./arrival.css";

const ArrivalMap = lazy(() => import("./ArrivalMap").then((m) => ({ default: m.ArrivalMap })));

export function Arrival({ setting, engine, character, ready = !!engine, onEnter, onCancel, options }: {
  options: React.ReactNode;
  setting: WorldSetting;
  engine?: Engine;
  character?: StartingCharacter;
  ready?: boolean;
  onEnter: () => void;
  onCancel: () => void;
}) {
  const { requested, setRequested, leaving, opening, player, age, appearance, sex, scene, aim, work, vessel } = useArrival({ setting, engine, character, ready, onEnter });
  const birth = birthPercentile(setting.year);
  return <div className={`arrival${leaving ? " is-leaving" : ""}${opening ? " is-opening" : ""}`} data-modal="true" inert={leaving} role="dialog" aria-modal="true" aria-label={`Begin ${setting.characterName}'s life`} onAnimationEnd={(event) => {
    if (event.target === event.currentTarget && event.animationName === "arrival-depart") onEnter();
  }}>
    <div className="arrival-scene" style={{ backgroundImage: `url(${arrivalBackdrop(setting)})` }} />
    <div className="arrival-top"><span>Universal History Simulator</span><button type="button" onClick={onCancel}>{scene ? "Edit" : "Back"}</button></div>
    <section className="arrival-strip">
      <div className="arrival-person" aria-busy={!player}>
        <ArrivalPortrait appearance={appearance} age={age} />
        <div className="arrival-identity">
          <h1>{player?.name ?? setting.characterName}</h1>
          {player ? <div className="arrival-details is-ready">
            <p>{age} · {sex === "female" ? "Woman" : sex === "male" ? "Man" : "Person"} · {player.role}</p>
            {!engine && <p className="arrival-loading arrival-goal" role="status">Preparing your world…</p>}
            {scene && <p className="arrival-goal">{scene}</p>}
            {work && <p className="arrival-goal"><small>Today's work</small>{work}</p>}
            {aim && <p className="arrival-aim"><small>{aimLabel(aim)}</small>{aim.text}</p>}
          </div> : <div className="arrival-details">
            <p className="arrival-loading" role="status">Preparing life…</p>
            <div className="arrival-text-stars" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ left: `${8 + (i * 37) % 85}%`, top: `${15 + (i * 23) % 80}px`, animationDelay: `${i * -.7}s` }} />)}</div>
          </div>}
        </div>
      </div>
      <div className="arrival-location">
        {!vessel && <Suspense fallback={<div className="arrival-map" style={{ aspectRatio: "36 / 17" }} />}><ArrivalMap lon={setting.lon} lat={setting.lat} year={setting.year} place={setting.location} /></Suspense>}
        <p>{vessel?.name ?? setting.location} · {formatHistoricalYear(setting.year)}</p>
      </div>
      <div className="arrival-time">
        {options}
        {birth !== null && <><div className="arrival-ring" style={{ background: `conic-gradient(#ddb66e ${birth}%, #5d6370 ${birth}% 100%)` }}><div><strong>{birth}%</strong></div></div><p>of all estimated human births came before this life</p><a href="https://www.prb.org/news/how-many-people-have-ever-lived-on-earth/" target="_blank" rel="noreferrer">Population Reference Bureau</a></>}
        <button className="arrival-enter" type="button" disabled={!engine || requested} onClick={() => setRequested(true)}>{requested ? "Entering life…" : engine ? "Enter life →" : "Preparing life…"}</button>
      </div>
      <div className={ready ? "arrival-progress is-ready" : "arrival-progress"} aria-hidden="true" />
    </section>
  </div>;
}
