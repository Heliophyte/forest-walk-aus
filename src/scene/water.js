// ============================================================================
// the running water: where the creek and the brook go, how wide and how high they run, the mesh of their surface
// ============================================================================
// Order matters. scene.js takes the places to measure the ground at (probes), has the GPU work out their heights
// (W_LEVEL), and hands them to bake(): only then is it known how high each stream runs. bake() fills the field the
// terrain is cut by (W_DENS), that creekAt reads for everything placed afterwards, and that the shaders wet by (tS).
import {
  clamp,
  fbm,
  floor,
  hypot,
  ihash,
  lakeD,
  max,
  min,
  mix,
  NX,
  OX,
  OZ,
  PI,
  round,
  sin,
  sstep,
  VS,
} from './math.js';

// A course: its bends (x, z) from its head to the lake, its mean half width, how far its line wanders off the bends,
// where a pool must end in a fall (falls), where it must keep to its bends (pins: the trail's crossings), and where
// it is held wide (a pool) or narrow: x, z, radius, times the width. The creek comes down from the hills; the brook crosses the trail a few steps from where
// the walk starts, again on its way back, then runs through the meadow
const COURSES = [
  {
    pts: [
      [-132, -44],
      [-104, -24],
      [-78, -8],
      [-52, -2],
      [-30, 10],
      [-15.9, 18.5],
      [-4, 25],
      [8, 30],
      [16, 35.6],
      [24, 41],
      [31, 46],
    ],
    half: 1.25,
    wander: 1.2,
    falls: [],
    pins: [
      [-15.9, 18.5],
      [16, 35.6],
    ],
    hold: [
      [-15.9, 18.5, 5, 0.75],
      [-6.5, 23.5, 5, 1.8],
      [16, 35.6, 5, 0.8],
      [-27, 12, 5, 1.7],
    ],
  },
  {
    pts: [
      [-104, 100],
      [-92, 95.5],
      [-82, 91.5],
      [-74, 88.6],
      [-68, 86.8],
      [-64.6, 87.1],
      [-61.5, 88.5],
      [-58.2, 90],
      [-54, 91],
      [-48.5, 88.6],
      [-43.5, 83],
      [-39.5, 79.4],
      [-33.45, 82.2],
      [-27.5, 85],
      [-19, 84.5],
      [-7, 88],
      [7, 85.5],
      [19, 87.5],
      [30, 84.5],
      [37, 84],
    ],
    half: 0.7,
    wander: 0.7,
    // (it crosses the trail 8 m from where the walk starts, in a wide dark pool under and beside the bridge, with
    // a fall just above it: from the first frame water has to show left and right of the bridge)
    falls: [[-64.6, 87.1]],
    pins: [
      [-61.5, 88.5],
      [-33.45, 82.2],
    ],
    hold: [
      [-61.5, 88.5, 7, 3.1],
      [-43.5, 83.2, 4, 1.7],
      [-33.45, 82.2, 3, 0.75],
      [-7, 88, 6, 1.8],
    ],
  },
];
const DS = 0.75; // metres between the samples of a course
const MARGIN = 0.45; // how far the surface's mesh reaches past the water's edge, into the bank
const CUT = 0.36; // how far under the ground beside it a stream runs
// the field: SN cells a side over the whole world (as the terrain's own grid), exact out to REACH metres from a
// stream; beyond it FAR. W_DENS stops shaping the ground before REACH
export const SN = NX,
  FAR = 40;
const SW = VS,
  REACH = 27;

// the samples of every course, one after another: place, the way it runs (unit), half width, metres from its head
const X = [],
  Z = [],
  TX = [],
  TZ = [],
  HW = [],
  SA = [];
// A stream comes down in pools a few metres long, each ending in a short fall into the next: dark level water,
// then white over the drop. Per sample: the last sample of its pool, and how far through that fall it is (0 in
// the pool, 1 at its foot)
const PEND = [],
  FALL = [];
