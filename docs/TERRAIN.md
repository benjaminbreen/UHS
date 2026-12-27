# Terrain: relief, ground and the render pipeline

How the land under a v3 world is generated and drawn: relief and tiers,
habitat fields, streams and other features, the cell contract, and the worker
that bakes ground chunks. Water has its own doc, [WATER.md](WATER.md); habitats
and plants are in [ECOLOGY.md](ECOLOGY.md).

Entry files: `src/world/v3/environment.ts` (the land model),
`src/core/topography.ts` (`TopographyCell` and movement rules),
`src/render/terrain-stream.ts` and `src/render/terrain-worker.ts` (drawing).

## Land models

`createSettlementWorld` in `src/world/v3/generate.ts` has one:
**`createEnvironment`** (`v3/environment.ts`). It takes Earth constraints from
`src/world/geography/`, then carves floodplains, derives moisture and shore
materials, and assigns local height tiers. Tiers are relative relief, not
metres. The setting must carry an `environment`.

Supporting v3 modules: `landforms.ts` and `terrain-forms.ts` (broad relief and
river reaches), `drainage.ts`, `boulders.ts`, `shoreline.ts`,
`land-potential.ts`.

`src/world/geography/` is shared Earth geography (`landscape.ts` holds only the
`LandSample` type now).

## Features

`src/world/v3/features.ts` places streams, arroyos, animal trails, rock
outcrops, salt pans, gravel bars, dune crests and woodland logs by
deterministic rules over the existing fields. The land sample, the generator
and the raster all consult it; nothing from it is saved. A stream walks
downhill from a spring: in green country it is a creek with falls at each tier
drop, in dry country an arroyo with a silt bed. `tributaries.ts` adds
tributaries; stream logic is split between the two files.

Trodden ground (doorsteps, trails) feeds the same path field as roads, so all
worn ground shares one treatment.

## The cell contract

`TopographyCell` in `src/core/topography.ts` is what the sampler returns and
everything else reads: tier, surface, water depth, ramps, `waterVisual`
metadata, seasonal water potentials. `terrainStep`, `terrainLeap` and
`terrainJump` there are the movement rules for player and NPC routing: ramps
climb one tier, ledges and deep water block, bridges cross.

`Runtime.inspectCell` prints a cell's envelope, colourway, habitat, tier,
surface, lat/lon and ecoregion; Cmd- or Ctrl-click a cell in play to call it.

## Drawing

- **Streaming.** `TerrainStream` (`src/render/terrain-stream.ts`) asks the
  world worker to sample and rasterise 16×16-cell chunks, then installs at most
  one finished chunk per frame. Visible chunks come first, with a fringe for
  movement and a bounded ring for backtracking. The canvas reports
  `data-terrain-*` attributes for diagnostics.
- **Relief.** `terrain-projection.ts` (height projection, pointer picking),
  `terrain-contours.ts` and `contour-surfaces.ts` (connected cliff and
  contour silhouettes), `bridges.ts` (timber spans over water).
- **Ground.** `habitat-raster.ts` paints habitat bands with per-pixel
  thresholds; `ground-motifs.ts` and `terrain-tiles.ts` supply glyphs and edge
  silhouettes; `field-raster.ts` draws farmed ground; `material-edges.ts` owns
  the path field. Path strokes are simplified in `src/world/v3/path-art.ts`
  for drawing only; routes stay authoritative.
- **Two ground looks.** Settings → Display → "New ground art" switches between
  the classic ground and a softer one, which is the default: calmer turf with
  drawn grass clumps and flower bunches, blended path edges, warmer earth, and
  dooryards worn into the turf where the classic look lays squares of kept
  earth. Turf and paths change at once (`GroundStyle.soft`, `softGroundKits`).
  Yards, wells and hearths change in the next world built, because the planner
  reads `setting.softGround`. Every difference is behind one of those two
  flags, so choosing a look means deleting the other branch at each.
  `UHS_GROUND=classic npm run shot …` or `?ground=classic` picks the other for
  one visit. Worlds built without the Settings value (`createSettingSession`,
  `town:sheet`, the terrain labs) still get the classic look.
- **Farmland.** Level fields follow the parcel grid. On benches and riverbanks
  each plot takes its row direction from the local slope or shoreline. Crop
  rows and hand-worked soil follow that direction. At open margins, furrows
  taper through loose earth into the surrounding sand or turf. Cuttable tufts
  grow in patches along the edge, sparser and straw-coloured on dry ground.
  Raised banks and footways join across tile edges. A short strip near the entrance to a
  cereal plot is kept open for planting. Sheaves stand at cereal-field edges
  in harvest and stubble seasons and leave the underlying crop cells intact.
- **Streets.** `src/content/settlements/streets/` chooses material by place
  and date; `street-raster.ts` and `carriageway.ts` draw it (see
  [SETTLEMENTS.md](SETTLEMENTS.md)).
- **Rocks.** Regional rock art is `scripts/art/rocks.py`, chosen in
  `src/content/ecology/rocks.ts`.
- **Palette.** `scripts/art/topography.py` → `scripts/build_topography.py` →
  `public/topography/` and `src/render/generated/topography-style.json`.

## Where to extend

New relief, features or ground marks go into `v3/environment.ts`,
`v3/features.ts` and the rasters above. Do not start a second land model or a
second ground raster.

## Labs and checks

- `/terrain-lab` opens the procedural explorer (`src/dev/terrain/ProceduralLab.tsx`):
  envelope, colourway (`variant=`), landform, water, population and start
  controls, then play the same world. `?study=meadow` and `?study=contours`
  open the fixed fixtures.
- `npm run capture:terrain -- <review>`: `relief`, `landforms`, `cliffs`,
  `streams`, `arroyos`, `habitats`, `edges`, `textures` and others; a wrong
  name prints the list.
- Tests: `topography`, `terrain-art`, `terrain-banks`, `landscape-features`,
  `landscape-composition`, `habitat-rendering`, `material-edges`,
  `field-raster`, `road-simplification`, `street-rendering`.
