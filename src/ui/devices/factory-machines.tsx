/** Historical industrial, workshop, agricultural and craft stations (3500 BCE to present)
 * rendered inside `ComputerPanel`: mills, pottery/dragon/glass/lime kilns,
 * bloomery/tatara/crucible/cupola/Bessemer/arc furnaces, dye/tan/boil vats,
 * oil/paper/cane presses & mine hoists, bakehouse ovens, apothecary benches,
 * clockmaker benches, joiner/shipwright/mason benches, dairy churns & milkers,
 * threshing floors & grain dryers, glasshouse/hydroponic nurseries, irrigation sluices,
 * lathes, spinning frames, steam turbines, refineries, gas retorts and rotary cement kilns. */

import { useEffect, useState } from "react";
import { machineSound, type MachineCue } from "../../audio/sfx";
import { useKeys, type ComputerAudio, type Shell } from "./ComputerPanel";

const play = (audio: ComputerAudio | null | undefined, cue: MachineCue, n = 0) =>
  void audio?.sound(machineSound(cue, n), `factory-${cue}`);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function Dial({ label, value, unit, min, max, targetLo, targetHi }: {
  label: string; value: number; unit: string; min: number; max: number; targetLo: number; targetHi: number;
}) {
  const frac = clamp((value - min) / (max - min), 0, 1);
  const deg = -120 + frac * 240;
  const ok = value >= targetLo && value <= targetHi;
  const warn = value > targetHi + (max - min) * 0.12;
  return (
    <div className="fm-dial" data-ok={ok || undefined} data-warn={warn || undefined}>
      <div className="fm-dial-face">
        <i style={{ transform: `rotate(${deg}deg)` }} />
        <b />
      </div>
      <span className="fm-dial-val">{value.toFixed(unit === "Hz" ? 1 : 0)} {unit}</span>
      <small>{label}</small>
    </div>
  );
}

/** Floating celebratory or mishap toast when a batch finishes or fails. */
function Celebrate({ badge }: { badge: { id: number; text: string; fail?: boolean } | null }) {
  if (!badge) return null;
  return (
    <div key={badge.id} className="fm-toast" data-fail={badge.fail || undefined} aria-live="polite">
      <span>{badge.fail ? "✕" : "★"} {badge.text}</span>
    </div>
  );
}

/** 1650 pole/treadle lathe -> 1800 screw-cutting engine lathe -> 1968 CNC turning centre. */
export function LatheMachine({ model, audio, onClose, onOutcome }: Shell) {
  const treadle = model.look === "treadle", cnc = model.look === "cnc";
  const targets = [14, 10, 10, 14, 8];
  const [diam, setDiam] = useState([20, 20, 20, 20, 20]);
  const [pos, setPos] = useState(0);
  const [rpm, setRpm] = useState(treadle ? 0 : cnc ? 920 : 320);
  const [done, setDone] = useState(0);
  const [chip, setChip] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(
    treadle ? "Pump the treadle (Space) to spin the spindle, slide with ←/→ and shave with C."
    : cnc ? "Jog X/Z carriage with ←/→, match the target profile (C) to finish the billet."
    : "Move the slide-rest (←/→) and feed the cutter (C) along the iron shaft."
  );

  useEffect(() => {
    if (!treadle) return;
    const id = setInterval(() => setRpm((r) => Math.max(0, r - 18)), 250);
    return () => clearInterval(id);
  }, [treadle]);

  const pump = () => {
    play(audio, treadle ? "creak" : "button", 1);
    setRpm((r) => Math.min(treadle ? 260 : cnc ? 1400 : 600, r + (treadle ? 95 : 80)));
  };
  const step = (d: number) => {
    play(audio, "crank", d > 0 ? 2 : 1);
    setPos((p) => clamp(p + d, 0, targets.length - 1));
  };
  const cut = () => {
    if (rpm < 60) { setMsg("Spindle too slow — drive the lathe up to speed first."); play(audio, "sort", 0); return; }
    play(audio, treadle ? "saw" : cnc ? "key-electric" : "punch", pos);
    setChip((c) => c + 1);
    setDiam((old) => {
      const next = [...old];
      next[pos] = Math.max(6, next[pos] - 2);
      if (next[pos] < targets[pos]) {
        play(audio, "craft-fail");
        setBadge({ id: Date.now(), text: "Cut undersize — blank scrapped!", fail: true });
        setMsg("Cut undersize! Blank scrapped — chuck a fresh piece.");
        onOutcome?.(false, "Cut lathe blank undersize");
        return [20, 20, 20, 20, 20];
      }
      if (next.every((v, i) => v === targets[i])) {
        const label = treadle ? "Turned spindle finished!" : "Shaft turned to gauge!";
        setDone((n) => n + 1);
        setBadge({ id: Date.now(), text: label });
        setMsg("Part turned to gauge! Fresh stock chucked.");
        play(audio, "craft-win");
        onOutcome?.(true, label);
        return [20, 20, 20, 20, 20];
      }
      setMsg(next[pos] === targets[pos] ? `Station ${pos + 1} right on gauge.` : `Shaved station ${pos + 1} to ${next[pos]} mm (target ${targets[pos]} mm).`);
      return next;
    });
  };
  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "ArrowLeft") return step(-1), true;
    if (e.key === "ArrowRight") return step(1), true;
    if (e.key === " ") return pump(), true;
    if (e.key.toLowerCase() === "c" || e.key === "Enter") return cut(), true;
    return false;
  });

  return (
    <div className={`fm-panel fm-lathe is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} finished · {rpm} RPM</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-workpiece" data-spin={rpm > 40 || undefined}>
        <div className="fm-chuck" />
        <div className="fm-stations">
          {diam.map((d, i) => (
            <div key={i} className="fm-station" data-at={i === pos || undefined} data-ok={d === targets[i] || undefined} onClick={() => setPos(i)}>
              <div className="fm-bar-target" style={{ height: `${targets[i] * 3}px` }} />
              <div className="fm-bar-stock" style={{ height: `${d * 3}px` }} />
              {chip > 0 && i === pos && <span key={chip} className="fm-shaving" />}
              <small>{d}/{targets[i]}</small>
            </div>
          ))}
        </div>
        <div className="fm-tailstock" />
      </div>
      <div className="fm-controls">
        <button onClick={() => step(-1)}>← Carriage</button>
        <button onClick={() => step(1)}>Carriage →</button>
        <button onClick={pump}>{treadle ? "Pump treadle (Space)" : cnc ? "Spindle +RPM" : "Belt speed +"}</button>
        <button className="fm-primary" onClick={cut}>{treadle ? "Feed gouge (C)" : cnc ? "Run pass (C)" : "Take cut (C)"}</button>
      </div>
    </div>
  );
}

/** 1770 spinning mule & water frame -> 1880 high-speed ring frame. */
export function SpinMachine({ model, audio, onClose, onOutcome }: Shell) {
  const [speed, setSpeed] = useState(55);
  const [progress, setProgress] = useState(0);
  const [broken, setBroken] = useState<boolean[]>(Array(8).fill(false));
  const [doffed, setDoffed] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const down = broken.filter(Boolean).length;

  useEffect(() => {
    const id = setInterval(() => {
      setBroken((old) => {
        const next = [...old];
        if (Math.random() < (speed / 260) && next.filter(Boolean).length < 4) {
          const i = Math.floor(Math.random() * 8);
          next[i] = true;
        }
        return next;
      });
      setProgress((p) => {
        const gain = Math.max(0, (speed / 12) * (1 - down * 0.28));
        if (p + gain >= 100) {
          setDoffed((d) => d + 1);
          setBadge({ id: Date.now(), text: "Full cop set doffed!" });
          play(audio, "craft-win");
          onOutcome?.(true, "Full cop set spun and doffed");
          return 0;
        }
        return p + gain;
      });
    }, 550);
    return () => clearInterval(id);
  }, [speed, down, audio, onOutcome]);

  const piece = (i: number) => {
    play(audio, "heddle", i);
    setBroken((old) => old.map((b, idx) => (idx === i ? false : b)));
  };
  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    const n = Number(e.key) - 1;
    if (n >= 0 && n < 8) return piece(n), true;
    if (e.key === "ArrowUp") return setSpeed((s) => clamp(s + 10, 20, 100)), true;
    if (e.key === "ArrowDown") return setSpeed((s) => clamp(s - 10, 20, 100)), true;
    return false;
  });

  return (
    <div className={`fm-panel fm-spin is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{doffed} sets doffed · Cop {Math.round(progress)}%</b>
      </div>
      <p className="fm-status">
        {down ? `${down} end${down > 1 ? "s" : ""} down! Press 1–8 or click glowing spindles to piece the broken thread.` : "All 8 spindles drawing clean yarn. Raise frame speed (↑/↓) carefully."}
      </p>
      <div className="fm-spindles" data-fast={speed >= 70 || undefined}>
        {broken.map((isDown, i) => (
          <button key={i} className="fm-spindle" data-down={isDown || undefined} onClick={() => piece(i)}>
            <span className="fm-thread" />
            <span className="fm-bobbin" style={{ height: `${18 + progress * 0.34}px` }} />
            <kbd>{i + 1}</kbd>
          </button>
        ))}
      </div>
      <div className="fm-meter"><i style={{ width: `${progress}%` }} /></div>
      <div className="fm-controls">
        <button onClick={() => (play(audio, "crank"), setSpeed((s) => clamp(s - 10, 20, 100)))}>Speed − ({speed}%)</button>
        <button onClick={() => (play(audio, "crank"), setSpeed((s) => clamp(s + 10, 20, 100)))}>Speed +</button>
        <button className="fm-primary" onClick={() => (play(audio, "shuttle"), setBroken(Array(8).fill(false)))}>Piece all ends</button>
      </div>
    </div>
  );
}

/** -1200 bloomery -> 100 crucible/blast -> 1400 tatara -> 1709 coke cupola -> 1856 Bessemer -> 1955 electric arc. */
export function FoundryMachine({ model, audio, onClose, onOutcome }: Shell) {
  const bloomery = model.look === "bloomery", crucible = model.look === "crucible", tatara = model.look === "tatara";
  const bessemer = model.look === "bessemer", arc = model.look === "arc";
  const loTemp = bloomery ? 1160 : tatara ? 1280 : crucible ? 1340 : 1420;
  const hiTemp = bloomery ? 1340 : tatara ? 1440 : crucible ? 1480 : 1600;
  const [temp, setTemp] = useState(bloomery ? 780 : tatara || crucible ? 860 : 980);
  const [charge, setCharge] = useState(2);
  const [carbon, setCarbon] = useState(4.0);
  const [blast, setBlast] = useState(false);
  const [skimmed, setSkimmed] = useState(false);
  const [heats, setHeats] = useState(0);
  const [sparkKey, setSparkKey] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string } | null>(null);
  const [msg, setMsg] = useState(
    bloomery ? "Layer iron ore and charcoal, pump the leather bellows to 1160–1340°C, tap the liquid slag and draw the iron bloom."
    : crucible ? "Pack wrought iron, charcoal and green leaf in the sealed crucibles, fire to 1340–1480°C, vent slag and draw wootz ingots."
    : tatara ? "Feed river iron-sand and pine charcoal, pump the fuigo bellows to 1280–1440°C, tap slag and draw tamahagane steel."
    : bessemer ? "Blow air through the molten iron until the white flame drops to pale straw (0.2–0.6% C), then pour."
    : arc ? "Charge scrap & lime flux, strike the graphite electrodes to 1500°C, skim slag and tap."
    : "Charge ore and coke, turn on the blast to 1450°C, skim slag and tap molten iron."
  );

  useEffect(() => {
    const id = setInterval(() => {
      setTemp((t) => clamp(t + (blast ? (arc ? 52 : bloomery ? 36 : 44) : -16), 720, 1700));
      if (blast && (bessemer || arc)) setCarbon((c) => Math.max(0.05, +(c - 0.16).toFixed(2)));
    }, 450);
    return () => clearInterval(id);
  }, [blast, bessemer, arc, bloomery]);

  const inHeat = temp >= loTemp && temp <= hiTemp;
  const inCarbon = (!bessemer && !arc) || (carbon >= 0.15 && carbon <= 0.75);
  const ready = charge >= 2 && inHeat && inCarbon && skimmed;
  const flameHue = temp < loTemp - 200 ? "#a82418" : temp < loTemp ? "#e8621c" : carbon > 0.75 && (bessemer || arc) ? "#fff4c8" : "#ffd66b";

  const addCharge = () => {
    play(audio, "handle");
    setSparkKey((k) => k + 1);
    setCharge((c) => Math.min(4, c + 1));
    setMsg(tatara ? "Layered black river iron-sand and pine charcoal." : bloomery ? "Added bog-iron ore and hardwood charcoal." : "Charged furnace with ore and flux.");
  };
  const toggleBlast = () => {
    play(audio, arc ? "plug" : "bellows");
    setSparkKey((k) => k + 1);
    setBlast((b) => !b);
  };
  const skim = () => {
    play(audio, "hammer", 1);
    setSkimmed(true);
    setMsg(bloomery || tatara ? "Slag tapped cleanly from the hearth runner." : "Slag skimmed clean from the molten bath.");
  };
  const tap = () => {
    if (!ready) {
      setMsg(
        charge < 2 ? (tatara ? "Layer more iron-sand and pine charcoal first." : bloomery ? "Add ore and charcoal first." : "Charge more ore/scrap first.")
        : !inHeat ? `Furnace at ${Math.round(temp)}°C — target heat is ${loTemp}–${hiTemp}°C.`
        : !inCarbon ? `Carbon at ${carbon.toFixed(2)}% — watch for the straw flame drop (0.15–0.75% C).`
        : "Clear the slag before drawing the heat."
      );
      play(audio, "sort", 0);
      return;
    }
    play(audio, bloomery || tatara ? "quench" : "cast");
    play(audio, "craft-win");
    setHeats((h) => h + 1);
    setBlast(false);
    setSkimmed(false);
    setCarbon(4.0);
    setTemp(bloomery ? 820 : 1020);
    setSparkKey((k) => k + 1);
    const label = bloomery ? `Iron bloom #${heats + 1} forged!`
      : crucible ? `Wootz steel ingot #${heats + 1} drawn!`
      : tatara ? `Tamahagane batch #${heats + 1} smelted!`
      : `Heat #${heats + 1} poured clean!`;
    setBadge({ id: Date.now(), text: label });
    setMsg(label);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1") return addCharge(), true;
    if (e.key === "2") return toggleBlast(), true;
    if (e.key === "3") return skim(), true;
    if (e.key === "4" || e.key === "Enter") return tap(), true;
    return false;
  });

  const heatFrac = clamp((temp - 720) / (1650 - 720), 0.15, 1);

  return (
    <div className={`fm-panel fm-foundry is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{heats} {bloomery ? "blooms" : crucible ? "ingots" : tatara ? "batches" : "heats"} · {Math.round(temp)}°C{(bessemer || arc) ? ` · ${carbon.toFixed(2)}% C` : ""}</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth" data-blast={blast || undefined}>
        <div className="fm-flame" style={{ background: `radial-gradient(circle at 50% 82%, ${flameHue}, #b83214 54%, #1c1210 92%)`, opacity: blast ? 0.95 : 0.48 }} />
        <svg className="fm-svg" viewBox="0 0 360 110" aria-hidden="true">
          {/* Furnace silhouette by era/culture */}
          {crucible ? (
            <g>
              <path d="M95,104 L110,36 L250,36 L265,104 Z" fill="#3a241b" stroke="#8a563c" strokeWidth="2" />
              {[136, 180, 224].map((cx, i) => (
                <g key={i}>
                  <path d={`M${cx - 12},88 Q${cx - 14},64 ${cx - 8},54 L${cx + 8},54 Q${cx + 14},64 ${cx + 12},88 Z`} fill="#5e3a28" stroke="#c87a48" strokeWidth="1.5" />
                  <ellipse cx={cx} cy={55} rx="7" ry="2.5" fill={flameHue} opacity={heatFrac} />
                </g>
              ))}
            </g>
          ) : tatara ? (
            <g>
              {/* Low clay box tatara + twin fuigo foot-bellows */}
              <rect x="115" y="48" width="130" height="54" rx="4" fill="#462b1f" stroke="#9e6644" strokeWidth="2" />
              <rect x="130" y="58" width="100" height="24" fill={flameHue} opacity={0.35 + heatFrac * 0.55} />
              <rect x="44" y="68" width="56" height="26" rx="3" fill="#6b4a2e" stroke="#a67c52" strokeWidth="1.5" className={blast ? "fm-bellows-pump" : ""} />
              <rect x="260" y="68" width="56" height="26" rx="3" fill="#6b4a2e" stroke="#a67c52" strokeWidth="1.5" className={blast ? "fm-bellows-pump-alt" : ""} />
              <line x1="100" y1="84" x2="115" y2="84" stroke="#9e7858" strokeWidth="4" />
              <line x1="245" y1="84" x2="260" y2="84" stroke="#9e7858" strokeWidth="4" />
            </g>
          ) : arc ? (
            <g>
              <path d="M110,48 L250,48 L236,102 L124,102 Z" fill="#262e34" stroke="#6c7c88" strokeWidth="2" />
              {[150, 180, 210].map((ex, i) => (
                <g key={i}>
                  <rect x={ex - 4} y="8" width="8" height={blast ? 56 : 42} fill="#181c20" stroke="#7a8c98" strokeWidth="1.5" />
                  {blast && <path d={`M${ex},64 L${ex - 5},76 L${ex + 4},84`} stroke="#8cf4ff" strokeWidth="2.5" fill="none" className="fm-arc-bolt" />}
                </g>
              ))}
              <ellipse cx="180" cy="86" rx="44" ry="8" fill={flameHue} opacity={heatFrac} />
            </g>
          ) : (
            <g>
              {/* Tapered clay bloomery / brick cupola / Bessemer vessel */}
              <path d={bessemer ? "M145,16 L215,16 L236,68 Q228,102 180,104 Q132,102 124,68 Z" : "M138,16 L222,16 L236,104 L124,104 Z"} fill="#3c261e" stroke="#8e5a40" strokeWidth="2" />
              <path d="M156,104 Q180,58 204,104 Z" fill={flameHue} opacity={0.45 + heatFrac * 0.55} className={blast ? "fm-flame-lick" : ""} />
              {bloomery && (
                <g className={blast ? "fm-bellows-pump" : ""}>
                  <path d="M52,70 L114,80 L114,90 L52,98 Z" fill="#704a2c" stroke="#b08252" strokeWidth="1.5" />
                  <line x1="114" y1="85" x2="132" y2="85" stroke="#8a7a6a" strokeWidth="4" />
                </g>
              )}
            </g>
          )}
          {/* Rising glowing sparks when blast is active or on action */}
          {(blast || sparkKey > 0) && [0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={`${sparkKey}-${i}`} cx={148 + i * 13} cy={78 - (i % 3) * 10} r={blast ? 2.4 : 1.6} fill={i % 2 ? "#ffe880" : "#ff8630"} className={`fm-spark fm-spark-${i}`} />
          ))}
        </svg>
        <div className="fm-hearth-stats">
          <span>Charge: <b>{charge}/4</b></span>
          <span>Slag: <b>{skimmed ? "Cleared" : "Thick"}</b></span>
          <span>{bessemer ? "Flame" : "Heat"}: <b>{temp < loTemp - 180 ? "Cherry" : temp < loTemp ? "Orange" : carbon > 0.75 && bessemer ? "Roaring white" : "Ready — DRAW NOW"}</b></span>
        </div>
      </div>
      <div className="fm-controls">
        <button onClick={addCharge}>[1] {tatara ? "Add iron-sand" : bloomery ? "Add charcoal" : "Charge ore"}</button>
        <button data-active={blast || undefined} onClick={toggleBlast}>[2] {arc ? "Arc power" : bloomery || tatara ? "Bellows" : crucible ? "Forced draft" : "Blast air"}: {blast ? "ON" : "OFF"}</button>
        <button onClick={skim}>[3] {bloomery || tatara ? "Tap slag" : "Skim slag"}</button>
        <button className="fm-primary" data-ready={ready || undefined} onClick={tap}>[4] {bloomery ? "Draw bloom" : crucible ? "Pull ingots" : tatara ? "Draw steel" : "Tap & pour"}</button>
      </div>
    </div>
  );
}

