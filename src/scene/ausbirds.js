// ============================================================================
// ausbirds: the ash forest's birds (biome.js): kookaburras, cockatoos, lyrebirds
// ============================================================================
// The same instances birds.js writes (16 floats each; shaders.js W_BIRD vsJay poses them) and the same answers to
// scene.js, from a smaller mind: who sits where, who flies, who walks, who calls. A call is an event (voice: a
// count and a kind) that audio.js hears through list(), so a bird is seen to make the sound it makes.
import { BUILDS } from './birds.js';
import {
  abs,
  atan2,
  clamp,
  cos,
  floor,
  hypot,
  max,
  min,
  PI,
  qAxis,
  qMul,
  round,
  sin,
  sqrt,
  TAU,
} from './math.js';

// What each is. kind: the shader's species (W_BIRD formOf: 2, 3, 4); slot: its near mesh among scene.js's (the far
// one follows it); len: metres to one length of its build; rest: how upright it sits; speed: on the wing, m/s;
// beat: wingbeats a second; leave: how near the walker comes before it goes; stride: a walk's, in its lengths
const KINDS = {
  kookaburra: {
    kind: 2,
    slot: 0,
    len: 0.43,
    rest: 0.75,
    speed: 8.5,
    beat: 4.4,
    leave: 4.5,
  },
  cockatoo: {
    kind: 3,
    slot: 2,
    len: 0.5,
    rest: 0.95,
    speed: 10.5,
    beat: 4.8,
    leave: 6,
    stride: BUILDS.cockatoo.pose.stride, // (its build's own, as the lyrebird's: W_BIRD's Form plants the feet by it)
  },
  lyrebird: {
    kind: 4,
    slot: 4,
    len: 0.5,
    rest: 0.12,
    speed: 6,
    beat: 6,
    leave: 6.5,
    stride: BUILDS.lyrebird.pose.stride,
  },
};
// How many of each, to turn without reading the code
export const KOOKABURRAS = 3,
  COCKATOOS = 4,
  LYREBIRDS = 2;
const MOST = 16; // the most birds there may be at once: the instance buffers are made once
const NEAR = 12; // metres: beyond it the far mesh
const SCREECH = 4.5; // seconds a cockatoo's call lasts: audio.js plays one to three screeches, the last over by then
const HOP = 30; // metres: about the longest flight a kookaburra makes from limb to limb
// The ways a flight tries in turn: straight, then bowed to either side (metres, on a flight of up to 25 m), each
// lifted (metres) where the ground or what stands on it is in the way
const BOWS = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3, -3],
  LIFTS = [0, 1.5, 3, 5];
const SOLID = 1000; // what a place of a way in a trunk itself counts: more than every place of it merely near one

const chance = () => Math.random();
const between = (a, b) => a + (b - a) * chance();
const smooth = (s) => s * s * (3 - 2 * s);
const turnTo = (a, b) => {
  let d = (b - a) % TAU;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  return d;
};
// toward `to` by at most `step`
const ease = (v, to, step) => v + clamp(to - v, -step, step);
// How far the wind carries a place h metres up a gum standing at x, z, k times over, added to SW. shaders.js sway()
// with the ash forest's SWAY_H, number for number: a bird on a fork must move as the trunk's mesh does there
const SW = [0, 0];
const swayAdd = (x, z, h, t, wind, k) => {
  const ph = x * 0.031 + z * 0.017,
    gust = 0.5 + 0.5 * sin(t * 0.45 - (x * 0.045 + z * 0.02)),
    hh = (min(h, 16) + max(h - 16, 0) * 0.2) * 0.75,
    a = k * max(hh, 0) ** 1.3 * (0.002 + 0.016 * wind * (0.35 + 0.65 * gust)),
    way =
      0.46 + 1.1 * sin(x * 0.13 + z * 0.09) + 0.5 * sin(z * 0.21 - x * 0.07),
    lean = 0.15 + 0.35 * gust;
  SW[0] +=
    a *
    (cos(way) * lean +
      0.6 * sin(t * 0.7 + ph * 9 + h * 0.09) +
      0.2 * sin(t * 1.9 + ph * 3 + h * 0.3));
  SW[1] +=
    a *
    (sin(way) * lean +
      0.6 * cos(t * 0.53 + ph * 12 + h * 0.07) +
      0.2 * cos(t * 1.6 + ph * 2 + h * 0.23));
};

