// Draws the exercise figure as one continuous 3D body that bends with its skeleton. Units are centimetres:
// x runs from head to feet along the bench, y is up, z is towards the viewer.
//   pose.js      where every bone goes at each moment of a movement
//   body3d.js    the body itself: its surface, bones and muscles
//   movements.js what each exercise does
// One hidden WebGL canvas does all the drawing and copies each picture to the canvas it is for,
// so a page can show many figures without running into the browser's limit on WebGL canvases.
import { MALE } from './body3d.js';
import { pose, skeleton } from './pose.js';
import { props } from './props.js';
import { effort } from './movements.js';

let shape = MALE; // The body being drawn: his, or hers from body3d-female.js. See load
export const bodyShown = () => shape;

export const COLOURS = { body: '#5a5d54', muscle: '#8f9287', edge: '#161714', main: '#ff3336', help: '#ffd84a',
  pad: '#43473f', padSide: '#32352e', steel: '#5a5e53', plate: '#7db0ff', plateSide: '#4e7cc4', grip: '#cfd2c6', floor: '#262824' };
// Her hair is part of her outline, not a muscle
const HAIR = { Hair: COLOURS.body, "Hair strands": "#4f5249" };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const SOFT = 0.42; // How solid her bust is over the chest muscles
const HAIRLINE = 0.35;
const OUTLINE = 1.05; // Width of the dark outline
// A working muscle keeps a faint tint when it is relaxed, so it can always be found, and fills with colour as it works.
const FAINT = 0.24;
export const working = ([part, much, shown = much], now) => { const k = FAINT + (1 - FAINT) * shown * now, from = rgb(COLOURS.muscle); return [...rgb(COLOURS[part]).map((v, i) => from[i] + (v - from[i]) * k), k]; };

// Shared by both shaders: turns a point into its place in the picture. "edge" pushes the back of the shape outwards to make the outline.
const VIEW = `
  uniform vec4 turn, box; uniform float edge, deep;
  vec3 seen(vec3 p) { float d = p.z * turn.x - p.x * turn.y; return vec3(p.x * turn.x + p.z * turn.y, p.y * turn.z - d * turn.w, d * turn.z + p.y * turn.w); }
  vec4 placed(vec3 p, vec3 n, float calm) {
    vec3 q = seen(p), m = seen(n);
    if (edge > 0.) { q.xy += m.xy / max(length(m.xy), .25) * edge; q.z -= .35 + 3. * calm + deep; }
    return vec4((q.x - box.x) / box.z * 2. - 1., (q.y + box.y) / box.w * 2. + 1., -q.z / 400., 1.);
  }`;
