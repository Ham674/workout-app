// Fits the exercises, which are drawn for him, to her: her shoulders are narrower and her hips wider. Nothing about the movements themselves changes.
//   Bars, handles and machine arms: each hand holds on as much further in as her shoulder is, so her arms make the same angles as his.
//   Dumbbells beside the body: the arms hang a little further out, clear of her thighs.
const IN = 4.6; // How much narrower each shoulder is (female.py), in centimetres
export const TALLER = 1.04; // How much taller she is than he is (female.py)
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
// How far out the hands go when the arms hang down, in centimetres; it fades as the forearms come up
const OUT = { 'dumbbell-lateral-raise': 5, 'one-arm-dumbbell-row': 5, 'bent-over-dumbbell-row': 6.5, 'chest-supported-dumbbell-row': 1, 'dumbbell-shrug': 5, 'dumbbell-biceps-curl': 7.2, 'dumbbell-hammer-curl': 7,
  'incline-dumbbell-curl': 9.5, 'dumbbell-triceps-kickback': 6.5, 'dumbbell-squat': 5, 'dumbbell-bulgarian-split-squat': 5, 'dumbbell-reverse-lunge': 5, 'dumbbell-calf-raise': 5, 'dumbbell-reverse-curl': 5, 'dumbbell-side-bend': 6 };
// Dumbbells that come together: this keeps them from touching, now that her arms start nearer the middle
const APART = { 'dumbbell-bench-press': 1, 'incline-dumbbell-press': 1, 'decline-dumbbell-press': 1, 'dumbbell-flyes': 0.8, 'incline-dumbbell-flyes': 0.8, 'dumbbell-shoulder-press': 0.8, 'arnold-press': 1, 'dumbbell-front-raise': 1, 'dumbbell-upright-row': 1 };
// The same forwards, where the hands are in front of the thighs
const AHEAD = { 'dumbbell-reverse-curl': 4, 'incline-dumbbell-curl': 1 };
// Bars that have to pass a little further forward (or back) and up, in centimetres, mostly to clear the front of her thighs. Four numbers: at the start, then at the end
const BAR = { 'barbell-reverse-curl': [1.2, 0], 'barbell-reverse-curl--ez': [1.2, 0], 'barbell-front-raise': [1.8, 0, 0, 0], 'barbell-romanian-deadlift': [0.8, 0], 'barbell-bench-press': [0, 2.4, 0, -0.4], 'incline-barbell-bench-press': [0, 0.4, 0, -0.4], 'close-grip-barbell-bench-press': [0, 1.8, 0, -0.6], 'barbell-rear-delt-row': [0, 0, 0, -1.3], 'lying-barbell-triceps-extension': [0, -0.6], 'lying-barbell-triceps-extension--ez': [0, -0.7], 'barbell-hip-thrust': [0, 0.6],
  'machine-seated-row': [-0.8, 0, 0.2, 0], 'machine-high-row': [-0.8, 0], 'smith-bench-press': [0, 1.2, 0, -0.7], 'bent-over-barbell-row': [0, 0.3] };
