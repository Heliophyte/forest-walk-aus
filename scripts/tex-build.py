#!/usr/bin/env python3
"""Turns source pictures into the textures the ash forest ships (docs/art-brief.md). Not part of the tik.

    python3 scripts/tex-build.py            # every picture
    python3 scripts/tex-build.py bark-ash-smooth ground-litter

For each tiling picture NAME it reads art/src/NAME.(png|jpg|jpeg|webp), or, where there is none yet, paints a rough
stand-in (and says so), and writes public/assets/tex/NAME.webp (colour, made to tile) and NAME-relief.webp (the
surface's slope in red and green, its height in blue, worked out from the colour: a photograph carries no depth).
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


def main():
    os.makedirs(OUT, exist_ok=True)
    names = sys.argv[1:] or list(TILES)
    for name in names:
        if name not in TILES:
            print(f'{name}: not a picture this script knows ({", ".join(TILES)})')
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
