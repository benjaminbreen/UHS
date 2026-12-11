import { interfaceSound } from "../audio/director";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  X,
  ChevronDown,
  Link2,
  Wheat,
  Landmark,
  Leaf,
  MoveUpRight,
} from "lucide-react";
import { openings } from "../content/geography/openings";
import { ArrivalPortrait } from "./ArrivalPortrait";
import { appearanceForAge } from "../core/character";
import type { WorldSetting } from "../content/geography/types";
import type { Engine } from "../core/engine";
import { placeLabel, regionAt } from "../content/geography/region-label";
import { formatHistoricalYear } from "../core/calendar";
import type { randomStart } from "../content/geography/random-start";
import { readQuick, readStartMode, startModes, writeQuick, writeStartMode } from "./start-mode";
import { bannerFor, defaultBanner, smokeFor } from "./splash-banner";
import { BannerSmoke } from "./BannerSmoke";
import { SplashStars } from "./SplashStars";
import { Arrival } from "./Arrival";
import { ArrivalDescent } from "./ArrivalDescent";
import { arrivalVariant } from "./arrival-data";
import { releaseTerrainWorker } from "../runtime/terrain-worker-owner";
import { smallMemoryDevice } from "../runtime/device";
import type { CharacterPrepared, StartingCharacter } from "../runtime/preparation";
import { setVitalsEnabled, vitalsEnabled } from "../runtime/vitals";
import "./splash.css";
const HINTS = [
  "A potter in Jenne-jeno, 800 CE",
  "Rice farmer near Hangzhou, 1150",
  "A nurse in Manchester, 1918",
  "Inca herder above Cusco, 1490",
  "Fisher on Tonga, 1200",
  "Merchant in Samarkand, 1400",
  "A weaver in Oaxaca, 1650",
  "Hunter in the Dordogne, 15000 BCE",
  "Clerk in Lagos, 1925",
  "A scribe in Ur, 2100 BCE",
];
type Starter = typeof import("../content/geography/random-start");
let starter: Starter | null = null;
let starterLoad: Promise<Starter> | null = null;
function loadStarter() {
  starterLoad ??= import("../content/geography/random-start").then((m) => {
    starter = m;
    return m;
  });
  return starterLoad;
}
const icons = {
  arrow: MoveUpRight,
  column: Landmark,
  wheat: Wheat,
  leaf: Leaf,
};
const WorldSetup = lazy(() =>
  import("./WorldSetup").then((m) => ({ default: m.WorldSetup })),
);
const ArrivalScreen = arrivalVariant() === "strip" ? Arrival : ArrivalDescent;

