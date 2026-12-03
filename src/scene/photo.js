// The ash forest's photographed surfaces (docs/art-brief.md): tiling pictures that scripts/tex-build.py makes into
// public/assets/tex, loaded by scene.js into two texture arrays, a layer to a picture in the order of LAYERS: its
// colour, and its relief (the surface's slope in red and green, its height in blue). W_SOLID wraps a bark round its
// trunk by angle and height; world.js tells each trunk how many times its picture goes round.
export const LAYERS = [
  'bark-ash-smooth',
  'bark-ash-stocking',
  'bark-treefern',
  'ground-litter',
];
// the metres of surface a picture covers, across and up (a layer to a picture)
export const TILE_M = [1.2, 1.2, 0.6, 1.5];
// How many times a bark's picture goes round a trunk r metres thick at its foot: a whole number, so its edges meet
export const wraps = (r, layer) =>
  Math.max(1, Math.round((2 * Math.PI * r) / TILE_M[layer]));
export const photoUrl = (name, relief) =>
  `/assets/tex/${name}${relief ? '-relief' : ''}.webp`;
