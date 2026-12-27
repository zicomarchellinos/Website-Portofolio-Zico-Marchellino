// Suara prosedural WebAudio: klakson, mesin, sukses. Tanpa file audio.
export class GameAudio {
  constructor() { this.ctx = null; this.enabled = true; this.engineOsc = null; this.engineGain = null; }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }
  horn() {
    if (!this.enabled || !this.ensure()) return;
    const t = this.ctx.currentTime;
    [392, 494].forEach((f) => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
      g.gain.setValueAtTime(0.12, t + 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + 0.45);
    });
  }
  chime(ok = true) {
    if (!this.enabled || !this.ensure()) return;
    const t = this.ctx.currentTime;
    (ok ? [659, 880, 1318] : [330, 262]).forEach((f, i) => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const s = t + i * 0.11;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.14, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.32);
      o.connect(g).connect(this.ctx.destination); o.start(s); o.stop(s + 0.35);
    });
  }
  engine(on, rpm01) {
    if (!this.enabled) { this.stopEngine(); return; }
    if (!on) { this.stopEngine(); return; }
    if (!this.ensure()) return;
    if (!this.engineOsc) {
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      this.engineOsc.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
      this.engineGain.gain.value = 0.015;
      this.engineOsc.start();
    }
    this.engineOsc.frequency.value = 55 + rpm01 * 130;
    this.engineGain.gain.value = 0.012 + rpm01 * 0.03;
  }
  stopEngine() {
    if (this.engineOsc) { try { this.engineOsc.stop(); } catch (e) {} this.engineOsc = null; }
  }
  toggle() { this.enabled = !this.enabled; if (!this.enabled) this.stopEngine(); return this.enabled; }
}