const FIRST = []; // where each course's samples begin; one more entry than there are courses
for (let c = 0; c < COURSES.length; c++) {
  const { pts, half, wander, pins, hold, falls } = COURSES[c],
    n = pts.length,
    px = [],
    pz = [];
  for (let i = 0; i < n - 1; i++) {
    const a = pts[max(i - 1, 0)],
      p = pts[i],
      q = pts[i + 1],
      d = pts[min(i + 2, n - 1)],
      steps = Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / DS);
    const cr = (k, u) =>
      0.5 *
      (2 * p[k] +
        (q[k] - a[k]) * u +
        (2 * a[k] - 5 * p[k] + 4 * q[k] - d[k]) * u * u +
        (3 * p[k] - a[k] - 3 * q[k] + d[k]) * u * u * u);
    for (let s = 0; s < steps; s++) {
      px.push(cr(0, s / steps));
      pz.push(cr(1, s / steps));
    }
  }
  // it wanders off its bends by a noise along its length, except by the pins
  let m = px.length,
    along = 0;
  const ox = [],
    oz = [];
  for (let i = 0; i < m; i++) {
    const j0 = max(i - 1, 0),
      j1 = min(i + 1, m - 1),
      l = hypot(px[j1] - px[j0], pz[j1] - pz[j0]) || 1;
    if (i) along += hypot(px[i] - px[i - 1], pz[i] - pz[i - 1]);
    let free = 1;
    for (const p of pins)
      free = min(free, sstep(3, 10, hypot(px[i] - p[0], pz[i] - p[1])));
    const off =
      wander *
      free *
      clamp((fbm(along * 0.06, c * 7.3 + 1.7, 2.1, 2) - 0.5) * 4.5, -1, 1);
    ox.push(px[i] - ((pz[j1] - pz[j0]) / l) * off);
    oz.push(pz[i] + ((px[j1] - px[j0]) / l) * off);
  }
  // stop a little way into the lake
  for (let i = 0; i < m; i++)
    if (lakeD(ox[i], oz[i]) < -2.5) {
      m = i;
      break;
    }
  FIRST.push(X.length);
  const inPool = []; // where in its pool a sample is, 0 at its head to 1 at its end
  const forced = falls.map((f) => {
    let at = 0;
    for (let i = 1; i < m; i++)
      if (
        hypot(ox[i] - f[0], oz[i] - f[1]) < hypot(ox[at] - f[0], oz[at] - f[1])
      )
        at = i;
    return at;
  });
  for (let i0 = 0; i0 < m;) {
    // (the brook in short steps of a hand or two, the creek in longer pools and bigger drops)
    let end =
      min(
        i0 +
          max(
            round(
              (c ? 3 + 3.5 * ihash(i0, c, 7) : 5.5 + 7 * ihash(i0, c, 7)) / DS,
            ),
            4,
          ),
        m,
      ) - 1;
    for (const f of forced) if (f > i0 && f <= end + 3) end = min(f, m - 1);
    const fall = (c ? 1 : 2) + (ihash(i0, c, 11) < 0.4 ? 1 : 0);
    for (let k = i0; k <= end; k++) {
      PEND.push(X.length + end);
      FALL.push(end - k < fall ? (fall - (end - k)) / fall : 0);
      inPool.push((k - i0) / max(end - i0, 1));
    }
    i0 = end + 1;
  }
  along = 0;
  for (let i = 0; i < m; i++) {
    const j0 = max(i - 2, 0),
      j1 = min(i + 2, m - 1),
      l = hypot(ox[j1] - ox[j0], oz[j1] - oz[j0]) || 1;
    if (i) along += hypot(ox[i] - ox[i - 1], oz[i] - oz[i - 1]);
    // its width swells and narrows by another noise, and is held where a pool or a narrow is wanted
    // (and by its pools: widest in the middle of one, narrow over the fall at its end)
    let hw =
      half *
      Math.exp(
        0.5 *
          clamp((fbm(along * 0.05, c * 3.1 + 9.2, 0.4, 2) - 0.5) * 4.5, -1, 1),
      ) *
      mix(0.72, 1.28, sin(PI * Math.sqrt(inPool[i])));
    for (const h of hold)
      hw = mix(
        hw,
        half * h[3],
        sstep(h[2], h[2] * 0.35, hypot(ox[i] - h[0], oz[i] - h[1])),
      );
    X.push(ox[i]);
    Z.push(oz[i]);
    TX.push((ox[j1] - ox[j0]) / l);
    TZ.push((oz[j1] - oz[j0]) / l);
    SA.push(along);
    HW.push(clamp(hw * mix(0.5, 1, sstep(0, 12, along)), 0.45, 3.2)); // (nothing narrower than the terrain's grid can carve)
  }
}
FIRST.push(X.length);
const N = X.length;
// what bake() works out: each sample's water level, how white it runs there (how steeply it falls, metres a
// metre, carried a metre or two on downstream of a fall) and its surface's own slope there
const LV = new Float32Array(N),
  STEEP = new Float32Array(N),
  SLOPE = new Float32Array(N);

