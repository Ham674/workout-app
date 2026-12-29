// What the timer needs from the phone itself: a sound and a screen that stays on.
// Kept apart so an iPhone app can swap in real notifications later.
let audio = null;
let lock = null;
let wanted = false;

// Phones only allow sound that a tap has opened the way for, so call this from a tap.
export function readySound() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'transient'; // Plays over music instead of stopping it.
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch { /* No sound here. The timer still shows. */ }
}

export function beep() {
  if (audio?.state !== 'running') return;
  for (const [after, pitch] of [[0, 880], [0.22, 880], [0.44, 1175]]) {
    const at = audio.currentTime + after;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.2);
  }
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
