# Graphics: labs, ownership, time-of-day light

How art reaches the screen, where each part is owned, and the dev labs for
looking at it. Building drawing rules are in the `building-art` skill
(`.claude/skills/building-art/SKILL.md`); props are in [PROP_ART.md](PROP_ART.md);
terrain, water and vegetation have their own docs, listed in `AGENTS.md`.

Game sprites are authored at native pixel resolution. AI-generated mockups serve as visual references only.

## Labs

All are routes in `src/main.tsx`, served by the dev server and the production
build. They never write saves.

| Route | For |
|---|---|
| `/graphics-lab` | The game's own Phaser scene on fixtures (`src/dev/fixtures.ts`). `?study=`, `bank=`, `scene=settlement`, `debug=1`; six light bands; integer zoom; **Copy link** and **Save PNG**. Overlays: cyan collision, gold entrances, pink visual bounds. `window.graphicsLab.describe()` reports the fixture and models. |
| `/building-lab` | Recipe editor for the structured building fields |
| `/prop-lab` | Every prop family and variant at integer zoom beside the adult, with shadow phases |
| `/art-audit` | The art audit in the browser |
| `/terrain-lab`, `/terrain-experiments`, `/terrain-kits`, `/edge-lab`, `/grass-lab`, `/materials-lab`, `/tree-lab` | Terrain, ground, edges and vegetation |
| `/water-experiments` | Living-water tuning |
| `/interior-lab` | Interiors |
| `/character-lab`, `/portrait-lab` | Characters and portraits ([CHARACTERS.md](CHARACTERS.md)) |
| `/fauna-lab`, `/history-lab` | Animals, the history resolver |

For a shot of the real game use `npm run shot`; for a town without a browser,
`npm run town:sheet`.

Outdoor play uses a mild tilt-shift by default. A broad band around the player stays sharp, with more blur at the top of the view than at the bottom. Rooms stay sharp throughout. Players can toggle “Tilt-shift blur” in Settings.

## Ownership

| Concern | Source |
|---|---|
| Building recipes and materials | `src/content/graphics/buildings.json`, `urban.json` |
| Building painters | `scripts/art/buildings.py` dispatches each recipe to a painter, mostly `scripts/art/front_*.py` (see the skill) |
| Which building a place and date gets | `src/content/graphics/*-houses.ts`, `pack.ts`; `src/content/settlements/modern-buildings.ts` |
| Model contracts (anchor, entrance, door, bounds, shadow) | `src/content/graphics/models.ts`, `models.generated.json` |
| Building placement | `src/world/v3/plan.ts` and `urban.ts` ([SETTLEMENTS.md](SETTLEMENTS.md)) |
| Sprite placement, roof hit and occlusion | `src/render/buildings.ts` |
| Landscape choices (bank, bridge, paving reach) | `src/content/graphics/landscapes.ts` |
| Ground material districts | `src/render/materials.ts`, `appearance.ts` |
| Prop art | `scripts/art/props_b/`, built by `npm run art:props` ([PROP_ART.md](PROP_ART.md)) |
| Shadows | `scripts/art/shadows.py` |
| The scene | `src/render/WorldScene.ts`: one Phaser scene for gameplay and the labs |
| The optional 3D view of the scene | `src/render/diorama/` (see below) |

`npm run art` rebuilds the building atlases into `public/packs/`. Generated
atlases and models are committed, so playing and building need no Python.
Each building frame is cached in `.cache/bake/paint/`, keyed on its recipe and
the source its painter imports (a dispatching painter such as `front_family`
names the module that draws each recipe with `painted_by`), so a rebuild
repaints only what changed; `npm run art -- --only meso-,mod-` repaints the
frames with those prefixes anyway. Pages keep each unchanged frame where it
was, and no PNG or JSON is rewritten when its contents are the same.

The 16px terrain cell is the sampling unit. Collision comes from footprints,
never from opaque pixels.

## Time-of-day lighting

`src/content/graphics/lighting.json` is the one table shared by the art build,
gameplay and the lab. Six bands start at 05:00, 08:00, 11:00, 14:00, 17:00 and
20:00 (early morning, morning, midday, afternoon, dusk, night). They are
art-directed, not astronomy.

