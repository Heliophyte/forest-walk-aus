# Art brief: photographic textures for the Mountain Ash forest

What to generate (or photograph), with prompts ready to paste, and how each
picture is used. Written 3 December 2026 for v15 onward.

## Where realism comes from here

The fog ends the view at 72 m and the crowns are 30 m and more overhead, so
almost every pixel on the screen is one of four things: **trunk bark at eye
level, the ground, tree ferns, and the shrubs between them**. Photographic
detail goes there first. The crowns stay as they are for now: far, small and
half in mist.

So the first five pictures below matter most. The rest can follow.

## How to make them

Any image generator will do. Three rules cover every picture:

- **Flat light.** Overcast, no sun, no shadows, no shine. The engine adds its
  own light; a shadow in the picture is a shadow that never moves.
- **Straight on.** Like a scan, not a photograph of a scene: no perspective,
  no blur, nothing cropped by the frame unless the prompt says it fills it.
- **Don't fix anything yourself.** Seams, backgrounds, sizes and file formats
  are handled after: every picture is cut, made to tile, given its outline
  and shrunk to what a tik may ship (about 400 KB an image).

Generate each at the largest size on offer. Three or four tries of each, and
send the lot: the choosing is easier side by side. Reject a picture with
painted-in sunlight, a tilted or curved surface, soft focus, a background
that is not one flat colour, or any lettering.

For the cut-outs, a transparent background is best where the generator offers
one. Otherwise the flat magenta the prompts ask for is removed afterwards.
(Midjourney: add `--tile` to the four tiling prompts.)

Commit the pictures under `art/src/` in this repository (that folder is not
published), named as below. Do not send them through a chat: an attachment is
re-compressed on the way and loses its transparency.

## The pictures

### 1. `bark-ash-smooth` (tiling, square) — the upper trunk

> Seamless tileable texture. A straight-on, flat photographic scan of the
> smooth upper-trunk bark of a Mountain Ash tree (Eucalyptus regnans) in a wet
> forest in Victoria, Australia. Smooth matte bark, cream to pale grey, with
> long soft vertical streaks of grey-green, pale tan and faint salmon where
> strips have lately peeled away, a few fine vertical hairline cracks and
> small flecks of lichen. The grain runs straight from top to bottom. The bark
> fills the whole frame edge to edge. Flat even overcast daylight, no shadows,
> no highlights, no curvature, no perspective, everything in sharp focus.
> Photorealistic, high detail, square.

### 2. `bark-ash-stocking` (tiling, square) — the rough foot of the trunk

> Seamless tileable texture. A straight-on, flat photographic scan of the
> rough fibrous bark on the lower trunk of an old Mountain Ash tree
> (Eucalyptus regnans). Thick, stringy bark in long vertical ridges and deep
> furrows, grey-brown to red-brown, weathered and damp, some fibrous strips
> beginning to lift, a little green moss in the furrows. The grain runs
> straight from top to bottom. The bark fills the whole frame edge to edge.
> Flat even overcast daylight, no shadows, no highlights, no curvature, no
> perspective, everything in sharp focus. Photorealistic, high detail, square.

### 3. `bark-treefern` (tiling, square) — a tree fern's trunk

> Seamless tileable texture. A straight-on, flat photographic scan of the
> trunk of a Soft Tree Fern (Dicksonia antarctica). A dense mat of dark brown,
> wiry, hairy aerial roots running mostly downward, with the oval stubs of old
> frond bases showing through as darker knobs in a loose spiral, a few small
> patches of moss. The surface fills the whole frame edge to edge. Flat even
> overcast daylight, no shadows, no highlights, no curvature, no perspective,
> everything in sharp focus. Photorealistic, high detail, square.

### 4. `ground-litter` (tiling, square) — the forest floor

> Seamless tileable texture. A top-down, flat photographic scan of the floor
> of a wet Mountain Ash forest in Victoria, Australia, about one and a half
> metres across. A damp layer of fallen eucalyptus leaves, long, narrow and
> curved, tan, grey-brown and dull olive, with long curling strips of shed
> bark, thin twigs and a few gumnuts, on dark moist humus, here and there a
> small patch of moss. Evenly covered, no single object standing out. Flat
> even overcast daylight, no shadows, no highlights, no perspective,
> everything in sharp focus. Photorealistic, high detail, square.

