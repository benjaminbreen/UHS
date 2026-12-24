# Complexes, Palaces, Fairs, Tombs and Towers

Large multi-area interiors generated from the seed one area at a time and walked between, plus multi-storey towers.

## Shared complex architecture

Caves, sewers, mines, world's fairs, palaces, tombs and prisons are complexes:

- `src/world/complex.ts` holds the shape every area shares: exits (edge strips and doorways taking the player to the matching exit of another area, `exitAt`, `arrivalFrom`) and lifts (a stair, rope or shaft used with the action key).
- `src/core/complex.ts` holds the active run (`state.complex`), per-complex record (`state.complexes`: finds taken, kills, areas walked), the host, and `KINDS` (one row per kind routing engine calls). A new kind is a row there, a generator in `src/world/`, a module in `src/core/`, and a view.
- The walked kinds (fairs, palaces, tombs, prisons) share `cachedArea`, `arriveIn` (land beside the returning exit/lift, record the area as walked), `areaTarget` (lifts and things in reach), `burnLight`, and `complexMap`, drawn in the sidebar as `AreaMap` (`src/ui/Minimap.tsx`).
- Caves and the tunnel networks remain stacks of levels with their own caches and arrival; they use `KINDS`, `takeFind`, and `burnLight` without exits. Sewers, mines and catacombs are one tunnel system (`src/world/sewer.ts`, spaces `<network>:<site>:<depth>`), each network with its own draft, finds and palette.
- `src/render/lamplight.ts` lights underground views and draws the lamp gauge. `WorldScene` draws a fair, palace, tomb or prison area in its `areaView` slot; caves, sewers and ships still have slots of their own.

A new kind of large interior plugs in at those three places (`world/complex.ts`, `core/complex.ts`, `areaView`). Do not start a parallel system.

## Palaces and halls

A palace is planned and walked as a `Fair` in data (the kind, space ids and types still say `fair`; renaming them is owed). Palaces, castle halls, and world's fair gates on the open map wire `venueRoom` onto their landmark doors so players can walk in from the street (charging the fair's turnstile ticket for world's fairs). Private chambers (`bedchamber`, `closet`, `bath`, `tablinum`) turn away unranked outsiders who walk in from the street unless they hold court/household rank or slip the guard a bribe (`fair-bribe`).

### Rendering and styles

- Hand-planned palaces (`src/content/palaces/versailles.ts`, `buckingham.ts`, `white-house.ts`, shared helpers in `kit.ts`) and generated plans (`src/content/palaces/plan.ts`) use `PalaceStyle` (`src/content/palaces/styles.ts`) painted by `src/render/fair/palace.ts`: ramps for panelling, mouldings, furniture frames, pier stone and cloth; floor types (parquet, herringbone, marble, carpet, tatami, brick, earth, flags); wall bay patterns; and room-specific furniture from `FURNITURE` (`src/render/fair/things.ts`).
- **Orders**:
  - `classical` (`louisQuatorze`, `victorianState`, `federal`): piers and cornice, seven-cell back walls in three-cell bays (`palaceBays` in `src/world/fair.ts`), window light on the floor.
  - `timber` (`neolithicHall`, `meadHall`, plus `walling: "stone"` for `gothicHall` and `"ashlar"` for `incaHall`): thatch rafters or oak boards, hung wall bays, roof posts, trestle boards, glowing hearths, high seat.
  - `roman` (`romanHouse`): panelled plaster over a dado under garlands, curtained doorways, mosaic or signinum floors, roof openings (`court`: atrium pool, peristyle garden).
  - `pillared` (`egyptianPalace`, `persianPalace`, `aegeanPalace`, `islamicPalace`, `mexicaPalace`): free-standing columns (`papyrus`, `persian`, `aegean`, `moorish`, `mexica`) painted by `pillaredBack`, rows to a dais throne (or round hearth in Aegean halls).
  - `screened` (`chinesePalace` / `lacquer`, `shoinPalace` / `cypress`): timber frame with screens painted by `screenedBack` (Ming/Qing red posts on stone drums; Japanese bare posts, tatami mats, cushions, gold folding screens).
