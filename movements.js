// How each exercise moves. Only what differs between exercises is here; figure.js draws the body, benches and dumbbells.
//   alt      what the picture shows at t = 0 and at t = 1. t = 0 is always the end reached by lowering.
//   view     where it is seen from, and the part of the drawing that is shown
//   works    'main' or 'help' for each working muscle, by its name in figure-body.js
//   angle    tilt of the bench: positive lifts the head end, negative lowers it
//   standing no bench: "angle" is then how far he leans forward, from 90 degrees when upright, and "lift" sets the height of the hips
//   nearLeg, farLeg, farArm  how near they are drawn: the body is at -100, and higher numbers are in front of it
//   legs     where the near ankle is, or, for legs that are hooked under the bar of a decline bench: which way the shins point
//   arms(t)  the pose of the near arm: "upper" and "fore" are the directions of the upper arm and forearm, and "grip" the way the handle points.
//            For hands that share one weight, "reach" is where the hand is from the shoulder, as a share of the arm's length
//            (sideways in centimetres), and "elbow" the way the elbow points. "shoulder" moves the shoulder itself, and
//            "shoulders" turns the shoulder muscles when they shouldn't follow the biceps.
// Free weights are pulled straight down, so they move up and down relative to the floor whatever the bench angle:
// presses and flyes keep to an upright plane, and handles stay level. Cables and machines follow their own line of pull.
// The other arm mirrors the near one. Bone lengths come from the body, so the same movement also fits another body.
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
// Turns steadily from one direction to another.
const turn = (from, to) => { const a = unit(from), b = unit(to), angle = Math.acos(a.reduce((s, v, i) => s + v * b[i], 0)); return (t) => a.map((v, i) => (v * Math.sin((1 - t) * angle) + b[i] * Math.sin(t * angle)) / Math.sin(angle)); };
const degrees = (d) => d * Math.PI / 180;

const FROM_HEAD = { turn: 0.62, tilt: 0.6, box: [-98, -131, 184, 172] };
const FROM_FEET = { turn: -0.8, tilt: 0.42, box: [-95, -161, 206, 192.5] };
// Seen more from the front, where a wide arc is easiest to follow
const FROM_FRONT = { turn: -1.02, tilt: 0.34, box: [-105, -161, 212, 198] };
const PRESS = { Chest: 'main', 'Front shoulders': 'help', Triceps: 'help' };
const FLY = { Chest: 'main', 'Front shoulders': 'help' };

// Sweeps from one direction to another by way of a third.
const sweep = (from, by, to) => (t) => unit(from.map((v, i) => v * (1 - t) ** 2 + 2 * by[i] * t * (1 - t) + to[i] * t ** 2));
// Moves the upper arm and forearm together from one pose to another.
const move = (upperFrom, upperTo, foreFrom, foreTo, grip, shoulders) => { const upper = turn(upperFrom, upperTo), fore = turn(foreFrom, foreTo); return (t) => ({ upper: upper(t), fore: fore(t), grip, shoulders }); };
// A press swings the upper arm up from "low" while the forearm stays close to upright, so the dumbbell stays above the elbow.
const press = (low, high, foreHigh, grip, shoulders) => { const upper = turn(low, high), fore = turn([0.01, 1, 0], foreHigh); return (t) => ({ upper: upper(t), fore: fore(t), grip, shoulders }); };
// A fly swings each arm in a wide arc and keeps the same slight elbow bend. "forward" leans the arms towards the feet.
const BEND = 30;
const fly = (open, closed, forward, grip, shoulders) => (t) => {
  const a = open + (closed - open) * t, way = (d) => [forward, Math.cos(degrees(d)), Math.sin(degrees(d))];
  return { upper: way(a + BEND / 2), fore: way(a - BEND / 2), grip, shoulders };
};

const SEATED = { view: { turn: -0.95, tilt: 0.32, box: [-100, -174, 212, 200] }, angle: degrees(76), pad: [-62, 9], farLeg: -90, farArm: 40, floor: [-62, 78] };
const STANDING = { view: { turn: -0.95, tilt: 0.24, box: [-103, -187, 212, 201] }, standing: true, angle: degrees(90), lift: 40.5, legs: { ankle: [4, 8.4, 14] }, nearLeg: -98.8, farLeg: -99.4, farArm: 40, floor: [-46, 56] };

