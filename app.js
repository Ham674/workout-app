// The screens. Every word they show is in text.js. Rules about data are in model.js and saving is in storage.js.
import * as store from './storage.js';
import {
  AREAS, areaOf, DEFAULT_LABELS, EQUIPMENT, MUSCLES, NO_SECTION, REST, REST_CHOICES, SET_TYPES, copyTemplate, countSets, fillSets, defaultShape, addWarmup, finishSession, giveWarmups, lastNote, lastTime,
  localDate, makeBackup, matchingSet, fillTargets, newId, newSessionItem, newSet, newestFirst, filler, parseClock, parseReps, parseWeight, readFile,
  showClock, showDate, showNumber, showSet, showWeight, startSession, stepField, stepOf, suggestsFor, swapExercise, choiceOf, historyOf, nextChoice, switchChoice, switchLabel, switchSuggestions, toKg, UNITS, unitNow, usualStep, useUnit,
  RULES, SHARES, hasRule, hasShare, moveShare, ownRule, planFor, repsLeft, sameRule, shareKey, shareNow, START_SPARE, useRules, useShare, RECOVERY, isRecovery, moveRecovery, HEAVY_REST, changeRules, isHeavyRule, moveRule, ruleNow, ruleOf,
  BODIES, beginnerNow, beginnerSessions, emptyBar, lighterWay, growSets, keepSwap, forgetSwaps, otherVersion, bareWarmup, stayOn, tookVersion, likeness, SIMILAR, nextTry, nextStep, closest, noteMissing, noteThere, safeToFail, settled, takeGoal, useBeginner, fillUsual, stepsOf, warmReps, followWarmup, judge, moreWarmup, addHeavier, learnWeights, spreadWeights, mainWeight, fillWarmups, useWarmups, warmupsMove, asksWarmup, recheckWarmup,
} from './model.js';
import { helps } from './strength.js';
import { compareNames, listOf, nameOf, t } from './language.js';
import { FULL, PARTS, recoveryNow, roughWorks } from './recovery.js';
import { swipeToRemove } from './swipe.js';
import { holdToMove } from './reorder.js';
import { BODY_PARTS, LOCALE } from './text.js';
import { bodyView } from './body-view.js';
import { alertAt, inApp, keepScreenOn, problemLog, readySound, ringAlarm, shareFile, stopAlarm } from './device.js';
import { AT_BOTTOM, bodyMap, useBody, taller, LIBRARY, loadFigure, musclePicture, paintFigure, spinToSee, positionAt, readyMade, recoveryMap, tiredness, shapeOf, showStill } from './library.js';

const APP_VERSION = '1.70.0'; // Set by tests/stamp.js.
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
  expand: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.200h.01"/>',
  down: '<path d="M6 9.5l6 6 6-6"/>',
  tick: '<path d="M4 12.5l5.5 5.5L20 6.5"/>',
  recovery: '<circle cx="12" cy="4.5" r="2.5"/><path d="M5 11c2-1.5 4-2 7-2s5 .5 7 2M9 9.5V15l-1 6.5M15 9.5V15l1 6.5M9 15h6"/>',
  home: '<path d="M2 12h20M6 6v12M18 6v12M9.5 8v8M14.5 8v8"/>',
  exercises: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  backup: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
};

const button = (text, onclick, style = '') => h('button', { type: 'button', class: `button ${style}`, onclick }, text);
const unitName = () => nameOf('units', unitNow());
const detailsOf = ({ equipment, muscles }) => listOf([nameOf('equipment', equipment), ...muscles.map((m) => nameOf('muscles', m))]);
// Someone's saved copy of a ready-made exercise keeps the muscles it had then, so ones added to the ready-made one since are shown as well.
const shownMuscles = ({ drawing, muscles }) => [...new Set([...muscles, ...(readyMade(drawing)?.muscles || [])])];
// An exercise's muscles as main ones and helping ones, split as the recovery map counts them: by the moving picture, or
// for an exercise without one, the first muscle picked is the main one.
function muscleGroups(exercise) {
  const works = readyMade(exercise.drawing)?.movement.works, muscles = shownMuscles(exercise);
  const isMain = (name, i) => (works ? Boolean(PARTS[name]?.some((part) => works[part]?.[0] === 'main')) : i === 0);
  return [['mainMuscles', muscles.filter(isMain)], ['helpingMuscles', muscles.filter((name, i) => !isMain(name, i))]].filter(([, names]) => names.length);
}
// On an exercise's screen a muscle is named by the parts its moving picture works: front delts, upper pecs and so on. Every coloured part is
// named (Ham's rule), by the muscle's usual name if that covers them all. Heads such as those of the triceps never are.
const NAMED_APART = {
  Chest: [['Upper chest'], ['Middle chest'], ['Lower chest']], Shoulders: [['Front shoulders'], ['Side shoulders'], ['Rear shoulders']],
  Traps: [['Upper traps'], ['Middle traps'], ['Lower traps']], 'Upper back': [['Infraspinatus'], ['Teres major']],
  Core: [['Upper abs', 'Lower abs'], ['Obliques']], Forearms: [['Outer forearm'], ['Inner forearm']], Abductors: [['Side glutes'], ['Outer hip']],
  Biceps: [['Biceps, outer', 'Biceps, inner'], ['Brachialis']], Calves: [['Outer calves', 'Inner calves'], ['Soleus']],
};
// Coloured parts that belong to none of the muscles above, such as the serratus.
const looseParts = (works, role) => Object.keys(works).filter((part) => works[part][0] === role && !Object.values(PARTS).flat().includes(part))
  .map((part) => ({ label: BODY_PARTS[part].name, where: t('muscleWhere', { name: BODY_PARTS[part].full, where: BODY_PARTS[part].where }), parts: [part] }));
function namedParts(name, works, role) {
  const worked = (PARTS[name] || []).filter((part) => works[part]?.[0] === role);
  if (!worked.length) return [];
  // The chest always has its parts named as main muscles, as one of them is hardly ever left out, with the one that works more first and marked
  if (name === 'Chest' && role === 'main' && worked.length > 1) return worked.map((part) => ({ part, much: works[part][1] })).sort((a, b) => b.much - a.much)
    .map(({ part, much }, i, all) => ({ label: BODY_PARTS[part].name, where: t('muscleWhere', { name: BODY_PARTS[part].full, where: BODY_PARTS[part].where }), parts: [part], most: !i && all[1].much < much }));
  const apart = (NAMED_APART[name] || []).filter((some) => some.some((part) => worked.includes(part)));
  const whole = { label: nameOf('muscles', name), where: whereText(name), parts: PARTS[name] };
  // All of them, or for the biceps and calves the big muscle itself, go by the muscle's usual name. The upper back's is one of its parts, so there each is named.
  const usual = !apart.length || (apart.length === NAMED_APART[name].length && name !== 'Upper back') || (['Biceps', 'Calves'].includes(name) && apart[0] === NAMED_APART[name][0]);
  if (usual) return [whole];
  return apart.map((some) => {
    if (some.length > 1) return { ...whole, parts: some };
    const { name: label, full, where } = BODY_PARTS[some[0]];
    return { label, where: t('muscleWhere', { name: full, where }), parts: some };
  });
}
const byId = (kind, id) => data[kind].find((r) => r.id === id);
const exerciseOf = (item) => byId('exercises', item.exerciseId);
const activeSession = () => data.sessions.find((s) => !s.finishedAt);
const byName = (a, b) => compareNames(a.name, b.name);
const imagesOf = (exerciseId) => data.images.filter((i) => i.exerciseId === exerciseId).sort((a, b) => a.addedAt.localeCompare(b.addedAt));
const quiet = (promise) => promise.catch(() => {}); // The red bar already reports failed saves.
const save = (kind, record) => quiet(store.save(kind, record));

const savedMeta = (key) => data.meta.find((m) => m.key === key)?.value;
function saveMeta(key, value) {
  const record = { key, value };
  data.meta = [...data.meta.filter((m) => m.key !== key), record];
  save('meta', record);
}

const marked = (name, chosen) => (chosen ? t('chosen', { name }) : name);

let toastTimer;
let undoPlace = null; // The screen an Undo belongs to. It goes when the person leaves that screen.
function hideToast() {
  clearTimeout(toastTimer);
  toastBox.classList.remove('show');
  undoPlace = null;
}
function toast(text, undo = null) {
  (sheet.open ? sheet : document.body).append(toastBox); // An open sheet covers everything outside it.
  toastBox.replaceChildren(text, ...(undo ? [h('button', { type: 'button', onclick: () => { hideToast(); undo(); } }, t('undo'))] : []));
  toastBox.classList.add('show');
  undoPlace = undo ? location.hash : null;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, undo ? 7000 : 3500);
}

// Takes one thing out of a list and offers to put it back in the same place.
function removeFrom(list, thing, name, redraw) {
  const at = list.indexOf(thing);
  list.splice(at, 1);
  redraw();
  toast(t('removed', { name }), () => { list.splice(at, 0, thing); redraw(); });
}
const swipeAway = (row, name, onRemove, except) => swipeToRemove(row, { text: t('remove'), label: t('removeName', { name }), onRemove, except });
const CARD_ROWS = '.sets, input, textarea'; // Swiping these inside a card doesn't move the card.
// Holding the top part of an exercise's card moves it to another place in `items`.
function movable(cards, items, redraw) {
  holdToMove(cards, { except: '.card > :not(.head), .head > .icon', onMove: (from, to) => {
    items.splice(to, 0, ...items.splice(from, 1));
    redraw();
    app.querySelectorAll('main section.card[data-item] > .head')[to]?.scrollIntoView({ block: 'center' });
  } });
  return cards;
}

store.whenSavingFails((error) => {
  problemBox.hidden = !error;
  if (error) {
    problemBox.replaceChildren(h('p', {}, t('notSaved')),
      button(t('saveAgain'), () => quiet(store.replaceEverything(data)), 'wide'));
  }
});

let beneath = null; // Goes back to the sheet this one was opened over, if there is one.
function openSheet(title, ...content) {
  beneath = null;
  const heading = h('h2', { id: 'sheet-title', tabindex: '-1', autofocus: true, class: 'grow' }, title);
  sheet.replaceChildren(h('div', { class: 'sheet' },
    h('div', { class: 'head' }, heading, h('button', { type: 'button', class: 'icon', 'aria-label': t('close'), onclick: leaveSheet }, '✕')),
    content));
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  heading.focus({ preventScroll: true });
}
function closeSheet() { if (sheet.open) sheet.close(); }
function leaveSheet() { if (beneath) beneath(); else closeSheet(); }
// A sheet that has to be read first, up to and including `end`: until that has been in view there is no way to close it, and a line at the
// bottom says to scroll. Then the button to close it appears, and pulses.
let reading = null;
function readFirst(end) {
  const close = sheet.querySelector('.head .icon');
  const more = h('p', { class: 'scroll-down', role: 'status' }, t('scrollDown'), h('span', { 'aria-hidden': 'true' }, '↓'));
  const listening = new AbortController();
  const look = () => {
    if (end.isConnected && end.getBoundingClientRect().bottom > sheet.getBoundingClientRect().bottom - (more.offsetHeight || 0) + 8) return;
    listening.abort();
    reading = null;
    if (!end.isConnected) return; // Another sheet took its place.
    more.remove();
    close.hidden = false;
    close.classList.add('point');
  };
  reading = more;
  close.hidden = true;
  sheet.firstChild.classList.add('read');
  sheet.firstChild.append(more);
  for (const [target, type] of [[sheet, 'scroll'], [window, 'resize']]) target.addEventListener(type, look, { signal: listening.signal });
  look();
}
const mustRead = () => Boolean(reading?.isConnected);
sheet.addEventListener('click', (event) => { if (event.target === sheet && !mustRead()) leaveSheet(); });
sheet.addEventListener('cancel', (event) => { if (mustRead()) event.preventDefault(); else if (beneath) { event.preventDefault(); beneath(); } });

function askFirst(title, text, action, onYes) {
  openSheet(title, h('p', {}, text), button(action, () => { closeSheet(); onYes(); }, 'danger wide'), button(t('cancel'), closeSheet, 'wide'));
}

// ---------- Info buttons ----------

const paragraphs = (lines) => lines.filter(Boolean).map((line) => h('p', {}, line));
const infoButton = (name, onclick, props = {}) => h('button', { type: 'button', class: 'info', 'aria-label': t('infoAbout', { name }), onclick, ...props }, drawing(DRAWINGS.info));
// On a screen, the explanation opens as a sheet.
const infoSheet = (name, lines, ...extra) => openSheet(name, paragraphs(lines), extra);
// In a sheet or a form, it unfolds under the thing it explains, so nothing open is lost.
function explained(thing, name, lines, extra) {
  const words = h('div', { class: 'info-words', hidden: true }, paragraphs(lines), extra);
  const info = infoButton(name, () => {
    const top = info.getBoundingClientRect().top;
    // Opening one closes the one that was open.
    if (words.hidden) for (const open of document.querySelectorAll('.info[aria-expanded=true]')) open.click();
    words.hidden = !words.hidden;
    info.setAttribute('aria-expanded', String(!words.hidden));
    // The button stays under the finger when words above it close.
    (info.closest('dialog') || window).scrollBy(0, info.getBoundingClientRect().top - top);
  }, { 'aria-expanded': 'false' });
  return h('div', { class: 'explained' }, thing, info, words);
}

const repsText = (n) => t('reps', { n });
const ruleTips = (rule) => [t('startHeavier', { most: rule.aim + START_SPARE }), t('heavyEffort', { minutes: HEAVY_REST / 60 })];

function shareWords(label, values = shareNow(label)) {
  return { reps: repsText(values.reps), percent: values.percent, spare: repsText(Math.round(repsLeft(values))) };
}
const ruleNames = () => ({ muscle: nameOf('labels', 'Build muscle'), strength: nameOf('labels', 'Strength') });
const otherRule = (label) => nameOf('labels', Object.keys(RULES).find((other) => other !== label));
const shareInfo = (label) => [t('infoMaintains', shareWords(label)), t('infoMaintainsMax', ruleNames())];
// What each built-in label is for.
const purpose = (label) => t({ 'Build muscle': 'infoMuscle', Strength: 'infoStrength', Maintenance: 'infoMaintenance', Light: 'infoLight' }[label], { maintenance: nameOf('labels', 'Maintenance') });

// What a built-in label does, with this exercise's own numbers if there is one.
function labelInfo(label, exercise = null) {
  const name = nameOf('labels', label);
  if (!suggestsFor(exercise || {}, label)) {
    if (hasShare(label)) return [purpose(label), ...shareInfo(label), t('infoMaintainsNone', { label: name }), t('infoMaintainsChange')];
    return [purpose(label), t('infoRepeats', { label: name }), t('infoSwitchedOff')];
  }
  const rule = ruleOf(exercise, label);
  const steps = exercise && stepsOf(exercise);
  const step = !exercise ? t('oneStep') : steps.light ? t('twoSteps', { step: showNumber(steps.by), light: showNumber(steps.light.by), to: showNumber(steps.light.to), unit: unitName() }) : `${showNumber(steps)} ${unitName()}`;
  return [purpose(label), helps(exercise) && t('infoHelps'), say(exercise, 'infoSuggests', { label: name }), say(exercise, 'infoRuleUp', { up: repsText(rule.upFrom), step }), say(exercise, 'infoRuleDown', { down: repsText(rule.downBelow), step }),
    t('infoRuleSame'), isHeavyRule(rule) ? t('heavyEffort', { minutes: HEAVY_REST / 60 }) : t('infoFullEffort'), t('infoChangeRule')];
}

const changeForExercise = (exercise) => button(t('changeForExercise'), () => { closeSheet(); go(`exercise/${exercise.id}`); }, 'wide');
function showTargetInfo(label, exercise, advice, count) {
  if (advice?.change === 'find') {
    infoSheet(t('beginner'), [helps(exercise) && t('infoHelps'), say(exercise, 'infoFind', { n: count }), t('infoFindHow'), say(exercise, 'infoFindNearest'),
      { Dumbbell: t('infoFindEach'), Barbell: t('infoFindBar', { weight: unitNow() === 'lb' ? 45 : 20, unit: unitName() }), Machine: t('infoFindMachine'), Cable: t('infoFindMachine') }[exercise.equipment], t('infoBeginnerForm'), t('beginnerYoung')],
      button(t('beginnerTurnOff'), () => { closeSheet(); setBeginner(false); refresh(); toast(t('beginnerIsOff')); }, 'wide'));
    return;
  }
  if (!advice) { infoSheet(t('targetsName'), [...shareInfo(label), t('infoTargetBoxes'), t('infoMaintainsChange')]); return; }
  infoSheet(t('targetsName'), [advice.from === undefined && t(advice.change === 'start' ? 'infoTargetsStart' : 'infoTargets', { label: nameOf('labels', label), other: otherRule(label) }),
    advice.change === 'more' ? t('infoTargetMore') : t('infoTargetReps', { early: repsText(ruleOf(exercise, label).early), aim: repsText(advice.aim) }), t('infoTargetBoxes')], changeForExercise(exercise));
}

// ---------- Moving between screens ----------

const depth = () => history.state?.depth || 0;
function go(path) { history.pushState({ depth: depth() + 1 }, '', `#${path}`); render(); }
function goInstead(path) { history.replaceState(history.state, '', `#${path}`); render(); }
function back(fallback) {
  if (depth() > 0) history.back(); else goInstead(fallback);
}

const SCREENS = {
  recovery: recoveryScreen, home: homeScreen, workout: workoutScreen, routine: routineScreen, exercises: exercisesScreen,
  exercise: exerciseScreen, history: historyScreen, session: pastScreen, backup: backupScreen,
};

function render() {
  stopFlash();
  closeBody();
  closeSheet();
  if (undoPlace !== null && undoPlace !== location.hash) hideToast();
  learnWeights(data.sessions, data.exercises);
  const [name, id] = location.hash.slice(1).split('/');
  const screen = (settingUp() && ['', 'home', 'recovery'].includes(name) ? setupScreen : SCREENS[name] || firstScreen())(id);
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
  const items = [['recovery', t('tabRecovery')], ['home', t('tabHome')], ['exercises', t('tabExercises')], ['history', t('tabHistory')], ['backup', t('tabSettings')]];
  return h('nav', { class: 'tabs', 'aria-label': t('mainTabs') }, items.map(([key, text]) => h('button', {
    type: 'button', 'aria-current': key === current ? 'page' : null, onclick: () => { if (key !== current) go(key); },
  }, drawing(DRAWINGS[key]), text)));
}

const topBar = (title, extra) => h('header', { class: 'bar' }, h('h1', {}, title), extra);
const subBar = (title, fallback, extra) => h('header', { class: 'bar sub' },
  h('button', { type: 'button', class: 'icon', 'aria-label': t('back'), onclick: () => back(fallback) }, '‹'), h('h1', {}, title), extra);

