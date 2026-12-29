// The screens. Rules about data are in model.js and saving is in storage.js.
import * as store from './storage.js';
import {
  DEFAULT_LABELS, EQUIPMENT, MUSCLES, NO_SECTION, REST, RULE, SECTIONS, SET_TYPES, copyTemplate, countSets, fillSets, defaultShape, addWarmup, finishSession, lastNote, lastTime,
  localDate, makeBackup, matchingSet, fillTargets, targets, newId, newSessionItem, newSet, newestFirst, filler, parseClock, parseReps, parseWeight, readFile, sectionOf,
  showClock, showDate, showNumber, showSet, startSession, stepOf, suggest, suggestsFor, swapExercise, switchSuggestions, usualStep,
} from './model.js';
import { beep, keepScreenOn, readySound } from './device.js';
import { AT_BOTTOM, LIBRARY, loadFigure, musclePicture, paintFigure, positionAt, readyMade, shapeOf, showStill } from './library.js';

const APP_VERSION = '1.16.0'; // Set by tests/stamp.js.
const app = document.getElementById('app');
const sheet = document.getElementById('sheet');
const toastBox = document.getElementById('toast');
const problemBox = document.getElementById('problem');

let data = null;
let keepsData = false;
let offlineReady = false;
let waitingUpdate = null;

// ---------- Small helpers ----------

function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else if (name === 'value') element.value = value;
    else element.setAttribute(name, value === true ? '' : value);
  }
  element.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false));
  return element;
}

function drawing(path) {
  const box = document.createElement('span');
  box.style.display = 'contents';
  box.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  return box.firstChild;
}
const DRAWINGS = {
  tick: '<path d="M4 12.5l5.5 5.5L20 6.5"/>',
  home: '<path d="M2 12h20M6 6v12M18 6v12M9.5 8v8M14.5 8v8"/>',
  exercises: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  backup: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
};

const button = (text, onclick, style = '') => h('button', { type: 'button', class: `button ${style}`, onclick }, text);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const byId = (kind, id) => data[kind].find((r) => r.id === id);
const exerciseOf = (item) => byId('exercises', item.exerciseId);
const activeSession = () => data.sessions.find((s) => !s.finishedAt);
const byName = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
const imagesOf = (exerciseId) => data.images.filter((i) => i.exerciseId === exerciseId).sort((a, b) => a.addedAt.localeCompare(b.addedAt));
const quiet = (promise) => promise.catch(() => {}); // The red bar already reports failed saves.
const save = (kind, record) => quiet(store.save(kind, record));

let toastTimer;
function toast(text) {
  (sheet.open ? sheet : document.body).append(toastBox); // An open sheet covers everything outside it.
  toastBox.textContent = text;
  toastBox.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove('show'), 3500);
}

store.whenSavingFails((error) => {
  problemBox.hidden = !error;
  if (error) {
    problemBox.replaceChildren(h('p', {}, 'Your last change was not saved. Don’t close the app. If your iPhone is full, free up some space, then try again.'),
      button('Try saving again', () => quiet(store.replaceEverything(data)), 'wide'));
  }
});

function openSheet(title, ...content) {
  const heading = h('h2', { id: 'sheet-title', tabindex: '-1', autofocus: true, class: 'grow' }, title);
  sheet.replaceChildren(h('div', { class: 'sheet' },
    h('div', { class: 'head' }, heading, h('button', { type: 'button', class: 'icon', 'aria-label': 'Close', onclick: closeSheet }, '✕')),
    content));
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  heading.focus({ preventScroll: true });
}
function closeSheet() { if (sheet.open) sheet.close(); }
sheet.addEventListener('click', (event) => { if (event.target === sheet) closeSheet(); });

function askFirst(title, text, action, onYes) {
  openSheet(title, h('p', {}, text), button(action, () => { closeSheet(); onYes(); }, 'danger wide'), button('Cancel', closeSheet, 'wide'));
}

// ---------- Moving between screens ----------

const depth = () => history.state?.depth || 0;
function go(path) { history.pushState({ depth: depth() + 1 }, '', `#${path}`); render(); }
function goInstead(path) { history.replaceState(history.state, '', `#${path}`); render(); }
function back(fallback) {
  if (depth() > 0) history.back(); else goInstead(fallback);
}

const SCREENS = {
  home: homeScreen, workout: workoutScreen, routine: routineScreen, exercises: exercisesScreen,
  exercise: exerciseScreen, history: historyScreen, session: pastScreen, backup: backupScreen,
};

function render() {
  closeSheet();
  const [name, id] = location.hash.slice(1).split('/');
  const screen = (SCREENS[name] || homeScreen)(id);
  if (!screen) { goInstead('home'); return; }
  app.replaceChildren(...screen);
  followRest();
  window.scrollTo(0, 0);
}

// Redraws the same screen after something is added or removed.
function refresh() {
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
}

function tabs(current) {
  const items = [['home', 'Workout'], ['exercises', 'Exercises'], ['history', 'History'], ['backup', 'Settings']];
  return h('nav', { class: 'tabs', 'aria-label': 'Main' }, items.map(([key, text]) => h('button', {
    type: 'button', 'aria-current': key === current ? 'page' : null, onclick: () => { if (key !== current) go(key); },
  }, drawing(DRAWINGS[key]), text)));
}

const topBar = (title, extra) => h('header', { class: 'bar' }, h('h1', {}, title), extra);
const subBar = (title, fallback, extra) => h('header', { class: 'bar sub' },
  h('button', { type: 'button', class: 'icon', 'aria-label': 'Back', onclick: () => back(fallback) }, '‹'), h('h1', {}, title), extra);

// ---------- Home ----------

const onIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const fromHomeScreen = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

function homeScreen() {
  const active = activeSession();
  const routines = [...data.templates].sort(byName);
  return [
    topBar('Workout'),
    h('main', {},
      onIphone() && !fromHomeScreen() && h('section', { class: 'card' }, h('h2', {}, 'Add this to your home screen first'),
        h('p', {}, 'In Safari, tap Share, then Add to Home Screen. Open the app from its icon before adding anything. What you enter here in Safari won’t appear in the home screen app.')),
      waitingUpdate && !active && h('section', { class: 'card' }, h('h2', {}, 'Update ready'),
        h('p', {}, 'Your saved workouts stay as they are.'), button('Update now', useUpdate, 'main')),
      active && h('section', { class: 'card live' },
        h('div', {}, h('h2', {}, active.templateName), h('p', { class: 'muted' }, `In progress. ${countSets(active).logged} of ${countSets(active).total} sets done.`)),
        button('Resume workout', () => go('workout'))),
      !routines.length && h('div', { class: 'empty' }, h('h2', {}, 'Build your first routine'),
        h('p', { class: 'muted' }, 'A routine is the list of exercises you do on one day. You can create exercises as you add them.')),
      routines.map(routineCard),
      button('New routine', createRoutine, `wide ${routines.length ? '' : 'main'}`),
      h('p', { class: 'hint' }, `Version ${APP_VERSION}`)),
    tabs('home'),
  ];
}

