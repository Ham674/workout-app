// How each exercise moves. Only what differs between exercises is here; figure3d.js draws them.
//   oneSided  only his right side works, except for the muscles listed; arms(t, side) then says what each arm does
//   beside, under  a bench for a knee and a hand, or one to lie on face down
//   alt      what the picture shows at t = 0 and at t = 1. t = 0 is always the end reached by lowering.
//   view     where it is seen from, and the part of the drawing that is shown
//   works    each working muscle, by its name in body3d.js, and how much it works
//   effort   when in the movement they work hardest
//   angle    tilt of the bench: positive lifts the head end, negative lowers it
//   standing no bench: "angle" is then how far he leans forward, from 90 degrees when upright; "hips" and "look" place the hips and tilt the head
//   legs     where the near ankle is, or, for legs that are hooked under the bar of a decline bench: which way the shins point
//   arms(t)  the pose of the near arm: "upper" and "fore" are the directions of the upper arm and forearm, and "grip" the way the handle points.
//            For hands that share one weight, "reach" is where the hand is from the shoulder, as a share of the arm's length
//            (sideways in centimetres), and "elbow" the way the elbow points. "shoulder" moves the shoulder itself.
// Free weights are pulled straight down, so they move up and down relative to the floor whatever the bench angle:
// presses and flyes keep to an upright plane, and handles stay level. Cables and machines follow their own line of pull.
// The other arm mirrors the near one. Bone lengths come from the body, so the same movement also fits another body.
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
// Turns steadily from one direction to another.
const turn = (from, to) => { const a = unit(from), b = unit(to), angle = Math.acos(a.reduce((s, v, i) => s + v * b[i], 0)); return (t) => a.map((v, i) => (v * Math.sin((1 - t) * angle) + b[i] * Math.sin(t * angle)) / Math.sin(angle)); };
const degrees = (d) => d * Math.PI / 180;

const FROM_HEAD = { turn: 0.62, tilt: 0.6, box: [-98, -131, 184, 172] };
const FROM_FEET = { turn: -0.8, tilt: 0.42, box: [-98, -167, 212, 198] };
// Seen more from the front, where a wide arc is easiest to follow
const FROM_FRONT = { turn: -1.02, tilt: 0.34, box: [-113, -171, 230, 214.9] };
// Which muscles work in each exercise, and how much. Sources and reasons: muscles-by-exercise.md in the drawings folder.
// "main" muscles are red and "help" muscles yellow; 1 is the strongest colour that muscle reaches in the exercise.
const main = (much = 1) => ['main', much], help = (much) => ['help', much];
const CHEST = { 'Upper chest': main(), 'Lower chest': main() }, UPPER_CHEST = { 'Upper chest': main(), 'Lower chest': main(0.6) };
const triceps = (much) => ({ 'Triceps, outer': help(much), 'Triceps, inner': help(much) });
const biceps = (much) => ({ 'Biceps, outer': help(much * 0.8), 'Biceps, inner': help(much) });
const OVERHEAD = { 'Front shoulders': main(), 'Side shoulders': main(0.9), ...triceps(0.8), 'Upper traps': help(0.6), Serratus: help(0.55), 'Upper chest': help(0.45) };
// When they work hardest: "peak" is the point in the movement, "start" and "end" how hard they still work at t = 0 and t = 1.
// Dumbbells weigh least on the chest once they are straight above the shoulders, so flyes and pullovers peak on the way up.
const PRESSING = { peak: 0.8, start: 0, end: 0.88 }, SWEEPING = { peak: 0.55, start: 0.25, end: 0.6 }, RAISING = { peak: 1, start: 0, end: 1 };
export function effort(movement, t) {
  const { peak, start, end } = movement.effort, ease = (x) => x * x * (3 - 2 * x);
  return t <= peak ? start + (1 - start) * ease(peak ? t / peak : 1) : end + (1 - end) * ease((1 - t) / (1 - peak));
}

