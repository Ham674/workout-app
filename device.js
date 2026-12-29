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
let calls = 0; // Counts starts and stops, so an alarm stopped while the sound was waking up stays quiet.

// A shrill four-pip call, high and square-edged so that it cuts through music, repeated until stopAlarm() or for
// `seconds`. It plays over the music, which carries on, unless it must also be heard `onSilent`.
// It is all booked at once, so a busy phone can't make it stutter.
export function ringAlarm(seconds, onSilent = false) {
  stopAlarm();
  if (!audio) return;
  const call = calls;
  const start = () => {
    if (audio.state !== 'running' || call !== calls) return;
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
    tone.onended = () => { if (ringing?.volume === volume) stopAlarm(); };
    ringing = { volume, onSilent };
  };
  if (onSilent) soundType('playback');
  if (audio.state === 'running' && !stale) start();
  else wakeSound().then(start).catch(() => {});
}

export function stopAlarm() {
  calls += 1;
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
