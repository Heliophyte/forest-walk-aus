#!/usr/bin/env python3
"""Turns source pictures into the textures the ash forest ships (docs/art-brief.md). Not part of the tik.

    python3 scripts/tex-build.py            # every picture
    python3 scripts/tex-build.py bark-ash-smooth ground-litter
    python3 scripts/tex-build.py --src some/other/folder   # read the sources from there instead of art/src

Sources are art/src/NAME.(png|jpg|jpeg|webp). Three kinds of picture, by name:

  Tiling surfaces (TILES): public/assets/tex/NAME.webp (colour, made to tile) and NAME-relief.webp (the surface's
  slope in red and green, its height in blue, worked out from the colour: a photograph carries no depth). Where
  there is no source yet a rough stand-in is painted (and it says so).

  Sprays (SPRAYS): cut-outs of a leafy branch tip. All of them go into one sheet laid out as the foliage atlas's
  first layer, each in its cell with its cut stem at the cell's foot: sprays.webp (colour, carried out beyond each
  outline so small levels do not darken at the edges) and sprays-cut.webp (the outline as a distance field, mid
  grey on it: what atlas.js's alpha holds).

  Strips (STRIPS): long cut-outs, a frond or four ribbons of bark side by side, root at the top, each a file pair
  of its own, NAME.webp and NAME-cut.webp, four times as tall as wide.

A cut-out's own transparency is used where it has any; one on a flat backdrop is keyed from the colour round its
border. A second take is NAME-2; where there is none the first is used again, mirrored.
Every file is kept under the size a tik may ship by lowering its quality. Needs Pillow and numpy.

A relief's slope is stored as the picture lies: red +1 where the surface falls to the right, green +1 where it
falls downward (W_SOLID bark reads it so).
"""
import io
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art', 'src')
OUT = os.path.join(ROOT, 'public', 'assets', 'tex')
SIZE = 1024  # colour, texels across (scene.js halves it below High)
RELIEF = 512  # relief: half as fine is enough, and half the bytes
MAX_BYTES = 380_000  # under the 400 KB `codetik check` warns at
# the tiling pictures, in the order scene.js loads them as layers (photo.js LAYERS): how strong its relief is drawn
TILES = {
    'bark-ash-smooth': 0.6,
    'bark-ash-stocking': 1.6,
    'bark-treefern': 1.8,
    'ground-litter': 1.2,
    'ground-litter-2': 1.2,
    'ground-track': 0.8,
    'ground-streambed': 1.7,
    'rock-mossy': 1.3,
}
# The sprays: the cell of the atlas's first layer each fills (photo.js SPRAY_CELLS, atlas.js) and the edge of its
# source its cut stem is at. CELL: a cell's texels in the sheet (the atlas at 1024: a quarter of it)
SPRAYS = {
    'spray-shrub': (10, 'bottom'),
    'spray-wattle-leaves': (11, 'bottom'),
    'spray-gum': (12, 'top'),
    'spray-gum-2': (13, 'top'),
    'spray-wattle': (14, 'bottom'),
    'spray-shrub-2': (15, 'bottom'),
}
CELL = 256
# the strips, in the order scene.js loads them as layers (photo.js STRIPS): how many stand side by side in the
# picture, the edge of the source its root is at, and how much of its bare stalk is cut away: the root end up to
# where the picture first grows wider than this share of its greatest width (0: all kept). A tree fern's frond
# leaves the trunk in leaf: with its stalk on, the crown's green begins a hand above the trunk and floats
STRIPS = {
    'frond-treefern': (1, 'bottom', 0.12),
    'frond-treefern-2': (1, 'bottom', 0.12),
    'frond-treefern-dead': (1, 'bottom', 0.12),
    'frond-ground': (1, 'bottom', 0),
    'bark-ribbons': (4, 'top', 0),
    'frond-ground-2': (1, 'bottom', 0),
}
STRIP_W, STRIP_H = 512, 2048
# An outline's distance field holds this share of a cell's (or a strip's) width each side of it: 12 texels of a
# 256-texel cell, atlas.js R0 (scene.js halves the sheet at Low, and atlas.js its R0 for these cells with it)
BAND = 12 / 256
# how much of a texel a cut-out must cover for the texel's colour to be taken as the plant's own
SURE = 0.7
# How bright (linear, the eye's weighting) a plant's cut-outs are made, whatever their pictures' exposure: every
# channel times the same, so the picture keeps its own hue. Two takes of a plant then agree, and the leaf shaders
# (sprayC, typeOf's strips) can take one brightness for granted. A name not here keeps its own
TONE = {
    'spray-gum': 0.20,
    'spray-shrub': 0.17,
    'frond-treefern': 0.20,
    'frond-ground': 0.19,
}


