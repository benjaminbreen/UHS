# Universal History Simulator

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)
![Node 22.12+](https://img.shields.io/badge/node-22.12%2B-339933.svg)

Universal History Simulator is a free, experimental game and educational
resource that I’m developing as a history professor interested in AI-assisted
historical simulations. You begin with a person, place and date — “a baker in
Ostia, 100 CE,” for example — and explore a generated world through the
activities and obligations of an ordinary life. Open a person's portrait and
choose **Life story** to read about their past. Live conversations use GPT-6.3
Astra Fast; the narrator still defaults to GPT-6 Luna.

The project is intended for both human and AI players. A student or someone
interested in history can play through the browser; an AI agent can observe
and act within the same simulation through a programmatic interface. Alongside
the game’s educational possibilities, I’m interested in using it to explore
how agents make decisions within historical circumstances. That remains an
open-ended experiment, and the simulation’s historical coverage and level of
detail are uneven.

![A baker in Rome, 100 CE: a neighbour's request, the day's tasks and the local map](docs/images/gameplay.png)

## Game structure

A starting description establishes a character, household and local setting.
A local parser, or an optional model-assisted interpreter, resolves the place
and date. Geographic data helps establish the landscape, while historical
profiles and procedural generation supply settlements, buildings, occupations,
clothing and daily situations.

You move through a pixel-art world, talk with residents, work, trade, manage
possessions and respond to household and community obligations. Residents
follow work and home routines, exchange finite quantities of goods, gossip,
remember favours and react to theft. Actions consume time and affect the
simulation, while a region map supports travel beyond the starting settlement.

Historical content distinguishes documented evidence, inference, hypothesis
and fiction, with those distinctions shown in the game. This is a way to make
the simulation’s assumptions more visible; it does not mean that every
generated detail is accurate or that the historical evidence is complete.

## What currently works

- Browser play with generated settings across twelve broad eras, from
  prehistory to the present.
- Characters, households, occupations, resident routines, dialogue, daily
  tasks, trading and travel.
- Browser saves, exports and command recordings.
- Headless and MCP interfaces through which agents can observe and play.
- An optional classroom mode with activity records and teacher review.

## What is still developing

Current work focuses on terrain and building graphics, the composition of
generated environments, and performance. Historical content also needs
continued correction and expansion: supporting a setting does not mean every
aspect of its daily life is represented equally well.

The larger ambition is to develop the shared human-and-agent environment into
an exploratory platform: comparing playthroughs, examining the assumptions
behind decisions, and finding useful ways to incorporate those records into
teaching and research. The interfaces exist; the methods for making sense of
that play are still to be developed.

<table>
  <tr>
    <td width="50%"><img src="docs/images/sprites.png" alt="Current character sprites from twelve places and dates"></td>
    <td width="50%"><img src="docs/images/portraits.png" alt="Sidebar portraits of generated characters from five places and dates"></td>
  </tr>
  <tr>
    <td align="center"><sub>Generated characters with dress selected by place, date, age and wealth</sub></td>
    <td align="center"><sub>Generated portraits as shown in the sidebar</sub></td>
  </tr>
</table>

## Running locally

Requires Node 22.12+. No account, API key or Python is needed to play.

```bash
npm ci
npm run dev
```

Open the URL Vite prints. For guaranteed local play use `UHS_OFFLINE=1 npm run dev`.
Development and preview servers write life stories locally, even with provider
keys configured. Only the private server can charge for background stories.

### Private hosting

Use Node 24, `npm ci` and `npm run build`. `npm start` serves `dist/` and
the bundled handlers on `127.0.0.1` (`PORT`, default 3000). Keep this port
private. Only Caddy 2.8+ should face the internet. Use the supplied
[`Caddyfile`](Caddyfile) for the entire HTTPS site, including assets,
scenario links and streaming APIs. Do not serve `dist/` separately.
Automatic Vercel Git deployments are disabled.

Give both services `UHS_ORIGIN` (the exact HTTPS origin, no trailing slash)
and the same `PORT` if overriding 3000. Run `caddy hash-password` interactively
and supply its bcrypt result to **Caddy only** as `UHS_CADDY_HASH`. Keep it
out of source control and logs. Validate the configuration with
`caddy validate --config Caddyfile` before starting Caddy.

The browser prompts for username `uhs` and the passcode. Browsers can remember
these credentials; there is no in-game logout or 12-hour expiry. Use a private
window on a shared device and close all private windows when finished.

Configure Node at runtime, not in the client build:

- `UHS_DATA_DIR`: existing private writable directory for `usage.sqlite`.
  Keep it across restarts and upgrades. Run a single service under a process
  supervisor.
- `OPENAI_API_KEY` enables live replies and background writing. `EXA_API_KEY`
  is optional for historical context. No keys are needed for local stories.
- `UHS_LIMIT_USD`: hosted AI/search ceiling per UTC calendar month, default
  and maximum 50. At most 60% goes to stories and research. Set a lower limit
  for verification. Requests reserve input and maximum output before sending;
  missing usage counts against the allowance. This is not a hosting bill limit.

Before opening the site, confirm a fresh browser gets the same sign-in prompt
for the game, an asset, a scenario link and `/api/narrator`. After sign-in,
verify the link opens and that API returns status without making a model call.
`CADDY_BIN="$(command -v caddy)" npm run test:quick -- tests/production.test.ts`
includes the real Caddy integration test with a disposable local HTTPS site.
Restore the previous release, not the previous ledger, if an upgrade fails.

### Controls

| | |
|---|---|
| Move | Arrow keys / WASD, or click to walk |
| Talk / Inspect | Enter / R, or select a person or object |
| Region map | M |
| Inventory · Notebook | I · J |
| Wait | Space (one minute) or the Rest button |

The command bar also accepts short commands such as `wait 10` or `eat bread`.

## How it works

The simulation is deterministic TypeScript, separate from the renderer: the
same seed and commands always produce the same world.

| Path | Role |
|---|---|
| `src/core` | State, action rules, time, visibility, randomness, pathfinding. No browser or historical content. |
| `src/content` | Geography, eras, cultures, professions, wardrobe, plots and card text. |
| `src/world` | World generation: Earth geography, the local scene (`v3`), map squares and travel. |
| `src/runtime` | Commands, worker bridge, persistence, replay. |
| `src/render` | The Phaser view. It draws the world and never decides outcomes. |
| `scripts/` | Art pipeline, geography preparation, capture and headless tools. |

Worlds are saved in the browser and can be exported, along with a full command
recording that replays exactly (`npm run replay`).

## Agents

A model can live in any setting the game supports, through the same rules a
player has. Use `npm run agent:play` for an offline terminal playtest or to pipe
in a sequence of commands. Use `npm run --silent agent:serve` to connect an MCP
client, or `npm run agent:run` to have the game drive a model directly. Each run
leaves a replayable record with every tool call and reply. See [docs/AGENTS.md](docs/AGENTS.md).

## Classroom mode

`/edumode` is an opt-in entry point for teaching. Students enter a name and
class code, see what will be recorded and choose to start; teachers review
timelines and export them from `/edumode/teacher`. It needs a Postgres database
and three server-side environment variables — see
[docs/CLASSROOM.md](docs/CLASSROOM.md).

## Documentation

Design notes live in [`docs/`](docs). Start with
[ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the code fits together,
[HISTORY.md](docs/HISTORY.md) for eras and content, and
[PROGRESS.md](docs/PROGRESS.md) for current priorities. Agents working in the
repo should read [AGENTS.md](AGENTS.md).

## Development

```bash
npm run check         # typecheck, default tests and production build
npm test              # fast routine suite
npm run test:full     # optional world/scenario matrices and exhaustive checks
npm run test:browser  # browser interactions, including mobile WebKit
UHS_LOW_CPU=1 npm run test:browser  # one worker, no video; keeps traces and screenshots on failure
```

Run `npm run test:quick -- tests/characters.test.ts` for a focused, cached run.
Use `npm run test:watch -- tests/characters.test.ts` to rerun it on edits.

## License

Code is released under the [MIT License](LICENSE). Some third-party art and
data keep their own terms; see [ASSET_PROVENANCE.md](docs/ASSET_PROVENANCE.md).
