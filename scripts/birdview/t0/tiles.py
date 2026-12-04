#!/usr/bin/env python3
"""The blind test's tiles (proof step T0): cut-out photographs of birds, half of them drawn as they are and half put
through the 3D path (t0.html: the photograph on its own inflated outline, turned a few degrees), all set on the same
kind of limb before the same kind of blurred forest, through the same mist, blur and grain.

  python3 tiles.py plan birds.json work/ --seed 11 --size 200    sheets and jobs for the renders, the plan
  BIRDVIEW_PORT=5181 BIRDVIEW_SCRATCH=$PWD node ../serve.cjs &   the viewer's server, this folder as its scratch
  xvfb-run -a node shoot_t0.cjs work/jobs-200.json work/r200     the renders, through t0.html
  python3 tiles.py make birds.json work/ --size 200              the tiles, the two sheets, the pairs, the key
(work/ must be a folder inside this one: the sheets are written beside it, where the server finds them. Needs numpy
and Pillow. The cut-outs come from ../cut. Sheet B draws the birds sheet A showed as taken.)

manifest.json: { "backdrops": [image paths], "bark": path, "birds": [{ "id", "png" (RGBA cut-out), "perch": { "x0",
"x1", "y", "angle_deg", "thickness_px" } in the PNG's pixels, "feet_visible", "credit" }] }
"""
import json, sys, os, math, random
import numpy as np
from PIL import Image, ImageFilter

CELL = 1024  # a sheet's one square cell
SPAN, MID = 1.24, 0.3  # src/scene/plates.js CELL_SPAN and CELL_MID: the cell's size and middle, in the plate's units
FILL = 0.86  # the bird's larger side, as a share of the cell
OFFS = [0, 5, -8, 10, -12, 15]  # degrees off the photograph's own direction, one per rendered tile


def lin(a):
    a = np.asarray(a, np.float64) / 255.0
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def enc(l):
    l = np.clip(l, 0, 1)
    return np.where(l <= 0.0031308, l * 12.92, 1.055 * l ** (1 / 2.4) - 0.055)


def load_bird(b):
    im = Image.open(b["png"]).convert("RGBA")
    a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 127)
    return im, (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)


def cell_of(b):
    """The cut-out in its cell, and where a point of the PNG lands in it: cell px = png px * s + (ox, oy)."""
    im, (x0, y0, x1, y1) = load_bird(b)
    s = FILL * CELL / max(x1 - x0, y1 - y0)
    w, h = round(im.width * s), round(im.height * s)
    # (premultiplied through the resize, or the surround's colour leaks into the edge)
    arr = np.asarray(im).astype(np.float64) / 255
    pm = np.dstack([arr[..., :3] * arr[..., 3:], arr[..., 3]])
    small = np.dstack([np.asarray(Image.fromarray(pm[..., c].astype(np.float32), "F").resize((w, h), Image.LANCZOS)) for c in range(4)])
    al = np.clip(small[..., 3:], 0, 1)
    rgb = np.where(al > 1e-3, small[..., :3] / np.maximum(al, 1e-3), 0)
    ox = round(CELL / 2 - (x0 + x1) / 2 * s)
    oy = round(CELL / 2 - (y0 + y1) / 2 * s)
    cell = np.zeros((CELL, CELL, 4))
    X0, Y0 = max(ox, 0), max(oy, 0)
    X1, Y1 = min(ox + w, CELL), min(oy + h, CELL)
    cell[Y0:Y1, X0:X1] = np.dstack([np.clip(rgb, 0, 1), al])[Y0 - oy : Y1 - oy, X0 - ox : X1 - ox]
    return cell, s, ox, oy, (x0, y0, x1, y1)


def layout(b, box, N, rnd):
    """Where the bird goes in a tile of N px: its height there, and where its perch point lands."""
    x0, y0, x1, y1 = box
    hb = N * rnd.uniform(0.66, 0.76)  # the bird's height in the tile
    k = hb / (y1 - y0)  # tile px per PNG px
    p = b["perch"]
    px, py = (p["x0"] + p["x1"]) / 2, p["y"]
    # the bird's box centred, nudged; the perch point follows from it
    cx = N / 2 + rnd.uniform(-0.04, 0.04) * N
    top = (N - hb) * rnd.uniform(0.35, 0.5)
    tx = cx + (px - (x0 + x1) / 2) * k
    ty = top + (py - y0) * k
    return {"k": k, "tx": tx, "ty": ty, "hb": hb}


