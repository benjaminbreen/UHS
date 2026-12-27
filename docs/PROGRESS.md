# Progress

What matters now and what is half done. `git log` records every change. Older
milestone write-ups are in `PROGRESS_ARCHIVE.md`. Do not open it unless you are asked to.

## Priorities

The owner keeps this list.

- Make terrain, buildings and towns look as good as Stardew Valley and Haunted Chocolatier. Simplicity beats noise.
- Procedural composition: towns, fields and roads should read as real places at every date.
- Performance, especially on phones.
- Historical breadth: dress, trades, signs and music by place and date.
- Simplify as you go. Retire the second system wherever two do the same job.

## Half done

- **Consolidation.** The table in [ARCHITECTURE.md](ARCHITECTURE.md#where-the-code-doubles-up) lists the systems that still exist twice.
- **Buildings.**
  - Some families are still drawn by the oblique and older painters, so a town can mix the two styles.
  - The building-art skill lists those families and the dead painters.
- **Rain sound.** The sound skill describes a grain-based rain bed. The committed `ambience.ts` uses filtered noise.
- **Babies.** Only back carries are drawn. Cradleboard, cradle and hip carries have no baby in play.
- **Classroom.** Assignments and carry-over between sessions are not built ([CLASSROOM.md](CLASSROOM.md)).

## Recent milestones

- December 25: **Observatory, academic/scientific gameplay, and self-contained Christian & Buddhist monastic towns**:
  persistent `skyLog` with notable celestial discovery bonuses, dark-sky waiting, and `"star-ephemeris"` table publication in `Observatory.tsx`; regional/era folios in `ScriptoriumMachine` producing `"pressed-herbarium"`, `"star-ephemeris"`, and `"rare-codex"` (closing the botanical-to-hospital dispensary loop); 12 scholarly/scientific + 8 monastic choice cards and multi-era `schoolteacher`, `scientist`, and `monastic` workdays; and full walled Christian (`benedictine-abbey`, `orthodox-lavra`, `christian-convent`) and Buddhist (`theravada-vihara`, `mahayana-monastery`, `tibetan-gompa`) monastic towns (`Cluny`, `Mount Athos`, `Bingen`, `Nalanda`, `Koyasan`, `Shaolin`, `Sera`, etc., plus generic prompts) where every resident is a celibate monk/nun/novice following canonical hours or Sangha routines.
- December 24: the real night sky. "Look at the sky" shows the stars, planets, Moon,
  eclipses and comets of that night and place, under the names people there used
  ([TIME.md](TIME.md#the-night-sky)). Observatories measure the same sky.
- December 24: interior & exterior pixel-art quality, variety, and global coverage
  upgrade. Expanded `src/render/interiors/` with 7 new procedural wall materials
  (`wainscot`, `azulejo`, `log`, `coral-niche`, `taqcheh`, `tapa`, `kente-plaster`),
  5 new floor patterns (`herringbone`, `terracotta`, `mosaic`, `woven-mat`,
  `checker-marble`), 4 seeded Victorian/Regency wallpaper motifs, variable plank
  widths, crown/chair-rail trim, 11 pre-1946 regional pixel-art wall works, 4
  cultural tapestry motifs, kente/hide rugs, and subtle per-room palette variation;
  added 12 new global & historical `InteriorProfile`s closing major regional/era
  gaps (`victorian-townhouse`, `russian-izba`, `imperial-flat`, `iberian-casa`,
  `italian-casa`, `ottoman-konak`, `persian-courtyard-house`, `swahili-stone-house`,
  `west-african-compound`, `ethiopian-house`, `ancient-indian-house`,
  `colonial-american-house`, `polynesian-fale`). Upgraded all four `casa` weak
  spots in `scripts/art/front_iberia.py` (Cycladic vaulted `egeo`, four-column
  shaded `goa` balcao, uncrowded glazed `portugal` azulejos, arcaded *cabildo*
  civic halls, flowerboxes, and striped shop awnings) and expanded
  `scripts/art/front_europe.py` from 3 to 10 global historic city families by
  adding `haussmann`, `vienna`, `petersburg`, `ottoman`, `venice`, `nordic`, and
  `brownstone`, wired across `src/content/graphics/european-houses.ts`. Completed an
  educational & religious exterior/interior pass: overhauled all 25 scholarly sprites
  in `scripts/art/front_scholar.py` (deep architectural window glass, recessed panelled
  portals, calm masonry, dark gravel roofs, dark-glass botanical palm house) and wired
  standalone schools (`src/content/venues/table.ts`) to dedicated school/academy sprites;
  upgraded weakest sacred exteriors (`sacred-grove`, `galilean-synagogue`, double-tiered
  Baroque wooden Ashkenazi synagogue, and carved `wharenui` in `front_sacred_africa.py`
  and `front_sacred_world.py`); added `"school-modern"` and `"confucian-dais"` altars,
  `confucian-academy` and `university-hall` interiors, multi-room `grammar-school`,
  `madrasa`, and `quranic-school` layouts, inward synagogue bimah benches, and furnished
  worship porches, synagogues, mosques, fire/Jain/Hindu temples, wats, shrines, heiau/marae,
  and churches (`src/content/interiors/civic.ts`, `worship.ts`, `room.ts`). Phase 1
  functioning hospitals & medical gameplay: expanded global hospitals (`roman-xenodochium`,
  `east-asian-infirmary`, global `pavilion-hospital`) and staffed them via `hires` with
  physicians, new `surgeon` livelihood, pharmacists, nurses, orderlies and midwives on
  role-specific hospital shifts; equipped hospital preparation rooms with working
  dispensary compounding benches (`ApothecaryMachine` yielding usable `herbal-remedy`,
  `clean-dressing`, `rehydration-salts`, `antibiotic-course` with physic-garden
  `pressed-herbarium` bonuses and ward stock replenishment) and interactive bedside
  triage desks (`ClinicPanel` + `triage` command updating live patient infections and
  fractures); wired player walk-in ward admission, charitable hospital fee waivers,
  outbreak ward admission surge, and 10 medical/hospital choice cards (`healer.ts`).
- December 23: living harbors & direct sea voyages + procedural scholarly precincts
  (`-2600` to `2060`). Quayside manifest boards and customs chart rooms now book
  direct sea passages onto live rolling ship decks (`roundship`, `carrack`, `galleon`,
  `dhow`, `junk`, `steamer` in `src/content/ships/hulls.ts`, `MapTravel.voyage(..., sea)`)
  making landfall on the destination port's quay, alongside rotating dusk/night
  lighthouse searchlights, ancient beacon embers, patrolling harbour tugs/skiffs, and
  maritime workday cards (`src/content/cards/harbor.ts`). Added 25 3/4 Stardew-style
  scholarly building sprites (`scripts/art/front_scholar.py` — 10 global era × culture
  families covering Alexandrian libraries, Mesopotamian edubas, Gothic rose-window
  abbeys, collegiate clock-tower universities, four-iwan madrasas, Nalanda mahaviharas,
  Confucian academies, Mesoamerican calmecacs, Timbuktu Sankore madrasas, and modern
  research campuses, plus ancient armillary & domed telescope observatories, historic &
  modern schools, and botanical conservatories), procedural campus/cloister grounds
  (`src/content/settlements/scholarly.ts`, `paintScholarDistrict` in `plan.ts`), 20
  walk-in 7-room scholarly complexes (`src/content/scholar/plan.ts`) with guarded
  rare-manuscript vaults (`scholar-pass`), 5 new scholarly professions (`astronomer`,
  `librarian`, `professor`, `student`, `botanist` in `foundation-work.ts`), workday
  cards (`cards/scholar.ts`), an animated `[E]` scriptorium station (`ScriptoriumMachine`)
  and working observatory instruments.
- December 9: procedural monumental government districts and walk-in civic
  complexes (`-2600` to `2060`). Twenty 3/4 top-down Stardew-style hero and
  ministry-wing sprites across ten global era × culture families (Capitol Mall,
  Beaux-Arts Palais, Egyptian Karnak pylon, Imperial Sinitic audience hall,
  Classical Forum, Islamic/Mughal Charbagh Divan, Mesoamerican/Andean ceremonial
  pyramid-palace, Modernist civic plaza, Colonial Palacio Nacional, and African
  royal court in `scripts/art/front_government.py`) with dusk `-glow` overlays
  and live flag/brazier animations. Procedurally scaled by settlement radius and
  historic standing (`src/content/settlements/government.ts`, `royalGround`,
  `urban.ts`, `blocks.ts`, `paintGovDistrict` in `plan.ts`) into set-apart
  superblocks with reflecting pools, parterres, sacred dromoi, bridged golden
  water canals, charbagh channels, compact perimeter walls & 4-sided
  wrought-iron grilles (also closing royal palaces), and elite surrounding
  blocks. Outdoor hero and ministry doors open into forty seeded multi-area
  complexes (`src/content/government/plan.ts`) on the shared `Fair` system with
  interactive `[E]` state archive (`govarchive`) and assembly rostrum
  (`govassembly`) stations, culture- and era-specific outdoor sentries and
  protocol bureaucrats at government districts, palaces and castles
  (`govSecurityFor`, `keepPost`), restricted indoor treasury/archive/guard
  doorways with `fair-parley` / `fair-bribe` and prison/combat escalation, plus
  fixing outdoor `post`/`watch` guard visibility in `WorldScene`. Also
  includes the multi-room residential interior overhaul, larger Stardew-scale
  furniture sprites, domestic family/pet AI, and era-appropriate public venue
  interiors.
- December 8: covered markets, bazaars and commercial hubs (500 BCE to 2060).
  Sixteen 3/4 top-down Stardew-style hero market sprites across ten regional
  and era families (Roman macellum with animated tholos fountain, vaulted
  Islamic qaysariyya bazaar, medieval timber/Flemish guild market hall, East
  Asian noren-hung arcade, Mughal chowk pavilion, colonial portales, Sahelian
  earthen market court, Victorian iron-and-glass hall, mid-century municipal
  mercado and modern solar-roofed food hall in `scripts/art/front_markets.py`
  and `front_market_parts.py`), live animated overlays (swaying lanterns,
  pennants, bunting, tholos fountain) and warm dusk `-glow` layers, dressed
  paved market courts with curated catalog props and stall rows
  (`src/content/settlements/markets.ts`, `precincts.ts`, `urban.ts`),
  labyrinthine multi-area procedural bazaar & market complexes built on the
  shared `Fair` complex architecture (`src/content/markets/plan.ts`, `people.ts`,
  `finds.ts` — 40 seeded 7–10-zone layouts with guild lanes, fountain hubs,
  caravanserai/garden courts, regional merchants & trade deals, and `AreaMap`
  navigation), and three tactile animated `[E]` market station modals
  (`ScaleMachine`, `AuctionMachine`, `TeahouseMachine`) wired to `trade`/`speech`
  XP, coin rewards and witness remarks.
- December 7: industrial complexes, yards, multi-room workshops and interactive
  craft/factory stations from 3500 BCE to 2060. Twenty-four modular 3/4
  top-down industrial plants across ten era-dated families (power stations,
  refineries, steelworks, gasworks, cement works, railway freight depots,
  grain elevators, daylight auto plants, portal-frame logistics hubs and
  solar-roofed clean-room/data campuses in `scripts/art/front_industrial.py`),
  live smoke plumes and night floodlights, fenced industrial yards with
  gatehouses, stockpiles, parking and rail spurs (`scripts/art/props_b/industrial.py`,
  `paintIndustrial` in `src/world/v3/plan.ts`), localized industrial ambience and
  a dedicated `factory` music theme (`Iron and steam`), spacious multi-room
  factory halls and pre-modern craft worksites, and tactile animated `[E]`
  work-station modals across mills, kilns, forges, dye/tan/boil vats, presses,
  mine hoists, bakehouses, apothecaries, clockmakers, shipyards, lathes,
  spinning frames, steam turbines, refineries and gasworks — wired to real
  skill XP, workday quality/pay, inventory output and live witness reactions.
- November 17: everyday rooms and period layouts for palaces. Bedchambers,
  antechambers, guard rooms, chapels, kitchens, baths and closets in all
  three orders, in rooms as small as 14 by 13 cells; private rooms open only
  where their plan says. New generated kinds: a manor ("A baron in his manor,
  1300"), a Baroque palace ("A courtier in a palace in Vienna, 1750") and a
  nineteenth-century great house ("A guest at a country house in Kent,
  1880").
- November 17: the pillared hall. A fourth order with three kinds of column,
  and a processional plan from gate to throne: "A scribe in Pharaoh's
  palace", "A satrap's palace", "A wanax in his megaron".
- November 17: column and screen. A fifth order for Chinese and Japanese
  palaces, each with its own plan: "A eunuch in the Forbidden City", "A
  retainer in the shogun's palace".
- November 17: the last palace sets and their people. A king's castle, an
  Islamic palace, a Mexica palace and an Inca's house; every palace kind
  lists its household's posts, a prompt about a ruler or anyone of a court
  starts inside ("A late medieval king", "An Aztec noble", "A palace guard
  in Beijing, 1750"), and a quarter of city starts that name no work begin
  at court. Not built: a door from the open map into a palace, doors closed
  by rank, and palaces before the periods listed in ARCHITECTURE.md.
- November 16: timber halls and the palace planner. "A Neolithic warlord",
  "A warlord in his mead hall" and "A chieftain in Gaul, 200 BC" start in a
  generated hall in its fenced yard; "Caesar at home" starts in a planned
  Roman house.
- November 16: palaces as a styled kit. One painter and one furnisher, driven
  by a `PalaceStyle`, build Versailles, Buckingham Palace ("A courtier at
  Buckingham Palace") and the President's House ("A clerk at the White
  House"): bays of mirror, damask, window, bookcase and chimneypiece; parquet,
  herringbone, marble and carpet; galleries, ballrooms, drawing rooms, dining
  rooms, libraries and offices.
- November 16: the first palace, Versailles from 1701 ("A courtier at
  Versailles"), on the fairs' room kit: the Hall of Mirrors, the King's
  bedchamber, state apartments, chapel, kitchens, courts and gardens
  (`src/content/palaces/`). Rooms can take one of three looks (exhibition
  shed, warm panelled, palace) and are furnished with display tables of
  individually drawn objects by class (`src/render/fair/items.ts`). No doors
  closed by rank yet.
- November 16: skyscrapers. Downtown New York, Chicago and their neighbours
  build setback towers from 1923 (`mod-deco` in `front_modern.py`), Moscow,
  Warsaw and Riga Stalin's high-rises from 1952 (`mod-vysotka`), Tokyo,
  Osaka and Nagoya glass towers from 1974 (`mod-bubble`), with bars and a
  mahjong parlour low down. Each
  storey is an ordinary interior let to a firm, planned from the seed by a
  `TowerStyle` (`src/content/towers/`, `src/world/tower.ts`); the lift door
  opens the tower in section, where a floor is picked and the car rides
  there (`src/ui/TowerSection.tsx`). Windows look down on the city by
  height. Aviation lights blink and neon runs after dark, as building
  overlays (`beacon`, `chase-<colour>`) and in the section. Floors are let
  from a catalogue of firms scoped by era and economy
  (`src/content/towers/tenants.ts`) and staffed by generated people in
  graded office jobs (`city-work.ts`); office work has its own day. Floors
  are real workplaces with their own hours, overtime and night shifts;
  some are flats, hotels or a doctor's practice. American downtowns also
  build glass slabs from 1952 (`mod-slab`), and Bangkok, Kuala Lumpur,
  Singapore, Jakarta, Manila and Saigon podium towers from 1990
  (`mod-tropic`) with a video screen, a helipad, spire or gilt dome, and a
  rooftop bar. Towers stand at half to full height; office buildings and
  blocks of flats of four storeys or more have their floors too.
- November 16: fairs from a map. An area can be given as a rectangle on the
  fair's plan and the game sizes it, joins it to its neighbours and fills it
  by class. The 1884 International Health Exhibition is the first: 35 areas
  from its General Plan ("A visitor at the Health Exhibition"). The machines
  in its galleries and in Paris's come from `src/render/machines.ts`, a kit of
  animated machinery not tied to fairs.
- November 16: tombs, the first complex planned from the seed, and a map of
  the areas walked for fairs and tombs in the sidebar. "A tomb robber in
  Thebes, 1110 BCE" starts on the stair of a New Kingdom rock-cut tomb
  (`src/content/tombs/`, `src/world/tomb.ts`, `src/core/tomb.ts`,
  `src/render/tomb/`). No way in from the open world yet, and nobody else
  is in the tomb.
- November 16: the 1889 Exposition Universelle, the first world's fair. A
  prompt naming the fair or the Eiffel Tower starts at the Trocadéro gate:
  47 areas from the Champ de Mars to the colonial villages, pavilion
  interiors, the Tower's lifts and platforms, and exhibits to see or buy
  (`src/content/fairs/`, `src/world/fair.ts`, `src/core/fair.ts`,
  `src/render/fair/`, `scripts/art/front_fair.py`). The street outside
  has no gate into it yet.
- November 14: lives at sea. About 1.5% of random starts, or a prompt such as
  "a pilgrim on a dhow", begin aboard a square-rigger, junk, dhow or steamer
  (`src/content/ships/`, `src/world/ship.ts`, `src/core/ship.ts`,
  `src/render/ship/`), and go ashore at landfall.
- November 13:
  - Dress by period and trade.
  - Soldiers and sentries.
  - Runtime shop signs in each street's script.
  - Realistic random starts.
  - Streets of the later twentieth century.
- November 12:
  - Motor-age towns: one grid, main streets, kerbs, highways.
  - Phone layout and memory.
  - Regional opening music and a danger/combat soundtrack.
- November 11:
  - Iberian-world houses (`casa`) and the `front_family` registry.
  - Trunk railways and highways on the atlas.
- November 10: the baby on the back, and caves.
- November 9: terraces, cliffs and tidal flats.
- November 8: the years ([TIME.md](TIME.md)).

Add a line here only for a milestone a newcomer should know about, and keep
the list short. Prune the oldest lines into the archive.