- A rustic yard (`rustic` on a court) uses trodden earth, wattle fencing (`src/render/boundary-forms.ts`), and map props/trees via `atlas:<frame>:<cells>` in `FairView`.

### Furniture as props

Palace furniture is props, not scenery: `src/content/props/palace.ts` defines each piece in the prop catalogue (carried, topples, breaks, containers, `seat`, `burns`), `src/world/fair.ts` lists them on the level (`props`), and `arriveIn` spawns them into `state.objects` on first entry. They render from `made:palace:<fair>:<area>:<kind>:<n>` (`palacePropPicture`; `@<px>` raises tabletop items until picked up). Columns, posts, hearths, and laid dining tables remain scenery. Exhibits are also props (`src/content/props/exhibits.ts`, marked by `AreaThing.prop`).

### Generated palace plans and court posts

`src/content/palaces/plan.ts` expands each kind into four seeded plans at load (`generated`), setting rooms in rows from the gate inward (`setOut`; rooms with `opens` only connect to listed neighbours):

- **Halls & manors**: Neolithic big house (`hall-stone`), chieftain's hall to AD 499 (`hall-iron`), lord's hall to 1150 (`hall-lord`), manor (`manor`, 1151–1520, `manorPlan`), Gothic castle (`palace-gothic`, 1151–1649, `castlePlan`), Baroque palace (`palace-baroque`, 1650–1789, `enfiladePlan`), nineteenth-century great house (`palace-house`, 1790–1914, `corridorPlan`).
- **Processional & courtyard plans**: Egyptian (`palace-egypt`, 1550–332 BC), Persian (`palace-persia`, 550–330 BC), Mycenaean (`palace-aegean`, 1450–1150 BC), Inca (`palace-inca`, 1400–1533), and Mexica (`palace-mexica`, 1325–1521) via `axisPlan`; Chinese (`palace-china`, 1368–1911, `courtAxisPlan`); Japanese (`palace-japan`, 1580–1868, `shoinPlan`); Islamic (`palace-islamic`, 700–1900, `divanPlan`); Roman house (`domus` / `domus-early`, 60 BC–AD 480).
- Each kind lists household `posts` (title, prompt keywords, livelihood, household share). Prompts naming a ruler or court post start inside via `venueFor` / `postFor` (also resolved in `server/world-weaver.ts`), and a quarter of unprompted city starts begin at court (`courtStart`, `COURT_SHARE`).

## Covered markets and bazaars

Covered markets and bazaars (`src/content/markets/plan.ts`, `people.ts`, `finds.ts`) plug into the same shared `Fair` complex system (`market: MarketComplexId`), expanding each of the ten regional/era families (Roman macellum, Islamic qaysariyya & caravanserai, medieval guild hall, East Asian covered arcade, South Asian chowk, colonial portales, Sahelian covered court, Victorian iron-and-glass hall, municipal mercado, and modern urban food hall) into four seeded multi-area labyrinths (`7–11` interconnected galleries, stacked guild alleys, fountain crossroads, courtyards, weighhouses, exchanges and tea/coffee rooms) with their own `AreaMap` sidebar map. Street doors on covered market complexes and town-square bazaars wire `venueRoom` via `marketVenueFor`, and interactive market exhibits (`scale`, `rostrum`, `brazier` with `station`) open `ScaleMachine`, `AuctionMachine` and `TeahouseMachine` directly inside the complex. Regional market professions (butchers, caravan merchants, spice/silk/tea merchants, flower sellers, fishmongers, costermongers, market sellers, weighmasters, auctioneers) populate the zones via `posts`, start directly in their matching zone (`marketRoomForRole` + `startAtWork()`), and appear in a realistic share of unprompted historic city/port starts (`marketStart`) and urban random starts anchored to the placed market building's doorstep.

## Government & ceremonial complexes