def find(name):
    for ext in ('png', 'jpg', 'jpeg', 'webp'):
        path = os.path.join(SRC, f'{name}.{ext}')
        if os.path.exists(path):
            return path
    return None


def noise(rng, shape, fx, fy):
    """Smooth tiling noise, 0 to 1: random values on a coarse grid of fx by fy cells, wrapped, scaled up."""
    grid = rng.random((max(fy, 1), max(fx, 1))).astype(np.float32)
    grid = np.pad(grid, ((0, 1), (0, 1)), mode='wrap')
    img = Image.fromarray((grid * 255).astype(np.uint8)).resize(
        (shape[1] + shape[1] // max(fx, 1), shape[0] + shape[0] // max(fy, 1)), Image.BICUBIC
    )
    return np.asarray(img, np.float32)[: shape[0], : shape[1]] / 255


def stand_in(name):
    """A rough painted stand-in for a picture not made yet: enough to judge the wrap, the tiling and the light."""
    rng = np.random.default_rng(sum(map(ord, name)))  # (the same stand-in every run)
    n = SIZE
    shape = (n, n)
    mix = lambda a, b, t: a + (b - a) * t[..., None]
    if name == 'bark-ash-smooth':
        streak = noise(rng, shape, 24, 2) * 0.6 + noise(rng, shape, 90, 4) * 0.4
        patch = noise(rng, shape, 5, 3)
        c = mix(np.array([0.80, 0.77, 0.68]), np.array([0.58, 0.61, 0.54]), np.clip((streak - 0.45) * 3, 0, 1))
        c = mix(c, np.array([0.78, 0.63, 0.47]), np.clip((patch - 0.62) * 5, 0, 1) * 0.7)
        c *= (0.93 + 0.1 * noise(rng, shape, 160, 160))[..., None]
    elif name == 'bark-ash-stocking':
        ridge = np.abs(noise(rng, shape, 40, 3) * 2 - 1)
        ridge = ridge * 0.7 + np.abs(noise(rng, shape, 110, 8) * 2 - 1) * 0.3
        c = mix(np.array([0.16, 0.11, 0.08]), np.array([0.50, 0.38, 0.28]), np.clip(ridge * 1.6, 0, 1))
        c *= (0.8 + 0.3 * noise(rng, shape, 6, 6))[..., None]
    elif name == 'bark-treefern':
        fibre = np.abs(noise(rng, shape, 120, 6) * 2 - 1) * 0.6 + noise(rng, shape, 200, 30) * 0.4
        knob = np.clip((noise(rng, shape, 7, 9) - 0.6) * 6, 0, 1)
        c = mix(np.array([0.10, 0.07, 0.05]), np.array([0.34, 0.24, 0.15]), np.clip(fibre * 1.3, 0, 1))
        c = mix(c, np.array([0.07, 0.05, 0.04]), knob * 0.8)
    else:  # ground-litter
        a = noise(rng, shape, 60, 60)
        b = noise(rng, shape, 18, 18)
        c = mix(np.array([0.13, 0.10, 0.07]), np.array([0.42, 0.33, 0.21]), np.clip((a - 0.35) * 2.2, 0, 1))
        c = mix(c, np.array([0.30, 0.19, 0.12]), np.clip((b - 0.6) * 4, 0, 1) * 0.6)
    return Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8))