// ---------- Home ----------

const onIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const fromHomeScreen = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

// The app opens on the first tab, the muscle map, once there is a finished workout to show. Until then it says nothing, and what comes
// first is a routine.
const firstScreen = () => (data.sessions.some((s) => s.finishedAt) ? recoveryScreen : homeScreen);

const installCard = () => !inApp && onIphone() && !fromHomeScreen() && h('section', { class: 'card' }, h('h2', {}, t('installTitle')), h('p', {}, t('installHelp')));
// On both of the first two tabs, so that nobody misses it.
const updateCard = () => waitingUpdate && !activeSession() && h('section', { class: 'card' }, h('h2', {}, t('updateReady')),
  h('p', {}, t('updateHelp')), button(t('updateNow'), useUpdate, 'main'));

function recoveryScreen() {
  return [topBar(t('tabRecovery')), h('main', {}, updateCard(), recoveryCard()), tabs('recovery')];
}

function homeScreen() {
  const active = activeSession();
  const routines = [...data.templates].sort(byName);
  return [
    topBar(t('tabHome')),
    h('main', {},
      installCard(),
      beginnerQuestion(),
      updateCard(),
      active && h('section', { class: 'card live' },
        h('div', {}, h('h2', {}, active.templateName), h('p', { class: 'muted' }, t('inProgress', { logged: countSets(active).logged, n: countSets(active).total }))),
        button(t('resume'), () => go('workout'))),
      !routines.length && h('div', { class: 'empty' }, h('h2', {}, t('firstRoutine')),
        h('p', { class: 'muted' }, t('firstRoutineHelp'))),
      routines.map(routineCard),
      button(t('newRoutine'), createRoutine, `wide ${routines.length ? '' : 'main'}`),
      !routines.length && !data.sessions.length && [button(t('starterRoutine'), addStarter, 'wide'), h('p', { class: 'hint' }, t('starterHelp', { names: STARTER.map((key) => LIBRARY[key].name).join(t('comma')) }))],
      h('p', { class: 'hint' }, t('versionLine', { version: APP_VERSION }))),
    tabs('home'),
  ];
}

// ---------- Setting up a new phone ----------

// On a phone with nothing saved, before anything else: one question to a screen, and each answer goes on to the next. The answers so
// far are saved, so after closing the app it goes on where it was. Someone who already made something gets only the last one, on the
// Workout tab.
const settingUp = () => Boolean(savedMeta('beginner')?.ask) && !data.templates.length && !data.sessions.length && !data.exercises.length;
let setupBack = 0; // How many questions they went back.
function setupScreen() {
  const answered = ['unit', 'body'].filter((key) => savedMeta(key)).length;
  const step = Math.max(0, answered - setupBack);
  const next = (act) => { act(); if (setupBack) setupBack -= 1; render(); };
  const title = (words) => h('h2', {}, words);
  const later = h('p', { class: 'muted' }, t('setupLater'));
  const question = [
    () => [title(t('setupUnit')), h('div', { class: 'pair' }, [['kg', 'kilos'], ['lb', 'pounds']].map(([unit, words]) =>
      button(t(words), () => next(() => { saveMeta('unit', unit); useUnit(unit); }), 'main'))), later],
    () => [title(t('setupBody')), h('div', { class: 'pair bodies' }, BODIES.map((body) => bodyButton(body, () => next(() => pickBody(body))))), h('p', { class: 'muted' }, t('setupBodyHelp')), later],
    () => {
      const answer = (on) => { setBeginner(on); setupBack = 0; goInstead('home'); toast(t(on ? 'beginnerIsOn' : 'beginnerIsOff')); };
      return [title(t('beginnerAsk')), h('p', {}, t('beginnerOffer')), h('p', { class: 'hint' }, t('beginnerYoung')),
        h('div', { class: 'pair' }, button(t('beginnerNo'), () => answer(false)), button(t('beginnerYes'), () => answer(true), 'main'))];
    },
  ];
  return [
    h('header', { class: 'bar sub' }, step > 0 && h('button', { type: 'button', class: 'icon', 'aria-label': t('back'), onclick: () => { setupBack += 1; render(); } }, '‹'),
      h('h1', {}, t('setupCount', { n: step + 1, total: question.length }))),
    h('main', { class: 'setup' }, step === 0 && installCard(), updateCard(), h('section', { class: 'card' }, question[step]())),
  ];
}
// A body to pick, by its muscle map. She is a little shorter beside him (style.css).
const pickBody = (body) => { saveMeta('body', body); useBody(body); };
function bodyButton(body, onclick) {
  const map = svgBox(`figure ${body}`, bodyMap(body));
  const [, top, width, height] = map.firstChild.getAttribute('viewBox').split(' ').map(Number);
  map.firstChild.setAttribute('viewBox', `0 ${top} ${width / 2} ${height}`); // Only the front
  map.firstChild.setAttribute('aria-hidden', 'true');
  return h('button', { type: 'button', class: 'body-choice', 'aria-label': t(body), onclick }, map, h('b', {}, t(body)));
}
const bodyChoice = () => h('div', { class: 'units', role: 'group', 'aria-label': t('bodyType') }, h('span', {}, t('bodyType')), BODIES.map((body) =>
  h('button', { type: 'button', class: 'button', 'aria-pressed': String(body === (savedMeta('body') || BODIES[0])), onclick: () => { pickBody(body); refresh(); } }, t(body))));

// On a machine whose weight helps (see strength.js), a lower number is a step forward. So that it doesn't look like one back, the lines there talk
// about help instead of weight. The second ones are for doing it without any.
const HELP_LINES = {
  suggestUp: ['helpUp', 'helpUpNone'], suggestDown: ['helpDown'], suggestTwo: ['helpTwo'], suggestEvery: ['helpEvery'], suggestLevel: ['helpLevel'], suggestStart: ['helpStart'], suggestBuild: ['helpBuild'],
  infoRuleUp: ['helpRuleUp'], infoRuleDown: ['helpRuleDown'], infoSuggests: ['helpSuggests'], infoFindNearest: ['helpFindNearest'], infoFind: ['helpFind'],
  findWarmupNext: ['helpWarmupNext'], findWarmupUp: ['helpWarmupLess'], findWarmupDown: ['helpWarmupMore'], warmStart: ['helpWarmStart'], warmNext: ['helpWarmNext'], warmHeavy: ['helpWarmHard'], findHeavier: ['helpHarder'],
  findFirst: ['helpFirst'], findFirstSame: ['helpFirstSame'], findFirstHard: ['helpFirstHard'], findStart: ['helpPick'], findAgain: ['helpAgain'], findUp: ['helpLess', 'helpLessNone'], findDown: ['helpMore'], findDownTired: ['helpMoreTired'],
  judgedJump: ['helpJump'], judgedHeavy: ['helpHard'], judgedLight: ['helpEasy', 'helpEasyNone'], findRightNext: ['helpRightNext', 'helpRightNone'], lightest: ['helpMost'], closestAsk: ['helpClosest'], closestHelp: ['helpClosestSafe'], closestNoneDown: ['helpNoneMore'],
  findNoneUp: ['helpStay'], findTooBig: ['helpTooBig'], findOver: ['helpOver'], findDoneTired: ['helpDoneTired'], findDoneBuild: ['helpDoneBuild'],
};
// Without a weight, the same goes for what comes after more reps.
const BARE_LINES = { infoSuggests: ['bareSuggests'], infoRuleUp: ['bareRuleUp'], infoRuleDown: ['bareRuleDown'] };
function say(exercise, key, values = {}) {
  const [some, none] = (helps(exercise) && HELP_LINES[key]) || (exercise?.equipment === 'Bodyweight' && BARE_LINES[key]) || [key];
  if (values.weight === '0' && none) return t(none, values);
  return t(some, some === key ? values : { ...values, help: values.weight === '0' ? t('noHelp') : t('someHelp', values) });
}
// Whether one weight is easier than another, or null where there is none to compare.
const easier = (exercise, weight, than) => (helps(exercise) ? weight > than : weight < than);

// ---------- Help for new lifters ----------

// Turning it on starts afresh, with every tip. Boxes in the workout in progress follow (see changeRules).
function setBeginner(on) {
  const value = { on, since: new Date().toISOString(), done: [] };
  changeNumbers(() => useBeginner(value));
  saveMeta('beginner', value);
}

// Asked once, on a phone with nothing saved (see prepare), until it's answered or a workout is finished.
function beginnerQuestion() {
  if (!savedMeta('beginner')?.ask || data.sessions.some((s) => s.finishedAt)) return null;
  const answer = (on) => { setBeginner(on); refresh(); toast(t(on ? 'beginnerIsOn' : 'beginnerIsOff')); };
  return h('section', { class: 'card' }, h('h2', {}, t('beginnerAsk')), h('p', {}, t('beginnerOffer')), h('p', { class: 'hint' }, t('beginnerYoung')),
    h('div', { class: 'pair' }, button(t('beginnerNo'), () => answer(false)), button(t('beginnerYes'), () => answer(true), 'main')));
}

// Whether they are asked how every set felt, also once the weight of an exercise is known.
const asksFeel = () => Boolean(beginnerNow()) && savedMeta('askFeel') !== false;
function feelSwitch() {
  const on = asksFeel();
  return h('div', { class: 'explained' }, h('button', { type: 'button', class: 'button wide switch', role: 'switch', 'aria-checked': String(on), onclick: () => { saveMeta('askFeel', !on); refresh(); } },
    h('span', {}, t('askFeel')), h('span', {}, t(on ? 'on' : 'off'))), infoButton(t('askFeel'), () => infoSheet(t('askFeel'), [t('askFeelHelp'), t('askFeelOff')])));
}

function beginnerSwitch() {
  const on = Boolean(beginnerNow());
  const lines = () => [t('infoBeginnerLabel', { label: nameOf('labels', 'Build muscle') }), t('infoBeginnerQuick', { reps: repsText(ruleNow('Build muscle').upFrom) }),
    t('infoBeginnerSettles'), t('infoBeginnerHeavier'), t('infoBeginnerForm'), t('beginnerYoung')];
  return h('div', { class: 'explained' }, h('button', { type: 'button', class: 'button wide switch', role: 'switch', 'aria-checked': String(on), onclick: () => { setBeginner(!on); refresh(); } },
    h('span', {}, t('beginner')), h('span', {}, t(on ? 'on' : 'off'))), infoButton(t('beginner'), () => infoSheet(t('beginner'), lines())));
}

