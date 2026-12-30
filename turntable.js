// Lets the person turn the figure round without cutting anything off.
// Every exercise starts at its own best view. As he turns, the picture moves smoothly
// to one that has him in the middle and is wide enough for every side of the exercise.
import { bodyShown, COLOURS } from './figure3d.js';
import { pose, skeleton } from './pose.js';
import { props } from './props.js';

const MOMENTS = [0, 0.25, 0.5, 0.75, 1];
const EVERY = 40; // Looking at one spot in 40 on his skin is plenty, with a small margin
const MARGIN = 4; // Centimetres
const SETTLED = 0.5; // How far he has turned, in radians, once he is in the middle

const bytes = (text, Type) => new Type(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);
let skin, whose;
function spots() {
  const body = bodyShown();
  if (whose !== body) {
    whose = body;
    const [points, joints, weights] = [bytes(body.points, Int16Array), bytes(body.joints, Uint8Array), bytes(body.weights, Uint8Array)];
    skin = [];
    for (let i = 0; i < points.length / 3; i += EVERY) {
      skin.push({ point: [0, 1, 2].map((k) => points[i * 3 + k] / 200), pulls: [0, 1, 2, 3].map((k) => [joints[i * 4 + k] * 12, weights[i * 4 + k] / 255]).filter(([, w]) => w) });
    }
  }
  return skin;
}

// Everything that has to stay in the picture during the whole movement: him, the bench and the dumbbells, but not the floor.
function everything(movement) {
  const bones = skeleton(bodyShown()), found = [];
  for (const t of MOMENTS) {
    const body = pose(bones, movement, t), m = body.matrices, { data, count, flat } = props(movement, body, COLOURS);
    for (const { point: [x, y, z], pulls } of spots()) {
      found.push([0, 4, 8].map((row) => pulls.reduce((sum, [at, w]) => sum + w * (m[at + row] * x + m[at + row + 1] * y + m[at + row + 2] * z + m[at + row + 3]), 0)));
    }
    for (let i = flat; i < count; i++) found.push([data[i * 9], data[i * 9 + 1], data[i * 9 + 2]]);
  }
  return found;
}

// Where a point lands in the picture: across, and down.
const seen = ([x, y, z], turn, tilt) => [x * Math.cos(turn) + z * Math.sin(turn), (z * Math.cos(turn) - x * Math.sin(turn)) * Math.sin(tilt) - y * Math.cos(tilt)];

const known = new Map();
function allRound(movement) {
  if (!known.has(movement)) {
    const { turn, tilt, box: [left, top, width, height], close } = movement.view;
    let all = everything(movement);
    // A close-up is cut off at the legs on purpose, so only what it shows has to stay in.
    if (close) all = all.filter((p) => seen(p, turn, tilt)[1] < top + height);
    const middle = [0, 1, 2].map((k) => all.reduce(([a, b], p) => [Math.min(a, p[k]), Math.max(b, p[k])], [Infinity, -Infinity])).map(([a, b]) => (a + b) / 2);
    let [side, up, down] = [0, 0, 0];
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * 2 * Math.PI, [x0, y0] = seen(middle, angle, tilt);
      for (const p of all) {
        const [x, y] = seen(p, angle, tilt);
        side = Math.max(side, Math.abs(x - x0)); up = Math.max(up, y0 - y); down = Math.max(down, y - y0);
      }
    }
    const [x, y] = seen(middle, turn, tilt), grow = Math.max(1, 2 * (side + MARGIN) / width, (up + down + (close ? 1 : 2) * MARGIN) / height);
    const high = height * grow;
    known.set(movement, {
      middle,
      start: [left - x, top - y, width, height],
      round: [-width * grow / 2, close ? down - high : (down - up - high) / 2, width * grow, high],
    });
  }
  return known.get(movement);
}

// The same movement, seen after turning him by "spin" radians from its best view.
export function turned(movement, spin) {
  const away = Math.abs(Math.atan2(Math.sin(spin), Math.cos(spin))); // A full turn is back at the start
  if (!away) return movement;
  const { middle, start, round } = allRound(movement), { view } = movement, turn = view.turn + spin;
  const k = Math.min(1, away / SETTLED), part = k * k * (3 - 2 * k), [x, y] = seen(middle, turn, view.tilt);
  const box = start.map((v, i) => v + (round[i] - v) * part);
  return { ...movement, view: { ...view, turn, box: [box[0] + x, box[1] + y, box[2], box[3]] } };
}