/** 1882 marble dynamo switchboard -> 1930 thermal turbine desk -> 1985 SCADA dispatch. */
export function TurbineMachine({ model, world, audio, onClose, onOutcome }: Shell) {
  const gridHz = world.place.match(/Pittsburgh|Chicago|New York|Boston|Detroit|Richmond|Oaxaca|Mexico|Toronto/i) ? 60 : 50;
  const [throttle, setThrottle] = useState(35);
  const [exciter, setExciter] = useState(40);
  const [phase, setPhase] = useState(90);
  const [synced, setSynced] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(`Bring turbine frequency to ${gridHz}.0 Hz and voltage to 11 kV, then close the breaker as the synchroscope crosses 12 o'clock.`);

  const freq = gridHz - 3.5 + (throttle / 100) * 7.0;
  const kv = 7.0 + (exciter / 100) * 8.0;
  const slip = freq - gridHz;

  useEffect(() => {
    const id = setInterval(() => {
      setPhase((p) => {
        const next = p + slip * 18 + (Math.abs(slip) < 0.15 ? 4 : 0);
        return ((next + 180) % 360 + 360) % 360 - 180;
      });
    }, 120);
    return () => clearInterval(id);
  }, [slip]);

  const inPhase = Math.abs(phase) <= 22;
  const freqOk = Math.abs(slip) <= 0.45;
  const kvOk = kv >= 10.4 && kv <= 11.6;

  const tie = () => {
    if (freqOk && kvOk && inPhase) {
      play(audio, "craft-win");
      const label = `Generator #${synced + 1} synced to grid!`;
      setSynced((s) => s + 1);
      setBadge({ id: Date.now(), text: label });
      setMsg(`Breaker closed cleanly in phase! Generator #${synced + 1} delivering load to the ${world.place} grid.`);
      onOutcome?.(true, label);
      setThrottle(38 + ((synced * 11) % 18));
      setExciter(35 + ((synced * 9) % 20));
    } else {
      play(audio, "craft-fail");
      setBadge({ id: Date.now(), text: "Breaker tripped out of phase!", fail: true });
      onOutcome?.(false, "Tripped turbine breaker out of phase");
      setMsg(
        !freqOk ? `Frequency off (${freq.toFixed(1)} Hz vs ${gridHz}.0 Hz) — adjust steam throttle.`
        : !kvOk ? `Voltage off (${kv.toFixed(1)} kV vs 11.0 kV) — trim field exciter.`
        : "Out of phase! Wait until the synchroscope needle passes 12 o'clock."
      );
    }
  };
  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "ArrowUp") return play(audio, "steam"), setThrottle((v) => clamp(v + 4, 0, 100)), true;
    if (e.key === "ArrowDown") return play(audio, "crank"), setThrottle((v) => clamp(v - 4, 0, 100)), true;
    if (e.key === "ArrowRight") return play(audio, "button"), setExciter((v) => clamp(v + 4, 0, 100)), true;
    if (e.key === "ArrowLeft") return play(audio, "button"), setExciter((v) => clamp(v - 4, 0, 100)), true;
    if (e.key === " " || e.key === "Enter") return tie(), true;
    return false;
  });

  return (
    <div className={`fm-panel fm-turbine is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{synced} units synced · Grid {gridHz} Hz</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-gauges">
        <Dial label="Frequency" value={freq} unit="Hz" min={gridHz - 4} max={gridHz + 4} targetLo={gridHz - 0.45} targetHi={gridHz + 0.45} />
        <div className="fm-synchro" data-ok={(freqOk && kvOk && inPhase) || undefined}>
          <div className="fm-synchro-face">
            <span className="fm-synchro-top" />
            <i style={{ transform: `rotate(${phase}deg)` }} />
            <b />
          </div>
          <small>{inPhase ? "IN PHASE" : slip > 0 ? "FAST →" : "← SLOW"}</small>
        </div>
        <Dial label="Bus Voltage" value={kv} unit="kV" min={7} max={15} targetLo={10.4} targetHi={11.6} />
      </div>
      <div className="fm-controls">
        <button onClick={() => (play(audio, "crank"), setThrottle((v) => clamp(v - 4, 0, 100)))}>Steam −</button>
        <button onClick={() => (play(audio, "steam"), setThrottle((v) => clamp(v + 4, 0, 100)))}>Steam + ({throttle}%)</button>
        <button onClick={() => (play(audio, "button"), setExciter((v) => clamp(v - 4, 0, 100)))}>Exciter −</button>
        <button onClick={() => (play(audio, "button"), setExciter((v) => clamp(v + 4, 0, 100)))}>Exciter +</button>
        <button className="fm-primary" data-ready={(freqOk && kvOk && inPhase) || undefined} onClick={tie}>Close Breaker (Space)</button>
      </div>
    </div>
  );
}

/** 1915 thermal cracking manifold -> 1948 catalytic cracker mimic panel -> 1985 DCS console. */
export function RefineryMachine({ model, audio, onClose, onOutcome }: Shell) {
  const [heat, setHeat] = useState(45);
  const [reflux, setReflux] = useState(40);
  const [pressure, setPressure] = useState(42);
  const [yieldPct, setYieldPct] = useState(0);
  const [batches, setBatches] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);

  const topTemp = 120 + heat * 1.4 - reflux * 0.6;
  const onSpec = topTemp >= 175 && topTemp <= 215 && pressure >= 30 && pressure <= 65;

  useEffect(() => {
    const id = setInterval(() => {
      setPressure((p) => clamp(p + (heat - 48) * 0.22 - (reflux - 45) * 0.08, 12, 96));
      setYieldPct((y) => {
        if (!onSpec) return Math.max(0, y - 2);
        if (y + 12 >= 100) {
          setBatches((b) => b + 1);
          setBadge({ id: Date.now(), text: "Distillate cut completed!" });
          play(audio, "craft-win");
          onOutcome?.(true, "Refinery distillate cut on spec");
          return 0;
        }
        return y + 12;
      });
    }, 550);
    return () => clearInterval(id);
  }, [heat, reflux, onSpec, audio, onOutcome]);

  const ventFlare = () => {
    play(audio, "steam");
    setPressure((p) => Math.max(25, p - 20));
  };
  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "ArrowUp") return play(audio, "bellows"), setHeat((h) => clamp(h + 5, 10, 100)), true;
    if (e.key === "ArrowDown") return play(audio, "crank"), setHeat((h) => clamp(h - 5, 10, 100)), true;
    if (e.key === "ArrowRight") return play(audio, "handle"), setReflux((r) => clamp(r + 5, 10, 100)), true;
    if (e.key === "ArrowLeft") return play(audio, "handle"), setReflux((r) => clamp(r - 5, 10, 100)), true;
    if (e.key === " ") return ventFlare(), true;
    return false;
  });

  const trays = [
    { name: "Naphtha / Petrol", lo: 150, hi: 215, col: "#58c896" },
    { name: "Kerosene", lo: 175, hi: 245, col: "#e8c448" },
    { name: "Diesel / Gas oil", lo: 205, hi: 280, col: "#d88438" },
  ];

  return (
    <div className={`fm-panel fm-refinery is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{batches} cuts run · {Math.round(topTemp)}°C · {Math.round(pressure)} bar</b>
      </div>
      <p className="fm-status">
        {pressure > 70 ? "Tower over-pressure! Open the overhead flare relief valve (Space)."
        : onSpec ? "Fractionator trays on-spec — drawing clean distillate cuts."
        : "Hold overhead temperature between 175–215°C and pressure between 30–65 bar."}
      </p>
      <div className="fm-column-wrap">
        <div className="fm-column">
          {trays.map((tr) => {
            const lit = topTemp >= tr.lo && topTemp <= tr.hi;
            return (
              <div key={tr.name} className="fm-tray" data-lit={lit || undefined}>
                <span>{tr.name}</span>
                <i style={{ background: lit ? tr.col : "#2a3036" }} />
              </div>
            );
          })}
        </div>
        <div className="fm-gauges">
          <Dial label="Column Top" value={topTemp} unit="°C" min={100} max={280} targetLo={175} targetHi={215} />
          <Dial label="Pressure" value={pressure} unit="bar" min={0} max={100} targetLo={30} targetHi={65} />
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${yieldPct}%` }} /></div>
      <div className="fm-controls">
        <button onClick={() => (play(audio, "crank"), setHeat((h) => clamp(h - 5, 10, 100)))}>Burner −</button>
        <button onClick={() => (play(audio, "bellows"), setHeat((h) => clamp(h + 5, 10, 100)))}>Burner + ({heat}%)</button>
        <button onClick={() => (play(audio, "handle"), setReflux((r) => clamp(r - 5, 10, 100)))}>Reflux −</button>
        <button onClick={() => (play(audio, "handle"), setReflux((r) => clamp(r + 5, 10, 100)))}>Reflux + ({reflux}%)</button>
        <button className="fm-primary" onClick={ventFlare}>Flare relief (Space)</button>
      </div>
    </div>
  );
}

/** 1812 coal-gas retort bench OR 1885 rotary Portland cement kiln. */
export function KilnMachine({ model, audio, onClose, onOutcome }: Shell) {
  const isRetort = model.look === "retort";
  const [retorts, setRetorts] = useState<("firing" | "coked" | "empty")[]>(["firing", "coked", "firing", "empty"]);
  const [holder, setHolder] = useState(45);
  const [fuel, setFuel] = useState(50);
  const [rpm, setRpm] = useState(3);
  const [clinker, setClinker] = useState(0);
  const [batches, setBatches] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string } | null>(null);

  const kilnTemp = 1150 + fuel * 5.2 - rpm * 28;
  const kilnOk = kilnTemp >= 1410 && kilnTemp <= 1490;

  useEffect(() => {
    const id = setInterval(() => {
      if (isRetort) {
        setRetorts((old) => {
          const next = [...old];
          if (Math.random() < 0.25) {
            const idx = next.findIndex((s) => s === "firing");
            if (idx >= 0) next[idx] = "coked";
          }
          return next;
        });
        setHolder((h) => {
          const active = retorts.filter((s) => s === "firing").length;
          const next = clamp(h + (active - 1.5) * 4, 0, 100);
          if (next >= 100) {
            setBatches((b) => b + 1);
            setBadge({ id: Date.now(), text: "Town gasholder filled!" });
            play(audio, "craft-win");
            onOutcome?.(true, "Town gasholder filled");
            return 35;
          }
          return next;
        });
      } else {
        setClinker((c) => {
          if (!kilnOk) return Math.max(0, c - 2);
          if (c + 12 >= 100) {
            setBatches((b) => b + 1);
            setBadge({ id: Date.now(), text: "Portland clinker batch fired!" });
            play(audio, "craft-win");
            onOutcome?.(true, "Portland clinker batch fired");
            return 0;
          }
          return c + 12;
        });
      }
    }, 650);
    return () => clearInterval(id);
  }, [isRetort, retorts, kilnOk, audio, onOutcome]);

  const tendRetort = (i: number) => {
    play(audio, retorts[i] === "coked" ? "quench" : retorts[i] === "empty" ? "bellows" : "sort", i);
    setRetorts((old) => old.map((s, idx) => (idx !== i ? s : s === "coked" ? "empty" : s === "empty" ? "firing" : "firing")));
  };
  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (isRetort) {
      const n = Number(e.key) - 1;
      if (n >= 0 && n < 4) return tendRetort(n), true;
    } else {
      if (e.key === "ArrowUp") return play(audio, "bellows"), setFuel((f) => clamp(f + 5, 10, 100)), true;
      if (e.key === "ArrowDown") return play(audio, "crank"), setFuel((f) => clamp(f - 5, 10, 100)), true;
      if (e.key === "ArrowRight") return play(audio, "button"), setRpm((r) => clamp(r + 1, 1, 6)), true;
      if (e.key === "ArrowLeft") return play(audio, "button"), setRpm((r) => clamp(r - 1, 1, 6)), true;
    }
    return false;
  });

  if (isRetort) {
    return (
      <div className="fm-panel fm-retort is-retort">
        <Celebrate badge={badge} />
        <div className="fm-header">
          <span>{model.name}</span>
          <b>{batches} gasholders filled · Holder {Math.round(holder)}%</b>
        </div>
        <p className="fm-status">Press 1–4 or click each retort: rake spent coke, shovel fresh coal, and clamp the mouthpiece to keep town gas flowing.</p>
        <div className="fm-retorts">
          {retorts.map((state, i) => (
            <button key={i} className="fm-retort-door" data-state={state} onClick={() => tendRetort(i)}>
              <b>Retort #{i + 1}</b>
              <span>{state === "coked" ? "COKED — Rake out" : state === "empty" ? "EMPTY — Shovel coal" : "FIRING — Gas rising"}</span>
              <kbd>{i + 1}</kbd>
            </button>
          ))}
        </div>
        <div className="fm-meter"><i style={{ width: `${holder}%` }} /></div>
      </div>
    );
  }
  return (
    <div className="fm-panel fm-kiln is-kiln">
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{batches} clinker runs · {Math.round(kilnTemp)}°C · {rpm} RPM</b>
      </div>
      <p className="fm-status">
        {kilnOk ? "Sintering zone locked at 1450°C — limestone clinkering cleanly." : "Hold burning zone between 1410–1490°C with coal-dust fuel (↑/↓) and kiln RPM (←/→)."}
      </p>
      <div className="fm-gauges">
        <Dial label="Burning Zone" value={kilnTemp} unit="°C" min={1100} max={1650} targetLo={1410} targetHi={1490} />
        <Dial label="Kiln Rotation" value={rpm} unit="RPM" min={1} max={6} targetLo={2} targetHi={4} />
      </div>
      <div className="fm-meter"><i style={{ width: `${clinker}%` }} /></div>
      <div className="fm-controls">
        <button onClick={() => (play(audio, "crank"), setFuel((f) => clamp(f - 5, 10, 100)))}>Coal dust −</button>
        <button onClick={() => (play(audio, "bellows"), setFuel((f) => clamp(f + 5, 10, 100)))}>Coal dust + ({fuel}%)</button>
        <button onClick={() => (play(audio, "button"), setRpm((r) => clamp(r - 1, 1, 6)))}>RPM −</button>
        <button onClick={() => (play(audio, "button"), setRpm((r) => clamp(r + 1, 1, 6)))}>RPM + ({rpm})</button>
      </div>
    </div>
  );
}

/** -3000 rotary quern -> 100 overshot watermill -> 900 Persian / 1185 European windmill. */
export function MillMachine({ model, audio, onClose, onOutcome }: Shell) {
  const quern = model.look === "quern", wind = model.look === "windmill";
  const [drive, setDrive] = useState(quern ? 0 : 45);
  const [gap, setGap] = useState(50);
  const [feed, setFeed] = useState(55);
  const [gust, setGust] = useState(52);
  const [angle, setAngle] = useState(0);
  const [sack, setSack] = useState(0);
  const [sacks, setSacks] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string } | null>(null);

  const rpm = quern ? drive : wind ? Math.round(drive * (gust / 55)) : Math.round(drive * 1.15);
  const stoneTemp = clamp(24 + rpm * 0.55 + (100 - gap) * 0.45 - feed * 0.35, 18, 120);
  const goodSpeed = rpm >= (quern ? 28 : 42) && rpm <= (quern ? 85 : 92);
  const goodGap = gap >= 35 && gap <= 65;
  const scorched = stoneTemp > 78;
  const grinding = goodSpeed && goodGap && feed >= 30 && !scorched;

  useEffect(() => {
    const id = setInterval(() => {
      if (quern) setDrive((d) => Math.max(0, d - 9));
      if (wind) setGust((g) => clamp(g + Math.round((Math.random() - 0.5) * 14), 28, 86));
      setAngle((a) => (a + Math.max(0, rpm) * 0.72) % 360);
      setSack((p) => {
        if (!grinding) return Math.max(0, p - 1);
        if (p + 13 >= 100) {
          setSacks((s) => s + 1);
          setBadge({ id: Date.now(), text: "Fine flour sack filled!" });
          play(audio, "craft-win");
          onOutcome?.(true, "Ground a sack of fine flour");
          return 0;
        }
        return p + 13;
      });
    }, 350);
    return () => clearInterval(id);
  }, [quern, wind, rpm, grinding, audio, onOutcome]);

  const turn = () => {
    play(audio, "grind", 1);
    setDrive((d) => clamp(d + (quern ? 34 : 10), 0, 100));
  };
  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === " ") return turn(), true;
    if (e.key === "ArrowUp") return play(audio, wind ? "creak" : "splash"), setDrive((d) => clamp(d + 10, 0, 100)), true;
    if (e.key === "ArrowDown") return play(audio, "creak"), setDrive((d) => clamp(d - 10, 0, 100)), true;
    if (e.key === "ArrowRight") return play(audio, "grind"), setGap((g) => clamp(g + 10, 10, 90)), true;
    if (e.key === "ArrowLeft") return play(audio, "grind"), setGap((g) => clamp(g - 10, 10, 90)), true;
    if (e.key.toLowerCase() === "f") return play(audio, "button"), setFeed((f) => (f + 15 > 95 ? 25 : f + 15)), true;
    return false;
  });

  return (
    <div className={`fm-panel fm-mill is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{sacks} sacks ground · {rpm} RPM{wind ? ` · Wind ${gust}` : ""}</b>
      </div>
      <p className="fm-status">
        {scorched ? "Millstones running hot! Widen the stone gap (→) or feed more grain (F) before the meal scorches."
        : grinding ? "Clean white flour pouring from the chute into the sack."
        : quern ? "Turn the quern handle (Space) in a steady rhythm and keep stone gap between 35–65."
        : wind ? "Reef or spread the sails (↑/↓) to match the wind and keep stone gap between 35–65."
        : "Set the sluice gate (↑/↓) and tentering gap (←/→) so the burrstones grind fine without overheating."}
      </p>
      <div className="fm-gauges">
        {/* Live animated wheel / sails / quern scene */}
        <svg className="fm-svg-mini" viewBox="0 0 110 96" aria-hidden="true">
          {wind ? (
            <g>
              <path d="M40,92 L46,42 L64,42 L70,92 Z" fill="#6b523c" stroke="#a68662" strokeWidth="1.5" />
              <g transform={`translate(55,40) rotate(${angle})`}>
                {[0, 90, 180, 270].map((deg) => (
                  <g key={deg} transform={`rotate(${deg})`}>
                    <line x1="0" y1="0" x2="0" y2="-34" stroke="#d8c096" strokeWidth="2.5" />
                    <rect x="2" y="-32" width={4 + Math.round(drive / 16)} height="24" fill="#efe2c4" stroke="#8a7456" strokeWidth="1" opacity="0.9" />
                  </g>
                ))}
                <circle r="4" fill="#c89a48" />
              </g>
              <line x1="8" y1="16" x2="28" y2="16" stroke="#c8dce8" strokeWidth="1.4" opacity="0.55" className="fm-wind-streak" />
              <line x1="76" y1="22" x2="102" y2="22" stroke="#c8dce8" strokeWidth="1.4" opacity="0.45" className="fm-wind-streak" />
            </g>
          ) : quern ? (
            <g>
              <circle cx="55" cy="48" r="34" fill="#847c72" stroke="#5a5248" strokeWidth="3" />
              <g transform={`translate(55,48) rotate(${angle})`}>
                {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
                  <line key={d} x1="8" y1="0" x2="31" y2="4" stroke="#5a5248" strokeWidth="1.5" transform={`rotate(${d})`} />
                ))}
                <circle cx="22" cy="0" r="5" fill="#c48a4a" stroke="#5a3a18" strokeWidth="1.5" />
              </g>
              <circle cx="55" cy="48" r="7" fill="#3a322a" />
            </g>
          ) : (
            <g>
              {/* Overshot waterwheel + falling stream */}
              <path d="M12,12 L52,18 L52,25 L12,20 Z" fill="#5e9ad4" opacity="0.85" />
              <g transform={`translate(56,52) rotate(${angle})`}>
                <circle r="31" fill="none" stroke="#8a5e38" strokeWidth="5" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
                  <g key={d} transform={`rotate(${d})`}>
                    <line x1="0" y1="0" x2="0" y2="-30" stroke="#a67648" strokeWidth="2.5" />
                    <rect x="-4" y="-34" width="8" height="5" fill="#6b4426" />
                  </g>
                ))}
                <circle r="5" fill="#c49448" />
              </g>
              <path d="M18,86 Q40,80 62,86 T104,86 L104,94 L18,94 Z" fill="#3c7eb8" opacity="0.8" />
            </g>
          )}
          {grinding && [0, 1, 2].map((i) => (
            <circle key={i} cx={48 + i * 7} cy={88} r="2" fill="#f6efe0" className={`fm-flour fm-flour-${i}`} />
          ))}
        </svg>
        <div className="fm-stone-wrap">
          <div className="fm-stone" style={{ transform: `rotate(${angle}deg)` }} data-hot={scorched || undefined} />
          <small>Gap {gap}% · Feed {feed}%</small>
        </div>
        <Dial label="Stone Speed" value={rpm} unit="RPM" min={0} max={120} targetLo={quern ? 28 : 42} targetHi={quern ? 85 : 92} />
        <Dial label="Meal Heat" value={stoneTemp} unit="°C" min={15} max={110} targetLo={28} targetHi={72} />
      </div>
      <div className="fm-meter"><i style={{ width: `${sack}%` }} /></div>
      <div className="fm-controls">
        {quern ? (
          <button className="fm-primary" onClick={turn}>Turn quern (Space)</button>
        ) : (
          <>
            <button onClick={() => (play(audio, "creak"), setDrive((d) => clamp(d - 10, 0, 100)))}>{wind ? "Reef sails −" : "Sluice −"}</button>
            <button onClick={() => (play(audio, wind ? "creak" : "splash"), setDrive((d) => clamp(d + 10, 0, 100)))}>{wind ? "Spread sails +" : "Sluice +"} ({drive}%)</button>
          </>
        )}
        <button onClick={() => (play(audio, "grind"), setGap((g) => clamp(g - 10, 10, 90)))}>Tighter gap</button>
        <button onClick={() => (play(audio, "grind"), setGap((g) => clamp(g + 10, 10, 90)))}>Wider gap</button>
        <button onClick={() => (play(audio, "button"), setFeed((f) => (f + 15 > 95 ? 25 : f + 15)))}>Hopper feed ({feed}%)</button>
      </div>
    </div>
  );
}

