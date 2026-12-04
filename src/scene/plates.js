// ============================================================================
// plates: a bird as photographs (docs/bird-plates-brief.md)
// ============================================================================
// A plate is one bird seen square-on with nothing behind it. Here its side plate's outline is blown up into a
// rounded shape (inflate), as thick at each height as the front plate is wide there, never thicker than the part
// it belongs to is deep (a bill stays a bill); and PLATE_WGSL lays the plates back over that shape, each from its
// own side, mixed by the way a face looks. Seen from the side the bird is then the side plate itself, outline and
// all. One length of the bird is CELL_SPAN / 1.24 of a plate's cell; the cell's middle is CELL_MID over the feet.
export const CELL_SPAN = 1.24, // a cell's width and height, in the plate's units (the bird about 1 long or tall)
  CELL_MID = 0.3; // how far over the feet the cell's middle lies

// alpha: one cell's coverage, w by h bytes, 0 to 255. front: the front plate's cell, as large (or none: as deep as
// it is tall there). grid: cells across. neck: where the head turns [y, z], in units, with head: a point inside
// the head; the head's weight rides in each corner's aux, for the vertex shader to turn it.
// Returns corners (x y z, 16 bytes each with the normal and the head's weight, as math.js Mesh builds) and indices
export function inflate({ alpha, w, h, front, grid = 96, neck, head }) {
  const G = grid,
    N = G + 1,
    at = (img, u, v) => {
      // (coverage at a place of a cell, 0 to 1, between its four nearest bytes)
      const x = Math.min(Math.max(u * w - 0.5, 0), w - 1.001),
        y = Math.min(Math.max(v * h - 0.5, 0), h - 1.001),
        i = x | 0,
        j = y | 0,
        a = x - i,
        b = y - j,
        o = i + j * w;
      return (
        (img[o] * (1 - a) * (1 - b) +
          img[o + 1] * a * (1 - b) +
          img[o + w] * (1 - a) * b +
          img[o + w + 1] * a * b) /
        255
      );
    };
  // inside: where the bird is, on the grid's corners; deep: how far in from its edge, in grid cells (two sweeps)
  const inside = new Uint8Array(N * N),
    deep = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++)
      inside[i + j * N] = at(alpha, i / G, j / G) > 0.5 ? 1 : 0;
  const BIG = 1e6;
  for (let k = 0; k < N * N; k++) deep[k] = inside[k] ? BIG : 0;
  const relax = (i, j) => {
    const k = i + j * N;
    if (!inside[k]) return;
    let d = deep[k];
    for (const [di, dj, c] of [
      [-1, 0, 1],
      [1, 0, 1],
      [0, -1, 1],
      [0, 1, 1],
      [-1, -1, 1.414],
      [1, -1, 1.414],
      [-1, 1, 1.414],
      [1, 1, 1.414],
    ]) {
      const a = i + di,
        b = j + dj;
      d = Math.min(
        d,
        (a < 0 || b < 0 || a > G || b > G ? 0 : deep[a + b * N]) + c,
      );
    }
    deep[k] = d;
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) relax(i, j);
  for (let j = G; j >= 0; j--) for (let i = G; i >= 0; i--) relax(i, j);
  // How deep the part a corner belongs to is: the deepest corner of its row's run and of its column's run, the
  // lesser of the two (a bill is shallow by its column, a tail by its row)
  const part = new Float32Array(N * N).fill(BIG);
  const runs = (line) => {
    for (let a = 0; a < N; a++)
      for (let b = 0, from = 0; b <= N; b++) {
        const here = b < N && inside[line(a, b)];
        if (here) continue;
        let most = 0;
        for (let c = from; c < b; c++) most = Math.max(most, deep[line(a, c)]);
        for (let c = from; c < b; c++)
          part[line(a, c)] = Math.min(part[line(a, c)], most);
        from = b + 1;
      }
  };
  runs((a, b) => b + a * N);
  runs((a, b) => a + b * N);
  // the front plate's half width at each row of the grid, in units
  const wide = new Float32Array(N);
  for (let j = 0; j < N; j++) {
    let most = 0;
    if (front)
      for (let i = 0; i < w; i++)
        if (front[i + Math.min(((j / G) * h) | 0, h - 1) * w] > 127)
          most = Math.max(most, Math.abs((i + 0.5) / w - 0.5) * CELL_SPAN);
    wide[j] = most;
  }
  // (smoothed down the rows: the front plate's outline is not the side's, row for row)
  for (let pass = 0; pass < 2; pass++)
    for (let j = 1; j < N - 1; j++)
      wide[j] = (wide[j - 1] + 2 * wide[j] + wide[j + 1]) / 4;
  const cell = CELL_SPAN / G,
    thick = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = i + j * N;
      if (!inside[k]) continue;
      // (a round edge of radius r, flat within: r the front's half width, or the part's own depth if less)
      const d = deep[k] * cell,
        r = Math.max(
          Math.min(front ? wide[j] : BIG, part[k] * cell * 1.1),
          cell * 0.5,
        );
      thick[k] = d >= r ? r : Math.sqrt(Math.max(2 * r * d - d * d, 0));
    }
  // Each row made as wide, at its widest, as the front plate is there: seen from the front the shape's outline is
  // then the front plate's own (within bounds: the two plates never agree to the pixel)
  if (front) {
    const fit = new Float32Array(N).fill(1);
    for (let j = 0; j < N; j++) {
      let most = 0;
      for (let i = 0; i < N; i++) most = Math.max(most, thick[i + j * N]);
      if (most > cell && wide[j] > cell)
        fit[j] = Math.min(Math.max(wide[j] / most, 0.6), 2.2);
    }
    for (let pass = 0; pass < 3; pass++)
      for (let j = 1; j < N - 1; j++)
        fit[j] = (fit[j - 1] + 2 * fit[j] + fit[j + 1]) / 4;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) thick[i + j * N] *= fit[j];
  }
  // smoothed a little, so the grid does not show in the light
  for (let pass = 0; pass < 2; pass++) {
    const was = thick.slice();
    for (let j = 1; j < G; j++)
      for (let i = 1; i < G; i++) {
        const k = i + j * N;
        if (inside[k])
          thick[k] =
            was[k] * 0.4 +
            (was[k - 1] + was[k + 1] + was[k - N] + was[k + N]) * 0.15;
      }
  }
  // The mesh: each grid cell the bird touches (and one more round it, where the plate's soft edge lies) twice,
  // once each side of the middle plane. Its outer corners are thin as paper: the plate's own edge shows there
  const keep = new Uint8Array(G * G);
  for (let j = 0; j < G; j++)
    for (let i = 0; i < G; i++) {
      let any = 0;
      for (let b = Math.max(j - 1, 0); b <= Math.min(j + 2, G); b++)
        for (let a = Math.max(i - 1, 0); a <= Math.min(i + 2, G); a++)
          any |= inside[a + b * N];
      keep[i + j * G] = any;
    }
  const index = new Int32Array(N * N * 2).fill(-1),
    P = [],
    I = [];
  const corner = (i, j, side) => {
    const k = i + j * N,
      slot = k * 2 + (thick[k] > 0 && side < 0 ? 1 : 0);
    if (index[slot] < 0) {
      // (the plate's frame: z toward the bill, y up from the feet, x out of the plate toward the eye)
      const z = (0.5 - i / G) * CELL_SPAN,
        y = (0.5 - j / G) * CELL_SPAN + CELL_MID,
        dz =
          (thick[Math.min(i + 1, G) + j * N] -
            thick[Math.max(i - 1, 0) + j * N]) /
          (2 * cell),
        dy =
          (thick[i + Math.min(j + 1, G) * N] -
            thick[i + Math.max(j - 1, 0) * N]) /
          (2 * cell);
      let turn = 0;
      if (neck && head) {
        // (how far past the neck toward the head, eased over a tenth of a length)
        const hy = head[0] - neck[0],
          hz = head[1] - neck[1],
          hl = Math.hypot(hy, hz) || 1,
          along = ((y - neck[0]) * hy + (z - neck[1]) * hz) / hl;
        turn = Math.min(Math.max(along / 0.1 + 0.5, 0), 1);
      }
      index[slot] = P.length / 7;
      // (the slopes are over i and j: i runs against z, j against y)
      P.push(side * thick[k], y, z, side, dy * 1, dz * 1, turn);
    }
    return index[slot];
  };
  for (let j = 0; j < G; j++)
    for (let i = 0; i < G; i++) {
      if (!keep[i + j * G]) continue;
      for (const side of [1, -1]) {
        const a = corner(i, j, side),
          b = corner(i + 1, j, side),
          c = corner(i + 1, j + 1, side),
          d = corner(i, j + 1, side);
        // (wound so each side faces out)
        if (side > 0) I.push(a, b, c, a, c, d);
        else I.push(a, c, b, a, d, c);
      }
    }
  // Each corner's normal from the faces that meet at it (not from the thickness's slope: along the bird's leading
  // and trailing edges, where the two sides meet, the faces look forward or back, and must take those plates)
  const n = P.length / 7,
    Nn = new Float32Array(n * 3);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 7, I[t + 1] * 7, I[t + 2] * 7],
      ux = P[b] - P[a],
      uy = P[b + 1] - P[a + 1],
      uz = P[b + 2] - P[a + 2],
      vx = P[c] - P[a],
      vy = P[c + 1] - P[a + 1],
      vz = P[c + 2] - P[a + 2],
      // (wound so that this points out of the shape: the side toward +x was wound facing it)
      nx = uz * vy - uy * vz,
      ny = ux * vz - uz * vx,
      nz = uy * vx - ux * vy;
    for (const k of [I[t], I[t + 1], I[t + 2]]) {
      Nn[k * 3] += nx;
      Nn[k * 3 + 1] += ny;
      Nn[k * 3 + 2] += nz;
    }
  }
  const vb = new ArrayBuffer(n * 16),
    f = new Float32Array(vb),
    s = new Int8Array(vb);
  for (let k = 0; k < n; k++) {
    const o = k * 7,
      nx = Nn[k * 3],
      ny = Nn[k * 3 + 1],
      nz = Nn[k * 3 + 2],
      l = Math.hypot(nx, ny, nz) || 1;
    f.set([P[o], P[o + 1], P[o + 2]], k * 4);
    s.set(
      [
        Math.round((nx / l) * 127),
        Math.round((ny / l) * 127),
        Math.round((nz / l) * 127),
        Math.round(P[o + 6] * 127),
      ],
      k * 16 + 12,
    );
  }
  return { vb, ib: new Uint32Array(I), nv: n };
}

