import { LEVELS, buildLevel } from './levels.js';
import { drawCat, drawFish, drawDog, SKINS } from './cat.js';
import { sfx } from './audio.js';
export const W=420,H=720;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MISSION_POOL=[
 {id:'coins',label:'Kumpulkan {n} koin',n:15,reward:2},
 {id:'fish',label:'Ambil {n} ikan',n:3,reward:3},
 {id:'height',label:'Naik setinggi {n}',n:1800,reward:2},
 {id:'jump2',label:'Pakai JUMP 2x {n} kali',n:5,reward:2},
 {id:'wins',label:'Selesaikan {n} level',n:1,reward:4},
 {id:'dogs',label:'Injak {n} anjing penjaga',n:2,reward:3}];
const todayKey=()=>{const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;};

export class Game{
 constructor(canvas,onHud){
  this.c=canvas;this.ctx=canvas.getContext('2d');this.onHud=onHud;
  this.keys={};this.touch={left:false,right:false,jump:false};this.touch2={left:false,right:false,jump:false};
  this.state='menu';this.levelIndex=0;this.mode='level';this.time=0;this.last=0;this.fps=60;
  const num=(k,d=0)=>{const v=Number(localStorage.getItem(k));return Number.isFinite(v)?v:d;};
  this.best=Math.max(0,num('jumpcat_best'));
  this.unlocked=clamp(Math.floor(num('jumpcat_unlocked')),0,3);
  this.theme=localStorage.getItem('jumpcat_theme')==='classic'?'classic':'newyear';
  const savedSkin=localStorage.getItem('jumpcat_skin');
  this.skinId=SKINS.some(s=>s.id===savedSkin)?savedSkin:'pesta';
  this.fishBank=Math.max(0,Math.floor(num('jumpcat_fishbank')));
  try{const sc=JSON.parse(localStorage.getItem('jumpcat_scores')||'[]');
   this.scores=Array.isArray(sc)?sc.filter(s=>s&&Number.isFinite(s.score)):[];}catch{this.scores=[];}
  this.fireworks=[];this.confetti=[];this.fwTimer=0.4;
  this.loadMissions();this.loadLevel(0);this.resetRun();
 }
 get skin(){return SKINS.find(s=>s.id===this.skinId)||SKINS[0];}
 setSkin(id){this.skinId=id;localStorage.setItem('jumpcat_skin',id);}
 loadMissions(){
  const key=todayKey();let saved=null;
  try{saved=JSON.parse(localStorage.getItem('jumpcat_missions')||'null');}catch{}
  if(saved&&saved.date===key&&Array.isArray(saved.list)&&saved.list.length&&saved.stats
   &&saved.list.every(m=>m&&typeof m.id==='string'&&Number.isFinite(m.n))){this.missions=saved;return;}
  let seed=0;for(const ch of key)seed=seed*31+ch.charCodeAt(0);
  const pool=[...MISSION_POOL],picked=[];
  for(let i=0;i<3;i++){seed=(seed*1664525+1013904223)>>>0;picked.push(pool.splice(seed%pool.length,1)[0]);}
  this.missions={date:key,stats:{coins:0,fish:0,height:0,jump2:0,wins:0,dogs:0},list:picked.map(m=>({...m,claimed:false}))};
  this.saveMissions();
 }
 saveMissions(){localStorage.setItem('jumpcat_missions',JSON.stringify(this.missions));}
 missionProgress(m){return Math.min(m.n,this.missions.stats[m.id]||0);}
 claimMission(i){
  const m=this.missions.list[i];
  if(!m||m.claimed||this.missionProgress(m)<m.n)return false;
  m.claimed=true;this.fishBank+=m.reward;
  localStorage.setItem('jumpcat_fishbank',String(this.fishBank));
  this.saveMissions();sfx.power();this.hud();return true;
 }
 bumpStat(id,amt=1){this.missions.stats[id]=(this.missions.stats[id]||0)+amt;this.saveMissions();}
 loadLevel(i){this.levelIndex=i;this.level=buildLevel(i);}
 newCat(x){return{x,y:-34,vx:0,vy:0,dir:1,grounded:false,coyote:0,buffer:0,jumps:0,hurt:0,standing:null,rocket:0,magnet:0};}
 resetRun(){
  this.cat=this.newCat(this.mode==='race'?170:210);this.cat2=this.newCat(255);
  this.camY=-560;this.score=0;this.coins=0;this.fish=0;this.lives=3;this.elapsed=0;
  this.particles=[];this.shake=0;this.winner=0;this.raceTime=120;this.flash=null;
  if(this.mode==='endless')this.setupEndless();else this.level=buildLevel(this.levelIndex);
 }
 setupEndless(){
  let seed=(Date.now()%100000)>>>0;
  this.rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  this.level={...LEVELS[3],name:'Endless Kembang Api',height:Infinity,
   platforms:[{x:110,y:0,w:200,h:18,type:'start'}],items:[],hazards:[],dogs:[]};
  this.genY=-120;this.genX=160;this.extendEndless();
 }
 extendEndless(){
  const L=this.level,rand=this.rand;
  while(this.genY>this.camY-1000){
   const w=88+rand()*56;
   this.genX=Math.max(8,Math.min(420-w-8,this.genX+(rand()-0.5)*230));
   const r=rand(),type=r<0.24?'moving':r<0.42?'crumble':'normal';
   const range=Math.max(0,Math.min(34+rand()*42,this.genX-4,420-w-4-this.genX));
   L.platforms.push({x:this.genX,y:this.genY,w,h:16,type,baseX:this.genX,phase:rand()*6.28,range,state:0,timer:0});
   if(rand()<0.62){const q=rand();L.items.push({x:this.genX+w/2,y:this.genY-30,type:q<0.22?'fish':q<0.28?'rocket':q<0.34?'magnet':'coin',taken:false,bob:rand()*6.28});}
   if(type==='normal'&&rand()<0.13)L.hazards.push({x:this.genX+12+rand()*(w-36),y:this.genY-13,w:24,h:13});
   if(type==='normal'&&w>105&&rand()<0.14)L.dogs.push({x:this.genX+w/2,y:this.genY,baseX:this.genX+24,range:Math.max(10,w/2-26),dir:rand()<0.5?-1:1,speed:44+rand()*34,phase:rand()*6.28,stun:0});
   this.genY-=80+rand()*58;
  }
  const cut=this.camY+H+400;
  L.platforms=L.platforms.filter(p=>p.y<cut);L.items=L.items.filter(i=>i.y<cut);
  L.hazards=L.hazards.filter(h=>h.y<cut);L.dogs=L.dogs.filter(d=>d.y<cut);
 }
 start(i=this.levelIndex,mode='level'){this.mode=mode;this.loadLevel(i);this.resetRun();this.state='playing';sfx.meow();this.hud();}
 hud(){
  this.onHud({state:this.state,mode:this.mode,level:this.levelIndex+1,levelName:this.level.name,
   score:this.score,coins:this.coins,fish:this.fish,lives:this.lives,best:this.best,
   progress:this.mode==='endless'?clamp((-this.cat.y%1000)/1000,0,1):clamp(-this.cat.y/this.level.height,0,1),
   time:this.elapsed,jumps:this.cat.jumps,grounded:this.cat.grounded,winner:this.winner,
   raceTime:Math.ceil(this.raceTime),fishBank:this.fishBank,height:Math.max(0,Math.floor(-this.cat.y))});
 }
 pressJump(){this.pressJumpFor(this.cat);}
 pressDoubleJump(){this.pressDoubleFor(this.cat,true);}
 pressJumpFor(cat){if(this.state==='playing')cat.buffer=0.13;}
 pressDoubleFor(cat,count=false){
  if(this.state!=='playing'||cat.rocket>0)return;
  if(cat.grounded||cat.coyote>0){
   if(cat.wantDouble)return;
   cat.buffer=0.13;cat.wantDouble=true;if(count)this.bumpStat('jump2');
  }else if(cat.jumps<2&&!cat.doubleNow){
   cat.buffer=0.13;cat.doubleNow=true;if(count)this.bumpStat('jump2');
  }
 }
 releaseJump(){this.releaseJumpFor(this.cat);}
 releaseJumpFor(cat){if(cat.vy<-360&&cat.rocket<=0)cat.vy=-360;}
 setFlash(msg){this.flash=msg;this.flashT=1.4;}
 setTheme(t){this.theme=t;localStorage.setItem('jumpcat_theme',t);if(t!=='newyear'){this.fireworks=[];this.confetti=[];}}
 input(){
  if(this.mode==='race'){const l=this.keys.KeyA||this.touch.left,r=this.keys.KeyD||this.touch.right;return(r?1:0)-(l?1:0);}
  const l=this.keys.ArrowLeft||this.keys.KeyA||this.touch.left,r=this.keys.ArrowRight||this.keys.KeyD||this.touch.right;
  return(r?1:0)-(l?1:0);
 }
 input2(){const l=this.keys.ArrowLeft||this.touch2.left,r=this.keys.ArrowRight||this.touch2.right;return(r?1:0)-(l?1:0);}
 held(){return this.mode==='race'?(this.keys.KeyW||this.touch.jump):(this.keys.Space||this.keys.ArrowUp||this.keys.KeyW||this.touch.jump);}
 held2(){return this.keys.ArrowUp||this.touch2.jump;}

