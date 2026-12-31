// How each exercise moves. Only what differs between exercises is here; figure3d.js draws them.
//   oneSided  only his right side works, except for the muscles listed; arms(t, side) then says what each arm does
//   beside, under  a bench for a knee and a hand (or to sit on), or one to lie on face down
//   rest     a preacher bench: the sloping pad his upper arm lies on, by its middle, half its length, its slope and half its width
//   cup      one upright dumbbell resting on two open hands: how far the handle is past the palms towards the fingers, and the plate above them
//   barbell  one bar in both hands, with the radius of its plates. arms(t) then gives "bar", its place in the room (forward and up), "wide", how far
//            each hand is from its middle, and "elbow", the way the elbow points. "stands" are the posts it is taken from, with its place in the hooks
//   carries  a barbell on the shoulders, by its place on the resting body (down from the head, and in front); body(t) may then give "over", the spot on the
//            floor above which it stays, instead of "angle". onThighs: a barbell on the thighs, how far from hip to knee and how high above
//   prone    a high flat bench to lie on face down: where its pad starts and ends, how high it is, and where its front post stands
//   ahead    the arms go overhead by way of the front, elbows forward: the upper arm turns at the shoulder and has its own overhead shape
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
// Past the stands of a bench press: from behind his head, so that the near post covers neither the chest nor the arms
const FROM_STANDS = { turn: 1, tilt: 0.72, box: [-129, -119.5, 216, 202.4] };
const FROM_FEET = { turn: -0.8, tilt: 0.42, box: [-98, -167, 212, 198] };
// Seen more from the front, where a wide arc is easiest to follow
const FROM_FRONT = { turn: -1.02, tilt: 0.34, box: [-113, -171, 230, 214.9] };
// Which muscles work in each exercise, and how much. Sources and reasons: muscles-by-exercise.md in the drawings folder.
// "main" muscles are red and "help" muscles yellow; 1 is the strongest colour that muscle reaches in the exercise.
// "shown" makes a part's colour paler than its work alone would, so that a less worked part of the same muscle can be told apart.
const main = (much = 1, shown = much) => ['main', much, shown], help = (much) => ['help', much];
// Every chest exercise works all three parts, with a little more on one of them (Ham)
const CHEST = { 'Upper chest': main(), 'Middle chest': main(), 'Lower chest': main() }, UPPER_CHEST = { 'Upper chest': main(), 'Middle chest': main(0.85, 0.75), 'Lower chest': main(0.7, 0.55) };
const LOWER_CHEST = { 'Lower chest': main(), 'Middle chest': main(0.85, 0.75), 'Upper chest': main(0.7, 0.55) };
const triceps = (much) => ({ 'Triceps, outer': help(much), 'Triceps, inner': help(much) });
const biceps = (much) => ({ 'Biceps, outer': help(much * 0.8), 'Biceps, inner': help(much) });
const OVERHEAD = { 'Front shoulders': main(), 'Side shoulders': main(0.9), ...triceps(0.8), 'Upper traps': help(0.6), Serratus: help(0.55), 'Upper chest': help(0.45) };
// When they work hardest: "peak" is the point in the movement, "start" and "end" how hard they still work at t = 0 and t = 1.
// Dumbbells weigh least on the chest once they are straight above the shoulders, so flyes and pullovers peak on the way up.
const PRESSING = { peak: 0.8, start: 0, end: 0.88 }, SWEEPING = { peak: 0.55, start: 0.25, end: 0.6 }, RAISING = { peak: 1, start: 0, end: 1 };
// Extensions already pull hard with the elbows bent and the triceps stretched
const EXTENDING = { peak: 0.85, start: 0.35, end: 0.95 };
// "both" is for a movement that swings from one side to the other: hardest at both ends and easiest in the middle.
export function effort(movement, t) {
  if (movement.effort.both) { const k = Math.abs(2 * t - 1); return movement.effort.both + (1 - movement.effort.both) * k * k * (3 - 2 * k); }
  const { peak, start, end } = movement.effort, ease = (x) => x * x * (3 - 2 * x);
  return t <= peak ? start + (1 - start) * ease(peak ? t / peak : 1) : end + (1 - end) * ease((1 - t) / (1 - peak));
}

// Sweeps from one direction to another by way of a third.
const sweep = (from, by, to) => (t) => unit(from.map((v, i) => v * (1 - t) ** 2 + 2 * by[i] * t * (1 - t) + to[i] * t ** 2));
// Moves the upper arm and forearm together from one pose to another.
const move = (upperFrom, upperTo, foreFrom, foreTo, grip) => { const upper = turn(upperFrom, upperTo), fore = turn(foreFrom, foreTo); return (t) => ({ upper: upper(t), fore: fore(t), grip }); };
// A press swings the upper arm up from "low" while the forearm stays close to upright, so the dumbbell stays above the elbow.
const press = (low, high, foreHigh, grip) => { const upper = turn(low, high), fore = turn([0.01, 1, 0], foreHigh); return (t) => ({ upper: upper(t), fore: fore(t), grip }); };
// A curl keeps the upper arm still and swings the forearm forward and up. The angles are the forearm's, in degrees from hanging straight down.
// "low" and "high" are how far the forearm leans sideways with the dumbbell down and up (outwards is more than 0). It starts just wide enough
// to pass the thighs and leans slightly in as it rises, in one even sweep, so the dumbbell ends at the outer chest.
// "palm" turns the hand: 0 has the thumb in front (palm facing in) and 90 has the palm up, a full quarter turn.
// The handle lies a little off the line of the forearm, so as the hand turns the forearm gives way by PALM_SIDE to keep the dumbbell on its line.
const PALM_SIDE = -0.0375, smooth = (from, to) => (t) => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * (3 - 2 * k); }, SWEEP = smooth(0, 1);
const curl = (upper, [low, high], from, to, palm) => (t) => {
  const a = degrees(from + (to - from) * t), p = degrees(palm(t)), out = low + (high - low) * SWEEP(t) + PALM_SIDE * (Math.sin(p) - Math.sin(degrees(palm(0)))), flat = Math.sqrt(1 - out * out);
  const fore = [flat * Math.sin(a), -flat * Math.cos(a), out], thumb = [Math.cos(a), Math.sin(a), 0], side = [-out * Math.sin(a), out * Math.cos(a), flat];
  return { upper: unit(upper), fore, grip: thumb.map((v, i) => v * Math.cos(p) + side[i] * Math.sin(p)) };
};
const PALMS_IN = () => 0, PALMS_UP = () => 90;
// The palms turn up as the dumbbells rise, once they are past the thighs. Sitting back, they pass the thighs later.
const turning = (from, to) => { const k = smooth(from, to); return (t) => 90 * k(t); }, TURNING = turning(0.12, 0.75), TURNING_LATE = turning(0.64, 1);
// A concentration curl bends the elbow in a slanting plane instead, towards "way"
const across = (upper, way, from, to, grip) => {
  const along = unit(upper), dot = way.reduce((s, v, i) => s + v * along[i], 0), out = unit(way.map((v, i) => v - along[i] * dot));
  return (t) => { const a = degrees(from + (to - from) * t); return { upper: along, fore: along.map((v, i) => v * Math.cos(a) + out[i] * Math.sin(a)), grip: grip(t) }; };
};
// A triceps extension keeps the upper arm still and swings the forearm. "a" is the forearm's angle in degrees, seen from the side: 0 is
// straight up and 90 towards his back (or, lying down, towards the head). The thumbs stay on top, so the handle turns with the forearm.
const extend = (upper, from, to, out) => (t) => { const a = degrees(from + (to - from) * t); return { upper: unit(upper), fore: unit([-Math.sin(a), Math.cos(a), out(t)]), grip: [Math.cos(a), Math.sin(a), 0] }; };
// Both hands under the top plate of one upright dumbbell: palms up, fingers pointing back and inwards, thumbs round the front of the handle.
// "flare" is how far the elbows point outwards and WRIST how far each wrist is from the middle, so the hands stay together all the way.
const SOCKET = 19.3, UPPER = 27.35, FORE = 28.6, WRIST = 9.4, INWARDS = degrees(17);
const cupped = (lean, flare, from, to, tip) => (t) => {
  const a = degrees(from + (to - from) * t), b = degrees(flare[0] + (flare[1] - flare[0]) * t), l = degrees(lean), p = degrees(tip[0] + (tip[1] - tip[0]) * t), out = (WRIST - SOCKET - UPPER * Math.sin(b)) / FORE, flat = Math.sqrt(1 - out * out);
  const [c, s] = [Math.cos(INWARDS), Math.sin(INWARDS)];
  return { upper: [Math.sin(l) * Math.cos(b), Math.cos(l) * Math.cos(b), Math.sin(b)], fore: [-Math.sin(a) * flat, Math.cos(a) * flat, out], palm: [-Math.cos(p) * c, Math.sin(p) * c, -s], grip: [Math.cos(p) * s, -Math.sin(p) * s, -c], axis: [Math.sin(p), Math.cos(p), 0] };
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
const PULL_FLAT = pull([-0.03, -1, 0.17], [-0.91, 0.12, 0.42], [0.38, -0.93, 0.01]), PULL_LEANING = pull([-0.03, -1, 0.28], [-0.88, -0.2, 0.38], [0.36, -0.93, 0.02]), PULL_WIDE = pull([-0.03, -1, 0.2], [-0.84, -0.2, 0.5], [0.36, -0.93, 0]);

// The dumbbell hangs from the elbow, then swings back until the arm is straight
const KICK = (t) => { const a = degrees(-4 + 87 * t); return { upper: unit([-0.96, 0.02, 0.2]), fore: unit([-Math.sin(a), -Math.cos(a), 0.2]), grip: [Math.cos(a), -Math.sin(a), 0] }; };

// Legs. "tip" is where the ankle is when the foot tips over its ball: "ball" is where that rests, and "lift" how far the heel is up, in degrees.
const SHOULDER = 42; // From the hip joint to where the bench meets his back in a hip thrust
const tip = (x, floor, lift) => { const a = degrees(lift), c = Math.cos(a), s = Math.sin(a); return [x - 15 * c + 4.1 * s, floor + 3.6 + 15 * s + 4.1 * c]; };
const blend = (a, b, k) => a + (b - a) * k;
// One upright dumbbell in front of the chest, both palms up under its top plate, fingers pointing forward and thumbs out. "lean" is how far
// forward the upper arms point; the forearms lean in so that the hands stay together.
const goblet = (lean) => (t) => {
  const l = degrees(lean(t)), b = degrees(9), out = (GOBLET - SOCKET - UPPER * Math.sin(b)) / FORE, up = 0.85, c = Math.cos(degrees(-30)), s = Math.sin(degrees(-30));
  return { upper: [Math.sin(l) * Math.cos(b), -Math.cos(l) * Math.cos(b), Math.sin(b)], fore: [Math.sqrt(1 - out * out - up * up), up, out], palm: [c, 0, s], grip: [-s, 0, c], axis: [0, 1, 0] };
}, GOBLET = 10.5;
const AT_SIDES = (t) => ({ upper: [0.02, -0.97, 0.3], fore: [0.1, -0.985, 0.13], grip: [1, 0, 0] });
const QUADS = { 'Middle quads': main(), 'Outer quads': main(), 'Inner quads': main() }, SQUATTING = { peak: 0.3, start: 0.85, end: 0 };
const hamstrings = (much) => ({ 'Outer hamstrings': help(much), 'Inner hamstrings': help(much * 0.85) });
const LEG_CURL = { 'Outer hamstrings': main(), 'Inner hamstrings': main(), 'Outer calves': help(0.4), 'Inner calves': help(0.4) };

const SEATED = { view: { turn: -0.95, tilt: 0.32, box: [-100, -179, 215, 203] }, angle: degrees(76), pad: [-66, 9], floor: [-62, 78] };
const STANDING = { view: { turn: -0.95, tilt: 0.24, box: [-103, -187, 212, 201] }, standing: true, angle: degrees(90), legs: { ankle: [4, 7.7, 14] }, floor: [-46, 56] };

// Forearms. Sitting with the forearms along the thighs, only the hands move: "from" and "to" are how far the hand points up, in degrees.
const WRISTS = {
  ...STANDING, view: { turn: -0.75, tilt: 0.62, box: [-44, -85, 131.5, 123.2] }, beside: [-28, 12, 0], floor: [-46, 84], effort: RAISING, held: 1, wrists: true,
  body: () => ({ angle: degrees(128), hips: [1.5, 53.6], look: degrees(8), legs: { ankle: [46, 7.7, 17], out: 8 } }),
};
const wrists = (from, to, thumb) => (t, side) => {
  const a = degrees(from + (to - from) * SWEEP(t)); return { lean: [55, 67.6, side === 'L' ? -17 : 17], elbow: [-0.6, -1, 0.1], grip: [0, 0, thumb], bent: [Math.cos(a), Math.sin(a), 0] };
};
// Core. One dumbbell across the chest, a palm flat against each end. "x" and "y" are its place on the resting body: down from the head, and out in front.
const onChest = (x, y) => ({ chest: true, middle: [x, y, 0], axis: [0, 0, 1] });
const hug = (x, y, elbow) => (t, side) => ({ chest: true, lean: [x + 2, y - 8, side === 'L' ? -17 : 17], elbow, palm: [-0.2, 1, 0], grip: [-1, -0.2, 0] });

// How far along a press is at each moment. The bar slows down as the arms straighten, because the last few degrees of the elbow take little height:
// at an even pace the elbows would whip straight. "start" and "end" are its speed at both ends, where 1 is even.
const pace = (start, end) => (t) => t * (start + t * (3 - 2 * start - end + t * (start + end - 2)));
// A barbell bench press, from the chest to straight arms. "wide" is how far each hand is from the middle of the bar. The bar follows one smooth curve:
// nearly straight up off the chest, then more and more back, ending over the shoulders (Ham's reference: back with the square of the height).
const barPress = (low, high, wide, elbowLow, elbowHigh, [start, end]) => { const elbow = turn(elbowLow, elbowHigh), rise = pace(start, end); return (t) => { const h = rise(t); return { bar: [low[0] + (high[0] - low[0]) * h * h, low[1] + (high[1] - low[1]) * h], wide, grip: [0, 0, 1], elbow: elbow(t) }; }; };
// A bar held in both hands while only the elbows bend: "upper" is the way the still upper arm points, "at" the place of the elbow (forward and up), and the
// bar swings round it in one arc, at an even pace. The angles are the forearm's, in degrees from hanging straight down: 90 is forward, -90 back (or, lying down, towards the head).
// "slope" is how many degrees the bar slopes under each hand: 0 is a straight bar. On an EZ bar the outer end of each grip bends towards the palm.
const barSwing = (upper, at, wide, from, to, thumb, slope = 0) => (t) => { const a = degrees(from + (to - from) * t), s = Math.sin(degrees(slope)); return { bar: [at[0] + ARC * Math.sin(a), at[1] - ARC * Math.cos(a)], wide, grip: [s * Math.cos(a), s * Math.sin(a), thumb * Math.cos(degrees(slope))], elbow: upper }; }, ARC = 38.15;
const HIGH = 99.4; // Hip height, standing
// Overhead, the bar goes a little forward round the chin and then back over the shoulders, in one curve
const round = (from, [a, b, c]) => (t) => from + t * (a + t * (b + t * c)), gentle = (from, to) => (t) => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * k * (10 + k * (6 * k - 15)); };
const PAST = gentle(0.3, 1), CHIN = round(13, [26.4, -53.2, 20.8]), OVER = pace(0.75, 0.49); // Past the forehead, the head comes back under the bar

// The lean of the shins, the thighs and the back through a deadlift, in degrees from upright, from the floor (t = 0) to standing.
// Each is a piece of one gentle curve: "from" below 0 or "to" above 1 means that it is already, or still, moving at that end.
const during = (from, to) => { const k = gentle(from, to), a = k(0), b = k(1); return (t) => (k(t) - a) / (b - a); };
const SHINS = during(-0.35, 0.65), THIGHS = during(-0.35, 1.35), TRUNK = during(-0.1, 1.35);
const FROM_STRAIGHT = pace(0.2, 0.7); // From straight arms: slow at first, or the elbows would jump
const ROW = pace(0.8, 0.8), ROLL = pace(0.9, 0.6), POINT = 55;
const PULLING = (t) => {
  const s = degrees(blend(14.5, 1.5, SHINS(t))), h = degrees(blend(71.5, 10, THIGHS(t))), lean = blend(68.5, 0, TRUNK(t));
  return { angle: degrees(90 + lean), hips: [4 + 47.9 * Math.sin(s) - 45.2 * Math.sin(h), 7.7 + 47.9 * Math.cos(s) + 45.2 * Math.cos(h)], look: degrees(-0.3 * lean), legs: { ankle: [4, 7.7, 14] } };
};

// Unsupported and leaning forward, he braces his back: chest out and the lower back curved in, set before the lift and easing off as he stands up.
// "curve" is how far in, and "up" how much higher the chest comes, in degrees, both at his furthest lean.
const braced = (body, curve = 12, up = 9) => { const far = body(0).angle - Math.PI / 2; return (t) => { const b = body(t), k = Math.max(0, (b.angle - Math.PI / 2) / far); return { ...b, angle: b.angle - degrees(up) * k, round: -degrees(curve) * k }; }; };

// Barbell on the shoulders ("carries": its place on the resting body). On the back it lies on top of the upper traps, below the neck, the hands just
// outside the shoulders and the elbows down. In front it lies on the front of the shoulders, close to the throat, the elbows well forward and a little below them, the forearms folded back and upright from the front (Ham's photos).
const ON_BACK = [-66.2, -8.7], ON_FRONT = [-64, 12];
const backHold = () => ({ wide: 36, grip: [0, 0, 1], elbow: [1, -0.35, 1] });
const frontHold = () => ({ wide: 29, grip: [0, 0, 1], elbow: [0.5, 1, 0.58], bent: [0.77, -0.64, 0] });
const FOOT = 6.5; // How far in front of the ankles the bar stays
// Hips and knees of the dumbbell squat, with the hips a little further forward, as the bar has to stay over the feet
const squat = (deep, back, out, wide, look) => (t) => { const a = degrees(deep * (1 - t)), s = Math.sin(Math.min(a, Math.PI / 2)); return { over: FOOT, hips: [5.5 - back * s, 99.8 - (48.8 * (1 - Math.cos(a)))], look: degrees(look) * s, legs: { ankle: [0, 7.7, wide], out } }; };

