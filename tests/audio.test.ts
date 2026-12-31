import { describe, expect, it, vi } from "vitest";
import {
  compose,
  defaultArrangement,
  midi,
  periods,
  seasons,
  slotThemes,
  themes,
  worldMusicSlot,
} from "../src/audio/score";
import {
  anywhereThemes,
  culturalMusic,
  culturalThemes,
  MusicRotation,
} from "../src/audio/cultural-themes";
import { cultures } from "../src/content/history/types";
import { eras } from "../src/content/history/dates";
import { places } from "../src/content/geography/places";
import { placeAtYear } from "../src/content/geography/eras";
import { layeredThemes } from "../src/audio/layered-themes";
import { interiorThemes } from "../src/audio/interior-themes";
import { situationTheme, situationThemes, threatMusic, tunes } from "../src/audio/situation-themes";
import type { FaunaGroup } from "../src/core/fauna";
import { AudioDirector } from "../src/audio/director";
import * as synth from "../src/audio/synth";
import { catalog } from "../src/audio/sfx";
import { ambienceFor, bellFor, townKindFor } from "../src/audio/ambience";
import { listeningScenes } from "../src/audio/ambience-scenes";
import { weatherAt } from "../src/core/weather";
import { doorApproach } from "../src/core/doors";
import { createSession, Runtime } from "../src/runtime/session";
import { happyYoungChildNear } from "../src/core/kin";
import * as handling from "../src/audio/handling";
import { comparisons } from "../src/audio/comparisons";
import { asBuild } from "../src/audio/soundscape";
import { utter, nextPhrase } from "../src/audio/speech";
import { tongueAt, tongueNamed, tongues, type TongueId } from "../src/audio/tongues";
import { languageWindow } from "../src/content/history/languages";
import * as beds from "../src/audio/beds";

