# Art sources

`src/` holds the pictures `scripts/tex-build.py` turns into the shipped
textures in `public/assets/tex/`. Nothing in this folder is published: a
publish takes only `public/`.

Each file is named for what it is (`docs/art-brief.md` has the list and the
prompts). A second take of a cut-out is `NAME-2`; where there is none, the
first is mirrored.

## What is here now

Generated pictures, picked from the first batch of takes:

| file                   | take       | size               |
| ---------------------- | ---------- | ------------------ |
| `bark-ash-smooth`      | 01 B       | full, 1254 px      |
| `bark-ash-stocking`    | 02 D       | contact-sheet crop |
| `bark-treefern`        | 03 B       | contact-sheet crop |
| `ground-litter`        | 04 D       | contact-sheet crop |
| `frond-treefern`, `-2` | 05 A, 05 D | contact-sheet crop |
| `frond-treefern-dead`  | 06 C       | contact-sheet crop |
| `frond-ground`         | 07 A       | contact-sheet crop |
| `spray-gum`, `-2`      | 08 A, 08 B | contact-sheet crop |
| `spray-shrub`, `-2`    | 09 B, 09 C | contact-sheet crop |
| `spray-wattle`, `-2`   | 10 C, 10 A | contact-sheet crop |
| `bark-ribbons`         | 11 A       | contact-sheet crop |

The crops are about 270 px across, cut from the overview sheets, with the
sheet's pale backdrop keyed out. They prove the path and are soft up close.
Replace each with its full-size file under the same name (a transparent PNG
for the cut-outs) and run:

```bash
python3 scripts/tex-build.py
```

It prints, for each strip, how wide its piece is to its length: copy those
into `STRIP_WIDE` in `src/scene/photo.js`.