function routineCard(routine) {
  const last = newestFirst(data.sessions).find((s) => s.finishedAt && s.templateId === routine.id);
  return h('section', { class: 'card' },
    h('div', {}, h('h2', {}, routine.name || 'Unnamed routine'),
      h('p', { class: 'muted' }, plural(routine.items.length, 'exercise'), last ? `. Last done ${showDate(last.date)}` : '')),
    h('div', { class: 'pair' }, button('Edit', () => go(`routine/${routine.id}`)), button('Start', () => startWorkout(routine), 'main')));
}

function startWorkout(routine) {
  if (activeSession()) { toast('Finish the workout in progress first.'); return; }
  if (!routine.items.length) { toast('Add an exercise to this routine first.'); return; }
  const session = startSession(routine, data.sessions, data.exercises);
  session.templateName ||= 'Unnamed routine';
  data.sessions.push(session);
  save('sessions', session);
  go('workout');
}

// ---------- Routines ----------

function createRoutine() {
  const routine = { id: newId(), name: '', items: [], createdAt: new Date().toISOString() };
  data.templates.push(routine);
  save('templates', routine);
  go(`routine/${routine.id}`);
}

function routineScreen(id) {
  const routine = byId('templates', id);
  if (!routine) return null;
  const changed = () => save('templates', routine);
  const redraw = () => { changed(); refresh(); };
  const nameless = !routine.name && !routine.items.length;
  const leave = () => {
    if (!routine.name && !routine.items.length) {
      data.templates = data.templates.filter((t) => t !== routine);
      quiet(store.remove('templates', id));
    }
    back('home');
  };
  const bar = subBar(nameless ? 'New routine' : 'Edit routine', 'home');
  bar.querySelector('button').replaceWith(h('button', { type: 'button', class: 'icon', 'aria-label': 'Back', onclick: leave }, '‹'));

  return [
    bar,
    h('main', {},
      h('label', { class: 'field' }, h('span', {}, 'Routine name'),
        h('input', { value: routine.name, placeholder: 'For example, Push day', autocomplete: 'off', oninput: (e) => { routine.name = e.target.value.trim(); changed(); } })),
      routine.items.length > 0 && h('p', { class: 'hint' }, 'The kg and reps here are optional and only fill the boxes the first time. After that, they fill from your last session.'),
      routine.items.map((item, index) => {
        const exercise = exerciseOf(item);
        const move = (by) => { routine.items.splice(index, 1); routine.items.splice(index + by, 0, item); redraw(); };
        return h('section', { class: 'card', 'aria-label': exercise.name },
          exerciseHead(exercise, item, () => openSheet(exercise.name,
            index > 0 && button('Move up', () => move(-1), 'wide'),
            index < routine.items.length - 1 && button('Move down', () => move(1), 'wide'),
            button('Change label', () => pickLabel(item.label, (label) => { item.label = label; delete item.filled; redraw(); }), 'wide'),
            suggestionSwitch(exercise, item.label, refresh),
            button('Swap exercise', () => pickExercise('Swap for', (e) => { item.exerciseId = e.id; delete item.filled; item.sets.forEach((s) => { s.weight = null; s.reps = null; }); redraw(); }), 'wide'),
            button('Edit exercise', () => { closeSheet(); go(`exercise/${exercise.id}`); }, 'wide'),
            button('Remove from routine', () => { routine.items.splice(index, 1); redraw(); }, 'danger wide'))),
          permanentNotes(exercise),
          h('div', { class: 'sets plain' }, setHeadings(), item.sets.map((set, i) => setRow({ item, index: i, changed, redraw, autofill: autofillOn() }))),
          addSetButtons(
            () => { addWarmup(item.sets, { type: 'warmup', weight: null, reps: null }); redraw(); },
            () => { item.sets.push({ type: 'normal', weight: null, reps: null }); redraw(); }));
      }),
      button('Add exercise', () => pickExercise('Add exercise', (exercise) => pickLabel(null, (label) => {
        const sets = defaultShape().map(({ type }) => ({ type, weight: null, reps: null }));
        routine.items.push({ id: newId(), exerciseId: exercise.id, label, sets });
        redraw();
      })), 'wide'),
      routine.items.length > 0 && button('Duplicate routine', () => {
        const copy = copyTemplate(routine);
        data.templates.push(copy);
        save('templates', copy);
        goInstead(`routine/${copy.id}`);
        toast('This is the copy. Rename it here.');
      }, 'wide'),
      button('Delete routine', () => askFirst('Delete this routine?', 'Your past sessions stay in History.', 'Delete routine', () => {
        data.templates = data.templates.filter((t) => t !== routine);
        quiet(store.remove('templates', id));
        back('home');
      }), 'danger wide')),
    h('div', { class: 'actions' }, button('Save routine', () => {
      if (!routine.name) { toast('Give the routine a name.'); app.querySelector('.field input').focus(); return; }
      leave();
    }, 'main')),
  ];
}

// ---------- Pieces shared by routines, workouts and history ----------

// The person's own first image, or the moving drawing's still. A play mark shows there is something moving to open.
function thumbnail(exercise) {
  const image = imagesOf(exercise.id)[0];
  const moving = readyMade(exercise.drawing);
  if (!image && !moving) return null;
  const inside = image ? h('img', { class: 'thumb', src: image.data, alt: '' }) : stillImage(exercise.drawing);
  return h('span', { class: `thumb-box ${moving ? 'moving' : ''}`, 'aria-hidden': 'true' }, inside);
}

const stillImage = (key) => showStill(h('img', { class: 'thumb', alt: '' }), key);

function svgBox(style, svg) {
  const box = h('span', { class: style });
  box.innerHTML = svg; // Only ever our own drawings from library.js.
  return box;
}

function exerciseHead(exercise, item, onMenu) {
  return h('div', { class: 'head' },
    h('button', { type: 'button', class: 'grow head', onclick: () => showExercise(exercise), 'aria-label': `About ${exercise.name}` },
      thumbnail(exercise),
      h('span', { class: 'grow' }, h('h2', {}, exercise.name),
        h('span', { class: 'meta' }, h('span', { class: `tag ${DEFAULT_LABELS.includes(item.label) ? item.label : ''}` }, item.label), h('span', {}, exercise.equipment)))),
    h('button', { type: 'button', class: 'icon', 'aria-label': `Options for ${exercise.name}`, onclick: onMenu }, '⋯'));
}

// The exercise's own notes, always in view under its name.
function permanentNotes(exercise) {
  return [
    exercise.pinned && h('p', { class: 'pinned' }, exercise.pinned),
    exercise.description && h('button', { type: 'button', class: 'words short', onclick: () => showExercise(exercise) }, exercise.description),
  ];
}

// Whether this phone still has to be told that the figure can be turned. The app works the same if this can't be kept.
const TURNED = 'workout-app-turned';
const knowsTurning = () => { try { return Boolean(localStorage.getItem(TURNED)); } catch { return false; } };
const learnedTurning = () => { try { localStorage.setItem(TURNED, '1'); } catch { /* The hint shows again next time. */ } };
const TURN_PER_POINT = 0.011; // Radians: a swipe across the picture turns the figure most of the way round.

