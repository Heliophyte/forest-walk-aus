// ============================================================================
// ausbirds: the ash forest's birds (biome.js): kookaburras, cockatoos, lyrebirds
// ============================================================================
// The same instances birds.js writes (16 floats each; shaders.js W_BIRD vsJay poses them) and the same answers to
// scene.js, from a smaller mind: who sits where, who flies, who walks, who calls. A call is an event (voice: a
// count and a kind) that audio.js hears through list(), so a bird is seen to make the sound it makes.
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
  sin,
  sqrt,
  TAU,
} from './math.js';

// What each is. kind: the shader's species (W_BIRD formOf: 2, 3, 4); slot: its near mesh among scene.js's (the far
// one follows it); len: metres to one length of its build; rest: how upright it sits; speed: on the wing, m/s;
// beat: wingbeats a second; leave: how near the walker comes before it goes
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
  },
  lyrebird: {
    kind: 4,
    slot: 4,
    len: 0.5,
    rest: 0.12,
    speed: 6,
    beat: 6,
    leave: 6.5,
  },
};
// How many of each, to turn without reading the code
export const KOOKABURRAS = 3,
  COCKATOOS = 4,
  LYREBIRDS = 2;
const MOST = 16; // the most birds there may be at once: the instance buffers are made once
const NEAR = 12; // metres: beyond it the far mesh
const WALK = 0.4; // a lyrebird's stride, in its lengths (W_BIRD Form.stride), and a cockatoo's
const WADDLE = 0.14;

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