describe("original soundtrack scores", () => {
  it("writes complete phrases and playable notes in every season, time and era", () => {
    for (const theme of themes) {
      for (const phrase of [...theme.melody, ...theme.bridge]) {
        expect(
          phrase
            .split(" ")
            .reduce((sum, token) => sum + Number(token.split(":")[1]), 0),
        ).toBe(4);
      }
    }
    for (const season of seasons)
      for (const period of periods)
        for (const era of ["pastoral", "chamber", "electronic"] as const) {
          expect(slotThemes(season)).toHaveLength(2);
          for (const theme of slotThemes(season)) {
            const score = compose({ season, period, era, themeId: theme.id });
            expect(score.bpm).toBeGreaterThanOrEqual(50);
            expect(score.notes.length).toBeGreaterThan(300);
            for (const n of score.notes) {
              expect(n.beat).toBeGreaterThanOrEqual(0);
              expect(n.beat + n.duration).toBeLessThanOrEqual(
                score.beats + 0.1,
              );
              expect(n.midi).toBeGreaterThanOrEqual(24);
              expect(n.midi).toBeLessThanOrEqual(108);
              expect(n.duration).toBeGreaterThan(0);
              expect(Number.isFinite(n.velocity)).toBe(true);
            }
          }
        }
  });
  it("preserves every melody note and rhythm across eras", () => {
    for (const theme of themes) {
      const melodies = (["pastoral", "chamber", "electronic"] as const).map(
        (era) =>
          compose({ ...defaultArrangement, themeId: theme.id, era })
            .notes.filter((n) => n.stem === "melody")
            .map((n) => [n.beat, n.duration, n.midi]),
      );
      expect(melodies[0]).toEqual(melodies[1]);
      expect(melodies[1]).toEqual(melodies[2]);
    }
  });
  it("fills every bar of the place and era themes in every time of day", () => {
    for (const theme of culturalThemes) {
      for (const phrase of [
        ...theme.melody,
        ...theme.bridge,
        ...(theme.groove ?? []),
        ...(theme.bridgeGroove ?? []),
      ])
        expect(
          phrase
            .split(" ")
            .reduce((sum, token) => sum + Number(token.split(":")[1]), 0),
        ).toBe(theme.meter);
      for (const period of periods) {
        const score = compose({
          ...defaultArrangement,
          period,
          themeId: theme.id,
        });
        expect(score.theme.id).toBe(theme.id);
        expect(score.beats).toBe(32 * theme.meter);
        for (const n of score.notes) {
          expect(n.beat + n.duration).toBeLessThanOrEqual(score.beats + 0.1);
          expect(n.duration).toBeGreaterThan(0);
          expect(n.midi).toBeGreaterThanOrEqual(24);
          expect(n.midi).toBeLessThanOrEqual(108);
        }
      }
    }
  });
  it("dresses every situation tune for every culture without losing a beat", () => {
    const length = (loop: string) => loop.split(" ").reduce((n, t) => n + Number(t.split(":")[1]), 0);
    for (const theme of situationThemes()) {
      const beats = theme.bars * theme.meter,
        score = compose({ ...defaultArrangement, themeId: theme.id });
      expect(score.theme.id, theme.id).toBe(theme.id);
      for (const layer of theme.layers)
        expect(beats % length(layer.loop), `${theme.id} ${layer.voice}`).toBe(0);
      expect(score.notes.some((n) => n.stem === "melody"), theme.id).toBe(true);
      for (const n of score.notes) {
        expect(n.beat + n.duration, theme.id).toBeLessThanOrEqual(beats + 1e-9);
        expect(n.midi, theme.id).toBeGreaterThanOrEqual(24);
        expect(n.midi, theme.id).toBeLessThanOrEqual(96);
      }
    }
    for (const tune of tunes.filter((t) => !t.everywhere)) {
      const five = compose({ ...defaultArrangement, themeId: `${tune.id}--east-asia` });
      const scale = tune.mode === "major" ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10];
      for (const n of five.notes.filter((n) => n.stem !== "percussion"))
        expect(scale, `${tune.id} ${n.midi}`).toContain((n.midi - tune.tonic + 120) % 12);
    }
    expect(situationTheme("passing", "european", 1300)).toBe("what-the-river-keeps--europe-medieval");
    expect(situationTheme("passing", "european", 1900)).toBe("what-the-river-keeps--europe-modern");
    expect(situationTheme("arrival", "andean", 1400, 1)).toBe("gate-left-open--andes");
    expect(situationTheme("timeslip", undefined)).toBe("the-year-turns-over--anywhere");
  });
  it.runIf(!!process.env.FULL)("loops every layer of the layered pieces within the piece", () => {
    for (const theme of [...layeredThemes, ...Object.values(interiorThemes)])
      for (const period of periods) {
        const score = compose({
          ...defaultArrangement,
          period,
          themeId: theme.id,
        });
        expect(score.theme.id).toBe(theme.id);
        expect(score.beats).toBe(theme.bars * theme.meter);
        expect(score.notes.length).toBeGreaterThan(50);
        for (const n of score.notes) {
          expect(n.beat + n.duration).toBeLessThanOrEqual(score.beats + 0.1);
          expect(n.duration).toBeGreaterThan(0);
          expect(n.midi).toBeGreaterThanOrEqual(24);
          expect(n.midi).toBeLessThanOrEqual(108);
        }
      }
    expect(culturalMusic("european", 1660).direct.map((t) => t.id)).toContain(
      "herengracht-ground",
    );
    for (const theme of layeredThemes.filter((t) => t.sections)) {
      expect(theme.sections![0].bar).toBe(0);
      for (const [i, section] of theme.sections!.entries()) {
        expect(section.bar).toBeLessThan(theme.bars);
        if (i) expect(section.bar).toBeGreaterThan(theme.sections![i - 1].bar);
      }
      for (const layer of theme.layers) {
        expect(layer.enter ?? 0).toBeLessThan(layer.exit ?? theme.bars);
        expect(layer.exit ?? theme.bars).toBeLessThanOrEqual(theme.bars);
        expect(
          layer.loop
            .split(" ")
            .reduce((sum, token) => sum + Number(token.split(":")[1]), 0),
        ).toBeGreaterThan(0);
      }
      expect((theme.bars * theme.meter * 60) / theme.bpm).toBeGreaterThan(120);
    }
  });
  it("matches dated soundtracks and preserves the minimum candidate lengths", () => {
    for (const themeId of [
      "where-the-horizon-leads",
      "hopewell-mica-morning",
      "jeitun-clay-hearths",
      "guila-naquitz-seed-gatherers",
      "soro-mikaya-first-ridge",
      "kona-open-strings",
      "issyk-kul-three-strings",
      "hoabinh-canopy-light",
      "jenne-jeno-river-market",
      "turkana-cattle-dusk",
      "cairo-courtyard-lamps",
    ]) {
      for (const period of periods) {
        const score = compose({ ...defaultArrangement, themeId, period });
        expect((score.beats * 60) / score.bpm).toBeGreaterThanOrEqual(180);
      }
    }
    for (const [culture, year, id] of [
      ["inner-eurasian", -6000, "jeitun-clay-hearths"],
      ["mesoamerican", -7500, "guila-naquitz-seed-gatherers"],
      ["andean", -5500, "soro-mikaya-first-ridge"],
      ["australian-pacific", 1975, "kona-open-strings"],
      ["inner-eurasian", 1970, "issyk-kul-three-strings"],
      ["southeast-asian", -6500, "hoabinh-canopy-light"],
      ["west-central-african", 750, "jenne-jeno-river-market"],
      ["east-southern-african", -2000, "turkana-cattle-dusk"],
      ["north-african-west-asian", 1250, "cairo-courtyard-lamps"],
      ["southeast-asian", -2000, "ban-chiang-rain-path"],
      ["inner-eurasian", -2000, "sintashta-last-light"],
      ["other-indigenous-american", 100, "hopewell-mica-morning"],
    ] as const) {
      expect(culturalMusic(culture, year).direct.map((t) => t.id)).toContain(
        id,
      );
    }
    const java = culturalMusic("southeast-asian", 1450);
    expect(java.direct.map((t) => t.id)).toContain("gongs-of-trowulan");
    const later = culturalMusic("southeast-asian", 1970);
    expect(later.direct.map((t) => t.id)).toContain("bali-kotekan");
    expect(later.family.map((t) => t.id)).not.toContain("ban-chiang-rain-path");
    expect(later.family.map((t) => t.id)).toContain("gongs-of-trowulan");
    expect(culturalMusic("andean", 1680).direct.map((t) => t.id)).toEqual([
      "cusco-apricot-dusk",
    ]);
    expect(culturalMusic("andean", 1500).direct.map((t) => t.id)).not.toContain(
      "cusco-apricot-dusk",
    );
    expect(culturalMusic("european", -6200).direct.map((t) => t.id)).toEqual([
      "lepenski-river-hearths",
    ]);
    expect(
      culturalMusic("south-asian", -4500).direct.map((t) => t.id),
    ).toContain("mehrgarh-rain-jars");
  });
  it("makes every registered song reachable and respects both date boundaries", () => {
    expect(anywhereThemes.map(t => t.id)).toContain("where-the-horizon-leads");
    expect(layeredThemes.map(t => t.id)).not.toContain("twelve-clocks");
    const placeThemes = [...culturalThemes, ...layeredThemes];
    const all = [...themes, ...placeThemes];
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    for (const theme of placeThemes) {
      if ("anywhere" in theme && theme.anywhere) {
        expect(anywhereThemes).toContain(theme);
        continue;
      }
      expect(theme.years[1] - theme.years[0]).toBeGreaterThanOrEqual(30);
      for (const culture of [theme.culture].flat()) {
        for (const year of theme.years)
          expect(culturalMusic(culture, year).direct).toContain(theme);
        for (const year of [theme.years[0] - 1, theme.years[1] + 1])
          expect(culturalMusic(culture, year).family).not.toContain(theme);
      }
      const year = Math.min(
        2026,
        Math.max(-12999, Math.round((theme.years[0] + theme.years[1]) / 2)),
      );
      expect(
        places.some((place) =>
          culturalMusic(
            placeAtYear(place, year).culture,
            year,
            place,
          ).direct.includes(theme),
        ),
      ).toBe(true);
    }
    for (const [culture] of cultures) {
      expect(culturalMusic(culture, 2026).direct.length).toBeGreaterThanOrEqual(
        2,
      );
      for (const era of eras) {
        const { direct, family } = culturalMusic(culture, era.sample.year);
        expect(new Set(family.map((t) => t.id)).size).toBe(family.length);
        expect(family).toEqual([...direct, ...anywhereThemes]);
      }
    }
    const tokyo = { lon: 139.7, lat: 35.7 };
    const tokyo1984 = culturalMusic("east-asian", 1984, tokyo);
    expect(tokyo1984.current.map((t) => t.id).sort()).toEqual([
      "bus-stop-umbrella",
      "red-lantern-last-order",
      "rice-field-cassette",
      "route-246",
      "shotengai-shutters-up",
    ]);
    expect(tokyo1984.direct.map((t) => t.id)).toContain("moon-heian");
    expect(tokyo1984.current.map((t) => t.id)).not.toContain("moon-heian");
    expect(culturalMusic("east-asian", 1700, tokyo).current.map((t) => t.id)).toEqual(["moon-heian"]);
    expect(culturalMusic("european", 1969).direct.map((t) => t.id)).toContain(
      "houston-1969",
    );
    expect(
      culturalMusic("mesoamerican", 1975, {
        lon: -157.86,
        lat: 21.31,
      }).direct.map((t) => t.id),
    ).toContain("kona-open-strings");
    expect(
      culturalMusic("west-central-african", 1650, {
        lon: 37.47,
        lat: 12.6,
      }).direct.map((t) => t.id),
    ).toContain("gondar-rains");
    expect(
      culturalMusic("mesoamerican", 1975, {
        lon: -99.13,
        lat: 19.43,
      }).direct.map((t) => t.id),
    ).not.toContain("kona-open-strings");
  });
  it("rotates every eligible regional and shared song without repeats or starvation", () => {
    const local = culturalMusic("east-asian", 2026).direct;
    const shared = [...themes, ...anywhereThemes];
    const rotation = new MusicRotation(local, shared);
    const heard: string[] = [];
    let previous: string | undefined;
    for (let i = 0; i < (local.length + 2) * shared.length; i++) {
      const id = rotation.next(previous);
      expect(id).not.toBe(previous);
      heard.push(id);
      previous = id;
    }
    const ids = new Set(local.map((t) => t.id));
    expect(new Set(heard.slice(0, local.length))).toEqual(ids);
    expect(heard.slice(local.length, local.length + 2).some((id) => ids.has(id))).toBe(false);
    expect(ids.has(heard[local.length + 2])).toBe(true);
    for (const t of shared) expect(heard).toContain(t.id);
    const rainy = new MusicRotation([{ id: "wet", rain: true }, { id: "dry" }], shared);
    expect(rainy.next(undefined, (t) => !t.rain)).toBe("dry");
    expect(rainy.nextLocal(undefined, (t) => !t.rain)).toBeUndefined();
    const fallback = new MusicRotation([], shared);
    const fell = Array.from({ length: shared.length }, () => fallback.next());
    expect(new Set(fell)).toEqual(new Set(shared.map((t) => t.id)));
    const single = new MusicRotation([local[0]], shared);
    expect(single.next(local[0].id)).not.toBe(local[0].id);
    expect(single.next()).toBe(local[0].id);
  });
  it("maps the provisional calendar at boundaries and wraps the year", () => {
    expect(worldMusicSlot(0)).toEqual({ season: "spring", period: "night" });
    for (const [hour, period] of [
      [5, "dawn"],
      [8, "day"],
      [17, "dusk"],
      [20, "night"],
    ] as const)
      expect(worldMusicSlot(hour * 3600).period).toBe(period);
    expect(worldMusicSlot(28 * 86400).season).toBe("summer");
    expect(worldMusicSlot(56 * 86400).season).toBe("autumn");
    expect(worldMusicSlot(84 * 86400).season).toBe("winter");
    expect(worldMusicSlot(112 * 86400).season).toBe("spring");
    expect(midi("C4")).toBe(60);
    expect(midi("F#4")).toBe(66);
    expect(() => midi("garbage")).toThrow();
  });
  it("gives every material, food, coin and pen a short, finite sound", () => {
    const sounds = [
      ...(
        [
          "stone",
          "metal",
          "wood",
          "pottery",
          "earth",
          "shell",
          "food",
          "soft",
        ] as const
      ).map(handling.takeUp),
      ...(["crunch", "chew", "leafy"] as const).flatMap((b) => [
        handling.eat(b, false),
        handling.eat(b, true),
      ]),
      ...(["metal", "shell", "paper"] as const).map((money) =>
        handling.pay(money, 12),
      ),
      ...(["charcoal", "clay", "brush", "pen", "pencil", "tap"] as const).map(
        handling.writing,
      ),
      handling.drink(),
      handling.barter("stone", "food"),
      handling.pageTurn(),
    ];
    for (const sound of sounds) {
      expect(sound.length).toBeGreaterThan(0);
      for (const layer of sound) {
        expect(Number.isFinite(layer.freq) && Number.isFinite(layer.gain)).toBe(
          true,
        );
        expect(layer.at + layer.dur).toBeLessThan(1.6);
      }
    }
    expect(handling.writingTool(-2500, "north-african-west-asian")).toBe(
      "clay",
    );
    expect(handling.writingTool(1200, "east-asian")).toBe("brush");
    expect(handling.materialOf("flint")).toBe("stone");
    expect(handling.moneyOf("coin")).toBe("metal");
  });
  it("provides finite, bounded SFX cues", () => {
    for (const entry of catalog) {
      const sound = entry.make();
      expect(sound.length).toBeGreaterThan(0);
      for (const layer of sound) {
        expect(layer.at + layer.dur, entry.name).toBeLessThan(entry.name === "Event · death" ? 3.5 : entry.name === "Event · injured" ? 4.5 : 2.5);
        expect(layer.gain).toBeGreaterThan(0);
        expect(layer.gain).toBeLessThanOrEqual(0.5);
        expect(layer.freq).toBeGreaterThan(20);
      }
    }
  });
});

