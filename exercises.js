// What the app says about each exercise. The keys match movements.js, and saved exercises point to them, so never rename or remove one.
//   muscles   names from MUSCLES in the app, main one first: it decides the section
//   main, helping  the muscles in words. The coloured ones are in "works" in movements.js
//   ends      the names of the two ends of the movement, at t = 0 and t = 1
export const EXERCISES = {
  'dumbbell-bench-press': {
    name: 'Dumbbell bench press', equipment: 'Dumbbell', muscles: ['Chest', 'Shoulders', 'Triceps'],
    main: 'pecs', helping: 'front delts, triceps', ends: ['Down', 'Up'],
    steps: [
      'Lie back with a dumbbell in each hand, feet flat on the floor and shoulder blades pulled back and down.',
      'Start with your arms straight, the dumbbells above your shoulders and your palms facing your feet.',
      'Breathe in and lower slowly to the sides of your chest, with your elbows partway out.',
      'Breathe out and press up until your arms are straight. Don’t bang the dumbbells together.',
    ],
  },
  'incline-dumbbell-press': {
    name: 'Incline dumbbell press', equipment: 'Dumbbell', muscles: ['Chest', 'Shoulders', 'Triceps'],
    main: 'pecs, mostly the upper part', helping: 'front delts, triceps', ends: ['Down', 'Up'],
    steps: [
      'Set the bench to about 30 degrees. Sit back with your feet flat on the floor and your shoulder blades pulled back.',
      'Start with your arms straight, the dumbbells above your shoulders and your palms facing your feet.',
      'Breathe in and lower slowly to the sides of your upper chest, with your elbows partway out.',
      'Breathe out and press straight up until your arms are straight.',
    ],
  },
  'neutral-grip-dumbbell-press': {
    name: 'Neutral-grip dumbbell press', equipment: 'Dumbbell', muscles: ['Chest', 'Triceps', 'Shoulders'],
    main: 'pecs', helping: 'triceps, front delts', ends: ['Down', 'Up'],
    steps: [
      'Lie back with your feet flat on the floor and your shoulder blades pulled back and down.',
      'Start with your arms straight above your chest and your palms facing each other.',
      'Breathe in and lower slowly to the sides of your chest, keeping your elbows close to your body.',
      'Breathe out and press up until your arms are straight, with your palms still facing each other.',
    ],
  },
  'decline-dumbbell-press': {
    name: 'Decline dumbbell press', equipment: 'Dumbbell', muscles: ['Chest', 'Triceps', 'Shoulders'],
    main: 'pecs, mostly the lower part', helping: 'triceps, front delts', ends: ['Down', 'Up'],
    steps: [
      'Set the bench to a slight decline, about 15 to 30 degrees. Hook your legs under the pad before you lie back.',
      'Start with your arms straight, the dumbbells above your chest and your palms facing your feet.',
      'Breathe in and lower slowly to the sides of your chest, with your elbows partway out.',
      'Breathe out and press up until your arms are straight.',
    ],
  },
  'dumbbell-flyes': {
    name: 'Dumbbell flyes', equipment: 'Dumbbell', muscles: ['Chest', 'Shoulders'],
    main: 'pecs', helping: 'front delts, biceps', ends: ['Open', 'Together'],
    steps: [
      'Lie back with your feet flat on the floor. Hold the dumbbells above your chest, palms facing each other.',
      'Bend your elbows slightly and keep that same bend throughout.',
      'Breathe in and open your arms in a wide arc until the dumbbells are level with your chest, no lower.',
      'Breathe out and squeeze your pecs to bring them back together along the same arc.',
    ],
  },
  'incline-dumbbell-flyes': {
    name: 'Incline dumbbell flyes', equipment: 'Dumbbell', muscles: ['Chest', 'Shoulders'],
    main: 'pecs, mostly the upper part', helping: 'front delts, biceps', ends: ['Open', 'Together'],
    steps: [
      'Set the bench to about 30 degrees. Sit back with your feet flat and the dumbbells above your chest, palms facing each other.',
      'Bend your elbows slightly and keep that same bend throughout.',
      'Breathe in and open your arms in a wide arc until the dumbbells are level with your chest, no lower.',
      'Breathe out and squeeze your pecs to bring them back together along the same arc.',
    ],
  },
  'dumbbell-pullover': {
    name: 'Dumbbell pullover', equipment: 'Dumbbell', muscles: ['Chest', 'Lats', 'Triceps'],
    main: 'pecs', helping: 'lats, triceps, rear delts', ends: ['Behind', 'Above'],
    steps: [
      'Lie along the bench with your feet flat on the floor. Hold one dumbbell upright in both hands, just under its top end.',
      'Start with it above your chest, arms almost straight.',
      'Breathe in and lower it slowly back behind your head, only as far as feels comfortable. Don’t let your lower back arch.',
      'Breathe out and pull it back up over your chest, keeping the same slight bend in your elbows.',
    ],
  },
  'dumbbell-shoulder-press': {
    name: 'Dumbbell shoulder press', equipment: 'Dumbbell', muscles: ['Shoulders', 'Triceps'],
    main: 'front and side delts', helping: 'triceps, upper traps, upper pecs', ends: ['Down', 'Up'],
    steps: [
      'Set the back of the bench almost upright. Sit back against it with your feet flat on the floor.',
      'Hold the dumbbells beside your ears, palms facing forward, with your elbows slightly in front of your body.',
      'Breathe out and press straight up until your arms are straight. Don’t arch your lower back.',
      'Breathe in and lower slowly until the dumbbells are level with your ears again.',
    ],
  },
  'arnold-press': {
    name: 'Arnold press', equipment: 'Dumbbell', muscles: ['Shoulders', 'Triceps'],
    main: 'front and side delts', helping: 'triceps, upper traps, upper pecs', ends: ['Down', 'Up'],
    steps: [
      'Sit back against an almost upright bench with your feet flat on the floor.',
      'Hold the dumbbells in front of your shoulders with your elbows bent and your palms facing you.',
      'Breathe out and press up, opening your elbows and turning your palms so they face forward at the top.',
      'Breathe in and lower slowly, turning your palms back to face you.',
    ],
  },
  'dumbbell-lateral-raise': {
    name: 'Dumbbell lateral raise', equipment: 'Dumbbell', muscles: ['Shoulders', 'Traps'],
    main: 'side delts', helping: 'traps, front and rear delts', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with a dumbbell at each side, palms facing your body and elbows slightly bent.',
      'Breathe out and raise your arms out to the sides, leading with your elbows.',
      'Stop at shoulder height. Don’t swing or shrug.',
      'Breathe in and lower slowly to your sides.',
    ],
  },
  'dumbbell-front-raise': {
    name: 'Dumbbell front raise', equipment: 'Dumbbell', muscles: ['Shoulders'],
    main: 'front delts', helping: 'upper pecs, side delts, traps', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with the dumbbells in front of your thighs, palms facing your legs and elbows slightly bent.',
      'Breathe out and raise both arms straight out in front of you.',
      'Stop at shoulder height. Don’t lean back or swing.',
      'Breathe in and lower slowly to your thighs.',
    ],
  },
  'dumbbell-rear-delt-raise': {
    name: 'Dumbbell rear delt raise', equipment: 'Dumbbell', muscles: ['Shoulders', 'Upper back'],
    main: 'rear delts', helping: 'middle traps, infraspinatus, side delts', ends: ['Down', 'Up'],
    steps: [
      'Bend your knees slightly and lean forward from your hips with a flat back.',
      'Let the dumbbells hang under your shoulders, palms facing each other and elbows slightly bent.',
      'Breathe out and raise your arms out to the sides until your upper arms are level with your back.',
      'Breathe in and lower slowly. Use a light weight so you don’t have to swing.',
    ],
  },
  'dumbbell-upright-row': {
    name: 'Dumbbell upright row', equipment: 'Dumbbell', muscles: ['Shoulders', 'Traps', 'Biceps'],
    main: 'side delts', helping: 'traps, front delts, biceps', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with the dumbbells in front of your thighs, palms facing your legs.',
      'Breathe out and lift your elbows up and out to the sides, keeping the dumbbells close to your body.',
      'Stop when your elbows reach shoulder height, or lower if your shoulders feel pinched.',
      'Breathe in and lower slowly to your thighs.',
    ],
  },
  'one-arm-dumbbell-row': {
    name: 'One-arm dumbbell row', equipment: 'Dumbbell', muscles: ['Lats', 'Traps', 'Upper back', 'Biceps'],
    main: 'lats, middle traps', helping: 'teres major, infraspinatus, rear delts, biceps', ends: ['Down', 'Up'],
    steps: [
      'Put your left hand and left knee on a bench, with your right foot on the floor and your back flat.',
      'Let the dumbbell hang straight down from your right shoulder, palm facing your body.',
      'Breathe out and pull your elbow up and back, close to your side, until the dumbbell is beside your lower ribs. Don’t twist your body.',
      'Breathe in and lower slowly until your arm is straight. Finish the set, then swap sides.',
    ],
  },
  'bent-over-dumbbell-row': {
    name: 'Bent-over dumbbell row', equipment: 'Dumbbell', muscles: ['Lats', 'Traps', 'Upper back', 'Biceps', 'Lower back'],
    main: 'lats, middle traps', helping: 'teres major, infraspinatus, rear delts, biceps, erectors', ends: ['Down', 'Up'],
    steps: [
      'Bend your knees slightly and push your hips back until you are leaning well forward, with a flat back.',
      'Let the dumbbells hang straight down, palms facing each other.',
      'Breathe out and pull your elbows up and back, close to your sides, until the dumbbells are beside your waist. Squeeze your shoulder blades together.',
      'Breathe in and lower slowly until your arms are straight. Keep your body still throughout.',
    ],
  },
  'chest-supported-dumbbell-row': {
    name: 'Chest-supported dumbbell row', equipment: 'Dumbbell', muscles: ['Lats', 'Traps', 'Upper back', 'Biceps'],
    main: 'lats, middle traps', helping: 'teres major, infraspinatus, rear delts, biceps', ends: ['Down', 'Up'],
    steps: [
      'Set the bench to about 40 degrees. Lie with your chest on it, your head above the top and the balls of your feet on the floor.',
      'Let the dumbbells hang straight down, palms facing each other.',
      'Breathe out and pull your elbows up and back, squeezing your shoulder blades together. Keep your chest on the bench.',
      'Pause for a moment, then breathe in and lower slowly until your arms are straight.',
    ],
  },
  'dumbbell-shrug': {
    name: 'Dumbbell shrug', equipment: 'Dumbbell', muscles: ['Traps', 'Forearms'],
    main: 'upper traps', helping: 'middle traps, forearms', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with a dumbbell at each side, palms facing your body and arms straight.',
      'Breathe out and lift your shoulders straight up towards your ears. Don’t roll them or bend your elbows.',
      'Hold for a second at the top, with your neck relaxed.',
      'Breathe in and lower slowly until your shoulders are all the way down.',
    ],
  },
  'dumbbell-biceps-curl': {
    name: 'Dumbbell biceps curl', equipment: 'Dumbbell', muscles: ['Biceps', 'Forearms'],
    main: 'biceps', helping: 'outer forearms, front delts', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with a dumbbell at each side, arms straight and palms facing your body.',
      'Breathe out and bend your elbows to lift the dumbbells straight up, turning your palms up as they pass your thighs. Keep your upper arms still.',
      'Stop with the dumbbells at your outer chest, palms facing your shoulders, and squeeze your biceps. Don’t swing or lean back.',
      'Breathe in and lower slowly, turning your palms back in, until your arms are straight again.',
    ],
  },
  'dumbbell-hammer-curl': {
    name: 'Dumbbell hammer curl', equipment: 'Dumbbell', muscles: ['Biceps', 'Forearms'],
    main: 'biceps, and the brachialis underneath them', helping: 'outer forearms, front delts', ends: ['Down', 'Up'],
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
    main: 'triceps, with a long stretch', helping: 'front and side delts, to hold your arms up', ends: ['Down', 'Up'],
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
    main: 'triceps', helping: 'rear delts, erectors', ends: ['Down', 'Up'],
    steps: [
      'Put your left hand and left knee on a bench, with your right foot on the floor and your back flat.',
      'Lift your right elbow until your upper arm is level with your body. Let your forearm hang straight down, palm facing in.',
      'Breathe out and straighten your arm behind you, moving only your forearm. Squeeze your triceps for a second.',
      'Breathe in and lower slowly until your forearm hangs down again. Finish the set, then swap sides.',
    ],
  },
  // Legs. "Thighs" at the front are the quads.
  'dumbbell-squat': {
    name: 'Dumbbell squat', equipment: 'Dumbbell', muscles: ['Quads', 'Glutes', 'Adductors', 'Hamstrings'],
    main: 'quads (front of thighs), glutes', helping: 'adductors, hamstrings, erectors', ends: ['Down', 'Up'],
    steps: [
      'Stand with your feet shoulder-width apart, toes turned out a little, a dumbbell at each side.',
      'Breathe in, sit your hips back and bend your knees. Keep your chest up, your back flat and your knees in line with your toes.',
      'Go down until your thighs are about level with the floor, letting your arms hang straight.',
      'Breathe out and push through your whole foot to stand tall.',
    ],
  },
  'goblet-squat': {
    name: 'Goblet squat', equipment: 'Dumbbell', muscles: ['Quads', 'Glutes', 'Adductors', 'Core'],
    main: 'quads (front of thighs), glutes', helping: 'adductors, hamstrings, erectors, abs', ends: ['Down', 'Up'],
    steps: [
      'Hold one dumbbell upright close to your chest, both palms under the top plate. Stand a little wider than your hips, toes turned out.',
      'Breathe in and squat down between your hips, chest up. Your elbows go down inside your knees.',
      'Stop when your thighs are level with the floor, or a little lower if your back stays flat and your heels stay down.',
      'Breathe out and push through your whole foot to stand, keeping the dumbbell close.',
    ],
  },
  'dumbbell-romanian-deadlift': {
    name: 'Dumbbell Romanian deadlift', equipment: 'Dumbbell', muscles: ['Hamstrings', 'Glutes', 'Lower back', 'Adductors'],
    main: 'hamstrings (back of thighs), glutes', helping: 'erectors, adductors, forearms', ends: ['Down', 'Up'],
    steps: [
      'Stand with your feet hip-width apart, dumbbells in front of your thighs, palms facing you and knees slightly bent.',
      'Breathe in and push your hips straight back. Keep your back flat and the dumbbells close to your legs.',
      'Keep the same small knee bend. Stop at a strong hamstring stretch, with the dumbbells between just below the knees and mid-shin.',
      'Breathe out and drive your hips forward to stand tall. Don’t lean back at the top.',
    ],
  },
  'dumbbell-bulgarian-split-squat': {
    name: 'Dumbbell Bulgarian split squat', equipment: 'Dumbbell', muscles: ['Quads', 'Glutes', 'Hamstrings', 'Adductors'],
    main: 'quads and glutes of the front leg', helping: 'hamstrings, side glutes, adductors', ends: ['Down', 'Up'],
    steps: [
      'Stand a long step in front of a bench with a dumbbell at each side. Rest the top of your back foot on the bench.',
      'Breathe in and bend your front knee to lower straight down, leaning forward only slightly.',
      'Stop when your front thigh is about level with the floor, front heel down and knee in line with your toes.',
      'Breathe out and push through your front foot to rise. Finish the set, then swap legs.',
    ],
  },
  'dumbbell-reverse-lunge': {
    name: 'Dumbbell reverse lunge', equipment: 'Dumbbell', muscles: ['Quads', 'Glutes', 'Hamstrings', 'Adductors'],
    main: 'quads and glutes of the front leg', helping: 'hamstrings, side glutes, adductors', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with your feet hip-width apart and a dumbbell at each side.',
      'Breathe in and take a long step back onto the ball of your foot. Lower until both knees are bent to about 90 degrees.',
      'Stop with your back knee just above the floor. Keep your body upright and your front heel down.',
      'Breathe out, push through your front foot and bring your back foot forward again. Swap legs each rep, or finish one side first.',
    ],
  },
  'dumbbell-hip-thrust': {
    name: 'Dumbbell hip thrust', equipment: 'Dumbbell', muscles: ['Glutes', 'Hamstrings', 'Quads', 'Adductors'],
    main: 'glutes', helping: 'hamstrings, quads, adductors, erectors', ends: ['Down', 'Up'],
    steps: [
      'Sit on the floor with the bottom of your shoulder blades against a bench, feet flat. Rest a dumbbell across your hips and hold it there.',
      'Breathe out and push through your heels to lift your hips.',
      'Stop when your shoulders, hips and knees are in line and your shins are upright. Squeeze your glutes, chin tucked, without arching your back.',
      'Breathe in and lower slowly until your hips are just above the floor.',
    ],
  },
  'dumbbell-calf-raise': {
    name: 'Dumbbell calf raise', equipment: 'Dumbbell', muscles: ['Calves', 'Forearms'],
    main: 'calves', helping: 'forearms, to hold the dumbbells', ends: ['Down', 'Up'],
    steps: [
      'Stand with the balls of your feet on a low step, heels over the edge, a dumbbell at each side. A flat floor works too.',
      'Breathe out and rise as high as you can on the balls of your feet, knees straight. Squeeze for a second.',
      'Breathe in and lower slowly until your heels are just below the step and your calves feel a stretch. Don’t bounce.',
    ],
  },
  // Forearms
  'dumbbell-wrist-curl': {
    name: 'Dumbbell wrist curl', equipment: 'Dumbbell', muscles: ['Forearms'],
    main: 'inner forearms, which bend your wrists', helping: 'none', ends: ['Down', 'Up'],
    steps: [
      'Sit on a bench with your feet flat. Rest your forearms on your thighs, palms up, wrists just past your knees.',
      'Breathe in and let your hands bend back slowly until your forearms feel a comfortable stretch.',
      'Breathe out and curl your hands up as far as you can, moving only your wrists. Squeeze for a second.',
      'Lower slowly. Go light, as wrists tire quickly, and keep your forearms on your thighs.',
    ],
  },
  'dumbbell-reverse-wrist-curl': {
    name: 'Dumbbell reverse wrist curl', equipment: 'Dumbbell', muscles: ['Forearms'],
    main: 'outer forearms, which lift the backs of your hands', helping: 'none', ends: ['Down', 'Up'],
    steps: [
      'Sit on a bench with your feet flat. Rest your forearms on your thighs, palms down, wrists just past your knees.',
      'Breathe in and let your hands lower slowly towards the floor.',
      'Breathe out and lift the backs of your hands as high as you can, moving only your wrists. Pause for a second.',
      'Lower slowly. Use less weight than for the palms-up curl.',
    ],
  },
  'dumbbell-reverse-curl': {
    name: 'Dumbbell reverse curl', equipment: 'Dumbbell', muscles: ['Forearms', 'Biceps'],
    main: 'outer forearms, brachialis (under the biceps)', helping: 'biceps, front delts', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with the dumbbells in front of your thighs, palms facing your legs, elbows close to your sides.',
      'Breathe out and curl the weights up, palms facing down and wrists straight. Keep your upper arms still.',
      'Stop when your forearms are nearly upright, and squeeze for a second.',
      'Breathe in and lower slowly until your arms are almost straight. Use less weight than for a normal curl.',
    ],
  },
  // Core
  'dumbbell-crunch': {
    name: 'Dumbbell crunch', equipment: 'Dumbbell', muscles: ['Core'],
    main: 'abs', helping: 'obliques (sides of the waist)', ends: ['Down', 'Up'],
    steps: [
      'Lie on your back with your knees bent and feet flat. Hold one dumbbell by its ends, close to your upper chest.',
      'Breathe out, tuck your chin slightly and curl your head and shoulder blades off the floor.',
      'Keep your lower back on the floor. Squeeze your abs for a second at the top.',
      'Breathe in and lower slowly. Let your abs do the work rather than pulling with your neck.',
    ],
  },
  'dumbbell-russian-twist': {
    name: 'Dumbbell Russian twist', equipment: 'Dumbbell', muscles: ['Core'],
    main: 'obliques (sides of the waist)', helping: 'abs', ends: ['Left', 'Right'],
    steps: [
      'Sit on the floor with your knees bent and feet flat. Hold one dumbbell by its ends in front of your chest.',
      'Lean back until your abs tighten, about 45 degrees, with your back straight.',
      'Breathe out and turn your chest to one side, taking the dumbbell with you. Keep your hips and knees still.',
      'Breathe in through the middle, then turn to the other side. Turn from your waist, not just your arms.',
    ],
  },
  'dumbbell-side-bend': {
    name: 'Dumbbell side bend', equipment: 'Dumbbell', muscles: ['Core', 'Lower back'],
    main: 'obliques on the side without the dumbbell', helping: 'abs, erectors', ends: ['Down', 'Up'],
    steps: [
      'Stand with your feet hip-width apart, one dumbbell at your side and your other hand behind your head.',
      'Breathe in and bend slowly sideways towards the dumbbell, letting it slide down beside your thigh.',
      'Stop when you feel a stretch along your other side. Keep your hips still and don’t lean forward.',
      'Breathe out and pull yourself back up with that stretched side. Finish the set, then swap hands.',
    ],
  },
  'barbell-bench-press': {
    name: 'Barbell bench press', equipment: 'Barbell', muscles: ['Chest', 'Shoulders', 'Triceps'],
    main: 'pecs', helping: 'front delts, triceps', ends: ['Down', 'Up'],
    steps: [
      'Set safety pins just below chest height, or ask someone to spot you. Failing a rep without either can trap you under the bar.',
      'Lie with your eyes under the bar, feet flat and shoulder blades pulled back and down. Grip wider than your shoulders, thumbs wrapped round the bar.',
      'Lift the bar out of the hooks and hold it over your shoulders with straight arms.',
      'Breathe in and lower it slowly to your lower chest, elbows partway out. Touch lightly, without bouncing.',
      'Breathe out and press up and slightly back, until the bar is over your shoulders again.',
    ],
  },
  'incline-barbell-bench-press': {
    name: 'Incline barbell bench press', equipment: 'Barbell', muscles: ['Chest', 'Shoulders', 'Triceps'],
    main: 'pecs, mostly the upper part', helping: 'front delts, triceps', ends: ['Down', 'Up'],
    steps: [
      'Set the bench to about 30 degrees. Set safety pins just below chest height, or ask someone to spot you.',
      'Sit back with your feet flat and shoulder blades pulled back. Grip wider than your shoulders, thumbs wrapped round the bar.',
      'Lift the bar out of the hooks and hold it over your shoulders with straight arms.',
      'Breathe in and lower it slowly to your upper chest, elbows partway out. Touch lightly, without bouncing.',
      'Breathe out and press up until your arms are straight and the bar is over your shoulders.',
    ],
  },
  'decline-barbell-bench-press': {
    name: 'Decline barbell bench press', equipment: 'Barbell', muscles: ['Chest', 'Triceps', 'Shoulders'],
    main: 'pecs, mostly the lower part', helping: 'triceps, front delts', ends: ['Down', 'Up'],
    steps: [
      'Set the bench to a slight decline, about 15 to 30 degrees. Ask someone to spot you, or set safety pins just below chest height.',
      'Hook your legs under the pad before you lie back. Grip wider than your shoulders, thumbs wrapped round the bar.',
      'Lift the bar out of the hooks and hold it over your shoulders with straight arms.',
      'Breathe in and lower it slowly to the bottom of your chest, elbows partway out. Touch lightly, without bouncing.',
      'Breathe out and press up and slightly back, until the bar is over your shoulders again.',
    ],
  },
  'barbell-overhead-press': {
    name: 'Barbell overhead press', equipment: 'Barbell', muscles: ['Shoulders', 'Triceps'],
    main: 'front and side delts', helping: 'triceps, upper traps, upper pecs', ends: ['Down', 'Up'],
    steps: [
      'Set the bar in a rack at upper chest height, with safety pins a little lower. Grip just outside your shoulders, thumbs wrapped round.',
      'Step back with the bar at the top of your chest and your elbows under it. Squeeze your glutes and tighten your stomach.',
      'Move your head back a little, breathe out and press straight up, close to your face.',
      'Once the bar passes your forehead, bring your head forward under it. Finish with straight arms, the bar over your shoulders.',
      'Breathe in and lower it the same way. If you can’t finish a rep, bring the bar back to your chest and rack it.',
    ],
  },
  'barbell-upright-row': {
    name: 'Barbell upright row', equipment: 'Barbell', muscles: ['Shoulders', 'Traps', 'Biceps'],
    main: 'side delts', helping: 'traps, front delts, biceps', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with the bar in front of your thighs, palms facing your legs and hands wider than your shoulders.',
      'Breathe out and lift your elbows up and out to the sides, keeping the bar close to your body.',
      'Stop when the bar reaches your lower chest and your elbows are at shoulder height. Go lower if your shoulders feel pinched.',
      'Breathe in and lower slowly to your thighs.',
    ],
  },
  'barbell-deadlift': {
    name: 'Barbell deadlift', equipment: 'Barbell', muscles: ['Lower back', 'Glutes', 'Hamstrings', 'Quads', 'Traps', 'Forearms'],
    main: 'erectors, glutes, hamstrings (back of thighs)', helping: 'quads, traps, lats, adductors, forearms', ends: ['Down', 'Up'],
    steps: [
      'Stand with your feet hip-width apart and the bar over the middle of your feet. If the plates are small, raise the bar on blocks to mid-shin height.',
      'Push your hips back and bend your knees until you can grip the bar just outside your legs. Flatten your back, chest up, arms straight.',
      'Breathe in and tighten your stomach. Push the floor away, so your hips and chest rise together and the bar stays close to your legs.',
      'Once the bar passes your knees, drive your hips forward and stand tall. Don’t lean back or shrug.',
      'To lower, push your hips back first, then bend your knees once the bar is past them. Set it down gently.',
      'If your back starts to round, stop the set and use less weight. If a rep won’t go up, just put the bar back down.',
    ],
  },
  'bent-over-barbell-row': {
    name: 'Bent-over barbell row', equipment: 'Barbell', muscles: ['Lats', 'Traps', 'Upper back', 'Biceps', 'Lower back'],
    main: 'lats, middle traps', helping: 'teres major, infraspinatus, rear delts, biceps, erectors', ends: ['Down', 'Up'],
    steps: [
      'Hold the bar with your palms facing you, hands just outside your legs, and stand up with it.',
      'Bend your knees slightly and push your hips back until you are leaning well forward with a flat back. Let the bar hang at knee height.',
      'Breathe out and pull your elbows up and back until the bar touches your lower ribs. Squeeze your shoulder blades together.',
      'Breathe in and lower slowly until your arms are straight. Keep your back flat and still. If you have to swing, use less weight.',
    ],
  },
  'barbell-shrug': {
    name: 'Barbell shrug', equipment: 'Barbell', muscles: ['Traps', 'Forearms'],
    main: 'upper traps', helping: 'middle traps, forearms', ends: ['Down', 'Up'],
    steps: [
      'Take the bar from a rack at mid-thigh height, hands just outside your legs, palms facing you. Stand tall with straight arms.',
      'Breathe out and lift your shoulders straight up towards your ears. Don’t roll them or bend your elbows.',
      'Hold for a second at the top, with your neck relaxed.',
      'Breathe in and lower slowly until your shoulders are all the way down.',
    ],
  },
  'close-grip-barbell-bench-press': {
    name: 'Close-grip barbell bench press', equipment: 'Barbell', muscles: ['Triceps', 'Chest', 'Shoulders'],
    main: 'triceps', helping: 'pecs, front delts', ends: ['Down', 'Up'],
    steps: [
      'Set safety pins just below chest height, or ask someone to spot you. Failing a rep without either can trap you under the bar.',
      'Lie with your eyes under the bar, feet flat and shoulder blades back. Grip at shoulder width, thumbs wrapped round the bar. Any closer strains your wrists.',
      'Lift the bar out of the hooks and hold it over your shoulders with straight arms.',
      'Breathe in and lower it slowly to just below your chest, elbows close to your sides and wrists above your elbows. Touch lightly.',
      'Breathe out and press up and slightly back until the bar is over your shoulders again. Squeeze your triceps.',
    ],
  },
  'lying-barbell-triceps-extension': {
    name: 'Lying barbell triceps extension', equipment: 'Barbell', muscles: ['Triceps', 'Forearms'],
    main: 'triceps', helping: 'forearms, to keep your wrists steady', ends: ['Down', 'Up'],
    steps: [
      'Start very light, as the bar passes close to your head. The EZ bar (the zigzag one) is kinder to your wrists and elbows: choose it above.',
      'Lie on a bench and ask someone to hand you the bar. Grip it at shoulder width, palms facing your feet when your arms are straight.',
      'Hold the bar above your shoulders, arms pointing straight up.',
      'Breathe in and bend only your elbows to lower the bar slowly, until it is just past the top of your head.',
      'Breathe out and straighten your arms along the same curve. Keep your upper arms still and your elbows from drifting out.',
      'Stop the set while you could still do 2 or 3 more reps. Stop if your elbows hurt.',
    ],
    choices: { kind: 'bar', usual: 'straight', ez: { steps: [
      'Start very light, as the bar passes close to your head. An EZ bar weighs about 7 to 13 kg by itself, so count that in.',
      'Lie on a bench and ask someone to hand you the bar. Hold the sloping grips at shoulder width, palms facing your feet when your arms are straight.',
      'Hold the bar above your shoulders, arms pointing straight up.',
      'Breathe in and bend only your elbows to lower the bar slowly, until it is just past the top of your head.',
      'Breathe out and straighten your arms along the same curve. Keep your upper arms still and your elbows from drifting out.',
      'Stop the set while you could still do 2 or 3 more reps. Stop if your elbows hurt.',
    ] } },
  },
  'barbell-biceps-curl': {
    name: 'Barbell biceps curl', equipment: 'Barbell', muscles: ['Biceps', 'Forearms'],
    main: 'biceps', helping: 'brachialis (under the biceps), forearms, front delts', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with the bar in front of your thighs, palms facing forward and hands at shoulder width.',
      'Breathe out and bend your elbows to lift the bar in a smooth curve. Keep your upper arms still and your wrists straight.',
      'Stop with the bar in front of your shoulders and squeeze your biceps. Don’t swing or lean back.',
      'Breathe in and lower slowly until your arms are almost straight.',
      'If a straight bar hurts your wrists, choose the EZ bar (the zigzag one) above. It works your biceps about as well.',
    ],
    choices: { kind: 'bar', usual: 'straight', ez: { steps: [
      'Stand tall with the bar in front of your thighs. Hold the outer sloping grips with your palms facing forward, so your thumbs sit a little higher than your little fingers.',
      'Breathe out and bend your elbows to lift the bar in a smooth curve. Keep your upper arms still and your wrists straight.',
      'Stop with the bar in front of your shoulders and squeeze your biceps. Don’t swing or lean back.',
      'Breathe in and lower slowly until your arms are almost straight.',
      'An EZ bar weighs about 7 to 13 kg by itself. Count that in the weight you write down.',
    ] } },
  },
  'barbell-reverse-curl': {
    name: 'Barbell reverse curl', equipment: 'Barbell', muscles: ['Forearms', 'Biceps'],
    main: 'outer forearms, brachialis (under the biceps)', helping: 'biceps, front delts', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with the bar in front of your thighs, palms facing your legs, hands at shoulder width and thumbs wrapped round the bar.',
      'Breathe out and bend your elbows to lift the bar. Keep your upper arms still and don’t let your wrists drop.',
      'Stop with the bar just below shoulder height and squeeze for a second.',
      'Breathe in and lower slowly until your arms are almost straight. Use less weight than for a normal curl.',
      'If your wrists feel strained, choose the EZ bar (the zigzag one) above. It lets them sit more naturally.',
    ],
    choices: { kind: 'bar', usual: 'straight', ez: { steps: [
      'Stand tall with the bar in front of your thighs. Hold the outer sloping grips with your palms facing your legs and your thumbs wrapped round the bar.',
      'Breathe out and bend your elbows to lift the bar. Your thumbs stay a little higher than your little fingers. Keep your upper arms still.',
      'Stop with the bar just below shoulder height and squeeze for a second.',
      'Breathe in and lower slowly until your arms are almost straight. Use less weight than for a normal curl.',
      'An EZ bar weighs about 7 to 13 kg by itself. Count that in the weight you write down.',
    ] } },
  },
  'barbell-wrist-curl': {
    name: 'Barbell wrist curl', equipment: 'Barbell', muscles: ['Forearms'],
    main: 'inner forearms, which bend your wrists', helping: 'none', ends: ['Down', 'Up'],
    steps: [
      'Sit on a bench with your feet flat and a light bar in your hands, palms up. Rest your forearms on your thighs, wrists just past your knees.',
      'Breathe in and let your hands bend back slowly until you feel a comfortable stretch. Keep your fingers closed round the bar.',
      'Breathe out and curl your hands up as far as you can, moving only your wrists. Squeeze for a second.',
      'Lower slowly. Go light, as wrists tire quickly, and keep your forearms on your thighs.',
    ],
  },
  // Legs and glutes with a barbell
  'barbell-squat': {
    name: 'Barbell squat', equipment: 'Barbell', muscles: ['Quads', 'Glutes', 'Adductors', 'Lower back', 'Hamstrings'],
    main: 'quads (front of thighs), glutes', helping: 'adductors, erectors, hamstrings', ends: ['Down', 'Up'],
    steps: [
      'Use a rack with its safety pins just below your lowest point, so they catch the bar if you can’t get up. Set the bar at mid-chest height.',
      'Rest the bar on the muscle across your upper back, never on your neck. Hold it just outside your shoulders, stand up and take two small steps back.',
      'Stand with your feet shoulder-width apart, toes turned out a little. Breathe in and tighten your stomach.',
      'Sit down between your hips, knees in line with your toes and heels down, until your thighs are about level with the floor.',
      'Breathe out and push through your whole foot to stand. The bar goes straight up and down over the middle of your feet.',
      'Stuck at the bottom? Lower the bar onto the pins and step out from under it.',
    ],
  },
  'barbell-front-squat': {
    name: 'Barbell front squat', equipment: 'Barbell', muscles: ['Quads', 'Glutes', 'Adductors', 'Lower back', 'Core'],
    main: 'quads (front of thighs), glutes', helping: 'adductors, erectors, abs, hamstrings', ends: ['Down', 'Up'],
    steps: [
      'Use a rack with its safety pins just below your lowest point. Set the bar at mid-chest height.',
      'Rest the bar on the front of your shoulders, close to your throat but not pressing on it. Hold it just outside your shoulders, elbows pointing well forward.',
      'Your shoulders carry the bar, so your fingers only need to hook it. If your wrists hurt, cross your arms and hold it from above.',
      'Step back, feet shoulder-width apart, toes out a little. Breathe in and sit straight down, chest up, until your thighs are about level with the floor.',
      'Breathe out and push through your whole foot to stand, elbows leading. If you can’t get up, lower the bar onto the pins.',
    ],
  },
  'barbell-romanian-deadlift': {
    name: 'Barbell Romanian deadlift', equipment: 'Barbell', muscles: ['Hamstrings', 'Glutes', 'Lower back', 'Adductors', 'Forearms'],
    main: 'hamstrings (back of thighs), glutes', helping: 'erectors, adductors, forearms', ends: ['Down', 'Up'],
    steps: [
      'Take the bar from a rack at mid-thigh height, or lift it like a deadlift. Hands just outside your legs, feet hip-width apart.',
      'Bend your knees slightly and keep that bend. Breathe in and push your hips straight back, back flat, the bar close to your legs.',
      'Stop at a strong stretch in the back of your thighs, with the bar between just below your knees and mid-shin. It doesn’t touch the floor.',
      'Breathe out and drive your hips forward to stand tall. Don’t lean back at the top.',
      'If your back starts to round, don’t go as low, or use less weight.',
    ],
  },
  'barbell-sumo-deadlift': {
    name: 'Barbell sumo deadlift', equipment: 'Barbell', muscles: ['Glutes', 'Quads', 'Adductors', 'Hamstrings', 'Lower back', 'Traps', 'Forearms'],
    main: 'glutes, quads, adductors (inner thighs)', helping: 'erectors, hamstrings, traps, forearms', ends: ['Down', 'Up'],
    steps: [
      'Stand with your feet well outside your shoulders, toes turned out, the bar over the middle of your feet. Keep your toes clear of the plates.',
      'Bend your knees out over your toes and grip the bar between your legs, hands under your shoulders. Chest up, back flat, arms straight.',
      'Breathe in and tighten your stomach. Push the floor apart with your feet, so the bar goes straight up close to your legs.',
      'Once the bar passes your knees, drive your hips forward and stand tall without leaning back.',
      'Lower it the same way: hips back, knees out, back flat. If a rep won’t go up, just put the bar back down.',
    ],
  },
  'barbell-good-morning': {
    name: 'Barbell good morning', equipment: 'Barbell', muscles: ['Hamstrings', 'Lower back', 'Glutes', 'Adductors'],
    main: 'hamstrings (back of thighs), erectors', helping: 'glutes, adductors', ends: ['Down', 'Up'],
    steps: [
      'Start very light: this is much harder than it looks. Use a rack with its safety pins just below the bar’s lowest point.',
      'Rest the bar on the muscle across your upper back, never on your neck. Step back, feet hip-width apart, knees slightly bent.',
      'Breathe in, tighten your stomach and push your hips straight back. Let your chest come forward with your back flat.',
      'Stop when you feel a strong stretch in the back of your thighs, before your back starts to round.',
      'Breathe out and drive your hips forward to stand tall. If you get stuck, lower the bar onto the pins.',
    ],
  },
  'barbell-hip-thrust': {
    name: 'Barbell hip thrust', equipment: 'Barbell', muscles: ['Glutes', 'Hamstrings', 'Quads', 'Adductors'],
    main: 'glutes', helping: 'hamstrings, quads, adductors, erectors', ends: ['Down', 'Up'],
    steps: [
      'Sit against a bench that can’t slide, its edge at the bottom of your shoulder blades. Put a thick pad on the bar and roll it to the crease of your hips.',
      'Feet flat, about hip-width apart. Hold the bar still with both hands.',
      'Breathe out and push through your heels to lift your hips.',
      'Stop when your shoulders, hips and knees are in line and your shins are upright. Squeeze your glutes, chin tucked, without arching your back.',
      'Breathe in and lower slowly. If you can’t finish a rep, lower your hips to the floor and roll the bar away over your legs.',
    ],
  },
  'barbell-reverse-lunge': {
    name: 'Barbell reverse lunge', equipment: 'Barbell', muscles: ['Quads', 'Glutes', 'Hamstrings', 'Adductors'],
    main: 'quads and glutes of the front leg', helping: 'hamstrings, side glutes, adductors', ends: ['Down', 'Up'],
    steps: [
      'Learn this with dumbbells first. Work inside a rack, its safety pins just below the bar’s lowest point.',
      'Rest the bar on the muscle across your upper back, never on your neck. Step back from the hooks and stand tall, feet hip-width apart.',
      'Breathe in and take a long step back onto the ball of your foot. Lower until both knees are bent to about 90 degrees.',
      'Stop with your back knee just above the floor, body upright and front heel down.',
      'Breathe out, push through your front foot and bring your back foot forward again. Swap legs each rep, or finish one side first.',
    ],
  },
  'barbell-bulgarian-split-squat': {
    name: 'Barbell Bulgarian split squat', equipment: 'Barbell', muscles: ['Quads', 'Glutes', 'Hamstrings', 'Adductors'],
    main: 'quads and glutes of the front leg', helping: 'hamstrings, side glutes, adductors', ends: ['Down', 'Up'],
    steps: [
      'Learn this with dumbbells first: it is hard to balance and to get out of. Use a rack with its safety pins just below the bar’s lowest point.',
      'Rest the bar on the muscle across your upper back, never on your neck. Stand a long step in front of a bench, the top of your back foot on it.',
      'Breathe in and bend your front knee to lower straight down, leaning forward only slightly.',
      'Stop when your front thigh is about level with the floor, front heel down and knee in line with your toes.',
      'Breathe out and push through your front foot to rise. Finish the set, then swap legs. If you get stuck, lower the bar onto the pins.',
    ],
  },
  'barbell-step-up': {
    name: 'Barbell step-up', equipment: 'Barbell', muscles: ['Quads', 'Glutes', 'Hamstrings', 'Adductors'],
    main: 'quads and glutes of the leg on the box', helping: 'hamstrings, side glutes, adductors', ends: ['Down', 'Up'],
    steps: [
      'Learn this with dumbbells first. Use a solid box or bench that can’t tip, no higher than your knee.',
      'Rest the bar on the muscle across your upper back, never on your neck. Put one whole foot on the box.',
      'Breathe out, lean forward a little and push through the foot on the box to stand up on it. Don’t bounce off your back foot.',
      'Stand tall with both feet on the box.',
      'Breathe in and step down slowly with the same back foot, keeping the front foot on the box. Finish one side, then swap.',
    ],
  },
  'barbell-calf-raise': {
    name: 'Barbell calf raise', equipment: 'Barbell', muscles: ['Calves'],
    main: 'calves', helping: 'erectors, to keep you upright', ends: ['Down', 'Up'],
    steps: [
      'Work in a rack, so the bar can’t fall far if you lose your balance. Rest it on the muscle across your upper back, never on your neck.',
      'Stand with the balls of your feet on a low, solid step, heels over the edge. If it feels wobbly, use a flat floor.',
      'Breathe out and rise as high as you can on the balls of your feet, knees straight. Squeeze for a second.',
      'Breathe in and lower slowly until your heels are just below the step and your calves feel a stretch. Don’t bounce.',
    ],
  },
  'barbell-seated-calf-raise': {
    name: 'Barbell seated calf raise', equipment: 'Barbell', muscles: ['Calves'],
    main: 'the deep calf muscle (soleus), which works most with bent knees', helping: 'the outer calves', ends: ['Down', 'Up'],
    steps: [
      'Sit on a bench with the balls of your feet on a low step or a plate, knees bent to about 90 degrees.',
      'Put a thick pad on the bar and rest it on your thighs, just behind your knees. Ask someone to pass it to you if it’s heavy, and hold it still.',
      'Breathe out and push your heels up as high as you can. Squeeze for a second.',
      'Breathe in and lower slowly until your calves feel a stretch. Don’t bounce.',
    ],
  },
  // The last barbell ones
  'barbell-floor-press': {
    name: 'Barbell floor press', equipment: 'Barbell', muscles: ['Chest', 'Triceps', 'Shoulders'],
    main: 'pecs, triceps', helping: 'front delts', ends: ['Down', 'Up'],
    steps: [
      'Set the bar low in a rack, just within reach from the floor, with safety pins just below where it stops at the bottom. Or ask someone to spot you.',
      'Lie on the floor with your eyes under the bar, knees bent and feet flat. Grip it a little wider than your shoulders and hold it above them.',
      'Breathe in and lower the bar slowly, elbows about halfway between your sides and straight out, until your upper arms touch the floor gently.',
      'Pause for a second without relaxing. The bar stays well above your chest.',
      'Breathe out and press up and slightly back, until the bar is over your shoulders again.',
    ],
  },
  'barbell-pullover': {
    name: 'Barbell pullover', equipment: 'Barbell', muscles: ['Chest', 'Lats', 'Triceps'],
    main: 'pecs', helping: 'lats, triceps, rear delts', ends: ['Behind', 'Above'],
    steps: [
      'Start light, as the bar passes over your face. Lie along a bench with your head near the end and your feet flat.',
      'Ask someone to hand you the bar. Grip it at about shoulder width, thumbs wrapped round, and hold it above your chest with your elbows slightly bent.',
      'Breathe in and lower it slowly in a curve over and behind your head. Stop when you feel a comfortable stretch, with your lower back still down.',
      'Breathe out and pull it back along the same curve until it is above your chest. Keep the same bend in your elbows.',
      'Stop the set while you could still do 2 or 3 more reps. Go less far if your shoulders hurt.',
    ],
  },
  'barbell-front-raise': {
    name: 'Barbell front raise', equipment: 'Barbell', muscles: ['Shoulders'],
    main: 'front delts', helping: 'upper pecs, side delts, traps', ends: ['Down', 'Up'],
    steps: [
      'Stand tall with a light bar in front of your thighs, palms facing your legs, hands at shoulder width and elbows slightly bent.',
      'Breathe out and raise the bar in front of you in a smooth curve, keeping the same slight bend in your elbows.',
      'Stop at shoulder height. If you have to lean back or swing, use less weight.',
      'Breathe in and lower slowly to your thighs.',
    ],
  },
  'barbell-rear-delt-row': {
    name: 'Barbell rear delt row', equipment: 'Barbell', muscles: ['Shoulders', 'Traps', 'Upper back'],
    main: 'rear delts, middle traps', helping: 'infraspinatus, teres major, biceps, erectors', ends: ['Down', 'Up'],
    steps: [
      'Use much less weight than for a normal row. Hold the bar with your palms facing you and your hands well outside your shoulders.',
      'Bend your knees slightly and push your hips back until your back is flat and nearly level with the floor. Let the bar hang.',
      'Breathe out and pull the bar straight up towards the middle of your chest, with your elbows pointing out to the sides.',
      'Squeeze the backs of your shoulders for a moment. Breathe in and lower slowly. Keep your back still.',
    ],
  },
  'chest-supported-barbell-row': {
    name: 'Chest-supported barbell row', equipment: 'Barbell', muscles: ['Lats', 'Traps', 'Upper back', 'Biceps'],
    main: 'lats, middle traps', helping: 'teres major, infraspinatus, rear delts, biceps', ends: ['Down', 'Up'],
    steps: [
      'Also called a seal row. You need a flat bench high enough for the bar to hang under it without touching the floor. Some gyms have one made for this.',
      'Lie face down with your chin past the end. Take the bar with your palms facing your feet and your hands wider than the bench.',
      'Breathe out and pull the bar straight up towards the bench, elbows up past your back. Squeeze your shoulder blades together.',
      'Keep your chest on the bench. If you have to lift it to finish a rep, use less weight.',
      'Breathe in and lower slowly until your arms are straight.',
    ],
  },
  'barbell-preacher-curl': {
    name: 'Barbell preacher curl', equipment: 'Barbell', muscles: ['Biceps', 'Forearms'],
    main: 'biceps', helping: 'brachialis (under the biceps), forearms', ends: ['Down', 'Up'],
    steps: [
      'Sit at a preacher bench with the top of the pad close to your armpits. Use less weight than for a standing curl.',
      'Take the bar from the rack with your palms up and hands at shoulder width. Rest the backs of your upper arms on the pad.',
      'Breathe out and curl the bar up to shoulder height. Keep your upper arms on the pad and your wrists straight.',
      'Breathe in and lower slowly until your arms are almost straight. Never let the bar drop, as this is where your biceps are under most strain.',
      'Put the bar back while you could still do 1 or 2 more reps. The EZ bar (choose it above) is kinder to your wrists.',
    ],
    choices: { kind: 'bar', usual: 'straight', ez: { steps: [
      'Sit at a preacher bench with the top of the pad close to your armpits. Use less weight than for a standing curl.',
      'Take the bar by its outer sloping grips, palms up and thumbs a little higher than your little fingers. Rest the backs of your upper arms on the pad.',
      'Breathe out and curl the bar up to shoulder height. Keep your upper arms on the pad and your wrists straight.',
      'Breathe in and lower slowly until your arms are almost straight. Never let the bar drop, as this is where your biceps are under most strain.',
      'Put the bar back while you could still do 1 or 2 more reps.',
      'An EZ bar weighs about 7 to 13 kg by itself. Count that in the weight you write down.',
    ] } },
  },
  'overhead-barbell-triceps-extension': {
    name: 'Overhead barbell triceps extension', equipment: 'Barbell', muscles: ['Triceps', 'Shoulders'],
    main: 'triceps, with a long stretch', helping: 'front and side delts, to hold your arms up, and forearms', ends: ['Down', 'Up'],
    steps: [
      'Start very light, as the bar goes behind your head. The EZ bar (the zigzag one) is kinder to your wrists and elbows: choose it above.',
      'Stand tall with your stomach tight. Hold the bar overhead with straight arms, palms facing forward and hands about shoulder width apart.',
      'Breathe in and bend only your elbows to lower the bar slowly behind your head. Keep your elbows pointing up, not out to the sides.',
      'Breathe out and straighten your arms along the same curve. Don’t arch your back.',
      'Stop the set while you could still do 2 or 3 more reps. Stop if your elbows or shoulders hurt.',
    ],
    choices: { kind: 'bar', usual: 'straight', ez: { steps: [
      'Start very light, as the bar goes behind your head. An EZ bar weighs about 7 to 13 kg by itself, so count that in.',
      'Stand tall with your stomach tight. Hold the bar overhead by its sloping grips, arms straight and palms facing forward.',
      'Breathe in and bend only your elbows to lower the bar slowly behind your head. Keep your elbows pointing up, not out to the sides.',
      'Breathe out and straighten your arms along the same curve. Don’t arch your back.',
      'Stop the set while you could still do 2 or 3 more reps. Stop if your elbows or shoulders hurt.',
    ] } },
  },
  'barbell-reverse-wrist-curl': {
    name: 'Barbell reverse wrist curl', equipment: 'Barbell', muscles: ['Forearms'],
    main: 'outer forearms, which lift the backs of your hands', helping: 'none', ends: ['Down', 'Up'],
    steps: [
      'Sit on a bench with your feet flat. Rest your forearms on your thighs, palms down, wrists just past your knees. Use a very light bar.',
      'Breathe in and let your hands lower slowly towards the floor.',
      'Breathe out and lift the backs of your hands as high as you can, moving only your wrists. Pause for a second.',
      'Lower slowly. Use less weight than for the palms-up curl. If your wrists hurt, try an EZ bar (the zigzag one).',
    ],
  },
  // Counted as bodyweight, because a heavier bar hardly makes it harder: your own weight does the work
  'barbell-ab-rollout': {
    name: 'Barbell ab rollout', equipment: 'Bodyweight', muscles: ['Core', 'Lats'],
    main: 'abs', helping: 'obliques, lats, triceps', ends: ['Out', 'Back'],
    steps: [
      'Put a small round plate on each end of a bar, held on with collars. Kneel on a mat with the bar on the floor under your shoulders, hands at shoulder width.',
      'Tighten your stomach and tuck your hips under, so your lower back is slightly rounded. Keep your arms straight.',
      'Breathe in and roll the bar slowly forward, moving your hips along with it. Stop before your lower back starts to sag.',
      'Breathe out and pull the bar back with your stomach until your shoulders are over it again.',
      'The picture shows the full version, which is hard. Start with short rolls and go further as you get stronger, not heavier. Stop if your lower back hurts.',
    ],
  },
  'machine-leg-press': {
    name: 'Leg press', equipment: 'Machine', muscles: ['Quads', 'Glutes'],
    main: 'quads, glutes', helping: 'adductors, hamstrings, calves', ends: ['Down', 'Up'],
    steps: [
      'Try it with no plates first, as the empty sled can weigh 35 to 55 kg (75 to 125 lb). Log only the plates you add, both sides together.',
      'Sit with your back, hips and head flat on the pads. Put your feet flat on the plate at shoulder width, toes slightly out.',
      'Push the plate up a little, then turn the safety handles to free it. Hold the handles beside the seat.',
      'Breathe in and lower the plate slowly until your knees are bent a little past 90 degrees. Stop sooner if your lower back or hips start to lift off the pad.',
      'Breathe out and push through your whole foot until your legs are almost straight. Never snap your knees straight, and don’t let them fall inwards.',
      'After the last rep, turn the safety handles back before you let go of the weight.',
    ],
  },
  'machine-leg-extension': {
    name: 'Leg extension', equipment: 'Machine', muscles: ['Quads'],
    main: 'quads', helping: '', ends: ['Down', 'Up'],
    steps: [
      'Set the back pad so your knees are level with the point where the machine’s arm turns, with your back against the pad.',
      'Set the roller so it rests on your shins just above your ankles. Hold the handles beside the seat.',
      'Breathe out and lift the roller smoothly until your legs are almost straight. Squeeze the front of your thighs for a moment.',
      'Breathe in and lower slowly, without letting the weights drop onto the pile between reps.',
      'Keep your hips on the seat. If you have to swing or lift off, use less weight. Stop if the front of your knee hurts.',
    ],
  },
  'cable-lat-pulldown': {
    name: 'Lat pulldown', equipment: 'Cable', muscles: ['Lats', 'Upper back', 'Biceps'],
    main: 'lats', helping: 'teres major, lower and middle traps, rear delts, biceps, brachialis', ends: ['Up', 'Down'],
    steps: [
      'Set the roller so it holds your thighs down. Take the bar with your palms facing forward, hands a little wider than your shoulders, then sit.',
      'Lean back very slightly with your chest up, arms straight above you, feet flat on the floor.',
      'Breathe out, draw your shoulders down, and pull your elbows down towards your ribs until the bar reaches the top of your chest.',
      'Breathe in and let the bar rise slowly until your arms are straight again.',
      'Leaning back slightly as you pull is fine, so the bar comes straight down past your face. If you have to swing, use less weight. Never pull behind your neck.',
    ],
  },
  'cable-triceps-pushdown': {
    name: 'Triceps pushdown', equipment: 'Cable', muscles: ['Triceps'],
    main: 'triceps', helping: 'forearms', ends: ['Up', 'Down'],
    steps: [
      'Fix a straight bar to the high pulley. Take it with your palms facing down, hands about shoulder width apart.',
      'Stand close with your feet at hip width, leaning forward very slightly. Tuck your elbows against your sides.',
      'Breathe out and push the bar down towards your thighs until your arms are almost straight. Only your forearms move.',
      'Breathe in and let the bar rise slowly until your forearms are just above level, with your elbows still at your sides.',
      'If your elbows drift forward or you lean on the bar, use less weight.',
    ],
  },
  'machine-hack-squat': {
    name: 'Hack squat', equipment: 'Machine', muscles: ['Quads', 'Glutes'],
    main: 'quads', helping: 'glutes, adductors, hamstrings', ends: ['Down', 'Up'],
    steps: [
      'Try it with no plates first, as the empty machine can already be heavy. Log only the plates you add, both sides together.',
      'Stand on the plate with your back and hips flat on the pad and your shoulders under the shoulder pads. Set your feet at shoulder width, toes slightly out.',
      'Push up a little to take the weight, then turn the safety handles to free it.',
      'Breathe in and lower slowly until your hips are a little below your knees. Stop sooner if your heels or lower back start to lift.',
      'Breathe out and push through your whole foot until your legs are almost straight. Don’t snap your knees straight or let them fall inwards.',
      'After the last rep, turn the safety handles back before you relax or step out.',
    ],
  },
  'machine-seated-leg-curl': {
    name: 'Seated leg curl', equipment: 'Machine', muscles: ['Hamstrings', 'Calves'],
    main: 'hamstrings', helping: 'calves', ends: ['Up', 'Down'],
    steps: [
      'Set the back pad so your knees are level with the point where the machine’s arm turns, with your back against the pad.',
      'Set the lower roller just above your heels, and bring the upper one down until it holds your thighs firmly. Hold the handles.',
      'Breathe out and pull your heels down and back until your knees are bent to about 90 degrees or a little more. Squeeze for a moment.',
      'Breathe in and let the roller rise slowly until your legs are almost straight.',
      'Keep your hips and back against the pads. If you have to jerk or your back lifts away, use less weight.',
    ],
  },
  'machine-lying-leg-curl': {
    name: 'Lying leg curl', equipment: 'Machine', muscles: ['Hamstrings', 'Calves'],
    main: 'hamstrings', helping: 'calves', ends: ['Down', 'Up'],
    steps: [
      'Lie face down with your knees just past the end of the bench, level with the point where the machine’s arm turns.',
      'Set the roller just above your heels. Hold the handles and press your hips into the bench.',
      'Breathe out and curl your heels up towards your bottom as far as you can without your hips lifting. Squeeze for a moment.',
      'Breathe in and lower slowly until your legs are almost straight, without letting the weights drop.',
      'If your hips lift or you have to swing, use less weight.',
    ],
  },
  'cable-close-grip-pulldown': {
    name: 'Close-grip lat pulldown', equipment: 'Cable', muscles: ['Lats', 'Upper back', 'Biceps'],
    main: 'lats', helping: 'teres major, lower and middle traps, rear delts, biceps, brachialis', ends: ['Up', 'Down'],
    steps: [
      'Fix the close handle to the cable, the one shaped like a V or triangle. Set the roller so it holds your thighs down.',
      'Take the handle with your palms facing each other, then sit with your arms straight above you and your feet flat on the floor.',
      'Lean back slightly with your chest up. Breathe out, draw your shoulders down, and pull your elbows down in front of your sides.',
      'Stop when the handle reaches your upper chest. Breathe in and let it rise slowly until your arms are straight again.',
      'Leaning back slightly as you pull is fine, so the handle comes straight down past your face. If you have to swing, use less weight.',
    ],
  },
  'cable-straight-arm-pulldown': {
    name: 'Straight-arm pulldown', equipment: 'Cable', muscles: ['Lats', 'Upper back', 'Triceps'],
    main: 'lats', helping: 'teres major, triceps, rear delts, lower traps, abs', ends: ['Up', 'Down'],
    steps: [
      'Fix a straight bar to the high pulley. Take it with your palms facing down, hands about shoulder width apart.',
      'Step back until your hands are under the wheel with your arms reaching up. Bend your knees a little and lean forward from your hips with a flat back.',
      'With your arms almost straight, breathe out and sweep the bar down in an arc to your thighs.',
      'Breathe in and let the bar rise slowly until your arms are reaching up in front of you and you feel a stretch down your sides.',
      'Keep the same small bend in your elbows all the way. If they bend more or your body rocks, use less weight.',
    ],
  },
  'cable-overhead-triceps-extension': {
    name: 'Cable overhead triceps extension', equipment: 'Cable', muscles: ['Triceps', 'Shoulders'],
    main: 'triceps', helping: 'front and side delts, forearms', ends: ['Back', 'Out'],
    steps: [
      'Fix the rope to a pulley set at about head height. Take one end in each hand, palms facing each other, and turn your back to the machine.',
      'Bring your hands behind your head, step one foot well forward and lean forward. Keep your stomach tight and your back straight.',
      'Point your elbows forward and up, close to your head. Breathe out and straighten your arms until they are almost straight.',
      'Breathe in and let your hands go back slowly behind your head until you feel a stretch in the back of your arms.',
      'Only your forearms move. If your elbows drift or your lower back arches, use less weight.',
    ],
  },
};
