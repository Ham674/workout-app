// How each exercise moves. Only what differs between exercises is here; figure.js draws the body, benches and dumbbells.
//   alt      what the picture shows at t = 0 and at t = 1. t = 0 is always the end reached by lowering.
//   view     where it is seen from, and the part of the drawing that is shown
//   works    'main' or 'help' for each working muscle, by its name in figure-body.js
//   angle    tilt of the bench: positive lifts the head end, negative lowers it
//   legs     only for legs that are hooked under the bar of a decline bench: which way the shins point
//   arms(t)  for the near arm, measured from the shoulder: where the hand is, which way the elbow points and which way the handle points
//            ("shoulders" turns the shoulder muscles when they shouldn't follow the biceps)
// The other arm mirrors the near one. Lengths are in centimetres, so the same movement also fits another body of a similar size.
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const degrees = (d) => d * Math.PI / 180;

const FROM_HEAD = { turn: 0.62, tilt: 0.6, box: [-95, -130, 182, 170] };
const FROM_FEET = { turn: -0.8, tilt: 0.42, box: [-92, -156, 200, 187] };
const PRESS = { Chest: 'main', 'Front shoulders': 'help', Triceps: 'help' };
const FLY = { Chest: 'main', 'Front shoulders': 'help' };

// A press goes from "low" to "high", swinging out a little on the way.
const press = (low, high, elbow, grip, swing = 4) => (t) => { const reach = mix(low, high, t); reach[2] += swing * Math.sin(Math.PI * t); return { reach, elbow, grip }; };
// A fly keeps the same slight elbow bend and swings each arm in a wide arc. "forward" is how far the hands stay towards the feet.
const fly = (open, closed, forward, grip, shoulders) => (t) => {
  const a = degrees(open + (closed - open) * t), far = 54.6;
  return { reach: [forward, far * Math.cos(a), far * Math.sin(a)], elbow: [0.25, -Math.sin(a), Math.cos(a)], grip, shoulders };
};

export const MOVEMENTS = {
  'dumbbell-bench-press': {
    alt: ['Dumbbells beside the chest, elbows bent', 'Arms straight, dumbbells above the shoulders'],
    view: FROM_HEAD, works: PRESS,
    arms: press([12.5, 22, 21.8], [1, 55.5, 2.3], [0.5, -0.55, 0.75], [0, 0, 1]),
  },
  'incline-dumbbell-press': {
    alt: ['Leaning back on a raised bench, dumbbells beside the upper chest', 'Arms straight, dumbbells above the shoulders'],
    view: FROM_FEET, works: PRESS, angle: degrees(30), farLeg: -90,
    arms: press([12, 19, 22], [4, 55.2, 2.3], [0.4, -0.7, 0.7], [0, 0, 1]),
  },
  'neutral-grip-dumbbell-press': {
    alt: ['Dumbbells beside the chest, palms facing each other, elbows close to the body', 'Arms straight, palms facing each other'],
    view: FROM_HEAD, works: PRESS,
    arms: press([19.5, 21, 12.5], [1, 55.5, -7], [0.9, -0.6, 0.35], [1, 0, 0], 0),
  },
  'decline-dumbbell-press': {
    alt: ['Head end of the bench down, dumbbells beside the lower chest', 'Arms straight, dumbbells above the chest'],
    view: FROM_HEAD, works: PRESS, angle: degrees(-20), lift: 14, pad: [-95, 34], legs: { hooked: [0.62, -0.78, 0.04] },
    arms: press([14, 21, 21.8], [5, 55, 2.3], [0.5, -0.55, 0.75], [0, 0, 1]),
  },
  'dumbbell-flyes': {
    alt: ['Arms wide, dumbbells level with the chest, elbows slightly bent', 'Dumbbells together above the chest'],
    view: FROM_HEAD, works: FLY,
    arms: fly(84, -12, 5, [1, 0, 0], [-0.5, 1, 0]),
  },
  'incline-dumbbell-flyes': {
    alt: ['Leaning back on a raised bench, arms wide, dumbbells level with the chest', 'Dumbbells together above the chest'],
    view: FROM_FEET, works: FLY, angle: degrees(30), farLeg: -90,
    arms: fly(84, -12, 7, [0.87, -0.5, 0], [0.07, 1.1, 0]),
  },
  'dumbbell-pullover': {
    alt: ['One dumbbell held in both hands, lowered behind the head', 'Arms straight, the dumbbell above the chest'],
    view: { ...FROM_HEAD, box: [-104, -130, 182, 170] }, works: { Chest: 'main', Lats: 'help', Triceps: 'help' }, pad: [-90, 9], oneWeight: 5,
    arms: (t) => { const a = degrees(-78 + 82 * t); return { reach: [54.6 * Math.sin(a), 54.6 * Math.cos(a), -16.4], elbow: [0.3, 0.2, 1], grip: [0.35 * (1 - t), 1, 0] }; },
  },
};