// The moving figure. It stops by itself when the sheet closes or shows something else.
function movingFigure(entry) {
  const { alt } = entry.movement;
  const canvas = h('canvas', { role: 'img', style: `aspect-ratio: ${shapeOf(entry)}` });
  const hint = h('p', { class: 'turn-hint', 'aria-hidden': 'true', hidden: true }, '↔ Drag to turn');
  const back = h('button', { type: 'button', class: 'back-view', hidden: true, onclick: () => { spin = 0; back.hidden = true; repaint(); } }, 'Reset view');
  const stage = h('div', { class: 'figure turns', 'aria-busy': 'true' }, canvas, hint, back);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = !calm;
  let seeThrough = false;
  let clock = 0;
  let before = null;
  let position = 1;
  let spin = 0; // How far the figure is turned from its starting view.
  let drag = null;
  let waiting = false;
  let drawer = null; // Ready a moment after the sheet opens.
  const paint = () => {
    canvas.setAttribute('aria-label', alt[Math.round(position)]);
    if (drawer) paintFigure(drawer, canvas, entry, position, seeThrough, spin);
  };
  // Moving and turning at the same time still draws only one picture for each screen refresh.
  const repaint = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; if (sheet.open && stage.isConnected) paint(); });
  };
  const frame = (now) => {
    if (!playing || !drawer || !sheet.open || !stage.isConnected) return;
    requestAnimationFrame(frame);
    if (before !== null && now - before < 30) return; // About 30 pictures a second is smooth and saves battery.
    clock += before === null ? 0 : Math.min(now - before, 100);
    before = now;
    const next = positionAt(clock);
    const { bottom } = stage.getBoundingClientRect();
    if (next === position || bottom < 0) return; // Holding still, or scrolled out of view.
    position = next;
    repaint();
  };
  // Sideways drags turn the figure. Up and down still scrolls: the browser then takes over and cancels the drag.
  stage.addEventListener('pointerdown', (e) => { if (drawer && e.isPrimary && e.button === 0) drag = { x: e.clientX, y: e.clientY, spin, turning: false }; });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || !e.isPrimary) return;
    const across = e.clientX - drag.x;
    if (!drag.turning) {
      if (Math.abs(across) < 6 || Math.abs(across) < Math.abs(e.clientY - drag.y)) return;
      drag = { ...drag, x: e.clientX, turning: true };
      stage.setPointerCapture(e.pointerId);
      hint.hidden = true;
      back.hidden = false;
      learnedTurning();
      return;
    }
    spin = drag.spin + across * TURN_PER_POINT; // The side facing the person follows the finger.
    repaint();
  });
  for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, (e) => { if (e.isPrimary) drag = null; });
  const play = button('', () => (playing ? pause() : resume()), 'play');
  const ends = entry.ends.map((text, end) => button(text, () => { clock = end ? 0 : AT_BOTTOM; position = end; pause(); paint(); }));
  const glass = button('', () => { seeThrough = !seeThrough; showState(); paint(); });
  function showState() {
    play.textContent = playing ? 'Pause' : 'Play';
    ends.forEach((b, end) => b.setAttribute('aria-pressed', String(!playing && position === end)));
    glass.textContent = `See-through arm: ${seeThrough ? 'on' : 'off'}`;
  }
  function pause() { playing = false; showState(); }
  function resume() { playing = true; before = null; showState(); requestAnimationFrame(frame); }
  showState();
  const box = h('div', { class: 'moving-figure' }, stage, h('div', { class: 'three' }, play, ends), glass);
  loadFigure().then((module) => {
    drawer = module;
    paint();
    hint.hidden = knowsTurning();
    if (playing) requestAnimationFrame(frame);
  }).catch(() => {
    box.replaceChildren(h('p', { class: 'muted' }, `The moving picture can’t be shown on this device. ${alt.join('. Then: ')}.`));
  }).finally(() => stage.removeAttribute('aria-busy'));
  return box;
}

function howTo(entry) {
  return [
    h('h3', {}, 'How to do it'),
    h('ol', { class: 'steps' }, entry.steps.map((step) => h('li', {}, step))),
    h('h3', {}, 'Muscles'),
    svgBox('figure map', musclePicture(entry)),
    h('p', { class: 'key main' }, h('b', {}, 'Main: '), entry.main),
    h('p', { class: 'key helping' }, h('b', {}, 'Helping: '), entry.helping),
  ];
}

function showExercise(exercise) {
  const images = imagesOf(exercise.id);
  const moving = readyMade(exercise.drawing);
  openSheet(exercise.name,
    h('p', { class: 'muted' }, [exercise.equipment, ...exercise.muscles].join(', ')),
    exercise.pinned && h('p', { class: 'pinned' }, exercise.pinned),
    moving && movingFigure(moving),
    exercise.description && h('p', { class: 'words' }, exercise.description),
    images.map((image, i) => h('img', { class: 'full', src: image.data, alt: `${exercise.name}, image ${i + 1}` })),
    moving && howTo(moving),
    button('Edit exercise', () => { closeSheet(); go(`exercise/${keep(exercise).id}`); }, 'wide'));
}

function amountBox(set, key, name, onChange, fill) {
  let spread = fill?.();
  const isWeight = key === 'weight';
  const parse = isWeight ? parseWeight : parseReps;
  return h('div', { class: 'amount' }, h('input', {
    inputmode: isWeight ? 'decimal' : 'numeric', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': `${name}, ${isWeight ? 'kg' : 'reps'}`,
    placeholder: '–', value: showNumber(set[key]),
    onfocus: (e) => setTimeout(() => e.target.select()),
    onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
    oninput: (e) => {
      const text = e.target.value.trim();
      set[key] = parse(text);
      e.target.setAttribute('aria-invalid', String(text !== '' && set[key] === null));
      spread?.();
      onChange();
    },
    onblur: (e) => {
      spread = fill?.();
      if (e.target.value.trim() && set[key] === null) toast(isWeight ? 'Use a number, such as 62.5.' : 'Use a whole number.');
      else e.target.value = showNumber(set[key]);
    },
  }));
}

const setHeadings = () => h('div', { class: 'set headings', 'aria-hidden': 'true' }, h('span', {}, 'Set'), h('span', {}, 'kg'), h('span', {}, 'Reps'));

const suggestionSwitch = (exercise, label, redraw) => {
  const on = suggestsFor(exercise, label);
  return button(`Turn ${on ? 'off' : 'on'} suggestions for ${label}`, () => {
    switchSuggestions(exercise, label);
    save('exercises', exercise);
    redraw();
    toast(on ? `${label} now repeats last time’s numbers.` : `${label} now gets suggestions.`);
  }, 'wide');
};

function suggestionText({ change, reps, position, weight }) {
  const did = `${plural(reps, 'rep')} on your last set last time.`;
  if (change === 'up') return `${did} Set ${position + 1} can go up to ${showNumber(weight)} kg.`;
  if (change === 'down') return `${did} Drop set ${position + 1} to ${showNumber(weight)} kg and aim for ${RULE.aim}.`;
  return `${did} Same again, and try to beat it.`;
}

