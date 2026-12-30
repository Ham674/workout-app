// What the timer needs from the phone itself: a sound and a screen that stays on.
// Kept apart so an iPhone app can swap in real notifications later.
let audio = null;
let lock = null;
let wanted = false;

// 'transient' plays over music, but an iPhone on silent mutes it. 'playback' is heard on silent too, but may pause music.
const soundType = (type) => { if (navigator.audioSession) navigator.audioSession.type = type; };

// After the app was hidden, an iPhone can say the sound runs while nothing comes out. Off and on again wakes it.
let stale = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) stale = true; });
function wakeSound() {
  if (stale) audio.suspend().catch(() => {});
  stale = false;
  return audio.resume();
}

// Phones only allow sound that a tap has opened the way for, so call this from a tap.
export function readySound() {
  try {
    if (ringing) return;
    soundType('transient');
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    wakeSound().catch(() => {});
  } catch { /* No sound here. The timer still shows. */ }
}

let ringing = null;
let again = null; // The repeating of an alarm.
const AGAIN = 1800; // Milliseconds from one start to the next, so a pause of about a second.
let calls = 0; // Counts starts and stops, so an alarm stopped while the sound was waking up stays quiet.

// Two short soft notes and a higher one, once or `repeating` until it's stopped (a louder, shriller alarm was too much).
// It plays over the music, which carries on, unless it must also be heard `onSilent`.
export function ringAlarm(onSilent = false, repeating = false) {
  stopAlarm();
  if (!audio) return;
  const call = calls;
  const start = () => {
    if (audio.state !== 'running' || call !== calls) return;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const from = audio.currentTime;
    for (const [after, pitch] of [[0, 880], [0.22, 880], [0.44, 1175]]) {
      const at = from + after;
      tone.frequency.setValueAtTime(pitch, at);
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
    }
    tone.connect(volume).connect(audio.destination);
    tone.start(from);
    tone.stop(from + 0.64);
    tone.onended = () => { if (!repeating && ringing?.volume === volume) stopAlarm(); };
    ringing = { volume, onSilent };
  };
  if (onSilent) soundType('playback');
  const ring = () => {
    if (audio.state === 'running' && !stale) start();
    else wakeSound().then(start).catch(() => {});
  };
  ring();
  if (repeating) again = setInterval(ring, AGAIN);
}

export function stopAlarm() {
  calls += 1;
  clearInterval(again);
  if (!ringing) return;
  ringing.volume.disconnect();
  // Letting go of the sound tells the phone that paused music can carry on. The next tap or alarm wakes it again.
  if (ringing.onSilent) { audio.suspend().catch(() => {}); soundType('transient'); }
  ringing = null;
}

// The phone drops this by itself whenever the app is hidden, so ask again on return.
export async function keepScreenOn(on) {
  wanted = on;
  if (!on) { lock?.release().catch(() => {}); lock = null; return; }
  if ((lock && !lock.released) || !navigator.wakeLock || document.hidden) return;
  try {
    const fresh = await navigator.wakeLock.request('screen');
    if (!wanted || (lock && !lock.released)) fresh.release().catch(() => {});
    else lock = fresh;
  } catch { /* Not allowed, for example on low battery. */ }
}

// ---------- Only in the iPhone app ----------

// The iPhone app is made from these same files, with its own storage.js and device.js in place of these two.
export const inApp = false;

// Tells the phone when the rest ends (or null), so it can alert while it's locked. A web app can't.
export function alertAt() {}

// The text of the problem log, where there is one.
export const problemLog = null;

// Opens the share sheet, or downloads where there is none. False if the person closed it without choosing.
export async function shareFile(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (error) {
      if (error.name === 'AbortError') return false;
      throw error;
    }
    return true;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  return true;
}
