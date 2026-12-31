// The floor, benches, stands, barbells and dumbbells, as triangles: [point, outward direction for the outline, colour].
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// A box from its middle, three directions and three half sizes. The top is lighter than the sides.
function block(out, middle, ways, half, top, side) {
  out.solids?.push({ middle, ways, half });
  const corner = (s) => ways.reduce((p, w, i) => add(p, w, s[i] * half[i]), middle), away = (s) => unit(ways.reduce((p, w, i) => add(p, w, s[i]), [0, 0, 0]));
  for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3], tint = rgb(axis === 1 && sign > 0 ? top : side);
    const four = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const s = [0, 0, 0]; s[axis] = sign; s[u] = a * sign; s[v] = b; return [...corner(s), ...away(s), ...tint]; });
    for (const i of [0, 1, 2, 0, 2, 3]) out.push(...four[i]);
  }
}
// A round bar along "axis"
function bar(out, middle, axis, from, to, r, side, face, dot) {
  out.solids?.push({ middle, axis, from, to, r });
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
// For a pad that slopes by "angle". The slope counts for more than it is, as even a low one hides him from its far side.
const leaning = (angle) => [Math.sin(angle), 0.35 * Math.cos(angle), 0];
// A seat without a back rest hides little, so it fades later, from "0.6" on: only close to straight behind him, never where the exercise starts
const STOOL = [1, 0, 0, 0.6, 0.85];
function bench(out, { angle = 0, pad = [-97, 8], standing, beside, under: lying, rest, across, prone, step }, { hips, hold }, C) {
  if (step) block(out, [(step[0] + step[1]) / 2, step[2] / 2, 0], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [(step[1] - step[0]) / 2, step[2] / 2, 36], C.pad, C.padSide);
  if (standing && !beside && !lying && !rest && !across && !prone) return;
  // Which way he is from the bench: up from a flat one he lies on, forward from a seat or a back rest, and to his right from one beside him
  out.facing = rest ? [-0.8, 0.65, 0, 0.35, 0.55] : lying ? leaning(-lying.slope) : beside && beside[2] ? [0, 0.4, 1] : beside ? STOOL : across ? leaning(1) : leaning(prone ? 0 : angle);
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
function barbell(out, held, C) {
  const { middle, axis, plate = 16, pad } = held;
  if (held.ez) return ezBar(out, held, C);
  bar(out, middle, axis, -BAR.inner, BAR.inner, BAR.shaft, C.grip, C.grip);
  if (pad) bar(out, middle, axis, -pad, pad, 4, C.pad, C.padSide); // A thick foam pad round the middle, where the bar lies on his hips or thighs
  for (const s of [-1, 1]) {
    const part = (from, to, r, side, face, dot) => bar(out, middle, axis, Math.min(s * from, s * to), Math.max(s * from, s * to), r, side, face, dot), on = BAR.inner + 2;
    part(BAR.inner, on, 3.8, C.steel, C.grip); part(on, on + BAR.thick, plate, C.plateSide, C.plate, C.plateSide); part(on + BAR.thick, on + BAR.thick + 3, 4, C.steel, C.steel); part(on + BAR.thick + 3, BAR.end, BAR.sleeve, C.grip, C.grip);
  }
}
// An EZ bar, 120 cm long. Its zigzag lies flat between the palms: each hand is halfway along a slope whose outer end is nearer to the palm.
// zigzag() gives its corners: how far from the middle, and how far towards the palms.
export const ezHeld = ({ middle, axis }, ez) => { const out = Math.sign(middle[2] * axis[2]); return { ez, wide: Math.abs(middle[2]), palm: unit([axis[0] * out, axis[1] * out, 0]) }; };
export const zigzag = (wide, ez) => { const rise = 7 * Math.tan((ez * Math.PI) / 180); return [[0, rise * 0.4], [4, rise * 0.4], [wide - 7, -rise], [wide + 7, rise], [wide + 13, 0], [44, 0]]; };
function ezBar(out, { middle, axis, palm, wide, ez, plate }, C) {
  const shape = zigzag(wide, ez); if (!plate) shape[5] = [wide + 17, 0]; // The short one that hangs on a cable has no plates
  for (const s of [-1, 1]) {
    const spots = shape.map(([z, up]) => add(add(middle, axis, s * z), palm, up));
    for (let i = 1; i < spots.length; i++) { const line = add(spots[i], spots[i - 1], -1), long = Math.hypot(...line); bar(out, spots[i - 1], unit(line), -0.4, long + 0.4, 1.4, C.grip, C.grip); }
    if (!plate) continue;
    const part = (from, to, r, side, face, dot) => bar(out, middle, axis, Math.min(s * from, s * to), Math.max(s * from, s * to), r, side, face, dot);
    part(42, 44, 3.8, C.steel, C.grip); part(44, 48, plate, C.plateSide, C.plate, C.plateSide); part(48, 51, 4, C.steel, C.steel); part(51, 60, 2.5, C.grip, C.grip);
  }
}

// Machines, built from the same few parts. Every kind below draws one machine: "at" (on the movement) gives where its moving part is.
// "rest" holds the seat and the pads he leans on, with rest.face(angle) for how far they lean back (below 0 for a pad in front of him, nothing for a seat alone). They turn see-through when seen from behind.
// "tower" holds what stands in front of him or behind him and could hide him: figure3d.js makes that part see-through when it is on the viewer's side.
const UPRIGHT = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function parts(out, C) {
  const deep = (p) => [p[0], p[1], p[2] || 0];
  const box = (middle, half, top = C.steel, side = C.padSide) => block(out, deep(middle), UPRIGHT, half, top, side);
  // A straight piece between two spots, "thick" from edge to edge as seen from the side, and "half" its half width. Spots are on its top edge if "under" is 1
  const beam = (a, b, thick = 5, half = 3, top = C.steel, side = C.padSide, under = 0) => {
    const [from, to] = [deep(a), deep(b)], line = add(to, from, -1), way = unit(line), across = unit(cross(way, Math.abs(way[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1])), up = across.map((v) => -v);
    const lift = up[1] < 0 ? across : up, out3 = cross(way, lift);
    block(out, add(from.map((v, i) => (v + to[i]) / 2), lift, -under * thick / 2), [way, lift, out3], [Math.hypot(...line) / 2, thick / 2, half], top, side);
  };
  const pad = (a, b, half = HALF, thick = 7) => beam(a, b, thick, half, C.pad, C.padSide, 1);
  const post = (x, high, z = 0, low = 4) => box([x, (low + high) / 2, z], [STEEL, (high - low) / 2, STEEL]);
  const foot = (x, half = 24) => box([x, 2, 0], [3, 2, half]);
  const roller = (at, half, r = 4.8, z = 0) => bar(out, [at[0], at[1], z], [0, 0, 1], -half, half, r, C.pad, C.padSide);
  const wheel = (at, r = 6, z = 0) => bar(out, [at[0], at[1], z], [0, 0, 1], -1.6, 1.6, r, C.steel, C.steel, C.grip);
  const rod = (a, b, r = 1.4) => { const from = deep(a), line = add(deep(b), from, -1); bar(out, from, unit(line), 0, Math.hypot(...line), r, C.grip, C.grip); };
  const cable = (a, b) => rod(a, b, 0.55);
  // The weights: a pile of plates between two posts. The upper "picked" ones hang on the cable and go up by "lift"; the rest stay down.
  // Between two reps the weights don't touch down: he already holds them a little up at the start
  const stack = ({ x, high, lift: pulled, plates = 11, picked = 5 }) => {
    const lift = pulled + 3.5;
    const LOW = 12, EACH = 4.2, rest = plates - picked, top = LOW + plates * EACH + lift;
    foot(x, 26); for (const z of [-21, 21]) box([x, (high + 4) / 2, z], [2.5, (high - 4) / 2, 2.5]);
    box([x, high, 0], [3, 2.5, 23.5]); box([x, 8, 0], [5, 2, 18.5]);
    for (const z of [-11, 11]) rod([x, 10, z], [x, high - 2, z], 0.9);
    for (let i = 0; i < plates; i++) box([x, LOW + (i + 0.5) * EACH + (i < rest ? 0 : lift), 0], [5.5, EACH / 2 - 0.35, 15], C.plate, C.plateSide);
    cable([x, top, 0], [x, high - 2, 0]);
  };
  return { box, beam, pad, post, foot, roller, wheel, rod, cable, stack };
}
// The cable of a machine whose arm turns: it winds onto a round plate beside the pivot (CAM is its radius), goes straight down to a wheel near the floor, along
// the floor to the stack at "x", up beside it and over two wheels to the weights, which rise by what is wound up. "side" is the edge the cable leaves from: 1 is forward.
const CAM = 12, LANE = -32, LOWER = 11, SMALL = 5;
function camCable({ base, tower }, { pivot, x, high, side, angle }) {
  base.wheel(pivot, CAM, LANE); floorCable({ base, tower }, { from: [pivot[0] + side * CAM, pivot[1]], x, high, lift: angle * CAM });
}
// The part from "from" (on the arm of the machine, or the edge of its round plate) down, along the floor and up to the weights. "down" is where it meets
// the wheel near the floor, if that isn't right under "from".
function floorCable({ base, tower }, { from, down = from[0], x, high, lift, lane = LANE, rail }) {
  const lowRun = LOWER - SMALL, way = Math.sign(x - from[0]), wheels = [down + way * SMALL, x - way * SMALL], top = high + 8, r = 4;
  base.cable([...from, lane], [down, LOWER, lane]); base.cable([wheels[0], lowRun, lane], [wheels[1], lowRun, lane]);
  for (const w of wheels) { base.wheel([w, LOWER], SMALL, lane); base.box([w, 7.5, lane + 3], [2, 5.5, 1.2]); if (!rail) base.box([w, 2, lane / 2], [2.5, 2, -lane / 2]); }
  tower.cable([x, LOWER, lane], [x, top, lane]); tower.cable([x, top + r, lane + r], [x, top + r, -r]); tower.cable([x, top, 0], [x, high, 0]);
  for (const z of [lane + r, -r]) { bar(tower.out, [x, top, z], [1, 0, 0], -1.6, 1.6, r, tower.C.steel, tower.C.steel, tower.C.grip); tower.box([x - 2.8, high + 5, z], [1, 5, 1.5]); }
  tower.box([x - 2.8, high + 1, (lane - 2) / 2], [1.5, 1.8, (2 - lane) / 2]);
  tower.stack({ x, high, lift });
}
// A lever on his left that turns level with a joint, for arms and trunk: its round plate and cable are outside it, and a post outside those carries it, on a
// beam along the floor, so that nothing crosses his feet. "end" is what it moves, a bar or a pad, and "turned" how far it has gone, in radians.
const LEVER = -37;
function sideLever({ base, tower }, { pivot, end, turned, side, x, high = 118, tie = -6 }) {
  const lane = LEVER - 5, out = LEVER - 11, [px, py] = pivot;
  base.beam([px, py, LEVER], [...end, LEVER], 5, 1.8); base.wheel(pivot, CAM, lane); base.rod([px, py, LEVER], [px, py, out], 2);
  const far = Math.max(px + 4, px + side * CAM + 2); base.beam([px, 4, out], [px, py + 3, out], 5, 2.5); base.box([(x + far) / 2, 2, out], [(far - x) / 2, 2, 2.5]);
  for (const at of [x, tie]) base.box([at, 2, out / 2 - 8], [3, 2, -out / 2 - 8]);
  floorCable({ base, tower }, { from: [px + side * CAM, py], x, high, lift: turned * CAM, lane, rail: true });
}
// A cable machine: the weights in a tower at "x", and an arm at the top that brings the cable to a wheel above the front, at "over".
// "end" is where the cable is fixed to the handle, and "start" where that is with the weights down. With "low" there is no arm: the cable
// leaves the tower through a wheel on its front, at that height. The tower may stand in front of him or behind him.
// It comes down the front of the tower to that wheel, goes round under it and leaves on his side.
const LOW_WHEEL = 5, cableFrom = ({ x, high, over, low }) => (low ? [x - 14 * Math.sign(x), low] : [over, high - 9]);
// Where the cable to "end" leaves that wheel
const leaving = (frame, end) => { const c = cableFrom(frame), d = [end[0] - c[0], end[1] - c[1]], l = Math.hypot(...d), s = Math.sign(frame.x); return [c[0] - s * d[1] / l * LOW_WHEEL, c[1] + s * d[0] / l * LOW_WHEEL]; };
// The front of a tower with a low wheel: its cable from the weights over two wheels at the top and down the front
function lowPulley(t, frame) {
  const { x, high, low } = frame, s = Math.sign(x), from = cableFrom(frame), r = 4.5;
  t.beam([x, low, -21], [x, low, 21], 5, 2.5); for (const z of [-3.6, 3.6]) t.beam([x, low, z], [...from, z], 4, 1); t.wheel(from, LOW_WHEEL);
  t.cable([x, high - 2, 0], [x, high + 7, 0]); t.wheel([x - s * r, high + 7], r); for (const z of [-3, 3]) t.beam([x, high + 1, z], [x - s * r, high + 7, z], 2.5, 0.8);
  t.cable([x - s * 9, high + 7, 0], [x - s * 9, low, 0]);
}
function cableTower(t, frame, end, start) {
  const { x, high, over, low } = frame, wheel = 6, from = cableFrom(frame), paid = (p) => Math.hypot(p[0] - from[0], p[1] - from[1]);
  t.stack({ x, high, lift: paid(end) - paid(start) });
  if (low) { lowPulley(t, frame); return; }
  t.beam([x + 3, high + 5], [over - 4, high + 5], 5, 3); t.beam([over, high + 3], from, 3, 1.2);
  t.wheel(from, wheel); t.cable([over + 2, high - 3.4], [x, high - 3.4]);
}
// A tower beside him: drawn as if it stood in front of him, and then turned to his right (side 1) or left (-1), level with "along"
function beside(out, C, side, along, draw) {
  const own = [], turned = ([x, y, z]) => [-side * z, y, side * x], spot = (v) => { const [x, y, z] = turned(v); return [x + along, y, z]; };
  if (out.solids) own.solids = [];
  draw({ ...parts(own, C), out: own, C });
  for (let i = 0; i < own.length; i += 9) out.push(...spot(own.slice(i, i + 3)), ...turned(own.slice(i + 3, i + 6)), own[i + 6], own[i + 7], own[i + 8]);
  for (const o of own.solids || []) out.solids.push({ ...o, middle: spot(o.middle), ...(o.ways ? { ways: o.ways.map(turned) } : { axis: turned(o.axis) }) });
}
const MACHINES = {
  // Lying back with the feet on a plate that slides up two rails, with round weights on both sides of it
  legPress({ base, tower, rest }, { at, hips, lean, slope }, body) {
    const [way, up] = [[Math.cos(slope), Math.sin(slope)], [-Math.sin(slope), Math.cos(slope)]], ankle = at(body.t), spot = (p, along, above) => [p[0] + way[0] * along + up[0] * above, p[1] + way[1] * along + up[1] * above];
    const back = (u, v) => [hips[0] + u * Math.cos(lean) + v * Math.sin(lean), hips[1] - u * Math.sin(lean) + v * Math.cos(lean)];
    const sole = spot(ankle, 7.9, 5), RAIL = -27, low = spot(hips, 6, RAIL), high = spot(hips, 128, RAIL);
    // The seat, on a frame that stands on the floor
    rest.face(lean); rest.pad(back(-88, -8.8), back(-6, -8.8)); rest.pad(back(-7, -10.5), back(15, -4));
    rest.beam([back(-60, -14)[0], 6], back(-60, -14), 5, 3); base.beam([back(-60, -14)[0], 6], [high[0], 6], 5, 3); base.beam([low[0] - 8, 6], back(4, -14), 5, 3); base.foot(back(-60, 0)[0]);
    for (const z of [-24, 24]) base.beam([body.hands[0].middle[0] - 6, 6, z], [body.hands[0].middle[0] + 2, body.hands[0].middle[1] - 3.6, z], 3, 1.5);
    for (const { middle: [x, y, z] } of body.hands) base.rod([x - 7, y, z], [x + 7, y, z], 1.5);
    // The rails, and the posts under their far end
    for (const z of [-27, 27]) { tower.beam([...low, z], [...high, z], 5, 2.5); tower.beam([high[0] - 5, 4, z], [high[0] - 5, high[1] - 7, z], 5, 2.5); }
    tower.box([high[0] - 5, 2, 0], [4, 2, 31]); tower.beam([high[0] - 5, high[1] - 30, -27], [high[0] - 5, high[1] - 30, 27], 4, 2);
    // What slides: the plate under his feet, its two legs on the rails, and the weights
    tower.beam(spot(sole, 2, -20), spot(sole, 2, 22), 4, 27, tower.C.steel, tower.C.steel);
    for (const z of [-27, 27]) { tower.beam([...spot(sole, 6, 8), z], [...spot(ankle, 34, RAIL + 5), z], 5, 2.5); tower.beam([...spot(ankle, 4, RAIL + 4), z], [...spot(ankle, 40, RAIL + 4), z], 5, 3.4); }
    const peg = spot(ankle, 31, -19), turn = [0, 0, 1], middle = [peg[0], peg[1], 0];
    bar(tower.out, middle, turn, -48, 48, 2.2, tower.C.grip, tower.C.grip);
    for (const s of [-1, 1]) bar(tower.out, middle, turn, Math.min(s * 32, s * 42), Math.max(s * 32, s * 42), 16, tower.C.plateSide, tower.C.plate, tower.C.plateSide);
  },
  // Sitting with a padded roller in front of the ankles, on an arm that turns level with the knees
  legExtension({ base, tower, rest }, { at, hips, lean, curl }, body) {
    const back = (u, v) => [hips[0] + u * Math.cos(lean) + v * Math.sin(lean), hips[1] - u * Math.sin(lean) + v * Math.cos(lean)], { knee } = body.hold, a = at(body.t), shin = [Math.sin(a), -Math.cos(a)], front = [Math.cos(a), Math.sin(a)];
    // For a leg curl the roller is behind the ankles instead, and a second one over the thighs holds them down
    const pad = [0, 1].map((k) => knee[k] + shin[k] * 38 + front[k] * (curl ? -9.8 : 7.9)), LEG = curl ? 36 : 21, SIDE = -28, side = curl ? -1 : 1, seat = hips[1] - 8.8;
    rest.face(lean); rest.pad(back(-62, -9), back(-7, -9)); rest.pad([-17, seat], [knee[0] - 13, seat]);
    base.beam([-52, 6], [Math.max(knee[0] - 6, knee[0] + side * CAM - 2), 6], 5, 3); base.post(knee[0] - LEG, seat - 7); base.foot(knee[0] - 10, 30); rest.beam(back(-40, -17), [-26, 6], 5, 3); base.beam([-24, seat - 9], [knee[0] - 19, seat - 9], 4, 3);
    base.box([knee[0] - LEG, seat - 9, SIDE / 2], [3, 2, -SIDE / 2]); base.beam([knee[0] - LEG, seat - 9, SIDE], [knee[0], knee[1], SIDE], 5, 2);
    base.wheel(knee, 8, SIDE - 1); base.beam([knee[0], knee[1], SIDE], [...pad, SIDE], 4.5, 1.8); base.rod([...pad, SIDE], [...pad, 24], 1.4); base.roller(pad, 11, 4.8, 12.6); base.roller(pad, 11, 4.8, -12.6);
    for (const z of [-24, 24]) { const [hx, hy] = body.hands[0].middle; base.rod([hx - 7, hy, z], [hx + 7, hy, z], 1.5); base.beam([hx, hy - 3.6, z], [hx, seat - 9, z], 2.5, 1.2); base.beam([hx, seat - 9, 0], [hx, seat - 9, z], 3, 1.5); }
    camCable({ base, tower }, { pivot: knee, x: -52, high: 118, side, angle: Math.abs(a - at(0)) });
    if (curl) { const over = [knee[0] - 11, knee[1] + 13]; base.beam([knee[0], knee[1], SIDE], [...over, SIDE], 4, 1.8); base.rod([...over, SIDE], [...over, 22], 1.4); base.roller(over, 21); }
  },
  // A seat under the cable, with a roller over the thighs that keeps him down
  pulldown({ base, tower, rest }, { roller, close, ...frame }, body) {
    const bar = (b) => [b[0], b[1] + (close ? 12 : 5)], [end, start] = [bar(body.barAt), bar(body.barStart)];
    rest.face(); rest.pad([-17, SEAT], [15, SEAT]); rest.post(0, SEAT - 7); rest.foot(0); base.beam([0, 6.5], [frame.x, 6.5], 5, 3);
    base.post(roller[0], roller[1]); base.roller(roller, 24, 5);
    cableTower(tower, frame, end, start); base.cable([frame.over, frame.high - 14], end);
    if (close) grips(base, body, end); else pulled(base, body.barAt, 48, 11);
  },
  // Standing in front of the cable
  pushdown({ base, tower }, frame, body) {
    const from = cableFrom(frame), hook = (b) => { const long = frame.rope === true ? 27 : frame.rope, far = frame.rope ? Math.sqrt(long * long - b[2] * b[2]) : 5, line = [from[0] - b[0], from[1] - b[1]], l = Math.hypot(...line); return [b[0] + line[0] / l * far, b[1] + line[1] / l * far]; }, [end, start] = [hook(body.barAt), hook(body.barStart)];
    cableTower(tower, frame, end, start); base.cable(frame.low ? leaving(frame, end) : [frame.over, frame.high - 14], end);
    if (frame.rope) rope(base, body, end, start); else if (frame.ez) { ezBar(base.out, { ...ezHeld(body.hands[0], frame.ez), middle: [...body.barAt, 0], axis: [0, 0, 1] }, base.C); base.rod([...body.barAt, 0], end, 1); } else pulled(base, body.barAt, 24, 0, end);
  },
  // One tower on each side of him, or only one of them ("sides"), with a stirrup in each working hand. "along" is how far in front of him they stand, "x" how far
  // out and "low" how high their wheels are. Each wheel hangs on its cable's way down and swings round towards the hand. "crossed": each hand holds the far cable; "both": two hands on one handle.
  sideCables({ base, tower }, { along, x, high, low, crossed, both, still, sides = [1, -1] }, body) {
    const down = x - 14; tower.starts = [];
    for (const s of sides) {
      const hand = (hands) => (both ? { middle: hands[0].middle.map((v, i) => (v + hands[1].middle[i]) / 2), axis: hands[0].axis } : hands[(crossed ? -s : s) > 0 ? 0 : 1]), grip = both ? 10.5 : 6.5, top = [along, low, s * down], now = hand(body.hands), from = hand(body.handsStart);
      const flat = unit([now.middle[0] - top[0], 0, now.middle[2] - top[2]]), wheel = add(top, flat, LOW_WHEEL), line = add(now.middle, wheel, -1), far = Math.hypot(...line), level = line[0] * flat[0] + line[2] * flat[2];
      // "still": he stepped away with the weights up before the first rep, and they stay at that height
      const lift = still ?? Math.max(0, far - Math.hypot(...add(from.middle, wheel, -1))), leaves = add(add(wheel, flat, line[1] / far * LOW_WHEEL), [0, 1, 0], -level / far * LOW_WHEEL), hook = add(now.middle, unit(line), -11);
      tower.starts.push({ from: tower.out.length / 9, way: unit([along, 0, s * x]) });
      beside(tower.out, tower.C, s, along, (t) => {
        const r = 4.5; t.stack({ x, high, lift }); t.beam([x, low, -21], [x, low, 21], 5, 2.5); t.beam([x, low + 7, 0], [down, low + 7, 0], 4, 2);
        t.cable([x, high - 2, 0], [x, high + 7, 0]); t.wheel([x - r, high + 7], r); for (const z of [-3, 3]) t.beam([x, high + 1, z], [x - r, high + 7, z], 2.5, 0.8);
        t.wheel([down + r, high + 7], r); t.beam([x, high + 1, 0], [down + r, high + 1, 0], 3, 3.8); t.cable([x - r, high + 11.5, 0], [down + r, high + 11.5, 0]); t.cable([down, high + 7, 0], [down, low, 0]);
      });
      const axle = [-flat[2], 0, flat[0]]; bar(base.out, wheel, axle, -1.6, 1.6, LOW_WHEEL, base.C.steel, base.C.steel, base.C.grip);
      for (const k of [-2.6, 2.6]) base.beam(add(add(top, [0, 1, 0], 7), axle, k), add(wheel, axle, k), 2.5, 0.7);
      base.cable(leaves, hook); for (const k of [0.5 - grip, grip - 0.5]) base.rod(add(now.middle, now.axis, k), hook, 0.8); base.rod(add(now.middle, now.axis, -grip), add(now.middle, now.axis, grip), 1.6);
    }
    // With one tower, his other hand holds a rail on its nearest post
    if (sides.length === 1 && !both) {
      const [s] = sides, { middle: [hx, hy, hz], axis } = body.hands[(crossed ? s : -s) > 0 ? 0 : 1], post = [along + 21 * Math.sign(hx - along), hy, s * (x - 2)], at = (k) => [hx + axis[0] * k, hy + axis[1] * k, hz + axis[2] * k];
      base.rod(at(-10), at(10), 1.5); for (const k of [-9, 9]) base.rod(at(k), [post[0], hy + k, post[2]], 1.2);
    }
  },
  // Leaning back on a pad that slides up and down two rails with his shoulders under it, feet on a fixed sloping plate
  hackSquat({ base, tower, rest }, { at, lean, ankle, slope }, body) {
    const place = ([x, y]) => (u, v, z = 0) => [x + u * Math.cos(lean) + v * Math.sin(lean), y - u * Math.sin(lean) + v * Math.cos(lean), z], here = place(at(body.t)), fixed = place(at(0)), RAIL = -25;
    // The plate under his feet, and the frame on the floor
    const way = [Math.cos(slope), Math.sin(slope)], sole = [ankle[0] + way[1] * 7.7, ankle[1] - way[0] * 7.7], spot = (along) => [sole[0] + way[0] * along, sole[1] + way[1] * along], low = fixed(36, RAIL), high = fixed(-132, RAIL);
    base.beam(spot(-12), spot(26), 4, 27, base.C.steel, base.C.steel, 1); base.beam([spot(20)[0], 6], [spot(20)[0], spot(20)[1] - 4], 5, 3); base.beam([high[0], 6], [spot(22)[0], 6], 5, 3); base.foot(spot(20)[0], 30);
    for (const z of [-27, 27]) { tower.beam([low[0], low[1], z], [high[0], high[1], z], 5, 2.5); tower.beam([high[0] + 2, 4, z], [high[0] + 2, high[1] - 2, z], 5, 2.5); tower.beam([low[0], 4, z], [low[0], low[1], z], 5, 2.5); }
    tower.beam([low[0], 6, -27], [low[0], 6, 27], 5, 2.5); tower.beam([high[0] + 2, 6, -30], [high[0] + 2, 6, 30], 5, 3); tower.beam([high[0] + 2, high[1] - 6, -27], [high[0] + 2, high[1] - 6, 27], 4, 2);
    // What slides: the pad behind him, the pads over his shoulders with their handles, and the weights
    rest.face(lean); rest.pad(here(-88, -8.8), here(12, -8.8));
    for (const z of [-27, 27]) tower.beam(here(-56, RAIL + 4, z), here(6, RAIL + 4, z), 5, 3.4);
    for (const u of [-48, -2]) { tower.beam(here(u, RAIL + 4, -27), here(u, RAIL + 4, 27), 4, 2); tower.beam(here(u, RAIL + 4), here(u, -15), 4, 3); }
    for (const [i, s] of [1, -1].entries()) {
      rest.pad(here(-64, -9, s * 16.5), here(-64, 11, s * 16.5), 6.5); const { middle, axis } = body.hands[i], end = (k) => middle.map((v, j) => v + axis[j] * k * 7);
      const [a, b] = [end(1), end(-1)], back = a[0] < b[0] ? a : b; base.rod(a, b, 1.5); base.rod(back, here(-61, 6, s * 21), 1.5);
    }
    const [px, py] = here(-24, RAIL - 6), turn = [0, 0, 1];
    bar(tower.out, [px, py, 0], turn, -46, 46, 2.2, tower.C.grip, tower.C.grip); tower.beam(here(-24, RAIL + 4, -27), [px, py, -27], 4, 2); tower.beam(here(-24, RAIL + 4, 27), [px, py, 27], 4, 2);
    for (const s of [-1, 1]) bar(tower.out, [px, py, 0], turn, Math.min(s * 32, s * 42), Math.max(s * 32, s * 42), 16, tower.C.plateSide, tower.C.plate, tower.C.plateSide);
  },
  // Lying face down on a bench, the knees just past its end, with a roller above the heels on an arm that turns level with the knees
  lyingLegCurl({ base, tower }, { at, high, x }, body) {
    const { knee } = body.hold, a = at(body.t), shin = [-Math.cos(a), Math.sin(a)], behind = [Math.sin(a), Math.cos(a)], pad = [0, 1].map((k) => knee[k] + shin[k] * 38 + behind[k] * 9.8), SIDE = -28, start = knee[0] + 7;
    base.pad([start, high - 0.5], [8, high - 0.5]); base.pad([8, high - 1], [57, high - 11.5]); base.beam([start + 3, high - 9], [9, high - 9], 4, 3); base.beam([8, high - 10], [54, high - 20], 4, 3); base.beam([knee[0] - CAM + 2, 6], [x, 6], 5, 3);
    for (const [at, top] of [[start + 16, high - 9], [40, high - 18]]) { base.post(at, top); base.foot(at, 26); }
    base.beam([start + 16, high - 11, 0], [start + 16, high - 11, SIDE], 4, 2.5); base.beam([start + 16, high - 11, SIDE], [knee[0], knee[1], SIDE], 5, 2); base.wheel(knee, 8, SIDE - 1);
    base.beam([knee[0], knee[1], SIDE], [...pad, SIDE], 4.5, 1.8); base.rod([...pad, SIDE], [...pad, 24], 1.4); base.roller(pad, 11, 4.8, 12.6); base.roller(pad, 11, 4.8, -12.6);
    const [hx, hy] = body.hands[0].middle; base.beam([50, high - 19, -20], [50, high - 19, 20], 3, 1.5);
    for (const s of [-1, 1]) { const z = body.hands[0].middle[2] * s; base.rod([hx - 7, hy, z], [hx + 7, hy, z], 1.5); base.beam([hx - 6, hy, z], [50, high - 19, s * 19], 2.5, 1.2); }
    camCable({ base, tower }, { pivot: knee, x, high: 118, side: -1, angle: a - at(0) });
  },
  // Sitting on a low bench, feet on two sloping plates, pulling a cable that runs level
  cableRow({ base, tower, rest }, { seat, sole, slope, ...frame }, body) {
    const hook = (b) => [b[0] + 13, b[1]], [end, start] = [hook(body.barAt), hook(body.barStart)], way = [Math.cos(slope), Math.sin(slope)], spot = (k) => [sole[0] + way[0] * k, sole[1] + way[1] * k];
    rest.face(); rest.pad([-17, seat], [20, seat]); rest.post(-6, seat - 7); rest.foot(-6); base.beam([-6, 6.5], [frame.x, 6.5], 5, 3); rest.post(16, seat - 7);
    for (const z of [-15, 15]) { base.beam([...spot(-12), z], [...spot(15), z], 3, 7, base.C.steel, base.C.steel, 1); base.beam([spot(4)[0] + 2, spot(4)[1] - 4, z], [frame.x - 26, 8, z], 4, 1.8); }
    base.beam([frame.x - 26, 6.5, -17], [frame.x - 26, 6.5, 17], 4, 2);
    cableTower(tower, frame, end, start); base.cable(leaving(frame, end), end);
    for (const { middle, axis } of body.hands) { const at = (k) => middle.map((v, i) => v + axis[i] * k); base.rod(at(-6), at(6), 1.5); for (const k of [-6, 6]) base.rod(at(k), [...end, 0], 1); }
  },
  // Standing on one leg on a low platform, the other thigh against a pad, with a roller behind that ankle on an arm that turns level with the knee.
  // The round plate at the pivot sits between his knees, and the cable runs from under it straight to the weights in front.
  standingLegCurl({ base, tower, rest }, { at, platform, thighs, ...frame }, body) {
    const { knee } = body.hold, a = at(body.t), shin = [-Math.sin(a), -Math.cos(a)], behind = [-Math.cos(a), Math.sin(a)], pad = [0, 1].map((k) => knee[k] + shin[k] * 38 + behind[k] * 9.8), pivot = [knee[0], knee[1]], z = knee[2];
    base.box([(platform[0] + platform[1]) / 2, platform[2] / 2, -15], [(platform[1] - platform[0]) / 2, platform[2] / 2, 9]);
    base.wheel(pivot, CAM, -2); base.beam([...pivot, 1.6], [...pad, 1.6], 4.5, 1.2); base.rod([...pad, 1.6], [...pad, z + 9], 1.4); base.roller(pad, 7.5, 4.8, z + 0.5);
    base.beam([...pivot, -4.6], [frame.x - 28, 30, -4.6], 4, 0.9); base.beam([frame.x - 28, 31, -4.6], [frame.x, 31, 0], 5, 2.5); base.post(frame.x - 28, 30); base.beam([frame.x - 28, 6.5], [frame.x, 6.5], 5, 3); base.foot(frame.x - 28, 20);
    rest.face(-1.57); rest.beam(thighs[0], thighs[1], 7, 21, base.C.pad, base.C.padSide, -1); const back = [(thighs[0][0] + thighs[1][0]) / 2 + 8, (thighs[0][1] + thighs[1][1]) / 2]; base.beam(back, [frame.x, back[1]], 4, 2.5);
    const [hx, hy] = body.hands[0].middle; base.beam([hx + 8, hy, -24], [hx + 8, hy, 24], 3, 1.5); base.beam([hx + 8, hy], [frame.x, hy], 4, 2.5); for (const { middle: [x, y, s] } of body.hands) base.rod([x - 7, y, s], [x + 8, y, s], 1.5);
    lowPulley(tower, frame); tower.stack({ x: frame.x, high: frame.high, lift: (a - at(0)) * CAM }); base.cable([pivot[0], pivot[1] - CAM, -2], [cableFrom(frame)[0], frame.low - LOW_WHEEL, 0]);
  },
  // Standing with pads on the shoulders, on two arms that turn on posts in front. A cable from one arm goes down and along the floor to the weights.
  standingCalf({ base, tower }, { pivot, lean, step, x }, body) {
    const here = (u, v, z = 0, h = body.hips) => [h[0] + u * Math.cos(lean) + v * Math.sin(lean), h[1] - u * Math.sin(lean) + v * Math.cos(lean), z], SIDE = 25, PULL = 0.5, tied = (h) => { const e = here(-66, 14, 0, h); return [0, 1].map((k) => e[k] + (pivot[k] - e[k]) * PULL); };
    base.box([(step[0] + step[1]) / 2, step[2] / 2, 0], [(step[1] - step[0]) / 2, step[2] / 2, 25], base.C.pad, base.C.padSide);
    for (const s of [-1, 1]) {
      base.pad(here(-64, -9, s * 16.5), here(-64, 11, s * 16.5), 6.5); base.beam(here(-66, 14, s * SIDE), here(-66, 0, s * SIDE), 4, 1.8); base.beam(here(-66, 0, s * SIDE), here(-66, 0, s * 12), 3, 1.8);
      tower.beam(here(-66, 14, s * SIDE), [...pivot, s * SIDE], 5, 1.8); tower.beam([pivot[0], 4, s * SIDE], [pivot[0], pivot[1] + 5, s * SIDE], 5, 2.5); tower.wheel(pivot, 6, s * (SIDE + 3));
      const { middle, axis } = body.hands[s > 0 ? 0 : 1], end = (k) => middle.map((v, j) => v + axis[j] * k * 7), [a, b] = [end(1), end(-1)], near = a[0] > b[0] ? a : b; base.rod(a, b, 1.5); base.rod(near, here(-66, 14, s * SIDE), 1.5);
    }
    tower.box([pivot[0], 2, 0], [4, 2, 30]); tower.beam([pivot[0], pivot[1] + 5, -SIDE], [pivot[0], pivot[1] + 5, SIDE], 4, 2); tower.beam([pivot[0], 6, 0], [x, 6, 0], 5, 3); base.beam([step[1], 5, 0], [pivot[0], 5, 0], 5, 3);
    const now = tied(body.hips), first = tied(body.hipsStart); tower.rod([...now, -SIDE], [...now, LANE - 1.5], 1.6);
    floorCable({ base: tower, tower }, { from: now, down: first[0], x, high: 118, lift: now[1] - first[1] });
  },
  // Sitting with a roller on the thighs, on an arm that turns on a post beyond the feet and carries round weights
  seatedCalf({ base, tower, rest }, { at, pivot, step, seat }, body) {
    const pad = at(body.t), way = unit([pad[0] - pivot[0], pad[1] - pivot[1], 0]), up = way[0] < 0 ? [way[1], -way[0]] : [-way[1], way[0]], spot = (k, v = 0) => [pivot[0] + way[0] * k + up[0] * v, pivot[1] + way[1] * k + up[1] * v], far = Math.hypot(pad[0] - pivot[0], pad[1] - pivot[1]);
    rest.face(); rest.pad([-18, seat], [16, seat]); rest.post(-4, seat - 7); rest.foot(-4); base.beam([-4, 6.5], [pivot[0], 6.5], 5, 3); base.box([(step[0] + step[1]) / 2, step[2] / 2, 0], [(step[1] - step[0]) / 2, step[2] / 2, 25], base.C.pad, base.C.padSide);
    base.roller(pad, 21, 5.5); tower.beam([...spot(-3), 0], [...spot(far - 9, 9), 0], 5, 2.5); tower.beam([...spot(far - 9, 9), 0], [...pad, 0], 5, 2.5);
    tower.post(pivot[0], pivot[1] + 3, 6); tower.post(pivot[0], pivot[1] + 3, -6); tower.foot(pivot[0], 26); tower.rod([...pivot, -10], [...pivot, 10], 2.4);
    const [hx, hy] = body.barAt; base.rod([hx, hy, -31], [hx, hy, 31], 1.5); tower.beam([...spot(far - 13, 8), 0], [hx, hy, 0], 4, 1.5);
    const [px, py] = spot(far - 38, 8), turn = [0, 0, 1]; bar(tower.out, [px, py, 0], turn, -26, 26, 2.2, tower.C.grip, tower.C.grip);
    for (const s of [-1, 1]) bar(tower.out, [px, py, 0], turn, Math.min(s * 12, s * 21), Math.max(s * 12, s * 21), 13, tower.C.plateSide, tower.C.plate, tower.C.plateSide);
  },
  // Sitting against a back rest, pushing two handles on levers that turn together round one pivot: above and in front of him (chest press), above and
  // behind him (incline) or behind his shoulders (shoulder press). The cable winds onto a round plate at the pivot and runs level back to the weights.
  swingPress({ base, tower, rest }, { at, pivot, wide, lean, hips, cam, column, x }, body) {
    const t = body.t, [hx, hy] = at(t), turned = (k) => { const p = at(k); return Math.atan2(p[1] - pivot[1], p[0] - pivot[0]); }, lift = (turned(t) - turned(0)) * cam, OUT = wide + 11, W = 25, level = pivot[1] - cam, high = level - 12;
    seat(rest, { hips, lean, column });
    for (const s of [-1, 1]) {
      base.beam([...pivot, s * OUT], [hx, hy, s * OUT], 5, 1.8); base.rod([hx, hy, s * (wide - 7)], [hx, hy, s * (OUT + 2.6)], 1.6); base.wheel(pivot, 5, s * (OUT + 2.4));
      tower.beam([column, 4, s * W], [column, pivot[1] + 2.5, s * W], 5, 2.5); if (pivot[0] - column > 4) tower.beam([column, pivot[1], s * W], [pivot[0] + 3, pivot[1], s * W], 5, 2.5);
      tower.box([(column + x) / 2, 6.5, s * W], [(column - x) / 2, 2.5, 2.5]);
    }
    tower.box([column, 2, 0], [3, 2, 32]); tower.beam([column, high, -W], [column, high, W], 5, 2.5);
    base.rod([...pivot, -OUT - 2], [...pivot, OUT + 2], 2); base.wheel(pivot, cam);
    tower.cable([pivot[0], level], [x + SMALL, level]); drop(tower, { x, y: level, high, lift, sides: [0], way: 1 });
  },
  // Upper arms on a sloping pad (drawn by "rest"), hands on a bar whose lever turns level with the elbows. "side" is 1 for a curl and -1 for an extension.
  elbowLever({ base, tower }, { pivot, side, x, grip = 28 }, body) {
    const way = (b) => Math.atan2(b[1] - pivot[1], b[0] - pivot[0]), end = body.barAt;
    base.rod([...end, LEVER - 2.4], [...end, grip], 1.6);
    sideLever({ base, tower }, { pivot, end, turned: Math.abs(way(end) - way(body.barStart)), side, x });
  },
  // Sitting with the hands beside the head on two bars that come over the shoulders from behind, on a frame that turns level with the waist and carries a pad
  // for the upper back. "at" says where a spot of the frame has gone; "hand", "way" (the way the bars point) and "upper" (that pad) are for when he sits tall
  abCrunch({ base, tower, rest }, { pivot, at, turned, hand, way, wide, upper, hips, lean, x }, body) {
    const t = body.t, back = (u, v) => [hips[0] + u * Math.cos(lean) + v * Math.sin(lean), hips[1] - u * Math.sin(lean) + v * Math.cos(lean)], high = hips[1] - 8.6, spot = (p) => at(p, t), along = (k) => spot([hand[0] + way[0] * k, hand[1] + way[1] * k]);
    rest.face(lean); rest.pad([-15, high], [22, high]); rest.post(-6, high - 7); rest.foot(-6);
    rest.pad(back(-22, -9), back(-8, -9)); rest.beam(back(-15, -16), [back(-15, -16)[0] - 8, high - 9], 4, 3); rest.beam([back(-15, -16)[0] - 10, high - 9], [0, high - 9], 4, 3);
    const [low, top] = upper, mid = [(low[0] + top[0]) / 2 - 9, (low[1] + top[1]) / 2], neck = [top[0] - 8, top[1] + 4], SIDE = -LEVER;
    rest.beam(spot(low), spot(top), 7, 13, rest.C.pad, rest.C.padSide); rest.beam(spot([mid[0] - 1, low[1] + 2]), spot(neck), 4, 2.5);
    rest.beam([...spot(neck), -wide - 1.5], [...spot(neck), wide + 1.5], 4, 2); rest.beam([...spot(mid), -SIDE], [...spot(mid), 2.5], 4, 2);
    for (const s of [-wide, wide]) {
      const bend = along(-17); base.rod([...spot(neck), s], [...bend, s], 1.6); base.rod([...along(-17.6), s], [...along(12), s], 1.6);
    }
    sideLever({ base, tower }, { pivot, end: spot(mid), turned: turned * t, side: -1, x });
  },
  // Sitting between two levers that he pushes down, with a handle on each pointing forward. Each winds a cable down from two wheels above the weights
  dipMachine({ base, tower, rest }, { at, pivot, wide, lean, hips, cam, column, x }, body) {
    const t = body.t, [hx, hy] = at(t), [px, py] = pivot, turned = (k) => { const p = at(k); return Math.atan2(p[1] - py, p[0] - px); }, lift = (turned(0) - turned(t)) * cam, W = 25, high = 118, TOP = high + 12, front = px + cam;
    const way = body.hands[0].axis.map((v, i, all) => v * Math.sign(all[0])), spot = (k) => [hx + way[0] * k, hy + way[1] * k];
    seat(rest, { hips, lean, column });
    for (const s of [-1, 1]) {
      base.beam([...pivot, s * wide], [...spot(-9), s * wide], 5, 1.8); base.rod([...spot(-9.5), s * wide], [...spot(8), s * wide], 1.6); base.wheel(pivot, 5, s * (wide + 2.4));
      tower.beam([px, 4, s * W], [px, py + 2.5, s * W], 5, 2.5); tower.box([(px + x) / 2, 6.5, s * W], [(px - x) / 2, 2.5, 2.5]);
      base.wheel(pivot, cam, s * 6); tower.cable([front, py, s * 6], [front, TOP - SMALL, s * 6]); tower.wheel([front - SMALL, TOP - SMALL], SMALL, s * 6); tower.cable([front - SMALL, TOP, s * 6], [x + SMALL, TOP, s * 6]);
      for (const k of [-2.6, 2.6]) tower.beam([front - SMALL, high, s * 6 + k], [front - SMALL, TOP - SMALL + 2, s * 6 + k], 3, 0.7);
    }
    tower.beam([x, high], [front - SMALL + 2, high], 5, 3); tower.box([px, 2, 0], [3, 2, 32]);
    base.rod([...pivot, -wide - 2], [...pivot, wide + 2], 2);
    drop(tower, { x, y: TOP, high, lift, sides: [-6, 6], way: 1 });
  },
  // Two arms that swing round upright pivots right above his shoulders, each with an upright handle hanging from its end. Facing the weights he opens
  // them (reverse), and with his back to them he closes them. Each arm winds a cable onto a round plate under its pivot.
  pecDeck({ base, tower, rest }, { at, pivot, lean, hips, column, x, reverse, chest }, body) {
    const t = body.t, [hx, hy, hz] = at(t), way = reverse ? -1 : 1, [px, pz] = pivot, TOP = 157, ARM = 152, CAM_AT = 147.5, r = 10, high = 134;
    const turned = (k) => { const p = at(k); return Math.atan2(p[2] - pz, p[0] - px); }, lift = Math.abs(turned(t) - turned(0)) * r, wheel = [x + way * SMALL, 5];
    if (reverse) { base.pad([-17, SEAT], [13, SEAT]); base.post(-4, SEAT - 7); base.foot(-4); base.beam([-4, 6.5], [column, 6.5], 5, 3); rest.face(-1.57); rest.beam([chest[0], chest[1]], [chest[0], chest[2]], 7, 12, base.C.pad, base.C.padSide); rest.beam([chest[0] + 3, (chest[1] + chest[2]) / 2], [chest[0] + 14, (chest[1] + chest[2]) / 2], 5, 2.5); rest.beam([chest[0] + 14, 6], [chest[0] + 14, (chest[1] + chest[2]) / 2 + 2.5], 5, 2.5); }
    else seat(rest, { hips, lean, column });
    // Where the cable touches the round plate, on its outer side, seen from above
    const d = [wheel[0] - px, wheel[1] - pz], long = Math.hypot(...d), k = r * Math.sqrt(long * long - r * r) / long, touch = [-1, 1].map((s) => [px + d[0] * r * r / long / long - s * d[1] / long * k, pz + d[1] * r * r / long / long + s * d[0] / long * k]).sort((a, b) => b[1] - a[1])[0];
    for (const s of [-1, 1]) {
      base.beam([px, ARM, s * pz], [hx, ARM, s * hz], 4, 2); base.rod([hx, ARM + 2.6, s * hz], [hx, hy - 8, s * hz], 1.6);
      bar(base.out, [px, CAM_AT, s * pz], [0, 1, 0], -1.4, 1.4, r, base.C.steel, base.C.steel, base.C.grip); base.rod([px, CAM_AT - 2, s * pz], [px, TOP, s * pz], 2);
      tower.beam([column, TOP, s * pz], [px + way * 4, TOP, s * pz], 5, 2.5); tower.beam([column, 4, s * 22], [column, TOP + 2.5, s * 22], 5, 2.5);
      tower.cable([touch[0], CAM_AT, s * touch[1]], [wheel[0], CAM_AT, s * wheel[1]]); tower.box([(column + x) / 2, 6.5, s * 22], [Math.abs(column - x) / 2, 2.5, 2.5]);
    }
    tower.box([column, 2, 0], [3, 2, 30]); tower.beam([column, TOP - 0.1, -24], [column, TOP - 0.1, 24], 5, 2.5);
    drop(tower, { x, y: CAM_AT, high, lift, sides: [-5, 5], way });
  },
  // Facing a low cable that is fixed to a strap round his right ankle, both hands on a bar across the machine
  ankleCable({ base, tower }, frame, body) {
    const ring = ({ knee, ankle }) => { const way = unit(ankle.map((v, i) => v - knee[i])), front = unit([-way[1], way[0], 0]); return { way, middle: add(ankle, way, -4), hook: add(add(ankle, way, -4), front, 6.5) }; }, now = ring(body.hold), start = ring(body.holdStart), strap = [];
    bar(strap, now.middle, now.way, -2.6, 2.6, 5.1, base.C.pad, base.C.padSide); base.out.push(...strap);
    cableTower(tower, frame, now.hook, start.hook); base.cable([...leaving(frame, now.hook), 0], now.hook);
    const [hx, hy] = body.hands[0].middle, near = frame.x; base.rod([hx, hy, -32], [hx, hy, 32], 1.6); for (const s of [-1, 1]) base.beam([hx, hy, s * 30], [near, hy, s * 22], 3, 1.5);
  },
  // Sitting with the chest against a pad, pulling two levers that turn on low pivots in front of him, each with an upright handle on its inner side
  rowMachine({ base, tower, rest }, { at, pivot, wide, chest, x }, body) {
    const t = body.t, [hx, hy] = at(t), turned = (k) => { const p = at(k); return Math.atan2(p[1] - pivot[1], p[0] - pivot[0]); }, OUT = wide + 12, lane = -OUT - 5, end = OUT + 8, way = unit([hx - pivot[0], hy - pivot[1], 0]), spot = (k, z) => [hx + way[0] * k, hy + way[1] * k, z], column = x - 26, mid = (chest[1] + chest[2]) / 2;
    rest.face(-1.57); base.pad([-17, SEAT], [13, SEAT]); base.post(-4, SEAT - 7); base.foot(-4); base.beam([-4, 6.5], [x, 6.5], 5, 3);
    rest.beam([chest[0], chest[1]], [chest[0], chest[2]], 7, 12, base.C.pad, base.C.padSide); rest.beam([chest[0] + 3, mid], [column, mid], 5, 2.5); tower.beam([column, 4], [column, mid + 2.5], 5, 2.5);
    for (const s of [-1, 1]) {
      // The handles hang on a joint at the top of the levers, so they stay upright and his wrists straight
      base.beam([...pivot, s * OUT], spot(2, s * OUT), 5, 1.8); base.rod([hx, hy - 9, s * wide], [hx, hy + 9, s * wide], 1.6); base.beam([hx, hy - 9.5, s * (OUT - 3)], [hx, hy + 9.5, s * (OUT - 3)], 3, 1); for (const k of [-8, 8]) base.rod([hx, hy + k, s * wide], [hx, hy + k, s * (OUT - 3)], 1.3); base.rod([hx, hy, s * (OUT - 4.4)], [hx, hy, s * (OUT + 2.5)], 2);
      base.rod([...pivot, s * OUT], [...pivot, s * end], 2); base.beam([pivot[0], 4, s * end], [pivot[0], pivot[1] + 3, s * end], 5, 2.5); base.box([(pivot[0] + x) / 2, 2, s * end], [(x - pivot[0]) / 2 + 3, 2, 2.5]);
    }
    base.box([column, 2, 0], [3, 2, end + 2.5]); base.wheel(pivot, CAM, lane + 1);
    floorCable({ base, tower }, { from: [pivot[0] + CAM, pivot[1]], x, high: 118, lift: (turned(t) - turned(0)) * CAM, lane: lane + 1, rail: true });
  },
  // Sitting under two levers that turn on pivots behind his head, with a roller over the thighs. Each carries round weights on its far end, which go up as he pulls
  highRow({ base, tower, rest }, { at, pivot, wide, roller }, body) {
    const [hx, hy] = at(body.t), OUT = wide + 11, IN = OUT - 6, way = unit([hx - pivot[0], hy - pivot[1], 0]), far = [pivot[0] - way[0] * 36, pivot[1] - way[1] * 36], foot = -62;
    rest.face(); rest.pad([-17, SEAT], [15, SEAT]); rest.post(0, SEAT - 7); rest.foot(0); base.beam([foot, 6.5], [roller[0], 6.5], 5, 3); base.post(roller[0], roller[1]); base.roller(roller, 24, 5);
    for (const s of [-1, 1]) {
      base.beam([...far, s * OUT], [hx, hy, s * OUT], 5, 1.8); base.rod([hx, hy, s * (wide - 7)], [hx, hy, s * (OUT + 2.6)], 1.6); base.wheel(pivot, 5, s * (OUT + 2.4));
      tower.beam([foot, 4, s * IN], [pivot[0], pivot[1] + 3, s * IN], 6, 2.5); base.rod([...far, s * OUT], [...far, s * (OUT + 13)], 2);
      bar(tower.out, [...far, 0], [0, 0, 1], Math.min(s * (OUT + 3), s * (OUT + 10)), Math.max(s * (OUT + 3), s * (OUT + 10)), 16, tower.C.plateSide, tower.C.plate, tower.C.plateSide);
    }
    base.rod([...pivot, -OUT - 2], [...pivot, OUT + 2], 2); tower.box([foot, 2, 0], [4, 2, IN + 5]); tower.beam([foot + 11, 40, -IN], [foot + 11, 40, IN], 5, 2.5);
  },
  // Astride a long lever that turns on a pivot near the floor behind him. The handles stand up from it, so that the round weights beyond them clear his chest
  tBar({ base, tower }, { pivot, wide }, body) {
    const [hx, hy] = body.barAt, r = Math.hypot(hx - pivot[0], hy - pivot[1]), way = [(hx - pivot[0]) / r, (hy - pivot[1]) / r], spot = (k, v = 0, z = 0) => [hx + way[0] * k - way[1] * v, hy + way[1] * k + way[0] * v, z], LOW = -14;
    base.beam([...pivot, 0], spot(16, LOW), 6, 2.5); base.beam(spot(0, LOW), spot(0, 1), 4, 2); base.rod(spot(0, 0, -wide - 9), spot(0, 0, wide + 9), 1.6);
    const peg = spot(28, LOW); base.rod(spot(14, LOW), spot(47, LOW), 2.4);
    for (const [k, r2] of [[24, 16], [30, 16]]) bar(base.out, spot(k, LOW), [...way, 0], -2.6, 2.6, r2, base.C.plateSide, base.C.plate, base.C.plateSide);
    for (const s of [-1, 1]) tower.beam([pivot[0], 3, s * 6], [pivot[0], pivot[1] + 5, s * 6], 6, 2); tower.wheel(pivot, 5); base.rod([...pivot, -8.6], [...pivot, 8.6], 2);
    base.beam([pivot[0] - 6, 2.5, 0], [62, 2.5, 0], 5, 3); for (const x of [pivot[0], 62]) base.box([x, 2, 0], [3, 2, 26]); base.box([35, 14, 0], [2.5, 12, 2.5]);
  },
  // The bar slides on two upright rails between his hands and the weights. "stop" is how high the safety stops are. It is drawn by barbell()
  smith({ base, tower }, { stop, high = 208 }, body) {
    const { middle: [x, y] } = body.barbell, Z = 57, starts = [];
    for (const s of [1, -1]) {
      starts.push({ from: tower.out.length / 9, way: [0, 0, s] });
      tower.rod([x, 5, s * Z], [x, high, s * Z], 1.5); tower.box([x - 11, high / 2, s * Z], [3, high / 2, 3]); tower.box([x - 4, 2.5, s * Z], [42, 2.5, 3]); tower.box([x - 5, high, s * Z], [9, 2.5, 3]);
      for (let h = 40; h < high - 20; h += 15) tower.rod([x - 8, h, s * Z], [x - 4.2, h, s * Z], 1.1);
      tower.box([x, stop, s * Z], [3, 2.5, 3.2], tower.C.pad, tower.C.padSide); tower.beam([x - 3, stop, s * Z], [x - 9, stop, s * Z], 3, 1.5);
      base.rod([x, y - 5, s * Z], [x, y + 5, s * Z], 3);
    }
    tower.starts = starts; base.box([x - 11, high, 0], [2.5, 2.5, Z - 3]); base.box([x - 42, 2.5, 0], [3, 2.5, Z]);
  },
  // A bar to hang from, on a post at each side
  pullUpBar({ base, tower }, { high }, body) {
    const [x] = body.barAt, Z = 62, starts = [];
    for (const s of [1, -1]) {
      starts.push({ from: tower.out.length / 9, way: [0, 0, s] });
      tower.box([x, high / 2 + 1, s * Z], [3, high / 2 + 1, 3]); tower.box([x, 2.5, s * Z], [36, 2.5, 3]);
    }
    tower.starts = starts; base.rod([x, high, 3 - Z], [x, high, Z - 3], 1.6);
  },
  // Kneeling on a pad that slides up a column in front of him. Its cable goes over the top to the weights, which come down as he goes up
  assisted({ base, tower }, { x, high, wide }, body) {
    const { knee } = body.hold, pad = knee[1] - 5.8, rose = body.hips[1] - body.hipsStart[1], column = x - 34, [bx, by] = body.barAt, top = high + 8, r = 5;
    base.pad([knee[0] - 30, pad], [knee[0] + 9, pad], 19); base.beam([knee[0] - 12, pad - 9], [column, pad - 9], 5, 3); tower.box([column, pad - 6, 0], [4.5, 9, 4.5]);
    tower.beam([column, 4], [column, high], 5, 2.5); tower.box([column, 2, 0], [3, 2, 30]); base.beam([column - 24, 6.5], [x, 6.5], 5, 3); base.box([column - 24, 2, 0], [3, 2, 24]);
    // The handles, each on its own arm, so that his head has room between them
    tower.beam([column, high - 2, -wide - 9], [column, high - 2, wide + 9], 5, 2.5);
    for (const s of [-1, 1]) { base.beam([column, high - 2, s * (wide + 9)], [bx, by, s * (wide + 9)], 4, 1.8); base.rod([bx, by, s * (wide - 9)], [bx, by, s * (wide + 9)], 1.7); base.box([column - 14, 27, s * 26], [9, 1.5, 7]); base.beam([column - 6, 26, s * 26], [column, 26, s * 3], 3, 1.5); }
    // Two wheels at the top; the weights start lifted, by as much as he can rise
    tower.cable([column + 6, pad - 6, 0], [column + 6, top, 0]); for (const at of [column + 6 + r, x - r]) { tower.wheel([at, top], r); for (const z of [-2.8, 2.8]) tower.beam([at, high, z], [at, top, z], 2.5, 0.8); }
    tower.cable([column + 6 + r, top + r, 0], [x - r, top + r, 0]); tower.cable([x, top, 0], [x, high, 0]); tower.beam([column, high], [x, high], 5, 3);
    tower.stack({ x, high, lift: 52 - rose });
  },
  // Sitting with a pad at the side of each knee, on two arms that swing level round pivots right under the hips. "pads" is 1 for pads outside the knees and -1 for inside
  hips({ base, tower, rest }, { open, pads, hips, lean }, body) {
    const a = open(body.t), HIP = 11.6, LOW = hips[1] - 21, column = -44, x = -78, cam = 9, lift = Math.abs(a - open(0)) * 24; seat(rest, { hips, lean, column });
    for (const s of [-1, 1]) {
      const along = [Math.cos(a), 0, Math.sin(a) * s], out = [-Math.sin(a) * pads, 0, Math.cos(a) * s * pads], spot = (k, o, y) => [along[0] * k + out[0] * o, y, s * HIP + along[2] * k + out[2] * o], OFF = 11.8, ARM = pads > 0 ? 14 : 9;
      base.beam(spot(0, 0, LOW), spot(0, ARM, LOW), 5, 2); base.beam(spot(0, ARM, LOW), spot(42, ARM, LOW), 5, 1.6);
      base.beam(spot(41, ARM, LOW), spot(41, ARM, hips[1] + 1), 3, 1.6); base.beam(spot(32, OFF, hips[1] + 1), spot(50, OFF, hips[1] + 1), 13, 2, base.C.pad, base.C.padSide);
      // The rest for the foot, on the same arm
      base.beam(spot(41, ARM, LOW), spot(48, ARM, 9), 4, 1.6); base.beam(spot(48, ARM, 7.6), spot(48, -5, 7.6), 2.5, 5);
      bar(base.out, [0, LOW, s * HIP], [0, 1, 0], -1.4, 1.4, cam, base.C.steel, base.C.steel, base.C.grip); base.rod([0, 5, s * HIP], [0, LOW + 5, s * HIP], 2);
      const [hx, hy, hz] = body.hands[s > 0 ? 0 : 1].middle; base.rod([hx - 7, hy, hz], [hx + 7, hy, hz], 1.5); base.beam([hx - 6, hy, hz], [hx - 6, LOW, s * 22], 2.5, 1.2); base.beam([hx - 6, LOW, s * 22], [column, LOW, s * 22], 4, 1.5);
      tower.cable([-cam * 0.2, LOW, s * (HIP + cam)], [column - 5, LOW, s * 18]);
    }
    base.box([0, 2.5, 0], [3, 2.5, 17]); base.beam([column, LOW, -23], [column, LOW, 23], 4, 1.5);
    floorCable({ base, tower }, { from: [column - 6, LOW], x, high: 118, lift, rail: true }); base.beam([column, LOW, 0], [column - 6, LOW, LANE], 3, 1.2); base.wheel([column - 6 + SMALL, LOW], SMALL, LANE); base.beam([column, 6], [x, 6], 5, 3);
  },
};
// A seat with a back rest, "lean" from lying flat, on a frame that joins the column behind it
function seat(rest, { hips, lean, column }) {
  const back = (u, v) => [hips[0] + u * Math.cos(lean) + v * Math.sin(lean), hips[1] - u * Math.sin(lean) + v * Math.cos(lean)], high = hips[1] - 8.6, stay = back(-44, -15.6); rest.face(lean);
  rest.pad(back(-64, -8.6), back(-6, -8.6)); rest.pad([-11, high], [21, high]); rest.post(8, high - 7); rest.foot(8); rest.beam([8, 6.5], [column, 6.5], 5, 3);
  rest.beam([-6, high - 9], [10, high - 9], 4, 3); rest.beam(back(-58, -17), back(-4, -17), 3, 3); if (stay[0] - column > 3) rest.beam(stay, [column, stay[1]], 5, 2.5);
  rest.beam([column, 6, 0], [column, stay[1] + 2.5, 0], 5, 2.5);
}
// Cables that arrive level at the height "y", go over a wheel each and down to the weights at "x". "way" is the side they come from: 1 is forward
function drop(tower, { x, y, high, lift, sides, way }) {
  for (const z of sides) {
    tower.wheel([x + way * SMALL, y - SMALL], SMALL, z); tower.cable([x, y - SMALL, z], [x, high, z]);
    for (const s of [-1, 1]) tower.beam([x + way * SMALL, high, z + s * 2.6], [x + way * SMALL, y - SMALL + 2, z + s * 2.6], 3, 0.7);
  }
  tower.stack({ x, high, lift });
}
// A close handle: two short grips side by side, palms facing, joined to the cable at "hook"
function grips(base, { hands }, [x, y]) {
  for (const { middle: [hx, hy, z] } of hands) { base.rod([hx - 6, hy, z], [hx + 6, hy, z], 1.5); for (const s of [-6, 6]) base.rod([hx + s, hy, z], [x, y, 0], 1); }
}
// A rope: from the hook through each hand, with a knob below the little finger. Its two ends part as the hands do
function rope(base, { hands, handsStart }, [x, y], from) {
  for (const [i, { middle, axis }] of hands.entries()) {
    // Which end of the hand the rope comes in at. It goes by the start, as the rope may be square to the hand later on, and then the handles would flip.
    const first = handsStart[i], s = first.axis[0] * (from[0] - first.middle[0]) + first.axis[1] * (from[1] - first.middle[1]) > 0 ? 1 : -1, spot = (k) => middle.map((v, i) => v + axis[i] * s * k), knob = spot(-6);
    bar(base.out, knob, axis.map((v) => v * -s), 0, 3.5, 2.4, base.C.grip, base.C.grip); base.rod(knob, spot(5), 1.4); base.rod(spot(5), [x, y, 0], 1.4);
  }
}
// The bar on the end of a cable: "half" is half its straight part and "drop" how far its ends bend down
function pulled(base, [x, y], half, drop, hook = [x, y + 5]) {
  base.rod([x, y, -half], [x, y, half], 1.5); base.rod([x, y, 0], hook, 1);
  if (drop) for (const s of [-1, 1]) base.rod([x, y, s * (half - 0.5)], [x, y - drop, s * (half + 14)], 1.5);
}

export function props(movement, body, C) {
  const out = [], [back, front] = movement.floor || [-108, 84], floor = rgb(C.floor);
  for (const [x, z] of [[back, -50], [back, 50], [front, 50], [back, -50], [front, 50], [front, -50]]) out.push(x, -0.3, z, 0, 1, 0, ...floor);
  const flat = 6, rest = [], tower = [], stood = { ...parts(tower, C), out: tower, C };
  if (movement.solids) out.solids = rest.solids = tower.solids = movement.solids;
  bench(rest, movement, body, C);
  if (movement.machine) MACHINES[movement.machine.kind]({ base: { ...parts(out, C), out, C }, tower: stood, rest: { ...parts(rest, C), out: rest, C, face: (angle) => { rest.facing = angle ? leaning(angle) : STOOL; } } }, movement.machine, body);
  if (movement.stands) stands(out, movement.stands, C);
  if (body.barbell) barbell(out, body.barbell, C);
  for (const { middle, axis } of body.dumbbells) {
    bar(out, middle, axis, -7, 7, 1.6, C.grip, C.grip);
    bar(out, middle, axis, -14, -7, 7.8, C.plateSide, C.plate, C.plateSide);
    bar(out, middle, axis, 7, 14, 7.8, C.plateSide, C.plate, C.plateSide);
  }
  const count = (out.length + rest.length + tower.length) / 9, all = new Float32Array(count * 9);
  // The parts that can turn see-through come last: what he sits or lies on, from "rest" on, and what stands beside him, from "tower" on
  all.set(out); all.set(rest, out.length); all.set(tower, out.length + rest.length);
  // Each tower has where it starts and ends, and which way it stands from him
  const first = (out.length + rest.length) / 9, starts = stood.starts || [{ from: 0, way: [movement.machine?.behind ? -1 : 1, 0, 0] }];
  const towers = starts.map(({ from, way }, i) => ({ from: first + from, to: starts[i + 1] ? first + starts[i + 1].from : count, way }));
  return { data: all, count, flat, rest: out.length / 9, tower: first, towers, facing: rest.facing };
}
