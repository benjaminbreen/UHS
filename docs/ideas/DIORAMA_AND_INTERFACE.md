# Diorama and the new interface

**Next up is Stage 8.** Review the London bakehouse at play scale before
extending the approach to Kyoto and Delhi. The checked work is on
`diorama-interaction`. Stage 7 still needs device testing and a closer look
at frame times through doors.

A first-time player should be able to tell where and when they are, find
work, recognize the tools, talk to someone, enter a building and find their
way back. The same person, doorway or tool should answer in either view.

Keep [one simulation](../ARCHITECTURE.md) and [two independent choices](../GRAPHICS.md#interface-classic-and-new).
Fresh desktop sessions use New with pixel art. Keep Classic selectable and
retain the phone layout. Unmodelled spaces and vehicles use the pixel fallback.

## 1. Make the review repeatable

- [x] In `scripts/shot.ts` and `scripts/measure-performance.mjs`, read readiness,
  pending terrain and metrics from the Phaser canvas identified by `data-ready`.
  Diorama inserts its own canvas first. Check the requested view actually drew
  a frame and the arrival fade finished. A silent fallback must be visible in
  the result.
- [x] Capture the same Kyoto start in all four style/interface combinations.
  Record the resolved place, year, seed, viewport and zoom. Save baseline load,
  walk and memory measurements following [PERFORMANCE](../PERFORMANCE.md).
  The offline baseline uses `a6354237`, seed `review`, Kyoto, 1350 CE,
  tile `(-72, 59)` at 2×. Captures use 1280×800. The Chrome production
  samples in `artifacts/performance/kyoto-{pixel,diorama}-start.json`
  use New at 1440×1000, 120 frames, 24 seconds walking, 1200 ms on the
  arrival card and 4000 ms idle. The matching `-after` samples use one
  minimap in both views. Walking p95 was 25.5 → 24.9 ms in pixels and
  24.8 → 24.9 ms in Diorama. Distances differed. Repeat a fixed route
  before attributing any change in speed or memory to these edits.

**Pass when** a cold start, an indoor start and a style switch produce usable
captures without editing the page, extending timeouts or relying on canvas order.

## 2. Make the camera safe to use

- [x] In `src/render/diorama/lens.ts`, skip the iris mask when fully open.
  During transitions size it to reach the farthest corner from its actual centre.
- [x] In `diorama/index.ts`, make `stepAside` switch the picture and input
  together. Reset the scene bearing, cancel drags and rotation, clear hover,
  bypass 3D picking and pointer transforms, and hide inactive camera controls.
  Restore them once when the model resumes. Cover renderer failure too.

**Pass when** two wide drags after V leave the world visible. Turn twice with Z,
enter a prison or mount a bicycle, then press Up and click a visible tile.
Up moves north and the indicated tile receives the click. Return to 3D and
repeat with a touch stick and tap. Check the round trip in an existing browser spec.

## 3. Put markers and actions where they belong

- [x] Fix the guide first. `WorldScene.stage().guide` is already in tiles.
  Centre the arrow like the target ring and point toward offscreen destinations.
  A Delhi target at `(-35, -50)` belongs at `(-34.5, -49.5)` on the model.
- [x] Extend `WorldScene.stage()` where information is lost. Pass position
  in tiles, space and vertical lift separately. Start with a person on a wall.
  Retire the corresponding sprite-coordinate guess as each caller moves over.
  Keep free walking and interpolated steps smooth.
- [x] Feed the existing aim, walk destination, rejected tap and conversation
  focus into `Marks` and `Rig`. The view picks a target. The engine decides
  whether the action succeeds.

**Pass when** Locate, a charged throw and a blocked tap agree with their
outcomes after rotation and zoom. A wall walker stays above the correct tile.
Both speakers remain visible above the conversation card.

## 4. Make prompts trustworthy in both views

- [x] Extract the resident placement decision in `WorldScene.draw` into one
  read-only query shared with `Runtime.facingSpeaker`, `nearestSpeaker`,
  `waveTarget` and `nearestTrader`. Supply the clock explicitly. Keep headless
  commands on simulation time. Preserve active conversations, posted workers
  and people off their routine. Camera position and crowd limits must never
  decide who can talk. Check resting residents and pending itineraries,
  including reactions to a projectile landing near a door.
- [x] Use `leading` and `groupPrompts` to show one clear action. Keep the
  other choices accessible by keyboard, pointer and touch. Show a hold cue
  before work begins. Reserve faces and the open panel when placing labels.
- [x] Make faded secondary actions inert, including their children. Restore
  them when the player stops. Preserve F, E and T meanings as priorities change.

**Pass when** the Delhi street offers no conversation with someone indoors,
the same resident can be greeted outside, and clicking through a faded Kyoto
prompt reaches the world. Test actual hit targets and keyboard focus.

## 5. Finish the desktop interface

- [x] Keep place, year and clock visible in `PortraitBar`. Give Today, Inventory
  and Settings a clear route from the folded view. Keep the centre free for play.
- [x] Route New's manual panel toggles through `foldPanel`. Keep temporary
  selections separate from saved preferences. Tab from play opens the panel
  and moves focus inside. Subsequent Tabs navigate. Escape closes the innermost
  layer and returns focus to its opener.
- [x] Share one minimap between the corner and the open panel. Check the
  build count before and after toggling. Collapse the map first on short screens.
- [x] In `CharacterPanel` and `ProfileScreen`, replace placeholder household
  facts with residence and inventory data. Omit unknowns. Restore expandable
  day and belief evidence, including the claim and its status.
- [x] Carry New's typography, spacing, controls and focus behaviour through
  the existing map, Settings, evening and full-window story cards, one at a time.

**Pass when** a keyboard-only player can find work, inspect an item, check a
source and return to play. Check long names and short windows at 780×540,
normal play at 1280×800, a landscape touch tablet and a phone after rotation.
No sticky tab row may cover the entire list.

## 6. Decide the desktop default

- [x] Play the opening through the evening in pixels and Diorama. Check
  work, conversation, map, profile, time travel and return to play. Compare
  against Classic on the same seed. Check first load and movement against Stage 1.
- [x] Change the fallback in `chosenInterface` and its test only if New passes.
  Preserve explicit Classic choices, one-visit URL overrides and phone behaviour.

**Pass when** a fresh desktop session opens New with pixels, never downloads
Three.js and can complete the day. A returning Classic player keeps Classic.
If the layout loses an essential action, keep Classic as default until fixed.

The offline Kyoto review covered both styles through the evening in New,
plus the same start in Classic. The round trip to 1450 and back restored
Akiko. Conversation checks cover opening and leaving the card, with live
dialogue services disabled.

## 7. Bound the cost of a long 3D session

- [x] Finish removing projected coordinates from separately drawn traffic
  as its vehicle layers are touched. Use the same centres as the simulation.
- [x] Remove Diorama's remaining dependence on blank Phaser images, one
  group at a time. Start with prop identity, then held items, jumps and
  animal actions. Put each fact on the existing stage or pose entry. Drop
  the corresponding offstage image once no reader needs it. Check that
  switching back to pixels mid-action restores the correct pose and item.
- [x] Track ownership of room geometry, chunk materials and textures. Dispose
  resources on exit or eviction, retaining shared kits while still in use.
  Check world changes, interrupted builds and repeated style switches.
- [x] Compare two identical runs after warm-up. Cross chunk boundaries, revisit
  the same room 20 times, open profiles and change maps. Record renderer geometry
  and texture counts, frame-time percentiles, hitches and memory separately.

**Pass when** repeated visits settle within a stable resource range, returning
rooms draw correctly and pixel play has no new cost. Check WebKit and a real
iPad separately. Record any hardware still untested. Keep timings out of unit tests.

### Desktop measurements

The Kyoto runs use seed `review`, New, Chrome at 1440×1000 and 2× zoom,
with a production build. Each crosses the same chunk boundary in both
directions over 48 steps, then visits home 20 times after a warm-up visit.
The profile opens every fifth visit. Counts below are for the main renderer.
The original build is `0fe71d75` with the same sampling and presentation
checks. Local captures are in `artifacts/performance/kyoto-7-*.json`.

| Diorama measurement | Original | Run 1 | Run 2 |
|---|---:|---:|---:|
| Street geometries, warm → final | 264 → 1,448 | 205 → 211 | 205 → 209 |
| Street textures | 110 → 395 | 79 → 82 | 79 → 82 |
| Room geometries | 255 → 1,436 | 255 → 257 | 255 → 256 |
| Room textures | 87 → 369 | 56 → 56 | 56 → 56 |
| Walk p95 in ms | 32.1 | 30.5 | 27.8 |
| Walk frames ≥ 24 ms | 43 | 37 | 32 |
| Room visits p95 in ms | 34.5 | 34.6 | 35.9 |
| Room visit frames ≥ 24 ms | 131 | 135 | 136 |
| Sampled JS heap peak including workers, MB | 705 | 701 | 706 |

The pixel comparison uses one visit. A passerby blocked the first attempt,
so the harness now starts the walk at 07:10. Both pixel samples used this
start. Walking p95 was 27.9 → 27.4 ms, with 36 → 33 hitches. The single
room visit was 34.2 → 37.1 ms at p95. Peak JS heap was 1,071 → 1,085 MB.
The earlier Diorama runs used the same route before adding the clock wait.
Compare like styles only.

Resource counts settle. Door transitions still hitch. Measure the first
frame inside and the first frame back outside separately before changing
what stays resident. GPU bytes were not measured. Time travel to 1450 and
back was a separate functional check. WebKit stopped before the game loaded,
and a physical iPad is untested.

## 8. Make work and its consequences recognizable

- [x] Start with the London bakehouse. Replace `fixture: tables` in
  `diorama/furnish.ts` with a choice driven by the room's stock and fixture
  variant, as in `interiors/pixel.ts`. Use the [existing props](../PROPS.md#one-system-for-every-interior)
  for actions and state. Model the oven once, at the tile where it is used.
- [ ] Validate the approach with the Kyoto dyer and Delhi shopkeeper before
  extending it. Inspect the approach from the street, the work itself and its result.
- [ ] Repeat one occupation at a time with a smith, potter, weaver, farmer,
  fisher, printer and priest. Pick contrasting regions and dates.
- [ ] Show active fires, damaged roofs and seasonal regrowth from live state.
  Read the weather's actual wind strength and angle. Refresh only affected models.

**Pass when** a reviewer can recognize the trade and point to the usable object
with prompts hidden. Switch styles mid-task and verify the same object, action
and consequences survive.

## 9. Refine the look at play scale

- [ ] Check the sideways view along the London bakehouse after prison
  release and the guard beneath the gate. Keep the player and the person
  being addressed visible through roofs, arches and trees.
- [ ] Compare the same street at 1× and 2× with a framing between them in
  the 3D rig. Try less edge blur. Preserve integer pixel-art zoom.
- [ ] Use the same actor, age and `CharacterAppearance` for the street,
  dialogue portrait and profile. Vary face shape, build, expression and posture.
  Compare several people from one household at once.
- [ ] Vary wear where activity explains it. Try worn thresholds, soot near
  ovens and faded plaster. Keep regional construction, doors and paths legible.

**Pass when** people are distinguishable while walking and the points of use
remain clear in daylight, rain and lamplight. Compare before and after at the
same camera angle before extending an art change across regions.

## Reproducing the review

Use seed `review`. These are the original offline inputs and the places they
resolved to on `9017284b`. Check the actual setting before comparing images.

| Input | Review scene | What to check |
|---|---|---|
| A dyer in Kyoto, 1350 | Kyoto, 1280×800 | Work, crowded prompts, camera, profile |
| A baker in York, England, 1380 | London, 1366×768 | Bakehouse oven, interior, prison handoff |
| A shopkeeper in Mangalore, India, 1900 | Delhi, 1280×720 | Bazaar near `(-38, -47)` at 06:00, residents and Locate |

Run the server in one terminal and the capture in another. Vary `style`
between `pixel` and `diorama`, and `ui` between `classic` and `new`.
Compare the requested and displayed styles in the shot result.

```sh
UHS_OFFLINE=1 UHS_STILL=1 npm run dev -- --port 54173 --strictPort
```

```sh
UHS_URL='http://127.0.0.1:54173/?style=diorama&ui=new' UHS_VIEWPORT=1280x800 \
  npm run shot -- --play --setting "A dyer in Kyoto, 1350" --seed review \
  --cmd 'shot artifacts/kyoto-diorama-new.png'
```

Extend `tests/diorama.test.ts`, `tests/interface.test.ts` and the relevant
existing Playwright specs for doors, situations, dialogue, mobile or terrain
retention. Run the narrow check while iterating and `npm run check` before
calling a code change complete. For visual changes include inspected offline
shots at play scale. Keep captures local. Use a separate worktree for any
consolidation spanning systems.

**Independent audio work.** Finish the [blind comparisons](../AUDIO.md#current-and-improved)
for ambience, footsteps, speech and interface sounds at matched loudness.
Keep the preferred version of each and remove the losing path. Retire the
comparison switch once all four are settled.