// A smooth path through or near the given places: t = 0 is at the first and t = 1 at the last, and the ones between pull it their way (a Bezier curve)
const path = (...places) => (t) => { const a = [...places]; for (let n = a.length - 1; n > 0; n--) for (let i = 0; i < n; i++) a[i] += (a[i + 1] - a[i]) * t; return a[0]; };
// The back foot of the step-up: where its ball is, along and up, once it leaves the floor, and how far its heel is lifted, in degrees
const STEP_ALONG = path(-26, -26, -40.3, -27.75, -17.3, -3.8, 15), STEP_UP = path(0, 0, 18.25, 22.3, 45.1, 36.9, 35), STEP_HEEL = path(0, 26, 63, 43.4, 10.6, 3.9, 0);
// A reverse lunge, from the back knee just above the floor to standing. The front knee opens at one easy pace and carries the hips up ("bent" and "lean":
// how far the knee is bent and the hips lean forward at the top), while the back ankle follows one curve, so that nothing stops suddenly.
const lunge = (bent, lean) => (t) => {
  const k = SWEEP(t), knee = degrees(blend(102, bent, k)), way = degrees(blend(-34.3, lean, k)), leg = Math.sqrt(4318.2 + 4310.8 * Math.cos(knee));
  const w = blend(k, gentle(0, 1)(t), 0.14), q = 1 - w, along = (a, b, c, d, e) => a * q ** 4 + 4 * b * q ** 3 * w + 6 * c * q * q * w * w + 4 * d * q * w ** 3 + e * w ** 4;
  return { hips: [leg * Math.sin(way), 7.7 + leg * Math.cos(way)], look: 0, legs: { R: { ankle: [0, 7.7, 11], out: 5 }, L: { ankle: [along(-76.5, -64.9, -41.7, -18.2, 0), along(18.5, 24.5, 20.6, 10, 7.7), 11], heel: 58 * (1 - blend(k, gentle(0, 1)(t), 0.3)), out: 5 } } };
};

// Machines. "machine" names the one that props.js draws, with the places of its parts; "at" is where its moving part is. "behind" is for one whose weights
// stand behind him. The handle or pad follows the machine's own path, and the weights go straight up and down, or up the rails of a leg press.
const SLOPE = degrees(45), PRESS_HIPS = [0, 41], RECLINED = degrees(30), PRESS = pace(1.1, 0.55);
const pressed = (t) => { const far = blend(56, 89.5, PRESS(t)), above = -4; return [PRESS_HIPS[0] + far * Math.cos(SLOPE) - above * Math.sin(SLOPE), PRESS_HIPS[1] + far * Math.sin(SLOPE) + above * Math.cos(SLOPE)]; };
const EXTEND_HIPS = [0, 64], KNEES = (t) => degrees(blend(-12, 80, t));
const holding = (at, grip = [1, 0, 0]) => (t, side) => ({ lean: [at[0], at[1], side === 'L' ? -at[2] : at[2]], elbow: [-1, 0, 0.35], grip });
// A hack squat slides up its rails with the trunk along them; the feet stay on their plate. The hips start well below the knees.
const HACK = degrees(58), HACK_FEET = [40, 24], SLIDE = pace(1.1, 0.55), hacking = (t) => { const up = 48 * SLIDE(t); return [HACK_FEET[0] - 30.4 - up * Math.cos(HACK), HACK_FEET[1] + 30.7 + up * Math.sin(HACK)]; };
// Leg curls. Sitting, the shins start almost straight out and swing down and back; lying, they swing up. Both angles go with the machine's arm.
const CURL_SEATED = (t) => degrees(blend(86, -14, t)), CURL_LYING = (t) => degrees(blend(6, 122, t));
// Straight arms that swing a bar on a cable round the shoulders, at "from": forward and up
const SHOULDERS = [-7.2, 139.8];
// Overhead extension, leaning forward: the upper arms stay still, in line with the trunk, while the forearms swing from behind the head to almost
// straight. The elbow bends in one plane that leans inwards, so the hands part as they go and the upper arm never twists. "bend" is in degrees.
const UPPER_ARM = unit([0.69, 0.72, 0.02]), BACKWARD = unit([-0.72, 0.69, -0.2]);
const ropeOut = (from, to) => (t) => { const b = degrees(from + (to - from) * t), fore = unit(UPPER_ARM.map((v, i) => v * Math.cos(b) + BACKWARD[i] * Math.sin(b))); return { upper: UPPER_ARM, fore, grip: unit([-fore[1], fore[0], 0]) }; };

// A curl with a rope on a low cable. The elbow bends in one plane that leans inwards, so the upper arm never twists. "bend" is in degrees. At the start the
// wrists tip up a little, so that the rope hangs from the little finger's side and the knobs stay above the thumbs.
const CURL_UPPER = unit([0.1, -0.98, 0.1]), CURL_WAY = (() => { const w = [0.95, 0.1, -0.28], d = w.reduce((s, v, i) => s + v * CURL_UPPER[i], 0); return unit(w.map((v, i) => v - d * CURL_UPPER[i])); })();
const ropeCurl = (from, to, tipped) => (t) => { const b = degrees(from + (to - from) * t), h = b + degrees(tipped * (1 - SWEEP(t))), at = (c, s) => CURL_UPPER.map((v, i) => v * c + CURL_WAY[i] * s); return { upper: CURL_UPPER, fore: at(Math.cos(b), Math.sin(b)), bent: at(Math.cos(h), Math.sin(h)), grip: at(-Math.sin(h), Math.cos(h)) }; };
// The seated row: feet on sloping plates, and the handle on one level line
const ROW_SEAT = 36, ROW_LINE = 67, ROW_FEET = [85, 31], ROW_TILT = degrees(62), ROW_SOLE = [ROW_FEET[0] + 7.7 * Math.sin(ROW_TILT) + 4 * Math.cos(ROW_TILT), ROW_FEET[1] - 7.7 * Math.cos(ROW_TILT) + 4 * Math.sin(ROW_TILT)];
// The standing leg curl: how far the shin has swung back from hanging down
const CURL_STANDING = (t) => degrees(blend(4, 116, t)), CURL_HIPS = [-3, 107], CURL_THIGH = degrees(7);
// The standing calf raise: the ankles go up round the balls of the feet, the knees stay straight and the shoulders follow the arc of the machine's arms
const CALF_STEP = [13, 46, 12], CALF_LEAN = degrees(92), calfFoot = (t) => { const lift = blend(-24, 36, t); return [...tip(15, CALF_STEP[2] + 1.1 * (1 - t) ** 2, lift), lift]; };
const calfHips = (t) => { const [x, y] = calfFoot(t), at = 10.5; return [at, y + Math.sqrt(92.4 ** 2 - (at - x) ** 2)]; };
const CALF_PIVOT = [66, (calfHips(0)[1] + calfHips(1)[1]) / 2 + 66];
// The seated calf raise: the ankles do the same, the knees go up and down, and a roller on an arm from beyond the feet lies on the thighs.
// "calfRoller" finds how far that arm has turned: its roller stays "rollGap" above the line
// from hip to knee, less and less, as the thigh is thinner where the roller lies once the knee is up (pads.mjs).
const SIT_HIPS = [1.5, 53.6], SIT_STEP = [55, 90, 12], SIT_PIVOT = [108, 78], rollGap = (t) => 13.9 - 3.2 * t, ARM_LONG = 73, sitFoot = (t) => { const lift = blend(-25, 30, t); return [...tip(60, SIT_STEP[2] + 1.8 * (1 - t) ** 2, lift), lift]; };
const calfRoller = (t) => {
  const [ax, ay] = sitFoot(t), dx = ax - SIT_HIPS[0], dy = ay - SIT_HIPS[1], d = Math.hypot(dx, dy), k = (45.2 ** 2 - 47.9 ** 2 + d * d) / (2 * d), h = Math.sqrt(45.2 ** 2 - k * k), way = unit([dx * k / d - dy * h / d, dy * k / d + dx * h / d]);
  let low = -0.6, high = 0.6; const at = (a) => [SIT_PIVOT[0] - ARM_LONG * Math.cos(a), SIT_PIVOT[1] + ARM_LONG * Math.sin(a)], above = ([x, y]) => (y - SIT_HIPS[1]) * way[0] - (x - SIT_HIPS[0]) * way[1];
  for (let i = 0; i < 40; i++) { const a = (low + high) / 2; if (above(at(a)) < rollGap(t)) low = a; else high = a; }
  return at(low);
};

// Machines with handles on levers. "swung" turns the hands from one spot to another round a pivot "far" away: on the upper side of that line, or the lower if "far" is below 0.
const swung = (from, to, far, along) => {
  const line = [to[0] - from[0], to[1] - from[1]], half = Math.hypot(...line) / 2, k = Math.sign(far) * Math.sqrt(far * far - half * half) / half / 2, pivot = [(from[0] + to[0]) / 2 - line[1] * k, (from[1] + to[1]) / 2 + line[0] * k];
  const a = Math.atan2(from[1] - pivot[1], from[0] - pivot[0]), b = Math.atan2(to[1] - pivot[1], to[0] - pivot[0]), r = Math.abs(far);
  return { pivot, at: (t) => { const c = a + (b - a) * along(t); return [pivot[0] + r * Math.cos(c), pivot[1] + r * Math.sin(c)]; } };
};
const PRESS_SEAT = [1.5, 53.6], LEVERS = 34, PRESS_LEGS = { ankle: [44, 7.7, 18] };
const CHEST_PATH = swung([10, 92], [55.5, 96], 78, pace(1.1, 0.55)), INCLINE_PATH = swung([-16, 91], [14.5, 130], 78, pace(1.1, 0.55)), OVERHEAD_PATH = swung([5, 118], [1, 163], 68, pace(1.1, 0.55));
const levers = (path, low, high) => { const elbow = turn(low, high); return (t) => ({ bar: path.at(t), wide: LEVERS, grip: [0, 0, 1], elbow: elbow(SWEEP(t)) }); };
// A pec deck: the arms swing level round upright pivots right above the shoulders, with the elbows a little bent. The angle is 0 straight ahead and 90 out to the side.
const DECK = [-4, 19.4], DECK_BACK = [4.5, 19.4], DECK_ARM = 63;
const deckHand = ([x, z], from, to, high) => (t) => { const a = degrees(from + (to - from) * t); return [x + DECK_ARM * Math.cos(a), high, z + DECK_ARM * Math.sin(a)]; };
const deckArms = (hand, pivot) => (t) => { const [x, y, z] = hand(t), a = Math.atan2(z - pivot[1], x - pivot[0]); return { bar: [x, y], wide: z, grip: [0, 1, 0], elbow: [-Math.sin(a), -0.35, Math.cos(a)] }; };
const DECK_IN = deckHand(DECK, 97, -12, 96), DECK_OUT = deckHand(DECK_BACK, 0, 93, 96);

// An arm on a cable that swings in one flat arc round the shoulder, from one direction to another, with the same small bend in the elbow all the way. The hand is
// ahead of the elbow by "bend" degrees, or behind it if that is below 0. The thumb points away from the plane of the arc, so the upper arm never twists.
const arc = (from, to, bend) => {
  const a = unit(from), b = unit(to), dot = a.reduce((s, v, i) => s + v * b[i], 0), side = unit(b.map((v, i) => v - dot * a[i])), whole = Math.acos(dot), half = degrees(bend / 2);
  const out = [a[1] * side[2] - a[2] * side[1], a[2] * side[0] - a[0] * side[2], a[0] * side[1] - a[1] * side[0]], up = out[1] < 0 ? out.map((v) => -v) : out, way = (d) => a.map((v, i) => v * Math.cos(d) + side[i] * Math.sin(d));
  return (t) => ({ upper: way(whole * t - half), fore: way(whole * t + half), grip: up });
};
// Two cable towers, one on each side of him; one foot in front of the other
const TOWERS = { kind: 'sideCables', x: 116, high: 178 }, STAGGERED = (lean) => () => { const [x, y] = tip(-28, 0, 26); return { angle: degrees(lean), hips: [-3, 95], look: degrees(-4), legs: { R: { ankle: [18, 7.7, 14], out: 5 }, L: { ankle: [x, y, 14], heel: 26, out: 5 } } }; };
// The rear delt fly crosses the cables, so one hand starts above the other
const OPENING = [1, -1].map((s) => arc([0.94, 0.115 * s, -0.34], [-0.06, 0, 1], -16));

// Arm and trunk machines. The elbows stay level with the pivot of the preacher curl and triceps machines.
const ELBOWS = [35.2, 78.7], DIP_PATH = swung([-3.98, 63], [0, 41.5], -60, pace(1.1, 0.6));
// Each lever is one straight bar from its pivot to the end of the grip: it points up at the top of the movement and is level at the bottom (Ham), so the pivot is as
// high as his hands are at the bottom. Its slope then follows his forearms, which keeps the wrists straight
const dips = (t) => { const at = DIP_PATH.at(t); return { bar: at, wide: 35, grip: unit([at[0] - DIP_PATH.pivot[0], at[1] - DIP_PATH.pivot[1], 0]), elbow: [-1, 0.25, 0.08] }; };
// The spine curls so that the chest goes round this pivot, 36 degrees as one piece, within 2 millimetres. The machine's frame turns with it, so his arms stay
// still on it. "CRUNCHED" gives where a spot of that frame has gone, and "leaned" the same for a direction.
const BAR_WAY = unit([0.55, 0.84, 0]), WAIST = [-0.3, 67.1], CRUNCH = 36, leaned = ([x, y, z = 0], t) => { const a = degrees(CRUNCH * t); return [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a), z]; };
const CRUNCHED = ([x, y], t) => { const [a, b] = leaned([x - WAIST[0], y - WAIST[1]], t); return [WAIST[0] + a, WAIST[1] + b]; };

// Hips and core on a cable, and the levers of the two row machines: the seated row's turn on low pivots in front of him, the high row's on high ones behind his head
const PULLED = pace(0.8, 0.8), PRESSED = pace(1, 0.6);
const ROW_PATH = swung([71.4, 86.5], [23.5, 88], 72, FROM_STRAIGHT), HIGH_PATH = swung([52.6, 142.5], [16, 100], -66, FROM_STRAIGHT);

// The wood chop: the handle's middle sweeps down across him in one curve, square to the arms, with one hand on each half of it. Forward, up and to his right.
const CHOP = pace(0.8, 0.8), TURNED = 44, chopping = (() => { const grip = turn([-0.25, 0.95, 0.1], [0.5, 0.85, -0.2]);
  return (t, side) => {
    const k = CHOP(t), s = side === 'L' ? -1 : 1, a = degrees(blend(-TURNED - 2, TURNED - 4, k)), far = blend(46, 40, k) + 9 * Math.sin(Math.PI * k), g = grip(k), chest = degrees(blend(TURNED, -TURNED, k));
    const hand = [2 + far * Math.cos(a), blend(155, 93, k), far * Math.sin(a)].map((v, i) => v + g[i] * 4.6 * s);
    return { bar: [hand[0], hand[1]], wide: s * hand[2], grip: [g[0], g[1], s * g[2]], elbow: [0.8 * s * Math.sin(chest), -1, 0.8 * Math.cos(chest)] };
  };
})();
// The lever of a T-bar row turns on a pivot near the floor, well behind him
const T_PIVOT = [-150, 10], T_PATH = (k) => { const r = Math.hypot(17 - T_PIVOT[0], 49 - T_PIVOT[1]), a = Math.atan2(49 - T_PIVOT[1], 17 - T_PIVOT[0]), b = Math.asin((85 - T_PIVOT[1]) / r), c = blend(a, b, k); return [T_PIVOT[0] + r * Math.cos(c), T_PIVOT[1] + r * Math.sin(c)]; };
// A squat in a Smith machine: the feet are further forward than under a free bar, so the back stays more upright
const smithSquat = (t) => { const free = squat(92, 22, 14, 17, -14)(t); return { ...free, over: 0, hips: [free.hips[0], free.hips[1] - 1.2], legs: { ...free.legs, ankle: [13, 7.7, 17] } }; };

const CLIMB = pace(0.8, 0.7);
// The hip machines: each leg swings level round its hip, bent at the knee. The angle is 0 straight ahead
const OUTWARD = (t) => degrees(blend(2, 40, t)), INWARD = (t) => degrees(blend(40, 4, t));
const hipSeat = (a) => { const c = Math.cos(a), s = Math.sin(a); return { angle: degrees(78), hips: EXTEND_HIPS, look: degrees(8), legs: { knee: [0, 1, 0.02], hooked: { thigh: [c, 0.02, s], shin: [0.16 * c, -1, 0.16 * s], point: -6 } } }; };

