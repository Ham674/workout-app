// Draws a jointed 3D figure as flat SVG shapes. Units are centimetres:
// x runs from head to feet along the bench, y is up, z is towards the viewer.
// Everything every exercise shares is here: the body, benches and dumbbells. What differs is in movements.js.
import { BODY, DRAWING } from './figure-body.js';

const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const sub = (a, b) => add(a, b, -1);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const flip = ([x, y, z]) => [x, y, -z];

export const COLOURS = { body: '#5a5d54', muscle: '#8f9287', far: '#4a4d45', farMuscle: '#747769', edge: '#161714', main: '#ff7a7d', help: '#f5c518',
  pad: '#43473f', padSide: '#32352e', steel: '#5a5e53', plate: '#7db0ff', plateSide: '#4e7cc4', grip: '#cfd2c6', floor: '#262824' };

// Finds the elbow (or knee), so that limbs never change length as they move.
function bend(root, end, a, b, towards) {
  const line = sub(end, root), length = Math.min(Math.hypot(...line), a + b - 0.05), way = unit(line);
  const along = (a * a - b * b + length * length) / (2 * length);
  const out = unit(add(towards, way, -dot(towards, way)));
  return add(add(root, way, along), out, Math.sqrt(Math.max(0, a * a - along * along)));
}

function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (q[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (q[0] - out.at(-2)[0]) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}
// Rounds the corners of a closed outline.
function rounded(points, steps = 6) {
  const n = points.length;
  return points.flatMap((p1, i) => {
    const p0 = points[(i + n - 1) % n], p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
    return Array.from({ length: steps }, (_, j) => { const t = j / steps; return p1.map((v, d) => 0.5 * (2 * v + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * v + 4 * p2[d] - p3[d]) * t * t + (3 * v - p0[d] - 3 * p2[d] + p3[d]) * t * t * t)); });
  });
}
const shape = (points, fill, edge = COLOURS.edge, width = 1.1) =>
  `<path d="M${points.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z" fill="${fill}" stroke="${edge}" stroke-width="${width}" stroke-linejoin="round"/>`;

const still = new WeakMap();
// t runs from 0 (first position) to 1 (second position). The skin of the near arm can be see-through; its working muscles and dumbbell stay solid.
export function draw(movement, t, seeThrough = 1, body = BODY) {
  const { turn, tilt, box } = movement.view;
  const [ct, st, ce, se] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
  const flat = ([x, y, z]) => { const d = z * ct - x * st; return [x * ct + z * st, -(y * ce - d * se)]; };
  const near = ([x, y, z]) => (z * ct - x * st) * ce + y * se;
  let parts = [];
  // Parts put down inside a group stay together, so that a see-through group doesn't show its own insides.
  let open = null;
  const put = (depth, svg) => (open || parts).push([depth, svg]);
  const sorted = (list) => list.sort((a, b) => a[0] - b[0]).map((p) => p[1]).join('');
  const group = (depth, opacity, work) => { const outside = open; open = []; work(); const inside = sorted(open); open = outside; put(depth, `<g opacity="${opacity}">${inside}</g>`); };
  const round = (c, r) => { const [x, y] = flat(c); return Array.from({ length: 28 }, (_, i) => [x + r * Math.cos(i * Math.PI / 14), y + r * Math.sin(i * Math.PI / 14)]); };
  const solid = (balls, fill, depth) => put(depth ?? near(balls[0][0].map((_, i) => balls.reduce((s, b) => s + b[0][i], 0) / balls.length)), shape(hull(balls.flatMap(([c, r]) => round(c, r))), fill));
  const block = (x0, x1, y0, y1, z0, z1, top, side, depth) => {
    const all = [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));
    put(depth, shape(hull(all.map(flat)), side) + shape([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].map(flat), top));
  };
  const view = [-st * ce, se, ct * ce];
  // Joins several solids into one smooth silhouette with a single outline.
  const joined = (rings, fill, depth, more = []) => {
    const hulls = [...rings.slice(1).map((ring, i) => hull([...rings[i], ...ring])), ...more];
    put(depth, hulls.map((h) => shape(h, fill, COLOURS.edge, 2.2)).join('') + hulls.map((h) => shape(h, fill, fill, 0.2)).join(''));
  };
  const limb = (balls, fill, depth, more) => joined(balls.map(([c, r]) => round(c, r)), fill, depth, more);
  // Paints one muscle: the part of its outline that faces the viewer, cut off where the body curves away.
  // Each point is [position, outward direction].
  const muscle = (points, fill, depth, edge, width = 0.7) => {
    const facing = points.map(([, out]) => dot(out, view)), kept = [];
    points.forEach(([p], i) => {
      const j = (i + 1) % points.length;
      if (facing[i] > 0) kept.push(flat(p));
      if (facing[i] > 0 !== facing[j] > 0) kept.push(flat(mix(p, points[j][0], facing[i] / (facing[i] - facing[j]))));
    });
    if (kept.length > 5) put(depth, shape(kept, fill, edge, width));
  };
  const tools = { t, solid, block, put, flat, near, hull, joined, limb, round, group, seeThrough, muscle };
  // Only the arms and dumbbells move, so everything else is drawn once and kept.
  if (still.get(movement)?.body !== body) {
    const [back, front] = movement.floor || [-108, 84];
    put(-999, shape([[back, 0, -46], [front, 0, -46], [front, 0, 50], [back, 0, 50]].map(flat), COLOURS.floor, 'none', 0));
    bench(tools, movement);
    person(tools, movement, body, false);
    still.set(movement, { body, parts });
  }
  parts = [...still.get(movement).parts];
  person(tools, movement, body, true);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" role="img" aria-label="${movement.alt[Math.round(t)]}">${sorted(parts)}</svg>`;
}

