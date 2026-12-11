import { useState } from "react";
import type { Suggestion } from "../content/ancestry/suggest";
import type { WorldSetting } from "../content/geography/types";

type Community = WorldSetting["characterCommunity"];
// The naming community of each family once it has settled in the United States.
export const NAMING: Record<string, Community> = {
  "african-american": "african-diaspora", "gullah-geechee": "african-diaspora",
  mexican: "us-latino", tejano: "us-latino", hispano: "us-latino", "puerto-rican": "us-latino", cuban: "us-latino",
  irish: "us-irish", italian: "us-italian", sicilian: "us-italian", polish: "us-polish", ashkenazi: "us-jewish",
  armenian: "us-armenian", portuguese: "us-portuguese", japanese: "us-japanese",
  acadian: "us-acadian", czech: "us-czech", filipino: "us-filipino", "french-canadian": "us-french-canadian", greek: "us-greek", korean: "us-korean", levantine: "us-levantine", lithuanian: "us-lithuanian", okinawan: "us-okinawan", russian: "us-russian", rusyn: "us-rusyn", sikh: "us-sikh", finnish: "us-finnish", hungarian: "us-hungarian", slovak: "us-slovak", croatian: "us-croatian", danish: "us-danish", basque: "us-basque", assyrian: "us-assyrian", "west-indian": "us-west-indian", haitian: "us-haitian", vietnamese: "us-vietnamese", hmong: "us-hmong", indian: "us-asian-indian",
  dominican: "us-latino", salvadoran: "us-latino",
  chinese: "us-chinese", cherokee: "indigenous-local", dine: "indigenous-local",
  english: "us-anglo", "scots-irish": "us-anglo", "anglo-american": "us-anglo", scottish: "us-anglo", welsh: "us-anglo",
  german: "us-anglo", swedish: "us-anglo", norwegian: "us-anglo", dutch: "us-anglo",
};

const SIDES = ["Father's side", "Mother's side"];
const STATUS: Record<string, string> = { documented: "documented", inference: "likely", hypothesis: "possible" };
const odds = (p: number) => (p >= 0.5 ? "likely" : p >= 0.2 ? "possible" : "less likely");
const blank = () => ({ surname: "", place: "", decade: "" });

export function FamilyStart({ disabled, onStart }: { disabled: boolean; onStart: (start: { prompt: string; year: number; at: number[]; work: string; place?: string }, community: Community, familyName: string) => void }) {
  const [rows, setRows] = useState([blank(), blank()]);
  const [found, setFound] = useState<(Suggestion[] | undefined)[]>([]);
  const [chosen, setChosen] = useState<[number, string]>();

  const edit = (i: number, field: keyof ReturnType<typeof blank>, value: string) =>
    setRows(rows.map((r, j) => (j === i ? { ...r, [field]: value } : r)));
  const suggest = async () => {
    setChosen(undefined);
    // Loaded on demand: the community table is ~150 KB the start screen should not carry.
    const { suggestAncestors } = await import("../content/ancestry/suggest");
    setFound(await Promise.all(rows.map((r) => r.surname.trim() ? suggestAncestors({ surname: r.surname, place: r.place || undefined, decade: Number(r.decade) || undefined }) : undefined)));
  };
  const pick = found[chosen?.[0] ?? -1]?.find((s) => s.community.key === chosen?.[1]);
  const given = chosen && rows[chosen[0]];

  return (
    <details className="weaver-family">
      <summary>Start from your family</summary>
      {rows.map((r, i) => (
        <div key={i} className="weaver-family-row">
          <strong>{SIDES[i]}</strong>
          <input aria-label={`${SIDES[i]} surname`} placeholder="Family surname" maxLength={40} value={r.surname} onChange={(e) => edit(i, "surname", e.target.value)} />
          <input aria-label={`${SIDES[i]} place`} placeholder={i ? "Fresno, California" : "Boston"} value={r.place} onChange={(e) => edit(i, "place", e.target.value)} />
          <input aria-label={`${SIDES[i]} decade`} type="number" placeholder="1920" value={r.decade} onChange={(e) => edit(i, "decade", e.target.value)} />
          {found[i]?.length === 0 && <p>No good guess for this family yet.</p>}
          {found[i]?.map((s) => (
            <div key={s.community.key} className="weaver-family-guess">
              <b>{s.community.label}</b> <small>{odds(s.p)}</small>
              <p>{s.reasons.join(". ")}.</p>
              {[...s.community.starts, s.community.deeper].map((start, n) => {
                // The first start and the deeper one are in the homeland, where the family are locals.
                const named = n === 0 || n === s.community.starts.length || start.year < 1750 ? "local" : NAMING[s.community.key.split(":")[0]];
                return (
                <button key={start.prompt} disabled={disabled} onClick={() => { setChosen([i, s.community.key]); onStart(start, named, r.surname.trim().replace(/^\p{Ll}/u, (c) => c.toUpperCase())); }}>
                  {start.prompt}
                </button>
              );})}
            </div>
          ))}
        </div>
      ))}
      <button disabled={disabled || !rows.some((r) => r.surname.trim())} onClick={() => void suggest()}>Suggest</button>
      {pick && given && (
        <div className="weaver-family-note">
          <p>From you: {[given.surname.trim(), given.place.trim(), given.decade && `${Math.floor(Number(given.decade) / 10) * 10}s`].filter(Boolean).join(", ")}.</p>
          <p>The game's guess: {pick.community.label}</p>
          <ul>
            {pick.community.evidence.map((e) => (
              <li key={e.claim}>{e.claim} ({STATUS[e.status]})</li>
            ))}
          </ul>
          <p>Everything else in this life — name, household, work, the day — is invented.</p>
        </div>
      )}
    </details>
  );
}