Each band sets a cast vector, opacity, colour multiplier and ambient wash.
`scripts/art/shadows.py` projects each silhouette into six integer-pixel masks
using the recipe's height. Contact shadows follow the base pixels and stay put
as the cast turns. A large tree also gets a soft pool of shade under its crown.
Night and interiors use contact masks only. The masks live in
one atlas (`lighting-shadows.png/json`); the scene swaps frame names when the
band changes, with no runtime image processing.

Colour treatment multiplies existing pixels; lit and shaded planes are baked
into sprites. Improve silhouettes and material planes before reaching for a
more elaborate renderer.

## Diorama style (experimental, off by default)

Settings → Visual style → Diorama draws the same world as a lit 3D model, in
the manner of the 2019 *Link's Awakening* remake. `?style=diorama` turns it on
for one visit. Players on the pixel style never download it: `App.tsx` imports
`src/render/diorama/` only when it is chosen. In a development session add `&lightlab=on` to the
Diorama URL to tune sun, fill, exposure, shadow strength, contact shade
and grading live. These controls last until the view closes.

Complexes (palaces, fairs, tombs, prisons), caves, sewers and ships' decks have
no 3D version, nor does driving or cycling: there the view hands back to pixels.

`WorldScene` keeps running for movement, jumps, poses, sound and input. The
diorama reads `WorldScene.stage()` and never writes to the world. Its
`position(id)` gives tile coordinates and space, with wall, stair and other
lift separate. Add half a tile on each axis to stand at the centre. The
scene also supplies the guide, tap outcome, aim endpoint and conversation
subject. The model projects them through its own camera.
While the model is up the scene is `offstage`. It skips pixel ground and
ordinary prop images. The same destinations carry the prop frame, light and
movement. `WorldCharacters` records each pose and held item. Vehicles supply
centres in tiles, already centred. Actor images still drive the camera,
tweens, cues and combat. The player's jump survives a style switch.
Small creatures, leaf litter and thieving monkeys
belong to the 2D picture and stop with it. The arrival screen then waits for the
model's own ground, and for the paints and shaders in `stock.ts`: add a new
outdoor material there, or the first one met on a walk drops a frame. When the picture goes back to
pixels the model stays up until the 2D ground is ready.

An outdoor chunk owns its ground textures and joined meshes. A room owns
its joined furniture and walls. On leaving, the last room stays hidden until
its house leaves the scene, the layout changes on re-entry or another room
takes its place. Removing a room or chunk releases its resources,
leaving shared moulds and paints available. Switching worlds cancels unfinished
chunks. Switching styles also releases the view's render targets and WebGL
context after any pending shader compilation finishes.

On foot, the player moves freely in the 3D view and not from tile to tile
(`FreeWalk` in `src/render/free-walk.ts`, driven by `WorldScene.stroll`). The
engine still takes one step for each tile crossed and one for each push at
something shut, so doors, shoves, falls and time work as they do in pixels.
On foot a jump carries the walker from the exact takeoff point to the landing
on the same tween that sets the height and pose. A held direction carries the
stride through a clean landing. `Glide` smooths tile steps such as tapped
routes and mounted travel.