// The places to measure the ground at, x z pairs: every sample's middle and both its banks
export function probes() {
  const a = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) {
    const r = HW[i] + 1.1;
    a.set(
      [
        X[i],
        Z[i],
        X[i] - TZ[i] * r,
        Z[i] + TX[i] * r,
        X[i] + TZ[i] * r,
        Z[i] - TX[i] * r,
      ],
      i * 6,
    );
  }
  return a;
}

// the field, per cell: metres to the nearest water's edge (below 0 in the water), its level there, its half width
let FE = null,
  FL = null,
  FH = null;
// float to half float (for the rg16float texture; values here are far from the ends of its range)
const F32 = new Float32Array(1),
  U32 = new Uint32Array(F32.buffer);
export const half16 = (v) => {
  F32[0] = v;
  const x = U32[0],
    e = ((x >>> 23) & 255) - 112;
  return (
    ((x >>> 16) & 0x8000) |
    (e <= 0 ? 0 : e >= 31 ? 0x7c00 : (e << 10) | ((x >>> 13) & 0x3ff))
  );
};

// heights: the ground at probes(). Returns field (edge and level interleaved, for W_DENS), half (the same as half
// floats, for the texture tS) and the surface's mesh, vb and ib (below)
export function bake(heights) {
  for (let c = 0; c < COURSES.length; c++) {
    const a = FIRST[c],
      b = FIRST[c + 1],
      gr = new Float32Array(b - a);
    for (let i = a; i < b; i++)
      gr[i - a] = min(heights[i * 3], heights[i * 3 + 1], heights[i * 3 + 2]);
    // It runs CUT under the ground beside it (evened out over a few metres), never uphill: downstream it takes the
    // lowest it has reached, so it cuts through a rise instead of climbing it. Then no fall steeper than 0.28
    for (let i = a; i < b; i++) {
      let s = 0,
        n = 0;
      for (let j = max(i - 4, a); j <= min(i + 4, b - 1); j++) {
        s += gr[j - a];
        n++;
      }
      LV[i] = s / n - CUT;
    }
    for (let i = a + 1; i < b; i++) LV[i] = min(LV[i], LV[i - 1] - 0.002);
    for (let i = b - 2; i >= a; i--) LV[i] = min(LV[i], LV[i + 1] + 0.28 * DS);
    // That is the highest it may run. Each pool lies level at the lowest of it (its own end, rising a hair
    // upstream), and falls to the next pool's level over its last samples
    const top = LV.slice(a, b),
      pool = (i) => top[PEND[i] - a] + 0.002 * (PEND[i] - i);
    // A drop of more than a hand is no step: it comes down as a cascade, a metre of run to every 30 cm of fall,
    // so the fall of a pool begins further up it the more it has to fall (but leaves the pool its upper third)
    for (let i0 = a; i0 < b;) {
      const end = PEND[i0];
      if (end + 1 < b) {
        const need = min(
          max(Math.ceil((pool(end) - pool(end + 1)) / (0.3 * DS)), 1),
          max(floor((end - i0) * 0.66), 1),
        );
        for (let k = i0; k <= end; k++)
          FALL[k] = max(
            FALL[k],
            end - k < need ? (need - (end - k)) / need : 0,
          );
      }
      i0 = end + 1;
    }
    for (let i = a; i < b; i++)
      LV[i] =
        FALL[i] && PEND[i] + 1 < b
          ? mix(pool(i), pool(PEND[i] + 1), sstep(0, 1, FALL[i]))
          : pool(i);
    // (the lake lies at 0: a stream ends a finger over it, so the two surfaces never share a plane)
    for (let i = a; i < b; i++) LV[i] = max(LV[i], 0.03);
    for (let i = a, carry = 0; i < b; i++) {
      carry = max(
        (LV[max(i - 1, a)] - LV[min(i + 2, b - 1)]) / (3 * DS),
        carry * 0.42,
      );
      STEEP[i] = carry;
      SLOPE[i] = (LV[max(i - 1, a)] - LV[min(i + 1, b - 1)]) / (2 * DS);
    }
  }
  FE = new Float32Array(SN * SN).fill(FAR);
  FL = new Float32Array(SN * SN);
  FH = new Float32Array(SN * SN).fill(1);
  const cell = (v, o) => clamp(floor((v - o) / SW), 0, SN - 1);
  for (let c = 0; c < COURSES.length; c++)
    for (let i = FIRST[c]; i < FIRST[c + 1] - 1; i++) {
      const ax = X[i],
        az = Z[i],
        bx = X[i + 1] - ax,
        bz = Z[i + 1] - az,
        l2 = bx * bx + bz * bz || 1;
      for (
        let j = cell(min(az, az + bz) - REACH, OZ);
        j <= cell(max(az, az + bz) + REACH, OZ);
        j++
      )
        for (
          let k = cell(min(ax, ax + bx) - REACH, OX);
          k <= cell(max(ax, ax + bx) + REACH, OX);
          k++
        ) {
          const x = OX + (k + 0.5) * SW - ax,
            z = OZ + (j + 0.5) * SW - az,
            t = clamp((x * bx + z * bz) / l2, 0, 1),
            hw = mix(HW[i], HW[i + 1], t);
          const e = hypot(x - bx * t, z - bz * t) - hw,
            o = k + SN * j;
          if (e < FE[o] && e < REACH) {
            FE[o] = e;
            FL[o] = mix(LV[i], LV[i + 1], t);
            FH[o] = hw;
          }
        }
    }
  const field = new Float32Array(SN * SN * 2),
    half = new Uint16Array(SN * SN * 2);
  for (let o = 0; o < SN * SN; o++) {
    field[o * 2] = FE[o];
    field[o * 2 + 1] = FL[o];
    half[o * 2] = half16(FE[o]);
    half[o * 2 + 1] = half16(FL[o]);
  }
  // The surface: a row every FA metres along each course (rows()), five vertices across at each (bank, edge,
  // middle, edge, bank), at the water's level there. 12 floats a vertex: x y z, metres across from the middle;
  // metres to the edge, metres along, steepness, the surface's slope; the way it runs x z, and where its row and
  // its course lie in the flow's texture (flow())
  rows();
  let nv = 0;
  for (const f of FINE) nv += f.n * 5;
  const vb = new Float32Array(nv * 12),
    ib = [];
  let v0 = 0;
  FINE.forEach((f, c) => {
    for (let r = 0; r < f.n; r++) {
      const hw = f.hw[r];
      [-hw - MARGIN, -hw, 0, hw, hw + MARGIN].forEach((ac, k) =>
        vb.set(
          [
            f.x[r] - f.tz[r] * ac,
            f.lv[r],
            f.z[r] + f.tx[r] * ac,
            ac,
            Math.abs(ac) - hw,
            r * f.fa,
            f.steep[r],
            f.slope[r],
            f.tx[r],
            f.tz[r],
            (r + 0.5) / FLOW_W,
            c / COURSES.length,
          ],
          (v0 + r * 5 + k) * 12,
        ),
      );
      if (r < f.n - 1)
        for (let k = 0; k < 4; k++) {
          const v = v0 + r * 5 + k;
          ib.push(v, v + 5, v + 1, v + 1, v + 5, v + 6);
        }
    }
    v0 += f.n * 5;
  });
  return { field, half, vb, ib: new Uint32Array(ib) };
}

