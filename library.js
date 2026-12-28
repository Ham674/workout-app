// The ready-made exercises: our own moving drawing, muscles and how-to steps.
// A saved exercise points here by key, in its "drawing" field, so nothing the
// person typed is ever replaced. Never rename or remove a key once it is in use.
import { benchPress, draw, muscleMap } from './figure.js';

const MAIN = '#ff7a7d';
const HELPING = '#f5c518';

export const LIBRARY = {
  'dumbbell-bench-press': {
    name: 'Dumbbell bench press',
    equipment: 'Dumbbell',
    muscles: ['Chest', 'Shoulders', 'Triceps'], // From MUSCLES in model.js, main one first: it decides the section.
    main: 'chest',
    helping: 'front of shoulders, triceps',
    colours: { Chest: MAIN, 'Front shoulders': HELPING, Triceps: HELPING },
    movement: benchPress,
    ends: ['Down', 'Up'],
    steps: [
      'Lie back with a dumbbell in each hand, feet flat on the floor and shoulder blades pulled back and down.',
      'Start with your arms straight, the dumbbells above your shoulders and your palms facing your feet.',
      'Breathe in and lower slowly to the sides of your chest, with your elbows partway out.',
      'Breathe out and press up until your arms are straight. Don’t bang the dumbbells together.',
    ],
  },
};

// Undefined if there is no drawing, or if it came from a newer version of the app.
export const readyMade = (key) => (key && Object.hasOwn(LIBRARY, key) ? LIBRARY[key] : undefined);

const SEE_THROUGH = 0.72;
export const picture = (entry, position, seeThrough) => draw(entry.movement, position, seeThrough ? SEE_THROUGH : 1);
export const musclePicture = (entry) => muscleMap(entry.colours);

// A small picture for lists, kept as an image so that a long list stays light.
const stills = new Map();
function still(key) {
  if (!stills.has(key)) stills.set(key, URL.createObjectURL(new Blob([picture(LIBRARY[key], 1, true)], { type: 'image/svg+xml' })));
  return stills.get(key);
}

// Each one is drawn only when it is about to scroll into view.
const watcher = new IntersectionObserver((seen) => {
  for (const { target, isIntersecting } of seen) {
    if (!isIntersecting) continue;
    watcher.unobserve(target);
    target.src = still(target.dataset.drawing);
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