const BODY_VERTEX = () => `#version 300 es
  precision highp float; precision highp int;
  in vec3 point, normal0; in vec2 uv; in vec4 joints, weights; in vec3 kind; in vec4 shape; in vec3 tensed, stretched, tensedNormal, stretchedNormal, raised, raisedNormal, drawnNormal; in vec4 drawn;
  uniform vec4 flex[12]; // How far each muscle that changes shape is towards tensed (1) or stretched (-1): twelve numbers for his right side, twelve for his left, then the same for the legs
  float state(int i) { return flex[i / 4][i % 4]; }
  uniform vec4 blades; // How far each shoulder blade is drawn in towards the spine, right and left, and how far each hip is bent
  uniform vec2 up; // How far each arm is towards overhead, right and left
  uniform vec4 tense; // Traps and lats, for his right side and then his left
  uniform vec4 bones[${shape.bones.length * 3}], spins[${shape.bones.length * 2}]; invariant gl_Position; out vec2 at; out vec3 facing; out float half_, relief, still_; ${VIEW}
  void main() {
    half_ = point.z; float calm = kind.x; still_ = calm; float firm = kind.y, driver = kind.z * 255.;
    vec4 a = vec4(0.), b = a, c = a;
    vec4 q = vec4(0.), d = q, first = spins[int(joints[0]) * 2];
    for (int i = 0; i < 4; i++) {
      int j = int(joints[i]) * 3, k = int(joints[i]) * 2; a += bones[j] * weights[i]; b += bones[j + 1] * weights[i]; c += bones[j + 2] * weights[i];
      float w = weights[i] * (dot(spins[k], first) < 0. ? -1. : 1.); q += spins[k] * w; d += spins[k + 1] * w;
    }
    float size = length(q); q /= size; d /= size;
    vec2 pull = point.z > 0. ? tense.xy : tense.zw;
    // "driver" says which muscle a spot follows; a fraction shares it between two parts of the shoulder
    float follow = driver / 21. - 1., how = 0.; if (driver > 0.) { int one = int(follow + .01) + (point.z > 0. ? 0 : 12) + (firm < .5 ? 24 : 0); how = mix(state(one), state(min(one + 1, 47)), max(0., fract(follow + .01) - .01)); }
    float high = point.z > 0. ? up.x : up.y, blade = point.x > -37.5 ? (point.z > 0. ? blades.z : blades.w) : (point.z > 0. ? blades.x : blades.y); relief = drawn.w * (firm < .5 ? max(how, 0.) : blade);
    vec3 normal = normalize(normal0 + raisedNormal * high * 2.016 + drawnNormal * blade * 2.016 + (how > 0. ? tensedNormal * how : stretchedNormal * -how) * 2.016);
    vec3 p = point + raised * high * 8.467 + drawn.xyz * blade * 4.233 + (how > 0. ? tensed * how : stretched * -how) * 4.233 + shape.xyz * 6.35 * mix(pull.y, pull.x, shape.w);
    // Arms and trunk bend by dual quaternions, which keep their thickness; "firm" is 0 for the legs, which bend by simple blending
    vec3 there = mix(vec3(dot(a, vec4(p, 1.)), dot(b, vec4(p, 1.)), dot(c, vec4(p, 1.))), p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p) + 2. * (q.w * d.xyz - d.w * q.xyz + cross(q.xyz, d.xyz)), firm);
    vec3 n = normalize(mix(vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)), normal + 2. * cross(q.xyz, cross(q.xyz, normal) + q.w * normal), firm));
    at = uv; facing = n; gl_Position = placed(there, n, calm);
  }`;
const BODY_COLOUR = () => `#version 300 es
  precision highp float; in vec2 at; in vec3 facing; in float half_, relief, still_; out vec4 colour;
  uniform sampler2D which, drawn; uniform vec4 paint[${shape.names.length * 2}]; // His right side, then his left
  uniform vec3 body, line, light; uniform float edge, find, soft; uniform vec3 eye; // soft: how solid a see-through skin over the muscles is; 0 for the body itself
  void main() {
    // To find the muscle at a spot, each one is drawn in a flat colour that holds its number and a check on it
    // The head, hands and hair have no muscles to find; without blue, their edges can't blend into another muscle's number
    if (find > 0.) { float m = floor(texture(which, at).r * 51. + .5); if (still_ > .95 || m >= ${shape.names.filter((name) => !HAIR[name]).length}.) { colour = vec4(0., 0., 0., 1.); return; } colour = vec4(m / 255., mod(m * 97., 251.) / 255., 1., 1.); return; }
    if (edge > 0.) { colour = vec4(line, 1.); return; }
    if (soft > 0.) { colour = vec4(body * (1.08 - .3 * smoothstep(.2, -.3, dot(normalize(facing), light))), soft + .3 * pow(1. - abs(dot(normalize(facing), eye)), 2.)); colour.a *= at.x; return; }
    vec4 paper = texture(drawn, at); vec4 muscle = paint[int(texture(which, at).r * 51. + .5) + (half_ > 0. ? 0 : ${shape.names.length})];
    float on = smoothstep(.25, .75, paper.g);
    if (!gl_FrontFacing) on = 0.;
    vec3 c = mix(body, mix(muscle.rgb, vec3(1.), .13 * smoothstep(.2, .8, paper.b)), on);
    c *= 1. - .2 * smoothstep(.12, -.12, dot(normalize(facing), light));
    c = mix(c, vec3(1.), .13 * on * smoothstep(.45, .75, relief)) * (1. - .15 * smoothstep(.25, .65, -relief)); // Bunched muscle: a light crest beside dark grooves
    colour = vec4(c, 1.);
  }`;
