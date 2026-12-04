// Stills and a world fingerprint from a running `codetik dev --no-iframe`, for judging a change and for proving
// that one changed nothing. Not part of the tik: `codetik publish` drops scripts/.
//
//   xvfb-run -a -s "-screen 0 1920x1200x24" node scripts/shots.cjs <outdir> [--size 390x844] [--tier Medium]
//       [--biome north] [--views 0,1,2,3,4,5] [--stand "x,z,tx,tz;..."] [--near trunk,young] [--weather clear]
//       [--up 0.25]
//       [--url http://127.0.0.1:5173/]
//
// It needs Playwright with its own Chromium, and a display: a headless Chromium cannot hand a WebGPU canvas to its
// compositor without a GPU (the load dies at its first frame), a headed one on Xvfb can. On a machine without a
// GPU the frame is drawn in software: a load takes minutes and a frame seconds, so every still waits for the
// picture to stop changing.
//
// Writes view<N>.png per viewpoint (scene.js VIEWS), stand<N>.png per --stand, atlas<0-2>.png and outline<0-2>.png
// (the foliage atlas's layers, and their outlines alone) and
// fingerprint.json: every block of bytes the load hands the GPU or reads back from it, by loading stage. Two
// loads of the same code give the same fingerprint, so a refactor that leaves it alone has moved no tree.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const out = args[0];
if (!out) {
  console.error('usage: node scripts/shots.cjs <outdir> [options]');
  process.exit(2);
}
const opt = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? fallback : args[at + 1];
};
const [W, H] = opt('size', '390x844').split('x').map(Number);
const tier = opt('tier', '');
const biome = opt('biome', '');
const views = opt('views', '0,1,2,3,4,5')
  .split(',')
  .filter(Boolean)
  .map(Number);
const weather = opt('weather', 'clear');
const up = Number(opt('up', '0')); // metres the eye's target is raised by, to look up into the crowns
// --near trunk,young: for each kind (scene.d.ts debug.near) the one nearest the walk's start, from 7 m, from 3 m
// looking up it, and from 18 m looking at its crown: near-<kind>.png, near-<kind>-up.png, near-<kind>-crown.png.
// A place on the water (fall, rock) is looked down on instead, from 5 m and from 2.6 m: near-<kind>.png, -close;
// a fall from downstream of it, looking up the stream; and each of those once more with the ripples' two pictures
// mixed half and half (-mixed, CLOCK_MIXED). kind:n takes the nth nearest after the nearest (fall:2)
const nears = opt('near', '').split(',').filter(Boolean);
// --seq "n,dt": after each near still, n more with the scene's clock moved on by dt seconds each
// (<name>-t1.png ...): what moves, and which way, between them
const [seqN, seqDt] = opt('seq', '0,0').split(',').map(Number);
// --stand "x,z,tx,tz;...": more stills, stand<N>.png: on the ground at x, z, facing tx, tz (and raised by --up)
const stands = opt('stand', '')
  .split(';')
  .filter(Boolean)
  .map((s) => s.split(',').map(Number));
// --birds "kookaburra:perch:0.5:3,...": a still of the first bird of each species named, held in a pose (scene.d.ts
// debug.bird) so many metres up the path from where view 0 stands, the eye on the path looking at it:
// bird-<species>-<pose>.png. A fifth number turns the bird (radians from facing the eye; side on if none)
// --zoom n: the bird stills are taken through the spotting glass at that zoom. --ui: with the spotting list, ring
// and glass button left on screen (stills are otherwise bare)
const zoomTo = Number(opt('zoom', '1'));
const withUi = args.includes('--ui');
const birdShots = opt('birds', '')
  .split(',')
  .filter(Boolean)
  .map((s) => s.split(':'));
const url = opt('url', 'http://127.0.0.1:5173/');
const CLOCK = 20; // where every still holds the scene's clock
// The stream's ripples and foam are two pictures cross-faded over 1.6 s (shaders.js W_STREAM `ph`). At CLOCK one
// shows alone; a quarter of that cycle on they are mixed half and half, where the blend is at its weakest
const CLOCK_MIXED = CLOCK + 0.4;
const LOAD_MS = 900000; // a software-drawn load: about two and a half minutes on four cores, Ultra several times that
const SETTLE_TRIES = 8; // stills taken until two in a row are the same
const SETTLE_MS = 3000;