/** -3500 updraft pottery kiln, 500 East Asian climbing dragon kiln, glassblowing furnace, lime/brick kiln. */
export function CraftKilnMachine({ model, audio, onClose, onOutcome }: Shell) {
  const dragon = model.look === "dragon", glass = model.look === "glass", lime = model.look === "lime";
  const [fuel, setFuel] = useState(2);
  const [damper, setDamper] = useState<"open" | "half" | "closed">("open");
  const [temp, setTemp] = useState(320);
  const [stage, setStage] = useState(0);
  const [batches, setBatches] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string } | null>(null);
  const [msg, setMsg] = useState(
    dragon ? "Stoke wood through the side ports, bring the dragon kiln to 1180°C, then shut the damper for smoky celadon reduction."
    : glass ? "Keep the beehive crucible between 1020–1180°C with steady draft to melt clear gatherable glass."
    : lime ? "Stoke limestone and fuel steadily between 880–1060°C with open draft to calcine quicklime and hard brick."
    : "Stoke firewood slowly through water-smoking to 940–1120°C so the pots vitrify without cracking."
  );

  const targetLo = dragon ? 1120 : glass ? 1020 : lime ? 880 : 940;
  const targetHi = dragon ? 1300 : glass ? 1180 : lime ? 1080 : 1140;
  const needReduction = dragon && stage >= 66;
  const draftBoost = damper === "open" ? 1.15 : damper === "half" ? 0.9 : 0.65;
  const inZone = temp >= targetLo && temp <= targetHi && (!needReduction || damper === "closed");

  useEffect(() => {
    const id = setInterval(() => {
      setTemp((t) => clamp(t + (fuel > 0 ? (fuel * 26 * draftBoost) - 20 : -24), 180, 1400));
      setFuel((f) => Math.max(0, +(f - 0.14).toFixed(2)));
      setStage((s) => (inZone ? Math.min(100, s + 9) : s));
    }, 500);
    return () => clearInterval(id);
  }, [fuel, draftBoost, inZone]);

  const stoke = () => {
    play(audio, "bellows");
    setFuel((f) => Math.min(4, +(f + 1.1).toFixed(2)));
    setMsg(dragon ? "Stoked split pine into the climbing chamber." : glass ? "Fed dry billets under the glass pots." : "Stoked the firebox.");
  };
  const cycleDamper = () => {
    play(audio, "pull");
    setDamper((d) => (d === "open" ? "half" : d === "half" ? "closed" : "open"));
  };
  const draw = () => {
    if (stage < 100) {
      setMsg(
        needReduction && damper !== "closed" ? "Shut the flue damper for the final celadon reduction soak!"
        : `Firing at ${Math.round(stage)}% — hold heat in ${targetLo}–${targetHi}°C until the batch is vitrified.`
      );
      play(audio, "sort", 0);
      return;
    }
    play(audio, "craft-win");
    setBatches((b) => b + 1);
    setStage(0);
    setTemp(480);
    setDamper("open");
    const label = dragon ? "Celadon glaze batch drawn!"
      : glass ? "Clear blown glass annealed!"
      : lime ? "Quicklime & brick batch drawn!"
      : "Stoneware batch vitrified!";
    setBadge({ id: Date.now(), text: label });
    setMsg(label);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1" || e.key === " ") return stoke(), true;
    if (e.key === "2") return cycleDamper(), true;
    if (e.key === "3" || e.key === "Enter") return draw(), true;
    return false;
  });

  const phases = dragon ? ["Pre-heat", "Climbing fire", "Reduction glaze"]
    : glass ? ["Frit melt", "Clear gather", "Anneal"]
    : lime ? ["Dry stack", "Calcining", "Soak"]
    : ["Water-smoke", "Red heat", "Vitrify"];
  const phaseIdx = stage < 34 ? 0 : stage < 67 ? 1 : 2;
  const glow = temp < 550 ? "#7a2c18" : temp < targetLo ? "#d85c1c" : damper === "closed" ? "#e89834" : "#ffe074";
  const damperY = damper === "open" ? 10 : damper === "half" ? 20 : 28;

  return (
    <div className={`fm-panel fm-craftkiln is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{batches} loads fired · {Math.round(temp)}°C · Damper {damper}</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth" data-blast={fuel > 0.5 || undefined}>
        <div className="fm-flame" style={{ background: `radial-gradient(circle at 50% 85%, ${glow}, #a63414 58%, #1e1410 92%)`, opacity: clamp(temp / 1100, 0.3, 1) }} />
        <svg className="fm-svg" viewBox="0 0 360 110" aria-hidden="true">
          {dragon ? (
            <g>
              {/* Stepped climbing hillside tunnel kiln with wares & sliding iron damper */}
              <path d="M36,100 L64,70 L166,52 L274,34 L318,34 L318,100 Z" fill="#44271c" stroke="#9e6242" strokeWidth="2" />
              {[95, 155, 215].map((cx, i) => (
                <g key={i}>
                  <ellipse cx={cx} cy={82 - i * 10} rx="15" ry="12" fill={glow} opacity={0.35 + clamp(temp / 1400, 0, 0.6)} />
                  <path d={`M${cx - 6},${86 - i * 10} Q${cx - 8},${76 - i * 10} ${cx},${74 - i * 10} Q${cx + 8},${76 - i * 10} ${cx + 6},${86 - i * 10} Z`} fill={stage > 66 ? "#7eb89c" : "#b87854"} />
                </g>
              ))}
              <rect x="284" y="10" width="20" height="32" fill="#3a241c" stroke="#8a5a42" strokeWidth="1.5" />
              <rect x="278" y={damperY} width="32" height="5" fill="#9ca6ae" stroke="#22262a" strokeWidth="1" />
              {damper === "closed" && <circle cx="294" cy="24" r="10" fill="#88a8a0" opacity="0.45" className="fm-smoke-puff" />}
            </g>
          ) : glass ? (
            <g>
              {/* Beehive glasshouse furnace + glowing blowpipe gather */}
              <path d="M108,102 Q108,24 180,22 Q252,24 252,102 Z" fill="#46281c" stroke="#a66442" strokeWidth="2" />
              <ellipse cx="180" cy="68" rx="34" ry="22" fill={glow} opacity={0.5 + clamp(temp / 1400, 0, 0.5)} />
              <line x1="200" y1="68" x2="310" y2="54" stroke="#9ca8b0" strokeWidth="3.5" />
              <circle cx="196" cy="68" r="10" fill="#ffbe48" stroke="#fff2b0" strokeWidth="1.5" className="fm-glow-pulse" />
            </g>
          ) : (
            <g>
              {/* Domed updraft pottery / brick kiln with glowing arch & pots */}
              <path d="M110,102 Q112,26 180,20 Q248,26 250,102 Z" fill="#4a2b1e" stroke="#a66442" strokeWidth="2" />
              <rect x="166" y="8" width="28" height="18" fill="#3e241a" stroke="#8e5a40" strokeWidth="1.5" />
              <rect x="160" y={damperY - 4} width="40" height="4" fill="#9ca6ae" />
              <path d="M142,102 Q142,58 180,56 Q218,58 218,102 Z" fill={glow} opacity={0.4 + clamp(temp / 1300, 0, 0.55)} />
              {[158, 180, 202].map((px, i) => (
                <path key={i} d={`M${px - 7},94 Q${px - 9},80 ${px},78 Q${px + 9},80 ${px + 7},94 Z`} fill={lime ? "#d8cbb4" : "#b85c38"} stroke="#4a2416" strokeWidth="1" />
              ))}
            </g>
          )}
          {fuel > 0.3 && [0, 1, 2, 3].map((i) => (
            <circle key={i} cx={146 + i * 22} cy={88} r="2.2" fill="#ffe270" className={`fm-spark fm-spark-${i}`} />
          ))}
        </svg>
        <div className="fm-hearth-stats">
          <span>Fuel: <b>{Math.ceil(fuel)}/4</b></span>
          <span>Stage: <b>{phases[phaseIdx]}</b></span>
          <span>Target: <b>{targetLo}–{targetHi}°C</b></span>
        </div>
      </div>
      <div className="fm-stages">
        {phases.map((p, i) => <span key={p} data-on={phaseIdx >= i || undefined} data-now={phaseIdx === i || undefined}>{i + 1}. {p}</span>)}
      </div>
      <div className="fm-meter"><i style={{ width: `${stage}%` }} /></div>
      <div className="fm-controls">
        <button onClick={stoke}>[1] Stoke wood</button>
        <button data-active={damper === "closed" || undefined} onClick={cycleDamper}>[2] Flue damper: {damper.toUpperCase()}</button>
        <button className="fm-primary" data-ready={stage >= 100 || undefined} onClick={draw}>[3] {glass ? "Gather & anneal" : "Draw kiln load"}</button>
      </div>
    </div>
  );
}

/** -2000 dye vat (indigo/madder/cochineal), fullery/tannery pit, boiling cauldron (salt/soap/brew/sugar). */
export function VatMachine({ model, audio, onClose, onOutcome }: Shell) {
  const dye = model.look === "dye", tan = model.look === "tan";
  const crimson = dye && /cochineal/i.test(model.name);
  const [heat, setHeat] = useState(52);
  const [dipped, setDipped] = useState(false);
  const [soak, setSoak] = useState(0);
  const [scum, setScum] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [done, setDone] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string } | null>(null);
  const [msg, setMsg] = useState(
    dye ? "Hold the dye bath at 45–65°C, dip the cloth until steeped, then lift to oxidize deep shade in open air."
    : tan ? "Stir the hides through oak-bark and lime liquor, refresh the bath, and turn evenly for two cures."
    : "Simmer the cauldron between 85–102°C, skim rising dross before it clouds the pan, and draw the strike."
  );

  const bathTemp = dye ? Math.round(28 + heat * 0.55) : tan ? Math.round(16 + heat * 0.25) : Math.round(58 + heat * 0.62);
  const tempOk = dye ? bathTemp >= 45 && bathTemp <= 65 : tan ? true : bathTemp >= 85 && bathTemp <= 104;

  useEffect(() => {
    const id = setInterval(() => {
      if (dye) {
        if (dipped && tempOk) setSoak((s) => Math.min(100, s + 16));
      } else if (tan) {
        if (dipped) setSoak((s) => Math.min(100, s + 14));
      } else {
        setScum((sc) => clamp(sc + (heat > 55 ? 9 : 4), 0, 100));
        if (tempOk && scum < 65) setSoak((s) => Math.min(100, s + 11));
      }
    }, 450);
    return () => clearInterval(id);
  }, [dye, tan, dipped, tempOk, heat, scum]);

  const act1 = () => {
    play(audio, dye || tan ? "splash" : "bellows");
    if (dye) {
      if (!dipped) {
        setDipped(true);
        setMsg(tempOk ? "Cloth lowered into the warm dye bath — let it steep evenly." : `Bath at ${bathTemp}°C — bring it to 45–65°C for a fast dye.`);
      } else if (soak >= 80) {
        setDipped(false);
        setSoak(0);
        const next = cycles + 1;
        if (next >= 2) {
          setDone((d) => d + 1);
          setCycles(0);
          play(audio, "craft-win");
          const label = crimson ? "Crimson bolt dyed!" : "Master indigo bolt dyed!";
          setBadge({ id: Date.now(), text: label });
          setMsg(`Bolt #${done + 1} oxidized to rich deep colour — hung on the drying poles!`);
          onOutcome?.(true, label);
        } else {
          setCycles(next);
          setMsg("Lifted to air-oxidize! Give it a second dip for deep master shade.");
        }
      } else {
        setDipped(false);
        setMsg("Pulled too soon — keep the cloth steeped until the bar fills.");
      }
    } else if (tan) {
      setDipped(true);
      if (soak >= 90) {
        setSoak(0);
        const next = cycles + 1;
        if (next >= 2) {
          setDone((d) => d + 1);
          setCycles(0);
          setDipped(false);
          play(audio, "craft-win");
          setBadge({ id: Date.now(), text: "Supple leather batch cured!" });
          setMsg(`Batch #${done + 1} cured supple and clean in the tanning pit!`);
          onOutcome?.(true, "Supple leather batch cured");
        } else {
          setCycles(next);
          setMsg("Hides turned into the stronger bark pit — steep one more turn.");
        }
      } else {
        setMsg("Working hides through the liquor with the fleshing pole.");
      }
    } else {
      setHeat((h) => clamp(h + 12, 10, 95));
      setMsg(`Stoked hearth under the copper (${bathTemp}°C).`);
    }
  };
  const act2 = () => {
    play(audio, dye ? "bellows" : tan ? "splash" : "simmer");
    if (dye || tan) {
      setHeat((h) => clamp(h + 10 > 90 ? 35 : h + 10, 20, 90));
      setMsg(dye ? "Trimmed charcoal embers under the vat." : "Topped up fresh oak-bark and lime liquor.");
    } else {
      setScum(0);
      setMsg("Skimmed the dross clean off the boiling pan.");
    }
  };
  const drawBoil = () => {
    if (soak < 100) { setMsg("Still reducing — hold boil between 85–104°C and keep scum skimmed."); play(audio, "sort", 0); return; }
    play(audio, "craft-win");
    setDone((d) => d + 1);
    setSoak(0);
    setScum(0);
    setBadge({ id: Date.now(), text: "Clean cauldron strike drawn!" });
    setMsg(`Strike #${done + 1} ladled clean into the cooling troughs!`);
    onOutcome?.(true, "Clean cauldron strike drawn");
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1" || e.key === " ") return act1(), true;
    if (e.key === "2") return act2(), true;
    if (!dye && !tan && (e.key === "3" || e.key === "Enter")) return drawBoil(), true;
    if (e.key === "ArrowUp") return play(audio, "bellows"), setHeat((h) => clamp(h + 8, 10, 95)), true;
    if (e.key === "ArrowDown") return play(audio, "crank"), setHeat((h) => clamp(h - 8, 10, 95)), true;
    return false;
  });

  const bathCol = crimson ? (cycles > 0 ? "#8e1c2c" : "#b82e3c")
    : dye ? (cycles > 0 ? "#1b2e6a" : "#284c7c")
    : tan ? "#6a4326"
    : "#b87a2c";
  const clothCol = crimson ? (cycles > 0 || soak > 50 ? "#c83848" : "#e6c8b8")
    : dye ? (cycles > 0 ? "#24448e" : dipped ? "#6a8e58" : "#e2d8be")
    : "#9e7248";

  return (
    <div className={`fm-panel fm-vat is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} {dye ? "bolts dyed" : tan ? "loads cured" : "strikes drawn"} · {bathTemp}°C</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-vat-bath" style={{ background: `radial-gradient(circle at 50% 60%, ${bathCol}, #141210 92%)` }} data-dip={dipped || undefined}>
        <svg className="fm-svg" viewBox="0 0 360 110" aria-hidden="true">
          {/* Hanging pole & dipping cloth/hide that lowers into the bath */}
          {(dye || tan) && (
            <g className="fm-cloth-rig" style={{ transform: `translateY(${dipped ? 26 : 0}px)` }}>
              <line x1="115" y1="14" x2="245" y2="14" stroke="#a67c52" strokeWidth="4" strokeLinecap="round" />
              <path d="M138,16 L222,16 L216,58 Q180,64 144,58 Z" fill={clothCol} stroke="#2a221c" strokeWidth="1.5" />
            </g>
          )}
          {/* Animated liquid wave surface */}
          <path d="M16,66 Q58,58 100,66 T184,66 T268,66 T344,66 L344,108 L16,108 Z" fill={bathCol} opacity="0.88" className="fm-wave" />
          {/* Rising steam wisps or boiling dross bubbles */}
          {!tan && [110, 160, 210, 250].map((bx, i) => (
            <circle key={i} cx={bx} cy={58 - (i % 2) * 8} r={!dye && scum > 30 ? 4.5 : 3} fill={!dye && scum > 30 ? "#ecdcb8" : "#dce8f4"} opacity={!dye && scum > 30 ? 0.72 : 0.35} className={`fm-bubble fm-bubble-${i}`} />
          ))}
        </svg>
        <div className="fm-hearth-stats">
          <span>{dye ? "Shade" : tan ? "Pit" : "Dross"}: <b>{dye ? (cycles ? "Deep" : "First dip") : tan ? `${cycles + 1}/2` : `${Math.round(scum)}%`}</b></span>
          <span>Bath: <b>{bathTemp}°C</b></span>
          <span>Progress: <b>{Math.round(soak)}%</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${soak}%` }} /></div>
      <div className="fm-controls">
        <button className="fm-primary" data-ready={(soak >= 80 && (dye || tan)) || undefined} onClick={act1}>
          [1] {dye ? (dipped ? "Lift to oxidize" : "Dip cloth") : tan ? (soak >= 90 ? "Haul & turn" : "Agitate pit") : "Fire +"}
        </button>
        {!dye && !tan && <button onClick={() => (play(audio, "crank"), setHeat((h) => clamp(h - 10, 10, 95)))}>Fire −</button>}
        <button onClick={act2}>[2] {dye ? "Trim embers" : tan ? "Refresh liquor" : "Skim dross"}</button>
        {!dye && !tan && <button className="fm-primary" data-ready={soak >= 100 || undefined} onClick={drawBoil}>[3] Draw strike</button>}
      </div>
    </div>
  );
}

/** -1500 olive/oil screw press, 100 papermaking vat & press, 1550 sugarcane trapiche, 1500 mine hoist & ore stamp. */
export function BeamPressMachine({ model, audio, onClose, onOutcome }: Shell) {
  const paper = model.look === "paper", sugar = model.look === "sugar", mine = model.look === "mine";
  const [step, setStep] = useState(0);
  const [strain, setStrain] = useState(18);
  const [loaded, setLoaded] = useState(true);
  const [done, setDone] = useState(0);
  const [pulse, setPulse] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(
    paper ? "Stir the pulp vat [2], dip & press the deckle sheet (Space) cleanly without tearing the wet sheet."
    : sugar ? "Drive the trapiche rollers (Space) and feed cane stalks [2] evenly without jamming the gears."
    : mine ? "Wind the shaft hoist & drop ore stamps (Space), then load a fresh ore skip [2]."
    : "Wind the capstan screw (Space) steadily to press golden oil from the woven frails without bursting the mats."
  );

  useEffect(() => {
    const id = setInterval(() => {
      setStrain((s) => Math.max(0, s - (sugar ? 8 : 11)));
    }, 380);
    return () => clearInterval(id);
  }, [sugar]);

  const wind = () => {
    if (!loaded) { setMsg(paper ? "Stir the vat first [2]." : "Load a fresh charge first [2]."); play(audio, "sort", 0); return; }
    play(audio, mine ? "stamp" : paper ? "splash" : "creak", 2);
    setPulse((k) => k + 1);
    const nextStrain = strain + (sugar ? 22 : 26);
    if (nextStrain > 94) {
      setStrain(25);
      setStep((p) => Math.max(0, p - 24));
      play(audio, "craft-fail");
      const failLabel = paper ? "Torn wet paper sheet!"
        : sugar ? "Jammed cane rollers!"
        : mine ? "Mine hoist cable slipped!"
        : "Burst woven olive frail!";
      setBadge({ id: Date.now(), text: failLabel, fail: true });
      onOutcome?.(false, failLabel);
      setMsg(
        paper ? "Too fast — deckle sheet tore! Dip a fresh screen."
        : sugar ? "Rollers jammed with cane! Back off a breath before driving again."
        : mine ? "Hoist cable slipped on the drum — steady turns!"
        : "Woven frail burst under sudden screw pressure — ease the capstan!"
      );
      return;
    }
    setStrain(nextStrain);
    setStep((p) => {
      const next = p + 24;
      if (next >= 100) {
        setDone((d) => d + 1);
        setLoaded(false);
        play(audio, "craft-win");
        const label = paper ? `Paper ream #${done + 1} couched!`
          : sugar ? `Cane cistern #${done + 1} filled!`
          : mine ? `Ore load #${done + 1} washed clean!`
          : `First-press oil jar #${done + 1} filled!`;
        setBadge({ id: Date.now(), text: label });
        setMsg(label);
        onOutcome?.(true, label);
        return 0;
      }
      setMsg(
        paper ? `Sheet couched cleanly (${next}%) — press again to finish the post.`
        : sugar ? `Juice streaming down the launder (${next}%).`
        : mine ? `Ore bucket rising & stamps pounding (${next}%).`
        : `Clear golden oil running into the stone basin (${next}%).`
      );
      return next;
    });
  };
  const reload = () => {
    play(audio, paper ? "splash" : "handle");
    setLoaded(true);
    setStrain(15);
    setMsg(
      paper ? "Beaten mulberry & rag pulp stirred even in the vat."
      : sugar ? "Fresh bundle of cut sugarcane fed between the rollers."
      : mine ? "Fresh ore skip loaded and water-stamps engaged."
      : "Fresh stack of olive-paste frails set under the oak beam."
    );
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === " " || e.key === "1") return wind(), true;
    if (e.key === "2" || e.key === "Enter") return reload(), true;
    return false;
  });

  const unit = paper ? "reams pressed" : sugar ? "cisterns crushed" : mine ? "ore loads washed" : "jars pressed";
  const pressY = Math.round(step * 0.24);
  return (
    <div className={`fm-panel fm-beampress is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} {unit} · {loaded ? `${step}%` : "Needs reload"}</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-gauges">
        <svg className="fm-svg-mini" viewBox="0 0 116 96" aria-hidden="true">
          {mine ? (
            <g>
              {/* Timber headframe + rising ore bucket */}
              <path d="M22,92 L58,14 L94,92" fill="none" stroke="#8a6846" strokeWidth="4" />
              <circle cx="58" cy="18" r="7" fill="#c89a48" stroke="#4a3820" strokeWidth="1.5" />
              <line x1="58" y1="25" x2="58" y2={76 - Math.round(step * 0.42)} stroke="#d8c8a0" strokeWidth="2" />
              <rect x="46" y={76 - Math.round(step * 0.42)} width="24" height="16" rx="2" fill="#5e5854" stroke="#a69e94" strokeWidth="1.5" />
            </g>
          ) : paper ? (
            <g>
              {/* Deckle screen lifting white sheet over pulp vat */}
              <rect x="14" y="54" width="88" height="36" rx="3" fill="#644a32" stroke="#9e7c58" strokeWidth="2" />
              <rect x="20" y="60" width="76" height="24" fill="#d8d2c0" opacity="0.85" />
              <g style={{ transform: `translateY(${loaded ? 20 - pressY : 0}px)` }}>
                <rect x="28" y="20" width="60" height="26" fill="#f4eedc" stroke="#8e6840" strokeWidth="3" />
              </g>
            </g>
          ) : sugar ? (
            <g>
              {/* Upright 3-roller cane trapiche */}
              {[32, 58, 84].map((rx, i) => (
                <rect key={i} x={rx - 10} y="24" width="20" height="54" rx="4" fill={i === 1 ? "#8c5c36" : "#6e4628"} stroke="#b88858" strokeWidth="1.5" />
              ))}
              <line x1="12" y1="50" x2="104" y2="50" stroke="#78b448" strokeWidth="5" strokeDasharray="10 4" />
              <rect x="22" y="80" width="72" height="10" rx="2" fill="#d8a838" opacity={0.35 + step / 150} />
            </g>
          ) : (
            <g>
              {/* Descending oak press beam + stacked woven frails + golden oil drops */}
              <rect x="20" y="78" width="76" height="12" rx="2" fill="#6a6258" />
              {[0, 1, 2].map((i) => (
                <rect key={i} x="30" y={68 - i * (9 - Math.round(step / 35))} width="56" height="7" rx="3" fill="#b48a48" stroke="#6a4c22" strokeWidth="1" />
              ))}
              <line x1="58" y1="8" x2="58" y2={38 + pressY} stroke="#a69884" strokeWidth="5" strokeDasharray="4 2" />
              <rect x="14" y={34 + pressY} width="88" height="10" rx="2" fill="#7c5230" stroke="#b88656" strokeWidth="1.5" />
              {pulse > 0 && <circle key={pulse} cx="58" cy="76" r="3" fill="#f2c438" className="fm-flour fm-flour-0" />}
            </g>
          )}
        </svg>
        <Dial label={paper ? "Press Load" : sugar ? "Roller Torque" : mine ? "Cable Tension" : "Mat Strain"} value={strain} unit="%" min={0} max={100} targetLo={20} targetHi={76} />
        <Dial label={paper ? "Post Stack" : sugar ? "Juice Cistern" : mine ? "Ore Yield" : "Oil Basin"} value={step} unit="%" min={0} max={100} targetLo={75} targetHi={100} />
      </div>
      <div className="fm-meter"><i style={{ width: `${step}%` }} /></div>
      <div className="fm-controls">
        <button className="fm-primary" data-ready={loaded && strain < 75 || undefined} onClick={wind}>
          [Space] {paper ? "Dip & press sheet" : sugar ? "Drive rollers" : mine ? "Hoist & stamp" : "Turn capstan screw"}
        </button>
        <button data-active={!loaded || undefined} onClick={reload}>
          [2] {paper ? "Stir pulp vat" : sugar ? "Feed cane stalks" : mine ? "Load ore skip" : "Stack fresh frails"}
        </button>
      </div>
    </div>
  );
}

/** -3000 brick bread oven, -2500 clay tannur flatbread oven, -200 East Asian bamboo wheat steamer, 1920 steam-deck oven. */
export function BakeMachine({ model, audio, onClose, onOutcome }: Shell) {
  const tannur = model.look === "tannur", steamer = model.look === "steamer", deck = model.look === "deckoven";
  const [temp, setTemp] = useState(steamer ? 88 : 210);
  const [loaded, setLoaded] = useState(true);
  const [bake, setBake] = useState(0); // 0..125 (75..105 is golden!)
  const [loaves, setLoaves] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(
    tannur ? "Slap flatbread onto the hot clay wall [1], keep embers glowing [2], and hook off blistered bread at 75–105% [3]."
    : steamer ? "Keep the cauldron steaming [2] and lift fluffy wheat buns out of the bamboo baskets at 75–105% [3]."
    : "Stoke or vent steam [2] to hold baking heat, and pull golden crusted loaves on the peel at 75–105% [3]."
  );

  const lo = steamer ? 92 : 195, hi = steamer ? 105 : 245;
  const goodHeat = temp >= lo && temp <= hi;
  const golden = loaded && bake >= 75 && bake <= 108;
  const burnt = loaded && bake > 108;

  useEffect(() => {
    const id = setInterval(() => {
      setTemp((t) => clamp(t - (steamer ? 1.5 : 3), steamer ? 70 : 120, steamer ? 115 : 300));
      setBake((b) => {
        if (!loaded) return 0;
        return clamp(b + (goodHeat ? 11 : temp > hi ? 16 : 4), 0, 128);
      });
    }, 450);
    return () => clearInterval(id);
  }, [loaded, goodHeat, temp, hi, steamer]);

  const loadDough = () => {
    play(audio, "oven");
    setLoaded(true);
    setBake(0);
    setMsg(tannur ? "Slapped fresh flatbreads onto the glowing tannur clay." : steamer ? "Set fresh dough buns in the bamboo steamer." : "Slid proofed loaves onto the brick hearth.");
  };
  const stoke = () => {
    play(audio, steamer || deck ? "steam" : "bellows");
    setTemp((t) => clamp(t + (steamer ? 12 : 34), steamer ? 70 : 120, steamer ? 115 : 300));
    setMsg(steamer ? "Added water and stoked fire — bright white steam rising!" : deck ? "Injected crisp crust steam & raised deck heat." : "Stoked embers cleanly under the hearth.");
  };
  const pull = () => {
    if (!loaded) { setMsg("Oven is empty — load fresh dough first [1]."); play(audio, "sort", 0); return; }
    if (burnt) {
      play(audio, "craft-fail");
      setLoaded(false);
      setBake(0);
      setBadge({ id: Date.now(), text: "Batch charred black!", fail: true });
      onOutcome?.(false, "Burnt a batch in the bakehouse oven");
      setMsg("Charred black! Scraped the hearth — slide in a fresh batch [1].");
      return;
    }
    if (!golden) {
      play(audio, "sort", 0);
      setMsg(`Still doughy (${Math.round(bake)}%) — wait until the crust turns golden (75–108%).`);
      return;
    }
    play(audio, "oven");
    play(audio, "craft-win");
    setLoaves((n) => n + 1);
    setLoaded(false);
    setBake(0);
    const label = tannur ? "Blistered flatbread pulled!" : steamer ? "Fluffy steamed buns ready!" : "Golden crusted loaves pulled!";
    setBadge({ id: Date.now(), text: label });
    setMsg(`Batch #${loaves + 1} — ${label}`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1") return loadDough(), true;
    if (e.key === "2" || e.key === " ") return stoke(), true;
    if (e.key === "3" || e.key === "Enter") return pull(), true;
    return false;
  });

  const crust = !loaded ? "#5a4638" : burnt ? "#241a16" : bake < 45 ? "#efe0bc" : bake < 75 ? "#dfb26b" : "#c6782a";
  return (
    <div className={`fm-panel fm-bake is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{loaves} {tannur ? "flatbreads" : steamer ? "baskets" : "batches"} baked · {Math.round(temp)}°C</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth" data-blast={goodHeat || undefined}>
        <div className="fm-flame" style={{ background: steamer ? "radial-gradient(circle at 50% 80%, #86a4b8, #283640 60%, #161c20 92%)" : "radial-gradient(circle at 50% 85%, #ffae42, #a83c18 56%, #201410 92%)", opacity: clamp(temp / 240, 0.35, 0.95) }} />
        <svg className="fm-svg" viewBox="0 0 360 110" aria-hidden="true">
          {steamer ? (
            <g>
              <rect x="122" y="72" width="116" height="28" rx="4" fill="#3a4046" stroke="#7c8890" strokeWidth="2" />
              <rect x="132" y="48" width="96" height="22" rx="3" fill="#b88c4a" stroke="#6c4c22" strokeWidth="2" />
              <rect x="132" y="26" width="96" height="20" rx="3" fill="#c89e5a" stroke="#6c4c22" strokeWidth="2" />
              {loaded && [154, 180, 206].map((cx, i) => (
                <ellipse key={i} cx={cx} cy={36 - Math.min(4, bake / 24)} rx="11" ry={6 + Math.min(3, bake / 35)} fill={crust} stroke="#8a7a5c" strokeWidth="1" />
              ))}
              {[148, 180, 212].map((sx, i) => <circle key={i} cx={sx} cy="16" r="6" fill="#eef4f8" opacity="0.55" className={`fm-bubble fm-bubble-${i}`} />)}
            </g>
          ) : tannur ? (
            <g>
              <path d="M126,104 L138,24 L222,24 L234,104 Z" fill="#6a3a24" stroke="#b8764c" strokeWidth="2" />
              <ellipse cx="180" cy="30" rx="38" ry="11" fill="#e8621c" opacity="0.8" />
              {loaded && (
                <>
                  <ellipse cx="152" cy="54" rx="12" ry="18" fill={crust} stroke="#5a3418" strokeWidth="1.5" />
                  <ellipse cx="208" cy="54" rx="12" ry="18" fill={crust} stroke="#5a3418" strokeWidth="1.5" />
                </>
              )}
            </g>
          ) : (
            <g>
              <path d="M88,104 Q92,16 180,14 Q268,16 272,104 Z" fill="#523022" stroke="#a66846" strokeWidth="2" />
              <path d="M118,100 Q122,42 180,40 Q238,42 242,100 Z" fill="#2a1610" stroke="#c87846" strokeWidth="1.5" />
              {loaded && [150, 180, 210].map((lx, i) => (
                <path key={i} d={`M${lx - 13},94 Q${lx},${76 - Math.min(8, bake / 12)} ${lx + 13},94 Z`} fill={crust} stroke="#4a2c16" strokeWidth="1.5" />
              ))}
            </g>
          )}
        </svg>
        <div className="fm-hearth-stats">
          <span>Crust: <b>{!loaded ? "Empty" : burnt ? "BURNT!" : golden ? "GOLDEN — PULL!" : `${Math.round(bake)}%`}</b></span>
          <span>Target: <b>{lo}–{hi}°C</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${clamp(bake, 0, 100)}%` }} /></div>
      <div className="fm-controls">
        <button data-active={!loaded || undefined} onClick={loadDough}>[1] {tannur ? "Slap flatbread" : "Load dough"}</button>
        <button onClick={stoke}>[2] {steamer ? "Boil & steam" : deck ? "Steam & heat" : "Stoke embers"}</button>
        <button className="fm-primary" data-ready={golden || undefined} onClick={pull}>[3] {tannur ? "Hook off bread" : steamer ? "Lift basket" : "Pull loaves"}</button>
      </div>
    </div>
  );
}