// Today's target for one set. A tap puts it back in the boxes after they have been typed over.
function targetButton(set, { weight, reps }, name, apply) {
  const text = weight ? `${showNumber(weight)} kg × ${reps}` : `${reps} reps`;
  return h('button', { type: 'button', class: 'target', 'aria-label': `${name}, target ${text}`, onclick: () => {
    if (set.done) return;
    if (weight !== null) set.weight = weight;
    set.reps = reps;
    apply();
  } }, `Target ${text}`);
}

const addSetButtons = (warmup, main) => h('div', { class: 'add-sets' }, button('Add warm-up', warmup, 'warm'), button('Add set', main));

// One set. During a workout `tick` is called when a set is ticked or unticked, `last` shows last session's
// numbers and `target` is what to aim for today.
function setRow({ item, index, changed, redraw, tick, last, target, autofill }) {
  const { sets } = item;
  const set = sets[index];
  const number = sets.slice(0, index + 1).filter((s) => s.type === set.type).length;
  const name = set.type === 'normal' ? `Set ${number}` : `${SET_TYPES[set.type]} ${number}`;
  const short = { normal: [number], warmup: ['W', h('small', {}, 'warm')], drop: ['D', h('small', {}, 'drop')] }[set.type];
  const match = matchingSet(last, sets, index);
  const fill = (key) => (autofill ? () => {
    const run = filler(item, set, key);
    return () => run().forEach((other) => row.parentElement.children[sets.indexOf(other) + 1].show(key));
  } : null);
  const weightBox = amountBox(set, 'weight', name, changed, fill('weight'));
  const row = h('div', { class: `set ${set.type}`, role: 'group', 'aria-label': name },
    h('button', { type: 'button', class: `kind ${set.type}`, 'aria-label': `${name}, change type or remove`, onclick: () => openSheet(name,
      Object.entries(SET_TYPES).map(([type, text]) => button(type === set.type ? `${text} ✓` : text, () => { set.type = type; redraw(); }, 'wide')),
      button('Remove set', () => { sets.splice(index, 1); redraw(); }, 'danger wide')) }, short),
    weightBox,
    amountBox(set, 'reps', name, () => {
      if (tick && set.done && set.reps === null) { set.done = false; row.querySelector('.tick').setAttribute('aria-pressed', 'false'); tick(set); }
      changed();
    }, fill('reps')),
    tick && h('button', { type: 'button', class: 'tick', 'aria-pressed': String(set.done), 'aria-label': `${name} done`, onclick: (e) => {
      if (!set.done && set.reps === null) { toast('Enter the reps first.'); row.querySelectorAll('input')[1].focus(); return; }
      set.done = !set.done;
      e.currentTarget.setAttribute('aria-pressed', String(set.done));
      document.activeElement?.blur?.();
      tick(set);
      changed();
    } }, drawing(DRAWINGS.tick)),
    tick && h('div', { class: 'previous' },
      target && targetButton(set, target, name, () => { row.show('weight'); row.show('reps'); changed(); }),
      h('span', {}, match ? `Last ${showSet(match)}` : last ? 'Not done last time' : 'No earlier numbers')));
  // Puts a number filled in from above into this row's box.
  row.show = (key) => {
    const box = row.querySelectorAll('input')[key === 'weight' ? 0 : 1];
    box.value = showNumber(set[key]);
    box.removeAttribute('aria-invalid');
  };
  return row;
}

const autofillOn = () => data.meta.find((m) => m.key === 'autofill')?.value !== false;

function autofillSwitch() {
  const on = autofillOn();
  return h('button', { type: 'button', class: 'button wide switch', role: 'switch', 'aria-checked': String(on), onclick: () => {
    const record = { key: 'autofill', value: !on };
    data.meta = [...data.meta.filter((m) => m.key !== 'autofill'), record];
    save('meta', record);
    refresh();
  } }, h('span', {}, 'Autofill sets'), h('span', {}, on ? 'On' : 'Off'));
}

function pickLabel(current, onPick) {
  const saved = data.meta.find((m) => m.key === 'labels');
  const labels = [...DEFAULT_LABELS, ...(saved ? saved.value : [])];
  const choose = (label) => { closeSheet(); onPick(label); };
  const box = h('input', { placeholder: 'Another label', autocomplete: 'off', maxlength: 30 });
  openSheet('Choose a label',
    h('p', { class: 'muted' }, 'Each label keeps its own numbers for the same exercise.'),
    labels.map((label) => button(label === current ? `${label} ✓` : label, () => choose(label), 'wide')),
    h('label', { class: 'field' }, h('span', {}, 'Add your own'), box),
    button('Add label', () => {
      const label = box.value.trim();
      if (!label) { box.focus(); return; }
      const existing = labels.find((l) => l.toLowerCase() === label.toLowerCase());
      if (!existing) {
        const record = saved || { key: 'labels', value: [] };
        record.value.push(label);
        if (!saved) data.meta.push(record);
        save('meta', record);
      }
      choose(existing || label);
    }, 'wide'));
}

function exerciseRow(exercise, onclick) {
  return h('button', { type: 'button', class: 'row', onclick }, thumbnail(exercise),
    h('span', { class: 'grow' }, h('strong', {}, exercise.name), h('span', { class: 'muted' }, [exercise.equipment, ...exercise.muscles].join(', '))));
}

// A built-in exercise looks and works like any other, but is only saved once it is used or edited.
const builtIn = (key) => ({ id: null, name: LIBRARY[key].name, equipment: LIBRARY[key].equipment, muscles: [...LIBRARY[key].muscles],
  pinned: '', description: '', drawing: key, archived: false });

function keep(exercise) {
  if (exercise.id) return exercise;
  const saved = data.exercises.find((e) => !e.archived && e.drawing === exercise.drawing);
  if (saved) return saved;
  const added = { ...exercise, id: newId(), createdAt: new Date().toISOString() };
  data.exercises.push(added);
  save('exercises', added);
  return added;
}

// Everything on the exercise list: the person's own, and the built-in ones they haven't got a copy of.
function listEntries(onPick) {
  const own = data.exercises.filter((e) => !e.archived);
  const saved = new Set(own.map((e) => e.drawing));
  return [...own, ...Object.keys(LIBRARY).filter((key) => !saved.has(key)).map(builtIn)]
    .map((e) => ({ name: e.name, equipment: e.equipment, muscles: e.muscles.length ? e.muscles : readyMade(e.drawing)?.muscles || [],
      row: () => exerciseRow(e, () => onPick(e)) }))
    .sort(byName);
}