// "middle" is the centre of the handle, and "axis" is the way the handle points.
function dumbbell({ put, flat, near, hull }, middle, axis) {
  const across = unit(cross(Math.abs(axis[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], axis)), up = cross(axis, across);
  const ring = (c, r) => Array.from({ length: 28 }, (_, i) => flat(add(add(c, across, r * Math.cos(i * Math.PI / 14)), up, r * Math.sin(i * Math.PI / 14))));
  const bar = (from, to, r, side, face) => {
    const a = add(middle, axis, from), b = add(middle, axis, to), front = near(a) > near(b) ? a : b;
    put(near(mix(a, b, 0.5)), shape(hull([...ring(a, r), ...ring(b, r)]), side) + shape(ring(front, r), face) + (r > 3 ? shape(ring(front, r * 0.3), COLOURS.plateSide, 'none', 0) : ''));
  };
  bar(-7, 7, 1.7, COLOURS.grip, COLOURS.grip);
  bar(-14, -7, 7.8, COLOURS.plateSide, COLOURS.plate);
  bar(7, 14, 7.8, COLOURS.plateSide, COLOURS.plate);
}

const PAD = 45; // Height of a flat bench.
const GRASP = 8.2; // From the wrist to the middle of a closed hand.
const HIP = 1.5; // Where along the bench the hips are.
// Tilts a point on the bench around the hips. A positive angle lifts the head end.
const tilted = ([x, y], angle, lift = 0) => { const dx = x - HIP, dy = y - PAD; return [HIP + dx * Math.cos(angle) + dy * Math.sin(angle), PAD + lift - dx * Math.sin(angle) + dy * Math.cos(angle)]; };

function bench({ block, put, flat, hull }, { angle = 0, lift = 0, pad = [-95, 9], standing }) {
  if (standing) return;
  const C = COLOURS;
  // A flat board or beam between two points seen from the side. "a" and "b" are the ends of its top.
  const board = (a, b, thick, half, top, side, depth) => {
    const way = unit(sub(b, a)), down = [way[1] * thick, -way[0] * thick], ends = [a, b, add(b, down), add(a, down)];
    put(depth, shape(hull(ends.flatMap(([x, y]) => [flat([x, y, -half]), flat([x, y, half])])), side) + shape([[...a, -half], [...b, -half], [...b, half], [...a, half]].map(flat), top));
  };
  const foot = (x, depth = -300) => block(x - 3, x + 3, 0, 4, -20, 20, C.steel, C.padSide, depth);
  const post = (x, height) => block(x - 3, x + 3, 4, height, -3, 3, C.steel, C.padSide, -299);
  if (!angle) {
    for (const x of [-68, -6]) { foot(x); post(x, 38); }
    block(...pad, 38, PAD, -14, 14, C.pad, C.padSide, -200);
    return;
  }
  const under = (x) => tilted([x, PAD - 7], angle, lift);
  if (angle > 0) {
    // Raised back rest with a flat seat
    const steep = angle > 1, top = under(steep ? -30 : -48), end = steep ? -44 : -62;
    foot(end); foot(12);
    board([end, 7], [12, 7], 5, 3, C.steel, C.padSide, -299.5);
    board([end + 6, 6], top, 5, 3, C.steel, C.padSide, -299);
    post(8, 38);
    board(tilted([pad[0], PAD], angle, lift), tilted([-7, PAD], angle, lift), 7, 14, C.pad, C.padSide, -200);
    board([-4, PAD], [22, PAD], 7, 14, C.pad, C.padSide, -199);
  } else {
    // Head end down, with a padded bar that holds the shins
    const low = under(-66), high = under(22);
    foot(low[0]); foot(high[0]);
    post(low[0], low[1]); post(high[0], high[1]);
    board([low[0], 7], [high[0], 7], 5, 3, C.steel, C.padSide, -299.5);
    board(tilted([pad[0], PAD], angle, lift), tilted([pad[1], PAD], angle, lift), 7, 14, C.pad, C.padSide, -200);
  }
}

// Draws the arms if "moving" is true, or the rest of the body if it is false.
function person(tools, movement, { slices, profiles, lengths, parts }, moving) {
  const { t, solid, put, near, hull, joined, limb, round: ball, group, seeThrough, muscle, flat } = tools, C = COLOURS;
  const { angle = 0, lift = 0, works, arms, legs = {}, oneWeight, standing, nearLeg = -60, farLeg = -150, farArm = -102 } = movement;
  const colour = (name) => { const part = works[name.replace('3D', '')]; return part ? C[part] : null; };
  const light = 'rgba(255,255,255,.13)', dark = 'rgba(0,0,0,.17)';

  // The body is measured lying flat. On a tilted bench the back tilts with it, and on a raised one the lower back curves onto the seat.
  const sit = standing || angle <= 0 ? 0 : angle > 1 ? 0.35 : 0.75;
  const LEVEL = 50, curve = (x) => angle * (sit ? 1 - sit * Math.max(0, Math.min(1, (x + 16) / 26)) : 1);
  const spine = (x) => { let c = [HIP, 0]; const steps = 24, d = (x - HIP) / steps; for (let i = 0; i < steps; i++) { const a = curve(HIP + d * (i + 0.5)); c = [c[0] + d * Math.cos(a), c[1] - d * Math.sin(a)]; } return c; };
  const known = new Map();
  const at = (x) => { const key = Math.round(x * 20); if (!known.has(key)) known.set(key, [spine(x), curve(x)]); return known.get(key); };
  const place = ([x, y, z]) => { if (!angle) return [x, y, z]; const [c, a] = at(x), up = y - LEVEL; return [c[0] + up * Math.sin(a), LEVEL + lift + c[1] + up * Math.cos(a), z]; };
  const aim = ([dx, dy, dz], x) => { const a = curve(x); return [dx * Math.cos(a) + dy * Math.sin(a), dy * Math.cos(a) - dx * Math.sin(a), dz]; };

  const slice = (x) => { let i = slices.findIndex((c) => c[0] >= x); i = Math.max(1, i < 0 ? slices.length - 1 : i); const a = slices[i - 1], b = slices[i]; return mix(a, b, Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])))); };
  const middle = (h) => PAD + h * 0.55 + 4.6;
  if (!moving) {
    joined(slices.map(([x, w, h]) => Array.from({ length: 36 }, (_, i) => flat(place([x, middle(h) + h * Math.sin(i * Math.PI / 18), w * Math.cos(i * Math.PI / 18)])))), C.body, -100);

    // Head: one plain shape made of the skull, jaw and nose, plus the near ear
    const headBall = ([c, r]) => ball(place(c), r);
    const face = [[[-78, 55.6, 0], 9.8], [[-77.6, 59.6, 0], 9.4], [[-69, 57.6, 4], 5], [[-69, 57.6, -4], 5], [[-65.2, 64, 1.8], 3.2], [[-65.2, 64, -1.8], 3.2]];
    const nose = [[[-72.4, 69.2, 0], 1.7], [[-75.5, 66, 0], 2.6]];
    const plain = [face, nose].map((balls) => hull(balls.flatMap(headBall)));
    put(-97.6, plain.map((h) => shape(h, C.body, C.edge, 2.2)).join('') + plain.map((h) => shape(h, C.body, C.body, 0.2)).join(''));
    put(-97.3, shape(hull([...headBall([[-75.2, 57.6, 9.8], 2.5]), ...headBall([[-72, 57.4, 9], 1.5])]), C.body, C.edge, 1));
  }

  for (const side of [1, -1]) {
    const s = side > 0 ? (p) => p : flip, bright = side > 0 || farArm > 0, skin = bright ? C.body : C.far, calm = bright ? C.muscle : C.farMuscle;
    if (!moving) {
      const skinAt = ([x, a]) => { const [, w, h] = slice(x); return [place([x, middle(h) + h * Math.cos(a), side * w * Math.sin(a)]), unit(aim([0, Math.cos(a) / h, side * Math.sin(a) / w], x))]; };
      for (const { name, part, p, q } of parts) {
        if (part !== 'torso') continue;
        const layer = name === 'Glutes' ? -99.9 : -98; // The thighs of a standing figure cover the glutes, but not the abs.
        muscle(p.map(skinAt), colour(name) || C.muscle, layer, C.body); muscle(q.map(skinAt), light, layer + 0.05, 'none', 0);
      }
      // Shade under the ribs and waist, where the body turns away from the light
      const under = [];
      for (let i = 0; i <= 20; i++) under.push([-48 + i * 2.6, 1.45]);
      for (let i = 20; i >= 0; i--) under.push([-48 + i * 2.6, 2.7]);
      muscle(under.map(skinAt), dark, -97.8, 'none', 0);
    }

    const around = (way, facing) => { const one = unit(add(facing, way, -dot(facing, way))); return [one, cross(way, one)]; };
    // Wraps the muscles of one limb around its bone. "facing" is where the front of the limb points.
    const wrap = (part, from, to, facing, depth, only, shoulders, edge = skin, plain = calm) => {
      const way = unit(sub(to, from)), turned = around(way, facing), cap = shoulders ? around(way, shoulders) : turned;
      const put = ([front, out]) => ([a, u, f]) => { const off = add(out.map((v) => v * u), front, f); return [s(add(add(from, way, a), off)), s(unit(a < 0 ? add(off, way, a) : off))]; };
      for (const m of parts) if (m.part === part && only(colour(m.name))) { muscle(m.p.map(put(m.name.endsWith('shoulders') ? cap : turned)), colour(m.name) || plain, depth, edge); muscle(m.q.map(put(m.name.endsWith('shoulders') ? cap : turned)), light, depth, 'none', 0); }
    };
    // Shades the side of a limb that is turned away from the light, which makes it look round
    const shade = (part, from, to, depth, spread = 1.1, until = 1) => {
      const way = unit(sub(to, from)), [down, across] = around(way, [0.35, -1, 0.1]), rows = profiles[part].filter(([k]) => k <= until), length = lengths[part], points = [];
      const edge = (list, angle) => { for (const [k, r] of list) { const d = add(down.map((v) => v * Math.cos(angle)), across, Math.sin(angle * (until < 1 ? Math.min(1, (until - k) * 4 + 0.15) : 1))); points.push([s(add(add(from, way, k * length), d, r)), s(d)]); } };
      edge(rows, -spread); edge([...rows].reverse(), spread);
      muscle(points, dark, depth, 'none', 0);
    };
    const balls = (part, from, to, length = lengths[part]) => { const way = unit(sub(to, from)); return profiles[part].map(([k, r]) => [s(add(from, way, k * length)), r]); };
    const all = () => true;

    if (!moving) {
      // Feet are flat on the floor, or hooked under the bar of a decline bench. The knee goes wherever the leg lengths put it.
      const hip = place([HIP, 54.6, 9.4]), deep = side > 0 ? nearLeg : farLeg, hooked = legs.hooked;
      // Legs level with the body or in front of it are in full light
      const lit = deep > -110, legSkin = lit ? C.body : C.far, legCalm = lit ? C.muscle : C.farMuscle;
      const knee = hooked ? add(hip, unit([Math.cos(angle), -Math.sin(angle), 0.06]), lengths.thigh) : bend(hip, legs.ankle || [52, 8.4, 17], lengths.thigh, lengths.shank, standing ? [1, 0, 0.1] : [1, 1, 0.12]);
      const ankle = hooked ? add(knee, unit(hooked), lengths.shank) : legs.ankle || [52, 8.4, 17];
      // The foot is part of the leg: heel, ankle, instep, ball and toes, measured from the ankle with the sole 8.4 below it
      const point = hooked ? 0.3 : 0, out = 0.14;
      const onFoot = ([x, y, z]) => { const along = x * Math.cos(out) - z * Math.sin(out); return s([ankle[0] + along * Math.cos(point) - y * Math.sin(point), ankle[1] + along * Math.sin(point) + y * Math.cos(point), ankle[2] + z * Math.cos(out) + x * Math.sin(out)]); };
      const [heel, joint, instep, arch, ball1, ball2] = [[-3.6, -4.4, 0, 4], [0.2, -0.3, 0, 3.9], [6.5, -2.4, -0.5, 3.5], [11, -4.4, -0.3, 3.4], [15.5, -5.4, -2.6, 3], [14, -5.9, 3, 2.5]].map(([x, y, z, r]) => ball(onFoot([x, y, z]), r));
      const toes = [[22.3, -3.7, 1.9], [21.8, -0.9, 1.45], [20.7, 1.2, 1.4], [19.2, 3, 1.35], [17.4, 4.6, 1.3]], tips = toes.map(([x, z, r]) => ball(onFoot([x, r - 8.4, z]), r));
      const shin = ball(s(mix(knee, ankle, 0.86)), 3.9);
      const foot = [[heel, joint, instep], [shin, joint, instep], [heel, instep, arch], [heel, arch, ball2], [instep, arch, ball1, ball2], ...tips.map((tip) => [ball1, ball2, tip])].map((group) => hull(group.flat()));
      limb([...balls('thigh', hip, knee), ...balls('shank', knee, ankle)], legSkin, deep, foot);
      // Lets the hip run into the thigh without a line between them
      if (deep > -100) put(deep + 0.05, shape(hull([[s(place([-4.5, 52.6, 9])), 4.6], [s(add(hip, [0, 0.2, 0])), 6], [s(mix(hip, knee, 0.2)), 7]].flatMap(([c, r]) => ball(c, r))), legSkin, legSkin, 0));
      const front = hooked ? [0.6, 0.8, 0] : [1, 0, 0];
      wrap('thigh', hip, knee, [1, 1, 0], deep + 0.1, all, null, legSkin, legCalm);
      wrap('shank', knee, ankle, front, deep + 0.1, all, null, legSkin, legCalm);
      shade('thigh', hip, knee, deep + 0.15, 1); shade('shank', knee, ankle, deep + 0.15, 0.7, 0.8);
      const gaps = toes.slice(1).map(([x, z], i) => `M${[[(x + toes[i][0]) / 2 + 0.6, -5.9, (z + toes[i][1]) / 2], [(x + toes[i][0]) / 2 - 2, -5.2, (z + toes[i][1]) / 2]].map((p) => flat(onFoot(p)).map((v) => v.toFixed(1)).join(' ')).join('L')}`).join('');
      put(deep + 0.2, `<path d="${gaps}" fill="none" stroke="${C.edge}" stroke-opacity=".5" stroke-width="0.6" stroke-linecap="round"/>`);
      if (hooked && side > 0) {
        const way = unit(sub(ankle, knee)), roll = add(add(knee, way, lengths.shank * 0.82), unit([-way[1], way[0], 0]), 8.5);
        const ends = [-24, 24].map((z) => Array.from({ length: 24 }, (_, i) => flat([roll[0] + 4.6 * Math.cos(i * Math.PI / 12), roll[1] + 4.6 * Math.sin(i * Math.PI / 12), z])));
        const [from, to] = [knee, roll].map(([x, y]) => [-2, 2].flatMap((z) => ball([x, y - 2, z], 2)));
        put(-61, shape(hull([...from, ...to]), C.steel));
        put(-58, shape(hull(ends.flat()), C.pad) + shape(ends[1], C.padSide));
      }
      continue;
    }

    // The arm is either aimed bone by bone ("upper" and "fore"), or reaches for a point while the elbow finds its own place.
    const pose = arms(t), root = add(place([-43.5, 57, 20.2]), pose.shoulder || [0, 0, 0]), grasp = lengths.fore + GRASP, grip = unit(pose.grip);
    const hand = pose.reach ? add(root, pose.reach.map((v, i) => (i < 2 ? v * (lengths.upper + grasp) : v))) : add(add(root, unit(pose.upper), lengths.upper), unit(pose.fore), grasp);
    const elbow = pose.reach ? bend(root, hand, lengths.upper, grasp, pose.elbow) : add(root, unit(pose.upper), lengths.upper), foreWay = unit(sub(hand, elbow)), wrist = add(elbow, foreWay, lengths.fore);
    const upperWay = unit(sub(elbow, root)), inner = sub(hand, elbow), depth = -1000;
    group(side > 0 ? 50 : farArm, 1, () => {
      group(depth, side > 0 ? seeThrough : 1, () => {
        limb([...balls('upper', root, elbow), ...balls('fore', elbow, wrist)], skin, depth);
        wrap('upper', root, elbow, inner, depth + 0.1, (c) => !c, pose.shoulders);
        wrap('fore', elbow, wrist, upperWay.map((v) => -v), depth + 0.1, all);
        shade('upper', root, elbow, depth + 0.3); shade('fore', elbow, wrist, depth + 0.3);
      });
      wrap('upper', root, elbow, inner, depth + 0.2, (c) => c, pose.shoulders);
      if (!oneWeight) dumbbell(tools, s(hand), s(grip));
      // The fist closes around the handle
      const beside = cross(foreWay, grip), knuckle = (along, out, up) => [s(add(add(add(hand, grip, along), beside, out), foreWay, up)), 3];
      solid([knuckle(3.4, 1, 0.6), knuckle(-3.4, 1, 0.6), knuckle(2.2, -1, -2.8), knuckle(-2.2, -1, -2.8), knuckle(0, 0, -5)], skin, near(s(hand)) + 0.5);
    });
    // One dumbbell held by both hands sits between the two arms
    if (oneWeight && side > 0) group(49, 1, () => dumbbell(tools, add([hand[0], hand[1], 0], grip, -oneWeight), grip));
  }
}