/** -1500 mortar & pestle, 800 alembic & attar still, 1000 yaofang herb cabinet, 1550 apothecary, 1880 pharmacy. */
export function ApothecaryMachine({ model, world, audio, onClose, onOutcome }: Shell) {
  const alembic = model.look === "alembic", yaofang = model.look === "yaofang", pharmacy = model.look === "pharmacy";
  const formulas = pharmacy && world.year >= 1945
    ? [
        { name: "Penicillin antibiotic course", grind: 2, drams: 3, steep: 3 },
        ...(world.year >= 1970 ? [{ name: "Oral rehydration saline packets", grind: 2, drams: 4, steep: 1 }] : []),
        { name: "Antiseptic sterile dressing", grind: 1, drams: 2, steep: 2 },
        { name: "Willow-bark & quinine draught", grind: 3, drams: 3, steep: 2 },
      ]
    : pharmacy
      ? [
          { name: "Carbolic antiseptic dressing", grind: 2, drams: 3, steep: 2 },
          { name: "Quinine & willow-bark draught", grind: 3, drams: 3, steep: 2 },
          { name: "Fennel, mint & honey electuary", grind: 2, drams: 4, steep: 2 },
        ]
      : yaofang
        ? [{ name: "Ginseng & ginger decoction", grind: 3, drams: 3, steep: 2 }, { name: "Licorice & peony tonic", grind: 2, drams: 4, steep: 3 }, { name: "Herbal wound salve & dressing", grind: 2, drams: 2, steep: 2 }]
        : alembic
          ? [{ name: "Damask rosewater & saffron attar", grind: 2, drams: 3, steep: 3 }, { name: "Myrrh & cardamom cordial", grind: 3, drams: 2, steep: 3 }, { name: "Myrrh antiseptic dressing", grind: 2, drams: 3, steep: 2 }]
          : [{ name: "Willow-bark & chamomile draught", grind: 3, drams: 3, steep: 2 }, { name: "Fennel, mint & honey electuary", grind: 2, drams: 4, steep: 2 }, { name: "Boiled linen antiseptic dressing", grind: 1, drams: 2, steep: 3 }];
  const [fIdx, setFIdx] = useState(0);
  const [grind, setGrind] = useState(0);
  const [drams, setDrams] = useState(0);
  const [steep, setSteep] = useState(0);
  const [done, setDone] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string } | null>(null);
  const target = formulas[fIdx % formulas.length];
  const ready = grind === target.grind && drams === target.drams && steep === target.steep;
  const tilt = clamp((drams - target.drams) * 14, -26, 26);

  const doGrind = () => {
    play(audio, "pestle", grind);
    setGrind((g) => (g >= 4 ? 0 : g + 1));
  };
  const doWeigh = () => {
    play(audio, "tick", drams);
    setDrams((d) => (d >= 4 ? 0 : d + 1));
  };
  const doSteep = () => {
    play(audio, "simmer", steep);
    setSteep((s) => (s >= 4 ? 0 : s + 1));
  };
  const bottle = () => {
    if (!ready) { play(audio, "craft-fail"); return; }
    play(audio, "craft-win");
    const label = `${target.name} bottled!`;
    setDone((n) => n + 1);
    setBadge({ id: Date.now(), text: label });
    onOutcome?.(true, label);
    setGrind(0);
    setDrams(0);
    setSteep(0);
    setFIdx((i) => i + 1);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1") return doGrind(), true;
    if (e.key === "2") return doWeigh(), true;
    if (e.key === "3") return doSteep(), true;
    if (e.key === "4" || e.key === "Enter") return bottle(), true;
    return false;
  });

  const pct = Math.round(((+(grind === target.grind) + +(drams === target.drams) + +(steep === target.steep)) / 3) * 100);
  return (
    <div className={`fm-panel fm-apothecary is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} remedies compounded</b>
      </div>
      <p className="fm-status">
        Formula: <b>{target.name}</b> — match grind ({grind}/{target.grind}), brass balance ({drams}/{target.drams} drams), and {alembic ? "distillation" : "steep"} ({steep}/{target.steep}).
      </p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 110" aria-hidden="true">
          {/* Mortar & pestle */}
          <path d="M44,68 L96,68 L88,96 L52,96 Z" fill="#8b7660" stroke="#c8b498" strokeWidth="1.8" />
          <line x1="70" y1="74" x2={82 + (grind % 2) * 8} y2="42" stroke="#d4c2a4" strokeWidth="6" strokeLinecap="round" />
          {/* Swinging brass balance */}
          <line x1="180" y1="22" x2="180" y2="96" stroke="#c89a44" strokeWidth="3.5" />
          <rect x="160" y="92" width="40" height="6" rx="2" fill="#9a722c" />
          <g transform={`translate(180,32) rotate(${tilt})`}>
            <line x1="-42" y1="0" x2="42" y2="0" stroke="#e4b858" strokeWidth="3" />
            <path d="M-42,0 L-50,24 L-34,24 Z" fill="none" stroke="#c89a44" strokeWidth="1.5" />
            <ellipse cx="-42" cy="25" rx="12" ry="4" fill="#d8a848" />
            <path d="M42,0 L34,24 L50,24 Z" fill="none" stroke="#c89a44" strokeWidth="1.5" />
            <ellipse cx="42" cy="25" rx="12" ry="4" fill="#d8a848" />
          </g>
          {/* Bubbling glass alembic / tincture flask */}
          <circle cx="290" cy="74" r="22" fill="#1e3c38" stroke="#6ec4b0" strokeWidth="2" />
          <path d="M270,74 Q290,66 310,74 A20,20 0 1,1 270,74 Z" fill={ready ? "#48d898" : "#3a9a7a"} opacity="0.8" />
          <path d="M284,52 L284,32 Q284,22 308,32 L326,44" fill="none" stroke="#88d8c8" strokeWidth="3.5" strokeLinecap="round" />
          {steep > 0 && [282, 294, 300].map((bx, i) => <circle key={i} cx={bx} cy={70 - i * 4} r="2.6" fill="#a8f8dc" className={`fm-bubble fm-bubble-${i}`} />)}
        </svg>
      </div>
      <div className="fm-meter"><i style={{ width: `${pct}%` }} /></div>
      <div className="fm-controls">
        <button data-active={grind === target.grind || undefined} onClick={doGrind}>[1] Grind mortar ({grind}/{target.grind})</button>
        <button data-active={drams === target.drams || undefined} onClick={doWeigh}>[2] Weigh balance ({drams}/{target.drams})</button>
        <button data-active={steep === target.steep || undefined} onClick={doSteep}>[3] {alembic ? "Distill" : "Steep"} ({steep}/{target.steep})</button>
        <button className="fm-primary" data-ready={ready || undefined} onClick={bottle}>[4] Seal &amp; bottle</button>
      </div>
    </div>
  );
}

/** -200 astrolabe/water-clock -> 1350 verge & foliot -> 1675 watch & pendulum -> 1920 precision chronometer. */
export function ClockmakerMachine({ model, audio, onClose, onOutcome }: Shell) {
  const [tension, setTension] = useState(42);
  const [beat, setBeat] = useState(50);
  const [targetTension, setTargetTension] = useState(64);
  const [targetBeat, setTargetBeat] = useState(62);
  const [tick, setTick] = useState(0);
  const [done, setDone] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string } | null>(null);

  const bpm = Math.round(60 + (tension - targetTension) * 0.4 + (beat - targetBeat) * 0.35);
  const trueBeat = Math.abs(bpm - 60) <= 1 && Math.abs(tension - targetTension) <= 6 && Math.abs(beat - targetBeat) <= 6;

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), clamp(Math.round(30000 / Math.max(25, bpm)), 220, 900));
    return () => clearInterval(id);
  }, [bpm]);

  const adjustTension = (d: number) => {
    play(audio, "tick", tick);
    setTension((v) => clamp(v + d, 10, 95));
  };
  const adjustBeat = (d: number) => {
    play(audio, "tick", tick + 1);
    setBeat((v) => clamp(v + d, 10, 95));
  };
  const certify = () => {
    if (!trueBeat) { play(audio, "craft-fail"); return; }
    play(audio, "craft-win");
    setDone((n) => n + 1);
    setBadge({ id: Date.now(), text: "Timepiece regulated to true beat!" });
    onOutcome?.(true, "Regulated a timepiece to true beat");
    setTargetTension(28 + ((done * 19 + 23) % 52));
    setTargetBeat(26 + ((done * 17 + 31) % 54));
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "ArrowUp") return adjustTension(4), true;
    if (e.key === "ArrowDown") return adjustTension(-4), true;
    if (e.key === "ArrowRight") return adjustBeat(4), true;
    if (e.key === "ArrowLeft") return adjustBeat(-4), true;
    if (e.key === " " || e.key === "Enter") return certify(), true;
    return false;
  });

  const gearDeg = (tick * 18) % 360;
  const swing = (tick % 2 === 0 ? 1 : -1) * (trueBeat ? 14 : 22);
  return (
    <div className={`fm-panel fm-clockmaker is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} regulated · {bpm} BPM (target 60)</b>
      </div>
      <p className="fm-status">
        {trueBeat ? "Escapement locked dead-on 60 BPM — wind and certify this timepiece (Space)!"
        : "Tune spring tension (↑/↓) and regulator beat (←/→) until the brass escapement ticks cleanly at 60 BPM."}
      </p>
      <div className="fm-gauges">
        <svg className="fm-svg-mini" viewBox="0 0 120 96" aria-hidden="true">
          {/* Interlocking animated brass clockwork gears + swinging pendulum */}
          <g transform={`translate(42,42) rotate(${gearDeg})`}>
            <circle r="22" fill="none" stroke="#d4a648" strokeWidth="6" strokeDasharray="6 4" />
            <circle r="14" fill="none" stroke="#b48632" strokeWidth="2" />
            <line x1="-14" y1="0" x2="14" y2="0" stroke="#d4a648" strokeWidth="2" />
            <line x1="0" y1="-14" x2="0" y2="14" stroke="#d4a648" strokeWidth="2" />
            <circle r="4" fill="#f4d888" />
          </g>
          <g transform={`translate(76,34) rotate(${-gearDeg * 1.4})`}>
            <circle r="15" fill="none" stroke="#e4bc64" strokeWidth="5" strokeDasharray="5 3" />
            <circle r="4" fill="#c89a44" />
          </g>
          <g transform={`translate(90,14) rotate(${swing})`} className="fm-pendulum">
            <line x1="0" y1="0" x2="0" y2="62" stroke="#d8b468" strokeWidth="2.5" />
            <circle cx="0" cy="64" r="9" fill={trueBeat ? "#52d882" : "#e2b24a"} stroke="#6a4e1c" strokeWidth="2" />
          </g>
        </svg>
        <Dial label="Spring" value={tension} unit="%" min={0} max={100} targetLo={targetTension - 6} targetHi={targetTension + 6} />
        <Dial label="Beat Rate" value={bpm} unit="BPM" min={35} max={85} targetLo={59} targetHi={61} />
      </div>
      <div className="fm-controls">
        <button onClick={() => adjustTension(-4)}>Spring −</button>
        <button onClick={() => adjustTension(4)}>Spring + ({tension})</button>
        <button onClick={() => adjustBeat(-4)}>Regulator −</button>
        <button onClick={() => adjustBeat(4)}>Regulator + ({beat})</button>
        <button className="fm-primary" data-ready={trueBeat || undefined} onClick={certify}>Certify timepiece (Space)</button>
      </div>
    </div>
  );
}