function searchableList(onPick) {
  const entries = listEntries(onPick);
  const list = h('div', { class: 'sections' });
  const fill = (text = '') => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const found = entries.filter((e) => { const all = [e.name, e.equipment, sectionOf(e.muscles), ...e.muscles].join(' ').toLowerCase(); return words.every((w) => all.includes(w)); });
    list.replaceChildren(...[...Object.keys(SECTIONS), NO_SECTION].flatMap((name) => {
      const rows = found.filter((e) => sectionOf(e.muscles) === name).map((e) => e.row());
      return rows.length ? [h('section', { 'aria-label': name }, h('h3', {}, name), h('div', { class: 'list' }, rows))] : [];
    }));
    if (!found.length) list.append(h('p', { class: 'muted' }, text ? 'No exercise matches that.' : 'No exercises yet.'));
  };
  fill();
  const search = h('input', { class: 'search', type: 'search', placeholder: 'Search', 'aria-label': 'Search exercises', autocomplete: 'off', oninput: (e) => fill(e.target.value) });
  return [entries.length > 5 && search, list];
}

function pickExercise(title, onPick) {
  openSheet(title,
    button('Create your own', () => {
      const form = exerciseForm(null);
      openSheet('New exercise', form.fields, button('Save and use', () => { const e = form.finish(); if (e) { closeSheet(); onPick(e); } }, 'main wide'));
    }, 'wide'),
    searchableList((exercise) => { closeSheet(); onPick(keep(exercise)); }));
}

// ---------- Exercises ----------

function exercisesScreen() {
  // One with a moving picture opens that first. It has its own Edit button.
  const open = (e) => (readyMade(e.drawing) ? showExercise(e) : go(`exercise/${e.id}`));
  return [topBar('Exercises'), h('main', {}, button('Create your own', () => go('exercise/new'), 'wide main'), searchableList(open)), tabs('exercises')];
}

// Shrinks a photo so that backups stay small enough to share.
async function shrinkImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    const scale = Math.min(1, 1100 / Math.max(picture.naturalWidth, picture.naturalHeight));
    const canvas = h('canvas', { width: Math.max(1, Math.round(picture.naturalWidth * scale)), height: Math.max(1, Math.round(picture.naturalHeight * scale)) });
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL('image/jpeg', 0.8);
    if (!result.startsWith('data:image/jpeg')) throw new Error('No image was made.');
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Every change is saved as it is made, starting once the exercise has a name.
function exerciseForm(existing) {
  const exercise = existing || { id: newId(), name: '', equipment: 'Barbell', muscles: [], pinned: '', description: '', createdAt: new Date().toISOString(), archived: false };
  const draftImages = [];
  let saved = Boolean(existing);
  const changed = () => {
    if (!exercise.name) return;
    if (saved) { save('exercises', exercise); return; }
    saved = true;
    data.exercises.push(exercise);
    data.images.push(...draftImages);
    quiet(store.saveTogether({ exercises: [exercise], images: draftImages }));
  };
  const text = (label, key, props = {}, tag = 'input') => h('label', { class: 'field' }, h('span', {}, label), h(tag, {
    autocomplete: 'off', value: exercise[key], ...props,
    oninput: (e) => {
      const value = e.target.value.trim();
      if (key === 'name' && !value) return;
      exercise[key] = value;
      changed();
    },
  }));
  const nameField = text('Name', 'name', { placeholder: 'For example, Bench press' });

  const photos = h('div', { class: 'photos' });
  const picker = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, 'aria-label': 'Choose images', onchange: async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    for (const file of files) {
      try {
        const image = { id: newId(), exerciseId: exercise.id, addedAt: new Date().toISOString(), data: await shrinkImage(file) };
        if (saved) { data.images.push(image); save('images', image); } else draftImages.push(image);
      } catch { toast('That image couldn’t be opened. Try another one.'); }
      drawPhotos();
    }
  } });
  function drawPhotos() {
    const images = saved ? imagesOf(exercise.id) : draftImages;
    photos.replaceChildren(...images.map((image, i) => h('button', { type: 'button', 'aria-label': `Remove image ${i + 1}`, onclick: () => {
      if (!confirmRemoval(image)) return;
      if (saved) { data.images = data.images.filter((x) => x !== image); quiet(store.remove('images', image.id)); } else draftImages.splice(draftImages.indexOf(image), 1);
      drawPhotos();
    } }, h('img', { src: image.data, alt: '' }))), button('Add image', () => picker.click()));
  }
  // The first tap marks an image and the second removes it.
  let marked = null;
  function confirmRemoval(image) {
    if (marked === image) { marked = null; return true; }
    marked = image;
    toast('Tap the same image again to remove it.');
    setTimeout(() => { if (marked === image) marked = null; }, 3500);
    return false;
  }
  drawPhotos();

  const equipment = [...new Set([...EQUIPMENT, exercise.equipment])];
  const stepBox = h('input', { inputmode: 'decimal', autocomplete: 'off', value: showNumber(exercise.step), oninput: (e) => {
    const step = parseWeight(e.target.value);
    if (step) exercise.step = step; else delete exercise.step;
    changed();
  }, onblur: (e) => {
    if (e.target.value.trim() && !exercise.step) toast('Use a number above 0, such as 2.5.');
    e.target.value = showNumber(exercise.step);
  } });
  const showStep = () => { stepBox.placeholder = `${usualStep(exercise.equipment)}, the usual for this equipment`; };
  showStep();
  const select = h('select', { onchange: (e) => { exercise.equipment = e.target.value; showStep(); changed(); } }, equipment.map((e) => h('option', { value: e }, e)));
  select.value = exercise.equipment;
  const moving = h('select', { onchange: (e) => { if (e.target.value) exercise.drawing = e.target.value; else delete exercise.drawing; changed(); } },
    h('option', { value: '' }, 'None'), Object.entries(LIBRARY).map(([key, entry]) => h('option', { value: key }, entry.name)));
  moving.value = readyMade(exercise.drawing) ? exercise.drawing : '';
  const muscles = [...new Set([...MUSCLES, ...exercise.muscles])];
  const place = h('p', { class: 'hint' });
  const showPlace = () => {
    place.textContent = exercise.muscles.length ? `Listed under ${sectionOf(exercise.muscles)}, from the first muscle you picked.` : 'Pick the main one first. It decides the section on your list.';
  };
  showPlace();
  return {
    fields: [
      nameField,
      h('label', { class: 'field' }, h('span', {}, 'Equipment'), select),
      h('fieldset', {}, h('legend', {}, 'Muscles'), place, h('div', { class: 'chips' }, muscles.map((m) => h('button', {
        type: 'button', 'aria-pressed': String(exercise.muscles.includes(m)), onclick: (e) => {
          const on = !exercise.muscles.includes(m);
          exercise.muscles = on ? [...exercise.muscles, m] : exercise.muscles.filter((x) => x !== m);
          e.currentTarget.setAttribute('aria-pressed', String(on));
          showPlace();
          changed();
        },
      }, m)))),
      h('label', { class: 'field' }, h('span', {}, 'Suggestions go up or down by (kg)'), stepBox),
      text('Pinned note', 'pinned', { placeholder: 'Always shown, such as seat position 4', rows: 2 }, 'textarea'),
      text('Description', 'description', { placeholder: 'How to do it', rows: 3 }, 'textarea'),
      h('div', { class: 'field' }, h('span', {}, 'Images'), photos, picker),
      h('label', { class: 'field' }, h('span', {}, 'Moving picture and how-to'), moving),
    ],
    finish() {
      if (!nameField.querySelector('input').value.trim()) { toast('Give the exercise a name.'); nameField.querySelector('input').focus(); return null; }
      changed();
      return exercise;
    },
  };
}

