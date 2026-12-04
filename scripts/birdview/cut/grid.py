#!/usr/bin/env python3
"""grid.py image out.jpg x0 y0 x1 y1 [step] [scale]: a crop of the picture with a labelled grid in the ORIGINAL's pixels."""
import sys
from PIL import Image, ImageDraw
im = Image.open(sys.argv[1]).convert('RGB')
x0, y0, x1, y1 = map(int, sys.argv[3:7]); step = int(sys.argv[7]) if len(sys.argv) > 7 else 100; s = float(sys.argv[8]) if len(sys.argv) > 8 else 1
c = im.crop((x0, y0, x1, y1)); c = c.resize((int(c.width * s), int(c.height * s)), Image.LANCZOS); d = ImageDraw.Draw(c)
for x in range((x0 // step + 1) * step, x1, step):
    X = (x - x0) * s; d.line([(X, 0), (X, c.height)], fill=(255, 255, 0), width=1); d.text((X + 2, 2), str(x), fill=(255, 255, 0))
for y in range((y0 // step + 1) * step, y1, step):
    Y = (y - y0) * s; d.line([(0, Y), (c.width, Y)], fill=(0, 255, 255), width=1); d.text((2, Y + 2), str(y), fill=(0, 255, 255))
c.save(sys.argv[2], quality=90)
