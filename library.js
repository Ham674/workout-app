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
    muscles: ['Chest', 'Shoulders', 'Triceps'], // From MUSCLES in model.js, for search.
    main: 'chest',
    helping: 'front of shoulders, triceps',
    colours: { Chest: MAIN, 'Front shoulders': HELPING, Triceps: HELPING },
    movement: benchPress,
    ends: ['Down', 'Up'],
    steps: [
      'Sit on the bench with the dumbbells on your thighs. Lie back, bringing them up with you.',
      'Plant both feet. Pull your shoulder blades back and down, and keep your head, shoulders and hips on the bench.',
      'Start with your arms straight and the dumbbells above your shoulders, palms facing your feet.',
      'Breathe in and lower slowly until the dumbbells are beside your chest. Keep your wrists straight, with your elbows angled partway out from your sides.',
      'Breathe out and press up until your arms are straight again. Don’t bounce at the bottom or bang the dumbbells together.',
    ],
  },
};

// Undefined if there is no drawing, or if it came from a newer version of the app.
export const readyMade = (key) => (key && Object.hasOwn(LIBRARY, key) ? LIBRARY[key] : undefined);

const SEE_THROUGH = 0.72;
export const picture = (entry, position, seeThrough) => draw(entry.movement, position, seeThrough ? SEE_THROUGH : 1);
export const musclePicture = (entry) => muscleMap(entry.colours);

const stills = new Map();
export function still(key) {
  if (!stills.has(key)) stills.set(key, picture(LIBRARY[key], 1, true));
  return stills.get(key);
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
