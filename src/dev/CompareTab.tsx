import { useEffect, useState, useSyncExternalStore } from "react";
import { silence } from "../audio/ambience";
import { comparisons, type Comparison } from "../audio/comparisons";
import type { AudioDirector } from "../audio/director";
import { asBuild, soundParts, type Build, type SoundPart } from "../audio/soundscape";

const STORE = "uhs-sound-votes-v1";
type Vote = Build | "same";
const titles: Record<SoundPart, string> = { ambience: "Places and weather", footsteps: "Footsteps", speech: "Speech", interface: "Interface and events" };
const votesKept = (): Record<string, Vote> => {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") ?? {};
  } catch {
    return {};
  }
};

/** Plays the two builds of each sound side by side and counts which is
 * preferred. Blind unless asked: which button is which is drawn afresh each
 * time the tab opens, and shown once you have chosen. */
export function CompareTab({ director }: { director: AudioDirector }) {
  const { builds } = useSyncExternalStore(director.subscribe, director.getSnapshot);
  const [blind, setBlind] = useState(true);
  const [flipped] = useState(() => new Set(comparisons.filter(() => Math.random() < 0.5).map((c) => c.id)));
  const [votes, setVotes] = useState(votesKept);
  const [judged, setJudged] = useState(() => new Set<string>());
  const [playing, setPlaying] = useState("");

  useEffect(() => {
    // The world's own weather would play over everything here.
    void director.pinScene(silence, "current");
    return () => {
      director.quiet();
      void director.pinScene(undefined);
    };
  }, [director]);

  const sides = (c: Comparison): [Build, Build] => (blind && flipped.has(c.id) ? ["improved", "current"] : ["current", "improved"]);
  const play = (c: Comparison, build: Build) => {
    const key = `${c.id}:${build}`, stop = playing === key && !!c.mix;
    director.quiet();
    void director.pinScene(stop || !c.mix ? silence : c.mix, build);
    if (c.make) void director.speak(asBuild(build, c.make));
    setPlaying(stop ? "" : key);
  };
  const vote = (c: Comparison, choice: Vote) => {
    const next = { ...votes, [c.id]: choice };
    setVotes(next);
    setJudged(new Set(judged).add(c.id));
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* Optional. */
    }
    void fetch("/api/audio-verdict", { method: "POST", body: JSON.stringify({ compare: c.id, part: c.part, preferred: choice, blind }) }).catch(() => {});
  };
  const count = (part: SoundPart, choice: Vote) => comparisons.filter((c) => c.part === part && votes[c.id] === choice).length;
  const name = (build: Build) => (build === "current" ? "Current" : "Improved");

  return (
    <section className="audio-effects">
      <div className="audio-label">CURRENT AND IMPROVED</div>
      <h3>Which one sounds right?</h3>
      <p>
        Play both, then choose. They are close in loudness, so judge the sound. Votes are kept here and in artifacts/audio-review/verdicts.jsonl.
        In the game, press \ to switch between the two as you walk.
      </p>
      <div className="compare-game">
        <strong>The game plays</strong>
        {soundParts.map((part) => (
          <label key={part}>
            <input type="checkbox" checked={builds[part] === "improved"} onChange={(e) => director.setBuild([part], e.target.checked ? "improved" : "current")} />
            Improved {titles[part].toLowerCase()}
          </label>
        ))}
        <button onClick={() => soundParts.forEach((part) => director.setBuild([part], count(part, "improved") > count(part, "current") ? "improved" : "current"))}>
          Use what I voted for
        </button>
      </div>
      <label className="compare-blind">
        <input type="checkbox" checked={blind} onChange={(e) => setBlind(e.target.checked)} />
        Hide which is which until I choose
      </label>
      {soundParts.map((part) => (
        <div key={part} className="compare-part">
          <h4>
            {titles[part]}
            <small>
              Improved {count(part, "improved")} · Current {count(part, "current")} · No difference {count(part, "same")}
            </small>
          </h4>
          {comparisons.filter((c) => c.part === part).map((c) => {
            const [a, b] = sides(c), shown = !blind || judged.has(c.id), picked = shown ? votes[c.id] : undefined;
            return (
              <div key={c.id} className="compare-row" role="group" aria-label={c.label}>
                <span>{c.label}</span>
                {[a, b].map((build, i) => (
                  <button key={build} aria-pressed={playing === `${c.id}:${build}`} onClick={() => play(c, build)}>
                    ▶ {shown ? name(build) : i ? "B" : "A"}
                  </button>
                ))}
                <span className="compare-votes">
                  {([[a, shown ? name(a) : "A"], ["same", "Same"], [b, shown ? name(b) : "B"]] as const).map(([choice, label]) => (
                    <button key={choice} aria-pressed={picked === choice} onClick={() => vote(c, choice)}>
                      {choice === "same" ? label : `Prefer ${label}`}
                    </button>
                  ))}
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </section>
  );
}
