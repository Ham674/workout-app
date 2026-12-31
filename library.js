// The ready-made exercises: our own moving drawing, muscles and how-to steps.
// A saved exercise points here by key, in its "drawing" field, so nothing the
// person typed is ever replaced. Never rename or remove a key once it is in use.
import { EXERCISES } from './exercises.js';
import { MOVEMENTS } from './movements.js';
import { fitted, TALLER } from './fit.js';
import { muscleMap, recoveryMap, tiredness, useMap, MALE_MAP } from './muscle-map.js';
import { FEMALE_MAP } from './muscle-map-female.js';
import { EXERCISE_TEXT } from './text.js';

// A new batch only adds to exercises.js (words) and movements.js (how it moves).
// Fixes there reach everyone who already added the exercise.
export const LIBRARY = Object.fromEntries(Object.entries(EXERCISES).map(([key, entry]) => {
  const { alt = MOVEMENTS[key].alt, choices: translated, ...words } = EXERCISE_TEXT[key] || {};
  const whole = { ...entry, ...words, movement: { ...MOVEMENTS[key], key, alt } };
  if (entry.choices) {
    const { kind, usual, ...others } = entry.choices;
    whole.choices = { kind, names: { '': usual }, entries: {} };
    for (const [choice, own] of Object.entries(others)) {
      const { alt: shown = MOVEMENTS[`${key}--${choice}`].alt, ...said } = translated?.[choice] || {};
      whole.choices.names[choice] = choice;
      whole.choices.entries[choice] = { ...entry, ...words, ...own, ...said, choices: whole.choices, movement: { ...MOVEMENTS[`${key}--${choice}`], key: `${key}--${choice}`, alt: shown } };
    }
  }
  return [key, whole];
}));

// Undefined if there is no drawing, or if it came from a newer version of the app.
// Some can be done with another bar: "choice" is which one, and '' or nothing the usual one.
export const readyMade = (key, choice) => { const entry = key && Object.hasOwn(LIBRARY, key) ? LIBRARY[key] : undefined; return (choice && entry?.choices?.entries[choice]) || entry; };

export { recoveryMap, tiredness };
export const musclePicture = (entry) => muscleMap(entry.movement.works);

// Which body all the pictures show, 'male' or 'female'. Hers moves the same way, with the exercises fitted to her (fit.js).
let body = 'male';
export function useBody(value) {
  const next = value === 'female' ? 'female' : 'male';
  if (next === body) return;
  body = next;
  figure = null;
  useMap(body === 'female' ? FEMALE_MAP : null);
}
export const taller = () => (body === 'female' ? TALLER : 1); // than his body
export const bodyMap = (which) => recoveryMap({}, which === 'female' ? FEMALE_MAP : MALE_MAP);
const moves = (entry) => (body === 'female' ? fitted(entry.movement) : entry.movement);

// The 3D body is large, so it is fetched when the first picture is needed and
// never holds up the rest of the app. Fails if this device can't draw it.
let figure;
export function loadFigure() {
  figure ||= Promise.all([import('./figure3d.js'), import('./turntable.js'), body === 'female' && import('./body3d-female.js')])
    .then(async ([{ load, draw }, { turned }, her]) => { await load(her ? her.FEMALE : undefined); return { draw, turned }; });
  return figure;
}

export const shapeOf = (entry) => { const [, , width, height] = entry.movement.view.box; return `${width} / ${height}`; };

// Draws one moment on a canvas that is already on screen, as sharp as the screen allows.
// "spin" is how far the person has turned the figure from its starting view, in radians.
export function paintFigure({ draw, turned }, canvas, entry, position, spin, flash) {
  const { width, height } = canvas.getBoundingClientRect();
  const sharp = Math.min(devicePixelRatio || 1, 3);
  const [w, h] = [Math.round(width * sharp), Math.round(height * sharp)];
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  draw(canvas, flash ? { ...turned(moves(entry), spin), flash } : turned(moves(entry), spin), position);
}

// How far to turn him so that these muscles can be seen: not at all if a good part of them already shows, and otherwise
// the shortest way to a view that shows nearly the most of them.
export function spinToSee({ draw, turned }, entry, position, spin, names) {
  const [, , width, height] = entry.movement.view.box;
  const small = document.createElement('canvas');
  [small.width, small.height] = [160, Math.max(1, Math.round((160 * height) / width))];
  const views = [0, 1, -1, 2, -2, 3, -3, 4].map((step) => spin + (step * Math.PI) / 4);
  const seen = views.map((view) => draw(small, turned(moves(entry), view), position, { names }) || 0);
  const most = Math.max(...seen);
  return seen[0] >= most * 0.45 ? spin : views[seen.findIndex((pixels) => pixels >= most * 0.8)];
}

// A small picture for lists, kept as an image so that a long list stays light.
const STILL = 168; // 56 points on a screen with 3 pixels to a point
const stills = new Map();
const stillName = (key) => `${body} ${key}`;
async function still(key) {
  const { draw } = await loadFigure(), name = stillName(key);
  if (!stills.has(name)) {
    const canvas = document.createElement('canvas');
    canvas.width = STILL;
    canvas.height = STILL;
    draw(canvas, moves(readyMade(...key.split('--'))), 1);
    stills.set(name, canvas.toDataURL());
  }
  return stills.get(name);
}

// Each one is drawn only when it is about to scroll into view.
const watcher = new IntersectionObserver((seen) => {
  for (const { target, isIntersecting } of seen) {
    if (!isIntersecting) continue;
    watcher.unobserve(target);
    still(target.dataset.drawing).then((src) => { target.src = src; }, () => {}); // Without it, the box stays plain.
  }
}, { rootMargin: '300px' });
export function showStill(image, drawing, choice) {
  const key = readyMade(drawing, choice) === readyMade(drawing) ? drawing : `${drawing}--${choice}`;
  image.dataset.drawing = key;
  if (stills.has(stillName(key))) image.src = stills.get(stillName(key));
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