 stepCat(cat,move,held,dt){
  const L=this.level,accel=cat.grounded?2600:1700,max=265;
  if(cat.rocket>0){cat.rocket-=dt;cat.vy=-1250;cat.jumps=2;this.burst(cat.x,cat.y+26,Math.random()<0.5?'#f2b544':'#ff5d8f',2);}
  if(move){cat.vx=clamp(cat.vx+move*accel*dt,-max,max);cat.dir=move;}
  else cat.vx*=Math.pow(cat.grounded?0.0001:0.12,dt);
  if(Math.abs(cat.vx)<2&&!move)cat.vx=0;
  cat.coyote-=dt;cat.buffer-=dt;cat.hurt-=dt;cat.magnet=Math.max(0,cat.magnet-dt);
  if(cat.wantDouble&&cat.jumps===1&&!cat.grounded){
   cat.doubleTimer=(cat.doubleTimer||0)-dt;
   if(cat.doubleTimer<=0){cat.buffer=0.13;cat.wantDouble=false;}
  }
  if(cat.rocket<=0&&cat.buffer>0&&(cat.grounded||cat.coyote>0)){
   cat.vy=-880;cat.grounded=false;cat.coyote=0;cat.buffer=0;cat.jumps=1;cat.standing=null;
   sfx.jump();this.burst(cat.x,cat.y+22,'#fff3df',7);
   if(cat.wantDouble)cat.doubleTimer=0.2;
  }else if(cat.rocket<=0&&cat.buffer>0&&(cat.jumps===1||cat.doubleNow)){
   cat.vy=-790;cat.buffer=0;cat.jumps=2;cat.doubleNow=false;sfx.double();this.ring(cat.x,cat.y+18);
   if(this.theme==='newyear')this.burst(cat.x,cat.y-6,'#f2b544',10);
  }
  if(cat.rocket<=0){
   let g=cat.vy<0?(held?1750:2550):2850;
   if(held&&Math.abs(cat.vy)<150)g*=0.55;
   cat.vy=Math.min(980,cat.vy+g*dt);
  }
  const prevBottom=cat.y+22;
  if(cat.standing&&cat.standing.type==='moving'){
   const p=cat.standing,old=p.x;p.x=p.baseX+Math.sin(this.time*1.25+p.phase)*p.range;cat.x+=p.x-old;
  }
  cat.x=clamp(cat.x+cat.vx*dt,24,W-24);cat.y+=cat.vy*dt;
  const wasGrounded=cat.grounded;cat.grounded=false;let landed=null;
  if(cat.vy>=0)for(const p of L.platforms){
   if(p.state===2)continue;
   if(cat.x+17>p.x&&cat.x-17<p.x+p.w&&prevBottom<=p.y+10&&cat.y+22>=p.y&&cat.y+22<=p.y+34)
    if(!landed||p.y<landed.y)landed=p;
  }
  if(landed){
   if(landed.type==='goal')return 'goal';
   cat.y=landed.y-22;cat.vy=0;cat.grounded=true;cat.coyote=0.11;cat.jumps=0;cat.standing=landed;
   if(!wasGrounded)this.burst(cat.x,cat.y+22,'#ffffff',5);
   if(landed.type==='crumble'&&landed.crumbleFrame!==this.frameCount){landed.crumbleFrame=this.frameCount;landed.timer+=dt;
    if(landed.timer>0.55){landed.state=2;cat.grounded=false;cat.standing=null;this.burst(landed.x+landed.w/2,landed.y+8,'#c98a5a',12);}}
  }else{if(wasGrounded)cat.coyote=0.11;cat.standing=null;}
  return null;
 }
 collect(cat,isP2){
  for(const it of this.level.items){
   if(it.taken)continue;
   let dx=cat.x-it.x,dy=cat.y-it.y;const d2=dx*dx+dy*dy;
   if(cat.magnet>0&&it.type==='coin'&&d2<32400&&d2>100){
    const d=Math.sqrt(d2);it.x+=dx/d*5.4;it.y+=dy/d*5.4;dx=cat.x-it.x;dy=cat.y-it.y;
   }
   if(dx*dx+dy*dy<1250){
    it.taken=true;
    if(it.type==='fish'){if(!isP2){this.fish++;this.bumpStat('fish');}this.score+=150;sfx.fish();this.burst(it.x,it.y,'#2a9db8',14);}
    else if(it.type==='rocket'){cat.rocket=1.15;cat.hurt=Math.max(cat.hurt,1.3);sfx.power();this.burst(it.x,it.y,'#ff5d8f',18);this.setFlash('🚀 Roket!');}
    else if(it.type==='magnet'){cat.magnet=8;sfx.power();this.burst(it.x,it.y,'#c084fc',16);this.setFlash('🧲 Magnet koin 8 detik!');}
    else{if(!isP2){this.coins++;this.bumpStat('coins');}this.score+=50;sfx.coin();this.burst(it.x,it.y,'#f2b544',10);}
   }
  }
 }
 hazardsFor(cat,isP2){
  if(cat.hurt>0||cat.rocket>0)return;
  for(const hz of this.level.hazards)
   if(cat.x+14>hz.x&&cat.x-14<hz.x+hz.w&&cat.y+20>hz.y&&cat.y-18<hz.y+hz.h){this.damage('Kena duri!',cat,isP2);return;}
  for(const dog of this.level.dogs||[]){
   if(dog.stun>0)continue;
   if(Math.abs(cat.x-dog.x)<34&&Math.abs(cat.y-(dog.y-16))<34){
    if(cat.vy>120&&cat.y<dog.y-24){
     dog.stun=3;cat.vy=-720;cat.jumps=1;this.score+=100;sfx.bark();
     if(!isP2)this.bumpStat('dogs');
     this.burst(dog.x,dog.y-20,'#f2b544',14);this.setFlash('🐶 Anjing pingsan! +100');
    }else{sfx.bark();this.damage('Digigit anjing penjaga!',cat,isP2);return;}
   }
  }
 }
 update(dt){
  this.time+=dt;this.frameCount=(this.frameCount||0)+1;
  if(this.flashT>0){this.flashT-=dt;if(this.flashT<=0)this.flash=null;}
  this.particles=this.particles.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;return p.life>0;});
  this.shake=Math.max(0,this.shake-dt*2.4);
  if(this.theme==='newyear'){
   this.fwTimer-=dt;
   if(this.fwTimer<=0){this.fwTimer=0.35+Math.random()*0.65;this.launchFirework();}
   for(const f of this.fireworks){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=130*dt;}
   this.fireworks=this.fireworks.filter(f=>f.life>0);
   if(Math.random()<dt*7)this.confetti.push({x:Math.random()*W,y:-8,vy:45+Math.random()*55,vx:(Math.random()-0.5)*30,rot:Math.random()*6.28,color:['#f2b544','#db2777','#38bdf8','#a3e635','#c084fc'][Math.floor(Math.random()*5)]});
   for(const p of this.confetti){p.y+=p.vy*dt;p.x+=p.vx*dt+Math.sin(this.time*3+p.rot)*22*dt;p.rot+=dt*4;}
   this.confetti=this.confetti.filter(p=>p.y<H+12);
  }
  if(this.state!=='playing')return;
  this.elapsed+=dt;const L=this.level;
  for(const p of L.platforms)if(p.type==='moving'&&p!==this.cat.standing&&p!==this.cat2.standing)
   p.x=p.baseX+Math.sin(this.time*1.25+p.phase)*p.range;
  for(const dog of L.dogs||[]){
   dog.stun=Math.max(0,dog.stun-dt);
   if(dog.stun<=0){dog.x+=dog.dir*dog.speed*dt;
    if(dog.x>dog.baseX+dog.range*2||dog.x<dog.baseX)dog.dir*=-1;
    dog.x=clamp(dog.x,dog.baseX,dog.baseX+dog.range*2);}
  }
  const r1=this.stepCat(this.cat,this.input(),this.held(),dt);
  if(r1==='goal'){this.mode==='race'?this.raceWin(1):this.win();return;}
  this.collect(this.cat,false);this.hazardsFor(this.cat,false);
  if(this.state!=='playing')return;
  if(this.mode==='race'){
   this.raceTime-=dt;
   const r2=this.stepCat(this.cat2,this.input2(),this.held2(),dt);
   if(r2==='goal'){this.raceWin(2);return;}
   this.collect(this.cat2,true);this.hazardsFor(this.cat2,true);
   if(this.raceTime<=0){this.raceWin(this.cat.y<=this.cat2.y?1:2);return;}
   const leadY=Math.min(this.cat.y,this.cat2.y);
   for(const cat of [this.cat,this.cat2])if(cat.y>leadY+760){
    const safe=L.platforms.filter(p=>p.state!==2&&p.type!=='goal'&&p.y>leadY+80&&p.y<leadY+420).sort((a,b)=>a.y-b.y)[0];
    if(safe){cat.x=safe.x+safe.w/2;cat.y=safe.y-34;cat.vx=0;cat.vy=0;cat.hurt=1.2;}
   }
  }
  for(const p of L.platforms)if(p.type==='crumble'&&p.state!==2&&p!==this.cat.standing&&p!==this.cat2.standing)
   p.timer=Math.max(0,p.timer-dt*0.5);
  const focusY=this.mode==='race'?Math.min(this.cat.y,this.cat2.y):this.cat.y;
  this.camY+=(focusY-430-this.camY)*Math.min(1,dt*7);
  this.camY=Math.min(this.camY,-500);
  if(this.mode==='endless')this.extendEndless();
  if(this.cat.y>this.camY+H+70)this.damage('Jatuh!',this.cat,false);
  if(this.state!=='playing')return;
  this.score=Math.max(this.score,Math.floor(clamp(-this.cat.y,0,999999)/12)+this.coins*50+this.fish*150);
  if(-this.cat.y>this.missions.stats.height){
   const prevBucket=Math.floor((this.missions.stats.height||0)/100);
   this.missions.stats.height=Math.floor(-this.cat.y);
   if(Math.floor(this.missions.stats.height/100)!==prevBucket)this.saveMissions();
  }
  this.hud();
 }
 damage(why,cat=this.cat,isP2=false){
  if(this.state!=='playing'||cat.hurt>0)return;
  sfx.hurt();this.shake=1;this.burst(cat.x,cat.y,'#e85d75',16);
  if(this.mode!=='race'&&!isP2){
   this.lives--;
   if(this.lives<=0){this.state='over';this.saveScore();this.saveBest();sfx.lose();this.hud();return;}
  }
  const safe=this.level.platforms.filter(p=>p.state!==2&&p.type!=='goal'&&p.y>cat.y-40).sort((a,b)=>a.y-b.y)[0]
   ||this.level.platforms.find(p=>p.type!=='goal')||this.level.platforms[0];
  cat.x=safe.x+safe.w/2;cat.y=safe.y-34;cat.vx=0;cat.vy=0;cat.hurt=1.4;cat.jumps=0;cat.rocket=0;
  if(!isP2)this.camY=Math.min(-500,cat.y-430);
  this.setFlash(why);this.hud();
 }
 win(){
  this.state='win';this.score+=500+this.lives*100;sfx.win();
  if(this.theme==='newyear')for(let i=0;i<5;i++)this.launchFirework();
  this.bumpStat('wins');this.saveScore();this.saveBest();
  this.unlocked=Math.max(this.unlocked,Math.min(3,this.levelIndex+1));
  localStorage.setItem('jumpcat_unlocked',String(this.unlocked));this.hud();
 }
 raceWin(w){
  this.winner=w;this.state='racewin';sfx.win();this.saveScore();this.saveBest();
  if(this.theme==='newyear')for(let i=0;i<5;i++)this.launchFirework();
  this.hud();
 }
 saveScore(){
  this.scores.push({score:this.score,mode:this.mode,level:this.levelIndex+1,date:new Date().toLocaleDateString('id-ID')});
  this.scores=this.scores.sort((a,b)=>b.score-a.score).slice(0,10);
  localStorage.setItem('jumpcat_scores',JSON.stringify(this.scores));
 }
 saveBest(){if(this.score>this.best){this.best=this.score;localStorage.setItem('jumpcat_best',String(this.best));}}
 launchFirework(){
  const cx=40+Math.random()*(W-80),cy=70+Math.random()*230;
  const color=['#f2b544','#ff5d8f','#38bdf8','#a3e635','#c084fc','#ffffff'][Math.floor(Math.random()*6)];
  for(let i=0;i<26;i++){const a=i/26*6.28,s=65+Math.random()*95;
   this.fireworks.push({x:cx,y:cy,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1.15+Math.random()*0.7,color,r:1.8+Math.random()*1.8});}
 }
 burst(x,y,color,n){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=50+Math.random()*150;this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,life:0.45+Math.random()*0.35,color,r:2+Math.random()*3});}}
 ring(x,y){for(let i=0;i<12;i++){const a=i/12*6.28;this.particles.push({x:x+Math.cos(a)*18,y,vx:Math.cos(a)*90,vy:Math.sin(a)*25,life:0.35,color:'#0e7c86',r:2.5});}}
 frame(ts){
  const dt=Math.min(0.033,(ts-this.last)/1000||0.016);this.last=ts;
  this.fps=this.fps*0.92+(1/Math.max(dt,0.001))*0.08;
  this.update(dt);this.draw();
  requestAnimationFrame(t=>this.frame(t));
 }
 draw(){
  const c=this.ctx,L=this.level,cat=this.cat,ny=this.theme==='newyear';
  const grad=c.createLinearGradient(0,0,0,H);
  if(ny){grad.addColorStop(0,'#070b24');grad.addColorStop(0.55,'#1b1440');grad.addColorStop(1,'#3b1650');}
  else{grad.addColorStop(0,L.sky[0]);grad.addColorStop(0.55,L.sky[1]);grad.addColorStop(1,L.sky[2]);}
  c.fillStyle=grad;c.fillRect(0,0,W,H);
  c.fillStyle=this.levelIndex>=2||ny?'#fff3cf':'#fff8dc';
  c.beginPath();c.arc(352,86,34,0,6.29);c.fill();
  if(this.levelIndex>=2||ny){c.fillStyle=ny?'#1b1440':L.sky[0];c.beginPath();c.arc(366,76,29,0,6.29);c.fill();}
  c.fillStyle=ny?'rgba(180,170,230,.28)':'rgba(255,255,255,.72)';
  for(let i=0;i<7;i++){
   const cx=((i*97+this.time*(4+i))%(W+130))-65,cy=70+((i*113-this.camY*0.16)%620+620)%620;
   c.beginPath();c.ellipse(cx,cy,38,15,0,0,6.29);c.ellipse(cx+24,cy+3,28,12,0,0,6.29);c.fill();
  }
  if(ny){
   c.fillStyle='#fff';
   for(let i=0;i<70;i++){c.globalAlpha=0.35+0.6*Math.abs(Math.sin(this.time*1.6+i));c.fillRect((i*61)%W,(i*97)%H,2,2);}
   c.globalAlpha=1;
   for(const f of this.fireworks){c.globalAlpha=Math.min(1,f.life*1.6);c.fillStyle=f.color;c.beginPath();c.arc(f.x,f.y,f.r,0,6.29);c.fill();}
   c.globalAlpha=1;
   c.fillStyle='rgba(11,16,38,.72)';c.beginPath();c.roundRect(118,58,184,34,17);c.fill();
   c.strokeStyle='#f2b544';c.lineWidth=1.6;c.stroke();
   c.fillStyle='#f2b544';c.font='900 17px system-ui';c.textAlign='center';c.fillText('🎆 2027 🎆',210,81);
   for(const p of this.confetti){c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.fillStyle=p.color;c.fillRect(-3,-1.6,6,3.2);c.restore();}
  }
  c.fillStyle='rgba(38,50,56,.16)';
  for(let i=0;i<6;i++){const bh=90+((i*53)%90);c.fillRect(i*78-10,H-bh+((this.camY*0.08)%40),64,bh);}
  c.save();
  if(this.shake>0)c.translate((Math.random()-0.5)*8*this.shake,(Math.random()-0.5)*8*this.shake);
  c.translate(0,-this.camY);
  for(const p of L.platforms){
   if(p.y<this.camY-60||p.y>this.camY+H+60||p.state===2)continue;
   c.save();c.translate(p.type==='crumble'&&p.timer>0.15?(Math.random()-0.5)*3:0,0);
   if(p.type==='goal'){
    c.fillStyle=L.roof;c.fillRect(p.x,p.y,p.w,18);
    c.fillStyle=L.accent;c.beginPath();c.moveTo(p.x-8,p.y);c.lineTo(p.x+p.w/2,p.y-34);c.lineTo(p.x+p.w+8,p.y);c.closePath();c.fill();
    c.fillStyle='#fff';c.font='700 15px system-ui';c.textAlign='center';
    c.fillText(ny?'🎆 WARUNG IKAN 2027':'WARUNG IKAN',p.x+p.w/2,p.y-8);
    drawFish(c,p.x+p.w/2,p.y-58+Math.sin(this.time*3)*4,1.5,'#f2b544');
   }else{
    c.fillStyle=p.type==='crumble'?'#c98a5a':L.roof;
    c.beginPath();c.roundRect(p.x,p.y,p.w,p.h,7);c.fill();
    c.fillStyle=p.type==='moving'?L.accent:'rgba(255,255,255,.34)';
    c.beginPath();c.roundRect(p.x,p.y,p.w,6,3);c.fill();
    c.fillStyle='rgba(0,0,0,.18)';
    for(let x=p.x+12;x<p.x+p.w-6;x+=22)c.fillRect(x,p.y+9,10,3);
    if(p.type==='moving'){c.fillStyle='#fff';c.font='700 11px system-ui';c.textAlign='center';c.fillText('◀ ▶',p.x+p.w/2,p.y+13);}
    if(ny){const cols=['#f2b544','#ff5d8f','#38bdf8','#a3e635'];
     for(let x=p.x+8,i=0;x<p.x+p.w-4;x+=16,i++){c.fillStyle=cols[i%4];c.globalAlpha=0.55+0.45*Math.sin(this.time*5+i*1.3+p.y);c.beginPath();c.arc(x,p.y+15,2.6,0,6.29);c.fill();}
     c.globalAlpha=1;}
   }
   c.restore();
  }
  c.fillStyle='#263238';
  for(const hz of L.hazards){
   if(hz.y<this.camY-40||hz.y>this.camY+H+40)continue;
   for(let i=0;i<3;i++){c.beginPath();c.moveTo(hz.x+i*8,hz.y+hz.h);c.lineTo(hz.x+i*8+4,hz.y);c.lineTo(hz.x+i*8+8,hz.y+hz.h);c.closePath();c.fill();}
  }
  for(const dog of L.dogs||[]){
   if(dog.y<this.camY-60||dog.y>this.camY+H+60)continue;
   drawDog(c,dog.x,dog.y,dog.dir,this.time+dog.phase,dog.stun);
  }
  for(const it of L.items){
   if(it.taken||it.y<this.camY-50||it.y>this.camY+H+50)continue;
   const bob=Math.sin(this.time*3.4+it.bob)*4;
   if(it.type==='fish')drawFish(c,it.x,it.y+bob,0.95);
   else if(it.type==='rocket'||it.type==='magnet'){
    c.fillStyle=it.type==='rocket'?'#ff5d8f':'#7c3aed';
    c.beginPath();c.arc(it.x,it.y+bob,15,0,6.29);c.fill();
    c.strokeStyle='#f2b544';c.lineWidth=2.5;c.stroke();
    c.font='15px system-ui';c.textAlign='center';c.fillText(it.type==='rocket'?'🚀':'🧲',it.x,it.y+bob+5);
   }else{
    c.fillStyle='#f2b544';c.beginPath();c.arc(it.x,it.y+bob,10,0,6.29);c.fill();
    c.strokeStyle='#c9821e';c.lineWidth=2;c.stroke();
    c.fillStyle='#8a5a12';c.font='900 11px system-ui';c.textAlign='center';c.fillText('¢',it.x,it.y+bob+4);
   }
  }
  for(const p of this.particles){c.globalAlpha=Math.min(1,p.life*2);c.fillStyle=p.color;c.beginPath();c.arc(p.x,p.y,p.r,0,6.29);c.fill();}
  c.globalAlpha=1;
  const drawOne=(ct,skin,label)=>{
   if(ct.magnet>0){c.strokeStyle='rgba(192,132,252,.55)';c.lineWidth=2;
    c.beginPath();c.arc(ct.x,ct.y,34+Math.sin(this.time*6)*4,0,6.29);c.stroke();}
   drawCat(c,ct.x,ct.y,ct.dir,ct.vx,ct.vy,this.time,ct.grounded,ct.hurt>0,ny,skin);
   if(label){c.fillStyle='#fff';c.font='900 12px system-ui';c.textAlign='center';c.fillText(label,ct.x,ct.y-58);}
  };
  drawOne(cat,this.skin,this.mode==='race'?'P1':null);
  if(this.mode==='race')drawOne(this.cat2,SKINS.find(s=>s.id!==this.skinId)||SKINS[2],'P2');
  c.restore();
  if(this.flash&&this.state==='playing'){
   c.fillStyle='rgba(38,50,56,.82)';c.beginPath();c.roundRect(90,100,240,38,19);c.fill();
   c.fillStyle='#fff';c.font='700 15px system-ui';c.textAlign='center';c.fillText(this.flash,210,124);
  }
 }
}
export { LEVELS, SKINS };