// Sweeps from one direction to another by way of a third.
const sweep = (from, by, to) => (t) => unit(from.map((v, i) => v * (1 - t) ** 2 + 2 * by[i] * t * (1 - t) + to[i] * t ** 2));
// Moves the upper arm and forearm together from one pose to another.
const move = (upperFrom, upperTo, foreFrom, foreTo, grip) => { const upper = turn(upperFrom, upperTo), fore = turn(foreFrom, foreTo); return (t) => ({ upper: upper(t), fore: fore(t), grip }); };
// A press swings the upper arm up from "low" while the forearm stays close to upright, so the dumbbell stays above the elbow.
const press = (low, high, foreHigh, grip) => { const upper = turn(low, high), fore = turn([0.01, 1, 0], foreHigh); return (t) => ({ upper: upper(t), fore: fore(t), grip }); };
// A curl keeps the upper arm still and bends the elbow, in degrees, towards "way".
const curl = (upper, way, from, to, grip) => {
  const along = unit(upper), dot = way.reduce((s, v, i) => s + v * along[i], 0), out = unit(way.map((v, i) => v - along[i] * dot));
  return (t) => { const a = degrees(from + (to - from) * t); return { upper: along, fore: along.map((v, i) => v * Math.cos(a) + out[i] * Math.sin(a)), grip: grip(Math.min(1, t * 1.6)) }; };
};
// A fly swings each arm in a wide arc and keeps the same slight elbow bend. "forward" leans the arms towards the feet.
const BEND = 30;
const fly = (open, closed, forward, grip) => (t) => {
  const a = open + (closed - open) * t, way = (d) => [forward, Math.cos(degrees(d)), Math.sin(degrees(d))];
  return { upper: way(a + BEND / 2), fore: way(a - BEND / 2), grip };
};

const ROWING = { Lats: main(), 'Middle traps': main(0.8), 'Teres major': help(0.8), 'Rear shoulders': help(0.8), 'Lower traps': help(0.6), Infraspinatus: help(0.6), ...biceps(0.6), Brachialis: help(0.6), 'Outer forearm': help(0.4) };
const DRAWN_BACK = (t) => ({ back: -4 + 19 * t * t * (3 - 2 * t) });
// The arms hang straight down, then the elbows lead back past the body while the forearms stay close to upright
const pull = (hang, high, fore) => move(hang, high, [0.1, -1, 0], fore, [1, 0, 0]);
const PULL_FLAT = pull([-0.03, -1, 0.17], [-0.93, 0.12, 0.34], [0.36, -0.93, -0.03]), PULL_LEANING = pull([-0.03, -1, 0.17], [-0.88, -0.2, 0.38], [0.36, -0.93, -0.03]), PULL_WIDE = pull([-0.03, -1, 0.2], [-0.84, -0.2, 0.5], [0.36, -0.93, 0]);

const SEATED = { view: { turn: -0.95, tilt: 0.32, box: [-100, -179, 215, 203] }, angle: degrees(76), pad: [-66, 9], floor: [-62, 78] };
const STANDING = { view: { turn: -0.95, tilt: 0.24, box: [-103, -187, 212, 201] }, standing: true, angle: degrees(90), legs: { ankle: [4, 7.7, 14] }, floor: [-46, 56] };