function exerciseScreen(id) {
  const exercise = id === 'new' ? null : byId('exercises', id);
  if (id !== 'new' && !exercise) return null;
  const form = exerciseForm(exercise);
  return [
    subBar(exercise ? 'Edit exercise' : 'New exercise', 'exercises'),
    h('main', {}, form.fields, exercise && !exercise.archived && button('Delete exercise', () => {
      const used = data.templates.filter((t) => t.items.some((i) => i.exerciseId === id));
      const active = activeSession();
      if (used.length) { toast(`First remove it from: ${used.map((t) => t.name || 'Unnamed routine').join(', ')}.`); return; }
      if (active?.items.some((i) => i.exerciseId === id)) { toast('It is in the workout in progress.'); return; }
      const after = readyMade(exercise.drawing) ? 'Your changes go and the built-in exercise stays on the list.' : 'It leaves your exercise list.';
      askFirst('Delete this exercise?', `${after} Past sessions that used it stay as they are.`, 'Delete exercise', () => {
        exercise.archived = true;
        save('exercises', exercise);
        back('exercises');
      });
    }, 'danger wide')),
    h('div', { class: 'actions' }, button('Save exercise', () => { if (form.finish()) back('exercises'); }, 'main')),
  ];
}

// ---------- Workout ----------

function sessionCards(session, live) {
  const changed = () => { save('sessions', session); if (live) showCount(session); };
  const redraw = () => { changed(); refresh(); };
  return session.items.map((item) => {
    const exercise = exerciseOf(item);
    const last = live ? lastTime(data.sessions, item.exerciseId, item.label) : null;
    const advice = live && suggestsFor(exercise, item.label) ? suggest(last, item.sets, stepOf(exercise)) : null;
    const goals = advice ? targets(last, item.sets, stepOf(exercise)) : null;
    const normals = item.sets.filter((s) => s.type === 'normal');
    const note = live ? lastNote(data.sessions, item.exerciseId) : null;
    const removeItem = () => { session.items = session.items.filter((i) => i !== item); redraw(); };
    return h('section', { class: 'card', 'aria-label': exercise.name },
      exerciseHead(exercise, item, () => openSheet(exercise.name,
        button('Swap exercise', () => pickExercise('Swap for', (e) => {
          if (live) swapExercise(session, item.id, e, data.sessions);
          else item.exerciseId = e.id;
          redraw();
        }), 'wide'),
        button('Change label', () => pickLabel(item.label, (label) => {
          if (label === item.label) return;
          item.label = label;
          delete item.filled;
          if (live) {
            const before = lastTime(data.sessions, item.exerciseId, label);
            fillTargets(fillSets(item.sets, before), before, exercise, label);
          }
          redraw();
        }), 'wide'),
        live && suggestionSwitch(exercise, item.label, refresh),
        button('Edit exercise', () => { closeSheet(); go(`exercise/${exercise.id}`); }, 'wide'),
        button('Remove exercise', () => {
          if (item.sets.some((s) => s.done) || item.note.trim()) askFirst(`Remove ${exercise.name}?`, 'Its logged sets and note in this session will be deleted.', 'Remove exercise', removeItem);
          else removeItem();
        }, 'danger wide'))),
      permanentNotes(exercise),
      note && h('p', { class: 'last-note' }, h('b', {}, `Note from ${showDate(note.date)}, ${note.label}: `), note.note),
      advice && h('p', { class: 'advice' }, suggestionText(advice)),
      h('div', { class: live ? 'sets' : 'sets plain' }, setHeadings(), item.sets.map((set, index) => setRow({
        item, index, changed, redraw, autofill: live && autofillOn(), tick: live && ((s) => restAfter(session, s)), last, target: goals?.[normals.indexOf(set)],
      }))),
      addSetButtons(() => {
        const previous = item.sets.filter((s) => s.type === 'warmup').pop();
        const set = newSet('warmup', previous?.weight ?? null, previous?.reps ?? null);
        const at = addWarmup(item.sets, set);
        if (live) {
          const match = matchingSet(last, item.sets, at);
          if (match) { set.weight = match.weight; set.reps = match.reps; }
        } else set.done = true;
        redraw();
      }, () => {
        const set = newSet();
        item.sets.push(set);
        if (live) {
          const previous = item.sets.slice(0, -1).filter((s) => s.type === 'normal').pop();
          const match = matchingSet(last, item.sets, item.sets.length - 1) || previous;
          if (match) { set.weight = match.weight; set.reps = match.reps; }
          const goal = advice && targets(last, item.sets, stepOf(exercise))?.at(-1);
          if (goal) Object.assign(set, goal);
        } else set.done = true;
        redraw();
      }),
      h('label', { class: 'field' }, h('span', {}, 'Session note'),
        h('textarea', { rows: 2, value: item.note, placeholder: live ? 'Shows next time you do this' : '', oninput: (e) => { item.note = e.target.value; changed(); } })));
  });
}

const addToSession = (session, live) => pickExercise('Add exercise', (exercise) => pickLabel(null, (label) => {
  const item = newSessionItem(live ? data.sessions : [], exercise.id, label, null, live ? exercise : null);
  if (!live) item.sets = [{ ...newSet(), done: true }];
  session.items.push(item);
  save('sessions', session);
  refresh();
  app.querySelector('main').children[session.items.length]?.scrollIntoView({ block: 'center' });
}));

const workoutNote = (session) => h('label', { class: 'field' }, h('span', {}, 'Workout note'),
  h('textarea', { rows: 2, value: session.notes, oninput: (e) => { session.notes = e.target.value; save('sessions', session); } }));

function showCount(session) {
  const box = app.querySelector('.count');
  const { logged, total } = countSets(session);
  if (box) box.textContent = `${logged} of ${total} sets`;
}

// ---------- Rest timer ----------

// The end time is saved with the workout, so the timer is still right after the app was closed or the phone locked.
const restSettings = () => ({ ...REST, ...data.meta.find((m) => m.key === 'rest')?.value });
const LONG_OVER = 10 * 60; // Seconds after the end when it stops showing.
let restTicker;
let ringsAt = null; // The end being waited for, so each rest sounds once.

function setRest(session, rest) {
  if (rest) session.rest = rest; else delete session.rest;
  save('sessions', session);
  followRest();
}

function startRest(session, setId = null) {
  const now = Date.now();
  setRest(session, { setId, startedAt: now, endsAt: now + restSettings().seconds * 1000 });
}

function restAfter(session, set) {
  if (set.done && restSettings().auto) { readySound(); startRest(session, set.id); }
  else if (!set.done && session.rest?.setId === set.id) setRest(session, null);
}

function followRest() {
  clearInterval(restTicker);
  if (showRest()) restTicker = setInterval(() => { if (!showRest()) clearInterval(restTicker); }, 250);
}

