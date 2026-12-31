// Which muscles are still recovering, worked out from the saved sets each time. Nothing of it is saved, so correcting
// or deleting a session corrects it too. It is a guide: the scale, the fading and the days are estimates.
import { isLogged, localDate } from './model.js';
import { bestOf, shareOfBest, spareReps } from './strength.js';

const DAY = 24 * 60 * 60 * 1000;
export const FULL = 12; // Hard sets that turn a muscle fully red. Ham's scale.
const HELPING = 0.5; // What a hard set counts for in a muscle that helps as much as it can.
const FRESH = 0.25; // Less than this many sets left counts as fresh.
const RECENT = 90 * DAY; // A best older than this says little about today.
const BREAK = 21 * DAY; // Not trained for this long: recovering takes longer at first.
const EASING = [1, 0.5, 0.25]; // How much of that extra time is left in the first sessions back: 7, 5 and 4 days, then 3.
// From this share of the best, a set counts fully. It falls to the least at the lower share.
const HARD = 0.9, EASY = 0.5, LEAST = 0.15;
// Many reps with a light weight, as on a Light day, give a high share while stopping far from failure. So with more reps
// to spare than this, a set counts for less: with twice as many, half.
const NEAR = 5;

// The simple muscle names, and the muscles on the body that each one means.
export const PARTS = {
  Chest: ['Upper chest', 'Middle chest', 'Lower chest'], Shoulders: ['Front shoulders', 'Side shoulders', 'Rear shoulders'],
  Triceps: ['Triceps, outer', 'Triceps, inner'], Biceps: ['Biceps, outer', 'Biceps, inner', 'Brachialis'], Forearms: ['Outer forearm', 'Inner forearm'],
  'Upper back': ['Infraspinatus', 'Teres major'], Lats: ['Lats'], Traps: ['Upper traps', 'Middle traps', 'Lower traps'], 'Lower back': ['Lower back'],
  Core: ['Upper abs', 'Lower abs', 'Obliques'], Glutes: ['Glutes'], Quads: ['Middle quads', 'Outer quads', 'Inner quads'],
  Hamstrings: ['Outer hamstrings', 'Inner hamstrings'], Adductors: ['Adductors'], Abductors: ['Side glutes', 'Outer hip'], Calves: ['Outer calves', 'Inner calves', 'Soleus'],
};

// Someone who picks this for an exercise of their own means the whole upper back, so its middle traps work too.
const ALSO = { 'Upper back': ['Middle traps'] };

// For an exercise without a moving picture: the first muscle picked is the main one and the others help.
export function roughWorks(muscles) {
  const works = {};
  muscles.forEach((name, i) => (Object.hasOwn(PARTS, name) ? [...PARTS[name], ...(ALSO[name] || [])] : []).forEach((part) => { works[part] ||= i ? ['help', 0.8] : ['main', 1]; }));
  return works;
}

// What a set counts for, from 0 to 1. `best` is null the first time, when every set counts as a hard one.
function worth(set, exercise, best) {
  if (set.type === 'warmup' || set.reps < 1) return 0;
  const share = set.type === 'drop' || !best ? 1 : shareOfBest(set, exercise, best) ?? 1; // A drop set is light because it comes straight after a hard one.
  const spare = set.type === 'drop' || !best ? 0 : spareReps(set, exercise, best);
  return LEAST + (1 - LEAST) * Math.min(1, Math.max(0, (share - EASY) / (HARD - EASY)), spare > NEAR ? NEAR / spare : 1);
}

// A session whose date was corrected counts from the middle of that day.
function timeOf(session, now) {
  const started = new Date(session.startedAt);
  return Math.min(now, localDate(started) === session.date ? started.getTime() : new Date(`${session.date}T12:00`).getTime());
}

