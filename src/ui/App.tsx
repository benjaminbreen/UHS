import { setArtEra } from "../render/garment-icons";
import { GAIT_NAMES, mountLabel } from "../core/riding";
import { CYCLE_SPECS } from "../core/cycles";
import { carSpec } from "../core/cars";
import { amountIn } from "../content/economy/money";
import { TimeModal } from "./time/TimeModal";
import { Years } from "./time/Years";
import { CharacterSprite, npcFacing } from "./CharacterSprite";
import { usePhoneLayout, useTouchPlay } from "./use-phone";
import { landShare, phoneLayout } from "../runtime/device";
import { shrinkCaches } from "../core/cache";
import { abilitiesOf } from "../content/characters/abilities";
import { livelihoodById } from "../content/characters/livelihoods";
import { rolesFrom } from "../content/characters/wardrobe/roles";
import { applyFrameCap, registerGame } from "../render/frame-cap";
import { CharacterPanel } from "./CharacterPanel";
import { scenarioUrl } from "../content/geography/url";
import { readQuick } from "./start-mode";
import "./settings.css";
import { DioramaHud } from "./DioramaHud";
import { Hearts } from "./Hearts";
import { CornerBar, PortraitFace } from "./PortraitBar";
import { useWalkingMark, WorldPrompts } from "./WorldPrompts";
import { groupPrompts, leading, shortVerb } from "./world-prompts";
import { createPortal } from "react-dom";
import "./interface.css";
import {
  lazy,
  Suspense,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Phaser from "phaser";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Footprints,
  Hourglass,
  Hammer,
  History as TimeHistory,
  Link2,
  Map as MapIcon,
  MessageCircle,
  CircleHelp,
  Minus,
  Plus,
  Settings,
  Search,
  ShoppingBag,
  Upload,
  X,
  Hand,
  Pause,
  ExternalLink,
  NotebookPen,
  PanelRightClose,
  Play,
  SkipForward,
  Music2,
  Heart,
  ScrollText,
  Menu,
  Maximize2,
  Drum,
  MapPin,
  Sun,
  Moon,
  Handshake,
  Wheat,
  Move,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { skySeed, weatherAt } from "../core/weather";
import { skyAt, starsOut } from "../core/sky/moment";
import { seasonFor } from "../core/season";
import { launchers } from "../core/combat";
import { lightingAt } from "../render/lighting";
import { describedRegionAt } from "../content/geography/region-label";
import { resourceName, sourceOf, tradeOf } from "../content/economy/endowments";
import { capabilitiesFor } from "../content/characters/resolve";
import { SkyScene, WeatherPanel } from "./WeatherPanel";
import { mediumWords } from "../content/ships";
import { sexFromName } from "../content/characters/name-sex";
import { AudioDirector, gameAudio } from "../audio/director";
import { threatMusic } from "../audio/situation-themes";
import { ambienceFor } from "../audio/ambience";
import { courtMusic, interiorMusic, stageMusic } from "../audio/interior-themes";
import { fairById } from "../content/fairs";
import { buildingUse } from "../content/interiors/select";
import { FILMS, PLAYS, THEATER_VIEWER_PRESETS, type TheatreStartMode } from "../content/interiors/performances";
import { theaterViewerSetting } from "../content/geography/resolve";
import { religiousProfile, sanctuaryAt } from "../content/settlements/religious";
import { marketDay } from "../core/agenda";
import { worshipAct } from "../content/interiors/worship";
import { ROOM_ORIGIN, roomAt } from "../world/interior";
import { moneyOf, pageTurn, pay, purse } from "../audio/handling";
import { shopDoor } from "../audio/sfx";
import { improved } from "../audio/soundscape";
const AudioLab = lazy(() =>
  import("../dev/AudioLab").then((m) => ({ default: m.AudioLab })),
);
const FontPicker = import.meta.env.DEV
  ? lazy(() => import("../dev/FontPicker").then((m) => ({ default: m.FontPicker })))
  : null;
const DialogueTester = import.meta.env.DEV
  ? lazy(() =>
      import("../dev/DialogueTester").then((m) => ({ default: m.DialogueTester })),
    )
  : undefined;
import type { AimAction, Runtime, Verb } from "../runtime/session";
import { createSettingSession, restoreSession, ZOOM_STEPS } from "../runtime/session";

const formatZoom = (z: number) =>
  Number.isInteger(z) ? `${z}` : z.toFixed(2).replace(/0$/, "");
import { download } from "../runtime/storage";
import { distance, type Actor, type PlayerCommand, type Position } from "../core/types";
import { describeStats, statKeys, statsOf } from "../core/stats";
import { isPlayful } from "../core/persona";
import { describeStanding, standingOf } from "../core/standing";
import { outlookOf, shortLabel } from "../core/outlook";

/** Both lines under the role must stay on one line each: as many words as fit,
 * fewer when they are long ones like "set in their ways". */
const fit = (words: string[], most: number, room: number, sep: string) => {
  for (let n = Math.min(most, words.length); n > 1; n--) {
    const line = words.slice(0, n).join(sep);
    if (line.length <= room) return line;
  }
  return words[0] ?? "";
};
const fitTraits = (words: string[]) => fit(words, 4, 28, ", ");
const fitOutlook = (words: string[]) => fit(words, 2, 25, " · ");
/** Long enough to swallow a URL bar animation, short enough to feel prompt. */
const RESIZE_SETTLE_MS = 250;
import { narratorProvider, PROVIDER_KEY } from "../narrator/turn";
import { NarratorPanel, turnTime } from "./NarratorPanel";
import { narratorPrompts } from "../narrator/prompts";
import { ExchangeModal } from "./ExchangeModal";
import { ShopModal } from "./ShopModal";
import { TowerSection } from "./TowerSection";
import { floorName, parseFloor } from "../world/tower";
import { DialogueModal, ReadingToast } from "./DialogueModal";
import { WorkCard } from "./WorkCard";
import { Toasts } from "./Toasts";
import { EveningLedger } from "./EveningLedger";
import { setRealLanguage, useRealLanguage } from "./real-language";
import { markEvent, watchGame } from "../runtime/vitals";
import { WorldScene } from "../render/WorldScene";
import { PlotCard, STORY_LOOK_KEY, type StoryLook } from "./PlotCard";
import { plotKnown, type PlotCard as PlotCardData } from "../core/plot";
import { happyYoungChildNear, markOf } from "../core/kin";
import { Splash } from "./Splash";
import { MapModal } from "./MapModal";
import { CycleThumb, ItemIcon, Sprite, Minimap, timeLabel } from "./components";
import { AreaMap } from "./Minimap";
import { ItemInspect, itemKind } from "./ItemInspect";
import { MakePanel } from "./MakePanel";
import { GamingTable, type Seat } from "./gaming/GamingTable";
import { InstrumentPanel } from "./InstrumentPanel";
import { DevicePanel } from "./devices/DevicePanel";
import { ComputerPanel } from "./devices/ComputerPanel";
import { computerModel, type ComputerModel } from "../content/computers";
import { MenuPanel } from "./MenuPanel";
import { deviceModel, type DeviceModel } from "../content/devices";
import { PHONE_CALL } from "../narrator/dialogue";
import type { InstrumentId } from "../audio/instruments";
import { FISHING_PRESETS, FishingGame, fishingStart, type FishingStart } from "./fishing/FishingGame";
import { tableGameFor, type TableGame } from "../content/games";
import { venueOfClaim } from "../content/venues";
import { setMadeItems } from "../render/voxel-items";
const LiveGraphicsPanel = lazy(() => import("../dev/LiveGraphicsPanel").then((m) => ({ default: m.LiveGraphicsPanel })));
const CombatTestPanel = lazy(() => import("../dev/CombatTestPanel").then((m) => ({ default: m.CombatTestPanel })));
const SkillTestPanel = lazy(() => import("../dev/SkillTestPanel").then((m) => ({ default: m.SkillTestPanel })));
import { SetbackCard, SkillsPanel, SkillToast, Vitals, type Pick } from "./Skills";
import { DeathCard } from "./DeathCard";
import { SkillSky } from "./SkillSky";
import { aimLabel, type DailyGoal } from "../content/goals/types";
import type { TaskSource } from "./task-view";
import type { SkillId } from "../core/skills";
import { BagFlights, KeyPrompt } from "./motion";
import { TouchControls } from "./TouchControls";
import { SettleScene } from "./SettleScene";
import { WikiFocus } from "./WikiFocus";
import { Underground } from "./Underground";
import {
  ACCENTS,
  ACCENT_KEY,
  BACKGROUNDS,
  BACKGROUND_KEY,
  PROSE_FONTS,
  PROSE_FONT_KEY,
  type ProseFontId,
  accentHex,
  applyProseFont,
  applyTheme,
  chosenInterface,
  INTERFACES,
  INTERFACE_KEY,
  PANEL_KEY,
  PANEL_STATES,
  type InterfaceId,
  stored,
  type AccentId,
  type BackgroundId,
} from "./theme";
import { workIcon } from "./task-icons";
import {
  DISPLAY_SETTINGS_KEY,
  PALETTE_DEFAULT_VERSION,
  STORED_DISPLAY_NUMBERS,
  defaultLiveGraphicsSettings,
  storedDisplaySettings,
  type LiveGraphicsSettings,
} from "../render/live-graphics";
import { dollStyle, setDollStyle, type DollStyle } from "../render/characters/doll/hybrid";
import type { FaunaState } from "../core/fauna";
// The task screen carries two megabytes of history; it loads when first opened.
const NightSky = lazy(() => import("./NightSky").then((m) => ({ default: m.NightSky })));
const TaskSky = lazy(() => import("./TaskSky").then((m) => ({ default: m.TaskSky })));
const CharacterLab = lazy(() =>
  import("../dev/CharacterLab").then((m) => ({ default: m.CharacterLab })),
);
const PortraitLab = lazy(() =>
  import("../dev/PortraitLab").then((m) => ({ default: m.PortraitLab })),
);
/** Rest is the only way to move the clock by hand, so it offers the three
 * spans that matter: a pause, an afternoon, and the night. */
const REST_OPTIONS: {
  label: string;
  seconds: (runtime: Runtime) => number;
}[] = [
  { label: "Rest an hour", seconds: () => 3600 },
  { label: "Rest five hours", seconds: () => 5 * 3600 },
  { label: "Sleep until morning", seconds: (runtime) => runtime.engine.untilMorning() },
];

const noAudio = () => () => {};
function CarHud({ runtime }: { runtime: Runtime }) {
  const [, bump] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => bump((n) => (n + 1) & 1023), 75);
    return () => window.clearInterval(id);
  }, []);
  const driving = runtime.engine.state.player.drivingVehicle;
  const car = driving ? runtime.engine.state.objects.find((o) => o.id === driving) : undefined;
  if (!car?.car) return null;
  const d = runtime.drive, spec = carSpec(car.car.model), speed = Math.abs(d.speed);
  const fuel = (runtime.engine.carFuel(car) / spec.range) * 100;
  const gear = d.speed < 0 ? 1 : !speed ? 0 : speed > spec.cruise * 1.1 ? 4 : speed > spec.cruise * 0.7 ? 2 : 1;
  return (
    <div className={`mount-hud${gear >= 4 ? " surging" : ""}`} data-testid="car-hud">
      <span className="mount-hud-name">{car.name}</span>
      <span className={`mount-hud-gait gait-${gear}`}>{d.speed < 0 ? "Reverse" : ["Idling", "Rolling", "Cruising", "", "Flat out"][gear]}</span>
      <span className="mount-hud-bar" title="Speed">
        <span className="mount-hud-fill" style={{ width: `${Math.min(100, (speed / spec.top) * 100)}%` }} />
      </span>
      <span className="mount-hud-hint">Fuel</span>
      <span className="mount-hud-bar" title="Fuel">
        <span className="mount-hud-fill" style={{ width: `${fuel}%`, ...(fuel < 15 ? { background: "#d8563a" } : {}) }} />
      </span>
      {d.style > 0 && <span className="mount-hud-combo">★ {d.style}{d.chain > 1 ? ` ×${d.chain}` : ""}{d.call ? ` ${d.call}` : ""}</span>}
      {d.police && <span className="mount-hud-rodeo">Police behind you!</span>}
      {d.fare && (
        <span className="mount-hud-sweet">
          {d.fare.text} {d.fare.way} {d.fare.cells}{d.fare.seconds !== undefined ? ` · ${d.fare.seconds}s` : ""}
        </span>
      )}
      <span className="mount-hud-hint">
        <kbd>Shift</kbd> Floor it · <kbd>Space</kbd> Handbrake · the way back brakes, then reverses
      </span>
    </div>
  );
}
function MountHud({ runtime }: { runtime: Runtime }) {
  const [, bump] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => bump((n) => (n + 1) & 1023), 75);
    return () => window.clearInterval(id);
  }, []);
  const mount = runtime.engine.state.player.riding;
  if (!mount) return null;
  const now = performance.now();
  const pct = Math.max(0, Math.min(100, (mount.stamina / Math.max(1, mount.maxStamina)) * 100));
  const sweet = runtime.inSpurSweetSpot(now);
  const combo = runtime.rideCombo;
  const gait = runtime.rideGait;
  const label = mountLabel(mount);
  const title = label.charAt(0).toUpperCase() + label.slice(1);
  if (mount.cycle) {
    const spec = CYCLE_SPECS[mount.cycle.look.kind];
    const pace = spec.motor ? ["Idling", "Rolling", "Cruising", "Full throttle", "Flat out"] : ["Stopped", "Rolling", "Cruising", "Sprinting", "Flat out"];
    return (
      <div className={`mount-hud${sweet ? " sweet" : ""}${gait >= 4 ? " surging" : ""}`} data-testid="mount-hud">
        <span className="mount-hud-name">{title}</span>
        <span className={`mount-hud-gait gait-${gait}`}>{pace[gait]}</span>
        {!spec.motor && (
          <span className="mount-hud-bar" title="Your breath">
            <span className="mount-hud-fill" style={{ width: `${pct}%` }} />
          </span>
        )}
        {sweet && <span className="mount-hud-sweet">Push now!</span>}
        {!sweet && combo >= 2 && <span className="mount-hud-combo">×{combo} Cadence</span>}
        {runtime.rideStyle > 0 && <span className="mount-hud-combo">★ {runtime.rideStyle}</span>}
        <span className="mount-hud-hint">
          <kbd>Shift</kbd> {spec.motor ? "Throttle" : "Sprint"} · <kbd>Space</kbd> {gait >= 1 ? (spec.hop ? "Hop" : "No hop") : "Wheelie"}
          {spec.tricks && gait >= 1 ? " · arrows in the air" : ""}
        </span>
      </div>
    );
  }
  return (
    <div
      className={`mount-hud${sweet ? " sweet" : ""}${mount.bucking ? " bucking" : ""}${gait >= 4 ? " surging" : ""}`}
      data-testid="mount-hud"
    >
      <span className="mount-hud-name">{title}</span>
      {mount.bucking ? (
        <span className="mount-hud-rodeo">
          Hold on!{" "}
          {Array.from({ length: mount.bucking.needed }, (_, i) => (
            <i key={i} className={i < mount.bucking!.holds ? "lit" : ""} />
          ))}
        </span>
      ) : (
        <>
          <span className={`mount-hud-gait gait-${gait}`}>{GAIT_NAMES[gait]}</span>
          <span className="mount-hud-bar" title="Mount stamina">
            <span className="mount-hud-fill" style={{ width: `${pct}%` }} />
          </span>
          {sweet && <span className="mount-hud-sweet">Spur now!</span>}
          {!sweet && combo >= 2 && <span className="mount-hud-combo">×{combo} In stride</span>}
          <span className="mount-hud-hint">
            <kbd>Shift</kbd> Gallop · <kbd>Space</kbd> {gait >= 1 ? "Leap" : "Rear"}
          </span>
        </>
      )}
    </div>
  );
}

