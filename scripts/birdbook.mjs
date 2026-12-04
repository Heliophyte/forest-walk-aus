// Writes src/scene/birdbook.js, the ash forest's species table, from the checked specs in scripts/birds/specs
// (one JSON per species, made from docs/birds-research.md and checked against it; their "uncertain" lists say what
// rests on unverified information) and the three birds built by hand before them. Not shipped. After a spec changes:
//   node scripts/birdbook.mjs && npx prettier --write src/scene/birdbook.js
import fs from 'node:fs';
const here = new URL('.', import.meta.url);
const spec = (id) =>
  JSON.parse(fs.readFileSync(new URL(`birds/specs/${id}.json`, here), 'utf8'));
// The list's order, most likely met first (the research sheet's ranking): the page lists the birds so
const RANK = [
  'lyrebird',
  'kookaburra',
  'cockatoo',
  'crimson-rosella',
  'eastern-yellow-robin',
  'white-browed-scrubwren',
  'brown-thornbill',
  'white-throated-treecreeper',
  'pied-currawong',
  'australian-king-parrot',
  'grey-fantail',
  'superb-fairy-wren',
  'eastern-whipbird',
  'grey-shrike-thrush',
  'golden-whistler',
  'yellow-tailed-black-cockatoo',
  'eastern-spinebill',
  'striated-thornbill',
  'spotted-pardalote',
  'crescent-honeyeater',
  'bassian-thrush',
  'pink-robin',
  'pilotbird',
  'wedge-tailed-eagle',
];
// The three built first: their shapes and coats are their own (birds.js, shaders.js kookaC, cockyC, lyreC), and
// ausbirds.js gives each its own mind and voice. Here only what the list and the population need
const BUILT = {
  lyrebird: {
    name: 'Superb Lyrebird',
    sci: 'Menura novaehollandiae',
    level: 1,
    where: 'On the ground near the path, scratching',
    build: 'lyrebird',
    coat: 'lyrebird',
    len: 0.5,
    beh: {
      guild: 'lyrebird',
      layer: 'ground',
      zone: 'anywhere',
      group: [1, 1],
      n: 2,
      flush: 6.5,
    },
    call: 'A long loud medley of whistles, clicks and other birds',
  },
  kookaburra: {
    name: 'Laughing Kookaburra',
    sci: 'Dacelo novaeguineae',
    level: 1,
    where: 'Low limbs beside the path',
    build: 'kookaburra',
    coat: 'kookaburra',
    len: 0.43,
    beh: {
      guild: 'kookaburra',
      layer: 'mid',
      zone: 'anywhere',
      group: [1, 3],
      n: 3,
      flush: 4.5,
    },
    call: 'koo-koo-koo-kaa-kaa-kaa: the laugh, often a chorus',
  },
  cockatoo: {
    name: 'Sulphur-crested Cockatoo',
    sci: 'Cacatua galerita',
    level: 1,
    where: 'High in the gums, and flying over',
    build: 'cockatoo',
    coat: 'cockatoo',
    len: 0.5,
    beh: {
      guild: 'cockatoo',
      layer: 'canopy',
      zone: 'anywhere',
      group: [3, 5],
      n: 4,
      flush: 6,
    },
    call: 'A harsh, rattling screech',
  },
};
const round = (v, places = 3) => Math.round(v * 10 ** places) / 10 ** places;
const mark = (m, key) =>
  m && m.colour ? [m.colour, round(m[key] ?? 1)] : null;
const book = RANK.map((id) => {
  if (BUILT[id]) return { id, ...BUILT[id] };
  const s = spec(id),
    p = s.paint,
    b = s.behaviour,
    v = s.voice;
  return {
    id,
    name: s.name,
    sci: s.scientific,
    level: s.level,
    where: s.where,
    build: s.build,
    coat: '',
    // (one length of a build is the whole bird, bill tip to tail tip)
    len: round(s.lengthCm / 100),
    measure: {
      tail: round(s.measure.tail),
      bill: round(s.measure.bill),
      drop: round(s.measure.billDrop),
      head: round(s.measure.head),
      girth: round(s.measure.girth),
      crest: round(s.measure.crest),
    },
    paint: {
      crown: p.crown,
      face: p.face,
      throat: p.throat,
      breast: p.breast,
      belly: p.belly,
      back: p.back,
      rump: p.rump,
      covert: p.wingCoverts,
      quill: p.flight,
      tail: p.tail,
      tip: [p.tailTip, round(p.tailTipShare || 0)],
      bill: p.bill,
      leg: p.legs,
      iris: p.iris,
      mask: mark(p.mask, 'width'),
      brow: mark(p.brow, 'width'),
      cheek: mark(p.cheek, 'size'),
      ring: p.eyeRing ? p.eyeRing.colour : null,
      bar: mark(p.wingBar, 'strength'),
      edge: mark(p.flightEdge, 'strength'),
      breastMarks: p.breastMarks
        ? [
            p.breastMarks.kind,
            p.breastMarks.colour,
            round(p.breastMarks.strength),
          ]
        : null,
      backMarks: p.backMarks
        ? [p.backMarks.kind, p.backMarks.colour, round(p.backMarks.strength)]
        : null,
      tailBars: p.tailBars ? [p.tailBars.count, p.tailBars.colour] : null,
      hood: round(p.hood || 0),
      gloss: round(p.gloss || 0),
    },
    beh: {
      guild: b.guild,
      layer: b.layer,
      zone: b.zone,
      group: b.groupSize,
      n: b.population,
      flush: b.flushDistanceM,
      perch: b.perchSeconds,
      gait: b.gait,
      beat: b.wingbeatsPerSecond,
      flight: b.flight,
      tail: b.tail,
    },
    call: v.phonetic.length > 70 ? `${v.phonetic.slice(0, 67)}...` : v.phonetic,
    voice: {
      band: v.bandKHz,
      // (each note: when it starts and how long, s; the pitch it glides from and to, kHz; its tone; its loudness)
      notes: v.notes.map((n) => [
        round(n.startS),
        round(n.lengthS),
        round(n.f0KHz),
        round(n.f1KHz),
        n.tone,
        round(n.gain, 2),
      ]),
      every: v.repeatEveryS,
      carries: v.carriesM,
    },
  };
});
const text = `// ============================================================================
// birdbook: the ash forest's birds, one entry each, in the order the spotting list shows them
// ============================================================================
// GENERATED by scripts/birdbook.mjs from scripts/birds/specs (docs/birds-research.md): change a spec and run it
// again, never this file. An entry's place in BOOK, plus 2, is its species number in a bird's instance and in
// shaders.js W_BIRD. build: which of birds.js BUILDS it is; measure: its own measure of that build (shaders.js
// Form.knob); paint: its coat by region, sRGB; beh: how it lives (ausbirds.js); voice: one phrase of its call
// (sounds.js). The three with a coat of their own were built by hand, and keep their own minds and voices.
export const BOOK = ${JSON.stringify(book, null, 1)};
`;
fs.writeFileSync(new URL('../src/scene/birdbook.js', here), text);
console.log(
  `${book.length} species; ${book.reduce((sum, s) => sum + s.beh.n, 0)} birds round the loop`,
);