// `worksFor` gives an exercise's muscles as in movements.js, and `days` is { main, helping, comeback }.
// Returns how coloured each muscle is, from 0 to 1, the days each still needs, and the simple muscles not yet fresh, the most tired first, with the days they still need.
export function recoveryNow(sessions, exercises, worksFor, days, now = Date.now()) {
  const known = new Map(exercises.map((e) => [e.id, e]));
  const bests = new Map(); // By exercise: the best of each earlier session.
  const trained = new Map(); // By muscle: when it was last trained, and how many sessions since a break.
  const loads = new Map(); // By muscle: what it did in each session that hasn't faded yet.
  const ordered = sessions.map((session) => ({ session, at: timeOf(session, now) })).sort((a, b) => a.at - b.at);
  for (const { session, at } of ordered) {
    const today = new Map(); // By muscle: hard sets as a main and as a helping muscle.
    const byExercise = new Map();
    for (const item of session.items) {
      const sets = item.sets.filter((s) => isLogged(s) && s.type !== 'warmup');
      if (sets.length && known.has(item.exerciseId)) byExercise.set(item.exerciseId, [...(byExercise.get(item.exerciseId) || []), ...sets]);
    }
    for (const [id, sets] of byExercise) {
      const exercise = known.get(id);
      const own = bestOf(sets, exercise);
      const earlier = (bests.get(id) || []).filter((b) => at - b.at <= RECENT);
      const highest = (kind) => (earlier.some((b) => b.best[kind]) ? Math.max(own[kind] || 0, ...earlier.map((b) => b.best[kind] || 0)) : 0);
      const best = { loaded: highest('loaded'), bare: highest('bare') };
      bests.set(id, [...earlier, { at, best: own }]);
      const total = sets.reduce((sum, set) => sum + worth(set, exercise, best), 0);
      for (const [muscle, [part, much]] of Object.entries(worksFor(exercise))) {
        const did = today.get(muscle) || { main: 0, helping: 0 };
        if (part === 'main') did.main += total; else did.helping += total * much * HELPING;
        today.set(muscle, did);
      }
    }
    for (const [muscle, did] of today) {
      const before = trained.get(muscle);
      const back = !before || at - before.at >= BREAK ? 0 : before.date === session.date ? before.back : before.back + 1;
      if (did.main + did.helping >= FRESH) trained.set(muscle, { at, date: session.date, back });
      const longer = 1 + (days.comeback / days.main - 1) * (EASING[back] || 0);
      for (const part of ['main', 'helping']) {
        const lasts = days[part] * longer * DAY;
        if (did[part] && now - at < lasts) loads.set(muscle, [...(loads.get(muscle) || []), { sets: did[part], at, lasts }]);
      }
    }
  }
  const left = (muscle, when) => (loads.get(muscle) || []).reduce((sum, l) => sum + l.sets * Math.max(0, 1 - (when - l.at) / l.lasts), 0);
  const levels = {};
  for (const muscle of loads.keys()) levels[muscle] = left(muscle, now) < FRESH ? 0 : Math.min(1, left(muscle, now) / FULL);
  return { levels, days: Object.fromEntries(Object.keys(levels).map((muscle) => [muscle, daysUntilFresh(muscle)])), waiting: Object.entries(PARTS).map(([name, parts]) => ({ name, days: Math.max(...parts.map((p) => daysUntilFresh(p))), level: Math.max(...parts.map((p) => levels[p] || 0)) }))
    .filter((m) => m.level > 0).sort((a, b) => b.level - a.level || b.days - a.days) };

  // It only ever fades from here, so halving the time finds the moment.
  function daysUntilFresh(muscle) {
    if (!levels[muscle]) return 0;
    let [from, to] = [now, Math.max(...loads.get(muscle).map((l) => l.at + l.lasts))];
    while (to - from > 60000) { const middle = (from + to) / 2; if (left(muscle, middle) < FRESH) to = middle; else from = middle; }
    return Math.ceil((to - now) / DAY);
  }
}
