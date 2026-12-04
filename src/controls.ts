// Touch controls: the bottom left corner (#walk, a --walk-zone square in index.html) walks while held, shown or
// not; a drag anywhere else turns the view. Each gets its own finger, so one thumb can walk while the other steers.
// onTouch (the sound's wake) runs on a touch's start and on its end: iOS lets sound start only in a touch's end
// (pointerup, touchend), with click as a fallback.
// A mouse does the same by dragging. A click of it that was no drag captures the pointer where the page may (not
// in every frame a tik is shown in: then dragging stays): the mouse then looks without a button, its button walks
// while held, and Escape lets it go.
import type { SceneInput } from './scene/scene.js';

// A hidden tuning gesture: SECRET_TAPS taps within SECRET_MS in the top right SECRET_PX square.
const SECRET_TAPS = 4;
const SECRET_MS = 1500;
const SECRET_PX = 72;
// a mouse press that moved less than this many pixels was a click, not a drag
const CLICK_PX = 4;

// Keeps a finger's moves and lift on the element it went down on. A pointer that has already ended
// (lifted before the handler ran) cannot be captured, and its lift has come or will come anyway.
function capture(element: HTMLElement, pointerId: number): void {
  try {
    element.setPointerCapture(pointerId);
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'NotFoundError')) {
      throw error;
    }
  }
}

export interface Controls {
  /** Drops every finger and stops walking (on hide, so a later lift cannot restart anything). */
  release(): void;
}

export function attachControls(
  stage: HTMLElement,
  walkButton: HTMLElement,
  input: SceneInput,
  onTouch: () => void,
  onSecret: () => void,
): Controls {
  let lookPointer: number | null = null;
  let walkPointer: number | null = null;
  let lastX = 0;
  let lastY = 0;
  let dragged = 0;
  let cornerTaps: number[] = [];
  const captured = (): boolean => document.pointerLockElement === stage;

  const countCornerTap = (event: PointerEvent): void => {
    const inCorner =
      event.clientX > innerWidth - SECRET_PX && event.clientY < SECRET_PX;
    if (!inCorner) {
      cornerTaps = [];
      return;
    }
    cornerTaps = [
      ...cornerTaps.filter((at) => event.timeStamp - at < SECRET_MS),
      event.timeStamp,
    ];
    if (cornerTaps.length < SECRET_TAPS) return;
    cornerTaps = [];
    onSecret();
  };

  stage.addEventListener('pointerdown', (event) => {
    onTouch();
    if (captured()) {
      setWalk(true);
      return;
    }
    countCornerTap(event);
    if (lookPointer !== null) return;
    lookPointer = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    dragged = 0;
    capture(stage, event.pointerId);
  });
  stage.addEventListener('pointermove', (event) => {
    if (captured()) {
      input.lookX += event.movementX;
      input.lookY += event.movementY;
      return;
    }
    if (event.pointerId !== lookPointer) return;
    input.lookX += event.clientX - lastX;
    input.lookY += event.clientY - lastY;
    dragged += Math.hypot(event.clientX - lastX, event.clientY - lastY);
    lastX = event.clientX;
    lastY = event.clientY;
  });
  const endLook = (event: PointerEvent): void => {
    if (captured()) {
      setWalk(false);
      return;
    }
    if (event.pointerId !== lookPointer) return;
    lookPointer = null;
    // a mouse's click: capture it (a frame that forbids it rejects or throws, and dragging goes on working)
    if (
      event.type === 'pointerup' &&
      event.pointerType === 'mouse' &&
      dragged < CLICK_PX
    ) {
      try {
        void Promise.resolve(stage.requestPointerLock()).catch(() => {});
      } catch {
        // not allowed here
      }
    }
  };
  // (let go by Escape or by the page losing the pointer: nothing may stay held)
  document.addEventListener('pointerlockchange', () => {
    if (!captured()) setWalk(false);
  });
  for (const element of [stage, walkButton])
    for (const kind of ['pointerup', 'touchend', 'click'])
      element.addEventListener(kind, onTouch, { passive: true });
  stage.addEventListener('pointerup', endLook);
  stage.addEventListener('pointercancel', endLook);
  stage.addEventListener('lostpointercapture', endLook);

  function setWalk(on: boolean): void {
    input.walk = on;
    walkButton.classList.toggle('on', on);
  }
  walkButton.addEventListener('pointerdown', (event) => {
    onTouch();
    if (walkPointer !== null) return;
    walkPointer = event.pointerId;
    setWalk(true);
    capture(walkButton, event.pointerId);
  });
  const endWalk = (event: PointerEvent): void => {
    if (event.pointerId !== walkPointer) return;
    walkPointer = null;
    setWalk(false);
  };
  walkButton.addEventListener('pointerup', endWalk);
  walkButton.addEventListener('pointercancel', endWalk);
  walkButton.addEventListener('lostpointercapture', endWalk);
  // a long press must not open the text or image menu
  walkButton.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    release() {
      if (captured()) document.exitPointerLock();
      lookPointer = null;
      walkPointer = null;
      input.lookX = 0;
      input.lookY = 0;
      setWalk(false);
    },
  };
}