// The plates laid back over the shape. p: a place on the bird in the plate's frame; n: the way its face looks
// there; v: the way from there to the eye; cells: how many cells in a row of the sheet, this bird's row, how many rows, and whether it has a top
// plate; the cells in the order side, front, back, top. tP, sP: the sheet (colour, coverage in alpha) and its
// sampler. Returns the colour and the coverage: seen from the side, the bird's outline is the photograph's
export const PLATE_WGSL = /*wgsl*/ `
fn plateUV(k: i32, p: vec3f) -> vec2f {
  let s = ${CELL_SPAN};
  if (k == 1) { return vec2f(.5 + p.x / s, .5 - (p.y - ${CELL_MID}) / s); }
  if (k == 2) { return vec2f(.5 - p.x / s, .5 - (p.y - ${CELL_MID}) / s); }
  if (k == 3) { return vec2f(.5 - p.z / s, .5 + p.x / s); }
  return vec2f(.5 - p.z / s, .5 - (p.y - ${CELL_MID}) / s);
}
fn plateAt(k: i32, p: vec3f, cells: vec4f) -> vec4f {
  // (the cells lie in a row; cells.x: how many, cells.y: this bird's row in the sheet, cells.z: rows)
  let uv = clamp(plateUV(k, p), vec2f(.004), vec2f(.996));
  return textureSampleLevel(tP, sP, vec2f((f32(k) + uv.x) / cells.x, (cells.y + uv.y) / cells.z), 0.);
}
fn plateC(p: vec3f, n: vec3f, v: vec3f, cells: vec4f) -> vec4f {
  let side = plateAt(0, p, cells);
  // each plate by how squarely the face looks its way, the side plate the default wherever the others are blank
  let wf = pow(max(n.z, 0.), 3.); let wb = pow(max(-n.z, 0.), 3.); let wt = pow(max(n.y, 0.), 4.) * cells.w;
  let fr = plateAt(1, p, cells); let bk = plateAt(2, p, cells); let tp = plateAt(3, p, cells);
  // (rim: the paper-thin edge round the shape, in the plate's own plane. Seen from the side it takes the side
  // plate alone, so that plate's soft outline is the bird's; seen from the front or behind (v: the way to the
  // eye, in the plate's frame) it is the bird's leading or trailing edge, and closes the shape)
  let rim = ss(.012, .003, abs(p.x)) * ss(.3, .7, abs(v.x));
  let ws = pow(abs(n.x), 2.) + .02 + rim * 8.;
  var c = side.rgb * ws; var w = ws;
  c += fr.rgb * wf * fr.a; w += wf * fr.a;
  c += bk.rgb * wb * bk.a; w += wb * bk.a;
  c += tp.rgb * wt * tp.a; w += wt * tp.a;
  // (its coverage likewise: a face turned to the front is cut by the front plate's outline, not the side's, whose
  // edge runs down the middle of the breast there)
  return vec4f(c / w, (side.a * ws + fr.a * wf + bk.a * wb + tp.a * wt) / (ws + wf + wb + wt));
}
`;
