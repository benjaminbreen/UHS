# Worlds: settings, geography and generation

How a prompt becomes a `WorldSetting`, how that setting is pinned, and how the
generator turns it into a world. Entry files: `src/content/geography/types.ts`
(the setting contract), `src/content/geography/defaults.ts` (`integratedSetting`),
`src/runtime/session.ts` and `src/world/worker.ts` (generator dispatch).

## From prompt to setting

The title screen and **New world** use the same form in `src/ui/Splash.tsx`.
**Describe a life** accepts several lines. Choosing an example fills the field.
**Create my start** or Enter sends the description to World Weaver. Shift+Enter
adds a line. **Edit** keeps the result until the description changes.
**Another version** sends the same request and the previous opening to Luna.
It asks for a different opening and gives the new life a fresh seed.
**Create offline** previews the local match and flags missing details before play.
When World Weaver is unavailable, the form opens in offline mode.

The suggested life, **Someone else** and **More starts** run locally. More starts
holds the atlas, manual fields, family suggestions, curated lives and random
start preferences. **Copy link** on arrival puts the setting, cast, opening,
seed and pace in the URL fragment. Opening the link offers that life locally.
It starts at the beginning, with no progress from the sender. Anyone with
the link can read the scenario. Before generation the link shares only the
description and pace.

