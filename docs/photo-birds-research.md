# Photographic birds: the recommendation

Forest walk, Australian edition. Written 4 December 2026 as the synthesis of five research passes, three plans and three judgments.

## 0. What this rests on

- No real or generated plate has been seen by anyone. Every quality figure below is a forecast.
- Nothing was run on a GPU. The build machine draws in software.
- The shared web search allowance was spent before this pass (one search was refused). Most outside facts come from the research passes, which read them as search summaries. One primary source was read today: the OpenAI Python SDK source for the image edit endpoint (section 8).
- Repository facts quoted with line numbers were checked today by reading the files. No file in the repository was changed and git was not run.

## 1. The decision

### The approach

Build **photo skins**: one baked colour texture per species on the bird the app already builds and poses (birds.js `meshCorvid`, shaders.js `vsJay`), so every point on the bird takes its colour from exactly one picture and keeps it while the head turns, the wing opens or the bird flies. Real, openly licensed photographs supply every view they can; an image generator supplies the rest as repaints of square-on renders of the fitted bird, so the pictures agree with the shape by construction. Do not bring run-time plate blending into the app. Three things are added that the skins plan lacked: a photographic feather edge (fringe cards everywhere, and the hero photograph's own edge near its direction), a body loft that can fit a front outline (a squareness number per ring), and pictures chosen for where a walker in this app actually stands. The frame is finished like a photograph: depth of field and grain in the glass, a live eye, saccadic head turns, a blink.

### Why it beats the alternatives

All three judges chose this base. The reason that decides it for me is that the other two plans reduce to it.

- **Plate ring mixed by view.** It needs the same baked atlas for the phone tiers and names that atlas as its own fallback, so it is this plan plus a second, view-dependent drawing path. Where plates agree, a bake gives the same pixels for one texture read. Where they do not, fine detail changes picture as the walker moves or the bird shuffles, and the plan itself calls that swim inherent. Its one real advantage, the photograph's own outline, holds only near a plate's direction: between plates the hull's contour falls inside both neighbouring plates, where coverage is full, so the edge there is the polygon's (the fidelity judge's reasoning, not run). It also asks for 163 plates made strictly in sequence. I checked `src/scene/plates.js`: the weights at lines 264 to 277 depend on the normal alone and the read at line 259 is level 0 only, as the research says.
- **Generated or bought meshes.** After the plan discards the generator's texture, legs, tail, crest, wings and edge, a torso, head and bill remain, which the loft already supplies, already rigged. No one has shown a generator making a convincing bird, every species would pass through the owner's computer, and a bought mesh cannot ship in a forkable app.
- **Skins** are the only plan whose first evidence needs no generator and no collaborator, whose texels cannot swim, and which gets flight, phones and the existing rig without a second bird representation. It needs the fewest pictures (about 100 generated for 24 species against 163 plates) and the least download (an estimated 4 to 8 MB against 12 to 13 MB).

What each rejected plan still contributes:

| From | Kept |
| --- | --- |
| Plates | The photograph's own soft outline near its direction (the rim at plates.js line 269); measurable acceptance numbers; the no-art bake test; a view elevation per species; light as a run-time ratio; the side-with-wings-raised flight picture; the blind tile test |
| Mesh first | Fringe quads in place of shells; a generated mesh as a caliper for widths, never shipped; a hashed cross-fade between near and far birds; head weights from a marked neck line; the bought film-grade model as a control |
| Judges | A zero-build first test in the existing viewer; baking through the real vertex shader; the shut wing painted on the body; no mirror down the breast and back; judging on the app's own perch |

### Where the judges disagreed, and what I chose

1. **What comes first.** The fidelity judge wants the lens, edge, eye and motion work done in the app before any picture is judged. The other two want a real photograph put through the existing plate viewer first. I choose the viewer test first: it costs a day or two, needs nobody, and a stand-in for fog, grain and background blur in the viewer answers the same question. The in-app lens work then runs while the collaborator's pictures are being made.
2. **How generated views are made.** The fidelity judge wants each view made in sequence against a keep, refine and generate mask. The feasibility judge wants all structure renders sent in one round. I choose one round first, because a bake takes one picture per texel and tolerates disagreement away from the cuts, and because the collaborator works in rounds. The masked, sequential form is the retry for a view that fails.
3. **The outline.** The refute judge calls the loss of the photographic outline the plan's worst flaw; the feasibility judge would build the hero-edge fin only if a test shows the outline gives the bird away. I choose: fringe cards are not optional and are built for every tier; the fin is decided by measurement, by comparing the plate bird (whose outline is the photograph's) with the skin bird at 400 px in the proof. Body shells drop to an experiment; no source uses them for feathers.
4. **Which view is the main one.** The plans treat the profile as the main view. The refute judge points out that `seat()` in `src/scene/ausbirds.js` (lines 121 to 128) turns a limb bird across its limb toward the path, and post and roost birds toward the path within 0.6 radians. I confirmed that. My reading is that the view then sweeps from near profile at a distance to front-on at the closest approach (a perch 6 m off the trail seen from 15 m back along it is about 68 degrees off the bird's facing; my arithmetic, not measured). I choose not to change the seating yet, to measure the real distribution offline before any view is commissioned (step 0 of the proof), and to use two real photographs for the kookaburra, a profile and a front, because both exist.
5. **Mirroring.** The skins plan mirrors the whole skin. The refute judge says a mirrored breast shows a symmetry line from the front. I choose to mirror only the flanks and wings and to store breast, face and back at full width.
6. **How the bake is built.** The skins plan bakes in numpy. The feasibility judge says that would copy `vsJay`'s posing and drift. I choose the bake in a page of `scripts/birdview` that draws the mesh in chart space through the real `vsJay`.
7. **Light.** Two plans divide the picture's own light out at bake time; the fidelity judge prefers a run-time ratio. I choose the ratio (scene light on this normal over an assumed soft top light, clamped to about 0.6 to 1.8): in the default mist it is 1 and the photograph is untouched, and a bad de-light on a white or black bird cannot happen. No baked occlusion is multiplied over photographed texels, since the photograph already holds it.
8. **The folded wing.** Painted on the body skin with a little relief in the loft, as the default. Cards stay only where feathers pass the body's outline (primary tips, tail, crest) and for the open wing.

One choice is mine and comes from no plan: where a clean real photograph exists for a second direction, use it even if it shows a different individual, with the cut on a plumage boundary and low-frequency colour levelled. A real feather beats a generated one, and at 200 px two kookaburras differ less than a real bird and a generated one do. The proof tests whether the join shows; if it does, the rule reverts to one real photograph plus generated fill.

### The strongest counter-argument

A skin on a code-built loft is never exactly the photograph from any direction. Its outline is a mesh edge with added softness, its shape is fitted from one or two pictures, and the skins plan's own author says it will not survive a long look at 400 to 700 px, which is the desktop case the owner cares about most. The plate ring is exactly the photograph, outline included, at eight directions. If the owner judges mainly by stills taken at favourable angles on a desktop, the ring has the higher ceiling.

I still choose skins because a bird in this app is looked at while it moves and while the walker moves, because the ring's other seven directions are generated pictures and not photographs, and because the ring's advantage can be had inside the skins plan near the hero's direction (the fin) without making any interior texel depend on the eye.

### What evidence would change the answer

- **Toward the plate ring on High and Ultra:** the proof shows the skin bird picked out at 200 px because of its outline even with fringe cards and the fin, while the plate bird passes; and the generator turns out to hold a structure render so closely that agreed regions differ by under about 1.5 px at 1024 px. View mixing would then be harmless and its outline worth having.
- **Toward generated bodies:** the two-hour image-to-3D gate returns a kookaburra whose head, bill and wing relief are plainly better than the fitted loft at 400 px in three-quarter view. The run-time shape would then come from the generator, with the same skin bake.
- **Toward stopping picture work:** a real photograph in the existing viewer, side-on, through fog, grain and blur, is still picked out at 200 px. The limit is then the edge, light and lens, and no picture fixes it.
- **Toward real photographs only:** the generator cannot hold a render's outline in three takes, with or without a mask or a structure-controlled model. Views then come from real photographs, mirrors and renders of a bought film-grade model.

### What to tell the owner about the target

No plan here has evidence of reaching "nearly indistinguishable from a photograph" at 400 px and above from three-quarter, from below, or in flight. The honest expectation: near a real photograph's direction the bird should pass up to roughly 250 px, which covers every phone view; at 400 px in three-quarter view it will be a very good render; flight will convince only in motion; toes and the grip on the perch will be the weakest part at 10x.

## 2. The first proof: Laughing Kookaburra

One species, in `scripts/birdview` only, nothing in the app. About six to eight working days and under US$10 in fees. Four steps; the first three are early stops, the last is the pass or fail.

**The sorting test used throughout.** Twelve shuffled tiles at 200 px, six renders and six real kookaburra photographs (other individuals, never the hero), all cut out, placed on the app's own limb with feet in frame, and passed through the same fog, grain and background blur. The sorter is told that six are renders and marks them. Two shuffles per sorter; the owner and at least one other person. A sorter who guesses finds five or six of the six only 4 percent of the time (37 of 924 ways), so:

- **Pass:** no sorter finds more than four of the six in either shuffle.
- **Fail:** any sorter finds five or six in both shuffles.
- Anything between: repeat once with fresh tiles.

The numbers are small and the test is coarse. It separates "obviously a render" from "not obviously", which is the question at this stage.

**Step 0. Two measurements, no people (lead, days 1 to 2).**

- 0a. *Where the walker sees birds from.* A script reads the seats and the trail (world.js, ausbirds.js `seat`) and, for every seat and every trail point 5 to 25 m away, records the eye's direction in the bird's own frame. Output: a histogram of azimuth and elevation per seat type (limb, post, roost). This fixes the view elevations in the brief and says whether front or profile is the commoner view. Roosts are forks in gums over 22 m tall within 22 m of the trail (world.js lines 1355 to 1364), so expect cockatoos to need views from far below.
- 0b. *A real photograph through the existing viewer.* From the reference library, take the best front frame of the 8 July 2025 observation (20 CC BY photos, one bird, soft winter light) and one clean profile in a like posture, CC0 if possible. Cut both out; a person checks each feather edge at 400 percent. Feed the profile to `scripts/birdview/plate.html` as the side plate (`shoot.cjs --sheet`, with `nofront=1`, plate.html line 23). Add to the viewer only: a mip chain and sampling with real derivatives, a stand-in for fog, grain and blurred backdrop, and the limb.
- **Test T0:** the sorting test, the renders being the plate bird side-on and up to 15 degrees off. This is the ceiling: here the bird's outline is the photograph's.
- **If T0 fails:** the limit is the edge, light and lens. Commission nothing. Do the in-app lens and edge work (section 3, step 1) and repeat.

**Step 1. The skin on the built bird (lead, days 2 to 6).**

- 1a. *The bake, tested with no art.* Bake stand-in renders of the built bird (`shoot.cjs --plate`) into a skin and compare the skinned bird with the direct render every 15 degrees. Pass: no uncovered texel, mean colour difference inside the bird under 3 percent of full scale, no visible cut at 400 px. A failure here is the charts or the bake, not the pictures.
- 1b. *Fit and bake the real pictures.* Fit the loft, with a squareness number per ring, to the profile and the front photograph until outlines agree to about 1.5 percent of the bird's length. Paint the shut wing on the body. Bake the profile to the flanks (mirrored) and the front photograph to breast and face (not mirrored). Draw through the real `W_BIRD` with the head turned up to 40 degrees.
- **Test T1:** the sorting test with skin tiles: profile, front, 20 degrees off each, front with the head turned. Also lay the T0 and T1 tiles side by side at 400 px. If sorters point at the skin bird's edge where they did not at the plate bird's, build the hero-edge fin and the fringe cards before step 3.
- **If T1 fails where T0 passed:** the fit or the edge is at fault, not the source. Fix before going on.

**Step 2. Does a generator hold a given outline? (collaborator, half a day, once the fit exists).**

- The lead renders the fitted, marked bird square-on from the front three-quarter and the rear three-quarter, at the elevation step 0a found. The collaborator makes three takes of each as edits of those renders, to the new brief (section 4).
- **Measured pass, per view, at least one take:** after a similarity fit, the outline lies within 2 percent of the bird's length of the render's at the 95th percentile; crown patch, eye stripe, blue shoulder spots and tail bars lie within 3 percent of where the render has them; the plumage list passes; the owner does not single it out at 400 px among five real cut-outs.
- **If the outline fails:** one retry with a mask that protects everything but the bird's interior (the edit endpoint takes a mask, applied to the first image; read today), and, if the owner's computer has a suitable GPU, one try on an open model with a hard depth or edge control (the refute judge read that such models exist; I did not check them).
- **If realism fails:** generated views are refuted for this project. Fall back to real photographs, mirrors and the bought-model control.

**Step 3. Do the cuts show? (lead, 1 to 2 days).**

- Bake all four pictures into one skin, cuts along the wing's edge, the eye stripe and the tail's root. Sweep every 15 degrees at the measured elevation and 20 degrees either side of it, at 100, 200 and 400 px.
- **Test T3, the proof's pass or fail:** the sorting test with six renders: side, front, 45 degrees, 135 degrees, one view that looks straight at a cut, and front with the head turned. **Pass** if no sorter finds more than four of six in either shuffle and nobody points at a seam or a change of feather character at 200 px. Record what is seen at 400 px, but do not gate on it.

| Outcome | What follows |
| --- | --- |
| T0 fails | Lens and edge first; no pictures commissioned |
| T0 passes, T1 fails | Fix fit and edge (fin, fringe, squareness); repeat T1 |
| T1 passes, step 2 fails | Ship real-photograph skins (hero, mirror, second real view); try the structure-controlled model and the bought-model control |
| T3 passes | Go to section 3 |
| T3 fails on seams only | Better cut routing or one more view; repeat T3 before any other species |

Not tested by this proof: flight, phones, cost on a real GPU, clear weather.

## 3. The ordered steps after the proof

Who: **Lead** (in code, on the build machine), **Collaborator** (image generator, to the brief), **Owner** (purchases, their own computer, judging on real devices).

1. **Lead. Lens, eye and motion on the existing birds, in the app.** Start during the proof while the collaborator works. Zoom-gated depth of field and signal-dependent grain in `W_POST`; alpha-to-coverage on the bird pipeline where 4x multisampling runs; an eye that always has a catchlight; saccade-and-hold head turns, a blink, breathing; a larger render size while the glass is up when the tuner has time to spare. Five to seven days. It improves every bird whatever the proof says.
2. **Owner. A session on a real desktop GPU and a real phone** (Low first, as the project's rules ask): alpha-to-coverage on two GPU makes, the depth-of-field passes against the 33 ms slot, the kookaburra in the glass at 4x and 10x.
3. **Lead. The skin path in the app for the kookaburra:** texture array, loading in small pieces when a species is first placed, sizes by tier, the fringe pass, a hashed cross-fade between the near photo bird and the far procedural bird with the far bird's palette sampled from the skin. Six to nine days.
4. **Collaborator, then Lead. The rest of the kookaburra:** front from below, back from a little above, flight from above, flight from below, side with wings raised. The lead puts the flight pictures on the wing and tail cards, adds the crouch and leap, the settle after landing, and sub-frame wing ghosts.
5. **Owner, two hours, recommended once.** Run the hero photograph through one multi-view image-to-3D service on a paid plan and send the mesh to the lead, who reads only widths and cross-section squareness from it. Never ship it. This is also the cheap negative test of generated geometry.
6. **Owner, optional control (US$140 to 750 by the research's unverified prices).** Buy one Blender-native film-grade model, render the same views with a supplied script, ship only pictures. First get the seller's written answer that renders may ship in a web app others can fork, and whether renders may be given to an image generator.
7. **Lead and Collaborator. Cockatoo and lyrebird,** the hard cases: a white bird, a raised crest on cards, views from 35 to 80 degrees below; filmy plumes on the existing strip path, views from above.
8. **Lead. Finish the species table.** `birdbook.js` is generated but nothing in the shaders or `scene.js` reads it yet (the name `BOOK` occurs only inside that file). The other 21 species cannot start until it draws.
9. **Lead. Reference library for all 24** from iNaturalist's open-data bucket (reachable from the build machine; the archive's photo, observation and observer tables were read there): CC0 and CC BY photographs of 1600 px or more, contact sheets, a provenance record per photograph.
10. **Owner. Decisions only the owner can make:** the licence stance (I recommend CC0 first, then CC BY with credit, nothing non-commercial or no-derivatives, CC BY-SA only if share-alike skins are acceptable); a plain-text credits list in the app that travels with forks; one plumage or two for the four species whose sexes differ; hero picks from the contact sheets, about 15 minutes a species.
11. **Lead and Collaborator. One small species as a test of the short set** (a real side photograph, its mirror, two generated views, one flight sheet) before the other fifteen are commissioned.
12. **Roll-out,** large species first. Per species: Owner picks the hero; Lead fits and sends structure renders; Collaborator makes the views; Lead registers, bakes and shoots the sweep sheet; a person checks every mark against `docs/birds-research.md`; Owner accepts on the sheet.
13. **Lead. Close out:** credits as plain text in the spotting book, provenance beside `art/README.md`, the project summary updated by the project's own route (AGENTS.md: `codetik set`, not by hand), `src/version.ts` bumped last.

Time, all estimates: proof about one and a half weeks; a kookaburra in the forest on High about three weeks from the start; the three built species five to six weeks; all 24 nine to twelve weeks, the species table being the long pole. Generation fees for about 100 pictures at two to three takes: roughly US$50 to 120 at the research's per-image prices.

## 4. The brief that replaces docs/bird-plates-brief.md

The plates brief is withdrawn. Its central demands (eight square-on pictures that agree with each other in scale to 3 percent, exact top and exact back views, transparent backgrounds, feet curled round a limb that is not there) are the things a generator does worst, and the app no longer needs them. The replacement is `docs/bird-skins-brief.md`: each picture is a repaint of a structure render of the fitted bird, on flat grey, measured against that render's outline. It cannot be sent until the fit exists (section 2, step 1).

## 5. Engine work in this repository, by file

Ordered by when it is needed. "Viewer" means not shipped.

**Proof (viewer and tools only)**

- `scripts/birdview/plate.html`, `scripts/birdview/shoot.cjs`: a mip chain for the sheet and sampling with real derivatives; a stand-in for fog, grain and a blurred backdrop; the app's limb under the bird; a sweep option (azimuth every 15 degrees at chosen elevations); a tile sheet for the sorting test.
- `scripts/birdview/` new pages: `fit.html` (the hero cut-out laid over a square-on render, about a dozen landmarks, sliders for the Form's numbers and ring squareness) and `bake.html` (the mesh drawn in chart space through the real `vsJay`, the registered picture sampled there, a depth pre-pass from the picture's camera for visibility, one picture per texel, push-pull fill, colour bled past outlines).
- `scripts/birds/` new: the reference library and contact sheets from the iNaturalist bucket; the view-direction histogram from seats and trail (proof step 0a); registration of a returned take to its render (outline distance, landmark distance, a warp of up to a few percent). numpy and Pillow are on the build machine; OpenCV, SciPy and a matting tool are not installed but have wheels on the package index (the judges' check).
- `src/scene/birds.js` `meshCorvid` (line 125), behind an option so today's birds are untouched: a squareness number per ring (the ring is two half ellipses now, lines 206 to 215, and cannot fit a square head); the shut wing as relief on the body; skin charts with breast, face and back at full width and flanks and wings mirrored.

**Stage 1: lens, edge, eye, motion (in the app, on today's birds)**

- `src/scene/shaders.js` `W_POST`: depth of field while `zoomNow` is over about 1.5 (two half-size passes at High and Medium, a masked quarter-size blur or nothing at Low; never slower at 1x) focused on the bird the spotting ring holds; noise of variance a times signal plus b added before the tone curve; the present dither stays after gamma.
- `src/scene/shaders.js` `W_BIRD`: `fin` (line 349) returns alpha 1 today; the bird pipeline needs a variant that returns sharpened coverage. `hashT` (line 641) is the cut on tiers without multisampling. The eye (part 5) gets an iris under a glossy cornea reflecting bright sky above and dark forest below, a highlight never under about 1.5 px, and a membrane sweep for the blink. Replace the head's ramp along z (line 2154) with a tilted neck plane in `Form`, so the breast under a neckless bird's head does not turn with it.
- `src/scene/scene.js`: `scenePipe` (line 683) takes a flag for `alphaToCoverageEnabled` when AA is 4, used by `pJayAsk` (line 802). `W_POST` reads only the rgb of the scene target (checked by the feasibility judge); check the water and shaft passes before relying on that. The depth-of-field targets and pipelines, compiled with the others before the first frame. A larger render size while zoomed.
- `src/scene/ausbirds.js`: `lookAbout` (line 329) becomes saccade-and-hold with speed by body size; blinks tied to the larger turns; body yaw and roll taken out of the head as pitch already is; breathing at 13.4 times mass to the power of minus 0.26 breaths a minute. `fly` (line 231), `stepFlight` (line 572) and `sit` (line 208) gain the crouch, a leap that starts at speed, and a settle. The instance record's 16 floats are full: widen to 20 (`write`, line 667; `ibBird16`, scene.js line 791).
- `src/scene/quality.js` (line 231, `AA = HIGH ? 4 : 1`): depth of field and render-size-while-zoomed by tier.

**Stage 2: skins in the app**

- `src/scene/shaders.js` `W_BIRD`: the fragment stage already receives the as-built position, the place on a feather and the part (`o.op = i.p`, `o.fe`, `o.part`, `o.open`, line 2163), and the mesh is built with wings spread. Compute the body and open-wing charts from those; add only a feather index. In `fsJay` (line 2295) replace `kookaC`, `cockyC` and `lyreC` (lines 2185, 2234, 2262) with a skin read when a layer is bound, derivatives taken outside every branch; mix shut and open looks by `open`; light as the ratio described above, then the existing fog and sky rim. Keep the procedural coats for the far bird and for a skin still loading, crossed over by a hashed fade.
- `src/scene/scene.js`: a skin texture array made as `tCut` is, filled a layer at a time with the `pictureTex` and `cutInto` pattern (lines 2217 and 2239: two opaque files into one layer), mips with alpha rescaled per level, in small awaited pieces, least-recently-used. It needs a bind group of its own: `bgl0` (from line 508) already holds about twelve sampled textures of the default sixteen. A blended, depth-tested, no-depth-write fringe pass after the opaque scene, as `pLeafFBAsk` (line 808) already is, birds sorted far to near.
- `src/scene/birds.js`: 120 to 300 fringe quads on nape, throat, breast, flanks, belly and vent, lying along the feather flow, coloured from the skin at their root, cut by one shared feather-tip outline, lifted by the ruffle value. On High, a thin fin in the bird's middle plane carrying the hero photograph's own edge, shown only within about 15 to 20 degrees of the hero's direction, if the proof says the outline needs it.
- `src/scene/ausbirds.js`: `KINDS` (line 27) gains the skin's layer and the fitted numbers; the near and far choice at line 680 gains the cross-fade. `seat` (lines 121 to 128) stays as it is unless the histogram says most views fall where no real photograph exists; then vary the facing per seat.
- `src/scene/photo.js`, `src/scene/quality.js`: the skin manifest and sizes by tier (1024 px for the species in the glass on High and Ultra, 512 px otherwise and on phones, a small always-resident sheet for far birds).
- `src/scene/plates.js`: `PLATE_WGSL`'s run-time blend is not brought into the app. Keep `inflate` and the rim for the viewer and for the fin.
- `src/scene/world.js` perch limbs: the refute judge reads the current perch in `screenshots/ash-birds.webp` as a flat dark stick. At 10x it is as large in frame as the bird: give it the bark picture, a darkened contact patch under the bird, and toes with thickness.
- `public/assets/birds/`: per species one colour WebP and one cut WebP (outline as a distance field, a down mask, a thin-tip mask), both opaque, as the project's rule on alpha requires. About 0.15 to 0.35 MB a species by estimate. A 1024 px skin exceeds AGENTS.md's 480 px character guideline on purpose (the bird stands up to 540 px tall at 1080p through the 10x glass): say so in the commit.
- `src/spotting.ts`, `index.html`: credits as plain text in the bird book, since no link works in a tik.
- AGENTS.md's comment rule applies with force here: the chart layout is one set of numbers shared by `birds.js`, the bake page and the shader, and each copy needs a line saying what it mirrors.

Not to build: a matrix palette, vertex animation textures, a GLB reader, normal maps, anisotropy, iridescence, temporal anti-aliasing, strands, octahedral impostors, a splat pass.

## 6. What remains unknown, and how to find out

1. **Whether an image generator holds a render's outline and markings.** Untested by anyone; the research found consistency reports only for stylised human characters. Proof step 2 measures it in half a day. Ask the collaborator which model they run and whether it takes several input images and a mask in one edit.
2. **Whether a real photograph on this bird passes through this renderer at 200 and 400 px.** Proof steps 0 and 1. Nobody has looked.
3. **The feather edge on real hardware.** Alpha-to-coverage patterns differ by GPU maker; a dark bird against bright fog may still alias after the linear HDR resolve; phones have no multisampling. Only the owner's session on a real desktop and a real phone answers it.
4. **Where a walker actually sees perched birds from.** Proof step 0a, computed offline, no GPU needed.
5. **Cost.** Depth of field, the fringe pass, skin loads and 1024 px layers were never timed. Owner's session, against the 33 ms slot at Low and Medium.
6. **The loft's third dimension.** Front widths and squareness rest on one front photograph for the kookaburra and on nothing for most species. The two-hour image-to-3D caliper, or a museum mount photographed from the front, supplies them.
7. **Whether two real individuals can share one skin without the join showing.** Proof step 3.
8. **Cut-out quality from wild photographs.** No matting method has been tried here. Try one on the two kookaburra photographs in step 0b; a person checks every edge.
9. **Whether three or four pictures are enough for a small bird.** Step 11, on one small species.
10. **Clear weather with low sun.** The ratio relight is right in mist and approximate in sun. Look at it once the kookaburra is in the forest; baking the light out is the fallback.
11. **Licences.** Whether a marketplace allows shipped renders in a forkable app; what a CC BY photograph used as a generator reference requires; the output terms of the collaborator's generator; the copyright standing of generated pictures. The owner asks sellers in writing; the Creative Commons points in the research are from memory and are not legal advice.
12. **The web evidence itself.** Most sources were read as search summaries because their hosts do not open from the build machine. Before money is spent on a model or a plan, the owner should open the seller's and vendor's pages by hand.
13. **Flight.** No plan makes a held frame of a flying bird photographic. This is a limit of the target, to be agreed with the owner, not a defect to be scheduled.

## 7. Budgets, as estimates

| | Figure |
| --- | --- |
| Generated pictures, 24 species | about 100, at two to three takes |
| Generation fees | US$50 to 120 |
| Download added | 4 to 8 MB on today's 3.7 MB `public/` |
| GPU memory per resident skin | 5.6 MB at 1024 px with mips; 1.4 MB at 512 px |
| Triangles near, desktop | 3,000 to 4,500 with fringe; phone as today |
| Lead's time | 35 to 45 working days in all |
| Collaborator's time | 6 to 8 days |
| Owner's time | about 2 days of picks, purchases and judging |

## 8. Sources

Read directly today:

- OpenAI Python SDK, image edit method (up to 16 input images; a mask applied to the first image; transparent backgrounds on the 2.5 models, in preview on gpt-image-2; read through a summarising fetch that covered the first 100,000 characters of the file): https://raw.githubusercontent.com/openai/openai-python/main/src/openai/resources/images.py
- The repository: `src/scene/plates.js`, `src/scene/ausbirds.js`, `src/scene/birds.js`, `src/scene/shaders.js`, `src/scene/scene.js`, `src/scene/quality.js`, `src/scene/world.js`, `scripts/birdview/plate.html`, `scripts/birdview/shoot.cjs`, `docs/bird-plates-brief.md`, `tik.yaml`, `AGENTS.md`.

Relied on through the research passes (read by them directly where marked, otherwise as search summaries):

- One view per face, then colour levelling (Waechter, Moehrle and Goesele 2014): https://link.springer.com/content/pdf/10.1007/978-3-319-10602-1_54.pdf ; code README, read directly: https://raw.githubusercontent.com/nmoehrle/mvs-texturing/master/README.md
- Painting a mesh view by view with keep, refine and generate regions (TEXTure): https://arxiv.org/abs/2302.01721 ; README, read directly by the refute judge: https://raw.githubusercontent.com/TEXTurePaper/TEXTurePaper/main/README.md
- View-dependent texture mapping and the unstructured lumigraph: https://pauldebevec.com/Research/VDTM , https://www.eecs.harvard.edu/~sjg/papers/ulr.pdf
- Alpha-to-coverage and sharpened alpha: https://bgolus.medium.com/anti-aliased-alpha-test-the-esoteric-alpha-to-coverage-8b177335ae4f
- Alpha mips that keep their coverage: https://www.ludicon.com/castano/blog/articles/computing-alpha-mipmaps/
- Hashed alpha testing: https://research.nvidia.com/labs/rtr/publication/wyman2017hashed
- Opaque core plus sorted blended fringe for hair cards: https://history.siggraph.org/wp-content/uploads/2022/12/2004-Talks-Scheuermann_Practical-Real-Time-Hair-Rendering-and-Shading.pdf
- Shells and fins for fur: https://hhoppe.com/proj/fur/
- Feather cards in shipped work, and feathers as hair strands: https://www.gendesign.co.jp/qa_01/interview05en.html , https://beforesandafters.com/2020/11/18/eagle-vs-meerkat-behind-weta-digitals-stunning-unreal-engine-short/
- Real-time feather appearance models: https://dl.acm.org/doi/10.1145/3811328 , https://diglib.eg.org/handle/10.1111/cgf15235
- Catchlights in bird photography: https://featheredphotography.com/blog/2017/03/06/the-significance-of-catch-lights-in-bird-photography/
- Head saccades and stabilisation: https://doi.org/10.3389/fnins.2017.00551 , https://doi.org/10.1371/journal.pone.0129287 , https://doi.org/10.1016/j.cub.2009.02.002
- Blinks with gaze shifts: https://doi.org/10.1038/srep32471
- Breathing rate by body mass: https://doi.org/10.1111/j.1469-7998.2009.00606.x
- Take-off as a leg event: https://doi.org/10.1242/jeb.074484
- Camera noise, blur and edges in making rendered objects sit in camera images: https://doi.org/10.1109/ismar.2006.297815 , https://doi.org/10.1109/tvcg.2009.210
- Signal-dependent sensor noise: https://doi.org/10.1109/tip.2008.2001399
- Blur as a cue to scale: https://doi.org/10.1145/1731047.1731057
- Mixed realism and eeriness in animals: https://doi.org/10.1016/j.cognition.2015.09.019
- iNaturalist open data (read directly; counts measured by the sourcing pass on 4 December 2026): https://github.com/inaturalist/inaturalist-open-data , https://raw.githubusercontent.com/inaturalist/inaturalist-open-data/main/README.md
- The kookaburra observation of 8 July 2025 (contact sheet examined by the sourcing pass): https://www.inaturalist.org/observations/b2a52f0a-0be6-4295-b821-985d1c05ad02
- Marketplace licences and film-grade models: https://help.cgtrader.com/hc/en-us/articles/360015124437-Royalty-Free-License , https://www.turbosquid.com/help/en/articles/9937422-royalty-free-license , https://www.fab.com/eula?lang=en , https://superhivemarket.com/products/cinematic-cockatoo-3d-model , https://www.promax3d.com/products/rigged-kookaburra-3d-model
- Generators' own account of thin structures and texture alignment: https://all3dp.com/4/meshy-7-wants-to-put-an-end-to-five-legged-unicorns/ , https://www.meshy.ai/blog/texture-alignment-benchmark
- Multi-view image-to-3D inputs: https://www.scenario.com/models/hunyuan-3d-31-pro-multiview
- Hunyuan3D open licence territory (read directly by a plan's author): https://raw.githubusercontent.com/Tencent-Hunyuan/Hunyuan3D-2.1/main/LICENSE
- Structure-conditioned open image models (read directly by the refute judge; not checked by me): https://raw.githubusercontent.com/black-forest-labs/flux/main/docs/structural-conditioning.md
- Transparent-background support in gpt-image-2: https://community.openai.com/t/is-transparent-background-support-broken-in-gpt-image-2/1402707

Earlier research files, in full:
- research-feathers.json (the research pass's notes, kept on the build machine, not in the repository)
- research-image-based.json (the research pass's notes, kept on the build machine, not in the repository)
- research-generative-3d.json (the research pass's notes, kept on the build machine, not in the repository)
- research-sourcing.json (the research pass's notes, kept on the build machine, not in the repository)
- research-motion-and-lens.json (the research pass's notes, kept on the build machine, not in the repository)

## 9. Since this was written (v27)

**Hero photographs are shortlisted** for the three built birds, from the iNaturalist open-data archive (CC0 or CC BY, research grade, 1600 px or more on the long side). Two scouts and a judge per species; the judge marked the scouts down. None is a clean, sharp, exactly square-on view: the best profiles are about 7.5 out of 10, the fronts 5 to 7.

- **Laughing Kookaburra**: best profile 323190593 (7.5), best front 740327296 (6). Credits for the eight kept:
  - Thomas Jaeger, CC BY 4.0, https://www.inaturalist.org/photos/323190593
  - Sofia Zvolanek, CC BY 4.0, https://www.inaturalist.org/photos/740327296
  - Thomas Jaeger, CC BY 4.0, https://www.inaturalist.org/photos/323190569
  - Thomas Jaeger, CC BY 4.0, https://www.inaturalist.org/photos/323190533
  - John Cull, no rights reserved (CC0), https://www.inaturalist.org/photos/749891686
  - Tim, CC BY 4.0, https://www.inaturalist.org/photos/98681027
  - Mike Bowie, CC BY 4.0, https://www.inaturalist.org/photos/722335918
  - ian_mcallan, CC BY 4.0, https://www.inaturalist.org/photos/757467070
- **Sulphur-crested Cockatoo**: best profile 725602892 (7.5), best front 442500477 (7). Credits for the eight kept:
  - Sid Miller, CC BY 4.0, https://www.inaturalist.org/photos/725602892
  - John Cull, no rights reserved (CC0), https://www.inaturalist.org/photos/442500477
  - John Cull, no rights reserved (CC0), https://www.inaturalist.org/photos/442500483
  - Tom Field, CC BY 4.0, https://www.inaturalist.org/photos/756965136
  - Tom Field, CC BY 4.0, https://www.inaturalist.org/photos/756965131
  - Hayden Jones, CC BY 4.0, https://www.inaturalist.org/photos/709541104
  - Simon A, CC BY 4.0, https://www.inaturalist.org/photos/737493344
  - Mike Bowie, CC BY 4.0, https://www.inaturalist.org/photos/718921848
- **Superb Lyrebird**: best profile 378039135 (7.5), best front 612658600 (5). Credits for the eight kept:
  - Tim (twan3253), CC BY 4.0, https://www.inaturalist.org/photos/378039135
  - Liam Sultana, CC BY 4.0, https://www.inaturalist.org/photos/612658600
  - Adam Jackson, no rights reserved (CC0), https://www.inaturalist.org/photos/339540796
  - Austen Armstrong, CC BY 4.0, https://www.inaturalist.org/photos/682542435
  - Paul Whitington, CC BY 4.0, https://www.inaturalist.org/photos/621020180
  - Richard Dimon, CC BY 4.0, https://www.inaturalist.org/photos/506691031
  - Zara (zara_n), CC BY 4.0, https://www.inaturalist.org/photos/589559842
  - Natasha Taylor, CC BY 4.0, https://www.inaturalist.org/photos/118385267

**Cutting a bird out.** No segmentation model can be fetched to the build machine, and GrabCut alone fails on these photographs (a cream bird on a beige blur, a grey bill on a grey rail). What works: the outline traced by hand in the photograph's own pixels, then closed-form matting in a band of 4 to 12 px either side of it for the feather edge, then the foreground's own colour estimated in that band. One kookaburra profile and four more kookaburra views are cut this way; a skeptic has checked none of the four.

**The sorting test, changed.** Section 2 has six renders of the hero against six photographs of other birds. A sorter would find the six that are one bird without judging the drawing at all. Instead: twelve different photographs, six drawn at random through the 3D path (the photograph on its own inflated outline, turned up to 15 degrees) and six shown as taken, all on the same kind of limb before the same blurred forest, through the same mist, blur and grain. A second sheet swaps the roles, so each photograph is seen once each way, and a third shows each pair side by side. The pass rule is unchanged.

**The tools.** `scripts/birdview/cut` cuts a photograph out from a spec (`fetch.sh` brings the photographs, which are not in the repository; `grid.py` draws a crop with a grid to trace on; `cut.py` does the cut). `scripts/birdview/t0` makes the test: `t0.html` puts a cut-out on its own inflated outline with mips and four samples of coverage, `tiles.py` plans the sheets and sets every bird, drawn or as taken, on the same limb, backdrop, mist, blur and grain. Eight kookaburras are in the first test (nine are cut; the agents' usage limit stopped the other four), published to the owner as a page that hides the answers until the third round is locked. With eight, the four-against-four sort is weak (a guess finds three of four a quarter of the time); the pairs round is the informative one (seven of eight right by a guess: once in 29).

**First look, one bird.** The kookaburra profile through that path, at 400 px, was not told from the flat photograph at a glance by the one who made it. That is one bird and one pair of eyes: it shows the harness works, nothing more.
