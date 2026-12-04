// Bird spotting's page side: the glass (a zoom, by its button, the wheel or Z), the ring in the middle of the view
// that fills while a bird is being told, and the list of birds with a box each, ticked as each is spotted. The scene
// decides what is spotted (scene.js spotStep) and keeps it on the device; this shows it and sets input.zoom.
import type { Scene, SceneInput } from './scene/scene.js';

const ZOOMS = [1, 4, 10]; // the button's steps
const SHOWN = 10; // rows in the corner's list
const LINGER_MS = 7000; // a ticked row stays so long before the next bird takes its place
const NAME_MS = 3500; // a new bird's name stays under the ring so long

export interface Spotting {
  /** The tik is on screen: the ring and the list follow the scene. */
  start(): void;
  /** Off screen: nothing runs, and the glass is put down. */
  stop(): void;
}

// root: #spot of index.html (the ring, the list, the glass, the book). Nothing for a forest without a list.
// onBook hears the book open and close on a tap: it covers the whole walk, so main.ts stops the scene under it
export function attachSpotting(
  scene: Scene,
  input: SceneInput,
  root: HTMLElement,
  stage: HTMLElement,
  atDesk: boolean,
  onBook: (open: boolean) => void,
): Spotting | null {
  const species = scene.spotting.species();
  if (!species.length) return null;
  const nameOf = new Map(species.map((s) => [s.id, s.name]));
  const pick = <T extends HTMLElement>(selector: string): T =>
    root.querySelector<T>(selector)!;
  const ring = pick<HTMLElement>('#ring'),
    ringName = pick<HTMLElement>('#ring b'),
    list = pick<HTMLElement>('#birds ol'),
    tally = pick<HTMLElement>('#tally'),
    glass = pick<HTMLButtonElement>('#glass'),
    glassX = pick<HTMLElement>('#glass b'),
    book = pick<HTMLElement>('#book'),
    bookList = pick<HTMLElement>('#book ol');
  root.hidden = false;

  const seen = new Set(scene.spotting.spotted());
  const tickedAt = new Map<string, number>();
  let listKey = '';
  // the corner's rows: the next birds not yet spotted, in the list's order, and those just ticked for a while
  const drawList = (now: number): void => {
    const rows = species
      .filter(
        (s) =>
          !seen.has(s.id) || now - (tickedAt.get(s.id) ?? -1e9) < LINGER_MS,
      )
      .slice(0, SHOWN);
    const key = rows.map((s) => s.id + (seen.has(s.id) ? '+' : '')).join();
    tally.textContent = `${seen.size} / ${species.length}`;
    if (key === listKey) return;
    listKey = key;
    list.replaceChildren(
      ...rows.map((s) => {
        const li = document.createElement('li');
        li.textContent = s.name;
        if (seen.has(s.id)) li.className = 'seen';
        return li;
      }),
    );
  };
  // the book: every bird, ticked or not, and for one not yet spotted where to look for it
  const drawBook = (): void => {
    bookList.replaceChildren(
      ...species.map((s) => {
        const li = document.createElement('li'),
          where = document.createElement('small');
        li.textContent = s.name;
        if (seen.has(s.id)) li.className = 'seen';
        where.textContent = `${'●'.repeat(s.level)}${'○'.repeat(3 - s.level)}  ${s.where}`;
        li.append(where);
        return li;
      }),
    );
  };

  // ---- the glass
  let step = 0,
    last = ZOOMS[1];
  const setZoom = (zoom: number): void => {
    input.zoom = Math.min(Math.max(zoom, 1), 12);
    if (input.zoom > 1.05) last = input.zoom;
  };

  glass.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    step = (step + 1) % ZOOMS.length;
    setZoom(ZOOMS[step]);
  });
  if (atDesk) {
    // (the wheel draws the glass in and out; Z takes it up and puts it down)
    stage.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        setZoom((input.zoom || 1) * Math.exp(-event.deltaY * 0.0015));
        step = 0;
      },
      { passive: false },
    );
    addEventListener('keydown', (event) => {
      if (event.code !== 'KeyZ' || event.repeat) return;
      setZoom(input.zoom > 1.05 ? 1 : last);
      step = 0;
    });
  }
  // (the tally alone opens the book: the list over it takes no touch, index.html)
  tally.addEventListener('click', () => {
    drawBook();
    book.hidden = false;
    onBook(true);
  });
  book.addEventListener('click', () => {
    book.hidden = true;
    onBook(false);
  });

  // ---- each frame: the ring fills while a bird is told; a new one is named, ticked and counted
  let frame = 0,
    namedTill = 0;
  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    const state = scene.spotting.state(),
      zoom = scene.spotting.zoom();
    // (by the zoom as the scene has it: it eases, and a debugger may set it)
    root.classList.toggle('zoomed', zoom > 1.3);
    glassX.textContent = zoom > 1.3 ? `${Math.round(zoom)}×` : '';
    ring.style.setProperty('--p', `${Math.round(state.progress * 100)}%`);
    root.dataset.eye = state.status;
    // (new this frame, or made known while this was not looking: either way it is told once)
    const told = state.status === 'new' || state.status === 'known';
    if (told && state.species && !seen.has(state.species)) {
      seen.add(state.species);
      tickedAt.set(state.species, now);
      namedTill = now + NAME_MS;
      ringName.textContent = nameOf.get(state.species) ?? '';
      root.classList.add('found');
    } else if (now > namedTill) {
      root.classList.remove('found');
      ringName.textContent =
        state.status === 'known'
          ? (nameOf.get(state.species) ?? '')
          : state.status === 'far'
            ? 'Too far to tell'
            : '';
    }
    drawList(now);
  };
  return {
    start() {
      if (!frame) frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      step = 0;
      setZoom(1);
      // (the book shuts too, with no word to onBook: the hide stops the scene itself, and a show must find it shut)
      book.hidden = true;
    },
  };
}