export const MOVEMENTS = {
  'dumbbell-bench-press': {
    alt: ['Dumbbells beside the chest, elbows bent', 'Arms straight, dumbbells above the shoulders'],
    view: FROM_HEAD, effort: PRESSING,
    works: { ...CHEST, 'Front shoulders': help(0.85), ...triceps(0.8) },
    arms: press([0.4, -0.3, 0.84], [0.16, 0.95, 0.24], [-0.02, 0.98, -0.2], [0, 0, 1]),
  },
  'incline-dumbbell-press': {
    alt: ['Leaning back on a raised bench, dumbbells beside the upper chest', 'Arms straight, dumbbells above the shoulders'],
    view: FROM_FEET, effort: PRESSING,
    works: { ...UPPER_CHEST, 'Front shoulders': help(1), ...triceps(0.5) }, angle: degrees(30),
    arms: press([0.2, -0.52, 0.83], [0.17, 0.95, 0.24], [0.03, 0.98, -0.2], [0, 0, 1]),
  },
  'neutral-grip-dumbbell-press': {
    alt: ['Dumbbells beside the chest, palms facing each other, elbows close to the body', 'Arms straight, palms facing each other'],
    view: FROM_HEAD, effort: PRESSING,
    works: { ...CHEST, 'Front shoulders': help(0.75), ...triceps(0.9) },
    arms: press([0.52, -0.48, 0.48], [0.26, 0.96, 0.1], [0, 0.97, -0.2], [1, 0, 0]),
  },
  'decline-dumbbell-press': {
    alt: ['Head end of the bench down, dumbbells beside the lower chest', 'Arms straight, dumbbells above the chest'],
    view: FROM_HEAD, effort: PRESSING,
    works: { 'Lower chest': main(), 'Upper chest': main(0.7), 'Front shoulders': help(0.45), ...triceps(0.9) }, angle: degrees(-20), lift: 16, pad: [-97, 36], legs: { hooked: { thigh: [0.92, 0.39, 0.1], shin: [0.5, -0.86, 0.04] } },
    arms: press([0.42, -0.2, 0.88], [0.22, 0.94, 0.24], [0.17, 0.96, -0.2], [0, 0, 1]),
  },
  'dumbbell-flyes': {
    alt: ['Arms wide, dumbbells level with the chest, elbows slightly bent', 'Dumbbells together above the chest'],
    view: { ...FROM_HEAD, box: [-109, -139, 196, 183] }, effort: SWEEPING,
    works: { ...CHEST, 'Front shoulders': help(0.8), ...biceps(0.5) },
    arms: fly(82, -4.5, 0.1, [1, 0, 0]),
  },
  'incline-dumbbell-flyes': {
    alt: ['Leaning back on a raised bench, arms wide, dumbbells level with the chest', 'Dumbbells together above the chest'],
    view: FROM_FRONT, effort: SWEEPING,
    works: { ...UPPER_CHEST, 'Front shoulders': help(0.9), ...biceps(0.5) }, angle: degrees(30),
    arms: fly(82, -4.5, 0.06, [1, 0, 0]),
  },
  'dumbbell-pullover': {
    alt: ['One dumbbell held in both hands, lowered behind the head', 'Arms straight, the dumbbell above the chest'],
    view: { ...FROM_HEAD, tilt: 0.85, box: [-112, -128, 190, 177.5] }, effort: SWEEPING,
    works: { ...CHEST, Lats: help(0.9), 'Triceps, inner': help(0.9), 'Teres major': help(0.6), 'Rear shoulders': help(0.5), Serratus: help(0.6) }, pad: [-88, 8], oneWeight: 5,
    // The elbows stay a little bent and the dumbbell hangs upright the whole way, passing over the head and behind it
    arms: (t) => { const a = degrees(-88 + 92 * t); return { reach: [0.9 * Math.sin(a), 0.9 * Math.cos(a), 5], elbow: [0.8 * Math.cos(a), -0.8 * Math.sin(a), 0.7], grip: [0, 0, 1] }; },
  },
  'dumbbell-shoulder-press': {
    ...SEATED, alt: ['Sitting upright, dumbbells beside the ears', 'Arms straight overhead'],
    effort: PRESSING,
    works: OVERHEAD,
    arms: press([0.32, -0.42, 0.85], [0.2, 0.95, 0.22], [0.08, 0.97, -0.2], [0, 0, 1]),
  },
  'arnold-press': {
    ...SEATED, alt: ['Sitting upright, dumbbells in front of the shoulders, palms facing the body', 'Arms straight overhead, palms facing forward'],
    effort: PRESSING,
    works: OVERHEAD,
    arms: (() => { const upper = sweep([0.78, -0.6, 0.16], [0.35, 0.1, 1.1], [0.2, 0.95, 0.22]), fore = turn([0.08, 1, -0.05], [0.08, 0.97, -0.2]);
      return (t) => { const a = Math.PI * Math.min(1, t * 1.25); return { upper: upper(t), fore: fore(t), grip: [Math.sin(a), 0, -Math.cos(a)] }; }; })(),
  },
  'dumbbell-lateral-raise': {
    ...STANDING, view: { ...STANDING.view, tilt: 0.4, box: [-103, -181, 212, 201] }, alt: ['Standing, dumbbells at the sides', 'Arms out to the sides at shoulder height'],
    effort: RAISING,
    works: { 'Side shoulders': main(), 'Front shoulders': help(0.6), 'Rear shoulders': help(0.7), 'Upper traps': help(0.7), 'Middle traps': help(0.4), Serratus: help(0.4) },
    // Straight out to the sides, with the elbows a little bent
    arms: move([0, -0.97, 0.24], [0, 0, 1], [0.12, -0.98, 0.14], [0.13, -0.03, 0.99], [1, 0, 0]),
  },
  'dumbbell-front-raise': {
    ...STANDING, view: { turn: -1.25, tilt: 0.35, box: [-103, -184, 212, 201] }, alt: ['Standing, dumbbells in front of the thighs', 'Arms straight out in front at shoulder height'],
    effort: RAISING,
    works: { 'Front shoulders': main(), 'Side shoulders': help(0.6), 'Upper chest': help(0.7), 'Upper traps': help(0.4), Serratus: help(0.5) },
    arms: move([0.21, -0.97, 0.1], [0.99, -0.04, 0.06], [0.45, -0.9, -0.04], [0.98, 0.14, -0.04], [0, 0, 1]),
  },
  'dumbbell-rear-delt-raise': {
    ...STANDING, alt: ['Leaning forward, arms hanging under the shoulders', 'Arms out to the sides, level with the back'],
    view: { turn: 0.8, tilt: 0.5, box: [-68, -164, 200, 187] }, // Hips back over the heels with soft knees
    body: () => ({ angle: degrees(148), hips: [-10, 92], look: degrees(-14), legs: { ankle: [4, 7.7, 14] } }), floor: [-46, 84],
    effort: RAISING,
    works: { 'Rear shoulders': main(), 'Side shoulders': help(0.5), Infraspinatus: help(0.8), 'Middle traps': help(0.8), 'Lower traps': help(0.5) },
    arms: move([0, -1, 0.1], [0.04, 0, 1], [0.02, -0.98, -0.12], [0.1, -0.22, 0.97], [1, 0, 0]),
  },
  'dumbbell-upright-row': {
    ...STANDING, alt: ['Standing, dumbbells in front of the thighs', 'Elbows out at shoulder height, dumbbells in front of the chest'],
    effort: RAISING,
    works: { 'Side shoulders': main(), 'Upper traps': help(0.9), 'Middle traps': help(0.6), 'Front shoulders': help(0.7), ...biceps(0.5), Brachialis: help(0.5), 'Outer forearm': help(0.35), Serratus: help(0.4) },
    arms: move([0.21, -0.97, 0.1], [0.36, -0.06, 0.93], [0.45, -0.9, -0.04], [0.25, -0.5, -0.83], [0, 0, 1]),
  },
  // Rows. "blade" is how far the shoulder blades move, in degrees: in a row they draw back by about 15 (Oyama 2010), in a shrug they lift.
  'one-arm-dumbbell-row': {
    ...STANDING, alt: ['One hand and knee on a bench, the other arm hanging straight with a dumbbell', 'Elbow drawn back past the body, the dumbbell beside the lower ribs'],
    view: { turn: 0.55, tilt: 0.5, box: [-100, -150, 200, 187] }, oneSided: ['Lower back'], beside: [-42, 74, -15], floor: [-78, 104],
    effort: RAISING, works: { ...ROWING, 'Lower back': help(0.3) },
    body: () => ({ angle: degrees(169), hips: [-6, 94.8], look: degrees(-12), legs: { R: { ankle: [-14, 7.7, 19] }, L: { hooked: { thigh: [0.06, -1, 0.06], shin: [-1, -0.03, 0.02], point: -62 } } } }),
    arms: (t, side) => (side === 'L' ? { lean: [46, 49, -17], elbow: [-0.6, 0, 1], palm: [1, 0, 0], grip: [0, 0, 1] }
      : { ...PULL_FLAT(t), blade: DRAWN_BACK(t) }),
  },
  'bent-over-dumbbell-row': {
    ...STANDING, alt: ['Leaning forward with a flat back, arms hanging straight', 'Elbows drawn back past the body, dumbbells beside the waist'],
    view: { turn: 0.8, tilt: 0.45, box: [-90, -164, 200, 187] },
    body: () => ({ angle: degrees(143), hips: [-11, 92.5], look: degrees(-16), legs: { ankle: [4, 7.7, 14] } }), floor: [-46, 84],
    effort: RAISING, works: { ...ROWING, 'Lower back': help(0.8) },
    arms: (t) => ({ ...PULL_LEANING(t), blade: DRAWN_BACK(t) }),
  },
  'chest-supported-dumbbell-row': {
    ...STANDING, alt: ['Chest on a raised bench, arms hanging straight', 'Elbows drawn back past the body, dumbbells beside the bench'],
    view: { turn: 0.8, tilt: 0.45, box: [-112, -156, 200, 187] }, under: { from: [0, 45], to: 78, slope: degrees(40) },
    body: () => ({ angle: degrees(140), hips: [1.5, 67.7], look: degrees(-12), legs: { ankle: [-74, 17, 13], heel: 45 } }), floor: [-100, 84],
    effort: RAISING, works: ROWING,
    arms: (t) => ({ ...PULL_WIDE(t), blade: DRAWN_BACK(t) }),
  },
  'dumbbell-shrug': {
    ...STANDING, view: { turn: 1.1, tilt: 0.2, box: [-103, -190, 212, 201] }, alt: ['Standing, arms straight at the sides', 'Shoulders lifted straight up towards the ears, arms still straight'],
    effort: RAISING,
    works: { 'Upper traps': main(), 'Middle traps': help(0.5), 'Inner forearm': help(0.4), 'Outer forearm': help(0.4) },
    arms: (t) => ({ upper: [0, -0.98, 0.2], fore: [0.1, -0.985, 0.13], grip: [1, 0, 0], blade: { up: 20 * t, back: 2 * t } }),
  },
  'dumbbell-biceps-curl': {
    // Shown from close by, so the muscles changing shape are easy to see
    ...STANDING, view: { turn: -0.5, tilt: 0.14, box: [-54, -188, 128, 121.3], close: true }, alt: ['Standing, arms straight at the sides, palms facing forward', 'Elbows bent, dumbbells in front of the shoulders'],
    effort: RAISING, held: 1,
    works: { 'Biceps, outer': main(), 'Biceps, inner': main(), Brachialis: help(0.9), 'Outer forearm': help(0.7), 'Front shoulders': help(0.35) },
    // Only the elbows bend: the upper arms stay by the sides. The palms turn from half to fully forward as the dumbbells leave the thighs.
    arms: curl([0.05, -0.97, 0.24], [0.98, 0, 0.12], 17, 124, turn([0.75, 0, 0.66], [0, 0, 1])),
  },
  'dumbbell-squat': {
    ...STANDING, view: { turn: -0.85, tilt: 0.24, box: [-103, -190, 212, 204] }, alt: ['Squatting, thighs level with the floor', 'Standing tall, dumbbells at the sides'],
    effort: { peak: 0.3, start: 0.85, end: 0 },
    works: { 'Middle quads': main(), 'Outer quads': main(), 'Inner quads': main(), Glutes: main(), Adductors: help(0.7), 'Outer hamstrings': help(0.4), 'Inner hamstrings': help(0.4), 'Lower back': help(0.5) },
    // Hips travel back and down while the feet stay put; the arms hang straight down throughout
    body: (t) => { const a = degrees(92 * (1 - t)), s = Math.sin(a) ** 1; return { angle: degrees(90) + degrees(33) * s, hips: [1.5 - 31 * s, 100.3 - 48.8 * (1 - Math.cos(a))], look: degrees(-20) * s, legs: { ankle: [0, 7.7, 16], out: 14 } }; },
    arms: (t) => ({ upper: [0.02, -0.97, 0.36 - 0.12 * t], fore: [0.14, -0.98, 0.2 - 0.1 * t], grip: [1, 0, 0] }),
  },
};
