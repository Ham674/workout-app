// Rules about the data itself: no screens and no storage in here.
import { bestOf, mostReps, helps, oneRepMax, shareFor, useTurned } from './strength.js';
import { showDay, showDecimal, nameOf, t } from './language.js';

export const DATA_VERSION = 3;
export const STORES = ['exercises', 'images', 'templates', 'sessions', 'bodyweight', 'meta'];
// Set types, labels, equipment, muscles and sections are saved by these names. What the screen calls them is in text.js.
export const SET_TYPES = ['normal', 'warmup', 'drop'];
export const DEFAULT_LABELS = ['Build muscle', 'Strength', 'Maintenance', 'Light'];
export const EQUIPMENT = ['Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'Smith machine', 'Kettlebell', 'Other'];
export const MUSCLES = ['Chest', 'Shoulders', 'Triceps', 'Biceps', 'Forearms', 'Upper back', 'Lats', 'Traps',
  'Lower back', 'Core', 'Glutes', 'Quads', 'Hamstrings', 'Adductors', 'Abductors', 'Calves'];
// The headings on the exercise list, in order, and the muscles under each.
export const SECTIONS = {
  Chest: ['Chest'], Back: ['Upper back', 'Lats', 'Traps', 'Lower back'], Shoulders: ['Shoulders'], Biceps: ['Biceps'], Triceps: ['Triceps'],
  Forearms: ['Forearms'], Legs: ['Quads', 'Hamstrings', 'Glutes', 'Adductors', 'Abductors', 'Calves'], Core: ['Core'],
};
export const NO_SECTION = 'No muscle chosen';
// How the exercise list is headed: broad body areas, some split into parts by the main muscle. SECTIONS stays as the
// finer grouping that first weights are worked out from.
export const AREAS = {
  Chest: { Chest: ['Chest'] },
  Back: { 'Upper back': ['Lats', 'Upper back', 'Traps'], 'Lower back': ['Lower back'] },
  Shoulders: { Shoulders: ['Shoulders'] },
  Arms: { Biceps: ['Biceps'], Triceps: ['Triceps'], Forearms: ['Forearms'] },
  Legs: { Quads: ['Quads'], Hamstrings: ['Hamstrings'], Glutes: ['Glutes', 'Adductors', 'Abductors'], Calves: ['Calves'] },
  Core: { Core: ['Core'] },
};
export const areaOf = (muscles) => Object.keys(AREAS).find((name) => Object.values(AREAS[name]).flat().includes(muscles[0])) || NO_SECTION;
// The first muscle picked is the main one, and decides the section.
export const sectionOf = (muscles) => Object.keys(SECTIONS).find((name) => SECTIONS[name].includes(muscles[0])) || NO_SECTION;
const FILE_MARK = 'workout-app';

export function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------- Numbers and dates ----------

export function parseWeight(text) {
  const clean = String(text).trim().replace(',', '.');
  return /^(\d{1,4}(\.\d{0,3})?|\.\d{1,3})$/.test(clean) ? Number(clean) : null;
}

export function parseReps(text) {
  const clean = String(text).trim();
  return /^\d{1,3}$/.test(clean) ? Number(clean) : null;
}

export const showNumber = (value) => (value === null || value === undefined ? '' : showDecimal(value));

// ---------- Kilograms and pounds ----------

// Every weight is saved in kg, always, also in backups. Pounds are only a way of typing and showing them, so
// switching never changes anything saved. A weight typed in pounds is saved unrounded and so comes back exactly.
export const UNITS = ['kg', 'lb'];
const KG_IN = { kg: 1, lb: 0.45359237 };
let unit = 'kg';
export const unitNow = () => unit;
export function useUnit(name) { unit = UNITS.includes(name) ? name : 'kg'; }

const round = (value, places) => Math.round(value * 10 ** places) / 10 ** places;
export const toKg = (shown) => (shown === null ? null : shown * KG_IN[unit]);
// The weight in today's unit, and whether it was typed in that unit rather than converted from the other one.
function inUnit(kg) {
  const exact = kg / KG_IN[unit];
  const value = round(exact, 3);
  return { value, typed: Math.abs(exact - value) < 1e-7 };
}

// A converted weight shows one decimal: 62.5 kg is 137.8 lb.
export function showWeight(kg) {
  if (kg === null || kg === undefined) return '';
  const { value, typed } = inUnit(kg);
  return showNumber(typed ? value : round(value, 1));
}

// One step up or down. From a converted weight it goes to a whole number of steps, as 142.8 lb can't be loaded.
// `steps` is one number, or a rack with smaller steps for its light weights (see stepsOf).
const gapAt = (steps, value, direction = 1) => (!steps.light ? steps : value < steps.light.to - 1e-6 || (direction < 0 && value <= steps.light.to) ? steps.light.by : steps.by);
function moveWeight(kg, steps, direction) {
  const { value, typed } = inUnit(kg), step = gapAt(steps, value, direction);
  const moved = value + direction * step;
  const to = toKg(round(typed ? moved : Math.max(1, Math.round(moved / step)) * step, 3));
  return top !== null && to > top ? top : to;
}

// On a machine that helps (see strength.js), less weight is harder. So that every rule here works there too, its weights are turned round
// while something is worked out: 60 kg of help becomes 20 kg lifted out of 80, and the answer is turned back. `top` is those 80 kg, or a bit
// more for someone who uses more help than that. Nothing goes above it, as that is doing it without help.
const TOP = { kg: { least: 80, above: 20 }, lb: { least: 180, above: 45 } };
let top = null;
const TURNED = ['weight', 'chose', 'use', 'main'];
// `holders` are the sets that `run` looks at or changes, or what they are in. It gets `flip`, for numbers that come by themselves.
function turned(exercise, holders, run) {
  if (top !== null || !helps(exercise)) return run((kg) => kg);
  const each = (thing, visit) => {
    if (!thing) return;
    if (Array.isArray(thing)) thing.forEach((one) => each(one, visit));
    else if (thing.items) thing.items.forEach((item) => { if (item.exerciseId === exercise.id) each(item.sets, visit); });
    else if (thing.sets || thing.goals) each(thing.sets || thing.goals, visit);
    else visit(thing);
  };
  const all = [exercise.missing, holders], number = (value) => typeof value === 'number';
  let most = 0;
  each(all, (set) => { for (const key of TURNED) if (number(set[key])) most = Math.max(most, set[key]); });
  const step = stepOf(exercise), { least, above } = TOP[unit], full = toKg(Math.ceil(round(Math.max(least, inUnit(most).value + above) / step, 6)) * step);
  const flip = (kg) => (number(kg) ? full - kg : kg);
  const back = (kg) => { if (!number(kg)) return kg; const { value, typed } = inUnit(Math.max(0, full - kg)); return typed ? toKg(value) : full - kg; };
  const were = new Map();
  each(all, (set) => {
    if (were.has(set)) return;
    were.set(set, Object.fromEntries(TURNED.filter((key) => number(set[key])).map((key) => [key, { was: set[key], now: flip(set[key]) }])));
    for (const [key, { now }] of Object.entries(were.get(set))) set[key] = now;
  });
  const undo = (thing) => {
    if (number(thing)) return back(thing);
    if (!thing || typeof thing !== 'object' || Array.isArray(thing) || were.has(thing)) return thing;
    const { advice, goals, weights } = thing;
    return { ...thing, ...Object.fromEntries(TURNED.filter((key) => key in thing).map((key) => [key, back(thing[key])])), ...(weights && { weights: weights.map(back) }), ...(advice && { advice: undo(advice) }), ...(goals && { goals: goals.map(undo) }) };
  };
  top = full;
  useTurned(true);
  try { return undo(run(flip)); } finally {
    const done = new Set(); // Today's sets can be among the sessions too.
    each(all, (set) => {
      if (done.has(set)) return;
      done.add(set);
      const old = were.get(set) || {};
      for (const key of TURNED) if (number(set[key])) set[key] = old[key]?.now === set[key] ? old[key].was : back(set[key]);
    });
    top = null;
    useTurned(false);
  }
}

export function localDate(when = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`;
}

export function showDate(date, long = false) {
  const [y, m, d] = date.split('-').map(Number);
  const options = long
    ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    : { weekday: 'short', day: 'numeric', month: 'short' };
  if (!long && y !== new Date().getFullYear()) options.year = 'numeric';
  return showDay(new Date(y, m - 1, d), options);
}

export function showSet(set) {
  if (set.reps === null) return '';
  return set.weight === null ? t('reps', { n: set.reps }) : t('weightAndReps', { weight: showWeight(set.weight), unit: nameOf('units', unit), reps: set.reps });
}

// ---------- Sets and history ----------

export const isLogged = (set) => set.done && set.reps !== null;

export const newSet = (type = 'normal', weight = null, reps = null) => ({ id: newId(), type, weight, reps, done: false });

export function newestFirst(sessions) {
  return [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.startedAt.localeCompare(a.startedAt));
}

// An exercise can be done with another bar: item.choice says which, and '' or nothing is the usual one, as in everything saved before
// there was a choice. In a routine, nothing means the one that was last used (exercise.choice).
export const choiceOf = (item) => item.choice || '';
export const nextChoice = (item, exercise) => item.choice ?? exercise?.choice ?? '';

// The sessions as they count for this item, since each choice keeps its own numbers. Until a choice has sets of its own, those of the
// one used last stay in, marked as `other`: they only say how strong the person is.
export function historyOf(sessions, { exerciseId, choice }) {
  const own = (i) => choiceOf(i) === (choice || ''), mine = (i) => i.exerciseId === exerciseId;
  if (!sessions.some((s) => s.items.some((i) => mine(i) && !own(i)))) return sessions;
  const worked = (i) => mine(i) && i.sets.some((s) => isLogged(s) && s.type === 'normal' && s.weight);
  const past = newestFirst(sessions).filter((s) => s.finishedAt).flatMap((s) => s.items).filter(worked);
  const other = past.some(own) || !past.length ? null : choiceOf(past[0]);
  return sessions.map((s) => ({ ...s, items: s.items.filter((i) => !mine(i) || own(i) || choiceOf(i) === other).map((i) => (mine(i) && !own(i) ? { ...i, other: true } : i)) }));
}

// The last finished sets for this exercise under this label.
export function lastTime(sessions, exerciseId, label) {
  for (const session of newestFirst(sessions)) {
    if (!session.finishedAt) continue;
    for (const item of session.items) {
      if (item.exerciseId !== exerciseId || item.label !== label || item.other) continue;
      const sets = item.sets.filter(isLogged);
      // A session with only warm-ups ticked leaves the one before it as last time.
      if (sets.some((s) => s.type !== 'warmup')) return { date: session.date, sets, ...(item.find && { find: item.find }), ...(item.build && { build: item.build }) };
    }
  }
  return null;
}

// The newest note on this exercise, whatever label it was written under.
export function lastNote(sessions, exerciseId) {
  for (const session of newestFirst(sessions)) {
    if (!session.finishedAt) continue;
    const item = session.items.find((i) => i.exerciseId === exerciseId && i.note.trim());
    if (item) return { date: session.date, label: item.label, note: item.note.trim() };
  }
  return null;
}

// Last session's match for the set at this position, counting each type apart.
export function matchingSet(last, sets, index) {
  if (!last) return null;
  const { type } = sets[index];
  const position = sets.slice(0, index).filter((s) => s.type === type).length;
  return last.sets.filter((s) => s.type === type)[position] || null;
}

// ---------- Suggestions ----------

// The numbers behind the targets. The last normal set decides what happens next time: from `upFrom` reps the weight
// goes up, under `downBelow` it goes down. `aim` is the target for the last set and `early` for the ones before it.
// Each of these labels has its own rule. Build muscle's is Ham's. The numbers can be changed, for everything or for one exercise.
export const RULES = {
  'Build muscle': { upFrom: 12, downBelow: 8, aim: 12, early: 10 },
  Strength: { upFrom: 6, downBelow: 3, aim: 6, early: 5 },
};
export const hasRule = (label) => Object.hasOwn(RULES, label);
const RULE_KEYS = ['aim', 'early', 'upFrom', 'downBelow'];
const MOST_REPS = 100;
// False for numbers that contradict each other, such as going down at the reps where it should go up.
export const isRule = (rule) => Boolean(rule) && RULE_KEYS.every((key) => Number.isInteger(rule[key]) && rule[key] >= 1 && rule[key] <= MOST_REPS)
  && rule.downBelow < rule.upFrom && rule.downBelow <= rule.aim && rule.aim <= rule.upFrom;
export const sameRule = (a, b) => RULE_KEYS.every((key) => a[key] === b[key]);

let appRules = RULES;
// Another label with suggestions turned on follows Build muscle.
const ruleLabel = (label) => (hasRule(label) ? label : 'Build muscle');
export const ruleNow = (label) => appRules[ruleLabel(label)];
// Takes only the rules that were changed, by label.
export function useRules(changed) {
  appRules = Object.fromEntries(Object.entries(RULES).map(([label, usual]) => [label, isRule(changed?.[label]) ? changed[label] : usual]));
}
export const ownRule = (exercise, label) => (isRule(exercise?.rules?.[label]) ? exercise.rules[label] : null);
export const ruleOf = (exercise, label) => ownRule(exercise, ruleLabel(label)) || ruleNow(label);

// The rule with one number moved, or null where that isn't possible. The last set's target takes the others with it.
export function moveRule(rule, key, by) {
  const within = (reps) => Math.min(MOST_REPS, Math.max(1, reps));
  const next = { ...rule, [key]: rule[key] + by };
  if (key === 'aim') for (const other of RULE_KEYS.slice(1)) next[other] = within(rule[other] + by);
  return isRule(next) ? next : null;
}

// Sets this heavy are better not taken to failure, and need a longer rest. Sources: the note on 1.18.0 in tests/README.md.
export const isHeavyRule = (rule) => rule.aim <= 6;
export const HEAVY_REST = 180;
// Steps are in today's unit. Each unit has its own, because gyms with pounds have different weights. What makers sell, with sources:
// weights-in-gyms.md, next to the tests.
const STEPS = {
  kg: { Barbell: 2.5, 'Smith machine': 2.5, Dumbbell: 2, Kettlebell: 4, Machine: 5, Cable: 5, usual: 2.5 },
  lb: { Barbell: 5, 'Smith machine': 5, Dumbbell: 5, Kettlebell: 5, Machine: 10, Cable: 10, usual: 5 },
};
export const usualStep = (equipment) => (Object.hasOwn(STEPS[unit], equipment) ? STEPS[unit][equipment] : STEPS[unit].usual);
export const stepField = () => (unit === 'lb' ? 'stepLb' : 'step'); // Where an exercise keeps its own step.
export const stepOf = (exercise) => exercise[stepField()] || usualStep(exercise.equipment);
// Light weights come in smaller steps, `by` this much up `to` that weight. Someone's own step is used as it is.
const LIGHT = { kg: { Dumbbell: { to: 10, by: 1 }, Kettlebell: { to: 8, by: 2 } }, lb: { Dumbbell: { to: 20, by: 2.5 } } };
export function stepsOf(exercise) {
  const light = !exercise[stepField()] && Object.hasOwn(LIGHT[unit], exercise.equipment) && LIGHT[unit][exercise.equipment];
  return light ? { by: stepOf(exercise), light } : stepOf(exercise);
}
// The nearest weight there is to a number in today's unit, or the one below it.
function onRack(steps, value, how = Math.floor) {
  const step = gapAt(steps, value);
  return Math.max(step, how(value / step + (how === Math.floor ? 1e-6 : 0)) * step);
}

// Labels with a rule get suggestions and the others don't, until switched for one exercise.
export const suggestsFor = (exercise, label) => hasRule(label) !== (exercise.switched || []).includes(label);
export function switchSuggestions(exercise, label) {
  const others = (exercise.switched || []).filter((l) => l !== label);
  exercise.switched = others.length === (exercise.switched || []).length ? [...others, label] : others;
}

// What to do with today's sets, or null with nothing to go on. `position` counts normal sets from 0.
// With no weight to change, or none left to take off, it only gives the reps to beat.
export function suggest(last, sets, step, rule = ruleNow(), quick = false) {
  const before = last ? last.sets.filter((s) => s.type === 'normal') : [];
  if (!before.length) return null;
  const { reps } = before[before.length - 1];
  // More sets today than last time: the extra ones start at the last weight, as fillSets does.
  // After finding a weight, every set takes the last one tried, as the sets before it were only on the way there.
  const weights = Array.from({ length: sets.filter((s) => s.type === 'normal').length }, (_, i) => before[last.find ? before.length - 1 : Math.min(i, before.length - 1)].weight);
  // Someone who reached the target but not yet the point where the weight goes up aims for that point.
  const same = { change: 'same', reps, aim: reps < rule.aim ? rule.aim : rule.upFrom };
  if (!weights.length || weights.some((w) => !w)) return { ...same, aim: rule.aim, change: reps < rule.aim ? 'sameNoWeight' : 'beat' };
  const end = weights.length - 1;
  const to = (change, position, direction) => ({ change, reps, aim: rule.aim, position, from: weights[position], weight: moveWeight(weights[position], step, direction) });
  if (last.find) {
    const [weight] = weights;
    if (reps < rule.downBelow && goesLower(weight, step)) return { change: 'level', reps, aim: rule.aim, weights: weights.map((w) => moveWeight(w, step, -1)) };
    // The first weights are cautious, so a lot of reps may move them further than usual.
    const faster = quickWeights(weights, reps, step, rule, { most: 0.25, over: 13 });
    if (faster?.change === 'every') return { ...faster, reps, aim: rule.aim };
    if (before.some((s) => s.weight !== weight)) return { change: 'level', reps, aim: rule.aim, weights };
  }
  if (quick) {
    const faster = quickWeights(weights, reps, step, rule);
    if (faster) return { ...faster, reps, aim: rule.aim };
  }
  if (reps < rule.downBelow) return goesLower(weights[end], step) ? to('down', end, -1) : same;
  if (reps < rule.upFrom) return same;
  // Doing it without any help is as far as that machine goes.
  if (top !== null && weights.every((w) => w >= top - 1e-6)) return { ...same, aim: rule.aim, change: 'beat' };
  return to('up', nextUp(weights), 1);
}

// Whether there is anything lighter: the lightest weight is one step.
const goesLower = (kg, steps) => { const { value } = inUnit(kg); return value > gapAt(steps, value, -1); };

// The set that goes up next: the last one lighter than the heaviest, or else the last one.
function nextUp(weights) {
  const top = Math.max(...weights);
  const below = weights.findLastIndex((w) => w < top);
  return below < 0 ? weights.length - 1 : below;
}

// Today's target for each normal set, in order, or null with nothing to go on. The weights are last time's with
// the suggested step, and the reps to aim for come from the rule.
export function targets(last, sets, step, rule = ruleNow(), quick = false) {
  const advice = suggest(last, sets, step, rule, quick);
  if (!advice) return null;
  const before = last.sets.filter((s) => s.type === 'normal');
  return sets.filter((s) => s.type === 'normal').map((_, i, all) => ({
    weight: advice.weights ? advice.weights[i] : advice.position === i ? advice.weight : before[Math.min(i, before.length - 1)].weight,
    reps: i === all.length - 1 ? advice.aim : rule.early,
  }));
}

// ---------- New lifters ----------

// Which body the pictures show, in meta 'body'. It never changes any weights.
export const BODIES = ['male', 'female'];

// Beginner help: { on, since, done } in meta 'beginner'. `done` has the tips put away. `ask` is there until the question is answered.
const BEGINNER_LABEL = 'Build muscle';
let beginner = null;
export const TIPS = ['words', 'breathing', 'form', 'gains', 'settled', 'timer', 'guide']; // 'guide' is the guided first exercise (see guidedItem in app.js).
export const isBeginner = (value) => Boolean(value) && (value.ask === true || (typeof value.on === 'boolean' && !Number.isNaN(Date.parse(value.since)) && Array.isArray(value.done) && value.done.every((tip) => TIPS.includes(tip))));
export function useBeginner(value) { beginner = isBeginner(value) && value.on ? value : null; }
export const beginnerNow = () => beginner;
const sinceBeginner = (sessions) => sessions.filter((s) => s.finishedAt && s.startedAt >= beginner.since);
export const beginnerSessions = (sessions) => sinceBeginner(sessions).length;

// How far past the point where the weight goes up the last set got: from `two` reps over, two sets go up, and from `every` they
// all do, by up to `most` of the weight. Sources: the note on 1.22.0 in tests/README.md.
const QUICK = { two: 2, every: 5, most: 0.15, slow: 4 };

// More than one set going up at once, or null where the usual one is enough. One step can be a big jump for light dumbbells, so
// more sets only go up if the estimate says that they stay above the point where the weight would come down again.
function quickWeights(weights, reps, step, rule, { most, over: counted } = { most: QUICK.most, over: 8 }) {
  const over = reps - rule.upFrom;
  if (over < QUICK.two || weights.length < 2) return null;
  const now = inUnit(weights.at(-1)).value;
  const max = oneRepMax(now, Math.min(reps, rule.upFrom + counted)); // The estimate is too rough beyond that.
  const holds = (weight) => mostReps(max, inUnit(weight).value) >= rule.downBelow;
  if (!holds(moveWeight(weights.at(-1), step, 1)) || (top !== null && weights.at(-1) >= top - 1e-6)) return null;
  if (over < QUICK.every) {
    const next = [...weights];
    for (let i = 0; i < 2; i++) { const at = nextUp(next); next[at] = moveWeight(next[at], step, 1); }
    return { change: 'two', weights: next };
  }
  const room = Math.min(max * shareFor(rule.aim + START_SPARE), now * (1 + most)) - now;
  return { change: 'every', weights: weights.map((w) => raise(w, step, holds(raise(weights.at(-1), step, room)) ? room : 0)) };
}
// As many steps up as fit in `by`, or down where that is negative, but one at least. It never goes under the lightest there is.
function raise(kg, steps, by, least = 1) {
  const end = inUnit(kg).value + by, way = by < 0 ? -1 : 1;
  let weight = kg;
  for (let i = 0; way > 0 || goesLower(weight, steps); i++) {
    const next = moveWeight(weight, steps, way);
    if ((i >= least && way * (inUnit(next).value - end) > 1e-3) || isSame(next, weight)) break;
    weight = next;
  }
  return weight;
}

// Whether an exercise has moved to the usual rule: a few sessions in a row where one set at most would have gone up anyway.
// 'now' is the first session after that, for telling them.
export function settled(sessions, exercise) {
  if (!beginner) return false;
  const { upFrom } = ruleOf(exercise, BEGINNER_LABEL);
  const slow = newestFirst(sinceBeginner(sessions)).reverse().flatMap((s) => s.items)
    .filter((i) => i.exerciseId === exercise.id && i.label === BEGINNER_LABEL && !i.find && !i.other)
    .map((i) => i.sets.filter((s) => isLogged(s) && s.type === 'normal').at(-1)).filter(Boolean).map((s) => s.reps < upFrom + QUICK.two);
  const at = slow.findIndex((_, i) => i >= QUICK.slow - 1 && slow.slice(i - QUICK.slow + 1, i + 1).every(Boolean));
  if (at < 0) return false;
  return at === slow.length - 1 ? 'now' : true;
}

// What to do after a set while finding a weight, going by how it felt (set.feel: easy, right or hard). `set.none` is there when
// the gym doesn't have the weight that came next, so the reps change instead. `sets` are the finished
// main sets in order. It never goes back to a weight that was too hard, and copes with no weight, or nothing heavier or lighter.
export function nextTry(sets, step, aim = RULES[BEGINNER_LABEL].early) {
  const set = sets.at(-1);
  const { weight, reps, feel, judged } = set;
  const more = { change: 'more', weight, reps: Math.min(MOST_REPS, reps + 3) }, fewer = { change: 'fewer', weight, reps: Math.max(1, judged ? reps : reps - 3) };
  if (!feel || feel === 'right') return { change: 'right', weight };
  const now = weight ? inUnit(weight).value : 0, half = gapAt(step, now) / 2; // Half a step more, to go to the nearest.
  // Where the reps gave the answer, they also say how far to go.
  const fits = judged && oneRepMax(now, Math.min(reps, aim * 2.5)) * shareFor(aim + START_SPARE);
  const others = sets.slice(0, -1).filter((s) => s.weight);
  if (feel === 'easy') {
    // Still easy, at a weight no heavier than one that was easy before: there was nothing heavier to pick up.
    if (!now || set.none || others.at(-1)?.feel === 'easy' && others.at(-1).weight >= weight) return more;
    const tooHard = Math.min(...others.filter((s) => s.feel === 'hard').map((s) => s.weight));
    // The first set nearly always feels easy, as nobody is tired yet, so it only moves a little. With help it is two steps at most.
    const next = [Math.max(0, judged ? fits - now + half : sets.length > 1 ? now * 0.3 + half : now * 0.1), 0].map((by) => raise(weight, step, top === null ? by : Math.min(by, 2 * gapAt(step, now)))).find((w) => w > weight + 1e-6 && w < tooHard - 1e-6);
    return next ? { change: 'up', weight: next } : more;
  }
  if (!goesLower(weight, step) || set.none) return fewer;
  const easy = judged ? 0 : Math.max(0, ...others.filter((s) => s.feel === 'easy' && s.weight < weight).map((s) => s.weight));
  return { change: 'down', weight: Math.max(easy, raise(weight, step, Math.min(-1e-6, (judged ? fits - now : now * -0.15) - half))) };
}

// The same, going by the weights this gym has: one they picked instead (set.chose), or else not one they said isn't there.
export const nextStep = (sets, exercise, aim) => turned(exercise, sets, () => stepAfter(sets, exercise, aim));
function stepAfter(sets, exercise, aim) {
  const set = sets.at(-1), next = nextTry(sets, stepsOf(exercise), aim);
  // They may also have found something lighter where the app knew of nothing.
  const change = next.change === 'fewer' && set.chose ? 'down' : next.change;
  if (!['up', 'down'].includes(change)) return next;
  if (set.chose) return { change, weight: set.chose, over: set.over, ...(change === 'down' && set.over && { reps: Math.max(1, aim - 3) }) };
  const weight = instead(exercise, next.weight, set.weight);
  return weight === set.weight ? { ...nextTry([...sets.slice(0, -1), { ...set, none: true }], stepsOf(exercise), aim), none: true } : { change: next.change, weight };
}

// Weights the gym doesn't have, as they said: exercise.missing is a list of { weight, use }, with the closest one there is.
const isSame = (a, b) => Math.abs(a - b) < 1e-6;
const MOST_OVER = 1.1; // How far above a suggestion is still fine.
// What to make of the closest weight they have, when going from one weight to another. `none` is for staying where they were.
export const closest = (typed, suggested, from, exercise = null) => turned(exercise, [typed, suggested, from].map((weight) => ({ weight })), (flip) => closestTo(flip(typed), flip(suggested), flip(from)));
function closestTo(typed, suggested, from) {
  const over = typed > suggested * MOST_OVER + 1e-6 ? 'big' : typed > suggested + 1e-6;
  if (suggested > from) return typed <= from + 1e-6 ? { none: true } : over === 'big' ? { none: true, big: true } : { chose: typed, over };
  return typed >= from - 1e-6 ? { none: true } : { chose: typed, over: over === 'big' };
}
export function noteMissing(exercise, weight, use) {
  if (isSame(weight, use)) return;
  exercise.missing = [...(exercise.missing || []).filter((m) => !isSame(m.weight, weight)), { weight, use }];
}
// They used it after all. Returns whether there was anything to forget.
export function noteThere(exercise, weight) {
  const left = (exercise.missing || []).filter((m) => !isSame(m.weight, weight));
  if (left.length === (exercise.missing || []).length) return false;
  if (left.length) exercise.missing = left; else delete exercise.missing;
  return true;
}
// What a new lifter's bar weighs with nothing on it, in kg, or null for anything else. The EZ bar is the shorter, lighter one.
const LONG_BAR = { kg: 20, lb: 45 };
const EZ_BAR = { kg: 7.5, lb: 15 };
export const emptyBar = ({ equipment, choice }) => (beginner && equipment === 'Barbell' ? toKg((choice ? EZ_BAR : LONG_BAR)[unit]) : null);
// The weight to suggest where the first choice isn't there. Going up it may be a little more, or else stays where it was.
function instead(exercise, weight, from = null) {
  // A new lifter is never sent below an empty bar, unless a lighter one was used already.
  const bar = emptyBar(exercise);
  if (weight && bar && weight < bar - 1e-6 && !(from && weight > from)) weight = from && from < bar ? from : bar;
  const find = (w) => (exercise.missing || []).find((m) => isSame(m.weight, w));
  const entry = weight && find(weight);
  if (!entry || (from && isSame(weight, from))) return weight;
  const step = stepsOf(exercise), up = from && weight > from;
  if (up ? entry.use > from + 1e-6 : entry.use < (from || Infinity) - 1e-6 && entry.use <= weight * MOST_OVER) return entry.use;
  for (let next = moveWeight(weight, step, up ? 1 : -1); up ? next <= from * (1 + QUICK.most) + 1e-6 : next > 0; next = moveWeight(next, step, up ? 1 : -1)) {
    if (!find(next)) return next;
    if (up && next === top) break;
  }
  return from || weight;
}
// Today's targets without the weights that aren't there.
function withoutMissing(plan, last, exercise) {
  if (!plan || (!exercise.missing?.length && !emptyBar(exercise))) return plan;
  const { advice } = plan;
  const before = (last?.sets || []).filter((s) => s.type === 'normal').map((s) => s.weight);
  const froms = plan.goals.map((_, i) => (before.length ? before[last.find ? before.length - 1 : Math.min(i, before.length - 1)] : null));
  const goals = plan.goals.map((g, i) => ({ ...g, weight: instead(exercise, g.weight, froms[i]) }));
  if (goals.every((g, i) => g.weight === plan.goals[i].weight)) return plan;
  if (['up', 'down', 'two', 'every'].includes(advice.change) && goals.every((g, i) => g.weight === froms[i])) {
    const aim = advice.change === 'down' ? advice.aim : advice.reps + 1;
    goals.at(-1).reps = aim;
    return { advice: { change: 'same', reps: advice.reps, aim }, goals };
  }
  const weight = goals[advice.position ?? 0].weight;
  return { advice: { ...advice, ...(advice.weight && { weight }), ...(advice.weights && { weights: goals.map((g) => g.weight) }) }, goals };
}

// Answers for them where the reps already say it. Only for reps that were typed, as the ones filled in may not be what was done,
// and only with a weight to change. Later sets may fall a little shorter, as people tire. `sets` as above, or the warm-ups.
const JUDGED = { short: 0.3, over: 1.5, warmup: 0.5 };
export function judge(sets, aim) {
  const set = sets.at(-1);
  delete set.judged;
  // Not one rep: that is too heavy, whatever filled it in.
  if (set.reps === 0) { Object.assign(set, { feel: 'hard', judged: true }); return; }
  if (!set.typed?.reps || !set.weight) return;
  const short = set.type === 'warmup' ? Math.floor(WARMUP_REPS.beginner * JUDGED.warmup) : aim - Math.max(1, Math.round(aim * JUDGED.short)) - (sets.length > 2 ? 1 : 0);
  const feel = set.reps <= short ? 'hard' : set.type !== 'warmup' && set.reps >= aim * JUDGED.over ? 'easy' : null;
  if (feel) Object.assign(set, { feel, judged: true });
}

// Exercises that are safe to fail on alone. Any other with a weight could trap or drop it, also ones people make themselves.
const SAFE_EQUIPMENT = ['Machine', 'Cable', 'Bodyweight'];
const SAFE = ['lateral-raise', 'front-raise', 'rear-delt-raise', 'upright-row', '-row', 'shrug', 'curl', 'kickback', 'calf-raise', 'side-bend', 'russian-twist'];
// With a barbell, only the ones where it can simply be lowered back down
const SAFE_BAR = ['upright-row', 'shrug', 'biceps-curl', 'reverse-curl', 'wrist-curl', 'seated-calf-raise', 'front-raise', 'rear-delt-row', 'chest-supported-barbell-row'];
// Machines that put the weight on the person when they fail, unless they turn the safety handles
const TRAPS = ['machine-leg-press', 'machine-hack-squat'];
export const safeToFail = ({ equipment, drawing = '' }) => (SAFE_EQUIPMENT.includes(equipment) && !TRAPS.includes(drawing)) || (equipment === 'Dumbbell' && SAFE.some((end) => drawing.endsWith(end)))
  || (equipment === 'Barbell' && SAFE_BAR.some((end) => drawing.endsWith(end)));

// Where a new lifter's warm-up starts, in kg: for each hand where there is a dumbbell in both. Light enough for nearly anyone,
// as "Too easy" soon raises what follows. Every ready-made exercise needs one (library.mjs checks). Sources: 1.24.0 in tests/README.md.
export const WARMUP_WEIGHTS = {
  'dumbbell-bench-press': 5, 'incline-dumbbell-press': 4, 'neutral-grip-dumbbell-press': 5, 'decline-dumbbell-press': 5, 'dumbbell-flyes': 2, 'incline-dumbbell-flyes': 2, 'dumbbell-pullover': 4,
  'dumbbell-shoulder-press': 3, 'arnold-press': 3, 'dumbbell-lateral-raise': 2, 'dumbbell-front-raise': 2, 'dumbbell-rear-delt-raise': 2, 'dumbbell-upright-row': 3,
  'one-arm-dumbbell-row': 5, 'bent-over-dumbbell-row': 4, 'chest-supported-dumbbell-row': 4, 'dumbbell-shrug': 5,
  'dumbbell-biceps-curl': 2, 'dumbbell-hammer-curl': 2, 'incline-dumbbell-curl': 2, 'dumbbell-concentration-curl': 2, 'one-arm-dumbbell-preacher-curl': 2,
  'overhead-dumbbell-triceps-extension': 4, 'lying-dumbbell-triceps-extension': 2, 'dumbbell-triceps-kickback': 2,
  'dumbbell-squat': 4, 'goblet-squat': 5, 'dumbbell-romanian-deadlift': 5, 'dumbbell-bulgarian-split-squat': 2, 'dumbbell-reverse-lunge': 2, 'dumbbell-hip-thrust': 5, 'dumbbell-calf-raise': 4,
  'dumbbell-wrist-curl': 2, 'dumbbell-reverse-wrist-curl': 1, 'dumbbell-reverse-curl': 2, 'dumbbell-crunch': 2, 'dumbbell-russian-twist': 2, 'dumbbell-side-bend': 4,
  // How they compare with the others. The warm-up itself is never lighter than an empty bar (see emptyBar).
  'barbell-bench-press': 10, 'incline-barbell-bench-press': 10, 'decline-barbell-bench-press': 10, 'barbell-overhead-press': 10, 'barbell-upright-row': 10,
  'barbell-deadlift': 10, 'bent-over-barbell-row': 10, 'barbell-shrug': 10,
  'close-grip-barbell-bench-press': 10, 'lying-barbell-triceps-extension': 5, 'barbell-biceps-curl': 7.5, 'barbell-reverse-curl': 5, 'barbell-wrist-curl': 5,
  // Lighter where one leg does the work or the bar is hard to balance
  'barbell-squat': 10, 'barbell-front-squat': 10, 'barbell-romanian-deadlift': 10, 'barbell-sumo-deadlift': 10, 'barbell-good-morning': 5, 'barbell-hip-thrust': 10,
  'barbell-reverse-lunge': 5, 'barbell-bulgarian-split-squat': 5, 'barbell-step-up': 5, 'barbell-calf-raise': 10, 'barbell-seated-calf-raise': 10,
  'barbell-floor-press': 10, 'barbell-pullover': 5, 'barbell-front-raise': 5, 'barbell-rear-delt-row': 5, 'chest-supported-barbell-row': 10, 'barbell-preacher-curl': 5,
  'overhead-barbell-triceps-extension': 5, 'barbell-reverse-wrist-curl': 5,
  // Weights on a stack, or plates added to a sled that is already heavy. Machines differ a lot, so these are low.
  'machine-leg-press': 10, 'machine-leg-extension': 5, 'cable-lat-pulldown': 10, 'cable-triceps-pushdown': 5,
  'machine-hack-squat': 5, 'machine-seated-leg-curl': 5, 'machine-lying-leg-curl': 5, 'cable-close-grip-pulldown': 10, 'cable-straight-arm-pulldown': 5, 'cable-overhead-triceps-extension': 5,
  'cable-biceps-curl': 5, 'cable-rope-hammer-curl': 5, 'cable-seated-row': 10, 'machine-standing-leg-curl': 5, 'machine-standing-calf-raise': 10, 'machine-seated-calf-raise': 5,
  // The weight of one side where there is a cable for each hand
  'cable-fly': 2.5, 'cable-low-to-high-fly': 2.5, 'cable-rear-delt-fly': 2.5, 'cable-lateral-raise': 2.5, 'cable-front-raise': 5, 'cable-face-pull': 5,
  'machine-chest-press': 5, 'machine-incline-chest-press': 5, 'machine-pec-deck': 5, 'machine-shoulder-press': 5, 'machine-reverse-pec-deck': 5,
  'machine-preacher-curl': 5, 'machine-triceps-extension': 5, 'machine-dip': 5, 'machine-ab-crunch': 5,
  'cable-pull-through': 5, 'cable-glute-kickback': 2.5, 'cable-pallof-press': 2.5, 'cable-crunch': 5, 'machine-seated-row': 10, 'machine-high-row': 10, 'cable-wood-chop': 2.5, 'machine-t-bar-row': 5,
  // Only the plates, as the bars of these machines differ in weight
  'smith-bench-press': 5, 'smith-incline-bench-press': 5, 'smith-shoulder-press': 2.5, 'smith-squat': 5,
  'machine-hip-abduction': 5, 'machine-hip-adduction': 5,
};
const OWN_WARMUPS = { Dumbbell: 2, Barbell: 10, Kettlebell: 4, Machine: 5, Cable: 5 }; // For exercises people make themselves.
// Where the light bar above says too much about how strong the exercise is next to the others.
const COMPARED_AS = { 'barbell-overhead-press': 7, 'barbell-upright-row': 7, 'barbell-deadlift': 15, 'barbell-squat': 12, 'barbell-sumo-deadlift': 15, 'barbell-hip-thrust': 14, 'close-grip-barbell-bench-press': 9, 'barbell-biceps-curl': 5, 'barbell-reverse-curl': 4, 'barbell-wrist-curl': 4,
  'barbell-front-raise': 4, 'barbell-preacher-curl': 4, 'overhead-barbell-triceps-extension': 4, 'barbell-reverse-wrist-curl': 3 };
const compared = (key) => COMPARED_AS[key] || WARMUP_WEIGHTS[key];

// How strong this person is next to those first weights, for each ready-made exercise they've found a weight for: { drawing, section, times }.
// 1 is someone for whom they are right. A warm-up is about half of a weight that can be lifted for every set.
let found = [];
export function learnWeights(sessions, exercises) {
  found = [];
  if (!beginner) return;
  const known = new Map(exercises.filter((e) => WARMUP_WEIGHTS[e.drawing]).map((e) => [e.id, e]));
  for (const session of newestFirst(sessions)) for (const item of session.items) {
    const exercise = known.get(item.exerciseId);
    const normal = item.sets.filter((s) => s.type === 'normal');
    if (!exercise || item.label !== BEGINNER_LABEL || (!session.finishedAt && normal.some((s) => !s.done))) continue;
    const last = normal.filter(isLogged).at(-1);
    if (!last?.weight || !last.reps || last.feel === 'hard') continue;
    known.delete(item.exerciseId);
    const rule = RULES[BEGINNER_LABEL];
    const working = oneRepMax(last.weight, Math.min(last.reps, rule.aim)) * shareFor(rule.aim + START_SPARE);
    found.push({ drawing: exercise.drawing, machine: onMachine(exercise.equipment), section: sectionOf(exercise.muscles), times: working / 2 / compared(exercise.drawing) });
  }
}

// Cautious on purpose: it goes by the lowest of the exercises in the same section, or else of all of them, and only takes
// part of what that says when it is more than usual.
// The number on a machine depends on its make, its pulleys and its lever, so it says little about free weights: it can make those start
// lighter, never heavier. What free weights say counts for machines, but only as much as another body part would.
const onMachine = (equipment) => ['Machine', 'Cable', 'Smith machine'].includes(equipment);
const PART = { near: 0.8, far: 0.5 };
const MOST_TIMES = 4;
function strengthFor({ muscles, equipment }) {
  const machine = onMachine(equipment), free = found.filter((f) => !f.machine);
  const all = machine || !free.length ? found : free;
  if (!all.length) return 1;
  const near = all.filter((f) => f.section === sectionOf(muscles));
  const times = Math.min(machine || free.length ? MOST_TIMES : 1, ...(near.length ? near : all).map((f) => f.times));
  return times <= 1 ? times : 1 + (times - 1) * (near.length && !machine ? PART.near : PART.far);
}

const FIRST_HELP = { kg: 50, lb: 110 };
// In kg, or null where no weight can be suggested. Always down to a weight that gyms have.
export function warmupWeight(exercise) {
  const { drawing, equipment } = exercise;
  // Plenty of help, but only a guess, which the app says
  if (helps(exercise)) return top === null ? toKg(FIRST_HELP[unit]) : top - toKg(FIRST_HELP[unit]);
  const usual = WARMUP_WEIGHTS[drawing] || OWN_WARMUPS[equipment];
  if (!usual) return null;
  const times = WARMUP_WEIGHTS[drawing] ? strengthFor(exercise) : 1;
  let kg = times === 1 ? usual : compared(drawing) * times;
  if (equipment === 'Barbell') kg = Math.max(usual, kg);
  // The plates of a stack come in whole steps
  if (onMachine(equipment)) {
    if (kg === usual && unit === 'kg') return kg;
    const step = usualStep(equipment) / (usual < 5 ? 2 : 1); // The lightest cable exercises go by half steps, or they'd start too heavy in pounds
    return toKg(Math.max(step, Math.floor(inUnit(kg).value / step + 1e-6) * step));
  }
  if (unit === 'kg') return kg === usual ? kg : Math.max(1, kg < 10 ? Math.floor(kg + 0.25) : Math.floor(kg / usualStep(equipment)) * usualStep(equipment));
  return toKg(Math.max(kg < 2 ? 2.5 : 5, Math.floor(kg / KG_IN.lb / 5 + 1e-6) * 5));
}
// The first main set after a warm-up that felt right: up by a fifth at most, as it has to last for every set. Light dumbbells may go up by
// half, or the main sets would be less work than the warm-up. Where even one step is more than that, warmReps does it with reps.
export function firstWeight(warmup, exercise) {
  const now = inUnit(warmup).value, steps = stepsOf(exercise);
  return raise(warmup, steps, now * 0.2, steps.light && gapAt(steps, now) <= now * 0.5 || helps(exercise) ? 1 : 0);
}
const WARMUP_REPS = { usual: 10, beginner: 15 };

// What follows a warm-up, going by how it felt: the next warm-up and the first main set. `sets` are the finished warm-ups.
// Too easy about doubles the next warm-up, or less from the second one on, with fewer reps, but takes the main set up by half at most.
export function afterWarmup(sets, exercise) {
  const step = stepsOf(exercise), bar = emptyBar(exercise);
  const { weight, feel, none } = sets.at(-1);
  if (!weight) return null;
  if (none) return { weight, reps: feel === 'hard' ? WARMUP_REPS.usual : WARMUP_REPS.beginner, main: weight };
  const now = inUnit(weight).value;
  // An empty bar is no light start for everyone, so what follows it goes up by half as much.
  // With help, what is lifted is only a guess too.
  const gentle = (bar && weight <= bar + 1e-6) || helps(exercise) ? 0.5 : 1;
  if (feel === 'easy') return { weight: raise(weight, step, now * (sets.length > 1 ? 0.6 : 1) * gentle), reps: WARMUP_REPS.usual, main: raise(weight, step, now * 0.5 * gentle) };
  if (feel === 'hard') {
    const { weight: less } = nextTry([{ weight, reps: 1, feel }], step);
    return { weight: less, reps: WARMUP_REPS.usual, main: less };
  }
  return { weight, reps: WARMUP_REPS.beginner, main: firstWeight(weight, exercise) };
}

// Whether to offer one more, heavier warm-up: the last one was barely felt, and there is still a point to it.
const MOST_WARMUPS = 5;
export const moreWarmup = (item, exercise) => turned(exercise, item, () => warmupAfter(item, exercise));
function warmupAfter(item, exercise) {
  const done = item.sets.filter((s) => s.type === 'warmup');
  if (item.warmEnough || done.length >= MOST_WARMUPS || !done.length || done.some((s) => !s.done) || done.at(-1).feel !== 'easy' || done.at(-1).none) return null;
  const next = afterWarmup(done, exercise), weight = instead(exercise, next.weight, done.at(-1).weight);
  return weight > done.at(-1).weight ? { ...next, weight } : null;
}
export function addHeavier(item, exercise) {
  const { weight, reps } = moreWarmup(item, exercise);
  addWarmup(item.sets, { ...newSet('warmup', weight, reps), usual: true });
}

// Warm-ups are worked out from today's main weight, whatever last time's were, unless that is switched off (meta 'warmups').
// They climb evenly between these shares of it. Sources: the note on 1.30.0 in tests/README.md.
const WARMUP_SHARES = { only: 0.55, first: 0.4, second: 0.6, last: 0.75 };
// A light dumbbell's shares round to weights too light to warm anything up, so they start at half and round to the nearest.
const LIGHT_SHARES = { first: 0.5, second: 0.7 };
let moves = true;
export function useWarmups(on) { moves = on !== false; }
export const warmupsMove = () => moves;
export const mainWeight = (plan) => plan?.goals[0]?.weight || null;
// Typed numbers stay. `only` is the one set to fill, for one that was just added. A new lifter's reps come along, fewer as the
// weight climbs. Anyone else keeps the reps they usually do.
export const fillWarmups = (sets, exercise, main, only = null) => turned(exercise, sets, (flip) => fillWarm(sets, exercise, flip(main), only));
function fillWarm(sets, exercise, main, only) {
  if (!moves || !main || !exercise || exercise.equipment === 'Bodyweight' ) return; // Bodyweight ones only save what is added.
  const { only: single, first, second, last } = WARMUP_SHARES;
  sets.filter((s) => s.type === 'warmup').forEach((set, i, all) => {
    if (set.done || (only && set !== only)) return;
    const share = all.length === 1 ? single : first + ((all.length === 2 ? second : last) - first) * (i / (all.length - 1));
    const steps = { by: usualStep('Dumbbell'), light: LIGHT[unit].Dumbbell }, whole = inUnit(main).value;
    const light = exercise.equipment === 'Dumbbell' && whole <= steps.light.to && all.length === 2;
    const part = light ? toKg(onRack(steps, whole * (i ? LIGHT_SHARES.second : LIGHT_SHARES.first), Math.round)) : lighter(main, share, exercise);
    if (!set.typed?.weight) Object.assign(set, { weight: Math.min(main, instead(exercise, part)), worked: true });
    if (!beginner || set.typed?.reps) return;
    // The lightest there is may be the main weight itself, and then a long warm-up would be harder than the sets.
    set.reps = set.weight >= main - 1e-6 ? 5 : share < 0.5 ? WARMUP_REPS.beginner : share < 0.7 ? WARMUP_REPS.usual : 5;
    delete set.usual;
  });
}
const FIXED_BAR = { kg: 10, lb: 20 }; // The short bars with the weight fixed on start at about this.
// About that share of a weight, in kg: down to one that gyms have, and never above the weight itself.
function lighter(main, share, exercise) {
  const { equipment } = exercise;
  const whole = inUnit(main).value, part = whole * share, step = stepOf(exercise);
  const down = (by) => Math.max(by, Math.floor(part / by + 1e-6) * by);
  let value = down(step);
  if (equipment === 'Dumbbell' && part < 10) value = unit === 'kg' ? Math.max(1, Math.floor(part + 0.25)) : part < 5 ? 2.5 : 5;
  if (equipment === 'Barbell') {
    // The long bar where it isn't much more than the share, and otherwise a short one with a fixed weight.
    const bar = LONG_BAR[unit];
    if (part < bar) value = bar <= whole * (share + 0.1) ? bar : down(unit === 'kg' ? 5 : 10);
    value = Math.max(value, FIXED_BAR[unit]);
  }
  return value < whole ? toKg(round(value, 3)) : main;
}

// Whether to ask how the warm-ups felt although there is a main weight: it was never settled, or it is from long ago.
const LONG_AGO = 21; // Days
export function asksWarmup(plan, last, date) {
  if (!mainWeight(plan) || !last) return false;
  return Boolean(plan.advice?.again) || (Date.parse(date) - Date.parse(last.date)) / 864e5 >= LONG_AGO;
}
// After such an answer: only one that was too hard changes anything, and then the main sets start from there.
export const recheckWarmup = (item, exercise, plan) => turned(exercise, [item, plan], () => recheck(item, exercise, plan));
function recheck(item, exercise, plan) {
  const warmups = item.sets.filter((s) => s.type === 'warmup' && s.done);
  if (warmups.at(-1)?.feel === 'hard') followWarmup(item, exercise);
  else if (!warmups.some((s) => s.feel === 'hard')) {
    fillWarmups(item.sets, exercise, mainWeight(plan));
    item.sets.filter((s) => s.type === 'normal').forEach((set, i) => { if (!set.done && !set.typed?.weight) set.weight = plan.goals[i].weight; });
  }
}

// Puts that in the boxes that are still to do.
export const followWarmup = (item, exercise) => turned(exercise, item, () => follow(item, exercise));
function follow(item, exercise) {
  const done = item.sets.filter((s) => s.type === 'warmup' && s.done), last = done.at(-1);
  const next = afterWarmup(done, exercise);
  if (next && !last.none) {
    const more = item.sets.some((s) => s.type === 'warmup' && !s.done);
    next.weight = more && last.chose || instead(exercise, next.weight, last.weight);
    next.main = last.chose ? (more ? Math.min(next.main, last.chose) : last.chose) : instead(exercise, next.main, last.weight);
  }
  for (const set of next ? item.sets : []) {
    if (set.done) continue;
    if (set.type === 'warmup') Object.assign(set, { weight: next.weight, reps: next.reps, usual: true });
    if (set.type === 'normal') set.weight = next.main;
  }
  if (!next || item.build || !suggestsFor(exercise, item.label)) return;
  const rule = ruleOf(exercise, item.label), normal = item.sets.filter((s) => s.type === 'normal');
  normal.forEach((set, i) => {
    if (!set.done && !set.typed?.reps) set.reps = Math.max(i === normal.length - 1 ? rule.aim : rule.early, warmReps(item.sets, set.weight));
  });
}

// Once a weight is found, the exercises still to come start nearer to theirs. Only boxes the app filled itself change.
export function spreadWeights(session, exercises) {
  for (const item of session.items) {
    if (item.sets.some((s) => s.done || s.typed?.weight) || !item.sets.some((s) => s.first)) continue;
    for (const set of item.sets) if (set.first) { set.weight = null; delete set.first; }
    const exercise = exercises.find((e) => e.id === item.exerciseId);
    turned(exercise, item, () => fillFirst(item.sets, exercise));
  }
}
function fillFirst(sets, exercise) {
  const light = instead(exercise, warmupWeight(exercise));
  const fill = (set, weight) => { if (!set.done && set.weight === null && weight) { set.weight = weight; set.first = true; } };
  for (const set of sets) if (set.type === 'warmup') fill(set, light);
  const from = sets.findLast((s) => s.type === 'warmup')?.weight || light;
  for (const set of sets) if (set.type === 'normal') fill(set, from && instead(exercise, firstWeight(from, exercise), from));
}

// Maintenance and Light: the same reps in every set, at a share of the estimated one-rep max. `spare` is how many reps must
// be left at the end of a set. Light keeps more, as the estimate is rough for many reps and the set has to stay easy.
export const SHARES = { Maintenance: { reps: 10, percent: 70 }, Light: { reps: 15, percent: 55 } };
const SHARE_LIMITS = { Maintenance: { spare: 2, least: 40 }, Light: { spare: 5, least: 30 } };
const MOST_PERCENT = 85, PERCENT_STEP = 5;
export const hasShare = (label) => Object.hasOwn(SHARES, label);
export const repsLeft = ({ reps, percent }) => mostReps(100, percent) - reps;
export const isShare = (label, value) => Boolean(value) && Number.isInteger(value.reps) && value.reps >= 1 && value.reps <= 30
  && Number.isInteger(value.percent) && value.percent >= SHARE_LIMITS[label].least && value.percent <= MOST_PERCENT && repsLeft(value) >= SHARE_LIMITS[label].spare;
export const shareKey = (label) => label.toLowerCase(); // Where Settings keeps it.
let shares = SHARES;
export const shareNow = (label) => shares[label];
export function useShare(label, value) { shares = { ...shares, [label]: isShare(label, value) ? value : SHARES[label] }; }

// One number moved, or null where that isn't possible. The other one gives way where a set would come too near failure.
export function moveShare(label, value, key, by) {
  const { spare, least } = SHARE_LIMITS[label];
  const next = { ...value, [key]: value[key] + by * (key === 'percent' ? PERCENT_STEP : 1) };
  if (key === 'percent') next.reps = Math.min(next.reps, Math.floor(mostReps(100, next.percent) - spare));
  else while (repsLeft(next) < spare && next.percent > least) next.percent -= PERCENT_STEP;
  return isShare(label, next) ? next : null;
}

// The one-rep max, in today's unit, going by the newest session with weights under Build muscle or Strength. The others stop
// short of failure and would bring it down. Null without one. Bodyweight exercises save only the weight added, so a share of it means nothing.
function maxNow(sessions, exercise) {
  if (exercise.equipment === 'Bodyweight') return null;
  for (const session of newestFirst(sessions)) {
    if (!session.finishedAt) continue;
    const sets = session.items.filter((i) => i.exerciseId === exercise.id && hasRule(i.label)).flatMap((i) => i.sets).filter((s) => isLogged(s) && s.type === 'normal');
    const max = bestOf(sets, exercise).loaded;
    if (max) return inUnit(max).value;
  }
  return null;
}

function shareTarget(sessions, exercise, label) {
  const max = maxNow(sessions, exercise);
  if (!max) return null;
  const { reps, percent } = shares[label];
  const steps = stepsOf(exercise);
  const aim = (max * percent) / 100;
  let weight = onRack(steps, aim, Math.round);
  if (weight > aim && mostReps(max, weight) <= reps + SHARE_LIMITS[label].spare) weight = onRack(steps, aim);
  return { weight: toKg(round(weight, 3)), reps };
}

// The first time an exercise is done as Build muscle or Strength, with a max known from the other one: a weight that could
// be lifted a couple more times than the target, rounded down, as it has to last for every set.
export const START_SPARE = 2;
function startAdvice(sessions, exercise, rule) {
  const max = maxNow(sessions, exercise);
  if (!max) return null;
  const weight = onRack(stepsOf(exercise), max * shareFor(rule.aim + START_SPARE));
  const other = newestFirst(sessions).flatMap((s) => s.items).find((i) => i.exerciseId === exercise.id && i.other);
  return { change: 'start', aim: rule.aim, weight: toKg(round(weight, 3)), ...(other && { from: choiceOf(other) }) };
}

// What to aim for today, or null where the label repeats last time or there is nothing to go on. `goals` has a target for
// each normal set. `advice` is what suggest() or startAdvice() found, and is null for Maintenance and Light.
export const planFor = (sessions, exercise, label, sets) => turned(exercise, [sessions, sets], () => planToday(sessions, exercise, label, sets));
function planToday(sessions, exercise, label, sets) {
  if (!exercise) return null;
  const last = lastTime(sessions, exercise.id, label);
  return buildUp(withoutMissing(planWith(sessions, exercise, label, sets), last, exercise), last, exercise, label);
}

// Too few reps last time, and nothing lighter to go down to: fewer sets instead (Ham's rule). It starts with two, and each time the
// last one reaches its reps another follows (growSets), up to as many as before. That goes for exercises without a weight too.
const START_SETS = 2;
function buildUp(plan, last, exercise, label) {
  const goal = plan?.goals.at(-1);
  if (!goal || !last || !suggestsFor(exercise, label)) return plan;
  const rule = ruleOf(exercise, label), before = last.sets.filter((s) => s.type === 'normal');
  if (!before.length) return plan;
  const { weight, reps } = before.at(-1), full = last.build || before.length;
  const short = reps < rule.downBelow || (before.length < full && ['same', 'sameNoWeight'].includes(plan.advice?.change));
  if (full <= START_SETS || !short || !isSame(goal.weight || 0, weight || 0)) return plan;
  return { advice: { change: 'build', reps, aim: rule.early, full, weight }, goals: plan.goals.map((_, i) => ({ weight, reps: i >= full - 1 ? rule.aim : rule.early })) };
}
// Adds the set they earned, or takes it back after a correction. Returns whether anything changed.
export function growSets(item, exercise) {
  if (!item.build) return false;
  const rule = ruleOf(exercise, item.label), normals = item.sets.filter((s) => s.type === 'normal'), last = normals.at(-1);
  const enough = (set) => Boolean(set?.done) && set.reps >= rule.early;
  if (last?.earned && !last.done) {
    if (enough(normals.at(-2))) return false;
    item.sets.splice(item.sets.indexOf(last), 1);
    return true;
  }
  if (normals.length < START_SETS || normals.length >= item.build || normals.some((s) => !s.done) || !enough(last)) return false;
  item.sets.splice(item.sets.indexOf(last) + 1, 0, { ...newSet('normal', last.weight, normals.length + 1 === item.build ? rule.aim : rule.early), earned: true });
  return true;
}
function planWith(sessions, exercise, label, sets) {
  const normal = sets.filter((s) => s.type === 'normal');
  if (suggestsFor(exercise, label)) {
    const last = lastTime(sessions, exercise.id, label);
    const rule = ruleOf(exercise, label);
    const help = beginner && label === BEGINNER_LABEL;
    const reps = (i) => (i === normal.length - 1 ? rule.aim : rule.early);
    if (help && last?.find === 'part') {
      const next = nextStep(last.sets.filter((s) => s.type === 'normal'), exercise, rule.early);
      return { advice: { change: 'find', aim: rule.aim, weight: next.weight, again: true }, goals: normal.map((_, i) => ({ weight: next.weight, reps: next.reps || reps(i) })) };
    }
    const quick = Boolean(help) && !settled(sessions, exercise);
    const advice = suggest(last, sets, stepsOf(exercise), rule, quick);
    if (advice) {
      const plan = { advice, goals: targets(last, sets, stepsOf(exercise), rule, quick) };
      const bare = exercise.equipment === 'Bodyweight' && plan.goals.every((g) => !g.weight);
      return bare && advice.change === 'beat' && !isHeavyRule(rule) ? moreReps(last, plan, rule) : plan;
    }
    const start = hasRule(label) ? startAdvice(sessions, exercise, rule) : null;
    if (!start && help) return { advice: { change: 'find', aim: rule.aim, weight: null }, goals: normal.map((_, i) => ({ weight: null, reps: reps(i) })) };
    return start && { advice: start, goals: normal.map((_, i) => ({ weight: start.weight, reps: i === normal.length - 1 ? rule.aim : rule.early })) };
  }
  const target = hasShare(label) ? shareTarget(sessions, exercise, label) : null;
  return target && { advice: null, goals: normal.map(() => ({ ...target })) };
}

// Where the next weight up is too far, the first main sets stay on a warm-up's weight that felt right. Then they aim for as many reps as
// that warm-up had, or they'd be less work than it was. Returns those reps, or 0.
export function warmReps(sets, weight) {
  const warm = sets.findLast((s) => s.type === 'warmup' && s.done);
  return weight && warm?.weight && warm.feel === 'right' && isSame(warm.weight, weight) ? Math.min(warm.reps || 0, WARMUP_REPS.beginner) : 0;
}

// While finding a weight there may be none to aim for yet, and one from the routine stays.
export const takeGoal = (set, { weight, reps }) => { Object.assign(set, { weight: weight ?? set.weight, reps }); delete set.usual; };

// The reps that a label stands for, where nothing else has filled the box, so that only the weight needs typing. Own labels
// without suggestions have none. `set.usual` marks them, as with no weight typed the set isn't really filled in yet.
export function fillUsual(sets, exercise, label) {
  if (!exercise) return sets;
  const rule = suggestsFor(exercise, label) ? ruleOf(exercise, label) : null;
  const normal = sets.filter((s) => s.type === 'normal');
  for (const set of sets) {
    if (set.done || (set.reps !== null && !set.usual)) continue;
    const reps = set.type === 'warmup' ? bareWarmup(exercise)?.reps || WARMUP_REPS[beginner ? 'beginner' : 'usual'] : set.type !== 'normal' ? null
      : rule ? (set === normal.at(-1) ? rule.aim : rule.early) : hasShare(label) ? shares[label].reps : null;
    if (!reps) continue;
    set.reps = reps;
    if (exercise.equipment !== 'Bodyweight') set.usual = true;
  }
  return sets;
}

// Where there are targets, the unticked normal sets start with them. A new lifter's warm-ups get a weight too, and the
// first main sets follow on from it. Once a main weight is known, the warm-ups are worked out from it instead.
export const fillTargets = (sets, sessions, exercise, label) => turned(exercise, [sets, sessions], () => fillToday(sets, sessions, exercise, label));
function fillToday(sets, sessions, exercise, label) {
  const plan = planFor(sessions, exercise, label, sets);
  if (plan) sets.filter((s) => s.type === 'normal').forEach((set, i) => { if (!set.done) takeGoal(set, plan.goals[i]); });
  if (beginner && plan?.advice?.change === 'find' && !mainWeight(plan)) fillFirst(sets, exercise);
  // The first time, a weight from the routine stays.
  else if (exercise && (lastTime(sessions, exercise.id, label) || !sets.some((s) => s.type === 'warmup' && s.weight))) fillWarmups(sets, exercise, sets.find((s) => s.type === 'normal')?.weight);
  return fillUsual(sets, exercise, label);
}

// Makes a change to the rules during a workout. Boxes still on their old target move to the new one, as ticking a set
// records what its boxes say. Anything typed or ticked stays.
export function changeRules(session, sessions, exercises, change) {
  const goals = () => (session?.items || []).map((item) => {
    const exercise = exercises.find((e) => e.id === item.exerciseId);
    return planFor(historyOf(sessions, item), exercise, item.label, item.sets)?.goals;
  });
  const before = goals();
  change();
  for (const item of session?.items || []) fillUsual(item.sets, exercises.find((e) => e.id === item.exerciseId), item.label);
  goals().forEach((after, n) => after && before[n] && session.items[n].sets.filter((s) => s.type === 'normal').forEach((set, i) => {
    if (!set.done && set.reps === before[n][i].reps) set.reps = after[i].reps;
    if (!set.done && set.weight === before[n][i].weight) set.weight = after[i].weight;
  }));
}

// ---------- Recovery ----------

// Days until a muscle is fresh: after working as a main muscle, after helping, and as a main muscle in the first session
// after a few weeks off. recovery.js does the working out.
export const RECOVERY = { main: 3, helping: 2, comeback: 7 };
const MOST_DAYS = 14;
export const isRecovery = (days) => Boolean(days) && Object.keys(RECOVERY).every((key) => Number.isInteger(days[key]) && days[key] >= 1 && days[key] <= MOST_DAYS)
  && days.helping <= days.main && days.main <= days.comeback;
// The days with one of them moved, or null where that isn't possible.
export function moveRecovery(days, key, by) {
  const next = { ...days, [key]: days[key] + by };
  return isRecovery(next) ? next : null;
}

// ---------- Rest timer ----------

export const REST = { seconds: 60, auto: true, sound: true, onSilent: false };
export const REST_CHOICES = { quick: 60, strong: HEAVY_REST }; // Any other length can be typed.
export const showClock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

// "90", "1:30" and "1.30" all work. Returns seconds, or null.
export function parseClock(text) {
  const match = /^(?:(\d{1,2})[:.,])?(\d{1,3})$/.exec(String(text).trim());
  if (!match || (match[1] && (match[2].length !== 2 || Number(match[2]) > 59))) return null;
  const seconds = Number(match[1] || 0) * 60 + Number(match[2]);
  return seconds >= 5 && seconds <= 3600 ? seconds : null;
}

// ---------- Filling in and changing a workout ----------

// Fills every set that is not ticked. With no history, uses the first-time
// numbers from the template if there are any, otherwise leaves blanks.
export function fillSets(sets, last, firstTime = []) {
  sets.forEach((set, index) => {
    if (set.done) return;
    let source = null;
    if (last) {
      const sameType = last.sets.filter((s) => s.type === set.type);
      source = matchingSet(last, sets, index) || sameType[sameType.length - 1] || null;
    } else {
      source = firstTime[index] || null;
    }
    set.weight = source?.weight ?? null;
    set.reps = source?.reps ?? null;
  });
  return sets;
}

// An exercise starts with these, or with as many as were done last time if that was more.
// A new lifter's extra warm-ups were only for finding a weight.
export const DEFAULT_SETS = { warmup: 1, normal: 4 };
const BEGINNER_WARMUPS = 2;
export function defaultShape(last = null) {
  const done = (type) => (last ? last.sets.filter((s) => s.type === type).length : 0);
  return ['warmup', 'normal', 'drop'].flatMap((type) => Array.from({ length: beginner && moves && type === 'warmup' ? BEGINNER_WARMUPS : Math.max(DEFAULT_SETS[type] || 0, done(type)) }, () => ({ type })));
}

// Routines made before a warm-up was the default get one for each exercise without. Returns the changed routines.
export function giveWarmups(templates) {
  const without = (item) => !item.sets.some((s) => s.type === 'warmup');
  const changed = templates.filter((template) => template.items.some(without));
  for (const { items } of changed) for (const item of items.filter(without)) addWarmup(item.sets, { type: 'warmup', weight: null, reps: null });
  return changed;
}

// Warm-ups go after the warm-ups already there, ahead of the main sets.
export function addWarmup(sets, set) {
  const at = sets.findLastIndex((s) => s.type === 'warmup') + 1;
  sets.splice(at, 0, set);
  return at;
}

// The first number typed into an exercise is copied to the sets of the same type below it that aren't ticked.
// It happens once for each type and box, noted in item.filled. Returns a function to call on every keystroke
// in that one box, giving the sets it changed. A cleared box puts their own numbers back.
export function filler(item, set, key) {
  let below = null;
  return () => {
    if (!below) {
      const mark = `${set.type}.${key}`;
      if (set[key] === null || item.filled?.includes(mark)) return [];
      if (set.worked && key === 'weight') return []; // Each warm-up has its own weight.
      const found = item.sets.slice(item.sets.indexOf(set) + 1).filter((s) => s.type === set.type && !s.done);
      if (!found.length) return [];
      below = found.map((s) => [s, s[key]]);
      item.filled = [...(item.filled || []), mark];
    }
    return below.map(([s, own]) => { s[key] = set[key] ?? own; return s; });
  };
}

export function newSessionItem(sessions, exerciseId, label, planned = null, exercise = null, choice = exercise?.choice) {
  const history = historyOf(sessions, { exerciseId, choice });
  const last = lastTime(history, exerciseId, label);
  const shape = planned || defaultShape(last);
  const sets = shape.map((s) => newSet(s.type));
  fillTargets(fillSets(sets, last, planned || []), history, exercise, label);
  const item = { id: newId(), exerciseId, label, ...(choice && { choice }), note: '', sets };
  const { advice } = planFor(history, exercise, label, sets) || {}, normals = sets.filter((s) => s.type === 'normal');
  if (advice?.change === 'build' && normals.length >= START_SETS) {
    item.build = Math.max(advice.full, normals.length);
    item.sets = sets.filter((s) => s.type !== 'normal' || normals.indexOf(s) < START_SETS);
  }
  return item;
}

export function startSession(template, sessions, exercises = []) {
  return {
    id: newId(),
    date: localDate(),
    startedAt: new Date().toISOString(),
    finishedAt: null,
    templateId: template.id,
    templateName: template.name,
    notes: '',
    items: template.items.map((item) => { const exercise = exercises.find((e) => e.id === item.exerciseId); return { ...newSessionItem(sessions, item.exerciseId, item.label, item.sets, exercise, nextChoice(item, exercise)), ...(item.swapped && { swapped: item.swapped.from }) }; }),
  };
}

// ---------- Bodyweight steps ----------

// With no weight to add, reps go up first and then the exercise gets harder. Each line is one step between two ready-made exercises. `at` is
// how many reps in the last set of the easier one bring the offer of the harder one, so that is the number to change. A big step in how
// much of the body is lifted needs more of them (knees 49%, floor 64%, feet up 70 to 74%). Without `at` the step is only offered downwards.
export const VERSIONS = [
  { easier: 'knee-push-up', harder: 'push-up', at: 20 },
  { easier: 'incline-push-up', harder: 'push-up', at: 20 },
  { easier: 'push-up', harder: 'decline-push-up', at: 15 },
  { easier: 'push-up', harder: 'close-grip-push-up' },
  { easier: 'machine-assisted-pull-up', harder: 'chin-up' },
  { easier: 'chin-up', harder: 'pull-up', at: 15 },
];
// How to warm up without any weight to take off: { reps, to }, where `to` is an easier version to do instead. Where that needs a machine, the
// reps are for the exercise itself, few enough for someone with only a bar, and `machine` is how many to do on the machine if there is one.
const BARE_WARMUP = { easier: 10, itself: 5, hanging: 3 };
export function bareWarmup({ equipment, drawing }) {
  if (equipment !== 'Bodyweight') return null;
  let to = easierVersion(drawing);
  while (to && !to.startsWith('machine') && VERSIONS.some((v) => v.harder === to && v.easier.startsWith('machine'))) to = easierVersion(to);
  if (to?.startsWith('machine')) return { reps: BARE_WARMUP.hanging, to, machine: BARE_WARMUP.easier };
  return to ? { reps: BARE_WARMUP.easier, to } : { reps: BARE_WARMUP.itself };
}
// After "Stay on this one" it is offered again only this many reps further on.
const ASK_AGAIN = { up: 5, down: 3 };
const bareSets = (sets) => sets.filter((s) => s.type === 'normal' && isLogged(s));
export const easierVersion = (drawing) => VERSIONS.find((v) => v.harder === drawing)?.easier || null;

// Today's targets where last time reached the usual ones: a rep more in each set. The earlier sets stay a little under the last one.
function moreReps(last, plan, rule) {
  const before = bareSets(last.sets), aim = Math.min(MOST_REPS, plan.advice.reps + 1), most = aim - (rule.aim - rule.early);
  return { advice: { ...plan.advice, change: 'more', aim }, goals: plan.goals.map((goal, i, all) => ({ ...goal,
    reps: i === all.length - 1 ? aim : Math.min(most, Math.max(rule.early, before[Math.min(i, before.length - 1)].reps + 1)) })) };
}

// Another version to offer today, going by the last set last time: { way: 'up' or 'down', to, reps }, or null. `to` is a ready-made exercise.
export function otherVersion(sessions, exercise, label) {
  if (exercise?.equipment !== 'Bodyweight' || !suggestsFor(exercise, label)) return null;
  const last = lastTime(sessions, exercise.id, label), before = last ? bareSets(last.sets) : [];
  if (!before.length || last.find === 'part' || before.some((s) => s.weight)) return null;
  const { reps } = before.at(-1), rule = ruleOf(exercise, label), { up, down } = exercise.stayed || {};
  const next = VERSIONS.find((v) => v.easier === exercise.drawing && v.at), easier = easierVersion(exercise.drawing);
  if (next && reps >= Math.max(next.at, rule.aim, up ? up + ASK_AGAIN.up : 0)) return { way: 'up', to: next.harder, reps };
  if (easier && reps < rule.downBelow && (down === undefined || reps <= down - ASK_AGAIN.down)) return { way: 'down', to: easier, reps };
  return null;
}
export const stayOn = (exercise, { way, reps }) => { exercise.stayed = { ...exercise.stayed, [way]: reps }; };
// After taking it, the way back isn't offered straight away: the first reps of a harder one are few, and those of an easier one many.
export function tookVersion(sessions, exercise, label, way) {
  if (way === 'up') { stayOn(exercise, { way: 'down', reps: ruleOf(exercise, label).downBelow }); return; }
  const last = lastTime(sessions, exercise.id, label), reps = last && bareSets(last.sets).at(-1)?.reps;
  if (reps) stayOn(exercise, { way: 'up', reps });
}

// Exercises that can stand in for each other, for "Similar exercises" when swapping. Those on one line are direct equivalents: the same
// movement with other equipment, and only those are offered (Ham's rule). The other lines of a group are variations of it: other grips,
// angles and so on. Where a line has nothing else, the group's first line is offered. Every ready-made exercise is in here once (library.mjs checks).
export const SIMILAR = [
  ['barbell-bench-press dumbbell-bench-press machine-chest-press smith-bench-press', 'close-grip-barbell-bench-press neutral-grip-dumbbell-press', 'barbell-floor-press',
    'incline-barbell-bench-press incline-dumbbell-press machine-incline-chest-press smith-incline-bench-press', 'decline-barbell-bench-press decline-dumbbell-press'],
  ['dumbbell-flyes cable-fly machine-pec-deck', 'incline-dumbbell-flyes cable-low-to-high-fly'],
  ['barbell-pullover dumbbell-pullover cable-straight-arm-pulldown'],
  ['barbell-overhead-press dumbbell-shoulder-press machine-shoulder-press smith-shoulder-press', 'arnold-press'],
  ['dumbbell-lateral-raise cable-lateral-raise', 'barbell-upright-row dumbbell-upright-row'],
  ['barbell-front-raise dumbbell-front-raise cable-front-raise'],
  ['dumbbell-rear-delt-raise cable-rear-delt-fly machine-reverse-pec-deck', 'cable-face-pull', 'barbell-rear-delt-row'],
  ['bent-over-barbell-row bent-over-dumbbell-row cable-seated-row machine-t-bar-row', 'one-arm-dumbbell-row', 'chest-supported-barbell-row chest-supported-dumbbell-row machine-seated-row'],
  ['cable-lat-pulldown', 'cable-close-grip-pulldown', 'machine-high-row', 'machine-assisted-pull-up', 'pull-up chin-up'],
  ['push-up', 'knee-push-up incline-push-up', 'decline-push-up', 'close-grip-push-up'],
  ['barbell-shrug dumbbell-shrug'],
  ['barbell-biceps-curl dumbbell-biceps-curl cable-biceps-curl', 'incline-dumbbell-curl', 'barbell-preacher-curl one-arm-dumbbell-preacher-curl machine-preacher-curl', 'dumbbell-concentration-curl'],
  ['dumbbell-hammer-curl cable-rope-hammer-curl', 'barbell-reverse-curl dumbbell-reverse-curl'],
  ['barbell-wrist-curl dumbbell-wrist-curl', 'barbell-reverse-wrist-curl dumbbell-reverse-wrist-curl'],
  ['cable-triceps-pushdown machine-triceps-extension', 'overhead-barbell-triceps-extension overhead-dumbbell-triceps-extension cable-overhead-triceps-extension',
    'lying-barbell-triceps-extension lying-dumbbell-triceps-extension', 'dumbbell-triceps-kickback', 'machine-dip'],
  ['barbell-squat dumbbell-squat machine-leg-press smith-squat', 'goblet-squat', 'machine-hack-squat', 'barbell-front-squat', 'machine-hip-adduction'],
  ['machine-leg-extension'],
  ['barbell-bulgarian-split-squat dumbbell-bulgarian-split-squat', 'barbell-reverse-lunge dumbbell-reverse-lunge', 'barbell-step-up'],
  ['barbell-romanian-deadlift dumbbell-romanian-deadlift', 'barbell-deadlift', 'barbell-sumo-deadlift', 'barbell-good-morning', 'cable-pull-through'],
  ['barbell-hip-thrust dumbbell-hip-thrust', 'cable-glute-kickback', 'machine-hip-abduction'],
  ['machine-seated-leg-curl machine-lying-leg-curl machine-standing-leg-curl'],
  ['barbell-calf-raise dumbbell-calf-raise machine-standing-calf-raise', 'barbell-seated-calf-raise machine-seated-calf-raise'],
  ['dumbbell-crunch machine-ab-crunch cable-crunch', 'barbell-ab-rollout', 'dumbbell-russian-twist', 'cable-pallof-press', 'cable-wood-chop', 'dumbbell-side-bend'],
].map((group) => group.map((line) => line.split(' ')));
// How close another exercise is, 0 for a direct equivalent, or null where it isn't similar. Only the closest there are get offered. One that people made themselves, or that is in a
// group of its own, goes by the main muscle.
export function likeness(one, other) {
  if (one.id ? one.id === other.id : one.drawing === other.drawing) return null;
  const group = SIMILAR.find((lines) => lines.some((line) => line.includes(one.drawing)));
  const line = group?.findIndex((keys) => keys.includes(other.drawing)) ?? -1;
  if (line >= 0) return group[line].includes(one.drawing) ? 0 : line && !group[0].includes(one.drawing) ? null : 1;
  const alone = !group || group.flat().length === 1 || !SIMILAR.flat(2).includes(other.drawing);
  return alone && one.muscles[0] && one.muscles[0] === other.muscles[0] ? 2 : null;
}

// What to do where a weight is too heavy and there is probably nothing lighter, by the kind of exercise: { way, swap }. `way` picks the
// words (lighterWays in text.js) and `swap` is a ready-made exercise that does the same and goes lighter.
const LIGHTER_SWAPS = { 'machine-assisted-pull-up': 'cable-lat-pulldown', 'cable-triceps-pushdown': 'dumbbell-triceps-kickback', 'machine-triceps-extension': 'dumbbell-triceps-kickback', 'machine-dip': 'dumbbell-triceps-kickback', 'cable-face-pull': 'dumbbell-rear-delt-raise' };
const SQUATS = ['machine-leg-press', 'machine-hack-squat', 'machine-leg-extension', 'dumbbell-squat', 'goblet-squat'];
export function lighterWay({ drawing, equipment }, weight) {
  if (SQUATS.includes(drawing)) return { way: 'squat' };
  if (equipment === 'Bodyweight') {
    const swap = easierVersion(drawing);
    return { way: !swap || swap.startsWith('machine') ? 'assisted' : null, ...(swap && { swap }) };
  }
  if (equipment === 'Dumbbell') return { way: 'bare' };
  const swap = LIGHTER_SWAPS[drawing] || SIMILAR.flat().find((line) => line.includes(drawing))?.find((key) => key.includes('dumbbell'));
  const bar = equipment === 'Barbell' && inUnit(weight || 0).value > FIXED_BAR[unit];
  return { way: bar ? 'bar' : swap ? null : 'staff', ...(bar && { weight: toKg(FIXED_BAR[unit]) }), ...(swap && { swap }) };
}

// A swap during a workout stays in the routine it came from (Ham's choice). The routine remembers what was there until the next workout
// with it is finished, as { from, session }, so that a note can say so. Returns the routine if it changed.
export function keepSwap(templates, session, old, exercise) {
  const routine = templates.find((r) => r.id === session.templateId);
  const item = routine?.items.find((i) => i.exerciseId === old.exerciseId && i.label === (old.was ?? old.label)) || routine?.items.find((i) => i.exerciseId === old.exerciseId);
  if (!item || old.exerciseId === exercise.id) return null;
  const from = item.swapped?.session === session.id ? item.swapped.from : old.exerciseId;
  Object.assign(item, { exerciseId: exercise.id, swapped: { from, session: session.id } });
  if (from === exercise.id) delete item.swapped; // Back to what it was.
  delete item.choice;
  delete item.filled;
  for (const set of item.sets) { set.weight = null; set.reps = null; }
  return routine;
}
// Once a workout that showed the note is finished, it has been said.
export function forgetSwaps(templates, session) {
  const routine = templates.find((r) => r.id === session.templateId);
  const said = (routine?.items || []).filter((i) => i.swapped && i.swapped.session !== session.id);
  for (const item of said) delete item.swapped;
  return said.length ? routine : null;
}

// Swapping keeps anything already logged or noted under the old exercise.
export function swapExercise(session, itemId, exercise, sessions) {
  const index = session.items.findIndex((i) => i.id === itemId);
  const old = session.items[index];
  const waiting = old.sets.filter((s) => !s.done);
  const shape = (waiting.length ? waiting : [{ type: 'normal' }]).map(({ type }) => ({ type }));
  const fresh = newSessionItem(sessions, exercise.id, old.label, shape, exercise);
  old.sets = old.sets.filter((s) => s.done);
  if (old.sets.length || old.note.trim()) session.items.splice(index + 1, 0, fresh);
  else session.items.splice(index, 1, fresh);
  return fresh;
}

// ---------- Changing the label during a workout ----------

// Gives one exercise in a workout another label, for this workout only. Once a main set is ticked, the ticked sets stay
// where they are and the rest move to an item of their own, so that each label's history holds only its own sets.
// Changing back joins the two again. `item.was` is the label it started with and `set.kept` the numbers each label had.
// Returns false where every set is ticked, so there is nothing left to change.
export const switchLabel = (session, item, label, sessions, exercise) => switchTo(session, item, label, choiceOf(item), sessions, exercise);
// The same for the bar it is done with.
export const switchChoice = (session, item, choice, sessions, exercise) => switchTo(session, item, item.label, choice, sessions, exercise);
const keptAs = ({ label, choice }) => (choice ? `${label} ${choice}` : label);
function switchTo(session, item, label, choice, sessions, exercise) {
  if (label === item.label && choice === choiceOf(item)) return true;
  const from = keptAs(item);
  const started = item.was ?? item.label;
  const main = item.sets.some((s) => s.done && s.type !== 'warmup');
  const moving = main ? item.sets.filter((s) => !s.done) : [...item.sets];
  if (!moving.length) return false;
  const at = session.items.indexOf(item);
  let target = [session.items[at - 1], session.items[at + 1]].find((i) => i && i.exerciseId === item.exerciseId && i.label === label && choiceOf(i) === choice);
  for (const set of moving) if (!set.done) {
    // A typed weight stays under another label, but was meant for this bar: it waits here until that is back.
    const typed = choice !== choiceOf(item) && set.typed?.weight;
    set.kept = { ...set.kept, [from]: [set.weight, set.reps, ...(typed ? [true] : [])] };
    if (typed) set.typed = { ...set.typed, weight: false };
  }
  if (target) {
    item.sets = item.sets.filter((s) => !moving.includes(s));
    for (const set of moving) if (set.type === 'warmup') addWarmup(target.sets, set); else target.sets.push(set);
    if (!item.sets.length) {
      target.note = [target.note, item.note].filter((n) => n.trim()).join('\n');
      session.items.splice(session.items.indexOf(item), 1);
    }
  } else if (main) {
    item.sets = item.sets.filter((s) => !moving.includes(s));
    target = { id: newId(), exerciseId: item.exerciseId, label, ...(choice && { choice }), was: started, note: '', sets: moving };
    session.items.splice(at + 1, 0, target);
  } else {
    target = item;
    item.label = label;
    // What was said about the weights there are was about the other bar.
    if (choice !== choiceOf(item)) { delete item.stay; delete item.chose; }
    delete item.build;
    if (choice) item.choice = choice; else delete item.choice;
    item.was = started;
  }
  delete target.filled;
  takeNumbers(target, moving, sessions, exercise);
  return true;
}

// The unticked sets take the numbers of the item's label, apart from any the person typed. With no history or target to
// go on, they get back what they had under that label before, and a warm-up keeps its numbers, being the same either way.
function takeNumbers(item, moving, sessions, exercise) {
  const history = historyOf(sessions, item), last = lastTime(history, item.exerciseId, item.label);
  const copies = fillTargets(fillSets(item.sets.map((s) => ({ ...s })), last), history, exercise, item.label);
  item.sets.forEach((set, i) => {
    if (set.done || !moving.includes(set)) return;
    const spare = set.kept?.[keptAs(item)] || (set.type === 'warmup' ? [set.weight, set.reps] : [null, null]);
    const { weight, reps, usual, first, worked } = copies[i]; // The label's usual reps and first weights give way to numbers the set had before.
    if (worked) set.worked = true; else delete set.worked;
    if (spare[2]) { [set.weight] = spare; set.typed = { ...set.typed, weight: true }; }
    if (!set.typed?.weight) set.weight = (first ? spare[0] : null) ?? weight ?? spare[0];
    if (set.typed?.reps) return;
    if (!usual || spare[1] === null) { set.reps = reps ?? spare[1]; if (usual) set.usual = true; else delete set.usual; } else {
      if (set.type !== 'warmup') delete set.usual;
      [, set.reps] = spare;
    }
  });
}

// Reps that only came with the label don't count until there is a weight.
const isFilled = (set) => set.reps !== null && !(set.usual && set.weight === null);

export function countSets(session) {
  const all = session.items.flatMap((i) => i.sets);
  return {
    total: all.length,
    logged: all.filter(isLogged).length,
    unticked: all.filter((s) => !s.done && isFilled(s)).length,
    blank: all.filter((s) => !s.done && !isFilled(s)).length,
  };
}

export function finishSession(session, countEverything) {
  for (const item of session.items) {
    const left = item.sets.some((s) => s.type === 'normal' && !s.done && !(countEverything && isFilled(s)));
    if (item.find) item.find = left ? 'part' : 'done';
    delete item.looked;
    delete item.warmEnough;
    delete item.stay;
    delete item.chose;
    if (countEverything) item.sets.forEach((s) => { if (isFilled(s)) s.done = true; });
    item.sets = item.sets.filter(isLogged);
    delete item.was;
    delete item.swapped;
    for (const set of item.sets) { delete set.typed; delete set.kept; delete set.usual; delete set.first; delete set.worked; delete set.earned; }
  }
  session.items = session.items.filter((i) => i.sets.length || i.note.trim());
  delete session.rest;
  session.finishedAt = new Date().toISOString();
}

export function copyTemplate(template) {
  const copy = structuredClone(template);
  copy.id = newId();
  copy.name = t('copyName', { name: template.name });
  copy.items.forEach((item) => { item.id = newId(); });
  copy.createdAt = new Date().toISOString();
  return copy;
}

// ---------- Files ----------

// Used for both the phone's saved data and imported files. When the shape of
// the data changes, raise DATA_VERSION and add a step here.
export function upgradeData(data, fromVersion) {
  if (fromVersion < 2) renameLabels(data);
  if (fromVersion < 3) splitHeavy(data);
  return data;
}

// Version 2: the built-in labels Strength, Light and Finisher became Heavy,
// Maintenance and Light. Strength is now Heavy. Finisher stays, as one of the
// person's own labels, if it was ever used.
function renameLabels(data) {
  const builtIn = { strength: 'Heavy', heavy: 'Heavy', maintenance: 'Maintenance' };
  const items = [...data.templates, ...data.sessions].flatMap((r) => r.items);
  for (const item of items) item.label = builtIn[item.label.toLowerCase()] || item.label;
  const saved = data.meta.find((m) => m.key === 'labels');
  const own = (saved ? saved.value : []).filter((label) => !builtIn[label.toLowerCase()]);
  if (items.some((item) => item.label === 'Finisher')) own.unshift('Finisher');
  data.meta = data.meta.filter((m) => m.key !== 'labels');
  if (own.length) data.meta.push({ key: 'labels', value: own });
}

// Version 3: Heavy became Build muscle, and Strength is a label of its own. Until then one rule, set to either of them,
// was behind Heavy. Numbers someone typed stay with Build muscle, and an untouched Strength rule goes, as that label has it.
// Own labels called Strength or Build muscle become the built-in ones.
function splitHeavy(data) {
  const taken = { 'build muscle': 'Build muscle', strength: 'Strength' };
  const rename = (label) => (label === 'Heavy' ? 'Build muscle' : taken[label.toLowerCase()] || label);
  for (const item of [...data.templates, ...data.sessions].flatMap((r) => r.items)) {
    item.label = rename(item.label);
    if (item.was) item.was = rename(item.was);
    for (const set of item.sets) if (set.kept) set.kept = Object.fromEntries(Object.entries(set.kept).map(([label, numbers]) => [rename(label), numbers]));
  }
  const saved = (key) => data.meta.find((m) => m.key === key)?.value;
  const own = (saved('labels') || []).filter((label) => rename(label) === label);
  const old = isRule(saved('rule')) ? saved('rule') : RULES['Build muscle'];
  const typed = Object.values(RULES).some((rule) => sameRule(rule, old)) ? null : old;
  for (const exercise of data.exercises) {
    if (exercise.rule) exercise.rules = { 'Build muscle': exercise.rule };
    delete exercise.rule;
    if (exercise.switched) exercise.switched = exercise.switched.filter((label) => !taken[label.toLowerCase()]).map(rename);
  }
  const change = () => {
    useRules(typed && { 'Build muscle': typed });
    for (const exercise of data.exercises) {
      const rule = exercise.rules?.['Build muscle'];
      if (rule && (sameRule(rule, RULES.Strength) || sameRule(rule, ruleNow('Build muscle')))) delete exercise.rules;
    }
  };
  // In a workout in progress, boxes still on their old target move to the new one. The settings in use come back after.
  const now = { unit, appRules };
  useUnit(saved('unit'));
  useRules({ 'Build muscle': old });
  try { changeRules(data.sessions.find((s) => !s.finishedAt), data.sessions, data.exercises, change); } finally { ({ unit, appRules } = now); }
  data.meta = data.meta.filter((m) => m.key !== 'labels' && m.key !== 'rule');
  if (own.length) data.meta.push({ key: 'labels', value: own });
  if (typed) data.meta.push({ key: 'rules', value: { 'Build muscle': typed } });
}

export function makeBackup(data, appVersion) {
  const copy = {};
  for (const store of STORES) copy[store] = data[store];
  return JSON.stringify({
    app: FILE_MARK, kind: 'backup', dataVersion: DATA_VERSION, appVersion, exportedAt: new Date().toISOString(), data: copy,
  }, null, 1);
}

const isText = (v) => typeof v === 'string';
const isDate = (v) => isText(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isTime = (v) => isText(v) && !Number.isNaN(Date.parse(v));
const isAmount = (v) => v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0);

// Returns { exportedAt, data } or throws an error written for Ham to read.
export function readFile(text) {
  let file;
  try { file = JSON.parse(text); } catch { throw new Error(t('fileUnreadable')); }
  if (!file || file.app !== FILE_MARK || file.kind !== 'backup' || !file.data) {
    throw new Error(t('fileForeign'));
  }
  if (!Number.isInteger(file.dataVersion) || file.dataVersion < 1) throw new Error(t('fileNoVersion'));
  if (file.dataVersion > DATA_VERSION) throw new Error(t('fileTooNew'));
  checkData(file.data);
  const data = upgradeData(file.data, file.dataVersion);
  return { exportedAt: file.exportedAt, data };
}

const areRules = (rules) => Boolean(rules) && Object.entries(rules).every(([label, rule]) => hasRule(label) && isRule(rule));

function checkData(data) {
  const bad = (where) => { throw new Error(t('fileDamaged', { part: nameOf('fileParts', where) })); };
  for (const store of STORES) {
    if (!Array.isArray(data[store])) bad(store);
    const key = store === 'meta' ? 'key' : 'id';
    const ids = data[store].map((r) => r && r[key]);
    if (!ids.every((id) => isText(id) && id)) bad(store);
    if (new Set(ids).size !== ids.length) bad(store);
  }
  const known = new Set(data.exercises.map((e) => e.id));
  const checkItems = (items, where, logged) => {
    if (!Array.isArray(items)) bad(where);
    for (const item of items) {
      if (!item || !isText(item.id) || !isText(item.label) || !known.has(item.exerciseId) || !Array.isArray(item.sets)) bad(where);
      if (item.choice !== undefined && !isText(item.choice)) bad(where);
      if (logged && !isText(item.note)) bad(where);
      if (item.find !== undefined && !['on', 'part', 'done'].includes(item.find)) bad(where);
      if (item.build !== undefined && !(Number.isInteger(item.build) && item.build > 0)) bad(where);
      if (item.swapped !== undefined && !(logged ? isText(item.swapped) : item.swapped && isText(item.swapped.from) && isText(item.swapped.session))) bad(where);
      for (const set of item.sets) {
        if (!set || !SET_TYPES.includes(set.type) || !isAmount(set.weight) || !isAmount(set.reps)) bad(where);
        if (logged && (!isText(set.id) || typeof set.done !== 'boolean')) bad(where);
      }
    }
  };
  for (const e of data.exercises) {
    if (!isText(e.name) || !isText(e.equipment) || !isText(e.pinned) || !isText(e.description) || !Array.isArray(e.muscles) || !e.muscles.every(isText)) bad('exercises');
    for (const text of [e.drawing, e.choice]) if (text !== undefined && !isText(text)) bad('exercises');
    for (const step of [e.step, e.stepLb]) if (step !== undefined && !(isAmount(step) && step)) bad('exercises');
    if (e.missing !== undefined && !(Array.isArray(e.missing) && e.missing.every((m) => m && isAmount(m.weight) && m.weight && isAmount(m.use) && m.use))) bad('exercises');
    if (e.rule !== undefined && !isRule(e.rule)) bad('exercises'); // Before version 3.
    if (e.rules !== undefined && !areRules(e.rules)) bad('exercises');
    if (e.stayed !== undefined && !(e.stayed && Object.entries(e.stayed).every(([way, reps]) => Object.hasOwn(ASK_AGAIN, way) && Number.isInteger(reps) && reps >= 0))) bad('exercises');
    if (e.switched !== undefined && !(Array.isArray(e.switched) && e.switched.every(isText))) bad('exercises');
  }
  for (const i of data.images) {
    if (!known.has(i.exerciseId) || !isTime(i.addedAt) || !isText(i.data) || !/^data:image\/(jpeg|png|webp);base64,/.test(i.data)) bad('images');
  }
  for (const t of data.templates) {
    if (!isText(t.name)) bad('templates');
    checkItems(t.items, 'templates', false);
  }
  for (const s of data.sessions) {
    if (!isDate(s.date) || !isTime(s.startedAt) || !(s.finishedAt === null || isTime(s.finishedAt))) bad('sessions');
    if (!isText(s.templateName) || !isText(s.notes)) bad('sessions');
    checkItems(s.items, 'sessions', true);
    if (s.rest !== undefined && !(s.rest && Number.isFinite(s.rest.startedAt) && Number.isFinite(s.rest.endsAt))) bad('sessions');
  }
  if (data.sessions.filter((s) => !s.finishedAt).length > 1) bad('sessions');
  for (const w of data.bodyweight) if (!isDate(w.date) || !isAmount(w.weight)) bad('body weight');
  const labels = data.meta.find((m) => m.key === 'labels');
  if (labels && !(Array.isArray(labels.value) && labels.value.every(isText))) bad('labels');
  const rest = data.meta.find((m) => m.key === 'rest');
  const autofill = data.meta.find((m) => m.key === 'autofill');
  if (autofill && typeof autofill.value !== 'boolean') bad('autofill');
  const warmups = data.meta.find((m) => m.key === 'warmups');
  if (warmups && typeof warmups.value !== 'boolean') bad('warm-ups');
  const feel = data.meta.find((m) => m.key === 'askFeel');
  if (feel && typeof feel.value !== 'boolean') bad('beginner');
  const saved = data.meta.find((m) => m.key === 'unit');
  if (saved && !UNITS.includes(saved.value)) bad('unit');
  const rule = data.meta.find((m) => m.key === 'rule');
  if (rule && !isRule(rule.value)) bad('rule'); // Before version 3.
  const rules = data.meta.find((m) => m.key === 'rules');
  if (rules && !areRules(rules.value)) bad('rule');
  for (const label of Object.keys(SHARES)) {
    const share = data.meta.find((m) => m.key === shareKey(label));
    if (share && !isShare(label, share.value)) bad(shareKey(label));
  }
  const body = data.meta.find((m) => m.key === 'body');
  if (body && !BODIES.includes(body.value)) bad('body');
  const help = data.meta.find((m) => m.key === 'beginner');
  if (help && !isBeginner(help.value)) bad('beginner');
  const recovery = data.meta.find((m) => m.key === 'recovery');
  if (recovery && !isRecovery(recovery.value)) bad('recovery');
  if (rest && !(rest.value && Number.isInteger(rest.value.seconds) && rest.value.seconds > 0)) bad('rest timer');
}