const PROP_VERTEX = `#version 300 es
  precision highp float; in vec3 point, normal, tint; out vec3 shade; ${VIEW}
  void main() { shade = tint; gl_Position = placed(point, normal, 0.); }`;
const PROP_COLOUR = `#version 300 es
  precision highp float; in vec3 shade; out vec4 colour; uniform vec3 line; uniform float edge, solid;
  void main() { colour = vec4(edge > 0. ? line : shade, solid); }`;

let gl, canvas, bodyProgram, propProgram, bodyShape, count, propBuffer, propShape, raise, ready;
const bytes = (text, Type) => { const s = atob(text), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Type(b.buffer); };

function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  return { p, at: (name) => gl.getUniformLocation(p, name), in: (name) => gl.getAttribLocation(p, name) };
}

function texture(unit, image, filter) {
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter ? gl.LINEAR : gl.NEAREST);
  if (filter) { gl.generateMipmap(gl.TEXTURE_2D); const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
}

function setUp(image) {
  gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) throw new Error('This browser cannot draw the figure');
  bodyProgram = program(BODY_VERTEX(), BODY_COLOUR()); propProgram = program(PROP_VERTEX, PROP_COLOUR);
  bodyShape = gl.createVertexArray(); gl.bindVertexArray(bodyShape);
  const joints = bytes(shape.joints, Uint8Array), weights = bytes(shape.weights, Uint8Array);
  const legBones = new Set(shape.bones.flatMap(([name], i) => (/^(root|pelvis|upperleg|lowerleg|foot|toe)/.test(name) ? [i] : []))), firm = new Uint8Array(joints.length / 4).fill(255);
  joints.forEach((j, i) => { if (legBones.has(j)) firm[i >> 2] -= Math.min(firm[i >> 2], weights[i]); });
  const fill = (name, data, size, type, scaled) => { const at = bodyProgram.in(name); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, type, scaled, 0, 0); };
  fill('point', Float32Array.from(bytes(shape.points, Int16Array), (v) => v / 200), 3, gl.FLOAT, false);
  fill('normal0', Float32Array.from(bytes(shape.normals, Int8Array), (v) => v / 127), 3, gl.FLOAT, false);
  fill('uv', bytes(shape.uv, Uint16Array), 2, gl.UNSIGNED_SHORT, true);
  fill('joints', joints, 4, gl.UNSIGNED_BYTE, false);
  fill('weights', weights, 4, gl.UNSIGNED_BYTE, true);
  fill('shape', bytes(shape.shape, Int8Array), 4, gl.BYTE, true); // How the skin over the traps and lats moves when the arm is up
  // The arm and shoulder muscles' tensed and stretched shapes are only stored for the skin that moves
  const { at: spots, driver, ...shapes } = shape.flex, where = bytes(spots, Uint16Array), total = firm.length;
  const spread = (where, text, size, Type) => { const from = bytes(text, Type), to = new Type(total * size); where.forEach((spot, i) => { for (let k = 0; k < size; k++) to[spot * size + k] = from[i * size + k]; }); return to; };
  for (const [name, text] of Object.entries(shapes)) fill(name, spread(where, text, 3, Int8Array), 3, gl.BYTE, true);
  // The shoulder with the arm overhead: one shape for arms that go up sideways and one for arms that go up in front. "raise" picks one
  const sets = [shape.up, shape.ahead].map(({ at: high, ...raised }) => Object.entries(raised).map(([name, text]) => {
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, spread(bytes(high, Uint16Array), text, 3, Int8Array), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(bodyProgram.in(name)); return [bodyProgram.in(name), buffer];
  }));
  raise = (ahead) => { gl.bindVertexArray(bodyShape); for (const [at, buffer] of sets[ahead ? 1 : 0]) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.vertexAttribPointer(at, 3, gl.BYTE, true, 0, 0); } };
  raise(false);
  const { at: middle, ...drawn } = shape.drawn; // The back with the shoulder blades drawn together
  for (const [name, text] of Object.entries(drawn)) { const size = name === 'drawn' ? 4 : 3; fill(name, spread(bytes(middle, Uint16Array), text, size, Int8Array), size, gl.BYTE, true); }
  // Three facts about each spot: how calm it should be, where lines inside the outline would only
  // clutter (the head and hands); how firmly it bends; and which muscle's shape it follows
  const calm = bytes(shape.calm, Uint8Array), follows = spread(where, driver, 1, Uint8Array), kind = new Uint8Array(total * 3);
  for (let i = 0; i < total; i++) kind.set([calm[i], firm[i], follows[i]], i * 3);
  fill('kind', kind, 3, gl.UNSIGNED_BYTE, true);
  const faces = bytes(shape.faces, Uint16Array); count = faces.length - (shape.soft || 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  propShape = gl.createVertexArray(); gl.bindVertexArray(propShape); propBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, propBuffer);
  ['point', 'normal', 'tint'].forEach((name, i) => { const at = propProgram.in(name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 36, i * 12); });
  texture(0, image, false); texture(1, image, true);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
}

