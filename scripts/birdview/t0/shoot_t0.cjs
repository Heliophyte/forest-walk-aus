// node shoot_t0.cjs jobs.json outdir [--port 5181]: draws each job in t0.html (the bird viewer's server running with
// BIRDVIEW_SCRATCH on this folder) and saves <outdir>/<name>.rgba (premultiplied RGBA, size x size bytes x 4).
// jobs.json: [{ name, sheet (a file name in the scratch folder), yaw, up, half, ay, az, size, light, aa, grid }]
const { chromium } = require('playwright');
const fs = require('fs'),
  path = require('path');
(async () => {
  const args = process.argv.slice(2),
    at = args.indexOf('--port'),
    port = at < 0 ? '5181' : args.splice(at, 2)[1];
  const [file, out] = args,
    jobs = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    headless: false,
    args: [
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist',
      '--disable-gpu-watchdog',
    ],
  });
  const page = await (
    await browser.newContext({
      viewport: { width: 300, height: 300 },
      deviceScaleFactor: 1,
    })
  ).newPage();
  const said = [];
  page.on('console', (m) => said.push(m.text().slice(0, 600)));
  page.on('pageerror', (e) => said.push(String(e).slice(0, 1500)));
  for (const job of jobs) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(job))
      if (k !== 'name' && k !== 'sheet') q.set(k, String(v));
    q.set('sheet', '/scratch/' + job.sheet);
    const began = Date.now();
    await page.goto(`http://127.0.0.1:${port}/scratch/t0.html?${q}`);
    let r = null;
    while (Date.now() - began < 180000) {
      r = await page.evaluate(() => window.result || null).catch(() => null);
      if (r) break;
      await page.waitForTimeout(250);
    }
    if (!r || r.error) {
      console.log(job.name, 'FAILED', r && r.error);
      continue;
    }
    fs.writeFileSync(
      path.join(out, job.name + '.rgba'),
      Buffer.from(r.b64, 'base64'),
    );
    console.log(
      job.name,
      r.w,
      ((Date.now() - began) / 1000).toFixed(1) + 's',
      r.mesh,
    );
  }
  if (said.length) console.log([...new Set(said)].join('\n').slice(0, 3000));
  await browser.close();
})();
