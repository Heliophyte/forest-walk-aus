# Bird skins: a brief for photographic birds

For Kayla. Mode: **production to a spec**. Make the pictures below; I will
measure them against the renders I send and judge them beside photographs of
the species. One round, with one retry for any view that fails. Start with
the proof set only.

**Status: not ready to send.** The structure renders this brief refers to do
not exist yet: they come out of the fit described in
`docs/photo-birds-research.md` (section 2, step 1). This file replaces
`bird-plates-brief.md`, which asked for eight square-on plates and is
withdrawn.

## Why, and what has changed

The birds in the forest walk are built and coloured in code. They are
recognisable. They are not photographs, and the owner wants birds that are
nearly indistinguishable from a photograph through the app's binocular view.

The earlier plan asked for eight square-on plates that had to agree with each
other, and blended them while the app ran. That plan is dropped. Now each
species gets **one texture, baked once** from a few pictures onto the bird
the app already builds. Every point on the bird takes its colour from exactly
one picture.

So your pictures no longer have to agree with each other feather for feather.
They have to agree with **the shape**. Each picture you make is a repaint of
a render I send you. Its job is to turn that render into a photograph while
keeping its outline, its pose and the place of every marking.

## What you receive for each view

- `<view>-structure.png`: the app's own bird, fitted to a real photograph and
  rendered square-on with no perspective on flat mid-grey. This is the image
  to edit.
- `<view>-parts.png`: the same render in flat colours, one per part (bill,
  head, body, wing, tail, legs). A guide to what is what; do not edit it.
- `hero-*.jpg`: one or two real photographs of the individual to match.
  These are other people's photographs under open licences. Use them only as
  reference images; do not publish them.

## The proof set: one species, two views

**Laughing Kookaburra** (_Dacelo novaeguineae_), adult. Two views, three
takes of each. Nothing else is worth making until these have been measured.

| Output file              | Edit this render                | View                                                                  |
| ------------------------ | ------------------------------- | --------------------------------------------------------------------- |
| `kookaburra-q045-NN.png` | `kookaburra-q045-structure.png` | Perched, wings shut, seen from the front three-quarter and from below |
| `kookaburra-q135-NN.png` | `kookaburra-q135-structure.png` | The same bird, seen from the rear three-quarter and from below        |

The exact angles are those of the renders: they are where a walker in the
app actually stands. You do not need to set them; keep the render's camera.

## How to make each picture

1. Make it as an **edit of its structure render**, with the hero photographs
   attached as reference images. Do not start from a text prompt alone.
2. Ask for: this render turned into a photograph of the bird in the reference
   photographs; the same outline, the same pose, the same camera; every
   marking where the render has it; real feathers with natural variation;
   soft, even overcast light from above.
3. Ask for a **flat mid-grey background** (#808080): no branch, no ground, no
   shadow, no gradient, no text. **Do not ask for a transparent background.**
   I cut the bird out here.
4. Keep the render's frame: the same picture size and shape, the bird in the
   same place and at the same size. No re-framing, no cropping.
5. Leave the feet as the render has them. The app draws its own feet and I
   cut the picture's feet away.
6. The eye needs no bright highlight; the app lights the eye itself.
7. Three takes of each view. If a take has moved the outline (flip between it
   and the render at the same size to see), send it anyway and say so.

## What every picture must be

- **A photograph in look**: a real bird, real feathers, natural variation.
  Not an illustration, not a 3D render, not a specimen drawer.
- **The render's outline**: laid over its structure render at the same size,
  the bird's edge lies within 2 percent of the bird's length of the render's
  edge everywhere, loose feather tips apart.
- **Markings where the render has them**: within 3 percent of the bird's
  length.
- **The individual in the hero photographs** in colour, wear and the
  character of its feathers. It does not have to match another generated
  picture feather for feather.
- **Soft, even light** from above, as under an overcast sky in mist. No
  direct sun, no rim light, no coloured light, no blur anywhere.
- **True colour**: no grading, no vignette, no added contrast, no sharpening
  of the feather edge.
- At least **2048 px** on the long side.

## What a Laughing Kookaburra is

Check each plate against these; a generator gets some of them wrong.

- 40 to 45 cm long. A very large, square head on almost no neck; a stout
  body; short legs; a tail about a third of the bird's length.
- **Bill** as long as the head, deep and broad at its root: the upper half
  black-brown, the lower half the colour of bone.
- **Head** off-white to cream, with a dark brown patch on the crown and a
  broad dark brown stripe from the bill back through the eye and over the
  ear. The eye is dark brown.
- **Underparts** cream-white, faintly barred with fine wavy grey-brown lines
  on the flanks.
- **Back and wings** dark brown. The shoulder (the wing's smaller coverts) is
  mottled with **pale sky blue** spots. A dull blue rump in males.
- **Spread wing** from above: dark brown, with a white panel at the roots of
  the primaries; from below pale, barred.
- **Tail** rufous, barred with black, each feather tipped white.
- **Legs and feet** pale grey-olive; two toes joined for part of their
  length (a kingfisher's foot).

## Acceptance

A picture passes if all of these hold. I measure 3 and 4; you need only
look.

1. Shown alone at full size, it passes for a photograph of a live bird.
2. It is the species: every mark in the list above that the view can show is
   there.
3. Its outline is the render's, to within 2 percent of the bird's length.
4. Its markings are where the render has them, to within 3 percent.
5. The background is flat grey, and the feather edge is soft and natural: no
   halo, no cut-out look.
6. It is the bird in the hero photographs.

## Delivery

Branch `art-drop`, folder `birds/kookaburra/`, the takes numbered
(`kookaburra-q045-01.png`), with a text file giving the prompts, the model's
name and version, and the date. Say which take of each you would choose and
why, and what the generator could not do. That last note matters most: if it
will not hold an outline, I need to know how it fails.

## If a view fails

I will send that view back once as a masked edit: the render with the parts
already covered by accepted pictures painted in and protected, and only the
rest open to change.

## After the proof

If both views pass and the baked bird passes for a photograph in a blind
sort, the rest of the kookaburra follows (front from below, back from a
little above, wings spread from above, wings spread from below, side-on with
wings raised), then the Sulphur-crested Cockatoo and the Superb Lyrebird,
then the list in `docs/birds-research.md`. If the generator cannot hold a
render's outline in three takes and one retry, the plan falls back to real
photographs alone, and nothing more has been spent than these pictures.