const OFF_CHEST = { 'dumbbell-crunch': 3.2 }; // A weight held against the chest: this much further out, in centimetres
const CROSSING = ['cable-wood-chop']; // Both hands go from one side to the other, so there is no "further in"
const ON_PALMS = /push-up$/; // Palms flat on the floor or a bench: further in, as with a bar
// Hanging from a bar: her trunk and arms are longer, so the hips hang lower and a little further back. Forward, and up at the start and at the end, in centimetres
const HANGS = { 'pull-up': [-1.5, -6.9, -5], 'chin-up': [-1, -6.7, -5.2], 'machine-assisted-pull-up': [-3, -5.5, -5] };
// Push-ups: with those longer arms the body turns this much further round the toes or knees by the time the arms are straight, in degrees, and her toes need this much more room
const TURNS = { 'push-up': 0.95, 'close-grip-push-up': 0.9, 'incline-push-up': 1.5, 'decline-push-up': 1.05, 'knee-push-up': 1.45 }, TOES = 0.9;
function bodyOf(key, { body }) {
  const hang = HANGS[key], more = TURNS[key];
  if (hang) return (t) => { const b = body(t); return { ...b, hips: [b.hips[0] + hang[0], b.hips[1] + hang[1] + (hang[2] - hang[1]) * t] }; };
  if (!more) return body;
  return (t) => {
    const b = body(t), { hooked, ankle } = b.legs, a = (more * t * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), up = ankle ? TOES : 0, spin = ([x, y]) => [x * c - y * s, x * s + y * c];
    const from = ankle || b.hips.map((v, i) => v + hooked.thigh[i] * 45.2), [x, y] = spin([b.hips[0] - from[0], b.hips[1] - from[1]]);
    return { ...b, angle: b.angle - a, hips: [from[0] + x, from[1] + y + up], legs: { ...b.legs, ...(ankle ? { ankle: [ankle[0], ankle[1] + up, ankle[2]] } : { hooked: { ...hooked, thigh: [...spin(hooked.thigh), hooked.thigh[2]] } }) } };
  };
}
export function fit(key, movement) {
  const { machine } = movement, out = OUT[key], ahead = AHEAD[key] || 0, moved = BAR[key], fitted = { ...movement };
  if (movement.body) fitted.body = bodyOf(key, movement);
  if (OFF_CHEST[key]) {
    const off = (v) => [v[0], v[1] + OFF_CHEST[key], v[2]];
    fitted.body = (t) => { const b = movement.body(t); return { ...b, weight: { ...b.weight, middle: off(b.weight.middle) } }; };
    fitted.arms = (t, side) => { const arm = movement.arms(t, side); return { ...arm, lean: off(arm.lean) }; };
  } else fitted.arms = (t, side) => {
    let arm = movement.arms(t, side);
    if (ON_PALMS.test(key)) return { ...arm, lean: arm.lean.map((v, i) => (i === 2 ? v - Math.sign(v) * Math.min(IN, Math.abs(v) - 12.5) : v)) };
    if (moved && arm.bar) arm = { ...arm, bar: arm.bar.map((v, i) => v + moved[i] + ((moved[i + 2] ?? moved[i]) - moved[i]) * t) };
    if (moved && arm.hang) arm = { ...arm, hang: [arm.hang[0] + moved[0], arm.hang[1]] };
    if ((arm.wide >= 14 && !CROSSING.includes(key)) || machine?.kind === 'pecDeck') return { ...arm, wide: arm.wide - IN };
    if (APART[key] && arm.upper) return { ...arm, upper: unit(unit(arm.upper).map((v, i) => v + (i === 2 ? 0.045 * APART[key] : 0))), fore: unit(unit(arm.fore).map((v, i) => v + (i === 2 ? 0.045 * APART[key] : 0))) };
    if (!out || !arm.upper) return arm;
    const down = Math.max(0, -unit(arm.fore)[1]) ** 2;
    return { ...arm, upper: unit(unit(arm.upper).map((v, i) => v + (i === 2 ? out * (key === 'incline-dumbbell-curl' ? 0.02 : 0.01) : 0))), fore: unit(unit(arm.fore).map((v, i) => v + (i === 2 ? out * 0.0193 * down : i === 0 ? ahead * 0.026 * down : 0))) };
  };
  if (machine?.kind === 'pecDeck') fitted.machine = { ...machine, at: (t) => machine.at(t).map((v, i) => (i === 2 ? v - IN : v)), pivot: [machine.pivot[0], machine.pivot[1] - IN] };
  // Her legs are shorter by being drawn as long as his with the rest of her larger, so she is a little taller than he is: the picture takes in a little more, with the floor where it was
  const { box: [left, top, width, height] } = movement.view;
  fitted.view = { ...movement.view, box: [left - (width * (TALLER - 1)) / 2, top - height * (TALLER - 1), width * TALLER, height * TALLER] };
  return fitted;
}

// Each exercise is fitted once, and the same one is given back every time
const known = new WeakMap();
export function fitted(movement) { if (!known.has(movement)) known.set(movement, fit(movement.key, movement)); return known.get(movement); }
