// How strong a set was. The only place that estimates a one-rep max, so that everything that needs one agrees.

// The Epley estimate: the most this person could lift once, going by one set. Rough above about 12 reps.
export const oneRepMax = (weight, reps) => (reps < 1 ? 0 : reps === 1 ? weight : weight * (1 + reps / 30));

// The other way round: the most reps this person could do with a weight.
export const mostReps = (max, weight) => Math.round(30 * (max / weight - 1) * 1e6) / 1e6;

// The share of the max that could be lifted this many times.
export const shareFor = (reps) => 1 / oneRepMax(1, reps);

// A long, light set would give too high a best, so a best counts no more than this many reps.
const MOST_REPS = 15;
// Bodyweight exercises save only the weight added, so a typical body is added to compare one set with another.
const BODY = 70;

// Machines whose weight helps instead: more of it makes the exercise easier. What is lifted then is what's left of the body, and as the app
// doesn't know what someone weighs, it goes by a guess. Only how far it changes matters, so that needn't be right.
const HELPERS = ['machine-assisted-pull-up'];
export const helps = (exercise) => HELPERS.includes(exercise?.drawing);
const HELPED_BODY = 80, LEAST_LIFTED = 10;
let turned = false; // While the suggestions are worked out, the sets already say what is lifted (see turned in model.js).
export function useTurned(on) { turned = on; }

// Sets with a weight can only be compared with each other, and sets without one only by their reps.
function measure(set, exercise) {
  if (exercise.equipment === 'Bodyweight') return { kind: 'loaded', load: BODY + (set.weight || 0) };
  if (helps(exercise) && !turned && set.weight !== null) return { kind: 'loaded', load: Math.max(LEAST_LIFTED, HELPED_BODY - set.weight) };
  return set.weight ? { kind: 'loaded', load: set.weight } : { kind: 'bare', load: 1 };
}

// The best of these sets, for each kind: { loaded, bare }.
export function bestOf(sets, exercise) {
  const best = {};
  for (const set of sets) {
    const { kind, load } = measure(set, exercise);
    best[kind] = Math.max(best[kind] || 0, oneRepMax(load, kind === 'bare' ? set.reps : Math.min(set.reps, MOST_REPS)));
  }
  return best;
}

// How near a set came to the best, as a share of it. Null with nothing to compare it with.
export function shareOfBest(set, exercise, best) {
  const { kind, load } = measure(set, exercise);
  return best[kind] ? Math.min(1, oneRepMax(load, set.reps) / best[kind]) : null;
}

// How many more reps of this set the best says were possible. 0 without a weight to compare.
export function spareReps(set, exercise, best) {
  const { kind, load } = measure(set, exercise);
  return kind === 'loaded' && best.loaded ? Math.max(0, mostReps(best.loaded, load) - set.reps) : 0;
}