const coachBox = (text, ...buttons) => h('div', { class: 'coach', role: 'status' }, h('p', {}, text), buttons.some(Boolean) && h('div', { class: 'feels' }, buttons));
// Asks for the closest weight they have, and gives `then` what follows from it (see closest). The exercise remembers it.
const noWeight = (exercise, weight, from, then) => button(t('findNone'), () => {
  const up = easier(exercise, from, weight), words = { weight: showWeight(weight), from: showWeight(from), unit: unitName() };
  const box = h('input', { inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', onkeydown: (e) => { if (e.key === 'Enter') use(); } });
  const finish = (typed) => {
    const answer = closest(typed, weight, from, exercise);
    noteMissing(exercise, weight, answer.chose ?? from);
    save('exercises', exercise);
    closeSheet();
    then(answer);
  };
  function use() {
    const typed = toKg(parseWeight(box.value));
    if (helps(exercise) ? typed === null : !typed) { toast(t('useNumber')); box.focus(); return; }
    finish(typed);
  }
  openSheet(t('findNone'), h('label', { class: 'field' }, h('span', {}, say(exercise, 'closestAsk', words)), box), h('p', { class: 'hint' }, say(exercise, 'closestHelp')),
    button(t('closestUse'), use, 'main wide'), button(say(exercise, up ? 'closestNoneUp' : 'closestNoneDown', words), () => finish(from), 'wide'));
});
const LIGHTER_WORDS = { bar: 'lighterBar', squat: 'lighterSquat', assisted: 'lighterAssisted', bare: 'lighterBare', staff: 'lighterStaff' }; // See lighterWay in model.js.
// Where the app knows of nothing lighter, but they do.
const lighterButton = ({ weight }, then) => button(t('lighterHave'), () => {
  const words = { weight: showWeight(weight), unit: unitName() };
  const box = h('input', { inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', onkeydown: (e) => { if (e.key === 'Enter') use(); } });
  function use() {
    const typed = toKg(parseWeight(box.value));
    if (!typed || typed >= weight - 1e-6) { toast(typed ? t('lighterNot', words) : t('useNumber')); box.focus(); return; }
    closeSheet();
    then({ chose: typed });
  }
  openSheet(t('lighterHave'), h('label', { class: 'field' }, h('span', {}, t('lighterAsk', words)), box), button(t('closestUse'), use, 'main wide'));
});
// Why they stay on the same weight and do more reps.
const stayWords = (exercise, big, weight) => say(exercise, big ? 'findTooBig' : 'findNoneUp', { weight: showWeight(weight), unit: unitName() });
const FEELS = { easy: 'feelEasy', right: 'feelRight', hard: 'feelHard' };
const feelBox = (words, onFeel) => coachBox(words, Object.entries(FEELS).map(([feel, text]) => button(t(text), () => onFeel(feel))));
const TIP_SESSIONS = 3; // Tips that aren't put away stop after this many workouts.
function putAway(tip) {
  const help = beginnerNow();
  const value = { ...help, done: [...help.done, tip] };
  useBeginner(value);
  saveMeta('beginner', value);
}
const TIP_WORDS = { words: 'tipWords', breathing: 'tipBreathing', gains: 'tipGains', settled: 'tipSettled' };

// Brings what comes next into view: the message, and the set to do under it. The message's start matters most.
let spoken = null; // The exercise last ticked or answered.
function showCoach() {
  const card = [...app.querySelectorAll('.card')].find((one) => one.dataset.item === spoken);
  const said = card?.querySelector('.coach'), next = said?.classList.contains('press') ? null : card?.querySelector('.set.next');
  const bar = app.querySelector('.actions');
  if (!bar || !(said || next)) return;
  const above = (card.querySelector('.icon.point') || said || next).getBoundingClientRect().top - app.querySelector('header').getBoundingClientRect().bottom - 8;
  const below = (next || said).getBoundingClientRect().bottom + 12 - bar.getBoundingClientRect().top;
  window.scrollBy(0, Math.min(above, Math.max(0, below)));
}

// Puts what follows from the last set in the boxes that are still to do.
// Once the weight of an exercise is known (not `finding`), an answer that it was right leaves today's targets as they are, and
// any other starts looking for it again, so that next time goes by what was found.
// The reps to aim for in all but the last set, at the weight of the set they go by.
const earlyReps = (item, set) => Math.max(ruleOf(exerciseOf(item), item.label).early, warmReps(item.sets, set?.weight));
function followSet(item, exercise, finding = true) {
  const normals = item.sets.filter((s) => s.type === 'normal');
  const left = normals.filter((s) => !s.done);
  const rule = ruleOf(exercise, item.label);
  const done = normals.filter((s) => s.done);
  const next = nextStep(done, exercise, earlyReps(item, done.at(-1)));
  // While earning sets back (see growSets) the reps stay, and only something lighter that they found changes the weight.
  if (item.build) {
    if (next.change === 'down') left.forEach((set) => { set.weight = next.weight; });
    return;
  }
  if (!finding && !item.find) {
    if (next.change === 'right') return;
    item.find = 'on';
  }
  left.forEach((set, i) => {
    takeGoal(set, { weight: next.weight, reps: next.reps || Math.max(i === left.length - 1 ? rule.aim : rule.early, warmReps(item.sets, next.weight)) });
    delete set.typed;
  });
}

// After a set is ticked, or its reps corrected: where the reps say enough, there is no question. The first two times that
// a weight was too heavy, it also says not to worry.
const CALM_TIMES = 2;
const FOLLOWS = ['none', 'big', 'chose', 'over', 'judged', 'calm']; // What is kept with an answer, and goes when it changes.
function judgeSet(item, set, afterWarm, finding) {
  const exercise = exerciseOf(item);
  const same = item.sets.filter((s) => s.type === set.type && s.done);
  if (same.at(-1) !== set) return;
  // The last set of all isn't asked about, but not one rep says enough by itself.
  if (set.type === 'normal' && !item.sets.some((s) => s.type === 'normal' && !s.done)) {
    if (set.reps === 0) Object.assign(set, { feel: 'hard', judged: true });
    else if (set.judged) { delete set.feel; delete set.judged; }
    return;
  }
  if (set.type === 'warmup' && item.sets.some((s) => s.type === 'normal' && s.done)) return;
  for (const key of ['feel', ...FOLLOWS]) delete set[key];
  judge(same, earlyReps(item, set));
  if (!set.judged) return;
  if (set.type === 'warmup') { afterWarm(); return; }
  const calmed = data.sessions.filter((s) => s.startedAt >= beginnerNow().since).flatMap((s) => s.items).flatMap((i) => i.sets).filter((s) => s.calm).length;
  if (set.feel === 'hard' && calmed < CALM_TIMES) set.calm = true;
  followSet(item, exercise, finding);
}

// A new lifter's very first exercise is a guided one: only the next thing to do can be pressed, until its last set is ticked.
// Returns that exercise, or null. It is worked out from what is saved, so it carries on after the app was closed.
const GUIDE = 'guide'; // Among the tips that are done, once it's over.
const untouched = (items) => !items.some((i) => i.sets.some((s) => s.done));
function guidedItem(session) {
  const help = beginnerNow();
  // Swapping it part way leaves the ticked sets behind in an item of their own, before the one to go on with.
  const at = session.items.findIndex((i) => i.sets.some((s) => s.type === 'normal' && !s.done)), item = session.items[at];
  if (!help || help.done.includes(GUIDE) || beginnerSessions(data.sessions) || session.startedAt < help.since) return null;
  if (!item || item.label !== 'Build muscle' || !untouched(session.items.slice(at + 1))) return null;
  const { advice } = planFor(historyOf(data.sessions, item), exerciseOf(item), item.label, item.sets) || {};
  return advice?.change === 'find' && !advice.again ? item : null;
}
let guidedNow = null; // The exercise that just ended it.
const justGuided = (session, item) => guidedNow === item.id && untouched(session.items.slice(session.items.indexOf(item) + 1));
// What each set allows meanwhile: 'open' is the one to do now, and the ones after it are 'locked'. Sets that are done can
// still be corrected, but only the latest can be unticked ('last'), so that the steps stay in order.
function guidedSteps({ sets }, press) {
  const latest = sets.findLastIndex((s) => s.done);
  const next = sets.find((s) => !s.done && s.type === 'warmup' && !sets.some((n) => n.type === 'normal' && n.done)) || sets.find((s) => !s.done && s.type === 'normal');
  return sets.map((s, i) => (s.done ? (i === latest ? 'last' : 'done') : i < latest || (s === next && !press) ? 'open' : 'locked'));
}
// Points back at the message when something locked is tapped. A locked part takes no taps itself, so this goes by its place.
function pointAtGuide(event) {
  const { clientX: x, clientY: y } = event;
  const locked = [...app.querySelectorAll('main [inert]')].some((part) => { const b = part.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom; });
  const box = locked && !event.target.closest('button, input, textarea') && app.querySelector('.coach');
  if (!box) return;
  box.scrollIntoView({ block: 'center' });
  box.classList.remove('nudge');
  void box.offsetWidth; // Starts the movement again.
  box.classList.add('nudge');
}

// The one thing to say on this exercise now: { box, at, press }, where `at` is the set it belongs under, or null for the top of
// the card, `asks` that it asks how that set felt, `timer` that it is about the rest timer, `swap` that it offers another exercise: by pointing at the ⋯ button, or with a button of its own where that one is too far up, and `press` means that one of its buttons comes before anything else.
function coach(session, item, exercise, plan, asks, guided, rated, swapTo) {
  const advice = plan?.advice;
  const help = beginnerNow();
  if (!help) return null;
  const normals = item.sets.filter((s) => s.type === 'normal');
  const done = normals.filter((s) => s.done), left = normals.filter((s) => !s.done);
  const redraw = () => { spoken = item.id; save('sessions', session); refresh(); showCoach(); };
  const current = session.items.find((i) => i.sets.some((s) => s.type === 'normal' && !s.done)) === item || (done.length > 0 && left.length > 0);
  const fresh = (tip) => current && !help.done.includes(tip) && beginnerSessions(data.sessions) < TIP_SESSIONS;
  // Where another message waits behind the tip, its button is a step forward and stands out, or people wouldn't press it.
  const tip = (name, words = TIP_WORDS[name], onward = null) => coachBox(t(words), button(t(onward || 'gotIt'), () => {
    putAway(name);
    spoken = item.id;
    refresh();
    showCoach();
  }, onward ? 'main' : ''));
  const careful = !safeToFail(exercise);
  const atBar = (set) => Boolean(emptyBar(exercise) && set.weight && set.weight <= emptyBar(exercise) + 1e-6);
  const atWeight = (set) => ({ weight: showWeight(set.weight), unit: unitName() });
  // Too heavy, with probably nothing lighter: what to do instead, which is only said once in the warm-ups and once in the main sets, and ways to do it.
  const lighter = (set, sofar, then) => {
    const { way, swap, weight } = lighterWay(exercise, set.weight);
    const other = swap && (data.exercises.find((e) => !e.archived && e.drawing === swap) || builtIn(swap));
    const first = sofar.filter((s) => s.type === set.type && s.feel === 'hard' && s.weight === set.weight).length < 2;
    return {
      words: first && [set.weight && say(exercise, 'lightest', atWeight(set)), way && t(LIGHTER_WORDS[way], { weight: showWeight(weight), unit: unitName() }), other && t(exercise.equipment === 'Bodyweight' ? 'lighterVersion' : 'lighterSwap', { name: other.name })].filter(Boolean).join(' '),
      buttons: [set.weight && !set.none && !helps(exercise) && lighterButton(set, then), other && button(t('swapTo', { name: other.name }), () => swapTo(keep(other)))],
    };
  };
  // With a main weight to go by, the warm-ups come first, before anything else is said.
  const main = item.label === 'Build muscle' && exercise.equipment !== 'Bodyweight' && !done.length && left.length > 0 && mainWeight(plan);
  if (main) {
    const warmups = item.sets.filter((s) => s.type === 'warmup');
    const last = warmups.filter((s) => s.done).at(-1), next = warmups.find((s) => !s.done);
    if (asks && last && !last.feel) return { box: feelBox(t('findWarmupFeel'), (value) => { last.feel = value; recheckWarmup(item, exercise, plan); restAfter(session, last); redraw(); }), at: last, press: true, asks: true };
    if (next?.weight) {
      const words = say(exercise, last ? 'warmNext' : 'warmStart', { weight: showWeight(next.weight), unit: unitName(), reps: repsText(next.reps) });
      return { box: coachBox(last ? [last.feel === 'easy' && t('warmEasy'), words].filter(Boolean).join(' ') : [h('strong', {}, t('warmFirst')), ' ', words]), at: last ? next : null, first: true };
    }
    if (asks && warmups.some((s) => s.feel === 'hard') && easier(exercise, left[0].weight, main)) return { box: coachBox(say(exercise, 'findDown', { weight: showWeight(left[0].weight), unit: unitName() })), at: left[0] };
  }
  const finding = advice?.change === 'find';
  if (!finding) {
    if (rated && done.length) return afterSet();
    if (!left.length) return null;
    if (!done.length) {
      const name = current && item.label === 'Build muscle' && settled(historyOf(data.sessions, item), exercise) === 'now' && !help.done.includes('settled') ? 'settled'
        : ['two', 'every'].includes(advice?.change) && fresh('gains') ? 'gains' : fresh('breathing') ? 'breathing' : null;
      return name && { box: tip(name), at: null };
    }
    return left.length === 1 && item.label === 'Build muscle' && fresh('form') ? { box: tip('form', careful ? 'tipFormCareful' : 'tipForm'), at: left[0] } : null;
  }
  if (!done.length) {
    const shown = readyMade(exercise.drawing) || exercise.description || imagesOf(exercise.id).length;
    const warmups = item.sets.filter((s) => s.type === 'warmup');
    const warm = warmups.filter((s) => s.done).length;
    if (shown && !item.looked && !advice.again && !warm) {
      const looked = () => { item.looked = true; redraw(); };
      return { box: coachBox(t('findLook'), !guided && button(t('notNow'), looked, 'quiet'), button(t('findShow'), () => { looked(); showExercise(exercise, choiceOf(item), undefined, true); }, 'main')), at: null, press: true };
    }
    if (!warm && fresh('words')) return { box: tip('words', 'tipWords', 'tipStart'), at: null, press: true };
    if (advice.weight !== null) {
      const before = lastTime(historyOf(data.sessions, item), exercise.id, item.label).sets.filter((s) => s.type === 'normal');
      const stay = nextTry([{ ...before.at(-1), none: true }], stepsOf(exercise), ruleOf(exercise, item.label).early);
      const same = before.at(-1).weight === advice.weight;
      if (item.stay) return { box: coachBox(stay.change === 'more' ? `${stayWords(exercise, item.stay === 'big', before.at(-1).weight)} ${t('findAim', { reps: repsText(stay.reps) })}` : t('findFewer', { reps: repsText(stay.reps) })), at: null };
      const none = !same && !item.chose && noWeight(exercise, advice.weight, before.at(-1).weight, ({ chose, over, big }) => {
        if (chose !== undefined) item.chose = { weight: chose, over }; else item.stay = big ? 'big' : 'none';
        left.forEach((set) => { takeGoal(set, chose !== undefined ? { weight: chose, reps: set.reps } : stay); delete set.typed; });
        redraw();
      });
      return { box: coachBox([say(exercise, 'findAgain', { weight: showWeight(item.chose?.weight ?? advice.weight), unit: unitName() }), item.chose?.over && say(exercise, 'findOver')].filter(Boolean).join(' '), none), at: null };
    }
    const step = { reps: repsText(ruleOf(exercise, item.label).early), n: normals.length, unit: unitName() };
    if (!warm && warmups.length) {
      const bar = atBar(warmups[0]);
      // The full explanation comes once, in the guided exercise.
      const lines = [bar && !choiceOf(item) ? t('findWarmupBar', atWeight(warmups[0])) : t(guided ? 'findWarmupGuide' : 'findWarmup'), guided && t('findWarmupRange'), helps(exercise) && warmups[0].weight !== null && t('helpGuess', atWeight(warmups[0])), bar && t('barTooHeavy')].filter(Boolean);
      return { box: coachBox(lines.flatMap((line, i) => (i ? [h('br'), h('br'), line] : [line]))), at: null, swap: bar };
    }
    const last = warmups.filter((s) => s.done).at(-1);
    if (last && !last.feel) {
      return { box: feelBox(t('findWarmupFeel'), (value) => { last.feel = value; followWarmup(item, exercise); restAfter(session, last); redraw(); }), at: last, press: true, asks: true };
    }
    // The first rest: what is counting down there. The timer itself flashes meanwhile.
    if (last && restSettings().auto && fresh('timer')) return { box: tip('timer', 'tipTimer', 'tipNext'), at: last, press: true, timer: true };
    const more = moreWarmup(item, exercise);
    if (more) {
      return { box: coachBox(say(exercise, 'findHeavier', { weight: showWeight(more.weight), unit: unitName() }), button(t('notNow'), () => { item.warmEnough = true; redraw(); }, 'quiet'),
        button(t('findHeavierYes'), () => { addHeavier(item, exercise); redraw(); }, 'main')), at: last, press: true };
    }
    const next = warmups.find((s) => !s.done);
    if (next && fresh('breathing')) return { box: tip('breathing', 'tipBreathing', 'tipNext'), at: guided ? last : next, press: true };
    const { weight } = next || left[0];
    const change = next && last?.weight && weight !== null ? (last.feel === 'easy' && easier(exercise, last.weight, weight) && warm === 1 ? 'findWarmupUp' : last.feel === 'hard' && easier(exercise, weight, last.weight) ? 'findWarmupDown' : null) : null;
    const level = !next && last && warmReps(item.sets, weight) > ruleOf(exercise, item.label).early;
    const words = level ? say(exercise, 'findFirstSame', { ...step, weight: showWeight(weight), reps: repsText(left[0].reps) }) : next ? say(exercise, change || (weight !== null ? 'findWarmupNext' : 'findWarmupMore'), { ...step, weight: showWeight(weight) })
      : say(exercise, weight !== null ? (last?.feel === 'hard' ? 'findFirstHard' : 'findFirst') : exercise.equipment === 'Bodyweight' ? 'findStartBare' : 'findStart', { ...step, weight: showWeight(weight) });
    // Without that weight, it stays on the one they just had.
    const none = last?.feel && weight !== null && weight !== last.weight && last.chose === undefined && noWeight(exercise, weight, last.weight, (answer) => { Object.assign(last, answer); followWarmup(item, exercise); redraw(); });
    const stuck = last?.feel === 'hard' && weight === last.weight && lighter(last, warmups.filter((s) => s.done), (answer) => { Object.assign(last, answer); followWarmup(item, exercise); redraw(); });
    // The first time only, as later there is a main weight to go by.
    const said = !next && last && [last.feel !== 'hard' ? t('warmGood') : easier(exercise, weight, last.weight) && say(exercise, 'warmHeavy'), warmupsMove() && t('warmNextTime')].filter(Boolean).join(' ');
    const lines = [last?.big && stayWords(exercise, true, last.weight), words, last?.chose !== undefined && last.over && say(exercise, 'findOver')];
    return { box: coachBox([said && [said, h('br'), h('br')], lines.filter(Boolean).join(' '), stuck && stuck.words && [h('br'), h('br'), stuck.words]], none, ...(stuck ? stuck.buttons : [])), at: next || (last ? left[0] : null) };
  }
  return afterSet();

  // What follows a main set: the question how it felt, and then what that changes.
  function afterSet() {
    const last = done.at(-1);
    const { downBelow } = ruleOf(exercise, item.label), early = earlyReps(item, last);
    if (!left.length) {
      if (item.build && normals.length < item.build) return { box: coachBox(t('buildEnd', { reps: repsText(early) })), at: last };
      // The next session starts a step lighter after this (see suggest), or with fewer sets where there is nothing lighter.
      const then = last.reps < downBelow && planFor([{ ...session, finishedAt: session.startedAt, items: [{ ...item, find: finding || item.find ? 'done' : undefined }] }], exercise, item.label, item.sets);
      const fewer = then && then.advice.change === 'build', tired = done.length > 1 && last.weight !== null && then && easier(exercise, then.goals[0].weight, last.weight);
      if (!finding) return fewer ? { box: coachBox(say(exercise, 'findDoneBuild')), at: last } : null;
      return { box: coachBox([say(exercise, fewer ? 'findDoneBuild' : tired ? 'findDoneTired' : 'findDone'), justGuided(session, item) && [h('br'), h('br'), t('guideDone')]]), at: last };
    }
    const answer = (value) => { Object.assign(last, value); followSet(item, exercise, finding); if (value.feel) restAfter(session, last); redraw(); };
    if (!last.feel) {
      const off = !finding && done.length === 1 && beginnerSessions(data.sessions) < TIP_SESSIONS && t('feelOff');
      return { box: feelBox([t(done.length > 1 ? 'findFeel' : 'findFeelFirst'), off].filter(Boolean).join(' '), (feel) => answer({ feel })), at: last, press: true, asks: true };
    }
    const { change, weight, reps, over, none } = nextStep(done, exercise, early);
    const before = done.at(-2);
    const stuck = change === 'fewer' && lighter(last, item.sets.filter((s) => s.done), answer);
    if (item.build) {
      const more = left[0].earned && t(last.weight ? 'buildMore' : 'buildMoreBare', { done: repsText(last.reps), reps: repsText(left[0].reps) });
      const lines = [change === 'down' && say(exercise, 'findDown', atWeight({ weight })), more || (change !== 'down' && t('buildSame', { reps: repsText(left[0].reps) })), stuck && stuck.words];
      return { box: coachBox(lines.filter(Boolean).join(' '), ...(stuck ? stuck.buttons : [])), at: left[0] };
    }
    const down = done.length > 2 ? 'findDownTired' : !last.judged ? 'findDown' : before?.feel === 'easy' && easier(exercise, before.weight, last.weight) ? 'judgedJump' : 'judgedHeavy';
    const stays = change === 'more' && (last.none || none) && stayWords(exercise, last.big, last.weight);
    const line = stays ? `${stays} ${t('findAim', { reps: repsText(reps) })}` : say(exercise, { up: last.judged ? 'judgedLight' : 'findUp', down, more: 'findMore', fewer: 'findFewer', right: left[0].weight === last.weight ? 'findRight' : 'findRightNext' }[change],
      { weight: showWeight(change === 'right' ? left[0].weight : weight), unit: unitName(), reps: repsText(reps), aim: repsText(early), done: repsText(last.reps) });
    const words = [line, over && say(exercise, 'findOver'), stuck && stuck.words, last.calm && t('judgedCalm')].filter(Boolean).join(' ');
    // The last set's target can be another weight than the ones before it.
    const ending = left.length === 1 && change !== 'fewer' && t(careful ? 'findLastCareful' : 'findLast');
    const opening = !ending ? words : change === 'right' ? left[0].weight !== last.weight && words : change === 'more' ? stays || t('findSame') : words;
    return { box: coachBox([opening, ending].filter(Boolean).join(' '), ['up', 'down'].includes(change) && last.chose === undefined && noWeight(exercise, weight, last.weight, answer), ...(stuck ? stuck.buttons : [])), at: left[0] };
  }
}

// ---------- Recovery map ----------

const recoveryDays = () => { const saved = savedMeta('recovery'); return isRecovery(saved) ? saved : RECOVERY; };
const recovering = () => recoveryNow(data.sessions, data.exercises, (e) => readyMade(e.drawing)?.movement.works || roughWorks(e.muscles), recoveryDays());
const daysText = (n) => t('days', { n });
const muscleLink = (name, onPick) => h('button', { type: 'button', class: 'link muscle', onclick: () => onPick(name) }, nameOf('muscles', name));
const whereText = (name) => t('muscleWhere', { name: nameOf('muscleFull', name), where: nameOf('muscleWhere', name) });
// The muscles that are fresh on the same day share a line, so that the list stays short beside the map.
// Each name is a link that shows where the muscle is.
const waitingList = (muscles, onPick) => h('dl', { class: 'waiting' }, [...new Set(muscles.map((m) => m.days))].sort((a, b) => a - b).map((days) => h('div', {},
  h('dt', {}, daysText(days)), h('dd', {}, muscles.filter((m) => m.days === days).map((m, i, all) => h('span', {},
    muscleLink(m.name, onPick), i < all.length - 1 && t('comma')))))));

// Flashes a muscle on the maps inside "root", front and back, until something else is tapped. With reduced motion it stays
// lit (style.css). "view" is what gets scrolled into sight.
let stopFlash = () => {};
let justStopped = false;
function flashMuscle(root, muscleParts, onStop, view = root) {
  stopFlash();
  const parts = [...root.querySelectorAll('[data-muscle]')].filter((path) => muscleParts.includes(path.dataset.muscle));
  parts.forEach((path) => path.classList.add('flash'));
  view.scrollIntoView({ block: 'nearest' });
  // Taps are read from the finger itself, as an iPhone may send no click for empty space. A finger that scrolls is no tap.
  let from = null;
  let dragged = false; // A finger that turned the figure may still send a click when it lifts.
  const moved = (event) => Math.hypot(event.clientX - from.clientX, event.clientY - from.clientY) >= 10;
  const listening = new AbortController();
  const listen = (type, act) => document.addEventListener(type, act, { capture: true, signal: listening.signal });
  const tapped = (event) => {
    if (event.target.closest?.('.link.muscle')) return;
    justStopped = true; // This tap only ends the flash, so on the body it doesn't also open the big one.
    setTimeout(() => { justStopped = false; }, 400);
    stopFlash();
  }; // Another name moves the flash itself.
  listen('pointerdown', (event) => { from = event; dragged = false; });
  listen('pointercancel', () => { from = null; });
  listen('pointerup', (event) => { if (!from) return; dragged = moved(event); if (!dragged) tapped(event); });
  listen('click', (event) => { if (!dragged) tapped(event); dragged = false; });
  stopFlash = () => {
    listening.abort();
    parts.forEach((path) => path.classList.remove('flash'));
    onStop();
    stopFlash = () => {};
  };
}

function recoveryPicture(levels) {
  const map = svgBox('figure map', recoveryMap(levels));
  map.firstChild.setAttribute('aria-label', t('recoveryPicture'));
  return map;
}

// The big 3D body, over the whole screen. A tapped muscle pulses and is explained below it.
let closeBody = () => {};
function openBody({ levels, days }) {
  const canvas = h('canvas', { role: 'img', 'aria-label': t('bodyPicture') });
  const about = h('div', { class: 'about-muscle', role: 'status' });
  const again = h('button', { type: 'button', class: 'back-view', hidden: true, onclick: () => { view.reset(); again.hidden = true; } }, t('resetView'));
  const stage = h('div', { class: 'body-stage', 'aria-busy': 'true' }, canvas, turnArrow(), again);
  const screen = h('dialog', { class: 'body-screen', 'aria-label': t('recovery') },
    h('div', { class: 'head' }, h('h2', { class: 'grow' }, t('recovery')), h('button', { type: 'button', class: 'icon', 'aria-label': t('close'), autofocus: true, onclick: () => closeBody() }, '✕')),
    stage, about);
  let view;
  const explain = (name) => {
    const part = name && BODY_PARTS[name];
    about.replaceChildren(...(part ? [h('h3', {}, part.name), h('p', { class: 'muted' }, t('muscleWhere', { name: part.full, where: part.where })), h('p', {}, part.does),
      h('p', { class: `ready ${days[name] ? '' : 'fresh'}` }, days[name] ? t('muscleReady', { days: daysText(days[name]) }) : t('muscleFresh'))] : [h('p', { class: 'muted' }, t('bodyHelp'))]));
  };
  explain(null);
  closeBody = () => { closeBody = () => {}; screen.close(); screen.remove(); };
  screen.addEventListener('cancel', (e) => { e.preventDefault(); closeBody(); });
  document.body.append(screen);
  screen.showModal();
  const colours = Object.fromEntries(Object.keys(BODY_PARTS).map((name) => [name, tiredness(levels[name] || 0).map((v) => v / 255)]));
  loadFigure().then(({ draw }) => { if (screen.open) view = bodyView(canvas, draw, colours, explain, (moving) => { stage.classList.toggle('turning', moving); if (moving) again.hidden = false; }, taller()); })
    .catch(() => { stage.replaceChildren(h('p', { class: 'muted' }, t('bodyFailed'))); about.replaceChildren(); })
    .finally(() => stage.removeAttribute('aria-busy'));
}

function recoveryInfo() {
  const { main, helping, comeback } = recoveryDays();
  return [t('infoRecoveryGuide'), t('infoRecoveryColour', { full: FULL }), t('infoRecoveryEffort'), t('infoRecoveryFade', { main: daysText(main), helping: daysText(helping) }),
    comeback > main && t('infoRecoveryBreak', { comeback: daysText(comeback) }), t('infoRecoveryChange')];
}
const recoveryHeading = () => h('div', { class: 'explained' }, h('h2', {}, t('recovery')), infoButton(t('recovery'), () => infoSheet(t('recovery'), recoveryInfo())));

// Fills the screen of its tab, without scrolling on most phones (style.css).
function recoveryCard() {
  const now = recovering();
  const { levels, waiting } = now;
  const map = recoveryPicture(levels);
  map.append(h('button', { type: 'button', class: 'open-body', 'aria-label': t('openBody'), onclick: () => { if (!justStopped) openBody(now); } },
    h('span', {}, drawing(DRAWINGS.expand), t('bodyShort'))));
  // The words lie over the floor under his feet while the muscle flashes, so that nothing moves.
  const words = h('p', { class: 'where', role: 'status' });
  map.append(words);
  const show = (name) => {
    flashMuscle(map, PARTS[name], () => { words.textContent = ''; });
    words.textContent = whereText(name);
  };
  return h('section', { class: 'card recovery' }, recoveryHeading(), map,
    waiting.length ? [h('h3', {}, t('stillTired')), waitingList(waiting, show)] : h('p', { class: 'muted' }, t('allFresh')));
}

function recoveryEditor() {
  const steppers = [['main', 'recoveryMain'], ['helping', 'recoveryHelping'], ['comeback', 'recoveryComeback']].map(([key, text]) => stepper(t(text), () => recoveryDays()[key],
    (by) => moveRecovery(recoveryDays(), key, by), (next) => { saveMeta('recovery', next); steppers.forEach((s) => s.show()); }));
  steppers.forEach((s) => s.show());
  return h('div', { class: 'numbers rules' }, steppers.map((s) => s.box));
}

function routineCard(routine) {
  const last = newestFirst(data.sessions).find((s) => s.finishedAt && s.templateId === routine.id);
  return swipeAway(h('section', { class: 'card' },
    h('div', {}, h('h2', {}, routine.name || t('unnamedRoutine')),
      h('p', { class: 'muted' }, last ? t('routineLastDone', { exercises: t('exercises', { n: routine.items.length }), date: showDate(last.date) }) : t('exercises', { n: routine.items.length }))),
    h('div', { class: 'pair' }, button(t('edit'), () => go(`routine/${routine.id}`)), button(t('start'), () => startWorkout(routine), 'main'))), routine.name || t('unnamedRoutine'), () => deleteRoutine(routine, refresh));
}

function startWorkout(routine) {
  if (activeSession()) { toast(t('finishFirst')); return; }
  if (!routine.items.length) { toast(t('routineEmpty')); return; }
  for (const { exerciseId, choice } of routine.items) if (choice !== undefined && choice !== (byId('exercises', exerciseId)?.choice || '')) rememberChoice(byId('exercises', exerciseId), choice);
  const session = startSession(routine, data.sessions, data.exercises);
  session.templateName ||= t('unnamedRoutine');
  data.sessions.push(session);
  save('sessions', session);
  go('workout');
}

// ---------- Routines ----------

// Making a routine is only picking exercises. Once it's saved, each exercise can be unfolded for its label, sets and numbers.
let making = null; // The id of the routine being made.
const unfolded = new Set(); // The ids of the exercises that are open.

// Its photo opens the how-to. The rest unfolds the exercise, or while the routine is being made, opens the how-to as well.
function routineHead(exercise, item, isOpen, onOpen, onMenu, look) {
  const { choices } = readyMade(exercise.drawing) || {}, choice = nextChoice(item, exercise), photo = thumbnail(exercise, choice);
  const count = (type) => item.sets.filter((s) => s.type === type).length;
  return h('div', { class: 'head' },
    h('div', { class: 'grow head opens' }, isOpen === null ? photo : photo && h('div', { class: 'photo' }, photo, h('button', { type: 'button', class: 'look', 'aria-label': t('aboutExercise', { name: exercise.name }), onclick: look })),
      h('div', { class: 'grow' }, h('h2', {}, h('button', { type: 'button', onclick: onOpen, 'aria-expanded': isOpen === null ? null : String(isOpen), 'aria-label': isOpen === null ? t('aboutExercise', { name: exercise.name }) : exercise.name }, exercise.name)),
        isOpen === false && h('p', { class: 'muted' }, choices && [choiceName(exercise, choice), t('comma')], t('routineItem', { label: nameOf('labels', item.label), warmups: t('warmups', { n: count('warmup') }), sets: t('sets', { n: count('normal') + count('drop') }) }))),
      isOpen !== null && h('span', { class: `fold ${isOpen ? 'open' : ''}` }, drawing(DRAWINGS.down))),
    h('button', { type: 'button', class: 'icon', 'aria-label': t('optionsFor', { name: exercise.name }), onclick: onMenu }, '⋯'));
}

function createRoutine() {
  const routine = { id: newId(), name: '', items: [], createdAt: new Date().toISOString() };
  data.templates.push(routine);
  save('templates', routine);
  making = routine.id;
  go(`routine/${routine.id}`);
}

// For someone with nothing yet: one tap adds a small routine, a barbell, a dumbbell and a machine.
const STARTER = ['barbell-bench-press', 'dumbbell-lateral-raise', 'machine-leg-press'];
function addStarter() {
  const items = STARTER.map((key) => newItem(keep(builtIn(key))));
  const routine = { id: newId(), name: t('starterRoutine'), items, createdAt: new Date().toISOString() };
  data.templates.push(routine);
  save('templates', routine);
  render();
}

function deleteRoutine(routine, after) {
  askFirst(t('deleteRoutineAsk'), t('deleteRoutineHelp'), t('deleteRoutine'), () => {
    data.templates = data.templates.filter((r) => r !== routine);
    quiet(store.remove('templates', routine.id));
    after();
  });
}

const newItem = (exercise) => ({ id: newId(), exerciseId: exercise.id, label: 'Build muscle', sets: defaultShape().map(({ type }) => ({ type, weight: null, reps: null })) });
function routineScreen(id) {
  const routine = byId('templates', id);
  if (!routine) return null;
  const changed = () => save('templates', routine);
  const redraw = () => { changed(); refresh(); };
  const isNew = making === id;
  const leave = () => {
    making = null;
    unfolded.clear();
    if (!routine.name && !routine.items.length) {
      data.templates = data.templates.filter((t) => t !== routine);
      quiet(store.remove('templates', id));
    }
    back('home');
  };
  const bar = subBar(isNew ? t('newRoutine') : t('editRoutine'), 'home');
  bar.querySelector('button').replaceWith(h('button', { type: 'button', class: 'icon', 'aria-label': t('back'), onclick: leave }, '‹'));

  return [
    bar,
    h('main', {},
      h('label', { class: 'field' }, h('span', {}, t('routineName')),
        h('input', { value: routine.name, placeholder: t('routineNameExample'), autocomplete: 'off', oninput: (e) => { routine.name = e.target.value.trim(); changed(); } })),
      h('p', { class: 'hint' }, t(isNew ? 'routinePick' : 'routineEditHelp'), routine.items.length > 1 && ` ${t('holdToMove')}`),
      movable(routine.items.map((item, index) => {
        const exercise = exerciseOf(item);
        const move = (by) => { routine.items.splice(index, 1); routine.items.splice(index + by, 0, item); redraw(); };
        const removeItem = () => removeFrom(routine.items, item, exercise.name, redraw);
        const relabel = () => pickLabel(item.label, (label) => { item.label = label; delete item.filled; redraw(); }, exercise);
        const { choices } = readyMade(exercise.drawing) || {}, choice = nextChoice(item, exercise);
        const choose = (to) => { item.choice = to; delete item.filled; redraw(); };
        const look = () => showExercise(exercise, choice, choose);
        const isOpen = !isNew && unfolded.has(item.id);
        const toggle = () => { if (isOpen) unfolded.delete(item.id); else unfolded.add(item.id); refresh(); };
        return swipeAway(h('section', { class: 'card', 'aria-label': exercise.name, 'data-item': item.id },
          routineHead(exercise, item, isNew ? null : isOpen, isNew ? look : toggle, () => openSheet(exercise.name,
            index > 0 && button(t('moveUp'), () => move(-1), 'wide'),
            index < routine.items.length - 1 && button(t('moveDown'), () => move(1), 'wide'),
            !isNew && [button(t('howTo'), look, 'wide'), button(t('changeLabel'), relabel, 'wide'), suggestionSwitch(exercise, item.label, refresh)],
            button(t('swapExercise'), () => pickExercise(t('swapFor'), (e) => { item.exerciseId = e.id; delete item.choice; delete item.filled; item.sets.forEach((s) => { s.weight = null; s.reps = null; }); redraw(); }, exercise), 'wide'),
            button(t('editExercise'), () => { closeSheet(); go(`exercise/${exercise.id}`); }, 'wide'),
            button(t('removeFromRoutine'), removeItem, 'danger wide')), look),
          isOpen && [
            permanentNotes(exercise, look),
            h('button', { type: 'button', class: 'button wide whole', 'aria-label': t('changeLabelFrom', { name: nameOf('labels', item.label) }), onclick: relabel },
              h('span', {}, t('label')), h('span', { class: 'value' }, nameOf('labels', item.label), drawing(DRAWINGS.down))),
            choices && h('button', { type: 'button', class: 'button wide whole', 'aria-label': changeChoiceName(exercise, choice), onclick: () => pickChoice(exercise, choice, choose) },
              h('span', {}, nameOf('equipment', exercise.equipment)), h('span', { class: 'value' }, choiceName(exercise, choice), drawing(DRAWINGS.down))),
            h('p', { class: 'hint' }, t('routineNumbersHelp', { unit: unitName() })),
            h('div', { class: 'sets plain' }, setHeadings(), item.sets.map((set, i) => setRow({ item, index: i, changed, redraw, autofill: autofillOn() }))),
            addSetButtons(
              () => { addWarmup(item.sets, { type: 'warmup', weight: null, reps: null }); redraw(); },
              () => { item.sets.push({ type: 'normal', weight: null, reps: null }); redraw(); })]), exercise.name, removeItem, CARD_ROWS);
      }), routine.items, redraw),
      button(t('addExercise'), () => pickExercises((exercises) => {
        routine.items.push(...exercises.map(newItem));
        redraw();
      }), 'wide'),
      !isNew && routine.items.length > 0 && button(t('duplicateRoutine'), () => {
        const copy = copyTemplate(routine);
        data.templates.push(copy);
        save('templates', copy);
        goInstead(`routine/${copy.id}`);
        toast(t('isCopy'));
      }, 'wide'),
      button(t('deleteRoutine'), () => deleteRoutine(routine, () => back('home')), 'danger wide')),
    h('div', { class: 'actions' }, button(t('saveRoutine'), () => {
      if (!routine.name) { toast(t('nameRoutine')); app.querySelector('.field input').focus(); return; }
      leave();
    }, 'main')),
  ];
}

// ---------- Pieces shared by routines, workouts and history ----------

// The person's own first image, or the moving drawing's still. A play mark shows there is something moving to open.
function thumbnail(exercise, choice = exercise.choice) {
  const image = imagesOf(exercise.id)[0];
  const moving = readyMade(exercise.drawing);
  if (!image && !moving) return null;
  const inside = image ? h('img', { class: 'thumb', src: image.data, alt: '' }) : stillImage(exercise.drawing, choice);
  return h('span', { class: `thumb-box ${moving ? 'moving' : ''}`, 'aria-hidden': 'true' }, inside);
}

const stillImage = (key, choice) => showStill(h('img', { class: 'thumb', alt: '' }), key, choice);

function svgBox(style, svg) {
  const box = h('span', { class: style });
  box.innerHTML = svg; // Only ever our own drawings from library.js.
  return box;
}

// What an exercise can be done with, such as a straight or an EZ bar (see "choices" in exercises.js).
const choiceName = (exercise, choice, group = 'choices') => { const { names } = readyMade(exercise.drawing)?.choices || {}; return names ? nameOf(group, names[choice] ?? names['']) : ''; };
const changeChoiceName = (exercise, choice) => t('changeChoiceFrom', { kind: nameOf('choiceKinds', readyMade(exercise.drawing).choices.kind), name: choiceName(exercise, choice) });
const choiceButtons = (exercise, choice, onPick, style) => Object.keys(readyMade(exercise.drawing).choices.names).map((to) => {
  const pick = button(choiceName(exercise, to), () => onPick(to), style);
  pick.setAttribute('aria-pressed', String(to === choice));
  return pick;
});
function pickChoice(exercise, choice, onPick) {
  openSheet(t('choiceAsk', { kind: nameOf('choiceKinds', readyMade(exercise.drawing).choices.kind) }), h('p', { class: 'muted' }, t('choiceHelp')),
    choiceButtons(exercise, choice, (to) => { closeSheet(); if (to !== choice) onPick(to); }, 'wide'));
}
// The next workout starts with the choice made last. Without a saved exercise there is nothing to remember it by yet.
function rememberChoice(exercise, choice) {
  if (choice) exercise.choice = choice; else delete exercise.choice;
  save('exercises', exercise);
}

function exerciseHead(exercise, item, onMenu, onLabel, onChoice, look) {
  const label = nameOf('labels', item.label);
  // The name's button covers the whole area (style.css), except the label, which has its own.
  return h('div', { class: 'head' },
    h('div', { class: 'grow head opens' },
      thumbnail(exercise, choiceOf(item)),
      h('div', { class: 'grow' }, h('h2', {}, h('button', { type: 'button', onclick: look, 'aria-label': t('aboutExercise', { name: exercise.name }) }, exercise.name)),
        h('div', { class: 'meta' }, h('button', { type: 'button', class: `tag ${DEFAULT_LABELS.includes(item.label) ? item.label.replace(' ', '-') : ''}`, 'aria-label': t('changeLabelFrom', { name: label }), onclick: onLabel },
          h('span', {}, label), drawing(DRAWINGS.down)), readyMade(exercise.drawing)?.choices
          ? h('button', { type: 'button', class: 'choice', 'aria-label': changeChoiceName(exercise, choiceOf(item)), onclick: onChoice }, h('span', {}, choiceName(exercise, choiceOf(item))), drawing(DRAWINGS.down))
          : h('span', {}, nameOf('equipment', exercise.equipment))))),
    h('button', { type: 'button', class: 'icon', 'aria-label': t('optionsFor', { name: exercise.name }), onclick: onMenu }, '⋯'));
}

// The exercise's own notes, always in view under its name.
function permanentNotes(exercise, look) {
  return [
    exercise.pinned && h('p', { class: 'pinned' }, exercise.pinned),
    exercise.description && h('button', { type: 'button', class: 'words short', onclick: look }, exercise.description),
  ];
}

// Whether this phone still has to be told that the figure can be turned. The app works the same if this can't be kept.
const TURNED = 'workout-app-turned';
const knowsTurning = () => { try { return Boolean(localStorage.getItem(TURNED)); } catch { return false; } };
const learnedTurning = () => { try { localStorage.setItem(TURNED, '1'); } catch { /* The hint shows again next time. */ } };
const TURN_PER_POINT = 0.011; // Radians: a swipe across the picture turns the figure most of the way round.

// The moving figure. It stops by itself when the sheet closes or shows something else.
// The curved arrow under his feet, wherever he can be turned. It fades while he turns (style.css).
function turnArrow() {
  return svgBox('turn-arrow', '<svg viewBox="0 0 140 34" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9C34 31 106 31 128 9M24 8.500 12 9l-.500 12M116 8.500 128 9l.500 12"/></svg>');
}

// The pulse of a flashing muscle, matching the one on the map (style.css): 0 is its own colour and 1 is blue.
const pulse = (time) => { const k = Math.min(1, Math.min(time % 1600, 1600 - (time % 1600)) / 480); return k * k * (3 - 2 * k); };

function movingFigure(entry) {
  const { alt } = entry.movement;
  const canvas = h('canvas', { role: 'img', style: `aspect-ratio: ${shapeOf(entry)}` });
  const hint = h('p', { class: 'turn-hint', 'aria-hidden': 'true', hidden: true }, t('dragToTurn'));
  const back = h('button', { type: 'button', class: 'back-view', hidden: true, onclick: () => { spin = 0; back.hidden = true; if (lit) lit.turn = null; repaint(); } }, t('resetView'));
  const stage = h('div', { class: 'figure turns', 'aria-busy': 'true' }, canvas, turnArrow(), hint, back);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = !calm;
  let clock = 0;
  let before = null;
  let position = 1;
  let spin = 0; // How far the figure is turned from its starting view.
  let drag = null;
  let waiting = false;
  let drawer = null; // Ready a moment after the sheet opens.
  let lit = null; // The muscles flashing blue, since when, and any turn that is bringing them into view.
  const paint = () => {
    canvas.setAttribute('aria-label', alt[Math.round(position)]);
    if (drawer) paintFigure(drawer, canvas, entry, position, spin, lit && { names: lit.names, mix: calm ? 1 : pulse(performance.now() - lit.since) });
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
  // Turns him, if need be, to show the muscles that have started to flash.
  const reveal = () => {
    const to = spinToSee(drawer, entry, position, spin, lit.names);
    if (to === spin) return;
    lit.turn = { from: spin, to, since: performance.now() };
    back.hidden = false;
  };
  const glow = (names) => {
    const mine = { names, since: performance.now(), drawn: 0 };
    lit = mine;
    const step = (now) => {
      if (lit !== mine || !sheet.open || !stage.isConnected) return;
      if (!calm || mine.turn) requestAnimationFrame(step);
      if (now - mine.drawn < 30) return;
      mine.drawn = now;
      if (mine.turn) {
        const { from, to, since } = mine.turn;
        const k = calm ? 1 : Math.min(1, (performance.now() - since) / 500);
        spin = from + (to - from) * k * k * (3 - 2 * k);
        if (k === 1) mine.turn = null;
      }
      repaint();
    };
    if (drawer) reveal();
    requestAnimationFrame(step);
    return () => { if (lit === mine) { lit = null; repaint(); } };
  };
  // Sideways drags turn the figure. Up and down still scrolls: the browser then takes over and cancels the drag.
  stage.addEventListener('pointerdown', (e) => { if (drawer && e.isPrimary && e.button === 0) drag = { x: e.clientX, y: e.clientY, spin, turning: false }; });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || !e.isPrimary) return;
    const across = e.clientX - drag.x;
    if (!drag.turning) {
      if (Math.abs(across) < 6 || Math.abs(across) < Math.abs(e.clientY - drag.y)) return;
      drag = { ...drag, x: e.clientX, spin, turning: true };
      if (lit) lit.turn = null; // The finger takes over.
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('turning');
      hint.hidden = true;
      back.hidden = false;
      learnedTurning();
      return;
    }
    spin = drag.spin + across * TURN_PER_POINT; // The side facing the person follows the finger.
    repaint();
  });
  for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, (e) => { if (e.isPrimary) { drag = null; stage.classList.remove('turning'); } });
  const play = button('', () => (playing ? pause() : resume()), 'play');
  const ends = entry.ends.map((text, end) => button(text, () => { clock = end ? 0 : AT_BOTTOM; position = end; pause(); paint(); }));
  function showState() {
    play.textContent = t(playing ? 'pause' : 'play');
    ends.forEach((b, end) => b.setAttribute('aria-pressed', String(!playing && position === end)));
  }
  function pause() { playing = false; showState(); }
  function resume() { playing = true; before = null; showState(); requestAnimationFrame(frame); }
  showState();
  const box = h('div', { class: 'moving-figure' }, stage, h('div', { class: 'three' }, play, ends));
  loadFigure().then((module) => {
    drawer = module;
    if (lit) reveal();
    paint();
    hint.hidden = knowsTurning();
    if (playing) requestAnimationFrame(frame);
  }).catch(() => {
    box.replaceChildren(h('p', { class: 'muted' }, t('noPicture', { start: alt[0], end: alt[1] })));
  }).finally(() => stage.removeAttribute('aria-busy'));
  return { box, stage, glow };
}

function howTo(entry, groups, where) {
  const map = svgBox('figure map', musclePicture(entry));
  map.firstChild.setAttribute('aria-label', t('muscleMap'));
  return [
    h('h3', {}, t('howTo')),
    entry.warning && h('p', { class: 'warning' }, h('b', {}, t('warning')), ' ', entry.warning),
    h('ol', { class: 'steps' }, entry.steps.map((step) => h('li', {}, step))),
    h('h3', {}, t('muscles')),
    map,
    h('div', { class: 'names' }, groups.map(([label, links]) => h('p', { class: `key ${label === 'mainMuscles' ? 'main' : 'helping'}` }, h('b', {}, t(label)), links))),
    where,
  ];
}

// "onChoice" takes a choice made here to where the exercise was opened from. On the Exercises tab it is only remembered.
function showExercise(exercise, choice = exercise.choice || '', onChoice = (to) => { rememberChoice(keep(exercise), to); refresh(); }, teach = false, preview = null) {
  const images = imagesOf(exercise.id);
  const moving = readyMade(exercise.drawing, choice);
  const figure = moving && movingFigure(moving);
  // Each muscle's name flashes it on the figure and the map, with its full name underneath.
  // They are listed twice, by the figure and by the map, and each list scrolls to its own picture.
  const where = h('p', { class: 'where', role: 'status' }), whereBelow = h('p', { class: 'where', role: 'status' });
  const show = (muscle, below) => {
    let fade = () => {};
    const place = below ? whereBelow : where;
    flashMuscle(sheet, muscle.parts, () => { fade(); place.textContent = ''; }, below ? sheet.querySelector('.figure.map') : figure.stage);
    fade = figure.glow(muscle.parts);
    place.textContent = muscle.where;
  };
  // Main muscles and helping ones on a line each. With a moving picture, each name is a link that shows where it is.
  const linesFor = (below) => (moving
    ? [['mainMuscles', 'main'], ['helpingMuscles', 'help']].map(([label, role]) => [label, [...shownMuscles(exercise).flatMap((name) => namedParts(name, moving.movement.works, role)), ...looseParts(moving.movement.works, role)]
      .map((muscle) => h('button', { type: 'button', class: 'link muscle', onclick: () => show(muscle, below) }, muscle.label, muscle.most && h('span', { class: 'most' }, t('worksMost'))))]).filter(([, links]) => links.length)
    : muscleGroups(exercise).map(([label, muscles]) => [label, muscles.map((name) => nameOf('muscles', name))])).map(([label, muscles]) => [label, muscles.map((muscle, i) => [i > 0 && t('comma'), muscle])]);
  const groups = linesFor(false).map(([label, links]) => h('p', {}, h('b', {}, t(label)), links));
  const names = [h('p', { class: 'muted' }, nameOf('equipment', exercise.equipment)), h('div', { class: 'muted names' }, groups), moving && Boolean(beginnerNow()) && h('p', { class: 'hint tap-muscle' }, t('tapMuscle')), where];
  openSheet(exercise.name,
    names,
    exercise.pinned && h('p', { class: 'pinned' }, exercise.pinned),
    moving?.choices && h('div', { class: 'choices', role: 'group', 'aria-label': t('choiceAsk', { kind: nameOf('choiceKinds', moving.choices.kind) }) }, choiceButtons(exercise, choice, (to) => {
      if (to !== choice && onChoice(to) !== false) showExercise(exercise.id || preview ? exercise : keep(exercise), to, onChoice, teach, preview);
    })),
    figure?.box,
    exercise.description && h('p', { class: 'words' }, exercise.description),
    images.map((image, i) => h('img', { class: 'full', src: image.data, alt: t('imageOf', { name: exercise.name, n: i + 1 }) })),
    moving && howTo(moving, linesFor(true), whereBelow),
    preview ? h('div', { class: 'add-picked' }, button(preview.action, preview.act, 'main wide')) : !teach && button(t('editExercise'), () => { closeSheet(); go(`exercise/${keep(exercise).id}`); }, 'wide'));
  if (teach && moving) readFirst(sheet.querySelector('.steps'));
  if (preview) beneath = preview.back;
}

// Looks at an exercise from a list to pick from. Closing it, or its button, goes back to the same place in that list.
function previewExercise(exercise, action, onAct) {
  const list = sheet.firstChild, at = sheet.scrollTop, from = document.activeElement;
  const back = () => { beneath = null; sheet.replaceChildren(list); sheet.scrollTop = at; from?.focus({ preventScroll: true }); };
  // A built-in one is only saved once it is really added, and takes the choice along then.
  const choose = (to) => { if (exercise.id) rememberChoice(exercise, to); else if (to) exercise.choice = to; else delete exercise.choice; };
  showExercise(exercise, undefined, choose, false, { action, act: () => { back(); onAct(); }, back });
}

// In a workout, a number someone typed stays when the label changes. Sets in routines have no `done`.
const markTyped = (set, key, typed) => { if (set.done !== undefined) { set.typed = { ...set.typed, [key]: typed }; if (key === 'reps') delete set.usual; } };

function amountBox(set, key, name, onChange, fill, onLeave) {
  let spread = fill?.();
  const isWeight = key === 'weight';
  const parse = isWeight ? (text) => toKg(parseWeight(text)) : parseReps;
  const show = isWeight ? showWeight : showNumber;
  return h('div', { class: 'amount' }, h('input', {
    inputmode: isWeight ? 'decimal' : 'numeric', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': isWeight ? t('weightBox', { name, unit: unitName() }) : t('repsBox', { name }),
    placeholder: '–', value: show(set[key]),
    onfocus: (e) => setTimeout(() => e.target.select()),
    onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
    oninput: (e) => {
      const text = e.target.value.trim();
      set[key] = parse(text);
      markTyped(set, key, text !== '');
      e.target.setAttribute('aria-invalid', String(text !== '' && set[key] === null));
      spread?.();
      onChange();
    },
    onblur: (e) => {
      spread = fill?.();
      if (e.target.value.trim() && set[key] === null) toast(t(isWeight ? 'useNumber' : 'useWholeNumber'));
      else e.target.value = show(set[key]);
      if (onLeave) onLeave();
    },
  }));
}

const setHeadings = () => h('div', { class: 'set headings', 'aria-hidden': 'true' }, h('span', {}, t('setHeading')), h('span', {}, unitName()), h('span', {}, t('repsHeading')));

const suggestionSwitch = (exercise, label, redraw) => {
  const on = suggestsFor(exercise, label);
  return button(t(on ? 'suggestionsOff' : 'suggestionsOn', { label: nameOf('labels', label) }), () => {
    switchSuggestions(exercise, label);
    save('exercises', exercise);
    redraw();
    toast(t(!on ? 'nowSuggests' : hasShare(label) ? 'nowMaintains' : 'nowRepeats', { label: nameOf('labels', label) }));
  }, 'wide');
};

function suggestionText({ change, reps, aim, position, weight, weights, from }, label, exercise, choice) {
  if (change === 'start' && from !== undefined) return t('suggestFirstChoice', { name: choiceName(exercise, choice, 'choicesInside'), other: choiceName(exercise, from, 'choicesInside'), weight: showWeight(weight), unit: unitName() });
  if (change === 'start') return say(exercise, 'suggestStart', { label: nameOf('labels', label), other: otherRule(label), weight: showWeight(weight), unit: unitName() });
  if (change === 'level') return say(exercise, 'suggestLevel', { weight: showWeight(weights[0]), unit: unitName(), aim });
  const key = { up: 'suggestUp', two: 'suggestTwo', every: 'suggestEvery', down: 'suggestDown', same: 'suggestSame', sameNoWeight: 'suggestSameNoWeight', beat: 'suggestBeat', more: 'suggestMore', build: exercise.equipment === 'Bodyweight' && !weight ? 'helpBuild' : 'suggestBuild' }[change];
  return say(exercise, key, { n: reps, set: position + 1, weight: showWeight(weight), unit: unitName(), aim });
}

// Today's target for one set. A tap puts it back in the boxes after they have been typed over.
function targetButton(set, { weight, reps }, name, apply) {
  const text = showSet({ weight: weight || null, reps });
  return h('button', { type: 'button', class: 'target', 'aria-label': t('targetFor', { name, set: text }), onclick: () => {
    if (set.done) return;
    if (weight !== null) set.weight = weight;
    set.reps = reps;
    delete set.typed;
    apply();
  } }, t('target', { set: text }));
}

const addSetButtons = (warmup, main) => h('div', { class: 'add-sets' }, button(t('addWarmup'), warmup, 'warm'), button(t('addSet'), main));

// The answer kept with a set. During a workout a tap corrects it, and `answered` then works out what follows.
function feltLabel(set, name, answered) {
  if (!set.done || !FEELS[set.feel]) return null;
  const text = t(FEELS[set.feel]);
  if (!answered) return h('span', { class: 'felt' }, text);
  return h('button', { type: 'button', class: 'felt', 'aria-label': t('feltAs', { name, feel: text }), onclick: () => openSheet(t('feltAsk', { name }),
    Object.entries(FEELS).map(([feel, words]) => button(marked(t(words), feel === set.feel), () => { closeSheet(); if (feel !== set.feel) answered(set, feel); }, 'wide'))) }, text);
}

// One set. During a workout `tick` is called when a set is ticked or unticked, `last` shows last session's
// numbers and `target` is what to aim for today.
function setRow({ item, index, changed, redraw, tick, last, target, autofill, corrected, answered, step, next }) {
  const { sets } = item;
  const set = sets[index];
  const number = sets.slice(0, index + 1).filter((s) => s.type === set.type).length;
  const name = t({ normal: 'setNumber', warmup: 'warmupNumber', drop: 'dropNumber' }[set.type], { n: number });
  const short = { normal: [number], warmup: [t('warmupLetter'), h('small', {}, t('warmupShort'))], drop: [t('dropLetter'), h('small', {}, t('dropShort'))] }[set.type];
  const match = matchingSet(last, sets, index);
  const fill = (key) => (autofill ? () => {
    const run = filler(item, set, key);
    return () => run().forEach((other) => {
      markTyped(other, key, set[key] !== null);
      [...row.parentElement.children].filter((one) => one.show)[sets.indexOf(other)].show(key);
    });
  } : null);
  const removeSet = () => removeFrom(sets, set, name, redraw);
  let asked = false;
  let repsBefore = set.reps;
  const weightBox = amountBox(set, 'weight', name, changed, fill('weight'));
  const row = h('div', { class: `set ${set.type}${step === 'open' ? ' now' : ''}${next ? ' next' : ''}`, role: 'group', inert: step === 'locked', 'aria-label': name },
    h('button', { type: 'button', class: `kind ${set.type}`, 'aria-label': t('changeSet', { name }), onclick: () => openSheet(name,
      SET_TYPES.map((type) => explained(button(marked(nameOf('setTypes', type), type === set.type), () => { set.type = type; redraw(); }, 'wide'),
        nameOf('setTypes', type), [t({ normal: 'infoNormal', warmup: 'infoWarmup', drop: 'infoDrop' }[type])])),
      button(t('removeSet'), removeSet, 'danger wide')) }, short),
    weightBox,
    amountBox(set, 'reps', name, () => {
      if (tick && set.done && set.reps === null) { set.done = false; row.querySelector('.tick').setAttribute('aria-pressed', 'false'); tick(set); }
      changed();
    }, fill('reps'), corrected && (() => { if (set.done && set.reps !== repsBefore) { repsBefore = set.reps; corrected(set); } })),
    tick && h('button', { type: 'button', class: 'tick', 'aria-pressed': String(set.done), 'aria-label': t('setDone', { name }), onclick: (e) => {
      if (!set.done && set.reps === null) { toast(t('repsFirst')); row.querySelectorAll('input')[1].focus(); return; }
      if (!set.done && set.usual && set.type !== 'warmup' && set.weight === null && !asked) { asked = true; toast(t('weightFirst')); row.querySelectorAll('input')[0].focus(); return; }
      set.done = !set.done;
      e.currentTarget.setAttribute('aria-pressed', String(set.done));
      document.activeElement?.blur?.();
      tick(set);
      changed();
    } }, drawing(DRAWINGS.tick)),
    tick && h('div', { class: 'previous' },
      target && targetButton(set, target, name, () => { row.show('weight'); row.show('reps'); changed(); }),
      h('span', {}, match ? t('lastTime', { set: showSet(match) }) : t(last ? 'notLastTime' : 'noEarlier')), feltLabel(set, name, answered)),
    !tick && set.feel && h('div', { class: 'previous' }, feltLabel(set, name)));
  // Puts a number filled in from above into this row's box.
  row.show = (key) => {
    const box = row.querySelectorAll('input')[key === 'weight' ? 0 : 1];
    box.value = key === 'weight' ? showWeight(set[key]) : showNumber(set[key]);
    box.removeAttribute('aria-invalid');
  };
  if (!step) return swipeAway(row, name, removeSet);
  row.querySelector('.kind').inert = true;
  if (step === 'done') row.querySelector('.tick').inert = true;
  return row;
}

const autofillOn = () => savedMeta('autofill') !== false;

// Only how weights are typed and shown. Everything saved stays in kg (see model.js).
function unitChoice() {
  const choose = (unit) => {
    if (unit === unitNow()) return;
    saveMeta('unit', unit);
    useUnit(unit);
    refresh();
  };
  return h('div', { class: 'units', role: 'group', 'aria-label': t('weightUnit') }, h('span', {}, t('weightUnit')),
    UNITS.map((unit) => h('button', { type: 'button', class: 'button', 'aria-pressed': String(unit === unitNow()), onclick: () => choose(unit) }, nameOf('units', unit))));
}

function autofillSwitch() {
  const on = autofillOn();
  return h('div', { class: 'explained' }, h('button', { type: 'button', class: 'button wide switch', role: 'switch', 'aria-checked': String(on), onclick: () => {
    saveMeta('autofill', !on);
    refresh();
  } }, h('span', {}, t('autofill')), h('span', {}, t(on ? 'on' : 'off'))),
  infoButton(t('autofill'), () => infoSheet(t('autofill'), [t('autofillHelp', { unit: unitName() }), t('infoAutofillOnce')])));
}

function warmupSwitch() {
  const on = warmupsMove();
  return h('div', { class: 'explained' }, h('button', { type: 'button', class: 'button wide switch', role: 'switch', 'aria-checked': String(on), onclick: () => {
    useWarmups(!on);
    saveMeta('warmups', !on);
    refresh();
  } }, h('span', {}, t('warmupsMove')), h('span', {}, t(on ? 'on' : 'off'))),
  infoButton(t('warmupsMove'), () => infoSheet(t('warmupsMove'), [t('warmupsMoveHelp'), t('warmupsMoveOff')])));
}

// A number with a button on each side. `moved` gives what to save after one step, or null where it has to stop.
function stepper(name, now, moved, change) {
  const value = h('output', {});
  const move = (by, label, sign) => h('button', { type: 'button', class: 'button', 'aria-label': t(label, { name }), onclick: () => { const next = moved(by); if (next) change(next); } }, sign);
  const [less, more] = [move(-1, 'oneLess', '−'), move(1, 'oneMore', '+')];
  return { box: h('div', { class: 'stepper', role: 'group', 'aria-label': name }, h('span', {}, name), less, value, more), show: () => {
    value.textContent = now();
    less.disabled = !moved(-1);
    more.disabled = !moved(1);
  } };
}

// The numbers behind one label's targets, folded away under a line that says what they do. `summary` and `tips` give the
// words, and `back` is { text, when, run } for the button that undoes the changes. Only what changes is redrawn.
function numbersEditor(label, { summary, tips = () => [], steppers, note = null, back }) {
  const words = h('p', { class: 'hint' });
  const advice = h('div', { class: 'tips' });
  const all = h('div', { class: 'numbers', hidden: true }, advice, steppers.map((s) => s.box), note && h('p', { class: 'hint' }, note));
  const open = button('', () => { all.hidden = !all.hidden; show(); }, 'wide');
  const undo = button(back.text, back.run, 'wide');
  function show() {
    words.textContent = summary();
    advice.replaceChildren(...tips());
    advice.hidden = !advice.children.length;
    steppers.forEach((s) => s.show());
    undo.hidden = !back.when();
    open.textContent = t(all.hidden ? 'changeNumbers' : 'hideNumbers');
    open.setAttribute('aria-expanded', String(!all.hidden));
  }
  const name = nameOf('labels', label);
  return { show, box: h('div', { class: 'rules', role: 'group', 'aria-label': name }, explained(h('h3', {}, name), name, [purpose(label)]), words, open, all, undo) };
}

// Changes the numbers, also for the workout in progress.
function changeNumbers(change) {
  const session = activeSession();
  changeRules(session, data.sessions, data.exercises, change);
  if (session) save('sessions', session);
}

// The rule of Build muscle or Strength: for everything in Settings, or for one exercise, which follows Settings until it
// gets its own.
function ruleEditor(label, exercise = null, changed = null) {
  const rule = () => ruleOf(exercise, label);
  const change = (next) => {
    changeNumbers(() => {
      const rules = { ...(exercise ? exercise.rules : savedMeta('rules')) };
      if (next) rules[label] = { ...next }; else delete rules[label];
      if (!exercise) { useRules(rules); saveMeta('rules', rules); }
      else if (Object.keys(rules).length) exercise.rules = rules;
      else delete exercise.rules;
    });
    if (exercise) changed();
    editor.show();
  };
  const restOffer = () => !exercise && restSettings().seconds < HEAVY_REST && button(t('setRest', { time: showClock(HEAVY_REST) }), () => {
    saveMeta('rest', { ...restSettings(), seconds: HEAVY_REST });
    editor.show();
    toast(t('restIsNow', { time: showClock(HEAVY_REST) }));
  }, 'wide');
  const editor = numbersEditor(label, {
    summary: () => t('ruleSummary', { early: repsText(rule().early), aim: repsText(rule().aim), up: repsText(rule().upFrom), down: repsText(rule().downBelow) }),
    tips: () => (isHeavyRule(rule()) ? [...paragraphs(ruleTips(rule())), restOffer()].filter(Boolean) : []),
    steppers: [['aim', 'ruleAim'], ['early', 'ruleEarly'], ['upFrom', 'ruleUp'], ['downBelow', 'ruleDown']].map(([key, text]) => stepper(t(text), () => rule()[key], (by) => moveRule(rule(), key, by), change)),
    note: t('ruleMoves'),
    back: {
      text: t(exercise ? 'settingsNumbers' : 'usualNumbers'), run: () => change(null),
      when: () => (exercise ? Boolean(ownRule(exercise, label)) : !sameRule(ruleNow(label), RULES[label])),
    },
  });
  editor.show();
  return editor.box;
}

// The reps and the share of the max of Maintenance or Light.
function shareEditor(label) {
  const change = (next) => {
    changeNumbers(() => useShare(label, next));
    saveMeta(shareKey(label), next);
    editor.show();
  };
  const editor = numbersEditor(label, {
    summary: () => t('maintainSummary', shareWords(label)),
    steppers: [['reps', 'maintainReps'], ['percent', 'maintainPercent']].map(([key, text]) => stepper(t(text), () => shareNow(label)[key], (by) => moveShare(label, shareNow(label), key, by), change)),
    back: { text: t('usualNumbers'), run: () => change({ ...SHARES[label] }), when: () => ['reps', 'percent'].some((key) => shareNow(label)[key] !== SHARES[label][key]) },
  });
  editor.show();
  return editor.box;
}

const rulesInfo = () => [t('infoRules'), t('infoRulesOthers', ruleNames()), t('infoRulesExercise'), t('infoMaintainsMax', ruleNames())];

function pickLabel(current, onPick, exercise = null, { title = t('chooseLabel'), help = t('labelHelp'), extra = null } = {}) {
  const saved = data.meta.find((m) => m.key === 'labels');
  const labels = [...DEFAULT_LABELS, ...(saved ? saved.value : [])];
  const pick = (label) => { closeSheet(); onPick(label); };
  // New lifters are steered to Build muscle. The others work, after a word of warning.
  const first = beginnerNow() ? 'Build muscle' : null;
  const muscle = nameOf('labels', 'Build muscle');
  const choose = (label) => {
    if (!first || label === first || label === current || !DEFAULT_LABELS.includes(label)) { pick(label); return; }
    const name = nameOf('labels', label);
    openSheet(name, h('p', {}, t(label === 'Strength' ? 'warnStrength' : 'warnLater', { label: name, muscle })),
      button(t('stayOn', { label: muscle }), () => { if (current === first) closeSheet(); else pick(first); }, 'main wide'), button(t('useAnyway', { label: name }), () => pick(label), 'wide'));
  };
  const box = h('input', { placeholder: t('anotherLabel'), autocomplete: 'off', maxlength: 30 });
  openSheet(title,
    h('p', { class: 'muted' }, help),
    extra,
    labels.map((label) => {
      const row = button(marked(nameOf('labels', label), label === (current || first)), () => choose(label), `wide ${!first ? '' : label === first ? 'main' : 'dim'}`);
      if (label === first) row.setAttribute('aria-label', t('bestForNow', { name: nameOf('labels', label) }));
      return DEFAULT_LABELS.includes(label) ? explained(row, nameOf('labels', label), labelInfo(label, exercise), exercise?.id && suggestsFor(exercise, label) && changeForExercise(exercise)) : swipeAway(row, label, () => removeFrom(saved.value, label, label, () => {
        save('meta', saved);
        if (sheet.open) pickLabel(current, onPick, exercise, { title, help, extra });
      }));
    }),
    h('label', { class: 'field' }, h('span', {}, t('addYourOwn')), box),
    button(t('addLabel'), () => {
      const label = box.value.trim();
      if (!label) { box.focus(); return; }
      const existing = labels.find((l) => [l, nameOf('labels', l)].some((name) => name.toLowerCase() === label.toLowerCase()));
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
  // In the list's everyday words, where two muscles can share one, so each is named once: under main if it's there.
  const said = new Set();
  const lines = muscleGroups(exercise).map(([label, muscles]) => {
    const names = [...new Set(muscles.map((m) => nameOf('listMuscles', m)))].filter((n) => !said.has(n));
    names.forEach((n) => said.add(n));
    return names.length ? `${t(label)}${listOf(names)}` : null;
  }).filter(Boolean);
  const equipment = nameOf('equipment', exercise.equipment);
  lines[0] = lines.length ? `${equipment} · ${lines[0]}` : equipment;
  return h('button', { type: 'button', class: 'row', onclick }, thumbnail(exercise),
    h('span', { class: 'grow' }, h('strong', {}, exercise.name), lines.map((line) => h('span', { class: 'muted line' }, line))));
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

// A row to pick from: its photo shows the exercise moving, the rest of it picks. `action` names the preview's button.
function pickRow(exercise, action, onPick) {
  const row = exerciseRow(exercise, () => onPick(row));
  return row.querySelector('.thumb-box') ? h('div', { class: 'pick' }, row,
    h('button', { type: 'button', class: 'look', 'aria-label': t('previewOf', { name: exercise.name }), onclick: () => previewExercise(exercise, action(), () => onPick(row)) })) : row;
}

// Everything on the exercise list: the person's own, and the built-in ones they haven't got a copy of.
function listEntries(rowFor) {
  const own = data.exercises.filter((e) => !e.archived);
  const saved = new Set(own.map((e) => e.drawing));
  return [...own, ...Object.keys(LIBRARY).filter((key) => !saved.has(key)).map(builtIn)]
    .map((e) => ({ name: e.name, equipment: e.equipment, muscles: e.muscles.length ? e.muscles : readyMade(e.drawing)?.muscles || [],
      row: () => rowFor(e) }))
    .sort(byName);
}

// What the list is narrowed to. The Exercises tab remembers it; choosing an exercise for something starts with everything.
const noFilters = () => ({ areas: new Set(), equipment: new Set() });
const tabFilters = noFilters();

function searchableList(rowFor, chosen = noFilters()) {
  const entries = listEntries(rowFor);
  const list = h('div', { class: 'sections' });
  const filtering = entries.length > 5;
  let words = [];
  // A row of buttons that stay lit. Several in one row add up, and both rows have to match.
  const chips = [];
  const row = (label, picked, choices, name) => {
    for (const choice of picked) if (!choices.includes(choice)) picked.delete(choice); // Such as the last one with that equipment, now deleted
    if (!filtering || choices.length < 2) { picked.clear(); return null; }
    return h('div', { class: 'filters', role: 'group', 'aria-label': label }, choices.map((choice) => {
      const chip = button(name(choice), () => { if (!picked.delete(choice)) picked.add(choice); fill(); });
      chips.push(() => chip.setAttribute('aria-pressed', String(picked.has(choice))));
      return chip;
    }));
  };
  const has = (test) => entries.some(test);
  const rows = [
    row(t('filterEquipment'), chosen.equipment, EQUIPMENT.filter((kind) => has((e) => e.equipment === kind)), (kind) => nameOf('equipment', kind)),
    row(t('filterAreas'), chosen.areas, Object.keys(AREAS).filter((area) => has((e) => areaOf(e.muscles) === area)), (area) => nameOf('sections', area)),
  ];
  const wanted = (picked, value) => !picked.size || picked.has(value);
  const fill = () => {
    chips.forEach((light) => light());
    const found = entries.filter((e) => {
      const all = [e.name, detailsOf(e), nameOf('sections', areaOf(e.muscles)), ...e.muscles.map((m) => `${nameOf('listMuscles', m)} ${nameOf('muscleSearch', m)}`)].join(' ').toLowerCase();
      return words.every((w) => all.includes(w)) && wanted(chosen.areas, areaOf(e.muscles)) && wanted(chosen.equipment, e.equipment);
    });
    list.replaceChildren(...[...Object.keys(AREAS), NO_SECTION].flatMap((area) => {
      const inArea = found.filter((e) => areaOf(e.muscles) === area);
      if (!inArea.length) return [];
      const items = (some) => h('div', { class: 'list' }, some.map((e) => e.row()));
      const split = Object.entries(AREAS[area] || {});
      const parts = split.length > 1 ? split.flatMap(([part, muscles]) => {
        const some = inArea.filter((e) => muscles.includes(e.muscles[0]));
        return some.length ? [h('h4', {}, nameOf('sections', part)), items(some)] : [];
      }) : [items(inArea)];
      return [h('section', { 'aria-label': nameOf('sections', area) }, h('h3', {}, nameOf('sections', area)), parts)];
    }));
    if (found.length) return;
    const narrowed = chosen.areas.size || chosen.equipment.size;
    list.append(h('p', { class: 'muted' }, t(words.length || narrowed ? 'noMatch' : 'noExercises')));
    if (narrowed) list.append(button(t('clearFilters'), () => { chosen.areas.clear(); chosen.equipment.clear(); fill(); }, 'wide'));
  };
  fill();
  const typed = () => { words = search.value.toLowerCase().split(/\s+/).filter(Boolean); clear.hidden = !search.value; fill(); };
  const search = h('input', { class: 'search', type: 'search', placeholder: t('search'), 'aria-label': t('searchExercises'), autocomplete: 'off', oninput: typed });
  // Empties the box in one tap. The box stays the one being typed in, so that the keyboard doesn't go away.
  const clear = h('button', { type: 'button', class: 'clear', hidden: true, 'aria-label': t('clearSearch'), onpointerdown: (e) => e.preventDefault(), onclick: () => { search.value = ''; typed(); search.focus(); } }, '✕');
  return [filtering && h('div', { class: 'searching' }, search, clear), rows, list];
}

// The ones like `exercise`, closest first and other equipment before the same, until the button above them is turned off.
function similarList(exercise, rowFor) {
  const own = data.exercises.filter((e) => !e.archived), saved = new Set(own.map((e) => e.drawing));
  const listed = SIMILAR.flat(2), order = (e) => (listed.includes(e.drawing) ? listed.indexOf(e.drawing) : listed.length);
  const muscled = (e) => ({ ...e, muscles: e.muscles.length ? e.muscles : readyMade(e.drawing)?.muscles || [] });
  const like = [...own, ...Object.keys(LIBRARY).filter((key) => !saved.has(key)).map(builtIn)]
    .map((e) => ({ e, rank: likeness(muscled(exercise), muscled(e)), same: Number(e.equipment === exercise.equipment) }))
    .filter(({ rank }, _, all) => rank !== null && rank === Math.min(...all.filter((one) => one.rank !== null).map((one) => one.rank))).sort((a, b) => a.rank - b.rank || a.same - b.same || order(a.e) - order(b.e) || byName(a.e, b.e));
  const everything = searchableList(rowFor);
  if (!like.length) return everything;
  const box = h('div', { class: 'swap-list' });
  const chip = button(t('similar'), () => show(chip.getAttribute('aria-pressed') === 'false'));
  const show = (on) => {
    chip.setAttribute('aria-pressed', String(on));
    chip.textContent = on ? `${t('similar')} ✕` : t('similar');
    box.replaceChildren(...(on ? [h('p', { class: 'hint' }, t(like[0].rank ? 'similarNear' : 'similarHelp')), h('div', { class: 'list' }, like.map(({ e }) => rowFor(e)))] : everything.flat().filter(Boolean)));
  };
  show(true);
  return [h('div', { class: 'filters' }, chip), box];
}

const createToUse = (onPick) => button(t('createYourOwn'), () => {
  const form = exerciseForm(null);
  openSheet(t('newExercise'), form.fields, button(t('saveAndUse'), () => { const e = form.finish(); if (e) { closeSheet(); onPick(e); } }, 'main wide'));
}, 'wide');

// One exercise to take the place of another.
function pickExercise(title, onPick, swapping) {
  openSheet(title, createToUse(onPick), similarList(swapping, (exercise) => pickRow(exercise, () => t('swapForThis'), () => { closeSheet(); onPick(keep(exercise)); })));
}

// Any number of exercises, added in the order they were tapped. Tapping one again takes it off, and searching or filtering keeps them.
function pickExercises(onPick) {
  const picked = new Set();
  const finish = (...more) => { closeSheet(); onPick([...[...picked].map(keep), ...more]); };
  const add = button('', () => finish(), 'main wide');
  const bar = h('div', { class: 'add-picked', hidden: true }, add);
  const toggle = (exercise, row) => {
    if (!picked.delete(exercise)) picked.add(exercise);
    row.setAttribute('aria-pressed', String(picked.has(exercise)));
    add.textContent = t('addPicked', { n: picked.size });
    bar.hidden = !picked.size;
    document.activeElement?.matches('input') && document.activeElement.blur(); // The keyboard would cover the button.
  };
  const rowFor = (exercise) => {
    const box = pickRow(exercise, () => t(picked.has(exercise) ? 'unpickThis' : 'pickThis'), (row) => toggle(exercise, row));
    (box.querySelector('.row') || box).setAttribute('aria-pressed', String(picked.has(exercise)));
    return box;
  };
  openSheet(t('addExercise'), h('p', { class: 'hint' }, t('pickSeveral')), createToUse(finish), searchableList(rowFor), bar);
}

// ---------- Exercises ----------

function exercisesScreen() {
  // One with a moving picture opens that first. It has its own Edit button.
  const open = (e) => (readyMade(e.drawing) ? showExercise(e) : go(`exercise/${e.id}`));
  const rowFor = (e) => { const row = exerciseRow(e, () => open(e)); return e.id ? swipeAway(row, e.name, () => deleteExercise(e, refresh)) : row; };
  return [topBar(t('tabExercises')), h('main', {}, button(t('createYourOwn'), () => go('exercise/new'), 'wide main'), searchableList(rowFor, tabFilters)), tabs('exercises')];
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
  const nameField = text(t('name'), 'name', { placeholder: t('exerciseNameExample') });

  const photos = h('div', { class: 'photos' });
  const picker = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, 'aria-label': t('chooseImages'), onchange: async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    for (const file of files) {
      try {
        const image = { id: newId(), exerciseId: exercise.id, addedAt: new Date().toISOString(), data: await shrinkImage(file) };
        if (saved) { data.images.push(image); save('images', image); } else draftImages.push(image);
      } catch { toast(t('badImage')); }
      drawPhotos();
    }
  } });
  function drawPhotos() {
    const images = saved ? imagesOf(exercise.id) : draftImages;
    photos.replaceChildren(...images.map((image, i) => h('button', { type: 'button', 'aria-label': t('removeImage', { n: i + 1 }), onclick: () => {
      if (!confirmRemoval(image)) return;
      if (saved) { data.images = data.images.filter((x) => x !== image); quiet(store.remove('images', image.id)); } else draftImages.splice(draftImages.indexOf(image), 1);
      drawPhotos();
    } }, h('img', { src: image.data, alt: '' }))), button(t('addImage'), () => picker.click()));
  }
  // The first tap marks an image and the second removes it.
  let marked = null;
  function confirmRemoval(image) {
    if (marked === image) { marked = null; return true; }
    marked = image;
    toast(t('tapToRemove'));
    setTimeout(() => { if (marked === image) marked = null; }, 3500);
    return false;
  }
  drawPhotos();

  const equipment = [...new Set([...EQUIPMENT, exercise.equipment])];
  const stepKey = stepField();
  const stepName = t('stepSize', { unit: unitName() });
  const stepBox = h('input', { 'aria-label': stepName, inputmode: 'decimal', autocomplete: 'off', value: showNumber(exercise[stepKey]), oninput: (e) => {
    const step = parseWeight(e.target.value);
    if (step) exercise[stepKey] = step; else delete exercise[stepKey];
    changed();
  }, onblur: (e) => {
    if (e.target.value.trim() && !exercise[stepKey]) toast(t('useStep'));
    e.target.value = showNumber(exercise[stepKey]);
  } });
  const showStep = () => { stepBox.placeholder = t('usualStep', { step: showNumber(usualStep(exercise.equipment)) }); };
  showStep();
  const select = h('select', { onchange: (e) => { exercise.equipment = e.target.value; showStep(); changed(); } }, equipment.map((e) => h('option', { value: e }, nameOf('equipment', e))));
  select.value = exercise.equipment;
  const moving = h('select', { onchange: (e) => { if (e.target.value) exercise.drawing = e.target.value; else delete exercise.drawing; delete exercise.choice; changed(); } },
    h('option', { value: '' }, t('none')), Object.entries(LIBRARY).map(([key, entry]) => h('option', { value: key }, entry.name)));
  moving.value = readyMade(exercise.drawing) ? exercise.drawing : '';
  const muscles = [...new Set([...MUSCLES, ...exercise.muscles])];
  const place = h('p', { class: 'hint' });
  const showPlace = () => {
    place.textContent = exercise.muscles.length ? t('listedUnder', { section: nameOf('sections', areaOf(exercise.muscles)) }) : t('pickMuscle');
  };
  showPlace();
  return {
    fields: [
      nameField,
      h('label', { class: 'field' }, h('span', {}, t('equipment')), select),
      h('fieldset', {}, h('legend', {}, t('muscles')), place, h('div', { class: 'chips' }, muscles.map((m) => h('button', {
        type: 'button', 'aria-pressed': String(exercise.muscles.includes(m)), onclick: (e) => {
          const on = !exercise.muscles.includes(m);
          exercise.muscles = on ? [...exercise.muscles, m] : exercise.muscles.filter((x) => x !== m);
          e.currentTarget.setAttribute('aria-pressed', String(on));
          showPlace();
          changed();
        },
      }, nameOf('muscles', m))))),
      h('div', { class: 'field' }, explained(h('h2', {}, t('rules')), t('rules'), [t('infoRulesOwn')]), Object.keys(RULES).map((label) => ruleEditor(label, exercise, changed))),
      h('div', { class: 'field' }, explained(h('span', {}, stepName), t('stepsName'), [t('infoStep')]), stepBox),
      text(t('pinnedNote'), 'pinned', { placeholder: t('pinnedExample'), rows: 2 }, 'textarea'),
      text(t('description'), 'description', { placeholder: t('descriptionExample'), rows: 3 }, 'textarea'),
      h('div', { class: 'field' }, h('span', {}, t('imagesField')), photos, picker),
      h('label', { class: 'field' }, h('span', {}, t('movingPicture')), moving),
    ],
    finish() {
      if (!nameField.querySelector('input').value.trim()) { toast(t('nameExercise')); nameField.querySelector('input').focus(); return null; }
      changed();
      return exercise;
    },
  };
}

function deleteExercise(exercise, after) {
  const uses = (record) => record.items.some((i) => i.exerciseId === exercise.id);
  const used = data.templates.filter(uses);
  const active = activeSession();
  if (used.length) { toast(t('removeFirst', { routines: listOf(used.map((r) => r.name || t('unnamedRoutine'))) })); return; }
  if (active && uses(active)) { toast(t('inWorkout')); return; }
  askFirst(t('deleteExerciseAsk'), t(readyMade(exercise.drawing) ? 'deleteBuiltInHelp' : 'deleteExerciseHelp'), t('deleteExercise'), () => {
    exercise.archived = true;
    save('exercises', exercise);
    after();
  });
}

function exerciseScreen(id) {
  const exercise = id === 'new' ? null : byId('exercises', id);
  if (id !== 'new' && !exercise) return null;
  const form = exerciseForm(exercise);
  return [
    subBar(exercise ? t('editExercise') : t('newExercise'), 'exercises'),
    h('main', {}, form.fields, exercise && !exercise.archived && button(t('deleteExercise'), () => deleteExercise(exercise, () => back('exercises')), 'danger wide')),
    h('div', { class: 'actions' }, button(t('saveExercise'), () => { if (form.finish()) back('exercises'); }, 'main')),
  ];
}

// ---------- Workout ----------

const asked = new Set(); // The sets that a question on the screen is about.
let timerTip = false; // Whether a message on the screen is about the rest timer.
function sessionCards(session, live) {
  const changed = () => { save('sessions', session); if (live) showCount(session); };
  const redraw = () => { changed(); refresh(); };
  const afterWarm = (item, plan) => () => (mainWeight(plan) ? recheckWarmup(item, exerciseOf(item), plan) : followWarmup(item, exerciseOf(item)));
  const ticked = (item, finding, set, plan, asks, rated) => {
    const grown = growSets(item, exerciseOf(item));
    if (!beginnerNow()) {
      restAfter(session, set);
      const next = grown && item.sets.find((s) => s.earned && !s.done);
      if (grown) redraw();
      if (next) toast(t(set.weight ? 'buildMore' : 'buildMoreBare', { done: repsText(set.reps), reps: repsText(next.reps) }));
      return;
    }
    spoken = item.id;
    if (!set.done) for (const key of ['feel', ...FOLLOWS]) delete set[key];
    if (finding && set.type === 'normal') item.find = 'on';
    if (set.done && set.weight && noteThere(exerciseOf(item), set.weight)) save('exercises', exerciseOf(item));
    if (guided === item && item.sets.every((s) => s.done || s.type !== 'normal')) { guidedNow = item.id; putAway(GUIDE); }
    const known = mainWeight(plan);
    // What follows goes by the weight that was really used.
    if (finding && !known && set.type === 'warmup' && set.done && set.typed?.weight && !item.sets.some((s) => s.type === 'normal' && (s.done || s.typed?.weight))) followWarmup(item, exerciseOf(item));
    if (set.done && (set.type === 'normal' ? finding || rated : set.type === 'warmup' && (known ? asks : finding))) judgeSet(item, set, afterWarm(item, plan), finding);
    if (set.done && item.sets.every((s) => s.done || s.type !== 'normal')) {
      learnWeights(data.sessions, data.exercises);
      spreadWeights(session, data.exercises);
    }
    redraw();
    restAfter(session, set, set.done && asked.has(set.id));
    showCoach();
  };
  const guided = live ? guidedItem(session) : null;
  asked.clear();
  timerTip = false;
  // The exercise they are on: the last one begun and not finished, or else the first with something left to do.
  const todo = (i) => i.sets.some((s) => s.type === 'normal' && !s.done);
  const doing = live && beginnerNow() ? session.items.findLast((i) => todo(i) && i.sets.some((s) => s.done)) || session.items.find(todo) : null;
  const cards = session.items.map((item) => {
    const exercise = exerciseOf(item);
    const history = live ? historyOf(data.sessions, item) : null;
    const last = live ? lastTime(history, item.exerciseId, item.label) : null;
    const plan = live ? planFor(history, exercise, item.label, item.sets) : null;
    const { advice, goals } = plan || {};
    const finding = advice?.change === 'find';
    // Also asked how the sets felt once there is a weight to go by, unless that is switched off.
    const rated = Boolean(live && !finding && advice && last && item.label === 'Build muscle' && asksFeel());
    const asks = Boolean(live && beginnerNow() && item.label === 'Build muscle' && (asksWarmup(plan, last, session.date) || (rated && mainWeight(plan))));
    // A harder or easier version to take instead, until the first set is ticked.
    const other = live && !guided && !item.sets.some((s) => s.done) ? otherVersion(history, exercise, item.label) : null;
    const guide = live && !other && (!guided || guided === item) ? coach(session, item, exercise, plan, asks, guided === item, rated, (e) => swapTo(e)) : null;
    if (guide?.asks) asked.add(guide.at.id);
    if (guide?.timer) timerTip = true;
    if (guide?.press && doing === item) guide.box.classList.add('press');
    const steps = guided === item ? guidedSteps(item, guide?.press) : null;
    if (steps && !guide?.press) guide?.box.firstChild.after(h('p', { class: 'then' }, t('guideTick')));
    const normals = item.sets.filter((s) => s.type === 'normal');
    // Then what was worked out for today no longer holds.
    const eased = (asks && item.sets.some((s) => s.type === 'warmup' && s.done && s.feel === 'hard')) || Boolean(live && !finding && item.find);
    // The set to do next, which pulses for a new lifter once there is nothing else to press.
    const next = doing === item && !guide?.press ? (!normals.some((s) => s.done) && item.sets.find((s) => s.type === 'warmup' && !s.done)) || normals.find((s) => !s.done) : null;
    const note = live ? lastNote(data.sessions, item.exerciseId) : null;
    let adders;
    // Once the main sets have begun, there is no more warming up to do.
    const hideWarmup = () => {
      if (live) adders.firstChild.hidden = normals.some((s) => s.done);
      if (warmLine) warmLine.hidden = !warming();
    };
    const removeItem = () => {
      const remove = () => removeFrom(session.items, item, exercise.name, redraw);
      if (item.sets.some((s) => s.done) || item.note.trim()) askFirst(t('removeExerciseAsk', { name: exercise.name }), t('removeExerciseHelp'), t('removeExercise'), remove);
      else remove();
    };
    const swapTo = (e) => {
      if (live) {
        const routine = keepSwap(data.templates, session, item, e);
        spoken = swapExercise(session, item.id, e, data.sessions).id;
        if (routine) { save('templates', routine); if (!guided) toast(t('swapKept', { name: e.name })); } // It would cover the button to press next.
      } else { item.exerciseId = e.id; delete item.choice; }
      redraw();
    };
    const swap = () => pickExercise(t('swapFor'), swapTo, exercise);
    // How to warm up with no weight to take off, until the main sets begin.
    const warming = () => !normals.some((s) => s.done || s.weight) && item.sets.some((s) => s.type === 'warmup' && !s.done);
    const bare = live && warming() ? bareWarmup(exercise) : null;
    const warmLine = bare && h('p', { class: 'hint warm-how' }, t(bare.machine ? 'bareWarmMachine' : bare.to ? 'bareWarmEasier' : 'bareWarmItself',
      { name: bare.to && (data.exercises.find((e) => !e.archived && e.drawing === bare.to) || builtIn(bare.to)).name, reps: repsText(bare.reps), more: repsText(bare.machine || 0) }));
    const offer = () => {
      const to = data.exercises.find((e) => !e.archived && e.drawing === other.to) || builtIn(other.to);
      return coachBox(t(other.way === 'up' ? 'harderOffer' : 'easierOffer'), button(t('swapTo', { name: to.name }), () => {
        const kept = keep(to);
        tookVersion(data.sessions, kept, item.label, other.way);
        save('exercises', kept);
        swapTo(kept);
      }, 'main'), button(t('stayOnThis'), () => { stayOn(exercise, other); save('exercises', exercise); refresh(); }));
    };
    const swapped = live && item.swapped && byId('exercises', item.swapped);
    const relabel = () => pickLabel(item.label, (label) => {
      if (label === item.label) return;
      if (!live) { item.label = label; delete item.filled; redraw(); return; }
      if (!switchLabel(session, item, label, data.sessions, exercise)) { toast(t('allTicked', { label: nameOf('labels', item.label) })); return; }
      redraw();
      toast(t('labelIsNow', { label: nameOf('labels', label) }));
    }, exercise, live ? { help: t('labelNowHelp') } : {});
    // Returns false if it can't change any more.
    const choose = (choice) => {
      const from = choiceOf(item), name = (one) => choiceName(exercise, one, 'choicesInside');
      if (!live) { if (choice) item.choice = choice; else delete item.choice; redraw(); return true; }
      if (!switchChoice(session, item, choice, data.sessions, exercise)) { toast(t('choiceTicked', { name: name(from) })); return false; }
      rememberChoice(exercise, choice);
      // A routine with a choice of its own follows along, so that it starts with this one next time.
      const routine = byId('templates', session.templateId), planned = routine?.items.find((i) => i.exerciseId === exercise.id && i.choice === from);
      if (planned) { planned.choice = choice; save('templates', routine); }
      redraw();
      toast(t('choiceNow', { name: name(choice) }));
      return true;
    };
    const look = () => showExercise(exercise, choiceOf(item), choose);
    const row = h('section', { class: 'card', 'aria-label': exercise.name, 'data-item': item.id, inert: Boolean(guided && guided !== item) },
      exerciseHead(exercise, item, () => openSheet(exercise.name,
        button(t('swapExercise'), swap, guide?.swap ? 'main wide' : 'wide'),
        !steps && button(t('changeLabel'), relabel, 'wide'),
        live && !steps && suggestionSwitch(exercise, item.label, refresh),
        !steps && button(t('editExercise'), () => { closeSheet(); go(`exercise/${exercise.id}`); }, 'wide'),
        button(t('removeExercise'), removeItem, 'danger wide')), relabel, () => pickChoice(exercise, choiceOf(item), choose), look),
      permanentNotes(exercise, look),
      swapped && h('p', { class: 'hint' }, t('swappedFrom', { name: swapped.name })),
      note && h('p', { class: 'last-note' }, h('b', {}, t('noteFrom', { date: showDate(note.date), label: nameOf('labels', note.label) })), note.note),
      !finding && guide?.first && !guide.at && guide.box,
      finding ? !guide?.at && guide && (guided === item ? guide.box : h('div', { class: 'explained' }, guide.box, infoButton(t('beginner'), () => showTargetInfo(item.label, exercise, advice, normals.length))))
        : plan && !eased && h('p', { class: 'advice' }, advice ? suggestionText(live && advice.change === 'build' && !item.build ? { ...advice, change: 'same' } : advice, item.label, exercise, choiceOf(item)) : t('maintain', shareWords(item.label)), ' ', infoButton(t('targetsName'), () => showTargetInfo(item.label, exercise, advice))),
      !finding && guide && !guide.at && !guide.first && guide.box,
      other && offer(),
      warmLine,
      h('div', { class: live ? 'sets' : 'sets plain' }, setHeadings(), item.sets.map((set, index) => {
        const box = guide?.at === set && guide.box;
        const row = setRow({
          item, index, changed, redraw, autofill: live && autofillOn(), tick: live && ((s) => { hideWarmup(); ticked(item, finding, s, plan, asks, rated); }), last,
          target: finding || eased ? null : goals?.[normals.indexOf(set)], next: set === next, step: steps?.[index], answered: live && ((s, feel) => {
            for (const key of FOLLOWS) delete s[key];
            s.feel = feel;
            const same = item.sets.filter((other) => other.type === s.type && other.done);
            // Only the newest answer decides what comes next.
            if (same.at(-1) === s && beginnerNow()) {
              if (s.type === 'normal' && (finding || rated)) followSet(item, exercise, finding);
              if (s.type === 'warmup' && !normals.some((n) => n.done) && (asks || (finding && !mainWeight(plan)))) afterWarm(item, plan)();
            }
            spoken = item.id;
            redraw();
            showCoach();
          }), corrected: live && (item.build || (beginnerNow() && (finding || rated))) && ((s) => {
            const grown = s.type === 'normal' && growSets(item, exercise);
            if (!beginnerNow()) { if (grown) redraw(); return; }
            if (s.type === 'warmup' && mainWeight(plan) && !asks) return;
            judgeSet(item, s, afterWarm(item, plan), finding);
            // Not under a finger or a keyboard that is on its way to something else.
            setTimeout(() => { if (!document.activeElement?.matches('input, textarea') && !sheet.open && location.hash === '#workout') redraw(); }, 300);
          }),
        });
        // A message sits above the sets it is about, with everything still to do below it.
        return set.done ? [row, box] : [box, row];
      })),
      adders = addSetButtons(() => {
        const previous = item.sets.filter((s) => s.type === 'warmup').pop();
        const set = newSet('warmup', previous?.weight ?? null, previous?.reps ?? null);
        const at = addWarmup(item.sets, set);
        if (live) {
          const match = matchingSet(last, item.sets, at);
          if (match) { set.weight = match.weight; set.reps = match.reps; }
          if (!finding || mainWeight(plan)) fillWarmups(item.sets, exercise, normals[0]?.weight, set);
          fillUsual(item.sets, exercise, item.label);
        } else set.done = true;
        redraw();
      }, () => {
        const set = newSet();
        item.sets.push(set);
        if (live) {
          const previous = item.sets.slice(0, -1).filter((s) => s.type === 'normal').pop();
          const match = matchingSet(last, item.sets, item.sets.length - 1) || previous;
          if (match) { set.weight = match.weight; set.reps = match.reps; if (match.usual) set.usual = true; }
          const goal = planFor(history, exercise, item.label, item.sets)?.goals.at(-1);
          if (goal) takeGoal(set, goal);
          fillUsual(item.sets, exercise, item.label);
        } else set.done = true;
        redraw();
      }),
      h('label', { class: 'field' }, h('span', {}, t('sessionNote')),
        h('textarea', { rows: 2, value: item.note, placeholder: live ? t('sessionNoteHelp') : '', oninput: (e) => { item.note = e.target.value; changed(); } })));
    hideWarmup();
    if (guide?.swap && !guide.at) row.querySelector('.head > .icon').classList.add('point');
    if (steps) for (const part of [row.querySelector('.tag'), adders, row.lastChild]) part.inert = true;
    return guided ? row : swipeAway(row, exercise.name, removeItem, CARD_ROWS);
  });
  return guided ? cards : movable(cards, session.items, redraw);
}

// Several added together get one label, which can be changed on each afterwards.
const addToSession = (session, live) => pickExercises((exercises) => pickLabel(null, (label) => {
  const first = session.items.length;
  for (const exercise of exercises) {
    const item = newSessionItem(live ? data.sessions : [], exercise.id, label, null, live ? exercise : null, exercise.choice);
    if (!live) item.sets = [{ ...newSet(), done: true }];
    session.items.push(item);
  }
  save('sessions', session);
  refresh();
  app.querySelector(`[data-item="${session.items[first].id}"] > .head`)?.scrollIntoView({ block: 'center' });
}, exercises.length === 1 ? exercises[0] : null, exercises.length === 1 ? {} : { help: t('labelForAll', { n: exercises.length }) }));

const workoutNote = (session) => h('label', { class: 'field' }, h('span', {}, t('workoutNote')),
  h('textarea', { rows: 2, value: session.notes, oninput: (e) => { session.notes = e.target.value; save('sessions', session); } }));

function showCount(session) {
  const box = app.querySelector('.count');
  const { logged, total } = countSets(session);
  if (box) box.textContent = t('setCount', { logged, n: total });
}

// The label of every exercise at once, for this workout only.
function wholeWorkoutButton(session) {
  const shared = new Set(session.items.map((item) => item.label));
  const now = shared.size === 1 ? nameOf('labels', [...shared][0]) : t('mixed');
  const change = (labelFor) => {
    let left = 0;
    for (const item of [...session.items]) {
      if (!session.items.includes(item)) continue; // Already joined to its other half.
      const label = labelFor(item);
      if (label && !switchLabel(session, item, label, data.sessions, exerciseOf(item))) left += 1;
    }
    save('sessions', session);
    refresh();
    toast(t(left ? 'changedButDone' : 'changedAll'));
  };
  const switched = session.items.some((item) => item.was && item.was !== item.label);
  return h('button', { type: 'button', class: 'button wide whole', onclick: () => pickLabel(shared.size === 1 ? [...shared][0] : null,
    (label) => change(() => label), null, {
      title: t('wholeWorkout'), help: t('wholeHelp'),
      extra: switched && button(t('asStarted'), () => { closeSheet(); change((item) => item.was); }, 'wide'),
    }) }, h('span', {}, t('wholeWorkout')), h('span', { class: 'value' }, now, drawing(DRAWINGS.down)));
}

// ---------- Rest timer ----------

// The end time is saved with the workout, so the timer is still right after the app was closed or the phone locked.
const restSettings = () => ({ ...REST, ...savedMeta('rest') });
const LONG_OVER = 10 * 60; // Seconds after the end when it stops showing, and an alarm that nobody stopped gives up.
let restTicker;
let ringsAt = null; // The end being waited for, so each rest sounds once.

// The alarm at the end of a rest: the sound, repeated, and a flashing screen over whatever is open. Any tap stops both, and still
// does what it was going to do, such as ticking a set. The flashing never blocks anything.
let alarm = null;
function startAlarm(endsAt, sound) {
  endAlarm();
  if (sound) ringAlarm(restSettings().onSilent, true);
  const flash = h('div', { class: 'alarm', role: 'alert' }, h('div', {}, h('strong', {}, t('restOver')), h('span', {}, t('tapToStop'))));
  (sheet.open ? sheet : document.body).append(flash);
  alarm = { endsAt, flash };
}
function endAlarm() {
  if (!alarm) return;
  stopAlarm();
  alarm.flash.remove();
  alarm = null;
}
// The tap that stops the alarm ends the timer too. That waits until the tap has done its own work, as it may have been on one of the
// timer's own buttons, and those move when it ends.
function silence() {
  if (!alarm) return;
  const { endsAt } = alarm;
  endAlarm();
  setTimeout(() => {
    const session = activeSession(), rest = session?.rest;
    if (rest && rest.endsAt === endsAt && !rest.stopped) setRest(session, { ...rest, stopped: true });
  }, 400);
}
for (const touch of ['pointerdown', 'keydown']) document.addEventListener(touch, silence, true);
// After the app was closed or hidden during a rest, the first tap anywhere makes the sound ready again.
document.addEventListener('click', () => {
  const rest = data && activeSession()?.rest;
  if (rest && !rest.stopped && rest.endsAt > Date.now()) readySound();
}, true);

function setRest(session, rest) {
  if (rest) session.rest = rest; else delete session.rest;
  save('sessions', session);
  followRest();
}

function startRest(session, setId = null) {
  const now = Date.now();
  setRest(session, { setId, startedAt: now, endsAt: now + restSettings().seconds * 1000 });
}

// It starts when a set is ticked, or where the app asks how the set felt, once that is answered: reading the question isn't resting.
// Until then a rest from before the set has nothing more to say.
function restAfter(session, set, asked = false) {
  if (asked) { if (session.rest && !session.rest.stopped) setRest(session, { ...session.rest, stopped: true }); } else if (set.done && restSettings().auto) { readySound(); startRest(session, set.id); }
  else if (!set.done && session.rest?.setId === set.id) setRest(session, null);
}

function followRest() {
  clearInterval(restTicker);
  const rest = activeSession()?.rest;
  alertAt(rest && !rest.stopped && rest.endsAt > Date.now() ? rest.endsAt : null, { title: t('restOver'), text: t('restOverNext'), sound: restSettings().sound });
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
  // Skipped, restarted, unticked, the workout gone, or rung for long enough.
  if (alarm && (!showing || rest.stopped || rest.endsAt !== alarm.endsAt || left <= -LONG_OVER)) endAlarm();
  document.body.classList.toggle('resting', showing && Boolean(strip));
  if (strip) {
    strip.hidden = !showing;
    strip.classList.toggle('over', !resting && !idle);
    strip.classList.toggle('idle', idle);
    const put = (style, text) => { const box = strip.querySelector(style); if (box.textContent !== text) box.textContent = text; };
    put('.rest-name', t(resting || idle ? 'rest' : 'restOver'));
    put('.rest-time', idle ? showClock(restSettings().seconds) : resting ? showClock(left) : `+${showClock(-left)}`);
    put('.rest-end', t(resting ? 'skip' : 'close'));
    strip.querySelector('.rest-bar').style.transform = `scaleX(${resting ? Math.min(1, (rest.endsAt - Date.now()) / Math.max(1, rest.endsAt - rest.startedAt)) : 0})`;
  }
  if (resting) ringsAt = rest.endsAt;
  else if (rest && !rest.stopped && ringsAt === rest.endsAt) {
    ringsAt = null;
    if (left > -3) startAlarm(rest.endsAt, restSettings().sound); // Not when the phone was locked and the rest ended a while ago.
  } else ringsAt = null;
  keepScreenOn(resting || Boolean(alarm));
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
  return h('div', { class: `rest ${timerTip ? 'point' : ''}`, role: 'group', 'aria-label': t('restTimer'), hidden: true },
    h('span', { class: 'rest-bar', 'aria-hidden': 'true' }),
    h('button', { type: 'button', class: 'rest-show', 'aria-label': t('restSettings'), onclick: () => restSheet(session) },
      h('span', { class: 'rest-name' }), h('span', { class: 'rest-time', role: 'timer' })),
    h('button', { type: 'button', class: 'button rest-less', 'aria-label': t('lessRest'), onclick: () => add(-15) }, '−15'),
    h('button', { type: 'button', class: 'button', 'aria-label': t('moreRest'), onclick: () => add(15) }, '+15'),
    h('button', { type: 'button', class: 'button rest-end', onclick: () => setRest(session, { ...session.rest, stopped: true }) }),
    h('button', { type: 'button', class: 'button rest-again', 'aria-label': t('restartRest'), onclick: () => { readySound(); startRest(session, session.rest?.setId); } }, t('restart')));
}

const restButton = () => h('button', { type: 'button', class: 'button wide rest-setting', onclick: () => restSheet(activeSession()) }, h('span', {}, t('restTimer')), h('span', {}, showClock(restSettings().seconds)));
// Also from Settings, where there may be no workout.
function restSheet(session) {
  const settings = restSettings();
  const keep = (changes) => saveMeta('rest', { ...settings, ...changes });
  const choose = (seconds) => {
    keep({ seconds });
    const rest = session?.rest;
    if (rest && rest.endsAt > Date.now()) setRest(session, { ...rest, endsAt: Math.max(Date.now(), rest.startedAt + seconds * 1000) });
    refresh();
    toast(t('restIsNow', { time: showClock(seconds) }));
  };
  const box = h('input', { autocomplete: 'off', enterkeyhint: 'done', placeholder: t('restExample') });
  const setting = (key, text) => button(t(text, { state: t(settings[key] ? 'on' : 'off') }), () => { keep({ [key]: !settings[key] }); restSheet(session); }, 'wide');
  openSheet(t('restTimer'),
    explained(h('div', { class: 'pair rests' }, Object.entries(REST_CHOICES).map(([name, seconds]) => h('button', {
      type: 'button', class: 'button', 'aria-pressed': String(seconds === settings.seconds), onclick: () => choose(seconds),
    }, h('b', {}, showClock(seconds)), h('small', {}, t(name === 'quick' ? 'restQuick' : 'restStrong'))))), t('restLengths'), [t('infoRestQuick'), t('infoRestStrong')]),
    h('label', { class: 'field' }, h('span', {}, t('anotherLength')), box),
    button(t('useLength'), () => {
      const seconds = parseClock(box.value);
      if (!seconds) { toast(t('useTime')); box.focus(); return; }
      choose(seconds);
    }, 'wide'),
    setting('auto', 'startsOnTick'),
    setting('sound', 'soundAtEnd'),
    setting('onSilent', 'soundOnSilent'),
    button(t('tryAlarm'), () => { readySound(); ringAlarm(restSettings().onSilent); }, 'wide'),
    h('p', { class: 'hint' }, t(inApp ? 'silentHelpApp' : 'silentHelp')),
    session && button(t('startRest'), () => { readySound(); closeSheet(); startRest(session); }, 'main wide'),
    h('p', { class: 'hint' }, t(inApp ? 'restHelpApp' : 'restHelp')));
}

function workoutScreen() {
  const session = activeSession();
  if (!session) return null;
  const guided = Boolean(guidedItem(session));
  const { logged, total } = countSets(session);
  const bar = subBar(session.templateName, 'home', h('span', { class: 'count' }, t('setCount', { logged, n: total })));
  bar.querySelector('button').replaceWith(h('button', { type: 'button', class: 'icon', 'aria-label': t('home'), onclick: () => go('home') }, '‹'));
  const later = (part) => { if (part && guided) part.inert = true; return part; };
  return [
    bar,
    h('main', { onclick: guided && pointAtGuide },
      later(restButton()),
      session.items.length > 0 && later(wholeWorkoutButton(session)),
      sessionCards(session, true), later(workoutNote(session)),
      button(t('discard'), () => askFirst(t('discardAsk'), t('discardHelp'), t('discard'), () => {
        data.sessions = data.sessions.filter((s) => s !== session);
        quiet(store.remove('sessions', session.id));
        go('home');
      }), 'danger wide')),
    h('div', { class: 'actions' }, restStrip(session), later(button(t('addExercise'), () => addToSession(session, true))), button(t('finish'), () => askToFinish(session), guided ? '' : 'main')),
  ];
}

function askToFinish(session) {
  const count = countSets(session);
  const finish = (everything) => {
    finishSession(session, everything);
    const routine = forgetSwaps(data.templates, session);
    if (routine) save('templates', routine);
    save('sessions', session);
    go('recovery'); // What they just trained, on the map.
    toast(t('workoutSaved'));
  };
  if (!count.logged && !count.unticked) { toast(t('nothingLogged')); return; }
  openSheet(t('finishAsk'),
    h('p', {}, [t('setsTicked', { n: count.logged }), count.unticked && t('setsUnticked', { n: count.unticked }),
      count.blank && t('setsBlank', { n: count.blank })].filter(Boolean).join(' ')),
    count.logged > 0 && button(t(count.unticked ? 'saveTicked' : 'finishAndSave'), () => finish(false), 'main wide'),
    count.unticked > 0 && button(t('countFilled'), () => finish(true), 'wide'),
    button(t('keepGoing'), closeSheet, 'wide'));
}

// ---------- History ----------

function historyScreen() {
  const past = newestFirst(data.sessions.filter((s) => s.finishedAt));
  return [
    topBar(t('tabHistory')),
    h('main', {}, past.length
      ? h('div', { class: 'list' }, past.map((s) => swipeAway(h('button', { type: 'button', class: 'row', onclick: () => go(`session/${s.id}`) },
        h('span', { class: 'grow' }, h('strong', {}, showDate(s.date)),
          h('span', { class: 'muted' }, listOf([s.templateName, t('exercises', { n: s.items.length }), t('sets', { n: countSets(s).logged })])))), `${s.templateName}, ${showDate(s.date)}`, () => deleteSession(s, refresh))))
      : h('div', { class: 'empty' }, h('h2', {}, t('noSessions')), h('p', { class: 'muted' }, t('noSessionsHelp')))),
    tabs('history'),
  ];
}

function deleteSession(session, after) {
  askFirst(t('deleteSessionAsk'), t('deleteSessionHelp'), t('deleteSession'), () => {
    data.sessions = data.sessions.filter((s) => s !== session);
    quiet(store.remove('sessions', session.id));
    after();
  });
}

function pastScreen(id) {
  const session = byId('sessions', id);
  if (!session || !session.finishedAt) return null;
  const title = h('span', {}, showDate(session.date, true));
  return [
    subBar(title, 'history'),
    h('main', {},
      h('label', { class: 'field' }, h('span', {}, t('doneOn', { name: session.templateName })),
        h('input', { type: 'date', value: session.date, max: localDate(), onchange: (e) => {
          if (!e.target.value) { e.target.value = session.date; return; }
          session.date = e.target.value;
          title.textContent = showDate(session.date, true);
          save('sessions', session);
        } })),
      sessionCards(session, false), workoutNote(session),
      button(t('addExercise'), () => addToSession(session, false), 'wide'),
      button(t('deleteSession'), () => deleteSession(session, () => back('history')), 'danger wide')),
    h('div', { class: 'actions' }, button(t('saveChanges'), () => back('history'), 'main')),
  ];
}

// ---------- Backup ----------

function backupScreen() {
  const exported = data.meta.find((m) => m.key === 'lastExport');
  const picker = h('input', { type: 'file', hidden: true, 'aria-label': t('chooseBackup'), onchange: (e) => { const file = e.target.files[0]; e.target.value = ''; if (file) importBackup(file); } });
  const fact = (name, value) => h('div', {}, h('dt', {}, name), h('dd', {}, value));
  return [
    topBar(t('tabSettings')),
    h('main', {},
      h('section', { class: 'card' }, h('h2', {}, t('settingsWorkout')), unitChoice(), h('p', { class: 'hint' }, t('weightUnitHelp')), bodyChoice(), h('p', { class: 'hint' }, t('bodyTypeHelp')), autofillSwitch(), warmupSwitch(), beginnerSwitch(), beginnerNow() && feelSwitch(), restButton()),
      h('section', { class: 'card' }, h('div', { class: 'explained' }, h('h2', {}, t('rules')), infoButton(t('rules'), () => infoSheet(t('rules'), rulesInfo()))), DEFAULT_LABELS.map((label) => (hasRule(label) ? ruleEditor(label) : shareEditor(label)))),
      h('section', { class: 'card' }, recoveryHeading(), recoveryEditor()),
      h('section', { class: 'card' }, h('h2', {}, t('export')),
        h('p', { class: 'muted' }, t('exportHelp')),
        button(t('exportBackup'), exportBackup, 'main'),
        h('p', { class: 'hint' }, exported ? t('lastExport', { date: showDate(localDate(new Date(exported.value))) }) : t('notExported'))),
      h('section', { class: 'card' }, h('h2', {}, t('import')),
        h('p', { class: 'muted' }, t('importHelp')),
        button(t('importBackup'), () => picker.click()), picker),
      h('section', { class: 'card' }, h('h2', {}, t('thisApp')), h('dl', { class: 'facts' },
        fact(t('version'), APP_VERSION),
        fact(t('worksOffline'), t(offlineReady ? 'yes' : 'notOffline')),
        fact(t('storageProtected'), t(keepsData ? 'yes' : 'notConfirmed')))),
      problemLog && h('section', { class: 'card' }, h('h2', {}, t('problemLog')), h('p', { class: 'muted' }, t('problemLogHelp')),
        button(t('shareProblemLog'), async () => {
          try { await shareFile(new File([await problemLog(APP_VERSION)], 'workout-problems.txt', { type: 'text/plain' })); } catch { toast(t('shareFailed')); }
        }, 'wide'))),
    tabs('backup'),
  ];
}

async function exportBackup() {
  const text = makeBackup(data, APP_VERSION);
  const now = new Date();
  const name = `workout-backup-${localDate(now)}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}.json`;
  const file = new File([text], name, { type: 'application/json' });
  try { if (!await shareFile(file)) return; } catch { toast(t('shareFailed')); return; }
  const record = { key: 'lastExport', value: now.toISOString() };
  data.meta = [...data.meta.filter((m) => m.key !== 'lastExport'), record];
  save('meta', record);
  if (location.hash === '#backup') refresh();
}

const summary = (d) => listOf([t('exercises', { n: d.exercises.filter((e) => !e.archived).length }), t('images', { n: d.images.length }),
  t('routines', { n: d.templates.length }), t('sessions', { n: d.sessions.length })]);

async function importBackup(file) {
  let backup;
  try { backup = readFile(await file.text()); } catch (error) {
    openSheet(t('importStopped'), h('p', {}, error.message), button(t('ok'), closeSheet, 'wide'));
    return;
  }
  const dated = backup.exportedAt && !Number.isNaN(Date.parse(backup.exportedAt));
  const source = dated ? t('inFileFrom', { date: showDate(localDate(new Date(backup.exportedAt))) }) : t('inFile');
  openSheet(t('replaceAsk'),
    h('p', {}, h('b', {}, t('onPhone')), t('sentence', { text: summary(data) })),
    h('p', {}, h('b', {}, source), t('sentence', { text: summary(backup.data) })),
    activeSession() && h('p', { class: 'pinned' }, t('replacesActive')),
    h('p', { class: 'muted' }, t('exportFirst')),
    button(t('replace'), async () => {
      closeSheet();
      try { await store.replaceEverything(backup.data); } catch { toast(t('importFailed')); return; }
      data = await store.loadEverything();
      prepare();
      go(activeSession() ? 'workout' : 'home');
      toast(t('imported'));
    }, 'danger wide'),
    button(t('cancel'), closeSheet, 'wide'));
}

// ---------- Offline copy and updates ----------

// Shows a new status without closing anything that is open.
function redrawIfIdle() {
  if (!sheet.open && !document.querySelector('.body-screen') && ['', '#recovery', '#home', '#backup'].includes(location.hash)) refresh();
}

// The colours fade by the hour, so they are redrawn when the app is opened again.
document.addEventListener('visibilitychange', () => { if (!document.hidden && data && !sheet.open && !document.querySelector('.body-screen') && ['', '#recovery', '#home'].includes(location.hash)) refresh(); });

let updating = false;
function useUpdate() {
  if (activeSession() || !waitingUpdate) return;
  updating = true;
  waitingUpdate.postMessage('use-new-version');
}

async function setUpOffline() {
  if (inApp) { offlineReady = true; return; } // Everything is inside the iPhone app, and the App Store updates it.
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

// After loading what is saved, also from a backup. The warm-ups are added once, so one that is removed stays away.
function prepare() {
  useUnit(savedMeta('unit'));
  useBody(savedMeta('body'));
  useRules(savedMeta('rules'));
  Object.keys(SHARES).forEach((label) => useShare(label, savedMeta(shareKey(label))));
  if (!data.meta.length && ['exercises', 'templates', 'sessions'].every((kind) => !data[kind].length)) saveMeta('beginner', { ask: true });
  useBeginner(savedMeta('beginner'));
  useWarmups(savedMeta('warmups'));
  if (data.meta.some((m) => m.key === 'warmupsGiven')) return;
  const record = { key: 'warmupsGiven', value: true };
  data.meta.push(record);
  quiet(store.saveTogether({ templates: giveWarmups(data.templates), meta: [record] }));
}

document.documentElement.lang = LOCALE;

async function start() {
  try {
    data = await store.loadEverything();
    prepare();
  } catch {
    app.replaceChildren(h('main', {}, h('div', { class: 'empty' }, h('h1', {}, t('cannotOpen')),
      h('p', {}, t('cannotOpenHelp')), button(t('tryAgain'), () => location.reload(), 'main'))));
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
