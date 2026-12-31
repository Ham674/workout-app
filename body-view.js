// The body standing still, to look at from every side: turning, zooming and finding the muscle under a finger.
// app.js puts it on the screen, and figure3d.js draws it.
const FRONT = -Math.PI / 2;
const TILT = 0.08, TILTS = [-0.5, 1.1]; // Seen from a little above. He can be tipped this far either way.
const HIGH = 196, WIDE = 104, MIDDLE = [1.5, 90]; // What has to fit in the picture, in centimetres, and the middle of him.
const CLOSEST = 3; // Times bigger
const TURN = 0.011, TIP = 0.006; // Radians for each point the finger moves
const STILL = 10; // A finger that moves less than this many points is tapping
const FINGER = 22; // How far from the fingertip a muscle still counts, in points
const PULSE = 1600; // One slow pulse, as on the flat map
const BLUE = [77 / 255, 157 / 255, 1];

const limit = (v, [a, b]) => Math.max(a, Math.min(b, v));
const STANCE = {
  alone: true, standing: true, angle: Math.PI / 2, held: 1, works: {}, effort: { peak: 1, start: 0, end: 1 }, legs: { ankle: [3, 7.7, 14] },
  arms: () => ({ upper: [0.02, -0.94, 0.34], fore: [0.16, -0.95, 0.27], grip: [1, 0, 0.35] }),
};

// `colours` gives each muscle's own colour as three numbers from 0 to 1, and `onPick` is told the name of a tapped muscle, or null.
// `taller` is how much taller this body is than his, so that all of it shows.
// `onMove` is told true while he is turned or zoomed, and false at the end.
export function bodyView(canvas, draw, colours, onPick, onMove, taller = 1) {
  const high = HIGH * taller, wide = WIDE * taller, home = [MIDDLE[0], MIDDLE[1] * taller];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let turn, tilt, zoom, middle, picked = null, waiting = false, last = 0;
  const fingers = new Map();
  let tap = null; // Where the finger went down, while it could still be a tap.

  const scene = (now) => {
    const lit = picked && (calm.matches ? 1 : (1 - Math.cos((now % PULSE) / PULSE * 2 * Math.PI)) / 2);
    const paint = picked ? { ...colours, [picked]: (colours[picked]).map((v, i) => v + (BLUE[i] - v) * (0.25 + 0.75 * lit)) } : colours;
    const [x, y] = middle, across = x * Math.cos(turn), down = -x * Math.sin(turn) * Math.sin(tilt) - y * Math.cos(tilt);
    return { ...STANCE, paint, view: { turn, tilt, box: [across - wide / zoom / 2, down - high / zoom / 2, wide / zoom, high / zoom] } };
  };
  const sharp = () => Math.min(devicePixelRatio || 1, 3);
  function paint(now) {
    const { width, height } = canvas.getBoundingClientRect(), [w, h] = [width, height].map((v) => Math.round(v * sharp()));
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    draw(canvas, scene(now), 0);
  }
  // Draws once for each screen refresh at most, and only keeps going while a muscle pulses.
  function repaint() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(function frame(now) {
      if (!canvas.isConnected) return;
      const pulsing = picked && !calm.matches;
      if (pulsing && !fingers.size && now - last < 30) { requestAnimationFrame(frame); return; }
      waiting = false;
      last = now;
      paint(now);
      if (pulsing) repaint();
    });
  }
  function reset() { turn = FRONT; tilt = TILT; zoom = 1; middle = [...home]; repaint(); }

  // How many centimetres one point on the screen is
  const scale = () => { const { width, height } = canvas.getBoundingClientRect(); return Math.max(wide / width, high / height) / zoom; };
  function lift(points) { middle[1] = limit(middle[1] + points * scale(), zoom > 1 ? [8, 176] : [home[1], home[1]]); }
  function zoomTo(value) { zoom = limit(value, [1, CLOSEST]); if (zoom === 1) middle = [...home]; }
  const spread = () => { const [a, b] = [...fingers.values()]; return { apart: Math.hypot(a.x - b.x, a.y - b.y), high: (a.y + b.y) / 2, along: (a.x + b.x) / 2 }; };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    tap = fingers.size === 1 ? { x: e.clientX, y: e.clientY } : null;
  });
  canvas.addEventListener('pointermove', (e) => {
    const from = fingers.get(e.pointerId);
    if (!from || (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < STILL)) return;
    tap = null;
    const before = fingers.size === 2 && spread();
    const [across, down] = [e.clientX - from.x, e.clientY - from.y];
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before) {
      const after = spread();
      zoomTo(zoom * after.apart / Math.max(1, before.apart));
      lift(after.high - before.high);
      turn += (after.along - before.along) * TURN / zoom;
    } else if (fingers.size === 1) {
      turn += across * TURN / Math.sqrt(zoom); // The side facing the person follows the finger.
      if (zoom > 1) lift(down); else tilt = limit(tilt + down * TIP, TILTS);
    }
    onMove(true);
    repaint();
  });
  canvas.addEventListener('pointerup', (e) => {
    if (tap && fingers.size === 1) {
      const { left, top } = canvas.getBoundingClientRect(), k = sharp();
      picked = draw(canvas, scene(0), 0, { x: (tap.x - left) * k, y: (tap.y - top) * k, reach: FINGER * k });
      onPick(picked);
      repaint();
    }
  });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, (e) => { fingers.delete(e.pointerId); tap = null; if (!fingers.size) onMove(false); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(zoom * Math.exp(-e.deltaY / 400)); onMove(true); onMove(false); repaint(); }, { passive: false });
  new ResizeObserver(repaint).observe(canvas);
  reset();
  return { reset };
}