// Draws the timer and returns whether there is still something to follow.
function showRest() {
  const rest = activeSession()?.rest;
  const left = rest ? Math.ceil((rest.endsAt - Date.now()) / 1000) : 0;
  // Once a workout has had a rest, the bar stays for Restart, also after Skip or long after the end.
  const showing = Boolean(rest);
  const idle = showing && (rest.stopped || left <= -LONG_OVER);
  const strip = app.querySelector('.rest');
  const resting = showing && !idle && left > 0;
  document.body.classList.toggle('resting', showing && Boolean(strip));
  keepScreenOn(resting);
  if (strip) {
    strip.hidden = !showing;
    strip.classList.toggle('over', !resting && !idle);
    strip.classList.toggle('idle', idle);
    const put = (style, text) => { const box = strip.querySelector(style); if (box.textContent !== text) box.textContent = text; };
    put('.rest-name', resting || idle ? 'Rest' : 'Rest over');
    put('.rest-time', idle ? showClock(restSettings().seconds) : resting ? showClock(left) : `+${showClock(-left)}`);
    put('.rest-end', resting ? 'Skip' : 'Close');
    strip.querySelector('.rest-bar').style.transform = `scaleX(${resting ? Math.min(1, (rest.endsAt - Date.now()) / Math.max(1, rest.endsAt - rest.startedAt)) : 0})`;
  }
  if (resting) ringsAt = rest.endsAt;
  else if (rest && !rest.stopped && ringsAt === rest.endsAt) {
    ringsAt = null;
    if (left > -3) { // Not when the phone was locked and the rest ended a while ago.
      if (restSettings().sound) beep();
      if (!strip || sheet.open) toast('Rest over.');
    }
  } else ringsAt = null;
  return showing && !idle;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && data) followRest(); });

function restStrip(session) {
  const add = (seconds) => {
    if (!session.rest) return;
    readySound();
    const now = Date.now();
    setRest(session, { ...session.rest, endsAt: Math.max(now, Math.max(now, session.rest.endsAt) + seconds * 1000) });
  };
  return h('div', { class: 'rest', role: 'group', 'aria-label': 'Rest timer', hidden: true },
    h('span', { class: 'rest-bar', 'aria-hidden': 'true' }),
    h('button', { type: 'button', class: 'rest-show', 'aria-label': 'Rest timer settings', onclick: () => restSheet(session) },
      h('span', { class: 'rest-name' }), h('span', { class: 'rest-time', role: 'timer' })),
    h('button', { type: 'button', class: 'button rest-less', 'aria-label': '15 seconds less', onclick: () => add(-15) }, '−15'),
    h('button', { type: 'button', class: 'button', 'aria-label': '15 seconds more', onclick: () => add(15) }, '+15'),
    h('button', { type: 'button', class: 'button rest-end', onclick: () => setRest(session, { ...session.rest, stopped: true }) }),
    h('button', { type: 'button', class: 'button rest-again', 'aria-label': 'Restart rest', onclick: () => { readySound(); startRest(session, session.rest?.setId); } }, 'Restart'));
}

function restSheet(session) {
  const settings = restSettings();
  const keep = (changes) => {
    const record = { key: 'rest', value: { ...settings, ...changes } };
    data.meta = [...data.meta.filter((m) => m.key !== 'rest'), record];
    save('meta', record);
  };
  const choose = (seconds) => {
    keep({ seconds });
    const { rest } = session;
    if (rest && rest.endsAt > Date.now()) setRest(session, { ...rest, endsAt: Math.max(Date.now(), rest.startedAt + seconds * 1000) });
    refresh();
    toast(`Rest is now ${showClock(seconds)}.`);
  };
  const box = h('input', { autocomplete: 'off', enterkeyhint: 'done', placeholder: 'For example, 1:15 or 75' });
  const setting = (key, text) => button(`${text}: ${settings[key] ? 'On' : 'Off'}`, () => { keep({ [key]: !settings[key] }); restSheet(session); }, 'wide');
  openSheet('Rest timer',
    h('div', { class: 'three' }, [30, 60, 90, 120, 180, 300].map((s) => h('button', {
      type: 'button', class: 'button', 'aria-pressed': String(s === settings.seconds), onclick: () => choose(s),
    }, showClock(s)))),
    h('label', { class: 'field' }, h('span', {}, 'Another length'), box),
    button('Use this length', () => {
      const seconds = parseClock(box.value);
      if (!seconds) { toast('Use minutes and seconds, such as 1:15.'); box.focus(); return; }
      choose(seconds);
    }, 'wide'),
    setting('auto', 'Start when a set is ticked'),
    setting('sound', 'Sound at the end'),
    button('Start a rest now', () => { readySound(); closeSheet(); startRest(session); }, 'main wide'),
    h('p', { class: 'hint' }, 'The screen stays on while you rest. If you lock the phone there is no sound, but the time is right when you come back.'));
}

function workoutScreen() {
  const session = activeSession();
  if (!session) return null;
  const { logged, total } = countSets(session);
  const bar = subBar(session.templateName, 'home', h('span', { class: 'count' }, `${logged} of ${total} sets`));
  bar.querySelector('button').replaceWith(h('button', { type: 'button', class: 'icon', 'aria-label': 'Home', onclick: () => go('home') }, '‹'));
  return [
    bar,
    h('main', {},
      h('button', { type: 'button', class: 'button wide rest-setting', onclick: () => restSheet(session) }, h('span', {}, 'Rest timer'), h('span', {}, showClock(restSettings().seconds))),
      sessionCards(session, true), workoutNote(session),
      button('Discard workout', () => askFirst('Discard this workout?', 'Everything logged in it will be deleted. This can’t be undone.', 'Discard workout', () => {
        data.sessions = data.sessions.filter((s) => s !== session);
        quiet(store.remove('sessions', session.id));
        go('home');
      }), 'danger wide')),
    h('div', { class: 'actions' }, restStrip(session), button('Add exercise', () => addToSession(session, true)), button('Finish', () => askToFinish(session), 'main')),
  ];
}

function askToFinish(session) {
  const count = countSets(session);
  const finish = (everything) => {
    finishSession(session, everything);
    save('sessions', session);
    go('home');
    toast('Workout saved. It’s in History.');
  };
  if (!count.logged && !count.unticked) { toast('Nothing is logged yet. Tick your sets, or discard the workout below.'); return; }
  openSheet('Finish workout?',
    h('p', {}, `${plural(count.logged, 'set')} ticked.`, count.unticked ? ` ${plural(count.unticked, 'set')} filled in but not ticked.` : '',
      count.blank ? ` ${plural(count.blank, 'blank set')} will be left out.` : ''),
    count.logged > 0 && button(count.unticked ? 'Save ticked sets only' : 'Finish and save', () => finish(false), 'main wide'),
    count.unticked > 0 && button('Count every filled set as done', () => finish(true), 'wide'),
    button('Keep going', closeSheet, 'wide'));
}

// ---------- History ----------

