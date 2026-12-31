import { effort } from './movements.js';
// Works out where every bone is at one moment of a movement.
// Bones are aimed; nothing is ever stretched, so any body with the same bone names can make the same movements.
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const scale = (a, k) => a.map((v) => v * k);
const sub = (a, b) => add(a, b, -1);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const degrees = (d) => (d * Math.PI) / 180;

// Turns are 3 x 3 tables of numbers, row by row.
const times = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]));
const apply = (m, v) => [dot(m.slice(0, 3), v), dot(m.slice(3, 6), v), dot(m.slice(6, 9), v)];
const back = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const about = (axis, angle) => { const [x, y, z] = unit(axis), c = Math.cos(angle), s = Math.sin(angle), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };
// The shortest turn from one direction to another
const swing = (from, to) => { const a = unit(from), b = unit(to), axis = cross(a, b), s = Math.hypot(...axis); return s < 1e-6 ? about([0, 1, 0], 0) : about(axis, Math.atan2(s, dot(a, b))); };
// A frame that points along "way", with "side" as near as possible to its second direction
const frame = (way, side) => { const x = unit(way), y = unit(add(side, x, -dot(x, side))), z = cross(x, y); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
// A turn as a quaternion (x, y, z, w)
const spin = ([a, b, c, d, e, f, g, h, i]) => {
  const q = [1 + a - e - i, 1 - a + e - i, 1 - a - e + i, 1 + a + e + i], k = q.indexOf(Math.max(...q)), s = 2 * Math.sqrt(q[k]);
  return [[q[0], b + d, c + g, h - f], [b + d, q[1], f + h, c - g], [c + g, f + h, q[2], d - b], [h - f, c - g, d - b, q[3]]][k].map((v) => v / s);
};
// Splits a turn around "axis" out of the difference between two turns
const twist = (from, to, axis) => { const side = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), moved = apply(times(to, back(from)), side), flat = unit(add(moved, axis, -dot(axis, moved))); return Math.atan2(dot(cross(side, flat), axis), dot(side, flat)); };

// Finds the elbow or knee, so that limbs never change length as they move
function bend(root, end, a, b, towards) {
  const line = sub(end, root), length = Math.min(Math.hypot(...line), a + b - 0.05), way = unit(line);
  const along = (a * a - b * b + length * length) / (2 * length), out = unit(add(towards, way, -dot(towards, way)));
  return add(add(root, way, along), out, Math.sqrt(Math.max(0, a * a - along * along)));
}

const known = new WeakMap();
export function skeleton(body) {
  if (!known.has(body)) known.set(body, { list: body.bones.map(([name, parent, ...p]) => ({ name, parent, head: p.slice(0, 3) })), index: Object.fromEntries(body.bones.map(([name], i) => [name, i])), grip: body.grip, delts: body.delts, fingers: body.fingers, inward: body.inward || 0, sway: body.sway || 0, stance: body.stance || 0 });
  return known.get(body);
}

// A handle can be held either way round. Each movement keeps the way that twists the forearms least from start to finish.
const ways = new WeakMap();
function heldWay(body, movement) {
  if (!ways.has(movement)) {
    const strain = (way) => [0, 0.25, 0.5, 0.75, 1].reduce((sum, t) => sum + pose(body, movement, t, way).strain, 0);
    ways.set(movement, strain(1) <= strain(-1) ? 1 : -1);
  }
  return ways.get(movement);
}