describe("town ambience", () => {
  it("hears the occupied institution, its tools and the surface underfoot", () => {
    const scene = (id: string) => listeningScenes.find(s => s.id === id)!.scene;
    const hear = (id: string) => ambienceFor(scene(id)).activity!;
    expect(hear("london-ward").cues).toContain("wheels");
    expect(hear("edo-ward")).toMatchObject({ground:"fiber", cues:expect.arrayContaining(["cup"])});
    expect(hear("edo-ward").cues).not.toContain("wheels");
    expect(hear("yamen-office").tool).toBe("brush");
    expect(hear("board-school").tool).toBe("pencil");
    expect(hear("bazaar-pottery").cues).toContain("cup");
    const ward = scene("london-ward");
    expect(ambienceFor({...ward, indoors:false}).activity).toBeUndefined();
    expect(ambienceFor({...ward, peopleNear:0}).activity).toBeUndefined();
    expect(ambienceFor({...ward, room:{...ward.room!, distance:9}}).activity!.level).toBeLessThan(hear("london-ward").level);
  });
  it("hears each period's street and hours", () => {
    expect(townKindFor(-4000, 90)).toBe("village");
    expect(townKindFor(100, 40)).toBe("village");
    expect(townKindFor(100, 90)).toBe("town");
    expect(townKindFor(1880, 90)).toBe("industrial");
    expect(townKindFor(1990, 90)).toBe("modern");
    expect(bellFor("Islam", 1200)).toBe("adhan");
    expect(bellFor("Latin Christian", 400)).toBeUndefined();
    expect(bellFor("Latin Christian", 1300)).toBe("church");
    expect(bellFor("Roman", 100)).toBeUndefined();
    expect(bellFor(undefined, 1900)).toBe("whistle");
    expect(bellFor("Orthodox Christian", 1700, 23.7, 38)).toBe("semantron");
    expect(bellFor("Orthodox Christian", 1911, 23.7, 38)).toBe("church");
    expect(bellFor("Orthodox Christian", 1700, 37.6, 55.7)).toBe("church");
    expect(bellFor("Theravada Buddhist", 1800, 100.5, 13.7)).toBe("temple");
    expect(bellFor("Buddhism", 1750, 139.7, 35.7)).toBe("toki");
  });
  it("keeps sacred sound tied to the people and shelter actually present", () => {
    const scene = listeningScenes.find(s=>s.id==="prayer-hall")!.scene;
    expect(ambienceFor(scene).activity?.cues).toEqual(["footsteps","recitation"]);
    expect(ambienceFor({...scene,peopleNear:0}).activity).toBeUndefined();
    expect(ambienceFor({...scene,room:{...scene.room!,openAir:true}})).toMatchObject({inside:0,room:0});
  });

  it("hears a drizzle, a downpour and what the rain falls on", () => {
    const mix = (id: string) => ambienceFor(listeningScenes.find((s) => s.id === id)!.scene);
    const drizzle = mix("drizzle-meadow"),
      storm = mix("thunderstorm");
    expect(drizzle.rain).toBeLessThan(0.25);
    expect(drizzle.music).toBeGreaterThan(0.9);
    expect(drizzle.thunder).toBe(0);
    expect(storm.thunder).toBeGreaterThan(0);
    expect(storm.music).toBeLessThan(0.5);
    expect(mix("boreal-rain").surface).toBe("needles");
    expect(mix("town-rain").surface).toBe("paving");
    expect(mix("monsoon-night").frogs).toBeGreaterThan(0);
    // Wet days vary: tropical rain runs heavier than northern drizzle.
    const wet = (climate: string) =>
      Array.from({ length: 400 }, (_, d) => weatherAt("s", climate, "summer", d * 86400 + 12 * 3600))
        .filter((w) => w.condition === "rain");
    const mean = (ws: { rain: number }[]) => ws.reduce((a, w) => a + w.rain, 0) / ws.length;
    expect(mean(wet("tropical"))).toBeGreaterThan(mean(wet("boreal")) + 0.2);
    expect(wet("temperate").every((w) => w.rain > 0 && w.rain <= 1)).toBe(true);
  });
});