// creekAt(x, z): [metres to the nearest water's edge (below 0 in it, FAR away from any), its level there, its half
// width]; the array is reused. Before bake() there is no water anywhere
const CK = [FAR, 0, 1];
export const creekAt = (x, z) => {
  if (!FE) return CK;
  const u = clamp((x - OX) / SW - 0.5, 0, SN - 1.001),
    v = clamp((z - OZ) / SW - 0.5, 0, SN - 1.001),
    i = u | 0,
    j = v | 0,
    fu = u - i,
    fv = v - j,
    o = i + SN * j;
  CK[0] = mix(
    mix(FE[o], FE[o + 1], fu),
    mix(FE[o + SN], FE[o + SN + 1], fu),
    fv,
  );
  // (level and width from the nearest cell: next to a cell beyond REACH an average of them would mean nothing)
  const near = o + (fu > 0.5 ? 1 : 0) + (fv > 0.5 ? SN : 0);
  CK[1] = FL[near];
  CK[2] = FH[near];
  return CK;
};
// every sample of the streams, for what world.js lays along them: fn(x, z, the way it runs x z, half width, level,
// steepness, is this the lip of a fall)
export function alongStreams(fn) {
  for (let i = 0; i < N; i++)
    fn(
      X[i],
      Z[i],
      TX[i],
      TZ[i],
      HW[i],
      LV[i],
      STEEP[i],
      FALL[i] > 0 && !(i && FALL[i - 1] > 0),
    );
}

