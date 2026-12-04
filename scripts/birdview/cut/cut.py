#!/usr/bin/env python3
"""Cut a bird out of a photograph: GrabCut from a box and hand-drawn hints, then closed-form matting in a band round
the edge for the feathers' soft outline, then the foreground's own colour estimated in that band (no background spill).

  sh fetch.sh                                     the photographs, once (they are not in the repository)
  python3 cut.py specs/kookaburra-323190593.json  needs numpy, opencv-python-headless, pymatting (PyPI)

spec.json: {
  "image": path, "out": folder, "name": "kookaburra-profile",
  "box": [x0, y0, x1, y1],                       the bird, loosely, in the original's pixels
  "outline": [[x, y], ...],                      the bird's edge traced by hand (then no GrabCut: the band decides)
  "fg": [[[x, y], ...], ...],                    polygons that are surely bird (optional)
  "bg": [[[x, y], ...], ...],                    polygons that are surely not bird: a rail, a branch (optional)
  "fgLines": [[[x, y], ...], ...], "bgLines": ..., strokes instead of polygons, "stroke" px wide (default 9)
  "band": 9,                                     half-width in px of the unknown band round the hard edge
  "bands": [{"poly": [[x, y], ...], "band": 3}], a different band inside a polygon (a hard bill: 2; loose plumes: 20)
  "iters": 6, "pad": 60, "flip": false           flip: mirror the result (the skins face left)
}
Writes <out>/<name>.png (RGBA, straight alpha, cropped to the bird plus pad), <name>-mask.png (the hard GrabCut mask),
<name>-check.jpg (the cut-out over magenta, black and white side by side, at full size) and <name>.json (the crop's
place in the original, the bird's box, the share of soft-edge pixels).
"""
import json, sys, os
import numpy as np, cv2
from pymatting import estimate_alpha_cf, estimate_foreground_ml

spec = json.load(open(sys.argv[1]))
# (a spec's own paths are read from this folder, wherever the tool is run from)
HERE = os.path.dirname(os.path.abspath(__file__))
for key in ("image", "out"):
    if not os.path.isabs(spec[key]):
        spec[key] = os.path.join(HERE, spec[key])
img = cv2.imread(spec["image"], cv2.IMREAD_COLOR)
if img is None:
    sys.exit(f"no photograph at {spec['image']}: run fetch.sh first")
H, W = img.shape[:2]
x0, y0, x1, y1 = [int(v) for v in spec["box"]]
pad = int(spec.get("pad", 60))
cx0, cy0, cx1, cy1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)
crop = img[cy0:cy1, cx0:cx1].copy()
h, w = crop.shape[:2]
off = np.array([cx0, cy0])


def polys(key):
    return [np.round(np.array(p, np.float64) - off).astype(np.int32) for p in spec.get(key, [])]


mask = np.full((h, w), cv2.GC_BGD, np.uint8)
mask[y0 - cy0 : y1 - cy0, x0 - cx0 : x1 - cx0] = cv2.GC_PR_FGD
# (the middle of the box is likely bird, its rim likely not: a start GrabCut can argue with)
stroke = int(spec.get("stroke", 9))
for p in polys("bg"):
    cv2.fillPoly(mask, [p], cv2.GC_BGD)
for p in polys("bgLines"):
    cv2.polylines(mask, [p], False, cv2.GC_BGD, stroke)
for p in polys("fg"):
    cv2.fillPoly(mask, [p], cv2.GC_FGD)
for p in polys("fgLines"):
    cv2.polylines(mask, [p], False, cv2.GC_FGD, stroke)
if spec.get("outline"):
    # a traced outline is the hard edge as it stands: GrabCut's colour models fail a cream bird on a beige blur
    hard = np.zeros((h, w), np.uint8)
    cv2.fillPoly(hard, [np.round(np.array(spec["outline"], np.float64) - off).astype(np.int32)], 1)
else:
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(crop, mask, None, bgd, fgd, int(spec.get("iters", 6)), cv2.GC_INIT_WITH_MASK)
    hard = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
# the largest piece only, and no pinholes: a bird is one thing
n, lab, stats, _ = cv2.connectedComponentsWithStats(hard, 8)
if n > 1:
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    hard = (lab == keep).astype(np.uint8)
inv = 1 - hard
n, lab, stats, _ = cv2.connectedComponentsWithStats(inv, 4)
for k in range(1, n):
    x, y, ww, hh, area = stats[k]
    if x > 0 and y > 0 and x + ww < w and y + hh < h and area < int(spec.get("hole", 400)):
        hard[lab == k] = 1
# the hand's word is final: a rail stays out, a marked patch stays in
for p in polys("bg"):
    cv2.fillPoly(hard, [p], 0)
for p in polys("fg"):
    cv2.fillPoly(hard, [p], 1)

# trimap: sure inside, sure outside, and a band between that the matting decides
band = np.full((h, w), int(spec.get("band", 9)), np.int32)
for b in spec.get("bands", []):
    m = np.zeros((h, w), np.uint8)
    cv2.fillPoly(m, [np.round(np.array(b["poly"], np.float64) - off).astype(np.int32)], 1)
    band[m > 0] = int(b["band"])
din = cv2.distanceTransform(hard, cv2.DIST_L2, 5)
dout = cv2.distanceTransform(1 - hard, cv2.DIST_L2, 5)
tri = np.full((h, w), 0.5, np.float64)
tri[din > band] = 1.0
tri[dout > band] = 0.0
# (what the hand marked as not bird is not up for discussion in the band either)
sure_bg = np.zeros((h, w), np.uint8)
for p in polys("bg"):
    cv2.fillPoly(sure_bg, [p], 1)
tri[sure_bg > 0] = 0.0
rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB).astype(np.float64) / 255.0
alpha = estimate_alpha_cf(rgb, tri)
alpha = np.clip(alpha, 0, 1)
alpha[sure_bg > 0] = 0
# (a few stray specks of matte far from the bird are not feathers)
near = cv2.dilate(hard, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(band.max()) + 3,) * 2))
alpha[near == 0] = 0
fg = estimate_foreground_ml(rgb, alpha)
out = np.dstack([np.clip(fg, 0, 1), alpha])
if spec.get("flip"):
    out = out[:, ::-1]
    hard = hard[:, ::-1]
out8 = (out * 255 + 0.5).astype(np.uint8)
os.makedirs(spec["out"], exist_ok=True)
base = os.path.join(spec["out"], spec["name"])
cv2.imwrite(base + ".png", cv2.cvtColor(out8, cv2.COLOR_RGBA2BGRA))
cv2.imwrite(base + "-mask.png", hard * 255)
a = out[..., 3:4]
tiles = [np.clip(out[..., :3] * a + np.array(c) * (1 - a), 0, 1) for c in ([1, 0, 1], [0, 0, 0], [1, 1, 1])]
check = (np.hstack(tiles) * 255 + 0.5).astype(np.uint8)
cv2.imwrite(base + "-check.jpg", cv2.cvtColor(check, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 92])
ys, xs = np.nonzero(out[..., 3] > 0.5)
soft = float(np.mean((out[..., 3] > 0.02) & (out[..., 3] < 0.98)))
meta = {
    "source": spec["image"],
    "crop": [int(cx0), int(cy0), int(cx1), int(cy1)],
    "size": [int(w), int(h)],
    "bird": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
    "flipped": bool(spec.get("flip")),
    "softShare": round(soft, 4),
}
json.dump(meta, open(base + ".json", "w"), indent=1)
print(json.dumps(meta))