### 5. `frond-treefern` (cut-out, portrait) — one frond

> A single complete frond of a Soft Tree Fern (Dicksonia antarctica), laid
> perfectly flat and photographed straight on from above. The stalk is at the
> bottom centre of the frame and the tip at the top centre; the frond is
> straight and symmetrical, about four times as long as it is wide, tapering
> to a point, with fine, lacy, three-times-divided leaflets, deep green and
> slightly glossy, on a brown stalk. The whole frond is inside the frame with
> a small margin all round. Background: one perfectly flat, uniform magenta
> (#FF00FF), no shadow, no gradient. Flat even light, no highlights,
> everything in sharp focus. Photorealistic. Portrait format.

### 6. `frond-treefern-dead` (cut-out, portrait) — the skirt

> As picture 5, but the frond is dead: dry, dull brown and tan, its leaflets
> curled and partly missing. Same position, same flat magenta background.

### 7. `frond-ground` (cut-out, portrait) — a ground fern

> A single frond of Hard Water-fern (Blechnum wattsii), laid perfectly flat
> and photographed straight on from above. The stalk is at the bottom centre
> and the tip at the top centre. Once-divided: two neat rows of leathery,
> dark green, strap-shaped leaflets along a dark stalk, the frond about five
> times as long as it is wide. The whole frond is inside the frame with a
> small margin. Background: one perfectly flat, uniform magenta (#FF00FF), no
> shadow, no gradient. Flat even light, everything in sharp focus.
> Photorealistic. Portrait format.

### 8. `spray-gum` (cut-out, square) — hanging gum leaves

> A branch tip of a Mountain Ash tree (Eucalyptus regnans) with about twenty
> adult leaves, laid perfectly flat and photographed straight on. The cut end
> of the thin woody stem is at the top centre and the leaves hang downward
> from it, as they do on the tree. The leaves are long, narrow and curved
> like sickles, glossy mid-green, on thin stalks, two or three with
> bronze-red new growth; they overlap a little but each can be told apart.
> The whole spray is inside the frame with a small margin. Background: one
> perfectly flat, uniform magenta (#FF00FF), no shadow, no gradient. Flat
> even light, no highlights, everything in sharp focus. Photorealistic,
> square.

### 9. `spray-shrub` (cut-out, square) — an understorey shrub

> A leafy branch tip of Hazel Pomaderris (Pomaderris aspera), laid perfectly
> flat and photographed straight on. The cut end of the stem is at the bottom
> centre and about a dozen leaves spread upward and outward from it. The
> leaves are broad ovals with deeply pressed-in veins, dark green and
> slightly wrinkled. The whole branch tip is inside the frame with a small
> margin. Background: one perfectly flat, uniform magenta (#FF00FF), no
> shadow, no gradient. Flat even light, everything in sharp focus.
> Photorealistic, square.

### 10. `spray-wattle` (cut-out, square) — wattle in flower

> A flowering branch tip of Silver Wattle (Acacia dealbata), laid perfectly
> flat and photographed straight on. The cut end of the stem is at the bottom
> centre. Feathery, finely divided, blue-grey-green leaves and dense clusters
> of small, fluffy, bright yellow ball-shaped blossoms. The whole branch tip
> is inside the frame with a small margin. Background: one perfectly flat,
> uniform magenta (#FF00FF), no shadow, no gradient. Flat even light,
> everything in sharp focus. Photorealistic, square.

### 11. `bark-ribbons` (cut-out, portrait) — shed bark

> Four long, narrow strips of bark shed by a Mountain Ash tree, hanging
> straight down side by side, well apart and not touching, each a different
> length. Each strip curls and twists along its length, cinnamon-brown on one
> face and pale cream on the other, with torn fibrous ends. All four are
> inside the frame with a small margin. Background: one perfectly flat,
> uniform magenta (#FF00FF), no shadow, no gradient. Flat even light,
> everything in sharp focus. Photorealistic. Portrait format.

## Better than generating: the real thing

Generated bark is plausible bark. The real forest is forty minutes away, and
three things from it would beat any generator. None needs more than a phone.

- **Bark and ground, photographed.** On an overcast day, hold the phone
  square to the trunk about half a metre away and take the smooth bark, the
  rough stocking, a tree fern's trunk and a square metre of floor. Same use as
  pictures 1 to 4. Photograph in place: nothing may be collected in a
  national park.
- **Leaves on a tablet.** A gum leaf, a fern leaflet or a strip of bark from
  a garden or a street tree, photographed twice: once lying on a sheet of
  plain coloured card, and once lying on a tablet showing a white screen in a
  dim room. The first is its colour and outline. The second is how much light
  comes through it and where, which is the one thing about a leaf that cannot
  be guessed.
- **One scanned object.** A phone scanning app (Polycam, RealityScan or the
  like) walked once round a tree fern's trunk or the foot of a big gum gives
  a textured 3D shape. Cut down to a few thousand triangles it becomes a
  trunk in the forest. One real object near the walker makes its procedural
  neighbours read as real too.

## Notes for the models

What the plants are, for building them.

**Mountain Ash.** Rough fibrous bark on about the lowest 15 m of an old
trunk, smooth above, with ribbons of shed bark that stay hanging in the crown
[1]. General references describe the crown as open and small for the size of
the tree and the adult leaves as glossy green, lance-shaped to curved: to be
checked against photographs.

**Soft Tree Fern.** Trunk 2 to 12 m and thick, its old frond bases soon
hidden under matted roots that often spread as buttresses at the ground [2].
Fronds to 4 m, three times divided, on short stout stalks with red-brown
hairs [2]; the crown spreads to about 6 m across [3]. Usually one crown to a
trunk [2].

**Rough Tree Fern.** Trunk to 15 m and 15 to 40 cm through, slimmer than the
Soft Tree Fern's, keeping its old stalk bases, which makes it rough [4].
Fronds 2 to 4 m, two or three times divided, dark green above and paler
below, many of them closely spaced; stalks to 80 cm with small sharp bumps
[4].

**Understorey.** Hazel Pomaderris, Musk Daisy-bush and Blanket-leaf are the
main shrubs of a Big Ash forest, over Hard Water-fern and Mother Shield-fern;
in one old stand ground ferns and tree ferns together covered more than 80%
of the floor in part of one old stand [5].

What follows for the build:

- A tree fern is a crown first: twenty to forty long fronds (a working
  figure: no count was found) leaving the top
  of the trunk steeply and arching over under their own weight, the youngest
  upright in the middle, the oldest hanging as a brown skirt. Each frond needs
  enough segments along it to curve, which today's three do not give.
- A Soft Tree Fern's trunk flares at the foot; a Rough one is a slim rough
  column. Both are thick enough at eye level to need a real surface.
- An old gum's trunk is two barks with a ragged join between them, and shed
  bark is an object, curled and standing off the trunk, not a mark on it.
- The floor is mostly fern. More ground fern, and in clumps.

## Where the build stands (v19)

Every picture has its path into the forest, and all of them are in at full
size: 17 chosen from 45 generated takes (`art/README.md` says which and why).

- **Bark and floor** (1 to 4): wrapped round gum and tree fern trunks with
  their relief, and laid on the ground. The floor is two pictures of the same
  litter, the second turned by 19 degrees, swapped by a slow noise so neither
  repeats.
- **Sprays** (8 to 10): two takes each of gum and shrub, and a wattle in leaf
  beside one in flower, on one sheet loaded into the foliage atlas in place of
  the painted leaves. A limb's end is composed of them at load, so a crown
  still unfolds into single sprays as the walker comes near. Far trees stay
  painted.
- **Fronds and ribbons** (5 to 7, 11): each its own texture, drawn on the
  strips the painted ones used. A live tree fern frond is two strips folded
  along its stalk.
- **Gums have real limbs.** Seven tree shapes, each a skeleton of curved
  limbs that fork three times over, built as geometry; the leaf sprays hang
  from its branch tips and the bark ribbons from its forks.

A cut-out ships as two opaque pictures, its colour and its outline: a phone's
decoder may multiply a picture's colour by its transparency, and what lies
under a soft edge is then lost. The outline is the same distance field the
painted pictures use.

Three things the pictures alone did not give, and what stands in for them:

- **Brightness.** The takes are exposed very differently (a shrub half as
  bright as a gum). `scripts/tex-build.py` brings each plant to a brightness
  set in its `TONE` table, every channel by the same factor, so the hue stays
  the picture's own.
- **Depth.** A flat scan of a frond has no shading between its leaflets, and
  from a few metres it read as a green blade. The shader darkens each leaflet
  toward its edge, using how deep inside the outline a texel lies.
- **Distance.** A gum's leaves are finer than a pixel from the ground, and a
  shrunken cut-out of them closed up into solid clumps. Far off, each pixel of
  a spray is now leaf or sky by chance, weighted by how much of the spray its
  leaves fill, with a grain fixed to the card (hashed alpha testing).

Still wanted, a third round (tiling squares like 1 to 4, same rules):

- **`ground-track`**: the surface of a walking track through this forest.
  Compacted damp earth and fine gravel, a few stones pressed in flush, eucalypt
  leaves and bark crumbs trodden into it. About 1.5 m across. No footprints,
  no tyre marks, no puddles. It replaces the painted path, which reads as
  terrazzo on a real screen.
- **`ground-streambed`**: the bed and gravel bank of a mountain creek. Rounded
  water-worn pebbles from 2 to 10 cm, grey mudstone, tan and rust, packed with
  coarse sand between, wet and dark. About 1 m across. No water, no shine.
- **`rock-mossy`**: the face of a boulder in wet forest. Dark grey mudstone or
  granite with moss in the hollows and pale lichen on the high spots. About
  1 m across.

Three or four takes of each, 1254 px PNG, named as before
(`14-walking-track-a.png` and so on). What makes one usable: flat overcast
light with no cast shadows, seen straight on, nothing larger than a fifth of
the frame, and a stated real-world width so its scale can be set.

## What changed in the engine

1. **Pictures from files.** The foliage atlas was painted in code and held
   shade, not colour. Photographed cells are loaded over part of it and hold
   colour; their outlines are the same distance field the painted ones use,
   so they thin out in the distance the same way.
2. **Bark as a wrapped texture.** A trunk is close to a cylinder, so a
   picture wraps round it by angle and height without the meshes changing.
   Colour, plus a surface-relief map worked out from the picture.
3. **The floor from a picture,** blended with what the ground map already
   says is track, moss or litter.
4. **Real fronds.** A tree fern built as above.

Not done: finer edges. On the tiers that anti-alias, leaf edges could be
resolved by coverage instead of a hard cut.

The north forest stays as it is: everything here sits behind `ASH`.

## Sources

1. VicFlora, [Eucalyptus regnans](https://vicflora.rbg.vic.gov.au/flora/taxon/dd6d3616-c231-429b-a75a-decff7a1661b)
2. VicFlora, [Dicksonia antarctica](https://vicflora.rbg.vic.gov.au/flora/taxon/9c9ecf70-9027-490a-b26e-add18d163bf7)
3. Australian National Botanic Gardens, [Dicksonia antarctica](https://anbg.gov.au/gnp/interns-2003/dicksonia-antarctica.html)
4. VicFlora, [Cyathea australis](https://vicflora.rbg.vic.gov.au/flora/taxon/228df863-80a2-42ec-9647-828ae9ce7388); HortFlora, [Cyathea australis](https://hortflora.rbg.vic.gov.au/taxon/ad894e08-5340-11e7-b82b-005056b0018f); Yarra Ranges Council, [Cyathea australis](https://www.yarraranges.vic.gov.au/PlantDirectory/Ferns-Fern-Allies/Cyathea-australis)
5. Australian Journal of Botany, [The Big Ash forest, Wallaby Creek, Victoria: changes during one lifetime](https://publish.csiro.au/bt/BT98045)