/** -2500 shipwright's bench, -1500 carpenter & joiner's bench, -2000 stonemason's banker. */
export function JoineryMachine({ model, audio, onClose, onOutcome }: Shell) {
  const ship = model.look === "shipwright", mason = model.look === "mason";
  const [passes, setPasses] = useState(0);
  const [fit, setFit] = useState(0);
  const [caulked, setCaulked] = useState(false);
  const [done, setDone] = useState(0);
  const [chipKey, setChipKey] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string } | null>(null);
  const [msg, setMsg] = useState(
    ship ? "Hew the curved strake with the adze [1], drive oakum & hot pitch into the seam [2], and bolt it true [3]."
    : mason ? "Pitch rough stone with the point chisel [1], dress the ashlar face true to the square [2], and finish the block [3]."
    : "Saw and plane the beam true [1], pare the mortise-and-tenon joint [2], and drive the oak peg home [3]."
  );

  const ready = passes >= 3 && fit >= 2 && caulked;
  const doPass = () => {
    play(audio, mason ? "hammer" : "saw", passes);
    setChipKey((k) => k + 1);
    setPasses((p) => Math.min(3, p + 1));
    setMsg(ship ? `Adzed hull strake cleanly (${Math.min(3, passes + 1)}/3).` : mason ? `Chiselled ashlar bed flat (${Math.min(3, passes + 1)}/3).` : `Planed timber ribbon curls (${Math.min(3, passes + 1)}/3).`);
  };
  const doFit = () => {
    play(audio, mason ? "hammer" : "saw", fit + 2);
    setChipKey((k) => k + 1);
    setFit((f) => Math.min(2, f + 1));
    setMsg(ship ? `Checked rib bevels (${Math.min(2, fit + 1)}/2).` : mason ? `Checked plumb square (${Math.min(2, fit + 1)}/2).` : `Pared mortise-and-tenon fit (${Math.min(2, fit + 1)}/2).`);
  };
  const doSeal = () => {
    play(audio, ship ? "simmer" : "hammer", 3);
    setCaulked(true);
    setMsg(ship ? "Drove spun oakum and brushed hot pine pitch along the seam." : mason ? "Honed clean chisel drafts along the block edges." : "Drove seasoned oak trunnels tight through the joint.");
  };
  const finish = () => {
    if (!ready) { play(audio, "sort", 0); setMsg("Complete shaping [1], fitting [2], and sealing/pegging [3] first."); return; }
    play(audio, "craft-win");
    setDone((n) => n + 1);
    setPasses(0);
    setFit(0);
    setCaulked(false);
    const label = ship ? "Watertight hull strake fitted!" : mason ? "Dressed ashlar block squared!" : "Flush timber joint pegged!";
    setBadge({ id: Date.now(), text: label });
    setMsg(`Piece #${done + 1} — ${label}`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1" || e.key === " ") return doPass(), true;
    if (e.key === "2") return doFit(), true;
    if (e.key === "3") return doSeal(), true;
    if (e.key === "4" || e.key === "Enter") return finish(), true;
    return false;
  });

  const pct = Math.round(((passes + fit + +caulked) / 6) * 100);
  return (
    <div className={`fm-panel fm-joinery is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} {ship ? "strakes fitted" : mason ? "blocks dressed" : "joints finished"} · {pct}%</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 110" aria-hidden="true">
          {mason ? (
            <g>
              <rect x="92" y="34" width="176" height="56" rx={passes >= 3 ? 2 : 10} fill="#9c9488" stroke="#d8d0c4" strokeWidth="2" />
              <line x1="92" y1="62" x2="268" y2="62" stroke="#766e64" strokeWidth="1.5" strokeDasharray={fit >= 2 ? "0" : "8 6"} />
            </g>
          ) : (
            <g>
              <path d={ship ? "M54,68 Q180,34 306,68 L300,88 Q180,58 60,88 Z" : "M56,42 L304,42 L304,78 L56,78 Z"} fill="#a67242" stroke="#deb07a" strokeWidth="2" />
              {caulked && <path d={ship ? "M58,76 Q180,46 302,76" : "M164,42 L196,42 L196,78 L164,78 Z"} fill={ship ? "none" : "#784c24"} stroke="#241c18" strokeWidth="3.5" />}
            </g>
          )}
          {chipKey > 0 && [0, 1, 2, 3].map((i) => (
            <rect key={`${chipKey}-${i}`} x={135 + i * 26} y={48} width="6" height="4" fill={mason ? "#dcd4c8" : "#f2cf8a"} className={`fm-spark fm-spark-${i}`} />
          ))}
        </svg>
        <div className="fm-hearth-stats">
          <span>{ship ? "Adze" : mason ? "Pitch" : "Plane"}: <b>{passes}/3</b></span>
          <span>Fit: <b>{fit}/2</b></span>
          <span>{ship ? "Caulk" : mason ? "Draft" : "Peg"}: <b>{caulked ? "Done" : "Pending"}</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${pct}%` }} /></div>
      <div className="fm-controls">
        <button data-active={passes >= 3 || undefined} onClick={doPass}>[1] {ship ? "Shape with adze" : mason ? "Chisel stone" : "Saw & plane"}</button>
        <button data-active={fit >= 2 || undefined} onClick={doFit}>[2] {ship ? "Bevel ribs" : mason ? "Plumb & square" : "Pare joint"}</button>
        <button data-active={caulked || undefined} onClick={doSeal}>[3] {ship ? "Caulk & pitch" : mason ? "Hone drafts" : "Drive oak peg"}</button>
        <button className="fm-primary" data-ready={ready || undefined} onClick={finish}>[4] Finish piece</button>
      </div>
    </div>
  );
}

/** -3000 oak milking pail & wooden dasher churn -> 1920 stainless vacuum milker & cream separator. */
export function DairyMachine({ model, audio, onClose, onOutcome }: Shell) {
  const milker = model.look === "milker";
  const [pail, setPail] = useState(0);
  const [restless, setRestless] = useState(14);
  const [churn, setChurn] = useState(0);
  const [dashUp, setDashUp] = useState(false);
  const [streamKey, setStreamKey] = useState(0);
  const [done, setDone] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(
    milker
      ? "Pulse the vacuum bucket [1] smoothly without startling the cow, soothe with hay [2], spin the cream separator [3], and seal the can [4]."
      : "Draw milk in a calm rhythm [1], toss fresh hay if the cow grows restless [2], pump the dasher churn [3], and press the golden butter [4]."
  );

  useEffect(() => {
    const id = setInterval(() => setRestless((r) => Math.max(8, r - 6)), 700);
    return () => clearInterval(id);
  }, []);

  const ready = pail >= 100 && churn >= 100;

  const drawMilk = () => {
    if (pail >= 100) { setMsg("Pail is brimming with warm milk — work the churn [3] next."); play(audio, "sort", 0); return; }
    const nextRest = restless + (milker ? 18 : 22);
    if (nextRest >= 92) {
      play(audio, "craft-fail");
      setRestless(55);
      setPail((p) => Math.max(0, p - 45));
      setBadge({ id: Date.now(), text: "Kicked the pail — milk spilt!", fail: true });
      setMsg("Too fast! The cow kicked the bucket — toss hay [2] to calm her before milking again.");
      onOutcome?.(false, "Spilt a milking pail in the dairy stall");
      return;
    }
    play(audio, "splash", pail);
    setStreamKey((k) => k + 1);
    setRestless(nextRest);
    setPail((p) => Math.min(100, p + 25));
    setMsg(pail + 25 >= 100
      ? (milker ? "Stainless bucket full — crank the De Laval cream separator [3]." : "Oak pail brimming with rich foam — pump the wooden dasher churn [3].")
      : (milker ? `Vacuum pulse steady (${Math.min(100, pail + 25)}% full).` : `Warm milk frothing cleanly (${Math.min(100, pail + 25)}% full).`));
  };

  const soothe = () => {
    play(audio, "feed", 1);
    setRestless((r) => Math.max(5, r - 38));
    setMsg("Tossed sweet clover hay into the manger — the cow settles calmly.");
  };

  const workChurn = () => {
    if (pail < 100) { play(audio, "sort", 0); setMsg("Fill the milking pail [1] first before churning."); return; }
    play(audio, milker ? "crank" : "creak", churn);
    setDashUp((u) => !u);
    setChurn((c) => Math.min(100, c + 25));
    setMsg(churn + 25 >= 100
      ? (milker ? "Golden cream separated clean from skim — seal the dairy can [4]!" : "Butter has broken in rich yellow curds — press the pat [4]!")
      : (milker ? `Separator humming smoothly (${Math.min(100, churn + 25)}%).` : `Dasher thumping through thickening cream (${Math.min(100, churn + 25)}%).`));
  };

  const finish = () => {
    if (!ready) { play(audio, "sort", 0); setMsg("Fill the pail [1] and finish churning [3] first."); return; }
    play(audio, "craft-win");
    setDone((n) => n + 1);
    setPail(0);
    setChurn(0);
    setRestless(12);
    const label = milker ? "Sweet cream and milk can sealed!" : "Golden butter churned and salted!";
    setBadge({ id: Date.now(), text: label });
    setMsg(`Batch #${done + 1} — ${label}`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1" || e.key === " ") return drawMilk(), true;
    if (e.key === "2") return soothe(), true;
    if (e.key === "3") return workChurn(), true;
    if (e.key === "4" || e.key === "Enter") return finish(), true;
    return false;
  });

  const pailFill = Math.round((pail / 100) * 44);
  const butterReady = churn >= 100;
  return (
    <div className={`fm-panel fm-dairy is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} {milker ? "cans sealed" : "butter pats"} · Calm {100 - restless}%</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
          <rect x="0" y="96" width="360" height="16" fill="#4f3826" />
          {/* Left: oak milking pail or stainless Surge vacuum bucket */}
          <g>
            <path d="M58,44 L118,44 L112,96 L64,96 Z" fill={milker ? "#9aa6b0" : "#8f613b"} stroke={milker ? "#dce6ee" : "#c79a6b"} strokeWidth="2" />
            {pailFill > 0 && (
              <rect x="65" y={94 - pailFill} width="46" height={pailFill} rx="2" fill="#fbf5e4" />
            )}
            {pail > 0 && <ellipse cx="88" cy={94 - pailFill} rx="22" ry="4" fill="#fffdf6" />}
            {streamKey > 0 && pail < 100 && (
              <line key={streamKey} x1="88" y1="12" x2="88" y2={92 - pailFill} stroke="#fffcf0" strokeWidth="3" strokeDasharray="6 4" className="fm-flour" />
            )}
            {milker && <circle cx="88" cy="34" r="7" fill="#23303a" stroke="#e4edf5" strokeWidth="1.5" />}
          </g>
          {/* Center: herd calm meter bar */}
          <g>
            <rect x="148" y="34" width="64" height="12" rx="4" fill="#1e1712" stroke="#75614e" strokeWidth="1.5" />
            <rect x="150" y="36" width={Math.round((restless / 100) * 60)} height="8" rx="3" fill={restless > 70 ? "#e25846" : restless > 45 ? "#e5b244" : "#68b86a"} />
            <text x="180" y="60" textAnchor="middle" fill="#dfd3be" fontSize="9">{restless > 70 ? "Restless!" : "Calm herd"}</text>
          </g>
          {/* Right: wooden dasher churn or De Laval cream separator */}
          <g>
            <line x1="272" y1={dashUp ? 8 : 24} x2="272" y2="54" stroke={milker ? "#cfd8e0" : "#c99b68"} strokeWidth="4" />
            <path d="M244,44 L300,44 L304,96 L240,96 Z" fill={milker ? "#5a7992" : "#9c6739"} stroke={milker ? "#bed4e6" : "#d8ad78"} strokeWidth="2" />
            <line x1="242" y1="60" x2="302" y2="60" stroke="#473c36" strokeWidth="3" />
            <line x1="241" y1="80" x2="303" y2="80" stroke="#473c36" strokeWidth="3" />
            {butterReady && (
              <ellipse cx="272" cy="40" rx="18" ry="6" fill="#f4cb4c" stroke="#fff0a8" strokeWidth="1.5" className="fm-glow-pulse" />
            )}
          </g>
        </svg>
        <div className="fm-hearth-stats">
          <span>Pail: <b>{pail}%</b></span>
          <span>Restless: <b>{restless}%</b></span>
          <span>{milker ? "Separator" : "Churn"}: <b>{churn}%</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${Math.round((pail + churn) / 2)}%` }} /></div>
      <div className="fm-controls">
        <button data-active={pail >= 100 || undefined} onClick={drawMilk}>[1] {milker ? "Pulse milker" : "Draw milk"}</button>
        <button onClick={soothe}>[2] Feed hay</button>
        <button data-active={churn >= 100 || undefined} onClick={workChurn}>[3] {milker ? "Spin separator" : "Pump churn"}</button>
        <button className="fm-primary" data-ready={ready || undefined} onClick={finish}>[4] {milker ? "Seal cream can" : "Press butter"}</button>
      </div>
    </div>
  );
}

