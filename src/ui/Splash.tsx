import { interfaceSound } from "../audio/director";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  X,
  ChevronDown,
  Shuffle,
  Link2,
} from "lucide-react";
import { ArrivalPortrait } from "./ArrivalPortrait";
import { appearanceForAge } from "../core/character";
import type { WorldSetting } from "../content/geography/types";
import type { Engine } from "../core/engine";
import { placeLabel, regionAt } from "../content/geography/region-label";
import { formatHistoricalYear } from "../core/calendar";
import { readQuick, readStartMode, writeQuick } from "./start-mode";
import { bannerFor, defaultBanner, smokeFor } from "./splash-banner";
import { BannerSmoke } from "./BannerSmoke";
import { SplashStars } from "./SplashStars";
import { Arrival } from "./Arrival";
import { ArrivalDescent } from "./ArrivalDescent";
import { arrivalVariant } from "./arrival-data";
import { releaseTerrainWorker } from "../runtime/terrain-worker-owner";
import { smallMemoryDevice } from "../runtime/device";
import type { CharacterPrepared, StartingCharacter } from "../runtime/preparation";
import "./splash.css";
type Start = { seed: string; setting: WorldSetting; linked?: boolean; custom?: boolean };
type Match = ReturnType<typeof import("../content/geography/resolve").resolveSetting>;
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
const WorldSetup = lazy(() =>
  import("./WorldSetup").then((m) => ({ default: m.WorldSetup })),
);
const StartPreview = lazy(() => import("./StartPreview").then((m) => ({ default: m.StartPreview })));
const ArrivalScreen = arrivalVariant() === "strip" ? Arrival : ArrivalDescent;

