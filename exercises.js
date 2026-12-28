// What the app says about each exercise. The keys match movements.js, and saved exercises point to them, so never rename or remove one.
//   muscles   names from MUSCLES in the app, main one first: it decides the section
//   main, helping  the muscles in words. The coloured ones are in "works" in movements.js
//   ends      the names of the two ends of the movement, at t = 0 and t = 1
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
    main: 'chest', helping: 'front of shoulders, biceps', ends: ['Open', 'Together'],
    steps: [
      'Lie back with your feet flat on the floor. Hold the dumbbells above your chest, palms facing each other.',
      'Bend your elbows slightly and keep that same bend throughout.',
      'Breathe in and open your arms in a wide arc until the dumbbells are level with your chest, no lower.',
      'Breathe out and squeeze your chest to bring them back together along the same arc.',
    ],
  },
  'incline-dumbbell-flyes': {
    name: 'Incline dumbbell flyes', equipment: 'Dumbbell', muscles: ['Chest', 'Shoulders'],
    main: 'chest, mostly the upper part', helping: 'front of shoulders, biceps', ends: ['Open', 'Together'],
    steps: [
      'Set the bench to about 30 degrees. Sit back with your feet flat and the dumbbells above your chest, palms facing each other.',
      'Bend your elbows slightly and keep that same bend throughout.',
      'Breathe in and open your arms in a wide arc until the dumbbells are level with your chest, no lower.',
      'Breathe out and squeeze your chest to bring them back together along the same arc.',
    ],
  },
  'dumbbell-pullover': {
    name: 'Dumbbell pullover', equipment: 'Dumbbell', muscles: ['Chest', 'Lats', 'Triceps'],
    main: 'chest', helping: 'lats, triceps, back of shoulders', ends: ['Behind', 'Above'],
    steps: [
      'Lie along the bench with your feet flat on the floor. Hold one dumbbell upright in both hands, just under its top end.',
      'Start with it above your chest, arms almost straight.',
      'Breathe in and lower it slowly back behind your head, only as far as feels comfortable. Don’t let your lower back arch.',
      'Breathe out and pull it back up over your chest, keeping the same slight bend in your elbows.',
    ],
  },
  'dumbbell-shoulder-press': {
    name: 'Dumbbell shoulder press', equipment: 'Dumbbell', muscles: ['Shoulders', 'Triceps'],
    main: 'front and side of shoulders', helping: 'triceps, upper traps, upper chest', ends: ['Down', 'Up'],
    steps: [
      'Set the back of the bench almost upright. Sit back against it with your feet flat on the floor.',
      'Hold the dumbbells beside your ears, palms facing forward, with your elbows slightly in front of your body.',
      'Breathe out and press straight up until your arms are straight. Don’t arch your lower back.',
      'Breathe in and lower slowly until the dumbbells are level with your ears again.',
    ],
  },
  'arnold-press': {
    name: 'Arnold press', equipment: 'Dumbbell', muscles: ['Shoulders', 'Triceps'],
    main: 'front and side of shoulders', helping: 'triceps, upper traps, upper chest', ends: ['Down', 'Up'],
    steps: [
      'Sit back against an almost upright bench with your feet flat on the floor.',
      'Hold the dumbbells in front of your shoulders with your elbows bent and your palms facing you.',
      'Breathe out and press up, opening your elbows and turning your palms so they face forward at the top.',
      'Breathe in and lower slowly, turning your palms back to face you.',
    ],
  },
  'dumbbell-lateral-raise': {
    name: 'Dumbbell lateral raise', equipment: 'Dumbbell', muscles: ['Shoulders', 'Traps'],
    main: 'side of shoulders', helping: 'traps, front and back of shoulders', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with a dumbbell at each side, palms facing your body and elbows slightly bent.',
      'Breathe out and raise your arms out to the sides, leading with your elbows.',
      'Stop at shoulder height. Don’t swing or shrug.',
      'Breathe in and lower slowly to your sides.',
    ],
  },
  'dumbbell-front-raise': {
    name: 'Dumbbell front raise', equipment: 'Dumbbell', muscles: ['Shoulders'],
    main: 'front of shoulders', helping: 'upper chest, side of shoulders, traps', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with the dumbbells in front of your thighs, palms facing your legs and elbows slightly bent.',
      'Breathe out and raise both arms straight out in front of you.',
      'Stop at shoulder height. Don’t lean back or swing.',
      'Breathe in and lower slowly to your thighs.',
    ],
  },
  'dumbbell-rear-delt-raise': {
    name: 'Dumbbell rear delt raise', equipment: 'Dumbbell', muscles: ['Shoulders', 'Upper back'],
    main: 'back of shoulders', helping: 'middle of the traps, upper back, side of shoulders', ends: ['Down', 'Up'],
    steps: [
      'Bend your knees slightly and lean forward from your hips with a flat back.',
      'Let the dumbbells hang under your shoulders, palms facing each other and elbows slightly bent.',
      'Breathe out and raise your arms out to the sides until your upper arms are level with your back.',
      'Breathe in and lower slowly. Use a light weight so you don’t have to swing.',
    ],
  },
  'dumbbell-upright-row': {
    name: 'Dumbbell upright row', equipment: 'Dumbbell', muscles: ['Shoulders', 'Traps', 'Biceps'],
    main: 'side of shoulders', helping: 'traps, front of shoulders, biceps', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with the dumbbells in front of your thighs, palms facing your legs.',
      'Breathe out and lift your elbows up and out to the sides, keeping the dumbbells close to your body.',
      'Stop when your elbows reach shoulder height, or lower if your shoulders feel pinched.',
      'Breathe in and lower slowly to your thighs.',
    ],
  },
  'one-arm-dumbbell-row': {
    name: 'One-arm dumbbell row', equipment: 'Dumbbell', muscles: ['Lats', 'Traps', 'Upper back', 'Biceps'],
    main: 'lats, middle of the traps', helping: 'upper back, back of shoulders, biceps', ends: ['Down', 'Up'],
    steps: [
      'Put your left hand and left knee on a bench, with your right foot on the floor and your back flat.',
      'Let the dumbbell hang straight down from your right shoulder, palm facing your body.',
      'Breathe out and pull your elbow up and back, close to your side, until the dumbbell is beside your lower ribs. Don’t twist your body.',
      'Breathe in and lower slowly until your arm is straight. Finish the set, then swap sides.',
    ],
  },
  'bent-over-dumbbell-row': {
    name: 'Bent-over dumbbell row', equipment: 'Dumbbell', muscles: ['Lats', 'Traps', 'Upper back', 'Biceps', 'Lower back'],
    main: 'lats, middle of the traps', helping: 'upper back, back of shoulders, biceps, lower back', ends: ['Down', 'Up'],
    steps: [
      'Bend your knees slightly and push your hips back until you are leaning well forward, with a flat back.',
      'Let the dumbbells hang straight down, palms facing each other.',
      'Breathe out and pull your elbows up and back, close to your sides, until the dumbbells are beside your waist. Squeeze your shoulder blades together.',
      'Breathe in and lower slowly until your arms are straight. Keep your body still throughout.',
    ],
  },
  'chest-supported-dumbbell-row': {
    name: 'Chest-supported dumbbell row', equipment: 'Dumbbell', muscles: ['Lats', 'Traps', 'Upper back', 'Biceps'],
    main: 'lats, middle of the traps', helping: 'upper back, back of shoulders, biceps', ends: ['Down', 'Up'],
    steps: [
      'Set the bench to about 40 degrees. Lie with your chest on it, your head above the top and the balls of your feet on the floor.',
      'Let the dumbbells hang straight down, palms facing each other.',
      'Breathe out and pull your elbows up and back, squeezing your shoulder blades together. Keep your chest on the bench.',
      'Pause for a moment, then breathe in and lower slowly until your arms are straight.',
    ],
  },
  'dumbbell-shrug': {
    name: 'Dumbbell shrug', equipment: 'Dumbbell', muscles: ['Traps', 'Forearms'],
    main: 'upper traps', helping: 'middle of the traps, forearms', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with a dumbbell at each side, palms facing your body and arms straight.',
      'Breathe out and lift your shoulders straight up towards your ears. Don’t roll them or bend your elbows.',
      'Hold for a second at the top, with your neck relaxed.',
      'Breathe in and lower slowly until your shoulders are all the way down.',
    ],
  },
  'dumbbell-biceps-curl': {
    name: 'Dumbbell biceps curl', equipment: 'Dumbbell', muscles: ['Biceps', 'Forearms'],
    main: 'biceps', helping: 'outer forearms, front of shoulders', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with a dumbbell at each side, arms straight and palms facing your body.',
      'Breathe out and bend your elbows to lift the dumbbells straight up, turning your palms up as they pass your thighs. Keep your upper arms still.',
      'Stop with the dumbbells at your outer chest, palms facing your shoulders, and squeeze your biceps. Don’t swing or lean back.',
      'Breathe in and lower slowly, turning your palms back in, until your arms are straight again.',
    ],
  },
  'dumbbell-hammer-curl': {
    name: 'Dumbbell hammer curl', equipment: 'Dumbbell', muscles: ['Biceps', 'Forearms'],
    main: 'biceps, and the brachialis underneath them', helping: 'outer forearms, front of shoulders', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with a dumbbell at each side, arms straight and palms facing your body.',
      'Breathe out and bend your elbows to lift the dumbbells, keeping your palms facing each other the whole way.',
      'Stop with the dumbbells in front of your shoulders and pause. Keep your elbows by your sides and don’t swing.',
      'Breathe in and lower slowly until your arms are straight again.',
    ],
  },
  'incline-dumbbell-curl': {
    name: 'Incline dumbbell curl', equipment: 'Dumbbell', muscles: ['Biceps', 'Forearms'],
    main: 'biceps', helping: 'brachialis (under the biceps), outer forearms', ends: ['Down', 'Up'],
    steps: [
      'Set the bench to about 55 degrees. Sit back with your shoulders against it, legs close together and feet flat on the floor.',
      'Let your arms hang straight down, a little behind your body, with your palms facing in.',
      'Breathe out and curl up to your outer chest, turning your palms up once past your thighs. Don’t let your elbows drift forward.',
      'Breathe in and lower slowly until your arms are straight and you feel a stretch.',
    ],
  },
  'dumbbell-concentration-curl': {
    name: 'Dumbbell concentration curl', equipment: 'Dumbbell', muscles: ['Biceps', 'Forearms'],
    main: 'biceps', helping: 'brachialis (under the biceps), outer forearms', ends: ['Down', 'Up'],
    steps: [
      'Sit on the end of a bench with your feet wide. Lean forward and rest your left hand on your left thigh.',
      'Hold the dumbbell in your right hand, with the back of your upper arm against your inner thigh and your arm almost straight.',
      'Breathe out and curl the dumbbell up towards your shoulder. Keep your upper arm still against your thigh, and squeeze at the top.',
      'Breathe in and lower slowly. Finish the set, then swap sides.',
    ],
  },
  'one-arm-dumbbell-preacher-curl': {
    name: 'One-arm dumbbell preacher curl', equipment: 'Dumbbell', muscles: ['Biceps', 'Forearms'],
    main: 'biceps', helping: 'brachialis (under the biceps), outer forearms', ends: ['Down', 'Up'],
    steps: [
      'Sit at a preacher bench with the top of the pad close to your armpit. Rest the back of your upper arm on the pad, palm up.',
      'Start with your arm almost straight and your other hand resting on the pad.',
      'Breathe out and curl the dumbbell up to shoulder height, keeping your upper arm on the pad.',
      'Breathe in and lower slowly, without letting it drop. Finish the set, then swap sides.',
    ],
  },
  'overhead-dumbbell-triceps-extension': {
    name: 'Overhead dumbbell triceps extension', equipment: 'Dumbbell', muscles: ['Triceps', 'Shoulders'],
    main: 'triceps, with a long stretch', helping: 'shoulders, to hold your arms up', ends: ['Down', 'Up'],
    steps: [
      'Sit tall with your feet flat. Hold one dumbbell upright, both palms flat under the top plate and your thumbs round the handle.',
      'Start with your arms straight overhead and the dumbbell just behind your head.',
      'Breathe in and bend only your elbows to lower it slowly behind your head. Keep your upper arms still and don’t let your elbows drift wide.',
      'Breathe out and straighten your arms, then squeeze your triceps. Don’t arch your back.',
    ],
  },
  'lying-dumbbell-triceps-extension': {
    name: 'Lying dumbbell triceps extension', equipment: 'Dumbbell', muscles: ['Triceps', 'Forearms'],
    main: 'triceps', helping: 'forearms, to keep your wrists steady', ends: ['Down', 'Up'],
    steps: [
      'Lie on a bench with your feet flat. Hold the dumbbells above your shoulders, arms straight and palms facing each other.',
      'Breathe in and bend only your elbows to lower the dumbbells slowly beside your ears.',
      'Keep your upper arms still and your elbows pointing up, not out to the sides.',
      'Breathe out and straighten your arms, then squeeze your triceps. Also called a skull crusher, so choose a weight you can control.',
    ],
  },
  'dumbbell-triceps-kickback': {
    name: 'Dumbbell triceps kickback', equipment: 'Dumbbell', muscles: ['Triceps', 'Shoulders'],
    main: 'triceps', helping: 'back of shoulders, lower back', ends: ['Down', 'Up'],
    steps: [
      'Put your left hand and left knee on a bench, with your right foot on the floor and your back flat.',
      'Lift your right elbow until your upper arm is level with your body. Let your forearm hang straight down, palm facing in.',
      'Breathe out and straighten your arm behind you, moving only your forearm. Squeeze your triceps for a second.',
      'Breathe in and lower slowly until your forearm hangs down again. Finish the set, then swap sides.',
    ],
  },
};
