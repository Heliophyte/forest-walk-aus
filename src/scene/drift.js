// What floats down the streams: fallen leaves and flakes of bark. Each is carried by the water's own flow
// (water.js), so it goes round the rocks with the water, hurries through a narrows, idles and turns in a pool and
// is caught for a while against a bank. Some come down out of the air first and are then carried off like the
// rest. scene.js steps them by the scene's clock and draws them (W_SPR vsDrift) over the water.
import { courseLength, NCOURSE, nearOn, waterAt } from './water.js';
import { HIGH, LOW } from './quality.js';

export const NDRIFT = LOW ? 90 : HIGH ? 260 : 170;
const RANGE = 30, // metres of a stream, up and down from where the walker is nearest it, that they keep to
  NEAR = 46; // a stream further from the walker than this has none
// per leaf: course (-1: not yet anywhere), metres along and across; its turn and how fast it turns; metres over
// the water (above 0: still falling); size; its own number; seconds it stays caught
const COURSE = new Int8Array(NDRIFT).fill(-1),
  ALONG = new Float32Array(NDRIFT),
  ACROSS = new Float32Array(NDRIFT),
  TURN = new Float32Array(NDRIFT),
  SPIN = new Float32Array(NDRIFT),
  UP = new Float32Array(NDRIFT),
  SIZE = new Float32Array(NDRIFT),
  OWN = new Float32Array(NDRIFT),
  CAUGHT = new Float32Array(NDRIFT);
// the instances scene.js draws, 8 floats a leaf: x y z, its turn; size, its own number, metres over the water, 0
export const drift = new Float32Array(NDRIFT * 8);
// (numbers of chance of its own: nothing else in the world draws on them)
let seed = 0x2f6e2b1;
const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  W = new Float64Array(11),
  lo = new Float32Array(NCOURSE),
  hi = new Float32Array(NCOURSE),
  live = new Uint8Array(NCOURSE);
let clock = 0;

// Puts a leaf on the water: anywhere in the stretch at first; after that most drift in at its upstream end, and
// the rest fall from the air somewhere along it
function place(i, first) {
  let c = (rnd() * NCOURSE) | 0;
  for (let k = 0; k < NCOURSE && !live[c]; k++) c = (c + 1) % NCOURSE;
  if (!live[c]) {
    COURSE[i] = -1;
    return;
  }
  const falls = !first && rnd() < 0.3;
  COURSE[i] = c;
  ALONG[i] =
    first || falls || lo[c] < 1
      ? lo[c] + rnd() * (hi[c] - lo[c])
      : lo[c] + rnd() * 2;
  const hw = waterAt(c, ALONG[i], 0, W)[5];
  ACROSS[i] = (rnd() * 2 - 1) * hw * (falls ? 0.85 : 0.75);
  TURN[i] = rnd() * 6.283;
  SPIN[i] = (rnd() - 0.5) * 0.5;
  UP[i] = falls ? 2 + rnd() * 3 : 0;
  SIZE[i] = 0.045 + 0.035 * rnd() + (rnd() < 0.12 ? 0.05 : 0);
  OWN[i] = rnd();
  CAUGHT[i] = 0;
}

// Moves them on by dt seconds; (x, z): where the walker is
function step(dt, x, z) {
  clock += dt;
  for (let c = 0; c < NCOURSE; c++) {
    const [s, d] = nearOn(c, x, z);
    live[c] = d < NEAR ? 1 : 0;
    lo[c] = Math.max(s - RANGE, 0);
    hi[c] = Math.min(s + RANGE, courseLength(c) - 1);
  }
  for (let i = 0; i < NDRIFT; i++) {
    let c = COURSE[i];
    if (c < 0 || !live[c] || ALONG[i] < lo[c] - 4 || ALONG[i] > hi[c]) {
      place(i, c === -1);
      c = COURSE[i];
      if (c < 0) continue;
    }
    if (UP[i] > 0) {
      // (in the air: down at a leaf's pace, side to side as it comes)
      UP[i] = Math.max(UP[i] - (0.55 + 0.5 * OWN[i]) * dt, 0);
      ACROSS[i] += Math.sin(clock * 1.7 + OWN[i] * 40) * 0.25 * dt;
      TURN[i] += (1.5 + OWN[i]) * dt;
      continue;
    }
    const w = waterAt(c, ALONG[i], ACROSS[i], W),
      hw = w[5];
    let us = w[6],
      un = w[7];
    if (w[10]) {
      // (against a rock: it slides off to the side the water is going round by)
      const side = ACROSS[i] >= 0 ? -1 : 1,
        a = waterAt(c, ALONG[i], ACROSS[i] + 0.12, W)[6],
        b = waterAt(c, ALONG[i], ACROSS[i] - 0.12, W)[6];
      ACROSS[i] += (a === b ? side : a > b ? 1 : -1) * 0.35 * dt;
      ALONG[i] += 0.03 * dt;
      continue;
    }
    // (caught against a bank or in dead water: it stays a few seconds, then is taken on)
    if (CAUGHT[i] > 0) {
      CAUGHT[i] -= dt;
      us *= 0.08;
      un = 0;
    } else if (Math.abs(ACROSS[i]) > hw - 0.07 && rnd() < 0.6 * dt)
      CAUGHT[i] = 2 + 7 * rnd();
    ALONG[i] += us * dt;
    ACROSS[i] += un * dt + Math.sin(clock * 0.6 + OWN[i] * 50) * 0.018 * dt;
    ACROSS[i] = Math.max(-hw + 0.04, Math.min(hw - 0.04, ACROSS[i]));
    // it turns as the water shears: quicker on one side of it than the other
    const shear =
      (waterAt(c, ALONG[i], ACROSS[i] + 0.1, W)[6] -
        waterAt(c, ALONG[i], ACROSS[i] - 0.1, W)[6]) /
      0.2;
    TURN[i] += (SPIN[i] - 0.5 * shear) * dt;
    // (under at the foot of a fall, now and then: another comes in upstream)
    if (w[8] > 0.7 && w[9] > 0.2 && rnd() < 0.5 * dt) COURSE[i] = -2;
  }
}

// scene.js, every frame: on by the scene's clock (held: nothing moves), then the instances written
export function stepDrift(elapsed, x, z) {
  // (a long step in a few short ones: a leaf must not jump a rock)
  for (let left = Math.min(elapsed, 1); left > 1e-4; left -= 0.05)
    step(Math.min(left, 0.05), x, z);
  for (let i = 0; i < NDRIFT; i++) {
    const c = COURSE[i],
      o = i * 8;
    if (c < 0) {
      drift[o + 4] = 0;
      continue;
    }
    const w = waterAt(c, ALONG[i], ACROSS[i], W);
    drift[o] = w[0];
    drift[o + 1] = w[1] + UP[i] + 0.008;
    drift[o + 2] = w[2];
    drift[o + 3] = Math.atan2(w[4], w[3]) + TURN[i];
    drift[o + 4] = SIZE[i];
    drift[o + 5] = OWN[i];
    drift[o + 6] = UP[i];
    drift[o + 7] = w[9];
  }
  return drift;
}