| File | Builds |
|---|---|
| `index.ts` | The view: camera shots, streaming, picking, lamps, when to hand back to 2D |
| `lens.ts` | The camera rig, and the picture after it: contact shade, tilt-shift, bloom, tone |
| `relief.ts` | Where each altitude step runs, as one smooth line that the ground, rock and coping share |
| `cliffs.ts` | Built walls where a cell has an `edge`, faced by `masonry()` in `terraces.ts`; also steps up ramps and waterfalls |
| `crags.ts` | Natural cliffs everywhere else, one shape per `rock`; their break patterns are `WILD` in `clay.ts` |
| `ground.ts` | Terrain, from `topography`. `SWARDS`, `REGIONS` and `SCAPES` say how each ecology, colourway and landscape feature is painted |
| `water.ts` | Seas, rivers, lakes and ice. Waves are bands of distance from the shore; `surfGlsl` is shared with the sand they wet |
| `shores.ts` | Shells, weed, shingle and sea ice along the water, by climate |
| `swatch.ts` | Turf, earth, setts, stone, straw, boards, plaster and wool, painted by the GPU at start |
| `leaves.ts`, `flora.ts` | Leaf and bough shapes, and `SPECIES`: a form for every plant the world names |
| `cover.ts` | Wildflowers from the gathering system's species and bloom locations, plus understory by ecology, moisture, season and shade |
| `streets.ts`, `pavings.ts` | Roads: how deep a carriageway is sunk, kerbs, quay walls, gutters, paint, lids, tram and railway track, wires, platforms; and `BODIES`, a surface for every `StreetMaterial` |
| `garland.ts` | Creepers, moss, pots and wall-foot flowers by ecology, season and year. Ray tests locate the walls and roof. Only turf roofs flower. |
| `plants.ts`, `walls.ts` | Planting a chunk: verges of grass and stones where turf meets a path, beds of tall grass, crops, bridges, fences; town walls, towers, gates and stairs by material |
| `stir.ts`, `prints.ts` | A patch round the player that is walked through: ripples and bent grass (two small GPU simulations), footprints, and the soft dark under everyone's feet |
| `life.ts` | Butterflies, fish, crabs, fireflies, dragonflies and mist. Like `wild.ts`, decoration only: nothing here is simulated or can be met |
| `buildings.ts` | One building: its plot, which way its door faces, and which builder makes it |
| `traditions.ts` | `TRADITIONS`: how each region and date builds, matched on the family name. Later rows override earlier ones |
| `assemble.ts`, `roofs.ts`, `openings.ts`, `kit.ts` | What those styles are made with: storeys, wings and porches; roofs laid tile by tile, thatch by the bundle, with a sagging `bow` and `brows` cut over doors; windows, doors, chimneys and framing (`hewn` for whole-tree oak); blocks, posts and wall finishes |
| `dooryard.ts` | What a `homely` style adds: field stones along the foot of the walls, flower boxes, and the firewood, butts, benches and hives kept against them |
| `huts.ts`, `halls.ts`, `monuments.ts`, `worksites.ts` | Tents with hide panels, bound thatch and round huts, public halls and theatres, temples and churches, workshops, farms, stations and factories |
| `bazaars.ts` | The South Asian street houses of `scripts/art/front_bazaar.py` |
| `rooms.ts`, `furnish.ts`, `centres.ts` | Interiors, from `interiorOf`: walls by `wallPattern`, floors by `floorPattern`; `CENTRES`, what stands at the head of a room for each style in `ALTARS`; and `FURNITURE`, a builder for every `Kind`, styled by `RoomParams.styles` |
| `figure.ts`, `heads.ts` | A person's model from `CharacterAppearance`: body, clothes, wraps and bandages; face, eyes in their own colour, hair, beard, headwear, scars and face marks. Head and jaw shapes, hairlines, eye size and posture follow the person. Skin, hair, eye glints and metal have distinct finishes in the same skinned mesh |
| `cloth.ts` | What people are made with: `sheet` for folded cloth, `strand` for straps and locks of hair, `dyed` for wardrobe colours, `pleats` and `folded` for how cloth hangs, and `WEAVES`, the patterns the `woven` material draws. `plain` tells the shader what each part is made of (`STUFFS`: linen, wool, silk, hide) and how soiled |
| `held.ts` | What people carry. `ITEMS` has a model for each item by its icon id, tinted with that item's own two colours, and says how it is borne (`Bearing`); `heldLoad` does the same for a prop on the move |
| `infant.ts`, `aids.ts` | A carried baby, its four moods and its tears; crutch, wheelchair and trolley, and how each injury changes a person's movement |
| `glide.ts` | Interpolates `position(id).step` for people and animals. Free walking already supplies the continuous centre. |
| `people.ts`, `moves.ts`, `tools.ts` | `MOVES` supplies a movement for every pose. `go` uses ground speed and distance travelled to set the stride. `LEAPS` and `TOUCHES` handle jumps and landings. The model keeps carried tools upright. |
| `beasts.ts`, `quads.ts`, `birds.ts`, `snakes.ts` | Animals: `plans` and `BIRDS` give each species its build, `coatRoles` its breed's colours |
| `wild.ts`, `finds.ts`, `stirs.ts` | Birds, squirrels, frogs, lizards and bees; what hangs in a tree; and what is shaken loose by a bump or a blow |
| `movers.ts` | What a vehicle's frame name shows and where. `motors.ts` has cars, `coaches.ts` trams and trains, `ships.ts` ships and boats; carts, cabs and cycles are its own. Measurements come from the sprites' own scripts |
| `things.ts` | Props, by sprite: `CIVIC` (`civic.ts`) for streets and squares, `CRAFT` (`craft.ts`) for yards, trades and shrines, `statues.ts` for statuary. The variant's name in `props.json` picks the design. Markets use the regional pitch and trade to choose awnings and goods. Burial grounds use their regional markers, including earth barrows and stacked stone cairns. A prop with no row is turned or padded from its outline (`solids.ts`) |
| `maker.ts` | `Maker` assembles props and furniture. `flame` in `things.ts` batches the animated fire and sparks. |
| `clay.ts`, `air.ts`, `marks.ts` | The shared material, weather and dust, name tags |
| `sky.ts`, `sun.ts` | Light by the hour and weather, exposed for sunlit ground so shade stays dark; and, under broken cloud, drifting pools of sun and leaf flecks; shadows that soften with height, patched into three's own light chunks so every lit material has them |

