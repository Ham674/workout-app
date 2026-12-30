// Press and hold a card to move it. While it is held, every card shrinks to one line on a layer over the page, and the held one
// follows the finger. The cards themselves stay where they are until it is let go, as a finger's touches end with the thing it touched.
const HOLD = 420; // Milliseconds. The iPhone's own holds take about 500.
const SLIP = 8; // A finger that moves this far first is scrolling or swiping.
const ROW = 58; // The height of a line, as in style.css.
const NEAR = 90; // This close to the top or bottom the list scrolls.

// `except` matches what a hold does nothing on. `onMove` gets the places the card came from and went to.
export function holdToMove(cards, { except, onMove }) {
  if (cards.length < 2) return;
  cards.forEach((card, index) => {
    card.classList.add('moves');
    let wait = null; // While it could still be a tap, a swipe or a scroll.
    let held = null;
    const forget = () => {
      if (!wait) return;
      clearTimeout(wait.timer);
      removeEventListener('scroll', forget);
      wait = null;
    };
    const press = (target, x, y) => {
      forget();
      if (held || target.closest(except) || card.querySelector(':scope > .swipe-remove')) return false;
      wait = { x, y, timer: setTimeout(() => { const at = wait.y; forget(); held = lift(cards, index, at, (to) => { held = null; if (to !== index) onMove(index, to); }); }, HOLD) };
      addEventListener('scroll', forget, { passive: true });
      return true;
    };
    const slide = (x, y) => {
      if (held) held.to(y);
      else if (wait && Math.hypot(x - wait.x, y - wait.y) >= SLIP) forget();
    };

    card.addEventListener('touchstart', (e) => {
      if (e.touches.length > 1) { forget(); return; }
      press(e.target, e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    card.addEventListener('touchmove', (e) => {
      if (held && e.cancelable) e.preventDefault(); // Or the page would scroll underneath.
      slide(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    card.addEventListener('touchend', (e) => {
      forget();
      if (!held) return;
      if (e.cancelable) e.preventDefault(); // Letting go isn't a tap.
      if (!e.touches.length) held.drop();
    }, { passive: false });
    card.addEventListener('touchcancel', () => { forget(); held?.cancel(); });
    card.addEventListener('contextmenu', (e) => { if (held || wait) e.preventDefault(); });

    card.addEventListener('mousedown', (e) => {
      if (e.button || !press(e.target, e.clientX, e.clientY)) return;
      const done = new AbortController();
      addEventListener('mousemove', (m) => slide(m.clientX, m.clientY), { signal: done.signal });
      addEventListener('mouseup', () => {
        done.abort();
        forget();
        if (!held) return;
        const noClick = (c) => { c.preventDefault(); c.stopPropagation(); };
        addEventListener('click', noClick, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', noClick, true), 50);
        held.drop();
      }, { signal: done.signal });
    });
  });
}

function lift(cards, from, finger, onEnd) {
  const layer = document.createElement('div');
  layer.className = 'mover';
  layer.setAttribute('aria-hidden', 'true');
  const lines = cards.map((card, i) => {
    const line = document.createElement('div');
    line.className = i === from ? 'line-up held' : 'line-up';
    const photo = card.querySelector('.thumb-box'), name = document.createElement('strong');
    name.textContent = card.getAttribute('aria-label');
    if (photo) line.append(photo.cloneNode(true));
    line.append(name);
    return line;
  });
  layer.append(...lines);
  document.body.append(layer);
  const space = getComputedStyle(layer), first = parseFloat(space.paddingTop), last = innerHeight - parseFloat(space.paddingBottom) - ROW * cards.length;
  const within = (y, a, b) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), y));
  // The held line starts under the finger. A list that fits on the screen is moved to be all in view, so its place may then be elsewhere:
  // it keeps that place until the finger moves. A longer list scrolls.
  const fits = last >= first, start = finger;
  let top = finger - (from + 0.5) * ROW;
  if (fits) top = within(top, first, last);
  let moved = false;
  let to = from;
  let frame = 0;
  const place = (line, y) => { line.style.transform = `translateY(${y}px)`; };
  const draw = () => {
    to = moved ? within(Math.floor((finger - top) / ROW), 0, cards.length - 1) : from;
    lines.forEach((line, i) => {
      if (i === from) place(line, finger - ROW / 2);
      else place(line, top + ROW * (i + (i > from && i <= to ? -1 : i < from && i >= to ? 1 : 0)));
    });
  };
  const tick = () => {
    if (!fits && moved) {
      const up = first + NEAR - finger, down = finger - innerHeight + NEAR;
      if (up > 0 && top < first) { top = Math.min(first, top + Math.min(10, up / 8)); draw(); }
      if (down > 0 && top > last) { top = Math.max(last, top - Math.min(10, down / 8)); draw(); }
    }
    frame = requestAnimationFrame(tick);
  };
  draw();
  tick();

  // The swipe that removes a card must not see this finger any more.
  const over = new AbortController();
  document.addEventListener('pointermove', (e) => e.stopPropagation(), { capture: true, signal: over.signal });
  const end = (place) => {
    if (over.signal.aborted) return;
    over.abort();
    cancelAnimationFrame(frame);
    layer.remove();
    onEnd(place);
  };
  const cancel = () => end(from);
  addEventListener('hashchange', cancel, { signal: over.signal });
  document.addEventListener('visibilitychange', cancel, { signal: over.signal });
  return {
    to(y) { if (!over.signal.aborted) { finger = y; moved ||= Math.abs(y - start) >= SLIP; draw(); } },
    // It settles into its place before the list opens up again.
    drop() {
      cancelAnimationFrame(frame);
      lines[from].classList.add('settles');
      place(lines[from], top + ROW * to);
      setTimeout(() => end(to), 150);
    },
    cancel,
  };
}
