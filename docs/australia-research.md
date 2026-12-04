# Forest walk, Australian edition: research notes

Research pass, 29 November 2026. What makes an Australian forest read as
Australian, which forest types suit this engine, what each would take, and what
"desktop friendly" runs into. Nothing here changes code.

**How to read it.** A number in brackets points to a paper or agency page in
[Sources](#sources). A dagger (†) marks natural-history knowledge that was NOT
checked against a source in this pass: treat it as a lead for the reference
finders, not as a fact. Colours and bird-call timings are described, not
measured: the photo and recording archives could not be reached from the
research container (see [Gaps](#13-gaps-and-next-research)).

## 1. The short version

1. **The forests people picture are the rare ones.** Australia has 133.6
   million ha of forest. 77% of the native forest is eucalypt, most of it open
   woodland; rainforest is 3% [21]. This engine's whole budget is a 72 m fog
   wall, which suits dense, wet, misty forest and fights open woodland. So the
   famous rare types (tall wet eucalypt, rainforest) fit, and the typical
   Australian forest is the one that does not fit a phone.
2. **An Australian forest is told by its trunks and its light before its
   leaves.** Clean pale boles with the crown far overhead, bark hanging in
   ribbons, and a bright floor under a thin canopy; or, in rainforest, the
   reverse, a floor at 3 to 10% of open light [1].
3. **There is no autumn.** Eucalypts and rainforest trees are evergreen, and
   leaf fall peaks in summer [30]. The colour events are wattle in late
   winter†, red new growth†, and one true autumn tree: Tasmania's fagus, gold
   in late April and May [28].
4. **Three forests cover the range.** Highland Tasmania is the closest
   translation of what is already built (native conifers, autumn gold, moss,
   mist). Victorian Mountain Ash with tree ferns is the best-known tall
   forest. The Daintree is the biggest contrast.
5. **Animals are the expensive part.** The ravens carry over almost unchanged.
   A wombat could reuse the deer's four-legged rig. A wallaby or kangaroo
   cannot: it hops, and at grazing pace it walks on five points with its tail
   as a leg [13][14].
6. **Sound is the cheap, high-return part.** One trick stands out: a
   lyrebird's song is the forest's other birds replayed [16][17], which in
   this engine means replaying buffers that are already baked.
7. **Desktop is half there** (landscape view, larger render sizes, keyboard
   walking in dev), but a tik is defined as portrait and touch-only [40]. A
   real desktop version is probably a second build of the same source.

## 2. What the engine fixes in advance

From reading the code at v13. Every row is a constant today.

| What        | Where                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Trees       | `world.js`: `conifer` (0 fir, 1 cedar, 6 pole), `broadleaf` (2 maple, 3 birch, 4 oak), the `MAPLES` and `BIRCHES` stands, `meshTrunk` |
| Foliage     | `atlas.js`: 16 cells of sprays and leaf clusters, 16 of branchlets, 4 boughs, 8 far-tree outlines                                     |
| Leaf colour | `shaders.js` `folC`, by tree kind                                                                                                     |
| Light       | `scene.js` `SUN` (fixed, about 21° up), `shaders.js` `SUNC`, `skyC`, `hazeC`; shadows baked once at load                              |
| Weather     | `scene.js` `WEATHER` (clear, fog, rain, storm), `DRIFT`, `FOG`, `FOG_END`, `MIST`                                                     |
| Animals     | `birds.js` `SPECIES` (jay, raven; two meshes), `deer.js` (18 rigid parts, two-bone IK)                                                |
| Sound       | `sounds.js`: ten step surfaces, a Steller's jay and a raven, wind, rain, thunder, four waters, all at 22.05 kHz                       |
| Places      | `world.js` `TRAIL_PTS`, `BRANCHES`, `MESAS`, `LABELS` (Lake, Meadow, Creek, Old growth, Glade, Rock, Trailhead, Bridge)               |

Three consequences shape everything below.

- **There is no biome concept.** The first engineering step is moving these
  constants into one biome object, with the current forest as biome 0. The
  forest is seeded, so that refactor can be proved: biome 0 must come out
  instance for instance the same as v13.
- **One world per load.** The world takes seconds and hundreds of MB to build,
  and its shadows are baked once. A biome is a choice made before the build,
  not a place walked to. Changing forest means a rebuild behind the loader.
- **72 metres.** Fog has taken 94% of a thing by 60 m and drawing stops at 72 m.
  The haze already thins with height (`hazeT`), but the draw limit is by
  distance, so a crown more than about 70 m from the eye is not drawn. Today's
  giants are 34 to 40 m. A true 70 m Mountain Ash needs either a taller limit
  overhead or Dandenongs-scale trees (to 50 m [23]). In mist, trunks that
  vanish upward are exactly right.

A happy accident: a portrait phone frames tall forest well, and a landscape
desktop frames wide forest well. The open woodlands that fail the phone's 72 m
are the ones a desktop tier with clearer air could afford.

## 3. What makes a forest read as Australian

### Light

- Eucalypt leaves hang edge-on to the sun and the crowns are thin. Leaf area
  index measured across 16 eucalypt sites in south-eastern NSW averaged 1.5 to
  1.9, lower than forests elsewhere [2]. The floor is bright and the shade is
  a moving dapple with sky visible through every crown.
- Rainforest is the reverse. Across one Queensland boundary, the open forest
  floor received 66% of the diffuse and 38% of the direct light above the
  canopy; mature rainforest received 10% and 3% [1]. Two notophyll vine
  forests (the warm temperate and subtropical kinds†) measured 5 to 20 µmol of
  light at the floor with 11% of the sky visible; a mossy microphyll fern
  forest (the cool temperate kind†) measured 100 to 200, with 22% sky [3].
- So the three families want three exposures: eucalypt (bright, hard dapple),
  cool temperate rainforest (soft green half-light), tropical rainforest (dark,
  with small hard sunflecks).
- **Sun angle.** The fixed 21° sun is a Victorian or Tasmanian winter morning,
  which is also fog season and lyrebird season, so the present lighting suits
  the southern forests as it stands. Near 16° S the midday sun is high all
  year (never below about 50°) and overhead in summer: tropical shafts are
  short vertical flecks, not long slanting beams. Sun height becomes a per-biome value, and it feeds the
  shadow bake.
- **The sun is in the north.** Free today (the world has no compass), but any
  future compass, sundial or moving sun must put noon in the northern sky.
- **Distance haze is blue.** Eucalypt country is a strong source of isoprene
  and monoterpenes [19], the usual explanation for its blue distance. The
  present fog is pale and warm toward the sun; the eucalypt biomes want the far
  tones cooler and bluer.

### Trunks and bark

The eye-level picture in a eucalypt forest is trunks, not foliage.

- A tall clean bole, branch-free for half its height or more, with the crown
  in the top third†. The present conifers carry boughs almost to the ground,
  so the eucalypt is closer to the `broadleaf` builder with a much longer
  bole than to `conifer`.
- Bark is the species. Mountain Ash: a rough fibrous stocking on the lower
  trunk, then smooth cream and grey-green above, shedding in long ribbons that
  hang from the forks†. Snow gum: smooth white, grey and yellow, shed in
  ribbons, often scribbled [33]. Karri: smooth, in pink, orange, yellow, white
  and grey patches (one source [32]; check against photos). Red tingle: thick stringy grey over red-brown, on a
  hollowed base up to about 20 m round [32]. Ironbark: hard, black, deeply
  furrowed†.
- Bark ribbons are the cheapest signature available: the engine's ribbon leaf
  (the fern and reed primitive) hung from a fork is a bark streamer.
- Fire is written on the trunks: blackened bases on rough-barked trees, and
  hollow butts†. Mountain Ash is the exception: severe fire replaces the whole
  stand, which regrows even-aged, though many old stands prove to be
  multi-aged after milder fires [5][7].

### No autumn, other seasons

- Mountain Ash leaf fall is highest in summer and early autumn and lowest in
  winter and early spring; in a Messmate forest half the year's litter falls
  in summer [30]. Bark and twigs come down with wind and heavy rain [30].
- The falling-leaf system stays, changed: sparse sickle-shaped gum leaves all
  year, bark strips after wind, a slow drip of leaves in rainforest, and a
  real golden fall only for fagus.
- What replaces maple gold: wattle (yellow, late winter to spring†), fagus
  (gold to rust, late April and May [28]), red and bronze new growth on
  eucalypts and rainforest trees†, and wet bark, which deepens every colour on
  a smooth gum after rain†.

### The ground and the understorey

- Eucalypt floor: long bark strips, tan and grey sickle leaves, gumnuts,
  fallen limbs and big mossy logs†. Rainforest floor: thin litter, surface
  roots and buttresses, fallen fruit†.
- **Tree ferns** are the single most recognisable plant of the wet southern
  forests. Soft tree fern: a thick trunk of matted roots, 2 to 12 m (to 15 m),
  fronds to 3 or 4 m. Rough tree fern: a slimmer trunk, 15 to 40 cm through,
  5 to 15 m (to 20 m), covered in old frond bases [31]. They also carry the
  forest's epiphytes [8]. In engine terms a tree fern is the existing fern
  frond at three times the size, in a rosette on a trunk.

### Words

Australian English for a walk in the bush: **bushwalk** (not hike), **track**
(not trail), **creek** and **gully** (never brook), **jetty** (rather than
pier), **tinny** (the small aluminium boat), **lookout**, **boardwalk**,
**car park** or **track start** (not trailhead), the **bush** (not the woods).
Metric distances with a walking time on signs. Tracks carry a national grade
from 1 (flat, no experience needed) to 5 [35]. Today's title, description,
`LABELS`, README and `lang="en"` all use the northern words.

## 4. Australia's forests in numbers

- 133.6 million ha of forest, 17% of the land; about 131.5 million ha native
  [21].
- Eucalypt 101 million ha (77% of native forest); Acacia 10.9 million (8%);
  Melaleuca about 6.4 million (5%, 2018 figure); Rainforest 3.4 million (3%);
  Callitris, the only native type led by conifers, 2% [21].
- Rainforest grows in every state and the NT except South Australia. About 55%
  is in Queensland and 20% in Tasmania [22]. Tropical and subtropical
  rainforest keeps to the wet east coast; monsoon rainforest to the seasonally
  dry north [22].
- The Gondwana Rainforests on the Queensland and NSW border hold the most
  extensive subtropical rainforest in the world and nearly all the Antarctic
  beech cool temperate rainforest [34].

## 5. Forest types considered

Fit means fit to this engine on a phone: short sight lines, mist or dense
growth to hide the 72 m limit, and reuse of what exists.

| Forest                              | Where              | Fit         | New art                                                    | Signature                                     |
| ----------------------------------- | ------------------ | ----------- | ---------------------------------------------------------- | --------------------------------------------- |
| A. Mountain Ash and tree-fern gully | Vic                | High        | Eucalypt builder, tree ferns, bark ribbons                 | Giant pale trunks in mist, lyrebird song      |
| B. Highland rainforest and fagus    | Tas                | Very high   | Least: conifers and gold already exist                     | Fagus gold by a tarn, moss, pencil pines      |
| C. Lowland tropical rainforest      | Qld (Wet Tropics)  | High        | Most: buttresses, vines, palms, epiphytes, a dark exposure | Fan palms, sunflecks, a downpour, a cassowary |
| D. Subtropical rainforest           | Qld and NSW border | High        | Shares most of C, plus beech cloud forest                  | Strangler figs, mossy Antarctic beech         |
| E. Snow gum woodland                | Vic and NSW Alps   | Medium      | Twisted multi-stem gums, snow                              | Striped bark in snow, a mountain hut          |
| F. Karri and tingle                 | WA south-west      | Medium      | Eucalypt builder reused, giant hollow butts                | Tallest WA trees, spring wildflowers          |
| G. Box and ironbark with wattle     | Vic goldfields     | Low (phone) | Open woodland, long views                                  | Black trunks, wattle gold, kangaroos          |
| H. Tropical savanna and billabong   | NT, north Qld      | Low (phone) | Open woodland, tall grass                                  | Termite mounds, pandanus, storm build-up      |

### A. Mountain Ash and tree-fern gully (Victoria)

The Central Highlands, the Dandenongs and the Otways†. The best-known tall
forest in the country, an hour from Melbourne.

- **Trees.** Mountain Ash is the world's tallest flowering plant†.
  Australia's 20 tallest trees are all Mountain Ash, mostly in Tasmania, and
  some in Victoria exceed 90 m and are still growing [6]. In the Dandenongs the upper storey reaches about 50 m
  [23]. Messmate, Mountain Grey Gum and, along the creeks, Manna Gum grow with
  it [23].
- **Structure.** Old growth has the fewest stems and the widest range of
  sizes; regrowth ten years after fire has 7,000 or more stems per hectare
  [5]. Before 1788 these forests were dense and wet, with widely spaced giants
  over a cool temperate rainforest layer, and not open or park-like [4]. That
  is the picture to build: few huge trunks, a crowded green middle.
- **Middle and floor.** Scattered small trees over tall broad-leaved shrubs
  and tree ferns, then ferns, sedges and wire grass on the ground [23]. Myrtle
  Beech in some stands [7]; Blackwood, Silver Wattle, Hazel Pomaderris and
  Musk Daisy-bush†.
- **Animals seen.** Superb Lyrebird (the Dandenongs' best-known resident) and
  wallabies [29]; wombats†.
- **Birds heard at Sherbrooke.** Superb Lyrebird, Eastern Whipbird, Crimson
  Rosella, Laughing Kookaburra, White-throated Treecreeper, Golden Whistler,
  Pied Currawong, Grey Fantail, Eastern Yellow Robin, Sulphur-crested
  Cockatoo [29].
- **Season to set it in.** Winter: fog, a low sun, the lyrebirds' breeding
  song [16], Silver Wattle coming into flower†.
- **An awkward truth about the deer.** Sambar deer are a feral pest at high
  density in exactly these forests. A 2023 survey put Victoria's deer on
  public land at about 191,000 (90% interval 147,000 to 255,000), Sambar the
  most common [27]. Leaving the deer in would be accurate and would say the
  wrong thing.

### B. Highland rainforest and fagus (Tasmania)

Cool temperate rainforest and the high country around it†. The existing forest
is nearer to this than to anything on the mainland.

- **Why it is cheap.** Tasmania has native conifers (Pencil Pine, King Billy
  Pine, Celery-top Pine†), so the conifer builder stays. It has the country's
  one true autumn: fagus, the deciduous beech, a shrub or small tree of the
  highlands that turns in late April and early May [28], gold through to
  rust-red†. The maple palette and the leaf fall carry over. Mist, moss, a
  boardwalk and a lake with a boat are already there.
- **Trees.** Myrtle Beech, Sassafras, Leatherwood and the pines, all hung with
  moss†. Pandani, the giant heath, for a plant found nowhere else†.
- **Light.** Mossy cool temperate rainforest measured about ten times
  brighter under the canopy than vine forest [3]: the present soft exposure is
  about right.
- **Animals.** Bennett's Wallaby, Tasmanian Pademelon, wombat, Black Currawong,
  Forest Raven, Green Rosella†. The currawong and raven are near-direct swaps
  for the present ravens.

### C. Lowland tropical rainforest (Queensland Wet Tropics)

The Daintree lowlands. Country of the Eastern Kuku Yalanji, to whom the
national park was returned on 29 September 2021, managed jointly with the
state [26].

- **Structure.** Complex mesophyll vine forest, the lowland type below about
  400 m: a dense, layered canopy 20 to 40 m high, with few emergent trees
  because cyclones take them. Woody vines, epiphytes, feather and fan palms,
  gingers and aroids stand out; strangler figs and buttresses are typical
  [24]. Fan palm forest fills swampy lowland hollows [24].
- **Light.** The darkest biome by far: mature north Queensland rainforest
  measured 3% direct and 10% diffuse light at the floor [1]. Exposure and bloom need their own tuning here, and it is the
  biggest risk on a phone screen outdoors.
- **Weather.** About 5.2 m of rain a year at the Daintree Rainforest
  Observatory, two-thirds of it from January to April [25]. Town gauges nearby
  record far less, so quote the site. The existing drift (cloud before rain,
  sun returning on a wet forest) is already a tropical afternoon.
- **Animals.** Southern Cassowary, whose boom reaches down to 32 Hz [20];
  Ulysses butterfly, Boyd's Forest Dragon, Wompoo Fruit-dove, Spotted Catbird,
  Noisy Pitta†. The Musky Rat-kangaroo, a Wet Tropics animal†, is the one
  living kangaroo relative that does not hop [15].
- **Track furniture.** Raised boardwalks, crocodile warning signs at lowland
  creeks, cassowary signs†.
- **Cost.** The largest art job: buttressed trunks, vines, two palm forms,
  epiphytes, big simple leaves, and a walking bird as tall as a person.

### D. Subtropical rainforest (Queensland and NSW border)

Lamington, Springbrook, the Border Ranges†. Shares buttresses, strangler
figs, vines, palms and epiphytes with C, then adds a second storey to the
idea: Antarctic beech cloud forest on the high rim, its northernmost stand at
Lamington [34]. Albert's Lyrebird, Regent Bowerbird, pademelons, brush
turkeys†. Best treated as a later variant of C sharing its assets.

### E. Snow gum woodland (the Alps)

Cold sites above 700 m [33]. Smooth white, grey and yellow bark shed in
ribbons [33]; trunks regrow as many stems from the base after fire, and
long-unburnt stands are now rare (0.5% of the Victorian snow gum extent
unburnt since 1938) [33]. Snow grass floor, granite, a cattlemen's hut†.
Snowfall or cloud hides the distance. This is the Australian answer to the
existing "Snowy winter forest" suggestion in `tik.yaml`.

### F. Karri and tingle (south-west WA)

Karri to about 90 m with smooth multi-coloured bark; Red Tingle with a
buttressed, often hollow base up to about 20 m round [32], found only near
Walpole†. Noongar Country†. Spring wildflowers are the seasonal event†. It reuses
the eucalypt builder from A, so it is cheap once A exists.

### G and H. The open woodlands

Box and ironbark with golden wattle (central Victoria, and Warrandyte on
Melbourne's edge†) and tropical savanna (the largest eucalypt formation†)
are the most typical Australian tree country and the worst fit: long views
between widely spaced trees. They belong to a desktop tier with a longer view,
or to a later phone trick (smoke haze, dust, dawn mist).

## 6. System-by-system swaps

| Today                              | Australian                                                                                    | Notes                                                                     |
| ---------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Fir, cedar, pole                   | Eucalypt: long bole, crown in clumps with sky between, drooping leaves                        | New builder. Fewer crown cards per tree; spend them on the understorey    |
| Giant cedars at the start          | Mountain Ash giants with stockinged bases and bark ribbons                                    | Tas keeps conifers as Pencil and King Billy Pine                          |
| Maple, birch, oak                  | Fagus (Tas), wattles and Blackwood (Vic), rainforest trees with red new growth (Qld)          | `folC` palettes; the white-trunk stand becomes smooth gums                |
| Young hemlock, bushes              | Tree ferns, broad-leaved shrubs; palms and gingers in the tropics                             | Tree fern reuses the frond card                                           |
| Ferns, reeds, moss, mushrooms      | Stay                                                                                          | Ground ferns are right in A, B, C and D                                   |
| Fallen maple leaves                | Gum leaves, bark strips, gumnuts                                                              | The ground map's leaf-fall field becomes a litter field                   |
| Deer at the meadow, leaping a path | Wombat grazing (rig reuse); wallaby bounding across (new rig)                                 | See section 7                                                             |
| Jay                                | Crimson Rosella (Vic), Green Rosella (Tas)†, a fruit-dove or catbird (Qld)†                   | Mesh recolour and a longer tail; parrot flight is faster and more direct† |
| Raven                              | Little, Australian or Forest Raven by region†; Pied or Black Currawong†                       | Australia has ravens. New voice only                                      |
| Creek, brook, lake                 | Creek, gully, and a billabong, tarn or swimming hole                                          | Tea-brown tannin water for Tasmania†                                      |
| Boardwalk, pier, boat              | Boardwalk, jetty, tinny                                                                       | Raised boardwalks are everywhere in Australian parks†                     |
| Signpost labels                    | Track names with metres and minutes; a grade 1 to 5 badge [35]                                | `LABELS`                                                                  |
| Clear, fog, rain, storm            | Per-biome drift: southern cold front and drizzle; tropical build-up and downpour; alpine snow | `WEATHER`, `DRIFT`                                                        |
| Pale warm fog                      | Cooler and bluer far tones under eucalypts [19]                                               | `hazeC`                                                                   |

## 7. Animals

- **Ravens** stay. The mind in `birds.js` (perches, flyovers, walking the
  path) is species-neutral; only the voice and, for a currawong, a white
  wing patch and a yellow eye† change.
- **Jay to rosella** is a recolour and a tail. Low risk.
- **Deer to wombat.** A wombat is a low four-legged walker that grazes
  clearings at dusk†. The deer's 18-part rig with new proportions is the
  cheapest native mammal, and it suits A, B and E.
- **Wallabies and kangaroos need a new rig.** Fast, they hop on two legs. Slow,
  they plant the tail in sequence with the fore and hind legs; the tail
  delivers as much propulsive force as the front and hind legs together [13].
  Larger species use this five-point walk; some small ones bound on four
  instead [14]. A convincing grazing mob has to show it, so the "deer leaps
  the path" moment (a wallaby bounding across) is cheaper than the "deer at
  the meadow" moment (kangaroos grazing).
- **Lyrebird.** A ground bird that scratches leaf litter†; the ravens' walking
  behaviour is a starting point, with a new mesh and tail.
- **Built in v21** (the birds asked for on 4 December 2026): Laughing
  Kookaburra, Sulphur-crested Cockatoo and a male Superb Lyrebird, replacing
  the jays and ravens in the ash forest. Sizes and plumage were checked by
  web search that day, not against papers: a kookaburra 40 to 45 cm, a
  cockatoo 45 to 50 cm, a male lyrebird 80 to 100 cm of which the tail is up
  to 70 cm, in 16 feathers (two lyrates, twelve filmy plumes, two wires); he
  displays on a mound about 90 cm across, mostly from May to August, which
  the winter setting suits. Behaviour as built: kookaburras sit low beside
  the path, watch the ground, and laugh with the bill thrown up, the others
  in hearing joining in; cockatoos keep to forks high in the gums and fly on
  ahead of the walker as a flock, with stiff shallow beats and glides, and
  raise the crest on landing; a lyrebird walks and scratches near the path,
  runs from a walker who comes close, and now and then goes to its mound,
  throws its tail over its head and sings.
- **Cassowary.** A person-height walking biped. New rig. Its presence is the
  Daintree's emblem and it deserves doing properly or not at all.

## 8. Sound

- **Register.** About 70% of eucalypt-forest bird songs sit between 1 and
  5 kHz, the community is marked by loud explosive high segments and long
  piping songs, and most species repeat simple stereotyped songs [9]. The
  22.05 kHz bank is enough.
- **Eastern Whipbird** is the best single sound for the money: a held whistle,
  then a wide, fast sweep (the crack), then the female's short answer. Male
  songs are the same across the whole range, the whistle moves pitch from song
  to song, and the crack can sweep up or down [10][11][12]. It is recorded
  from the Atherton Tableland to Sherbrooke [29], so one call serves A, C and
  D.
- **Built in v21, unheard.** The kookaburra's laugh (low "koo", a rising
  "ka-ka-ka", the loud arched "HA-HA", a sinking "hoo-hoo"), the cockatoo's
  screech and the lyrebird's song elements (its own whistles, clicks and a
  quick falling "pew"; copies of a whipbird, a kookaburra, a black cockatoo
  and a rosella) are synthesised in `sounds.js` from descriptions, and were
  checked only as spectrograms: the machine they were made on has no
  speakers. Recordings (xeno-canto, under their Creative Commons terms, at
  24 kbps) are the upgrade if they do not convince.
- **Lyrebird.** Males sing mimicry of 20 to 25 other species from a perch, in
  no fixed order, as loudly as their own song, mostly in winter [16][17][18].
  In code that is the biome's other bird buffers played back to back from one
  point with the lyrebird's own phrases between: nearly free once the bank
  exists.
- **Bell Miner.** A colony of single "tink" notes at slightly different
  pitches [39]. Trivial to synthesise, instantly south-eastern.
- **Cassowary boom.** Down to 32 Hz [20]: below what a phone speaker can
  produce. A desktop and headphones feature.
- **Hard ones.** The Kookaburra's laugh and the Magpie's carol are the two
  sounds every Australian knows, and both are long, complex and voice-like†. A
  poor one is worse than none. They want a person's ear and extra time.
- **Around the birds.** Summer cicadas†, frogs in the wet, the dry hiss of
  wind in gum leaves†, and bark and stiff leaves underfoot: a new `leaves`
  step that crackles rather than rustles.

## 9. Country

- Every forest here is someone's Country. Where a biome is based on a real
  region, name its Traditional Owners and confirm the wording with their
  corporation before publishing. Checked in this pass: the Daintree is Eastern
  Kuku Yalanji Country [26]. The others (Wurundjeri Woi-wurrung for the Yarra
  Ranges, palawa for lutruwita/Tasmania, Noongar for the south-west) are † and
  need the same check.
- Prefer composite, unnamed places ("a Mountain Ash gully in the Victorian
  ranges") to copies of named sites. The track layout is invented anyway, and
  it avoids misdrawing a place that matters to someone.
- Do not invent cultural content: no made-up art, language, stories, scarred
  trees or ceremony, and no didgeridoo under a southern forest (it is a
  northern instrument†). The working reference is Creative Australia's
  protocols for First Nations cultural and intellectual property [36]. No
  games-specific protocol turned up, and this is not written into IP law: it
  is practice, and it is expected.
- Seasonal calendars published by communities (up to seven seasons, each
  local to one language group [37]) would make a fine structure for the
  weather drift. They are that community's knowledge: use one only with
  permission and attribution.
- Tall wet forest was "not wilderness, but places of significance to the
  First Peoples" [4]. An acknowledgement line on the loader or the about text
  costs nothing.

## 10. Desktop

**Already in the code.** `resize()` handles landscape (portrait keeps the
horizontal view wide enough, landscape keeps the vertical view). A fine
pointer already gets larger render sizes (`mob` in `quality.js`). Drag-to-look
uses pointer events, so a mouse works. Keyboard walking exists (`keys.ts`: W A
S D or arrows, Q and E to turn, Shift to hurry) but is attached only on a dev
machine.

**Missing.** Keys in a published build. Mouse look with pointer lock. A hint
for people with no touch screen (the walk ring means nothing to a mouse). The
loader's painting is a 720 x 1280 portrait sheet. A tier above High for
desktop GPUs: 60 fps, a longer view, finer shadows. Sound must start on the
first click or key.

**Built since** (v14, see `tik.yaml` summary): keys at a desk in every
build, a click that captures the mouse to look (its button then walks), the
hint in a desk's words, the loader's painting framed for a wide screen, and
an Ultra tier over High with a view a third longer, which a desk earns by
measurement and loses for good if it runs slow. None of it has been tried on
a real desktop GPU or inside Codetik's own web player.

**The platform question.** A tik is "portrait, full-screen, touch-only", with
"no hover states, no keyboard, no mouse", and one publish reaches iOS, Android,
the web and embeds [40]. `codetik dev` shows it in a phone frame. How the
Codetik web player frames a tik on a wide screen could not be checked from
here. Two routes follow:

1. **Enhance inside the tik.** Keys and mouse work when present; nothing else
   changes. Cheap, and worth doing whatever else is decided.
2. **A second, standalone build** of the same `src/` for a landscape page with
   pointer lock, full screen and a higher tier. A tik may not ship its own
   build config, so the harness has to live outside what is published, and the
   page needs a small stand-in for `window.tik`.

**WebGPU on desktop**, as of late 2025: Chrome and Edge 113+ on Windows, macOS
and ChromeOS, and 121+ on Android 12 and later; Safari 26; Firefox 141 on
Windows and 145 on Apple-silicon macOS 26; Linux still in progress in Chrome
and Firefox [38]. Recheck before
relying on it.

**Licence.** This repository has no licence file. The README invites forking
inside Codetik and cloning to run it. That is not obviously permission to
publish a derivative on its own site. Ask the original author before route 2
goes public.

## 11. A suggested order

1. **Biome object, no visual change.** Biome 0 is today's forest, checked
   identical. Australian words in the title, labels and description.
2. **Mountain Ash (A).** The eucalypt builder, tree ferns, bark ribbons,
   cooler haze, currawong and rosella, whipbird and bell miner, wombat. Winter
   setting.
3. **Tasmania (B).** Mostly palette and species swaps on what exists. It
   proves that switching biomes works at low art risk.
4. **Daintree (C).** The big art push, with its own exposure.
5. Then E and F (each reuses A's builder), D (reuses C), and the open
   woodlands with the desktop tier.

The case against this order: Queensland was asked for by name, rainforest
hides the 72 m limit best, and doing the hardest biome first would prove the
biome object against the worst case instead of the easiest. And the case
against several biomes at all: one Mountain Ash forest finished to the
standard of the original, with weather and season variants, may be a better
thing than five thin ones.

## 12. Decisions

Made on 29 November 2026:

- **Desktop** means the same tik looking right on a landscape screen, and
  allowed to draw more where the machine can. No second, standalone build.
- **Mountain Ash first.**
- **Composite, invented places,** not copies of named sites.
- **Today's northern forest stays only as the regression check** (`north` in
  `src/scene/biome.js`), not as a walk on offer. This is a fork.

Still open:

- **Who is asked about Country,** and the wording of an acknowledgement.
- **One fixed season per forest, or the real calendar** (the device's date
  could pick wattle in August, fagus in May, the wet in January). The ash
  forest is built as a winter morning for now.
- **How far to go on animals:** wombat by rig reuse first, or the hop rig
  that wallabies and kangaroos need. Until then the ash forest still has the
  deer, which is accurate (Sambar) and unwelcome.
- **Whether photographed birds pass.** The built ones (v21) read as their
  species from a few metres, not as photographs. Photographs were chosen in
  v23 instead of bought models, at first as eight plates per species blended
  by view; research in v27 replaced that with photo skins, one baked colour
  picture per species on the built bird, from openly licensed photographs
  and repaints of renders (`docs/photo-birds-research.md`,
  `docs/bird-skins-brief.md`). The first proof, a blind sort of rendered and
  real kookaburra tiles, is still to be run.
- **How a forest is chosen** once there is a second one: a chooser on the
  loader, a signpost in the world, or the host's slides (at most ten [40];
  `AGENTS.md` says slides boot before they are reached, so memory needs
  checking first).
- **The name, the loading screen's painting and the logo,** which are still
  the northern forest's.

## 13. Gaps and next research

- **Nothing here was measured from a reference.** The project's own method is
  photos and recordings first. Wikimedia Commons and xeno-canto were blocked
  from the research container, so leaf, bark and fog colours and every call's
  pitch and timing are still to be taken from references.
- **Unknown:** how a tik is framed on a desktop browser; whether a Codetik
  frame allows pointer lock and full screen.
- **Unverified (†):** most species lists beyond Sherbrooke's birds, bark
  detail, track furniture, and Traditional Owner names other than Eastern
  Kuku Yalanji.
- **Eucalypt crowns as cards.** Sparse hanging foliage with sky between is
  untested in this renderer, above all at Low and in the far-tree pictures.
  It is the main technical risk in A, E and F and wants an early spike.
- **Dark exposure on a phone.** A floor at 3% light may simply be unreadable
  outdoors. Test C's exposure on a real phone before building its art.

## Sources

Papers (titles link to the record found through Consensus; all 19 with a DOI
were confirmed to exist, with no retraction or notice, through Scite):

1. [Light environments and floristic composition across an open forest‐rainforest boundary in northeastern Queensland](https://consensus.app/papers/details/w:49971350-88f3-4b1a-8c27-96069a7ac629/?utm_source=claude_desktop). Turton and Duff, 1992, Australian Journal of Ecology. DOI 10.1111/j.1442-9993.1992.tb00824.x
2. [The geometry of leaf distribution in some South-eastern Australian forests](https://consensus.app/papers/details/w:53a523c2-2360-4180-b6f4-a0c19562dba2/?utm_source=claude_desktop). Anderson, 1981, Agricultural Meteorology. DOI 10.1016/0002-1571(81)90072-8
3. [Light interception and its relation to structural differences in three Australian rainforest canopies](https://consensus.app/papers/details/w:9c1dc6fe-4c6a-4197-b255-3d9db89e1f3b/?utm_source=claude_desktop). Lowman, 1986, Australian Journal of Ecology. DOI 10.1111/j.1442-9993.1986.tb01387.x
4. [What did it used to look like? A case study from tall, wet mainland Mountain Ash forests prior to British invasion](https://consensus.app/papers/details/w:c80d6603-7c42-4bc3-ad69-3711be418f1f/?utm_source=claude_desktop). Lindenmayer, Taylor and others, 2024, Austral Ecology. DOI 10.1111/aec.13520
5. [Setting the benchmark: Patterns of forest structure after wildfire in temperate, montane forests across a multi‐century chronosequence](https://consensus.app/papers/details/w:7d7ac7bd-9583-4af2-87a0-c296346c3746/?utm_source=claude_desktop). Bowd and Lindenmayer, 2026, Journal of Ecology. DOI 10.1111/1365-2745.70227
6. [The largest trees in Australia](https://consensus.app/papers/details/w:1a328d72-636d-40ce-98e4-ac438d158294/?utm_source=claude_desktop). Williams, Lindenmayer and Mifsud, 2023, Austral Ecology. DOI 10.1111/aec.13292
7. [Structural features of old-growth Australian montane ash forests](https://consensus.app/papers/details/w:907d02a8-0211-445e-8389-84a1218de5ee/?utm_source=claude_desktop). Lindenmayer, Cunningham and others, 2000, Forest Ecology and Management. DOI 10.1016/s0378-1127(99)00257-1
8. [A review of Australian tree fern ecology in forest communities](https://consensus.app/papers/details/w:74c892cd-e3c6-46f3-a2fd-11cd046fa5a8/?utm_source=claude_desktop). Donoghue and Turner, 2021, Austral Ecology. DOI 10.1111/aec.13103
9. [Song Structures and Characteristics: Members of a Eucalypt Forest Bird Community Compared](https://consensus.app/papers/details/w:a39b649c-5563-473c-a959-181d28a63f99/?utm_source=claude_desktop). Keast, 1993, Emu. DOI 10.1071/mu9930259
10. [Whip it good! Geographic consistency in male songs and variability in female songs of the duetting eastern whipbird Psophodes olivaceus](https://consensus.app/papers/details/w:ab3a87ee-33cb-4244-b8b2-a8933968c932/?utm_source=claude_desktop). Mennill and Rogers, 2006, Journal of Avian Biology. DOI 10.1111/j.0908-8857.2006.03548.x
11. [Male and female song structure and singing behaviour in the duetting eastern whipbird, Psophodes olivaceus](https://consensus.app/papers/details/w:4b09d2b7-3e9d-452b-bcae-8c13a1e45b7f/?utm_source=claude_desktop). Rogers, 2005, Australian Journal of Zoology. DOI 10.1071/zo04083
12. [Variation in the Male Whip-crack of the Eastern Whipbird Psophodes olivaceus](https://consensus.app/papers/details/w:5793d3af-b9a1-4a1a-9ef3-45a18f540f19/?utm_source=claude_desktop). Davidson and Langmore, 2016, Australian Field Ornithology. No DOI given; not run through Scite.
13. [The kangaroo's tail propels and powers pentapedal locomotion](https://consensus.app/papers/details/w:4472f32f-a770-4bb4-8f1a-8469f19e0900/?utm_source=claude_desktop). O'Connor, Dawson and others, 2014, Biology Letters. DOI 10.1098/rsbl.2014.0381
14. [Walking on five legs: investigating tail use during slow gait in kangaroos and wallabies](https://consensus.app/papers/details/w:e0561e71-f224-4ab0-b84e-5ccae0700d20/?utm_source=claude_desktop). Dawson, Warburton and others, 2015, Australian Journal of Zoology. DOI 10.1071/zo15007
15. [Divergent locomotor evolution in "giant" kangaroos: Evidence from foot bone bending resistances and microanatomy](https://consensus.app/papers/details/w:d90609c8-de0e-4cc7-ab3d-33e5122f954d/?utm_source=claude_desktop). Wagstaffe, O'Driscoll and others, 2022, Journal of Morphology. DOI 10.1002/jmor.21445
16. [The Vocal Displays of the Lyrebirds (Menuridae)](https://consensus.app/papers/details/w:26d37473-5aed-49e1-972b-7c4b25055bab/?utm_source=claude_desktop). Robinson and Curtis, 1996, Emu. DOI 10.1071/mu9960258
17. [Selective alarm call mimicry in the sexual display of the male superb lyrebird (Menura novaehollandiae)](https://consensus.app/papers/details/w:202506eb-fd81-4a61-8852-d410216a5b5d/?utm_source=claude_desktop). Crisologo, Dzielski and others, 2022, Evolutionary Ecology. DOI 10.1007/s10682-022-10200-w
18. [Male superb lyrebirds mimic functionally distinct heterospecific vocalizations during different modes of sexual display](https://consensus.app/papers/details/w:56c88d2f-ff55-420b-919e-76b748be77b1/?utm_source=claude_desktop). Dalziell, Welbergen and Magrath, 2022, Animal Behaviour. DOI 10.1016/j.anbehav.2022.04.002
19. [Current estimates of biogenic emissions from eucalypts uncertain for southeast Australia](https://consensus.app/papers/details/w:d2167bdc-d76b-431c-90c0-2b9ec577ae7b/?utm_source=claude_desktop). Emmerson, Galbally and others, 2016, Atmospheric Chemistry and Physics. DOI 10.5194/acp-16-6997-2016
20. [Low-frequency vocalizations by cassowaries (Casuarius spp.)](<https://bioone.org/journals/the-auk/volume-120/issue-4/0004-8038(2003)120[1062:LVBCCS]2.0.CO;2/LOW-FREQUENCY-VOCALIZATIONS-BY-CASSOWARIES-CASUARIUS-SPP/10.1642/0004-8038(2003)120[1062:LVBCCS]2.0.CO;2.full>). Mack and Jones, 2003, The Auk.

Agencies and other pages:

21. ABARES, Australia's State of the Forests Report: [forest area by type](https://agriculture.gov.au/abares/forestsaustralia/sofr/criterion-1/indicator-1.1a.i-forest-area-by-type) and the [2023 indicator update](https://www.agriculture.gov.au/sites/default/files/documents/Indicator_1_1a_combined_all_four_parts_2023.pdf)
22. ABARES, [Rainforest forest profile](https://www.agriculture.gov.au/abares/forestsaustralia/profiles/rainforest-2019)
23. Yarra Ranges Council plant directory, EVC 30: [Mountain Ash Wet Forest, Dandenongs](https://www.yarraranges.vic.gov.au/PlantDirectory/Plant-Communities/06-Mountain-Ash-Wet-Forest-Dandenongs-EVC-30) and [Mountain Ash Forest, Central Highlands](https://www.yarraranges.vic.gov.au/PlantDirectory/Plant-Communities/05-Mountain-Ash-Forest-Central-Highlands-EVC-30)
24. Wet Tropics Management Authority, [rainforest types](https://www.wettropics.gov.au/rainforest-types); JCU [Daintree Rainforest Observatory](https://www.jcu.edu.au/daintree/about-us); Queensland Government, [rainforests](https://www.qld.gov.au/environment/plants-animals/habitats/rainforests); canopy height and emergents from a [2026 paper in Plant Ecology](https://link.springer.com/10.1007/s11258-026-01602-9) seen only in summary
25. OzFlux, [Cape Tribulation monitoring site](https://www.ozflux.org.au/monitoringsites/capetribulation/capetrib_description.html)
26. Queensland Government, [media statement of 29 September 2021](https://statements.qld.gov.au/statements/93360)
27. Arthur Rylah Institute, [Abundance of deer in Victoria, Technical Report 368, 2023](https://www.environment.vic.gov.au/__data/assets/pdf_file/0024/687003/ARI_Abundance-of-deer-in-Victoria_Technical-Report-368_OCTOBER-2023.pdf)
28. Tasmania Parks and Wildlife Service, [fagus](https://parks.tas.gov.au/discovery-and-learning/plants/fagus); [Nothofagus gunnii](https://en.wikipedia.org/wiki/Nothofagus_gunnii)
29. BirdLife Melbourne, [Sherbrooke site list](https://birdlifemelbourne.org.au/birdingsites/sherbrooke.html); Parks Victoria, [Dandenong Ranges National Park](https://www.parks.vic.gov.au/places-to-see/parks/dandenong-ranges-national-park)
30. Australian Journal of Botany: [Studies of litter in Eucalyptus regnans forests](https://publish.csiro.au/bt/bt9750413) and [Nutrient cycling in a Eucalyptus obliqua forest](https://www.publish.csiro.au/BT/BT9780079); University of Tasmania, [Litter studies in the southern forests of Tasmania](https://eprints.utas.edu.au/21780/)
31. VicFlora, [Dicksonia antarctica](https://vicflora.rbg.vic.gov.au/flora/taxon/9c9ecf70-9027-490a-b26e-add18d163bf7); Yarra Ranges Council, [Cyathea australis](https://www.yarraranges.vic.gov.au/PlantDirectory/Ferns-Fern-Allies/Cyathea-australis)
32. WA DBCA, [Valley of the Giants visitor document](https://library.dbca.wa.gov.au/FullTextFiles/627831.pdf); EUCLID, [Eucalyptus jacksonii](https://apps.lucidcentral.org/euclid/text/entities/eucalyptus_jacksonii.htm); [Eucalyptus jacksonii](https://en.wikipedia.org/wiki/Eucalyptus_jacksonii)
33. VicFlora, [Eucalyptus pauciflora](https://vicflora.rbg.vic.gov.au/flora/taxon/f6c2d8e7-9d03-4677-b4c8-1caee39964c7); Australian Journal of Botany, [Long unburnt stands of snow gum](https://www.publish.csiro.au/BT/BT23068)
34. NSW Government, [Gondwana Rainforests of Australia](https://www.environment.nsw.gov.au/topics/parks-reserves-and-protected-areas/protected-areas/world-heritage-listed-areas/gondwana-rainforests-of-australia); [Lamington National Park](https://parks.des.qld.gov.au/parks/lamington/culture.html)
35. NSW National Parks, [Australian Walking Track Grading System](https://www.nationalparks.nsw.gov.au/safety/bushwalking-safety/australian-walking-track-grading-system); Standards Australia, [AS 2156.1-2001](https://store.standards.org.au/product/as-2156-1-2001)
36. Creative Australia, [Protocols for using First Nations Cultural and Intellectual Property in the Arts](https://creative.gov.au/investment-and-development/protocols-and-resources/protocols-for-using-first-nations-cultural-and-intellectual-property-in-the-arts/); Screen Australia, [First Nations content](https://www.screenaustralia.gov.au/first-nations-content/)
37. Bureau of Meteorology, [Indigenous culture and seasonal knowledge](https://www.bom.gov.au/resources/indigenous-weather-knowledge/indigenous-culture-and-seasonal-knowledge); CSIRO, [Indigenous seasonal calendars](https://www.csiro.au/en/research/indigenous-science/indigenous-knowledge/calendars/about)
38. web.dev, [WebGPU is now supported in major browsers](https://web.dev/blog/webgpu-supported-major-browsers)
39. Wild Ambience, [Bell Miner](https://wildambience.com/wildlife-sounds/bell-miner/)
40. Codetik CLI 0.3.2, bundled reference `templates/skill/codetik/reference/tik.md` (read from the npm package `@codetik/cli`)
