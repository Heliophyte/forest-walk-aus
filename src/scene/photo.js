// The ash forest's photographs (docs/art-brief.md), which scripts/tex-build.py makes into public/assets/tex.
// Tiling surfaces: loaded by scene.js into two texture arrays, a layer to a picture in the order of LAYERS: its
// colour, and its relief (the surface's slope in red and green, its height in blue). W_SOLID wraps a bark round its
// trunk by angle and height; world.js tells each trunk how many times its picture goes round.
// Cut-outs (below): leafy sprays, laid into cells of the foliage atlas, and long strips with a texture of their own.
import { HIGH } from './quality.js';

export const LAYERS = [
  'bark-ash-smooth',
  'bark-ash-stocking',
  'bark-treefern',
  'ground-litter',
  'ground-litter-2',
  'ground-track',
  'ground-streambed',
  'rock-mossy',
];
// the metres of surface a picture covers, across and up (a layer to a picture). The floor has two, the second
// laid turned over the first and the two swapped by a slow noise, so neither's repeat shows (W_SOLID); the
// track's earth (5) is laid as the floor is, the creek's bed (6) by the place under the water, the rock (7) on
// each stone from three sides
export const TILE_M = [1.2, 1.2, 0.6, 1.5, 1.5, 1.5, 1, 1];
// How many times a bark's picture goes round a trunk r metres thick at its foot: a whole number, so its edges meet
export const wraps = (r, layer) =>
  Math.max(1, Math.round((2 * Math.PI * r) / TILE_M[layer]));
export const photoUrl = (name, relief) =>
  `/assets/tex/${name}${relief ? '-relief' : ''}.webp`;

// The sprays: one sheet laid out as the foliage atlas's first layer, a photographed branch tip in each of these
// cells, its cut stem at the cell's foot (tex-build.py SPRAYS mirrors them): 10 and 15 a shrub, 11 a wattle in leaf
// and 14 one in flower, 12 and 13 a gum. Each file comes as colour and, '-cut', its outline as a distance field
// (the atlas's alpha)
export const SPRAY_CELLS = [10, 11, 12, 13, 14, 15];
// The strips: long cut-outs, root at the top, a layer each of their own texture, four times as long as wide: two
// tree fern fronds, a dead one, a ground fern's, four ribbons of shed bark side by side, a second ground fern's
export const STRIPS = [
  'frond-treefern',
  'frond-treefern-2',
  'frond-treefern-dead',
  'frond-ground',
  'bark-ribbons',
  'frond-ground-2',
];
// a strip's texels across (four times that along): what its layer holds at this tier
export const STRIP_PX = HIGH ? 512 : 256;
// how wide a piece of each strip is to its length, as tex-build.py prints it: world.js cuts its card to that
export const STRIP_WIDE = [0.386, 0.37, 0.351, 0.227, 0.173, 0.227];
export const cutUrl = (name, cut) =>
  `/assets/tex/${name}${cut ? '-cut' : ''}.webp`;