Government and ceremonial state complexes (`src/content/government/plan.ts`, `people.ts`, `finds.ts`) reuse the same `Fair` complex system (`gov: GovComplexId`), expanding ten global era × culture families (`capitol-mall`, `beaux-arts-palais`, `egyptian-karnak`, `imperial-sinitic`, `classical-forum`, `imperial-divan`, `meso-ceremonial`, `modern-civic`, `civic-colonial`, `african-royal`) into forty seeded multi-area halls (`forecourt`, `rotunda`, `assembly`, `archive`, `treasury`, `guard`, `gallery`, `garden`). Outdoor hero edifices and flanking ministry/archive wings placed by `urban.ts` wire `venueRoom` via `govVenueFor` (or a named historic complex like `us-capitol` in Washington, D.C.) and `govRoomForRole`. Inside, interactive `[E]` exhibits (`gov-station-archive` and `gov-station-rostrum`) open `GovArchiveMachine` (`govarchive`) and `GovAssemblyMachine` (`govassembly`) with era-scoped models from `-2600` to `2060`. Legislators, civil servants, archivists, magistrates, scribes, and treasurers begin in their matching chamber via `startInGovernment()` and step straight out onto the set-apart civic mall, esplanade, or dromos. Inside government complexes, culture- and era-specific guards (`govSecurityFor`) bar unranked outsiders from vaults (`treasury`), state archives (`archive`), guardhouses (`guard`), and closed imperial/sacred assembly halls (`assembly`): visitors receive two escalating warnings, can talk their way past or present a sealed dispatch (`fair-parley`, `speech` check) or bribe (`fair-bribe`), and trigger prison arrest (or live armed combat when forcing entry armed) on the third strike. Posted outdoor sentries at government districts, royal palaces, and castles likewise greet ranked officials, warn unranked visitors, and challenge armed trespassers.

## Scholarly precincts (libraries, monasteries, universities, madrasas & observatories)

Scholarly complexes (`src/content/scholar/plan.ts`, `src/content/settlements/scholarly.ts`) reuse the shared `Fair` complex architecture (`scholar: ScholarComplexId`), expanding ten global era × culture families (`alexandrian-library`, `mesopotamian-eduba`, `medieval-abbey`, `collegiate-university`, `islamic-madrasa`, `buddhist-vihara`, `east-asian-academy`, `meso-calmecac`, `sahelian-sankore`, `modern-campus`) into twenty seeded 7-area campuses (`cloister`, `library`, `lecture`, `scriptorium`, `observatory`, `vault`, `garden`). Outdoor main halls, scriptorium/lecture wings, observatories, botanical conservatories, and period schoolhouses (`scripts/art/front_scholar.py`) wire `venueRoom` via `scholarVenueFor` and `scholarRoomForRole`. Inside, interactive `[E]` stations open `ScriptoriumMachine` (`scriptorium`), the observatory's instrument (`Observatory.tsx`, below), and the Lecture Disputation Lectern (`govassembly`), granting `crafting`/`wayfaring`/`speech` XP, stipend coins, and a `scholar-pass` unlocking the guarded rare-manuscript vault (`vault`). Scholars, astronomers, librarians, professors, students, botanists, illuminators, and bookbinders spawn inside their matching chamber via `startInScholar()`.

