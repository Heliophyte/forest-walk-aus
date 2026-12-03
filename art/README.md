# Art sources

`src/` holds the pictures `scripts/tex-build.py` turns into the shipped
textures in `public/assets/tex/`. Nothing in this folder is published: a
publish takes only `public/`.

Each file is named for what it is (`docs/art-brief.md` has the list and the
prompts). A second take of a cut-out is `NAME-2`; where there is none, the
first is mirrored.

## Full-resolution sources

The filenames in [all takes](src/takes/) follow the subject numbers and take letters on the contact sheets. The cut-outs retain their original PNG alpha channels. [Priority subjects](review/01-priority-contact-sheet.jpg) · [Supporting subjects](review/02-supporting-contact-sheet.jpg) · [Texture repeats](review/03-texture-repeat-check.jpg)

The v16 texture script reads these selections directly from `art/src/`.

| Build filename | Take | Width × height |
| --- | --- | --- |
| `bark-ash-smooth` | 01 B | 1254 × 1254 |
| `bark-ash-stocking` | 02 D | 1254 × 1254 |
| `bark-treefern` | 03 B | 1254 × 1254 |
| `ground-litter` | 04 D | 1254 × 1254 |
| `frond-treefern`, `-2` | 05 A, 05 D | 724 × 2172 |
| `frond-treefern-dead` | 06 C | 724 × 2172 |
| `frond-ground` | 07 A | 724 × 2172 |
| `spray-gum`, `-2` | 08 A, 08 B | 1254 × 1254 |
| `spray-shrub`, `-2` | 09 B, 09 C | 1254 × 1254 |
| `spray-wattle`, `-2` | 10 C, 10 A | 1254 × 1254 |
| `bark-ribbons` | 11 A | 1024 × 1536 |

To try a different take, copy its PNG over the corresponding build filename and run the texture script.

```bash
python3 scripts/tex-build.py
```

It prints, for each strip, how wide its piece is to its length: copy those
into `STRIP_WIDE` in `src/scene/photo.js`.

## Leaf-only wattle and second floor

The [comparison sheet](review/04-wattle-and-ground-comparison.jpg) shows three vegetative wattle sprays, four floor candidates, and 04 D repeated beside a two-tile blend.

| Source PNG | Take | Use |
| --- | --- | --- |
| [spray-wattle-leaves.png](src/spray-wattle-leaves.png) | 12 A | An open silver wattle spray with fine, blue-green foliage and a transparent background. It fits either v16 wattle atlas slot. |
| [ground-litter-2.png](src/ground-litter-2.png) | 13 D | A second 1.5 m patch for use alongside 04 D. Its lighter litter matches the brightness and contrast of 04 D, with a different arrangement of leaves and bark. |

The current build script has one ground slot, `ground-litter`. The comparison sheet previews mixing both tiles with a spatially varying mask and a 19° turn for the second tile.