// Length of a muscle that runs from "from" to "to" over a round joint at "middle"
const over = (from, to, middle, round) => {
  const a = sub(from, middle), b = sub(to, middle), la = Math.hypot(...a), lb = Math.hypot(...b), angle = Math.acos(clamp(dot(a, b) / la / lb, -1, 1));
  const wrap = angle - Math.acos(round / la) - Math.acos(round / lb);
  return wrap > 0 ? Math.sqrt(la * la - round * round) + Math.sqrt(lb * lb - round * round) + round * wrap : Math.hypot(...sub(a, b));
};
// Of the shoulder, in centimetres: how round the joint is, and how long the side part is with the arm hanging and at shoulder height
const UP = [degrees(70), degrees(155)];
const ROUND = 4.5, HANGING = 13.2, RAISED = 6.1;
// The chest and the upper back between the breastbone or the spine and the top of the arm: at ease, at their shortest and at their longest. Standing,
// his chest is a little shorter than halfway between the arms right back and the hands together in front (chestlen.mjs measures every exercise).
const BREAST = { from: [-53, 11, 2], ease: 21.8, short: 18.7, long: 26 }, SPINE = { from: [-56, -9, 2], ease: 22, short: 18, long: 27 };
const LATS = [35, 32, 43]; // The lats relaxed, with the elbow drawn right back, and with the arm overhead
// Leaning forward from the hips, the hollow of the lower back flattens by up to 33 degrees (deadlifts, see README), so the hips tip less
// than the chest. The spine shares it, mostly the lower back.
const LEAN = degrees(28), SHARE = [0.15, 0.5, 0.8, 0.95, 1];
const IDLE = 0.25; // A muscle that is short but not working is only this full; one that works goes from half full to full with its effort
const HIP = 1.5, REST = degrees(45), BENT = degrees(125), LONG = degrees(75); // How far the elbow is bent when the arm muscles are relaxed, and when the biceps is shortest. The biceps itself is still a little stretched until LONG
export const PAD = 45, BACK = 8.6; // Height of a flat bench, and from the middle of the hip joint to the bench under it
export function pose(skeleton, movement, t, way = heldWay(skeleton, movement)) {
  way = movement.held || way; const { list, index, grip, delts, inward } = skeleton; let strain = 0;
  const rest = (name) => list[index[name]].head, turns = [], places = [];
  const stand = movement.standing, body = movement.body ? movement.body(t) : {}, bending = (a) => body.round ?? (stand ? LEAN * clamp((a - Math.PI / 2) / degrees(60), 0, 1) : 0);
  const pitch = (a) => about([0, 0, 1], -a);
  const set = (name, turn, place) => { const i = index[name], p = list[i].parent; turns[i] = turn; places[i] = place || add(places[p], apply(turns[p], sub(list[i].head, list[p].head))); return places[i]; };

  // Where the second half of a limb starts, measured from the joint at its top
  const along = (joint, turn, top, half) => add(joint, apply(turn, sub(rest(half), rest(top))));

  const spine = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'], share = body.share || SHARE;
  const joint = [0, 1, 2].map((k) => (rest('upperleg01.L')[k] + rest('upperleg01.R')[k]) / 2);
  // A bar carried on the shoulders: "carries" is its place on the resting body (down from the head, and out in front). With "over" he leans just
  // as far as it takes to keep that bar above one spot on the floor, so it goes straight up and down.
  const carriedAt = (a) => {
    const low = a - bending(a); let p = add([body.hips[0], 0, 0], apply(pitch(low), sub(rest('spine05'), joint)));
    spine.forEach((name, i) => { p = add(p, apply(pitch(low + bending(a) * share[i]), sub(i < 4 ? rest(spine[i + 1]) : [...movement.carries, 0], rest(name)))); });
    return p[0];
  };
  let angle = body.angle ?? movement.angle ?? 0;
  if (body.over !== undefined) { let low = degrees(70), high = degrees(170); for (let i = 0; i < 40; i++) { angle = (low + high) / 2; if (carriedAt(angle) < body.over) low = angle; else high = angle; } }
  // "sway" on the body: standing upright, she leans back from the waist this many degrees, with the hips and head as they were, unless her hands are on a bar, whose path is fixed in the room
  const sway = stand && !movement.arms(t, 'R').bar && body.angle === undefined && body.over === undefined && body.round === undefined ? degrees(skeleton.sway) * clamp(1 - (angle - Math.PI / 2) / degrees(15), 0, 1) : 0;
  const round = bending(angle) - sway; angle -= sway;
  // Trunk. "round" lets the back differ from the hips, spread over the spine; the head looks a little ahead of a leaning body.
  const hips = angle - round;
  const reach = (side) => { const s = `.${side}`; return [Math.hypot(...sub(rest('lowerleg01' + s), rest('upperleg01' + s))), Math.hypot(...sub(rest('foot' + s), rest('lowerleg01' + s)))]; };
  const [thigh, shank] = reach('R'), ankleHigh = 7.7;
  const at = body.hips || (stand ? [HIP, ankleHigh + (thigh + shank) * 0.992] : [HIP, PAD + BACK + (movement.lift || 0)]);
  set('root', pitch(hips), add([at[0], at[1], 0], apply(pitch(hips), sub(rest('root'), joint))));
  // "tilt" bends the trunk sideways towards his right and "twist" turns the chest to his right, in degrees. The hips stay still and the spine shares it:
  // the lower back can bend but hardly twist, so most of a twist comes from higher up.
  const local = (share, turnShare) => times(about([1, 0, 0], degrees(body.twist || 0) * turnShare), about([0, 1, 0], degrees(body.tilt || 0) * share)), moved = body.tilt || body.twist;
  spine.forEach((name, i) => set(name, moved ? times(pitch(hips + round * SHARE[i]), local([0.2, 0.45, 0.65, 0.85, 1][i], [0.06, 0.16, 0.34, 0.66, 1][i])) : pitch(hips + round * share[i])));
  const look = sway + (body.look ?? movement.look ?? (stand ? 0 : angle > 1 ? 0 : degrees(-9))); // Lying down, the head rests on the bench
  ['neck01', 'neck02', 'head'].forEach((name, i) => set(name, moved ? times(pitch(angle + (look * (i + 1)) / 3), local(1 - 0.12 * i, 1 - (body.gaze || 0) * (i + 1) / 3)) : pitch(angle + (look * (i + 1)) / 3)));
  const chest = turns[index.spine01], dumbbells = [], cups = [], tense = [];
  // A place or a direction given on the resting body, carried along by the chest
  const onChest = (p) => add(places[index.spine01], apply(chest, sub(p, rest('spine01')))), alongChest = (v) => apply(chest, v);
  const flex = new Float32Array(48), lengths = {}, up = [], blades = [], bends = [], now = effort(movement, t);
  // The chest and upper back bunch up towards the top of a movement they work in
  const works = (name) => Math.max(0, ...Object.entries(movement.works).map(([muscle, [, much]]) => (name.test(muscle) ? much : 0)));
  const bunching = { chest: works(/chest/), back: /Infraspinatus|Teres/.test(Object.keys(movement.works)) ? 1 : 0 };
  let hold = null;

  const leggy = [[1, /quads/], [2, /hamstrings/], [3, /calves/], [4, /Glutes/]].map(([, name]) => Object.keys(movement.works).some((muscle) => name.test(muscle)));

  for (const side of ['R', 'L']) {
    // Movements describe the near side (R, towards the viewer); the other side mirrors it.
    const mirror = side === 'R' ? (v) => v : ([x, y, z]) => [x, y, -z], z = side === 'R' ? 1 : -1, s = `.${side}`;

    // Legs: the foot stays on the floor and the knee goes where the leg lengths put it
    const hip = (set('pelvis' + s, turns[index.root]), set('upperleg01' + s, turns[index.root]));
    const both = body.legs || movement.legs || {}, legs = both[side] || both, hooked = legs.hooked, out = degrees(legs.out ?? 8);
    // Her feet stand a little closer together; a stance that is wide on purpose stays as wide
    const place = legs.ankle || [50, ankleHigh, 17], foothold = [place[0], place[1], place[2] - skeleton.stance * clamp((24 - place[2]) / 6, 0, 1)];
    const forward = mirror(legs.knee || (stand ? [Math.cos(out), 0, Math.sin(out)] : [1, 1, 0.12]));
    // Hooked legs lie along the bench and bend over its end; otherwise the feet are on the floor
    const knee = hooked ? add(hip, unit(mirror(hooked.thigh)), thigh) : bend(hip, mirror(foothold), thigh, shank, forward);
    // How far the hip is bent (0 to 1): the glutes flatten and the lower back fills out
    const folded = clamp((Math.acos(clamp(dot(unit(sub(knee, hip)), apply(turns[index.root], [1, 0, 0])), -1, 1)) - degrees(20)) / degrees(55), 0, 1); bends.push(folded * folded * (3 - 2 * folded));
    const ankle = hooked ? add(knee, unit(mirror(hooked.shin)), shank) : mirror(foothold);
    if (hooked && side === 'R') hold = { knee, ankle };
    const legRest = [sub(rest('lowerleg01' + s), rest('upperleg01' + s)), sub(rest('foot' + s), rest('lowerleg01' + s))], front = [0, 1, 0.12 * z];
    const upperLeg = times(frame(sub(knee, hip), forwardOf(knee, hip, ankle, forward)), back(frame(legRest[0], front)));
    const lowerLeg = times(frame(sub(ankle, knee), forwardOf(knee, hip, ankle, forward)), back(frame(legRest[1], front)));
    const easy = times(swing(apply(turns[index.root], legRest[0]), sub(knee, hip)), turns[index.root]), legWay = unit(sub(knee, hip));
    set('upperleg01' + s, times(about(legWay, twist(easy, upperLeg, legWay) / 2), easy), hip);
    set('upperleg02' + s, upperLeg, along(hip, upperLeg, 'upperleg01' + s, 'upperleg02' + s)); set('lowerleg01' + s, lowerLeg, knee); set('lowerleg02' + s, lowerLeg);
    // "heel" lifts the heel while the toes stay flat, unless "toes" says how far they bend: 0 for a foot that lies on its laces
    const toes = legs.toes ?? legs.heel, foot = hooked ? times(lowerLeg, pitch(degrees(hooked.point ?? -20))) : times(about([0, 1, 0], -(out - degrees(8)) * z), pitch(Math.PI / 2 + degrees(legs.heel || 0)));
    set('foot' + s, foot, ankle); set('toe1-1' + s, toes ? times(foot, pitch(-degrees(toes))) : foot);
    // The leg muscles, only where the exercise works them, so legs that just stand there keep their relaxed shape. The quads are short with
    // the knee straight, the hamstrings with the knee bent and the hip straight, the calves on tiptoe, and the glutes with the hip straight.
    // On a seat or a bench ("sits") his weight presses the glutes flat.
    const down = unit(sub(ankle, knee)), hipBent = Math.atan2(dot(legWay, apply(turns[index.root], [0, 1, 0])), dot(legWay, apply(turns[index.root], [1, 0, 0]))) / degrees(1), kneeBent = Math.acos(clamp(dot(legWay, down), -1, 1)) / degrees(1), tiptoe = 90 - Math.acos(clamp(dot(down, apply(foot, [0, 1, 0])), -1, 1)) / degrees(1);
    const drawnIn = [(55 - kneeBent) / 45, 0.5 - (hipBent - 0.8 * kneeBent) / 40, tiptoe / 32, Math.max(0, (40 - hipBent) / 35)], idle = side === 'L' && movement.oneSided;
    flex.set(drawnIn.map((v, i) => { const w = clamp(v, -1, 1), much = w * (1.5 - 0.5 * w * w); if (i === 3 && movement.sits) return -1; return !leggy[i] || idle ? 0 : much * (w > 0 ? 0.4 + 0.6 * now : 1 - 0.4 * now); }), side === 'R' ? 24 : 36);

    // Arms. Every bone keeps its length and only turns in its joint. The collarbone turns at its inner end, and the shoulder
    // socket goes only as far as that carries it: about 6 degrees up over the whole lift (Ludewig 2009), so 3 at shoulder height.
    // Only where an exercise really moves the shoulder blades (rows and shrugs) does "blade" add more: degrees up, and back towards the spine.
    const arm = movement.arms(t, side), blade = arm.blade || {}, wayRest = sub(rest('lowerarm01' + s), rest('upperarm01' + s)), foreRest = sub(rest('wrist' + s), rest('lowerarm01' + s));
    const girdle = (upper) => {
      const local = apply(back(chest), upper), raised = Math.acos(clamp(local[0], -1, 1));
      const lift = clamp((raised - degrees(45)) * 0.07, degrees(-2), degrees(6)), reachOut = clamp(local[1], -1, 1) * degrees(5);
      const turn = times(chest, times(about([0, 1, 0], -(lift + degrees(blade.up || 0)) * z), about([1, 0, 0], -(reachOut - degrees(blade.back || 0)) * z)));
      const root = places[index.spine01], collar = add(root, apply(chest, sub(rest('clavicle' + s), rest('spine01'))));
      return { raised, turn, socket: add(collar, apply(turn, sub(rest('upperarm01' + s), rest('clavicle' + s)))) };
    };
    const [middle, handle] = grip[side], handRest = sub(middle, rest('wrist' + s));
    let upper, fore;
    // The bar on his shoulders goes along with the chest, and so do the directions of the elbows and hands
    if (movement.carries) { arm.bar = onChest([...movement.carries, 0]); arm.elbow = alongChest(arm.elbow); if (arm.bent) arm.bent = alongChest(arm.bent); }
    // A bar on the thighs: how far along from the hip to the knee, and how far above that line
    if (movement.onThighs) { const [far, above] = movement.onThighs, way = unit([knee[0] - hip[0], knee[1] - hip[1], 0]); arm.bar = [hip[0] + (knee[0] - hip[0]) * far - way[1] * above, hip[1] + (knee[1] - hip[1]) * far + way[0] * above]; }
    if (arm.lean) {
      // A straight-ish arm that holds him up: the wrist stays at one place in the room
      const goal = arm.chest ? onChest(arm.lean) : arm.lean, long = Math.hypot(...wayRest), fores = Math.hypot(...foreRest);
      upper = unit(sub(goal, places[index.spine01]));
      for (let i = 0; i < 5; i++) { const { socket } = girdle(upper), elbow = bend(socket, goal, long, fores, arm.chest ? alongChest(mirror(arm.elbow)) : mirror(arm.elbow)); upper = unit(sub(elbow, socket)); fore = unit(sub(goal, elbow)); }
    } else if (arm.bar) {
      // Both hands on one straight bar: "bar" is where it is in the room (forward and up), and "wide" how far each hand is from its middle.
      // The hand sits on the bar exactly, so the wrist is worked out from the bar and the way the closed hand points.
      const long = Math.hypot(...wayRest), fores = Math.hypot(...foreRest), hold = back(frame(handle, handRest)), along = unit(mirror(arm.grip)).map((v) => v * way);
      upper = [0, -1, 0]; fore = [0, 1, 0];
      for (let i = 0; i < 12; i++) {
        const { socket } = girdle(upper), hand = times(frame(along, arm.bent ? mirror(arm.bent) : fore), hold), goal = sub([arm.bar[0], arm.bar[1], arm.wide * z], apply(hand, handRest));
        const elbow = bend(socket, goal, long, fores, mirror(arm.elbow)); upper = unit(sub(elbow, socket)); fore = unit(sub(goal, elbow));
      }
    } else if (arm.roll) {
      // Straight arms on a bar that rolls along the floor: "roll" is how high its middle is and how far sideways each hand. How far forward follows from the shoulders.
      const long = Math.hypot(...wayRest), rest2 = Math.hypot(...foreRest) + Math.hypot(...handRest), whole = (long + rest2) * 0.997;
      upper = [1, 0, 0];
      for (let i = 0; i < 8; i++) {
        const { socket } = girdle(upper), y = arm.roll[0] - socket[1], w = arm.roll[1] * z - socket[2], goal = [socket[0] + Math.sqrt(whole * whole - y * y - w * w), arm.roll[0], arm.roll[1] * z];
        const elbow = bend(socket, goal, long, rest2, mirror(arm.elbow));
        upper = unit(sub(elbow, socket)); fore = unit(sub(goal, elbow));
      }
    } else if (arm.hang) {
      // An almost straight arm that hangs down to a dumbbell held at one distance from the legs: "hang" is how far forward and sideways it is
      const long = Math.hypot(...wayRest), rest2 = Math.hypot(...foreRest) + Math.hypot(...handRest), whole = (long + rest2) * 0.997;
      upper = [0, -1, 0];
      for (let i = 0; i < 5; i++) {
        const { socket } = girdle(upper), x = arm.hang[0] - socket[0], y = arm.hang[1] * z - socket[2], goal = [arm.hang[0], socket[1] - Math.sqrt(whole * whole - x * x - y * y), arm.hang[1] * z];
        const elbow = bend(socket, goal, long, rest2, mirror(arm.elbow || [-0.4, 0, 1]));
        upper = unit(sub(elbow, socket)); fore = unit(sub(goal, elbow));
      }
    } else if (arm.reach) {
      // The hands go to a place, and the elbow finds its own. The socket moves a little with the arm, so this settles in a few rounds.
      const long = Math.hypot(...wayRest), rest2 = Math.hypot(...foreRest) + Math.hypot(...handRest), whole = long + rest2;
      upper = unit(mirror(arm.reach));
      for (let i = 0; i < 5; i++) {
        const { socket } = girdle(upper), goal = [socket[0] + arm.reach[0] * whole, socket[1] + arm.reach[1] * whole, arm.reach[2] * z];
        const elbow = bend(socket, goal, long, rest2, mirror(arm.elbow));
        upper = unit(sub(elbow, socket)); fore = unit(sub(goal, elbow));
      }
    } else { upper = unit(mirror(arm.upper)); fore = unit(mirror(arm.fore)); }
    const { raised, turn: settled } = girdle(upper);
    // As the arm rises, the traps shorten and swell, and the lats are pulled long and thin (0 to 1)
    const high = clamp((raised - degrees(25)) / degrees(65), 0, 1), ease = high * high * (3 - 2 * high);
    // Past shoulder height, the shoulder takes its overhead shape (0 to 1)
    const above = clamp((raised - UP[0]) / (UP[1] - UP[0]), 0, 1); up.push(above * above * (3 - 2 * above));
    // The chest is pulled long and flat as the arm goes overhead, instead of bunching up
    const far = clamp((raised - degrees(100)) / degrees(45), 0, 1), long = far * far * (3 - 2 * far);
    blades.push(clamp((blade.back || 0) / 15, -1, 1)); tense.push(ease * (movement.works['Upper traps'] ? 1 : 0.4), ease);
    set('clavicle' + s, settled);
    set('shoulder01' + s, settled);
    const shoulder = set('upperarm01' + s, settled);
    const hinge = unit(cross(upper, fore)), hingeRest = unit(cross(wayRest, foreRest));
    const upperArm = times(frame(upper, hinge), back(frame(wayRest, hingeRest)));
    // With "ahead" the whole upper arm turns as one bone, at the shoulder joint, so its muscles run straight along it
    const swung = movement.ahead ? upperArm : times(swing(apply(settled, wayRest), upper), settled);
    // The top of the arm swings with the socket, as the shoulder muscles are fixed at the top. The twist comes in
    // evenly from there to the elbow: the skin is shared between these two bones that way (see build.py).
    set('upperarm01' + s, swung, shoulder);
    set('upperarm02' + s, upperArm, along(shoulder, upperArm, 'upperarm01' + s, 'upperarm02' + s));
    // The front, side and back of the shoulder run from the collarbone and shoulder blade to one spot halfway down the arm
    const [ball, tip, ...tops] = delts[side], end = add(shoulder, apply(swung, sub(tip, ball)));
    lengths[side] = tops.map((top) => over(add(shoulder, apply(settled, sub(top, ball))), end, shoulder, ROUND));
    // Every muscle goes from stretched (-1) through relaxed (0) to tensed (1), by how far it has shortened, since a muscle keeps its
    // volume: the shoulder parts by their length, and the arm by the elbow (biceps short when it bends, triceps when it straightens).
    // One that does the work bunches up further than one that is only shortened.
    const soft = (v) => v * (1.5 - 0.5 * v * v), works = (name) => (side === 'R' || !movement.oneSided) && Object.keys(movement.works).some((muscle) => muscle.startsWith(name));
    const state = (v, name, idle) => (v > 0 ? soft(Math.min(1, v)) * (works(name) ? 0.5 + 0.5 * now : idle) : soft(Math.max(-1, v)));
    const bent = Math.acos(clamp(dot(upper, fore), -1, 1)), short = bent < REST ? bent / REST - 1 : (bent - REST) / (BENT - REST); const curled = bent < LONG ? bent / LONG - 1 : (bent - LONG) / (BENT - LONG);
    const parts = lengths[side].map((long) => (long < HANGING ? (HANGING - long) / (HANGING - RAISED) : (HANGING - long) / 2));
    // The lats run from the lower back to the top of the upper arm, so they are longest with the arm forward or overhead
    const low = add(places[index.spine02], apply(turns[index.spine02], sub([-26, -8, (6 - inward) * z], rest('spine02')))), pin = add(shoulder, apply(swung, scale(wayRest, 0.2)));
    const latLong = Math.hypot(...sub(pin, low)), latShort = (LATS[0] - latLong) / (latLong < LATS[0] ? LATS[0] - LATS[1] : LATS[2] - LATS[0]);
    lengths[side].lats = latLong; const lats = works('Lats') ? state(latShort, 'Lats', 0) : 0;
    // The chest and upper back: their length sets the shape, and the work they do adds to it, so a squeeze looks fuller than arms that just hang
    const [chested, backed] = [[BREAST, 'chest'], [SPINE, 'back']].map(([{ from, ease: calm, short: least, long: most }, part]) => {
      const far = Math.hypot(...sub(pin, add(places[index.spine01], apply(turns[index.spine01], sub([from[0], from[1], (from[2] - inward) * z], rest('spine01')))))), v = far < calm ? (calm - far) / (calm - least) : (calm - far) / (most - calm);
      const work = side === 'R' || !movement.oneSided ? bunching[part] : 0;
      return clamp(soft(clamp(v, -1, 1)) * (v < 0 ? 1 : IDLE + (0.6 - IDLE) * work) + 0.6 * now * work, -1, 1);
    });
    flex.set([state(curled, 'Biceps', IDLE), state(-short, 'Triceps', IDLE), movement.wrists ? 1.3 * t - 0.3 : state(short, 'Outer forearm', IDLE), ...parts.map((v, i) => state(v, ['Front', 'Side', 'Rear'][i] + ' shoulders', 0.6)), chested * (1 - long) - long, backed, lats, 0, arm.palm ? 3 * (arm.open ?? 1) : 0, clamp((blade.up || 0) / 20, 0, 1)], side === 'R' ? 0 : 12);
    const elbow = add(shoulder, apply(upperArm, wayRest)), lower = times(frame(fore, hinge), back(frame(foreRest, hingeRest)));
    const wrist = add(elbow, apply(lower, foreRest));
    // The hand closes round the handle, and the forearm twists only as far as it needs to
    const held = arm.chest ? alongChest(unit(mirror(arm.grip))) : unit(mirror(arm.grip));
    const holding = back(frame(handle, handRest)), flat = back(frame(handle, skeleton.fingers[side])), straight = times(frame(held.map((v) => v * way), fore), holding), turned = twist(lower, straight, fore);
    // An open hand bends at the wrist, so that the palm lies flat: "palm" is the way the fingers point
    // ("flat" goes by the line of the fingers; the middle of a grip lies off the palm, which tipped the fingers up by 20 degrees)
    // With the hand closed round a handle, "bent" is the way the hand points when the wrist bends
    const points = arm.palm || arm.bent, hand = points ? times(frame(held.map((v) => v * way), arm.chest ? alongChest(mirror(points)) : mirror(points)), arm.palm ? flat : holding) : straight;
    strain += Math.abs(turned);
    set('lowerarm01' + s, lower, elbow);
    const half = times(about(fore, turned * 0.85), lower);
    set('lowerarm02' + s, half, along(elbow, half, 'lowerarm01' + s, 'lowerarm02' + s));
    set('wrist' + s, hand, wrist);
    if (movement.cup) cups.push({ middle: add(wrist, apply(hand, handRest)), axis: arm.axis });
    if (!arm.palm) dumbbells.push({ middle: add(wrist, apply(hand, handRest)), axis: held });
  }
  // One dumbbell held in both hands hangs upright between them, its top plate resting on the hands
  if (movement.oneWeight) { const [a, b] = dumbbells; dumbbells.splice(0, 2, { middle: add(a.middle.map((v, i) => (v + b.middle[i]) / 2), [0, 1, 0], -movement.oneWeight), axis: [0, 1, 0] }); }
  // Resting on two open hands, its top plate lies on the palms ("cup") and the handle hangs down between the thumbs
  if (movement.cup) {
    const [a, b] = cups, [along, above] = movement.cup, up = a.axis, fingers = [-up[1], up[0], 0];
    dumbbells.push({ middle: add(add(a.middle.map((v, i) => (v + b.middle[i]) / 2), fingers, along), up, above - 7), axis: up });
  }
  // One barbell instead: its middle lies between the two hands, and it is always level
  const barbell = movement.barbell && { ...movement.barbell, hands: dumbbells.map((d) => d.middle), middle: dumbbells[0].middle.map((v, i) => (v + dumbbells[1].middle[i]) / 2), axis: [0, 0, 1] };
  // An EZ bar zigzags towards the palms: the way they face, from the slope of the grip under his right hand
  if (barbell?.ez) { const { middle, axis } = dumbbells[0], out = Math.sign(middle[2] * axis[2]); barbell.palm = unit([axis[0] * out, axis[1] * out, 0]); barbell.wide = Math.abs(middle[2]); }
  if (barbell) dumbbells.length = 0;
  // On a machine his hands hold handles, or a bar on a cable, that props.js draws
  const hands = [...dumbbells];
  // Where the handle on a cable is, now and with the weights down. The two ends of a rope just follow the hands.
  const [barAt, barStart] = movement.machine?.rope ? [hands[0].middle, t ? pose(skeleton, movement, 0, way).hands[0].middle : hands[0].middle] : movement.machine ? [t, 0].map((k) => movement.arms(k, 'R').bar) : [];
  // Where both hands are with the weights down, for cables that go to each hand
  const handsStart = (movement.machine?.kind === 'sideCables' || movement.machine?.rope) && t ? pose(skeleton, movement, 0, way).hands : hands;
  if (movement.machine) dumbbells.length = 0;
  if (body.weight) dumbbells.push(body.weight.chest ? { middle: onChest(body.weight.middle), axis: alongChest(body.weight.axis) } : body.weight); // One that lies on him, with his hands resting on it
  bends.fill((bends[0] + bends[1]) / 2); // Both sides share it, or the lower back would split down the middle
  const matrices = new Float32Array(list.length * 12);
  list.forEach(({ head }, i) => { const m = turns[i], p = sub(places[i], apply(m, head)); for (let r = 0; r < 3; r++) matrices.set([m[r * 3], m[r * 3 + 1], m[r * 3 + 2], p[r]], i * 12 + r * 4); });
  // The same turns and places as dual quaternions, which bend and twist the skin without squashing it
  const spins = new Float32Array(list.length * 8);
  list.forEach(({ parent }, i) => {
    const q = spin(turns[i]), before = parent < 0 ? q : spins.slice(parent * 8, parent * 8 + 4);
    if (q.reduce((s, v, k) => s + v * before[k], 0) < 0) q.forEach((v, k) => { q[k] = -v; });
    const [x, y, z, w] = q, [a, b, c] = [3, 7, 11].map((k) => matrices[i * 12 + k] / 2);
    spins.set([...q, a * w + b * z - c * y, b * w + c * x - a * z, c * w + a * y - b * x, -a * x - b * y - c * z], i * 8);
  });
  return { matrices, blades, bends, spins, dumbbells, barbell, places, strain, tense, flex, lengths, up, hold, holdStart: hold && movement.machine?.kind === 'ankleCable' && t ? pose(skeleton, movement, 0, way).hold : hold, hips: at, hipsStart: movement.body && t ? movement.body(0).hips : at, t, hands, handsStart, barAt, barStart };
}
// Which way the front of the leg faces: the way the knee bends, or straight ahead when the leg is straight
function forwardOf(knee, hip, ankle, forward) {
  const middle = add(hip, sub(ankle, hip), dot(sub(knee, hip), sub(ankle, hip)) / dot(sub(ankle, hip), sub(ankle, hip))), out = sub(knee, middle);
  return add(out, unit(forward), 4);
}