// Call before draw, with the body to draw. It is safe to call again, also with the other body.
let picture;
export function load(body = MALE) {
  if (ready && body === shape) return ready;
  ready = (async (before) => {
    await before?.catch(() => {});
    const image = new Image(); image.src = body.skin; await image.decode();
    shape = body; picture = image;
    if (canvas) { setUp(picture); return; }
    canvas = document.createElement('canvas'); setUp(picture);
    // The phone may take the drawing memory back while the app is in the background.
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => setUp(picture));
  })(ready);
  return ready;
}

// The blue a muscle flashes when its name is tapped, as on the recovery map (style.css).
const FLASH = rgb('#4d9dff');

// How solid the part of a machine that stands on one side of him ("way") is, by how far it has turned towards the viewer.
const clear = (turn, way) => { const k = Math.max(0, Math.min(1, (way[2] * Math.cos(turn) - way[0] * Math.sin(turn) - 0.35) / 0.45)); return 1 - 0.8 * k * k * (3 - 2 * k); };

// How far a seat, back rest or bench has faded, from 0 to 1. "facing" points from it to him, and may say when it starts
// and ends fading: seen from its other side, it is in front of him.
const passing = ({ turn, tilt }, facing) => { if (!facing) return 0; const [x, y, z, from = 0.15, to = 0.55] = facing, seen = ((z * Math.cos(turn) - x * Math.sin(turn)) * Math.cos(tilt) + y * Math.sin(tilt)) / Math.hypot(x, y, z), k = Math.max(0, Math.min(1, (-seen - from) / (to - from))); return k * k * (3 - 2 * k); };

