// What the app says about each exercise. The keys match movements.js, and saved exercises point to them, so never rename or remove one.
//   muscles   names from MUSCLES in the app, main one first: it decides the section
//   ends      the names of the two ends of the movement, at t = 0 and t = 1
import { MOVEMENTS } from './movements.js';

const MAIN = '#ff7a7d', HELPING = '#f5c518';

export const EXERCISES = {
  'dumbbell-bench-press': {
    name: 'Dumbbell bench press', equipment: 'Dumbbell', muscles: ['Chest', 'Shoulders', 'Triceps'],
    main: 'chest', helping: 'front of shoulders, triceps', ends: ['Down', 'Up'],
    steps: [
      'Lie back with a dumbbell in each hand, feet flat on the floor and shoulder blades pulled back and down.',
      'Start with your arms straight, the dumbbells above your shoulders and your palms facing your feet.',
      'Breathe in and lower slowly to the sides of your chest, with your elbows partway out.',
      'Breathe out and press up until your arms are straight. Don’t bang the dumbbells together.',
    ],
  },
  'incline-dumbbell-press': {
    name: 'Incline dumbbell press', equipment: 'Dumbbell', muscles: ['Chest', 'Shoulders', 'Triceps'],
    main: 'chest, mostly the upper part', helping: 'front of shoulders, triceps', ends: ['Down', 'Up'],
    steps: [
      'Set the bench to about 30 degrees. Sit back with your feet flat on the floor and your shoulder blades pulled back.',
      'Start with your arms straight, the dumbbells above your shoulders and your palms facing your feet.',
      'Breathe in and lower slowly to the sides of your upper chest, with your elbows partway out.',
      'Breathe out and press straight up until your arms are straight.',
    ],
  },
  'neutral-grip-dumbbell-press': {
    name: 'Neutral-grip dumbbell press', equipment: 'Dumbbell', muscles: ['Chest', 'Triceps', 'Shoulders'],
    main: 'chest', helping: 'triceps, front of shoulders', ends: ['Down', 'Up'],
    steps: [
      'Lie back with your feet flat on the floor and your shoulder blades pulled back and down.',
      'Start with your arms straight above your chest and your palms facing each other.',
      'Breathe in and lower slowly to the sides of your chest, keeping your elbows close to your body.',
      'Breathe out and press up until your arms are straight, with your palms still facing each other.',
    ],
  },
  'decline-dumbbell-press': {
    name: 'Decline dumbbell press', equipment: 'Dumbbell', muscles: ['Chest', 'Triceps', 'Shoulders'],
    main: 'chest, mostly the lower part', helping: 'triceps, front of shoulders', ends: ['Down', 'Up'],
    steps: [
      'Set the bench to a slight decline, about 15 to 30 degrees. Hook your legs under the pad before you lie back.',
      'Start with your arms straight, the dumbbells above your chest and your palms facing your feet.',
      'Breathe in and lower slowly to the sides of your chest, with your elbows partway out.',
      'Breathe out and press up until your arms are straight.',
    ],
  },
  'dumbbell-flyes': {
    name: 'Dumbbell flyes', equipment: 'Dumbbell', muscles: ['Chest', 'Shoulders'],
    main: 'chest', helping: 'front of shoulders', ends: ['Open', 'Together'],
    steps: [
      'Lie back with your feet flat on the floor. Hold the dumbbells above your chest, palms facing each other.',
      'Bend your elbows slightly and keep that same bend throughout.',
      'Breathe in and open your arms in a wide arc until the dumbbells are level with your chest, no lower.',
      'Breathe out and squeeze your chest to bring them back together along the same arc.',
    ],
  },
  'incline-dumbbell-flyes': {
    name: 'Incline dumbbell flyes', equipment: 'Dumbbell', muscles: ['Chest', 'Shoulders'],
    main: 'chest, mostly the upper part', helping: 'front of shoulders', ends: ['Open', 'Together'],
    steps: [
      'Set the bench to about 30 degrees. Sit back with your feet flat and the dumbbells above your chest, palms facing each other.',
      'Bend your elbows slightly and keep that same bend throughout.',
      'Breathe in and open your arms in a wide arc until the dumbbells are level with your chest, no lower.',
      'Breathe out and squeeze your chest to bring them back together along the same arc.',
    ],
  },
  'dumbbell-pullover': {
    name: 'Dumbbell pullover', equipment: 'Dumbbell', muscles: ['Chest', 'Lats', 'Triceps'],
    main: 'chest', helping: 'lats, triceps', ends: ['Behind', 'Above'],
    steps: [
      'Lie along the bench with your feet flat on the floor. Hold one dumbbell upright in both hands, just under its top end.',
      'Start with it above your chest, arms almost straight.',
      'Breathe in and lower it slowly back behind your head, only as far as feels comfortable. Don’t let your lower back arch.',
      'Breathe out and pull it back up over your chest, keeping the same slight bend in your elbows.',
    ],
  },
};
// The muscle map uses the same working muscles as the moving figure.
for (const [key, exercise] of Object.entries(EXERCISES)) {
  exercise.colours = Object.fromEntries(Object.entries(MOVEMENTS[key].works).map(([name, part]) => [name, part === 'main' ? MAIN : HELPING]));
}
