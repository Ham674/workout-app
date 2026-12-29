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

let ringing = null;

// A shrill four-pip call, high and square-edged so that it cuts through music, repeated until stopAlarm() or for
// `seconds`. It plays over the music, which carries on. It is all booked at once, so a busy phone can't make it stutter.
export function ringAlarm(seconds) {
  stopAlarm();
  if (!audio) return;
  const start = () => {
    if (audio.state !== 'running' || ringing) return;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const from = audio.currentTime;
    tone.type = 'square';
    volume.gain.setValueAtTime(0, from);
    for (let round = 0; round < seconds; round += 1) {
      [2100, 2800, 2100, 2800].forEach((pitch, pip) => {
        const at = from + round + pip * 0.13;
        tone.frequency.setValueAtTime(pitch, at);
        volume.gain.setValueAtTime(0.9, at);
        volume.gain.setValueAtTime(0, at + 0.1);
      });
    }
    tone.connect(volume).connect(audio.destination);
    tone.start(from);
    tone.stop(from + seconds);
    ringing = volume;
  };
  if (audio.state === 'running') start();
  else audio.resume().then(start).catch(() => {});
}

export function stopAlarm() {
  ringing?.disconnect();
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
