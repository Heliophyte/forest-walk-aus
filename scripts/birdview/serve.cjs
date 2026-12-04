// The bird viewer's server: /src from the repository, everything else from this folder. Not shipped.
//   node scripts/birdview/serve.cjs &      (port 5180, or the one in BIRDVIEW_PORT)
//   xvfb-run -a node scripts/birdview/shoot.cjs out.png shots.json [columns] [cell, as 440x440] [--port 5180]
// shots.json: a list of { bird, far, pitch, head, nod, crest, fan, spread, air, phase, walk, toes, stick,
// cam: [degrees round it (90: its side, 0: its face), degrees up, lengths off], aim: [lengths forward, up] }.
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const REPO = path.join(__dirname, '..', '..'),
  PORT = Number(process.env.BIRDVIEW_PORT) || 5180,
  TYPES = {
    '.js': 'text/javascript',
    '.html': 'text/html',
    '.json': 'application/json',
  };
// (a file under root, or none: an address with `..` in it must not climb out of the folder it names)
const within = (root, rest) => {
  const f = path.resolve(root, '.' + rest);
  return f.startsWith(root + path.sep) ? f : null;
};
http
  .createServer((req, res) => {
    const say = (code) => {
      res.writeHead(code);
      res.end('no');
    };
    let url;
    try {
      url = decodeURIComponent(req.url.split('?')[0]);
    } catch {
      return say(400); // (a stray % in the address: answered, not thrown, or the server dies)
    }
    // (only this machine's own pages: another site's page that names this port by its own host is refused)
    const host = req.headers.host;
    if (
      url.includes('\0') ||
      (host !== `127.0.0.1:${PORT}` && host !== `localhost:${PORT}`)
    )
      return say(400);
    // (/scratch/: a folder named in BIRDVIEW_SCRATCH, for plates being tried that are not in the repository)
    const file = url.startsWith('/src/')
      ? within(path.join(REPO, 'src'), url.slice(4))
      : url.startsWith('/scratch/') && process.env.BIRDVIEW_SCRATCH
        ? path.join(process.env.BIRDVIEW_SCRATCH, path.basename(url))
        : within(__dirname, url === '/' ? '/index.html' : url);
    if (!file) return say(404);
    fs.readFile(file, (err, data) => {
      if (err) return say(404);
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
  .listen(PORT, '127.0.0.1');