/** -3000 barn threshing floor & winnowing fan / East Asian senbakoki rice comb -> 1955+ galvanized grain-bin dryer & auger panel. */
export function ThreshMachine({ model, audio, onClose, onOutcome }: Shell) {
  const combine = model.look === "combine";
  const kura = model.look === "kura";
  const [beat, setBeat] = useState(0);
  const [winnow, setWinnow] = useState(0);
  const [moisture, setMoisture] = useState(21.5);
  const [temp, setTemp] = useState(44);
  const [fanOn, setFanOn] = useState(true);
  const [sparkKey, setSparkKey] = useState(0);
  const [done, setDone] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(
    combine
      ? "Run aeration fan [1], tune dryer burner [2]/[3], and dry damp harvest grain down to 13.0–14.5% without scorching (>72°C)."
      : kura
        ? "Draw golden rice sheaves across the senbakoki teeth [1], toss husks in the bamboo winnowing basket [2], and pack the straw bale [3]."
        : "Swing the oak flail across the sheaves [1], toss the winnowing basket into the cross-breeze [2], and sack the clean grain [3]."
  );

  useEffect(() => {
    if (!combine) return;
    const id = setInterval(() => {
      setTemp((t) => clamp(t + (fanOn ? -1.2 : 0.8), 24, 84));
      setMoisture((m) => {
        const dryRate = fanOn ? Math.max(0.15, (temp - 30) * 0.032) : 0.06;
        return Math.max(10.5, +(m - dryRate).toFixed(1));
      });
    }, 450);
    return () => clearInterval(id);
  }, [combine, fanOn, temp]);

  const dryOk = moisture >= 13.0 && moisture <= 14.5 && temp <= 72;
  const ready = combine ? dryOk : beat >= 4 && winnow >= 3;

  const doBeat = () => {
    play(audio, kura ? "saw" : "hammer", beat);
    setSparkKey((k) => k + 1);
    setBeat((b) => Math.min(4, b + 1));
    setMsg(kura
      ? `Combed panicles across the senbakoki (${Math.min(4, beat + 1)}/4).`
      : `Flail beat kernels free on the barn floor (${Math.min(4, beat + 1)}/4).`);
  };

  const doWinnow = () => {
    if (beat < 4) { play(audio, "sort", 0); setMsg("Finish threshing the sheaves [1] before winnowing."); return; }
    play(audio, "bellows", winnow);
    setSparkKey((k) => k + 1);
    setWinnow((w) => Math.min(3, w + 1));
    setMsg(`Tossed grain in the breeze — golden chaff blows clear (${Math.min(3, winnow + 1)}/3).`);
  };

  const finish = () => {
    if (combine) {
      if (temp > 72 || moisture < 12.2) {
        play(audio, "craft-fail");
        setMoisture(21.5);
        setTemp(44);
        setBadge({ id: Date.now(), text: "Over-dried grain scorched!", fail: true });
        setMsg("Batch scorched in the dryer! Drop burner heat and load a fresh bin.");
        onOutcome?.(false, "Scorched a grain-bin dryer batch");
        return;
      }
      if (!dryOk) {
        play(audio, "sort", 0);
        setMsg(`Moisture is ${moisture.toFixed(1)}% — dry into the 13.0–14.5% safe storage band first.`);
        return;
      }
      play(audio, "craft-win");
      setDone((n) => n + 1);
      setMoisture(21.5);
      setTemp(44);
      const label = "Bin augered at 13.8% safe storage moisture!";
      setBadge({ id: Date.now(), text: label });
      setMsg(`Bin #${done + 1} — ${label}`);
      onOutcome?.(true, label);
      return;
    }
    if (!ready) { play(audio, "sort", 0); setMsg("Complete threshing [1] and winnowing [2] first."); return; }
    play(audio, "craft-win");
    setDone((n) => n + 1);
    setBeat(0);
    setWinnow(0);
    const label = kura ? "Clean rice hulled and baled!" : "Winnowed grain sacked clean!";
    setBadge({ id: Date.now(), text: label });
    setMsg(`Sack #${done + 1} — ${label}`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (combine) {
      if (e.key === "1") { play(audio, "button", 1); setFanOn((f) => !f); return true; }
      if (e.key === "2") { play(audio, "crank", 2); setTemp((t) => clamp(t + 8, 28, 84)); return true; }
      if (e.key === "3") { play(audio, "crank", 1); setTemp((t) => clamp(t - 8, 28, 84)); return true; }
      if (e.key === "4" || e.key === "Enter" || e.key === " ") return finish(), true;
      return false;
    }
    if (e.key === "1" || e.key === " ") return doBeat(), true;
    if (e.key === "2") return doWinnow(), true;
    if (e.key === "3" || e.key === "Enter") return finish(), true;
    return false;
  });

  const pct = combine
    ? clamp(Math.round(((21.5 - moisture) / (21.5 - 13.8)) * 100), 0, 100)
    : Math.round(((beat + winnow) / 7) * 100);
  return (
    <div className={`fm-panel fm-thresh is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} {combine ? "bins stored" : kura ? "rice bales" : "sacks winnowed"} · {pct}%</b>
      </div>
      <p className="fm-status">{msg}</p>
      {combine ? (
        <div className="fm-dials">
          <Dial label="Moisture" value={moisture} unit="%" min={10} max={24} targetLo={13.0} targetHi={14.5} />
          <Dial label="Dryer Temp" value={temp} unit="°C" min={20} max={85} targetLo={46} targetHi={66} />
        </div>
      ) : (
        <div className="fm-scene fm-hearth">
          <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
            <rect x="0" y="92" width="360" height="20" fill="#6b5034" />
            {/* Golden sheaves or rice panicles */}
            <g>
              <path d="M56,92 Q90,48 148,54 L164,92 Z" fill="#d4a644" stroke="#f4d57c" strokeWidth="1.5" />
              <line x1="92" y1="60" x2="108" y2="92" stroke="#8a5e28" strokeWidth="3" />
              {kura && <path d="M126,70 L166,70 L162,92 L130,92 Z" fill="#6e4b2c" stroke="#c89a64" strokeWidth="1.5" />}
            </g>
            {/* Winnowing breeze & rising golden grain heap */}
            <path d={`M210,92 Q256,${92 - winnow * 10} 302,92 Z`} fill="#eac25a" />
            <ellipse cx="256" cy="90" rx={22 + winnow * 8} ry={8 + winnow * 4} fill="#f2cf6c" stroke="#b98b34" strokeWidth="1.5" />
            {winnow > 0 && [0, 1, 2].map((i) => (
              <line key={i} x1={165 + i * 24} y1={28 + i * 14} x2={228 + i * 24} y2={24 + i * 14} stroke="#f5e3a6" strokeWidth="2" className="fm-wind-streak" />
            ))}
            {sparkKey > 0 && [0, 1, 2, 3].map((i) => (
              <circle key={`${sparkKey}-${i}`} cx={120 + i * 32} cy={58} r="3" fill="#ffe48c" className={`fm-spark fm-spark-${i}`} />
            ))}
          </svg>
          <div className="fm-hearth-stats">
            <span>{kura ? "Comb" : "Flail"}: <b>{beat}/4</b></span>
            <span>Winnow: <b>{winnow}/3</b></span>
          </div>
        </div>
      )}
      <div className="fm-meter"><i style={{ width: `${pct}%` }} /></div>
      {combine ? (
        <div className="fm-controls">
          <button data-active={fanOn || undefined} onClick={() => { play(audio, "button", 1); setFanOn((f) => !f); }}>[1] Fan: {fanOn ? "ON" : "OFF"}</button>
          <button onClick={() => { play(audio, "crank", 2); setTemp((t) => clamp(t + 8, 28, 84)); }}>[2] Heat +</button>
          <button onClick={() => { play(audio, "crank", 1); setTemp((t) => clamp(t - 8, 28, 84)); }}>[3] Heat −</button>
          <button className="fm-primary" data-ready={ready || undefined} onClick={finish}>[4] Auger to bin</button>
        </div>
      ) : (
        <div className="fm-controls">
          <button data-active={beat >= 4 || undefined} onClick={doBeat}>[1] {kura ? "Comb rice sheaves" : "Swing flail"}</button>
          <button data-active={winnow >= 3 || undefined} onClick={doWinnow}>[2] Winnow chaff</button>
          <button className="fm-primary" data-ready={ready || undefined} onClick={finish}>[3] {kura ? "Pack rice bale" : "Sack grain"}</button>
        </div>
      )}
    </div>
  );
}

/** 1830 Victorian iron-and-glass conservatory potting bench -> 1990+ solar hydroponic LED climate bay. */
export function NurseryMachine({ model, audio, onClose, onOutcome }: Shell) {
  const hydro = model.look === "hydroponic";
  const [warmth, setWarmth] = useState(hydro ? 22 : 19);
  const [humidity, setHumidity] = useState(55);
  const [growth, setGrowth] = useState(0);
  const [mistKey, setMistKey] = useState(0);
  const [done, setDone] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(
    hydro
      ? "Hold grow bay between 20–26°C [1]/[2] and 60–80% humidity, dose nutrient mist [3], and harvest fresh greens [4]."
      : "Keep conservatory warmth at 18–25°C with the boiler damper [1]/[2], water the terracotta beds [3], and cut ripe blooms [4]."
  );

  const inZone = warmth >= (hydro ? 20 : 18) && warmth <= (hydro ? 26 : 25) && humidity >= 55 && humidity <= 82;
  const ready = growth >= 100;

  useEffect(() => {
    const id = setInterval(() => {
      setHumidity((h) => clamp(h - 2, 30, 95));
      if (inZone) setGrowth((g) => Math.min(100, g + 7));
    }, 550);
    return () => clearInterval(id);
  }, [inZone]);

  const mist = () => {
    play(audio, "splash", mistKey);
    setMistKey((k) => k + 1);
    setHumidity((h) => clamp(h + 16, 30, 95));
    if (inZone) setGrowth((g) => Math.min(100, g + 14));
    setMsg(hydro ? "Dosed balanced mineral mist across the hydroponic troughs." : "Watered the potting bench — warm glass fogs gently.");
  };

  const harvest = () => {
    if (!ready) { play(audio, "sort", 0); setMsg(`Crop is at ${growth}% — keep warmth & humidity in the green zone until full bloom.`); return; }
    play(audio, "craft-win");
    setDone((n) => n + 1);
    setGrowth(0);
    const label = hydro ? "Hydroponic harvest tray packed!" : "Glasshouse seedlings and blooms cut!";
    setBadge({ id: Date.now(), text: label });
    setMsg(`Tray #${done + 1} — ${label}`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1") { play(audio, "creak", 2); setWarmth((w) => clamp(w + 2, 10, 34)); return true; }
    if (e.key === "2") { play(audio, "creak", 1); setWarmth((w) => clamp(w - 2, 10, 34)); return true; }
    if (e.key === "3" || e.key === " ") return mist(), true;
    if (e.key === "4" || e.key === "Enter") return harvest(), true;
    return false;
  });

  const stemH = Math.round(12 + (growth / 100) * 38);
  return (
    <div className={`fm-panel fm-nursery is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} trays harvested · Growth {growth}%</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
          <rect x="0" y="0" width="360" height="112" fill={hydro ? "#221728" : "#1c2d25"} />
          {/* Curved glasshouse ribs or glowing rose-magenta LED bars */}
          {hydro ? (
            [60, 150, 240].map((x) => <rect key={x} x={x} y="8" width="60" height="6" rx="3" fill="#ef6cc8" className="fm-glow-pulse" />)
          ) : (
            <path d="M24,96 Q180,-12 336,96" fill="none" stroke="#dce8e0" strokeWidth="2" opacity="0.45" />
          )}
          <rect x="34" y="88" width="292" height="16" rx="3" fill={hydro ? "#586874" : "#8e543a"} />
          {/* 4 living plants growing taller and blooming */}
          {[76, 146, 216, 286].map((x, i) => (
            <g key={x}>
              <rect x={x - 12} y="76" width="24" height="14" rx="2" fill={hydro ? "#d8e2e8" : "#b86442"} />
              <line x1={x} y1="76" x2={x} y2={76 - stemH} stroke="#58b85e" strokeWidth="3" />
              <ellipse cx={x - 9} cy={76 - Math.round(stemH * 0.55)} rx="9" ry="4" fill="#68cc6a" />
              <ellipse cx={x + 9} cy={76 - Math.round(stemH * 0.72)} rx="9" ry="4" fill="#4fa858" />
              {growth >= 75 && (
                <circle cx={x} cy={74 - stemH} r={growth >= 100 ? 7 : 5} fill={i % 2 ? "#f8c84a" : "#f07298"} className="fm-glow-pulse" />
              )}
            </g>
          ))}
          {mistKey > 0 && [0, 1, 2, 3].map((i) => (
            <circle key={`${mistKey}-${i}`} cx={76 + i * 70} cy="34" r="3" fill="#bce8ff" className={`fm-flour fm-flour-${i % 3}`} />
          ))}
        </svg>
        <div className="fm-hearth-stats">
          <span>Warmth: <b>{warmth}°C</b></span>
          <span>Humidity: <b>{humidity}%</b></span>
          <span>Zone: <b>{inZone ? "Optimal" : "Adjust"}</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${growth}%` }} /></div>
      <div className="fm-controls">
        <button onClick={() => { play(audio, "creak", 2); setWarmth((w) => clamp(w + 2, 10, 34)); }}>[1] {hydro ? "LED Heat +" : "Damper +"}</button>
        <button onClick={() => { play(audio, "creak", 1); setWarmth((w) => clamp(w - 2, 10, 34)); }}>[2] {hydro ? "Vent Cool" : "Open Roof Vent"}</button>
        <button onClick={mist}>[3] {hydro ? "Dose Nutrients" : "Water & Mist"}</button>
        <button className="fm-primary" data-ready={ready || undefined} onClick={harvest}>[4] Harvest Tray</button>
      </div>
    </div>
  );
}

/** -3000 Nile/West Asian noria waterwheel & canal sluices / Andean stone acequia terrace weirs. */
export function SluiceMachine({ model, audio, onClose, onOutcome }: Shell) {
  const acequia = model.look === "acequia";
  const [intake, setIntake] = useState(true);
  const [gates, setGates] = useState<[boolean, boolean, boolean]>([true, false, false]);
  const [beds, setBeds] = useState<[number, number, number]>([20, 15, 10]);
  const [angle, setAngle] = useState(0);
  const [done, setDone] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(
    acequia
      ? "Open terrace sluices [1]/[2]/[3] to fill all three stone benches into 65–95% moisture without washing out a terrace wall!"
      : "Turn the noria intake [0] and balance lateral canal gates [1]/[2]/[3] so all three crop basins fill to 65–95% without overflowing!"
  );

  useEffect(() => {
    const id = setInterval(() => {
      if (intake) setAngle((a) => (a + 18) % 360);
      setBeds((prev) => {
        const next: [number, number, number] = [...prev];
        let washed = false;
        for (let i = 0; i < 3; i++) {
          const delta = intake && gates[i] ? 7 : -1;
          next[i] = clamp(next[i] + delta, 0, 104);
          if (next[i] >= 102) washed = true;
        }
        if (washed) {
          play(audio, "craft-fail");
          setBadge({ id: Date.now(), text: "Canal bund washed out!", fail: true });
          setMsg("A basin overflowed and breached its earth bund! Shut a gate before it hits 100%.");
          onOutcome?.(false, "Overflowed an irrigation basin bund");
          return [20, 15, 10];
        }
        return next;
      });
    }, 520);
    return () => clearInterval(id);
  }, [intake, gates, audio, onOutcome]);

  const toggleGate = (idx: number) => {
    play(audio, "splash", idx);
    setGates((g) => {
      const next: [boolean, boolean, boolean] = [...g];
      next[idx] = !next[idx];
      return next;
    });
  };

  const ready = beds.every((b) => b >= 65 && b <= 96);

  const finish = () => {
    if (!ready) { play(audio, "sort", 0); setMsg("Bring all three crop basins between 65% and 95% before closing the headgate."); return; }
    play(audio, "craft-win");
    setDone((n) => n + 1);
    setBeds([20, 15, 10]);
    const label = acequia ? "All three stone terraces watered evenly!" : "Canal basins watered on schedule!";
    setBadge({ id: Date.now(), text: label });
    setMsg(`Turn #${done + 1} — ${label}`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "0") { play(audio, "creak", 1); setIntake((v) => !v); return true; }
    if (e.key === "1") return toggleGate(0), true;
    if (e.key === "2") return toggleGate(1), true;
    if (e.key === "3") return toggleGate(2), true;
    if (e.key === "4" || e.key === "Enter" || e.key === " ") return finish(), true;
    return false;
  });

  const avg = Math.round((beds[0] + beds[1] + beds[2]) / 3);
  return (
    <div className={`fm-panel fm-sluice is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} turns completed · Avg {avg}%</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
          <rect x="0" y="90" width="360" height="22" fill="#325870" />
          {/* Left: turning noria waterwheel or stone diversion weir */}
          <g transform={`translate(56, 56) rotate(${angle})`}>
            <circle cx="0" cy="0" r="30" fill="none" stroke="#9e6d3d" strokeWidth="5" />
            {[0, 45, 90, 135].map((deg) => (
              <line key={deg} x1="-28" y1="0" x2="28" y2="0" stroke="#7a502a" strokeWidth="3" transform={`rotate(${deg})`} />
            ))}
          </g>
          {/* Elevated aqueduct channel feeding 3 terraced crop basins */}
          <rect x="86" y="24" width="246" height="9" fill={acequia ? "#7d7972" : "#b8966c"} />
          {intake && <rect x="88" y="26" width="242" height="5" fill="#4fa8d8" className="fm-wave" />}
          {beds.map((val, i) => {
            const x = 114 + i * 76;
            const ok = val >= 65 && val <= 96;
            const warn = val > 88;
            return (
              <g key={i}>
                {intake && gates[i] && <rect x={x + 22} y="31" width="6" height="44" fill="#68c6f2" className="fm-flour" />}
                <rect x={x} y="54" width="54" height="36" rx="3" fill="#5e4933" stroke={ok ? "#82e078" : warn ? "#f06854" : "#b59b7c"} strokeWidth="2" />
                <rect x={x + 2} y={88 - Math.round((Math.min(100, val) / 100) * 32)} width="50" height={Math.round((Math.min(100, val) / 100) * 32)} fill={warn ? "#d95b48" : "#4ca6d4"} opacity="0.85" />
                <text x={x + 27} y="49" textAnchor="middle" fill="#e6ecf2" fontSize="9">{["Upper", "Middle", "Lower"][i]} {val}%</text>
              </g>
            );
          })}
        </svg>
        <div className="fm-hearth-stats">
          <span>Intake: <b>{intake ? "OPEN" : "SHUT"}</b></span>
          <span>Gates: <b>{gates.map((g, i) => (g ? i + 1 : "·")).join(" ")}</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${clamp(avg, 0, 100)}%` }} /></div>
      <div className="fm-controls">
        <button data-active={intake || undefined} onClick={() => { play(audio, "creak", 1); setIntake((v) => !v); }}>[0] Headgate</button>
        <button data-active={gates[0] || undefined} onClick={() => toggleGate(0)}>[1] Upper {gates[0] ? "ON" : "OFF"}</button>
        <button data-active={gates[1] || undefined} onClick={() => toggleGate(1)}>[2] Middle {gates[1] ? "ON" : "OFF"}</button>
        <button data-active={gates[2] || undefined} onClick={() => toggleGate(2)}>[3] Lower {gates[2] ? "ON" : "OFF"}</button>
        <button className="fm-primary" data-ready={ready || undefined} onClick={finish}>[4] Complete Turn</button>
      </div>
    </div>
  );
}