// ---------------------------------------------------------------- the fine rows, and how the water moves
// The samples stand DS apart, which is right for cutting the ground and too coarse for the water itself: a fall
// drawn sample to sample is a ramp with a corner at each end. So every course is laid out again in rows FA apart
// (wider apart on a course too long for the flow's texture): the place and the way it runs by a curve through the
// samples, the level by a curve that never overshoots (a pool stays level to its lip and the lip is round).
// FC: the cells across the water's width in which its flow is worked out
export const FA = 0.25,
  FC = 32,
  FLOW_W = 1024,
  NCOURSE = COURSES.length;
// per course: n rows fa apart; x z, the way it runs, half width, level, steepness (carried on below a fall), the
// surface's slope; then what flow() works out, FC values a row: the stream function psi (0 on one bank, 1 on the
// other: the water runs along the lines where it is the same), the speed along and across in metres a second,
// how much white water there is, and where a rock stands in it
const FINE = [];
function rows() {
  FINE.length = 0;
  for (let c = 0; c < NCOURSE; c++) {
    const a = FIRST[c],
      b = FIRST[c + 1],
      m = b - a,
      len = SA[b - 1],
      fa = Math.max(FA, len / (FLOW_W - 2)),
      n = floor(len / fa) + 1,
      f = { n, fa };
    for (const k of ['x', 'z', 'tx', 'tz', 'hw', 'lv', 'steep', 'slope'])
      f[k] = new Float32Array(n);
    for (const k of ['psi', 'us', 'un', 'foam'])
      f[k] = new Float32Array(n * FC);
    f.rock = new Uint8Array(n * FC);
    // the level's slope at each sample: none where it turns, else the harmonic mean of the two beside it
    // (Fritsch and Carlson), so the curve between two samples stays between them
    const sec = (i) =>
        (LV[a + i + 1] - LV[a + i]) / (SA[a + i + 1] - SA[a + i] || 1),
      tan = new Float32Array(m);
    for (let i = 1; i < m - 1; i++) {
      const p = sec(i - 1),
        q = sec(i);
      tan[i] = p * q > 0 ? (2 * p * q) / (p + q) : 0;
    }
    let i = 0;
    for (let r = 0; r < n; r++) {
      const s = min(r * fa, len - 1e-3);
      while (i < m - 2 && SA[a + i + 1] <= s) i++;
      const h = SA[a + i + 1] - SA[a + i] || 1,
        u = clamp((s - SA[a + i]) / h, 0, 1),
        i0 = a + max(i - 1, 0),
        i1 = a + i,
        i2 = a + i + 1,
        i3 = a + min(i + 2, m - 1),
        // (a curve through the samples, and its own direction)
        cr = (A) =>
          0.5 *
          (2 * A[i1] +
            (A[i2] - A[i0]) * u +
            (2 * A[i0] - 5 * A[i1] + 4 * A[i2] - A[i3]) * u * u +
            (3 * A[i1] - A[i0] - 3 * A[i2] + A[i3]) * u * u * u),
        dcr = (A) =>
          0.5 *
          (A[i2] -
            A[i0] +
            2 * (2 * A[i0] - 5 * A[i1] + 4 * A[i2] - A[i3]) * u +
            3 * (3 * A[i1] - A[i0] - 3 * A[i2] + A[i3]) * u * u),
        dx = dcr(X),
        dz = dcr(Z),
        dl = hypot(dx, dz) || 1,
        u2 = u * u,
        u3 = u2 * u;
      f.x[r] = cr(X);
      f.z[r] = cr(Z);
      f.tx[r] = dx / dl;
      f.tz[r] = dz / dl;
      f.hw[r] = mix(HW[i1], HW[i2], u);
      f.lv[r] =
        (2 * u3 - 3 * u2 + 1) * LV[i1] +
        (u3 - 2 * u2 + u) * h * tan[i] +
        (-2 * u3 + 3 * u2) * LV[i2] +
        (u3 - u2) * h * tan[i + 1];
    }
    for (let r = 0, carry = 0; r < n; r++) {
      carry = max(
        (f.lv[max(r - 2, 0)] - f.lv[min(r + 4, n - 1)]) / (6 * fa),
        carry * 0.75,
      );
      f.steep[r] = carry;
      f.slope[r] = (f.lv[max(r - 1, 0)] - f.lv[min(r + 1, n - 1)]) / (2 * fa);
    }
    FINE.push(f);
  }
}
// How much water a course carries, in square metres a second (its speed times its width): a creek half a metre a
// second where it is of its mean width, the brook a little less. Wide in a pool it idles, narrow in a run it races
const CARRY = COURSES.map((c, k) => (k ? 0.36 : 0.5) * 2 * c.half);
// What stands in the water and out of it (world.js names them as it lays them): course, metres along, metres
// across, radius at the waterline
const ROCKS = [];
// the row of a course nearest a place, and how far that is: [course, row, metres across, metres away]
const NEAR = [0, 0, 0, 0];
export function nearStream(x, z) {
  NEAR[3] = 1e9;
  for (let c = 0; c < FINE.length; c++) {
    const f = FINE[c];
    for (let r = 0; r < f.n; r++) {
      const d = hypot(x - f.x[r], z - f.z[r]);
      if (d < NEAR[3]) {
        NEAR[0] = c;
        NEAR[1] = r;
        NEAR[3] = d;
      }
    }
  }
  const f = FINE[NEAR[0]],
    r = NEAR[1];
  NEAR[2] = f ? -(x - f.x[r]) * f.tz[r] + (z - f.z[r]) * f.tx[r] : 0;
  return NEAR;
}
// the place on one course nearest to (x, z): [metres along it, metres away]; the array is reused
const ON = [0, 0];
export function nearOn(c, x, z) {
  const f = FINE[c];
  ON[1] = 1e9;
  // (every fourth row first, then the rows round the best of those)
  let best = 0;
  for (let r = 0; r < f.n; r += 4) {
    const d = hypot(x - f.x[r], z - f.z[r]);
    if (d < ON[1]) {
      ON[1] = d;
      best = r;
    }
  }
  for (let r = max(best - 3, 0); r <= min(best + 3, f.n - 1); r++) {
    const d = hypot(x - f.x[r], z - f.z[r]);
    if (d <= ON[1]) {
      ON[1] = d;
      best = r;
    }
  }
  ON[0] = best * f.fa;
  return ON;
}
// world.js: a stone stands here, r across where the water meets it. Kept if it stands in the water
export function obstacle(x, z, r) {
  const [c, row, n, d] = nearStream(x, z),
    f = FINE[c];
  if (!f || d > f.hw[row] + r + 0.5 || Math.abs(n) - r > f.hw[row]) return;
  const s =
    row * f.fa + (x - f.x[row]) * f.tx[row] + (z - f.z[row]) * f.tz[row];
  ROCKS.push([c, s, n, r]);
}
// Works the flow out, once everything that stands in the water has been named. The water runs round a rock, not
// through it: psi is held at one value all over a rock (the one the open water had at its middle), so the lines
// of the flow part upstream of it and close again below. Between the fixed cells psi is the smoothest there is
// (Laplace's equation: water that neither piles up nor spins), found line by line across the stream, each line
// solved whole, going down the stream and back up a few dozen times. Returns the flow as a texture: FLOW_W by
// FC * NCOURSE texels of four half floats, a course to a band: speed along, speed across (metres a second), psi,
// white water
export function flow() {
  const px = new Uint16Array(FLOW_W * FC * NCOURSE * 4);
  FINE.forEach((f, c) => {
    const { n, fa, psi, us, un, foam, rock } = f,
      at = (r, j) => r * FC + j;
    for (let r = 0; r < n; r++)
      for (let j = 0; j < FC; j++) psi[at(r, j)] = j / (FC - 1);
    for (const [rc, s, across, rad] of ROCKS) {
      if (rc !== c) continue;
      const r0 = round(s / fa),
        span = Math.ceil(rad / fa) + 1;
      for (let r = max(r0 - span, 1); r <= min(r0 + span, n - 2); r++) {
        const hw = f.hw[r],
          held = clamp((across / hw + 1) / 2, 0.04, 0.96);
        for (let j = 1; j < FC - 1; j++) {
          const nn = ((2 * j) / (FC - 1) - 1) * hw;
          if (hypot((r - s / fa) * fa, nn - across) < rad) {
            rock[at(r, j)] = 1;
            psi[at(r, j)] = held;
          }
        }
      }
    }
    // (one line: a tridiagonal system, a held cell an equation of its own)
    const lo = new Float32Array(FC),
      di = new Float32Array(FC),
      rh = new Float32Array(FC),
      wx = 1 / (fa * fa),
      line = (r) => {
        const dy = (2 * f.hw[r]) / (FC - 1),
          wy = 1 / (dy * dy);
        for (let j = 0; j < FC; j++) {
          const o = at(r, j),
            held = j === 0 || j === FC - 1 || rock[o];
          lo[j] = held ? 0 : -wy;
          di[j] = held ? 1 : 2 * wy + 2 * wx;
          rh[j] = held ? psi[o] : wx * (psi[o - FC] + psi[o + FC]);
        }
        // (forward: each equation rid of the unknown before it; back: each value from the one after. A free
        // cell's two neighbours weigh the same, -wy, and a held cell has none: lo serves for both sides)
        for (let j = 1; j < FC; j++) {
          const w = lo[j] / di[j - 1];
          di[j] -= w * lo[j - 1];
          rh[j] -= w * rh[j - 1];
        }
        psi[at(r, FC - 1)] = rh[FC - 1] / di[FC - 1];
        for (let j = FC - 2; j >= 0; j--)
          psi[at(r, j)] = (rh[j] - lo[j] * psi[at(r, j + 1)]) / di[j];
      };
    for (let sweep = 0; sweep < 30; sweep++) {
      for (let r = 1; r < n - 1; r++) line(r);
      for (let r = n - 2; r > 0; r--) line(r);
    }
    // The speed, from how psi changes: along the stream by how fast it changes across (lines close together:
    // fast water), across it by how it changes along, with the banks' own widening and narrowing. Slower by the
    // banks than in the middle (the bed drags), faster down a fall
    for (let r = 0; r < n; r++) {
      const hw = f.hw[r],
        dhw = (f.hw[min(r + 1, n - 1)] - f.hw[max(r - 1, 0)]) / (2 * fa),
        quick = CARRY[c] * (1 + 2.2 * min(f.steep[r], 0.6));
      for (let j = 0; j < FC; j++) {
        const o = at(r, j),
          v = j / (FC - 1),
          pv =
            ((psi[at(r, min(j + 1, FC - 1))] - psi[at(r, max(j - 1, 0))]) *
              (FC - 1)) /
            (min(j + 1, FC - 1) - max(j - 1, 0)),
          ps =
            (psi[at(min(r + 1, n - 1), j)] - psi[at(max(r - 1, 0), j)]) /
            ((min(r + 1, n - 1) - max(r - 1, 0)) * fa),
          drag = 1 - 0.65 * Math.pow(Math.abs(2 * v - 1), 3);
        us[o] = rock[o] ? 0 : ((quick * pv) / (2 * hw)) * drag;
        un[o] = rock[o]
          ? 0
          : -quick * (ps - (pv * (2 * v - 1) * dhw) / (2 * hw)) * drag;
      }
    }
    // White water: made where the flow breaks (round a rock's waterline, down a fall and at its foot) and carried
    // on down the stream with the flow, fading over a couple of seconds and spreading a little sideways
    for (let r = 1; r < n; r++)
      for (let j = 0; j < FC; j++) {
        const o = at(r, j);
        if (rock[o]) continue;
        const speed = hypot(us[o], un[o]),
          dy = (2 * f.hw[r]) / (FC - 1),
          // (where this water was one row up: the same line of the flow)
          from = clamp(j - ((un[o] / max(us[o], 0.05)) * fa) / dy, 0, FC - 1),
          k = floor(min(from, FC - 1.001)),
          g = from - k,
          up = (jj) => foam[at(r - 1, clamp(jj, 0, FC - 1))],
          was =
            mix(up(k), up(k + 1), g) * 0.76 + (up(k - 1) + up(k + 2)) * 0.12,
          byRock =
            rock[at(r, max(j - 1, 0))] ||
            rock[at(r, min(j + 1, FC - 1))] ||
            rock[at(r - 1, j)] ||
            rock[at(min(r + 1, n - 1), j)],
          // (down a fall it breaks in tongues, not right across: some lanes of it white, some dark and sliding,
          // the same lanes all the way down one fall and others on the next)
          lane =
            0.5 +
            0.5 *
              sin(j * 0.83 + floor(r / 24) * 2.4) *
              sin(j * 0.31 + floor(r / 24) * 5.1 + 1.3),
          // (round a rock only where the water is quick enough to break on it: in a pool it slides by unbroken)
          made = max(
            byRock ? clamp((speed - 0.3) * 1.5, 0, 0.75) : 0,
            clamp((f.steep[r] - 0.06) * 3.4, 0, 1) * (0.3 + 0.7 * lane),
          );
        // (it lasts two or three seconds, however slowly the water under it moves on)
        foam[o] = max(made, was * Math.exp(-fa / (max(speed, 0.3) * 2.4)));
      }
    // A rock's own cells hold no water, and a hole in the numbers would show as a hard-edged patch wherever the
    // rock's foot does not quite cover them: each takes the mean of what lies round it, working inward. And the
    // white water is spread a little (it is made a cell at a time): no blocks of it
    for (let pass = 0; pass < 4; pass++)
      for (let r = 1; r < n - 1; r++)
        for (let j = 1; j < FC - 1; j++) {
          const o = at(r, j);
          if (!rock[o]) continue;
          us[o] = (us[o - 1] + us[o + 1] + us[o - FC] + us[o + FC]) / 4;
          un[o] = (un[o - 1] + un[o + 1] + un[o - FC] + un[o + FC]) / 4;
          foam[o] =
            (foam[o - 1] + foam[o + 1] + foam[o - FC] + foam[o + FC]) / 4;
        }
    const soft = new Float32Array(n * FC);
    for (let pass = 0; pass < 2; pass++) {
      for (let r = 0; r < n; r++)
        for (let j = 0; j < FC; j++) {
          const o = at(r, j),
            a = foam[at(max(r - 1, 0), j)],
            b = foam[at(min(r + 1, n - 1), j)],
            d = foam[at(r, max(j - 1, 0))],
            e = foam[at(r, min(j + 1, FC - 1))];
          soft[o] = foam[o] * 0.4 + (a + b) * 0.2 + (d + e) * 0.1;
        }
      foam.set(soft);
    }
    for (let r = 0; r < n; r++)
      for (let j = 0; j < FC; j++) {
        const o = at(r, j),
          q = ((c * FC + j) * FLOW_W + r) * 4;
        px[q] = half16(us[o]);
        px[q + 1] = half16(un[o]);
        px[q + 2] = half16(psi[o]);
        px[q + 3] = half16(foam[o]);
      }
    // (beyond its last row a course's texels repeat it: the mesh ends there too)
    for (let r = n; r < FLOW_W; r++)
      for (let j = 0; j < FC; j++)
        for (let k = 0; k < 4; k++)
          px[((c * FC + j) * FLOW_W + r) * 4 + k] =
            px[((c * FC + j) * FLOW_W + n - 1) * 4 + k];
  });
  return px;
}
// The water at a place of a course, s metres along it and across metres from its middle: into `out` its place
// (x, level, z), the way the course runs (x z), its half width, its speed along and across, the white water, its
// steepness, and 1 where a rock stands. For what floats on it (drift.js)
export function waterAt(c, s, across, out) {
  const f = FINE[c],
    fr = clamp(s / f.fa, 0, f.n - 1.001),
    r = floor(fr),
    g = fr - r,
    hw = mix(f.hw[r], f.hw[r + 1], g),
    fj = clamp(((across / hw + 1) / 2) * (FC - 1), 0, FC - 1.001),
    j = floor(fj),
    h = fj - j,
    o = r * FC + j,
    bl = (A) =>
      mix(mix(A[o], A[o + 1], h), mix(A[o + FC], A[o + FC + 1], h), g),
    tx = mix(f.tx[r], f.tx[r + 1], g),
    tz = mix(f.tz[r], f.tz[r + 1], g);
  out[0] = mix(f.x[r], f.x[r + 1], g) - tz * across;
  out[1] = mix(f.lv[r], f.lv[r + 1], g);
  out[2] = mix(f.z[r], f.z[r + 1], g) + tx * across;
  out[3] = tx;
  out[4] = tz;
  out[5] = hw;
  out[6] = bl(f.us);
  out[7] = bl(f.un);
  out[8] = bl(f.foam);
  out[9] = mix(f.steep[r], f.steep[r + 1], g);
  out[10] = f.rock[o + (h > 0.5 ? 1 : 0) + (g > 0.5 ? FC : 0)];
  return out;
}
// how long a course is, in metres
export const courseLength = (c) => (FINE[c].n - 1) * FINE[c].fa;