// Push-ups. The hands stay flat on the floor and the whole body turns as one piece round the balls of the feet, or round the knees. "ball" is where those are
// and how high the floor is under them, "slope" how far the body slopes up towards the head with the arms bent and straight, "lift" the same for the heels, in degrees.
const PUSH = pace(0.85, 0.5), LEG = 92.6, KNEEL = 45.2;
const plank = ({ ball: [x, floor], slope, lift, look = -4 }) => (t) => {
  const k = PUSH(t), a = degrees(blend(...slope, k)), heel = blend(...lift, k), [ax, ay] = tip(x, floor, heel);
  return { angle: Math.PI - a, round: 0, hips: [ax + LEG * Math.cos(a), ay + LEG * Math.sin(a)], look: degrees(look), legs: { ankle: [ax, ay, 11], heel, out: 4, knee: [0.1, -1, 0.05] } };
};
const kneeling = ({ knee: [x, y], slope, look = -4 }) => (t) => {
  const a = degrees(blend(...slope, PUSH(t))), c = Math.cos(a), s = Math.sin(a);
  return { angle: Math.PI - a, round: 0, hips: [x + KNEEL * c, y + KNEEL * s], look: degrees(look), legs: { knee: [0.1, -1, 0.05], hooked: { thigh: [-c, -s, 0.03], shin: [-1, 0.03, 0], point: POINT } } };
};
// Both palms flat, fingers forward: how far forward the wrists are, how high the floor or bench under them, and how far out
const palms = ([x, high, wide], elbow) => (t, side) => ({ lean: [x, high + 4, side === 'L' ? -wide : wide], elbow, palm: [1, 0, 0], grip: [0, 0, 1] });
const PUSHING = { 'Lower chest': main(), 'Middle chest': main(), 'Upper chest': main(0.7, 0.55), 'Front shoulders': help(0.5), ...triceps(0.9), Serratus: help(0.6), 'Upper abs': help(0.3), 'Lower abs': help(0.3) };
const PUSH_UP = { ...STANDING, view: { turn: -0.95, tilt: 0.16, box: [-100, -140, 220, 206] }, floor: [-104, 96], effort: PRESSING, works: PUSHING };
// Hanging from a bar that stays where it is, so that he moves. The legs stay almost straight, a little in front
const HANG = 225, CLIMB_FREE = pace(0.45, 0.7);
const hanging = (lean, x, rise) => (t) => { const k = CLIMB_FREE(t); return { angle: degrees(blend(90, lean, k)), round: 0, hips: [blend(x[0], x[1], k), HANG + blend(...rise, k)], look: degrees(blend(6, 2, k)), legs: { knee: [1, -0.2, 0.1], hooked: { thigh: [0.12, -1, 0.06], shin: [-0.16, -1, 0], point: 40 } } }; };
const PULLING_UP = { Lats: main(), 'Teres major': help(0.8), 'Lower traps': help(0.7), 'Middle traps': help(0.5), 'Rear shoulders': help(0.5), ...biceps(0.8), Brachialis: help(0.8), Infraspinatus: help(0.6), 'Outer forearm': help(0.5), 'Inner forearm': help(0.4) };
const PULL_UP = { ...STANDING, view: { turn: 0.6, tilt: 0.16, box: [-125, -265, 260, 270] }, floor: [-60, 60], effort: { peak: 0.75, start: 0.15, end: 0.95 }, machine: { kind: 'pullUpBar', high: HANG }, works: PULLING_UP };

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
    works: { ...LOWER_CHEST, 'Front shoulders': help(0.45), ...triceps(0.9) }, angle: degrees(-20), lift: 16, pad: [-97, 36], legs: { hooked: { thigh: [0.92, 0.39, 0.1], shin: [0.5, -0.86, 0.04] } },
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
    ...STANDING, alt: ['Leaning forward with the chest pushed out, arms hanging under the shoulders', 'Arms out to the sides, level with the back'],
    view: { turn: 0.8, tilt: 0.5, box: [-58.5, -154.4, 175.1, 164.1] }, // Hips back over the heels with soft knees
    body: braced(() => ({ angle: degrees(153), hips: [-7, 92.3], look: degrees(-14), legs: { ankle: [4, 7.7, 14] } })), floor: [-46, 84],
    effort: RAISING,
    works: { 'Rear shoulders': main(), 'Side shoulders': help(0.5), Infraspinatus: help(0.8), 'Middle traps': help(0.8), 'Lower traps': help(0.5) },
    arms: move([0.03, -1, 0.13], [0.04, 0, 1], [0.05, -0.98, -0.09], [0.1, -0.22, 0.97], [1, 0, 0]),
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
    body: () => ({ angle: degrees(169), hips: [-6, 94.8], look: degrees(-12), legs: { R: { ankle: [-14, 7.7, 19] }, L: { hooked: { thigh: [0.06, -1, 0.06], shin: [-1, -0.03, 0.02], point: 8 } } } }),
    arms: (t, side) => (side === 'L' ? { lean: [46, 49, -17], elbow: [-0.6, 0, 1], palm: [1, 0, 0], grip: [0, 0, 1] }
      : { ...PULL_FLAT(t), blade: DRAWN_BACK(t) }),
  },
  'bent-over-dumbbell-row': {
    ...STANDING, alt: ['Leaning forward with the chest pushed out, arms hanging straight', 'Elbows drawn back past the body, dumbbells beside the waist'],
    view: { turn: 0.8, tilt: 0.45, box: [-70.8, -156.3, 176.5, 165.4] },
    body: braced(() => ({ angle: degrees(148), hips: [-8, 92.8], look: degrees(-16), legs: { ankle: [4, 7.7, 14] } })), floor: [-46, 84],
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
    ...STANDING, view: { turn: -0.5, tilt: 0.14, box: [-54, -188, 128, 121.3], close: true }, alt: ['Standing, arms straight at the sides, palms facing the body', 'Elbows bent, dumbbells in front of the shoulders, palms facing the shoulders'],
    effort: RAISING, held: 1,
    works: { 'Biceps, outer': main(), 'Biceps, inner': main(), Brachialis: help(0.9), 'Outer forearm': help(0.7), 'Front shoulders': help(0.35) },
    // Only the elbows bend: the upper arms stay by the sides. The palms start facing in and turn a full quarter as the dumbbells rise.
    arms: curl([-0.02, -0.97, 0.21], [0.137, -0.043], 9, 149, TURNING),
  },
  // Curls. The upper arm stays still in all of them; what differs is where it points and which way the palm faces.
  'dumbbell-hammer-curl': {
    ...STANDING, view: { turn: -0.5, tilt: 0.14, box: [-54, -188, 128, 121.3], close: true }, alt: ['Standing, arms straight at the sides, palms facing the body', 'Elbows bent, dumbbells upright in front of the shoulders, palms facing each other'],
    effort: RAISING,
    works: { Brachialis: main(), 'Biceps, outer': main(0.85), 'Biceps, inner': main(0.85), 'Outer forearm': help(1), 'Front shoulders': help(0.4) },
    held: 1, arms: curl([-0.02, -0.97, 0.21], [0.137, -0.043], 9, 147, PALMS_IN),
  },
  'incline-dumbbell-curl': {
    view: { turn: -0.8, tilt: 0.3, box: [-100, -152, 200, 187] }, alt: ['Leaning back on a raised bench, arms hanging straight down behind the body, palms facing in', 'Elbows bent, dumbbells in front of the shoulders, palms facing the shoulders, upper arms still hanging down'],
    angle: degrees(55), look: 0, pad: [-78, 9], floor: [-82, 78], legs: { ankle: [50, 7.7, 9], knee: [1, 1, -0.18] }, effort: RAISING, held: 1,
    works: { 'Biceps, outer': main(), 'Biceps, inner': main(), Brachialis: help(0.8), 'Outer forearm': help(0.5) },
    arms: curl([-0.03, -0.97, 0.29], [0.145, -0.04], 10, 138, TURNING_LATE),
  },
  'dumbbell-concentration-curl': {
    ...STANDING, view: { turn: -1.0, tilt: 0.3, box: [-84, -116, 164, 153.4] }, alt: ['Sitting on a bench and leaning forward, the back of the upper arm against the inner thigh, arm straight', 'Elbow bent, the dumbbell in front of the shoulder, upper arm still against the thigh'],
    oneSided: [], beside: [-62, 12, 0], floor: [-78, 84], effort: RAISING, held: 1,
    body: () => ({ angle: degrees(142), hips: [1.5, 53.6], look: degrees(12), legs: { ankle: [37, 7.7, 43], out: 34 } }),
    works: { 'Biceps, outer': main(), 'Biceps, inner': main(), Brachialis: help(0.8), 'Outer forearm': help(0.6) },
    arms: (() => { const path = across([-0.02, -0.96, 0.17], [0.8, 0, -0.6], 16, 116, turn([0.93, 0, 0.36], [0.6, 0, 0.8]));
      return (t, side) => (side === 'L' ? { lean: [23, 63.6, -29], elbow: [-0.5, 0.5, 1], palm: [0.76, 0.03, 0.65], grip: [0.65, 0, -0.76] } : path(t)); })(),
  },
  'one-arm-dumbbell-preacher-curl': {
    ...STANDING, view: { turn: -0.75, tilt: 0.3, box: [-88, -158, 200, 187] }, alt: ['Sitting with the upper arm on a sloping pad, arm almost straight', 'Elbow bent, the dumbbell in front of the shoulder, upper arm still on the pad'],
    // The weight pulls hardest low down, with the forearm level, and little once the forearm is upright
    oneSided: [], rest: { at: [31, 77], half: 14, slope: degrees(48), wide: 27 }, floor: [-50, 84], effort: { peak: 0.4, start: 0.35, end: 0.7 }, held: 1,
    body: () => ({ angle: degrees(106), hips: [1.5, 53.6], look: degrees(10), legs: { ankle: [44, 7.7, 26], out: 18 } }),
    works: { 'Biceps, outer': main(), 'Biceps, inner': main(), Brachialis: help(0.8), 'Outer forearm': help(0.6) },
    arms: (() => { const path = curl([0.67, -0.74, 0.03], [0, -0.1], 56, 160, PALMS_UP);
      return (t, side) => (side === 'L' ? { lean: [33.4, 81.6, -15], elbow: [-0.2, -0.3, 1], palm: [0, 0, -1], grip: [-0.67, 0.74, 0] } : path(t)); })(),
  },
  // Triceps. Only the elbows move. Colours: the long head is "Triceps, inner" and the lateral head "Triceps, outer".
  'overhead-dumbbell-triceps-extension': {
    ahead: true,
    ...STANDING, view: { turn: -0.6, tilt: 0.2, box: [-91, -178.5, 206, 192.6] }, alt: ['Sitting upright, one dumbbell held in both hands behind the head, elbows bent and pointing up', 'Arms straight overhead, both hands under the top plate of the dumbbell'],
    beside: [-30, 44, 0], floor: [-56, 84], effort: EXTENDING, held: 1, cup: [1, 0.6],
    body: () => ({ angle: degrees(90), hips: [1.5, 53.6], look: degrees(0), legs: { ankle: [48, 7.7, 20], out: 14 } }),
    works: { 'Triceps, inner': main(), 'Triceps, outer': main(0.9), 'Side shoulders': help(0.4), 'Front shoulders': help(0.4) },
    arms: cupped(1, [8, -9.4], 118, 5, [-12, 12]),
  },
  'lying-dumbbell-triceps-extension': {
    ahead: true,
    alt: ['Lying on a bench, elbows bent and pointing up, dumbbells beside the ears', 'Arms straight above the shoulders, palms facing each other'],
    view: FROM_HEAD, effort: EXTENDING, held: 1,
    works: { 'Triceps, inner': main(), 'Triceps, outer': main(0.85), 'Inner forearm': help(0.3), 'Outer forearm': help(0.3) },
    arms: extend([-0.1, 0.99, 0.04], 115, 12.5, () => 0.04),
  },
  'dumbbell-triceps-kickback': {
    ...STANDING, alt: ['One hand and knee on a bench, the other upper arm level with the body, forearm hanging straight down', 'Arm straight back, level with the body'],
    view: { turn: 0.55, tilt: 0.5, box: [-100, -150, 200, 187] }, oneSided: ['Lower back'], beside: [-42, 74, -15], floor: [-78, 104],
    effort: RAISING, held: 1, works: { 'Triceps, inner': main(), 'Triceps, outer': main(), 'Rear shoulders': help(0.6), 'Lower back': help(0.3) },
    body: () => ({ angle: degrees(169), hips: [-6, 94.8], look: degrees(-12), legs: { R: { ankle: [-14, 7.7, 19] }, L: { hooked: { thigh: [0.06, -1, 0.06], shin: [-1, -0.03, 0.02], point: 8 } } } }),
    arms: (t, side) => (side === 'L' ? { lean: [46, 49, -17], elbow: [-0.6, 0, 1], palm: [1, 0, 0], grip: [0, 0, -1] } : KICK(t)),
  },
  'dumbbell-squat': {
    ...STANDING, view: { turn: -0.85, tilt: 0.24, box: [-103, -190, 212, 204] }, alt: ['Squatting, thighs level with the floor', 'Standing tall, dumbbells at the sides'],
    effort: { peak: 0.3, start: 0.85, end: 0 },
    works: { 'Middle quads': main(), 'Outer quads': main(), 'Inner quads': main(), Glutes: main(), Adductors: help(0.7), 'Outer hamstrings': help(0.4), 'Inner hamstrings': help(0.4), 'Lower back': help(0.5) },
    // Hips travel back and down while the feet stay put; the arms hang straight down throughout
    body: (t) => { const a = degrees(92 * (1 - t)), s = Math.sin(a) ** 1; return { angle: degrees(90) + degrees(33) * s, hips: [1.5 - 31 * s, 100.3 - 48.8 * (1 - Math.cos(a))], look: degrees(-20) * s, legs: { ankle: [0, 7.7, 16], out: 14 } }; },
    arms: (t) => ({ upper: [0.02, -0.97, 0.42 - 0.17 * t], fore: [0.14, -0.98, 0.2 - 0.1 * t], grip: [1, 0, 0] }),
  },
  'goblet-squat': {
    ...STANDING, view: { turn: -0.85, tilt: 0.24, box: [-103, -190, 212, 204] }, alt: ['Squatting with the elbows inside the knees, one dumbbell held upright against the chest', 'Standing tall, one dumbbell held upright against the chest'],
    effort: SQUATTING, held: 1, cup: [3, 0.6],
    works: { ...QUADS, Glutes: main(0.9), Adductors: help(0.7), ...hamstrings(0.4), 'Lower back': help(0.4), 'Upper abs': help(0.3) },
    // The weight in front lets him stay more upright than with dumbbells at the sides
    body: (t) => { const a = degrees(96 * (1 - t)), s = Math.sin(Math.min(a, Math.PI / 2)); return { angle: degrees(90 + 22 * s), hips: [1.5 - 25 * s, 99.6 - 47.5 * (1 - Math.cos(a))], look: degrees(-12) * s, legs: { ankle: [0, 7.7, 20], out: 27 } }; },
    arms: goblet((t) => 24),
  },
  'dumbbell-romanian-deadlift': {
    ...STANDING, view: { turn: 0.6, tilt: 0.2, box: [-95.4, -188.2, 208.6, 195.5] }, alt: ['Bent forward from the hips with the chest pushed out, dumbbells close to the shins', 'Standing tall, dumbbells in front of the thighs'],
    effort: { peak: 0.2, start: 0.9, end: 0.1 }, floor: [-56, 74],
    works: { 'Outer hamstrings': main(), 'Inner hamstrings': main(), Glutes: main(0.85), 'Lower back': help(0.8), Adductors: help(0.5), 'Inner forearm': help(0.3), 'Outer forearm': help(0.3) },
    // The knees keep the same soft bend while the hips travel straight back; the dumbbells stay close to the legs
    body: braced((t) => { const k = 1 - t, back = degrees(18 * k), leg = 92.75 - 2 * SWEEP(Math.min(1, k * 2)); return { angle: degrees(90 + 84 * k), hips: [1.5 - Math.sin(back) * leg, 7.7 + Math.cos(back) * leg], look: degrees(-14 * k), legs: { ankle: [0, 7.7, 13] } }; }),
    arms: (t) => ({ hang: [blend(12, 23.5, smooth(0.08, 1)(t)), 17], grip: [0, 0, 1] }),
  },
  'dumbbell-bulgarian-split-squat': {
    ...STANDING, view: { turn: -0.7, tilt: 0.24, box: [-120, -180, 212, 204] }, alt: ['Front thigh level with the floor, back foot on the bench behind', 'Front leg almost straight, back foot still on the bench'],
    oneSided: ['Lower back'], across: [-66, 42], floor: [-92, 60], effort: SQUATTING,
    works: { ...QUADS, Glutes: main(0.95), ...hamstrings(0.7), 'Side glutes': help(0.6), Adductors: help(0.5), 'Lower back': help(0.3) },
    body: (t) => { const a = degrees(90 * (1 - t)), s = Math.sin(a), roll = degrees(blend(10, 38, t));
      return { angle: degrees(90 + blend(8, 16, s)), hips: [blend(1, -20, s), 95.5 - 42 * (1 - Math.cos(a))], look: degrees(-10), legs: { R: { ankle: [16, 7.7, 11], out: 4 }, L: { ankle: [-73 + 20 * Math.cos(roll), 42.9 + 20 * Math.sin(roll) - 5 * Math.sin(Math.PI / 2 * Math.min(1, t / 0.75)), 11], heel: 180 - blend(10, 38, t), toes: 0, out: 4, knee: [0.6, -1, 0] } } }; },
    arms: AT_SIDES,
  },
  'dumbbell-reverse-lunge': {
    ...STANDING, view: { turn: -0.7, tilt: 0.24, box: [-120, -182, 212, 204] }, alt: ['One foot stepped back, both knees bent to about 90 degrees, the back knee just above the floor', 'Standing tall with the feet together, dumbbells at the sides'],
    oneSided: ['Lower back'], floor: [-108, 56], effort: SQUATTING,
    works: { ...QUADS, Glutes: main(0.85), ...hamstrings(0.45), 'Side glutes': help(0.5), Adductors: help(0.4), 'Lower back': help(0.3) },
    body: (t) => ({ ...lunge(12.4, 0.9)(t), angle: degrees(90 + 10 * Math.sin(Math.PI * Math.min(1, 0.5 + t / 2))) }),
    arms: AT_SIDES,
  },
  'dumbbell-hip-thrust': {
    ...STANDING, view: { turn: -0.35, tilt: 0.16, box: [-75, -130, 200, 187] }, alt: ['Shoulder blades against a bench, hips lowered, a dumbbell across the hips', 'Hips lifted until shoulders, hips and knees are level, shins upright'],
    across: [-14, 42], floor: [-56, 116], effort: { peak: 1, start: 0.2, end: 1 },
    works: { Glutes: main(), 'Side glutes': help(0.5), ...hamstrings(0.7), 'Outer quads': help(0.5), 'Inner quads': help(0.45), Adductors: help(0.4), 'Lower back': help(0.5) },
    // He turns over the edge of the bench, which stays under the bottom of the shoulder blades, while the feet stay flat
    body: (t) => { const a = degrees(blend(42, 0, SWEEP(t))), c = Math.cos(a), s = Math.sin(a), hips = [SHOULDER * c + 9 * s, 42 - SHOULDER * s + 9 * c], fold = 0;
      const way = [Math.sin(fold), Math.cos(fold)], off = 21.4 + 8.9 * (1 - SWEEP(Math.min(1, t * 1.2))), middle = [hips[0] + way[0] * off, hips[1] + way[1] * off, 0];
      return { angle: a, hips, round: 0, look: degrees(blend(8, 22, t)), weight: { middle, axis: [0, 0, 1] }, legs: { ankle: [87, 7.7, 15], knee: [0.3, 1, 0.12] } }; },
    arms(t, side) { const { weight: { middle }, angle } = this.body(t); return { lean: [middle[0] - 8, middle[1] + 9, side === 'L' ? -11 : 11], elbow: [-0.5, 0, 1], palm: [Math.cos(angle * 0.5), -Math.sin(angle * 0.5), 0], grip: [0, 0, -1] }; }, held: 1,
  },
  'dumbbell-calf-raise': {
    ...STANDING, view: { turn: 0.75, tilt: 0.2, box: [-103, -208, 212, 212] }, alt: ['Standing with the balls of the feet on a step, heels lowered below its edge', 'Up on the balls of the feet, heels as high as they go'],
    step: [13, 51, 10], floor: [-46, 62], effort: RAISING,
    works: { 'Outer calves': main(), 'Inner calves': main(), Soleus: main(0.8), 'Inner forearm': help(0.3), 'Outer forearm': help(0.3) },
    body: (t) => { const lift = blend(-23, 36, t), [x, y] = tip(15, 10 + 0.8 * Math.max(0, 1 - 4 * t), lift); return { angle: degrees(90), hips: [x + 3, y + 92.75], legs: { ankle: [x, y, 13], heel: lift } }; },
    arms: AT_SIDES,
  },
  // Forearms. Colours: the inner forearm bends the wrist towards the palm, the outer forearm bends it back.
  'dumbbell-wrist-curl': {
    ...WRISTS, alt: ['Sitting with the forearms along the thighs, palms up, hands lowered over the knees', 'Hands curled up, forearms still on the thighs'], view: { ...WRISTS.view, turn: -0.5, tilt: 0.8, box: [-37.8, -76.6, 123.5, 115.8] },
    works: { 'Inner forearm': main() }, arms: wrists(-36, 46, 1),
  },
  'dumbbell-reverse-wrist-curl': {
    ...WRISTS, alt: ['Sitting with the forearms along the thighs, palms down, hands lowered over the knees', 'Backs of the hands lifted, forearms still on the thighs'],
    works: { 'Outer forearm': main() }, arms: wrists(-34, 42, -1),
  },
  'dumbbell-reverse-curl': {
    ...STANDING, view: { turn: -0.5, tilt: 0.14, box: [-54, -188, 128, 121.3], close: true }, alt: ['Standing, dumbbells in front of the thighs, palms facing the body', 'Elbows bent, dumbbells in front of the shoulders, palms facing forward'],
    effort: RAISING, held: 1,
    works: { 'Outer forearm': main(), Brachialis: main(0.9), 'Biceps, outer': help(0.7), 'Biceps, inner': help(0.7), 'Front shoulders': help(0.3) },
    arms: curl([0.05, -0.97, 0.23], [0.02, -0.02], 31, 138, () => -90),
  },
  'dumbbell-crunch': {
    ...STANDING, view: { turn: -0.45, tilt: 0.3, box: [-87, -100, 166, 155] }, alt: ['Lying on the floor with bent knees, a dumbbell held against the chest', 'Head and shoulder blades curled up off the floor, lower back still down'],
    floor: [-104, 84], effort: RAISING,
    works: { 'Upper abs': main(), 'Lower abs': main(0.75), Obliques: help(0.7) },
    body: (t) => { const k = SWEEP(t); return { angle: degrees(36 * k), round: degrees(36 * k), share: [0.02, 0.18, 0.45, 0.8, 1], hips: [1.5, 9.4], look: degrees(blend(-4, 16, k)), legs: { ankle: [46, 7.7, 15], knee: [0.3, 1, 0.12] }, weight: onChest(-57, 24.5) }; },
    arms: hug(-57, 24.5, [0.6, -0.5, 1]), held: 1,
  },
  'dumbbell-russian-twist': {
    ...STANDING, view: { turn: -1, tilt: 0.34, box: [-65, -106, 154, 144] }, alt: ['Sitting on the floor leaning back, chest and dumbbell turned to the right', 'Chest and dumbbell turned to the left, hips and knees still'],
    floor: [-62, 90], effort: { both: 0.45 },
    works: { Obliques: main(), 'Upper abs': help(0.7), 'Lower abs': help(0.6) },
    body: (t) => ({ angle: degrees(52), round: 0, twist: blend(42, -42, SWEEP(t)), gaze: 0.35, hips: [1.5, 11.5], look: degrees(12), legs: { ankle: [62, 7.7, 13], knee: [0.3, 1, 0.08] }, weight: onChest(-52, 34) }),
    arms: hug(-52, 34, [1, -0.4, 0.8]), held: 1,
  },
  'dumbbell-side-bend': {
    ...STANDING, view: { turn: -1.15, tilt: 0.18, box: [-106, -190, 212, 201] }, alt: ['Bent sideways towards the dumbbell, the other hand behind the head', 'Standing tall and leaning a little away from the dumbbell'],
    oneSided: ['Lower back'], effort: { peak: 0.55, start: 0.6, end: 0.75 },
    works: { Obliques: main(), 'Upper abs': help(0.3), 'Lower abs': help(0.3), 'Lower back': help(0.5) },
    body: (t) => ({ angle: degrees(90), tilt: blend(-27, 7, SWEEP(t)), hips: [1.5, 99.8], legs: { ankle: [0, 7.7, 15] } }), held: 1,
    arms: (t, side) => (side === 'L' ? { upper: [0.02, -0.97, 0.3], fore: [0.1, -0.985, 0.13], grip: [1, 0, 0] } : { chest: true, lean: [-84, -10, 14], elbow: [-0.3, 0.3, 1], palm: [-0.2, 0, -1], grip: [1, 0, -0.2] }),
  },
  // Barbell. The bar touches the chest at the bottom and ends over the shoulders, so on a bench it also travels a little towards the head: most of
  // that on the first half of the way up, then nearly straight up. Overhead, the head and chest move back until the bar is past the forehead.
  'barbell-bench-press': {
    alt: ['Barbell touching the lower chest, elbows bent', 'Arms straight, barbell above the shoulders'],
    view: FROM_STANDS, effort: PRESSING, barbell: { plate: 16 }, stands: { at: [-62, 108], joined: true },
    works: { ...CHEST, 'Front shoulders': help(0.85), ...triceps(0.8) },
    arms: barPress([-31, 72.3], [-45, 118.4], 38, [0.03, -0.41, 0.13], [0.26, 0.21, 0.95], [0.86, 0.44]),
  },
  'incline-barbell-bench-press': {
    alt: ['Leaning back on a raised bench, barbell touching the upper chest', 'Arms straight, barbell above the shoulders'],
    view: { ...FROM_FEET, box: [-136, -182.5, 226.6, 212.4] }, effort: PRESSING, barbell: { plate: 16 }, stands: { at: [-58, 131], joined: true },
    works: { ...UPPER_CHEST, 'Front shoulders': help(1), ...triceps(0.5) }, angle: degrees(30),
    arms: barPress([-29, 92.4], [-39, 142.6], 38, [0.04, -1.23, 0.48], [0.22, 0.07, 1.25], [0.81, 0.43]),
  },
  'decline-barbell-bench-press': {
    alt: ['Head end of the bench down, barbell touching the lower chest', 'Arms straight, barbell above the shoulders'],
    view: FROM_STANDS, effort: PRESSING, barbell: { plate: 16 }, stands: { at: [-62, 107], joined: true },
    works: { ...LOWER_CHEST, 'Front shoulders': help(0.45), ...triceps(0.9) }, angle: degrees(-20), lift: 16, pad: [-97, 36], legs: { hooked: { thigh: [0.92, 0.39, 0.1], shin: [0.5, -0.86, 0.04] } },
    arms: barPress([-28, 77], [-44, 117.4], 38, [-0.03, -0.87, 0.29], [0.51, -0.06, 2.01], [0.92, 0.45]),
  },
  'barbell-overhead-press': {
    ...STANDING, alt: ['Standing, barbell at the top of the chest, elbows just in front of it', 'Arms straight overhead, barbell above the shoulders'],
    view: { ...STANDING.view, box: [-124.8, -236.5, 264, 247.4] }, effort: PRESSING, barbell: { plate: 16 },
    works: { ...OVERHEAD, ...triceps(0.9) },
    body: (t) => { const k = PAST(OVER(t)); return { angle: degrees(82 + 10 * k), hips: [5 - 4 * k, HIGH], look: degrees(-10 * (1 - k)) }; },
    arms: (t) => ({ bar: [CHIN(OVER(t)), 155 + 57.3 * OVER(t)], wide: 28, grip: [0, 0, 1], bent: [-0.1, 1, 0], elbow: turn([0.8, -1.3, 0.82], [1.4, -0.44, 1.46])(t) }),
  },
  'barbell-upright-row': {
    ...STANDING, alt: ['Standing, barbell in front of the thighs', 'Elbows out at shoulder height, barbell in front of the lower chest'],
    view: { ...STANDING.view, box: [-92.1, -183.8, 207.8, 194.7] }, effort: RAISING, barbell: { plate: 16 },
    works: { 'Side shoulders': main(), 'Upper traps': help(0.9), 'Middle traps': help(0.6), 'Front shoulders': help(0.7), ...biceps(0.5), Brachialis: help(0.5), 'Outer forearm': help(0.35), Serratus: help(0.4) },
    arms: (t) => ({ bar: [20.2, 86.5 + 31.5 * t], wide: 31, grip: [0, 0, 1], elbow: turn([-0.2, 0, 1], [0.25, -0.35, 1])(t) }),
  },
  // A deadlift from the floor. The arms hang straight down to the bar ("hang"), which stays over the middle of the foot, so it goes straight up.
  // Its height follows from the legs and back: the shins come upright first, out of its way, and the hips drive forward once it is past the knees.
  'barbell-deadlift': {
    ...STANDING, view: { turn: 0.75, tilt: 0.25, box: [-96.3, -185.6, 214.9, 201.4] }, alt: ['Bar on the floor over the middle of the feet, hips back, chest pushed out, arms straight', 'Standing tall, barbell in front of the thighs, arms straight'],
    effort: { peak: 0.25, start: 0.85, end: 0.15 }, floor: [-60, 74], barbell: { plate: 22.5 },
    works: { 'Lower back': main(), Glutes: main(0.9), 'Outer hamstrings': main(0.85), 'Inner hamstrings': main(0.85), 'Middle quads': help(0.8), 'Outer quads': help(0.8), 'Inner quads': help(0.8), 'Upper traps': help(0.5), 'Middle traps': help(0.5), Lats: help(0.4), Adductors: help(0.5), 'Inner forearm': help(0.5), 'Outer forearm': help(0.5) },
    body: braced(PULLING, 12, 9.25), arms: () => ({ hang: [15.2, 28], grip: [0, 0, 1] }),
  },
  // The arms start a little back from straight down, so the bar clears the knees and hangs over the feet, and it ends at the lower ribs
  'bent-over-barbell-row': {
    ...STANDING, alt: ['Leaning forward with the chest pushed out, barbell hanging at knee height on straight arms', 'Elbows drawn back past the body, barbell touching the lower ribs'],
    view: { turn: 0.8, tilt: 0.45, box: [-77.2, -157.1, 180.0, 168.8] }, barbell: { plate: 16 },
    body: braced(() => ({ angle: degrees(148), hips: [-14.5, 93.2], look: degrees(-16), legs: { ankle: [4, 7.7, 14] } })), floor: [-60, 84],
    effort: RAISING, works: { ...ROWING, 'Lower back': help(0.9) },
    arms: (t) => ({ bar: [19.5 - 2 * ROW(t), 56 + 39 * ROW(t)], wide: 28, grip: [0, 0, 1], elbow: turn([-0.3, 0, 1], [-1, 0.5, 0.6])(t), blade: DRAWN_BACK(t) }),
  },
  'barbell-shrug': {
    ...STANDING, view: { turn: 1.1, tilt: 0.2, box: [-100, -193, 220, 206.3] }, alt: ['Standing, barbell in front of the thighs, arms straight', 'Shoulders lifted straight up towards the ears, arms still straight'],
    effort: RAISING, barbell: { plate: 16 },
    works: { 'Upper traps': main(), 'Middle traps': help(0.5), 'Inner forearm': help(0.4), 'Outer forearm': help(0.4) },
    arms: (t) => ({ hang: [20.2, 25], grip: [0, 0, 1], blade: { up: 20 * t, back: 2 * t } }),
  },
  // Arms with a barbell. Both hands stay on the bar, so the palms can't turn: up in the curl, down in the reverse curl.
  'barbell-biceps-curl': {
    ...STANDING, view: { ...STANDING.view, box: [-84.6, -183.8, 207.8, 194.7] }, alt: ['Standing, barbell in front of the thighs, palms facing forward', 'Elbows bent, barbell in front of the shoulders, palms facing the shoulders'],
    effort: RAISING, held: 1, barbell: { plate: 16 },
    works: { 'Biceps, outer': main(), 'Biceps, inner': main(), Brachialis: help(0.9), 'Outer forearm': help(0.6), 'Inner forearm': help(0.4), 'Front shoulders': help(0.35) },
    arms: barSwing([0.12, -0.97, 0.14], [7.8, 120.4], 22.3, 20, 146, 1),
  },
  'barbell-reverse-curl': {
    ...STANDING, view: { ...STANDING.view, box: [-84.6, -183.8, 207.8, 194.7] }, alt: ['Standing, barbell in front of the thighs, palms facing the legs', 'Elbows bent, barbell in front of the shoulders, palms facing forward'],
    effort: RAISING, held: 1, barbell: { plate: 16 },
    works: { 'Outer forearm': main(), Brachialis: main(0.9), 'Biceps, outer': help(0.7), 'Biceps, inner': help(0.7), 'Front shoulders': help(0.3) },
    arms: barSwing([0.12, -0.97, 0.14], [7.8, 120.4], 21, 20, 138, -1),
  },
  // Hands at shoulder width, elbows close to the sides, and the bar touches a little lower than in the wide bench press
  'close-grip-barbell-bench-press': {
    alt: ['Barbell touching just below the chest, elbows close to the sides', 'Arms straight, barbell above the shoulders'],
    view: { ...FROM_FEET, box: [-129.3, -166.2, 209.2, 196.1] }, effort: PRESSING, barbell: { plate: 16 }, stands: { at: [-62, 108], joined: true },
    works: { 'Triceps, inner': main(), 'Triceps, outer': main(), 'Upper chest': help(0.8), 'Middle chest': help(0.8), 'Lower chest': help(0.8), 'Front shoulders': help(0.8) },
    arms: barPress([-26, 72], [-45, 122.8], 21, [0.5, -0.5, 0.2], [0.5, 0.1, 0.8], [0.9, 0.3]),
  },
  // The upper arms lean a little towards the head, so the bar passes behind the crown and the triceps never rest at the top
  'lying-barbell-triceps-extension': {
    ahead: true,
    alt: ['Lying on a bench, elbows bent, upper arms pointing straight up, barbell just past the top of the head', 'Arms straight, barbell above the shoulders'],
    view: { ...FROM_FEET, box: [-149.2, -171.6, 216.5, 202.9] }, effort: EXTENDING, held: 1, barbell: { plate: 16 },
    works: { 'Triceps, inner': main(), 'Triceps, outer': main(0.85), 'Inner forearm': help(0.3), 'Outer forearm': help(0.3) },
    arms: barSwing([0, 1, 0.02], [-47.6, 85.1], 18.4, -73, -171, -1),
  },
  'barbell-wrist-curl': {
    ...WRISTS, alt: ['Sitting with the forearms along the thighs, palms up, barbell lowered in front of the knees', 'Hands curled up, forearms still on the thighs'], view: { ...WRISTS.view, turn: -0.95, box: [-60.1, -110.5, 193.5, 181.4] },
    barbell: { plate: 11 }, works: { 'Inner forearm': main() }, arms: wrists(-36, 46, 1),
  },
  // Legs and glutes with a barbell. In the squats and the split squat the bar goes exactly straight up and down over the feet.
  'barbell-squat': {
    ...STANDING, view: { turn: -0.85, tilt: 0.24, box: [-101, -183.5, 211, 197.7] }, alt: ['Squatting, thighs level with the floor, barbell on the upper back', 'Standing tall, barbell on the upper back'],
    effort: SQUATTING, barbell: { plate: 16 }, held: -1, carries: ON_BACK,
    works: { ...QUADS, Glutes: main(), Adductors: help(0.7), ...hamstrings(0.4), 'Lower back': help(0.6) },
    body: squat(92, 27.5, 24, 18, -22), arms: backHold,
  },
  'barbell-front-squat': {
    ...STANDING, view: { turn: -0.85, tilt: 0.24, box: [-101, -186, 211, 197.7] }, alt: ['Squatting with an upright back, barbell on the front of the shoulders, elbows high', 'Standing tall, barbell on the front of the shoulders, elbows high'],
    effort: SQUATTING, barbell: { plate: 16 }, held: -1, carries: ON_FRONT,
    works: { ...QUADS, Glutes: main(0.85), Adductors: help(0.6), ...hamstrings(0.3), 'Lower back': help(0.5), 'Upper abs': help(0.3) },
    body: squat(94, 24, 24, 18, -8), arms: frontHold,
  },
  'barbell-romanian-deadlift': {
    ...STANDING, view: { turn: 0.75, tilt: 0.22, box: [-92.2, -186.8, 206.7, 193.7] }, alt: ['Bent forward from the hips with the chest pushed out, barbell close to the shins', 'Standing tall, barbell in front of the thighs'],
    effort: { peak: 0.2, start: 0.9, end: 0.1 }, floor: [-60, 74], barbell: { plate: 16 },
    works: { 'Outer hamstrings': main(), 'Inner hamstrings': main(), Glutes: main(0.85), 'Lower back': help(0.8), Adductors: help(0.5), 'Inner forearm': help(0.4), 'Outer forearm': help(0.4) },
    body: braced((t) => { const k = 1 - t, s = degrees(blend(1.5, 3, k)), h = degrees(blend(10, 36, k)), lean = 80 * k; return { angle: degrees(90 + lean), round: degrees(28) * Math.sin(k * Math.PI / 2), hips: [4 + 47.9 * Math.sin(s) - 45.2 * Math.sin(h), 7.7 + 47.9 * Math.cos(s) + 45.2 * Math.cos(h)], look: degrees(-0.2 * lean), legs: { ankle: [4, 7.7, 14] } }; }),
    arms: () => ({ hang: [15.2, 25], grip: [0, 0, 1] }),
  },
  'barbell-sumo-deadlift': {
    ...STANDING, view: { turn: -0.85, tilt: 0.25, box: [-97.4, -181.9, 215.4, 201.8] }, alt: ['Feet wide, bar on the floor, hands inside the knees, chest up, arms straight', 'Standing tall with the feet wide, barbell in front of the thighs'],
    effort: { peak: 0.25, start: 0.85, end: 0.15 }, floor: [-60, 74], barbell: { plate: 22.5 },
    works: { ...QUADS, Glutes: main(0.9), Adductors: main(0.8), ...hamstrings(0.7), 'Lower back': help(0.8), 'Upper traps': help(0.5), 'Middle traps': help(0.5), 'Inner forearm': help(0.5), 'Outer forearm': help(0.5) },
    body: braced((t) => { const k = 1 - THIGHS(t), lean = blend(55, 0, TRUNK(t)); return { angle: degrees(90 + lean), hips: [blend(-5.5, -33, Math.sin(k * Math.PI / 2)), blend(97, 59.5, k)], look: degrees(-0.3 * lean), legs: { ankle: [2, 7.7, 33], out: 36 } }; }, 12, 8),
    arms: () => ({ hang: [15.6, 18], grip: [0, 0, 1] }),
  },
  // Bending over, the hips go back and the bar forward, so here it moves in an arc
  'barbell-good-morning': {
    ...STANDING, view: { turn: 0.6, tilt: 0.2, box: [-91.4, -188.3, 208.5, 195.4] }, alt: ['Bent forward from the hips with the chest pushed out, barbell on the upper back', 'Standing tall, barbell on the upper back'],
    effort: { peak: 0.2, start: 0.9, end: 0.1 }, floor: [-60, 74], barbell: { plate: 16 }, held: -1, carries: ON_BACK,
    works: { 'Outer hamstrings': main(), 'Inner hamstrings': main(), 'Lower back': main(0.9), Glutes: help(0.8), Adductors: help(0.4) },
    body: braced((t) => { const k = 1 - t, b = degrees(blend(-1, 18, k)), leg = 92.75 - 2.3 * SWEEP(k); return { angle: degrees(blend(98, 170, k)), hips: [4 - Math.sin(b) * leg, 7.7 + Math.cos(b) * leg], look: degrees(-14 * k), legs: { ankle: [4, 7.7, 14] } }; }),
    arms: backHold,
  },
  'barbell-hip-thrust': {
    ...STANDING, view: { turn: -0.85, tilt: 0.2, box: [-68, -124, 191, 179] }, alt: ['Shoulder blades against a bench, hips lowered, a padded barbell across the hips', 'Hips lifted until shoulders, hips and knees are level, shins upright'],
    across: [-14, 42], floor: [-56, 116], effort: { peak: 1, start: 0.2, end: 1 }, barbell: { plate: 16, pad: 20 },
    works: { Glutes: main(), 'Side glutes': help(0.5), ...hamstrings(0.7), 'Outer quads': help(0.5), 'Inner quads': help(0.45), Adductors: help(0.4), 'Lower back': help(0.5) },
    body: (t) => { const a = degrees(blend(42, 0, SWEEP(t))), c = Math.cos(a), s = Math.sin(a); return { angle: a, hips: [SHOULDER * c + 9 * s, 42 - SHOULDER * s + 9 * c], round: 0, look: degrees(blend(8, 22, t)), legs: { ankle: [87, 7.7, 15], knee: [0.3, 1, 0.12] } }; },
    arms(t) { const { hips } = this.body(t); return { bar: [hips[0] + 1.5, hips[1] + 17.3 + 4.4 * (1 - smooth(0.15, 0.95)(t))], wide: 34, grip: [0, 0, 1], elbow: [-0.5, 0.2, 1] }; },
  },
  'barbell-reverse-lunge': {
    ...STANDING, view: { turn: -0.7, tilt: 0.24, box: [-112.6, -183.1, 205.4, 192.5] }, alt: ['One foot stepped back, both knees bent to about 90 degrees, barbell on the upper back', 'Standing tall with the feet together, barbell on the upper back'],
    oneSided: ['Lower back'], floor: [-108, 56], effort: SQUATTING, barbell: { plate: 16 }, held: -1, carries: ON_BACK,
    works: { ...QUADS, Glutes: main(0.85), ...hamstrings(0.45), 'Side glutes': help(0.5), Adductors: help(0.4), 'Lower back': help(0.4) },
    body: (t) => ({ ...lunge(11.9, 2.5)(t), angle: degrees(blend(103, 98, SWEEP(t))) }),
    arms: backHold,
  },
  'barbell-bulgarian-split-squat': {
    ...STANDING, view: { turn: -0.7, tilt: 0.24, box: [-110.2, -179.2, 203.9, 191.1] }, alt: ['Front thigh level with the floor, back foot on the bench behind, barbell on the upper back', 'Front leg almost straight, back foot still on the bench'],
    oneSided: ['Lower back'], across: [-66, 42], floor: [-92, 60], effort: SQUATTING, barbell: { plate: 16 }, held: -1, carries: ON_BACK,
    works: { ...QUADS, Glutes: main(0.95), ...hamstrings(0.7), 'Side glutes': help(0.6), Adductors: help(0.5), 'Lower back': help(0.4) },
    body: (t) => { const a = degrees(90 * (1 - t)), s = Math.sin(a), roll = degrees(blend(10, 38, t));
      return { over: 0, hips: [blend(2, -15, s), 95.5 - 42 * (1 - Math.cos(a))], look: degrees(-10), legs: { R: { ankle: [16, 7.7, 11], out: 4 }, L: { ankle: [-73 + 20 * Math.cos(roll), 42.9 + 20 * Math.sin(roll) - 5 * Math.sin(Math.PI / 2 * Math.min(1, t / 0.75)), 11], heel: 180 - blend(10, 38, t), toes: 0, out: 4, knee: [0.6, -1, 0] } } }; },
    arms: backHold,
  },
  // The foot on the box does the lifting. The other one rolls: its toes touch down first and the heel follows, then the heel lifts and the toes leave last (Ham).
  'barbell-step-up': {
    ...STANDING, view: { turn: -0.35, tilt: 0.2, box: [-126.7, -219.4, 249.1, 233.4] }, alt: ['One foot on a knee-high box, the other on the floor behind it, barbell on the upper back', 'Standing tall on the box, barbell on the upper back'],
    oneSided: ['Lower back'], step: [-7.5, 37.5, 35], floor: [-80, 60], effort: SQUATTING, barbell: { plate: 16 }, held: -1, carries: ON_BACK,
    works: { ...QUADS, Glutes: main(), ...hamstrings(0.5), 'Side glutes': help(0.5), Adductors: help(0.4), 'Lower back': help(0.4) },
    // The front knee opens at one easy pace and carries the hips up. The ball of the back foot stays put while the heel rolls, up to t = 0.13, and then follows
    // one path up and over the edge. Chosen so that no joint goes back on itself: the back knee starts a little bent, then only straightens (Ham; checks/real.mjs)
    body: (t) => { const k = blend(t, SWEEP(t), 0.61), bent = degrees(blend(105.1, 11.9, k)), lean = degrees(blend(-25.1, 2.5, k)), leg = Math.sqrt(4318.2 + 4310.8 * Math.cos(bent));
      const heel = STEP_HEEL(t), off = Math.max(0, (t - 0.13) / 0.87);
      return { angle: degrees(blend(112, 98, k)), hips: [leg * Math.sin(lean), 42.7 + leg * Math.cos(lean)], look: degrees(-10 * (1 - k)), legs: { R: { ankle: [0, 42.7, 11], out: 5 }, L: { ankle: [...tip(STEP_ALONG(off), STEP_UP(off), heel), 11], heel, out: 5 } } }; },
    arms: backHold,
  },
  'barbell-calf-raise': {
    ...STANDING, view: { turn: 0.75, tilt: 0.2, box: [-106.9, -207.2, 230.1, 215.6] }, alt: ['Standing with the balls of the feet on a step, heels lowered below its edge, barbell on the upper back', 'Up on the balls of the feet, heels as high as they go'],
    step: [13, 51, 10], floor: [-46, 62], effort: RAISING, barbell: { plate: 16 }, held: -1, carries: ON_BACK,
    works: { 'Outer calves': main(), 'Inner calves': main(), Soleus: main(0.8), 'Lower back': help(0.3) },
    body: (t) => { const lift = blend(-23, 36, t), [x, y] = tip(15, 10 + 0.8 * Math.max(0, 1 - 4 * t), lift); return { over: 11, hips: [x + 8, y + 92.4], legs: { ankle: [x, y, 13], heel: lift } }; },
    arms: backHold,
  },
  // Sitting with bent knees takes most of the work off the two-headed calf muscle, so the soleus underneath does it
  'barbell-seated-calf-raise': {
    ...STANDING, view: { turn: 0.65, tilt: 0.25, box: [-63, -146, 176, 165] }, alt: ['Sitting, balls of the feet on a step, heels low, a padded barbell on the thighs above the knees', 'Heels as high as they go, the barbell lifted by the knees'],
    beside: [-28, 12, 0], step: [55, 93, 10], floor: [-46, 100], effort: RAISING, barbell: { plate: 16, pad: 26 }, onThighs: [0.8, 13.4],
    works: { Soleus: main(), 'Outer calves': help(0.6), 'Inner calves': help(0.6) },
    body: (t) => { const lift = blend(-25, 30, t), [x, y] = tip(60, 10 + 0.8 * Math.max(0, 1 - 4 * t), lift); return { angle: degrees(96), hips: [1.5, 53.6], look: degrees(4), legs: { ankle: [x, y, 15], heel: lift } }; },
    arms: () => ({ wide: 32, grip: [0, 0, 1], elbow: [-0.6, -0.6, 0.5] }),
  },
  // The last barbell ones: chest, back, shoulders, arms and core
  // On the floor the elbows touch down first, so the bar stops well above the chest. After that it follows the bench press.
  'barbell-floor-press': {
    ...STANDING, view: { ...FROM_FEET, box: [-117, -132.6, 183.1, 171.6] }, alt: ['Lying on the floor with bent knees, backs of the upper arms on the floor, barbell above the lower chest', 'Arms straight, barbell above the shoulders'],
    effort: PRESSING, floor: [-104, 84], barbell: { plate: 16 }, stands: { at: [-62, 64] },
    works: { ...CHEST, 'Front shoulders': help(0.7), 'Triceps, outer': main(0.9), 'Triceps, inner': main(0.9) },
    body: () => ({ angle: 0, round: 0, hips: [1.5, 9.4], look: degrees(-4), legs: { ankle: [46, 7.7, 15], knee: [0.3, 1, 0.12] } }),
    arms: barPress([-28, 43], [-45, 74.2], 38, [0.6, -1, 0.3], [0.26, 0.21, 0.95], [0.86, 0.44]),
  },
  'barbell-pullover': {
    ahead: true,
    alt: ['Lying on a bench, barbell lowered behind the head, elbows slightly bent', 'Arms almost straight, barbell above the chest'],
    view: { ...FROM_HEAD, tilt: 0.85, box: [-163.8, -139.8, 241.4, 226.2] }, effort: SWEEPING, pad: [-88, 8], barbell: { plate: 16 },
    works: { ...CHEST, Lats: help(0.9), 'Triceps, inner': help(0.9), 'Teres major': help(0.6), 'Rear shoulders': help(0.5), Serratus: help(0.6) },
    arms: (t) => { const a = degrees(-84 + 87 * t), s = Math.sin(a), c = Math.cos(a); return { bar: [-47.8 + 61 * s, 57.5 + 61 * c], wide: 22, grip: [0, 0, 1], elbow: [0.8 * c, -0.8 * s, 0.7] }; },
  },
  // Almost straight arms swing the bar round the shoulders, so it moves in an arc
  'barbell-front-raise': {
    ...STANDING, view: { turn: -1.05, tilt: 0.3, box: [-91.6, -190.9, 228.2, 213.8] }, alt: ['Standing, barbell in front of the thighs, palms facing the legs', 'Arms straight out in front, barbell at shoulder height'],
    effort: RAISING, barbell: { plate: 11 },
    works: { 'Front shoulders': main(), 'Side shoulders': help(0.5), 'Upper chest': help(0.7), 'Upper traps': help(0.4), Serratus: help(0.5) },
    arms: (t) => { const a = degrees(14 + 77 * t); return { bar: [4.6 + 1.1 * t + 64.4 * Math.sin(a), 147.2 + 1.5 * t - 64.4 * Math.cos(a)], wide: 22, grip: [0, 0, 1], elbow: turn([-0.3, 0, 1], [0, -0.45, 1])(t) }; },
  },
  // Elbows out to the sides and the bar to the upper half of the chest, exactly straight up and down
  'barbell-rear-delt-row': {
    ...STANDING, alt: ['Leaning far forward with the chest pushed out, barbell hanging on straight arms, hands wide', 'Elbows out to the sides, barbell close to the chest'],
    view: { turn: 1.1, tilt: 0.6, box: [-99.6, -172.1, 221.0, 207.2] }, barbell: { plate: 16 }, floor: [-60, 84],
    body: braced(() => ({ angle: degrees(160), hips: [-14, 92.6], look: degrees(-16), legs: { ankle: [4, 7.7, 14] } })),
    effort: RAISING, works: { 'Rear shoulders': main(), 'Middle traps': main(0.8), Infraspinatus: help(0.8), 'Teres major': help(0.5), 'Lower traps': help(0.6), 'Side shoulders': help(0.5), Lats: help(0.3), ...biceps(0.4), Brachialis: help(0.5), 'Lower back': help(0.5) },
    arms: (t) => ({ bar: [24, 49.5 + 39 * ROW(t)], wide: 37, grip: [0, 0, 1], elbow: turn([-0.6, 0, 1], [-0.6, 0.5, 1])(t), blade: DRAWN_BACK(t) }),
  },
  // Lying face down on a high flat bench (a seal row), so the bar hangs free and goes exactly straight up towards the pad
  'chest-supported-barbell-row': {
    ...STANDING, alt: ['Lying face down on a high bench, barbell hanging below it on straight arms', 'Elbows drawn up past the body, barbell just below the bench'],
    view: { turn: 0.7, tilt: 0.3, box: [-103.1, -151.0, 218.0, 204.3] }, prone: [-62, 54, 80, 22], floor: [-100, 84], barbell: { plate: 16 },
    body: () => ({ angle: degrees(180), round: 0, hips: [1.5, 90], look: degrees(-12), legs: { knee: [0, -1, 0.1], hooked: { thigh: [-1, 0, 0.06], shin: [-1, 0, 0.02], point: 30 } } }),
    effort: RAISING, works: ROWING,
    arms: (t) => ({ bar: [43, 24 + 41 * ROW(t)], wide: 30, grip: [0, 0, 1], elbow: turn([-0.3, 0, 1], [-1, 0.5, 0.6])(t), blade: DRAWN_BACK(t) }),
  },
  'barbell-preacher-curl': {
    ...STANDING, view: { turn: -0.75, tilt: 0.3, box: [-44.3, -139.3, 179.4, 168.1] }, alt: ['Sitting with both upper arms on a sloping pad, arms almost straight, palms up', 'Elbows bent, barbell in front of the shoulders, upper arms still on the pad'],
    rest: { at: [31, 77], half: 14, slope: degrees(48), wide: 30 }, floor: [-50, 84], effort: { peak: 0.4, start: 0.35, end: 0.7 }, held: 1, barbell: { plate: 16 },
    body: () => ({ angle: degrees(106), hips: [1.5, 53.6], look: degrees(10), legs: { ankle: [44, 7.7, 26], out: 18 } }),
    works: { 'Biceps, outer': main(), 'Biceps, inner': main(), Brachialis: help(0.8), 'Outer forearm': help(0.6), 'Inner forearm': help(0.4) },
    arms: barSwing([0.67, -0.74, 0.03], [35.2, 78.7], 21.5, 56, 155, 1),
  },
  'overhead-barbell-triceps-extension': {
    ahead: true,
    ...STANDING, view: { turn: -0.6, tilt: 0.2, box: [-149.6, -242.6, 269, 252.1] }, alt: ['Standing, elbows bent and pointing up, barbell behind the head', 'Arms straight overhead, barbell above the head'],
    effort: EXTENDING, held: 1, barbell: { plate: 16 },
    works: { 'Triceps, inner': main(), 'Triceps, outer': main(0.9), 'Side shoulders': help(0.4), 'Front shoulders': help(0.4), 'Inner forearm': help(0.3), 'Outer forearm': help(0.3) },
    arms: barSwing([0.02, 1, 0.02], [4.8, 176.6], 18.4, -62, -168, -1),
  },
  'barbell-reverse-wrist-curl': {
    ...WRISTS, alt: ['Sitting with the forearms along the thighs, palms down, barbell lowered in front of the knees', 'Backs of the hands lifted, forearms still on the thighs'], view: { ...WRISTS.view, turn: -0.95, box: [-59.8, -110.3, 193.3, 181.1] },
    barbell: { plate: 11 }, works: { 'Outer forearm': main() }, arms: wrists(-34, 42, -1),
  },
  // Kneeling. The knees stay where they are, the hips go forward with the shoulders, and the bar rolls along the floor on its plates.
  'barbell-ab-rollout': {
    ahead: true,
    ...STANDING, view: { turn: -0.4, tilt: 0.1, box: [-72.4, -169.1, 267.3, 250.5] }, alt: ['Knees on the floor, body stretched out in one long line just above it, arms straight, barbell rolled far forward', 'Kneeling with the shoulders above the barbell, arms straight'],
    floor: [-66, 180], effort: { peak: 0.1, start: 0.95, end: 0.3 }, barbell: { plate: 16 },
    works: { 'Upper abs': main(), 'Lower abs': main(0.9), Obliques: help(0.8), Lats: help(0.6), 'Triceps, inner': help(0.4), Serratus: help(0.4) },
    body: (t) => { const k = 1 - ROLL(t), a = degrees(blend(2, 71, k)); return { angle: degrees(blend(146, 176, k)), round: degrees(blend(26, 6, k)), hips: [45.2 * Math.sin(a), blend(5.4, 6.6, k) + 45.2 * Math.cos(a)], look: degrees(-6), legs: { knee: [1, -1, 0.1], hooked: { thigh: [-Math.sin(a), -Math.cos(a), 0.05], shin: [-1, 0.02, 0], point: POINT } } }; },
    arms: () => ({ roll: [16, 22], grip: [0, 0, 1], elbow: [0, -0.3, 1] }),
  },
  'machine-leg-press': {
    ...STANDING, view: { turn: -0.3, tilt: 0.2, box: [-89.5, -160.7, 219.1, 205.4] }, alt: ['Lying back in a leg press, knees bent, feet on the plate', 'Legs almost straight, the plate pushed up its rails'],
    floor: [-90, 124], effort: { peak: 0.3, start: 0.85, end: 0.15 }, machine: { kind: 'legPress', at: pressed, hips: PRESS_HIPS, lean: RECLINED, slope: SLOPE },
    works: { ...QUADS, Glutes: main(0.7), Adductors: help(0.5), ...hamstrings(0.4), 'Outer calves': help(0.3), 'Inner calves': help(0.3) },
    body: (t) => ({ angle: RECLINED, hips: PRESS_HIPS, look: degrees(14), legs: { ankle: [...pressed(t), 15], knee: [-1, 1, 0.3], heel: -135, toes: 0 } }),
    arms: holding([-2, 34, 25]),
  },
  'machine-leg-extension': {
    ...STANDING, view: { turn: -0.62, tilt: 0.22, box: [-72.5, -151.3, 177.6, 166.5] }, alt: ['Sitting in a leg extension machine, knees bent, a padded roller in front of the ankles', 'Legs almost straight, the roller lifted'],
    floor: [-76, 100], effort: { peak: 1, start: 0.2, end: 1 }, machine: { kind: 'legExtension', behind: true, at: KNEES, hips: EXTEND_HIPS, lean: degrees(80) },
    works: QUADS,
    body: (t) => { const a = KNEES(t); return { angle: degrees(80), hips: EXTEND_HIPS, look: degrees(8), legs: { knee: [0, 1, 0.06], hooked: { thigh: [1, 0.02, 0.05], shin: [Math.sin(a), -Math.cos(a), 0.02], point: -4 } } }; },
    arms: holding([4, 66, 25]),
  },
  'cable-lat-pulldown': {
    ...STANDING, view: { turn: 0.6, tilt: 0.2, box: [-90.9, -215.6, 239.9, 224.9] }, alt: ['Sitting under a cable, arms straight up, hands wide on the bar', 'Bar pulled down to the top of the chest, elbows down at the sides'],
    floor: [-50, 104], effort: { peak: 0.75, start: 0.1, end: 0.9 }, machine: { kind: 'pulldown', x: 92, high: 196, over: 7, roller: [31, 69] },
    works: { Lats: main(), 'Teres major': help(0.8), 'Lower traps': help(0.6), 'Middle traps': help(0.5), 'Rear shoulders': help(0.5), ...biceps(0.6), Brachialis: help(0.6), Infraspinatus: help(0.4), 'Outer forearm': help(0.4) },
    body: (t) => ({ angle: degrees(blend(78, 71, t)), hips: [1.5, 53.6], look: degrees(4), legs: { ankle: [46, 7.7, 17] } }),
    arms: (t) => ({ bar: [7, blend(159, 104, t)], wide: 38, grip: [0, 0, 1], elbow: turn([0, -0.25, 1], [-0.35, -1, 0.35])(t), blade: DRAWN_BACK(t) }),
  },
  'cable-triceps-pushdown': {
    ...STANDING, view: { turn: 0.45, tilt: 0.2, box: [-81.5, -221, 243.8, 228.5] }, alt: ['Standing at a cable, elbows at the sides and bent, hands on the bar', 'Arms almost straight, bar pushed down to the thighs'],
    floor: [-46, 110], effort: EXTENDING, machine: { kind: 'pushdown', x: 92, high: 204, over: 52 },
    works: { 'Triceps, outer': main(), 'Triceps, inner': main(), 'Outer forearm': help(0.3), 'Inner forearm': help(0.3) },
    body: () => ({ angle: degrees(97), hips: [-3, HIGH], look: degrees(-3), legs: { ankle: [2, 7.7, 14] } }),
    arms: barSwing([0.04, -0.99, 0.14], [7, 119], 21, 112, 14, -1), held: 1,
  },
  'machine-hack-squat': {
    ...STANDING, view: { turn: -0.6, tilt: 0.16, box: [-111.2, -180.6, 208.4, 195.3] }, alt: ['Leaning back on the pad of a hack squat, hips below the knees, feet on the sloping plate', 'Legs almost straight, the pad pushed up its rails'],
    floor: [-104, 86], effort: SQUATTING, machine: { kind: 'hackSquat', behind: true, at: hacking, lean: HACK, ankle: HACK_FEET, slope: degrees(20) },
    works: { ...QUADS, Glutes: help(0.7), Adductors: help(0.5), ...hamstrings(0.3) },
    body: (t) => ({ angle: HACK, round: 0, hips: hacking(t), look: degrees(8), legs: { ankle: [...HACK_FEET, 14], heel: -20, toes: 0, out: 10 } }),
    arms: (t, side) => ({ chest: true, lean: [-52, 16, side === 'L' ? -24 : 24], elbow: [1, 0.5, 0.4], grip: [0, 1, 0] }),
  },
  'machine-seated-leg-curl': {
    ...STANDING, view: { turn: -0.35, tilt: 0.1, box: [-66.6, -153.5, 173.5, 162.6] }, alt: ['Sitting in a leg curl machine, legs almost straight, a padded roller behind the ankles and one over the thighs', 'Knees bent, the roller pulled down and back under the seat'],
    floor: [-76, 124], effort: { peak: 0.8, start: 0.3, end: 0.9 }, machine: { kind: 'legExtension', curl: true, behind: true, at: CURL_SEATED, hips: EXTEND_HIPS, lean: degrees(78) },
    works: LEG_CURL,
    body: (t) => { const a = CURL_SEATED(t); return { angle: degrees(78), hips: EXTEND_HIPS, look: degrees(8), legs: { knee: [0, 1, 0.06], hooked: { thigh: [1, 0.02, 0.05], shin: [Math.sin(a), -Math.cos(a), 0.02], point: -4 } } }; },
    arms: holding([2, 66, 25]),
  },
  'machine-lying-leg-curl': {
    ...STANDING, view: { turn: 0.5, tilt: 0.3, box: [-101.8, -166.9, 220.2, 206.4] }, alt: ['Lying face down on a leg curl bench, legs almost straight, a padded roller above the heels', 'Knees bent, the roller pulled up towards the bottom'],
    floor: [-104, 128], effort: { peak: 0.6, start: 0.3, end: 0.8 }, machine: { kind: 'lyingLegCurl', at: CURL_LYING, high: 71, x: 112 },
    works: LEG_CURL,
    body: (t) => { const a = CURL_LYING(t); return { angle: degrees(186), round: 0, hips: [1.5, 84], look: degrees(-12), legs: { knee: [0, -1, 0.1], hooked: { thigh: [-1, -0.13, 0.06], shin: [-Math.cos(a), Math.sin(a), 0.02], point: 0 } } }; },
    arms: (t, side) => ({ lean: [60, 45, side === 'L' ? -21 : 21], elbow: [-0.6, 0, 1], grip: [1, 0, 0] }),
  },
  'cable-close-grip-pulldown': {
    ...STANDING, view: { turn: 0.6, tilt: 0.2, box: [-87.7, -215.6, 239.9, 224.9] }, alt: ['Sitting under a cable, arms straight up, both hands on a close handle, palms facing each other', 'Handle pulled down to the upper chest, elbows down in front of the sides'],
    floor: [-50, 104], effort: { peak: 0.75, start: 0.1, end: 0.9 }, machine: { kind: 'pulldown', close: true, x: 92, high: 196, over: 10, roller: [31, 69] },
    works: { Lats: main(), 'Teres major': help(0.8), 'Lower traps': help(0.6), 'Middle traps': help(0.5), 'Rear shoulders': help(0.5), ...biceps(0.6), Brachialis: help(0.7), Infraspinatus: help(0.4), 'Outer forearm': help(0.4) },
    body: (t) => ({ angle: degrees(blend(78, 70, t)), hips: [1.5, 53.6], look: degrees(4), legs: { ankle: [46, 7.7, 17] } }),
    arms: (t) => ({ bar: [10, blend(157, 104, t)], wide: 7, grip: [-1, 0, 0], elbow: turn([0.6, -0.25, 1], [0, -1, 0.45])(t), blade: DRAWN_BACK(t) }),
  },
  'cable-straight-arm-pulldown': {
    ...STANDING, view: { turn: 0.5, tilt: 0.2, box: [-95.5, -221.9, 247, 231.5] }, alt: ['Leaning forward in front of a cable, arms almost straight and reaching up to the bar', 'Arms still almost straight, bar pulled down in an arc to the thighs'],
    floor: [-66, 110], effort: { peak: 0.45, start: 0.35, end: 0.6 }, machine: { kind: 'pushdown', x: 92, high: 204, over: 44.2 },
    works: { Lats: main(), 'Teres major': help(0.8), 'Triceps, inner': help(0.5), 'Rear shoulders': help(0.5), 'Lower traps': help(0.4), 'Upper abs': help(0.3), 'Lower abs': help(0.3) },
    body: () => ({ angle: degrees(115), hips: [-30, 98], look: degrees(-14), legs: { ankle: [-22, 7.7, 14] } }),
    arms: (t) => { const a = degrees(blend(126, 0.5, t)); return { bar: [SHOULDERS[0] + 63.5 * Math.sin(a), SHOULDERS[1] - 63.5 * Math.cos(a)], wide: 20, grip: [0, 0, -1], elbow: turn([0, -0.45, 1], [-0.4, 0, 1])(t) }; }, held: 1,
  },
  'cable-overhead-triceps-extension': {
    ahead: true,
    ...STANDING, view: { turn: -0.5, tilt: 0.16, box: [-133.8, -219.4, 243.9, 228.6] }, alt: ['Facing away from a cable, leaning forward with one foot in front, elbows bent, hands holding a rope behind the head', 'Arms almost straight in line with the body, the rope pulled forward over the head'],
    floor: [-110, 60], effort: EXTENDING, machine: { kind: 'pushdown', behind: true, rope: true, x: -92, high: 204, low: 150 },
    works: { 'Triceps, inner': main(), 'Triceps, outer': main(0.9), 'Side shoulders': help(0.4), 'Front shoulders': help(0.4), 'Inner forearm': help(0.3), 'Outer forearm': help(0.3) },
    body: () => { const [x, y] = tip(-32, 0, 30); return { angle: degrees(125), hips: [-6, 93], look: degrees(-12), legs: { R: { ankle: [20, 7.7, 11], out: 5 }, L: { ankle: [x, y, 11], heel: 30, out: 5 } } }; },
    arms: ropeOut(114, 9), held: 1,
  },
  // On a low cable. The wheel is just in front of his feet, so the cable starts close to upright and clears his legs
  'cable-biceps-curl': {
    ...STANDING, view: { turn: -0.33, tilt: 0.16, box: [-76.8, -187.3, 213, 199.7] }, alt: ['Standing at a low cable, arms almost straight, bar in front of the thighs, palms facing forward', 'Elbows bent, bar in front of the shoulders, elbows still at the sides'],
    floor: [-46, 84], effort: { peak: 0.6, start: 0.25, end: 0.8 }, held: 1, machine: { kind: 'pushdown', x: 63, high: 176, low: 18 },
    works: { 'Biceps, outer': main(), 'Biceps, inner': main(), Brachialis: help(0.9), 'Outer forearm': help(0.6), 'Inner forearm': help(0.4), 'Front shoulders': help(0.35) },
    body: () => ({ angle: degrees(89), hips: [1.5, HIGH], legs: { ankle: [2, 7.7, 14] } }),
    arms: barSwing([0.12, -0.97, 0.14], [7.4, 120.4], 20, 20, 146, 1),
  },
  'cable-rope-hammer-curl': {
    ...STANDING, view: { turn: -0.33, tilt: 0.16, box: [-76.8, -187.3, 213, 199.7] }, alt: ['Standing at a low cable, arms almost straight, one end of a rope in each hand, palms facing each other', 'Elbows bent, hands in front of the shoulders, palms still facing each other'],
    floor: [-46, 84], effort: { peak: 0.6, start: 0.25, end: 0.8 }, held: 1, machine: { kind: 'pushdown', rope: true, x: 63, high: 176, low: 18 },
    works: { Brachialis: main(), 'Biceps, outer': main(0.85), 'Biceps, inner': main(0.85), 'Outer forearm': help(1), 'Front shoulders': help(0.4) },
    body: () => ({ angle: degrees(89), hips: [1.5, HIGH], legs: { ankle: [2, 7.7, 14] } }),
    arms: ropeCurl(17, 140, 20),
  },
  'cable-seated-row': {
    ...STANDING, view: { turn: 0.6, tilt: 0.24, box: [-42.3, -158.2, 180.5, 169.1] }, alt: ['Sitting at a low cable, knees slightly bent, feet on the plates, leaning back slightly, arms straight out to the handle', 'Handle at the stomach, elbows drawn back past the body, back still in the same place'],
    floor: [-50, 152], effort: RAISING, machine: { kind: 'cableRow', x: 134, high: 128, low: ROW_LINE + 5, seat: ROW_SEAT, sole: ROW_SOLE, slope: ROW_TILT },
    works: ROWING,
    // His back leans a little and stays still: only the arms pull (Ham)
    body: () => ({ angle: degrees(79), round: 0, hips: [0, ROW_SEAT + 8.6], look: degrees(8), legs: { ankle: [...ROW_FEET, 15], knee: [0.2, 1, 0.12], heel: -62, toes: 0 } }),
    arms: (t) => ({ bar: [blend(51, 15, ROW(t)), ROW_LINE], wide: 6.5, grip: [0, 1, 0], elbow: turn([-0.1, -1, 0.5], [-1, -0.7, 0.3])(t), blade: DRAWN_BACK(t) }),
  },
  // One leg at a time. The thigh stays against its pad and only the knee bends
  'machine-standing-leg-curl': {
    ...STANDING, view: { turn: 0.55, tilt: 0.16, box: [-88.7, -193.7, 212.4, 199] }, alt: ['Standing on one leg in a leg curl machine, the other leg almost straight with a padded roller behind the ankle', 'That knee bent, the roller lifted towards the bottom, the thigh still against its pad'],
    oneSided: [], floor: [-64, 88], effort: { peak: 0.6, start: 0.3, end: 0.8 }, machine: { kind: 'standingLegCurl', at: CURL_STANDING, platform: [-20, 19, 8], thighs: [[13.6, 71], [10.6, 92]], x: 70, high: 150, low: 55 },
    works: LEG_CURL,
    body: (t) => { const a = CURL_STANDING(t); return { angle: degrees(103), hips: CURL_HIPS, look: degrees(-6), legs: { R: { knee: [1, 0, 0.1], hooked: { thigh: [Math.sin(CURL_THIGH), -Math.cos(CURL_THIGH), 0.06], shin: [-Math.sin(a), -Math.cos(a), 0.02], point: 0 } }, L: { ankle: [-7, 15.7, 15] } } }; },
    arms: (t, side) => ({ lean: [36, 122, side === 'L' ? -20 : 20], elbow: [-0.4, -1, 0.4], grip: [1, 0, 0] }),
  },
  'machine-standing-calf-raise': {
    ...STANDING, view: { turn: 0.7, tilt: 0.16, box: [-75.5, -209.5, 230.7, 216.3] }, alt: ['Standing in a calf raise machine, pads on the shoulders, balls of the feet on a step, heels low', 'Up on the balls of the feet, heels as high as they go, knees straight'],
    floor: [-46, 116], effort: RAISING, machine: { kind: 'standingCalf', pivot: CALF_PIVOT, lean: CALF_LEAN, step: CALF_STEP, x: 98 },
    works: { 'Outer calves': main(), 'Inner calves': main(), Soleus: main(0.8) },
    body: (t) => { const [x, y, lift] = calfFoot(t); return { angle: CALF_LEAN, hips: calfHips(t), legs: { ankle: [x, y, 13], heel: lift } }; },
    arms: (t, side) => ({ chest: true, lean: [-50, 24, side === 'L' ? -24 : 24], elbow: [1, 0.3, 0.5], grip: [0, 1, 0] }),
  },
  'machine-seated-calf-raise': {
    ...STANDING, view: { turn: 0.5, tilt: 0.2, box: [-37.1, -141.5, 161.5, 151.3] }, alt: ['Sitting in a calf raise machine, a padded roller on the thighs, balls of the feet on a step, heels low', 'Heels as high as they go, the roller lifted by the knees'],
    floor: [-46, 128], effort: RAISING, machine: { kind: 'seatedCalf', at: calfRoller, pivot: SIT_PIVOT, step: SIT_STEP, seat: 45 },
    works: { Soleus: main(), 'Outer calves': help(0.6), 'Inner calves': help(0.6) },
    body: (t) => { const [x, y, lift] = sitFoot(t); return { angle: degrees(96), round: 0, hips: SIT_HIPS, look: degrees(4), legs: { ankle: [x, y, 15], heel: lift } }; },
    arms: (t) => { const [x, y] = calfRoller(t); return { bar: [x + 11, y + 15], wide: 24, grip: [0, 0, 1], elbow: [-0.6, -0.8, 0.7] }; },
  },
  // Machines with handles on levers
  'machine-chest-press': {
    ...STANDING, view: { turn: -1.12, tilt: 0.24, box: [-104.6, -185.8, 219.6, 205.8] }, alt: ['Sitting in a chest press machine, handles beside the chest, elbows bent', 'Arms almost straight, handles pushed forward'],
    floor: [-104, 78], effort: PRESSING, machine: { kind: 'swingPress', behind: true, ...CHEST_PATH, wide: LEVERS, lean: degrees(80), hips: PRESS_SEAT, cam: 16, column: -54, x: -74 },
    works: { ...CHEST, 'Front shoulders': help(0.85), ...triceps(0.7) },
    body: () => ({ angle: degrees(80), round: 0, hips: PRESS_SEAT, look: degrees(6), legs: PRESS_LEGS }),
    arms: levers(CHEST_PATH, [-0.4, -0.12, 0.13], [0.16, -0.3, 0.95]),
  },
  'machine-incline-chest-press': {
    ...STANDING, view: { turn: -1.08, tilt: 0.24, box: [-121.6, -185, 218.6, 204.9] }, alt: ['Leaning back in an incline chest press machine, handles beside the upper chest, elbows bent', 'Arms almost straight, handles pushed up and forward'],
    floor: [-124, 78], effort: PRESSING, machine: { kind: 'swingPress', behind: true, ...INCLINE_PATH, wide: LEVERS, lean: degrees(50), hips: PRESS_SEAT, cam: 16, column: -72, x: -92 },
    works: { ...UPPER_CHEST, 'Front shoulders': help(1), ...triceps(0.5) },
    body: () => ({ angle: degrees(50), round: 0, hips: PRESS_SEAT, look: degrees(8), legs: PRESS_LEGS }),
    arms: levers(INCLINE_PATH, [-0.25, -0.35, 0.13], [0.2, -0.2, 0.95]),
  },
  'machine-shoulder-press': {
    ...STANDING, view: { turn: -0.95, tilt: 0.24, box: [-114.3, -172, 204.1, 191.3] }, alt: ['Sitting in a shoulder press machine, handles just above the shoulders, elbows bent', 'Arms almost straight overhead'],
    floor: [-124, 78], effort: PRESSING, machine: { kind: 'swingPress', behind: true, ...OVERHEAD_PATH, wide: LEVERS, lean: degrees(80), hips: PRESS_SEAT, cam: 14, column: -62, x: -84 },
    works: OVERHEAD,
    body: () => ({ angle: degrees(80), round: 0, hips: PRESS_SEAT, look: degrees(6), legs: PRESS_LEGS }),
    arms: levers(OVERHEAD_PATH, [0.25, -1, 0.75], [0.3, 0.1, 1]),
  },
  'machine-pec-deck': {
    ...STANDING, view: { turn: -0.8, tilt: 0.34, box: [-103.5, -174.6, 211.9, 198.6] }, alt: ['Sitting in a pec deck, arms open wide and elbows slightly bent, an upright handle in each hand', 'Handles together in front of the chest'],
    floor: [-104, 78], effort: { peak: 0.85, start: 0.25, end: 0.95 }, machine: { kind: 'pecDeck', behind: true, at: DECK_IN, pivot: DECK, lean: degrees(80), hips: PRESS_SEAT, column: -54, x: -74 },
    works: { ...CHEST, 'Front shoulders': help(0.8), ...biceps(0.5) },
    body: () => ({ angle: degrees(80), round: 0, hips: PRESS_SEAT, look: degrees(6), legs: PRESS_LEGS }),
    arms: deckArms(DECK_IN, DECK),
  },
  'machine-reverse-pec-deck': {
    ...STANDING, view: { turn: 0.8, tilt: 0.34, box: [-86.7, -183.2, 208.5, 195.4] }, alt: ['Sitting with the chest against the pad of a pec deck, arms straight ahead, an upright handle in each hand', 'Arms opened out to the sides, level with the back'],
    floor: [-60, 132], effort: RAISING, machine: { kind: 'pecDeck', reverse: true, at: DECK_OUT, pivot: DECK_BACK, column: 90, x: 110, chest: [22.5, 70, 100] },
    works: { 'Rear shoulders': main(), 'Side shoulders': help(0.5), Infraspinatus: help(0.8), 'Middle traps': help(0.8), 'Lower traps': help(0.5) },
    body: () => ({ angle: degrees(94), round: 0, hips: [0, 53.6], look: degrees(-4), legs: { ankle: [34, 7.7, 26], knee: [1, 0.6, 0.6] } }),
    arms: deckArms(DECK_OUT, DECK_BACK),
  },
  // Cables to each hand, from towers beside him
  'cable-fly': {
    ...STANDING, view: { turn: -1.1, tilt: 0.24, box: [-138.3, -211.5, 245.7, 230.3] }, alt: ['Standing between two cable towers, arms open wide at chest height, elbows slightly bent', 'Hands together in front of the chest'],
    floor: [-60, 72], effort: { peak: 0.85, start: 0.25, end: 0.95 }, held: 1, machine: { ...TOWERS, along: -34, low: 138 },
    works: { ...CHEST, 'Front shoulders': help(0.8), ...biceps(0.5) },
    body: STAGGERED(98), arms: arc([-0.08, -0.12, 1], [0.95, -0.17, -0.24], 28),
  },
  'cable-low-to-high-fly': {
    ...STANDING, view: { turn: -1.1, tilt: 0.24, box: [-138.3, -211.5, 245.7, 230.3] }, alt: ['Standing between two low cables, arms down and out to the sides, palms facing forward', 'Hands together in front of the upper chest'],
    floor: [-60, 72], effort: { peak: 0.85, start: 0.2, end: 0.95 }, held: 1, machine: { ...TOWERS, along: -34, low: 18 },
    works: { ...UPPER_CHEST, 'Front shoulders': help(0.9), ...biceps(0.5) },
    body: STAGGERED(96), arms: arc([-0.12, -0.72, 0.68], [0.95, 0.02, -0.2], 28),
  },
  'cable-rear-delt-fly': {
    ...STANDING, view: { turn: 0.95, tilt: 0.3, box: [-92.9, -219.7, 253.4, 237.5] }, alt: ['Standing between two cable towers, arms straight ahead and crossed, each hand holding the cable from the other side', 'Arms opened out to the sides at shoulder height'],
    floor: [-46, 90], effort: RAISING, held: 1, machine: { ...TOWERS, along: 58, low: 141, crossed: true },
    works: { 'Rear shoulders': main(), 'Side shoulders': help(0.5), Infraspinatus: help(0.8), 'Middle traps': help(0.8), 'Lower traps': help(0.5) },
    body: STAGGERED(88), arms: (t, side) => OPENING[side === 'L' ? 1 : 0](t),
  },
  'cable-lateral-raise': {
    ...STANDING, view: { turn: -1.0, tilt: 0.24, box: [-96.7, -188.8, 213.1, 199.8] }, alt: ['Standing side-on to a low cable, the far hand holding it in front of the thighs, the other hand on the machine', 'That arm raised out to the side at shoulder height'],
    oneSided: [], floor: [-46, 56], effort: RAISING, held: 1, machine: { kind: 'sideCables', sides: [-1], crossed: true, along: 34, x: 66, high: 176, low: 18 },
    works: { 'Side shoulders': main(), 'Front shoulders': help(0.6), 'Rear shoulders': help(0.7), 'Upper traps': help(0.7), 'Middle traps': help(0.4), Serratus: help(0.4) },
    body: () => ({ angle: degrees(90), hips: [1.5, HIGH], legs: { ankle: [4, 7.7, 14] } }),
    arms: (() => { const up = move([0.28, -0.95, 0.1], [0.02, 0, 1], [0.4, -0.9, -0.17], [0.13, -0.03, 0.99], [1, 0, 0]); return (t, side) => (side === 'L' ? { lean: [6, 112, -47], elbow: [-0.6, -1, 0.3], grip: [0, 1, 0] } : up(t)); })(),
  },
  // Facing away from a low cable that runs between his legs
  'cable-front-raise': {
    ...STANDING, view: { turn: -0.95, tilt: 0.24, box: [-112.2, -197, 222.7, 208.7] }, alt: ['Standing with the back to a low cable that runs between the legs, bar in front of the thighs', 'Arms straight out in front, bar at shoulder height'],
    floor: [-84, 74], effort: RAISING, held: 1, machine: { kind: 'pushdown', behind: true, x: -54, high: 176, low: 14 },
    works: { 'Front shoulders': main(), 'Side shoulders': help(0.6), 'Upper chest': help(0.7), 'Upper traps': help(0.4), Serratus: help(0.5) },
    body: () => ({ angle: degrees(93), hips: [-2, 97.5], look: degrees(-2), legs: { ankle: [2, 7.7, 22] } }),
    arms: (t) => { const a = degrees(blend(17, 91, t)); return { bar: [2.8 + 1.1 * t + 65.5 * Math.sin(a), 145 + 1.3 * t - 65.5 * Math.cos(a)], wide: 19, grip: [0, 0, -1], elbow: turn([-0.7, 0, 1], [0, -0.45, 1])(t) }; },
  },
  'cable-face-pull': {
    ...STANDING, view: { turn: 0.6, tilt: 0.24, box: [-91.9, -240.4, 265.2, 248.6] }, alt: ['Standing at a high cable, arms reaching up to it, one end of a rope in each hand', 'Rope pulled to the forehead, elbows high and out to the sides, forearms in line with the cable'],
    floor: [-46, 140], effort: RAISING, held: 1, machine: { kind: 'pushdown', rope: 35, x: 124, high: 214, low: 190 },
    works: { 'Rear shoulders': main(), 'Middle traps': main(0.8), Infraspinatus: help(0.9), 'Lower traps': help(0.6), 'Teres major': help(0.5), 'Side shoulders': help(0.5), ...biceps(0.5), Brachialis: help(0.4) },
    body: () => ({ angle: degrees(86), hips: [0, 98.5], look: degrees(0), legs: { ankle: [2, 7.7, 16] } }),
    // The upper arms rise until the elbows are level with the face, and the forearms stay close to the line of the cable (Ham's reference, 2026-12-29)
    arms: (() => { const grip = turn([-0.6, 0.8, 0], [-0.6, 0.85, 0.15]), elbow = turn([-0.1, 0.05, 1], [-0.36, 0.45, 0.81]); return (t) => ({ reach: [blend(0.84, 0.34, t), blend(0.36, 0.33, t), blend(5, 20, t)], elbow: elbow(t), grip: grip(t), blade: DRAWN_BACK(t) }); })(),
  },
  // Arms and core
  'machine-preacher-curl': {
    ...STANDING, view: { turn: -0.75, tilt: 0.3, box: [-82.6, -149.6, 183.7, 172.2] }, alt: ['Sitting with both upper arms on the sloping pad of a curl machine, arms almost straight, palms up', 'Elbows bent, the bar in front of the shoulders, upper arms still on the pad'],
    rest: { at: [32.8, 75.0], half: 12.6, slope: degrees(48), wide: 30 }, floor: [-84, 84], effort: { peak: 0.5, start: 0.35, end: 0.85 }, held: 1, machine: { kind: 'elbowLever', behind: true, pivot: ELBOWS, side: 1, x: -58 },
    body: () => ({ angle: degrees(106), hips: [1.5, 53.6], look: degrees(10), legs: { ankle: [44, 7.7, 22], out: 14 } }),
    works: { 'Biceps, outer': main(), 'Biceps, inner': main(), Brachialis: help(0.8), 'Outer forearm': help(0.5), 'Inner forearm': help(0.4) },
    arms: barSwing([0.67, -0.74, 0.03], ELBOWS, 21.5, 56, 155, 1),
  },
  'machine-triceps-extension': {
    ...STANDING, view: { turn: 0.33, tilt: 0.16, box: [-78.3, -139.5, 162.6, 152.4] }, alt: ['Sitting with both upper arms on the sloping pad of a triceps machine, elbows bent, hands on the bar near the shoulders', 'Arms almost straight, the bar pushed down, upper arms still on the pad'],
    rest: { at: [32.8, 75.0], half: 12.6, slope: degrees(48), wide: 30 }, floor: [-84, 84], effort: EXTENDING, held: 1, machine: { kind: 'elbowLever', behind: true, pivot: ELBOWS, side: -1, x: -58 },
    body: () => ({ angle: degrees(106), hips: [1.5, 53.6], look: degrees(10), legs: { ankle: [44, 7.7, 22], out: 14 } }),
    works: { 'Triceps, outer': main(), 'Triceps, inner': main(), 'Outer forearm': help(0.3), 'Inner forearm': help(0.3) },
    arms: barSwing([0.67, -0.74, 0.03], ELBOWS, 21.5, 152, 55, -1),
  },
  'machine-dip': {
    ...STANDING, view: { turn: -0.2, tilt: 0.16, box: [-110.6, -151.8, 182.8, 171.3] }, alt: ['Sitting in a dip machine, a handle at each side of the lower chest, elbows bent and pointing back', 'Arms almost straight, the handles pushed down beside the hips'],
    floor: [-120, 78], effort: PRESSING, machine: { kind: 'dipMachine', behind: true, ...DIP_PATH, wide: 35, lean: degrees(85), hips: PRESS_SEAT, cam: 14, column: -66, x: -99 },
    works: { 'Triceps, outer': main(), 'Triceps, inner': main(), 'Lower chest': help(0.8), 'Middle chest': help(0.7), 'Front shoulders': help(0.6) },
    body: () => ({ angle: degrees(85), round: 0, hips: PRESS_SEAT, look: degrees(6), legs: PRESS_LEGS }),
    arms: dips,
  },
  'machine-ab-crunch': {
    ahead: true,
    ...STANDING, view: { turn: -0.42, tilt: 0.1, box: [-84.7, -146.2, 165.6, 155.2] }, alt: ['Sitting tall in an ab crunch machine, back against the pads, hands beside the head on two bars that come over the shoulders', 'Upper back curled forward and down, the bars moved along with it, hips still on the seat'],
    floor: [-84, 78], effort: { peak: 0.9, start: 0.3, end: 0.95 }, machine: { kind: 'abCrunch', behind: true, pivot: WAIST, at: CRUNCHED, turned: degrees(CRUNCH), hand: [1, 129.5], way: BAR_WAY, wide: 19.5, upper: [[-13.4, 85], [-13.8, 103]], hips: [1.5, 53.6], lean: degrees(86), x: -62 },
    works: { 'Upper abs': main(), 'Lower abs': main(0.85), Obliques: help(0.6) },
    body: (t) => ({ angle: degrees(86 + CRUNCH * t), round: degrees(CRUNCH * t), hips: [1.5, 53.6], look: degrees(6), legs: { ankle: [44, 7.7, 17] } }),
    arms: (t) => ({ bar: CRUNCHED([1, 129.5], t), wide: 19.5, grip: leaned(BAR_WAY, t), elbow: leaned([1, 0.1, 0.12], t) }),
  },
  // On cables, for hips and core
  'cable-pull-through': {
    ...STANDING, view: { turn: 0.33, tilt: 0.16, box: [-125.5, -186.5, 213.5, 200] }, alt: ['Facing away from a low cable, bent forward from the hips with the chest pushed out, hands holding a rope back between the thighs', 'Standing tall, hips forward, arms straight and the rope in front of the thighs'],
    floor: [-104, 66], effort: { peak: 0.8, start: 0.45, end: 0.9 }, held: 1, machine: { kind: 'pushdown', behind: true, rope: true, x: -86, high: 176, low: 18 },
    works: { Glutes: main(), 'Outer hamstrings': main(0.75), 'Inner hamstrings': main(0.75), 'Lower back': help(0.6), Adductors: help(0.4), 'Inner forearm': help(0.3), 'Outer forearm': help(0.3) },
    body: braced((t) => { const k = 1 - PULLED(t), back = degrees(15 * k), leg = 90.6 - 2.5 * k; return { angle: degrees(94 + 66 * k), round: degrees(2 + 26 * k), hips: [1 - Math.sin(back) * leg, 7.7 + Math.cos(back) * leg], look: degrees(-20 * k), legs: { ankle: [0, 7.7, 24] } }; }),
    arms: (() => { const way = turn([-0.36, -0.93, 0], [0.32, -0.95, 0]), grip = turn([-0.95, 0.05, 0], [-0.97, -0.24, 0]); return (t) => { const k = PULLED(t), w = way(k); return { reach: [w[0] * 0.965, w[1] * 0.965, 7], elbow: [-1, 0, 0.7], grip: grip(k) }; }; })(),
  },
  // One leg at a time, with a strap round the ankle
  'cable-glute-kickback': {
    ...STANDING, view: { turn: 0.5, tilt: 0.16, box: [-99.4, -195.9, 216, 202.4] }, alt: ['Facing a low cable and leaning forward, hands on the machine, a strap round one ankle, that foot just off the floor', 'That leg drawn back behind him, almost straight, back still'],
    oneSided: ['Lower back'], floor: [-92, 88], effort: RAISING, machine: { kind: 'ankleCable', x: 78, high: 176, low: 14 },
    works: { Glutes: main(), 'Outer hamstrings': help(0.7), 'Inner hamstrings': help(0.7), 'Side glutes': help(0.4), 'Lower back': help(0.3) },
    body: (t) => { const a = degrees(blend(24, -44, t)), b = degrees(blend(-18, -56, t)); return { angle: degrees(blend(116, 122, t)), round: degrees(blend(8, 4, t)), hips: [-2, 99.6], look: degrees(-14), legs: { R: { knee: [1, 0, 0.1], hooked: { thigh: [Math.sin(a), -Math.cos(a), 0.03], shin: [Math.sin(b), -Math.cos(b), 0], point: blend(-12, -8, t) } }, L: { ankle: [-4, 7.7, 11] } } }; },
    arms: (t, side) => ({ lean: [54, 122, side === 'L' ? -20 : 20], elbow: [-0.2, -1, 0.5], grip: [0, 0, 1] }),
  },
  // Standing side-on: the cable pulls him round to his left, and he doesn't let it. One hand above the other on the same handle
  'cable-pallof-press': {
    ...STANDING, view: { turn: -0.5, tilt: 0.24, box: [-66.8, -207, 232.8, 218.2] }, alt: ['Standing side-on to a cable at chest height with the weights already lifted, both hands holding the handle against the chest', 'Arms straight out in front of the chest, body still facing forward'],
    floor: [-46, 70], effort: { peak: 1, start: 0.4, end: 1 }, held: 1, machine: { kind: 'sideCables', both: true, sides: [-1], along: 38, x: 118, high: 176, low: 126, still: 24 },
    works: { Obliques: main(), 'Upper abs': help(0.7), 'Lower abs': help(0.7), 'Front shoulders': help(0.35), 'Lower back': help(0.3) },
    body: () => ({ angle: degrees(91), hips: [-1, 97.5], legs: { ankle: [2, 7.7, 19] } }),
    arms: (t, side) => { const k = PRESSED(t), up = side === 'L' ? -0.065 : 0.065; return { reach: [blend(0.34, 0.9, k), blend(-0.2, -0.17, k) + up, 0], elbow: turn([-0.3, -1, 0.75], [0, -1, 0.6])(k), grip: [0, 1, 0] }; },
  },
  'cable-crunch': {
    ahead: true,
    ...STANDING, view: { turn: -0.33, tilt: 0.16, box: [-98.1, -203.8, 232.6, 218] }, alt: ['Kneeling in front of a high cable, holding a rope with one end beside each side of the head, back almost straight', 'Upper back curled down towards the thighs, hips in the same place, hands still beside the head'],
    floor: [-84, 96], effort: { peak: 0.9, start: 0.3, end: 0.95 }, held: 1, machine: { kind: 'pushdown', rope: 36, x: 100, high: 196, over: 54 },
    works: { 'Upper abs': main(), 'Lower abs': main(0.85), Obliques: help(0.7) },
    body: (t) => { const a = degrees(-9); return { angle: degrees(blend(104, 166, t)), round: degrees(blend(2, 48, t)), hips: [45.2 * Math.sin(a), 6 + 45.2 * Math.cos(a)], look: degrees(blend(4, 14, t)), legs: { knee: [1, -1, 0.1], hooked: { thigh: [-Math.sin(a), -Math.cos(a), 0.12], shin: [-1, 0.02, 0], point: POINT } } }; },
    arms: (t, side) => ({ chest: true, lean: [-77, 17, side === 'L' ? -17 : 17], elbow: [0.5, 1, 0.35], grip: [-1, 0.25, 0] }),
  },
  // Rows on machines
  'machine-seated-row': {
    ...STANDING, view: { turn: 0.6, tilt: 0.2, box: [-39.9, -150.9, 171.4, 160.6] }, alt: ['Sitting with the chest against a pad, arms straight out to two upright handles', 'Handles pulled back beside the ribs, elbows behind the body, chest still on the pad'],
    floor: [-50, 130], effort: RAISING, machine: { kind: 'rowMachine', at: ROW_PATH.at, pivot: ROW_PATH.pivot, wide: 21, chest: [22.5, 74, 102], x: 112 },
    works: ROWING,
    body: () => ({ angle: degrees(94), round: 0, hips: [0, 53.6], look: degrees(-4), legs: { ankle: [42, 7.7, 17] } }),
    arms: (t) => { const at = ROW_PATH.at(t), k = SWEEP(t); return { bar: at, wide: 21, grip: [0, 1, 0], elbow: turn([-0.1, -1, 0.5], [-1, -0.6, 0.15])(k), blade: DRAWN_BACK(t) }; },
  },
  'machine-high-row': {
    ...STANDING, view: { turn: 0.33, tilt: 0.2, box: [-127.7, -217.5, 249.5, 233.9] }, alt: ['Sitting under two levers that come over from behind, arms reaching up and forward to the handles, a padded roller on the thighs', 'Handles pulled down and back to the sides of the chest, elbows down and behind the body'],
    floor: [-84, 84], effort: { peak: 0.8, start: 0.15, end: 0.95 }, machine: { kind: 'highRow', behind: true, at: HIGH_PATH.at, pivot: HIGH_PATH.pivot, wide: 28, roller: [31, 69] },
    works: { Lats: main(), 'Middle traps': main(0.75), 'Teres major': help(0.8), 'Rear shoulders': help(0.7), 'Lower traps': help(0.7), Infraspinatus: help(0.5), ...biceps(0.6), Brachialis: help(0.6), 'Outer forearm': help(0.4) },
    body: () => ({ angle: degrees(84), round: 0, hips: [1.5, 53.6], look: degrees(2), legs: { ankle: [46, 7.7, 17] } }),
    arms: (t) => ({ bar: HIGH_PATH.at(t), wide: 28, grip: [0, 0, 1], elbow: turn([0, -0.8, 0.8], [-0.7, -1, 0.35])(SWEEP(t)), blade: DRAWN_BACK(t) }),
  },
  // Chopping from high on his left to low on his right, one hand above the other on the same handle
  'cable-wood-chop': {
    ...STANDING, view: { turn: -1.0, tilt: 0.24, box: [-76.9, -212.8, 239.4, 224.4] }, alt: ['Standing side-on to a high cable, chest turned to it, both hands on the handle up beside the head', 'Chest turned the other way, arms almost straight, the handle down beside the opposite hip'],
    floor: [-46, 70], effort: { peak: 0.6, start: 0.35, end: 0.85 }, held: 1, machine: { kind: 'sideCables', both: true, sides: [-1], along: 30, x: 96, high: 196, low: 186 },
    works: { Obliques: main(), 'Upper abs': help(0.7), 'Lower abs': help(0.7), 'Front shoulders': help(0.35) },
    body: (t) => { const k = CHOP(t); return { angle: degrees(blend(92, 108, k)), round: degrees(blend(2, 8, k)), twist: blend(-TURNED, TURNED, k), gaze: 0.2, hips: [blend(0, -7, k), blend(98, 92, k)], look: degrees(blend(2, -4, k)), legs: { ankle: [2, 7.7, 21] } }; },
    arms: chopping,
  },
  // Straddling a lever that turns behind him, with round weights beyond the handles
  'machine-t-bar-row': {
    ...STANDING, view: { turn: 0.7, tilt: 0.3, box: [-138.8, -152.7, 210.2, 197] }, alt: ['Standing astride a long lever, leaning forward with the chest pushed out, arms straight down to its handles', 'Handles pulled up to the stomach, elbows drawn back past the body, back in the same place'],
    floor: [-168, 84], effort: RAISING, machine: { kind: 'tBar', pivot: T_PIVOT, wide: 22 },
    works: { ...ROWING, 'Lower back': help(0.8) },
    body: () => ({ angle: degrees(140), round: degrees(-17), hips: [-27, 88.5], look: degrees(-20), legs: { ankle: [2, 7.7, 21] } }),
    arms: (t) => ({ bar: T_PATH(FROM_STRAIGHT(t)), wide: 22, grip: [0, 0, 1], elbow: turn([-0.3, 0, 1], [-1, 0.4, 0.55])(t), blade: DRAWN_BACK(t) }),
  },
  // The bar of a Smith machine slides on two upright rails, so it can only go straight up and down
  'smith-bench-press': {
    alt: ['Lying on a bench inside a Smith machine, bar just above the chest, elbows bent', 'Arms straight, the bar pushed straight up its rails'],
    view: { turn: -1.23, tilt: 0.5, box: [-150.6, -221.5, 277.8, 260.4] }, effort: PRESSING, barbell: { plate: 16 }, machine: { kind: 'smith', stop: 62 }, floor: [-108, 84],
    works: { ...CHEST, 'Front shoulders': help(0.85), ...triceps(0.8) },
    arms: barPress([-35, 73.5], [-35, 117.8], 38, [0.03, -0.41, 0.13], [0.26, 0.21, 0.95], [0.86, 0.44]),
  },
  'smith-incline-bench-press': {
    alt: ['Leaning back on a raised bench inside a Smith machine, bar just above the upper chest', 'Arms straight, the bar pushed straight up its rails'],
    view: { turn: -1.23, tilt: 0.42, box: [-146.6, -222.3, 273.1, 256] }, effort: PRESSING, barbell: { plate: 16 }, machine: { kind: 'smith', stop: 82 }, floor: [-108, 84],
    works: { ...UPPER_CHEST, 'Front shoulders': help(1), ...triceps(0.5) }, angle: degrees(30),
    arms: barPress([-30, 92.8], [-30, 141.3], 38, [0.04, -1.23, 0.48], [0.22, 0.07, 1.25], [0.81, 0.43]),
  },
  // Hips upright, chest lifted and head back, so the bar comes down past the face to the base of the neck, over the shoulders. The elbows stay under the hands (Ham's video).
  'smith-shoulder-press': {
    ...SEATED, angle: degrees(71), view: { turn: -1.23, tilt: 0.24, box: [-128.7, -218, 255.5, 239.5] }, alt: ['Sitting against an almost upright bench inside a Smith machine, chest lifted, bar close to the base of the neck', 'Arms straight overhead, the bar pushed straight up its rails, just in front of the face'],
    effort: PRESSING, barbell: { plate: 16 }, machine: { kind: 'smith', stop: 96.5 },
    works: OVERHEAD, body: () => ({ angle: degrees(67), round: degrees(-18), look: degrees(-14) }),
    arms: barPress([-2.5, 110], [-2.5, 163], 35, [0.22, -0.97, 0.56], [0.51, 0.13, 1.37], [0.9, 0.45]),
  },
  'smith-squat': {
    ...STANDING, alt: ['Hips below the knees in a Smith machine, bar across the upper back, feet a little in front of the bar', 'Standing tall, the bar pushed straight up its rails'],
    view: { turn: -1.23, tilt: 0.2, box: [-124.2, -217.6, 249.8, 234.1] }, carries: ON_BACK, barbell: { plate: 16 }, machine: { kind: 'smith', stop: 74 }, held: -1, floor: [-80, 70], effort: SQUATTING,
    works: { ...QUADS, Glutes: main(0.85), Adductors: help(0.6), ...hamstrings(0.3), 'Lower back': help(0.4) },
    body: smithSquat, arms: backHold,
  },
  // Kneeling on a pad that pushes up with the chosen weight. The bars stay where they are and he moves, so more weight makes it easier
  'machine-assisted-pull-up': {
    ...STANDING, view: { turn: 0.6, tilt: 0.16, box: [-121.5, -238.5, 261.2, 244.8] }, alt: ['Kneeling on the pad of an assisted pull-up machine, hanging from two handles with straight arms', 'Pulled up until the chin is above the handles, the pad risen with the knees'],
    floor: [-84, 96], effort: { peak: 0.75, start: 0.15, end: 0.95 }, machine: { kind: 'assisted', x: 82, high: 216, wide: 38 },
    works: { Lats: main(), 'Teres major': help(0.8), 'Lower traps': help(0.7), 'Middle traps': help(0.5), 'Rear shoulders': help(0.5), ...biceps(0.8), Brachialis: help(0.8), Infraspinatus: help(0.4), 'Outer forearm': help(0.5), 'Inner forearm': help(0.4) },
    body: (t) => { const k = CLIMB(t), a = degrees(3); return { angle: degrees(blend(90, 80, k)), round: 0, hips: [blend(-3, -6, k), blend(97, 144, k)], look: degrees(blend(6, 2, k)), legs: { knee: [1, -0.2, 0.1], hooked: { thigh: [Math.sin(a), -Math.cos(a), 0.12], shin: [-1, -0.03, 0], point: 40 } } }; },
    arms: (t) => ({ bar: [6, 205], wide: 38, grip: [0, 0, 1], elbow: turn([0, -0.25, 1], [-0.3, -1, 0.4])(CLIMB(t)), blade: DRAWN_BACK(t) }),
  },
  // Sitting with the knees swinging out against two pads, or in
  'machine-hip-abduction': {
    ...STANDING, view: { turn: 0.16, tilt: 0.25, box: [-92.6, -149.2, 174.7, 163.8] }, alt: ['Sitting in a hip abduction machine, knees together, a pad on the outside of each knee', 'Knees pushed wide apart against the pads'],
    floor: [-98, 84], effort: RAISING, machine: { kind: 'hips', behind: true, open: OUTWARD, pads: 1, hips: EXTEND_HIPS, lean: degrees(78) },
    works: { 'Side glutes': main(), 'Outer hip': main(0.8), Glutes: help(0.5) },
    body: (t) => hipSeat(OUTWARD(t)), arms: holding([-19, 60, 29]),
  },
  'machine-hip-adduction': {
    ...STANDING, view: { turn: -0.75, tilt: 0.42, box: [-92.9, -154.4, 190.7, 178.7] }, alt: ['Sitting in a hip adduction machine, knees wide apart, a pad on the inside of each knee', 'Knees squeezed together until the pads almost touch'],
    floor: [-98, 84], effort: RAISING, machine: { kind: 'hips', behind: true, open: INWARD, pads: -1, hips: EXTEND_HIPS, lean: degrees(78) },
    works: { Adductors: main() },
    body: (t) => hipSeat(INWARD(t)), arms: holding([-9, 62, 27]),
  },
  // Calisthenics
  'push-up': {
    ...PUSH_UP, view: { ...PUSH_UP.view, box: [-70.9, -93.2, 138.1, 129.4] }, alt: ['Face down with the body in one straight line, elbows bent, chest just above the floor', 'Arms straight, body still in one straight line from head to heels'],
    body: plank({ ball: [-82, 0], slope: [3, 17.8], lift: [74, 68] }), arms: palms([46, 0, 26], [-1, 0.35, 0.95]),
  },
  'knee-push-up': {
    ...PUSH_UP, view: { ...PUSH_UP.view, box: [-78.7, -101.4, 143.6, 134.6] }, alt: ['Knees on the floor, elbows bent, chest just above the floor', 'Arms straight, one straight line from head to knees'],
    body: kneeling({ knee: [-38, 6.4], slope: [14.5, 36.6] }), arms: palms([42, 0, 26], [-1, 0.35, 0.95]),
  },
  'incline-push-up': {
    ...PUSH_UP, view: { ...PUSH_UP.view, box: [-73.6, -125.9, 154.3, 144.6] }, across: [52, 45], alt: ['Hands on a bench, elbows bent, chest close to its edge, body in one straight line', 'Arms straight, body still in one straight line from head to heels'],
    body: plank({ ball: [-82, 0], slope: [21, 36.8], lift: [60, 50] }), arms: palms([46, 45, 26], [-1, 0.2, 0.95]),
  },
  'decline-push-up': {
    ...PUSH_UP, view: { ...PUSH_UP.view, box: [-98.1, -114.2, 166.6, 156.1] }, across: [-82, 45], alt: ['Feet on a bench, hands on the floor, elbows bent, head and chest just above the floor', 'Arms straight, body in one straight line from head to heels'],
    body: plank({ ball: [-78, 45], slope: [-14.5, -1.6], lift: [78, 78], look: -12 }), arms: palms([48, 0, 26], [-1, 0.35, 0.95]),
  },
  'close-grip-push-up': {
    ...PUSH_UP, view: { ...PUSH_UP.view, box: [-70.9, -93.1, 136.4, 127.8] }, alt: ['Face down, hands close together under the chest, elbows bent and close to the sides, chest just above the hands', 'Arms straight, body in one straight line from head to heels'],
    works: { ...PUSHING, 'Triceps, outer': main(), 'Triceps, inner': main(), 'Lower chest': main(0.8), 'Middle chest': main(0.8), 'Upper chest': main(0.6, 0.5) },
    body: plank({ ball: [-82, 0], slope: [4, 17.8], lift: [74, 68] }), arms: palms([44, 0, 15.5], [-1, 0.35, 0.45]),
  },
  'pull-up': {
    ...PULL_UP, view: { ...PULL_UP.view, box: [-137.2, -250.2, 284.3, 266.4] }, alt: ['Hanging from a bar with straight arms, hands wide, palms facing forward', 'Pulled up until the chin is above the bar'],
    body: hanging(79, [-4, -8], [-111, -61]),
    arms: (t) => ({ bar: [6, HANG], wide: 34, grip: [0, 0, 1], elbow: turn([0, -0.25, 1], [-0.3, -1, 0.4])(CLIMB_FREE(t)), blade: DRAWN_BACK(t) }),
  },
  'chin-up': {
    ahead: true,
    ...PULL_UP, view: { ...PULL_UP.view, box: [-136.8, -249.5, 283.6, 265.8] }, held: 1, alt: ['Hanging from a bar with straight arms, hands at shoulder width, palms facing the face', 'Pulled up until the chin is above the bar'],
    works: { ...PULLING_UP, ...biceps(1), 'Lower traps': help(0.5), 'Upper chest': help(0.35), 'Middle chest': help(0.35), 'Lower chest': help(0.35) },
    body: hanging(78, [-4, -8], [-113, -61]),
    arms: (t) => ({ bar: [6, HANG], wide: 19, grip: [0, 0, 1], elbow: turn([1, -0.25, 0.7], [0.45, -1, 0.3])(CLIMB_FREE(t)), blade: DRAWN_BACK(t) }),
  },
};

