import { useState } from "react";
import { ArrowRight, CalendarDays, Check, Dices, House, Link2, MapPin, UserRound } from "lucide-react";
import { communityFor } from "../content/characters/resolve";
import { formatHistoricalYear } from "../core/calendar";
import { randomStart } from "../content/geography/random-start";
import { curatedStart } from "../content/geography/curated-starts";
import { openings } from "../content/geography/openings";
import { readQuick, readStartMode, startModes, writeStartMode } from "./start-mode";
import { places } from "../content/geography/places";
import { resolveSetting, settingFor } from "../content/geography/resolve";
import { scenarioUrl, settingForCoordinate } from "../content/geography/url";
import { StartPreview } from "./StartPreview";
import type { WorldSetting } from "../content/geography/types";
import { populateCharacter } from "../content/geography/character";
import { patterns, type Pattern } from "../content/settlements/profiles";
import { setVitalsEnabled, vitalsEnabled } from "../runtime/vitals";
import { AtlasMap } from "./AtlasMap";
import { FamilyStart } from "./FamilyStart";

export function WorldSetup({
  onStart,
  initialSeed,
  initialSetting,
}: {
  onStart: (start: { setting: WorldSetting; seed: string }) => void;
  initialSeed: string;
  initialSetting?: WorldSetting;
}) {
  const [base, setBase] = useState(() => initialSetting ?? randomStart(readStartMode()).setting);
  const [year, setYear] = useState(String(base.year));
  const [role, setRole] = useState(base.role);
  const [community, setCommunity] = useState(base.characterCommunity);
  const [pattern, setPattern] = useState<Pattern | "">("");
  const [seed, setSeed] = useState(initialSeed);
  const [mode, setMode] = useState(readStartMode);
  const [lockSeed, setLockSeed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [devMode, setDevMode] = useState(vitalsEnabled);
  const place = places.find((p) => p.id === base.placeId);
  const numericYear = Number(year);
  const validYear =
    year.trim() !== "" && Number.isInteger(numericYear) && numericYear >= -1000000 && numericYear <= 10000;
  const setting = !validYear
    ? undefined
    : numericYear === base.year
      ? base
      : place
        ? settingFor(place, numericYear)
        : settingForCoordinate(base.lat, base.lon, numericYear, seed, role);
  const preview =
    setting &&
    populateCharacter(
      {
        ...setting,
        ...(role.trim() && role.trim() !== setting.role
          ? { role: role.trim(), characterName: role.trim() }
          : {}),
        ...(community && community !== setting.characterCommunity
          ? { characterCommunity: community, characterName: "Traveler" }
          : {}),
        ...(pattern ? { settlementPattern: pattern } : {}),
      },
      seed,
    );
  const select = (next: WorldSetting) => {
    setBase(next);
    setYear(String(next.year));
    setRole(next.role);
    setCommunity(next.characterCommunity);
    setPattern("");
  };
  const choose = (id: string) => select(settingFor(places.find((p) => p.id === id)!));
  const reroll = () => {
    const next = curatedStart(base.placeId);
    select(settingFor(places.find((p) => p.id === next.placeId)!, next.year));
    setRole(next.role);
  };
  const copyLink = async () => {
    if (!preview) return;
    const rel = scenarioUrl(preview, {
      exact: lockSeed,
      seed: lockSeed ? seed : undefined,
      pace: readQuick() ? "quick" : undefined,
    });
    try {
      await navigator.clipboard.writeText(new URL(rel, location.origin).href);
    } catch {
      setCopyFailed(true);
      return;
    }
    setCopyFailed(false);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="weaver">
      <h2>More starts</h2>
      <div className="weaver-manual">
        <details>
          <summary>Choose on the atlas</summary>
          <div className="weaver-location">
            <AtlasMap
              lon={base.lon}
              lat={base.lat}
              onChoose={choose}
              onChoosePoint={(lat, lon) => {
                const next = settingForCoordinate(lat, lon, validYear ? numericYear : base.year, seed, role);
                if (next) select(next);
              }}
            />
            <small>Choose a place on the map. Shift-click for exact coordinates.</small>
          </div>
        </details>
        <details>
          <summary>Set the details yourself</summary>
          <label className="weaver-field">
            <MapPin />
            <span>Place</span>
            <div className="place-pick">
              <select aria-label="Place" value={base.placeId} onChange={(e) => choose(e.target.value)}>
                {!place && <option value={base.placeId}>{base.location}</option>}
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Another curated start"
                title="Another curated start"
                onClick={(e) => {
                  e.preventDefault();
                  reroll();
                }}
              >
                <Dices />
              </button>
            </div>
          </label>
          <label className="weaver-field">
            <CalendarDays />
            <span>Starting year</span>
            <input
              aria-label="Starting year"
              type="number"
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
              }}
            />
            <small>
              {Number.isInteger(Number(year)) && String(year) !== ""
                ? `${formatHistoricalYear(Number(year))} · a minus sign for BCE`
                : "A minus sign for BCE"}
            </small>
          </label>
          <label className="weaver-field">
            <House />
            <span>Settlement layout</span>
            <select value={pattern} onChange={(e) => setPattern(e.target.value as Pattern | "")}>
              <option value="">Choose from the setting</option>
              {patterns.map((p) => (
                <option key={p} value={p}>
                  {
                    {
                      farmstead: "Farmstead",
                      clustered: "Clustered village",
                      roadside: "Roadside village",
                      dense: "Dense town",
                      planned: "Planned streets",
                      waterfront: "Waterfront settlement",
                      encampment: "Herding camp",
                      band: "Foraging band camp",
                    }[p]
                  }
                </option>
              ))}
            </select>
          </label>
          {base.lon >= -84 &&
            base.lon <= -75 &&
            base.lat >= 35 &&
            base.lat <= 40 &&
            numericYear >= 1607 &&
            numericYear < 1750 && (
              <label className="weaver-field">
                <UserRound />
                <span>Starting community</span>
                <select
                  aria-label="Starting community"
                  value={community ?? communityFor(base)}
                  onChange={(e) => setCommunity(e.target.value as WorldSetting["characterCommunity"])}
                >
                  <option value="english-colonial">English colonial household</option>
                  <option value="indigenous-local">Indigenous local community</option>
                  {numericYear >= 1619 && (
                    <option value="african-diaspora">African-descended community</option>
                  )}
                </select>
                <small>Chooses this starting community, not the population of all Virginia.</small>
              </label>
            )}
          <label className="weaver-field">
            <UserRound />
            <span>Role</span>
            <input
              aria-label="Role"
              maxLength={100}
              placeholder="Choose from the setting"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
              }}
            />
          </label>
        </details>
        <FamilyStart
          onStart={({ prompt, year, at: [lat, lon], work, place }, named, surname) => {
            const role = prompt.split(" in ")[0];
            const world = settingForCoordinate(lat, lon, year, seed, role);
            if (world)
              select({
                ...world,
                location: place?.split(",")[0] ?? world.location,
                role,
                brief: { work },
                characterCommunity: named,
                familyName: surname,
                characterName: "Traveler",
              });
          }}
        />
        <details>
          <summary>Browse starting lives</summary>
          <div className="opening-grid">
            {openings.map((opening) => (
              <button
                key={opening.id}
                onClick={() => {
                  const result = resolveSetting(opening.prompt, seed);
                  if ("setting" in result) select(result.setting);
                }}
              >
                {opening.title}
                <small>{opening.detail}</small>
              </button>
            ))}
          </div>
        </details>
        <details>
          <summary>Random start preferences</summary>
          {startModes.map((m) => (
            <label key={m.value} className="weaver-option">
              <input
                type="radio"
                checked={mode === m.value}
                name="start-mode"
                onChange={() => {
                  setMode(m.value);
                  writeStartMode(m.value);
                  const start = randomStart(m.value);
                  setSeed(start.seed);
                  select(start.setting);
                }}
              />
              <span>
                {m.label}
                <small>{m.hint}</small>
              </span>
            </label>
          ))}
        </details>
        {import.meta.env.DEV && (
          <label className="weaver-option">
            <input
              type="checkbox"
              checked={devMode}
              onChange={(e) => {
                setDevMode(e.target.checked);
                setVitalsEnabled(e.target.checked);
              }}
            />
            Show developer diagnostics
          </label>
        )}
      </div>
      {preview ? (
        <StartPreview setting={preview} />
      ) : (
        <p role="alert">Enter a whole year between −1,000,000 and 10,000.</p>
      )}
      {copyFailed && <p role="alert">Couldn’t copy the link. Allow clipboard access and try again.</p>}
      <div className="weaver-bottom">
        <div className="weaver-share">
          <button className="quiet-button" disabled={!preview} onClick={() => void copyLink()}>
            {copied ? <Check size={16} /> : <Link2 size={16} />}
            <span>{copied ? "Link copied" : "Copy link"}</span>
          </button>
          <label className="weaver-lock-seed">
            <input type="checkbox" checked={lockSeed} onChange={(e) => setLockSeed(e.target.checked)} />
            Same world
          </label>
        </div>
        <button
          className="filled-button"
          disabled={!preview}
          onClick={() => preview && onStart({ setting: preview, seed })}
        >
          Begin <ArrowRight />
        </button>
      </div>
    </div>
  );
}