def plan(man, work, seed, N):
    rnd = random.Random(seed)
    birds = man["birds"]
    ids = [b["id"] for b in birds]
    order = ids[:]
    rnd.shuffle(order)
    half = len(order) // 2
    # sheet A: the first half rendered; sheet B: the other half (so every photograph is seen once each way)
    roles = {"A": {i: ("render" if n < half else "real") for n, i in enumerate(order)}, "B": {i: ("real" if n < half else "render") for n, i in enumerate(order)}}
    jobs, tiles = [], []
    for sheet in "AB":
        offs = OFFS[:]
        rnd.shuffle(offs)
        seq = ids[:]
        rnd.shuffle(seq)
        for pos, i in enumerate(seq):
            b = next(x for x in birds if x["id"] == i)
            cell, s, ox, oy, box = cell_of(b)
            sheet_png = f"sheet-{i}.png"
            if not os.path.exists(os.path.join(work, "..", sheet_png)):
                Image.fromarray((np.dstack([cell[..., :3], cell[..., 3]]) * 255 + 0.5).astype(np.uint8), "RGBA").save(os.path.join(work, "..", sheet_png))
            lay = layout(b, box, N, rnd)
            t = {"sheet": sheet, "pos": pos + 1, "id": i, "role": roles[sheet][i], "lay": lay, "backdrop": rnd.randrange(10**6), "grain": rnd.randrange(10**6)}
            if t["role"] == "render":
                off = offs.pop()
                t["off"] = off
                # the camera: tile px per plate unit, and the plate point that sits at the tile's middle
                ppu = lay["k"] / s * CELL / SPAN
                p = b["perch"]
                cxp, cyp = (p["x0"] + p["x1"]) / 2 * s + ox, p["y"] * s + oy  # the perch point in the cell
                zc, yc = (0.5 - cxp / CELL) * SPAN, MID + (0.5 - cyp / CELL) * SPAN
                az, ay = zc + (lay["tx"] - N / 2) / ppu, yc + (lay["ty"] - N / 2) / ppu
                name = f"{sheet}-{i}"
                jobs.append({"name": name, "sheet": sheet_png, "yaw": 90 + off, "up": 0, "half": N / (2 * ppu), "ay": ay, "az": az, "size": N, "light": 0.3, "aa": 4})
                jobs.append({"name": name + "-aa1", "sheet": sheet_png, "yaw": 90 + off, "up": 0, "half": N / (2 * ppu), "ay": ay, "az": az, "size": N, "light": 0.3, "aa": 1})
                t["render"] = name
            tiles.append(t)
    json.dump(jobs, open(os.path.join(work, f"jobs-{N}.json"), "w"), indent=1)
    json.dump({"seed": seed, "size": N, "tiles": tiles}, open(os.path.join(work, f"plan-{N}.json"), "w"), indent=1)
    print(len(jobs), "render jobs,", len(tiles), "tiles")


def backdrop(man, N, seed):
    rnd = random.Random(seed)
    src = Image.open(rnd.choice(man["backdrops"])).convert("RGB")
    # a far piece of the forest, thrown well out of focus by a long lens
    w = rnd.uniform(0.18, 0.3) * src.width
    x = rnd.uniform(0, src.width - w)
    y = rnd.uniform(0.02, 0.45) * src.height
    y = min(y, src.height - w)
    c = src.crop((int(x), int(y), int(x + w), int(y + w))).resize((N, N), Image.BICUBIC).filter(ImageFilter.GaussianBlur(N * 0.06))
    return lin(np.asarray(c))