// The same exercise with something else in the hands, by the exercise's key, two dashes and the choice (see "choices" in exercises.js).
// It starts as a copy, and only what differs is here. An EZ bar is short, with small plates, and turns each hand a little towards the thumb side.
const EZ = { slope: 22 }, choice = (key, what, changes) => { MOVEMENTS[`${key}--${what}`] = { ...MOVEMENTS[key], ...changes }; };
choice('barbell-biceps-curl', 'ez', { barbell: { ez: EZ.slope, plate: 11 }, alt: ['Standing, EZ bar in front of the thighs, palms facing forward', 'Elbows bent, EZ bar in front of the shoulders, palms facing the shoulders'],
  arms: barSwing([0.12, -0.97, 0.14], [7.8, 120.4], 22.3, 24, 146, 1, EZ.slope) });
choice('barbell-reverse-curl', 'ez', { barbell: { ez: EZ.slope, plate: 11 }, alt: ['Standing, EZ bar in front of the thighs, palms facing the legs', 'Elbows bent, EZ bar in front of the shoulders, palms facing forward'],
  arms: barSwing([0.12, -0.97, 0.14], [7.8, 120.4], 21, 20, 138, -1, EZ.slope) });
choice('lying-barbell-triceps-extension', 'ez', { barbell: { ez: EZ.slope, plate: 11 }, alt: ['Lying on a bench, elbows bent, upper arms pointing straight up, EZ bar just past the top of the head', 'Arms straight, EZ bar above the shoulders'],
  arms: barSwing([0, 1, 0.02], [-47.6, 85.1], 18.4, -73, -171, -1, EZ.slope) });