export const MOVEMENTS = {
  'dumbbell-bench-press': {
    alt: ['Dumbbells beside the chest, elbows bent', 'Arms straight, dumbbells above the shoulders'],
    view: FROM_HEAD, works: PRESS,
    arms: press([0.45, -0.3, 0.82], [0.16, 0.95, 0.24], [-0.1, 0.98, -0.2], [0, 0, 1]),
  },
  'incline-dumbbell-press': {
    alt: ['Leaning back on a raised bench, dumbbells beside the upper chest', 'Arms straight, dumbbells above the shoulders'],
    view: FROM_FEET, works: PRESS, angle: degrees(30), farLeg: -90,
    arms: press([0.2, -0.52, 0.83], [0.17, 0.95, 0.24], [0.03, 0.98, -0.2], [0, 0, 1]),
  },
  'neutral-grip-dumbbell-press': {
    alt: ['Dumbbells beside the chest, palms facing each other, elbows close to the body', 'Arms straight, palms facing each other'],
    view: FROM_HEAD, works: PRESS,
    arms: press([0.87, -0.4, 0.28], [0.17, 0.97, 0.06], [-0.12, 0.97, -0.2], [1, 0, 0]),
  },
  'decline-dumbbell-press': {
    alt: ['Head end of the bench down, dumbbells beside the lower chest', 'Arms straight, dumbbells above the chest'],
    view: FROM_HEAD, works: PRESS, angle: degrees(-20), lift: 14, pad: [-95, 34], legs: { hooked: [0.62, -0.78, 0.04] },
    arms: press([0.42, -0.2, 0.88], [0.22, 0.94, 0.24], [0.17, 0.96, -0.2], [0, 0, 1]),
  },
  'dumbbell-flyes': {
    alt: ['Arms wide, dumbbells level with the chest, elbows slightly bent', 'Dumbbells together above the chest'],
    view: FROM_HEAD, works: FLY,
    arms: fly(82, -9, 0.1, [1, 0, 0], [-0.5, 1, 0]),
  },
  'incline-dumbbell-flyes': {
    alt: ['Leaning back on a raised bench, arms wide, dumbbells level with the chest', 'Dumbbells together above the chest'],
    view: FROM_FRONT, works: FLY, angle: degrees(30), farLeg: -90,
    arms: fly(82, -9, 0.06, [1, 0, 0], [0.5, 0.87, 0]),
  },
  'dumbbell-pullover': {
    alt: ['One dumbbell held in both hands, lowered behind the head', 'Arms straight, the dumbbell above the chest'],
    view: { ...FROM_HEAD, box: [-112, -132, 190, 177.5] }, works: { Chest: 'main', Lats: 'help', Triceps: 'help' }, pad: [-90, 9], oneWeight: 5,
    // The elbows stay a little bent and the dumbbell hangs upright the whole way, passing over the head and behind it
    arms: (t) => { const a = degrees(-88 + 92 * t); return { shoulder: [-4 * (1 - t), 2 * (1 - t), 0], reach: [0.93 * Math.sin(a), 0.93 * Math.cos(a), -16.4], elbow: [0.8 * Math.cos(a), -0.8 * Math.sin(a), 0.7], grip: [0, 1, 0] }; },
  },
  'dumbbell-shoulder-press': {
    ...SEATED, alt: ['Sitting upright, dumbbells beside the ears', 'Arms straight overhead'],
    works: { 'Front shoulders': 'main', 'Side shoulders': 'main', Triceps: 'help' },
    arms: press([0.32, -0.42, 0.85], [0.2, 0.95, 0.22], [0.08, 0.97, -0.2], [0, 0, 1], [1, 0.3, 0]),
  },
  'arnold-press': {
    ...SEATED, alt: ['Sitting upright, dumbbells in front of the shoulders, palms facing the body', 'Arms straight overhead, palms facing forward'],
    works: { 'Front shoulders': 'main', 'Side shoulders': 'main', Triceps: 'help' },
    arms: (() => { const upper = sweep([0.78, -0.6, 0.16], [0.35, 0.1, 1.1], [0.2, 0.95, 0.22]), fore = turn([0.08, 1, -0.05], [0.08, 0.97, -0.2]);
      return (t) => { const a = Math.PI * Math.min(1, t * 1.25); return { upper: upper(t), fore: fore(t), grip: [Math.sin(a), 0, -Math.cos(a)], shoulders: [1, 0.6, 0] }; }; })(),
  },
  'dumbbell-lateral-raise': {
    ...STANDING, alt: ['Standing, dumbbells at the sides', 'Arms out to the sides at shoulder height'],
    works: { 'Side shoulders': 'main', 'Front shoulders': 'help', Traps: 'help' },
    arms: move([0.02, -0.97, 0.24], [0.2, 0, 0.98], [0.18, -0.97, 0.16], [0.42, -0.03, 0.9], [1, 0, 0], [1, -0.6, 0]),
  },
  'dumbbell-front-raise': {
    ...STANDING, alt: ['Standing, dumbbells in front of the thighs', 'Arms straight out in front at shoulder height'],
    works: { 'Front shoulders': 'main', 'Side shoulders': 'help' },
    arms: move([0.16, -0.98, 0.1], [0.99, -0.04, 0.06], [0.4, -0.92, -0.04], [0.98, 0.14, -0.04], [0, 0, 1]),
  },
  'dumbbell-rear-delt-raise': {
    ...STANDING, alt: ['Leaning forward, arms hanging under the shoulders', 'Arms out to the sides, level with the back'],
    view: { turn: 0.8, tilt: 0.5, box: [-68, -164, 200, 187] }, angle: degrees(148), lift: 32, legs: { ankle: [16, 8.4, 14] }, nearLeg: -101, farArm: -103, farLeg: -150, floor: [-46, 84],
    works: { 'Rear shoulders': 'main', 'Upper back': 'help' },
    arms: move([0, -1, 0.1], [0.04, 0, 1], [0.02, -0.98, -0.12], [0.1, -0.22, 0.97], [1, 0, 0], [0.8, -0.6, 0]),
  },
  'dumbbell-upright-row': {
    ...STANDING, alt: ['Standing, dumbbells in front of the thighs', 'Elbows out at shoulder height, dumbbells in front of the chest'],
    works: { 'Side shoulders': 'main', Traps: 'help', Biceps: 'help' },
    arms: move([0.16, -0.98, 0.1], [0.36, -0.06, 0.93], [0.4, -0.92, -0.04], [0.3, -0.75, -0.58], [0, 0, 1]),
  },
};