// Runs in the page before the tik: remembers a hash of every block of bytes the load gives the GPU (buffers
// written or filled while mapped, textures written) or maps back from it, with the loader's stage at the time
function fingerprintHook() {
  const blocks = [];
  window.__blocks = blocks;
  const MIN = 1024; // smaller writes are a frame's uniforms
  const stage = () =>
    (document.getElementById('status')?.textContent || '').split(' ')[0];
  const hash = (bytes) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < bytes.length; i++)
      h = Math.imul(h ^ bytes[i], 16777619);
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  const bytesOf = (data, offset = 0, size) => {
    if (data instanceof ArrayBuffer)
      return new Uint8Array(data, offset, size ?? data.byteLength - offset);
    const each = data.BYTES_PER_ELEMENT || 1;
    const count = size ?? data.byteLength / each - offset;
    return new Uint8Array(
      data.buffer,
      data.byteOffset + offset * each,
      count * each,
    );
  };
  const note = (kind, bytes) => {
    if (bytes.byteLength >= MIN)
      blocks.push([stage(), kind, bytes.byteLength, hash(bytes)]);
  };
  const { getMappedRange, unmap } = GPUBuffer.prototype;
  const mapped = new WeakMap();
  GPUBuffer.prototype.getMappedRange = function (...a) {
    const range = getMappedRange.apply(this, a);
    mapped.set(this, [...(mapped.get(this) || []), range]);
    return range;
  };
  GPUBuffer.prototype.unmap = function () {
    // (hashed here: unmapping detaches the range)
    for (const range of mapped.get(this) || [])
      note('mapped', new Uint8Array(range));
    mapped.delete(this);
    return unmap.call(this);
  };
  const { writeBuffer, writeTexture } = GPUQueue.prototype;
  GPUQueue.prototype.writeBuffer = function (...a) {
    try {
      note('buffer', bytesOf(a[2], a[3], a[4]));
    } catch {
      // an odd argument: the write itself reports it
    }
    return writeBuffer.apply(this, a);
  };
  GPUQueue.prototype.writeTexture = function (...a) {
    try {
      note('texture', bytesOf(a[1]));
    } catch {
      // as above
    }
    return writeTexture.apply(this, a);
  };
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    headless: false,
    args: [
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist',
      '--disable-gpu-watchdog', // a software-drawn bake outlasts it
    ],
  });
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
  });
  await context.addInitScript(fingerprintHook);
  await context.addInitScript(
    ([t, b]) => {
      try {
        if (t) localStorage.forestTier = t;
        if (b) localStorage.forestBiome = b;
      } catch {
        // storage blocked: the defaults load
      }
    },
    [tier, biome],
  );
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(String(e).slice(0, 400)));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text().slice(0, 400));
  });

  const began = Date.now();
  const secs = () => ((Date.now() - began) / 1000).toFixed(0) + 's';
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  let state = 'loading';
  let said = '';
  while (Date.now() - began < LOAD_MS) {
    const now = await page
      .evaluate(() => [
        document.body.dataset.state || 'loading',
        document.getElementById('status')?.textContent || '',
      ])
      .catch(() => null);
    if (now) {
      state = now[0];
      if (now[1] !== said) console.log(secs(), (said = now[1]));
      if (state === 'ready' || state === 'error') break;
    }
    await page.waitForTimeout(500);
  }
  console.log(secs(), 'state:', state);
  if (state !== 'ready') {
    const details = await page.evaluate(
      () => document.getElementById('details')?.textContent || '',
    );
    await page.screenshot({ path: path.join(out, 'failed.png') });
    console.log(details, '\n', problems.join('\n'));
    await browser.close();
    process.exit(1);
  }

  // the fingerprint: what the load uploaded before its first frame, order kept within a stage
  const blocks = await page.evaluate(() => window.__blocks);
  const load = blocks.filter((b) => b[0] !== 'Letting');
  const digest = (rows) => {
    let h = 0x811c9dc5;
    for (const ch of rows.map((r) => r.join(' ')).join('\n'))
      h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  const stages = {};
  for (const b of load) (stages[b[0]] ||= []).push(b.slice(1));
  const fingerprint = {
    digest: digest(load),
    blocks: load.length,
    bytes: load.reduce((sum, b) => sum + b[2], 0),
    stages: Object.fromEntries(
      Object.entries(stages).map(([name, rows]) => [
        name,
        { digest: digest(rows), blocks: rows.length },
      ]),
    ),
    facts: await page.evaluate(() => {
      const b = window.forest.budget();
      return { level: b.level, gpu: b.gpu, groups: b.groups };
    }),
    atlas: [],
    rows: load,
  };

  // stills want a world that holds still: no birds or deer, one weather, a stopped clock, a fixed render size
  await page.addStyleTag({
    content: `#walk, #hint, #stats${withUi ? '' : ', #spot'} { visibility: hidden !important; }`,
  });
  await page.evaluate(
    ([w, pixels, clock]) => {
      const d = window.forest.debug;
      d.birdsOn(false);
      d.deerCount(0);
      d.weather(w);
      d.clock(clock, true);
      d.pixels(pixels);
    },
    [weather, W * H, CLOCK],
  );
  for (let layer = 0; layer < 3; layer++) {
    const png = await page.evaluate(
      (l) => window.forest.debug.atlasShot(l),
      layer,
    );
    const bytes = Buffer.from(png.split(',')[1], 'base64');
    fs.writeFileSync(path.join(out, `atlas${layer}.png`), bytes);
    // (and its outlines alone: what a card is cut to)
    const cut = await page.evaluate(
      (l) => window.forest.debug.atlasShot(l, true),
      layer,
    );
    fs.writeFileSync(
      path.join(out, `outline${layer}.png`),
      Buffer.from(cut.split(',')[1], 'base64'),
    );
    let h = 0x811c9dc5;
    for (const byte of bytes) h = Math.imul(h ^ byte, 16777619);
    fingerprint.atlas.push((h >>> 0).toString(16).padStart(8, '0'));
  }
  fs.writeFileSync(
    path.join(out, 'fingerprint.json'),
    JSON.stringify(fingerprint, null, 1),
  );
  console.log(
    secs(),
    'fingerprint',
    fingerprint.digest,
    `${fingerprint.blocks} blocks, ${(fingerprint.bytes / 1e6).toFixed(0)} MB; atlas`,
    fingerprint.atlas.join(' '),
  );

  // a still, once two taken in a row are the same (or the tries run out: something still moves)
  const settled = async () => {
    let last = null;
    for (let tries = 0; tries < SETTLE_TRIES; tries++) {
      await page.waitForTimeout(SETTLE_MS);
      const shot = await page.screenshot({ timeout: 240000 }); // (a software-drawn frame can take that long)
      if (last && shot.equals(last)) return shot;
      last = shot;
    }
    console.log('still moving');
    return last;
  };
  for (const index of views) {
    await page.evaluate(
      ([i, raise]) => {
        const d = window.forest.debug;
        d.view(i);
        if (!raise) return;
        // the same place, the eye's target raised: looking up the trunks
        const [x, y, z] = d.at();
        const p = d.paths()[0];
        let k = 0;
        for (let j = 1; j < p.length; j++)
          if (
            Math.hypot(p[j][0] - x, p[j][1] - z) <
            Math.hypot(p[k][0] - x, p[k][1] - z)
          )
            k = j;
        const b = p[(k + 12) % p.length];
        d.look(x, y, z, b[0], y + raise * 12, b[1]);
      },
      [index, up],
    );
    fs.writeFileSync(path.join(out, `view${index}.png`), await settled());
    console.log(secs(), `view${index}`);
  }
  for (const [n, [x, z, tx, tz]] of stands.entries()) {
    await page.evaluate(
      ([x, z, tx, tz, raise]) => {
        const d = window.forest.debug;
        d.stand(x, z, tx, tz);
        if (!raise) return;
        const [ex, ey, ez] = d.at();
        d.look(ex, ey, ez, tx, ey + raise * Math.hypot(tx - x, tz - z), tz);
      },
      [x, z, tx, tz, up],
    );
    const shot = await settled();
    fs.writeFileSync(path.join(out, `stand${n}.png`), shot);
    console.log(secs(), `stand${n}`);
  }
  for (const [name, pose, s = '0.5', dist = '3', turn = '1.3'] of birdShots) {
    const found = await page.evaluate(
      ([name, pose, s, dist, turn, zoom]) => {
        const d = window.forest.debug;
        d.birdsOn(true);
        d.view(0);
        const [x, , z] = d.at();
        const p = d.paths()[0];
        let k = 0;
        for (let j = 1; j < p.length; j++)
          if (
            Math.hypot(p[j][0] - x, p[j][1] - z) <
            Math.hypot(p[k][0] - x, p[k][1] - z)
          )
            k = j;
        const a = p[(k + 6) % p.length],
          b = p[(k + 6 + Math.round(dist)) % p.length],
          i = d.birds().findIndex((bird) => bird.species === name);
        if (i < 0) return false;
        d.bird(
          i,
          pose,
          s,
          b[0],
          b[1],
          Math.atan2(a[1] - b[1], a[0] - b[0]) + turn,
        );
        d.stand(a[0], a[1], b[0], b[1]);
        const [ex, ey, ez] = d.at(),
          at = d.birds()[i].at;
        d.look(ex, ey, ez, at[0], at[1] + 0.15, at[2]);
        d.zoom(zoom);
        return true;
      },
      [name, pose, Number(s), Number(dist), Number(turn), zoomTo],
    );
    if (!found) continue;
    fs.writeFileSync(
      path.join(out, `bird-${name}-${pose}.png`),
      await settled(),
    );
    console.log(secs(), `bird-${name}-${pose}`);
    await page.evaluate((name) => {
      const d = window.forest.debug;
      d.bird(d.birds().findIndex((bird) => bird.species === name));
      d.zoom(1);
    }, name);
  }
  // (off again for what follows: here and not in the clean-up above, which a species that is not found skips)
  if (birdShots.length)
    await page.evaluate(() => window.forest.debug.birdsOn(false));
  for (const named of nears) {
    const [kind, nth = '0'] = named.split(':'),
      wet = kind === 'fall' || kind === 'rock';
    for (const [name, back, raise] of wet
      ? [
          ['', 5, null],
          ['-close', 2.6, null],
        ]
      : [
          ['', 7, 0.5],
          ['-up', 3, 9],
          ['-crown', 18, 40],
        ]) {
      const found = await page.evaluate(
        ([kind, nth, back, raise]) => {
          const d = window.forest.debug;
          d.view(0);
          const [sx, , sz] = d.at();
          const t = d.near(kind, sx, sz, nth);
          if (!t) return false;
          if (kind === 'fall') {
            // (from down the stream and a little to one side, looking up it at the water coming down)
            d.stand(
              t[0] + t[4] * (back + 1.5) - t[5] * 0.9,
              t[2] + t[5] * (back + 1.5) + t[4] * 0.9,
              t[0],
              t[2],
            );
            const [ex, ey, ez] = d.at();
            d.look(
              ex,
              ey,
              ez,
              t[0] + t[4] * 1.5,
              t[1] - 0.3,
              t[2] + t[5] * 1.5,
            );
            return true;
          }
          const far = Math.hypot(sx - t[0], sz - t[2]) || 1;
          d.stand(
            t[0] + ((sx - t[0]) / far) * back,
            t[2] + ((sz - t[2]) / far) * back,
            t[0],
            t[2],
          );
          const [ex, ey, ez] = d.at();
          // (a place on the water: at its own height, so the eye looks down on it)
          d.look(ex, ey, ez, t[0], raise === null ? t[1] : ey + raise, t[2]);
          return true;
        },
        [kind, Number(nth), back, raise],
      );
      if (!found) continue;
      fs.writeFileSync(
        path.join(out, `near-${kind}${nth}${name}.png`),
        await settled(),
      );
      console.log(secs(), `near-${kind}${nth}${name}`);
      if (wet) {
        // (ripples and foam must read as strongly here as at CLOCK: stills at CLOCK alone hid a pulse between them)
        await page.evaluate(
          (to) => window.forest.debug.clock(to, true),
          CLOCK_MIXED,
        );
        fs.writeFileSync(
          path.join(out, `near-${kind}${nth}${name}-mixed.png`),
          await settled(),
        );
        console.log(secs(), `near-${kind}${nth}${name}-mixed`);
        await page.evaluate((to) => window.forest.debug.clock(to, true), CLOCK);
      }
      for (let k = 1; k <= seqN; k++) {
        await page.evaluate(
          (to) => window.forest.debug.clock(to, true),
          CLOCK + k * seqDt,
        );
        fs.writeFileSync(
          path.join(out, `near-${kind}${nth}${name}-t${k}.png`),
          await settled(),
        );
        console.log(secs(), `near-${kind}${nth}${name}-t${k}`);
      }
      if (seqN)
        await page.evaluate((to) => window.forest.debug.clock(to, true), CLOCK);
    }
  }
  if (problems.length) console.log('problems:\n' + problems.join('\n'));
  await browser.close();
})();