Buildings are modelled in code from the catalogue entry
(`buildingModel`: family, wall, roof, storeys, plot), never from the sprite. The
sprite and the model share the building’s site and the choice to hang washing
on a flat roof (`roofWashing`). Each draws it where it fits. Terraces reserve
space for stairwells, tanks and vents before placing awnings and pottery.
A new family is built by the first row it matches in `HUTS`, `HALLS`,
`WORKSITES`, `MONUMENTS` or `BAZAARS`, else as a house from `TRADITIONS`;
add a row when the result is wrong for its place or date. Anything slow goes in
`Works.later`, so a palace is built over several frames.

People and animals are skinned models posed in code, on springs, with the legs
solved to reach where each foot is put. The scene still picks the pose and its
frame; `Person.moment` turns those into a smooth clock, so a hammer lands on
its own sound. `MOVES` is typed by `CharacterPose`, so a new pose will not
compile without a movement. `WorldScene.stage()` also passes what was bumped
into, what people feel and say, and each animal's height off the ground.

Settings → Display → 3D quality selects the drawing budget in `lens.ts`. Auto starts
with a 2.1 million pixel cap and four samples per pixel. Sustained frames above
40 ms switch to Balanced (same pixel cap, two samples, no bloom), then
Performance (1.3 million pixels, two samples, no screen-space contact
shade). Steady frames below 35 ms bring detail back. The game saves only
the player's choice. High fixes four samples and allows up to 3.7 million
pixels. All modes respect the device resolution up to 2×. Tilt-shift
softens the top and bottom of the picture in the final colour pass.

Player geometry has portrait detail. Other people use 78% of the segments
on rounded parts. Clothing takes its dyes, weave and ornament from the
outfit. `drapeOf` sets the depth and spacing of folds and how the hem and
cloak respond to a turn or a stop. `heldFor` and `carry` resolve the same
loads in the world and the character lab. Tools spanning two hands are
positioned by the grip, and carried instruments move to the playing pose
when the music starts.

The standing figure, bust and world render the same clothing surface.
Fibre and finish travel in the existing skinned mesh. The cloth shader in
`clay.ts` shades weave, stitched borders, silk folds and grained hide in
the unposed coordinates of the garment. Metal catches narrow highlights
and gems shift hue with viewing angle. The animated lab passes its own
clock into `inStudio`, which restores the world's lighting and clock
after drawing. Static portraits use a fixed time.