// Our own front and back figures: one half is drawn and mirrored.
export function muscleMap(colours, drawing = DRAWING) {
  const path = (p) => `M${p.map((q) => q.join(' ')).join('L')}Z`, C = COLOURS;
  // One plain shape, with the ears in its outline
  const head = 'M0-16C10.500-16 17.800-11 19.200-3C19.800 2 19.300 7 18.300 11.500C20.700 10.300 22.500 11.800 22.200 15C21.900 18.500 20.500 22.300 17.900 22.800C17.500 25.300 16.900 27.500 16.200 29.500C15 34.500 11 39.500 7 42.500Q0 45.500-7 42.500C-11 39.500-15 34.500-16.200 29.500C-16.900 27.500-17.500 25.300-17.900 22.800C-20.500 22.300-21.900 18.500-22.200 15C-22.500 11.800-20.700 10.300-18.300 11.500C-19.300 7-19.800 2-19.200-3C-17.800-11-10.500-16 0-16Z';
  const chin = '<path d="M-12.700 34H12.700V43Q0 53.500-12.700 43Z" fill="rgba(0,0,0,.2)"/>';
  const figure = (muscles, x, under) => {
    const half = `<path d="${path(drawing.outline)}" fill="${C.body}"/><g clip-path="url(#own-half)" stroke="${C.body}" stroke-width="1.3" stroke-linejoin="round">` + muscles.map(([n, p]) => `<path d="${path(p)}" fill="${colours[n] || C.muscle}"/>`).join('') + `</g><path d="${path(drawing.outline.slice(0, -10)).slice(0, -1)}" fill="none" stroke="${C.body}" stroke-width="1.6"/>`;
    return `<g transform="translate(${x} 0)">${half}<g transform="scale(-1 1)">${half}</g>${under}<path d="${head}" fill="${C.body}"/></g>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -25 420 449" role="img" aria-label="Front and back of the body, with working muscles coloured"><clipPath id="own-half"><path d="${path(drawing.outline)}"/></clipPath>${figure(drawing.front, 105, chin)}${figure(drawing.back, 315, '')}</svg>`;
}