def limb(man, N, t, b, seed):
    """A limb through the perch point: premultiplied linear RGBA, bark from the app's own picture."""
    rnd = random.Random(seed)
    lay, p = t["lay"], b["perch"]
    ang = math.radians(max(-35, min(35, p.get("angle_deg", 0))))
    thick = max(0.075 * lay["hb"], (p.get("thickness_px") or 0) * lay["k"] * 0.9)
    thick = min(thick, 0.22 * lay["hb"])
    bark = Image.open(man["bark"]).convert("RGB")
    S = 4  # drawn larger and brought down, for a clean edge
    yy, xx = np.mgrid[0 : N * S, 0 : N * S].astype(np.float64) / S
    # along and across the limb, from the perch point (the limb's top passes through it)
    dx, dy = xx - lay["tx"], yy - lay["ty"]
    along = dx * math.cos(ang) - dy * math.sin(ang)
    across = dx * math.sin(ang) + dy * math.cos(ang)  # 0 at the top edge, thick at the bottom
    taper = 1 + 0.0012 * along  # a little thicker one way
    r = thick * taper / 2
    v = (across - r) / np.maximum(r, 1e-6)  # -1 top, 1 bottom
    cover = np.clip((1 - np.abs(v)) * r * S + 0.5, 0, 1)
    bw, bh = bark.size
    u0 = rnd.uniform(0, bw)
    tex = lin(np.asarray(bark))[(np.arcsin(np.clip(v, -1, 1)) / math.pi * 0.5 * bh * 0.35 + bh / 2).astype(int) % bh, ((along * 3.2 + u0).astype(int)) % bw]
    # lit from the sky: the top pale, the underside dark
    shade = 0.5 + 0.55 * np.sqrt(np.clip(1 - v * v, 0, 1)) * (0.6 - 0.4 * v)
    rgb = tex * shade[..., None] * 0.9
    pm = np.dstack([rgb * cover[..., None], cover])
    small = pm.reshape(N, S, N, S, 4).mean(axis=(1, 3))
    return small


def over(dst, src):
    """Premultiplied src over dst (linear RGB)."""
    return src[..., :3] + dst * (1 - src[..., 3:4])


def bird_real(b, t, N):
    im, box = load_bird(b)
    lay = t["lay"]
    k = lay["k"]
    arr = np.asarray(im).astype(np.float64) / 255
    pm = np.dstack([lin(arr[..., :3] * 255) * arr[..., 3:], arr[..., 3]])
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
    small = np.dstack([np.asarray(Image.fromarray(pm[..., c].astype(np.float32), "F").resize((w, h), Image.LANCZOS)) for c in range(4)])
    small[..., 3] = np.clip(small[..., 3], 0, 1)
    small[..., :3] = np.clip(small[..., :3], 0, None)
    p = b["perch"]
    ox, oy = round(lay["tx"] - (p["x0"] + p["x1"]) / 2 * k), round(lay["ty"] - p["y"] * k)
    out = np.zeros((N, N, 4))
    X0, Y0, X1, Y1 = max(ox, 0), max(oy, 0), min(ox + w, N), min(oy + h, N)
    out[Y0:Y1, X0:X1] = small[Y0 - oy : Y1 - oy, X0 - ox : X1 - ox]
    return out


def bird_render(work, t, N, aa1=False):
    raw = np.fromfile(os.path.join(work, f"r{N}", t["render"] + ("-aa1" if aa1 else "") + ".rgba"), np.uint8).reshape(N, N, 4).astype(np.float64) / 255
    a = raw[..., 3:4]
    # (the renderer writes sRGB values times coverage: back to linear light times coverage)
    rgb = np.where(a > 1e-3, raw[..., :3] / np.maximum(a, 1e-3), 0)
    return np.dstack([lin(rgb * 255) * a, a[..., 0]])


def tone(pm, target=0.2):
    """Every bird to a like exposure: its mean linear luminance to the target, gently."""
    a = pm[..., 3]
    lum = (pm[..., :3] @ np.array([0.2126, 0.7152, 0.0722]))
    m = lum.sum() / max(a.sum(), 1e-6)
    g = min(1.6, max(0.6, target / max(m, 1e-4))) ** 0.7
    out = pm.copy()
    out[..., :3] *= g
    return out