House styles use the plot's function and wealth, the world year and the
regional setting at the entrance. The mesh cache distinguishes date, location,
plot dimensions, doorway, washing, fittings and displayed wares. A world
seed and plot position select one of three sets of fittings for each
ordinary house, including courtyard houses. Their main terrace carries
the laundry and roof furniture. The [Beijing courtyard](https://english.beijing.gov.cn/specials/beijingmagazine/list/202405/P020240528601298485240.pdf#page=23)
uses a lower street wall with a roofed entrance. Front windows
fit into the spans left on either side of the entrance. Wall textures keep
their courses across bays and storeys. The horizontal offset varies by house.

The counter reads the place's `shopKind` when one is assigned. A store
that serves several trades under the same sprite also uses its place name
to choose cargo or equipment. Those names are part of its mesh key.
The [Glodok street fronts](https://ejournal2.undip.ac.id/index.php/jadu/article/download/16338/9167#page=4)
and [Singapore shophouses](https://www.ura.gov.sg/conservation/conservation-resources/understanding-the-shophouse/)
inform the recessed walks, tile borders, shutters and later plasterwork.
The three shophouse looks follow the settlement's street types, so a
surviving earlier building keeps its earlier roof.

The roof kit distinguishes [Roman tile courses](https://www.londonmuseum.org.uk/collections/v/object-286418/roof-tile-tegula/),
[stone-weighted boards](https://www.aisf.or.jp/~jaanus/deta/i/ishiokiitabuki.htm)
and the steep slate and shallow metal slopes of a
[Paris mansard](https://pcilab-new.huma-num.fr/fiche-d-inventaire/fiche/463-les-savoir-faire-du-couvreur-zingueur-parisien).
Dormers sit on the steep pitch. Workshop yards and landmarks use
regional models, including [Andean store rows](https://haubooks.org/wp-content/uploads/2019/12/Murra-Reciprocity-and-Redistribution-in-Andean-Civilizations.pdf#page=76),
[a Sogdian sanctuary](https://sogdians.si.edu/sidebars/the-city-of-panjikent-and-sogdian-town-planning/)
and [Sahelian earth towers](https://whc.unesco.org/uploads/activities/documents/activity-21-20.pdf#page=41).
The plans and small objects in these scenes are interpretations.

[Kyoto's town houses](https://kyoto-machisen.jp/machiya-vision/2020/?lang=ja)
inform the timber screens and shop fronts. The [Inka building
tradition](https://smarthistory.org/inka-intro2/) informs the tapered
openings around Cusco. The profiles of earlier shelters in the
[Culiacán basin](https://www.unm.edu/~dap/nwm/archaic.html) are conjectural.
The date cutoffs, roof frequencies and individual decorations are modelling
choices. A surviving later building can suggest a construction technique
without establishing its prevalence in an earlier century.

Local moisture and lushness determine where grass turns to straw in dry
seasons. Rain-fed habitats green up in summer. Brick varies by course and
by brick. Irregular paving mixes two scales of stone in colour and relief.
Hour and weather set sun, sky fill, reflections and the balance between
shadows and highlights. The sun crosses the front of the scene near noon.
Broken cloud casts drifting pools of light. Twilight deepens gradually
to indigo. The colour of local sources such as hearths survives the night
grade.

Z and C turn the camera an eighth of the way round, or steadily while held. V,
or Free camera in Settings, lets it go: drag to move it, scroll to zoom,
Shift-drag to turn and tilt. It comes back when the player walks. The view tells
the scene how far it has turned (`WorldScene.bearing`), so keys and the touch
stick follow the picture. Nothing in the view may assume the camera looks north:
`shared.uView` points along the ground toward it.

Rooms stand open to the camera. Each side of a house is its own piece, and
`sink` in `rooms.ts` lowers whichever sides are in the way, along with what hangs
on them. Rooms the player is not in fall into shadow (`shared.uRoom`). People are
drawn at `INDOORS` scale inside, to suit the furniture. Floors are the `FLOORS`
in `swatch.ts`: unbroken, near-white and low in contrast, coloured by the room.
Both views read the same furniture positions and states from `WorldScene`.
In `interiors/room.ts`, `shopFixture` distinguishes a bakehouse oven or tannur
from a steamer, metate or press. `wornTiles` traces routes from the entrance
to the working edges of furniture. `workResidue` gives both views the
position and colour of flour, clay, dye spills and soot. The workstation in
`content/computers.ts` supplies the dyes used in a vat and on its drying
rack. In a dye shop the wet work stands by the rack and the dry goods
around the counter. Both views hang a split curtain over the back passage
in cloth shops with shoji. The folds in `Maker.cloth` are five cross sections
of linen suspended from four ties in Blender. The game fits them to each
piece and weaves its pattern in the shader.
The model uses the same oven shapes indoors and outdoors.

The shared shader in `clay.ts` uses positive lamp strengths for warm flames
and negative strengths for steady window light. One light casts shadows.
In a room it shines from the main open window by day and from a lit fire
or lamp at night, weakening with distance. Other lights add local colour.
The key projects through up to four window openings onto floors, furniture
and people. The cutaway hides frames while their shafts of light stay put.
Closing the shutters stops both the shaft and the projected light. At night, door lanterns join the nearby
lights that illuminate the street. Furniture and feet share one batch of
contact shadows. Props take their colours from their sprites.

The scene takes over again, in pixels, wherever there is no model yet: caves,
sewers, mines, tombs, fairs and ship interiors, and at the wheel of a car or on
a cycle. The handoff removes 3D input handlers, resets the steering bearing
and hides the camera controls. Returning restores the model's orientation.
A renderer failure or lost WebGL context returns the player to pixel style.

Under the Classic interface the skin is `src/ui/diorama.css` and `DioramaHud.tsx`; see below for the New one.
`tests/diorama.test.ts` checks that every garment, hat, pose, species, piece of
furniture, vehicle, town wall and building family still has a model, and that no two poses move alike.

## Interface: Classic and New

Settings → Interface chooses the layout, apart from the visual style, so either goes
with pixels or the 3D view. New is the desktop default. `?ui=new` or `?ui=classic` decides
it for one visit. Phones always have their own layout. Tablets wider than 1024px keep
the desktop layout and add the thumb stick and buttons (`TOUCH_QUERY` in
`src/runtime/device.ts`, `src/ui/touch-controls.css`); the buttons then stand in for
the F and E prompts. Pushing the stick past its edge runs.

New (`src/ui/interface.css`, on `.app[data-interface="new"]`) lets the world fill the
window. It restyles the same side panel, header and bottom bar rather than drawing its
own, so a change to what they hold reaches both. Only the profile is laid out afresh.

| Part | Source |
|---|---|
| Folded corner with place, date, time, portrait, health, held item and shortcuts to Today, Inventory and Settings | `PortraitBar.tsx`, `App.tsx` |
| A face or a standing figure, in pixels or modelled | `Likeness.tsx`; the 3D ones are drawn in `src/render/diorama/bust.ts`, a face once for each look |
| The profile's five tabs. Q and E go through them and the figure turns an hour with each | `ProfileScreen.tsx`, laid out from what `CharacterPanel.tsx` works out for both |
| Conversations, passing remarks and overheard readings | the same cards, on `Board` with `look="new"` |
| Tab from play enters the panel, then navigates. Escape folds it. Selecting something opens it temporarily. Both map buttons share one live map. | `foldPanel` and `dockMap` in `App.tsx` |
| Prompts over what they act on. One leads (`leading` in `world-prompts.ts`); the rest are fainter | `WorldPrompts.tsx`, placed by `WorldScene.headOf` |
| While walking, secondary prompts leave pointer and keyboard navigation. Key hints and the bottom bar fade. | `useWalkingMark` sets `data-walking` on the app |
| Escape closes the selected destination before the map. With Earth focused, arrows pan, + and − zoom and Enter selects the centre. | `MapModal.tsx`, `ArrivalMap.tsx` |
| Settings, opening stories and the evening ledger scroll their content independently of the controls. | `App.tsx`, `PlotCard.tsx`, `EveningLedger.tsx` |

`headOf` answers for whichever view is drawing: the 3D view sets `projector` while it is
up. A `Verb` says what it acts on with `actor`, its command's target, or `over`; one that
says none of these stands at the foot of the window.

## Checks

- `npm run art:audit` (and `/art-audit`) for props; `python3 scripts/art/front_audit.py <prefix>` for front-on buildings. Both are advice.
- `npm run shot -- out.png "<setting>"` for one in-game view.