The observatory room holds one instrument, chosen by place and date in `computers.ts` and drawn by `src/render/fair/sky-instruments.ts`: water clock and plumb line, crossed staves, armillary, great quadrant, refractor or modern reflector. Working it means turning it on something really above the horizon at that hour (see [TIME.md](TIME.md#the-night-sky)) and writing down its height, as precisely as that instrument could give it. Cloud hides everything. A telescope also shows what a lens shows: Jupiter's moons where they stood that night, Saturn's rings at their true tilt, the phase of Venus.

## World's fairs

A fair is a `Fair` in `src/content/fairs/` (`london-1884.ts`, `paris-1889.ts`, `chicago-1893.ts`), planned either **from a map** (area `at` rectangles joined by `fairWays` in `src/world/fair.ts`) or **by hand** (explicit `links` and archetypes). Prompts naming a fair start at its gate (`below: "fair"`).

- Galleries hold display tables (`table:<class>:<w>x<h>`), trade stalls (`stall:*`), working machinery loops (`src/render/machines.ts`), and glass catalog cases (`on: "case"`).
- Small handheld exhibits come from `src/render/fair/items.ts`; standalone floor furnishings use `src/render/fair/things.ts` with footprints from `FAIR_SIZES`. Fixed tabletop exhibits (`on: "table"`) and catalog cases open focus cards with historical catalog source links and photos.
- Building fronts are painted in `scripts/art/front_fair.py` (`npm run art:fair`); `npm run capture:interiors -- fair` and `fair-variants` export review sheets.

## Tombs

`src/world/tomb.ts` (`tombPlan`) lays out areas from entrance stair to burial chamber with shafts, side rooms, walled-up doorways, and grave goods from a `TombStyle` in `src/content/tombs/` (currently New Kingdom Thebes). `src/core/tomb.ts` handles cliff entrances (`tombMouthAt` / `tomb-mouth:x,y`), lamps, ropes, breaking blocked doorways, and finds; `src/render/tomb/` paints the rock and walls. Prompts naming a tomb start on its stair (`below: "tomb"`).

Styles carry their own look, plan knobs (shafts, pillars, side rooms, litter), roles and default place. `crypt.ts` is the church crypt (Europe, 800 on): limewashed walls ruled in red over a stone dado, columned halls, side chapels, a charnel with bone walls and the saint's tomb with its reliquary. Cliff styles open from the cliffs (`tombMouthAt`). A crypt opens from a church: `churchBelow` in `src/core/tomb.ts` finds the church's stair, the floor cell farthest from its door, in European churches from 800; the crypt is keyed by the church door, and coming up puts the player back at the stair. A prompt naming a crypt, charnel house or undercroft starts on its stair.

## Catacombs

A tunnel network (`network: "catacomb"`) beside sewers and mines. `src/content/catacombs/` places them under Rome (from 150) and Paris (the ossuary, from 1786), with roles by year, finds and people; `src/world/catacomb.ts` drafts the levels. Rome is a maze of narrow galleries with loculi, painted family rooms (cubicula) and, on the second level, a martyr's room with its arch; Paris has bone-lined galleries over the quarry's pillar grid, flooded at the bottom. `src/render/sewer/terrain.ts` paints their walls (loculi, plaster panels with damp, stacked bones, quarry beds) with a bevelled block rim and worn flags on earth; `catacomb-art.ts` draws the graves, plaques, lamps and floor finds. Finds with a `glow` light the dark. Under Rome the catacombs open from a church's stair where the map has a church, and from a stair beside the first grave of each burial ground (`catacombStairs`). Under Paris three in ten manholes are the quarry inspectors' shafts into the ossuary. Prompts naming catacombs, fossors or the ossuary start on the stair (`below: "catacomb"`).

## Finding the way in

Entrances show in Nearby: cave and tomb mouths, the Roman stairs, and the church stair from inside the church. The day's errands send people down (`belowErrand` in the engine): sextons, fossors, pilgrims, clergy and relic hunters every day, anyone else one day in five, to the nearest church with a crypt or catacombs under it, or the nearest Roman burial ground; tomb robbers to the nearest tomb in the cliffs. The errand points at the church door or the stair.

## Towers (not a complex)

Tower storeys are ordinary interiors (`<place>@<n>`, `src/world/tower.ts`: `floorSpace`, `parseFloor`) built on demand by `interiorOf`:

- `TowerStyle` (`src/content/towers/`) defines skyscraper frames (`mod-deco`, `mod-vysotka`, `mod-bubble`), storey count, lift, lobby, and room styles; ordinary buildings of 4+ storeys use `blockStyle` (`src/content/towers/blocks.ts`).
- `src/content/towers/tenants.ts` scopes firms by era and region; each floor is a real workplace (`workplacesIn` in `src/world/v3/employment.ts`) with its own hours, overtime, night shifts, and seeded `towerStaff`. An office floor also takes any of the desk trades (`DESK_JOBS`), six to a floor. From 1960 an office floor is furnished for the year (`officeFor`: the data-processing room, then open-plan desks with terminals) in the tower's own colours, whatever the tower was built with.
- Beside a lift door, the action key opens `src/ui/TowerSection.tsx` to choose a floor (`lift` action).