export function Splash({
  onStart,
  onPrepared,
  onCancel,
  onClose,
  ready,
}: {
  onStart: (engine: Engine) => void | Promise<void>;
  onPrepared?: (engine: Engine) => void;
  onCancel?: () => void;
  onClose?: () => void;
  ready?: boolean;
}) {
  const [selected, setSelected] = useState<Start>();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [draft, setDraft] = useState("");
  const [access, setAccess] = useState<{ enabled: boolean; requiresCode: boolean }>();
  const [offline, setOffline] = useState(false);
  const [token, setToken] = useState("");
  const [woven, setWoven] = useState<WorldSetting>();
  const [match, setMatch] = useState<Match>();
  const text = prompt.trim();
  const local = offline || access?.enabled === false;
  const examples = [
    ["Photographer", local ? "Street photographer in 1920s New York" : "Street photographer in 1920s NYC"],
    ["Dolphin trainer", local ? "Military dolphin trainer in San Diego, 1970" : "Military dolphin trainer"],
    ["Shaman", "Neolithic shaman with a bad leg"],
    ["Caesar", local ? "Ides of March" : "Julius Caesar on the last day of his life"],
    ["Cosmonaut", "Cosmonaut in trouble"],
    ["Pompeii", "Last day of Pompeii"],
    ["Tomb robber", "Tomb robber"],
    ["Socrates", "Death of Socrates"],
    ["Castaway", "Alexander Selkirk"],
    ["Great Fire", "Great Fire of London"],
    ["Coffee seller", "Coffee seller in Istanbul, 1550"],
    ["Midwife", "Midwife in Edo, 1780"],
    ["Rickshaw puller", "Rickshaw puller in Calcutta, 1930"],
    ["Navigator", "Navigator in Polynesia, 1200"],
    ["Jack Torrance", "Jack Torrance"],
    ["Eiffel Tower", "Paris exposition"],
    ["World's Fair", "Chicago world's fair"],
    ["Versailles", "Versailles"],
    ["Apollo 8", "Apollo 8"],
    ["Kon-Tiki", "Kon-Tiki"],
    ["Ea-nasir", "Ea-nasir"],
    ["Casablanca", "Watching Casablanca"],
    ["Kabuki", "Kabuki"],
    ["Icelandic fisherman", "Fisherman in Iceland, 1890"],
    ["Sardinian shepherd", "Shepherd in Sardinia, 1650"],
    ["Dyer in Kano", "Dyer in Kano, 1820"],
    ["Dhow sailor", "Dhow sailor in Zanzibar, 1870"],
    ["Rubber tapper", "Rubber tapper in Manaus, 1905"],
    ["Teacher in Tashkent", "Schoolteacher in Tashkent, 1935"],
    ["Tram conductor", "Tram conductor in Lisbon, 1925"],
    ["Miller in Transylvania", "Miller in Transylvania, 1700"],
    ["Blacksmith in Benin", "Blacksmith in Benin, 1600"],
    ["Tibetan novice", "Novice in a Tibetan monastery, 1680"],
    ["Zen kitchen monk", "Kitchen monk in a Zen monastery in Kyoto, 1250"],
    ["Infirmary nun", "Infirmarian nun in an abbey in England, 1340"],
    ["Comet watcher", "Astronomer in Florence, 5 October 1858"],
    ["Guest star", "Astronomer in Kaifeng, 10 July 1054"],
    ["Samarkand astronomer", "Astronomer in Samarkand, 1430"],
    ["Timbuktu librarian", "Librarian in Timbuktu, 1550"],
    ["Baghdad physician", "Physician in a hospital in Baghdad, 980"],
    ["Night nurse", "Night nurse in Glasgow, 1925"],
    ["Plague year", "Baker with the plague in Marseille, 1720"],
    ["Sewer hunter", "Tosher in the sewers of London, 1851"],
    ["Junk cook", "Cook on a junk from Guangzhou, 1760"],
    ["Emigrant ship", "Emigrant on a ship from Liverpool, 1850"],
    ["Stoker", "Stoker on a steamship, 1905"],
    ["Silver miner", "Silver miner in Potosí, 1600"],
    ["Catacomb digger", "Gravedigger in the catacombs of Rome, 380"],
    ["Debtor", "Debtor in the Marshalsea, 1750"],
    ["Palace cook", "Palace cook in Mysore, 1790"],
    ["Carpet seller", "Carpet seller in the bazaar of Isfahan, 1620"],
    ["Blind musician", "Blind musician in Kyoto, 1400"],
    ["Switchboard", "Telephone operator in Buenos Aires, 1928"],
    ["Robot mechanic", "Robot mechanic in Shenzhen, 2042"],
  ];
  // A fresh order each visit; the shuffle button deals the next row from it.
  const [order] = useState(() => examples.map((_, i) => i).sort(() => Math.random() - 0.5));
  const [example, setExample] = useState(0);
  const exampleAt = (offset: number) => examples[order[(example + offset) % order.length]];
  // Eight are laid out and the row clips to one line; `fit` is how many of them landed on it.
  const exampleRow = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(8);
  useLayoutEffect(() => {
    const row = exampleRow.current;
    if (!row) return;
    const measure = () => setFit([...row.children].filter((c) => (c as HTMLElement).offsetTop === (row.firstElementChild as HTMLElement).offsetTop).length);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(row);
    return () => watch.disconnect();
  }, [example, local]);
  const matched = match && "setting" in match ? match.setting : undefined;
  const needsCode = !local && access?.requiresCode && !woven;
  const canCreate = local ? !!matched : access?.enabled && (!needsCode || !!token);
  const [quick, setQuick] = useState(readQuick);
  const [busy, setBusy] = useState("");
  const [arrival, setArrival] = useState<{ start: Start; setting: WorldSetting; character?: StartingCharacter; engine?: Engine }>();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!arrival?.engine || ready !== false) return;
    const timer = window.setTimeout(() => setSlow(true), 20_000);
    return () => window.clearTimeout(timer);
  }, [arrival?.engine, ready]);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [warmReady, setWarmReady] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [panel, setPanel] = useState<"world" | "about" | "sources" | null>(
    null,
  );
  const [seed, setSeed] = useState(() => (!onClose && new URLSearchParams(location.search).get("seed")) || `world-${crypto.randomUUID()}`);
  const controller = useRef<AbortController | null>(null);
  const dialog = useRef<HTMLElement>(null);
  const bannerImg = useRef<HTMLImageElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const rollCount = useRef(0);
  const rollTimer = useRef<number>(undefined);
  useEffect(() => {
    const abort = new AbortController();
    let gone = false;
    // Safari before 17.4 has no AbortSignal.any, so one signal serves both.
    const timeout = window.setTimeout(() => abort.abort(), 5000);
    void fetch("/api/world-weaver", { signal: abort.signal })
      .then((r) => r.ok ? r.json() : null)
      .then((r) => setAccess({ enabled: !!r?.enabled, requiresCode: !!r?.requiresCode }))
      .catch(() => { if (!gone) setAccess({ enabled: false, requiresCode: false }); });
    return () => {
      gone = true;
      window.clearTimeout(timeout);
      abort.abort();
    };
  }, []);
  useEffect(() => () => {
    controller.current?.abort();
    window.clearTimeout(rollTimer.current);
  }, []);
  useEffect(() => {
    if (!panel || arrival) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPanel(null);
      if (e.key === "Tab") {
        const controls = dialog.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input:not(:disabled), select:not(:disabled), summary, a[href]",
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
  }, [panel, !!arrival]);
  const randomizeCall = useRef(0);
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
    setWarmReady(false);
    if (!ready) return;
    ready.abort.abort();
    void ready.engine.then((engine) => releaseTerrainWorker(engine.world)).catch(() => {});
  };
  const previewCall = useRef(0);
  const prewarm = (next: { seed: string; setting: WorldSetting }) => {
    if (controller.current) return;
    cancelWarm();
    setPerson(undefined);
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
  const applyStart = (next: Start) => {
    setSelected(next);
    prewarm(next);
    setError("");
    if (rollCount.current++ > 0) {
      setRolling(true);
      window.clearTimeout(rollTimer.current);
      rollTimer.current = window.setTimeout(() => setRolling(false), 220);
    }
  };
  const randomize = async () => {
    const call = ++randomizeCall.current;
    const loaded = starter ?? await loadStarter();
    if (call === randomizeCall.current) applyStart(loaded.randomStart(readStartMode()));
  };
  const edit = (value: string, keepDraft = false) => {
    randomizeCall.current++;
    if (value.trim()) cancelWarm();
    else if (!selected) void randomize();
    else if (!person && !warm.current) prewarm(selected);
    setPrompt(value);
    setDraft(keepDraft ? prompt : "");
    setMatch(undefined);
    if (!keepDraft) setWoven(undefined);
    setError("");
  };
  const copyStartLink = async () => {
    const { scenarioUrl } = await import("../content/geography/url");
    const start = arrival?.start ?? (text ? !local && woven ? { setting: woven, seed } : undefined : selected);
    if (!text && !start) return;
    const params = new URLSearchParams({ start: text });
    if (quick) params.set("pace", "quick");
    const rel = start ? scenarioUrl(start.setting, { exact: true, seed: start.seed, pace: quick ? "quick" : "full" }) : `/?${params}`;
    try {
      await navigator.clipboard.writeText(new URL(rel, location.origin).href);
      setCopyStatus("Link copied");
    } catch {
      setCopyStatus("Copy failed");
    }
    window.setTimeout(() => setCopyStatus(""), 1800);
  };
  // Open on a URL-linked start when present, otherwise a random start.
  useEffect(() => {
    if (!onClose && (location.pathname !== "/" || location.search || location.hash.startsWith("#life="))) {
      const call = ++randomizeCall.current;
      void import("../content/geography/url").then(({ parseScenarioUrl }) => {
        if (call !== randomizeCall.current) return;
        const parsed = parseScenarioUrl(location.pathname, location.search, seed, location.hash);
        if (!parsed && location.hash.startsWith("#life=")) {
          setError("That life link is incomplete or invalid. Try copying it again or choose another start.");
          return;
        }
        if (parsed?.pace) {
          const isQuick = parsed.pace === "quick";
          setQuick(isQuick);
          writeQuick(isQuick);
        }
        if (parsed?.setting) {
          const start = { seed: parsed.seed, setting: parsed.setting, linked: true };
          applyStart(start);
          if (parsed.autoStart) void launch(start);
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
    if (!text) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void import("../content/geography/resolve").then(({ resolveSetting }) => {
        if (!cancelled) setMatch(resolveSetting(text, seed));
      });
    }, 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [prompt, seed]);
  useEffect(() => {
    if (!aboutOpen) return;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    aboutRef.current?.scrollIntoView({ behavior, block: "end" });
  }, [aboutOpen]);
  useEffect(() => {
    if (panel || arrival || busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && onClose) onClose();
      if (text) return;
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
  }, [panel, arrival, busy, text, onClose]);
  const first = person?.name.split(" ")[0];
  const previewSetting = text ? (!local && woven || matched) : selected?.setting;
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
  const launch = async (start?: Start, previous?: string) => {
    if (controller.current) return;
    randomizeCall.current++;
    setError("");
    setCopyStatus("");
    const abort = new AbortController();
    controller.current = abort;
    setBusy("Preparing your world…");
    if (!smallMemoryDevice()) void import("../runtime/bootstrap");
    try {
      const worldSeed = previous ? `world-${crypto.randomUUID()}` : start?.seed ?? seed;
      let setting = start?.setting ?? (local ? matched : previous ? undefined : woven);
      if (!setting) {
        if (!text || local || !access?.enabled) return;
        setBusy("World Weaver is creating your opening scene…");
        const failed = "World Weaver couldn’t create this start. Try again or choose Create offline.";
        const ask = () => fetch("/api/world-weaver", {
          method: "POST",
          signal: abort.signal,
          headers: { "Content-Type": "application/json", "X-World-Weaver-Code": token },
          body: JSON.stringify({ prompt: text, previous }),
        }).catch(() => null);
        let response = await ask();
        // A class pressing Create together can outrun the server for a moment.
        for (const wait of [3000, 6000, 12000]) {
          if (response?.status !== 429) break;
          setBusy("World Weaver is busy. Trying again…");
          await new Promise((done) => setTimeout(done, wait));
          abort.signal.throwIfAborted();
          response = await ask();
        }
        const result = await response?.json().catch(() => null);
        if (!response?.ok) throw Error(result?.error || failed);
        const { settingSchema } = await import("../content/geography/types");
        abort.signal.throwIfAborted();
        const parsed = settingSchema.safeParse(result?.setting);
        if (!parsed.success) throw Error(failed);
        setting = parsed.data;
        setSeed(worldSeed);
        setWoven(setting);
        setBusy("Preparing your world…");
      }
      const { prepareConnectedStart } = await import("../runtime/preparation");
      abort.signal.throwIfAborted();
      const source = { start: start ?? { setting, seed: worldSeed, custom: !local } };
      setArrival({ ...source, setting });
      const showCharacter: CharacterPrepared = (setting, character) => {
        if (!abort.signal.aborted) setArrival({ ...source, setting, character });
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
      setArrival({ ...source, setting: engine.state.manifest.setting!, engine });
      onPrepared?.(engine);
    } catch (err) {
      if (!abort.signal.aborted) {
        setPanel(null);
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
  const cancelArrival = () => {
    controller.current?.abort();
    if (arrival?.engine) releaseTerrainWorker(arrival.engine.world);
    onCancel?.();
    controller.current = null;
    setArrival(undefined);
    setBusy("");
  };
  const copyLabel = copyStatus || (text && (!woven || local) ? "Copy description link" : "Copy link to this start");
  const copy = (
    <button type="button" className="splash-link-btn" disabled={!!busy || (!selected && !text)}
      aria-label={copyLabel} title={copyLabel} onClick={() => void copyStartLink()}>
      {copyStatus === "Link copied" ? <Check size={18} /> : <Link2 size={18} />}
    </button>
  );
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
      {arrival && <ArrivalScreen
        {...arrival}
        ready={ready}
        onEnter={() => { if (arrival.engine) void onStart(arrival.engine); }}
        onCancel={cancelArrival}
        options={<div className="arrival-options">
          {slow && arrival.engine && !ready && <button type="button" onClick={() => {
            cancelArrival();
            void launch(arrival.start);
          }}>Still loading? Retry this start</button>}
          {arrival.start.custom && <button type="button" title="Ask World Weaver for a different opening" onClick={() => {
            cancelArrival();
            void launch(undefined, arrival.start.setting.brief?.hook || arrival.start.setting.characterName);
          }}><Shuffle size={15} /> Another version</button>}
          <button type="button" onClick={() => void copyStartLink()}><Link2 size={15} /> {copyStatus || "Copy link"}</button>
        </div>}
      />}
      <div className="splash-frame">
        <SplashStars />
        <div className="splash-content" inert={panel || arrival ? true : undefined}>
          {onClose && <button className="splash-return" disabled={!!busy} aria-label="Return to game" onClick={onClose}><X /></button>}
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
          </header>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (text ? canCreate : selected) void launch(text ? undefined : selected);
          }}>
            <div className="splash-heading">
              <label htmlFor="opening-prompt">Describe a life</label>
              <span>{draft ? "Resume draft" : local ? "Offline" : access ? "World Weaver · AI" : ""}</span>
            </div>
            <div className="splash-input">
              <textarea
                ref={inputRef}
                id="opening-prompt"
                rows={2}
                value={prompt}
                maxLength={2000}
                disabled={!!busy}
                onFocus={() => { if (draft) { setPrompt(draft); setDraft(""); } }}
                onChange={(e) => edit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && text) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={draft || `Try “${exampleAt(0)[1]}”`}
              />
              {prompt && <button type="button" aria-label="Clear prompt" disabled={!!busy}
                onClick={() => { edit(""); inputRef.current?.focus(); }}><X size={18} /></button>}
            </div>
            <div className="splash-examples" aria-label="Example descriptions">
              <div className="splash-example-list" ref={exampleRow}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((offset) => {
                  const [label, value] = exampleAt(offset);
                  return <button type="button" key={value} title={value} disabled={!!busy} tabIndex={offset > fit ? -1 : undefined}
                    aria-hidden={offset > fit || undefined} aria-pressed={prompt === value} onClick={() => edit(value)}>{label}</button>;
                })}
              </div>
              <button type="button" aria-label="More examples" title="More examples" disabled={!!busy}
                onClick={() => setExample((example + fit) % order.length)}><Shuffle size={16} /></button>
            </div>
            {text ? (
              <>
                {local ? (
                  <div className="splash-match" role="status">
                    {access?.enabled === false && <p>World Weaver is unavailable. This start uses offline matches.</p>}
                    {match && ("error" in match ? <p role="alert">{match.error}</p> : <>
                      <Suspense fallback={<p>Matching your description…</p>}><StartPreview setting={match.setting} /></Suspense>
                      {match.needsInterpretation && <p>Some details couldn’t be matched. Begin with this version or edit your description.</p>}
                    </>)}
                  </div>
                ) : (
                  <p className="splash-note">{access ? "World Weaver uses AI to turn your description into an opening scene." : "Checking World Weaver…"}</p>
                )}
                {needsCode && <label className="splash-code">World Weaver access code
                  <input type="password" autoComplete="off" required disabled={!!busy} value={token} onChange={(e) => setToken(e.target.value)} />
                </label>}
                {error && <p className="splash-error" role="alert">{error}</p>}
                <div className="splash-actions">
                  <button type="button" disabled={!!busy} onClick={() => edit("", true)}>← Back to {first ?? "random"}</button>
                  {copy}
                  <button className="splash-begin" disabled={!!busy || !canCreate}>
                    {local ? "Begin" : woven ? "Return to my start →" : "Create my start →"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="splash-divider">{selected?.linked ? "Shared start" : "Or play now"}</div>
                <div className="splash-actions">
                  <div className="splash-person">
                    {person && <ArrivalPortrait appearance={appearanceForAge(person.appearance, person.age)} age={person.age} />}
                  </div>
                  <div className={rolling ? "splash-identity is-rolling" : "splash-identity"} aria-live="polite">
                    {selected && <>
                      <span>{person && `${person.name}, ${person.age} · `}{selected.setting.role}</span>
                      <small>{placeLabel(selected.setting)} · <span>{formatHistoricalYear(selected.setting.year)}</span></small>
                    </>}
                  </div>
                  {copy}
                  <button type="button" className="splash-random" disabled={!!busy} onClick={() => void randomize()}>Someone else</button>
                  <button className={warmReady ? "splash-begin is-ready" : "splash-begin"} disabled={!!busy || !selected}>
                    {selected?.linked ? "Begin" : first ? `Play as ${first} →` : "Play now →"}
                  </button>
                </div>
                {error && <p className="splash-error" role="alert">{error}</p>}
              </>
            )}
            {busy && <div className="splash-status" role="status">{busy}
              <button type="button" onClick={() => {
                controller.current?.abort();
                controller.current = null;
                setBusy("");
              }}>Cancel</button>
            </div>}
            <div className="splash-options">
              <select aria-label="Day length" disabled={!!busy} value={quick ? "quick" : "full"}
                onChange={(e) => { const on = e.target.value === "quick"; setQuick(on); writeQuick(on); }}>
                <option value="quick">Quick day · 20 min</option>
                <option value="full">Full day · 45 min</option>
              </select>
              {access?.enabled && <label><input type="checkbox" disabled={!!busy} checked={offline}
                onChange={(e) => { setOffline(e.target.checked); setError(""); }} />Create offline</label>}
              <button type="button" data-atlas="1" disabled={!!busy} onClick={() => setPanel("world")}>
                More starts <ChevronDown size={15} />
              </button>
            </div>
          </form>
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
            </nav>
            <div
              ref={aboutRef}
              id="splash-about"
              className="splash-about"
              hidden={!aboutOpen}
            >
              <p>An experiment in teachably imperfect historical simulations</p>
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
          inert={arrival || busy ? true : undefined}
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
                ? "More starts"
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
                  initialSeed={text && previewSetting ? seed : selected?.seed ?? seed}
                  initialSetting={previewSetting ?? selected?.setting}
                  onStart={(start) => void launch(start)}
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
                  Play as the suggested person, ask for someone else, or describe a life.
                  World Weaver uses AI to create your opening scene when you choose Create my start.
                </p>
                <p>
                  Choose Create offline to match a place, time and role on this device.
                  More starts lets you use the atlas, enter details or start from your family.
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