const STROLL_REFRESH_MS = 220;
export function App({ runtime, onReady, active = true }: { runtime: Runtime; writer: boolean; onReady?: () => void; active?: boolean }) {
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const activeRef = useRef(active);
  activeRef.current = active;
  const game = useRef<Phaser.Game | undefined>(undefined);
  const worldScene = () => game.current?.scene?.getScene("world") as WorldScene | undefined;
  useEffect(() => {
    if (active) return runtime.lives.start(false);
  }, [active, runtime]);
  // The game steps inside its own frame. The interface renders in the task
  // after, so a step's frame carries the scene's work and not React's as well.
  // On a walk through the 3D view it keeps to a few times a second; anything
  // done with a key or a click reads the world as it is, not as last drawn.
  const subscribe = useCallback((notify: () => void) => {
    let timer = 0, due = 0, last = 0;
    const stop = runtime.subscribe(() => {
      const now = performance.now(), wait = worldScene()?.strolling ? Math.max(0, last + STROLL_REFRESH_MS - now) : 0;
      if (timer && due <= now + wait) return;
      clearTimeout(timer);
      due = now + wait;
      timer = window.setTimeout(() => {
        timer = 0;
        last = performance.now();
        notify();
      }, wait);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [runtime]);
  const view = useSyncExternalStore(subscribe, runtime.getSnapshot);
  // Dev builds only: a handle for driving the game from the console.
  if (import.meta.env.DEV)
    (window as unknown as { uhs?: Runtime }).uhs = runtime;
  const { observation: obs, selection, pack } = view;
  const p = obs.player;
  const origin = runtime.engine.state.player.origin;
  const rank = origin && livelihoodById(origin.livelihood)?.rank;
  const eminent = rank === "gentry" || rank === "elite" || rolesFrom(p.role, origin?.roleLabel).includes("aristocrat");
  const aim = runtime.engine.state.lifeAim;
  const aimAction = runtime.aimAction();
  const aimButton = useRef<HTMLButtonElement>(null);
  const plot = runtime.engine.state.plot;
  const propControls = runtime.propControls();
  const nearbyPeople = runtime.nearbyPeople();
  const verbs = { ...runtime.verbs(nearbyPeople), held: propControls.held };
  const baby = runtime.engine.state.baby, tend = runtime.engine.tendNow();
  const speaker = runtime.nearestSpeaker(nearbyPeople);
  const [audio, setAudio] = useState<AudioDirector | null>(null);
  const music = useSyncExternalStore(audio?.subscribe ?? noAudio, () => audio?.getSnapshot().music ?? false);
  const [nightSky, setNightSky] = useState(false);
  const [sky, setSky] = useState<{ skill?: SkillId; pick?: Pick; levelUp?: boolean }>();
  const [task, setTask] = useState<TaskSource>();
  const [aimGoal, setAimGoal] = useState<string>();
  const guide = runtime.guideTarget();
  const pending = runtime.engine.pendingPicks();
  const known = runtime.engine.state.player.techniques ?? [];
  const overlayRef = useRef({
    blocked: false,
    ownEscape: false,
    critical: false,
  });
  const lastGain = runtime.engine.skillGains.at(-1);
  const heardGain = useRef(lastGain?.serial ?? 0);
  const skyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => { if (skyTimer.current !== undefined) window.clearTimeout(skyTimer.current); }, []);
  // A level that opens a technique brings the choice up by itself.
  useEffect(() => {
    if (!lastGain || lastGain.serial <= heardGain.current) {
      if (!lastGain) heardGain.current = 0;
      return;
    }
    heardGain.current = lastGain.serial;
    if (lastGain.level === undefined) return;
    void gameAudio()?.event("levelUp");
    const pick = runtime.engine.pendingPicks().find(
      (p) => p.skill === lastGain.skill && p.tier === lastGain.level,
    );
    if (!pick) return;
    if (skyTimer.current !== undefined) window.clearTimeout(skyTimer.current);
    skyTimer.current = window.setTimeout(() => {
      skyTimer.current = undefined;
      if (!overlayRef.current.blocked) setSky((open) => open ?? { pick, levelUp: true });
    }, 900);
  }, [lastGain?.serial, runtime]);
  const [audioOpen, setAudioOpen] = useState(false);
  const [characterOpen, setCharacterOpen] = useState(false);
  const [portraitOpen, setPortraitOpen] = useState(false);
  const [statDetails, setStatDetails] = useState(false);
  const [provider, setProvider] = useState(narratorProvider);
  useEffect(() => {
    if (!active) return;
    const director = new AudioDirector();
    setAudio(director);
    return () => director.dispose();
  }, [active]);
  const [restOpen, setRestOpen] = useState(false);
  const [bedtime, setBedtime] = useState<{ go: () => void }>();
  useEffect(() => {
    runtime.onBedtime = (go) => {
      if (runtime.engine.state.baby) runtime.hold(true);
      setBedtime({ go });
    };
    return () => { runtime.onBedtime = undefined; };
  }, [runtime]);
  const [card, setCard] = useState<PlotCardData>();
  const [setbackAck, setSetbackAck] = useState(() => ({ engine: runtime.engine, serial: runtime.engine.setback?.serial ?? 0 }));
  const dismissedSetback = setbackAck.engine === runtime.engine ? setbackAck.serial : 0;
  const [opening, setOpening] = useState<PlotCardData>();
  const [inspecting, setInspecting] = useState<string>();
  const [making, setMaking] = useState<{ first?: string }>();
  const [gaming, setGaming] = useState<{ place: string; where: string; game: TableGame; seed: string; seats: Seat[] }>();
  const [instrument, setInstrument] = useState<{ objectId: string; instrument: InstrumentId; name: string }>();
  const [device, setDevice] = useState<DeviceModel>();
  const [computer, setComputer] = useState<ComputerModel>();
  setMadeItems(runtime.engine.state.catalog);
  const [panel, setModal] = useState<
    | "time"
    | "world"
    | "inventory"
    | "notebook"
    | "evidence"
    | "map"
    | "settings"
    | "dialogue-tester"
    | "narration"
    | "dialogue"
    | "character"
    | "evening"
    | "years"
    | "exchange"
    | "shop"
    | "menu"
    | "lift"
    | null
  >(null);
  const visit = runtime.visit;
  const modal = panel === "world" ? "world" : visit ? "visit" : panel;
  const dismiss = () => {
    if (modal === "visit" && visit) runtime.visitChoice(visit, "leave");
    if (modal === "map") runtime.rail = undefined;
    setDialogueActorId(null);
    setModal(null);
  };
  useEffect(() => {
    if (!visit) return;
    setModal((m) => (m === "world" ? m : null));
    setDialogueActorId(null);
  }, [visit]);
  const [shopWith, setShopWith] = useState<{ id: string; item?: string }>();
  const openShop = (id: string) => { setShopWith({ id }); setModal(runtime.engine.menuOf(id) ? "menu" : "shop"); };
  const [yearsToEnd, setYearsToEnd] = useState(false);
  const atExchange=runtime.engine.exchangePlace();
  const innHere = !p.dead ? runtime.engine.innInfo(p.pos.space) : undefined;
  const trader = runtime.nearestTrader(nearbyPeople);
  const modalPanel = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const panel = modalPanel.current;
    if (!panel) return;
    const previous = document.activeElement as HTMLElement | null;
    const fresh = panel.closest('[data-interface="new"]');
    const firstControl = modal === "visit" ? ".visit-leave" : modal === "evening" ? ".inn-slumber, .evening-sleep" : ".close-modal, .splash-return";
    panel.querySelector<HTMLElement>(firstControl)?.focus({ preventScroll: true });
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const controls = [...panel.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')]
        .filter((el) => el.tabIndex >= 0 && el.getClientRects().length && !el.closest("[inert], [hidden]"));
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    panel.addEventListener("keydown", trap);
    return () => {
      panel.removeEventListener("keydown", trap);
      if (!fresh) return previous?.focus({ preventScroll: true });
      // Wait until the workspace has lost its inert attribute.
      queueMicrotask(() => {
        if (document.activeElement !== document.body) return;
        previous?.focus({ preventScroll: true });
        if (document.activeElement === document.body) mount.current?.focus({ preventScroll: true });
      });
    };
  }, [modal]);
  useLayoutEffect(() => {
    if (modal === "visit") modalPanel.current?.querySelector<HTMLButtonElement>(".visit-leave")?.focus({ preventScroll: true });
  }, [modal, visit]);
  const evening = runtime.engine.state.evening;
  const eveningSeen = useRef(evening?.day);
  const phone = usePhoneLayout(), touch = useTouchPlay();
  const headerActions = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const actions = headerActions.current, header = actions?.parentElement;
    if (phone || !actions || !header) return;
    const fit = () => header.style.setProperty("--time-control-width",
      `${Math.max(120, 2 * (window.innerWidth / 2 - actions.getBoundingClientRect().right - 12))}px`);
    const observer = new ResizeObserver(fit);
    observer.observe(actions);
    window.addEventListener("resize", fit);
    fit();
    return () => { observer.disconnect(); window.removeEventListener("resize", fit); };
  }, [phone]);
  useEffect(() => {
    markEvent(`modal ${modal ?? "closed"}`);
  }, [modal]);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    let active = true;
    void import("../dev/dialogue-tester").then(({ runDialogueBatch }) => {
      if (active) window.uhsDialogueTester = { run: runDialogueBatch };
    });
    return () => {
      active = false;
      delete window.uhsDialogueTester;
    };
  }, []);
  const [characterId, setCharacterId] = useState("player");
  const openCharacter = (id: string) => {
    setCharacterId(id);
    setModal("character");
  };
  const [narratorOpen, setNarratorOpen] = useState(false);
  const [graphicsOpen, setGraphicsOpen] = useState(false);
  const [combatOpen, setCombatOpen] = useState(false);
  const fishingTest = useRef<FishingStart>(undefined);
  const [fishingPick, setFishingPick] = useState<{ preset: string; method: string; hour: string }>({ preset: "here", method: "", hour: "" });
  const [theaterPick, setTheaterPick] = useState<{ preset: string; show: string; mode: TheatreStartMode }>({ preset: THEATER_VIEWER_PRESETS[0].id, show: "", mode: "seat" });
  const [theaterBusy, setTheaterBusy] = useState(false);
  const [skillTestOpen, setSkillTestOpen] = useState(false);
  const [liveGraphics, setLiveGraphics] = useState<LiveGraphicsSettings>(
    () => ({
      ...defaultLiveGraphicsSettings,
      ...storedDisplaySettings(),
    }),
  );
  const liveGraphicsRef = useRef(liveGraphics);
  const [narratorBusy, setNarratorBusy] = useState(false);
  const [narratorAsked, setNarratorAsked] = useState<string>();
  const [narratorError, setNarratorError] = useState("");
  const [dialogueActorId, setDialogueActorId] = useState<string | null>(null);
  const commandForm = useRef<HTMLFormElement>(null);
  const say = async (override?: string) => {
    const text = (override ?? command).trim();
    if (!text || narratorBusy) return;
    setNarratorOpen(true);
    setNarratorBusy(true);
    setNarratorError("");
    setNarratorAsked(text);
    setCommand("");
    const turn = await runtime.say(text);
    setNarratorBusy(false);
    setNarratorError(turn.error ?? "");
  };
  const [promptIdx, setPromptIdx] = useState(0);
  const [settingsTab, setSettingsTab] = useState("Display");
  const settingsSections = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (settingsSections.current) settingsSections.current.scrollTop = 0; }, [settingsTab]);
  const [dollArt, setDollArt] = useState<DollStyle>(dollStyle);
  const [interfaceId, setInterfaceId] = useState(chosenInterface);
  const newUi = interfaceId === "new" && !phone;
  const moveSwatch = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!newUi || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    const group = [...event.currentTarget.querySelectorAll("button")];
    const index = group.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const next = group[(index + (event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1) + group.length) % group.length];
    next.focus();
    next.click();
  };
  const [linkStatus, setLinkStatus] = useState("");
  useEffect(() => {
    const setting = obs.manifest.setting;
    if (!active || !setting || location.pathname.startsWith("/edumode")) return;
    const exact = !!setting.brief?.choices || location.hash.startsWith("#life=");
    const next = scenarioUrl(setting, {
      exact,
      pace: readQuick() ? "quick" : undefined,
      seed: exact ? obs.manifest.seed : new URLSearchParams(location.search).get("seed") ?? undefined,
    });
    if (`${location.pathname}${location.search}${location.hash}` !== next)
      window.history.replaceState(null, "", next);
  }, [
    active,
    obs.manifest.seed,
    obs.manifest.setting?.placeId,
    obs.manifest.setting?.year,
    obs.manifest.setting?.role,
    obs.manifest.setting?.lon,
    obs.manifest.setting?.lat,
  ]);
  const copyStartLink = async () => {
    const setting = obs.manifest.setting;
    if (!setting) return;
    const rel = scenarioUrl(setting, {
      exact: true,
      seed: obs.manifest.seed,
      pace: readQuick() ? "quick" : undefined,
    });
    try {
      await navigator.clipboard.writeText(new URL(rel, location.origin).href);
      setLinkStatus("Link copied");
    } catch {
      setLinkStatus("Copy failed");
    }
    window.setTimeout(() => setLinkStatus(""), 1800);
  };
  const [accent, setAccent] = useState<AccentId>(() => stored(ACCENT_KEY, ACCENTS, "gold"));
  const [background, setBackground] = useState<BackgroundId>(() => stored(BACKGROUND_KEY, BACKGROUNDS, "plum"));
  const [proseFont, setProseFont] = useState<ProseFontId>(() => stored(PROSE_FONT_KEY, PROSE_FONTS, "atkinson"));
  const realLanguage = useRealLanguage();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [command, setCommand] = useState("");
  const panelOpen = () => stored<"folded" | "open">(PANEL_KEY, PANEL_STATES, "folded") === "open";
  const [sidebar, setSidebar] = useState(() => !newUi || panelOpen());
  const [sheetSnap, setSheetSnap] = useState<"peek" | "half" | "full">("peek");
  const sheetPointerStart = useRef<number | null>(null);
  const sheetOpen = phone && sidebar && sheetSnap !== "peek";
  const [hintsOn, setHintsOn] = useState(true);
  // A hotkey presses its button on screen too, so the shortcut teaches itself.
  useEffect(() => {
    const flash = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        (e.target as HTMLElement).closest?.("input, textarea") ||
        overlayRef.current.blocked ||
        document.querySelector('[data-modal="true"], [data-world-input-blocked="true"]')
      ) return;
      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      const button = [...document.querySelectorAll<HTMLElement>(".desktop-bottom-bar .quick-actions kbd")]
        .find((k) => k.textContent === key)?.closest("button");
      if (!button) return;
      button.dataset.down = "";
      window.setTimeout(() => delete button.dataset.down, 160);
    };
    window.addEventListener("keydown", flash);
    return () => window.removeEventListener("keydown", flash);
  }, []);
  const hintsShown =
    hintsOn && !touch && !modal && !card && !narratorOpen && !restOpen && !audioOpen && !graphicsOpen;
  // A minute on screen, counted afresh each time it comes back.
  useEffect(() => {
    if (!hintsShown) return;
    const t = window.setTimeout(() => setHintsOn(false), 60_000);
    return () => window.clearTimeout(t);
  }, [hintsShown]);
  const setting = pack.setting;
  const tableHere = useMemo(() => {
    const place = p.pos.space === "outside" ? undefined : runtime.engine.world.place(p.pos.space);
    const kind = place && venueOfClaim(place.claim)?.kind;
    const game = tableGameFor(setting, kind);
    return place && game && { place, kind, game };
  }, [runtime, p.pos.space, setting]);
  const inspectingOpen = !!(inspecting && runtime.item(inspecting) && (p.inventory[inspecting] ?? 0) > 0);
  const gamingOpen = !!(gaming && (tableHere?.place.id === gaming.place || gaming.place.startsWith("street:")));
  const bedtimeOpen = !!(bedtime && baby);
  useEffect(() => {
    if (inspecting && !inspectingOpen) setInspecting(undefined);
    if (gaming && !gamingOpen) setGaming(undefined);
    if (bedtime && !bedtimeOpen) setBedtime(undefined);
  }, [inspecting, inspectingOpen, gaming, gamingOpen, bedtime, bedtimeOpen]);
  useEffect(() => {
    if (skyTimer.current !== undefined) {
      window.clearTimeout(skyTimer.current);
      skyTimer.current = undefined;
    }
    heardGain.current = runtime.engine.skillGains.at(-1)?.serial ?? 0;
    eveningSeen.current = runtime.engine.state.evening?.day;
    setCard(undefined);
    setOpening(undefined);
    setDialogueActorId(null);
    setShopWith(undefined);
    setModal((m) => (m === "dialogue" || m === "shop" || m === "menu" || m === "evening" || m === "exchange" || m === "lift" ? null : m));
    setInspecting(undefined);
    setMaking(undefined);
    setGaming(undefined);
    setDevice(undefined);
    setComputer(undefined);
    setInstrument(undefined);
    setSky(undefined);
    setNightSky(false);
    setTask(undefined);
    setBedtime(undefined);
    setRestOpen(false);
    setNarratorOpen(false);
    if (runtime.fishing) {
      fishingTest.current = undefined;
      runtime.closeFishing();
    }
  }, [runtime, runtime.engine]);
  const setbackOpen = modal !== "world" && !p.dead && !!runtime.engine.setback && runtime.engine.setback.serial > dismissedSetback;
  // A conversation leaves the world live, so the player can walk away from it.
  const touchBlocked = runtime.workInProgress || (!!modal && modal !== "dialogue") || audioOpen || characterOpen || portraitOpen || !!card || inspectingOpen || !!making || gamingOpen || !!device || !!computer || !!instrument || !!runtime.fishing || bedtimeOpen || !!sky || !!task || !!p.dead || setbackOpen || (phone && (sheetOpen || narratorOpen || restOpen));
  useEffect(() => { if (touchBlocked) runtime.stop(); }, [touchBlocked, runtime]);
  useEffect(() => {
    if (!modal && !audioOpen && !sky && !task) return;
    setRestOpen(false);
    setNarratorOpen(false);
    if (phone) setSidebar(false);
  }, [modal, audioOpen, sky, task, phone]);
  useEffect(() => {
    if (!sheetOpen) return;
    setRestOpen(false);
    setNarratorOpen(false);
    runtime.stop();
  }, [sheetOpen, runtime]);
  const restMenu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!restOpen || phone) return;
    const outside = (e: PointerEvent) => {
      if (!restMenu.current?.contains(e.target as Node)) setRestOpen(false);
    };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setRestOpen(false); };
    window.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [restOpen, phone]);
  useEffect(() => {
    if (!phone || (!restOpen && !narratorOpen)) return;
    setSidebar(false);
    runtime.stop();
  }, [phone, restOpen, narratorOpen, runtime]);
  const [mapRegion, setMapRegion] = useState(false);
  const areaMap = runtime.engine.complexMap();
  const [nearbyAll, setNearbyAll] = useState(false);
  const [sideTab, setSideTab] = useState<
    "around" | "inventory" | "skills" | "today"
  >("today");
  // Talk is the one verb the engine cannot finish on its own: the dialogue
  // panel is React state, so the session hands the actor back instead.
  const runVerb = (slot: "primary" | "alternate", pressed = false) => {
    // The key can be held into a wide swing; a click cannot.
    const verb = pressed ? runtime.pressSwing() : runtime.runVerb(slot);
    if (verb?.kind === "talk" && verb.actor) openDialogue(verb.actor);
    // Where to is the map's question: it plans the journey by rail.
    if (verb?.kind === "board") setModal("map");
    if (verb?.kind === "lift") setModal("lift");
    const answered =
      verb?.command?.type === "interact" &&
      verb.command.action === "knock" &&
      !runtime.visit
        ? runtime.engine.doorAnswer
        : undefined;
    if (answered) {
      runtime.engine.doorAnswer = runtime.engine.doorReply = undefined;
      openDialogue(answered);
    }
    return verb;
  };
  // Reads the live snapshot so the keyboard listener never sees a stale world.
  const inspectNearest = () => {
    const { observation: o, selection: chosen } = runtime.getSnapshot();
    if (chosen) {
      runtime.select(chosen.id);
      return;
    }
    const at = o.player.pos;
    const targets = [
      ...o.places.map((place) => ({
        id: place.id,
        pos: { ...place.entrance, space: at.space },
      })),
      ...o.objects,
    ];
    const nearest = targets.sort((a, b) => distance(a.pos, at) - distance(b.pos, at))[0];
    if (nearest) runtime.select(nearest.id);
    else {
      runtime.notice = "Select something in the world to examine it.";
      runtime.emit();
    }
  };
  const talkToNearest = () => {
    const inReach = runtime.nearestSpeaker();
    if (inReach) {
      openDialogue(inReach.id);
      return;
    }
    const { observation: o } = runtime.getSnapshot();
    const nearest = o.actors
      .filter((a) => a.kind === "human")
      .sort(
        (a, b) => distance(a.pos, o.player.pos) - distance(b.pos, o.player.pos),
      )[0];
    if (nearest) openDialogue(nearest.id);
    else {
      runtime.notice = "No one is in sight. Walk farther to meet someone.";
      runtime.engine.cue("player", "question");
      runtime.emit();
    }
  };
  const [situation, setSituation] = useState<string | undefined>(undefined);
  const [said, setSaid] = useState<string | undefined>(undefined);
  // Speech and conversation boards sit just above the bottom bar, whatever height it wraps to.
  const measureBar = useCallback((bar: HTMLElement | null) => {
    if (!bar) return;
    new ResizeObserver(() => bar.parentElement?.style.setProperty("--bar-height", `${bar.offsetHeight}px`)).observe(bar);
  }, []);
  const openDialogue = (id: string, opening?: string, line?: string) => {
    const setbackBefore = runtime.engine.setback?.serial;
    const { result, situation } = runtime.beginDialogue(id, opening);
    if (result?.status !== "completed") {
      if (result?.reason) {
        runtime.notice = result.reason;
        runtime.emit();
      }
      return;
    }
    if (
      runtime.engine.state.player.dead ||
      runtime.engine.setback?.serial !== setbackBefore ||
      !runtime.engine.state.actors.some((a) => a.id === id && !a.dead)
    ) return;
    if (runtime.engine.cards.some((c) => c.scene && c.speaker === id && runtime.engine.canShowCard(c))) return;
    setSituation(situation);
    setSaid(line);
    setDialogueActorId(id);
    setModal("dialogue");
  };
  const arrivalBlocked = useRef(false);
  const phoneRef = useRef(phone);
  phoneRef.current = phone;
  const actOnAim = (action: AimAction) => {
    setTask(undefined);
    const showStep = () => {
      if (runtime.engine.state.lifeAim?.step !== action.step) return;
      runtime.select();
      setSideTab("today");
      setSidebar(true);
      if (phoneRef.current) setSheetSnap("half");
      requestAnimationFrame(() => aimButton.current?.scrollIntoView({ block: "nearest" }));
    };
    const onFound = () => {
      if (arrivalBlocked.current || runtime.engine.cards.some((c) => c.kind !== "title" && runtime.canShowCard(c))) return;
      showStep();
    };
    const speaker = runtime.runAimAction(action, onFound);
    if (speaker) openDialogue(speaker);
    else if (action.verb === "find" && runtime.autopilot?.plan.kind === "seek" && runtime.autopilot.plan.actor === action.step.actor) {
      if (phone) setSidebar(false);
    } else showStep();
  };
  const nonDialogueCovered = runtime.workInProgress || !!runtime.fishing || !!instrument || !!computer || !!runtime.engine.pendingComputer || (!!modal && modal !== "dialogue") || !!task || !!sky || audioOpen || characterOpen || portraitOpen || bedtimeOpen || inspectingOpen || !!making || gamingOpen || !!device || !!p.dead || setbackOpen;
  const covered = nonDialogueCovered || modal === "dialogue";
  useEffect(() => {
    if (!evening || evening.day === eveningSeen.current || card || covered) return;
    eveningSeen.current = evening.day;
    setModal("evening");
  }, [evening, card, covered]);
  useEffect(() => {
    if (!setbackOpen && !p.dead) return;
    if (skyTimer.current !== undefined) {
      window.clearTimeout(skyTimer.current);
      skyTimer.current = undefined;
    }
    if (p.dead) setSetbackAck({ engine: runtime.engine, serial: runtime.engine.setback?.serial ?? 0 });
    runtime.engine.pendingComputer = undefined;
    runtime.engine.pendingInstrument = undefined;
    setModal((m) => (m === "world" ? m : null));
    setDialogueActorId(null);
    setCard(undefined);
    setAudioOpen(false);
    setCharacterOpen(false);
    setPortraitOpen(false);
    setInspecting(undefined);
    setMaking(undefined);
    setGaming(undefined);
    setDevice(undefined);
    setComputer(undefined);
    setInstrument(undefined);
    setSky(undefined);
    setNightSky(false);
    setTask(undefined);
    setBedtime(undefined);
    setRestOpen(false);
    setNarratorOpen(false);
    if (runtime.visit) runtime.visitChoice(runtime.visit, "leave");
    if (runtime.fishing) {
      fishingTest.current = undefined;
      runtime.closeFishing();
    }
  }, [setbackOpen, p.dead, runtime]);
  const worldPaused = bedtimeOpen || !!card || setbackOpen || !!p.dead || nonDialogueCovered;
  useEffect(() => {
    runtime.hold(worldPaused);
  }, [runtime, runtime.engine, worldPaused]);
  useEffect(() => () => runtime.hold(false), [runtime]);
  useEffect(() => {
    const reaction = runtime.engine.witnessedOffense;
    if (!reaction || card || covered || runtime.engine.fighting()) return;
    runtime.engine.witnessedOffense = undefined;
    if (obs.clock - reaction.at > 30) return;
    setSaid(undefined);
    setDialogueActorId(reaction.id);
    setSituation(reaction.situation);
    setModal("dialogue");
  }, [view, card, covered, obs.clock, runtime]);
  useEffect(() => {
    const id = runtime.engine.allyCall;
    if (!id || covered || card?.kind === "title" || card?.kind === "ending") return;
    runtime.engine.allyCall = undefined;
    openDialogue(id);
  }, [view, card, covered]);
  useEffect(() => {
    const id = runtime.engine.brokeOff;
    if (!id) return;
    runtime.engine.brokeOff = undefined;
    // A blow from someone else does not cut off an ally having their say.
    if (modal === "dialogue" && id === dialogueActorId) setModal(null);
  }, [view]);
  // Walking off mid-conversation hands the camera back to the player.
  const walkedOff = useRef(false);
  useEffect(() => {
    const p = runtime.engine.state.player.pos;
    const a = modal === "dialogue" ? runtime.engine.state.actors.find((x) => x.id === dialogueActorId) : undefined;
    if (!a || walkedOff.current || Math.max(Math.abs(a.pos.x - p.x), Math.abs(a.pos.y - p.y)) < 3) return;
    walkedOff.current = true;
    lookAt();
  }, [view]);
  useEffect(() => {
    runtime.engine.conversing = modal === "dialogue" ? (dialogueActorId ?? undefined) : undefined;
    walkedOff.current = false;
    if (modal !== "dialogue" || !dialogueActorId) return;
    (game.current?.scene.getScene("world") as WorldScene | undefined)?.frameConversation(dialogueActorId);
    return () => lookAt();
  }, [runtime, modal, dialogueActorId]);
  useEffect(() => {
    const complaint = runtime.engine.blockComplaint;
    if (!complaint) return;
    // A grievance goes stale: nobody rounds on you a minute later.
    if ((card || covered) && obs.clock - complaint.at < 5) return;
    runtime.engine.blockComplaint = undefined;
    if (card || covered || obs.clock - complaint.at > 5 || runtime.engine.fighting()) return;
    openDialogue(complaint.id, "The player has just bumped into you again. You turn to them and say something about it.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runtime, obs.clock, card, covered]);
  const [storyLook, setStoryLook] = useState<StoryLook>(() => {
    try {
      return localStorage.getItem(STORY_LOOK_KEY) === "pixel" ? "pixel" : "framed";
    } catch {
      return "framed";
    }
  });
  // A card waits under anything opened over the world, rather than sitting on top of it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fishingStarted = useMemo(() => runtime.fishing && (fishingTest.current ?? fishingStart(runtime)), [runtime.fishing]);
  arrivalBlocked.current = covered || !!card;
  useEffect(() => {
    const next = runtime.engine.pendingInstrument;
    if (!next || setbackOpen || p.dead) return;
    runtime.engine.pendingInstrument = undefined;
    runtime.stop();
    setInstrument(next);
  }, [runtime, obs.revision, setbackOpen, p.dead]);
  useEffect(() => {
    const site = runtime.engine.pendingComputer, at = runtime.engine.world.pack.setting;
    // Not over the arrival screen: a day that opens at the desk waits until the player has entered.
    if (!site || !active || setbackOpen || p.dead) return;
    runtime.engine.pendingComputer = undefined;
    runtime.stop();
    setComputer(computerModel(site, { lon: at?.lon ?? 0, lat: at?.lat ?? 0, year: at?.year ?? 2000 }));
  }, [runtime, obs.revision, active, setbackOpen, p.dead]);
  useEffect(() => {
    if (card || covered) return;
    const engine = runtime.engine;
    while (engine.cards[0] && !runtime.canShowCard(engine.cards[0])) engine.cards.shift();
    // Nothing moves until an encounter is answered, so it cannot be put away.
    if (!engine.cards.length && engine.state.encounter) engine.reofferCard();
    // Someone come to talk waits until the held work or passing hours are over.
    const first = engine.cards[0];
    if ((first?.kind === "speech" || first?.scene) && (runtime.workHold !== undefined || runtime.passing)) return;
    const next = engine.cards.shift();
    if (!next) return;
    if (next.kind === "title") {
      setOpening(next);
      return;
    }
    runtime.hold(true);
    setCard(next);
    if (next.kind === "ending") void gameAudio()?.plotResolution();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runtime, obs.clock, covered, card, runtime.engine.cards.length, runtime.engine.cards[0], runtime.workHold, runtime.passing]);
  const lookAt = (id?: string) =>
    (game.current?.scene.getScene("world") as WorldScene | undefined)?.lookAt(id);
  const [preview, setPreview] = useState<{ id?: string; pos: Position; label: string }>();
  const previewThing = (id?: string) => {
    const target = id ? runtime.engine.inspect(id) : undefined;
    setPreview(target ? { id: target.id, pos: target.pos, label: target.name } : undefined);
  };
  const endPreview = (event: { currentTarget: HTMLElement }) => {
    if (!event.currentTarget.matches(":hover") && !event.currentTarget.contains(document.activeElement)) setPreview(undefined);
  };
  const previewGoal = (goal: DailyGoal) => {
    if (goal.done) return setPreview(undefined);
    if (goal.check.type === "talk-to") return previewThing(goal.check.actor);
    const plan = goal.slot === "work" ? runtime.engine.workPlan() : undefined;
    let visitPos: Position | undefined;
    let visitName: string | undefined;
    if (goal.check.type === "visit") {
      const needle = goal.check.place.toLowerCase();
      const match = runtime.engine.world.places.find(
        (pl) => pl.name.toLowerCase().includes(needle) || pl.sprite?.toLowerCase().includes(needle),
      );
      if (match?.entrance) {
        visitPos = { ...match.entrance, space: "outside" };
        visitName = match.name;
      }
    }
    const pos = plan?.station?.pos ?? (plan?.door ? { ...plan.door, space: "outside" } : undefined) ??
      (goal.check.type === "reach" ? { x: goal.check.x, y: goal.check.y, space: "outside" } : undefined) ??
      visitPos;
    const entrance = pos && pos.space !== p.pos.space && pos.space !== "outside" ? runtime.engine.placeOf(pos.space)?.entrance : undefined;
    const target = entrance ? { ...entrance, space: "outside" } : pos;
    setPreview(target ? { pos: target, label: plan?.where ?? visitName ?? goal.text } : undefined);
  };
  const mount = useRef<HTMLDivElement>(null);
  const bagButton = useRef<HTMLButtonElement>(null);
  const nearbyTab = useRef<HTMLButtonElement>(null);
  const sheetSummary = useRef<HTMLButtonElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const replayUpload = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const scene = game.current?.scene.getScene("world") as WorldScene | undefined;
    if (scene) scene.preview = preview;
    return () => { if (scene) scene.preview = undefined; };
  }, [preview, runtime]);
  useEffect(() => setPreview(undefined), [sideTab, modal, selection?.id, p.pos.space, sidebar, task, runtime]);
  useLayoutEffect(() => {
    if (active && game.current?.canvas.dataset.ready === "false")
      game.current.canvas.dataset.ready = "true";
  }, [active]);
  useEffect(() => {
    if (!mount.current) return;
    const scene = new WorldScene(runtime);
    scene.applyLiveGraphics(liveGraphicsRef.current);
    scene.setOffstage(liveGraphicsRef.current.visualStyle === "diorama");
    const g = new Phaser.Game({
      type: Phaser.AUTO,
      parent: mount.current,
      backgroundColor: "#819253",
      pixelArt: true,
      roundPixels: liveGraphicsRef.current.roundPixels,
      antialias: false,
      disablePreFX: true,
      scale: {
        mode: Phaser.Scale.NONE,
        width: mount.current.clientWidth,
        height: mount.current.clientHeight,
      },
      scene,
      // Two touches for pinch-zoom, plus a spare so a third finger is ignored.
      input: { activePointers: 3 },
      audio: { noAudio: true },
      banner: false,
    });
    game.current = g;
    const ready = () => {
      if (!activeRef.current && g.canvas?.dataset.ready === "true")
        g.canvas.dataset.ready = "false";
      if (g.canvas?.dataset.terrainPlayable !== "true") return;
      g.events.off(Phaser.Core.Events.POST_RENDER, ready);
      onReadyRef.current?.();
    };
    g.events.on(Phaser.Core.Events.POST_RENDER, ready);
    watchGame(g);
    // Height-only changes from the phone's browser bars can arrive every frame.
    g.scale.stopListeners();
    let settle: number | undefined;
    const fit = () => {
      const el = mount.current;
      if (!el || el.clientWidth < 1 || el.clientHeight < 1) return;
      if (
        Math.abs(g.scale.width - el.clientWidth) < 2 &&
        Math.abs(g.scale.height - el.clientHeight) < 2
      )
        return;
      markEvent(`canvas ${el.clientWidth}x${el.clientHeight}`);
      g.scale.resize(el.clientWidth, el.clientHeight);
    };
    const follow = new ResizeObserver(() => {
      window.clearTimeout(settle);
      const width = mount.current?.clientWidth;
      if (width && g.scale.canvas && phoneLayout() && Math.abs(g.scale.width - width) >= 2) fit();
      else settle = window.setTimeout(fit, RESIZE_SETTLE_MS);
    });
    follow.observe(mount.current);
    // The observer misses some changes when a phone's keyboard or bars come
    // and go, leaving the world drawn in a corner of its canvas. Two ticks
    // at one size is settled, so this cannot chase the bars either.
    let seen = "";
    const reconcile = window.setInterval(() => {
      const el = mount.current;
      const size = el ? `${el.clientWidth}x${el.clientHeight}` : "";
      if (size === seen) fit();
      seen = size;
    }, 500);
    if (import.meta.env.DEV)
      (window as unknown as { uhsGame?: Phaser.Game }).uhsGame = g;
    registerGame(g);
    g.events.once(Phaser.Core.Events.READY, () => {
      applyFrameCap(liveGraphicsRef.current.frameCap);
    });
    return () => {
      window.clearTimeout(settle);
      window.clearInterval(reconcile);
      follow.disconnect();
      registerGame(undefined);
      watchGame(undefined);
      markEvent("game destroyed");
      g.events.off(Phaser.Core.Events.POST_RENDER, ready);
      g.destroy(true);
    };
  }, [runtime]);
  const updateLiveGraphics = (patch: Partial<LiveGraphicsSettings>) => {
    const next = { ...liveGraphicsRef.current, ...patch };
    liveGraphicsRef.current = next;
    setLiveGraphics(next);
    if (patch.frameCap !== undefined) applyFrameCap(patch.frameCap);
    const scene = game.current?.scene.getScene("world") as
      | WorldScene
      | undefined;
    scene?.applyLiveGraphics(patch);
    if (
      patch.visualStyle !== undefined ||
      patch.dioramaQuality !== undefined ||
      patch.freeCamera !== undefined ||
      patch.occlusion !== undefined ||
      patch.softGround !== undefined ||
      patch.tiltShift !== undefined ||
      patch.roundPixels !== undefined ||
      patch.paletteGrade !== undefined ||
      patch.rimLightMode !== undefined ||
      STORED_DISPLAY_NUMBERS.some((k) => patch[k] !== undefined)
    )
      try {
        const payload: Record<string, unknown> = {
          paletteV: PALETTE_DEFAULT_VERSION,
          visualStyle: next.visualStyle,
          dioramaQuality: next.dioramaQuality,
          freeCamera: next.freeCamera,
          occlusion: next.occlusion,
          softGround: next.softGround,
          tiltShift: next.tiltShift,
          roundPixels: next.roundPixels,
          paletteGrade: next.paletteGrade,
          rimLightMode: next.rimLightMode,
        };
        for (const k of STORED_DISPLAY_NUMBERS) payload[k] = next[k];
        localStorage.setItem(DISPLAY_SETTINGS_KEY, JSON.stringify(payload));
      } catch {}
  };
  const diorama = liveGraphics.visualStyle === "diorama";
  const dioramaView = useRef<import("../render/diorama").Diorama | undefined>(undefined);
  useEffect(() => {
    const g = game.current;
    shrinkCaches(landShare(diorama));
    if (!diorama || !g) return;
    let left = false, wait = 0;
    const fail = (error: unknown) => {
      console.error("Diorama view could not start:", error);
      if (!left) updateLiveGraphics({ visualStyle: "pixel" });
    };
    void import("../render/diorama").then(({ mountDiorama }) => {
      const mount = () => {
        if (left) return;
        if (!g.scene?.isActive("world")) { wait = requestAnimationFrame(mount); return; }
        try { dioramaView.current = mountDiorama(g.scene.getScene("world") as WorldScene, () => updateLiveGraphics({ visualStyle: "pixel" }), () => updateLiveGraphics({ freeCamera: !liveGraphicsRef.current.freeCamera })); }
        catch (error) { fail(error); return; }
        dioramaView.current.blur = liveGraphicsRef.current.tiltShift;
        dioramaView.current.quality = liveGraphicsRef.current.dioramaQuality;
        dioramaView.current.free = liveGraphicsRef.current.freeCamera;
      };
      mount();
    }, fail);
    return () => {
      left = true;
      cancelAnimationFrame(wait);
      dioramaView.current?.dispose();
      dioramaView.current = undefined;
      // Not when a new world is on its way: this scene would start painting as it was taken down.
      if (liveGraphicsRef.current.visualStyle !== "diorama") (g.scene?.getScene("world") as WorldScene | undefined)?.setOffstage(false);
    };
  }, [diorama, runtime]);
  useEffect(() => {
    if (!dioramaView.current) return;
    dioramaView.current.blur = liveGraphics.tiltShift;
    dioramaView.current.quality = liveGraphics.dioramaQuality;
    dioramaView.current.free = liveGraphics.freeCamera;
  }, [liveGraphics.tiltShift, liveGraphics.freeCamera, liveGraphics.dioramaQuality]);
  // The model fills the window; the panel is a button away. The New interface keeps it as it was left.
  useEffect(() => {
    if (!phone) setSidebar(newUi ? panelOpen() : !diorama);
  }, [diorama, phone, newUi]);
  const face = useRef<HTMLButtonElement>(null);
  // A portal keeps the map and its backing canvas alive as it changes buttons.
  const mapHost = useMemo(() => newUi ? document.createElement("span") : null, [newUi]);
  const dockMap = useCallback((button: HTMLButtonElement | null) => {
    if (!button || !mapHost) return;
    button.prepend(mapHost);
    // Portal clicks bypass the React button. Keep hover events on the canvas.
    mapHost.onclick = () => setModal("map");
    return () => { mapHost.onclick = null; mapHost.remove(); };
  }, [mapHost]);
  const opener = useRef<HTMLElement | null>(null);
  const unfolded = useRef(false);
  const foldPanel = (open: boolean) => {
    unfolded.current = false;
    if (open) opener.current = document.activeElement as HTMLElement | null;
    if (!open) runtime.select();
    setSidebar(open);
    try {
      localStorage.setItem(PANEL_KEY, open ? "open" : "folded");
    } catch {
      /* private mode */
    }
    requestAnimationFrame(() => {
      const root = appRoot.current;
      if (open) {
        const section = root?.querySelector(".sidebar .context-section");
        (section?.querySelector<HTMLElement>('[aria-selected="true"]') ?? section?.querySelector("button"))?.focus({ preventScroll: true });
      } else {
        const previous = opener.current;
        (previous?.isConnected && !previous.closest("[inert]") ? previous : mount.current)?.focus({ preventScroll: true });
        opener.current = null;
      }
    });
  };
  const foldPanelRef = useRef(foldPanel);
  foldPanelRef.current = foldPanel;
  // What is picked out is described on the panel, which unfolds for as long as it is.
  useEffect(() => {
    if (!newUi) return;
    if (selection && !sidebar) {
      unfolded.current = true;
      setSidebar(true);
    } else if (!selection && unfolded.current) {
      unfolded.current = false;
      setSidebar(false);
    }
  }, [newUi, selection?.id]);
  const resetLiveGraphics = () => {
    updateLiveGraphics(defaultLiveGraphicsSettings);
    runtime.setZoom(2);
  };
  useEffect(() => {
    if (visit && phone) {
      setSidebar(false);
      setNarratorOpen(false);
    } else if (selection && phone) {
      setSidebar(true);
      setSheetSnap("half");
    }
  }, [selection?.id, phone, visit]);
  const toggleCharacterPanel = () => {
    if (newUi) return foldPanel(!sidebar);
    if (sidebar) setSidebar(false);
    else {
      setSidebar(true);
      setSheetSnap("half");
    }
  };
  const onSheetPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    sheetPointerStart.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onSheetPointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const start = sheetPointerStart.current;
    sheetPointerStart.current = null;
    if (start === null) return;
    const delta = event.clientY - start;
    if (delta > 42) {
      if (sheetSnap === "full") setSheetSnap("half");
      else setSidebar(false);
    } else if (delta < -42) {
      setSheetSnap(sheetSnap === "peek" ? "half" : "full");
    } else {
      setSheetSnap(sheetSnap === "peek" ? "half" : "peek");
    }
  };
  overlayRef.current = {
    blocked: covered || !!card || setbackOpen || !!p.dead,
    ownEscape: !!(setbackOpen || p.dead || modal === "evening" || (card && !covered) || inspectingOpen || making || gamingOpen || device || computer || instrument || sky || nightSky || task || bedtimeOpen || runtime.fishing),
    critical: !!(setbackOpen || p.dead),
  };
  useEffect(() => {
    let fieldHold: string | undefined, nextStroke = 0;
    const listener = (e: KeyboardEvent) => {
      if (runtime.timeTravelLocked || runtime.workInProgress || modal === "world") return;
      const overlay = overlayRef.current;
      if (!overlay.critical && modal === "visit" && runtime.visit) {
        if (e.key === "Escape") {
          runtime.visitChoice(runtime.visit, "leave");
          setDialogueActorId(null);
          setModal((m) => (m === "world" ? m : null));
        }
        if (e.repeat && (e.key === "Enter" || e.code === "Space")) e.preventDefault();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.code === "Digit3") {
        if (overlay.critical || (overlay.blocked && !characterOpen)) return;
        e.preventDefault();
        if (!e.repeat) {
          setCharacterOpen((open) => !open);
          setModal(null);
          setAudioOpen(false);
          runtime.stop();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.code === "Digit1") {
        if (overlay.critical || (overlay.blocked && !audioOpen)) return;
        e.preventDefault();
        if (!e.repeat) {
          setAudioOpen((open) => !open);
          setModal(null);
          runtime.stop();
        }
        return;
      }
      if (e.key === "Escape") {
        if (overlay.ownEscape || document.querySelector(".life-story, .inspect")) return;
        if (newUi && !overlay.blocked && !modal && !audioOpen && !appRoot.current?.classList.contains("sidebar-hidden")) {
          foldPanelRef.current(false);
          return;
        }
        setCharacterOpen(false);
        setPortraitOpen(false);
        setAudioOpen(false);
        setModal(null);
        runtime.stop();
        return;
      }
      const shortcut = newUi && e.key.length === 1 && e.code !== "Space" && e.target instanceof HTMLButtonElement &&
        e.target.closest(".corner-actions, .face, .face-key, .round-map, .world-prompt");
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        modal ||
        audioOpen ||
        overlay.blocked ||
        document.querySelector('[data-modal="true"], [data-world-input-blocked="true"]') ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable || (e.target.tagName === "BUTTON" && !shortcut))) ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      if (e.code === "Space") e.preventDefault();
      if (e.key === "Tab" && !e.shiftKey && newUi && e.target === mount.current) {
        e.preventDefault();
        if (!e.repeat) foldPanelRef.current(true);
        return;
      }
      if (e.code === "KeyF" && e.repeat && fieldHold && performance.now() >= nextStroke) {
        const action = runtime.fieldVerb()?.command;
        if (action?.action === fieldHold) {
          runtime.command(action);
          nextStroke = performance.now() + 330;
        }
        return;
      }
      if ((e.code === "KeyE" || e.code === "KeyF") && !e.repeat) {
        e.preventDefault();
        if (e.code === "KeyE") runVerb("alternate");
        else if (!["bow", "sling"].includes(runtime.engine.state.player.heldItem ?? ""))
          {
            const action = runVerb("primary", true)?.command?.action;
            fieldHold = action && ["sow-strip", "reap", "harvest"].includes(action) ? action : undefined;
            nextStroke = performance.now() + 330;
          }
      }
      if (e.key === "=" || e.key === "+") runtime.stepZoom(1);
      if (e.key === "-" || e.key === "_") runtime.stepZoom(-1);
      if (e.key === "0") runtime.setZoom(2);
      if (e.key.toLowerCase() === "i") setModal("inventory");
      if (e.key === "Enter" && !e.repeat && runtime.nearestSpeaker()) {
        e.preventDefault();
        talkToNearest();
      }
      if (e.key.toLowerCase() === "q" && !e.repeat) talkToNearest();
      if (e.key.toLowerCase() === "r" && !e.repeat) inspectNearest();
      if (e.key.toLowerCase() === "t" && !e.repeat) {
        if(runtime.engine.exchangeFloor()){setModal("exchange");return;}
        const near = runtime.nearestTrader();
        if (near) openShop(near.id);
      }
      if (e.code === "KeyB" && !e.repeat) runtime.tend();
      if (e.code === "KeyG" && !e.repeat) sitDownRef.current();
      if (e.code === "KeyL" && !e.repeat) {
        const info = runtime.engine.innInfo(runtime.engine.state.player.pos.space);
        if (info?.checkedIn) runtime.command({ type: "sleep", seconds: runtime.engine.untilMorning() });
        else if (info?.canAffordRoom) runtime.command({ type: "lodge", place: info.place.id, sleep: true });
      }
      if (e.code === "KeyK" && !e.repeat) {
        const info = runtime.engine.innInfo(runtime.engine.state.player.pos.space);
        if (info && !info.checkedIn && !info.terms.mealIncluded && info.canAffordMeal)
          runtime.command({ type: "lodge", place: info.place.id, meal: true, sleep: true });
      }
      if (e.key.toLowerCase() === "m") setModal("map");
      if (e.key.toLowerCase() === "n") setModal("notebook");
      if (e.code === "Backslash" && !e.repeat) {
        runtime.notice = gameAudio()?.flipBuild() ? "Sound: improved" : "Sound: current";
        runtime.emit();
      }
    };
    const release = (e: KeyboardEvent) => {
      if (e.code === "KeyF") { fieldHold = undefined; runtime.releaseCharge(); }
    };
    // A keyup lost to another window would leave the wind-up running.
    const cancel = () => {
      fieldHold = undefined;
      runtime.charge = undefined;
      runtime.releaseCharge();
    };
    window.addEventListener("keydown", listener);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("keydown", listener);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", cancel);
    };
  }, [modal, audioOpen, characterOpen, runtime, newUi]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.code !== "Backquote" || !(e.metaKey || e.ctrlKey)) return;
      if (runtime.timeTravelLocked) return;
      e.preventDefault();
      if (!e.repeat) setGraphicsOpen((open) => !open);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [runtime]);
  const day = Math.floor(obs.clock / 86400) + 1;
  const hour = Math.floor(obs.clock / 3600) % 24;
  const period =
    hour < 6
      ? "Before dawn"
      : hour < 10
        ? "Morning"
        : hour < 12
          ? "Late morning"
          : hour < 17
            ? "Afternoon"
            : hour < 20
              ? "Evening"
              : "Night";
  const streetGame = useMemo(() => runtime.engine.gameCircleHere(), [runtime, obs]);
  const seatOf = (a: Actor): Seat => ({ id: a.id, name: a.name.split(" ")[0], trade: a.role, age: a.age ?? 30, appearance: runtime.appearanceFor(a) });
  const sitDown = () => {
    if (!tableHere) {
      const circle = runtime.engine.holdGameCircle();
      if (!circle) return;
      setGaming({
        place: `street:${circle.at.x},${circle.at.y}`,
        where: "In the street",
        game: circle.game,
        seed: `${runtime.engine.state.manifest.seed}:street:${circle.at.x},${circle.at.y}:${runtime.engine.state.clock}`,
        seats: circle.players.slice(0, circle.game.seats).map(seatOf),
      });
      return;
    }
    const { place, game } = tableHere;
    const inside = (a: { pos: { space: string } }) => (a.pos.space === place.id ? 0 : 1);
    const far = (a: { pos: { x: number; y: number } }) => Math.hypot(a.pos.x - place.entrance.x, a.pos.y - place.entrance.y);
    // The people in the room first, then whoever is nearest the door.
    const people = runtime.engine.state.actors
      .filter((a) => a.kind === "human" && !a.dead && (a.age ?? 30) >= 16)
      .sort((a, b) => inside(a) - inside(b) || far(a) - far(b))
      .slice(0, game.seats);
    setGaming({
      place: place.id,
      where: place.name,
      game,
      seed: `${runtime.engine.state.manifest.seed}:${place.id}:${runtime.engine.state.clock}`,
      seats: people.map(seatOf),
    });
  };
  const sitDownRef = useRef(sitDown);
  sitDownRef.current = atExchange ? ()=>setModal("exchange") : sitDown;
  // Walking into a gaming house sits you down; a tavern's game waits to be asked for.
  useEffect(() => {
    if (tableHere?.kind === "gaming-house") sitDown();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableHere?.place.id]);
  const weather = weatherAt(
    skySeed(obs.manifest),
    setting?.climate ?? "temperate",
    setting?.season ?? "spring",
    obs.clock,
  );
  const season = seasonFor(
    setting?.climate ?? "temperate",
    setting?.season ?? "spring",
    obs.clock,
  );
  const lighting = lightingAt(obs.clock).id;
  // Environmental sound. Recomputed on the tile, not the pixel: the beds glide
  // over seconds, so a finer reading would only cost work.
  const tileX = Math.floor(p.pos.x),
    tileY = Math.floor(p.pos.y);
  const reading = useMemo(() => runtime.engine.overheardReading(), [runtime, obs]);
  const ambience = useMemo(() => {
    const world = runtime.engine.world;
    const layout = p.pos.space === "outside" ? undefined : runtime.engine.interiorOf(p.pos.space);
    const outdoors = (layout && runtime.engine.placeOf(p.pos.space)?.entrance) ?? p.pos;
    const cell = world.topography?.(Math.floor(outdoors.x), Math.floor(outdoors.y));
    const near = (a: { x: number; y: number }) =>
      Math.hypot(a.x - p.pos.x, a.y - p.pos.y);
    const town = world.settlements.reduce<{ d: number; size: number }>(
      (best, s) => {
        const d = Math.hypot(s.x - outdoors.x, s.y - outdoors.y);
        return d < best.d ? { d, size: s.size } : best;
      },
      { d: Infinity, size: 0 },
    );
    const here = roomAt(layout, tileX, tileY);
    const room = layout && here ? layout.plan.rooms[layout.rooms.indexOf(here)] : layout?.params;
    const people = obs.actors.filter(a => a.kind === "human" && a.pos.space === p.pos.space && near(a.pos) <= 12);
    const worker = reading?.reader ?? (layout?.institution && people.filter(a => !/sleep|resting in a ward bed/i.test(a.activity ?? ""))
      .sort((a,b) => near(a.pos) - near(b.pos) + (worshipAct(layout.observance,b.activity,obs.clock)?.sound ? 5 : 0) - (worshipAct(layout.observance,a.activity,obs.clock)?.sound ? 5 : 0))[0]);
    const source = worker ? roomAt(layout, worker.pos.x, worker.pos.y) : undefined;
    const station = layout && source ? layout.plan.rooms[layout.rooms.indexOf(source)] : undefined;
    const stageAltar = room?.styles.altar?.startsWith("stage-")
      ? room.styles.altar
      : layout?.plan.rooms.find((r) => r.styles.altar?.startsWith("stage-"))?.styles.altar;
    const venueSound = !stageAltar ? undefined
      : room?.styles.altar?.startsWith("stage-cinema-silent") ? "cinema-silent" as const
      : room?.styles.altar?.startsWith("stage-cinema") ? "cinema" as const
      : room?.styles.altar === "stage-opera-grand" || room?.styles.altar === "stage-opera" ? "opera" as const
      : room?.styles.altar === "stage-noh" || room?.styles.altar === "stage-kabuki" ? "stage-japan" as const
      : room?.styles.altar?.startsWith("stage-") ? "theatre" as const
      : "foyer" as const;
    return ambienceFor({
      weather,
      indoors: p.pos.space !== "outside",
      // A cave is the biggest, hardest room there is.
      room: room ? { area: room.w * room.d, finish: room.finish, institution: station && layout?.institution,
        role: layout?.institution === "school" && station?.program === "rows" ? "classroom" : source?.role,
        rite: worshipAct(layout?.observance, worker?.activity, obs.clock)?.sound,
        openAir: layout?.plan.mask[(tileY - ROOM_ORIGIN) * layout.plan.w + tileX - ROOM_ORIGIN] === 2,
        floor: station?.floorPattern ?? room.floorPattern, stock: station?.styles.stock, clinical: station?.styles.bed === "clinical",
        distance: worker ? near(worker.pos) + (source === here ? 0 : 3) : undefined,
        venue: venueSound,
      } : p.pos.space.startsWith("cave:") ? { area: 220, finish: 2 } : undefined,
      year: setting?.year,
      culture: setting?.culture,
      faith: p.pos.space !== "outside" ? sanctuaryAt(runtime.engine.placeOf(p.pos.space))?.faith ?? layout?.observance?.tradition : setting ? religiousProfile(setting)?.faith : undefined,
      lon: setting?.lon,
      lat: setting?.lat,
      fireDistance: Math.min(
        ...obs.objects
          .filter(
            (o) =>
              o.kind === "fire" &&
              !o.broken &&
              !o.submerged &&
              o.pos.space === p.pos.space,
          )
          .map((o) => near(o.pos)),
        Infinity,
      ),
      water: cell?.waterVisual
        ? { kind: cell.waterVisual.kind, distance: cell.waterVisual.distance }
        : undefined,
      townDistance: town.d,
      townSize: town.size,
      industrialDistance:
        p.pos.space !== "outside"
          ? runtime.engine.placeOf(p.pos.space)?.landUse === "industrial" ? 0 : undefined
          : Math.min(
              ...world.places
                .filter((b) => b.landUse === "industrial")
                .map((b) =>
                  Math.hypot(
                    Math.max(b.x - p.pos.x, 0, p.pos.x - (b.x + b.w)),
                    Math.max(b.y - p.pos.y, 0, p.pos.y - (b.y + b.h)),
                  ),
                ),
              Infinity,
            ),
      peopleNear: people.length,
      night: lighting === "night",
      season: season.id,
      climate: setting?.climate ?? "temperate",
      ecology: setting?.environment?.ecology,
      hour: obs.clock / 3600 - Math.floor(obs.clock / 86400) * 24,
      day: Math.floor(obs.clock / 86400),
      market: marketDay(setting, obs.clock),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    runtime,
    tileX,
    tileY,
    p.pos.space,
    reading?.reader,
    obs.objects,
    obs.actors,
    weather.condition,
    weather.rain,
    weather.wetness > 0.3,
    weather.wind.strength,
    weather.tempC,
    lighting,
    season.id,
    setting,
    hour,
  ]);
  useEffect(() => audio?.setScene(ambience), [audio, ambience]);
  const homePlay = happyYoungChildNear(runtime.engine.state);
  useEffect(() => {
    if (p.pos.space === "outside") return audio?.setInterior(undefined);
    if (/^(cave|tomb|catacomb):/.test(p.pos.space)) return audio?.setInterior("cave");
    if (p.pos.space.startsWith("prison:")) return audio?.setInterior(null);
    if (p.pos.space.startsWith("sewer:")) return audio?.setInterior("sewer");
    if (p.pos.space.startsWith("mine:")) return audio?.setInterior("mine");
    if (p.pos.space.startsWith("fair:")) return audio?.setInterior(courtMusic(fairById(p.pos.space.split(":")[1])?.palace));
    const layout = runtime.engine.interiorOf(p.pos.space);
    if (layout?.institution) return audio?.setInterior(null);
    const stageStyle = layout?.plan.rooms.find((r) => r.styles.altar?.startsWith("stage-"))?.styles.altar;
    if (stageStyle) return audio?.setInterior(stageMusic(stageStyle));
    const place = runtime.engine.placeOf(p.pos.space);
    if (computer) {
      const heavy = ["lathe", "spin", "turbine", "refinery", "kiln"].includes(computer.shell)
        || (computer.shell === "foundry" && ["cupola", "bessemer", "arc"].includes(computer.look));
      const craft = ["mill", "craftkiln", "vat", "beampress", "bake", "apothecary", "clockmaker", "joinery", "loom", "foundry", "composing"].includes(computer.shell);
      if (heavy) return audio?.setInterior("factory");
      if (craft) return audio?.setInterior("workshop");
    }
    const base = place
      ? place.landUse === "industrial"
        ? "factory"
        : interiorMusic(buildingUse(place.claim) && `${buildingUse(place.claim)} ${place.name.toLowerCase()}`, place.access === "household") ?? null
      : "home";
    audio?.setInterior(base === "home" && homePlay ? "home-play" : base);
  }, [audio, runtime, p.pos.space, setting, homePlay, computer]);
  // Set during render, not in an effect: the inventory's first paint already needs it.
  setArtEra(setting?.year ?? 0, setting?.culture);
  useEffect(
    () => audio?.setSetting(setting?.culture, setting?.year, setting),
    [audio, setting?.culture, setting?.year, setting?.lon, setting?.lat],
  );
  audio?.setClock(obs.clock, isPlayful(statsOf(runtime.engine.state.manifest.seed, p)));
  // The death scene in DeathCard starts the passing music on its own beat.
  useEffect(() => { if (!p.dead) audio?.setSituation(undefined); }, [audio, p.dead]);
  useEffect(() => {
    if (!audio || p.dead) return;
    const engine = runtime.engine, state = engine.state;
    audio.setThreat(threatMusic(engine.danger().score, state.fauna ?? [], state.player.pos, state.clock));
  }, [audio, runtime, obs.revision, p.dead]);
  useEffect(() => applyTheme(accent, background, setting?.culture), [accent, background, setting?.culture]);
  const previousPanels = useRef<unknown[] | undefined>(undefined);
  useEffect(() => {
    const panels = [modal, audioOpen, characterOpen, portraitOpen, inspecting, making, gaming, instrument, sky, task, restOpen, narratorOpen, sheetOpen];
    const before = previousPanels.current;
    previousPanels.current = panels;
    if (!audio || !before) return;
    const opened = panels.findIndex((value, i) => value && !before[i]);
    if (opened >= 0 || (modal && before[0] && modal !== before[0])) {
      const changed = opened < 0 ? 0 : opened;
      if (changed === 0 && (modal === "shop" || modal === "exchange"))
        void audio.sound(purse(moneyOf(Object.keys(p.inventory).find(moneyOf) ?? "coin") ?? "metal"), "purse");
      else
        void audio.interfaceSound(
          changed === 0
            ? modal === "dialogue" ? "dialogue" : modal === "map" || modal === "world" ? "map" : modal === "inventory" ? "bag" : modal === "character" ? "sheet" : "open"
            : changed === 2 || changed === 12 ? "sheet" : changed === 5 ? "craft" : "open",
        );
    } else if (panels.some((value, i) => !value && before[i]))
      void audio.interfaceSound("close");
  }, [audio, modal, audioOpen, characterOpen, portraitOpen, inspecting, making, gaming, instrument, sky, task, restOpen, narratorOpen, sheetOpen]);
  useEffect(() => {
    if (!audio) return;
    const observer = new MutationObserver((records) => {
      if (records.some(({ target, oldValue }) => target instanceof Element && target.isConnected &&
        target.matches('[role="tab"][aria-selected="true"]') && oldValue === "false"))
        void audio.interfaceSound("tab");
    });
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["aria-selected"], attributeOldValue: true });
    const tap = (event: MouseEvent) => {
      const button = event.target instanceof Element && event.target.closest("button");
      if (!button || button.getAttribute("role") === "tab" || button.closest(".compare-row") || (!improved("interface") && !button.closest('[role="dialog"]'))) return;
      const label = button.getAttribute("aria-label") ?? "";
      void audio.interfaceSound(/^(one )?more\b/i.test(label) ? "more" : /^(one )?(less|fewer)\b/i.test(label) ? "less" : "tap");
    };
    const turned = (event: Event) => {
      if (improved("interface") && event.target instanceof Element && event.target.matches("select, input[type=checkbox], input[type=radio], input[type=range]")) void audio.interfaceSound("tock");
    };
    document.addEventListener("click", tap, true);
    document.addEventListener("change", turned, true);
    return () => {
      observer.disconnect();
      document.removeEventListener("click", tap, true);
      document.removeEventListener("change", turned, true);
    };
  }, [audio]);
  useEffect(() => applyProseFont(proseFont), [proseFont]);
  const purseHeld = Object.entries(p.inventory).reduce((sum, [id, n]) => sum + (moneyOf(id) ? n ?? 0 : 0), 0);
  const purseBefore = useRef(purseHeld);
  useEffect(() => {
    const gained = purseHeld - purseBefore.current;
    purseBefore.current = purseHeld;
    // A sale has already counted its own coins; the gap keeps this to wages and windfalls.
    if (gained > 0)
      void audio?.sound(pay(moneyOf(Object.keys(p.inventory).find(moneyOf) ?? "coin") ?? "metal", gained, true), "trade", 0, 600);
  }, [audio, purseHeld]);
  const spaceBefore = useRef(p.pos.space);
  useEffect(() => {
    const from = spaceBefore.current;
    spaceBefore.current = p.pos.space;
    const place = from === "outside" ? runtime.engine.world.place(p.pos.space) : undefined;
    if (place && /^shop\b|shop|store|tavern|inn\b/.test(`${buildingUse(place.claim) ?? ""} ${place.name.toLowerCase()}`))
      void audio?.sound(shopDoor((setting?.year ?? 0) >= 1750), "shop-door", 0, 2000);
  }, [audio, runtime, p.pos.space, setting?.year]);
  useEffect(() => {
    if (modal === "notebook") void audio?.sound(pageTurn(), "page");
  }, [audio, modal]);
  const regionLabel =
    (setting && describedRegionAt(setting.lon, setting.lat)?.label) ||
    setting?.location ||
    pack.region;
  const borderHint = runtime.journey?.borderHint();
  const ground = setting && { ...setting, ecology: setting.environment?.ecology };
  const trade = ground && tradeOf(ground, capabilitiesFor(setting).has("settled_agriculture"));
  const tradeLine = trade && (trade.known.length || trade.lacks.length) ? {
    text: [
      trade.known.length && `Known for ${trade.known.map((r) => resourceName(r, ground)).join(", ")}`,
      trade.lacks.length && `brings in ${trade.lacks.map((r) => resourceName(r, ground)).join(", ")}`,
    ].filter(Boolean).join(" · ").replace(/^b/, "B"),
    title: trade.lacks.map((r) => {
      const from = sourceOf(setting, r);
      return `${resourceName(r, ground)}: ${from ? `from the ${from.direction}, ${from.by}` : "from far off"}`;
    }).join("\n"),
  } : undefined;
  const landscape = setting
    ? `${setting.climate[0].toUpperCase()}${setting.climate.slice(1)} ${
        setting.water.startsWith("river")
          ? "river valley"
          : setting.water.startsWith("coast")
            ? "coast"
            : setting.water === "lake"
              ? "lakeshore"
              : setting.relief > 0.5
                ? "hill country"
                : "plain"
      }`
    : pack.subtitle;
  // Kits without gendered names leave origin.sex unspecified; the drawn body still has one.
  const playerSex =
    p.origin?.sex && p.origin.sex !== "unspecified"
      ? p.origin.sex
      : (runtime.appearanceFor(p).physique?.sex ?? "unspecified") !==
          "unspecified"
        ? runtime.appearanceFor(p).physique?.sex
        : sexFromName(p.name);
  const focusActor = obs.actors.find((a) => a.id === selection?.id);
  const seller = selection && (runtime.engine.state.actors.find(a => a.stockroom === selection.id)?.id ?? selection.id);
  const selectedShop = seller && runtime.engine.shopOf(seller);
  const nearby =
    sideTab !== "around"
      ? []
      : nearbyAll
        ? runtime.engine.nearby()
        : runtime.engine.nearby(10, 40).filter((t) => t.kind === "person");
  const focusSprite =
    selection &&
    (selection.sprite ??
      runtime.engine.world.place(selection.id)?.sprite ??
      obs.objects.find((o) => o.id === selection.id)?.sprite ??
      (focusActor
        ? focusActor.kind === "human"
          ? `${focusActor.sprite}-2-0`
          : `${focusActor.sprite}0`
        : undefined));
  const focusCycle = selection && runtime.engine.state.objects.find((o) => o.id === selection.id)?.cycle;
  const doAction = (c: PlayerCommand) => {
    if (c.type === "interact" && c.action === "talk") {
      openDialogue(c.target);
      return;
    }
    if (c.type === "interact" && c.action === "follow")
      runtime.startFollow(c.target);
    else {
      runtime.command(c);
      const answered =
        c.type === "interact" && c.action === "knock" && !runtime.visit
          ? runtime.engine.doorAnswer
          : undefined;
      if (answered) {
        runtime.engine.doorAnswer = runtime.engine.doorReply = undefined;
        openDialogue(answered);
      }
      const sea = runtime.engine.pendingSeaVoyage;
      if (sea) {
        runtime.engine.pendingSeaVoyage = undefined;
        void runtime.journey?.voyage({ lon: sea.lon, lat: sea.lat }, undefined, { name: sea.name, days: sea.days, aboard: true });
      }
    }
  };
  const [timeAim, setTimeAim] = useState<number>();
  const openTime = (step: number) => {
    const setting = runtime.engine.world.pack.setting;
    setTimeAim(setting && step ? setting.year + step : undefined);
    setModal(setting ? "time" : "world");
    setError("");
  };
  const openWorld = () => {
    setModal("world");
    setError("");
  };
  const evidence =
    pack.evidence.find((e) => e.id === selection?.claim) ?? pack.evidence[0];
  // On a phone the card stacks under the notices; on a desktop it is the
  // Today tab's work row until the day's work is done.
  const workPlan = runtime.engine.workPlan();
  const workLive = !phone && !!workPlan && (!!workPlan.field || workPlan.done < workPlan.stages.length ||
    workPlan.waiting || !!(workPlan.side && !workPlan.side.done));
  const workDone = !!workPlan && workPlan.done >= workPlan.stages.length;
  useEffect(() => {
    if (runtime.workHold !== undefined) audio?.work("hold");
  }, [audio, runtime.workHold]);
  useEffect(() => {
    if (workDone) audio?.work("done");
  }, [audio, workDone]);
  const workCard = (
    <WorkCard
      runtime={runtime}
      carded={!!card}
      onFieldAction={() => { if (phone) setSidebar(false); }}
      onDetails={() => {
        const work = runtime.engine.dailyGoals().find((g) => g.slot === "work");
        if (work) setTask({ kind: "goal", id: work.id });
      }}
    />
  );
  const countryPlace = pack.name.match(/^Country (north|northeast|east|southeast|south|southwest|west|northwest) of (.+)$/);
  const interior = p.pos.space === "outside" ? undefined : runtime.engine.interiorOf(p.pos.space);
  const storey = p.pos.space === "outside" ? undefined : parseFloor(p.pos.space);
  const towerHere = storey ? runtime.engine.towerOf(storey.place) : undefined;
  const towerFloor = towerHere?.floors[storey!.n];
  const floorBadge = towerFloor && (storey!.n > 0 || towerFloor.kind === "lobby")
    ? {
        title: towerFloor.name,
        sub: storey!.n > 0
          ? `${floorName(storey!.n).replace(/^the /, "").replace(/^\w/, (c) => c.toUpperCase())}`
          : runtime.engine.placeOf(p.pos.space)?.name ?? towerHere!.style.label,
      }
    : undefined;
  const institutionRoom = interior?.institution
    ? roomAt(interior, p.pos.x, p.pos.y)?.label : undefined;
  const placeTitle = countryPlace ? `${countryPlace[2]} countryside` : pack.name;
  const placeDirection = countryPlace && `${countryPlace[1][0].toUpperCase()}${countryPlace[1].slice(1)} of ${countryPlace[2].startsWith("Lake ") ? "the lake" : countryPlace[2]}`;
  const decision = runtime.engine.openingDecision();
  const voyage = runtime.engine.shipLook();
  const complex = runtime.engine.state.complex;
  const below = complex?.kind !== "fair" ? complex : undefined;
  const site = setting?.situation;
  let here: string | undefined, surroundings = "", details = "";
  if (voyage) {
    const { hull, name, landed, lands } = voyage;
    here = name;
    surroundings = landed ? "Arrived" : hull.medium ? mediumWords[hull.medium].under : "At sea";
    const minutes = Math.max(0, Math.ceil((lands - obs.clock) / 60));
    const remaining = [minutes >= 60 && `${Math.floor(minutes / 60)} hr`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(" ");
    const arrival = hull.kind === "capsule" ? "splashdown" : hull.medium ? "arrival" : "landfall";
    const deck = !hull.medium && runtime.engine.shipOf(p.pos.space)?.name;
    details = [deck, !landed && hull.medium !== "mist" && `${remaining} to ${arrival}`].filter(Boolean).join(" · ");
  } else if (below) {
    const room = runtime.engine.areaOf(p.pos.space) ?? runtime.engine.caveOf(p.pos.space) ?? runtime.engine.sewerOf(p.pos.space);
    here = "name" in below ? below.name : room?.name ?? below.kind;
    surroundings = below.kind === "prison" ? "Confined" : "Underground";
    const concern = below.kind === "prison" ? below.hasKey ? "Holding the key" : below.sentence.charge
      : below.left > 0 ? `${Math.ceil(below.left / 60)} min of light left` : "Out of light";
    details = [room?.name !== here && room?.name, concern].filter(Boolean).join(" · ");
  } else if (site) {
    here = site.camp === "headquarters" ? "Headquarters" : site.camp !== "none" ? `${site.camp} camp`
      : site.landform === "islet" ? "Island" : site.landform === "open-ocean" ? "Open ocean" : placeTitle;
    surroundings = regionLabel;
    const people = runtime.engine.state.actors.filter(a => !a.dead && a.kind === "human").length;
    const shelter = p.afloat ? p.afloat === "swimming" ? "Swimming" : `On a ${p.afloat}`
      : site.camp !== "none" ? `${runtime.engine.world.places.length} tents` : `${site.palms} palms`;
    details = [shelter, people ? `${people} ${people === 1 ? "other person" : "other people"}` : "Alone", `${p.inventory.water ?? 0} water`].join(" · ");
  }
  // Anyone with the sky overhead can look up: indoors by the door, at sea from the deck, but not underground.
  const lookUp = useMemo(() => !!setting && (!here || !!voyage) && starsOut(skyAt(setting, obs.clock), weather.night) ? () => { runtime.stop(); setNightSky(true); } : undefined,
    [setting, here, voyage, Math.floor(obs.clock / 600), weather.night, runtime]);
  const localAction = voyage ? runtime.engine.shipVerb() : below && runtime.engine.complexVerb();
  const locationWeather = here ? (
    <div className="situation-status">
      <small>{surroundings} · {timeLabel(obs.clock)} · Day {day}</small>
      <h2>{here}</h2>
      {details && <p>{details}</p>}
      {localAction && <button onClick={() => {
        if (phone) setSidebar(false);
        doAction({ type: "interact", action: voyage ? "ship" : "complex", target: localAction.target });
      }}>{localAction.label}{localAction.target === "ship-rail" && " · 2 hr"} →</button>}
      {lookUp && <button className="sky-look" onClick={lookUp}>Look at the sky</button>}
    </div>
  ) : (
    <>
      <div className="place-heading">
        <h2 title={floorBadge ? `${floorBadge.title} · ${floorBadge.sub}` : pack.name}>{institutionRoom ?? floorBadge?.title ?? (phone ? regionLabel : placeTitle)}</h2>
        {!phone && placeDirection && !floorBadge && <span className="place-direction">{placeDirection}</span>}
        <p title={`${pack.date} · Day ${day} · ${timeLabel(obs.clock)}`}>
          {!phone && <span className="place-region">{institutionRoom ? runtime.engine.placeOf(p.pos.space)?.name : floorBadge ? floorBadge.sub : regionLabel}</span>}
          <em
            className={`season season-${season.id}`}
            style={{ ["--season" as string]: season.color }}
          >
            {season.label}
          </em>
          <small title={tradeLine && [tradeLine.text, tradeLine.title].filter(Boolean).join("\n")}>{landscape}</small>
        </p>
      </div>
      <WeatherPanel
        bare={!phone}
        weather={weather}
        lighting={lighting}
        period={period}
        clock={timeLabel(obs.clock)}
        day={day}
        onLook={lookUp}
      />
    </>
  );
  const minimapHighlight = useMemo(() => {
    if (!preview) return undefined;
    const pos = preview.pos.space === "outside"
      ? preview.pos
      : runtime.engine.placeOf(preview.pos.space)?.entrance ?? preview.pos;
    const from = p.pos.space === "outside"
      ? p.pos
      : runtime.engine.placeOf(p.pos.space)?.entrance ?? p.pos;
    const dx = pos.x - from.x, dy = pos.y - from.y;
    const meters = Math.round(Math.hypot(dx, dy) * 2);
    const dirs = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];
    const dir = dirs[(Math.round((Math.atan2(dy, dx) * 4) / Math.PI) + 8) % 8];
    const mins = Math.round(meters / 80);
    const detail = meters < 6 ? "Here" : mins >= 1 ? `${meters} m ${dir} · ~${mins}m` : `${meters} m ${dir}`;
    return { pos, label: preview.label, detail };
  }, [preview, p.pos, runtime]);
  const promptHints = useMemo(
    () => (active ? narratorPrompts(runtime.engine, weather.condition) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active, runtime, obs.manifest.seed, p.pos.space, voyage?.landed, Math.round(p.pos.x / 6), Math.round(p.pos.y / 6), weather.condition, Math.floor(obs.clock / 3600)],
  );
  useEffect(() => {
    if (!active || promptHints.length < 2 || command || narratorOpen || modal) return;
    const id = window.setInterval(() => setPromptIdx((i) => (i + 1) % promptHints.length), 8500);
    return () => window.clearInterval(id);
  }, [active, promptHints.length, command, narratorOpen, modal]);
  const activePrompt = promptHints.length ? promptHints[promptIdx % promptHints.length] : undefined;
  const timeControl = (
    <div className="time-control">
      {pack.setting && (
        <button className="time-step" aria-label="A century earlier" data-tip="A century earlier" onClick={() => openTime(-100)}>
          <ChevronLeft size={16} />
        </button>
      )}
      <button className="time-pill" onClick={() => openTime(0)} data-tip={pack.setting ? "Change place or time" : "Change your world"}>
        <TimeHistory size={15} />
        <strong title={here ?? pack.name}>{here ?? countryPlace?.[2] ?? pack.name}</strong>
        <i className="time-sep" aria-hidden="true" />
        <span className="time-year">{pack.date}</span>
        <span className="time-ruler" aria-hidden="true" />
      </button>
      {pack.setting && (
        <button className="time-step" aria-label="A century later" data-tip="A century later" onClick={() => openTime(100)}>
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
  const appRoot = useRef<HTMLDivElement>(null);
  useWalkingMark(appRoot, newUi ? () => worldScene()?.walking : undefined);
  const targetName = (id: string) => runtime.engine.state.actors.find((a) => a.id === id && a.kind === "human")?.name;
  /** Over its target the New interface has said who, so the prompt need only say what. */
  const verbLabel = (label: string, target?: string) => (newUi && target ? shortVerb(label, targetName(target)) : label);
  const verbTarget = (verb?: Verb) => verb && (verb.actor ?? verb.command?.target ?? verb.over);
  // The touch buttons say what F and E do.
  const primaryPrompt = !touch && verbs.primary && (
    <KeyPrompt
      key={verbs.primary.label}
      code="KeyF"
      letter="F"
      holdable={newUi && verbs.primary.kind === "work"}
      label={verbLabel(verbs.primary.label, verbTarget(verbs.primary))}
      kind={verbs.primary.kind}
      hold={verbs.primary.kind === "work" ? runtime.workHold : undefined}
      onClick={() => runVerb("primary")}
    />
  );
  const tradePrompt = trader && (
    <KeyPrompt
      key={`trade-${trader.id}`}
      code="KeyT"
      letter="T"
      label={verbLabel(`${trader.pos.space !== "outside" && runtime.engine.interiorOf(trader.pos.space)?.params.program === "serve" ? "Order from" : "Trade with"} ${trader.name.split(" ")[0]}`, trader.id)}
      kind="trade"
      onClick={() => openShop(trader.id)}
    />
  );
  const alternatePrompt = !touch && verbs.alternate && (
    <KeyPrompt
      key={verbs.alternate.label}
      code="KeyE"
      letter="E"
      label={verbLabel(verbs.alternate.label, verbTarget(verbs.alternate))}
      className={verbs.alternate.kind === "pickup" && verbs.alternate.label.startsWith("Steal ") ? "theft-prompt" : undefined}
      kind={verbs.alternate.kind}
      onClick={() => runVerb("alternate")}
    />
  );
  const first = leading(verbs.primary, verbs.alternate);
  const main = primaryPrompt && { target: verbTarget(verbs.primary), node: primaryPrompt };
  const other = alternatePrompt && { target: verbTarget(verbs.alternate), node: alternatePrompt };
  const prompts = newUi ? groupPrompts([
    ...(first === verbs.alternate ? [other, main] : [main, other]),
    tradePrompt && { target: trader?.id, node: tradePrompt },
  ]) : undefined;
  const busy = !!card || (covered && !runtime.workInProgress);
  const smallMap = active && (!here || areaMap) && (areaMap ? <AreaMap map={areaMap} /> :
    <Minimap runtime={runtime} regional={mapRegion} route={guide?.pos.space === "outside" ? guide.pos : undefined} highlight={minimapHighlight} />);
  return (
    <div ref={appRoot} className={`app ${!sidebar ? "sidebar-hidden" : ""}`}
      data-visual-style={diorama ? "diorama" : undefined}
      data-interface={newUi ? "new" : undefined}
      data-hud={diorama && !newUi ? "toy" : undefined}
      data-busy={busy || undefined}
      data-world-input-blocked={touchBlocked || undefined}
      data-phone-overlay={phone && (sheetOpen ? "sheet" : restOpen ? "rest" : narratorOpen ? "narrator" : undefined)}>
      {!phone && !below && !voyage && <SkyScene className="topbar-sky" weather={weather} lighting={lighting} />}
      {FontPicker && (
        <Suspense fallback={null}>
          <FontPicker />
        </Suspense>
      )}
      {characterOpen && (
        <Suspense fallback={<div data-modal="true">Loading characters…</div>}>
          <CharacterLab
            runtime={runtime}
            onClose={() => setCharacterOpen(false)}
          />
        </Suspense>
      )}
      {portraitOpen && (
        <Suspense fallback={<div data-modal="true">Loading portraits…</div>}>
          <PortraitLab
            runtime={runtime}
            onClose={() => setPortraitOpen(false)}
          />
        </Suspense>
      )}
      {modal !== "world" && (p.dead ? <DeathCard runtime={runtime} onClose={openWorld} /> : <SetbackCard setback={runtime.engine.setback} dismissed={dismissedSetback} onDismiss={(serial) => setSetbackAck({ engine: runtime.engine, serial })} />)}
      <header className={`topbar${phone ? "" : " desktop-topbar"}`} inert={!!modal || audioOpen || setbackOpen || !!p.dead || card?.kind === "title" || card?.kind === "ending"}>
        {phone ? (
          <button
            className="icon-button brand-menu"
            aria-label="Open character panel"
            onClick={() => {
              setSidebar(true);
              setSheetSnap(sheetOpen ? "peek" : "half");
            }}
          >
            <Menu size={20} />
          </button>
        ) : (
          <div className="brand">
            <Compass size={24} />
            <img
              src="/brand/uhs-wordmark.png"
              alt="Universal History Simulator"
              width="1129"
              height="102"
            />
          </div>
        )}
        {!phone && !newUi && timeControl}
        {phone && <button
          className="world-selector"
          onClick={() => { setModal(runtime.engine.world.pack.setting ? "time" : "world"); setError(""); }}
          title={runtime.engine.world.pack.setting ? "Travel through time — forward or backward" : "Change your world"}
        >
          <span>
            <strong>{here ?? pack.name}</strong>
            <small>
              <b className="time-year">{pack.date}</b>
              <em>
                {" "}
                <i aria-hidden="true">·</i> {here ? timeLabel(obs.clock) : period}
              </em>
            </small>
          </span>
          <TimeHistory size={15} />
        </button>}
        <div className="header-actions" ref={headerActions}>
          {phone && (
            <button
              className="topbar-avatar"
              aria-label={`Open ${p.name}'s profile`}
              onClick={() => openCharacter(p.id)}
            >
              <CharacterSprite
                appearance={runtime.appearanceFor(p)}
                age={p.age}
                portrait
                motion="player"
              />
              <i aria-hidden="true" />
            </button>
          )}
          <button
            className="icon-button"
            aria-label="Audio studio"
            data-tip="Audio · ⌘1"
            onClick={() => {
              runtime.stop();
              setModal(null);
              setAudioOpen(true);
            }}
          >
            <Music2 size={19} />
          </button>
          <button
            aria-label="Notebook"
            data-tip="Notebook · N"
            className="icon-button"
            onClick={() => setModal("notebook")}
          >
            <NotebookPen size={19} />
          </button>
          {!phone && obs.manifest.setting && (
            <button
              aria-label={linkStatus || "Copy link to this start"}
              data-tip={linkStatus || "Copy link"}
              className="icon-button"
              onClick={copyStartLink}
            >
              {linkStatus === "Link copied" ? <Check size={19} /> : <Link2 size={19} />}
            </button>
          )}
          <button
            aria-label="Settings"
            data-tip="Settings"
            className="icon-button"
            onClick={() => setModal("settings")}
          >
            <Settings size={19} />
          </button>
          <i className="header-divider" aria-hidden="true" />
          <button className="quiet-button new-world" aria-label="New world" data-tip="New world" onClick={openWorld}>
            <BookOpen size={16} /> <span>New</span>
          </button>
          <a
            className="quiet-button donate"
            aria-label="Donate"
            data-tip="Donate"
            href="https://buy.stripe.com/5kQaEXfJLgRGbqrf1L4F201"
            target="_blank"
            rel="noreferrer"
          >
            <Heart size={15} /> {phone && "Donate"}
          </a>
        </div>
      </header>
      <main className="workspace" inert={(!!modal && modal !== "dialogue") || audioOpen || setbackOpen || !!p.dead || card?.kind === "title" || card?.kind === "ending"}>
        <section className="world-pane">
          {phone && (sheetOpen || restOpen || narratorOpen) && (
            <button className="phone-panel-dismiss" aria-label="Close open panel"
              onClick={() => { setSidebar(false); setRestOpen(false); setNarratorOpen(false); }} />
          )}
          <div
            className="game-container"
            ref={mount}
            aria-label="Playable historical world. WASD or arrows to walk, Shift to run, Space to jump. Hold Space to charge a longer jump; jumping while running clears an extra tile (two to four). F does the action shown on screen — talk, pick up, swing, throw or climb. E does the second action shown, such as putting down what you hold. Up a tree or on a wall, Space with a direction jumps down that side."
            tabIndex={0}
          />
          {diorama && !newUi && <DioramaHud runtime={runtime} onBag={() => { runtime.select(); setSideTab("inventory"); setSidebar(true); if (phone) setSheetSnap("half"); }} onMap={() => setModal("map")} />}
          {prompts && !busy && <WorldPrompts scene={worldScene} over={prompts.over} lead={prompts.lead} nameOf={targetName} zoom={view.zoom} />}
          {mapHost && smallMap && createPortal(smallMap, mapHost)}
          {newUi && smallMap && !sidebar && (
            <button ref={dockMap} className="round-map" aria-label="Open the map" onClick={() => setModal("map")}>
              <kbd>M</kbd>
            </button>
          )}
          {newUi && (
            <nav className="corner-actions" aria-label="Quick access" hidden={sidebar || busy}>
              <button onClick={() => { setSideTab("today"); foldPanel(true); }}>Today</button>
              <button onClick={() => { setSideTab("inventory"); foldPanel(true); }}>Inventory</button>
              <button aria-label="Settings" onClick={() => setModal("settings")}><Settings size={16} /></button>
            </nav>
          )}
          <ReadingToast runtime={runtime} look={newUi ? "new" : storyLook} solid={newUi && diorama} heard={!active || covered || touchBlocked || p.dead || gamingOpen || runtime.passing || runtime.held ? undefined : reading} />
          {card && !covered && (
            <PlotCard
              runtime={runtime}
              card={card}
              look={storyLook}
              fresh={newUi}
              solid={newUi && diorama}
              onLook={lookAt}
              onAnswer={(id, line) => openDialogue(id, undefined, line)}
              onClose={() => setCard(undefined)}
            />
          )}
          {modal === "dialogue" && dialogueActorId && (
            <DialogueModal
              key={`${dialogueActorId}:${situation ?? ""}`}
              runtime={runtime}
              actorId={dialogueActorId}
              situation={situation}
              said={said}
              look={newUi ? "new" : storyLook}
              solid={newUi && diorama}
              onClose={() => {
                setModal(null);
                setDialogueActorId(null);
              }}
              onTrade={() => {
                setDialogueActorId(null);
                openShop(dialogueActorId);
              }}
            />
          )}
          {graphicsOpen && (
            <Suspense fallback={null}>
            <LiveGraphicsPanel
              settings={liveGraphics}
              zoom={view.zoom}
              onChange={updateLiveGraphics}
              onZoom={(zoom) => runtime.setZoom(zoom)}
              onClose={() => setGraphicsOpen(false)}
              onReset={resetLiveGraphics}
              onAddAnimal={(species, state: FaunaState, count) =>
                (
                  game.current?.scene.getScene("world") as
                    | WorldScene
                    | undefined
                )?.addTestFauna(species, state, count) ?? 0
              }
              onClearAnimals={() =>
                (
                  game.current?.scene.getScene("world") as
                    | WorldScene
                    | undefined
                )?.clearTestFauna()
              }
            />
            </Suspense>
          )}
          {combatOpen && (
            <Suspense fallback={null}>
            <CombatTestPanel
              onSpawn={(species, count, tier) =>
                runtime.devSpawnFauna(species, count, tier)
              }
              onClear={() => runtime.devClearFauna()}
              onArm={(prop) => runtime.devArm(prop)}
              onHeal={() => runtime.devHeal()}
              onClose={() => setCombatOpen(false)}
            />
            </Suspense>
          )}
          {skillTestOpen && (
            <Suspense fallback={null}>
            <SkillTestPanel
              engine={runtime.engine}
              onChange={() => runtime.emit()}
              onClose={() => setSkillTestOpen(false)}
            />
            </Suspense>
          )}
          {!phone && <SkillToast
            gains={runtime.engine.skillGains}
            onOpen={() => setSky({})}
          />}
          {sky && (
            <SkillSky
              skills={runtime.engine.skills()}
              known={known}
              pending={pending}
              who={{ name: runtime.engine.state.player.name, role: runtime.engine.state.player.role }}
              place={runtime.engine.world.pack.setting}
              start={sky}
              onLearn={(technique) => runtime.command({ type: "learn", technique })}
              onClose={() => setSky(undefined)}
            />
          )}
          {nightSky && (
            <Suspense fallback={null}>
              <NightSky runtime={runtime} clock={obs.clock} weather={weather} onClose={() => setNightSky(false)} />
            </Suspense>
          )}
          {task && (
            <Suspense fallback={null}>
            <TaskSky
              runtime={runtime}
              start={task}
              onAim={actOnAim}
              onClose={() => setTask(undefined)}
              onPin={(id) => setAimGoal((was) => (was === id ? undefined : id))}
              pinned={aimGoal}
            />
            </Suspense>
          )}
          <BagFlights
            inventory={p.inventory}
            world={obs.manifest.seed}
            from={mount}
            bag={newUi && !sidebar ? face : bagButton}
            fallback={sheetSummary}
            sprite={(item) => runtime.item(item)?.sprite}
            onGain={() => setSideTab("inventory")}
            slot={(item) => document.querySelector<HTMLElement>(`.inventory-list [data-item="${CSS.escape(item)}"]`)}
          />
          {bedtime && baby && (
            <SettleScene baby={baby} appearance={runtime.appearanceFor(p)} culture={runtime.engine.world.pack.setting?.culture}
              onDone={(quality) => {
                setBedtime(undefined);
                runtime.command({ type: "settle", quality });
                bedtime.go();
              }} />
          )}
          <TouchControls
            enabled={!touchBlocked}
            scene={() =>
              game.current?.scene.getScene("world") as WorldScene | undefined
            }
            primary={verbs.primary}
            alternate={verbs.alternate}
            holding={!!(p.held || p.heldItem)}
            onPrimaryDown={() => runVerb("primary", true)}
            // The controls hide while each stage runs; that must not end a tapped-on workday.
            onPrimaryUp={() => verbs.primary?.kind !== "work" && runtime.releaseCharge()}
            onAlternate={() => runVerb("alternate")}
            working={runtime.workHold !== undefined}
            onWork={() => runtime.toggleWork()}
            tend={tend?.label}
            onTend={() => runtime.tend()}
            onExchange={atExchange ? ()=>setModal("exchange") : undefined}
          />
          <div className="world-status">
            {phone && <Vitals compact
              engine={runtime.engine}
              onCare={(command) => runtime.command(command)}
              health={p.health ?? 100}
              injury={p.injury}
              clock={obs.clock}
            />}
            {phone && active && (!here || areaMap) && (
              <button
                className="world-minimap"
                aria-label="Open regional map"
                onClick={() => setModal("map")}
              >
                {smallMap}
                <span className="minimap-expand" aria-hidden="true"><Maximize2 size={12} /> Map</span>
              </button>
            )}
            {phone && (decision ? !sheetOpen && <button className="opening-shortcut" onClick={() => {
              runtime.select();
              setSideTab("today");
              setSidebar(true);
              setSheetSnap("full");
            }}>Decide what to do →</button> : workCard)}
            <div className="hud-top">
            <Toasts actionFor={event => {
              const hit = event.interaction;
              if (covered || (hit?.kind !== "wares" && hit?.kind !== "warning" && hit?.kind !== "game")) return;
              const engine = runtime.engine, actor = engine.state.actors.find(a => a.id === hit.actor);
              if (!actor) return;
              if (hit.kind === "game") {
                if (actor.errand?.label !== actor.activity || !actor.errand.face) return;
                const at = actor.errand.face;
                return Math.hypot(at.x - p.pos.x, at.y - p.pos.y) <= 2.5 ? { label: "Join", run: sitDown } : { label: "Locate", run: () => runtime.setGuide({ ...at, space: "outside", label: actor.activity }) };
              }
              if (hit.kind === "warning") {
                if (engine.canAnswerWarning(actor)) return { label: "Answer", run: () => openDialogue(actor.id) };
                return;
              }
              if (hit.kind !== "wares" || actor.trust < 0 || !engine.withinEarshot(actor, 8) || !engine.shopOf(actor.id)?.stock[hit.item]) return;
              if (distance(actor.pos, p.pos) > 2.5) return { label: "Locate", run: () => runtime.setGuide({ ...actor.pos, label: actor.name }) };
              return { label: "Trade", run: () => {
                setShopWith({ id: actor.id, item: hit.item });
                setModal("shop");
              } };
            }} onHistory={() => {
              runtime.select();
              setSideTab("today"); setSidebar(true);
              if (phone) setSheetSnap("half");
              requestAnimationFrame(() => {
                const heading = document.querySelector<HTMLElement>(".today-head");
                heading?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
                heading?.focus({ preventScroll: true });
              });
            }} space={p.pos.space} home={runtime.engine.state.households?.find((h) => h.members.includes(p.id))?.residence} events={obs.events} omit={[view.notice, runtime.engine.lastChoice?.line]} />
            {(runtime.workInProgress || view.notice || view.running) && (
              <div className="world-notice" data-walking={view.running && !runtime.workInProgress || undefined} role="status">
                {runtime.workInProgress ? "Working…" : view.running ? <><Footprints size={13} /><span>Walking…</span><button onClick={() => runtime.stop()}><Pause size={11} /> Stop</button></> : view.notice}
              </div>
            )}
            {borderHint && <div className="world-notice border-hint" role="status" aria-label="Map travel">{borderHint}</div>}
            {runtime.passing && (
              <div className="time-passing" aria-hidden="true">
                {(runtime.displayClock() / 3600) % 24 >= 6 && (runtime.displayClock() / 3600) % 24 < 19 ? <Sun size={14} /> : <Moon size={14} />}
                <span>{timeLabel(runtime.displayClock())}</span>
              </div>
            )}
            </div>
          </div>
          <div className="map-controls">
            <button
              aria-label="Zoom out"
              data-tip="Zoom out"
              onClick={() => runtime.stepZoom(-1)}
              disabled={view.zoom <= ZOOM_STEPS[0]}
            >
              <Minus size={17} />
            </button>
            <span>{formatZoom(view.zoom)}×</span>
            <button
              aria-label="Zoom in"
              data-tip="Zoom in"
              onClick={() => runtime.stepZoom(1)}
              disabled={view.zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
            >
              <Plus size={17} />
            </button>
            {diorama && ([["left", 1, "Z", RotateCcw], ["right", -1, "C", RotateCw]] as const).map(([side, way, key, Icon]) => (
              <button key={side} className="diorama-control" aria-label={`Turn the camera ${side}`} data-tip={`Turn ${side} (${key})`} onClick={() => dioramaView.current?.turn(way)}>
                <Icon size={16} />
              </button>
            ))}
            {diorama && !phone && (
              <button className="diorama-control" aria-label="Free camera" aria-pressed={liveGraphics.freeCamera} data-tip="Free camera (V)" onClick={() => updateLiveGraphics({ freeCamera: !liveGraphics.freeCamera })}>
                <Move size={16} />
              </button>
            )}
            <button
              aria-label="Toggle character panel"
              data-tip="Panel"
              onClick={toggleCharacterPanel}
            >
              <PanelRightClose size={17} />
            </button>
          </div>
          <div className="location-label">
            <Compass size={13} />
            {p.pos.space === "outside"
              ? `${p.pos.x * 2} m E · ${-p.pos.y * 2} m N`
              : floorBadge
                ? `${floorBadge.title} · ${floorBadge.sub}`
                : roomAt(runtime.engine.interiorOf(p.pos.space), p.pos.x, p.pos.y)?.label ?? runtime.engine.placeOf(p.pos.space)?.name ?? "Interior"}
          </div>
          {view.replay && (
            <div className="replay-bar">
              <button
                aria-label={
                  view.replay.playing ? "Pause replay" : "Play replay"
                }
                onClick={() => runtime.toggleReplay()}
              >
                {view.replay.playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                aria-label="Next recorded action"
                onClick={() => runtime.stepReplay()}
              >
                <SkipForward size={16} />
              </button>
              <input
                aria-label="Replay position"
                type="range"
                min={0}
                max={view.replay.total}
                value={view.replay.index}
                onChange={(e) => runtime.seekReplay(Number(e.target.value))}
              />
              <span>
                {view.replay.index} / {view.replay.total}
              </span>
              <button onClick={() => runtime.branchReplay()}>
                Continue from here <ArrowRight size={14} />
              </button>
            </div>
          )}
          <NarratorPanel
            anchor={commandForm}
            open={narratorOpen && !modal}
            busy={narratorBusy}
            asked={narratorAsked}
            error={narratorError}
            last={runtime.engine.state.narration?.at(-1)}
            suggestions={promptHints.slice(0, 3)}
            onPick={(text) => { void say(text); }}
            onClose={() => setNarratorOpen(false)}
            onLog={() => setModal("narration")}
          />
          <footer
            className={`bottom-bar${phone ? "" : " desktop-bottom-bar"}`}
            ref={measureBar}
          >
            {p.riding && <MountHud runtime={runtime} />}
            {p.drivingVehicle && <CarHud runtime={runtime} />}
            {!phone && (
              <div className="prop-prompts" data-testid="prop-prompts">
                {obs.manifest.content === 1 && (
                  <span>
                    This saved world retains legacy props. Start a new world for
                    interactive props.
                  </span>
                )}
                {verbs.held && <span className="prompt-note">Holding <b>{verbs.held.name}</b></span>}
                {prompts ? prompts.loose : primaryPrompt}
                {p.heldItem === "bow"
                  ? <span>Click · Shoot, hold to draw harder · {p.inventory.arrow ?? 0} arrows</span>
                  : p.heldItem === "sling"
                  ? <span>Click · Hold to whirl, release to let fly · {runtime.engine.ammo() ? "stones ready" : "no stones"}</span>
                  : p.heldItem === "hawk"
                  ? <span>Click · Cast off the hawk at a bird or a hare</span>
                  : p.heldItem && launchers[p.heldItem]
                  ? <span>Click · Shoot · {p.inventory[launchers[p.heldItem].ammo] ?? 0} {runtime.engine.items[launchers[p.heldItem].ammo].name.toLowerCase()}</span>
                  : p.heldItem === "throwing-stick" || p.heldItem === "harpoon"
                  ? <span>Click · Throw, hold to aim</span>
                  : (p.held || p.heldItem) && <span className="prompt-note"><kbd>X</kbd> Throw, hold to aim</span>}
                {!prompts && tradePrompt}
                {atExchange && <KeyPrompt code="KeyG" letter="G" label={atExchange.kind==="beurs" ? "Trade on the Beurs" : "Trade at market"} kind="trade" onClick={()=>setModal("exchange")}/>}
                {(tableHere ?? streetGame) && (
                  <KeyPrompt key="table" code="KeyG" letter="G" label={tableHere ? `Sit down to ${tableHere.game.title.toLowerCase()}` : "Join the game"} kind="trade" onClick={sitDown} />
                )}
                {innHere && !innHere.checkedIn && (
                  innHere.canAffordRoom ? (
                    <>
                      <KeyPrompt
                        key="inn-stay"
                        code="KeyL"
                        letter="L"
                        label={`Stay · ${innHere.terms.roomLabel}`}
                        kind="trade"
                        onClick={() => runtime.command({ type: "lodge", place: p.pos.space, sleep: true })}
                      />
                      {!innHere.terms.mealIncluded && innHere.canAffordMeal && (
                        <KeyPrompt
                          key="inn-supper"
                          code="KeyK"
                          letter="K"
                          label={`Supper · ${innHere.terms.mealLabel}`}
                          kind="trade"
                          onClick={() => runtime.command({ type: "lodge", place: p.pos.space, meal: true, sleep: true })}
                        />
                      )}
                    </>
                  ) : (
                    <span className="prompt-note">Room is {innHere.terms.roomLabel}</span>
                  )
                )}
                {innHere && innHere.checkedIn && (
                  <>
                    <span className="prompt-note">{innHere.room ?? "Lodged"} · paid until morning</span>
                    <KeyPrompt
                      key="inn-sleep"
                      code="KeyL"
                      letter="L"
                      label="Sleep until morning"
                      kind="trade"
                      onClick={() => runtime.command({ type: "sleep", seconds: runtime.engine.untilMorning() })}
                    />
                  </>
                )}
                {tend ? (
                  <KeyPrompt key={tend.label} code="KeyB" letter="B" label={tend.label} kind={baby!.mood === "crying" ? "tend-urgent" : "tend"}
                    onClick={() => runtime.tend()} />
                ) : baby && (
                  <span className="prompt-note" data-testid="baby-note">
                    {baby.with === "player"
                      ? `${baby.name} is ${baby.mood === "asleep" ? "asleep" : "awake and watching"}`
                      : `${baby.name} is with ${runtime.engine.state.actors.find((a) => a.id === baby.with)?.name.split(" ")[0] ?? "someone"}`}
                  </span>
                )}
                {!prompts && alternatePrompt}
              </div>
            )}
            <div className="quick-actions">
              {!newUi && <button onClick={talkToNearest} aria-label="Talk" data-tip={`Talk · ${speaker ? "Enter" : "Q"}`}>
                <MessageCircle size={17} />
                <span>Talk</span>
                <kbd data-wide={speaker ? true : undefined}>{speaker ? "Enter" : "Q"}</kbd>
              </button>}
              <button onClick={inspectNearest} aria-label="Inspect" data-tip="Inspect · R">
                <Search size={19} />
                <span>Inspect</span>
                <kbd>R</kbd>
              </button>
              {!phone && !newUi && <button onClick={() => setModal("map")} aria-label="Travel" data-tip="Travel · M">
                <MapIcon size={17} />
                <span>Travel</span>
                <kbd>M</kbd>
              </button>}
              <button onClick={() => setMaking({})} aria-label="Make something" data-tip="Make something">
                <Hammer size={17} />
                <span>Make</span>
              </button>
              <div className="rest-menu" ref={restMenu}>
                {restOpen && (
                  <div className="rest-options" role="menu">
                    {innHere && !innHere.checkedIn && (
                      <button
                        role="menuitem"
                        disabled={!innHere.canAffordRoom}
                        onClick={() => {
                          setRestOpen(false);
                          runtime.command({ type: "lodge", place: p.pos.space });
                        }}
                      >
                        Take a room
                        <small>{innHere.terms.roomLabel}</small>
                      </button>
                    )}
                    {REST_OPTIONS.map((option) => {
                      const seconds = option.seconds(runtime);
                      return (
                        <button
                          key={option.label}
                          role="menuitem"
                          onClick={() => {
                            setRestOpen(false);
                            runtime.command({ type: "sleep", seconds });
                          }}
                        >
                          {option.label}
                          <small>{Math.max(1, Math.round(seconds / 3600))} h</small>
                        </button>
                      );
                    })}
                    {!p.dead && (
                      <button role="menuitem" onClick={() => { setRestOpen(false); runtime.toPrivy(); }}>
                        Go to the privy
                      </button>
                    )}
                    {!p.dead && runtime.engine.world.pack.setting && (
                      <button role="menuitem" onClick={() => { setRestOpen(false); setYearsToEnd(false); setModal("years"); }}>
                        Let the years pass
                      </button>
                    )}
                  </div>
                )}
                <button
                  aria-label="Rest"
                  data-tip="Rest"
                  aria-haspopup="menu"
                  aria-expanded={restOpen}
                  onClick={() => { setNarratorOpen(false); setRestOpen((open) => !open); }}
                >
                  <Hourglass size={17} />
                  <span>Rest</span>
                </button>
              </div>
              {phone && (
                <button
                  className="narrator-tab"
                  aria-label="Narration"
                  aria-expanded={narratorOpen}
                  data-unread={runtime.engine.state.narration?.length ? true : undefined}
                  onClick={() => { setRestOpen(false); setNarratorOpen((open) => !open); }}
                >
                  <ScrollText size={17} />
                  <span>Act</span>
                </button>
              )}
            </div>
            <form
              ref={commandForm}
              className="command-input"
              onSubmit={(e) => {
                e.preventDefault();
                void say();
              }}
            >
              <input
                aria-label="Action command"
                value={command}
                disabled={narratorBusy}
                onChange={(e) => setCommand(e.target.value)}
                onFocus={() => { setRestOpen(false); setNarratorOpen(true); }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setNarratorOpen(false);
                  if (e.key === "Tab" && !command && activePrompt) {
                    e.preventDefault();
                    setCommand(activePrompt);
                  }
                }}
                placeholder={activePrompt ? `${activePrompt}…` : "What do you want to do?"}
                title={activePrompt ? `Press Tab to fill: "${activePrompt}"` : undefined}
              />
              <button aria-label="Tell the narrator" disabled={narratorBusy}>
                <ArrowRight size={19} />
              </button>
            </form>
            <div className="keyboard-hint" data-shown={hintsShown || undefined} aria-hidden={!hintsShown}>
              <span>
                <kbd>W</kbd>
                <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd> Walk
              </span>
              <span>
                <kbd>Shift</kbd> Run
              </span>
              <span title="Tap to jump; hold to charge. A running jump clears an extra tile.">
                <kbd>Space</kbd> Jump
              </span>
              <span title="F does the action named on screen.">
                <kbd>F</kbd> Act
              </span>
              <span title="E does the second action named on screen.">
                <kbd>E</kbd> Alt
              </span>
              <span>
                <kbd>M</kbd> Map
              </span>
              {diorama && (
                <span className="diorama-control" title="Z and C turn the camera. V lets you drag it.">
                  <kbd>Z</kbd>
                  <kbd>C</kbd> Turn
                </span>
              )}
            </div>
            <button
              className="hints-toggle"
              aria-label="Show controls"
              aria-pressed={hintsOn}
              onClick={() => setHintsOn((on) => !on)}
            >
              <CircleHelp size={19} />
            </button>
          </footer>
        </section>
        <aside className="sidebar" data-sheet-snap={sheetSnap} inert={newUi && !sidebar}>
          {newUi && <CornerBar runtime={runtime} place={here ?? institutionRoom ?? floorBadge?.title ?? placeTitle} weather={weather} lighting={lighting} />}
          <div className="phone-sheet-header">
          <button
            className="mobile-sheet-grabber"
            aria-label={
              sheetSnap === "full"
                ? "Collapse character panel"
                : "Expand character panel"
            }
            onPointerDown={onSheetPointerDown}
            onPointerUp={onSheetPointerUp}
            onPointerCancel={() => { sheetPointerStart.current = null; }}
          >
            <span />
          </button>
          {phone && <button className="phone-sheet-close" aria-label="Close character panel" onClick={() => setSidebar(false)}><X size={20} /></button>}
          </div>
          <button
            ref={sheetSummary}
            className="mobile-sheet-summary"
            aria-label="Expand character panel"
            onClick={() => setSheetSnap("half")}
          >
            <CharacterSprite appearance={runtime.appearanceFor(p)} />
            <span>
              <strong>{p.name}</strong>
              <small>
                {p.role} · {here ?? `${period.toLowerCase()}, ${season.label.toLowerCase()}`}
              </small>
            </span>
            <ChevronDown aria-hidden="true" />
          </button>
          <section className="sky-card frame">
            {phone && (!here || sideTab !== "today" || selection) && locationWeather}
            <button
              className="character"
              aria-label={`Open ${p.name}'s profile`}
              onClick={() => openCharacter(p.id)}
            >
              <span className="character-cue" aria-hidden="true">Profile ↗</span>
              <div className={eminent ? "portrait eminent" : "portrait"} title={eminent ? "Of the elite" : undefined}>
                <CharacterSprite
                  appearance={runtime.appearanceFor(p)}
                  age={p.age}
                  portrait
                  motion="player"
                />
              </div>
              <div>
                <h1 data-long={newUi && p.name.length > 16 ? "" : undefined} title={p.name}>{p.name}</h1>
                <div className="role">
                  {p.role}
                  {playerSex === "female" && (
                    <i className="sex female" title="Female">
                      ♀
                    </i>
                  )}
                  {playerSex === "male" && (
                    <i className="sex male" title="Male">
                      ♂
                    </i>
                  )}
                  {p.age !== undefined && <span> · {p.age}</span>}
                </div>
                {pack.setting && (
                  <span className="condition">
                    {fitOutlook(
                      outlookOf(obs.manifest.seed, p, pack.setting).stances.map(
                        shortLabel,
                      ),
                    )}
                  </span>
                )}
                {p.stats && (
                  <span className="traits">
                    {fitTraits(describeStats(p.stats)) || "unremarkable"}
                  </span>
                )}
                {(pack.currency ||
                  !p.origin ||
                  (p.inventory.coin ?? 0) > 0) && (
                  <div className="wealth">
                    <Sprite
                      name={
                        pack.currency || (p.inventory.coin ?? 0) > 0
                          ? "coin"
                          : "obsidian"
                      }
                      scale={1}
                    />
                    <span>
                      {pack.currency || (p.inventory.coin ?? 0) > 0
                        ? pack.setting ? amountIn(pack.setting, p.inventory.coin ?? 0, true) : `${p.inventory.coin ?? 0} coins`
                        : `${p.inventory.obsidian ?? 0} obsidian flakes`}
                    </span>
                  </div>
                )}
              </div>
            </button>
            {!phone && <Vitals
              hearts={newUi ? <Hearts health={p.health ?? 100} className="corner-hearts" /> : undefined}
              engine={runtime.engine}
              onCare={(command) => runtime.command(command)}
              health={p.health ?? 100}
              injury={p.injury}
              clock={obs.clock}
            />}
          </section>
          {!phone && <section className="location-weather" data-institution={institutionRoom ? true : undefined}>{locationWeather}{newUi && timeControl}</section>}
          {(!here || areaMap) && <section className="region-section frame">
            <div className="section-heading">
              <h2>Map</h2>
              {!areaMap && <div className="map-switcher" role="group" aria-label="Map scale">
                <button
                  aria-pressed={!mapRegion}
                  onClick={() => setMapRegion(false)}
                >
                  Local
                </button>
                <button
                  aria-pressed={mapRegion}
                  onClick={() => setMapRegion(true)}
                >
                  Region
                </button>
              </div>}
              <button className="explore" onClick={() => setModal("map")}>
                Explore <ArrowRight size={13} />
              </button>
            </div>
            <button
              className="map-button"
              ref={newUi && sidebar ? dockMap : undefined}
              aria-label="Open regional map"
              onClick={() => setModal("map")}
            >
              {!phone && !newUi && smallMap}
              <span className="north">N ↑</span>
              {!minimapHighlight && <span className="map-open-cue" aria-hidden="true">Open map ↗</span>}
              <span className="map-scale" style={areaMap ? { display: "none" } : undefined}>
                <i />
                {mapRegion
                  ? `${(runtime.engine.world.regionExtent ?? 320) * 2} m`
                  : "220 m"}
              </span>
            </button>
            {guide && <div className="map-destination" role="status">
              <MapPin size={13} /><span>{guide.label ?? "Marked destination"}</span>
              <button aria-label="Clear destination" onClick={() => runtime.setGuide(undefined)}><X size={14} /></button>
            </div>}
          </section>}
          <section className="context-section frame">
            {selection ? (
              <>
                <div className="section-heading">
                  <span className="eyebrow">IN FOCUS</span>
                  <button
                    aria-label="Clear selection"
                    onClick={() => runtime.select()}
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="focus-card">
                  {focusActor?.kind === "human" ? (
                    <button className="focus-thumbnail portrait" data-mark={markOf(runtime.engine.state, focusActor.id)}
                      aria-label={`Open ${focusActor.name}’s profile`} onClick={() => openCharacter(focusActor.id)}>
                      <CharacterSprite
                        appearance={runtime.appearanceFor(focusActor)}
                        age={focusActor.age}
                        portrait
                        facing={npcFacing(focusActor.id)}
                      />
                    </button>
                  ) : focusCycle ? (
                    <div className="focus-thumbnail">
                      <CycleThumb look={focusCycle} />
                    </div>
                  ) : (
                    focusSprite && (
                      <div className="focus-thumbnail">
                        <Sprite name={focusSprite} scale={1} maxSize={78} />
                      </div>
                    )
                  )}
                  <div>
                    <h2>{selection.name}</h2>
                    {selection.brief ? (
                      <div className="brief">
                        {[selection.brief.identity, selection.brief.moment].map(
                          (line, l) => (
                            <p key={l}>
                              {line.map((span, i) => (
                                <span key={i} className={span.tone}>
                                  {span.text}
                                </span>
                              ))}
                            </p>
                          ),
                        )}
                      </div>
                    ) : selection.description && (
                      <p>{selection.description}</p>
                    )}
                  </div>
                </div>
                {selection.latin && (
                  <WikiFocus
                    latin={selection.latin}
                    reopen={runtime.reselected}
                  />
                )}
                {selection.source && (
                  <div className="wiki-focus">
                    {selection.source.photo && (
                      <a className="evidence-link" href={selection.source.photo.url} target="_blank" rel="noreferrer">
                        {selection.source.photo.label} ↗
                      </a>
                    )}
                    <a className="evidence-link" href={selection.source.url} target="_blank" rel="noreferrer">
                      {selection.source.label} ↗
                    </a>
                  </div>
                )}
                {selection.exhibits && (
                  <div className="context-actions">
                    {selection.exhibits.map((exhibit) => (
                      <button className="action" key={exhibit.id} onClick={() => runtime.select(exhibit.id)}>
                        {exhibit.name}
                      </button>
                    ))}
                  </div>
                )}
                {distance(p.pos, selection.pos) > 2.5 && !selection.affordances.some((a) => a.approach) && (
                  <button
                    className="action primary"
                    onClick={() => runtime.approach(selection.id)}
                  >
                    <Footprints size={17} /> Walk closer
                  </button>
                )}
                {selection.inventory && (
                  <p data-testid="container-contents">
                    Contents:{" "}
                    {Object.entries(selection.inventory)
                      .filter(([, n]) => n! > 0)
                      .map(([id, n]) => `${n} ${runtime.item(id)!.name}`)
                      .join(", ") || "Empty"}
                  </p>
                )}
                {selectedShop && runtime.engine.tradeLine(selectedShop.actor.id) && (
                  <p className="trade-line">{runtime.engine.tradeLine(selectedShop.actor.id)}</p>
                )}
                <div className="context-actions">
                  {selectedShop && (
                    <button className="action" onClick={() => openShop(selectedShop.actor.id)}>
                      <ShoppingBag size={16} />
                      <span>Trade</span>
                      <ArrowRight size={13} />
                    </button>
                  )}
                  {selection.affordances.map((a, i) => (
                    <button
                      key={i}
                      className="action"
                      disabled={!a.enabled}
                      title={a.reason}
                      onClick={() => a.approach ? runtime.approach(selection.id, () => doAction(a.command)) : doAction(a.command)}
                    >
                      {a.command.type === "trade" ? (
                        <ShoppingBag size={16} />
                      ) : a.label.includes("Talk") ? (
                        <MessageCircle size={16} />
                      ) : (
                        <Hand size={16} />
                      )}
                      <span>{a.label}</span>
                      <ArrowRight size={13} />
                    </button>
                  ))}
                </div>
                {selection.claim && (
                  <button
                    className="evidence-link"
                    onClick={() => setModal("evidence")}
                  >
                    <BookOpen size={15} /> Historical context
                  </button>
                )}
                {selection.underground && selection.pos.space === "outside" && (
                  <Underground at={selection.underground} x={selection.pos.x} y={selection.pos.y} />
                )}
              </>
            ) : (
              <>
                <div className="side-tabs" role="tablist">
                  {(
                    [
                      ["around", "Nearby"],
                      ["inventory", "Inventory"],
                      ["skills", pending.length ? "Skills •" : "Skills"],
                      ["today", "Today"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      ref={id === "inventory" ? bagButton : id === "around" ? nearbyTab : undefined}
                      role="tab"
                      aria-selected={sideTab === id}
                      onClick={() => setSideTab(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {sideTab === "around" && (
                  <div className="nearby-list">
                    <div className="nearby-head">
                      <span>
                        {!nearby.length
                          ? ""
                          : nearbyAll
                          ? `${nearby.length} things`
                          : `${nearby.length} ${nearby.length === 1 ? "person" : "people"}`}
                      </span>
                      <button
                        aria-pressed={nearbyAll}
                        onClick={() => setNearbyAll((all) => !all)}
                      >
                        {nearbyAll ? "People only" : "Show everything"}
                      </button>
                    </div>
                    {nearby.map((t) => {
                      const actor =
                        t.kind === "person"
                          ? obs.actors.find((a) => a.id === t.id)
                          : undefined;
                      return (
                        <button
                          key={t.id ?? `${t.kind}:${t.name}`}
                          disabled={!t.id}
                          data-world-target={t.id}
                          onMouseEnter={() => previewThing(t.id)}
                          onMouseLeave={endPreview}
                          onFocus={() => previewThing(t.id)}
                          onBlur={endPreview}
                          data-mark={t.id ? markOf(runtime.engine.state, t.id) : undefined}
                          onClick={() => {
                            if (!t.id) return;
                            runtime.select(t.id);
                            if (actor) openCharacter(t.id);
                          }}
                        >
                          <span className="nearby-thumbnail">
                          {actor ? (
                            <CharacterSprite
                              appearance={runtime.appearanceFor(actor)}
                            />
                          ) : t.sprite ? (
                            <Sprite name={t.sprite} scale={1} maxSize={36} />
                          ) : (
                            <i className="nearby-blank" aria-hidden="true" />
                          )}
                          </span>
                          <span>
                            {t.count ? `${t.name} ×${t.count}` : t.name}
                            {t.detail && <small>{t.detail}</small>}
                          </span>
                          {t.id && <ChevronRight size={14} />}
                        </button>
                      );
                    })}
                    {nearby.length === 0 && (
                      <div className="sidebar-empty">
                        <Compass size={25} aria-hidden="true" />
                        <h3>{nearbyAll ? "A quiet stretch of the world" : "No one within earshot"}</h3>
                        <p>{nearbyAll ? "Nothing close enough to inspect. Keep walking, or choose a direction on the map." : "Walk a little farther, or look for useful things nearby."}</p>
                        <button onClick={() => nearbyAll ? setModal("map") : setNearbyAll(true)}>
                          {nearbyAll ? "Explore the map" : "Look for things nearby"}<ArrowRight size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {sideTab === "inventory" && (
                  <div className="nearby-list inventory-list">
                    {Object.values(p.inventory).filter((n) => n! > 0).length > 0 && (
                      <button className="make-open" onClick={() => setMaking({})}>
                        Make something
                      </button>
                    )}
                    {Object.entries(p.inventory)
                      .filter(([, n]) => n! > 0)
                      .map(([id, n]) => (
                        <button key={id} data-item={id} onClick={() => setInspecting(id)}>
                          <span className="inventory-well">
                            <ItemIcon
                              id={id}
                              sprite={runtime.item(id)!.sprite}
                              scale={2}
                            />
                          </span>
                          <span>
                            {runtime.item(id)!.name}
                            <small>{itemKind(runtime.item(id)!)}</small>
                          </span>
                          {n! > 1 && <b className="inventory-count">×{n}</b>}
                        </button>
                      ))}
                    {!Object.values(p.inventory).some((n) => n! > 0) && (
                      <div className="sidebar-empty">
                        <ShoppingBag size={25} aria-hidden="true" />
                        <h3>Travelling light</h3>
                        <p>Find useful objects nearby, or trade with someone you meet. Your supplies will appear here.</p>
                        <button onClick={() => { setNearbyAll(true); setSideTab("around"); nearbyTab.current?.focus(); }}>Look nearby<ArrowRight size={14} /></button>
                      </div>
                    )}
                  </div>
                )}
                {sideTab === "skills" && (
                  <SkillsPanel
                    skills={runtime.engine.skills()}
                    work={abilitiesOf(obs.manifest.seed, p).map((h) => ({ label: h.ability.label, rank: h.rank }))}
                    known={known}
                    pending={pending}
                    onOpen={(skill) => setSky({ skill })}
                  />
                )}
                {sideTab === "today" && (() => {
                  const pr = runtime.engine.state.complex?.kind === "prison" ? runtime.engine.state.complex : undefined;
                  const fug = !pr ? runtime.engine.state.fugitive : undefined;
                  const { openingDue, record } = runtime.engine.state;
                  const follow = day <= 2 && setting?.brief?.choices ? record?.find((r) => r.card === "opening:follow") : undefined;
                  const brief = day === 1 || openingDue || follow?.day === day - 1 ? setting?.brief : undefined;
                  const scene = brief?.hook ?? brief?.moment?.doing;
                  const first = brief?.choices && record?.find((r) => r.card === "opening");
                  const answered = follow ?? first;
                  const errand = decision && runtime.engine.openingErrand();
                  const branch = first && brief?.choices?.[first.choice];
                  const companion = scene && obs.actors.find((a) => a.kind === "human" && a.pos.space === p.pos.space &&
                    (brief?.moment?.with.includes(a.name) || brief?.kin?.some((k) => k.name === a.name) || brief?.figures?.some((f) => f.name === a.name)));
                  const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());
                  return (
                  <div className="today">
                    {phone && here && locationWeather}
                    {scene && (
                      <div className="today-scene">
                        {answered ? <div role="status">
                          <b>{follow ? follow.choice < 0 ? "Time ran out" : branch?.followUp.choices[follow.choice]?.label : branch?.label}</b>
                          <p>{answered.line}</p>
                        </div> : <p>{scene}</p>}
                        {decision ? <div className="opening-choices">
                          {openingDue && <small>{Math.ceil((openingDue - obs.clock) / 60)} min left to decide</small>}
                          {errand && !errand.met && <button onClick={() => {
                            if (phone) setSidebar(false);
                            if (errand.actor) runtime.setOff({ kind: "seek", actor: errand.actor, label: errand.label });
                            else runtime.approach(errand.place!, () => {});
                          }}>Go to {errand.label} →</button>}
                          {decision.choices.map((c, choice) => {
                            const command = { type: "choose" as const, card: decision.id, choice };
                            const unavailable = runtime.engine.validate(command);
                            return <button key={decision.id + choice} disabled={!!unavailable} onClick={() => runtime.command(command)}>
                              {c.label}<small>{unavailable ?? c.note}</small>
                            </button>;
                          })}
                        </div> : companion ? <button onClick={() => {
                          if (phone) setSidebar(false);
                          if (distance(p.pos, companion.pos) <= 2.5) openDialogue(companion.id);
                          else runtime.approach(companion.id, () => openDialogue(companion.id));
                        }}>Talk to {companion.name} →</button>
                        : answered && brief?.aim ? null
                        : brief?.aim && aim ? <button onClick={() => setTask({ kind: "aim" })}>View your aim →</button>
                        : <button onClick={() => setSideTab("around")}>Look nearby →</button>}
                      </div>
                    )}
                    {day === 1 && opening && <button className="today-story" onClick={() => {
                      runtime.hold(true);
                      setCard(opening);
                      if (phone) setSidebar(false);
                    }}>Read your opening story</button>}
                    {pr && (() => {
                      const short = pr.sentence.kind !== "life" && pr.sentence.daysLeft <= 365;
                      const yrs = Math.round(pr.sentence.daysLeft / 365);
                      const span = pr.sentence.kind === "life"
                        ? "Indefinite confinement"
                        : pr.sentence.daysLeft >= 365
                          ? `${yrs} ${yrs === 1 ? "year" : "years"} remaining`
                          : `${pr.sentence.daysLeft} ${pr.sentence.daysLeft === 1 ? "day" : "days"} remaining`;
                      return (
                        <div className="today-aim" style={{ cursor: "default" }}>
                          <small>Confined · {titleCase(pr.name)}</small>
                          <b>{pr.sentence.charge.charAt(0).toUpperCase() + pr.sentence.charge.slice(1)}</b>
                          <span style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "12px", opacity: 0.9 }}>
                            {span}
                            {pr.caught > 0 ? ` · Caught ${pr.caught}/3` : ""}
                            {pr.hasKey ? " · Holding stolen key" : ""}
                          </span>
                          <div style={{ display: "flex", gap: "6px", marginTop: "8px", flexWrap: "wrap" }}>
                            {short ? (
                              <button
                                className="years-quiet-button"
                                style={{ fontSize: "11px", padding: "4px 8px" }}
                                onClick={() => {
                                  if (runtime.engine.serveSentence()) runtime.touch();
                                }}
                              >
                                Serve out ({pr.sentence.daysLeft}d)
                              </button>
                            ) : (
                              <button
                                className="years-quiet-button"
                                style={{ fontSize: "11px", padding: "4px 8px" }}
                                onClick={() => { setYearsToEnd(false); setModal("years"); }}
                              >
                                Serve time
                              </button>
                            )}
                            <button
                              className="years-quiet-button"
                              style={{ fontSize: "11px", padding: "4px 8px" }}
                              onClick={() => { setYearsToEnd(!short); setModal("years"); }}
                            >
                              {short ? "Let the years pass" : "To the end"}
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                    {fug && (
                      <div className="today-aim" style={{ cursor: "default", borderColor: "#c85a3a" }}>
                        <small style={{ color: "#e88a68" }}>Fugitive · Wanted</small>
                        <b>Escaped from {titleCase(fug.prison)}</b>
                        <span style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "12px", opacity: 0.85 }}>
                          Keep clear of the watch and magistrates.
                        </span>
                      </div>
                    )}
                    {aim && (!runtime.engine.awayFromRoutine || setting?.brief?.aim) && (
                      <div
                        className="today-aim"
                        style={pr ? { opacity: 0.58 } : undefined}
                      >
                        <button className="aim-details" disabled={!!card || !!modal} onClick={() => setTask({ kind: "aim" })}>
                          <small>{pr ? `${aimLabel(aim)} · waiting outside` : aimLabel(aim)}</small>
                          <b>{aim.text}</b>
                        </button>
                        {!pr && aim.step && (
                          <span>
                            {aim.step.text}
                            {aim.step.type === "work" ? (
                              <i className="today-steps">
                                {Array.from({ length: aim.step.target }, (_, i) => <em key={i} data-done={(aim.step?.type === "work" && i < aim.step.progress) || undefined} />)}
                              </i>
                            ) : aim.step.done ? " ✓" : ""}
                          </span>
                        )}
                        {aimAction?.hint && <span>{aimAction.hint}</span>}
                        {aimAction?.label && <button className="aim-action" key={`${aimAction.step.actor}:${aimAction.verb}:${aimAction.item}`} ref={aimButton}
                          disabled={!!card || !!modal || !!task || runtime.workInProgress || (runtime.autopilot?.plan.kind === "seek" && runtime.autopilot.plan.actor === aimAction.step.actor)}
                          onClick={() => actOnAim(aimAction)}>
                          {aimAction.label}
                        </button>}
                      </div>
                    )}
                    <ul className="today-goals">
                      {runtime.dayGoals().length > 0 ? (
                        [...runtime.dayGoals()].sort((a, b) => Number(b.id === aimGoal) - Number(a.id === aimGoal)).map((g, i) => {
                          const [Icon, kind] = g.slot === "work" ? [workIcon(p.role), pr ? "Routine" : "Work"] : g.id.startsWith("fest.") ? [Drum, "Holiday"] : [Footprints, pr ? "Confinement" : "Errand"];
                          if (!pr && g.slot === "work" && workLive)
                            return <li key={g.id} className="today-work" onMouseEnter={() => previewGoal(g)} onMouseLeave={endPreview} onFocus={() => previewGoal(g)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setPreview(undefined); }} style={{ "--i": i } as React.CSSProperties}>{workCard}</li>;
                          return (
                            <li key={g.id} style={{ "--i": i } as React.CSSProperties}>
                              <button onMouseEnter={() => previewGoal(g)} onMouseLeave={endPreview} onFocus={() => previewGoal(g)} onBlur={endPreview} data-aim={g.id === aimGoal || undefined} data-done={g.done || undefined} onClick={() => setTask({ kind: "goal", id: g.id })}>
                                <span className="today-icon"><Icon size={15} /></span>
                                <span className="today-text">
                                  <small>{kind}{g.id === aimGoal && " · today's aim"}</small>
                                  {g.text}
                                </span>
                                <span className="today-check" aria-label={g.done ? "Done" : "Not done"} />
                              </button>
                            </li>
                          );
                        })
                      ) : !runtime.engine.awayFromRoutine && (
                        <li className="sidebar-empty">
                          <Sun size={25} aria-hidden="true" /><h3>The day is yours</h3>
                          <p>Nothing scheduled. Explore, meet someone, or make time for your own plans.</p>
                          <button onClick={() => setModal("map")}>Explore the map<ArrowRight size={14} /></button>
                        </li>
                      )}
                      {!runtime.engine.awayFromRoutine && plot && !plot.ended && plotKnown(plot) && (
                        <li>
                          <button onClick={() => setTask({ kind: "plot" })}>
                            <span className="today-icon"><ScrollText size={15} /></span>
                            <span className="today-text">
                              <small>Plot</small>
                              {plot.title}
                            </span>
                          </button>
                        </li>
                      )}
                      {!runtime.engine.awayFromRoutine && (() => {
                        const due = runtime.engine.claimDue();
                        return due && (
                          <li>
                            <button onClick={() => due.collector && runtime.select(due.collector)}>
                              <span className="today-icon"><Wheat size={15} /></span>
                              <span className="today-text">
                                <small>Owed · {due.when}</small>
                                {due.text}
                              </span>
                            </button>
                          </li>
                        );
                      })()}
                      {!pr && (runtime.engine.state.asks ?? []).map((ask) => {
                        const by = runtime.engine.state.actors.find((a) => a.id === ask.by);
                        if (ask.kind === "help" && (!by || !runtime.engine.canWorkTogether(by))) return null;
                        return (
                          <li key={ask.id}>
                            <button onClick={() => by && runtime.select(by.id)}>
                              <span className="today-icon"><Handshake size={15} /></span>
                              <span className="today-text">
                                <small>{ask.kind === "help" ? `Help${ask.accepted ? " · follow them" : ""}` : `Favour${ask.accepted ? " · promised" : ""}`} · by {timeLabel(ask.until)}</small>
                                {ask.kind === "help" ? `${by?.name ?? "Someone"}: ${ask.task ?? ask.what}` : `${by?.name ?? "Someone"} asks you to ${ask.what}`}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <h3 className="today-head" tabIndex={-1}>Lately</h3>
                    {!runtime.engine.state.events.length && <p className="today-empty-log">As you explore, the day’s moments will appear here.</p>}
                    <ol className="today-log">
                      {[...runtime.engine.state.events]
                        .reverse()
                        .slice(0, 8)
                        .map((e) => (
                          <li key={e.id}>
                            <time>{timeLabel(e.time)}</time>
                            <span>{e.text}</span>
                          </li>
                        ))}
                    </ol>
                  </div>
                  );
                })()}
              </>
            )}
          </section>
        </aside>
        {newUi && <PortraitFace runtime={runtime} open={sidebar} solid={diorama} face={face} onToggle={() => foldPanel(!sidebar)} onProfile={() => openCharacter(p.id)} />}
      </main>
      <div className="statusbar">
        <span>
          <span className="live-dot" />
          Fresh world each reload · export to keep
        </span>
        <span>
          Seed: {obs.manifest.seed} <span className="status-divider">/</span> Local simulation
        </span>
        <span>Click to walk · Scroll to zoom</span>
      </div>
      {audioOpen && audio && (
        <Suspense fallback={<div data-modal="true">Loading audio…</div>}>
          <AudioLab director={audio} onClose={() => setAudioOpen(false)} />
        </Suspense>
      )}
      {modal === "time" && <TimeModal runtime={runtime} aim={timeAim} onClose={() => setModal(null)} onNewWorld={openWorld} />}
      {modal === "evening" && evening && (
        <EveningLedger
          panelRef={newUi ? modalPanel : undefined}
          runtime={runtime}
          evening={evening}
          onClose={() => setModal(null)}
          onYears={(end) => { setYearsToEnd(end); setModal("years"); }}
        />
      )}
      {modal === "years" && <Years runtime={runtime} toEnd={yearsToEnd} onClose={() => setModal(null)} />}
      {inspectingOpen && inspecting && (
        <ItemInspect
          id={inspecting}
          def={runtime.item(inspecting)!}
          count={p.inventory[inspecting] ?? 0}
          actions={[
            runtime.item(inspecting)!.edible
              ? { label: "Eat", onClick: () => runtime.command({ type: "use", item: inspecting }) }
              : runtime.item(inspecting)!.wear
                ? { label: "Wear", onClick: () => runtime.command({ type: "wear", item: inspecting }) }
                : { label: "Take in hand", onClick: () => runtime.command({ type: "hold", item: inspecting }) },
            ...(setting && deviceModel(inspecting, setting.year, setting.culture)
              ? [{ label: "Switch on", onClick: () => { setDevice(deviceModel(inspecting, setting.year, setting.culture)); setInspecting(undefined); } }]
              : []),
            { label: "Make something", onClick: () => setMaking({ first: inspecting }) },
            ...(runtime.item(inspecting)!.made
              ? [{ label: "Set down", onClick: () => { runtime.command({ type: "hold", item: inspecting }); runtime.command({ type: "drop" }); } }]
              : []),
          ]}
          onClose={() => setInspecting(undefined)}
        />
      )}
      {making && <MakePanel runtime={runtime} first={making.first} onClose={() => setMaking(undefined)} />}
      {gamingOpen && gaming && (
        <GamingTable
          game={gaming.game}
          seed={gaming.seed}
          place={`${gaming.where} · ${countryPlace?.[2] ?? pack.name}, ${pack.date}`}
          seats={gaming.seats}
          purse={setting && capabilitiesFor(setting).has("coinage") ? (p.inventory.coin ?? 0) : undefined}
          money={(n) => (setting ? amountIn(setting, n, true) : `${n} coins`)}
          onLeave={(s) => {
            setGaming(undefined);
            if (s.net || s.outcome || s.minutes > 1)
              runtime.command({ type: "gamble", game: gaming.game.id, net: s.net, minutes: s.minutes, ...(s.outcome ? { outcome: s.outcome } : {}) });
          }}
        />
      )}
      {device && (
        <DevicePanel
          runtime={runtime}
          model={device}
          audio={audio}
          onClose={() => setDevice(undefined)}
          onMap={() => { setDevice(undefined); setModal("map"); }}
          onCall={(id) => {
            setDevice(undefined);
            setSituation(PHONE_CALL);
            setSaid(undefined);
            setDialogueActorId(id);
            setModal("dialogue");
          }}
        />
      )}
      {computer && <ComputerPanel runtime={runtime} model={computer} audio={audio} onClose={() => setComputer(undefined)} />}
      {instrument && (
        <InstrumentPanel
          instrument={instrument.instrument}
          title={instrument.name}
          place={`${countryPlace?.[2] ?? pack.name} · ${pack.date}`}
          audio={audio}
          onClose={(res) => {
            const cur = instrument;
            setInstrument(undefined);
            runtime.finishInstrument(cur.objectId, res.instrument, res.notesPlayed, res.completedTune);
          }}
        />
      )}
      {fishingStarted && (
        <FishingGame
          start={fishingStarted}
          practice={runtime.fishing?.practice}
          onLeave={(spell) => {
            fishingTest.current = undefined;
            runtime.closeFishing(spell);
          }}
        />
      )}
      {modal === "world" && (
        <section ref={modalPanel} className="new-world-start" data-modal="true" role="dialog" aria-modal="true" aria-label="New world">
          <Splash onClose={() => setModal(null)} onStart={(engine) => {
            runtime.zoom = 1;
            runtime.quick = readQuick();
            runtime.replace(engine);
            setOpening(undefined);
            setSideTab("today");
            setModal(null);
          }} />
        </section>
      )}
      {modal && modal !== "world" && modal !== "dialogue" && modal !== "time" && modal !== "evening" && modal !== "years" && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (modal === "visit" && e.detail >= 2) { e.preventDefault(); return; }
            if (e.target === e.currentTarget) dismiss();
          }}
        >
          <section
            ref={modalPanel}
            className={`modal modal-${modal}`}
            role="dialog"
            aria-modal="true"
            aria-label={modal === "visit" ? visit?.title : modal}
            data-modal="true"
          >
            <button
              className="close-modal icon-button"
              aria-label="Close dialog"
              onClick={(e) => { if (modal !== "visit" || e.detail < 2) dismiss(); }}
            >
              <X size={20} />
            </button>
            {modal === "visit" && visit && (
              <>
                <div className="visit-header">
                  <Sprite name={visit.place.sprite} scale={1} maxSize={76} />
                  <div>
                    <small>{visit.invited ? "Invited in" : visit.phase === "confirm" ? "Without permission" : "At the entrance"}</small>
                    <h2>{visit.title}</h2>
                  </div>
                </div>
                <p aria-live="polite">{visit.phase === "confirm" ? "They may get angry if you go in uninvited." :
                  visit.reply ?? "This is a private home. You haven’t been invited."}</p>
                <div className="visit-actions">
                  {visit.phase === "ask" && <button key="ask" className="visit-ask" onClick={() => runtime.visitChoice(visit, "ask")}>
                    {runtime.engine.visitLabel(visit.door)} <small>30 sec</small>
                  </button>}
                  {visit.phase === "reply" && visit.invited &&
                    <button key="enter" className="visit-ask" onClick={() => runtime.visitChoice(visit, "enter")}>Enter</button>}
                  {visit.phase === "reply" && visit.speaker && <button key="talk" onClick={e => {
                    if (e.detail < 2) {
                      const id = runtime.visitChoice(visit, "talk");
                      if (id) openDialogue(id);
                    }
                  }}>Talk to {visit.speaker.name}</button>}
                  {visit.phase === "confirm" && <button key="confirm" className="visit-risk" onClick={e => {
                    if (e.detail < 2) runtime.visitChoice(visit, "confirm");
                  }}>Go in anyway</button>}
                  <button key="leave" className="visit-leave" onClick={e => { if (e.detail < 2) dismiss(); }}>{visit.phase === "confirm" ? "Cancel" : "Leave"}</button>
                  {visit.phase !== "confirm" && !visit.invited && visit.open &&
                    <button key="risk" className="visit-risk" onClick={() => runtime.visitChoice(visit, "risk")}>Go in uninvited</button>}
                </div>
              </>
            )}
            {modal === "dialogue-tester" &&
              import.meta.env.DEV &&
              DialogueTester && (
                <Suspense fallback={<p>Loading dialogue tester…</p>}>
                  <DialogueTester onClose={() => setModal(null)} />
                </Suspense>
              )}
            {modal === "exchange" && <ExchangeModal runtime={runtime}/>}
            {modal === "menu" && shopWith && (
              <MenuPanel runtime={runtime} actorId={shopWith.id} onClose={() => setModal(null)}
                onGoods={runtime.engine.shopOf(shopWith.id, true) ? () => setModal("shop") : undefined} />
            )}
            {modal === "shop" && shopWith && (
              <ShopModal runtime={runtime} actorId={shopWith.id} initialItem={shopWith.item} onClose={() => setModal(null)} />
            )}
            {modal === "character" && (
              <CharacterPanel
                runtime={runtime}
                actorId={characterId}
                onClose={() => setModal(null)}
                onAction={doAction}
                onSelect={setCharacterId}
                onTask={(source) => { setModal(null); setTask(source); }}
                fresh={newUi}
                solid={diorama}
              />
            )}
            {modal === "inventory" && (
              <>
                <div className="eyebrow">POSSESSIONS</div>
                <h2>What you carry</h2>
                <p>
                  Goods have real quantities. Eating, gathering, and exchanging
                  change this inventory.
                </p>
                {propControls.held && (
                  <div className="inventory-item">
                    <Sprite name={propControls.held!.sprite} scale={2} />
                    <strong>Holding: {propControls.held!.name}</strong>
                    {propControls.held!.prop !== "stick" && (
                      <button
                        className="action"
                        onClick={() =>
                          runtime.command({
                            type: "interact",
                            target: propControls.held!.id,
                            action: "look",
                          })
                        }
                      >
                        Look inside
                      </button>
                    )}
                    {propControls.held!.open && (
                      <p>
                        Contents:{" "}
                        {Object.entries(propControls.held!.inventory)
                          .filter(([, n]) => n! > 0)
                          .map(([id, n]) => `${n} ${runtime.item(id)!.name}`)
                          .join(", ") || "Empty"}
                      </p>
                    )}
                    <button
                      className="action"
                      onClick={() => runVerb("alternate")}
                    >
                      Put down
                    </button>
                  </div>
                )}
                <div className="inventory-grid">
                  {Object.entries(p.inventory)
                    .filter(([, n]) => n! > 0)
                    .map(([id, n]) => (
                      <div className="inventory-item" key={id}>
                        <div className="item-art">
                          <ItemIcon
                            id={id}
                            sprite={runtime.item(id)!.sprite}
                            scale={2}
                          />
                        </div>
                        <div>
                          <strong>{runtime.item(id)!.name}</strong>
                          <small>Quantity: {n}</small>
                        </div>
                        {runtime.item(id)!.edible && (
                          <button
                            className="small-button"
                            onClick={() =>
                              runtime.command({
                                type: "use",
                                item: id,
                              })
                            }
                          >
                            Eat
                          </button>
                        )}
                      </div>
                    ))}
                </div>
                <div className="needs">
                  <label>
                    Hunger <meter min={0} max={100} value={p.hunger} />
                    <span>{Math.round(p.hunger)} / 100</span>
                  </label>
                  <label>
                    Fatigue <meter min={0} max={100} value={p.fatigue} />
                    <span>{Math.round(p.fatigue)} / 100</span>
                  </label>
                  <label>
                    Health <meter min={0} max={100} value={p.health ?? 100} />
                    <span>{Math.round(p.health ?? 100)} / 100</span>
                  </label>
                </div>
                {p.stats && (
                  <div className="stats">
                    <p>
                      You are{" "}
                      {describeStats(p.stats).join(", ") || "unremarkable"}
                      {((s) => (s ? `, ${describeStanding(s)}` : ""))(
                        standingOf(obs.manifest.seed, p),
                      )}
                      .{" "}
                      <button
                        className="link"
                        onClick={() => setStatDetails((v) => !v)}
                      >
                        {statDetails ? "Hide details" : "Details"}
                      </button>
                    </p>
                    {pack.setting && (
                      <ul className="outlook">
                        {outlookOf(
                          obs.manifest.seed,
                          p,
                          pack.setting,
                        ).stances.map((stance) => (
                          <li key={stance.id}>
                            <a
                              href={stance.wiki}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {stance.label}
                            </a>
                            {stance.note ? ` — ${stance.note}` : ""}
                          </li>
                        ))}
                      </ul>
                    )}
                    {statDetails && (
                      <div className="needs">
                        {statKeys.map((k) => (
                          <label key={k}>
                            {k[0].toUpperCase() + k.slice(1)}{" "}
                            <meter min={0} max={100} value={p.stats![k]} />
                            <span>{p.stats![k]} / 100</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
            {modal === "narration" && (
              <>
                <div className="eyebrow">WHAT THE NARRATOR TOLD YOU</div>
                <h2>Narration log</h2>
                {runtime.engine.state.narration?.length ? (
                  <ol className="narration-log">
                    {runtime.engine.state.narration.map((t, i) => (
                      <li key={i}>
                        <small>{turnTime(t.clock)}</small>
                        <p className="narrator-said">{t.input}</p>
                        <p>{t.text}</p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p>Nothing yet. Click the action bar and say what you do.</p>
                )}
              </>
            )}
            {modal === "notebook" && (
              <>
                <div className="eyebrow">A RECORD OF YOUR DAY</div>
                <h2>Notebook</h2>
                <div className="note-entry">
                  <textarea
                    aria-label="Notebook entry"
                    placeholder="Something you noticed, a question to follow…"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                  <button
                    className="filled-button"
                    disabled={!note.trim()}
                    onClick={() => {
                      runtime.addNote(note, selection?.claim);
                      setNote("");
                    }}
                  >
                    Save observation
                  </button>
                </div>
                {runtime.engine.state.notes.map((n) => (
                  <div key={n.id} className="saved-note">
                    <small>{timeLabel(n.time)} · Your observation</small>
                    <p>{n.text}</p>
                  </div>
                ))}
                <h3>What happened</h3>
                <div className="event-log">
                  {[...runtime.engine.state.events].reverse().map((e) => (
                    <div key={e.id}>
                      <time>{timeLabel(e.time)}</time>
                      <span>{e.text}</span>
                    </div>
                  ))}
                </div>
                <button
                  className="action"
                  onClick={() =>
                    download("uhs-notebook.json", {
                      world: obs.manifest,
                      notes: runtime.engine.state.notes,
                      events: runtime.engine.state.events,
                      evidence: pack.evidence,
                    })
                  }
                >
                  <Download size={16} /> Export notebook and sources
                </button>
              </>
            )}
            {modal === "evidence" && (
              <>
                <div className="eyebrow">HISTORY & INTERPRETATION</div>
                <h2>Why does the world depict this?</h2>
                {[
                  evidence,
                  ...pack.evidence.filter((e) => e.id !== evidence.id),
                ].map((e) => (
                  <article className="evidence-card" key={e.id}>
                    {e.status && (
                      <span className="evidence-status">
                        {
                          {
                            documented: "Documented foundation",
                            inferred: "Inferred detail",
                            hypothesis: "Historical hypothesis",
                            fictional: "Fictional scenario / art choice",
                          }[e.status]
                        }
                      </span>
                    )}
                    <h3>{e.title}</h3>
                    <p>{e.statement}</p>
                    {e.limitation && (
                      <p className="limitation">{e.limitation}</p>
                    )}
                    {e.url && (
                      <a href={e.url} target="_blank" rel="noreferrer">
                        Examine the source <ExternalLink size={13} />
                      </a>
                    )}
                    <button
                      className="text-button"
                      onClick={() => runtime.addNote(e.statement, e.id)}
                    >
                      Save to notebook
                    </button>
                  </article>
                ))}
              </>
            )}
            {modal === "lift" && <TowerSection runtime={runtime} onClose={() => setModal(null)} />}
            {modal === "map" && (
              <MapModal runtime={runtime} fresh={newUi} onClose={dismiss} />
            )}
            {modal === "settings" && (
              <>
                <div className="eyebrow">YOUR WORLD</div>
                <h2>Settings</h2>
                <div
                  className="settings-tabs"
                  role="tablist"
                  aria-label="Settings sections"
                >
                  {["Display", "Audio", "Journeys", "Developer"].map(
                    (tab, index, tabs) => (
                      <button
                        key={tab}
                        id={`settings-tab-${tab}`}
                        role="tab"
                        aria-selected={settingsTab === tab}
                        aria-controls={`settings-panel-${tab}`}
                        tabIndex={settingsTab === tab ? 0 : -1}
                        onClick={() => setSettingsTab(tab)}
                        onKeyDown={(e) => {
                          if (
                            ["ArrowRight", "ArrowLeft", "Home", "End"].includes(
                              e.key,
                            )
                          ) {
                            e.preventDefault();
                            const next =
                              e.key === "Home"
                                ? tabs[0]
                                : e.key === "End"
                                  ? tabs[tabs.length - 1]
                                  : tabs[
                                      (index +
                                        (e.key === "ArrowRight"
                                          ? 1
                                          : tabs.length - 1)) %
                                        tabs.length
                                    ];
                            setSettingsTab(next);
                            document
                              .getElementById(`settings-tab-${next}`)
                              ?.focus();
                          }
                        }}
                      >
                        {tab}
                      </button>
                    ),
                  )}
                </div>
                <div className="settings-sections" ref={settingsSections}>
                <div
                  role="tabpanel"
                  id="settings-panel-Developer"
                  aria-labelledby="settings-tab-Developer"
                  hidden={settingsTab !== "Developer"}
                  className="settings-tools"
                >
                  <p>Inspect artwork and content in the development labs.</p>
                  <label className="settings-row">
                    <span>Warm palette (Stardew color grade)</span>
                    <input
                      type="checkbox"
                      checked={liveGraphics.paletteGrade}
                      onChange={(e) => updateLiveGraphics({ paletteGrade: e.target.checked })}
                    />
                  </label>
                  <button
                    className="action settings-featured"
                    onClick={() => {
                      setModal(null);
                      setGraphicsOpen(true);
                    }}
                  >
                    Open live visual dev menu
                    <small>
                      Tune palette, foliage/brick pop, bloom, crispness, shadows, rim light &amp; time-of-day preview live
                    </small>
                  </button>
                  <label className="settings-row">
                    <span>Become a horse</span>
                    <input
                      type="checkbox"
                      defaultChecked={runtime.devHorse}
                      onChange={(e) => {
                        runtime.devHorse = e.target.checked;
                        try {
                          localStorage.setItem("uhs.devHorse", e.target.checked ? "1" : "0");
                        } catch {
                          /* A private window keeps it for the session. */
                        }
                        runtime.emit();
                      }}
                    />
                  </label>
                  <label className="settings-row">
                    <span>Character art</span>
                    <select
                      aria-label="Character art"
                      value={dollArt}
                      onChange={(e) => {
                        const next = e.target.value as DollStyle;
                        setDollStyle(next, true);
                        setDollArt(next);
                        runtime.emit();
                      }}
                    >
                      <option value="a">A · current</option>
                      <option value="b">B · new bodies, current heads</option>
                      <option value="c">C · new bodies and heads</option>
                    </select>
                  </label>
                  {import.meta.env.DEV && (
                    <button
                      className="action settings-featured"
                      onClick={() => setModal("dialogue-tester")}
                    >
                      NPC dialogue tester
                      <small>
                        Compare one query across five generated people and places
                      </small>
                    </button>
                  )}
                  {(() => {
                    const currentPreset = THEATER_VIEWER_PRESETS.find((p) => p.id === theaterPick.preset) ?? THEATER_VIEWER_PRESETS[0];
                    const shows = currentPreset.group === "cinema" ? FILMS : PLAYS;
                    return (
                      <div className="settings-fishing">
                        <button
                          className="action settings-featured"
                          disabled={theaterBusy}
                          onClick={() => {
                            if (theaterBusy) return;
                            setTheaterBusy(true);
                            setTimeout(() => {
                              try {
                                const seed = `theater-${currentPreset.id}-${theaterPick.show || "default"}`;
                                const nextSetting = theaterViewerSetting(currentPreset.id, { show: theaterPick.show || undefined, mode: theaterPick.mode }, seed);
                                const engine = createSettingSession(nextSetting, seed);
                                runtime.zoom = 1;
                                runtime.replace(engine);
                                setModal(null);
                              } finally {
                                setTheaterBusy(false);
                              }
                            }, 20);
                          }}
                        >
                          {theaterBusy ? "Opening the theater doors…" : "Go to the theater"}
                          <small>
                            Walk around any era &amp; culture’s theater, opera house, or cinema and watch what’s playing
                          </small>
                        </button>
                        <select
                          value={theaterPick.preset}
                          onChange={(e) => {
                            const next = THEATER_VIEWER_PRESETS.find((p) => p.id === e.target.value);
                            setTheaterPick((t) => ({
                              ...t,
                              preset: e.target.value,
                              show: next && next.group !== currentPreset.group ? "" : t.show,
                            }));
                          }}
                          aria-label="Theater era and culture"
                        >
                          <optgroup label="Cinemas & world film">
                            {THEATER_VIEWER_PRESETS.filter((p) => p.group === "cinema").map((p) => (
                              <option key={p.id} value={p.id}>{p.label}</option>
                            ))}
                          </optgroup>
                          <optgroup label="Live theatres & operas">
                            {THEATER_VIEWER_PRESETS.filter((p) => p.group === "stage").map((p) => (
                              <option key={p.id} value={p.id}>{p.label}</option>
                            ))}
                          </optgroup>
                        </select>
                        <select
                          value={theaterPick.show}
                          onChange={(e) => setTheaterPick((t) => ({ ...t, show: e.target.value }))}
                          aria-label="What is playing"
                        >
                          <option value="">Show for the era &amp; place</option>
                          {shows.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title}{s.basis === "documented" && s.creator ? ` (${s.creator})` : ""}
                            </option>
                          ))}
                        </select>
                        <select
                          value={theaterPick.mode}
                          onChange={(e) => setTheaterPick((t) => ({ ...t, mode: e.target.value as TheatreStartMode }))}
                          aria-label="Starting spot"
                        >
                          <option value="seat">Seated in the auditorium</option>
                          <option value="foyer">Walking in the lobby</option>
                          <option value="stage">Up on stage</option>
                        </select>
                      </div>
                    );
                  })()}
                  <div className="settings-fishing">
                    <button
                      className="action settings-featured"
                      onClick={() => {
                        const preset = FISHING_PRESETS.find((p) => p.id === fishingPick.preset);
                        fishingTest.current = fishingStart(runtime, preset, (fishingPick.method || undefined) as never, fishingPick.hour ? +fishingPick.hour : undefined);
                        setModal(null);
                        runtime.openFishing(true);
                      }}
                    >
                      Fishing test · go straight to the water
                      <small>Plays the fishing game anywhere; the catch is not recorded</small>
                    </button>
                    <select value={fishingPick.preset} onChange={(e) => setFishingPick((f) => ({ ...f, preset: e.target.value }))} aria-label="Fishing place">
                      <option value="here">Here, as this world has it</option>
                      {FISHING_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                    <select value={fishingPick.method} onChange={(e) => setFishingPick((f) => ({ ...f, method: e.target.value }))} aria-label="Fishing gear">
                      <option value="">Gear for the place</option>
                      <option value="line">Line</option>
                      <option value="net">Cast net</option>
                      <option value="seine">Seine</option>
                      <option value="spear">Spear</option>
                    </select>
                    <select value={fishingPick.hour} onChange={(e) => setFishingPick((f) => ({ ...f, hour: e.target.value }))} aria-label="Hour">
                      <option value="">Hour for the place</option>
                      <option value="5.5">Dawn</option>
                      <option value="10">Morning</option>
                      <option value="13">Midday</option>
                      <option value="18">Dusk</option>
                      <option value="23">Night</option>
                    </select>
                  </div>
                  <button
                    className="action settings-featured"
                    onClick={() => {
                      setModal(null);
                      setCombatOpen(true);
                    }}
                  >
                    Combat test · summon animals, pick a weapon
                    <small>Opens a panel over the world you are in</small>
                  </button>
                  <button
                    className="action settings-featured"
                    onClick={() => {
                      setModal(null);
                      setSkillTestOpen(true);
                    }}
                  >
                    Skill test · set levels, learn techniques
                    <small>Opens a panel over the world you are in</small>
                  </button>
                  <a
                    className="action settings-featured"
                    href="/interior-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Interior lab{" "}
                    <small>
                      One procedural room as pixel art and as lit voxels ↗
                    </small>
                  </a>
                  <a
                    className="action settings-featured"
                    href="/materials-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Materials lab{" "}
                    <small>
                      Chop, burn and age trees and buildings pixel by pixel ↗
                    </small>
                  </a>
                  <a
                    className="action"
                    href="/water-experiments"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Water experiments{" "}
                    <small>
                      Compare current water with two animated prototypes
                    </small>
                  </a>
                  <a
                    className="action settings-featured"
                    href="/nature-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Plants & animals{" "}
                    <small>
                      Browse sprites · compare backgrounds · preview animation
                      ↗
                    </small>
                  </a>
                  <a
                    className="action settings-featured"
                    href="/fauna-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Fauna lab{" "}
                    <small>
                      Compare species, behavior states, flock spacing and flight
                      ↗
                    </small>
                  </a>
                  <button
                    className="action"
                    onClick={() => {
                      runtime.stop();
                      setModal(null);
                      setCharacterOpen(true);
                    }}
                  >
                    Character lab · appearance & clothing
                  </button>
                  <button
                    className="action settings-featured"
                    onClick={() => {
                      runtime.stop();
                      setModal(null);
                      setPortraitOpen(true);
                    }}
                  >
                    Portrait lab · facial recipes &amp; A/B renderers
                    <small>
                      Compare identical characters at a native 64 × 80 pixels
                    </small>
                  </button>
                  <button
                    className="action"
                    onClick={() =>
                      window.dispatchEvent(new Event("uhs-open-props"))
                    }
                  >
                    Prop gallery · ⌘2 / Ctrl+2
                  </button>
                  <a
                    className="action settings-featured"
                    href="/art-audit"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Art audit{" "}
                    <small>
                      Measure every shipped sprite and filter for the ones that
                      break the style
                    </small>
                  </a>
                  <a
                    className="action"
                    href="/graphics-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Graphics lab ↗
                  </a>
                  <a
                    className="action"
                    href="/building-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Building panel · models & religious recipes ↗
                  </a>
                  <a
                    className="action"
                    href="/terrain-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Terrain lab ↗
                  </a>
                  <a
                    className="action settings-featured"
                    href="/terrain-kits"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Terrain kits lab ↗
                    <small>
                      Ground covers by biome and use · tune and export kits
                    </small>
                  </a>
                  <a
                    className="action settings-featured"
                    href="/terrain-experiments"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Terrain experiments ↗
                    <small>
                      Grass, dirt and altitude steps · procedural vs. tileset
                      atlas
                    </small>
                  </a>
                  <a
                    className="action settings-featured"
                    href="/edge-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Altitude edge lab ↗
                    <small>
                      Mockup · terraced towns, retaining walls, slopes and crags
                      against today's banks
                    </small>
                  </a>
                  <a
                    className="action settings-featured"
                    href="/grass-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Grass texture lab ↗
                    <small>
                      Edit native pixels & colors · export a code-friendly JSON
                      recipe
                    </small>
                  </a>
                  <a
                    className="action settings-featured"
                    href="/tree-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Tree texture lab ↗
                    <small>
                      Edit tree pixels & palettes · export an atlas-aware JSON
                      recipe
                    </small>
                  </a>
                  <a
                    className="action"
                    href="/history-lab"
                    target="_blank"
                    rel="noreferrer"
                  >
                    History & content lab ↗
                  </a>
                </div>
                <div
                  role="tabpanel"
                  id="settings-panel-Audio"
                  aria-labelledby="settings-tab-Audio"
                  hidden={settingsTab !== "Audio"}
                >
                  <h3>Music & sound</h3>
                  <label className="settings-row">
                    <span>Play music</span>
                    <input type="checkbox" checked={music} disabled={!audio} onChange={(e) => audio?.setMusic(e.currentTarget.checked)} />
                  </label>
                  <p>
                    Listen, adjust playback, and explore the score in the audio
                    studio.
                  </p>
                  <button
                    className="action"
                    onClick={() => {
                      runtime.stop();
                      setModal(null);
                      setAudioOpen(true);
                    }}
                  >
                    <Music2 size={16} /> Audio studio · ⌘1 / Ctrl+1
                  </button>
                </div>
                <div
                  role="tabpanel"
                  id="settings-panel-Display"
                  aria-labelledby="settings-tab-Display"
                  hidden={settingsTab !== "Display"}
                >
                  <h3>World display</h3>
                  <p>
                    Simulation time moves only when you act. Reading and typing
                    never advance the day.
                  </p>
                  <div className="settings-row">
                    <span>World magnification</span>
                    <div>
                      <button
                        className="icon-button"
                        aria-label="Decrease zoom"
                        onClick={() => runtime.stepZoom(-1)}
                      >
                        <Minus size={17} />
                      </button>{" "}
                      {formatZoom(view.zoom)}×{" "}
                      <button
                        className="icon-button"
                        aria-label="Increase zoom"
                        onClick={() => runtime.stepZoom(1)}
                      >
                        <Plus size={17} />
                      </button>
                    </div>
                  </div>
                  <div className="settings-row">
                    <span>
                      Visual style
                      <small> Diorama draws the same world as a lit 3D model. Experimental</small>
                    </span>
                    <select
                      aria-label="Visual style"
                      value={liveGraphics.visualStyle}
                      onChange={(e) => updateLiveGraphics({ visualStyle: e.target.value as LiveGraphicsSettings["visualStyle"] })}
                    >
                      <option value="pixel">Pixel art</option>
                      <option value="diorama">Diorama (3D)</option>
                    </select>
                  </div>
                  {!phone && <div className="settings-row">
                    <span>
                      Interface
                      <small> New starts with a portrait in the corner. Press Tab to open the panel.</small>
                    </span>
                    <select
                      aria-label="Interface"
                      value={interfaceId}
                      onChange={(e) => {
                        const next = e.target.value as InterfaceId;
                        setInterfaceId(next);
                        try {
                          localStorage.setItem(INTERFACE_KEY, next);
                        } catch {
                          /* private mode */
                        }
                      }}
                    >
                      {INTERFACES.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                    </select>
                  </div>}
                  {diorama && (
                    <label className="settings-row">
                      <span>
                        3D quality
                        <small>Auto adjusts detail as you play. The other settings stay fixed.</small>
                      </span>
                      <select
                        aria-label="3D quality"
                        value={liveGraphics.dioramaQuality}
                        onChange={(e) => updateLiveGraphics({ dioramaQuality: e.target.value as LiveGraphicsSettings["dioramaQuality"] })}
                      >
                        <option value="auto">Auto</option>
                        <option value="high">High</option>
                        <option value="balanced">Balanced</option>
                        <option value="performance">Performance</option>
                      </select>
                    </label>
                  )}
                  {diorama && !phone && (
                    <label className="settings-row diorama-control">
                      <span>
                        Free camera
                        <small> Drag to move, scroll to zoom, Shift-drag to turn and tilt. It comes back when you walk. V switches it</small>
                      </span>
                      <input
                        type="checkbox"
                        checked={liveGraphics.freeCamera}
                        onChange={(e) => updateLiveGraphics({ freeCamera: e.target.checked })}
                      />
                    </label>
                  )}
                  <label className="settings-row">
                    <span>
                      New ground art
                      <small> Turf and paths change at once; yards change in the next world</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={liveGraphics.softGround}
                      onChange={(e) => updateLiveGraphics({ softGround: e.target.checked })}
                    />
                  </label>
                  {([
                    ["occlusion", "Fade buildings and trees hiding you"],
                    ["tiltShift", "Tilt-shift blur"],
                    ["paletteGrade", "Warm palette (Stardew grade)"],
                    ["roundPixels", "Pixel rounding (motion snap)"],
                  ] as const).map(([key, label]) => (
                    <label className="settings-row" key={key}>
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={liveGraphics[key]}
                        onChange={(event) => updateLiveGraphics({ [key]: event.currentTarget.checked })}
                      />
                    </label>
                  ))}
                  <div className="settings-row">
                    <span>Story cards</span>
                    <select
                      aria-label="Story cards"
                      value={storyLook}
                      onChange={(e) => {
                        const next = e.target.value as StoryLook;
                        setStoryLook(next);
                        try {
                          localStorage.setItem(STORY_LOOK_KEY, next);
                        } catch {
                          /* private mode */
                        }
                      }}
                    >
                      <option value="framed">Framed</option>
                      <option value="pixel">Pixel</option>
                    </select>
                  </div>
                  <div className="settings-row">
                    <span>Accent</span>
                    <div className="swatches" role="radiogroup" aria-label="Accent colour" onKeyDown={moveSwatch}>
                      {ACCENTS.map((a) => (
                        <button
                          key={a.id}
                          role="radio"
                          aria-checked={accent === a.id}
                          tabIndex={newUi && accent !== a.id ? -1 : 0}
                          aria-label={a.name}
                          data-tip={a.name}
                          data-culture={a.id === "culture" || undefined}
                          style={{ background: accentHex(a.id, setting?.culture, background) }}
                          onClick={() => {
                            setAccent(a.id);
                            try {
                              localStorage.setItem(ACCENT_KEY, a.id);
                            } catch {
                              /* private mode */
                            }
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="settings-row">
                    <span>Palette</span>
                    <div className="swatches" role="radiogroup" aria-label="Palette" onKeyDown={moveSwatch}>
                      {BACKGROUNDS.map((b) => (
                        <button
                          key={b.id}
                          role="radio"
                          aria-checked={background === b.id}
                          tabIndex={newUi && background !== b.id ? -1 : 0}
                          aria-label={b.name}
                          data-tip={b.name}
                          data-bg
                          style={{ background: `linear-gradient(135deg, ${b.gold} 30%, ${b.bg3} 30% 65%, ${b.bg} 65%)` }}
                          onClick={() => {
                            setBackground(b.id);
                            try {
                              localStorage.setItem(BACKGROUND_KEY, b.id);
                            } catch {
                              /* private mode */
                            }
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="settings-row">
                    <span>Reading text</span>
                    <select
                      aria-label="Reading text"
                      value={proseFont}
                      onChange={(e) => {
                        const next = e.target.value as ProseFontId;
                        setProseFont(next);
                        try {
                          localStorage.setItem(PROSE_FONT_KEY, next);
                        } catch {
                          /* private mode */
                        }
                      }}
                    >
                      {PROSE_FONTS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                  </div>
                  <h3>Narrator</h3>
                  <div className="settings-row">
                    <span>Model</span>
                    <select
                      aria-label="Narrator model"
                      value={provider}
                      onChange={(e) => {
                        const next = e.target.value as typeof provider;
                        setProvider(next);
                        try {
                          localStorage.setItem(PROVIDER_KEY, next);
                        } catch {
                          /* private mode */
                        }
                      }}
                    >
                      <option value="openai">OpenAI (GPT-6 luna)</option>
                      <option value="haiku">Claude Haiku 5.5</option>
                      <option value="gemini">Gemini 3.5 Flash-Lite</option>
                    </select>
                  </div>
                  <h3>Dialogue · GPT-6.3 Astra Fast</h3>
                  <label className="settings-row">
                    <span>Real language (experimental)</span>
                    <input
                      type="checkbox"
                      checked={realLanguage}
                      onChange={(e) => setRealLanguage(e.target.checked)}
                    />
                  </label>
                </div>
                <div
                  role="tabpanel"
                  id="settings-panel-Journeys"
                  aria-labelledby="settings-tab-Journeys"
                  hidden={settingsTab !== "Journeys"}
                >
                  <label className="settings-row">
                    <span>Quick day: fast walking to each place, one occasion</span>
                    <input type="checkbox" checked={runtime.quick} onChange={(e) => runtime.setQuick(e.target.checked)} />
                  </label>
                  <h3>The battlefield</h3>
                  <a className="action settings-featured" href="/arena" target="_blank" rel="noreferrer">
                    Fight a battle{" "}
                    <small>Any era's soldiers against any other's, or a place in the line at Agincourt, Nagashino or the Somme ↗</small>
                  </a>
                  <h3>Journeys & sources</h3>
                  <div className="settings-actions">
                    {phone && obs.manifest.setting && (
                      <button className="action" onClick={copyStartLink}>
                        {linkStatus === "Link copied" ? <Check size={16} /> : <Link2 size={16} />}
                        {linkStatus || "Copy link to this start"}
                      </button>
                    )}
                    <button
                      className="action"
                      onClick={() => setModal("narration")}
                    >
                      <ScrollText size={16} /> Narration log
                    </button>
                    <button
                      className="action"
                      onClick={() =>
                        download(
                          `uhs-${pack.id}-${obs.manifest.seed}.json`,
                          { ...runtime.engine.snapshot(), lives: runtime.lives.export() },
                        )
                      }
                      disabled={runtime.workInProgress}
                    >
                      <Download size={16} /> Export world
                    </button>
                    <button
                      className="action"
                      onClick={() => upload.current?.click()}
                    >
                      <Upload size={16} /> Import world
                    </button>
                    <button
                      className="action"
                      onClick={() =>
                        download("uhs-trajectory.json", {
                          manifest: obs.manifest,
                          commands: runtime.engine.state.log,
                          hash: runtime.engine.hash(),
                        })
                      }
                    >
                      <Footprints size={16} /> Export trajectory
                    </button>
                    <button
                      className="action"
                      onClick={() => replayUpload.current?.click()}
                    >
                      <Play size={16} /> Replay a journey
                    </button>
                    <button
                      className="action"
                      onClick={() => setModal("evidence")}
                    >
                      <BookOpen size={16} /> Historical sources
                    </button>
                  </div>
                  <input
                    hidden
                    type="file"
                    accept=".json"
                    ref={replayUpload}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        if (file.size > 20000000) throw Error("File too large");
                        runtime.loadReplay(JSON.parse(await file.text()));
                        setModal(null);
                      } catch {
                        setError("This is not a compatible recorded journey.");
                      }
                    }}
                  />
                  <input
                    hidden
                    type="file"
                    accept=".json"
                    ref={upload}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        if (file.size > 20000000)
                          throw Error("File too large.");
                        const save = JSON.parse(await file.text());
                        const engine = restoreSession(save);
                        runtime.replace(engine, false, false, save.lives);
                        setModal(null);
                      } catch {
                        setError(
                          "This file is not a compatible UHS world. Your current world is unchanged.",
                        );
                      }
                    }}
                  />
                  {error && <p className="error">{error}</p>}
                </div>
                <div className="settings-footnote">
                  <strong>The people you meet</strong>
                  <p>
                    Open a person’s profile to read their life story. In live
                    play, stories are written automatically as people come into
                    view. Live stories and replies cost the server owner money.
                    Local stories are free.
                  </p>
                  <small>
                    Original pixel art · Universal History Simulator
                  </small>
                </div>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
