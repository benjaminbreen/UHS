# Characters

How people are generated, dressed, drawn, animated and shown. The key entry
points are:
- `src/content/characters/generate.ts`: who a person is
- `src/content/characters/wardrobe/`: what they wear
- `src/render/characters/doll/draw.ts`: the world sprite
- `src/render/portraits/sculpted.ts`: the bust
- `src/ui/CharacterPanel.tsx`: the profile

## Generation pipeline

Players, settlement adults and household members all come from one
deterministic pipeline in `src/content/characters/`. It makes no model calls.

| File | Owns |
|---|---|
| `context-types.ts` | The small flat content contracts |
| `profiles/names.ts`, `name-kits.ts`, `profiles/*-names.ts` | Naming samples; `name-kits.ts` only assembles regional modules |
| `profiles/communities.ts` | Community scenarios and appearance kits (`AppearanceKit`), including adornment pools |
| `livelihoods.ts`, `livelihoods.generated.ts` | Livelihoods and their activity and supply kits |
| `outlaws.ts`, `city-work.ts` | Authored livelihoods beside the ported tables: robbers, office staff, bar staff, grain factors, livestock dealers, market weighmasters and auctioneers. `city-work.ts` also holds `jobGrades`, the ladder an office ran on (Junior Broker, Senior Partner, Section Chief), drawn by age in `graded` (`generate.ts`); the livelihood id stays the same, the label and rank change. `DESK_JOBS` lists the office trades (bookkeeper, keypunch operator, telegraph operator, telephone operator, sub-editor, translator, paralegal, systems administrator, content moderator, data scientist and the rest, each with its dates), and `deskShare(year)` is their share of paid work in an industrial city: 2% in 1850, 7% in 1900, 24% in 1960, 42% in 2000, 48% in 2020. `weighted` in `resolve.ts` rescales them to that share, less in a village and none in the countryside |
| `future-work.ts` | Work of the 2020s and the projected years to 2060: mobile-money agents, data labellers, robot operators and mechanics, AI checkers, appeals advocates, matchmakers, paid companions. Robot work needs the `robots` requirement (`requirements.ts`), a projected regional date from 2033 in coastal China to 2048 everywhere. Projected entries in `signatures.ts` thin screen work from 2032 and driving four years after robots arrive in each region, and grow care from 2030 |
| `street-work.ts` | The street trades: knife grinders, town criers, organ grinders, balloon, goldfish and licorice-juice sellers, rag-and-bone men. Their kit (grinder's wheel or bench, bell, organ and monkey, fish tubs, urn, water skin, candied-haw pole) is in `wardrobe/regions/street.ts` and drawn by the doll; their rounds through town are `content/street-trades.ts` |
| `carried.ts` | What a person has on them besides their work's tools: one table of dated rows (item, years, share, and who it applies to by culture or box, rank, sex, age, settlement tier, work, belief, capability) plus the items it adds. Smokers and chewers get their supply, pipe and a light from `smoking.ts`, so what they carry matches what they are drawn doing |
| `resolve.ts` | Selection by year, geographic box, culture and community (`matchesCharacterScope`) |
| `validate.ts` | Reference and evidence checks on load. Equal-specificity conflicts fail rather than depending on file order |
| `generate.ts` | Independent seeded streams per world seed, actor and purpose, so changing a role never rerolls a face or a name |
| `invented-name.ts` | Invented names where no naming kit covers a place, labelled "Invented name" in game |

- **What people carry.** `livelihoods.generated.ts` gives each job one
  inventory for every era; `generateCharacter` filters it to what the community
  may hold, drops harvested plants in industrial towns, then adds up to four
  personal things from `carried.ts`, keeping a kit to about seven distinct
  items. Rows are drawn per person and ordered by how likely they were, so
  neighbours differ. Roles that are not a job (tourist, commuter, student, day
  tripper) match their own rows by name and lose the tools of the job they were
  drawn with. New items reuse existing icons through `sharedArt` in
  `render/garment-icons.ts`; cameras, combs and abacuses are not carried
  because they have no icon yet.
- **Pocket electronics.** Five carried items (`phone`, `pager`, `pocket-radio`,
  `cassette-player`, `game-handheld`) are devices. `src/content/devices.ts`
  lists their models by date and cultural family: what each was called, its
  icon, its body and what it could do. The same rows name and draw the item
  through `periodLook`. "Switch on" in the item inspector opens
  `src/ui/devices/DevicePanel.tsx`, which shows that model: contacts (ringing
  one opens a conversation that knows it is a phone call), the day's messages
  or pager number codes, the news people are talking about, a three-day
  forecast, mobile money, the radio, tapes, and three small games in
  `devices/games.ts`. Add a model as a row; add an ability as a `DeviceApp`.
  Every word on a device comes from `src/content/device-text/`: `en.ts` is the
  source, each other file is the same table in one language, and `index.ts`
  maps a place to its language by rough borders. Where a place has one, a
  button under the device switches the screen between English and that
  language. News and people's names stay as the game has them. Desk computers and
  mainframes share the styles and games through `devices/ComputerPanel.tsx`;
  see the computers paragraph in `docs/PROPS.md`.
- **Provenance.** `Actor.origin` records the community, naming kit, livelihood
  and qualifications used.
- **Employment.** Once buildings, fields, pens and venues are placed,
  `src/world/v3/employment.ts` reconciles resident occupations with the work
  actually available, and gives each worker a real destination. No mine, mill
  or hospital is invented to employ someone.
- **Religious work.** A local office such as imam, parish priest or granthi can take a post at a sanctuary in the generated town. Independent practitioners need no building. Each sanctuary also keeps two lay staff of its own faith: a sexton or gravedigger (the fossor of Rome's catacombs, 150–500) always, and about a third of the scribes, illuminators, bookbinders, scholars, cooks, bakers, brewers, sweepers, servants, porters, masons, musicians, gatekeepers, healers and gardeners who could be taken on. A player in either post starts the first morning inside it; the lay staff start in a side room, not before the altar. The copyist of a scriptorium, madrasa or sutra hall is the scribe under a local name. A pilgrim is a start, not a resident (`foundation-work.ts`, weight 0): their day is the devotions at the shrine, by region (Latin Europe and Jerusalem, Mecca, the Ganges, Bodh Gaya, Japan). Occupation weights are estimates for the place and period.
- **Names.** Name kits declare their format (`personal`, `personal-family`,
  `personal-patronymic`, and others). A patronymic is never inherited as a
  family name, and custom names are never split. Children take components from
  their actual parents. Region windows in `scripts/data/name-windows.json`
  choose the pools; from 1975 the settler societies (US, Canada, Australia,
  New Zealand, Britain) use contemporary pools (`american-contemporary`,
  `african-american-contemporary`, `british-contemporary`) beside recent-immigrant
  pools, because the Old World pools carry Heinrich and Aoife. Slavic pools carry
  feminine surname forms (derived in `scripts/port-name-kits.ts`), and
  `misfiled` in `name-traditions.json` drops names filed under the wrong sex.
  Regenerate with `npx tsx scripts/port-name-kits.ts`. `populateHouseholds`
  passes the names already used in the town as `avoid`, so a pool with names
  left never gives two neighbours the same one.
- **Immigrant families.** The `us-*` rows of `usImmigrants` in
  `profiles/communities.ts` (`us-irish`, `us-portuguese`, `us-korean`,
  `us-asian-indian` and the rest) take their kits from
  `profiles/us-immigrant-names.ts`. Like any chosen community, it names the
  whole town. A setting's `familyName` is the player's
  surname; in the player's household their spouse, children and parents take it
  too (under two-surname custom, only the father, and children by the usual rule).
- **Revision pins.** New worlds pin `characterRevision`, `namingRevision`,
  `beliefRevision` and `employmentRevision` in the setting
  (`src/content/geography/defaults.ts`). Settings without them take older
  paths. Extend the pinned path only.

**To extend:** add a scoped kit or profile to the relevant subject file, with
exact applicability, evidence status, sources and limitations. Reuse appearance
and livelihood definitions rather than copying a whole character per era.
Scopes AND across fields, OR within lists, and use half-open year ranges.
Palette and frequency weights are art direction, not demographic estimates.
Community never determines personality or skill.

## Build and movement in 3D

`generateAppearance` draws `walkStyle` on a separate seed. The six walks
are easy, brisk, measured, springy, grounded and loping. Two people walking
the same route at the same speed can take different numbers of steps.
Posture, age, mass and strength affect the motion. A long robe or a load
shortens a step. The simulation still sets the distance travelled.

The head and body share a family seed where the character has a lineage.
Individual features use the person's face seed. The rig places shoulders
and legs from the same measurements as the body, so a change in physique
also moves sleeve seams, grips and the resting position of the feet.

During ordinary travel the walk keeps its own cadence until the actor
approaches a run. At work the renderer reads the job, the station and the
current activity. Copying manuscripts, keeping written records and playing
music can take place indoors even when the itinerary calls the visit a rest.
A ledger gives way to the page and writing implement. An owned tablet, brush
or pen takes precedence over the local default. Without writing, the worker
sorts the records. A wine amphora uses both hands. Grain and casks retain
their own shapes and grips.

Performers with an instrument can also practise in short phrases during
idle time at home or in the street. A seated performer stays on the chair
or floor cushion while the arms play. A free player on foot can practise
by standing still holding a lute, flute
or drum. Walking, conversation and explicit actions take precedence. Hold F
at a work station to repeat the work gesture while time advances.

## Wardrobe

`outfitFor` matches a dated set of kits once and resolves the body cut before
selecting fibres, dyes and accessories. Each layer respects the same wearer,
garment and share restrictions. A second colour favours contrast with the
body dye within the available local choices. Explicit facings and uniform
colours keep priority. Ordinary undyed cotton has a short inventory ID.
The equipped figure recovers its material from the matching generated garment.

The world seed and resident ID together key the wardrobe. A fresh world can
dress a recurring household ID differently. Existing saved outfits remain
equipped. The lab uses the same models and can show unrestricted combinations.

### Evidence and interpretation

The records below inform the cuts, materials and finishes. The generator
uses shared garment shapes. It approximates the combinations and frequency
of dress by occupation and means. The date bands indicate where a rule
applies in the game. They do not date an invention or a universal change of dress.

- Central Mexico uses maguey fibre and cotton, informed by [spinning implements from Chiconautla](https://www.amnh.org/research/anthropology/curatorial-research/meso-american-archaeology/projects/3-chiconautla) and [Mexica clothing](https://www.fcas.mx/wp-content/uploads/2017/10/Aztec-Women-and-Goddesses.pdf#page=19). The earlier dry northern kit is a conjectural mix of plant fibre, skins and cord, with bone, shell or dark stone ornaments.
- The Andean kit draws on [an Inca tunic](https://www.metmuseum.org/art/collection/search/751901) and [a mantle pin](https://www.metmuseum.org/art/collection/search/126673). The shared shapes approximate a belted dress, mantle and rectangular tunic. The bands are simplified geometric designs.
- [A late antique tunic](https://www.metmuseum.org/art/collection/search/447842) informs the Nile bands. [African textiles](https://www.metmuseum.org/exhibitions/listings/2008/african-textiles), [a Nupe or Yoruba gown](https://www.metmuseum.org/art/collection/search/768382) and the [British Museum’s kanga examples](https://artsandculture.google.com/story/social-fabric-african-textiles-today-the-british-museum/twWxNsyPc0L4Iw) inform the regional strips, neck embroidery and printed borders.
- [A doublet](https://www.metmuseum.org/art/collection/search/81558) and [a British suit](https://www.metmuseum.org/art/collection/search/159500) inform European tailoring. The game approximates the doublet with a fitted coat.
- The [Ippen scroll](https://emuseum.nich.go.jp/detail?content_base_id=100156&langId=en), [Mughal sash](https://www.metmuseum.org/art/collection/search/448215), [Sogdian dress](https://sogdians.si.edu/sidebars/sogdian-fashion/) and [Javanese batik](https://www.metmuseum.org/art/collection/search/307905) inform the dated Japanese, north Indian, Sogdian and Javanese kits. [Siapo](https://collections.tepapa.govt.nz/object/151595) informs the treatment of barkcloth.

### Kit resolution

`wardrobeFor` (`src/content/characters/wardrobe/index.ts`) dresses a person
from their region, date, livelihood and means (`meansOf`). It draws from:
- `kits.ts` and `regions/*.ts`: dated kits per culture region
- `regions/work-dress.ts`: aprons, bags, neckwear, keyed on livelihood
- `regions/layers.ts`: waistcoats, shawls, hoods
- `regions/sidearms.ts`
- `regions/headdress.ts`: hair ornaments, hat trims
- `regions/embroidery.ts`: trim patterns
- `regions/street.ts`, `guards.ts`, `rulers.ts`, `special.ts`: dress for those
  roles

Kits choose cuts, fronts, fibres and colours; each slot can carry its own
restrictions. Eighteenth-century Europe is the worked example of period
dress built from shared parts (`eu-18c-suit`, `eu-18c-gown` in
`regions/europe.ts`, `court-georgian` in `regions/special.ts`): a coat with
`cut: "full"` is skirted, `wrist: "cuffs"` and `"ruffles"` finish a sleeve,
`leggings: "breeches"` shows stockings and buckled shoes, and
`silhouette: "pannier"` opens a gown over its petticoat. Fashionable hair
follows the decade in `regions/headdress.ts` (`cut-ringlets` to `cut-queue`):
each span names the woman's and the man's style for people of means, and
powder is a `hairDye` some of them take.

The shared clothes of the present are in `regions/contemporary.ts`: crew-neck T-shirts
(`garment: "tee"`, with plain, printed and sports variants), `leggings: "jeans"` and `"shorts"`, a zipped
`waistcoat: "jacket"`, printed dresses (`motif: "floral"`) and
`bag: "backpack"`. Each kit carries a `share`, so in every place some people
wear the whole look and the rest keep the region's dress; the share is lower
where regional dress holds. The present's kits run on to 2060 unchanged. Explicit appearance recipes always win. `wardrobes.ts` is a
re-export shim.

## The world sprite

There is one sprite renderer, `drawCharacterG`, the paper doll in `doll/`
(`draw.ts`, `head.ts`, `paint.ts`, `extras.ts`). The scene draws it in a worker
(`worker.ts`), the panel and labs call it directly.

A second art style draws over it by default, switched in Settings → Developer →
Character art (A the doll alone, B new bodies with the doll's heads, C new
bodies and heads, the default). `doll/hybrid.ts` places hand-drawn garments
and heads from `doll/hybrid-parts.ts` on the doll's rig. Shirts and T-shirts
have separate collars, shoulders and hems. An unsewn wrap crosses the
shoulder and can hang on a slant. A full robe spreads at the shoulder and hem.
The kosode kit supplies a wearable obi. A leather belt on another cross-front
robe has a buckle and no rear bow. The cloth's fibre determines how its dye
takes the light: on the bust, silk and linen reach the brightest tone and wool,
felt and hide stay matte. Silk is only a little more saturated than cotton;
its glow is sheen, and more colour than that reads as a modern dye. Each ankle uses the doll's shared footwear drawing.
Hoods, veils, headscarves, kerchiefs and wimples each have their own grid.
In rain, someone with a lowered hood or a shawl can draw it over a bare head.
Hats and scarves already being worn stay as they are.
The hood has a point that folds down behind and a dagged
cowl on the shoulders, the veil hangs open under the chin and long down the
back, the wimple adds linen round the face in the inner colour, the headscarf
knots under the chin, and the kerchief binds the crown over the hair and ties
at the nape. A hat that covers the whole head goes over cropped hair, so the
nape is not bare. Every other hat, with its band, cockade or plume, and every hair
ornament is the doll's, drawn for a broad skull and set on the C head; a hat
that sits on the crown rides two rows higher, clear of the brow, and is two
columns wider so it spans the C head and its hair. Hair tucks
under the hat's edge, and the hat shades the face and hair below it, two rows
under a brim. Crests, side plaits, coiled curls and locs have distinct shapes. The eyes follow the stored face as the doll's do: iris colour
from `irisOf` (a light eye's pupil takes it too), one row for small eyes and a two-row white for large, a dark lid
line over narrow eyes and monolids, spacing a pixel in or out, and straight,
arched, heavy or joined brows. Brows are soft and sit a row clear of the eye; only a
heavy or a serious one comes down on it. Seen from behind, a bald man in a hat has
cropped hair under it. An exposed hairline can be low, high or peaked.
Sideburns follow the temples, a chinstrap runs under the jaw and a handlebar
moustache turns up at the ends. Long and forked beards extend below the chin.
Sitting, kneeling
and riding cut the garment at the hip and draw the legs as cloth. Everything
else comes from the doll's own painters in three layers around the body:
behind it (a cloak's inside, scabbards, poles, shields, creels), between body
and near arms (shawls, mantles, togas, a cloak from behind, tools at work, an
infant) and on top (head loads, crutches, a wheelchair, dressings, jewellery).
A shroud uses the older full-body drawing. Jackets, cardigans and waistcoats
have their own dye and fit under a cloak. Removing them leaves the shirt and
glasses in place. The face uses the shared jaw and nose shapes. Scars,
glasses, hair and hats follow its turn. The scene passes `appearance.ill`
(pallor, a fever's flush, pox) for C to draw.
- **Rig.** About a dozen joints in body space, turned to eight facings and
  projected onto the native grid, so nothing is resampled. The adult is 40px,
  and the head is over a third of that.
- **Bodies.** `dims` in `doll/draw.ts` sizes the figure from the appearance:
  four adult heights (about 18% short, 60% medium, 18% tall, 4% tallest), five
  builds from mass (slight, narrow, solid, stocky, heavy; most are narrow, and
  the old who were never heavy turn slight), a toddler under six, a child of
  six to twelve, and a teenager who is narrower in the shoulder (`growth`). In
  style C the drawn garments, skirts and cowls are let out or taken in by a
  column or two each side for the build, half that on a turned body and at the
  belly first (`fit` in `hybrid.ts`), and a child's head is two columns and a
  row smaller.
- **Parts.** Every part is a pixel mask at final size. `paint.ts` records a
  material and one of five tones per pixel; colour comes from `ramp()` at the
  end.
- **Wardrobe as rules.** Garments, hair, beards and headwear are rules over the
  joints, so a new kit item works in every facing and pose.
- **Light on cloth.** `lit` in `hybrid.ts` tones the drawn garments of style C:
  a lit shoulder, a broad middle, a shaded side, one long fold below the hip and
  a dark hem, from the upper left whichever way the figure faces. In the garment
  grids `v c C D d` therefore all mean cloth; draw openings, trim and aprons in
  their own letters.
- **Fibre and wear.** Silk takes a sheen, fur takes pale tips. Worn cloth
  frays, and fine cloth is embroidered.
- **Faces.** The skin is flat with one shaded column. An eye is its pupil
  with the white beside it and the iris below; small eyes are one row, large
  ones have a two-row white, and narrow eyes and monolids have a dark lid
  line over the white and iris. Heads fill the 14-column box unless the head
  is long or oval. It draws the face's `adornment` and `injuryScar`.
- **Lines.** Lines inside the figure and the lit side of the silhouette take
  the material's own dark; only the shadow side goes a step toward ink.
- **Motion.** Cloaks, sashes, braids and scabbards trail the stride.
- **Actions** are keyframes in `doll/draw.ts` (`actions`): jump, land,
  stumble, hurt, climb, roll, the falls (fall, flail, crouch, sprawl, supine,
  getup, getup-back, surface), the teeter on a lip, nursing an injury, the feelings (laugh, cry, rage, shock, tremble, cheer,
  sag, abashed), the
  pivot of a reversed run, the
  tool families (chop,
  dig, rake, sickle, scythe, thrust, throw, stick, cast) and the work motions.
- **Lying down.** Frames listed in `LIE` are drawn standing and laid over a
  quarter turn by `drawCharacterG`: along the facing when it is east or west,
  across the view from north or south, back up when prone and face up when
  supine. Their keys read up as along the ground and forward as into it.
  The roll uses the same turn for a tumble: tucked, head down, right over
  (a half turn), on the back, and up.
- **Arms in profile.** The C head is wider than an arm is long, so a hand
  above the shoulder hides behind it side on. Poses that must read from the
  side throw the arms level, fore and aft. A raised near arm draws over the
  head and over a poncho.
- **Idle.** An attentive person leans forward. A relaxed person settles onto
  one leg. A free hand smooths a worn apron when straightening. NPCs pick
  idle gestures by temperament (`WorldScene.idleGesture`) and breathe at idle
  (`WorldScene.poseFrame`). Elders stoop.
- **Exchange.** The buyer holds out the coin, then it crosses to the seller's
  open hand. A parcel goes back the same way. The hand positions account for
  the person's height, a wheelchair, a crutch and carried items.
- **Feelings.** The engine names how someone took something as a cue
  (`cueKinds` in `core/combat.ts`); `ACTS` in `render/cue-effects.ts` is the one
  table that says how each is acted: a pose, a mark over the head, a move, and
  how many times the pose loops. Eight are acted large and kept for moments
  that matter: laugh (head back, shaking, a note), cry (hands over the eyes,
  tears thrown to each side), fury (fists down, stamping, steam), shock (a
  leap with everything flung out), fear (hunched and trembling, a sweat drop),
  joy (both arms up, hopping), sag (the whole body drops under a gloom mark)
  and abashed (a hand to the head, a sweat drop). They fire from: a regard
  change of four or more either way (`regardCue`); the mood of the person the
  player is talking to, once per change (`MOOD_CUES` in `WorldScene.ts`:
  laugh, sad, angry, surprised, worried); a death seen nearby (the household
  weeps, others start back, the player sags); someone knocked down (onlookers
  start); and now and then a joke between two people talking in the street.
  A household in mourning sinks or weeps where it stands every ten seconds or
  so, as the freshly injured nurse the hurt (`WorldScene.nursing`).
  Each has its own face in style C (`feeling` in `hybrid.ts`: glee, wail,
  glare, agape, blush, glum; style A falls back to its four held faces), its
  own particles and a squash on each bounce (`felt` in `cue-effects.ts`), and
  onlookers' reactions spread outward, the nearest first.
  The player's character acts them too, while standing still and never
  holding up input: abashed when seen doing wrong, told to leave a house or
  pulled over by the police; shock when robbed or when a stranger dies
  nearby; sag at a death in the household or when the day's work is as bad
  as it gets; joy when it is as good as it gets or a debt is collected; fear
  when an animal winds up to charge. A hop or a leap lifts the player's
  sprite off the ground while the camera stays level (`cueLift`, taken off
  the follow offset).
- `poses.ts` holds the shared pose list and `heldFrame` timing.
- `world.ts` caches composed frames per scene.
- `v2/pixels.ts` holds the ramps and sprite light the doll paints with.
- `props.ts` draws held objects.
- `shadow.ts` projects the whole pose onto the ground.

Resting expressions come from stats through `restingExpressionOf`
(`src/core/persona.ts`); hurt and startle override them. `soft` is a half
smile, one corner of the mouth lifted. Most people look straight out, the
whites of the eyes outboard; the most anxious quarter (`sidelongOf`) look
aside when facing the viewer. In a conversation or exchange, both people
look toward their partner. Their brows and glasses stay in place as their
pupils shift.

The default sprite uses the person's mouth shape at rest and in speech. A
narrow mouth is one pixel, the two ordinary shapes are two (`soft` plain, `full`
with a lower lip under it) and a wide one is three; in profile every shape but
narrow is two. About one face in eight is narrow and one in five wide
(`mouthOdds` in `src/core/character.ts`), unless the region's appearance kit
gives its own `mouths` pool.
A half-smile lifts one corner, a smile lifts both, and worry raises the
inner brows. A blink closes each eye to one line. Children's cheeks keep a
little colour, and freckles and weathering follow the cheek as the head turns.

Over the resting face the scene passes a passing one (`WorldScene.feeling`):
the mood of the line just spoken in conversation, a smile or a hard look for
the player standing near by trust, and a worried face when ill.

## Portraits

`src/render/portraits/sculpted.ts` draws the bust the game shows
(`src/ui/CharacterSprite.tsx` calls `drawSculptedPortrait`). It matches the G
sprite's clothes and colours through `clothColours`. Both use the worn face veil,
outer wrap, neckwear and ornaments. The portrait draws the wrap over the
shoulders and the face veil over the animated mouth. Fitted coats show a shirt
front, folded collar points and lapels. A worn necktie sits under the collar
and disappears behind the waistcoat. A cravat is white linen, as on the sprite.
Dressed hair (`hairdress`) shows where the bust has the style: shaved, or
worn down. The late twentieth-century cuts keep the person's own hair. Styles
with a shape of their own are each modelled as a mass (`periodHair`): Europe's
ringlets, full-bottomed wig, fontange with its lace, small close curls, pouf,
hedgehog, and a man's hair tied or powdered; the samurai's shaved pate and
folded tail, the Manchu queue, the tonsure, the shimada, a knot at the back
of the crown, the beehive, two plaits over the shoulders, the Mongol shaved
crown with looped plaits, the Egyptian child's sidelock, the pompadour, 1940s
rolls, a plait wound round the head, coils over the ears, and the Mexica
woman's bound plaits. Which people and years wear each is in `hairdos`
(`wardrobe/regions/headdress.ts`); most are offered to a `share` of the
wearers they fit, at priority 1 so they sit above the regional kit. On the
sprite a style without its own hand-drawn grid is another style's grid with
rows laid over it (`HEAD_OVERLAYS` in `doll/hybrid-parts.ts`).
The default sprite also draws, a pixel or two each, the face mark, ear, nose
and lip ornaments, painted lips, rouge and thanaka, in the same face grid as
the eyes and mouth; hair laid over the face hides what it covers. The rolled wig (`headwear:
"wig"`) shares the tied hair's shape with a second row of curls. Nothing
stands higher than the frame. For a tall hat or dressed head (`TALL` in
`sculpted.ts`: the top hat, gat, eboshi, headtie, fontange, pouf and beehive)
the whole bust is drawn a few pixels lower, so the frame gains that room above
the crown and loses it off the chest. Hair
ornaments are drawn on the near side of the crown, except the net, the
upright `feather` and the `diadem` across the brow.
`makeup` covers cosmetics a period wore openly as well as the modern looks:
`rouge` (red cheeks and lips on a powdered face, with a black patch on about
half), `whitened`, `lipstick`, Burmese `thanaka` and Himba `ochre`. The skin
and hair tints are applied in `groomed`; the cheek patches are drawn on the
bust. The rules for who wears them are in `hairdos` too.
- **Expressions.** `constructed.ts` names the twelve expressions, the blink
  frames and the speaking mouth (`visemeFor`). The bust's `SHOWN` table turns
  each expression into brow, lid and mouth offsets, scaled by `intensity`, over
  the person's `restingPose`.
  - Blinking and speech run on their own clocks. The mouth curves around the
    jaw and opens widest at the centre. The nose profile sets the bridge,
    tip and nostril positions in both views. A short shadow beneath the tip
    follows the turn of the head.
- **Mood in dialogue.** In conversation the NPC wears the `mood` the model
  chose for its own line, a field of the dialogue reply beside `regard`. Only
  `regard` moves `actor.trust`.
- **Faces vary independently.** Eye shape, nose profile (nine shapes),
  brow connection, eye alignment and detail, injury scars and
  adornment each have their own seeded stream. Adding one never rerolls the
  others.
- **Skull, jaw and chin.** The bust rolls head width and height, jaw width,
  the angle of the jaw, chin width, height and how far it comes forward,
  cheekbones, brow ridge, eye depth, eye length, ear size and the length of
  the upper lip, each shared with kin through `lineage`. A square jaw is the
  jaw's own egg with a squarer outline from the front and the same profile
  (`squaredEgg`); masses added at the corners or the chin read as swellings,
  and a chin much wider or further forward than now shows as a ball in
  three-quarter view. The nose bridge gets a soft light down the ridge and a
  soft shade on its far side, longer and stronger for a high or humped nose;
  a dark line there read as a scar.
- **Eye colour.** Each appearance kit lists its `irises`, weighted by region
  as art direction: mostly blue, grey, green and hazel in Europe, a wide
  spread in West Asia and Inner Eurasia, browns elsewhere. Generation stores
  the pick as `eyeColor`, keeping light eyes to the kit's lighter skins.
  Portraits and sprites read it through `irisOf`, which guesses from skin
  tone when it is absent.
- **Likeness.** The stored face seed keeps anatomy and eye colour stable when
  a person shaves or changes clothes.
- **Ageing.** One stored recipe ages continuously: cheeks, jaw, lids, greying,
  hairline and lines.
- **Adornment.** Ear, nose and lip ornaments and face marks (ink, scar or paint) come
  from `AppearanceKit.adornment`. Lip plugs and discs (`lips`) are scoped the
  same way as marks and are worn in their own `lip` slot. A mark pairs its placement with a material
  and pigment, and each mark in the pool carries its own `scope` (place and
  period), `sex` and starting age (`from`). A scoped mark is in the pool only
  inside its scope, so the plain `"none"` entries set how common marking is
  there. The pools hold, among others, Yoruba, Hausa, Nuer, Shilluk and Igbo
  scarification, Māori moko and moko kauae, Ainu and Amazigh women's lip and
  chin tattoos, Inuit chin lines, the Wa men of the Wei zhi, and kohl in Egypt,
  West Asia and South Asia. Holi powder comes from the festival day and can
  appear alongside permanent marks.
  - What hangs at the neck is a wardrobe slot (`neck`): beads, a chain, the
    broad beaded `collar` (Egypt, Maasai), a `torc` (Iron Age Europe), a
    `pendant` on a cord (the Roman boy's bulla, amulets), `strings` of beads, or
    stacked `rings` (Kayan, Ndebele). Each style is its own item.
    The period floors in `wardrobe/kits.ts` leave most necks bare; the
    `*-necklaces` kits in `regions/work-dress.ts` say where that is wrong, and
    East Asia is explicitly bare.
  - The drawn marks are schematic. They stand for the practice of marking the
    face, never for a particular community's design or meaning.
  - `describeAdornment` (`src/core/character.ts`) names what is worn, in plain
    words, under **Worn and marked** in the panel.

`raster.ts` is the bust's pixel buffer: materials, draw order and contour.

Soldiers' helmets by period are in `regions/guards.ts`: the Greek and Roman
bowl with cheek guards (`galea`, crested for some), the nasal helm, the kettle
hat and the `morion`. A tied head-cloth (`wrap`) is drawn close to the skull
with a knot over one ear; only `turban` is wound high. In the portrait a steel
helmet or fur hat has a minimum height above the brow so it does not flatten
on a low skull.

Hats of one people or faith (the `keffiyeh` and cord, the `skullcap`, the West
African `headtie`, the Andean `chullo`, the Japanese `eboshi`) are `hat-*`
kits at the end of `headdress` in `regions/headdress.ts`. The Tuareg man's
mouth veil is the `litham` mask over a turban.

A `drape` is cloth over the left shoulder and under the right arm, worn as an
item in the `over` slot: the Roman toga and palla, and `cloth` for the Greek
himation, the Ethiopian shamma, the Akan man's cloth, the Maasai shuka, the
end of a sari and the Theravada or Tibetan monk's robe. `drapeDye` sets its
colour. A robe folded across the chest (`front: "cross"`) is drawn with a
crossed collar, not an open front.

The offline `npx tsx scripts/portrait-sheets.ts cast` sheet renders 24 fixed
characters in front and three-quarter views. With `PLACE=versailles YEAR=1701
ROLE=Courtier` (and `OUT=` for the file) it renders eight people of one place,
year and role instead. The `hair` preset takes `STYLES` (hairdress or headwear
names), `NECK`, `MARK=shape:style`, `TRIM` and `GARMENT`, so one hat, necklace
or face mark can be checked on a woman and a man in both views. The `noses` preset holds the person fixed and varies
only the nose profile. The `faces` preset shows twenty bare heads in
three-quarter and front views, for comparing skull, jaw, chin, nose, eyes and
mouth.

## The character panel

Click the sidebar portrait, or a person under **Around you**, to open
`src/ui/CharacterPanel.tsx`. The tabs are Profile, Household, Stats, Beliefs
and Ideology.

**Life story** on a person's profile or conversation portrait opens their
300–1,000-word past. Meeting a person starts it, not opening the panel.
The story and conversation share a seeded outline based on age, livelihood,
place, date and known ties. The outline is available while prose is being
written. Current events take precedence over the past. Reading does not
introduce you to a stranger or change the simulation.

A local writer in `src/narrator/life.ts` writes the story from the outline;
no model is called. The final text is kept with the game and its world
export, outside the simulation hash.

The panel also shows:
- `src/core/stats.ts`: strength, agility, endurance, wit and five personality
  traits, rolled from seed and actor id.
- `src/core/persona.ts`: disposition and standing. Standing is separate from
  `actor.trust`.
- `src/content/characters/abilities.ts`: livelihoods mapped onto about twenty
  practices, ranked 1–3.
- **Today**: `dayPlan` in `src/core/itinerary.ts`.

## Beliefs

`src/content/beliefs/` holds dated, boxed belief systems per culture region
(`systems/*.ts`, exemplar `systems/egypt.ts`). They are resolved by the same
scope rules as name kits, with wide era floors so every date lands somewhere.
- **Powers.** A system ranks its powers `paramount`, `major` or `local`, with
  `relations` (child-of, consort-of, aspect-of and others), practices,
  officiants, and evidence with sources and limitations.
- **Names.** Real names are used where they survive. Reconstructed vocabulary
  (Proto-Indo-European, Proto-Bantu and others) is marked `hypothesis`, with
  the form given in `gloss`. No deity name is invented and presented as
  recovered. `unscopedBeliefs` supplies an unnamed practice at `fictional`
  status. Pre-1788 Australia stays descriptive by rule.
- **A person's belief.** Character generation records the belief profile on the person’s origin. A community can have a shared profile or weighted alternatives. Children can inherit a parent’s profile. The Beliefs tab, outlook, work and death scene read that identity through travel. Observance and personal devotion are drawn separately.
- **Links and glyphs.** `wikiFor` links each system and power to Wikipedia.
  Glyphs are 11px text drawings in `src/render/glyphs/`, picked per power by
  `icons.ts`.
- **Accuracy.** The regional files were drafted by model agents. Expect errors
  of detail.

**Checks:**
- `npx tsx scripts/check-beliefs.ts [region]`: regional coverage over eleven dates, sanctuary matches, and unserved affiliations in generated settlements
- `npx tsx scripts/check-beliefs-wiki.ts --fix`: dead links
- `tests/beliefs.test.ts`, `tests/belief-hierarchy.test.ts`

## Labs and checks

- **Labs.** `/character-lab` (or ⌘3 / Ctrl+3 in game) edits any appearance,
  generates seeded crowds, steps frames, exports PNG and JSON, and can apply an
  appearance to an actor. **Show 3D** opens a live preview of the game rig.
  Choose **walk** and change **3D walk** to compare gaits. Choose empty
  hands to see the tools supplied by a work pose. The animation sheet and
  crowd stay in pixels. Free outfit combinations are visual studies.
  `/portrait-lab` is the bust's lab.
- **Review sheets.** `npm run capture:characters -- <preset>`. A wrong name
  lists them all. Useful ones:
  - `likeness` shows the same dressed residents from four angles, with jacket,
    glasses, child, wheelchair and crutch comparisons.
  - `doll`, `wardrobe`, `street`, `soldiers`, `professions`
  - `world`: 96 ordinary people drawn the way random starts are, by the
    people alive in each year and place. Start here when asking what most
    players will see.
  - `georgian`: eighteenth-century Europe, court to market
  - `modern`: ordinary people since 1970, a row per region
  - `expressions`, `weapons`, `work`
  - `portrait-age`
- **More sheets.** `npx tsx scripts/portrait-sheets.ts expressions|ears|marks|noses|nose-ornament|hair|faces`.
- **Tests:**
  - `tests/characters.test.ts`, `characters-world.test.ts`
  - `character-generation.test.ts`, `portraits.test.ts`
  - `persona.test.ts`, `day-plan.test.ts`
  - `swing.test.ts`, `tools.test.ts`