def finish(rgb, N, seed, fog=0.14):
    rng = np.random.default_rng(seed)
    mist = np.array([0.62, 0.66, 0.66])  # the ash forest's morning mist, linear
    rgb = rgb * (1 - fog) + mist * fog
    img = Image.fromarray((enc(rgb) * 255 + 0.5).astype(np.uint8)).filter(ImageFilter.GaussianBlur(N / 200 * 0.35))
    a = np.asarray(img).astype(np.float64) / 255
    g = rng.normal(0, 0.011, (N, N, 1)) + rng.normal(0, 0.004, (N, N, 3))
    return Image.fromarray((np.clip(a + g, 0, 1) * 255 + 0.5).astype(np.uint8))


def tile(man, work, t, N, role=None, aa1=False):
    b = next(x for x in man["birds"] if x["id"] == t["id"])
    role = role or t["role"]
    bg = backdrop(man, N, t["backdrop"])
    lb = limb(man, N, t, b, t["backdrop"] + 1)
    bird = tone(bird_render(work, t, N, aa1) if role == "render" else bird_real(b, t, N))
    rgb = over(bg, lb)
    rgb = over(rgb, bird)
    if not b.get("feet_visible", True):
        # the feet were hidden by the real perch: the limb's top edge covers the cut where they would be
        top = lb.copy()
        yy = np.mgrid[0:N, 0:N][0]
        keep = (yy > t["lay"]["ty"] - 0.012 * t["lay"]["hb"])
        top *= keep[..., None]
        rgb = over(rgb, top)
    return finish(rgb, N, t["grain"])


def make(man, work, N):
    pl = json.load(open(os.path.join(work, f"plan-{N}.json")))
    out = os.path.join(work, f"tiles-{N}")
    os.makedirs(out, exist_ok=True)
    key = {}
    for sheet in "AB":
        ts = sorted([t for t in pl["tiles"] if t["sheet"] == sheet], key=lambda t: t["pos"])
        cols, gap = 4, 8
        rows = math.ceil(len(ts) / cols)
        sh = Image.new("RGB", (cols * N + (cols + 1) * gap, rows * N + (rows + 1) * gap), (24, 24, 24))
        for n, t in enumerate(ts):
            im = tile(man, work, t, N)
            im.save(os.path.join(out, f"{sheet}{t['pos']:02d}.png"))
            sh.paste(im, (gap + (n % cols) * (N + gap), gap + (n // cols) * (N + gap)))
            key[f"{sheet}{t['pos']:02d}"] = {"id": t["id"], "role": t["role"], "off": t.get("off")}
        sh.save(os.path.join(out, f"sheet-{sheet}.png"))
    # the pairs: each rendered tile beside the same photograph drawn as it is, same place, same backdrop, same grain
    ps = [t for t in pl["tiles"] if t["role"] == "render"]
    for t in ps:
        tile(man, work, t, N, "real").save(os.path.join(out, f"pair-{t['sheet']}{t['pos']:02d}-real.png"))
        tile(man, work, t, N, "render", aa1=True).save(os.path.join(out, f"pair-{t['sheet']}{t['pos']:02d}-aa1.png"))
    json.dump(key, open(os.path.join(out, "key.json"), "w"), indent=1)
    print("made", len(key), "tiles in", out)


if __name__ == "__main__":
    cmd, manp, work = sys.argv[1:4]
    opt = dict(zip(sys.argv[4::2], sys.argv[5::2]))
    man = json.load(open(manp))
    # (the manifest's own paths are read from its folder)
    here = os.path.dirname(os.path.abspath(manp))
    fix = lambda p: p if os.path.isabs(p) else os.path.normpath(os.path.join(here, p))
    man["backdrops"] = [fix(p) for p in man["backdrops"]]
    man["bark"] = fix(man["bark"])
    for b in man["birds"]:
        b["png"] = fix(b["png"])
    N = int(opt.get("--size", 200))
    os.makedirs(work, exist_ok=True)
    if cmd == "plan":
        plan(man, work, int(opt.get("--seed", 7)), N)
    else:
        make(man, work, N)