function historyScreen() {
  const past = newestFirst(data.sessions.filter((s) => s.finishedAt));
  return [
    topBar('History'),
    h('main', {}, past.length
      ? h('div', { class: 'list' }, past.map((s) => h('button', { type: 'button', class: 'row', onclick: () => go(`session/${s.id}`) },
        h('span', { class: 'grow' }, h('strong', {}, showDate(s.date)),
          h('span', { class: 'muted' }, `${s.templateName}, ${plural(s.items.length, 'exercise')}, ${plural(countSets(s).logged, 'set')}`)))))
      : h('div', { class: 'empty' }, h('h2', {}, 'No sessions yet'), h('p', { class: 'muted' }, 'Finished workouts are listed here by date. Tap one to see or correct it.'))),
    tabs('history'),
  ];
}

function pastScreen(id) {
  const session = byId('sessions', id);
  if (!session || !session.finishedAt) return null;
  const title = h('span', {}, showDate(session.date, true));
  return [
    subBar(title, 'history'),
    h('main', {},
      h('label', { class: 'field' }, h('span', {}, `${session.templateName}, done on`),
        h('input', { type: 'date', value: session.date, max: localDate(), onchange: (e) => {
          if (!e.target.value) { e.target.value = session.date; return; }
          session.date = e.target.value;
          title.textContent = showDate(session.date, true);
          save('sessions', session);
        } })),
      sessionCards(session, false), workoutNote(session),
      button('Add exercise', () => addToSession(session, false), 'wide'),
      button('Delete session', () => askFirst('Delete this session?', 'Its sets and notes will be deleted. This can’t be undone.', 'Delete session', () => {
        data.sessions = data.sessions.filter((s) => s !== session);
        quiet(store.remove('sessions', id));
        back('history');
      }), 'danger wide')),
    h('div', { class: 'actions' }, button('Save changes', () => back('history'), 'main')),
  ];
}

// ---------- Backup ----------

function backupScreen() {
  const exported = data.meta.find((m) => m.key === 'lastExport');
  const picker = h('input', { type: 'file', hidden: true, 'aria-label': 'Choose a backup file', onchange: (e) => { const file = e.target.files[0]; e.target.value = ''; if (file) importBackup(file); } });
  const fact = (name, value) => h('div', {}, h('dt', {}, name), h('dd', {}, value));
  return [
    topBar('Settings'),
    h('main', {},
      h('section', { class: 'card' }, h('h2', {}, 'Workout'), autofillSwitch(),
        h('p', { class: 'hint' }, 'The first kg or reps you type in an exercise is copied to the sets below it. Warm-ups and main sets fill separately.')),
      h('section', { class: 'card' }, h('h2', {}, 'Export'),
        h('p', { class: 'muted' }, 'Saves everything in one file: exercises, images, routines and history. Choose Save to Files, then iCloud Drive.'),
        button('Export backup', exportBackup, 'main'),
        h('p', { class: 'hint' }, exported ? `Last export: ${showDate(localDate(new Date(exported.value)))}` : 'Not exported yet')),
      h('section', { class: 'card' }, h('h2', {}, 'Import'),
        h('p', { class: 'muted' }, 'Replaces what’s on this phone with a backup file. You’ll be asked before anything changes.'),
        button('Import backup', () => picker.click()), picker),
      h('section', { class: 'card' }, h('h2', {}, 'This app'), h('dl', { class: 'facts' },
        fact('Version', APP_VERSION),
        fact('Works offline', offlineReady ? 'Yes' : 'Not yet, keep it open online'),
        fact('Storage protected', keepsData ? 'Yes' : 'Not confirmed')))),
    tabs('backup'),
  ];
}

async function exportBackup() {
  const text = makeBackup(data, APP_VERSION);
  const now = new Date();
  const name = `workout-backup-${localDate(now)}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}.json`;
  const file = new File([text], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name !== 'AbortError') toast('The share sheet didn’t open. Try again.');
      return;
    }
  } else {
    const link = h('a', { href: URL.createObjectURL(file), download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  const record = { key: 'lastExport', value: now.toISOString() };
  data.meta = [...data.meta.filter((m) => m.key !== 'lastExport'), record];
  save('meta', record);
  if (location.hash === '#backup') refresh();
}

const summary = (d) => [plural(d.exercises.filter((e) => !e.archived).length, 'exercise'), plural(d.images.length, 'image'),
  plural(d.templates.length, 'routine'), plural(d.sessions.length, 'session')].join(', ');

async function importBackup(file) {
  let backup;
  try { backup = readFile(await file.text()); } catch (error) {
    openSheet('Import stopped', h('p', {}, error.message), button('OK', closeSheet, 'wide'));
    return;
  }
  const when = backup.exportedAt && !Number.isNaN(Date.parse(backup.exportedAt)) ? ` from ${showDate(localDate(new Date(backup.exportedAt)))}` : '';
  openSheet('Replace everything on this phone?',
    h('p', {}, h('b', {}, 'On this phone now: '), summary(data), '.'),
    h('p', {}, h('b', {}, `In the file${when}: `), summary(backup.data), '.'),
    activeSession() && h('p', { class: 'pinned' }, 'The workout in progress will be replaced too.'),
    h('p', { class: 'muted' }, 'To keep what’s here now, cancel and export it first.'),
    button('Replace with this file', async () => {
      closeSheet();
      try { await store.replaceEverything(backup.data); } catch { toast('Import failed. Nothing was changed.'); return; }
      data = await store.loadEverything();
      go(activeSession() ? 'workout' : 'home');
      toast('Backup imported.');
    }, 'danger wide'),
    button('Cancel', closeSheet, 'wide'));
}

// ---------- Offline copy and updates ----------

// Shows a new status without closing anything that is open.
function redrawIfIdle() {
  if (!sheet.open && ['', '#home', '#backup'].includes(location.hash)) refresh();
}

let updating = false;
function useUpdate() {
  if (activeSession() || !waitingUpdate) return;
  updating = true;
  waitingUpdate.postMessage('use-new-version');
}

async function setUpOffline() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating && !activeSession()) location.reload(); });
  try {
    const registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const noticeUpdate = () => { if (registration.waiting && navigator.serviceWorker.controller) { waitingUpdate = registration.waiting; redrawIfIdle(); } };
    noticeUpdate();
    registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', noticeUpdate));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) registration.update().catch(() => {}); });
    await navigator.serviceWorker.ready;
    offlineReady = true;
    redrawIfIdle();
  } catch { /* Offline or unsupported: the app still runs. */ }
}

// ---------- Start ----------

async function start() {
  try {
    data = await store.loadEverything();
  } catch {
    app.replaceChildren(h('main', {}, h('div', { class: 'empty' }, h('h1', {}, 'Your saved data couldn’t be opened'),
      h('p', {}, 'Nothing has been deleted. Close the app fully, then open it again.'), button('Try again', () => location.reload(), 'main'))));
    return;
  }
  window.addEventListener('popstate', render);
  if (activeSession()) {
    history.replaceState(null, '', '#workout');
    render();
    const next = [...app.querySelectorAll('.tick')].find((t) => t.getAttribute('aria-pressed') === 'false');
    if (next && countSets(activeSession()).logged) next.closest('.card').scrollIntoView();
  } else render();
  setUpOffline();
  keepsData = await store.askToKeepData();
  redrawIfIdle();
}
start();
