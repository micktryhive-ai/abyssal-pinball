// ABYSSAL pinball — original procedural sound. Every sound is synthesized
// with the Web Audio API (oscillators + noise), no audio files, no network.
// The context is created on the first user gesture; until then calls are
// silent no-ops, so headless screenshots never fail on audio.
export function createAudio() {
  return { ctx: null, master: null, muted: false };
}

export function ensureAudio(au) {
  if (au.ctx || au.muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    au.ctx = new AC();
    au.master = au.ctx.createGain();
    au.master.gain.value = 0.16;
    au.master.connect(au.ctx.destination);
  } catch { au.ctx = null; }
}

function tone(au, freq, dur, type = 'sine', slideTo = null, vol = 1) {
  if (!au.ctx || au.muted) return;
  try {
    const t = au.ctx.currentTime;
    const o = au.ctx.createOscillator();
    const g = au.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(au.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch { /* audio is cosmetic */ }
}

function noise(au, dur, vol = 0.5, freq = 1200) {
  if (!au.ctx || au.muted) return;
  try {
    const t = au.ctx.currentTime;
    const len = Math.floor(au.ctx.sampleRate * dur);
    const buf = au.ctx.createBuffer(1, len, au.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = au.ctx.createBufferSource();
    src.buffer = buf;
    const f = au.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = au.ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(au.master);
    src.start(t);
  } catch { /* audio is cosmetic */ }
}

export const sfx = {
  flipper(au) { tone(au, 220, 0.07, 'square', 440, 0.5); },
  bumper(au) { tone(au, 180, 0.12, 'sine', 520, 0.9); noise(au, 0.05, 0.3, 2400); },
  target(au) { tone(au, 660, 0.09, 'triangle', 990, 0.8); },
  ramp(au) { tone(au, 300, 0.4, 'sawtooth', 1200, 0.5); },
  drain(au) { tone(au, 320, 0.5, 'sine', 60, 0.9); },
  ritual(au) { tone(au, 196, 0.5, 'triangle', 392, 0.7); tone(au, 294, 0.6, 'triangle', 588, 0.6); },
  jackpot(au) {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => tone(au, f, 0.35, 'triangle', null, 0.8), i * 90);
    });
  },
  launch(au) { noise(au, 0.18, 0.4, 900); },
};