def tileable(img):
    """Makes a picture's edges meet: each edge is faded into the picture shifted by half, so nothing lines up."""
    a = np.asarray(img, np.float32)
    h, w = a.shape[:2]
    out = a
    for axis, size in ((1, w), (0, h)):
        ramp = np.clip(np.abs(np.arange(size) - size / 2) / (size / 2), 0, 1)
        keep = np.clip((1 - ramp) * 8, 0, 1)  # 1 across the middle, falling to 0 over the outer eighth
        keep = keep * keep * (3 - 2 * keep)
        shape = [1, 1, 1]
        shape[axis] = size
        keep = keep.reshape(shape)
        out = out * keep + np.roll(out, size // 2, axis=axis) * (1 - keep)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def relief(img, strength):
    """Slope and height guessed from a picture: darker is taken as deeper, at three scales (the finest counts least)."""
    grey = np.asarray(img.convert('L').resize((RELIEF, RELIEF), Image.LANCZOS), np.float32) / 255
    height = np.zeros_like(grey)
    for radius, weight in ((2, 0.25), (6, 0.35), (18, 0.4)):
        blurred = np.asarray(
            Image.fromarray((grey * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius)), np.float32
        ) / 255
        wide = np.asarray(
            Image.fromarray((grey * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius * 4)), np.float32
        ) / 255
        height += (blurred - wide) * weight
    height = np.clip(0.5 + height * 2.2, 0, 1)
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * 0.5
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.5
    k = strength * RELIEF / 64  # (a slope per texel is small: scaled so a bark's furrow reads at arm's length)
    nx, ny = -dx * k, -dy * k
    out = np.stack(
        [np.clip(0.5 + nx * 0.5, 0, 1), np.clip(0.5 + ny * 0.5, 0, 1), height, np.ones_like(height)], axis=-1
    )
    return Image.fromarray((out[..., :3] * 255).astype(np.uint8))


def save(img, path, lossless_ok=False):
    """As webp, as good as fits in MAX_BYTES."""
    for quality in (88, 82, 76, 70, 62, 54, 46):
        data = io.BytesIO()
        img.save(data, 'WEBP', quality=quality, method=6)
        if data.tell() <= MAX_BYTES:
            break
    with open(path, 'wb') as f:
        f.write(data.getvalue())
    return quality, data.tell()


def load_cut(path):
    """A cut-out's colour and how much of each texel it covers: by its own transparency, or keyed off a flat backdrop
    (whose colour is then taken back out of the texels it only half covers)."""
    rgba = np.asarray(Image.open(path).convert('RGBA'), np.float32) / 255
    rgb, a = rgba[..., :3], rgba[..., 3]
    if (a < 0.02).mean() < 0.02:  # nothing transparent to speak of: the backdrop is the colour round its border
        edge = np.concatenate([rgb[:3].reshape(-1, 3), rgb[-3:].reshape(-1, 3), rgb[:, :3].reshape(-1, 3), rgb[:, -3:].reshape(-1, 3)])
        back = np.median(edge, axis=0)
        a = np.clip((np.sqrt(((rgb - back) ** 2).sum(-1)) - 0.07) / 0.09, 0, 1)
        rgb = np.clip((rgb - (1 - a)[..., None] * back) / np.maximum(a, 0.3)[..., None], 0, 1)
    return rgb, a


def bleed(rgb, a):
    """Colour carried out from well inside the outline over its fringe and everything beyond: a pyramid whose every
    level fills the holes of the finer one."""
    sure = (a >= SURE).astype(np.float32)
    levels = [(rgb * sure[..., None], sure)]
    while min(levels[-1][1].shape) > 1:
        c, w = levels[-1]
        h, wd = w.shape
        h2, w2 = (h + 1) // 2, (wd + 1) // 2
        c = np.pad(c, ((0, h2 * 2 - h), (0, w2 * 2 - wd), (0, 0)))
        w = np.pad(w, ((0, h2 * 2 - h), (0, w2 * 2 - wd)))
        levels.append((c.reshape(h2, 2, w2, 2, 3).sum((1, 3)), w.reshape(h2, 2, w2, 2).sum((1, 3))))
    fill = levels[-1][0] / np.maximum(levels[-1][1], 1e-6)[..., None]
    for c, w in reversed(levels[:-1]):
        h, wd = w.shape
        up = np.repeat(np.repeat(fill, 2, 0), 2, 1)[:h, :wd]
        fill = np.where((w > 0)[..., None], c / np.maximum(w, 1e-6)[..., None], up)
    return fill


def distance(mask, band):
    """Each texel's distance to the nearest texel of mask, up to band: along its row first, then down the columns."""
    h, w = mask.shape
    at = np.arange(w)[None, :]
    left = np.maximum.accumulate(np.where(mask, at, -(10**6)), axis=1)
    right = np.minimum.accumulate(np.where(mask, at, 10**6)[:, ::-1], axis=1)[:, ::-1]
    row = np.minimum(np.minimum(at - left, right - at), band + 1).astype(np.float32) ** 2
    best = np.full((h, w), (band + 1) ** 2, np.float32)
    for dy in range(-band, band + 1):
        if dy > 0:
            best[: h - dy] = np.minimum(best[: h - dy], row[dy:] + dy * dy)
        elif dy < 0:
            best[-dy:] = np.minimum(best[-dy:], row[: h + dy] + dy * dy)
        else:
            best = np.minimum(best, row)
    return np.sqrt(best)


def outline(a, band):
    """The outline of a coverage picture twice the size wanted, as a distance field at that size: 0.5 on it, 1 from
    band texels inside, 0 from band texels outside."""
    inside = a >= 0.5
    signed = np.where(inside, distance(~inside, band * 2) - 0.5, 0.5 - distance(inside, band * 2))
    h, w = signed.shape
    signed = signed.reshape(h // 2, 2, w // 2, 2).mean((1, 3)) / 2
    return np.clip(0.5 + signed / (2 * band), 0, 1)


def trim(rgb, a, root):
    """A cut-out turned so its root is at the top and cropped to its outline, and where along its top its root is."""
    if root == 'bottom':
        rgb, a = rgb[::-1], a[::-1]
    ys, xs = np.nonzero(a >= 0.5)
    rgb, a = rgb[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1], a[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    top = np.nonzero(a[: max(2, a.shape[0] // 40)] >= 0.5)[1]
    return rgb, a, (top.min() + top.max() + 1) / 2


def unstalked(piece, share):
    """A trimmed cut-out without the bare stalk at its root: cut to just before where it first grows wider than
    `share` of its greatest width."""
    rgb, a, stem = piece
    wide = (a >= 0.5).sum(1)
    cut = max(int(np.argmax(wide >= share * wide.max())) - round(0.012 * a.shape[0]), 0)
    rgb, a = rgb[cut:], a[cut:]
    top = np.nonzero(a[: max(2, a.shape[0] // 40)] >= 0.5)[1]
    return rgb, a, (top.min() + top.max() + 1) / 2


def place(piece, box_w, box_h, sx, sy, foot):
    """A trimmed cut-out in a box of box_w by box_h texels, scaled by sx and sy, its root on the box's middle line,
    foot of the box's height down from its top. Returns the box's colour and coverage."""
    rgb, a, stem = piece
    h, w = a.shape
    nw, nh = max(1, round(w * sx)), max(1, round(h * sy))
    small = Image.fromarray((np.dstack([rgb, a]) * 255).astype(np.uint8), 'RGBA').resize((nw, nh), Image.LANCZOS)
    out = np.zeros((box_h, box_w, 4), np.float32)
    left, up = min(max(round(box_w / 2 - stem * sx), 0), box_w - nw), round(box_h * foot)
    out[up : up + nh, left : left + nw] = np.asarray(small, np.float32) / 255
    return out[..., :3], out[..., 3]


# how far a piece may reach from its root: sideways, a share of half its box's width; along, a share of its height
def reach(piece):
    rgb, a, stem = piece
    return max(stem, a.shape[1] - stem), a.shape[0]


def cut_source(name):
    """A cut-out's source, or its first take mirrored where there is no second (colour, coverage), or None."""
    path = find(name)
    if path:
        return (*load_cut(path), os.path.relpath(path, ROOT))
    if name.endswith('-2') and find(name[:-2]):
        rgb, a = load_cut(find(name[:-2]))
        return rgb[:, ::-1], a[:, ::-1], f'{name[:-2]} mirrored (no second take)'
    return None


def toned(rgb, a, name):
    """The picture at its plant's brightness (TONE): every channel times what takes the leaves' mean there."""
    want = TONE.get(name[:-2] if name.endswith('-2') else name)
    if want is None:
        return rgb
    lin = rgb**2.2
    return np.clip(lin * (want / (lin[a >= SURE].mean(0) @ np.array([0.2126, 0.7152, 0.0722], np.float32))), 0, 1) ** (1 / 2.2)


def grey(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert('RGB')


def colour(rgb):
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))


def build_sprays():
    """sprays.webp and sprays-cut.webp: every spray in its cell of a sheet laid out as the atlas's first layer."""
    big = CELL * 2  # worked at twice the size, so an outline falls between texels smoothly
    sheet = np.zeros((CELL * 4, CELL * 4, 3), np.float32)
    cut = np.zeros((CELL * 4, CELL * 4), np.float32)
    for name, (cell, root) in SPRAYS.items():
        got = cut_source(name)
        if not got:
            print(f'{name}: NO PICTURE in {os.path.relpath(SRC, ROOT)}: its cell is left empty')
            continue
        piece = trim(toned(got[0], got[1], name), got[1], root)
        wide, tall = reach(piece)
        scale = min(big * 0.43 / wide, big * 0.915 / tall)  # (in its proportions, clear of the cell's edges)
        rgb, a = place(piece, big, big, scale, scale, 0.035)
        mean = (rgb[a >= SURE] ** 2.2).mean(0)
        y, x = (cell // 4) * CELL, (cell % 4) * CELL
        sheet[y : y + CELL, x : x + CELL] = np.asarray(colour(bleed(rgb, a)).resize((CELL, CELL), Image.LANCZOS), np.float32) / 255
        cut[y : y + CELL, x : x + CELL] = outline(a, round(BAND * CELL))
        print(f'{name}: cell {cell}, from {got[2]}; mean colour (linear) {mean[0]:.3f}, {mean[1]:.3f}, {mean[2]:.3f}')
    q, size = save(colour(sheet), os.path.join(OUT, 'sprays.webp'))
    cq, csize = save(grey(cut), os.path.join(OUT, 'sprays-cut.webp'))
    print(f'sprays: colour q{q} {size // 1024} KB, outline q{cq} {csize // 1024} KB')


def build_strip(name):
    """NAME.webp and NAME-cut.webp: a frond, or pieces side by side, root at the top."""
    count, root, stalk = STRIPS[name]
    got = cut_source(name)
    if not got:
        print(f'{name}: NO PICTURE in {os.path.relpath(SRC, ROOT)}: skipped')
        return
    rgb, a, source = got
    rgb = toned(rgb, a, name)
    bw, bh = STRIP_W * 2 // count, STRIP_H * 2
    if count == 1:
        pieces = [(rgb, a)]
    else:
        # the pieces: the widest runs of columns with anything in them, left to right
        full = (a >= 0.5).any(0)
        edges = np.flatnonzero(np.diff(np.concatenate([[0], full.astype(np.int8), [0]])))
        runs = sorted(sorted(zip(edges[::2], edges[1::2]), key=lambda r: r[0] - r[1])[:count])
        pieces = [(rgb[:, x0:x1], a[:, x0:x1]) for x0, x1 in runs]
        if len(pieces) < count:
            print(f'{name}: only {len(pieces)} of {count} pieces found in {source}')
            pieces = (pieces * count)[:count]
    # A strip is filled from side to side and from end to end, whatever its picture's proportions (the widest
    # piece and the longest set the two scales, the same for every piece): the card it is drawn on carries those
    pieces = [trim(c, m, root) for c, m in pieces]
    if stalk:
        pieces = [unstalked(p, stalk) for p in pieces]
    side = 0.19 if count > 1 else 0.05
    sx = bw * (0.5 - side) / max(reach(p)[0] for p in pieces)
    sy = bh * 0.98 / max(reach(p)[1] for p in pieces)
    cols = [place(p, bw, bh, sx, sy, 0.01) for p in pieces]
    rgb = np.concatenate([c for c, _ in cols], axis=1)
    a = np.concatenate([m for _, m in cols], axis=1)
    wide = (bw / sx) / (bh / sy)  # one piece's box, its width to its length, as the source lies
    mean = (rgb[a >= SURE] ** 2.2).mean(0)
    q, size = save(colour(bleed(rgb, a)).resize((STRIP_W, STRIP_H), Image.LANCZOS), os.path.join(OUT, f'{name}.webp'))
    cq, csize = save(grey(outline(a, round(BAND * STRIP_W))), os.path.join(OUT, f'{name}-cut.webp'))
    print(
        f'{name}: from {source}; colour q{q} {size // 1024} KB, outline q{cq} {csize // 1024} KB; '
        f'mean colour (linear) {mean[0]:.3f}, {mean[1]:.3f}, {mean[2]:.3f}; '
        f'a piece is {wide:.3f} as wide as long (photo.js STRIP_WIDE)'
    )


def main():
    global SRC
    os.makedirs(OUT, exist_ok=True)
    args = sys.argv[1:]
    if '--src' in args:
        at = args.index('--src')
        SRC = os.path.abspath(args[at + 1])
        del args[at : at + 2]
    names = args or [*TILES, *SPRAYS, *STRIPS]
    if any(name in SPRAYS for name in names):
        build_sprays()  # (one sheet: all of them, whichever was named)
    for name in names:
        if name in SPRAYS:
            continue
        if name in STRIPS:
            build_strip(name)
            continue
        if name not in TILES:
            print(f'{name}: not a picture this script knows ({", ".join([*TILES, *SPRAYS, *STRIPS])})')
            continue
        path = find(name)
        if path:
            img = Image.open(path).convert('RGB')
            side = min(img.size)
            left, top = (img.width - side) // 2, (img.height - side) // 2
            img = img.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS)
            source = os.path.relpath(path, ROOT)
        else:
            img = stand_in(name)
            source = 'a painted STAND-IN (no picture in art/src yet)'
        img = tileable(img)
        q, size = save(img, os.path.join(OUT, f'{name}.webp'))
        rq, rsize = save(relief(img, TILES[name]), os.path.join(OUT, f'{name}-relief.webp'))
        print(f'{name}: from {source}; colour q{q} {size // 1024} KB, relief q{rq} {rsize // 1024} KB')


if __name__ == '__main__':
    main()