/** Assay & market balance scale across eras: bronze Roman scales -> bazaar brass pans -> Victorian dial -> digital counter. */
export function ScaleMachine({ model, audio, onClose, onOutcome }: Shell) {
  const digital = model.look === "digital";
  const bazaar = model.look === "bazaar";
  const orders = bazaar
    ? [
        { good: "Saffron threads", unit: "drams", target: 17, col: "#e8a82e" },
        { good: "Raw silk hank", unit: "drams", target: 23, col: "#d65d62" },
        { good: "Green cardamom", unit: "drams", target: 14, col: "#72b05b" },
        { good: "Frankincense resin", unit: "drams", target: 29, col: "#d8bd84" },
      ]
    : [
        { good: "Black pepper", unit: "oz", target: 13, col: "#574d44" },
        { good: "Orchard figs", unit: "oz", target: 19, col: "#8d587c" },
        { good: "Fine wheat meal", unit: "oz", target: 26, col: "#e4d2a8" },
        { good: "Salted butter", unit: "oz", target: 16, col: "#f0c854" },
      ];
  const [idx, setIdx] = useState(0);
  const [weights, setWeights] = useState(0);
  const [done, setDone] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const order = orders[idx % orders.length];
  const [msg, setMsg] = useState(
    `Weigh ${order.target} ${order.unit} of ${order.good.toLowerCase()}: add +1 [1], +5 [2], +10 [3], clear [4], then seal the parcel [5].`
  );

  const diff = weights - order.target;
  const balanced = diff === 0;
  const tilt = clamp(diff * 2.2, -20, 20);

  const addW = (n: number) => {
    const next = Math.min(45, weights + n);
    play(audio, "tick", next);
    setWeights(next);
    const d = next - order.target;
    setMsg(
      d === 0
        ? `Pointer dead vertical at ${next} ${order.unit} — seal the parcel [5]!`
        : d < 0
          ? `Light by ${-d} ${order.unit} (${next}/${order.target}). Add more brass weights.`
          : `Heavy by ${d} ${order.unit} (${next}/${order.target}). Clear [4] and rebalance.`
    );
  };

  const clearW = () => {
    play(audio, "sort", 0);
    setWeights(0);
    setMsg(`Pan cleared — balance ${order.target} ${order.unit} of ${order.good.toLowerCase()}.`);
  };

  const seal = () => {
    if (!balanced) {
      play(audio, "craft-fail");
      const label = diff < 0 ? "Short weight caught at the market scales!" : "Overweight parcel — lost profit at the scales!";
      setBadge({ id: Date.now(), text: label, fail: true });
      setMsg(diff < 0 ? "Short weight! The buyer noticed the beam tipping — rebalance accurately." : "Too heavy! Clear the pan [4] and match the exact order.");
      onOutcome?.(false, label);
      return;
    }
    play(audio, "craft-win");
    const nextIdx = (idx + 1) % orders.length;
    const nextOrder = orders[nextIdx];
    setDone((n) => n + 1);
    setIdx(nextIdx);
    setWeights(0);
    const label = `True measure: ${order.target} ${order.unit} ${order.good.toLowerCase()} sealed!`;
    setBadge({ id: Date.now(), text: label });
    setMsg(`Order #${done + 1} paid! Next customer wants ${nextOrder.target} ${nextOrder.unit} of ${nextOrder.good.toLowerCase()}.`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1") return addW(1), true;
    if (e.key === "2") return addW(5), true;
    if (e.key === "3") return addW(10), true;
    if (e.key === "4" || e.key === "Backspace") return clearW(), true;
    if (e.key === "5" || e.key === "Enter" || e.key === " ") return seal(), true;
    return false;
  });

  const leftY = 46 - Math.round(tilt * 0.72);
  const rightY = 46 + Math.round(tilt * 0.72);
  return (
    <div className={`fm-panel fm-scale is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{done} parcels sealed · Order: {order.target} {order.unit}</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
          <rect x="0" y="88" width="360" height="24" fill="#4f3826" />
          {/* Center brass pillar & needle */}
          <rect x="175" y="16" width="10" height="68" rx="2" fill={digital ? "#8e9ba6" : "#c59843"} stroke="#3b2c1a" strokeWidth="1.5" />
          <rect x="150" y="80" width="60" height="8" rx="2" fill={digital ? "#63727e" : "#9c742e"} />
          <polygon points="180,7 176,16 184,16" fill={balanced ? "#7be37d" : "#e36954"} />
          {/* Tilting balance beam */}
          <g transform={`translate(180, 20) rotate(${tilt})`}>
            <rect x="-102" y="-3" width="204" height="6" rx="3" fill={digital ? "#b6c2cc" : "#ddb45a"} stroke="#46331a" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="6" fill={balanced ? "#7ee382" : "#e2b24a"} stroke="#3b2b15" strokeWidth="1.5" />
          </g>
          {/* Left pan: customer's goods */}
          <g>
            <line x1="88" y1={20 - Math.round(tilt * 0.72)} x2="64" y2={leftY} stroke="#c8a862" strokeWidth="1.5" />
            <line x1="88" y1={20 - Math.round(tilt * 0.72)} x2="112" y2={leftY} stroke="#c8a862" strokeWidth="1.5" />
            <path d={`M58,${leftY} Q88,${leftY + 13} 118,${leftY} Z`} fill="#cf9f48" stroke="#5c421a" strokeWidth="1.5" />
            <ellipse cx="88" cy={leftY - 4} rx="20" ry="8" fill={order.col} />
            <text x="88" y={leftY + 21} textAnchor="middle" fill="#f0e4cc" fontSize="9">{order.good}</text>
          </g>
          {/* Right pan: stamped brass counterweights */}
          <g>
            <line x1="272" y1={20 + Math.round(tilt * 0.72)} x2="248" y2={rightY} stroke="#c8a862" strokeWidth="1.5" />
            <line x1="272" y1={20 + Math.round(tilt * 0.72)} x2="296" y2={rightY} stroke="#c8a862" strokeWidth="1.5" />
            <path d={`M242,${rightY} Q272,${rightY + 13} 302,${rightY} Z`} fill="#cf9f48" stroke="#5c421a" strokeWidth="1.5" />
            {weights > 0 && (
              <g>
                {Array.from({ length: Math.min(6, Math.ceil(weights / 5)) }).map((_, wi) => (
                  <rect key={wi} x={252 + (wi % 3) * 14} y={rightY - 10 - Math.floor(wi / 3) * 10} width="11" height="9" rx="1.5" fill="#706253" stroke="#e5c87e" strokeWidth="1" />
                ))}
              </g>
            )}
            <text x="272" y={rightY + 21} textAnchor="middle" fill={balanced ? "#8cf08e" : "#f0e4cc"} fontSize="9">
              {weights} {order.unit}
            </text>
          </g>
        </svg>
        <div className="fm-hearth-stats">
          <span>Target: <b>{order.target} {order.unit}</b></span>
          <span>Weights: <b>{weights} {order.unit}</b></span>
          <span>Beam: <b>{balanced ? "LEVEL" : diff < 0 ? "LIGHT" : "HEAVY"}</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${clamp(Math.round((weights / order.target) * 100), 0, 100)}%` }} /></div>
      <div className="fm-controls">
        <button onClick={() => addW(1)}>[1] +1 {order.unit}</button>
        <button onClick={() => addW(5)}>[2] +5 {order.unit}</button>
        <button onClick={() => addW(10)}>[3] +10 {order.unit}</button>
        <button onClick={clearW}>[4] Clear</button>
        <button className="fm-primary" data-ready={balanced || undefined} onClick={seal}>[5] Seal Parcel</button>
      </div>
    </div>
  );
}

/** Wholesale market auction & tally board: inspect quality, call rising bids, and strike the gavel before buyers fold. */
export function AuctionMachine({ model, audio, onClose, onOutcome }: Shell) {
  const lots = [
    { name: "Early tulips & roses", floor: 14, cap: 28, col: "#e06478" },
    { name: "Spiced silk bales", floor: 20, cap: 38, col: "#4296a8" },
    { name: "Prime orchard crates", floor: 12, cap: 24, col: "#d99b38" },
    { name: "First-press olive casks", floor: 18, cap: 34, col: "#7ba85a" },
  ];
  const [lotIdx, setLotIdx] = useState(0);
  const lot = lots[lotIdx % lots.length];
  const [bid, setBid] = useState(lot.floor);
  const [inspected, setInspected] = useState(false);
  const [patience, setPatience] = useState(100);
  const [gavelDown, setGavelDown] = useState(false);
  const [sold, setSold] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(
    `Lot #1 (${lot.name}): inspect sample [1] to raise appraisal, call higher [2], and strike the gavel [3] before buyers walk.`
  );

  const ceiling = lot.cap + (inspected ? 6 : 0);
  const sweetSpot = bid >= Math.round(lot.floor + (ceiling - lot.floor) * 0.55);

  const inspectLot = () => {
    if (inspected) { play(audio, "sort", 0); setMsg("Sample already shown to the floor — call a higher bid [2] or strike [3]."); return; }
    play(audio, "stamp", 1);
    setInspected(true);
    setBid((b) => b + 3);
    setMsg(`You hold up a crisp sample of ${lot.name.toLowerCase()} — buyers lean forward! Ceiling climbs to ${lot.cap + 6} coin.`);
  };

  const callBid = () => {
    const step = 3 + ((bid + lotIdx) % 3);
    const nextBid = bid + step;
    const nextPatience = patience - (nextBid > ceiling - 4 ? 42 : 22);
    if (nextBid > ceiling || nextPatience <= 0) {
      play(audio, "craft-fail");
      setBadge({ id: Date.now(), text: "Pushed too high — buyers walked!", fail: true });
      const nextLotIdx = (lotIdx + 1) % lots.length;
      const nextLot = lots[nextLotIdx];
      setLotIdx(nextLotIdx);
      setBid(nextLot.floor);
      setInspected(false);
      setPatience(100);
      setMsg(`Too steep! The bidders shook their heads and moved on. Next up: ${nextLot.name} at ${nextLot.floor} coin.`);
      onOutcome?.(false, `Overbid on ${lot.name.toLowerCase()} — lot passed unsold`);
      return;
    }
    play(audio, "sort", nextBid);
    setBid(nextBid);
    setPatience(nextPatience);
    setMsg(
      nextPatience <= 36
        ? `Bid hits ${nextBid} coin! Paddles wavering — strike the gavel [3] now!`
        : `Two buyers raise their paddles — bidding climbs to ${nextBid} coin.`
    );
  };

  const strike = () => {
    play(audio, "craft-win");
    setGavelDown(true);
    setTimeout(() => setGavelDown(false), 320);
    const nextLotIdx = (lotIdx + 1) % lots.length;
    const nextLot = lots[nextLotIdx];
    const ok = sweetSpot;
    setSold((n) => n + 1);
    setLotIdx(nextLotIdx);
    setBid(nextLot.floor);
    setInspected(false);
    setPatience(100);
    const label = ok ? `Sold ${lot.name.toLowerCase()} for ${bid} coin!` : `Sold ${lot.name.toLowerCase()} early at ${bid} coin.`;
    setBadge({ id: Date.now(), text: label, fail: !ok });
    setMsg(`${label} Next lot: ${nextLot.name} opening at ${nextLot.floor} coin.`);
    onOutcome?.(ok, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1") return inspectLot(), true;
    if (e.key === "2" || e.key === " ") return callBid(), true;
    if (e.key === "3" || e.key === "Enter") return strike(), true;
    return false;
  });

  const fillPct = clamp(Math.round(((bid - lot.floor) / Math.max(1, ceiling - lot.floor)) * 100), 8, 100);
  return (
    <div className={`fm-panel fm-auction is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{sold} lots sold · Bid: {bid} coin</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
          <rect x="0" y="94" width="360" height="18" fill="#473324" />
          {/* Left: chalk tally slate showing lot & live bid */}
          <rect x="26" y="16" width="132" height="72" rx="4" fill="#242c30" stroke="#9d7448" strokeWidth="3" />
          <text x="92" y="34" textAnchor="middle" fill="#e9d8b4" fontSize="9">{lot.name}</text>
          <text x="92" y="60" textAnchor="middle" fill={sweetSpot ? "#8ff08e" : "#f5cf64"} fontSize="22" fontWeight="bold">{bid}</text>
          <text x="92" y="76" textAnchor="middle" fill="#b4bec4" fontSize="8">{inspected ? "Sample verified ★" : "Uninspected lot"}</text>
          {/* Center: wholesale lot crate */}
          <rect x="178" y="48" width="56" height="44" rx="3" fill="#8f633a" stroke="#cfa46f" strokeWidth="2" />
          <ellipse cx="206" cy="46" rx="22" ry="10" fill={lot.col} />
          <line x1="178" y1="68" x2="234" y2="68" stroke="#593c22" strokeWidth="2" />
          {/* Right: auctioneer's oak gavel & buyer mood */}
          <g transform={`translate(292, 62) rotate(${gavelDown ? 26 : -24})`}>
            <rect x="-4" y="-26" width="8" height="32" rx="2" fill="#8b5a34" />
            <rect x="-18" y="-32" width="36" height="14" rx="3" fill="#a86f3e" stroke="#e4bc82" strokeWidth="1.5" />
          </g>
          <rect x="268" y="84" width="52" height="10" rx="2" fill="#5e3e26" stroke="#c89a64" strokeWidth="1.5" />
          <text x="294" y="24" textAnchor="middle" fill={patience <= 36 ? "#f2745c" : "#dfd4be"} fontSize="9">
            Buyers {patience}%
          </text>
        </svg>
        <div className="fm-hearth-stats">
          <span>Bid: <b>{bid} coin</b></span>
          <span>Buyers: <b>{patience}%</b></span>
          <span>Status: <b>{sweetSpot ? "STRONG PRICE" : "OPENING"}</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${fillPct}%` }} /></div>
      <div className="fm-controls">
        <button data-active={inspected || undefined} onClick={inspectLot}>[1] Show Sample</button>
        <button onClick={callBid}>[2] Call Higher Bid</button>
        <button className="fm-primary" data-ready={sweetSpot || undefined} onClick={strike}>[3] Strike Gavel</button>
      </div>
    </div>
  );
}

/** Regional market tea, coffee & spice bar (qahwa cezve, East Asian cha kettle, Indian masala chai, espresso urn). */
export function TeahouseMachine({ model, audio, onClose, onOutcome }: Shell) {
  const qahwa = model.look === "qahwa";
  const cha = model.look === "cha";
  const chai = model.look === "chai";
  const drinkName = qahwa ? "cardamom coffee" : cha ? "steeped green tea" : chai ? "spiced masala chai" : "fresh espresso";
  const garnishLabel = qahwa ? "Add cardamom" : cha ? "Whisk matcha" : chai ? "Add ginger & milk" : "Steam crema";
  const [heat, setHeat] = useState(42);
  const [steep, setSteep] = useState(0);
  const [garnished, setGarnished] = useState(false);
  const [served, setServed] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const [msg, setMsg] = useState(
    `Warm the pot [1] into the golden zone (65–88°), ${garnishLabel.toLowerCase()} [2], cool if boiling [3], and pour ${drinkName} [4].`
  );

  useEffect(() => {
    const id = setInterval(() => {
      setHeat((h) => {
        const next = Math.max(30, h - 3);
        if (next >= 65 && next <= 88) setSteep((s) => Math.min(100, s + 14));
        return next;
      });
    }, 650);
    return () => clearInterval(id);
  }, []);

  const inZone = heat >= 65 && heat <= 88;
  const ready = steep >= 100 && garnished && heat <= 92;

  const stoke = () => {
    const next = Math.min(100, heat + 18);
    play(audio, "splash", next);
    setHeat(next);
    if (next > 94) {
      play(audio, "craft-fail");
      setSteep((s) => Math.max(0, s - 35));
      setBadge({ id: Date.now(), text: "Boiled over — bitter brew!", fail: true });
      setMsg("Too hot! The pot boiled over — lift off the coals [3] before it scorches.");
      onOutcome?.(false, `Boiled over the ${drinkName} pot at the market bar`);
      return;
    }
    if (next >= 65 && next <= 88) setSteep((s) => Math.min(100, s + 22));
    setMsg(next >= 65 && next <= 88 ? `Right in the aromatic sweet spot (${next}°) — steeping richly!` : `Warming the vessel (${next}°).`);
  };

  const garnish = () => {
    play(audio, "chime", 2);
    setGarnished(true);
    setSteep((s) => Math.min(100, s + 18));
    setMsg(`${garnishLabel} folded in cleanly — rich fragrance rising over the counter!`);
  };

  const cool = () => {
    play(audio, "creak", 0);
    setHeat((h) => Math.max(38, h - 16));
    setMsg("Lifted the pot clear of the flame to steady the steep.");
  };

  const pour = () => {
    if (!ready) {
      play(audio, "sort", 0);
      setMsg(!garnished ? `Don't forget to ${garnishLabel.toLowerCase()} [2] before pouring.` : "Hold the pot in the golden heat zone until steeped to 100%.");
      return;
    }
    play(audio, "craft-win");
    setServed((n) => n + 1);
    setSteep(0);
    setGarnished(false);
    setHeat(55);
    const label = `Served steaming ${drinkName} to the market crowd!`;
    setBadge({ id: Date.now(), text: label });
    setMsg(`Cup #${served + 1} served — ${label}`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1" || e.key === " ") return stoke(), true;
    if (e.key === "2") return garnish(), true;
    if (e.key === "3") return cool(), true;
    if (e.key === "4" || e.key === "Enter") return pour(), true;
    return false;
  });

  const potColor = qahwa || chai ? "#d4a142" : cha ? "#5d6e62" : "#b8673e";
  const brewColor = cha ? "#78a654" : chai ? "#c98e4f" : "#4a2a19";
  return (
    <div className={`fm-panel fm-teahouse is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{served} cups poured · Steep {steep}%</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
          <rect x="0" y="84" width="360" height="28" fill="#4c3626" />
          {/* Left: glowing coal brazier & brass pot / iron kettle */}
          <ellipse cx="96" cy="82" rx="34" ry="7" fill={heat > 88 ? "#f06244" : inZone ? "#eb9b38" : "#804328"} />
          <path d="M72,46 L120,46 L114,78 L78,78 Z" fill={potColor} stroke="#f0d592" strokeWidth="1.5" />
          <line x1="120" y1="52" x2="152" y2="38" stroke="#c89a44" strokeWidth="4" strokeLinecap="round" />
          {inZone && (
            <g opacity="0.85">
              <path d="M86,38 Q82,26 88,16" fill="none" stroke="#f5eee0" strokeWidth="2" className="fm-wave" />
              <path d="M102,38 Q106,24 100,14" fill="none" stroke="#f5eee0" strokeWidth="2" className="fm-wave" />
            </g>
          )}
          {/* Center: heat gauge with golden steep zone */}
          <rect x="174" y="16" width="16" height="62" rx="4" fill="#1e1714" stroke="#7d6954" strokeWidth="1.5" />
          <rect x="176" y="25" width="12" height="16" fill="#529e58" opacity="0.35" />
          <rect x="176" y={76 - Math.round((heat / 100) * 58)} width="12" height={Math.round((heat / 100) * 58)} rx="2" fill={heat > 88 ? "#e85844" : inZone ? "#f0ba42" : "#5e92ba"} />
          <text x="182" y="12" textAnchor="middle" fill="#dfd4be" fontSize="8">{heat}°</text>
          {/* Right: glazed market serving cup filling as steep climbs */}
          <path d="M242,48 L294,48 L286,80 L250,80 Z" fill="#e5d9c3" stroke="#7d6955" strokeWidth="2" />
          <path d="M294,54 Q306,54 306,64 Q306,74 290,74" fill="none" stroke="#e5d9c3" strokeWidth="3" />
          {steep > 0 && (
            <ellipse cx="268" cy={75 - Math.round((steep / 100) * 22)} rx="20" ry="5" fill={brewColor} />
          )}
          {garnished && <circle cx="268" cy="44" r="4" fill="#f5d56b" className="fm-glow-pulse" />}
        </svg>
        <div className="fm-hearth-stats">
          <span>Heat: <b>{heat}° {inZone ? "(Sweet spot)" : heat > 88 ? "(Too hot!)" : ""}</b></span>
          <span>Garnish: <b>{garnished ? "Added ★" : "Pending"}</b></span>
          <span>Steep: <b>{steep}%</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${steep}%` }} /></div>
      <div className="fm-controls">
        <button onClick={stoke}>[1] Warm Pot</button>
        <button data-active={garnished || undefined} onClick={garnish}>[2] {garnishLabel}</button>
        <button onClick={cool}>[3] Lift Off Heat</button>
        <button className="fm-primary" data-ready={ready || undefined} onClick={pour}>[4] Pour & Serve</button>
      </div>
    </div>
  );
}

