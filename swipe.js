// Swipe a row to the left to show its Remove button. Up and down still scrolls, and swipes that start at the
// screen's left edge are left to the iPhone's own way back.
const WIDTH = 96; // How far an open row sits to the left, in points. The button in style.css fits this.
const START = 8; // A finger moves this far sideways before the row follows.
const EDGE = 24;

let open = null; // The one row showing its button.
document.addEventListener('pointerdown', (e) => { if (open && !open.box.contains(e.target)) open.close(); }, true);

// Returns the element to put on the page. A row that is itself a button gets a box around it, as a button can't hold another.
// Touches on anything matching `except` do nothing here, for rows that hold other rows or text boxes.
export function swipeToRemove(row, { text, label, onRemove, except }) {
  let box = row;
  if (row.tagName === 'BUTTON') {
    box = document.createElement('div');
    box.append(row);
  }
  box.classList.add('swipes');
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'swipe-remove';
  remove.textContent = text;
  remove.setAttribute('aria-label', label);
  remove.addEventListener('click', (e) => { e.stopPropagation(); me.close(); onRemove(); });

  let drag = null;
  let at = 0;
  let slidAt = 0; // When a finger last slid the row, so that letting go doesn't count as a tap.
  const move = (x, sliding) => {
    at = x;
    box.classList.toggle('sliding', sliding);
    box.style.transform = x ? `translateX(${x}px)` : '';
  };
  const me = {
    box,
    close() { move(0, false); remove.remove(); if (open === me) open = null; },
  };
  const settle = (show) => { if (show) move(-WIDTH, false); else me.close(); };

  box.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !e.isPrimary || e.clientX < EDGE || (except && e.target.closest(except))) return;
    drag = { x: e.clientX, y: e.clientY, from: at, sliding: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || !e.isPrimary) return;
    const across = e.clientX - drag.x;
    if (!drag.sliding) {
      if (Math.abs(across) < START) return;
      if (Math.abs(across) <= Math.abs(e.clientY - drag.y) || (across > 0 && !drag.from)) { drag = null; return; }
      drag.sliding = true;
      drag.x = e.clientX;
      if (open && open !== me) open.close();
      open = me;
      box.append(remove);
      box.setPointerCapture(e.pointerId);
      return;
    }
    move(Math.max(-WIDTH * 1.25, Math.min(0, drag.from + across)), true);
  });
  const end = (show) => (e) => {
    if (!drag || !e.isPrimary) return;
    if (drag.sliding) { slidAt = Date.now(); settle(show()); }
    drag = null;
  };
  box.addEventListener('pointerup', end(() => at < -WIDTH / 2));
  box.addEventListener('pointercancel', end(() => false));
  // While the button shows, a tap on the row only closes it, without opening the keyboard for a box in it.
  box.addEventListener('mousedown', (e) => { if (open === me && !remove.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
  box.addEventListener('click', (e) => {
    if (remove.contains(e.target) || (open !== me && Date.now() - slidAt > 100)) return;
    e.preventDefault();
    e.stopPropagation();
    if (Date.now() - slidAt > 100) me.close();
  }, true);
  return box;
}