describe("soundtrack setting updates", () => {
  it("reserves regional arrival motifs for plot resolutions instead of map crossings", async () => {
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("document", { addEventListener() {}, removeEventListener() {} });
    const director = new AudioDirector();
    const cue = vi.spyOn(director, "cue").mockResolvedValue(undefined);
    try {
      director.setSetting("european", 1500, { lon: 10, lat: 45 });
      director.setSetting("european", 1500, { lon: 11, lat: 45 });
      director.setSetting("east-asian", 1500, { lon: 135, lat: 35 });
      expect(cue).not.toHaveBeenCalled();
      await director.plotResolution();
      await director.plotResolution();
      expect(cue.mock.calls.map(([id]) => id)).toEqual([
        situationTheme("arrival", "east-asian", 1500, 0),
        situationTheme("arrival", "east-asian", 1500, 1),
      ]);
      director.setSetting("east-asian", 1900, { lon: 135, lat: 35 });
      expect(cue).toHaveBeenLastCalledWith(situationTheme("timeslip", "east-asian", 1900));
    } finally {
      director.dispose();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });

  it("distinguishes risky ground, warnings and attacks without treating ordinary wildlife as combat", () => {
    const pos = { x: 0, y: 0, space: "outside" };
    const animal = { pos, members: [{ x: 2, y: 0, hp: 10 }], warning: 120 } as FaunaGroup;
    expect(threatMusic(0, [], pos, 100)).toBeUndefined();
    expect(threatMusic(1, [], pos, 100)).toBeUndefined();
    expect(threatMusic(2, [], pos, 100)).toBe("danger");
    expect(threatMusic(3, [], pos, 100)).toBe("combat");
    expect(threatMusic(0, [animal], pos, 100)).toBe("danger");
    expect(threatMusic(0, [{ ...animal, warning: undefined, state: "chase" }], pos, 100)).toBeUndefined();
    expect(threatMusic(0, [{ ...animal, provoked: 120 }], pos, 100)).toBe("danger");
    expect(threatMusic(0, [{ ...animal, provoked: 120, attack: { n: 0, phase: "windup", until: 110 } }], pos, 100)).toBe("combat");
    expect(threatMusic(0, [animal], pos, 130)).toBeUndefined();
    expect(threatMusic(0, [animal], { ...pos, x: 30 }, 100)).toBeUndefined();
    expect(threatMusic(0, [animal], { ...pos, space: "house" }, 100)).toBeUndefined();
    expect(threatMusic(0, [{ ...animal, members: [] }], pos, 100)).toBeUndefined();
  });

  it("plays a score larger than the note cache from worker buffers as the music advances", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("document", { addEventListener() {}, removeEventListener() {} });
    let requests = 0, resetWorker: (() => void) | undefined;
    vi.stubGlobal("Worker", class {
      onmessage?: (message: unknown) => void;
      onerror?: (error: { message: string }) => void;
      constructor() { resetWorker = () => this.onerror?.({ message: "finished" }); }
      postMessage({ id, midi }: { id: number; midi: number }) {
        requests++;
        queueMicrotask(() => this.onmessage?.({ data: { id, data: Float32Array.of(midi) } }));
      }
      terminate() {}
    });
    const gain = { setValueAtTime() {}, linearRampToValueAtTime() {}, cancelAndHoldAtTime() {} };
    const ctx = {
      currentTime: 0, state: "running", sampleRate: 48000, close() {},
      createGain: () => ({ gain, connect() {}, disconnect() {} }),
      createBuffer: () => ({ midi: 0, copyToChannel(data: Float32Array) { this.midi = data[0]; } }),
    };
    vi.spyOn(synth, "createMix").mockReturnValue({ stems: {}, disconnect() {} } as synth.MixBus);
    const scheduled = vi.spyOn(synth, "scheduleNote").mockReturnValue({
      addEventListener() {}, stop() {},
    } as unknown as AudioBufferSourceNode);
    const director = new AudioDirector();
    const transport = director as unknown as { ctx: typeof ctx; tick(): void };
    transport.ctx = ctx;
    try {
      director.configure({ ...defaultArrangement, themeId: "chartres-stone-bridge", period: "day" });
      const score = director.score;
      expect(new Set(score.notes.map(n => [n.voice, n.midi, n.cents, n.bend].join())).size).toBeGreaterThan(128);
      Object.assign(director.getSnapshot(), { music: true });
      await director.play();
      expect(requests).toBeGreaterThan(0);
      expect(requests).toBeLessThan(128);
      for (ctx.currentTime = 0; ctx.currentTime < score.beats * 60 / score.bpm; ctx.currentTime += 0.1) {
        transport.tick();
        await Promise.resolve();
      }
      expect(requests).toBeGreaterThan(128);
      expect(scheduled.mock.calls.map(([, , , , , buffer]) => (buffer as unknown as { midi: number }).midi))
        .toEqual(score.notes.map(n => n.midi));
    } finally {
      director.dispose();
      resetWorker?.();
      vi.useRealTimers();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });

  it("queues danger until a track ends, plays it through safety, and lets combat interrupt", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("document", { addEventListener() {}, removeEventListener() {} });
    const director = new AudioDirector();
    const transport = director as unknown as {
      ctx: { currentTime: number; close(): Promise<void> };
      run: { score: { bpm: number; beats: number }; start: number; offset: number };
      tick(): void;
      retire(): void;
    };
    vi.spyOn(transport, "retire").mockImplementation(() => {});
    vi.spyOn(director, "play").mockResolvedValue(undefined);
    transport.ctx = { currentTime: 9, close: async () => {} };
    const finish = () => {
      transport.run = { score: { bpm: 60, beats: 8 }, start: 0, offset: 0 };
      transport.tick();
    };
    const theme = () => director.getSnapshot().arrangement.themeId;
    try {
      director.setSetting("european", 1500);
      Object.assign(director.getSnapshot(), { playing: true });
      const original = theme();
      director.setThreat("danger");
      expect(theme()).toBe(original);
      director.setThreat(undefined);
      expect(theme()).toBe(original);
      finish();
      expect(theme()).toBe("under-watchful-skies--anywhere");
      director.setInterior("home");
      vi.advanceTimersByTime(10000);
      expect(theme()).toBe("under-watchful-skies--anywhere");
      finish();
      expect(theme()).toBe(interiorThemes.home.id);
      director.setThreat("combat");
      director.setThreat(undefined);
      expect(theme()).toBe("stand-your-ground--anywhere");
      vi.advanceTimersByTime(5000);
      director.setThreat("combat");
      director.setThreat(undefined);
      vi.advanceTimersByTime(5000);
      expect(theme()).toBe("stand-your-ground--anywhere");
      vi.advanceTimersByTime(1000);
      expect(theme()).toBe(interiorThemes.home.id);
      director.setSituation("danger");
      director.setThreat("combat");
      expect(theme()).toBe("stand-your-ground--anywhere");
      director.setThreat(undefined);
      director.setSituation("passing");
      vi.advanceTimersByTime(10000);
      expect(theme()).toBe(situationTheme("passing", "european", 1500));
    } finally {
      director.dispose();
      vi.useRealTimers();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });

  it.each([4, 5, 6, 12, 18])("plays all regional music at hour %s before falling back to shared and clock themes", (hour) => {
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("document", { addEventListener() {}, removeEventListener() {} });
    const director = new AudioDirector();
    try {
      const direct = culturalMusic("east-asian", 1500).direct.map((t) => t.id);
      director.setClock(hour * 3600, true);
      director.setSetting("east-asian", 1500);
      expect(direct).toContain(director.getSnapshot().arrangement.themeId);
      for (let i = 1; i < direct.length; i++) {
        director.follow(true);
        expect(direct).toContain(director.getSnapshot().arrangement.themeId);
      }
      director.follow(true);
      expect([...themes, ...anywhereThemes].map((t) => t.id))
        .toContain(director.getSnapshot().arrangement.themeId);
    } finally {
      director.dispose();
      vi.unstubAllGlobals();
    }
  });

  it("skips making effects when muted or when effects volume is zero", async () => {
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("document", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
    const director = new AudioDirector();
    const cue = vi.fn(() => catalog[0].make());
    try {
      director.mute();
      await director.sound(cue, "test");
      director.mute();
      director.setVolume("sfxVolume", 0);
      await director.sound(cue, "test");
      expect(cue).not.toHaveBeenCalled();
    } finally {
      director.dispose();
      vi.unstubAllGlobals();
    }
  });

  it.each(["playing", "loading"] as const)("keeps an outdoor piece while %s when the setting changes", (transport) => {
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("document", { addEventListener() {}, removeEventListener() {} });
    const director = new AudioDirector();
    const configure = vi.spyOn(director, "configure");
    try {
      director.setSetting("european", 1500, { lon: 10, lat: 45 });
      expect(configure).toHaveBeenCalledTimes(1);
      Object.assign(director.getSnapshot(), { [transport]: true, beat: 48 });
      const before = director.getSnapshot();
      director.setSetting("european", 1501, { lon: 10, lat: 45 });
      director.setSetting("east-asian", 1501, { lon: 135, lat: 35 });
      director.setSetting(undefined, undefined);
      expect(director.getSnapshot()).toBe(before);
      expect(configure).toHaveBeenCalledTimes(1);
      director.setInterior("home");
      expect(director.getSnapshot().arrangement.themeId).toBe(interiorThemes.home.id);
      expect(director.getSnapshot().beat).toBe(0);
    } finally {
      director.dispose();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });
});

it("plays door and gear cues only for new, successful commands", () => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("document", { addEventListener() {}, removeEventListener() {} });
  const engine = createSession();
  const runtime = new Runtime(engine, { cacheTerrain: false });
  const director = new AudioDirector();
  const event = vi.spyOn(director, "event").mockResolvedValue(undefined);
  const sound = vi.spyOn(director, "sound").mockResolvedValue(undefined);
  try {
    const house = engine.world.places.find((p) => p.access === "household" && p.owner !== "player")!;
    const door = engine.doorOf(house.id)!;
    door.open = false;
    engine.state.player.pos = { ...doorApproach(house), space: "outside" };
    const knock = {
      actionId: "door-knock",
      expectedRevision: engine.state.revision,
      command: { type: "interact", action: "knock", target: door.id } as const,
    };
    expect(runtime.act(knock).status).toBe("completed");
    expect(runtime.act(knock).status).toBe("completed");

    door.open = false;
    engine.state.permissions[house.owner] = engine.state.clock + 3600;
    expect(runtime.command({ type: "interact", action: "open", target: door.id })?.status).toBe("completed");
    expect(runtime.command({ type: "interact", action: "close", target: door.id })?.status).toBe("completed");
    expect(runtime.command({ type: "interact", action: "close", target: door.id })?.status).toBe("rejected");
    expect(event.mock.calls.map(([id]) => id)).toEqual(["knock", "door", "doorClose"]);

    engine.state.player.inventory.tool = 1;
    expect(runtime.command({ type: "hold", item: "tool" })?.status).toBe("completed");
    expect(runtime.command({ type: "stow" })?.status).toBe("completed");
    expect(runtime.command({ type: "stow" })?.status).toBe("rejected");
    expect(sound.mock.calls.map(([, key]) => key)).toEqual(["gear", "gear"]);
  } finally {
    director.dispose();
    runtime.dispose();
    vi.unstubAllGlobals();
  }
});

it("triggers playful home music only when happy young children are near or recently spoken with", () => {
  const kid = { id: "k1", kind: "human", age: 6, pos: { space: "h1", x: 5, y: 4 }, hunger: 20, trust: 2, activity: "Playing" };
  const base = {
    clock: 36000,
    player: { id: "p", pos: { space: "h1", x: 4, y: 4 }, relations: [{ other: "k1", kind: "child" }] },
    actors: [kid],
    kin: { since: 0, said: {}, talked: {} },
  };
  expect(happyYoungChildNear(base as never)).toBe(true);
  expect(happyYoungChildNear({ ...base, actors: [{ ...kid, hunger: 70 }] } as never)).toBe(false);
  expect(happyYoungChildNear({ ...base, actors: [{ ...kid, trust: -1 }] } as never)).toBe(false);
  expect(happyYoungChildNear({ ...base, actors: [{ ...kid, activity: "Asleep" }] } as never)).toBe(false);
  const far = { ...base, actors: [{ ...kid, pos: { space: "outside", x: 50, y: 50 } }] };
  expect(happyYoungChildNear(far as never)).toBe(false);
  expect(happyYoungChildNear({ ...far, kin: { since: 0, said: {}, talked: { k1: 35500 } } } as never)).toBe(true);
});

describe("the improved soundscape", () => {
  const level = (x: Float32Array) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);

  it("speaks every language family in finite, bounded sound of about the asked length", () => {
    for (const id of Object.keys(tongues) as TongueId[]) {
      const said = utter(id, { kind: "woman", self: 0.4 }, 2, "?");
      expect(said.every((v) => Math.abs(v) <= 1), id).toBe(true);
      expect(level(said), id).toBeGreaterThan(0.05);
      expect(said.length / 22050, id).toBeGreaterThan(1.2);
      expect(said.length / 22050, id).toBeLessThan(3);
    }
  });

  it("hears the language of the place and year", () => {
    const heard: [number, number, number, TongueId][] = [
      [-0.1, 51.5, 1650, "english"], [2.35, 48.85, 1850, "french"], [31.2, 30, 1350, "semitic"], [51.7, 32.6, 1650, "iranian"],
      [116.4, 39.9, 1000, "mandarin"], [135.8, 35, 1700, "japonic"], [103.9, 13.4, 1900, "khmer"], [-99.1, 19.4, 1350, "nahuatl"],
      [-99.1, 19.4, 1750, "romance"], [-72, -13.5, 1650, "quechuan"], [39.2, -6.2, 1900, "bantu"], [-149.5, -17.6, 1770, "polynesian"],
    ];
    for (const [lon, lat, year, tongue] of heard) expect(tongueAt(lon, lat, year), `${lon},${lat} ${year}`).toBe(tongue);
    // Every language the history content can name has a voice.
    for (const place of places)
      for (const year of [-3000, -500, 300, 1000, 1400]) {
        const window = languageWindow(place.lon, place.lat, year);
        for (const h of window && "hypotheses" in window ? window.hypotheses : []) expect(tongueNamed(h.label), h.label).toBeDefined();
      }
  });

  it("says a typed line phrase by phrase, each once", () => {
    const text = "Good morning, friend. Will you sit?", said: string[] = [];
    let to = 0;
    for (let at = 0; at < text.length; at++) {
      const phrase = nextPhrase(text, at, to);
      if (phrase) said.push(text.slice(at, (to = at + phrase.length)));
    }
    expect(said).toEqual(["Good morning,", "friend.", "Will you sit?"]);
  });

  it("builds both sides of every comparison, and leaves the shipped sound alone", () => {
    for (const c of comparisons.filter((x) => x.make)) {
      const before = asBuild("current", c.make!), after = asBuild("improved", c.make!);
      expect(before.length && after.length, c.id).toBeGreaterThan(0);
      expect(before.some((l) => l.samples), c.id).toBe(false);
      expect(after.some((l) => l.samples), c.id).toBe(true);
      for (const l of after) expect(Number.isFinite(l.gain * l.dur * l.freq), c.id).toBe(true);
    }
  });

  it("writes loops that meet at the ends", () => {
    for (const loop of [beds.wind("leaves", 3), beds.surf(15), beds.stream(2), beds.lapping(4), beds.fire(3), beds.crowd("bantu", 4), beds.rainWash(2)])
      for (const side of loop) {
        expect(side.every(Number.isFinite)).toBe(true);
        expect(Math.abs(side[0] - side.at(-1)!)).toBeLessThan(6 * level(side) + 0.05);
      }
  });
});
