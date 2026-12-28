// Tiny WebAudio SFX — no assets. Toggleable, created on first user gesture.
let ctx = null, enabled = true;
export const setSound = (v) => { enabled = v; };
export const soundOn = () => enabled;
function ac() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; }
function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slide = 0) {
  if (!enabled) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio unavailable */ }
}
export const sfx = {
  order: () => { tone(880, .14, 'sine', .14); tone(1174, .18, 'sine', .14, .13); },
  accept: () => tone(660, .12, 'triangle', .14),
  pickup: () => { tone(523, .12, 'triangle', .14); tone(784, .16, 'triangle', .14, .1); },
  done: () => { tone(659, .13, 'triangle', .15); tone(880, .13, 'triangle', .15, .12); tone(1318, .24, 'triangle', .15, .24); },
  horn: () => tone(392, .28, 'square', .06),
  crash: () => tone(120, .22, 'sawtooth', .14, 0, -70),
  fuel: () => tone(440, .3, 'sine', .1, 0, 330),
  upgrade: () => { tone(784, .12, 'triangle', .14); tone(1046, .2, 'triangle', .14, .1); },
  expire: () => tone(330, .3, 'sine', .12, 0, -120),
};