// ground(x, z): the ground's height. avoid(x, z, pad): the place pushed out of trunks and rocks; standing: whether one
// is within pad of it. dry(x, z): no water there. perches: world.js's dead limbs (8 numbers each); tops: post tops (x y
// z); roosts: forks high in gums (x y z, and h up the tree); trail: the loop's points, a metre apart; pale: on the path
export function makeAusBirds({
  ground,
  avoid,
  standing = () => false,
  dry,
  perches,
  tops,
  roosts,
  trail,
  pale,
}) {
  // ---- where a bird may sit: a dead limb by the path (0), a post's top (1), a fork high in a gum (2)
  const nBranch = perches.length / 8;
  const branch = (k, along) => {
    // (a place along a limb, as birds.js branch and the leaf shader's bend have it)
    const o = k * 8,
      len = perches[o + 3],
      yaw = perches[o + 4],
      tilt = perches[o + 5],
      ka = (perches[o + 6] - 0.3) * 3.4 || 0.06,
      a = (sin(ka * along) / ka) * len,
      b = ((1 - cos(ka * along)) / ka) * len,
      reach = sin(tilt) * a + cos(tilt) * b;
    return [
      perches[o] + reach * cos(yaw),
      perches[o + 1] + cos(tilt) * a - sin(tilt) * b,
      perches[o + 2] + reach * sin(yaw),
    ];
  };
  const trailNear = (x, z) => {
    let best = 0,
      bd = 1e9;
    for (let k = 0; k < trail.length; k += 2) {
      const d = hypot(trail[k][0] - x, trail[k][1] - z);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return [best, bd];
  };
  // how far round the loop from one of the trail's points to another, the shorter way, signed: they are a metre apart
  const along = (a, b) => ((((b - a) % N) + N + N / 2) % N) - N / 2;
  const seats = [];
  const seat = (type, p, yaw, k) => {
    const [at, d] = trailNear(p[0], p[2]);
    // (it sits across its limb, turned to whichever side the path lies)
    const toPath = atan2(trail[at][1] - p[2], trail[at][0] - p[0]);
    const face =
      type === 0
        ? yaw + (abs(turnTo(yaw + PI / 2, toPath)) < PI / 2 ? PI / 2 : -PI / 2)
        : toPath + between(-0.6, 0.6);
    seats.push({
      type,
      x: p[0],
      y: p[1],
      z: p[2],
      h: p[3] || 0,
      yaw,
      face,
      k,
      at,
      off: d,
      by: null,
    });
  };
  for (let k = 0; k < nBranch; k++)
    seat(0, branch(k, 0.62), perches[k * 8 + 4], k);
  for (let k = 0; k < tops.length; k += 3)
    seat(1, [tops[k], tops[k + 1], tops[k + 2]], 0, -1);
  for (const r of roosts) seat(2, r, 0, -1);
  const low = seats.filter((s) => s.type < 2 && s.off < 14),
    high = seats.filter((s) => s.type === 2);
  // the free seat of a set nearest a place, a little at random, of those from `least` to `most` metres off it (or
  // off `from`, x z, where that is given); never `not`, nor any of `skip`
  const pick = (set, x, z, least, most, not, skip, from) => {
    let best = null,
      bs = 1e9;
    for (const s of set) {
      const d = hypot(s.x - x, s.z - z),
        off = from ? hypot(s.x - from[0], s.z - from[1]) : d;
      if (s.by || s === not || off < least || off > most) continue;
      if (skip && skip.includes(s)) continue;
      const score = d * between(0.6, 1.4);
      if (score < bs) {
        bs = score;
        best = s;
      }
    }
    return best;
  };

  // ---- the birds
  const birds = [];
  const make = (name, x, z) => {
    const K = KINDS[name],
      yaw = chance() * TAU,
      bird = {
        kind: K,
        name,
        x,
        y: ground(x, z),
        z,
        yaw,
        pitch: K.rest,
        roll: 0,
        mode: 'ground',
        act: 'still',
        wait: between(1, 4),
        seat: null,
        flight: null,
        spread: 0,
        air: 0,
        phase: 0,
        fan: 0,
        head: 0,
        headTo: 0,
        nod: 0,
        nodTo: 0,
        cock: 0,
        crest: 0,
        crestTo: 0,
        ruffle: 0,
        fwd: 0,
        stride: 0,
        step: 0,
        seed: chance(),
        voice: { id: 0, kind: '', until: 0 },
        clock: 0,
        callIn: between(15, 50),
        held: false,
        far: 0,
        yawTo: yaw, // the way it turns to face as it sits
        settle: 0, // seconds left of folding its wings and tail after landing
        balks: 0, // tries in a row that found it no clear way to fly
        tried: [], // the seats of the try it is at that it had no clear way to
        hops: 0, // flights a cockatoo has made toward the seat kept for it, short of it
        again: 0, // seconds till a kookaburra that balked tries again
      };
    birds.push(bird);
    return bird;
  };
  // Seated: set down there as it will sit, or `landed` on the wing, when it keeps its spread wings, its tail and
  // the way it came, and step() folds and turns it over its first moments (settle: seconds of that left)
  const sit = (bird, s, landed) => {
    if (bird.seat) bird.seat.by = null;
    bird.seat = s;
    s.by = bird;
    // (on a limb its feet are a little over the limb's middle line: the stick under it is so thick)
    Object.assign(bird, {
      x: s.x,
      y: s.y + (s.type === 0 ? 0.016 : s.type === 2 ? 0.03 : 0.004),
      z: s.z,
      yawTo: s.face,
      mode: 'perch',
      act: 'still',
      air: 0,
      fwd: 0,
      flight: null,
      settle: landed ? 0.35 : 0,
    });
    if (!landed)
      Object.assign(bird, {
        yaw: s.face,
        pitch: bird.kind.rest,
        roll: 0,
        spread: 0,
        fan: 0,
      });
  };
  // a way's place s of the way along it (a bent line of four points), into `out`
  const wayAt = (p, s, out) => {
    const u = 1 - s,
      a = u * u * u,
      b = 3 * u * u * s,
      c = 3 * u * s * s,
      e = s * s * s;
    for (let i = 0; i < 3; i++)
      out[i] = a * p[0][i] + b * p[1][i] + c * p[2][i] + e * p[3][i];
    return out;
  };
  const P = [0, 0, 0],
    Q = [0, 0, 0];
  // What stands in a way, by its places every 0.6 m (a wider step walks over a thin trunk), counted up to `most`:
  // Infinity for the ground or the walker, SOLID for each place in a trunk, 1 for each in the round kept clear of it
  const blocked = (p, walker, most, secs) => {
    const far = hypot(p[3][0] - p[0][0], p[3][2] - p[0][2]),
      n = max(8, Math.ceil(far / 0.6));
    let hits = 0;
    for (let k = 1; k < n; k++) {
      const s = k / n;
      wayAt(p, s, P);
      const up = P[1] - ground(P[0], P[2]);
      if (up < 0.3) return Infinity;
      // (the walker from head to foot, by 1.5 m: where they stand, and where at their pace they will be as the bird
      // comes by, `secs` over the whole way, off slowly and in slowly as stepFlight has it)
      if (P[1] < walker.y + 1) {
        const at = secs * (s < 0.5 ? sqrt(s / 2) : 1 - sqrt((1 - s) / 2)),
          wx = walker.x + (walker.vx || 0) * at,
          wz = walker.z + (walker.vz || 0) * at;
        if (
          hypot(P[0] - walker.x, P[2] - walker.z) < 1.5 ||
          hypot(P[0] - wx, P[2] - wz) < 1.5
        )
          return Infinity;
      }
      // (nothing counts within 1.5 m of either end: the perch's own tree stands there)
      // (standing is asked at the flight's own height: a log, a boulder or a post is passed over)
      if ((min(k, n - k) * far) / n > 1.5 && standing(P[0], P[2], 0.1, up)) {
        // (over 8 m up only the middle of a thick trunk is solid: what stands there is known by its foot and its
        // height alone, and a trunk has tapered and leant away from its foot by then)
        hits += up < 8 || standing(P[0], P[2], -0.6, up) ? SOLID : 1;
        if (hits >= most) return hits;
      }
    }
    return hits;
  };
  // Flies to a place: down off a perch and up onto the next in one swoop (a ground bird's rises and falls), by a
  // bent line of four points. False: no way there is clear, and it stays. then: what it does on arriving
  const fly = (bird, to, then, walker) => {
    const a = [bird.x, bird.y, bird.z],
      b = [to.x, to.y, to.z],
      dx = b[0] - a[0],
      dz = b[2] - a[2],
      d = hypot(dx, dz) || 0.01,
      // (it swoops no lower than half the lower end's height over the ground: a post's top is not a limb)
      dip = min(
        0.12 * d,
        1.6,
        0.5 * max(min(a[1] - ground(a[0], a[2]), b[1] - ground(b[0], b[2])), 0),
      ),
      up0 = bird.mode === 'ground' ? 0.25 * d + 0.6 : -dip,
      up1 = to.ground ? 0.2 * d + 0.5 : -dip * 1.2,
      wide = max(1, d / 25), // (a long flight may swing wider)
      // (after six fruitless tries it goes by the way with the least in it all the same: no bird is shut in for good)
      forced = bird.balks >= 6,
      secs = (hypot(d, b[1] - a[1]) * 1.08) / bird.kind.speed; // (about: for where the walker will be by then)
    // The first of its ways with nothing in it; with none, the one that passes near the fewest trunks, as long as it
    // goes through nothing solid
    let way = null,
      least = Infinity;
    for (const bow of BOWS) {
      for (const lift of LIFTS) {
        const sx = (-dz / d) * bow * wide,
          sz = (dx / d) * bow * wide,
          rise = lift + 0.2 * abs(bow),
          p = [
            a,
            [a[0] + dx * 0.3 + sx, a[1] + up0 + rise, a[2] + dz * 0.3 + sz],
            [a[0] + dx * 0.7 + sx, b[1] + up1 + rise, a[2] + dz * 0.7 + sz],
            b,
          ],
          hits = blocked(p, walker, forced ? least : min(least, SOLID), secs);
        if (hits < least) {
          least = hits;
          way = p;
        }
        // (a lift is tried only over the ground or the walker: what stands in a way is known by its foot alone)
        if (hits < Infinity) break;
      }
      if (!least) break;
    }
    if (!way || (least >= SOLID && !forced)) return false;
    // (how long it is, for the time it takes: a way bowed or lifted is longer than the straight one)
    let long = 0;
    for (let k = 1; k <= 8; k++) {
      wayAt(way, (k - 1) / 8, Q);
      wayAt(way, k / 8, P);
      long += hypot(P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]);
    }
    const from = bird.mode === 'perch' ? bird.seat : null;
    if (bird.seat && bird.seat !== to.seat) bird.seat.by = null;
    bird.flight = {
      p: way,
      t: 0,
      T: max((long * 1.04) / bird.kind.speed, 0.7),
      to,
      then,
      glide: 0,
      wait: 0.15, // seconds it crouches on its perch, turning to its way, before it pushes off
      from, // the seat it leaves: its feet are on it till then, and a fork's sway is let go of slowly
    };
    bird.mode = 'fly';
    bird.act = 'flying';
    bird.balks = 0;
    bird.seat = to.seat || null;
    if (to.seat) to.seat.by = bird;
    return true;
  };
  const flyToSeat = (bird, s, walker, then) =>
    fly(
      bird,
      {
        x: s.x,
        y: s.y + (s.type === 0 ? 0.016 : s.type === 2 ? 0.03 : 0.004),
        z: s.z,
        seat: s,
      },
      then,
      walker,
    );
  // Off to a seat of a set near a place (as pick has them): `first` if given, then pick's choice, one seat tried at
  // a call, so that no step bears four searches. True: gone. False: four had no clear way, and the try is counted
  const flyNear = (bird, walker, set, x, z, least, most, first, from) => {
    const tried = bird.tried,
      s =
        (!tried.length && first) ||
        pick(set, x, z, least, most, bird.seat, tried, from);
    if (s && flyToSeat(bird, s, walker)) {
      tried.length = 0;
      return true;
    }
    if (s && tried.push(s) < 4) return undefined; // (the next of them at the next step)
    tried.length = 0;
    bird.balks++;
    return false;
  };
  const call = (bird, kind, secs) => {
    bird.voice = {
      id: bird.voice.id + 1,
      kind,
      secs,
      until: bird.clock + secs,
    };
    bird.joinIn = undefined; // (it is laughing already: it does not join in as well)
    // (a kookaburra laughs every few minutes, not all day, and a cockatoo screeches as seldom; a lyrebird oftener)
    bird.callIn =
      secs + (bird.name === 'lyrebird' ? between(45, 120) : between(90, 240));
  };
  const calling = (bird) => bird.clock < bird.voice.until;
  // A call falls due: made if the walker is `within` hearing, it does not rain hard and no thunder has just rolled
  // (walker.hush, scene.js walkerNow: audio.js plays nothing then, and a bird must not be seen to call in silence),
  // else put off a while. Left waiting, every call a shower held back would be made in the step the shower eased
  const due = (bird, dt, d, within, walker) => {
    if ((bird.callIn -= dt) >= 0) return false;
    if (d < within && walker.rain < 0.6 && !walker.hush) return true;
    bird.callIn = between(4, 25);
    return false;
  };

  // ---- who lives where: kookaburras spread round the loop, the first one near the walk's start; the cockatoos
  // one flock; a lyrebird to each of two stretches of path, with a mound a few metres off it to display on
  const N = trail.length;
  const populate = () => {
    birds.length = 0;
    for (const s of seats) s.by = null;
    for (let k = 0; k < KOOKABURRAS; k++) {
      const at = trail[floor(N * (0.07 + (0.9 * k) / KOOKABURRAS)) % N],
        bird = make('kookaburra', at[0], at[1]),
        s = pick(low, at[0], at[1], 0, 60);
      bird.home = at;
      // (seated, its first move is as far off as any other: make()'s wait is a bird's found on the ground)
      if (s) {
        sit(bird, s);
        bird.wait = between(25, 70);
      }
    }
    const flockAt = trail[floor(N * 0.12)];
    for (let k = 0; k < COCKATOOS; k++) {
      const bird = make('cockatoo', flockAt[0] + k, flockAt[1]),
        s = pick(high.length ? high : low, flockAt[0], flockAt[1], 0, 80);
      bird.lead = k === 0;
      if (s) {
        sit(bird, s);
        bird.wait = between(35, 90);
      }
    }
    for (let k = 0; k < LYREBIRDS; k++) {
      const i = floor(N * (0.17 + 0.5 * k)) % N,
        at = trail[i],
        nx = trail[(i + 3) % N][1] - at[1],
        nz = -(trail[(i + 3) % N][0] - at[0]),
        nl = hypot(nx, nz) || 1;
      // (the mound: the first dry place free of the path, 5 to 9 m to one side of it)
      let mound = null;
      for (let tries = 0; tries < 24 && !mound; tries++) {
        const side = tries % 2 ? -1 : 1,
          r = 5 + (tries >> 1) * 0.4,
          p = avoid(
            at[0] + (nx / nl) * side * r,
            at[1] + (nz / nl) * side * r,
            0.6,
          );
        if (dry(p[0], p[1]) && !pale(p[0], p[1])) mound = p;
      }
      mound = mound || [at[0] + 6, at[1]];
      const bird = make('lyrebird', mound[0], mound[1]);
      Object.assign(bird, { home: at, mound, show: between(25, 60), tail: 0 });
    }
  };
  populate();
  let on = true,
    heed = true;

  // ---- what each does
  const lookAbout = (bird, dt, often) => {
    // the head turns to a new side now and then, quickly, and cocks at times
    bird.lookIn = (bird.lookIn ?? between(0.5, 3)) - dt;
    if (bird.lookIn < 0) {
      bird.headTo = between(-0.9, 0.9);
      bird.cockTo = chance() < 0.25 ? between(-0.35, 0.35) : 0;
      bird.lookIn = between(0.8, 4.5) / often;
    }
    bird.head = ease(bird.head, bird.headTo, 5 * dt);
    bird.cock = ease(bird.cock, bird.cockTo || 0, 3 * dt);
  };
  const stepKookaburra = (bird, dt, walker, d) => {
    if (bird.mode !== 'perch') return;
    if (calling(bird)) {
      // It laughs with its bill thrown up and its tail cocked and jerking, the whole bird shaking with it
      const t = bird.clock * 9;
      bird.nodTo = bird.voice.kind === 'laugh' ? 0.75 + 0.12 * sin(t) : 0.3;
      bird.fan = 0.25 + 0.2 * (0.5 + 0.5 * sin(t * 0.7));
      bird.ruffle = 0.35 + 0.25 * sin(t * 1.3);
      bird.headTo = 0;
    } else {
      // (the laugh over, its bill comes down: quiet, it nods only level or to the ground)
      if (bird.nodTo > 0.1) bird.nodTo = 0;
      bird.ruffle = ease(bird.ruffle, 0, 2 * dt);
      bird.fan = ease(bird.fan, 0, dt);
      lookAbout(bird, dt, 1);
      // (it watches the ground for something to eat: a long look down now and then)
      bird.watch = (bird.watch ?? between(4, 12)) - dt;
      if (bird.watch < 0) {
        bird.nodTo = bird.nodTo < -0.1 ? 0 : -0.45;
        bird.watch = bird.nodTo ? between(2, 5) : between(5, 14);
      }
      if (due(bird, dt, d, 70, walker)) {
        if (chance() < 0.6) {
          call(bird, 'laugh', 6.6); // (as long as its sound, sounds.js laughInto: 6.2 s)
          // (and the others in hearing join in, a moment after: those not laughing already)
          for (const other of birds)
            if (
              other !== bird &&
              other.name === 'kookaburra' &&
              other.mode === 'perch' &&
              !calling(other)
            )
              if (hypot(other.x - bird.x, other.z - bird.z) < 90)
                other.joinIn = between(0.8, 2.2);
        } else call(bird, 'chuckle', 1.4);
      }
      if (bird.joinIn !== undefined && (bird.joinIn -= dt) < 0) {
        bird.joinIn = undefined;
        call(bird, 'laugh', 6.5);
      }
    }
    bird.nod = ease(bird.nod, bird.nodTo, 4 * dt);
    // It moves on to another perch after a while, sooner when the walker comes close: half the way to the walker
    // along the path and HOP at most, the way that is open (a flight straight through the stand finds none clear)
    bird.wait -= dt;
    bird.again -= dt;
    const pressed = heed && d < bird.kind.leave;
    if (bird.again < 0 && ((bird.wait < 0 && !calling(bird)) || pressed)) {
      const gap = along(bird.seat.at, trailNear(walker.x, walker.z)[0]),
        aim = trail[(bird.seat.at + round(clamp(gap / 2, -HOP, HOP)) + N) % N],
        // (a try that found no way: it stays a few seconds, `again`, then makes for whichever seat is nearest it)
        gone = bird.balks
          ? flyNear(bird, walker, low, bird.x, bird.z, 5, HOP)
          : pressed
            ? flyNear(bird, walker, low, walker.x, walker.z, 12, 45)
            : flyNear(bird, walker, low, aim[0], aim[1], 5, HOP + 12, null, [
                bird.x,
                bird.z,
              ]);
      if (gone) bird.wait = between(25, 70);
      else if (gone === false) bird.again = between(2, 5);
    }
  };
  const stepCockatoo = (bird, dt, walker, d) => {
    if (bird.mode !== 'perch') return;
    lookAbout(bird, dt, 1.4);
    // the crest goes up at a call, at landing and when the walker is near; it sinks back slowly
    if (calling(bird) || (heed && d < 9)) bird.crestTo = 1;
    else if ((bird.crestIn = (bird.crestIn ?? 2) - dt) < 0) {
      bird.crestTo = chance() < 0.2 ? between(0.4, 1) : 0;
      bird.crestIn = between(2, 7);
    }
    bird.nodTo = calling(bird) ? 0.35 * sin(bird.clock * 7) : 0;
    bird.nod = ease(bird.nod, bird.nodTo, 5 * dt);
    if (due(bird, dt, d, 110, walker)) call(bird, 'screech', SCREECH);
    // The flock goes together: the leader chooses, the rest follow one after another. Mostly to forks high in
    // the gums a little way on along the walker's path, now and then down to the limbs beside it
    bird.wait -= dt;
    const pressed =
      heed &&
      d < bird.kind.leave &&
      bird.seat &&
      bird.seat.type < 2 &&
      !bird.goTo;
    if ((bird.lead && bird.wait < 0) || pressed) {
      const [at] = trailNear(walker.x, walker.z),
        goal = trail[(at + floor(between(18, 45))) % N],
        down = !pressed && chance() < 0.3 && low.length;
      let delay = 0;
      for (const other of birds) {
        // (one with a seat kept for it, goTo, is not told again: the seat kept before would stay kept for ever)
        if (other.name !== 'cockatoo' || other.mode !== 'perch' || other.goTo)
          continue;
        const s = pick(
          down ? low : high.length ? high : low,
          goal[0],
          goal[1],
          0,
          down ? 30 : 70,
          other.seat,
        );
        if (!s) continue;
        s.by = other; // (kept for it till it leaves)
        other.goTo = s;
        other.goIn = delay;
        delay += between(0.3, 1.1);
        other.wait = between(35, 90);
      }
    }
    if (bird.goTo && (bird.goIn -= dt) < 0) {
      // (to the seat kept for it, or one by it. With no clear way it keeps both seats and tries again: for a seat
      // some 20 m on the way, then for any near it, and on from there; after a few tries or hops it gives it up)
      const s = bird.goTo,
        set = s.type < 2 ? low : high,
        hop = bird.balks > 0,
        near =
          bird.balks > 1
            ? 0
            : min(1, 20 / (hypot(s.x - bird.x, s.z - bird.z) || 1)),
        hx = bird.x + (s.x - bird.x) * near,
        hz = bird.z + (s.z - bird.z) * near;
      s.by = null;
      const gone = hop
        ? flyNear(bird, walker, set, hx, hz, 5, 40, null, [bird.x, bird.z])
        : flyNear(bird, walker, set, s.x, s.z, 0, 50, s);
      if (gone && (!hop || bird.seat === s)) {
        bird.goTo = null;
        bird.hops = 0;
        // (taking off it screeches, the leader mostly: not in a downpour or the hush after thunder, as due())
        if (walker.rain < 0.6 && !walker.hush)
          if (chance() < (bird.lead ? 0.8 : 0.2))
            call(bird, 'screech', SCREECH);
      } else if (gone === undefined) s.by = bird;
      else if ((gone ? ++bird.hops : bird.hops) <= 8 && bird.balks < 4) {
        s.by = bird;
        bird.goIn = between(1, 2);
      } else {
        bird.goTo = null;
        bird.balks = bird.hops = 0;
      }
    }
  };
  // A lyrebird lives on the ground: it walks a few steps, stops and scratches the litter over, looks up; runs from
  // a walker who comes close; and now and then goes to its mound, throws its tail over its head and sings
  const stepLyrebird = (bird, dt, walker, d) => {
    if (bird.mode !== 'ground') return;
    const K = bird.kind,
      walkTo = (x, z, speed) => {
        const want = atan2(z - bird.z, x - bird.x),
          left = hypot(x - bird.x, z - bird.z),
          // (0.6 of its build's stride at a walk, the whole of it on the run: W_BIRD shears a leg to its reach, and
          // past the whole stride the leg is drawn out to twice its length)
          full = speed > 1.5 ? 1 : 0.6;
        bird.yaw += clamp(turnTo(bird.yaw, want), -5 * dt, 5 * dt);
        bird.stride = ease(bird.stride, full, 4 * dt);
        // (its stride as the instance carries it, in tenths: it gathers pace as that lengthens)
        const drawn = floor(bird.stride * 10 + 0.5) / 10,
          go = min(speed * dt * min(drawn / full, 1), left),
          p = avoid(
            bird.x + cos(bird.yaw) * go,
            bird.z + sin(bird.yaw) * go,
            0.3,
          );
        if (!dry(p[0], p[1])) return 0; // (it does not wade: there it stops, and thinks again)
        const moved = hypot(p[0] - bird.x, p[1] - bird.z);
        bird.x = p[0];
        bird.z = p[1];
        bird.y = ground(bird.x, bird.z);
        // (a cycle of its legs carries it two strides on, W_BIRD vsJay: turned by how far it did move and by the
        // stride as drawn, or a planted foot slides)
        if (drawn > 0)
          bird.step = (bird.step + moved / (2 * K.stride * drawn * K.len)) % 1;
        return left - go;
      };
    bird.tailTo = 0;
    bird.fanTo = 0;
    const pressed = heed && d < K.leave && bird.act !== 'flee';
    if (pressed) {
      // (away from the walker and off the path, a dozen metres)
      const a =
          atan2(bird.z - walker.z, bird.x - walker.x) + between(-0.5, 0.5),
        p = avoid(bird.x + cos(a) * 13, bird.z + sin(a) * 13, 0.5);
      bird.goal = dry(p[0], p[1]) ? p : [bird.mound[0], bird.mound[1]];
      bird.act = 'flee';
      bird.voice.until = -9; // (its song broken off: list() gives `singing` false at once)
    }
    if (bird.act === 'flee') {
      bird.nodTo = 0;
      bird.pitch = ease(bird.pitch, -0.05, 2 * dt);
      if (walkTo(bird.goal[0], bird.goal[1], 2.6) < 0.3) {
        bird.act = 'still';
        bird.wait = between(2, 5);
      }
    } else if (bird.act === 'walk' || bird.act === 'toMound') {
      bird.pitch = ease(bird.pitch, K.rest, dt);
      bird.nodTo = 0;
      if (
        walkTo(bird.goal[0], bird.goal[1], bird.act === 'walk' ? 0.55 : 0.9) <
        0.15
      ) {
        // (thunder since it set out: no display, which would be sung in silence; it tries another day)
        if (bird.act === 'toMound' && !walker.hush) {
          bird.act = 'display';
          bird.wait = between(16, 26);
          bird.faceTo =
            atan2(walker.z - bird.z, walker.x - bird.x) + between(-0.5, 0.5);
          call(bird, 'song', bird.wait);
        } else {
          bird.act = chance() < 0.75 ? 'scratch' : 'still';
          bird.wait = between(3, 9);
        }
      }
    } else if (bird.act === 'display') {
      // (the tail up and over, spread, and shivered as it sings: the shiver is W_BIRD's, by the scene's clock; it
      // turns slowly on its mound)
      bird.stride = ease(bird.stride, 0, 4 * dt);
      bird.yaw += clamp(turnTo(bird.yaw, bird.faceTo), -dt, dt);
      bird.faceTo += 0.12 * dt;
      bird.tailTo = 1;
      bird.fanTo = 1;
      bird.pitch = ease(bird.pitch, 0.22, dt);
      bird.nodTo = 0.15 + 0.1 * sin(bird.clock * 3.1);
      lookAbout(bird, dt, 0.6);
      if ((bird.wait -= dt) < 0) {
        bird.act = 'still';
        bird.wait = between(3, 6);
        bird.show = between(70, 150);
      }
    } else {
      // (stopped, its feet come together over a quarter of a second, not in one frame)
      bird.stride = ease(bird.stride, 0, 4 * dt);
      if (bird.act === 'scratch') {
        // (tipped forward, the bill to the ground, bobbing as it rakes)
        bird.pitch = ease(bird.pitch, -0.3, 2.5 * dt);
        bird.nodTo = -0.55 + 0.25 * sin(bird.clock * 8);
        bird.headTo = 0.3 * sin(bird.clock * 2.3);
        bird.head = ease(bird.head, bird.headTo, 4 * dt);
      } else {
        bird.pitch = ease(bird.pitch, K.rest + 0.1, 1.5 * dt);
        bird.nodTo = 0;
        lookAbout(bird, dt, 1);
      }
      // (a few notes sung where it stands, the tail down)
      if (due(bird, dt, d, 70, walker)) call(bird, 'phrase', 5);
      bird.show -= dt;
      if ((bird.wait -= dt) < 0) {
        if (
          bird.show < 0 &&
          d < 45 &&
          d > 9 &&
          walker.rain < 0.5 &&
          !walker.hush &&
          !calling(bird)
        ) {
          bird.act = 'toMound';
          bird.goal = bird.mound;
        } else {
          // (its next place: about its home stretch of path, mostly beside the path, at times on it)
          const [hx, hz] = bird.home,
            a = chance() * TAU,
            r = between(1.5, 7),
            p = avoid(hx + cos(a) * r, hz + sin(a) * r, 0.4);
          if (dry(p[0], p[1])) {
            bird.goal = p;
            bird.act = 'walk';
          } else bird.wait = 1;
        }
      }
    }
    bird.nod = ease(bird.nod, bird.nodTo, 5 * dt);
    bird.tail = ease(bird.tail, bird.tailTo, (bird.tailTo ? 0.9 : 0.6) * dt);
    bird.crest = bird.tail;
    bird.fan = ease(bird.fan, bird.fanTo * smooth(bird.tail), 2 * dt);
  };
  // On the wing: along its line, beating (a cockatoo in bursts with a glide between), turned the way it goes;
  // the legs reach forward and the tail spreads as it comes in
  const stepFlight = (bird, dt) => {
    const f = bird.flight,
      K = bird.kind;
    if (f.wait > 0) {
      // (first it crouches where it sits and turns to the way it will go, 9 rad a second at most as a landed bird
      // turns; the crouch's time runs only once it nearly faces that way, then it pushes off)
      const turn = turnTo(
        bird.yaw,
        atan2(f.p[1][2] - f.p[0][2], f.p[1][0] - f.p[0][0]),
      );
      bird.yaw += clamp(turn, -9 * dt, 9 * dt);
      if (abs(turn) < 0.3) f.wait -= dt;
      bird.pitch = ease(bird.pitch, K.rest - 0.3, 2 * dt);
      return;
    }
    f.t = min(f.t + dt / f.T, 1);
    const s = f.t < 0.5 ? 2 * f.t * f.t : 1 - 2 * (1 - f.t) * (1 - f.t), // (off slowly, in slowly)
      at = wayAt(f.p, s, P),
      vx = at[0] - bird.x,
      vy = at[1] - bird.y,
      vz = at[2] - bird.z;
    if (hypot(vx, vz) > 1e-5) {
      const turn = turnTo(bird.yaw, atan2(vz, vx));
      bird.roll = ease(
        bird.roll,
        clamp((-turn / max(dt, 1e-3)) * 0.25, -0.5, 0.5),
        2 * dt,
      );
      bird.yaw += clamp(turn, -10 * dt, 10 * dt);
      bird.pitch = ease(
        bird.pitch,
        clamp(atan2(vy, hypot(vx, vz)) * 0.7 + 0.08, -0.5, 0.7),
        3 * dt,
      );
    }
    bird.x = at[0];
    bird.y = at[1];
    bird.z = at[2];
    const left = (1 - f.t) * f.T;
    bird.air = 1;
    bird.spread = min(1, bird.spread + 5 * dt);
    bird.fwd = smooth(clamp(1 - left / 0.45, 0, 1));
    bird.fan = ease(bird.fan, max(0.25, bird.fwd), 4 * dt);
    if (left < 0.4) bird.pitch = ease(bird.pitch, 0.6, 4 * dt);
    // (a cockatoo: a few stiff shallow beats, then a glide on bowed wings; the others beat all the way)
    f.glide -= dt;
    if (K.kind === 3 && f.glide < -between(0.7, 1.3) && left > 0.8)
      f.glide = between(0.35, 0.7);
    // (gliding, the wings come to their bowed place the nearer way round the beat, in a tenth of a second)
    if (f.glide > 0) bird.phase += turnTo(bird.phase, 0.5) * min(1, dt / 0.1);
    else bird.phase += TAU * K.beat * dt;
    bird.head = ease(bird.head, 0, 4 * dt);
    bird.nod = ease(bird.nod, 0, 4 * dt);
    if (f.t >= 1) {
      const then = f.then,
        to = f.to;
      bird.flight = null;
      if (to.seat) sit(bird, to.seat, true);
      else
        Object.assign(bird, {
          mode: 'ground',
          act: 'still',
          air: 0,
          spread: 0,
          fan: 0,
          fwd: 0,
          roll: 0,
          pitch: K.rest,
        });
      bird.crestTo = 1;
      bird.crestIn = between(1.5, 3);
      if (then) then(bird);
    }
  };
  const step = (dt, walker) => {
    for (const bird of birds) {
      bird.clock += dt;
      if (bird.held) continue;
      const d = hypot(bird.x - walker.x, bird.z - walker.z);
      if (bird.mode === 'perch') {
        // (come in on the wing, its wings fold and its tail shuts in a fifth of a second, and it turns to how it
        // will sit and comes upright; sat a while, all of this changes nothing)
        bird.spread = max(0, bird.spread - dt / 0.15);
        bird.roll = ease(bird.roll, 0, 5 * dt);
        bird.pitch = ease(bird.pitch, bird.kind.rest, 3 * dt);
        bird.yaw += clamp(
          turnTo(bird.yaw, bird.yawTo) * min(1, dt / 0.1),
          -8 * dt,
          8 * dt,
        );
        if (bird.settle > 0) {
          bird.settle -= dt;
          bird.fan = max(0, bird.fan - dt / 0.2);
        }
      }
      if (bird.mode === 'fly') stepFlight(bird, dt);
      else if (bird.mode === 'ground' && bird.name !== 'lyrebird') {
        // (a bird of the trees found on the ground goes up to a seat near it, once it has a clear way to one)
        if (
          (bird.wait -= dt) < 0 &&
          flyNear(bird, walker, low, bird.x, bird.z, 0, 200) === false
        )
          bird.wait = between(2, 5);
      } else if (bird.name === 'kookaburra')
        stepKookaburra(bird, dt, walker, d);
      else if (bird.name === 'cockatoo') stepCockatoo(bird, dt, walker, d);
      else stepLyrebird(bird, dt, walker, d);
      if (bird.name === 'cockatoo')
        bird.crest = ease(
          bird.crest,
          bird.crestTo,
          (bird.crestTo > bird.crest ? 5 : 0.8) * dt,
        );
    }
  };

  // ---- the instances, by mesh (each species' near and far), the blots, and the sticks under those on a limb
  const SLOTS = 6;
  const data = new Float32Array(MOST * 32),
    blots = new Float32Array(MOST * 8),
    counts = new Array(SLOTS + 2).fill(0),
    order = [];
  // the seat a bird's feet are on: its own while it is perched, the one it is leaving while it crouches to go
  const under = (bird) =>
    bird.mode === 'perch'
      ? bird.seat
      : bird.flight && bird.flight.wait > 0
        ? bird.flight.from
        : null;
  // (a fork high in a gum, `share` of its sway)
  const rock = (s, share, walker) => {
    if (s && s.type === 2 && share > 0)
      swayAdd(s.x, s.z, s.h, walker.time || 0, walker.wind || 0, share);
  };
  const write = (walker) => {
    order.length = 0;
    counts.fill(0);
    if (on)
      for (const bird of birds) {
        bird.far = hypot(
          bird.x - walker.x,
          bird.y - walker.y,
          bird.z - walker.z,
        );
        if (bird.far > 140) {
          bird.swx = bird.swz = 0; // (not drawn: list() gives its rest place)
          continue;
        }
        // (through the glass a bird is as near as it looks: the near mesh by that)
        bird.slot =
          bird.kind.slot + (bird.far / (walker.zoom || 1) < NEAR ? 0 : 1);
        order.push(bird);
      }
    order.sort((a, b) => a.slot - b.slot);
    order.forEach((bird, k) => {
      const K = bird.kind,
        q = qMul(
          qAxis(0, 1, 0, PI / 2 - bird.yaw),
          qMul(qAxis(1, 0, 0, -bird.pitch), qAxis(0, 0, 1, bird.roll)),
        ),
        o = k * 16,
        f = bird.flight,
        // (the test W_BIRD itself makes of a bird that walks, as birds.js has it for a raven: a perched cockatoo
        // must send its walk here too, nothing, or vsJay reads a stride in its wings' last phase)
        walks = K.kind !== 2 && bird.air < 0.5 && bird.spread < 0.01;
      // A fork high in a gum rocks in the wind (above Low: walker.sway is the shader's own factor) and the bird
      // on it goes with it; the sway is let go over the first second of a flight and taken up over the last
      SW[0] = SW[1] = 0;
      if (walker.sway > 0) {
        if (!f) rock(under(bird), walker.sway, walker);
        else {
          rock(f.from, walker.sway * (1 - smooth(min(f.t * f.T, 1))), walker);
          rock(
            f.to.seat,
            walker.sway * smooth(clamp(1 - (1 - f.t) * f.T, 0, 1)),
            walker,
          );
        }
      }
      data.set([bird.x + SW[0], bird.y, bird.z + SW[1], K.len, ...q], o);
      // (kept for list(): the spotting ring must find the bird where it is drawn, not at its fork's rest place)
      bird.swx = SW[0];
      bird.swz = SW[1];
      data[o + 8] = K.kind + bird.seed * 0.99;
      // (on its feet with its wings shut: its walk instead of the wings' phase, the stride in tenths, which vsJay
      // does not clamp: a run's is over 1)
      data[o + 9] = walks
        ? floor(clamp(bird.stride, 0, 2.5) * 10 + 0.5) + (bird.step % 1) * 0.999
        : ((bird.phase % TAU) + TAU) % TAU;
      data[o + 10] = bird.spread + 2 * bird.air;
      data[o + 11] =
        floor(clamp(bird.fan, 0, 1) * 15 + 0.5) +
        clamp(bird.head, -1, 1) * 0.45 +
        0.5;
      // (a lyrebird's fan rides where another bird's ruffle does, and W_BIRD's lyre reads it there: the fifteenths
      // above open its tail in jerks; it never ruffles)
      data[o + 12] =
        floor(clamp(bird.crest, 0, 1) * 31 + 0.5) +
        clamp(K.kind === 4 ? bird.fan : bird.ruffle, 0, 1) * 0.9 +
        0.05;
      const perch = under(bird),
        grip = !perch
          ? 0
          : perch.type === 1
            ? 0.3
            : perch.type === 2
              ? 0.45
              : 1;
      data[o + 13] =
        floor(grip * 15 + 0.5) + clamp(bird.fwd, 0, 1) * 0.9 + 0.05;
      data[o + 14] = bird.pitch;
      // (the head keeps level while the body is pitched: most of the pitch taken back out of it)
      data[o + 15] =
        floor(
          (clamp(-0.85 * max(bird.pitch - 0.1, 0) + bird.nod, -1.9, 1.9) + 2) *
            40 +
            0.5,
        ) +
        clamp(bird.cock, -0.5, 0.5) * 0.9 +
        0.5;
      counts[bird.slot]++;
      // the blot under it on the ground: on the ground's own slope, fainter the higher the bird
      const below = ground(bird.x, bird.z),
        up = max(bird.y - below, 0);
      if (up < 0.4) {
        blots.set(
          [
            bird.x,
            below + 0.012,
            bird.z,
            K.len * (0.6 + up * 1.2),
            0.5 * (1 - up / 0.4),
            (ground(bird.x + 0.1, bird.z) - ground(bird.x - 0.1, bird.z)) / 0.2,
            (ground(bird.x, bird.z + 0.1) - ground(bird.x, bird.z - 0.1)) / 0.2,
            0,
          ],
          counts[SLOTS]++ * 8,
        );
      }
    });
    // a round stick under each one on a dead limb near the walker (the limb itself is a flat card): near as the
    // glass shows it, as the near mesh is chosen, whose toes close on it
    let at = order.length;
    for (const bird of order) {
      const s = under(bird);
      if (
        !s ||
        (s.type !== 0 && !bird.held) ||
        bird.far / (walker.zoom || 1) > 18
      )
        continue;
      let q = qAxis(0, 1, 0, PI / 2 - (bird.yaw + PI / 2)),
        mid = [bird.x, bird.y - 0.016, bird.z];
      if (s.type === 0 && !bird.held) {
        const a = branch(s.k, 0.58),
          b = branch(s.k, 0.66);
        q = qMul(
          qAxis(0, 1, 0, PI / 2 - atan2(b[2] - a[2], b[0] - a[0])),
          qAxis(1, 0, 0, -atan2(b[1] - a[1], hypot(b[0] - a[0], b[2] - a[2]))),
        );
        mid = [s.x, s.y, s.z];
      }
      data.set(
        [...mid, 0.55, ...q, 0, 0, 0, 0.5, 0.05, 0.05, 0, 80.5],
        at++ * 16,
      );
      counts[SLOTS + 1]++;
    }
  };

  return {
    data,
    blots,
    counts,
    slots: SLOTS,
    // the spotting list (scene.js spotStep, spotting.ts): in the order the page lists them; level 1 easy to 3 hard
    species: [
      {
        id: 'kookaburra',
        name: 'Laughing Kookaburra',
        level: 1,
        where: 'Low limbs beside the path',
      },
      {
        id: 'cockatoo',
        name: 'Sulphur-crested Cockatoo',
        level: 1,
        where: 'High in the gums, and flying over',
      },
      {
        id: 'lyrebird',
        name: 'Superb Lyrebird',
        level: 2,
        where: 'On the ground near the path, scratching',
      },
    ],
    update(dt, walker) {
      for (let left = min(dt, 2); left > 1e-6; left -= 1 / 30)
        step(min(left, 1 / 30), walker);
      write(walker);
    },
    // list(): every bird's species, place and what it is doing; voice: its call (id counts them, kind names it, secs:
    // how long); singing: not over, false a moment past its length (a last note rings out) or at once if broken off
    list: () =>
      birds.map((bird) => ({
        species: bird.name,
        len: bird.kind.len,
        at: [bird.x + (bird.swx || 0), bird.y, bird.z + (bird.swz || 0)],
        facing: bird.yaw,
        state:
          bird.mode === 'fly'
            ? 'flying'
            : bird.mode === 'perch'
              ? 'perched'
              : bird.act,
        voice: bird.voice,
        singing: bird.clock < bird.voice.until + 1.5,
        to: bird.flight
          ? [bird.flight.to.x, bird.flight.to.y, bird.flight.to.z]
          : null,
      })),
    on(to) {
      if (to !== undefined) on = !!to;
      return on;
    },
    heed(to) {
      if (to !== undefined) heed = !!to;
      return heed;
    },
    perches: () => seats.length,
    count: () => birds.length,
    // hold(k, pose, s, x, z, yaw): bird k held for a still at a place, facing a way. 'perch': on a stick a metre
    // and a half up (a cockatoo's crest raised by s); 'laugh': so, its bill up; 'ground'; 'scratch'; 'display': a
    // lyrebird's tail raised by s; 'wing': in the air, s of the way through a beat. Without a pose it is let go
    hold(k, pose, s = 0.5, x, z, yaw) {
      const bird = birds[k];
      if (!bird) return;
      bird.held = !!pose;
      if (!pose) {
        // (let go, it is back where it lives: a seat for a bird of the trees, its mound for a lyrebird; with no
        // seat free a bird of the trees is on the ground where it was, to fly up when one is)
        const s =
          bird.name === 'lyrebird'
            ? null
            : pick(
                bird.name === 'cockatoo' && high.length ? high : low,
                bird.x,
                bird.z,
                8,
                300,
              );
        // (the seat it had is free again, whether it was held or not)
        if (bird.seat) bird.seat.by = null;
        bird.seat = null;
        if (s) sit(bird, s);
        else {
          const at = bird.mound || [bird.x, bird.z];
          Object.assign(bird, {
            x: at[0],
            z: at[1],
            y: ground(at[0], at[1]),
            mode: 'ground',
            act: 'still',
            flight: null,
            tail: 0,
            crest: 0,
            fan: 0,
            pitch: bird.kind.rest,
            // (and nothing of the pose it was held in is left on it: stepLyrebird sets none of these)
            spread: 0,
            air: 0,
            phase: 0,
            roll: 0,
            stride: 0,
            fwd: 0,
            nod: 0,
          });
        }
        return;
      }
      if (bird.seat) bird.seat.by = null;
      const K = bird.kind,
        up =
          pose === 'perch' || pose === 'laugh'
            ? 1.5
            : pose === 'wing'
              ? 1.7
              : 0;
      Object.assign(bird, {
        seat: null,
        flight: null,
        x: x ?? bird.x,
        z: z ?? bird.z,
        yaw: yaw ?? bird.yaw,
        yawTo: yaw ?? bird.yaw,
        settle: 0,
        mode:
          up && pose !== 'wing' ? 'perch' : pose === 'wing' ? 'fly' : 'ground',
        act: 'still',
        pitch:
          pose === 'wing'
            ? 0.1
            : pose === 'scratch'
              ? -0.3
              : pose === 'display'
                ? 0.22
                : up
                  ? K.rest
                  : K.rest + (K.kind === 2 ? -0.4 : 0),
        roll: 0,
        spread: pose === 'wing' ? 1 : 0,
        air: pose === 'wing' ? 1 : 0,
        phase: pose === 'wing' ? s * TAU : 0,
        fan: pose === 'wing' ? 0.4 : pose === 'display' ? smooth(s) : 0,
        head: pose === 'laugh' ? 0 : 0.35,
        nod: pose === 'laugh' ? 0.75 : pose === 'scratch' ? -0.6 : 0,
        cock: 0,
        crest: pose === 'display' || K.kind === 3 ? s : 0,
        crestTo: s,
        ruffle: pose === 'laugh' ? 0.4 : 0,
        fwd: 0,
        stride: 0,
      });
      bird.y = ground(bird.x, bird.z) + up;
      bird.seat =
        up && pose !== 'wing'
          ? { type: 3, x: bird.x, y: bird.y, z: bird.z }
          : null;
    },
    // (birds.js's other answers, of which this forest has none: scene.js asks them of either)
    act: () => {},
    cross: () => [-1, 'none in this forest'],
    ravens: () => 0,
    flyover: () => [-1, 'none in this forest'],
  };
}
