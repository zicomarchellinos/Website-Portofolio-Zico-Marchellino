let ctx=null,muted=localStorage.getItem('jumpcat_muted')==='1';
export function isMuted(){return muted;}
export function toggleMute(){muted=!muted;localStorage.setItem('jumpcat_muted',muted?'1':'0');return muted;}
function ac(){if(!ctx)ctx=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()?.catch(()=>{});return ctx;}
function tone(f0,f1,dur,type='sine',vol=0.12,delay=0){
 if(muted)return;
 try{const a=ac(),o=a.createOscillator(),g=a.createGain(),t=a.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);
 o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+0.02);}catch{}
}
export const sfx={
 jump(){tone(420,760,0.16,'sine',0.1);},
 double(){tone(620,980,0.16,'triangle',0.1);},
 coin(){tone(980,1320,0.09,'square',0.05);tone(1320,1760,0.12,'square',0.04,0.06);},
 fish(){tone(660,990,0.14,'triangle',0.11);tone(990,1320,0.18,'triangle',0.1,0.1);},
 hurt(){tone(520,180,0.28,'sawtooth',0.08);},
 spring(){tone(300,1200,0.24,'sine',0.13);},
 win(){[523,659,784,1046].forEach((f,i)=>tone(f,f,0.22,'triangle',0.11,i*0.13));},
 lose(){[392,330,262].forEach((f,i)=>tone(f,f*0.92,0.26,'triangle',0.1,i*0.16));},
 power(){[440,660,880,1320].forEach((f,i)=>tone(f,f*1.2,0.14,'triangle',0.1,i*0.07));},
 bark(){tone(300,140,0.12,'square',0.09);tone(300,140,0.12,'square',0.09,0.16);},
 meow(){tone(740,520,0.18,'sawtooth',0.035);tone(520,680,0.16,'sawtooth',0.03,0.14);}
};
