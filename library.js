// The ready-made exercises: our own moving drawing, muscles and how-to steps.
// A saved exercise points here by key, in its "drawing" field, so nothing the
// person typed is ever replaced. Never rename or remove a key once it is in use.
import { EXERCISES } from './exercises.js';
import { MOVEMENTS } from './movements.js';
import { muscleMap, recoveryMap } from './muscle-map.js';
import { EXERCISE_TEXT } from './text.js';

// A new batch only adds to exercises.js (words) and movements.js (how it moves).
// Fixes there reach everyone who already added the exercise.
export const LIBRARY = Object.fromEntries(Object.entries(EXERCISES).map(([key, entry]) => {
  const { alt = MOVEMENTS[key].alt, ...words } = EXERCISE_TEXT[key] || {};
  return [key, { ...entry, ...words, movement: { ...MOVEMENTS[key], alt } }];
}));

// Undefined if there is no drawing, or if it came from a newer version of the app.
export const readyMade = (key) => (key && Object.hasOwn(LIBRARY, key) ? LIBRARY[key] : undefined);

export { recoveryMap };
export const musclePicture = (entry) => muscleMap(entry.movement.works);

// The 3D body is large, so it is fetched when the first picture is needed and
// never holds up the rest of the app. Fails if this device can't draw it.
let figure;
export function loadFigure() {
  figure ||= Promise.all([import('./figure3d.js'), import('./turntable.js')]).then(async ([{ load, draw }, { turned }]) => { await load(); return { draw, turned }; });
  return figure;
}

const SEE_THROUGH = 0.72;
export const shapeOf = (entry) => { const [, , width, height] = entry.movement.view.box; return `${width} / ${height}`; };

// Draws one moment on a canvas that is already on screen, as sharp as the screen allows.
// "spin" is how far the person has turned the figure from its starting view, in radians.
export function paintFigure({ draw, turned }, canvas, entry, position, seeThrough, spin) {
  const { width, height } = canvas.getBoundingClientRect();
  const sharp = Math.min(devicePixelRatio || 1, 3);
  const [w, h] = [Math.round(width * sharp), Math.round(height * sharp)];
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  draw(canvas, turned(entry.movement, spin), position, seeThrough ? SEE_THROUGH : 1);
}

// A small picture for lists, kept as an image so that a long list stays light.
const STILL = 168; // 56 points on a screen with 3 pixels to a point
const stills = new Map();
async function still(key) {
  const { draw } = await loadFigure();
  if (!stills.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = STILL;
    canvas.height = STILL;
    draw(canvas, LIBRARY[key].movement, 1, 1);
    stills.set(key, canvas.toDataURL());
  }
  return stills.get(key);
}

// Each one is drawn only when it is about to scroll into view.
const watcher = new IntersectionObserver((seen) => {
  for (const { target, isIntersecting } of seen) {
    if (!isIntersecting) continue;
    watcher.unobserve(target);
    still(target.dataset.drawing).then((src) => { target.src = src; }, () => {}); // Without it, the box stays plain.
  }
}, { rootMargin: '300px' });
export function showStill(image, key) {
  image.dataset.drawing = key;
  if (stills.has(key)) image.src = stills.get(key);
  else watcher.observe(image);
  return image;
}

// Where the movement is after this many milliseconds, from 0 (first end) to 1.
// Lowering takes twice as long as lifting, with a short hold at each end.
const LOWER = 2000;
const HOLD = 350;
const LIFT = 1000;
const ease = (x) => x * x * (3 - 2 * x);
export const AT_BOTTOM = HOLD + LOWER;
export function positionAt(time) {
  let left = time % (LOWER + LIFT + 2 * HOLD);
  if (left < HOLD) return 1;
  left -= HOLD;
  if (left < LOWER) return 1 - ease(left / LOWER);
  left -= LOWER;
  return left < HOLD ? 0 : ease((left - HOLD) / LIFT);
}