- **Procedural.** `src/content/geography/resolve.ts` reads bundled place names,
  period words, dates, roles and seasons offline. Exact dates beat period
  words; a period picks a year from its range with the world seed. Years are
  astronomical (0 is 1 BCE). A household title selects a local palace plan and
  the room for that work. An explicit room takes priority, so a Roman noblewoman
  starts in the atrium and a Roman noblewoman in the kitchen starts there.
  Named residents carry a name, office, sex, birth year and playable years.
  Richard Nixon starts in the Oval Office in 1970. The West Wing is a simplified
  three-room plan based on the [post-1934 office](https://www.whitehousehistory.org/questions/has-every-president-worked-in-the-oval-office).
  The [public-domain congressional roster](https://github.com/unitedstates/congress-legislators)
  supplies historical US senators from 1859 onward. A title or date can select a
  different office for the same person: “Senator Richard Nixon” opens in the
  Senate chamber. Its desks follow the [Senate seating plans](https://www.senate.gov/art-artifacts/decorative-art/furniture/senate-chamber-desks/content/choosing-seats.htm).
  Visitors use the venue entrance. The setup preview shows the opening room.
  An explicit sex or age ("aged 24", "24-year-old") applies to the player.
  Starts support ages 18–90. An age outside that range gets a partial match
  with a generated adult, not a different historical year. Where the local
  profiles support it, "free Black" fixes the player's community and free
  status without changing the town's population. Unsupported details are flagged.
  A prompt may also ask for a lasting condition ("a blind beggar", see
  `docs/LIVES.md`) and the first day's weather: snow, blizzard, hail,
  thunder, rain, a dust storm or sun. Snow opens in winter, hail in spring and
  thunder in summer unless the prompt names a season. The engine then picks
  the `manifest.sky` seed whose first day brings it (`skyFor`): snow on the
  ground and falling at nine, a gale within the hour, hail or thunder that
  afternoon. Where the climate never gives it (snow at Tikal), the day is
  ordinary. A role with no place ("car thief", "a thief") gets a city and
  year inside that work's dates and region. Words for a vessel ("astronaut",
  "cosmonaut") go aboard it, but count as unrecognised before its date.
- **Authored starts.** `src/content/geography/authored-starts.ts` lists starts
  asked for by name: "death of Socrates", "Ides of March", "last day of
  Pompeii", "Ea-nasir", "Great Fire of London", "Apollo 8", "Versailles",
  "Lincoln's last day", "Kon-Tiki", "Alexander Selkirk", "tomb robber",
  "Paris exposition", "Chicago world's fair". A row is the keys, a prompt the
  parser already places and stages, optionally who the player is, and a
  hand-written `brief` in the shape World Weaver returns (hook, choices, aim,
  kin, figures, tidings, moment). The whole prompt must be a key, so "Versailles
  1750" is still an ordinary description. The Overlook's opening is
  `overlookBrief` in the same file.
- **World Weaver.** By default a submitted description goes to the optional
  `/api/world-weaver` endpoint (`server/world-weaver.ts`, Vercel handler
  `api/world-weaver.ts`), even when the local matcher recognises it. The model
  can supply coordinates for places outside the catalog. Its own picks repeat
  (the first catalog place, the same age, the same trade and mishap), so for
  whatever a description leaves open the server draws a place, year, sex, age
  and trade with `randomStart` and a kind of opening event, and tells the
  model to use them. The catalog it sees is shuffled and carries only id, name
  and coordinates. It writes BCE years as plain negatives (399 BCE is -399)
  and the server converts them to astronomical years. It stays in real history
  unless the description itself names a fictional world, character or story
  ("the sewer" is a real sewer; "ninja turtles in the sewer" is not); then it
  stages that story at the real place and year that fit it best, with
  everything from the story marked undocumented. What the local matcher
  finds in a description (a camp or island, underground, aboard, in prison, a
  named house or fair, a room, a condition, an illness, the weather) goes to
  the model as a hint, and only what the model returns is staged: keywords
  misread sentences such as "just released from prison" or "a blind alley".
  An explicit calendar date is the one thing still taken from the matcher. A
  keyword start the matcher marks `authored` is returned as matched, with no model
  call: the Overlook Hotel ("the shining", "redrum"), a film, play or kind
  of theatre typed alone ("kabuki", "watching Casablanca"), and the rows of
  `authored-starts.ts` (below). The endpoint uses `OPENAI_API_KEY` and
  `UHS_WORLD_WEAVER_MODEL` (default `gpt-6-luna`), is on when the key is set
  unless `UHS_WORLD_WEAVER_ENABLED=0`, and checks
  `UHS_WORLD_WEAVER_ACCESS_CODE` (`UHS_CLASSROOM_CODE` is an alias). Never give
  keys a `VITE_` prefix. The setting is saved whole, so replay never calls the
  model again. Tests inject a fake provider.
  One address may make 12 starts a minute, or 120 when the deployment asks
  for an access code, since a class shares its school's address. Twelve
  requests run at once on a server instance; up to 60 more wait up to 25
  seconds for a turn before being told it is busy, and the splash tries a
  busy reply again three times by itself. A reply that does not fit the
  schema is asked for once more. The server then mends what the model gets
  wrong against its own rules: a trust change with nobody to hold it is
  dropped (the game would refuse that response until a companion was
  near), a response with both a building and a person keeps the person, a
  person it never introduced becomes the neighbour, and company it never
  introduced is left out of the opening moment.
  `npm run weaver:sheet` puts a fixed set of descriptions to the endpoint
  and checks each reply: keywords that should and should not stage a place,
  real history against asked-for fiction, BCE years, and three takes of open
  descriptions that should differ. It writes `artifacts/weaver/`, makes no
  calls without `--paid` (about $0.20 a run), and takes `--only`,
  `--repeat`, `--model` and `--effort`.
  Each generated life has an immediate problem and two or three responses
  in Today. Each branch includes a timed follow-up, its two possible actions
  and what happens if the player misses it. Both decisions come from the
  same request. Luna can change the first companion's trust by one, give or
  take one coin or loaf, or shift a capsule's splashdown by 90 minutes.
  In a capsule, the action bar suggests things to do in flight and switches
  to recovery prompts at splashdown.
  For a particular scene ("Socrates about to drink the hemlock") it also
  returns `brief.moment`: a kind of room, who of the named kin and figures is
  there, and what they are doing. `Engine.startMoment` starts the player in the
  nearest building of that kind (their own house if the town has none) with
  those people standing round for three hours, and the life then draws no plot
  and seeds no ailments, and that day has no work card. A voyage, complex
  or camp takes precedence over a suggested room. Each figure
  carries an age, a `tie` to the player and an `about` line onto their
  stand-in (`Actor.figure`); `dialogueContext` tells them who the player is,
  the day's hook and, for a documented figure, to answer as that real person.
- **From your family.** The "Start from your family" panel in More starts
  (`src/ui/FamilyStart.tsx`) takes a surname, the place a side of the family
  lived and a decade, and `suggestAncestors` (`src/content/ancestry/`) offers
  up to three communities that family plausibly belonged to, each with
  procedural start prompts. It runs offline and stores nothing. The score is
  place × Census group × surname evidence: destination weights from the 64
  curated entries in `communities.json`, the 2010 Census surname file's
  race/Hispanic shares, curated surname lists, Matheson's 1890 Irish birth
  index and spelling rules (`surname.ts`). `scripts/ancestry/build_tables.py`
  builds the two `*.generated.json` tables from the downloaded sources named in
  its header. The community histories, destination weights and surname lists
  are model-drafted from general knowledge and have not been checked against
  sources. Each start carries coordinates (`at`), a town name (`place`) and a
  livelihood id (`work`), so it loads without reading the sentence; its first
  words stay as the role. A start also sets the typed surname (`familyName`)
  and the naming community (`NAMING` in `FamilyStart.tsx`); homeland starts and
  starts before 1750 are named from the place instead.
- **Places.** `src/content/geography/places.ts` holds featured anchors and
  aliases over the generated Natural Earth catalog (`places.generated.json`,
  built by `npm run prepare:atlas`). Catalog rank is modern prominence;
  `src/content/settlements/urban-form/` and `src/content/geography/onsets.ts`
  date it down (when a place can be a town, when farming began). Before the
  farming onset a place is a camp. A prompt that names no catalog place is
  tried against `historic-places.generated.json`: the dated towns of the travel
  gazetteer the catalog lacks (Uruk, Pompeii, Carthage), built from the
  settlement bands by `node scripts/prepare-historic-places.mjs`. Such a place
  takes its town rank from its own dated record, and a dated prompt must fall
  within its life.
- **Work.** A prompt that names a place and time but no work starts as someone
  who works there, drawn as a random start draws it (`localWork` in
  `resolve.ts`), kept to work that leaves the start in the place named. A
  share of city starts still open at court or in the covered market. "Traveler" is
  for a prompt that asks for one, or names work the place does not have.
- **Content.** `src/content/geography/pack.ts` adapts a setting to the content
  and art packs. Buildings, households, props and labels resolve from
  coordinates and year; the twelve cultural families are fallbacks that dated
  regional files override.

## Pinned revisions

`integratedSetting` runs once, for new worlds only. Workers and replay use the
pinned values as they are. New worlds get:

| Field | New worlds | What older values mean |
|---|---|---|
| `geographyRevision` | 1 (integrated Earth geography) | absent: no regional context |
| `ecologyRevision` | 2 (RESOLVE colourways) | 1: climate-rule envelopes only |
| `roadRevision` | 1 (sparse regional graph) | absent: older routing |
| `streetRevision` | 1 (earth unless dated paving) | |
| `terraceRevision` | 1 (towns level and wall their steps) | |
| `placementRevision` | 1 unless supplied | 0: older placement |
| `characterRevision` | 2 (naming traditions, gated workforce) | 1: hand-written kits |
| `economyRevision` | 1 | |
| `worksiteRevision` | 7 | 1–6: earlier worksite sets |
| `friendshipRevision`, `employmentRevision`, `beliefRevision`, `namingRevision` | 1 | |

The schema for each is in `src/content/geography/types.ts`. Grep the field name
to find every branch it controls. Terrain, hydrology, vegetation and urban
layout have no field: there is one model of each. A local scene needs a setting
with an `environment`; `createSettlementWorld` throws without one, so pass
settings through `integratedSetting` (or `createSettingSession`).

## Generator dispatch

`createSession` picks the world builder from what it is given:

- **3, a setting:** `createSettlementWorld` in `src/world/v3/generate.ts`. Every
  playable world.
- **1, a pack id and no setting:** `createWorld` in `src/world/generate.ts`, a
  small authored town with the `roman` and `neolithic` packs from
  `src/content/legacy-packs.ts`. It is the fast fixture for mechanics tests
  (`createSession("roman", …)`, `smallSession` in `tests/fixtures.ts`) and the
  building lab (`src/dev/fixtures.ts`). Not a place to add generation rules.

Fresh playable starts go through `prepareConnectedStart` in
`src/runtime/map-travel.ts` (see [TRAVEL.md](TRAVEL.md)).

## Geography

- Earth data lives in `src/world/geography/` (atlas, landscape, climate,
  noise, coordinates): 2,048 game tiles per degree, coastlines, major rivers,
  broad relief and climate. Fine relief, banks and habitats come from v3 (see
  [TERRAIN.md](TERRAIN.md)).
- Dated regional constraints (bounds, date ranges, named settlement footprints,
  land use, rivers, transport lines) are in `src/content/geography/regions/`,
  resolved by `src/world/regional/` (`context.ts`, `settlements.ts`,
  `transport.ts`). Known places beat procedural settlement rolls; an anchored
  region allows settlement only inside its footprints.
- The catalog's named places switch on from 1990; earlier coverage comes from
  dated regional files or the starting setting.

### Queries

`WorldModel.geography` (`src/core/geography.ts`) offers read-only `packAt`,
`placesIn`, `connectionsIn`, `resourcesAt` and `landPotentialAt`. Connections
carry `proposed`/`routed`/`blocked` status. Resource and land potentials are
physical opportunities, not stocks or prices. Boats, freight and trade should
consume these queries rather than build another network.

## Islands, rafts and camps

A setting can carry a `situation` (`src/content/geography/situation.ts`): a
landform and size, land/raft/boat/swimming support, a camp kind, population.
These starts use configured local terrain, not the Earth map. The local parser
handles "tiny desert island 20x8", "ww2 pilot downed, floating in atlantic",
"Everest base camp" and the like without a model. Camp kits are in
`src/content/settlements/camps/`, layout in `src/world/v3/camps.ts`, shelter
art in `scripts/art/camps.py`.

## Starting inside a place

The local parser (`resolveSetting` in `src/content/geography/resolve.ts`) reads
a room word and sets `startIn`: a church, mosque or temple; a tavern, inn or
teahouse; baths, a hammam or sento; a school; a theatre; a town hall or
guildhall. The session then starts the player inside the nearest such building
(`engine.startIn`) instead of at work, and no court start is drawn. Words for
below-ground places set `below`: tombs (Thebes, or a crypt), catacombs (Rome,
or the Paris ossuary), prisons and dungeons, castles (a palace), sewers, mines
and caves, each with a default place, year and role when the prompt gives none.

## Vessels that are not ships

A start aboard (`below: "ship"`, `ship: <hull id>`) can also be a capsule in
Earth orbit, lunar orbit or open space, a submarine, an aircraft cabin, a
balloon basket, or one of two floors that are nowhere (`limbo` in mist, `void`
among stars, for a dream or an afterlife). They are hulls in
`src/content/ships/hulls.ts` with a `medium`, weight 0 so chance never draws
them; the ship system runs them like any voyage, and stepping out puts the
player at the setting's place. The local parser knows "in orbit", "lunar
orbit", "deep space", "submarine", "aboard a bomber", "balloon", "limbo" and
"the void"; World Weaver sets `vessel`. `MediumView`
(`src/render/ship/medium.ts`) lays the paintings in `public/backdrops/` behind
the hull and moves them: the globe turns under a fixed limb glow and night
side, clouds and their shadows cross the ground, mist drifts in two layers.
A staged opening's named people are not yet put aboard.

## Where to extend

- A new place or dated region: `places.ts` or a file in `regions/`.
- A new generation rule: v3 only. Gate it behind a revision field only if you
  must keep old output; there are no saves to preserve, so changing the
  current revision directly is usually right.

## Legacy, do not extend

Retiring these is welcome when you work nearby:

- Revision branches below the values in the table above (`ecologyRevision` 1,
  `placementRevision` 0, `characterRevision` 1, `worksiteRevision` below 7,
  settings without `geographyRevision`, `roadRevision` or `streetRevision`).

## Checks

```sh
npm run test:quick -- tests/world-weaver.test.ts
npm run agent:play -- --setting "Elizabethan London" --seed check
```
