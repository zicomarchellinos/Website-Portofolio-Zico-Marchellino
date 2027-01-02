// Audio prosedural WebAudio: hujan, langkah, bisikan, gamelan, jumpscare, detak jantung.
export class VillaAudio {
  constructor(){ this.ctx=null; this.muted=false; this.rainGain=null; }
  ensure(){
    if(this.ctx) { if(this.ctx.state==='suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
    this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = .9;
    this.master.connect(this.ctx.destination); this.startRain(); this.startDrone(); this.gamelanLoop();
  }
  noiseBuffer(){ const c=this.ctx, b=c.createBuffer(1,c.sampleRate*2,c.sampleRate), d=b.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; return b; }
  startRain(){ const c=this.ctx, src=c.createBufferSource(); src.buffer=this.noiseBuffer(); src.loop=true;
    const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=900;
    this.rainGain=c.createGain(); this.rainGain.gain.value=.05;
    src.connect(f).connect(this.rainGain).connect(this.master); src.start(); }
  tone(freq,dur,type='sine',vol=.15,slideTo=null,delay=0){ if(!this.ctx||this.muted) return;
    const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t+dur);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t+dur+.05); }
  startDrone(){ const c=this.ctx; // drone horror rendah berdenyut pelan
    const o1=c.createOscillator(),o2=c.createOscillator(),g=c.createGain(),lfo=c.createOscillator(),lg=c.createGain();
    o1.type='sine'; o1.frequency.value=55; o2.type='triangle'; o2.frequency.value=58.3;
    g.gain.value=.035; lfo.frequency.value=.07; lg.gain.value=.018;
    lfo.connect(lg).connect(g.gain); o1.connect(g); o2.connect(g); g.connect(this.master);
    o1.start(); o2.start(); lfo.start(); }
  gamelanLoop(){ if(!this.ctx) return; const scale=[196,220,261.6,293.7,392,440];
    const play=()=>{ if(!this.muted && Math.random()<.8){ const f=scale[Math.floor(Math.random()*scale.length)];
      this.tone(f,1.6,'sine',.045); this.tone(f*2.76,.7,'sine',.012); }
      this._g=setTimeout(play, 2600+Math.random()*4200); }; play(); }
  step(run){ if(!this.ctx||this.muted) return; const c=this.ctx,src=c.createBufferSource();
    src.buffer=this.noiseBuffer(); const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=run?500:380;
    const g=c.createGain(); g.gain.setValueAtTime(run?.16:.09,c.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.12);
    src.connect(f).connect(g).connect(this.master); src.start(); src.stop(c.currentTime+.14); }
  whisper(){ if(!this.ctx||this.muted) return; const c=this.ctx,src=c.createBufferSource();
    src.buffer=this.noiseBuffer(); const f=c.createBiquadFilter(); f.type='bandpass'; f.Q.value=6;
    f.frequency.setValueAtTime(900,c.currentTime);
    f.frequency.linearRampToValueAtTime(1700,c.currentTime+.7);
    f.frequency.linearRampToValueAtTime(700,c.currentTime+1.4);
    const g=c.createGain(); g.gain.setValueAtTime(0,c.currentTime);
    g.gain.linearRampToValueAtTime(.14,c.currentTime+.5);
    g.gain.linearRampToValueAtTime(0,c.currentTime+1.5);
    src.connect(f).connect(g).connect(this.master); src.start(); src.stop(c.currentTime+1.6); }
  creak(){ this.tone(140,.7,'sawtooth',.05,70); this.tone(95,.9,'triangle',.06,55,.08); }
  pickup(){ this.tone(660,.25,'sine',.12); this.tone(990,.4,'sine',.1,null,.12); }
  battery(){ this.tone(520,.15,'square',.05); this.tone(780,.2,'square',.05,null,.1); }
  heartbeat(intensity){ const v=.05+intensity*.16; this.tone(55,.16,'sine',v,40); this.tone(50,.14,'sine',v*.7,38,.18); }
  scream(){ if(!this.ctx||this.muted) return; this.tone(1400,.9,'sawtooth',.22,300);
    this.tone(2100,.7,'square',.1,500,.05); const c=this.ctx,src=c.createBufferSource();
    src.buffer=this.noiseBuffer(); const f=c.createBiquadFilter(); f.type='highpass'; f.frequency.value=1200;
    const g=c.createGain(); g.gain.setValueAtTime(.18,c.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.8);
    src.connect(f).connect(g).connect(this.master); src.start(); src.stop(c.currentTime+.85); }
  gate(){ this.tone(80,1.4,'sawtooth',.08,45); this.tone(523,.8,'sine',.1,null,.5); this.tone(784,1.1,'sine',.1,null,.8); }
  setMuted(m){ this.muted=m; if(this.master) this.master.gain.value=m?0:(this.volume??.9); }
  setVolume(v){ this.volume=v; if(this.master&&!this.muted) this.master.gain.value=v; }
}
