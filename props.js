// The floor, benches, stands, barbells and dumbbells, as triangles: [point, outward direction for the outline, colour].
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// A box from its middle, three directions and three half sizes. The top is lighter than the sides.
function block(out, middle, ways, half, top, side) {
  const corner = (s) => ways.reduce((p, w, i) => add(p, w, s[i] * half[i]), middle), away = (s) => unit(ways.reduce((p, w, i) => add(p, w, s[i]), [0, 0, 0]));
  for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3], tint = rgb(axis === 1 && sign > 0 ? top : side);
    const four = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const s = [0, 0, 0]; s[axis] = sign; s[u] = a * sign; s[v] = b; return [...corner(s), ...away(s), ...tint]; });
    for (const i of [0, 1, 2, 0, 2, 3]) out.push(...four[i]);
  }
}
// A round bar along "axis"
function bar(out, middle, axis, from, to, r, side, face, dot) {
  const across = unit(cross(Math.abs(axis[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], axis)), up = cross(axis, across), N = 28;
  const way = (i) => { const a = (i / N) * 2 * Math.PI; return across.map((v, k) => v * Math.cos(a) + up[k] * Math.sin(a)); };
  const spot = (i, along, radius, sign, tint) => [...add(add(middle, axis, along), way(i), radius), ...unit(add(way(i), axis, sign * 0.6)), ...rgb(tint)];
  for (let i = 0; i < N; i++) {
    out.push(...spot(i, from, r, -1, side), ...spot(i + 1, from, r, -1, side), ...spot(i + 1, to, r, 1, side), ...spot(i, from, r, -1, side), ...spot(i + 1, to, r, 1, side), ...spot(i, to, r, 1, side));
    for (const [end, sign] of [[from, -1], [to, 1]]) for (const [size, tint, lift] of [[r, face, 0], ...(dot ? [[r * 0.3, dot, 0.05]] : [])]) {
      const [a, b] = sign > 0 ? [i, i + 1] : [i + 1, i];
      out.push(...add(add(middle, axis, end + sign * lift), [0, 0, 0]), ...axis.map((v) => v * sign), ...rgb(tint), ...spot(a, end + sign * lift, size, sign, tint), ...spot(b, end + sign * lift, size, sign, tint));
    }
  }
}

// Benches. Boards are placed along the back: "u" runs from the hips towards the feet and "v" up out of the bench.
const HALF = 14, SEAT = 45, STEEL = 3;
function bench(out, { angle = 0, pad = [-97, 8], standing, beside, under: lying, rest, across, prone, step }, { hips, hold }, C) {
  if (step) block(out, [(step[0] + step[1]) / 2, step[2] / 2, 0], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [(step[1] - step[0]) / 2, step[2] / 2, 36], C.pad, C.padSide);
  if (standing && !beside && !lying && !rest && !across && !prone) return;
  const c = Math.cos(angle), s = Math.sin(angle), spot = (u, v) => [hips[0] + u * c + v * s, hips[1] - u * s + v * c];
  // A board between two points of its top edge, seen from the side
  const board = (a, b, thick, half, top, side) => {
    const way = unit([b[0] - a[0], b[1] - a[1], 0]), up = [-way[1], way[0], 0], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    block(out, [(a[0] + b[0]) / 2 - up[0] * thick / 2, (a[1] + b[1]) / 2 - up[1] * thick / 2, 0], [way, up, [0, 0, 1]], [long / 2, thick / 2, half], top, side);
  };
  const foot = (x) => board([x - 3, 4], [x + 3, 4], 4, 20, C.steel, C.padSide), post = (x, high) => block(out, [x, (4 + high) / 2, 0], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [STEEL, (high - 4) / 2, STEEL], C.steel, C.padSide);
  const BACK = 8.6, under = (u) => spot(u, -BACK - 7), pads = (from, to) => board(spot(from, -BACK), spot(to, -BACK), 7, HALF, C.pad, C.padSide);
  if (rest) {
    // A preacher bench: a small seat, and a sloping pad for the upper arm on a post between his knees
    const { at, half, slope, wide } = rest, way = [Math.cos(slope), -Math.sin(slope)], end = (k) => [at[0] + way[0] * k, at[1] + way[1] * k], stem = [at[0] - way[1] * -7, at[1] - 7];
    foot(-6); foot(stem[0]); board([-6, 7], [stem[0], 7], 5, 3, C.steel, C.padSide); post(-6, SEAT - 7); post(stem[0], stem[1]);
    board([-19, SEAT], [10, SEAT], 7, HALF, C.pad, C.padSide); board(end(-half), end(half), 7, wide, C.pad, C.padSide);
  } else if (across) {
    // A flat bench that stands crosswise: "across" is where its middle is, and how high
    const [x, high] = across, ways = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (const z of [-26, 26]) { block(out, [x, 2, z], ways, [18, 2, 3], C.steel, C.padSide); block(out, [x, (high - 3) / 2, z], ways, [STEEL, (high - 11) / 2, STEEL], C.steel, C.padSide); }
    block(out, [x, high - 3.5, 0], ways, [HALF, 3.5, 44], C.pad, C.padSide);
  } else if (prone) {
    // A high flat bench to lie on face down: "prone" is where the pad starts and ends, how high it is, and where the front post stands, clear of the bar
    const [from, to, high, front] = prone, rear = from + 16;
    for (const x of [rear, front]) { foot(x); post(x, high - 7); }
    board([rear, 7], [front, 7], 5, 3, C.steel, C.padSide); board([from, high], [to, high], 7, HALF, C.pad, C.padSide);
  } else if (beside) {
    // A flat bench along his left side, for one knee and one hand: "beside" is where it starts and ends
    const [from, to, z] = beside, start = out.length;
    for (const x of [from + 18, to - 18]) { foot(x); post(x, SEAT - 7); }
    board([from, SEAT], [to, SEAT], 7, HALF, C.pad, C.padSide);
    for (let i = start; i < out.length; i += 9) out[i + 2] += z;
  } else if (lying) {
    // A raised bench under his front: "lying" is its lower and upper end, and how high it slopes
    const { from, to, slope } = lying, a = [from[0], from[1]], b = [from[0] + to * Math.cos(slope), from[1] + to * Math.sin(slope)], at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const [low, high] = [at(0.12), at(0.72)], end = high[0] + 16;
    foot(low[0]); foot(end); board([low[0], 7], [end, 7], 5, 3, C.steel, C.padSide); post(low[0], low[1] - 8); board([end - 3, 6], [high[0], high[1] - 8], 5, 3, C.steel, C.padSide);
    board(a, b, 7, HALF, C.pad, C.padSide);
  } else if (!angle) {
    for (const x of [-68, -6]) { foot(x); post(x, SEAT - 7); }
    pads(...pad);
  } else if (angle > 0) {
    // Raised back rest with a flat seat
    const steep = angle > 1, top = under(steep ? -34 : -52), end = steep ? -46 : -64;
    foot(end); foot(16); board([end, 7], [16, 7], 5, 3, C.steel, C.padSide); board([end + 5, 6], top, 5, 3, C.steel, C.padSide); post(12, SEAT - 7);
    pads(pad[0], -11); board([-5, SEAT], [26, SEAT], 7, HALF, C.pad, C.padSide);
  } else {
    // Head end down, with a padded bar over the shins
    const low = under(-66), high = under(28);
    for (const [x, y] of [low, high]) { foot(x); post(x, y + 1); }
    board([low[0], 7], [high[0], 7], 5, 3, C.steel, C.padSide); pads(...pad);
    const { knee, ankle } = hold, way = unit([ankle[0] - knee[0], ankle[1] - knee[1], 0]), at = [knee[0] + way[0] * 34 - way[1] * 9.6, knee[1] + way[1] * 34 + way[0] * 9.6, 0], root = spot(pad[1] - 3, -BACK - 4);
    board(root, [root[0] + 22, root[1] + 3], 4, 2.5, C.steel, C.padSide); board([root[0] + 20, root[1] + 3], at, 4, 2.5, C.steel, C.padSide);
    bar(out, at, [0, 0, 1], -25, 25, 4.6, C.pad, C.padSide);
  }
}

// The stands that hold a barbell: a post on each side with a hook in front. "at" is where the bar lies in the hooks (forward and up), and
// "joined" ties the posts together near the floor, for a bench press. Without it they are two loose squat stands.
const STAND = 50;
function stands(out, { at: [x, high], joined }, C) {
  const ways = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], box = (middle, half, top = C.steel, side = C.padSide) => block(out, middle, ways, half, top, side), back = x - BAR.shaft - STEEL - 0.4;
  for (const z of [-STAND, STAND]) {
    box([back, (high + 12) / 2, z], [STEEL, (high + 4) / 2, STEEL]); box([back, 2, z], [24, 2, STEEL]);
    box([x + 0.6, high - BAR.shaft - 1.5, z], [4.6, 1.5, 2.2]); box([x + 3.8, high + 0.6, z], [1.4, 3.4, 2.2]);
  }
  if (joined) box([back, 6.5, 0], [2.5, 2.5, STAND - STEEL]);
}
// A full-size barbell, 220 cm long, in centimetres from its middle. "plate" is the radius of the plates: 22.5 for the big ones that lift
// the bar off the floor to the right height, and smaller ones where they would only hide him.
export const BAR = { shaft: 1.5, inner: 65.5, end: 110, sleeve: 2.5, thick: 5 };
function barbell(out, { middle, axis, plate = 16, pad }, C) {
  bar(out, middle, axis, -BAR.inner, BAR.inner, BAR.shaft, C.grip, C.grip);
  if (pad) bar(out, middle, axis, -pad, pad, 4, C.pad, C.padSide); // A thick foam pad round the middle, where the bar lies on his hips or thighs
  for (const s of [-1, 1]) {
    const part = (from, to, r, side, face, dot) => bar(out, middle, axis, Math.min(s * from, s * to), Math.max(s * from, s * to), r, side, face, dot), on = BAR.inner + 2;
    part(BAR.inner, on, 3.8, C.steel, C.grip); part(on, on + BAR.thick, plate, C.plateSide, C.plate, C.plateSide); part(on + BAR.thick, on + BAR.thick + 3, 4, C.steel, C.steel); part(on + BAR.thick + 3, BAR.end, BAR.sleeve, C.grip, C.grip);
  }
}

export function props(movement, body, C) {
  const out = [], [back, front] = movement.floor || [-108, 84], floor = rgb(C.floor);
  for (const [x, z] of [[back, -50], [back, 50], [front, 50], [back, -50], [front, 50], [front, -50]]) out.push(x, -0.3, z, 0, 1, 0, ...floor);
  const flat = 6;
  bench(out, movement, body, C);
  if (movement.stands) stands(out, movement.stands, C);
  if (body.barbell) barbell(out, body.barbell, C);
  for (const { middle, axis } of body.dumbbells) {
    bar(out, middle, axis, -7, 7, 1.6, C.grip, C.grip);
    bar(out, middle, axis, -14, -7, 7.8, C.plateSide, C.plate, C.plateSide);
    bar(out, middle, axis, 7, 14, 7.8, C.plateSide, C.plate, C.plateSide);
  }
  return { data: new Float32Array(out), count: out.length / 9, flat };
}