export function Splash({
  onStart,
  onPrepared,
  onCancel,
  ready,
}: {
  onStart: (engine: Engine) => void | Promise<void>;
  onPrepared?: (engine: Engine) => void;
  onCancel?: () => void;
  ready?: boolean;
}) {
  const [selected, setSelected] = useState<{
    seed: string;
    setting: WorldSetting;
  }>();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [devMode, setDevMode] = useState(vitalsEnabled);
  const [prompt, setPrompt] = useState(() => new URLSearchParams(location.search).get("start") ?? "");
  const [hint] = useState(() => HINTS[Math.floor(Math.random() * HINTS.length)]);
  const [quick, setQuick] = useState(readQuick);
  const [busy, setBusy] = useState("");
  const [arrival, setArrival] = useState<{ setting: WorldSetting; character?: StartingCharacter; engine?: Engine; cancel?: () => void }>();
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [warmReady, setWarmReady] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [typedSetting, setTypedSetting] = useState<WorldSetting>();
  const [panel, setPanel] = useState<"world" | "about" | "sources" | null>(
    null,
  );
  const [seed] = useState(() => new URLSearchParams(location.search).get("seed") ?? `world-${crypto.randomUUID()}`);
  const controller = useRef<AbortController | null>(null);
  const dialog = useRef<HTMLElement>(null);
  const bannerImg = useRef<HTMLImageElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const rollCount = useRef(0);
  const rollTimer = useRef<number>(undefined);
  useEffect(() => () => {
    controller.current?.abort();
    window.clearTimeout(rollTimer.current);
  }, []);
  useEffect(() => {
    if (!panel) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPanel(null);
      if (e.key === "Tab") {
        const controls = dialog.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]",
        );
        if (!controls?.length) return;
        const first = controls[0],
          last = controls[controls.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === dialog.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [panel]);
  const randomizeCall = useRef(0);
  const [startMode, setStartMode] = useState(readStartMode);
  /** The start being generated ahead of the click, if it is still the one on
   * screen. Generating a settlement takes about six seconds, which is time
   * the reader is already spending on this page. */
  type WarmStart = {
    seed: string;
    setting: WorldSetting;
    engine: Promise<Engine>;
    abort: AbortController;
    preview?: { setting: WorldSetting; character: StartingCharacter };
    onCharacter?: CharacterPrepared;
  };
  const warm = useRef<WarmStart>(undefined);
  const [person, setPerson] = useState<StartingCharacter>();
  const cancelWarm = () => {
    const ready = warm.current;
    warm.current = undefined;
    setPerson(undefined);
    setWarmReady(false);
    if (!ready) return;
    ready.abort.abort();
    void ready.engine.then((engine) => releaseTerrainWorker(engine.world)).catch(() => {});
  };
  const previewCall = useRef(0);
  const prewarm = (next: { seed: string; setting: WorldSetting }) => {
    if (controller.current) return;
    cancelWarm();
    // On a phone, preparing a random start speculatively on the splash loads a
    // full world and worker that get thrown away the moment the user picks a
    // setting — build only the character preview until Begin.
    if (smallMemoryDevice()) {
      const call = ++previewCall.current;
      void Promise.all([
        import("../content/geography/character"),
        import("../content/geography/defaults"),
        import("../content/characters/generate"),
      ]).then(([{ populateCharacter }, { integratedSetting }, { generateCharacter }]) => {
        if (call !== previewCall.current || controller.current) return;
        const resolved = populateCharacter(integratedSetting(next.setting), next.seed);
        const age = resolved.character!.age!;
        setPerson({
          ...generateCharacter(resolved, resolved.character!.appearanceSeed ?? next.seed, "player", age, resolved.role, resolved.characterName),
          age,
        });
      });
      return;
    }
    const abort = new AbortController();
    const prepared: WarmStart = { ...next, abort, engine: import("../runtime/preparation").then((m) =>
      m.prepareConnectedStart(next.setting, next.seed, abort.signal, (setting, character) => {
        prepared.preview = { setting, character };
        if (warm.current === prepared) setPerson(character);
        prepared.onCharacter?.(setting, character);
      }),
    ) };
    // A rejection here is never awaited unless the reader clicks Begin.
    prepared.engine.then(
      () => { if (warm.current === prepared) setWarmReady(true); },
      () => {},
    );
    warm.current = prepared;
  };
  useEffect(() => cancelWarm, []);
  const applyStart = (next: ReturnType<typeof randomStart>) => {
    setSelected(next);
    setTypedSetting(undefined);
    prewarm(next);
    setPrompt(
      `${next.setting.role} in ${placeLabel(next.setting)}, ${formatHistoricalYear(next.setting.year)}`,
    );
    setError("");
    if (rollCount.current++ > 0) {
      setRolling(true);
      window.clearTimeout(rollTimer.current);
      rollTimer.current = window.setTimeout(() => setRolling(false), 220);
    }
  };
  const clearPrompt = () => {
    randomizeCall.current++;
    cancelWarm();
    setSelected(undefined);
    setTypedSetting(undefined);
    setPrompt("");
    setError("");
    inputRef.current?.focus();
  };
  const randomize = async (mode = startMode) => {
    // Draw synchronously once loaded so a click lands before the next read;
    // while loading, only the latest call may land.
    if (starter) return applyStart(starter.randomStart(mode));
    const call = ++randomizeCall.current;
    const loaded = await loadStarter();
    if (call !== randomizeCall.current) return;
    applyStart(loaded.randomStart(mode));
  };
  const copyStartLink = async () => {
    const { scenarioUrl } = await import("../content/geography/url");
    let rel: string | undefined;
    if (selected) {
      rel = scenarioUrl(selected.setting, { pace: quick ? "quick" : undefined });
    } else if (prompt.trim()) {
      const { resolveSetting } = await import("../content/geography/resolve");
      const resolved = resolveSetting(prompt.trim(), seed);
      if ("setting" in resolved && !resolved.needsInterpretation) {
        rel = scenarioUrl(resolved.setting, { pace: quick ? "quick" : undefined });
      } else {
        const params = new URLSearchParams({ start: prompt.trim() });
        if (quick) params.set("pace", "quick");
        rel = `/?${params.toString()}`;
      }
    }
    if (!rel) return;
    await navigator.clipboard?.writeText(new URL(rel, location.origin).href).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  // Open on a URL-linked start when present, otherwise a random start.
  useEffect(() => {
    if (location.pathname !== "/" || location.search) {
      const call = ++randomizeCall.current;
      void import("../content/geography/url").then(({ parseScenarioUrl }) => {
        if (call !== randomizeCall.current) return;
        const parsed = parseScenarioUrl(location.pathname, location.search, seed);
        if (parsed?.pace) {
          const isQuick = parsed.pace === "quick";
          setQuick(isQuick);
          writeQuick(isQuick);
        }
        if (parsed?.setting) {
          const start = { seed: parsed.seed, setting: parsed.setting };
          applyStart(start);
          if (parsed.autoStart) void launch(undefined, start);
          return;
        }
        if (parsed?.prompt) {
          setPrompt(parsed.prompt);
          return;
        }
        void randomize();
      });
      return;
    }
    void randomize();
  }, []);
  useEffect(() => {
    if (selected) {
      setTypedSetting(undefined);
      return;
    }
    const text = prompt.trim();
    if (text.length < 3) {
      setTypedSetting(undefined);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void import("../content/geography/resolve").then(({ resolveSetting }) => {
        if (cancelled) return;
        const resolved = resolveSetting(text, seed);
        setTypedSetting("setting" in resolved ? resolved.setting : undefined);
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [prompt, selected, seed]);
  useEffect(() => {
    if (!aboutOpen) return;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    aboutRef.current?.scrollIntoView({ behavior, block: "end" });
  }, [aboutOpen]);
  useEffect(() => {
    if (!moreOpen) return;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    const t = window.setTimeout(() => {
      moreRef.current?.scrollIntoView({ behavior, block: "nearest" });
    }, 180);
    return () => window.clearTimeout(t);
  }, [moreOpen]);
  useEffect(() => {
    if (panel || arrival || busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== "r" && e.key !== "R") return;
      const active = document.activeElement as HTMLElement | null;
      const isTextInput =
        active?.tagName === "INPUT" &&
        !["radio", "checkbox", "button", "submit"].includes(
          (active as HTMLInputElement).type,
        );
      if (
        active &&
        (isTextInput ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT" ||
          active.isContentEditable)
      )
        return;
      e.preventDefault();
      interfaceSound("card");
      void randomize();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, arrival, busy, startMode]);
  const previewSetting = selected?.setting ?? typedSetting;
  const region = previewSetting
    ? regionAt(previewSetting.lon, previewSetting.lat)
    : undefined;
  const culture = region?.culture;
  const banner = bannerFor(culture, previewSetting?.year, region?.id);
  const [prevBanner, setPrevBanner] = useState<string>();
  const [bannerReady, setBannerReady] = useState(true);
  const shownBanner = useRef(banner);
  useEffect(() => {
    if (banner === shownBanner.current) return;
    setPrevBanner(shownBanner.current);
    shownBanner.current = banner;
    setBannerReady(false);
  }, [banner]);
  useEffect(() => {
    if (!prevBanner) return;
    if (bannerImg.current?.complete && bannerImg.current.naturalWidth > 0) {
      setBannerReady(true);
    }
  }, [banner, prevBanner]);
  useEffect(() => {
    if (!prevBanner || !bannerReady) return;
    const t = window.setTimeout(() => setPrevBanner(undefined), 380);
    return () => window.clearTimeout(t);
  }, [prevBanner, bannerReady]);
  const launch = async (
    request?: string,
    selection: typeof selected | null = selected,
  ) => {
    if (controller.current) return;
    randomizeCall.current++;
    setError("");
    const abort = new AbortController();
    controller.current = abort;
    setBusy("Preparing your world…");
    if (!smallMemoryDevice()) void import("../runtime/bootstrap");
    try {
      const { prepareConnectedStart } = await import("../runtime/preparation");
      let worldSeed = seed;
      let setting;
      if (selection) {
        setting = selection.setting;
        worldSeed = selection.seed;
      } else if (request) {
        const { resolveSetting } = await import("../content/geography/resolve");
        const resolved = resolveSetting(request, worldSeed);
        if (!("setting" in resolved) || resolved.needsInterpretation) {
          setPanel("world");
          setError("Review the setting details before beginning.");
          return;
        }
        setting = resolved.setting;
      } else {
        const { randomStart } = await import(
          "../content/geography/random-start"
        );
        const start = randomStart(startMode);
        setting = start.setting;
        worldSeed = start.seed;
      }
      setArrival({ setting, cancel: () => abort.abort() });
      const showCharacter: CharacterPrepared = (setting, character) => {
        if (!abort.signal.aborted) setArrival({ setting, character, cancel: () => abort.abort() });
      };
      const ready = warm.current;
      const reuse = ready?.seed === worldSeed && ready.setting === setting;
      if (reuse) {
        ready.onCharacter = showCharacter;
        if (ready.preview) showCharacter(ready.preview.setting, ready.preview.character);
      }
      if (!reuse) cancelWarm();
      // Handed over: unmounting the splash must not abort the world it started.
      warm.current = undefined;
      if (reuse) abort.signal.addEventListener("abort", () => {
        ready.abort.abort();
        void ready.engine.then((engine) => releaseTerrainWorker(engine.world)).catch(() => {});
      }, { once: true });
      const engine =
        reuse
          ? await ready.engine.catch(() =>
              prepareConnectedStart(setting, worldSeed, abort.signal, showCharacter),
            )
          : await prepareConnectedStart(setting, worldSeed, abort.signal, showCharacter);
      abort.signal.throwIfAborted();
      setArrival((current) => ({ ...current, setting: engine.state.manifest.setting!, engine }));
      onPrepared?.(engine);
    } catch (err) {
      if (!abort.signal.aborted) {
        setArrival(undefined);
        setError(
          err instanceof Error
            ? err.message
            : "Could not create the world. Please try again.",
        );
      }
    } finally {
      if (!abort.signal.aborted) {
        setBusy("");
        controller.current = null;
      }
    }
  };
  return (
    <main className={arrival ? "splash is-departing" : "splash"}
      onClickCapture={(e) => {
        const btn = (e.target as Element).closest("button");
        if (!btn || btn.disabled) return;
        if (btn.classList.contains("splash-begin")) interfaceSound("commit");
        else if (btn.classList.contains("splash-random")) interfaceSound("card");
        else if (btn.dataset.atlas) interfaceSound("map");
        else interfaceSound("tap");
      }}
      onChangeCapture={(e) => { if ((e.target as Element).matches("select, input[type=range], input[type=number]")) interfaceSound("tock"); }}>
      {arrival && <ArrivalScreen setting={arrival.setting} character={arrival.character} engine={arrival.engine} ready={ready} onEnter={() => { if (arrival.engine) void onStart(arrival.engine); }} onCancel={() => { arrival.cancel?.(); controller.current?.abort(); if (arrival.engine) releaseTerrainWorker(arrival.engine.world); onCancel?.(); controller.current = null; setArrival(undefined); setBusy(""); }} />}
      <div className="splash-frame">
        <SplashStars />
        <div className="splash-content" inert={panel ? true : undefined}>
          <header className="splash-header">
            <div className="splash-logotype">
              <img
                src="/brand/uhs-stacked.png"
                alt="Universal History Simulator"
                width="722"
                height="218"
              />
            </div>
            <div className="splash-rule" aria-hidden="true">
              <span />
              <i />
              <span />
            </div>
            <p>An experiment in teachably imperfect historical simulations</p>
          </header>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!prompt.trim()) {
                setPanel("world");
                return;
              }
              void launch(prompt.trim());
            }}
          >
            <label className="splash-eyebrow" htmlFor="opening-prompt">
              Your start
            </label>
            <div className="splash-input">
              {selected || person ? (
                <div className="splash-person" title={person?.name}>
                  {person && <ArrivalPortrait appearance={appearanceForAge(person.appearance, person.age)} age={person.age} />}
                </div>
              ) : (
                <svg
                  className="splash-cursor"
                  viewBox="0 0 12 12"
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                >
                  <path
                    fill="#e9c785"
                    d="M1 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H6v1h1v1h1v1H7v-1H6v-1H5v-1H4v1H3v1H2v1H1z"
                  />
                </svg>
              )}
              <div className={rolling ? "splash-input-text is-rolling" : "splash-input-text"}>
                <input
                  ref={inputRef}
                  id="opening-prompt"
                  value={prompt}
                  disabled={!!busy}
                  maxLength={2000}
                  data-length={
                    prompt.length > 68
                      ? "longest"
                      : prompt.length > 50
                        ? "long"
                        : "short"
                  }
                  onChange={(e) => {
                    randomizeCall.current++;
                    cancelWarm();
                    setSelected(undefined);
                    setPrompt(e.target.value);
                  }}
                  placeholder={hint}
                />
                {(selected || person) && (
                  <span className="splash-person-line" aria-live="polite">
                    {person ? `${person.name}, ${person.age}` : "Meeting someone…"}
                  </span>
                )}
              </div>
              {prompt && (
                <button
                  type="button"
                  className="splash-clear-btn"
                  aria-label="Clear prompt"
                  title="Clear and type your own start"
                  disabled={!!busy}
                  onClick={clearPrompt}
                >
                  <X aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="splash-link-btn"
                aria-label={copied ? "Link copied" : "Copy link to this start"}
                title={copied ? "Link copied" : "Copy link to this start"}
                disabled={!!busy || (!selected && !prompt.trim())}
                onClick={() => void copyStartLink()}
              >
                {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
                <span
                  className={copied ? "splash-copied-toast is-visible" : "splash-copied-toast"}
                  aria-hidden="true"
                >
                  Copied
                </span>
              </button>
              <button
                type="button"
                data-atlas="1"
                aria-label="Choose starting details"
                title="Atlas & World Weaver"
                disabled={!!busy}
                onClick={() => setPanel("world")}
              >
                <ChevronDown aria-hidden="true" />
              </button>
            </div>
            <div className="splash-actions">
              <button
                type="button"
                className="splash-random"
                disabled={!!busy}
                onClick={() => void randomize()}
              >
                Someone else
              </button>
              <button
                className={warmReady ? "splash-begin is-ready" : "splash-begin"}
                disabled={!!busy}
              >
                Begin
              </button>
            </div>
            <fieldset className="splash-random-mode">
              <legend>Random start method</legend>
              {startModes.map((m) => (
                <label key={m.value}>
                  <input
                    type="radio"
                    name="start-mode"
                    value={m.value}
                    checked={startMode === m.value}
                    disabled={!!busy}
                    onChange={() => {
                      setStartMode(m.value);
                      writeStartMode(m.value);
                      // Reroll only when browsing random starts; never wipe a typed custom prompt.
                      if (selected) void randomize(m.value);
                    }}
                  />
                  {m.label}
                  <span className="splash-tip" role="tooltip">
                    {m.hint}
                  </span>
                </label>
              ))}
            </fieldset>
            <fieldset className="splash-random-mode">
              <legend>Pace</legend>
              {([[true, "Quick day · 20 min", "About 20 minutes. Go takes you to each place fast, and the day keeps to one occasion."], [false, "Full day · 45 min", "40 to 50 minutes, walking."]] as const).map(([on, label, hint]) => (
                <label key={label}>
                  <input type="radio" name="pace" checked={quick === on} disabled={!!busy} onChange={() => { setQuick(on); writeQuick(on); }} />
                  {label}
                  <span className="splash-tip" role="tooltip">{hint}</span>
                </label>
              ))}
            </fieldset>
          </form>
          <button
            type="button"
            className="splash-more"
            aria-expanded={moreOpen}
            aria-controls="splash-more"
            onClick={() => setMoreOpen((open) => !open)}
          >
            More starts
            <ChevronDown
              className={moreOpen ? "about-chevron is-open" : "about-chevron"}
              size={14}
            />
          </button>
          <div
            ref={moreRef}
            id="splash-more"
            className="splash-more-panel"
            hidden={!moreOpen}
          >
            <div className="splash-more-inner">
              <section
                className="splash-openings"
                aria-label="Opening scenarios"
              >
                <h2 className="splash-eyebrow">Or begin with</h2>
                <div className="opening-grid">
                  {openings.map((opening) => {
                    const Icon = icons[opening.icon];
                    return (
                      <button
                        key={opening.id}
                        disabled={!!busy}
                        onClick={() => {
                          setPrompt(opening.prompt);
                          setSelected(undefined);
                          void launch(opening.prompt, null);
                        }}
                      >
                        <Icon aria-hidden="true" />
                        <span>
                          {opening.title}
                          <small>{opening.detail}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
              <fieldset className="splash-random-mode">
                <legend>Developer</legend>
                <label>
                  <input
                    type="checkbox"
                    checked={devMode}
                    onChange={(e) => { setDevMode(e.target.checked); setVitalsEnabled(e.target.checked); }}
                  />
                  Dev mode
                  <span className="splash-tip" role="tooltip">Shows memory counters and the last crash report at the bottom of the screen.</span>
                </label>
              </fieldset>
            </div>
          </div>
          <div className="splash-status" role="status">
            {busy}
            {busy && (
              <button
                onClick={() => {
                  controller.current?.abort();
                  controller.current = null;
                  setBusy("");
                }}
              >
                Cancel
              </button>
            )}
          </div>
          {error && (
            <p className="splash-error" role="alert">
              {error}
            </p>
          )}
          <div className="splash-banner" aria-hidden="true">
            <div className="splash-banner-art">
              {prevBanner && (
                <img
                  className="splash-banner-prev"
                  src={prevBanner}
                  alt=""
                  onError={(e) => {
                    if (e.currentTarget.src.endsWith(defaultBanner)) return;
                    e.currentTarget.src = defaultBanner;
                  }}
                />
              )}
              <img
                key={banner}
                ref={bannerImg}
                className={
                  prevBanner
                    ? bannerReady
                      ? "is-entering"
                      : "is-pending"
                    : undefined
                }
                src={banner}
                alt=""
                onLoad={() => setBannerReady(true)}
                onError={(e) => {
                  if (e.currentTarget.src.endsWith(defaultBanner)) {
                    setBannerReady(true);
                    return;
                  }
                  e.currentTarget.src = defaultBanner;
                }}
              />
              <BannerSmoke
                key={`smoke-${banner}`}
                img={bannerImg}
                emitters={smokeFor[banner] ?? []}
              />
            </div>
          </div>
          <footer className="splash-footer">
            <nav aria-label="About the simulator">
              <button
                aria-expanded={aboutOpen}
                aria-controls="splash-about"
                onClick={() => setAboutOpen((open) => !open)}
              >
                About{" "}
                <ChevronDown
                  className={
                    aboutOpen ? "about-chevron is-open" : "about-chevron"
                  }
                  size={13}
                />
              </button>
              <span>·</span>
              <button disabled={!!busy} onClick={() => setPanel("about")}>
                How it works
              </button>
              <span>·</span>
              <button disabled={!!busy} onClick={() => setPanel("sources")}>
                Sources
              </button>
              <span>·</span>
              <button
                data-atlas="1"
                disabled={!!busy}
                onClick={() => setPanel("world")}
              >
                Atlas & World Weaver
              </button>
            </nav>
            <div
              ref={aboutRef}
              id="splash-about"
              className="splash-about"
              hidden={!aboutOpen}
            >
              <p>Designed by Benjamin Breen.</p>
              <a
                href="https://github.com/benjaminbreen/UHS"
                target="_blank"
                rel="noreferrer"
              >
                Explore the project on GitHub <ArrowRight size={14} />
              </a>
            </div>
          </footer>
        </div>
      </div>
      {panel && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPanel(null);
          }}
        >
          <section
            ref={dialog}
            tabIndex={-1}
            className={`modal ${panel === "world" ? "modal-world" : "splash-info"}`}
            role="dialog"
            aria-modal="true"
            aria-label={
              panel === "world"
                ? "Create a world"
                : panel === "about"
                  ? "How it works"
                  : "Sources and method"
            }
            data-modal="true"
          >
            <button
              className="close-modal icon-button"
              aria-label="Close dialog"
              onClick={() => setPanel(null)}
            >
              <X size={20} />
            </button>
            {panel === "world" ? (
              <Suspense fallback={<p>Opening the atlas…</p>}>
                <WorldSetup
                  initialSeed={selected?.seed ?? seed}
                  initialSetting={selected?.setting}
                  initialPrompt={selected ? "" : prompt}
                  initialMode="local"
                  onPreparing={(setting, cancel) => {
                    randomizeCall.current++;
                    cancelWarm();
                    setArrival({ setting, cancel });
                  }}
                  onCharacter={(setting, character) => setArrival((current) => current ? { ...current, setting, character } : current)}
                  onStart={(engine) => {
                    setArrival((current) => ({ ...current, setting: engine.state.manifest.setting!, engine }));
                    onPrepared?.(engine);
                  }}
                />
              </Suspense>
            ) : panel === "about" ? (
              <>
                <h2>One life in a generated world</h2>
                <div className="splash-rule" aria-hidden="true">
                  <span />
                  <i />
                  <span />
                </div>
                <p>
                  Take the person on the opening page, ask for someone else,
                  or type a role, a place and a year. Walk through the landscape, meet people, and interact
                  with the world.
                </p>
                <p>
                  Starts are built from local procedural rules. World Weaver,
                  under Atlas & World Weaver, can interpret a free description
                  through an optional AI service.
                </p>
                <p>
                  Reloading returns here. You can export a world to a file from
                  the game’s Settings.
                </p>
              </>
            ) : (
              <>
                <h2>Sources and method</h2>
                <div className="splash-rule" aria-hidden="true">
                  <span />
                  <i />
                  <span />
                </div>
                <p>
                  Geography anchors the landscape. Dated regional content and
                  procedural rules shape settlements, livelihoods, and everyday
                  objects.
                </p>
                <p>
                  Generated people and street plans are plausible inventions,
                  not recovered historical records. Regional detail varies; a
                  recognized place does not imply a fully reconstructed city.
                </p>
                <p>
                  Once in a world, open the notebook to examine its sources and
                  historical claims.
                </p>
                <p>
                  Coasts, rivers and map names come from Natural Earth (public
                  domain) and{" "}
                  <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
                    GeoNames
                  </a>{" "}
                  physical features (CC BY 4.0). Names are modern; places are
                  not yet called what they were called in the past.
                </p>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
