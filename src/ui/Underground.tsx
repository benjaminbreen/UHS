import type { Underground as Report } from "../content/ecology/mycorrhiza";
import { TILE_METRES } from "../core/types";

const guildName = {
  ecto: ["Sheath fungi", "ectomycorrhizal: they wrap the root tips and make mushrooms"],
  arbuscular: ["Inner-root fungi", "arbuscular mycorrhizal: they live inside root cells and make no mushrooms"],
  dual: ["Both kinds of root fungi", "ecto- and arbuscular mycorrhizal at once"],
  none: ["No root fungi", "non-mycorrhizal"],
} as const;

/** The tree's root fungi: what they are, how far they reach, and what passes along them. */
export function Underground({ at, x, y }: { at: Report; x: number; y: number }) {
  const [name, gloss] = guildName[at.guild];
  const stats: [string, string][] =
    at.guild === "none"
      ? [[`${at.rootReach} m`, "roots reach"]]
      : [
          [`${at.rootReach} m`, "roots reach"],
          [`${at.webReach} m`, "fungal web reaches"],
          [`${at.teaspoon.toLocaleString()} m`, "of fungal thread in a teaspoon of this soil"],
          [`${at.sugar} kg`, "of sugar paid to the fungi each year"],
          [`${Math.round(at.returns.share * 100)}%`, `of its ${at.returns.nutrient} arrives through the fungi`],
          [`${Math.round(at.colonised * 100)}%`, "of its fine roots hold fungus"],
        ];
  return (
    <div className="underground">
      <div className="underground-head">
        <span className="eyebrow">UNDERGROUND</span>
        <span className="underground-guild" title={gloss}>{name}</span>
      </div>
      <p>{at.summary}</p>
      {at.guild !== "none" && <Plan at={at} x={x} y={y} />}
      <dl className="underground-stats">
        {stats.map(([n, label]) => (
          <div key={label}>
            <dt>{n}</dt>
            <dd>{label}</dd>
          </div>
        ))}
      </dl>
      {at.fungi.length > 0 && (
        <>
          <h3>Likely partners here</h3>
          <ul className="underground-fungi">
            {at.fungi.map((f) => (
              <li key={f.latin}>
                <i style={f.cap ? { background: f.cap } : undefined} className={f.cap ? "" : "hidden-fruit"} />
                <div>
                  <b>{f.common}</b> <em>{f.latin}</em>
                  <span>{f.note}</span>
                </div>
              </li>
            ))}
          </ul>
          {at.fruiting && (
            <p className="underground-fruit">
              {at.fruiting.now ? "Mushrooms are up now: look along the web." : `Mushrooms come up in ${at.fruiting.when}.`}
            </p>
          )}
        </>
      )}
      {at.guild !== "none" && (
        <ul className="underground-key">
          <li><i style={{ background: "#ffe08a" }} />sugar going out to the fungi</li>
          <li><i style={{ background: "#9ae8ff" }} />water and nutrients coming back</li>
          {at.fixer && <li><i style={{ background: "#e88a9a" }} />root nodules of nitrogen-fixing bacteria</li>}
        </ul>
      )}
      {at.facts.length > 0 && (
        <ul className="underground-facts">
          {at.facts.map((f) => <li key={f}>{f}</li>)}
        </ul>
      )}
      <p className="underground-evidence">
        <b>Well established:</b> trees trade sugar for their fungi's nutrients and water.{" "}
        <b>Measured, but small:</b> some carbon passes between trees through shared fungi.{" "}
        <b>Still debated:</b> claims that trees use the web to feed their young or warn each other.
      </p>
      <p className="underground-evidence">Figures are estimates for a tree like this one, drawn from ranges measured in real soils.</p>
    </div>
  );
}

/** Seen from above: the tree, the neighbours its fungi reach, and the ones they do not. */
function Plan({ at, x, y }: { at: Report; x: number; y: number }) {
  const span = Math.max(at.webReach, 10) * 1.1;
  const s = 70 / span;
  const pos = (px: number, py: number) => [(px - x) * TILE_METRES * s, (py - y) * TILE_METRES * s] as const;
  const bar = at.webReach > 30 ? 20 : 10;
  return (
    <svg className="underground-plan" viewBox="-80 -80 160 160" role="img" aria-label={`Plan of the fungal web: ${at.links.length} plants joined within ${at.webReach} metres`}>
      <circle r={at.webReach * s} className="reach" />
      <circle r={at.rootReach * s} className="roots" />
      {at.links.map((l) => {
        const [lx, ly] = pos(l.x, l.y);
        return <line key={`l${l.x},${l.y}`} x2={lx} y2={ly} className={l.tree && l.shared === "strong" ? "strong" : "weak"} />;
      })}
      {at.apart.map((p) => {
        const [px, py] = pos(p.x, p.y);
        return <circle key={`a${p.x},${p.y}`} cx={px} cy={py} r={3} className="apart" />;
      })}
      {at.links.map((l) => {
        const [lx, ly] = pos(l.x, l.y);
        return <circle key={`n${l.x},${l.y}`} cx={lx} cy={ly} r={l.tree ? 3.5 : 1.8} className="joined" />;
      })}
      <circle r={5} className="self" />
      <line x1={-70} x2={-70 + bar * s} y1={72} y2={72} className="bar" />
      <text x={-70} y={67}>{bar} m</text>
    </svg>
  );
}
