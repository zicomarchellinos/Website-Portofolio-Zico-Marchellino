// Audio prosedural WebAudio: hujan, langkah, bisikan, gamelan, jumpscare, detak jantung.
export class VillaAudio {
  constructor(){ this.ctx=null; this.muted=false; this.rainGain=null; }
  ensure(){
    if(this.ctx) { if(this.ctx.state==='suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
    this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : (this.volume??.9);
    // kompresor: jumpscare keras tapi tidak clipping / tidak merusak speaker HP
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.knee.value = 18; this.comp.ratio.value = 8;
    this.comp.attack.value = .002; this.comp.release.value = .24;
    this.master.connect(this.comp).connect(this.ctx.destination);
    this.startRain(); this.startDrone(); this.gamelanLoop();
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
  thunder(){
    if(!this.ctx||this.muted) return;
    const c=this.ctx,t=c.currentTime,src=c.createBufferSource();
    src.buffer=this.noiseBuffer(); src.playbackRate.value=.58;
    const filter=c.createBiquadFilter(); filter.type='lowpass';
    filter.frequency.setValueAtTime(240,t);
    filter.frequency.exponentialRampToValueAtTime(65,t+2.8);
    const gain=c.createGain();
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.57,t+.17);
    gain.gain.exponentialRampToValueAtTime(.001,t+3);
    src.connect(filter).connect(gain).connect(this.master); src.start();src.stop(t+3.1);
  }
  creak(){ this.tone(140,.7,'sawtooth',.05,70); this.tone(95,.9,'triangle',.06,55,.08); }
  pickup(){ this.tone(660,.25,'sine',.12); this.tone(990,.4,'sine',.1,null,.12); }
  battery(){ this.tone(520,.15,'square',.05); this.tone(780,.2,'square',.05,null,.1); }
  heartbeat(intensity){ const v=.05+intensity*.16; this.tone(55,.16,'sine',v,40); this.tone(50,.14,'sine',v*.7,38,.18); }
  // Jumpscare realistis 100% prosedural orisinal (WebAudio synthesis).
  // BUKAN audio YouTube / bukan sample berhak cipta: jeritan perempuan disintesis
  // dari osilator + formant filter, ditambah sub-boom, sting logam disonan,
  // ledakan noise, distorsi ringan, dan reverb ruangan dari impulse buatan sendiri.
  scream(){ if(!this.ctx||this.muted) return; const c=this.ctx, t=c.currentTime;
    // hening sepersekian detik: hujan di-duck agar hentakannya terasa
    if(this.rainGain){ this.rainGain.gain.cancelScheduledValues(t);
      this.rainGain.gain.setValueAtTime(.008,t);
      this.rainGain.gain.linearRampToValueAtTime(.05,t+1.6); }
    // reverb ruangan (impulse response sintetis, decay 1,4 dtk)
    if(!this._verb){ const len=Math.floor(c.sampleRate*1.4), ir=c.createBuffer(2,len,c.sampleRate);
      for(let ch=0;ch<2;ch++){ const d=ir.getChannelData(ch);
        for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6); }
      this._verb=c.createConvolver(); this._verb.buffer=ir;
      const vg=c.createGain(); vg.gain.value=.5;
      this._verb.connect(vg).connect(this.master); }
    const bus=c.createGain(); bus.gain.value=1;
    const shaper=c.createWaveShaper(); const curve=new Float32Array(256);
    for(let i=0;i<256;i++){ const x=i/128-1; curve[i]=Math.tanh(2.2*x); }
    shaper.curve=curve; bus.connect(shaper).connect(this.master); bus.connect(this._verb);
    const env=(g,peak,a,dur)=>{ g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(peak,t+a);
      g.gain.exponentialRampToValueAtTime(.0001,t+dur); };
    // 1) sub-boom hentakan dada
    { const o=c.createOscillator(),g=c.createGain(); o.type='sine';
      o.frequency.setValueAtTime(96,t); o.frequency.exponentialRampToValueAtTime(29,t+.85);
      env(g,.85,.012,.95); o.connect(g).connect(bus); o.start(t); o.stop(t+1); }
    // 2) sting string disonan (cluster minor-2nd, gliss naik) ala orkestra horror
    for(const f of [622,659,933,1244,1318]){ const o=c.createOscillator(),g=c.createGain();
      o.type='sawtooth'; o.frequency.setValueAtTime(f,t);
      o.frequency.exponentialRampToValueAtTime(f*1.5,t+.55);
      const fl=c.createBiquadFilter(); fl.type='lowpass'; fl.frequency.value=3400;
      env(g,.075,.02,.8); o.connect(fl).connect(g).connect(bus); o.start(t); o.stop(t+.9); }
    // 3) jeritan perempuan: saw + vibrato liar lewat 3 formant (vokal "aaa" melengking)
    { const o=c.createOscillator(); o.type='sawtooth';
      o.frequency.setValueAtTime(880,t);
      o.frequency.exponentialRampToValueAtTime(1560,t+.16);
      o.frequency.exponentialRampToValueAtTime(1180,t+.5);
      o.frequency.exponentialRampToValueAtTime(620,t+1.05);
      const vib=c.createOscillator(),vg=c.createGain();
      vib.frequency.setValueAtTime(11,t); vib.frequency.linearRampToValueAtTime(23,t+.8);
      vg.gain.setValueAtTime(14,t); vg.gain.linearRampToValueAtTime(46,t+.8);
      vib.connect(vg).connect(o.frequency); vib.start(t); vib.stop(t+1.15);
      const src=c.createGain(); src.gain.value=1; o.connect(src);
      for(const [ff,q,vol] of [[760,7,.5],[1180,9,.42],[2560,11,.3],[3400,12,.16]]){
        const bp=c.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=ff; bp.Q.value=q;
        const g=c.createGain(); env(g,vol,.03,1.1);
        src.connect(bp).connect(g).connect(bus); }
      o.start(t); o.stop(t+1.15); }
    // 4) napas/teriak noise + ledakan awal
    { const src=c.createBufferSource(); src.buffer=this.noiseBuffer();
      const hp=c.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=900;
      const bp=c.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=1.1;
      bp.frequency.setValueAtTime(2600,t); bp.frequency.exponentialRampToValueAtTime(900,t+.9);
      const g=c.createGain(); env(g,.34,.008,1.0);
      src.connect(hp).connect(bp).connect(g).connect(bus); src.start(t); src.stop(t+1.05); }
    // 5) dentang logam rendah penutup (piano cluster disonan)
    for(const f of [98,104,147]) this.tone(f,1.3,'triangle',.16,f*.94,.03);
  }
  gate(){ this.tone(80,1.4,'sawtooth',.08,45); this.tone(523,.8,'sine',.1,null,.5); this.tone(784,1.1,'sine',.1,null,.8); }
  setMuted(m){ this.muted=m; if(this.master) this.master.gain.value=m?0:(this.volume??.9); }
  setVolume(v){ this.volume=v; if(this.master&&!this.muted) this.master.gain.value=v; }
}

