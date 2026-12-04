// node scripts/birdview/shoot.cjs out.png shots.json [cols] [cell]: draws the shots in the bird viewer (serve.cjs
// running) and saves the canvas; prints W_BIRD's compile errors by line if it has any. Not shipped.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [out, file, cols = '4', cell = '420x420'] = process.argv.slice(2);
  const shots = fs.readFileSync(file, 'utf8');
  const browser = await chromium.launch({
    headless: false,
    args: [
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist',
      '--disable-gpu-watchdog',
    ],
  });
  const n = JSON.parse(shots).length,
    [cw, ch] = cell.split('x').map(Number);
  const page = await (
    await browser.newContext({
      viewport: { width: cw * +cols, height: ch * Math.ceil(n / +cols) },
      deviceScaleFactor: 1,
    })
  ).newPage();
  const said = [];
  page.on('console', (m) => said.push(m.text().slice(0, 600)));
  page.on('pageerror', (e) => said.push(String(e).slice(0, 1500)));
  // (--plate: square-on, no perspective, on a clear background: a stand-in for a photographic plate)
  const plate = process.argv.includes('--plate') ? '&plate=1' : '';
  // (--sheet /scratch/name.png: the shots are of a plate bird, plate.html, built from that sheet of plates)
  const sheetAt = process.argv.indexOf('--sheet'),
    sheet = sheetAt > 0 ? process.argv[sheetAt + 1] : '';
  await page.goto(
    sheet
      ? `http://127.0.0.1:5180/plate.html?cols=${cols}&cell=${cell}&sheet=${encodeURIComponent(sheet)}&shots=${encodeURIComponent(shots)}`
      : `http://127.0.0.1:5180/?cols=${cols}&cell=${cell}${plate}&shots=${encodeURIComponent(shots)}`,
  );
  const began = Date.now();
  let state = '';
  while (Date.now() - began < 120000) {
    state = await page
      .evaluate(() => document.body.dataset.state || '')
      .catch(() => '');
    if (state) break;
    await page.waitForTimeout(300);
  }
  if (state !== 'done') {
    console.log('state:', state || 'none');
    console.log(await page.evaluate(() => document.body.dataset.errors || ''));
    console.log(said.join('\n'));
    await browser.close();
    process.exit(1);
  }
  await page.locator('#c').screenshot({ path: out, omitBackground: true });
  console.log(
    'saved',
    out,
    ((Date.now() - began) / 1000).toFixed(1) + 's',
    await page.evaluate(() => document.body.dataset.mesh || ''),
  );
  if (said.length) console.log(said.join('\n'));
  await browser.close();
})();
