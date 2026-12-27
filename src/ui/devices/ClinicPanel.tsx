import { useEffect, useState } from "react";
import type { ComputerModel, ComputerWorld } from "../../content/computers";
import type { Treatment } from "../../content/health/infections";
import type { Runtime } from "../../runtime/session";
import { machineSound } from "../../audio/sfx";
import type { ComputerAudio } from "./ComputerPanel";

export function ClinicPanel({
  runtime,
  model,
  world,
  audio,
  onClose,
}: {
  runtime: Runtime;
  model: ComputerModel;
  world: ComputerWorld;
  audio?: ComputerAudio | null;
  onClose: () => void;
}) {
  const [tick, setTick] = useState(0);
  const [selected, setSelected] = useState<string>();
  const [note, setNote] = useState<string>("");
  const [treatedCount, setTreatedCount] = useState(0);

  const engine = runtime.engine;
  const cases = engine.hospitalCases();
  const active = cases.find((c) => c.id === selected) ?? cases[0];
  const year = world.year;
  const inv = engine.state.player.inventory;
  const remedies = (inv["herbal-remedy"] ?? 0) + (inv["pressed-herbarium"] ?? 0) + (inv.herbs ?? 0);
  const dressings = inv["clean-dressing"] ?? 0;
  const antibiotics = inv["antibiotic-course"] ?? 0;
  const salts = inv["rehydration-salts"] ?? 0;
  const selfCare = engine.careOptions("player").filter((o) => o.fits && !o.unavailable);

  const act = (treatment: Treatment) => {
    if (!active) return;
    runtime.command({ type: "triage", target: active.id, treatment });
    void audio?.sound(machineSound("craft-win", 0), "clinic-treat");
    const fb = engine.craftFeedback;
    setNote(fb ? `${fb.text} (${fb.payoff})` : `Treated ${active.name}.`);
    setTreatedCount((n) => n + 1);
    setTick((n) => n + 1);
  };

  const treatSelf = (treatment: Treatment) => {
    runtime.command({ type: "care", target: "player", treatment });
    void audio?.sound(machineSound("craft-win", 0), "clinic-self");
    setNote("Ward staff attended to your care.");
    setTick((n) => n + 1);
  };

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); onClose(); }
      else if (ev.key === "1" && active) { ev.preventDefault(); act("consult"); }
      else if (ev.key === "2" && active) { ev.preventDefault(); act("nurse"); }
      else if (ev.key === "3" && active) { ev.preventDefault(); act("clean-wound"); }
      else if (ev.key === "4" && active) { ev.preventDefault(); act("remedy"); }
      else if (ev.key === "5" && active && (year >= 1945 || (active.ailmentId === "venom" && year >= 1900))) { ev.preventDefault(); act("medicine"); }
      else if (ev.key === "6" && active && year >= 1970) { ev.preventDefault(); act("rehydration"); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const sevTier = (c: (typeof cases)[number]) =>
    c.trend === "worsening" || c.unsetBone || c.openWound || c.severity >= 0.85 ? "high" : c.severity >= 0.45 ? "mid" : "low";
  const severityLabel = (c: (typeof cases)[number]) => {
    const t = sevTier(c);
    return t === "high" ? (c.unsetBone || c.openWound ? "Urgent" : "Critical") : t === "mid" ? "Feverish" : "Stable";
  };
  const modeLabel = year >= 1945 ? "Clinical Vitals & Chart" : year >= 1860 ? "Fever Chart & Stethoscope" : "Pulse & Ward Register";
  const bacterial = !!active?.ailmentId && ["wound", "plague", "childbed"].includes(active.ailmentId);
  const pulseBpm = active ? Math.round(72 + active.severity * 44) : 72;

  return (
    <div className={`fm-panel fm-clinic is-${model.look}`} data-tick={tick}>
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{cases.length} {cases.length === 1 ? "patient" : "patients"} · {treatedCount} treated</b>
      </div>

      {selfCare.length > 0 && (
        <div className="clinic-self-bar">
          <span>Your own condition needs care:</span>
          <div className="clinic-self-actions">
            {selfCare.slice(0, 3).map((o) => (
              <button key={o.treatment} onClick={() => treatSelf(o.treatment)}>
                {o.label}{o.coin ? ` (${o.coin}c)` : " (ward care)"}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="clinic-grid">
        <div className="clinic-roster" role="listbox" aria-label="Hospital ward patients">
          {cases.map((c) => (
            <button
              key={c.id}
              type="button"
              role="option"
              aria-selected={active?.id === c.id}
              className="clinic-row"
              data-selected={active?.id === c.id || undefined}
              onClick={() => setSelected(c.id)}
            >
              <div className="clinic-row-top">
                <strong>{c.name}</strong>
                <span className="clinic-tag" data-sev={sevTier(c)}>
                  {severityLabel(c)}
                </span>
              </div>
              <small>{c.admitted ? "In ward bed" : "Outpatient"} · {c.role}, {c.age}</small>
              <div className="clinic-chips">
                {c.treatedCare && <span>Nursed</span>}
                {c.treatedMedicine && <span>Antibiotic</span>}
                {c.treatedFluids && <span>Fluids</span>}
                {c.unsetBone && <span data-warn="yes">Unset bone</span>}
                {c.openWound && <span data-warn="yes">Open wound</span>}
              </div>
            </button>
          ))}
        </div>

        {active && (
          <div className="clinic-chart">
            <div className="clinic-chart-head">
              <div>
                <strong>{active.name}</strong>
                <small>{active.role}, age {active.age} · {active.admitted ? "Admitted in ward" : "Town clinic call"}</small>
              </div>
              <span className="clinic-mode">{modeLabel}</span>
            </div>

            <div className="clinic-vitals">
              <svg viewBox="0 0 220 34" aria-hidden="true">
                <path
                  d="M0,18 L34,18 L44,6 L52,29 L60,14 L68,18 L112,18 L122,5 L130,29 L138,14 L146,18 L220,18"
                  fill="none"
                  stroke={sevTier(active) === "high" ? "#f07c62" : "#6ee2b0"}
                  strokeWidth="2"
                />
              </svg>
              <div>
                <b>Pulse ~{pulseBpm} bpm</b>
                <small>{active.ailmentName}{active.trend ? ` · ${active.trend}` : ""}</small>
              </div>
            </div>

            <p className="clinic-symptoms">
              <b>Observed signs:</b> {active.symptoms.join(", ")}.
              {active.injuryName ? ` Injury: ${active.injuryName}.` : ""}
            </p>
            {active.assessment && (
              <p className="clinic-note">
                <b>Chart note ({active.assessment.by}):</b> {active.assessment.text}
              </p>
            )}

            <div className="clinic-stock">
              <span>Dispensary kit:</span>
              <b>{remedies} remedies</b>
              <b>{dressings} dressings</b>
              {year >= 1945 && <b>{antibiotics} antibiotic</b>}
              {year >= 1970 && <b>{salts} ORS</b>}
            </div>

            <div className="fm-controls clinic-actions">
              <button data-ready={active.unsetBone || undefined} onClick={() => act("consult")}>
                [1] {active.unsetBone ? "Set & splint broken bone" : "Examine & update chart"}
              </button>
              <button data-active={active.treatedCare || undefined} onClick={() => act("nurse")}>
                [2] Cool water &amp; nursing
              </button>
              <button data-ready={active.openWound || undefined} onClick={() => act("clean-wound")}>
                [3] Wash &amp; bind wound
              </button>
              <button data-ready={(!!active.ailmentId && !active.treatedCare) || undefined} onClick={() => act("remedy")}>
                [4] Give herbal draught
              </button>
              {(year >= 1945 || (active.ailmentId === "venom" && year >= 1900)) && (
                <button
                  className="fm-primary"
                  data-ready={((bacterial || active.ailmentId === "venom") && !active.treatedMedicine) || undefined}
                  onClick={() => act("medicine")}
                >
                  [5] {active.ailmentId === "venom" ? "Give antivenom" : "Start antibiotic course"}
                </button>
              )}
              {year >= 1970 && (
                <button
                  className="fm-primary"
                  data-ready={(active.ailmentId === "flux" && !active.treatedFluids) || undefined}
                  onClick={() => act("rehydration")}
                >
                  [6] Oral rehydration salts
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {note && (
        <div className="fm-feedback" data-ok="yes" role="status">
          <b>★ {note}</b>
        </div>
      )}
    </div>
  );
}
