// Tiny WebAudio synth: card snaps, elemental chimes, win/lose flourishes.
// No audio files, everything is oscillators and filtered noise.

let ctx = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const ELEMENT_NOTES = { ember: 392, wave: 330, thorn: 440, stone: 262 };

export const sfx = {
  draw() { tone(660, 0.08, 'triangle', 0.05, 880); },
  play(element) {
    tone(ELEMENT_NOTES[element] || 392, 0.16, 'triangle', 0.14);
    tone((ELEMENT_NOTES[element] || 392) * 2, 0.1, 'sine', 0.06, null, 0.04);
  },
  hit() { tone(140, 0.2, 'sawtooth', 0.1, 70); },
  guard() { tone(220, 0.18, 'square', 0.05, 330); },
  mend() { tone(523, 0.25, 'sine', 0.1, 784); },
  resonance() { tone(784, 0.3, 'triangle', 0.14, 1175); tone(1175, 0.3, 'sine', 0.08, null, 0.08); },
  turn() { tone(494, 0.12, 'triangle', 0.07); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.12, null, i * 0.16)); },
};