/** Interactive State Archive & Seal Desk (from ancient papyrus/clay signets to modern digital registries). */
export function GovArchiveMachine({ model, world, audio, onClose, onOutcome }: Shell) {
  const digital = model.look === "digital";
  const imperial = model.look === "imperial";
  const papyrus = model.look === "papyrus" || model.look === "roman";
  const dockets = [
    { title: "Granary & Supply Charter", code: "IV-18", detail: "Regional grain reserve & river transport quota" },
    { title: "Municipal Bridge & Canal Levy", code: "IX-42", detail: "Public works appropriation and stone contract" },
    { title: "Census & Land Cadastre Roll", code: "II-07", detail: "District household count and boundary survey" },
    { title: "Customs & Harbor Charter", code: "VI-31", detail: "Merchant port tariff and fair-weight warrant" },
  ] as const;

  const [idx, setIdx] = useState(0);
  const [checked, setChecked] = useState(false);
  const [indexed, setIndexed] = useState(false);
  const [sealed, setSealed] = useState(false);
  const [certified, setCertified] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const docket = dockets[idx % dockets.length];
  const [msg, setMsg] = useState(`Docket ${docket.code} (${docket.title}) awaits verification — inspect [1], index [2], and stamp the official seal [3].`);

  const inspect = () => {
    play(audio, "sort", 0);
    setChecked(true);
    setMsg(`Verified figures and signatories on ${docket.title}: "${docket.detail}".`);
  };
  const indexDocket = () => {
    if (!checked) {
      play(audio, "sort", 0);
      setMsg("Inspect the docket [1] first so no forged figures enter the state register.");
      return;
    }
    play(audio, "chime", 1);
    setIndexed(true);
    setMsg(digital ? `Logged docket ${docket.code} into the central registry database.` : `Entered docket ${docket.code} cleanly into the bound state ledger.`);
  };
  const stampSeal = () => {
    if (!indexed) {
      play(audio, "craft-fail");
      setBadge({ id: Date.now(), text: "Unindexed docket!", fail: true });
      setMsg("Never stamp the state seal before verifying [1] and indexing [2] the docket!");
      onOutcome?.(false, `Stamped an unindexed state docket (${docket.code}) in the archive`);
      return;
    }
    play(audio, "stamp", 2);
    setSealed(true);
    setMsg(imperial ? "Crisp vermilion cinnabar seal pressed squarely across the scroll!" : digital ? "Cryptographic civic certificate signed and timestamped." : "Warm wax and heavy brass state seal pressed cleanly onto the parchment!");
  };
  const certify = () => {
    if (!sealed) {
      play(audio, "sort", 0);
      setMsg("Press the official state seal [3] before filing and certifying the decree.");
      return;
    }
    play(audio, "craft-win");
    const nextIdx = (idx + 1) % dockets.length;
    const label = `Certified ${docket.title} (${docket.code}) in the state archive`;
    setCertified((n) => n + 1);
    setIdx(nextIdx);
    setChecked(false);
    setIndexed(false);
    setSealed(false);
    setBadge({ id: Date.now(), text: `Docket ${docket.code} Certified ★` });
    setMsg(`Filed ${docket.title}! Next up: ${dockets[nextIdx].title} (${dockets[nextIdx].code}).`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1") return inspect(), true;
    if (e.key === "2") return indexDocket(), true;
    if (e.key === "3" || e.key === " ") return stampSeal(), true;
    if (e.key === "4" || e.key === "Enter") return certify(), true;
    return false;
  });

  const progress = (checked ? 33 : 0) + (indexed ? 33 : 0) + (sealed ? 34 : 0);
  const sheetFill = digital ? "#182430" : papyrus ? "#dec796" : "#ece2c8";
  const sealFill = imperial ? "#c93828" : digital ? "#38b594" : "#9c2a2a";
  return (
    <div className={`fm-panel fm-govarchive is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{certified} dockets certified · {world.year}</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
          <rect x="0" y="88" width="360" height="24" fill="#3b2d22" />
          {/* Official document / tablet / screen */}
          <rect x="44" y="16" width="164" height="72" rx="4" fill={sheetFill} stroke="#7d6952" strokeWidth="2" />
          <line x1="60" y1="30" x2="188" y2="30" stroke={digital ? "#66d1b6" : "#5a4632"} strokeWidth="2.5" />
          <line x1="60" y1="42" x2="176" y2="42" stroke={digital ? "#4a9e8b" : "#786248"} strokeWidth="1.5" />
          <line x1="60" y1="52" x2="168" y2="52" stroke={digital ? "#4a9e8b" : "#786248"} strokeWidth="1.5" />
          <line x1="60" y1="62" x2="144" y2="62" stroke={digital ? "#4a9e8b" : "#786248"} strokeWidth="1.5" />
          {checked && <circle cx="192" cy="30" r="5" fill="#54a85c" />}
          {indexed && <rect x="60" y="70" width="52" height="10" rx="2" fill="#4f82b8" />}
          {sealed && (
            <g>
              <circle cx="176" cy="70" r="11" fill={sealFill} stroke="#f0d588" strokeWidth="1.8" className="fm-glow-pulse" />
              <circle cx="176" cy="70" r="6" fill="none" stroke="#f0d588" strokeWidth="1" />
            </g>
          )}
          {/* Right: brass state seal press / signet */}
          <rect x="242" y="64" width="76" height="24" rx="3" fill="#5e4c3a" stroke="#9e8768" strokeWidth="1.5" />
          <rect x="268" y={sealed ? 48 : 30} width="24" height="26" rx="3" fill="#c99b44" stroke="#f0d88b" strokeWidth="1.5" />
          <circle cx="280" cy={sealed ? 42 : 24} r="9" fill="#8f3228" stroke="#f0d88b" strokeWidth="1.5" />
          <text x="280" y="102" textAnchor="middle" fill="#dfd4be" fontSize="8">DOCKET {docket.code}</text>
        </svg>
        <div className="fm-hearth-stats">
          <span>Inspect: <b>{checked ? "Verified ★" : "Pending"}</b></span>
          <span>Register: <b>{indexed ? "Indexed ★" : "Pending"}</b></span>
          <span>State Seal: <b>{sealed ? "Stamped ★" : "Pending"}</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${progress}%` }} /></div>
      <div className="fm-controls">
        <button data-active={checked || undefined} onClick={inspect}>[1] Inspect Docket</button>
        <button data-active={indexed || undefined} onClick={indexDocket}>[2] Log in Register</button>
        <button data-active={sealed || undefined} onClick={stampSeal}>[3] Stamp State Seal</button>
        <button className="fm-primary" data-ready={sealed || undefined} onClick={certify}>[4] File & Certify</button>
      </div>
    </div>
  );
}

/** Interactive Assembly / Council / Parliamentary Rostrum (weigh bills, hold quorum, pass civic decrees). */
export function GovAssemblyMachine({ model, world, audio, onClose, onOutcome }: Shell) {
  const bills = [
    { name: "Public Water & Canal Repair", need: 62 },
    { name: "Grain Reserve & Price Relief", need: 66 },
    { name: "Harbor & Highway Works Bill", need: 64 },
    { name: "Municipal Archive & School Grant", need: 60 },
  ] as const;
  const [billIdx, setBillIdx] = useState(0);
  const [support, setSupport] = useState(34);
  const [order, setOrder] = useState(72);
  const [presented, setPresented] = useState(false);
  const [passed, setPassed] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const bill = bills[billIdx % bills.length];
  const [msg, setMsg] = useState(`Floor motion: "${bill.name}" (quorum needs ${bill.need}%). Present the bill [1], answer objections [2], keep order [3], then call the vote [4].`);

  const present = () => {
    play(audio, "chime", 0);
    setPresented(true);
    setSupport((s) => Math.min(96, s + 20));
    setOrder((o) => Math.max(30, o - 12));
    setMsg(`You laid out "${bill.name}" clearly before the chamber — murmurings rise along the benches.`);
  };
  const answer = () => {
    if (!presented) {
      play(audio, "sort", 0);
      setMsg("Present the motion [1] before taking objections from the floor.");
      return;
    }
    play(audio, "chime", 2);
    setSupport((s) => Math.min(98, s + 16));
    setOrder((o) => Math.max(25, o - 10));
    setMsg("Clean rebuttal on costs and oversight — undecided benches nod in agreement.");
  };
  const gavelOrder = () => {
    play(audio, "hammer", 1);
    setOrder((o) => Math.min(100, o + 24));
    setMsg("Three crisp strikes of the gavel — the chamber settles back to quiet attention.");
  };
  const callVote = () => {
    if (!presented) {
      play(audio, "sort", 0);
      setMsg("Open debate by presenting the motion [1] before calling a division.");
      return;
    }
    if (order < 48 || support < bill.need) {
      play(audio, "craft-fail");
      setBadge({ id: Date.now(), text: order < 48 ? "Chamber in uproar!" : "Motion defeated!", fail: true });
      setMsg(order < 48 ? "Too much shouting on the floor — restore order [3] before calling a vote!" : `Short of quorum (${support}% vs ${bill.need}%) — answer objections [2] first!`);
      onOutcome?.(false, `Called an unsuccessful division on ${bill.name}`);
      return;
    }
    play(audio, "craft-win");
    const nextIdx = (billIdx + 1) % bills.length;
    const label = `Carried "${bill.name}" with ${support}% support in the assembly`;
    setPassed((n) => n + 1);
    setBillIdx(nextIdx);
    setSupport(34);
    setOrder(74);
    setPresented(false);
    setBadge({ id: Date.now(), text: `Motion Carried (${support}%) ★` });
    setMsg(`Ayes have it! Next item on the docket: "${bills[nextIdx].name}".`);
    onOutcome?.(true, label);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1") return present(), true;
    if (e.key === "2") return answer(), true;
    if (e.key === "3" || e.key === " ") return gavelOrder(), true;
    if (e.key === "4" || e.key === "Enter") return callVote(), true;
    return false;
  });

  const ready = presented && support >= bill.need && order >= 48;
  const seats = 14;
  const ayes = Math.round((support / 100) * seats);
  return (
    <div className={`fm-panel fm-govassembly is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{passed} decrees carried · {world.year}</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
          <rect x="0" y="88" width="360" height="24" fill="#3a2d24" />
          {/* Hemicycle chamber seats turning green as support climbs */}
          {Array.from({ length: seats }, (_, i) => {
            const ang = Math.PI + (i / (seats - 1)) * Math.PI;
            const cx = 180 + Math.cos(ang) * 96;
            const cy = 78 + Math.sin(ang) * 52;
            const lit = i < ayes;
            return <circle key={i} cx={cx} cy={cy} r="7" fill={lit ? "#58a862" : "#6c5d52"} stroke="#dfd2ba" strokeWidth="1.2" />;
          })}
          {/* Speaker's rostrum */}
          <rect x="150" y="64" width="60" height="26" rx="3" fill="#7a5637" stroke="#d8b97a" strokeWidth="1.6" />
          <text x="180" y="80" textAnchor="middle" fill="#f2e6cf" fontSize="9" fontWeight="bold">{support}% AYE</text>
          <text x="180" y="102" textAnchor="middle" fill="#dfd4be" fontSize="8">{bill.name}</text>
        </svg>
        <div className="fm-hearth-stats">
          <span>Support: <b>{support}% (Need {bill.need}%)</b></span>
          <span>Order: <b>{order}% {order < 48 ? "(Unruly!)" : "(Calm)"}</b></span>
          <span>Status: <b>{ready ? "Quorum Ready ★" : "In Debate"}</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${Math.min(100, Math.round((support / bill.need) * 100))}%` }} /></div>
      <div className="fm-controls">
        <button data-active={presented || undefined} onClick={present}>[1] Present Motion</button>
        <button onClick={answer}>[2] Answer Objection</button>
        <button onClick={gavelOrder}>[3] Strike Gavel (Order)</button>
        <button className="fm-primary" data-ready={ready || undefined} onClick={callVote}>[4] Call Vote & Enact</button>
      </div>
    </div>
  );
}

/** Interactive Scriptorium & Manuscript Study Desk (collate text, ink/illuminate, proof glosses, register volume). */
export function ScriptoriumMachine({ model, world, audio, onClose, onOutcome }: Shell) {
  const works = world.year >= 1950
    ? [
        { title: "Journal of Observational Astrophysics", tag: "ASTRONOMY" },
        { title: "Regional Botanical & Herbarium Survey", tag: "BOTANY" },
        { title: "Monograph on Molecular Chemistry", tag: "SCIENCE" },
        { title: "Archival History & Diplomatic Corpus", tag: "HISTORY" },
      ]
    : world.year >= 1650 && (world.culture === "european" || world.culture === "anglo-american")
      ? [
          { title: "Treatise on Opticks & Planetary Ephemeris", tag: "ASTRONOMY" },
          { title: "Physic Garden Herbal & Materia Medica", tag: "BOTANY" },
          { title: "Philosophical Transactions & Natural History", tag: "SCIENCE" },
          { title: "Elements of Fluxions & Geometry", tag: "MATHEMATICS" },
        ]
      : world.culture === "middle-eastern" || world.culture === "islamic"
        ? [
            { title: "Zij Star Tables & Planetary Longitudes", tag: "ASTRONOMY" },
            { title: "Canon of Medicine & Herbal Simples", tag: "BOTANY" },
            { title: "Book of Roads & Kingdoms", tag: "GEOGRAPHY" },
            { title: "Compendious Book on Algebra", tag: "MATHEMATICS" },
          ]
        : world.culture === "south-asian" || world.culture === "southeast-asian"
          ? [
              { title: "Lotus Sutra & Prajnaparamita Gloss", tag: "SUTRA" },
              { title: "Ayurvedic Herbal & Materia Medica", tag: "BOTANY" },
              { title: "Siddhanta Lunar Calendar & Ephemeris", tag: "ASTRONOMY" },
              { title: "Nyaya Treatise on Logic & Debate", tag: "PHILOSOPHY" },
            ]
          : world.culture === "east-asian"
            ? [
                { title: "Imperial Star Calendar & Ephemeris", tag: "ASTRONOMY" },
                { title: "Compendium of Materia Medica (Bencao)", tag: "BOTANY" },
                { title: "Sutra Commentary & Woodblock Proof", tag: "SUTRA" },
                { title: "Annals of the Grand Historian (Shiji)", tag: "HISTORY" },
              ]
            : world.culture === "mesoamerican"
              ? [
                  { title: "Tonalpohualli Sacred Calendar Codex", tag: "ASTRONOMY" },
                  { title: "Badianus Herbal & Medicinal Roots", tag: "BOTANY" },
                  { title: "Tribute & Lineage Annals", tag: "HISTORY" },
                  { title: "Songs of the Tlamatinime Sages", tag: "POETRY" },
                ]
              : [
                  { title: "On the Motions of the Spheres & Computus", tag: "ASTRONOMY" },
                  { title: "Dioscorides Herbal & Materia Medica", tag: "BOTANY" },
                  { title: "Illuminated Psalter & Abbey Chronicle", tag: "CODEX" },
                  { title: "Elements of Plane Geometry", tag: "MATHEMATICS" },
                ];
  const [idx, setIdx] = useState(0);
  const [collated, setCollated] = useState(false);
  const [inked, setInked] = useState(false);
  const [proofed, setProofed] = useState(false);
  const [volumes, setVolumes] = useState(0);
  const [badge, setBadge] = useState<{ id: number; text: string; fail?: boolean } | null>(null);
  const work = works[idx % works.length];
  const [msg, setMsg] = useState(`Folio on desk: "${work.title}". Collate source [1], ink & illuminate [2], verify glosses [3], then bind & catalogue [4].`);

  const digital = model.look === "digital";
  const papyrus = model.look === "papyrus";
  const imperial = model.look === "imperial";

  const collate = () => {
    play(audio, "sort", 0);
    setCollated(true);
    setMsg(`Source text collated for "${work.title}". Next: ink the clean folio & rubric [2].`);
  };
  const ink = () => {
    if (!collated) {
      play(audio, "craft-fail");
      setBadge({ id: Date.now(), text: "Collate source first!", fail: true });
      setMsg("Collate the exemplar [1] before putting ink to clean parchment.");
      onOutcome?.(false, `Ink smudged before collating "${work.title}"`);
      return;
    }
    play(audio, "chime", 0);
    setInked(true);
    setMsg("Clean hand laid down with rubric and margin ornament. Next: check glosses & colophon [3].");
  };
  const proof = () => {
    if (!inked) {
      play(audio, "sort", 0);
      setBadge({ id: Date.now(), text: "Ink folio first!", fail: true });
      setMsg("Finish copying and illuminating the leaf [2] before proofing.");
      return;
    }
    play(audio, "stamp", 2);
    setProofed(true);
    setMsg("Marginal glosses verified and library colophon stamped! Ready to bind & catalogue [4].");
  };
  const register = () => {
    if (!proofed) {
      play(audio, "craft-fail");
      setBadge({ id: Date.now(), text: "Complete all 3 steps!", fail: true });
      setMsg("Finish collating [1], inking [2], and proofing [3] before cataloguing.");
      onOutcome?.(false, `Unproofed folio filed at the scriptorium`);
      return;
    }
    play(audio, "craft-win");
    setVolumes((v) => v + 1);
    setBadge({ id: Date.now(), text: `${work.tag} CATALOGUED ★` });
    onOutcome?.(true, `Copied & catalogued "${work.title}"`);
    const next = works[(idx + 1) % works.length];
    setIdx((i) => i + 1);
    setCollated(false);
    setInked(false);
    setProofed(false);
    setMsg(`Volume shelved & Reader's Pass stamped! Next folio: "${next.title}".`);
  };

  useKeys((e) => {
    if (e.key === "Escape") return onClose(), true;
    if (e.key === "1") return collate(), true;
    if (e.key === "2") return ink(), true;
    if (e.key === "3") return proof(), true;
    if (e.key === "4" || e.key === "Enter") return register(), true;
    return false;
  });

  const progress = (collated ? 33 : 0) + (inked ? 33 : 0) + (proofed ? 34 : 0);
  const leafBg = digital ? "#14212c" : papyrus ? "#d9c28c" : "#f2e8cf";
  const accent = imperial ? "#c83b2b" : digital ? "#55c7a8" : "#9c2d2d";
  const inkLine = digital ? "#72d4b8" : "#4a3726";

  return (
    <div className={`fm-panel fm-scriptorium is-${model.look}`}>
      <Celebrate badge={badge} />
      <div className="fm-header">
        <span>{model.name}</span>
        <b>{volumes} volumes catalogued · {world.year}</b>
      </div>
      <p className="fm-status">{msg}</p>
      <div className="fm-scene fm-hearth">
        <svg className="fm-svg" viewBox="0 0 360 112" aria-hidden="true">
          <rect x="0" y="88" width="360" height="24" fill="#3a2b20" />
          {/* Open two-page codex / scroll / terminal */}
          <rect x="34" y="14" width="128" height="74" rx="3" fill={leafBg} stroke="#7c6348" strokeWidth="2" />
          <rect x="164" y="14" width="128" height="74" rx="3" fill={leafBg} stroke="#7c6348" strokeWidth="2" />
          {/* Illuminated initial capital */}
          <rect x="44" y="24" width="22" height="22" rx="2" fill={inked ? accent : "#a69578"} stroke="#e7c66d" strokeWidth="1.5" />
          <text x="55" y="40" textAnchor="middle" fill="#fff5d4" fontSize="13" fontWeight="bold">{work.title[0]}</text>
          {/* Left-page source lines */}
          {[28, 38, 48, 58, 68].map((y, i) => (
            <line key={y} x1={i < 2 ? 72 : 44} y1={y} x2={150 - (i % 2) * 14} y2={y} stroke={collated ? inkLine : "#9a8a70"} strokeWidth="2" />
          ))}
          {/* Right-page copied & illuminated diagram */}
          <circle cx="228" cy="48" r="20" fill="none" stroke={inked ? "#c9973b" : "#9a8a70"} strokeWidth="2" />
          <ellipse cx="228" cy="48" rx="20" ry="8" fill="none" stroke={inked ? accent : "#9a8a70"} strokeWidth="1.4" />
          {proofed && (
            <g>
              <circle cx="272" cy="72" r="9" fill={accent} stroke="#f1d588" strokeWidth="1.6" className="fm-glow-pulse" />
              <text x="272" y="75" textAnchor="middle" fill="#fff5d4" fontSize="8">★</text>
            </g>
          )}
          {/* Right-side inkpot & quill */}
          <rect x="312" y="64" width="20" height="22" rx="3" fill="#2a2d36" stroke="#c99b44" strokeWidth="1.4" />
          <line x1="322" y1="64" x2="342" y2="22" stroke="#f0e4c8" strokeWidth="2.5" />
          <text x="163" y="10" textAnchor="middle" fill="#dfd4be" fontSize="8">{work.tag} · {work.title}</text>
        </svg>
        <div className="fm-hearth-stats">
          <span>Collate: <b>{collated ? "Verified ★" : "Pending"}</b></span>
          <span>Ink & Gild: <b>{inked ? "Finished ★" : "Pending"}</b></span>
          <span>Colophon: <b>{proofed ? "Proofed ★" : "Pending"}</b></span>
        </div>
      </div>
      <div className="fm-meter"><i style={{ width: `${progress}%` }} /></div>
      <div className="fm-controls">
        <button data-active={collated || undefined} onClick={collate}>[1] Collate Text</button>
        <button data-active={inked || undefined} onClick={ink}>[2] Ink & Illuminate</button>
        <button data-active={proofed || undefined} onClick={proof}>[3] Verify Glosses</button>
        <button className="fm-primary" data-ready={proofed || undefined} onClick={register}>[4] Bind & Catalogue</button>
      </div>
    </div>
  );
}
