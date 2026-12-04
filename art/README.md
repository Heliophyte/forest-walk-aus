# Art sources

`src/` holds the pictures `scripts/tex-build.py` turns into the shipped
textures in `public/assets/tex/`. Nothing in this folder is published: a
publish takes only `public/`.

Each file is named for what it is (`docs/art-brief.md` has the list). A second
take of a cut-out is `NAME-2`; where there is none, the first is mirrored.

## What is here

Generated pictures, chosen from 57 takes of 16 subjects. `prompts/` has the
prompt behind every take.

| file                   | take       | size        |
| ---------------------- | ---------- | ----------- |
| `bark-ash-smooth`      | 01 B       | 1254 × 1254 |
| `bark-ash-stocking`    | 02 D       | 1254 × 1254 |
| `bark-treefern`        | 03 B       | 1254 × 1254 |
| `ground-litter`        | 04 D       | 1254 × 1254 |
| `ground-litter-2`      | 13 D       | 1254 × 1254 |
| `frond-treefern`, `-2` | 05 A, 05 D | 724 × 2172  |
| `frond-treefern-dead`  | 06 B       | 724 × 2172  |
| `frond-ground`, `-2`   | 07 A, 07 C | 724 × 2172  |
| `spray-gum`, `-2`      | 08 A, 08 B | 1254 × 1254 |
| `spray-shrub`, `-2`    | 09 B, 09 C | 1254 × 1254 |
| `spray-wattle`         | 10 C       | 1254 × 1254 |
| `spray-wattle-leaves`  | 12 A       | 1254 × 1254 |
| `bark-ribbons`         | 11 A       | 1024 × 1536 |
| `ground-track`         | 14 B       | 1254 × 1254 |
| `ground-streambed`     | 15 D       | 1254 × 1254 |
| `rock-mossy`           | 16 C       | 1254 × 1254 |

They are WebP at quality 95 with the transparency kept exactly: a twelfth of
the size of the PNGs they were made from, and nothing the build can see is
lost, since it shrinks every one of them. The PNGs of all 57 takes, with
overview sheets, are on the branch `art-drop` (175 MB, kept out of this
branch for that reason).

## Trying another take

Save the take over the build's name in `src/` (PNG, JPEG or WebP; a PNG wins
over a WebP of the same name) and run:

```bash
python3 scripts/tex-build.py
```

It prints, for each strip, how wide its piece is to its length: copy those
into `STRIP_WIDE` in `src/scene/photo.js`, in the order of `STRIPS` there.

## Why these

- **02 D** over A and C: the most even of the rough barks, so its repeat up a
  trunk shows least. B is too red for a Mountain Ash.
- **03 B**: a mid brown that still shows its fibre in the understorey's dim
  light. D is closer to a wet trunk's near-black and would be the one to try
  if the trunks look too warm on a real screen.
- **04 D** is the only floor whose leaves are the right size for a 1.5 m
  patch. **13 D** was made to go with it.
- **06 B** over C: the rust brown of a tree fern's dead skirt. C is a grey tan.
- **10 C**: the flowering branch that shows the most foliage between its
  flowers. **12 A** carries most of a wattle; 10 C is laid in beside it.
- **14 B**: the greyest of the tracks, so a path still reads as a path
  against the brown litter beside it. A, C and D are the red-brown of the
  ranges' own soil and would be the ones to try for truth over legibility.
- **15 D**: pebbles of mixed size and colour in dark sand. The shader reads
  it at two sizes, so the bed is not all of one grain.
- **16 C**: the most even of the rocks. It is laid on every stone from three
  sides, where a strong mark would show three times.