choice('barbell-preacher-curl', 'ez', { barbell: { ez: EZ.slope, plate: 11 }, alt: ['Sitting with both upper arms on a sloping pad, arms almost straight, palms up', 'Elbows bent, EZ bar in front of the shoulders, upper arms still on the pad'],
  arms: barSwing([0.67, -0.74, 0.03], [35.2, 78.7], 21.5, 56, 155, 1, EZ.slope) });
choice('overhead-barbell-triceps-extension', 'ez', { barbell: { ez: EZ.slope, plate: 11 }, alt: ['Standing, elbows bent and pointing up, EZ bar behind the head', 'Arms straight overhead, EZ bar above the head'],
  arms: barSwing([0.02, 1, 0.02], [4.8, 176.6], 18.4, -62, -168, -1, EZ.slope) });
choice('cable-biceps-curl', 'ez', { machine: { ...MOVEMENTS['cable-biceps-curl'].machine, ez: EZ.slope }, alt: ['Standing at a low cable, arms almost straight, EZ bar in front of the thighs, palms facing forward', 'Elbows bent, EZ bar in front of the shoulders, elbows still at the sides'],
  arms: barSwing([0.12, -0.97, 0.14], [7.4, 120.4], 20, 22, 146, 1, EZ.slope) });

// Sitting or lying on something presses the glutes flat ("sits" in pose.js): every bench exercise on his back, and these
const SITTING = ['dumbbell-concentration-curl', 'one-arm-dumbbell-preacher-curl', 'overhead-dumbbell-triceps-extension', 'dumbbell-wrist-curl', 'dumbbell-reverse-wrist-curl', 'dumbbell-crunch', 'dumbbell-russian-twist',
  'barbell-wrist-curl', 'barbell-reverse-wrist-curl', 'barbell-seated-calf-raise', 'barbell-floor-press', 'barbell-preacher-curl', 'machine-leg-press', 'machine-leg-extension', 'machine-hack-squat', 'machine-seated-leg-curl',
  'cable-lat-pulldown', 'cable-close-grip-pulldown', 'cable-seated-row', 'machine-seated-calf-raise', 'machine-chest-press', 'machine-incline-chest-press', 'machine-shoulder-press', 'machine-pec-deck', 'machine-reverse-pec-deck',
  'machine-preacher-curl', 'machine-triceps-extension', 'machine-dip', 'machine-ab-crunch', 'machine-seated-row', 'machine-high-row', 'smith-shoulder-press', 'machine-hip-abduction', 'machine-hip-adduction'];
for (const [key, movement] of Object.entries(MOVEMENTS)) if (!movement.standing || SITTING.includes(key.split('--')[0])) movement.sits = true;
