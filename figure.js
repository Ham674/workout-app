// Draws a jointed 3D figure as flat SVG shapes. Units are centimetres:
// x runs from head to feet along the bench, y is up, z is towards the viewer.
import { BODY, DRAWING } from './figure-body.js';

const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const flip = ([x, y, z]) => [x, y, -z];

const COLOURS = { body: '#5a5d54', muscle: '#8f9287', far: '#4a4d45', farMuscle: '#747769', edge: '#161714', shoe: '#4c5260', main: '#ff7a7d', help: '#f5c518',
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

// t runs from 0 (first position) to 1 (second position). The skin of the near arm can be see-through; its working muscles and dumbbell stay solid.
export function draw(exercise, t, seeThrough = 1) {
  const { turn, tilt, box } = exercise.view;
  const [ct, st, ce, se] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
  const flat = ([x, y, z]) => { const d = z * ct - x * st; return [x * ct + z * st, -(y * ce - d * se)]; };
  const near = ([x, y, z]) => (z * ct - x * st) * ce + y * se;
  const parts = [];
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
  const joined = (rings, fill, depth) => {
    const hulls = rings.slice(1).map((ring, i) => hull([...rings[i], ...ring]));
    put(depth, hulls.map((h) => shape(h, fill, COLOURS.edge, 2.2)).join('') + hulls.map((h) => shape(h, fill, fill, 0.2)).join(''));
  };
  const limb = (balls, fill, depth) => joined(balls.map(([c, r]) => round(c, r)), fill, depth);
  // Paints the part of a surface patch that faces the viewer. Each point is [position, outward direction].
  // Paints one muscle: the part of its outline that faces the viewer, cut off where the body curves away.
  const muscle = (points, fill, depth, edge, width = 0.7) => {
    const facing = points.map(([, out]) => dot(out, view)), kept = [];
    points.forEach(([p], i) => {
      const j = (i + 1) % points.length;
      if (facing[i] > 0) kept.push(flat(p));
      if (facing[i] > 0 !== facing[j] > 0) kept.push(flat(mix(p, points[j][0], facing[i] / (facing[i] - facing[j]))));
    });
    if (kept.length > 5) put(depth, shape(kept, fill, edge, width));
  };
  const patch = (points, fill, depth, edge = COLOURS.body) => {
    const seen = points.filter(([, out]) => dot(out, view) > 0.04).map(([p]) => flat(p));
    if (seen.length > 5) put(depth, shape(hull(seen), fill, edge, 1));
  };
  exercise.scene({ t, solid, block, put, flat, near, shape, hull, joined, limb, patch, round, group, seeThrough, muscle });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" role="img" aria-label="${exercise.alt[Math.round(t)]}">${sorted(parts)}</svg>`;
}

function dumbbell({ put, flat, near, shape, hull }, middle, axis) {
  const across = unit([axis[2], 0, -axis[0]]), up = [0, 1, 0];
  const ring = (c, r) => Array.from({ length: 28 }, (_, i) => flat(add(add(c, across, r * Math.cos(i * Math.PI / 14)), up, r * Math.sin(i * Math.PI / 14))));
  const bar = (from, to, r, side, face) => {
    const a = add(middle, axis, from), b = add(middle, axis, to), front = near(a) > near(b) ? a : b;
    put(near(mix(a, b, 0.5)), shape(hull([...ring(a, r), ...ring(b, r)]), side) + shape(ring(front, r), face) + (r > 3 ? shape(ring(front, r * 0.3), COLOURS.plateSide, 'none', 0) : ''));
  };
  bar(-7, 7, 1.7, COLOURS.grip, COLOURS.grip);
  bar(-14, -7, 7.8, COLOURS.plateSide, COLOURS.plate);
  bar(7, 14, 7.8, COLOURS.plateSide, COLOURS.plate);
}


export const benchPress = {
  alt: ['Dumbbells beside the chest, elbows bent', 'Arms straight, dumbbells above the shoulders'],
  view: { turn: 0.62, tilt: 0.6, box: [-95, -130, 182, 170] },
  scene(tools) {
    const { t, solid, block, put, flat, near, shape, hull, joined, limb, round: ball, patch, group, seeThrough, muscle } = tools, C = COLOURS;
    put(-999, shape([[-98, 0, -46], [78, 0, -46], [78, 0, 50], [-98, 0, 50]].map(flat), C.floor, 'none', 0));
    for (const x of [-68, -6]) { block(x - 3, x + 3, 0, 4, -20, 20, C.steel, C.padSide, -300); block(x - 3, x + 3, 4, 38, -3, 3, C.steel, C.padSide, -299); }
    block(-95, 9, 38, 45, -14, 14, C.pad, C.padSide, -200);
    const at = (list, x) => { let i = list.findIndex((c) => c[0] >= x); i = Math.max(1, i < 0 ? list.length - 1 : i); const a = list[i - 1], b = list[i]; return mix(a, b, Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])))); };
    const { slices, profiles, lengths, parts } = BODY;
    const middle = (h) => 45 + Math.max(h, 0) * 0.55 + 4.6;
    joined(slices.map(([x, w, h]) => Array.from({ length: 36 }, (_, i) => flat([x, middle(h) + h * Math.sin(i * Math.PI / 18), w * Math.cos(i * Math.PI / 18)]))), C.body, -100);
    // Shade under the ribs and waist, where the body turns away from the light
    const light = 'rgba(255,255,255,.13)', dark = 'rgba(0,0,0,.17)';
    // Head: one plain shape made of the skull, jaw and nose, plus the near ear
    const face = [[[-78, 55.6, 0], 9.8], [[-77.6, 59.6, 0], 9.4], [[-69, 57.6, 4], 5], [[-69, 57.6, -4], 5], [[-65.2, 64, 1.8], 3.2], [[-65.2, 64, -1.8], 3.2]];
    const nose = [[[-72.4, 69.2, 0], 1.7], [[-75.5, 66, 0], 2.6]];
    const plain = [face, nose].map((balls) => hull(balls.flatMap(([c, r]) => ball(c, r))));
    put(-97.6, plain.map((h) => shape(h, C.body, C.edge, 2.2)).join('') + plain.map((h) => shape(h, C.body, C.body, 0.2)).join(''));
    put(-97.3, shape(hull([...ball([-75.2, 57.6, 9.8], 2.5), ...ball([-72, 57.4, 9], 1.5)]), C.body, C.edge, 1));

    for (const side of [1, -1]) {
      const s = side > 0 ? (p) => p : flip, skin = side > 0 ? C.body : C.far, calm = side > 0 ? C.muscle : C.farMuscle;
      const colour = (name) => name === 'Chest' ? C.main : name === 'Triceps' || name === 'Front shoulders' ? C.help : null;
      const skinAt = ([x, a]) => { const [, w, h] = at(slices, x); return [[x, middle(h) + h * Math.cos(a), side * w * Math.sin(a)], unit([0, Math.cos(a) / h, side * Math.sin(a) / w])]; };
      for (const { name, part, p, q } of parts) if (part === 'torso') { muscle(p.map(skinAt), colour(name) || C.muscle, -98, C.body); muscle(q.map(skinAt), light, -97.9, 'none', 0); }
      const under = [];
      for (let i = 0; i <= 20; i++) under.push([-48 + i * 2.6, 1.45]);
      for (let i = 20; i >= 0; i--) under.push([-48 + i * 2.6, 2.7]);
      muscle(under.map(skinAt), dark, -97.8, 'none', 0);

      const around = (way, facing) => { const one = unit(add(facing, way, -dot(facing, way))); return [one, [way[1] * one[2] - way[2] * one[1], way[2] * one[0] - way[0] * one[2], way[0] * one[1] - way[1] * one[0]]]; };
      // Wraps the muscles of one limb around its bone. "facing" is where the front of the limb points.
      const wrap = (part, from, to, facing, depth, only) => {
        const way = unit(sub(to, from)), [front, out] = around(way, facing);
        const place = ([a, u, f]) => { const off = add(out.map((v) => v * u), front, f); return [s(add(add(from, way, a), off)), s(unit(a < 0 ? add(off, way, a) : off))]; };
        for (const m of parts) if (m.part === part && only(colour(m.name))) { muscle(m.p.map(place), colour(m.name) || calm, depth, skin); muscle(m.q.map(place), light, depth, 'none', 0); }
      };
      // Shades the side of a limb that is turned away from the light, which makes it look round
      const shade = (part, from, to, depth, spread = 1.1, length = lengths[part]) => {
        const way = unit(sub(to, from)), [down, across] = around(way, [0.35, -1, 0.1]), rows = profiles[part], points = [];
        const edge = (list, angle) => { for (const [k, r] of list) { const d = add(down.map((v) => v * Math.cos(angle)), across, Math.sin(angle)); points.push([s(add(add(from, way, k * length), d, r)), s(d)]); } };
        edge(rows, -spread); edge([...rows].reverse(), spread);
        muscle(points, dark, depth, 'none', 0);
      };
      const balls = (part, from, to, length = lengths[part]) => { const way = unit(sub(to, from)); return profiles[part].map(([k, r]) => [s(add(from, way, k * length)), r]); };
      const all = () => true;

      // The foot is flat on the floor, and the knee goes wherever the thigh and shin lengths put it
      const hip = [1.5, 54.6, 9.4], ankle = [52, 8.4, 17], knee = bend(hip, ankle, lengths.thigh, lengths.shank, [1, 1, 0.12]), deep = side > 0 ? -60 : -150;
      limb([...balls('thigh', hip, knee), ...balls('shank', knee, ankle)], skin, deep);
      wrap('thigh', hip, knee, [0, 1, 0], deep + 0.1, all);
      wrap('shank', knee, ankle, [1, 0, 0], deep + 0.1, all);
      shade('thigh', hip, knee, deep + 0.15, 1); shade('shank', knee, ankle, deep + 0.15, 0.7);
      const foot = add(ankle, [0, 0, 0]);
      put(deep + 0.2, shape(hull([...ball(s([foot[0] - 1.5, 4.6, foot[2]]), 3.6), ...ball(s([foot[0] + 6, 5, foot[2] + 0.5]), 3.2), ...ball(s([foot[0] + 17, 2.4, foot[2] + 2]), 2.2), ...ball(s([foot[0] - 1.5, 2.2, foot[2]]), 2.1)]), C.shoe));

      const shoulder = [-43.5, 57, 20.2], low = [-31, 79, 42], high = [-42.5, 112.5, 22.5];
      const hand = add(mix(low, high, t), [0, 0, 1], 4 * Math.sin(Math.PI * t));
      const elbow = bend(shoulder, hand, lengths.upper, 30, [0.5, -0.55, 0.75]), wrist = add(elbow, unit(sub(hand, elbow)), lengths.fore);
      const upperWay = unit(sub(elbow, shoulder)), inner = sub(hand, elbow), depth = -1000;
      group(side > 0 ? 50 : -102, 1, () => {
        group(depth, side > 0 ? seeThrough : 1, () => {
          limb([...balls('upper', shoulder, elbow), ...balls('fore', elbow, wrist)], skin, depth);
          wrap('upper', shoulder, elbow, inner, depth + 0.1, (c) => !c);
          wrap('fore', elbow, wrist, upperWay.map((v) => -v), depth + 0.1, all);
          shade('upper', shoulder, elbow, depth + 0.3); shade('fore', elbow, wrist, depth + 0.3);
        });
        wrap('upper', shoulder, elbow, inner, depth + 0.2, (c) => c);
        dumbbell(tools, s(hand), s([0, 0, 1]));
        solid([[s(add(hand, [1, 0.6, 3.4])), 3], [s(add(hand, [1, 0.6, -3.4])), 3], [s(add(hand, [-1, -2.8, 2.2])), 3], [s(add(hand, [-1, -2.8, -2.2])), 3]], skin, near(s(hand)) + 0.5);
      });
    }
  },
};
// Our own front and back figures: one half is drawn and mirrored.
export function muscleMap(colours) {
  const path = (p) => `M${p.map((q) => q.join(' ')).join('L')}Z`, C = COLOURS;
  // One plain shape, with the ears in its outline
  const head = 'M0-16C10.500-16 17.800-11 19.200-3C19.800 2 19.300 7 18.300 11.500C20.700 10.300 22.500 11.800 22.200 15C21.900 18.500 20.500 22.300 17.900 22.800C17.500 25.300 16.900 27.500 16.200 29.500C15 34.500 11 39.500 7 42.500Q0 45.500-7 42.500C-11 39.500-15 34.500-16.200 29.500C-16.900 27.500-17.500 25.300-17.900 22.800C-20.500 22.300-21.900 18.500-22.200 15C-22.500 11.800-20.700 10.300-18.300 11.500C-19.300 7-19.800 2-19.200-3C-17.800-11-10.500-16 0-16Z';
  const chin = '<path d="M-12.700 34H12.700V43Q0 53.500-12.700 43Z" fill="rgba(0,0,0,.2)"/>';
  const figure = (muscles, x, under) => {
    const half = `<path d="${path(DRAWING.outline)}" fill="${C.body}"/><g clip-path="url(#own-half)" stroke="${C.body}" stroke-width="1.3" stroke-linejoin="round">` + muscles.map(([n, p]) => `<path d="${path(p)}" fill="${colours[n] || C.muscle}"/>`).join('') + `</g><path d="${path(DRAWING.outline.slice(0, -10)).slice(0, -1)}" fill="none" stroke="${C.body}" stroke-width="1.6"/>`;
    return `<g transform="translate(${x} 0)">${half}<g transform="scale(-1 1)">${half}</g>${under}<path d="${head}" fill="${C.body}"/></g>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -25 420 449" role="img" aria-label="Front and back of the body, with working muscles coloured"><clipPath id="own-half"><path d="${path(DRAWING.outline)}"/></clipPath>${figure(DRAWING.front, 105, chin)}${figure(DRAWING.back, 315, '')}</svg>`;
}
