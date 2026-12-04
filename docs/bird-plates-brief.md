# Bird plates: a brief for photographic birds

For Kayla. Mode: **production to a spec** (not a blind parallel, not a review):
make the pictures below; I will judge them against the acceptance criteria at
the end and against reference photographs of the species. One round. Start
with the proof set only.

## Why

The birds in the forest walk are built and coloured in code (v21). They are
recognisable. They are not photographs, and the owner wants birds that are
nearly indistinguishable from a photograph when seen through the app's
binocular view. Code cannot invent photographic feather detail, so the detail
has to come from pictures, as the bark, the leaves and the forest floor
already do.

The plan: a small set of **plates** per species, each the same individual bird
seen square-on from one side, projected onto the bird's 3D shape. Seen from a
plate's own direction the bird in the app then _is_ that picture; between
directions the app blends the two nearest. The 3D shape is fitted to the
plates' outlines, so the plates have to agree with each other.

## The proof set: one species first

**Laughing Kookaburra** (_Dacelo novaeguineae_), adult. Eight plates. Nothing
else is worth making until these have been put on the bird and judged.

| File                          | View                                                                                                                                |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `kookaburra-side.png`         | Perched, exact profile, facing **left**. Wings shut, tail in line with the body, head level in profile.                             |
| `kookaburra-front.png`        | The same bird in the same pose, from directly in front, at its own height.                                                          |
| `kookaburra-back.png`         | The same, from directly behind.                                                                                                     |
| `kookaburra-top.png`          | The same, from directly above, bill pointing **left**.                                                                              |
| `kookaburra-below.png`        | The same, from in front and 45 degrees below: how a walker sees a bird on a limb overhead.                                          |
| `kookaburra-flight-top.png`   | Wings fully spread straight out to the sides and flat, tail fanned, from directly above, bill pointing **up** the picture.          |
| `kookaburra-flight-under.png` | The same spread bird from directly below: the under surfaces of the wings and tail, the belly, the feet drawn up.                   |
| `kookaburra-side-laugh.png`   | As `side`, but laughing: the bill thrown up about 60 degrees and open, the tail cocked up. Everything behind the neck as in `side`. |

## What every plate must be

- **A photograph in look**: a real bird, real feathers, natural variation. Not
  an illustration, not a 3D render, not a specimen drawer.
- **One individual** across the whole set: the same markings, the same
  proportions, the same wear. Use the side plate as the reference image for
  the others.
- **Square-on and flat**: as if taken with a very long lens from far off, so
  there is no perspective (the near wing no larger than the far one). The
  bird's long axis exactly level (side, top) or exactly upright and centred
  (front, back). Front, back, top and flight plates symmetric about the
  bird's middle line.
- **The same scale** in the five perched plates: the bird as long in `top` as
  in `side`, as tall in `front` and `back` as in `side`, to within 3 percent.
- **The whole bird**, with a margin of 6 to 10 percent of the picture all
  round. Nothing cropped: not the bill tip, not a toe, not a tail tip.
- **Nothing but the bird**: transparent background (PNG with alpha), no
  branch, no ground, no cast shadow, no text. The feet are in the picture,
  toes curled as if round a limb 3 cm thick that is not there.
- **Soft, even light** from above, as under an overcast sky in mist. No
  direct sun, no rim light, no coloured light, no blur anywhere: sharp from
  bill tip to tail tip.
- **True colour**: no grading, no vignette, no added contrast.
- At least **2048 px** on the long side. Two or three takes of each plate.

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

A plate passes if all of these hold; otherwise make it again.

1. Shown alone at full size, it passes for a photograph of a live bird.
2. It is the species: every mark in the list above that the view can show is
   there and in the right place.
3. It is the same bird as the side plate.
4. Its view is what the table says, square-on, to within about 5 degrees.
5. The background is truly transparent, and the bird's edge is clean (no
   halo of background colour in the fine feather edges).
6. Scale and symmetry are as required above.

## Delivery

Branch `art-drop`, folder `birds/kookaburra/`, the takes numbered
(`kookaburra-side-01.png`), with a text file of the prompts used. Say which
take of each you would choose and why, and what the generator could not do.

## After the proof

If the kookaburra on its plates passes for a photograph through the glass, the
same eight plates (the last one replaced by each species' own second pose)
follow for the Sulphur-crested Cockatoo (crest raised in `side`, lowered in
the second pose) and the Superb Lyrebird (tail trailing in `side`, raised in
the lyre in the second pose), and then for the rest of the list in
`docs/birds-research.md`. If it does not pass, the plan changes, and nothing
more has been spent than these eight.
