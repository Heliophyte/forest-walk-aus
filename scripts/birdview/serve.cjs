// The bird viewer's server: /src from the repository, everything else from this folder. Not shipped.
//   node scripts/birdview/serve.cjs &      (port 5180)
//   xvfb-run -a node scripts/birdview/shoot.cjs out.png shots.json [columns] [cell, as 440x440]
// shots.json: a list of { bird, far, pitch, head, nod, crest, fan, spread, air, phase, walk, toes, stick,
// cam: [degrees round it (90: its side, 0: its face), degrees up, lengths off], aim: [lengths forward, up] }.
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..'),
  TYPES = {
    '.js': 'text/javascript',
    '.html': 'text/html',
    '.json': 'application/json',
  };
http
  .createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    // (/scratch/: a folder named in BIRDVIEW_SCRATCH, for plates being tried that are not in the repository)
    const file = url.startsWith('/src/')
      ? path.join(REPO, url)
      : url.startsWith('/scratch/') && process.env.BIRDVIEW_SCRATCH
        ? path.join(process.env.BIRDVIEW_SCRATCH, path.basename(url))
        : path.join(__dirname, url === '/' ? 'index.html' : url);
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('no');
        return;
      }
      res.writeHead(200, {
        'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
        'cache-control': 'no-store',
      });
      // (quality.js asks Vite whether this is a dev build: there is no Vite here)
      res.end(
        file.endsWith('.js')
          ? String(data).replace(/import\.meta\.env\.DEV/g, 'false')
          : data,
      );
    });
  })
  .listen(5180, '127.0.0.1');