// Draws one moment of a movement on "target". t runs from 0 (first position) to 1 (second position).
// "movement.flash" ({ names, mix }) turns those muscles that far towards blue.
// With "find.names" it draws nothing, and counts how many pixels of those muscles can be seen.
// With "find" (a spot on "target" and how far around it to look, in its pixels) it draws nothing, and gives the name of the muscle there or null.
export function draw(target, movement, t, find = null) {
  const { width, height } = target, { turn, tilt, box } = movement.view;
  if (canvas.width < width || canvas.height < height) { canvas.width = Math.max(canvas.width, width); canvas.height = Math.max(canvas.height, height); }
  if (gl.isContextLost()) return null;
  const body = pose(skeleton(shape), movement, t), things = props(movement, body, COLOURS);
  if (movement.alone) things.count = things.flat = 0; // Only him: nothing in his hands, and no floor
  gl.viewport(0, 0, width, height); gl.depthMask(true);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  // The shown part keeps its shape and sits in the middle, whatever the shape of the canvas
  const grow = Math.max(box[2] / width, box[3] / height), wide = grow * width, high = grow * height;
  const area = [box[0] - (wide - box[2]) / 2, box[1] - (high - box[3]) / 2, wide, high];
  for (const { p, at } of [propProgram, bodyProgram]) { gl.useProgram(p); gl.uniform4f(at('turn'), Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)); gl.uniform4f(at('box'), ...area); gl.uniform3f(at('line'), ...rgb(COLOURS.edge)); }
  gl.bindBuffer(gl.ARRAY_BUFFER, propBuffer); gl.bufferData(gl.ARRAY_BUFFER, things.data, gl.DYNAMIC_DRAW);
  const { at } = bodyProgram, now = effort(movement, t), plain = [...rgb(COLOURS.muscle), 0], paint = [false, true].flatMap((left) => shape.names.flatMap((name) => { const work = movement.works[name]; if (movement.paint?.[name]) return [...movement.paint[name], 0]; if (HAIR[name]) return [...rgb(HAIR[name]), 0]; return work && !(left && movement.oneSided && !movement.oneSided.includes(name)) ? working(work, now) : plain; }));
  const { flash } = movement;
  if (flash) paint.forEach((value, i) => { if (i % 4 === 3 || !flash.names.includes(shape.names[Math.floor(i / 4) % shape.names.length])) return; const c = i % 4; paint[i] = value + (FLASH[c] - value) * flash.mix; });
  gl.uniform4fv(at('bones'), body.matrices); gl.uniform4fv(at('spins'), body.spins); gl.uniform4f(at('tense'), ...body.tense); gl.uniform2f(at('up'), ...body.up); gl.uniform4f(at('blades'), ...body.blades, ...body.bends); gl.uniform4fv(at('flex'), body.flex); gl.uniform4fv(at('paint'), paint);
  gl.uniform3f(at('body'), ...rgb(COLOURS.body));
  // The light comes from above, a little to the viewer's left
  const light = [-0.35, 0.85, 0.4], l = Math.hypot(...light), [ct, st, ce, se] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
  const d = light[2] * ce - light[1] * 0; gl.uniform3f(at('light'), (light[0] * ct - d * st) / l, light[1] / l, (light[0] * st + d * ct) / l);
  gl.uniform3f(at('eye'), -st * ce, se, ct * ce);
  gl.uniform1i(at('which'), 0); gl.uniform1i(at('drawn'), 1);
  raise(movement.ahead);
  if (find) {
    gl.useProgram(bodyProgram.p); gl.bindVertexArray(bodyShape); gl.cullFace(gl.BACK);
    gl.uniform1f(at('edge'), 0); gl.uniform1f(at('find'), 1); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); gl.uniform1f(at('find'), 0);
    if (find.names) {
      const all = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, all);
      let pixels = 0;
      for (let i = 0; i < all.length; i += 4) { const m = all[i]; if (all[i + 2] === 255 && all[i + 3] === 255 && all[i + 1] === (m * 97) % 251 && find.names.includes(shape.names[m])) pixels++; }
      return pixels;
    }
    const r = Math.round(find.reach), size = 2 * r + 1, seen = new Uint8Array(size * size * 4);
    gl.readPixels(Math.round(find.x) - r, height - Math.round(find.y) - r, size, size, gl.RGBA, gl.UNSIGNED_BYTE, seen);
    let [name, nearest] = [null, r * r + 1];
    for (let i = 0; i < size * size; i++) {
      const [m, check, blue, solid] = seen.subarray(i * 4, i * 4 + 4), far = (i % size - r) ** 2 + (Math.floor(i / size) - r) ** 2;
      if (far < nearest && shape.names[m] && !HAIR[shape.names[m]] && check === (m * 97) % 251 && blue === 255 && solid === 255) [name, nearest] = [shape.names[m], far];
    }
    return name;
  }
  gl.useProgram(propProgram.p); gl.bindVertexArray(propShape);
  // A machine's tower or sled that stands between him and the viewer turns see-through, so it never hides him
  // and so does what he sits or lies on, which keeps clearer edges so that it can still be made out
  const towers = things.count ? things.towers.map((v) => ({ ...v, near: movement.machine ? clear(turn, v.way) : 1 })) : [], gone = things.count ? passing(movement.view, things.facing) : 0;
  const see = (fill, line) => (part) => gl.uniform1f(propProgram.at('solid'), part ? line : fill);
  const thing = (from, to, shade = see(1, 1)) => { if (to <= from) return; shade(0); gl.uniform1f(propProgram.at('edge'), 0); gl.cullFace(gl.BACK); gl.drawArrays(gl.TRIANGLES, from, to - from); from = Math.max(from, things.flat); shade(1); gl.uniform1f(propProgram.at('edge'), OUTLINE); gl.cullFace(gl.FRONT); gl.drawArrays(gl.TRIANGLES, from, to - from); };
  if (things.count) { thing(0, things.rest); if (!gone) thing(things.rest, things.tower); for (const { from, to, near } of towers) if (near === 1) thing(from, to); }
  gl.useProgram(bodyProgram.p); gl.bindVertexArray(bodyShape);
  gl.uniform1f(at('edge'), 0); gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  const tail = shape.tail || 0;
  gl.uniform1f(at('edge'), OUTLINE); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, count - tail, gl.UNSIGNED_SHORT, 0);
  // Hair that hangs down: the usual outline only where nothing is behind it, and a fine soft line where it lies over her back
  if (tail) {
    const hair = () => gl.drawElements(gl.TRIANGLES, tail, gl.UNSIGNED_SHORT, (count - tail) * 2);
    gl.uniform1f(at('deep'), 14); hair(); gl.uniform1f(at('deep'), 0);
    gl.uniform1f(at('edge'), HAIRLINE); gl.uniform3f(at('line'), ...rgb('#474a42')); hair(); gl.uniform3f(at('line'), ...rgb(COLOURS.edge));
  }
  // Her bust: a see-through skin over the chest muscles, then its own outline
  if (shape.soft) {
    const skin = () => gl.drawElements(gl.TRIANGLES, shape.soft, gl.UNSIGNED_SHORT, count * 2);
    gl.uniform1f(at('edge'), 0); gl.disable(gl.CULL_FACE); gl.colorMask(false, false, false, false); skin(); gl.colorMask(true, true, true, true);
    gl.uniform1f(at('soft'), SOFT); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); skin(); gl.disable(gl.BLEND); gl.uniform1f(at('soft'), 0);
    gl.uniform1f(at('edge'), OUTLINE); gl.uniform1f(at('deep'), 4); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); skin(); gl.uniform1f(at('deep'), 0); // far back, so that its underside leaves no marks on the ribs
  }
  // What fades goes over him, the nearest last. First only how near it is, then its colour once, so its own parts don't show through each other
  const fade = (from, to, fill, line) => {
    if (to <= from) return;
    gl.useProgram(propProgram.p); gl.bindVertexArray(propShape); gl.colorMask(false, false, false, false); thing(from, to); gl.colorMask(true, true, true, true);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); thing(from, to, see(fill, line)); gl.disable(gl.BLEND);
  };
  if (gone) fade(things.rest, things.tower, 1 - 0.7 * gone, 1 - 0.35 * gone);
  for (const { from, to, near } of towers) if (near < 1) fade(from, to, near, near);
  const paper = target.getContext('2d');
  paper.clearRect(0, 0, width, height);
  paper.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  return null;
}