// ground(x, z): the ground's height. avoid(x, z, pad): the place pushed out of trunks and rocks. dry(x, z): no
// water there. perches: world.js's dead limbs (8 numbers each); tops: post tops (x y z each); roosts: forks high
// in the gums (x y z each); trail: the loop's points, a metre apart; pale(x, z): on the path itself
export function makeAusBirds({
  ground,
  avoid,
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
  // the nearest free seat of a set to a place, from `least` to `most` metres off it, a little at random
  const pick = (set, x, z, least, most, not) => {
    let best = null,
      bs = 1e9;
    for (const s of set) {
      const d = hypot(s.x - x, s.z - z);
      if (s.by || s === not || d < least || d > most) continue;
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
      bird = {
        kind: K,
        name,
        x,
        y: ground(x, z),
        z,
        yaw: chance() * TAU,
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
      };
    birds.push(bird);
    return bird;
  };
  const sit = (bird, s) => {
    if (bird.seat) bird.seat.by = null;
    bird.seat = s;
    s.by = bird;
    // (on a limb its feet are a little over the limb's middle line: the stick under it is so thick)
    Object.assign(bird, {
      x: s.x,
      y: s.y + (s.type === 0 ? 0.016 : s.type === 2 ? 0.03 : 0.004),
      z: s.z,
      yaw: s.face,
      mode: 'perch',
      act: 'still',
      pitch: bird.kind.rest,
      roll: 0,
      spread: 0,
      air: 0,
      fan: 0,
      fwd: 0,
      flight: null,
    });
  };
  // Flies to a place: down off a perch and up onto the next in one swoop (a ground bird's rises and falls), by a
  // bent line of four points. then: what it does on arriving
  const fly = (bird, to, then) => {
    if (bird.seat && bird.seat !== to.seat) bird.seat.by = null;
    const a = [bird.x, bird.y, bird.z],
      b = [to.x, to.y, to.z],
      d = hypot(b[0] - a[0], b[2] - a[2]) || 0.01,
      dip = min(0.12 * d, 1.6),
      up0 = bird.mode === 'ground' ? 0.25 * d + 0.6 : -dip,
      up1 = to.ground ? 0.2 * d + 0.5 : -dip * 1.2;
    bird.flight = {
      p: [
        a,
        [a[0] + (b[0] - a[0]) * 0.3, a[1] + up0, a[2] + (b[2] - a[2]) * 0.3],
        [a[0] + (b[0] - a[0]) * 0.7, b[1] + up1, a[2] + (b[2] - a[2]) * 0.7],
        b,
      ],
      t: 0,
      T: max((hypot(d, b[1] - a[1]) * 1.08) / bird.kind.speed, 0.7),
      to,
      then,
      glide: 0,
    };
    bird.mode = 'fly';
    bird.act = 'flying';
    bird.seat = to.seat || null;
    if (to.seat) to.seat.by = bird;
  };
  const flyToSeat = (bird, s, then) =>
    fly(
      bird,
      {
        x: s.x,
        y: s.y + (s.type === 0 ? 0.016 : s.type === 2 ? 0.03 : 0.004),
        z: s.z,
        seat: s,
      },
      then,
    );
  const call = (bird, kind, secs) => {
    bird.voice = {
      id: bird.voice.id + 1,
      kind,
      secs,
      until: bird.clock + secs,
    };
    // (a kookaburra laughs every few minutes, not all day, and a cockatoo screeches as seldom; a lyrebird oftener)
    bird.callIn =
      secs + (bird.name === 'lyrebird' ? between(45, 120) : between(90, 240));
  };
  const calling = (bird) => bird.clock < bird.voice.until;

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
      if (s) sit(bird, s);
    }
    const flockAt = trail[floor(N * 0.12)];
    for (let k = 0; k < COCKATOOS; k++) {
      const bird = make('cockatoo', flockAt[0] + k, flockAt[1]),
        s = pick(high.length ? high : low, flockAt[0], flockAt[1], 0, 80);
      bird.lead = k === 0;
      if (s) sit(bird, s);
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
      bird.ruffle = ease(bird.ruffle, 0, 2 * dt);
      bird.fan = ease(bird.fan, 0, dt);
      lookAbout(bird, dt, 1);
      // (it watches the ground for something to eat: a long look down now and then)
      bird.watch = (bird.watch ?? between(4, 12)) - dt;
      if (bird.watch < 0) {
        bird.nodTo = bird.nodTo < -0.1 ? 0 : -0.45;
        bird.watch = bird.nodTo ? between(2, 5) : between(5, 14);
      }
      bird.callIn -= dt;
      if (bird.callIn < 0 && d < 70 && walker.rain < 0.6) {
        if (chance() < 0.6) {
          call(bird, 'laugh', 7.5);
          // (and the others in hearing join in, a moment after)
          for (const other of birds)
            if (
              other !== bird &&
              other.name === 'kookaburra' &&
              other.mode === 'perch'
            )
              if (hypot(other.x - bird.x, other.z - bird.z) < 90)
                other.joinIn = between(0.8, 2.2);
        } else call(bird, 'chuckle', 2);
      }
      if (bird.joinIn !== undefined && (bird.joinIn -= dt) < 0) {
        bird.joinIn = undefined;
        call(bird, 'laugh', 6.5);
      }
    }
    bird.nod = ease(bird.nod, bird.nodTo, 4 * dt);
    // it moves on to another perch after a while, sooner when the walker comes close
    bird.wait -= dt;
    const pressed = heed && d < bird.kind.leave;
    if ((bird.wait < 0 && !calling(bird)) || pressed) {
      const s = pressed
        ? pick(low, walker.x, walker.z, 12, 45, bird.seat)
        : pick(
            low,
            (bird.x + walker.x) / 2,
            (bird.z + walker.z) / 2,
            5,
            40,
            bird.seat,
          );
      bird.wait = between(25, 70);
      if (s) flyToSeat(bird, s);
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
    bird.callIn -= dt;
    if (bird.callIn < 0 && d < 110 && walker.rain < 0.6)
      call(bird, 'screech', 2.2);
    // The flock goes together: the leader chooses, the rest follow one after another. Mostly to forks high in
    // the gums a little way on along the walker's path, now and then down to the limbs beside it
    bird.wait -= dt;
    const pressed =
      heed && d < bird.kind.leave && bird.seat && bird.seat.type < 2;
    if ((bird.lead && bird.wait < 0) || pressed) {
      const [at] = trailNear(walker.x, walker.z),
        goal = trail[(at + floor(between(18, 45))) % N],
        down = !pressed && chance() < 0.3 && low.length;
      let delay = 0;
      for (const other of birds) {
        if (other.name !== 'cockatoo' || other.mode !== 'perch') continue;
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
      const s = bird.goTo;
      bird.goTo = null;
      s.by = null;
      flyToSeat(bird, s);
      if (chance() < (bird.lead ? 0.8 : 0.2)) call(bird, 'screech', 2.2);
    }
  };
  // A lyrebird lives on the ground: it walks a few steps, stops and scratches the litter over, looks up; runs from
  // a walker who comes close; and now and then goes to its mound, throws its tail over its head and sings
  const stepLyrebird = (bird, dt, walker, d) => {
    if (bird.mode !== 'ground') return;
    const K = bird.kind,
      walkTo = (x, z, speed) => {
        const want = atan2(z - bird.z, x - bird.x),
          left = hypot(x - bird.x, z - bird.z);
        bird.yaw += clamp(turnTo(bird.yaw, want), -5 * dt, 5 * dt);
        const go = min(speed * dt, left),
          p = avoid(
            bird.x + cos(bird.yaw) * go,
            bird.z + sin(bird.yaw) * go,
            0.3,
          );
        if (!dry(p[0], p[1])) return 0; // (it does not wade: there it stops, and thinks again)
        bird.x = p[0];
        bird.z = p[1];
        bird.y = ground(bird.x, bird.z);
        bird.stride = 1;
        // (a cycle of its legs carries it two strides on: W_BIRD vsJay)
        bird.step = (bird.step + go / (2 * WALK * K.len)) % 1;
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
      bird.voice.until = 0;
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
        if (bird.act === 'toMound') {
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
      // (the tail up and over, spread, and shivered as it sings; it turns slowly on its mound)
      bird.stride = 0;
      bird.yaw += clamp(turnTo(bird.yaw, bird.faceTo), -dt, dt);
      bird.faceTo += 0.12 * dt;
      bird.tailTo = 1;
      bird.fanTo = 0.9 + 0.1 * sin(bird.clock * 23);
      bird.pitch = ease(bird.pitch, 0.22, dt);
      bird.nodTo = 0.15 + 0.1 * sin(bird.clock * 3.1);
      lookAbout(bird, dt, 0.6);
      if ((bird.wait -= dt) < 0) {
        bird.act = 'still';
        bird.wait = between(3, 6);
        bird.show = between(70, 150);
      }
    } else {
      bird.stride = 0;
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
      bird.callIn -= dt;
      if (bird.callIn < 0 && d < 70 && walker.rain < 0.6)
        call(bird, 'phrase', 5);
      bird.show -= dt;
      if ((bird.wait -= dt) < 0) {
        if (
          bird.show < 0 &&
          d < 45 &&
          d > 9 &&
          walker.rain < 0.5 &&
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
    f.t = min(f.t + dt / f.T, 1);
    const s = f.t < 0.5 ? 2 * f.t * f.t : 1 - 2 * (1 - f.t) * (1 - f.t), // (off slowly, in slowly)
      u = 1 - s,
      w = [u * u * u, 3 * u * u * s, 3 * u * s * s, s * s * s],
      at = [0, 1, 2].map((i) =>
        f.p.reduce((sum, p, k) => sum + p[i] * w[k], 0),
      ),
      vx = at[0] - bird.x,
      vy = at[1] - bird.y,
      vz = at[2] - bird.z;
    if (hypot(vx, vz) > 1e-5) {
      const yaw = atan2(vz, vx),
        turn = turnTo(bird.yaw, yaw);
      bird.roll = ease(
        bird.roll,
        clamp((-turn / max(dt, 1e-3)) * 0.25, -0.5, 0.5),
        2 * dt,
      );
      bird.yaw = yaw;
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
    bird.spread = min(1, f.t * f.T * 5);
    bird.fwd = smooth(clamp(1 - left / 0.45, 0, 1));
    bird.fan = max(0.25, bird.fwd);
    if (left < 0.4) bird.pitch = ease(bird.pitch, 0.6, 4 * dt);
    // (a cockatoo: a few stiff shallow beats, then a glide on bowed wings; the others beat all the way)
    f.glide -= dt;
    if (K.kind === 3 && f.glide < -between(0.7, 1.3) && left > 0.8)
      f.glide = between(0.35, 0.7);
    if (f.glide > 0) bird.phase = ease(bird.phase % TAU, 0.5, 6 * dt);
    else bird.phase += TAU * K.beat * dt;
    bird.head = ease(bird.head, 0, 4 * dt);
    bird.nod = ease(bird.nod, 0, 4 * dt);
    if (f.t >= 1) {
      const then = f.then,
        to = f.to;
      bird.flight = null;
      if (to.seat) sit(bird, to.seat);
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
      if (bird.mode === 'fly') stepFlight(bird, dt);
      else if (bird.mode === 'ground' && bird.name !== 'lyrebird') {
        // (a bird of the trees found on the ground goes up to the nearest seat)
        const s = pick(low, bird.x, bird.z, 0, 200);
        if (s && (bird.wait -= dt) < 0) flyToSeat(bird, s);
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
        if (bird.far > 140) continue;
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
        walks = K.kind !== 2 && bird.mode === 'ground' && bird.spread < 0.01;
      data.set([bird.x, bird.y, bird.z, K.len, ...q], o);
      data[o + 8] = K.kind + bird.seed * 0.99;
      // (on the ground with its wings shut: its walk instead of the wings' phase, as birds.js writes a raven's)
      data[o + 9] = walks
        ? floor(clamp(bird.stride, 0, 1) * 10 + 0.5) + (bird.step % 1) * 0.999
        : ((bird.phase % TAU) + TAU) % TAU;
      data[o + 10] = bird.spread + 2 * bird.air;
      data[o + 11] =
        floor(clamp(bird.fan, 0, 1) * 15 + 0.5) +
        clamp(bird.head, -1, 1) * 0.45 +
        0.5;
      data[o + 12] =
        floor(clamp(bird.crest, 0, 1) * 31 + 0.5) +
        clamp(bird.ruffle, 0, 1) * 0.9 +
        0.05;
      const grip =
        bird.mode !== 'perch'
          ? 0
          : bird.seat && bird.seat.type === 1
            ? 0.3
            : bird.seat && bird.seat.type === 2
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
      const under = ground(bird.x, bird.z),
        up = bird.y - under;
      if (up < 0.4) {
        blots.set(
          [
            bird.x,
            under + 0.012,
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
    // a round stick under each one on a dead limb near the walker (the limb itself is a flat card)
    let at = order.length;
    for (const bird of order) {
      const s = bird.seat;
      if (
        bird.mode !== 'perch' ||
        !s ||
        (s.type !== 0 && !bird.held) ||
        bird.far > 18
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
    // list(): every bird's species, place and what it is doing; voice: its call (id counts them, kind names it,
    // secs: how long it goes on); singing: still at it (a lyrebird that runs off breaks its song off)
    list: () =>
      birds.map((bird) => ({
        species: bird.name,
        len: bird.kind.len,
        at: [bird.x, bird.y, bird.z],
        facing: bird.yaw,
        state:
          bird.mode === 'fly'
            ? 'flying'
            : bird.mode === 'perch'
              ? 'perched'
              : bird.act,
        voice: bird.voice,
        singing: calling(bird),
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
        // (let go, it is back where it lives: a seat for a bird of the trees, its mound for a lyrebird)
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
        bird.seat = null;
        if (s) sit(bird, s);
        else if (bird.mound)
          Object.assign(bird, {
            x: bird.mound[0],
            z: bird.mound[1],
            y: ground(bird.mound[0], bird.mound[1]),
            mode: 'ground',
            act: 'still',
            tail: 0,
            crest: 0,
            fan: 0,
            pitch: bird.kind.rest,
          });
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
    cross: () => false,
    ravens: () => 0,
    flyover: () => false,
  };
}
