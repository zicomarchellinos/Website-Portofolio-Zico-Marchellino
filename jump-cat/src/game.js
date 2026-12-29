import { LEVELS, buildLevel } from './levels.js';
import { drawCat, drawFish } from './cat.js';
import { sfx } from './audio.js';

export const W=420,H=720;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export class Game{
 constructor(canvas,onHud){
  this.c=canvas;this.ctx=canvas.getContext('2d');this.onHud=onHud;
  this.keys={};this.touch={left:false,right:false,jump:false};
  this.state='menu';this.levelIndex=0;this.time=0;this.last=0;this.fps=60;
  this.best=Number(localStorage.getItem('jumpcat_best')||0);
  this.theme=localStorage.getItem('jumpcat_theme')||'newyear';
  this.fireworks=[];this.confetti=[];this.fwTimer=0.4;
  this.unlocked=Number(localStorage.getItem('jumpcat_unlocked')||0);
  this.loadLevel(0);this.resetRun();
 }
 loadLevel(i){this.levelIndex=i;this.level=buildLevel(i);}
 resetRun(){
  this.cat={x:210,y:-34,vx:0,vy:0,dir:1,grounded:false,coyote:0,buffer:0,jumps:0,hurt:0,standing:null};
  this.camY=-560;this.score=0;this.coins=0;this.fish=0;this.lives=3;this.elapsed=0;this.particles=[];this.shake=0;
  this.level=buildLevel(this.levelIndex);
 }
 start(i=this.levelIndex){this.loadLevel(i);this.resetRun();this.state='playing';sfx.meow();this.hud();}
 hud(){this.onHud({state:this.state,level:this.levelIndex+1,levelName:this.level.name,score:this.score,coins:this.coins,fish:this.fish,lives:this.lives,best:this.best,progress:clamp(-this.cat.y/this.level.height,0,1),time:this.elapsed,jumps:this.cat.jumps,grounded:this.cat.grounded});}
 pressJump(){if(this.state==='playing'){this.cat.buffer=0.13;this.touch.jump=true;}}
 pressDoubleJump(){ // tombol JUMP 2x eksplisit
  if(this.state!=='playing')return;
  this.touch.jump=true;
  if(this.cat.grounded||this.cat.coyote>0){this.cat.buffer=0.13;this.cat.wantDouble=true;}
  else if(this.cat.jumps<2){this.cat.buffer=0.13;this.cat.doubleNow=true;}
 }
 setTheme(t){this.theme=t;localStorage.setItem('jumpcat_theme',t);if(t!=='newyear'){this.fireworks=[];this.confetti=[];}}
 releaseJump(){this.touch.jump=false;if(this.cat.vy<-360)this.cat.vy=-360;}
 input(){
  const left=this.keys.ArrowLeft||this.keys.KeyA||this.touch.left;
  const right=this.keys.ArrowRight||this.keys.KeyD||this.touch.right;
  return (right?1:0)-(left?1:0);
 }
 update(dt){
  this.time+=dt;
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
  this.elapsed+=dt;
  const cat=this.cat,L=this.level,move=this.input();
  const accel=cat.grounded?2600:1700,max=265;
  if(move){cat.vx=clamp(cat.vx+move*accel*dt,-max,max);cat.dir=move;}
  else cat.vx*=Math.pow(cat.grounded?0.0001:0.12,dt);
  if(Math.abs(cat.vx)<2&&!move)cat.vx=0;
  cat.coyote-=dt;cat.buffer-=dt;cat.hurt-=dt;
  if(cat.wantDouble&&cat.jumps===1&&!cat.grounded){cat.doubleTimer=(cat.doubleTimer||0)-dt;if(cat.doubleTimer<=0){cat.buffer=0.13;cat.wantDouble=false;}}
  if(cat.buffer>0&&(cat.grounded||cat.coyote>0)){
   cat.vy=-880;cat.grounded=false;cat.coyote=0;cat.buffer=0;cat.jumps=1;cat.standing=null;sfx.jump();this.burst(cat.x,cat.y+22,'#fff3df',7);
   if(cat.wantDouble)cat.doubleTimer=0.2;
  }else if(cat.buffer>0&&(cat.jumps===1||cat.doubleNow)){
   cat.vy=-790;cat.buffer=0;cat.jumps=2;cat.doubleNow=false;sfx.double();this.ring(cat.x,cat.y+18);
   if(this.theme==='newyear')this.burst(cat.x,cat.y-6,'#f2b544',10);
  }
  const held=this.keys.Space||this.keys.ArrowUp||this.keys.KeyW||this.touch.jump;
  let g=cat.vy<0?(held?1750:2550):2850;
  if(held&&Math.abs(cat.vy)<150)g*=0.55;
  cat.vy=Math.min(980,cat.vy+g*dt);
  const prevY=cat.y,prevBottom=prevY+22;
  // platform bergerak membawa kucing
  if(cat.standing&&cat.standing.type==='moving'){
   const p=cat.standing,old=p.x;p.x=p.baseX+Math.sin(this.time*1.25+p.phase)*p.range;cat.x+=p.x-old;
  }
  for(const p of L.platforms)if(p.type==='moving'&&p!==cat.standing)p.x=p.baseX+Math.sin(this.time*1.25+p.phase)*p.range;
  cat.x=clamp(cat.x+cat.vx*dt,24,W-24);
  cat.y+=cat.vy*dt;
  const wasGrounded=cat.grounded;cat.grounded=false;let landed=null;
  if(cat.vy>=0){
   for(const p of L.platforms){
    if(p.state===2)continue;
    if(cat.x+17>p.x&&cat.x-17<p.x+p.w&&prevBottom<=p.y+10&&cat.y+22>=p.y&&cat.y+22<=p.y+34){
     if(!landed||p.y<landed.y)landed=p;
    }
   }
  }
  if(landed){
   if(landed.type==='goal'){this.win();return;}
   cat.y=landed.y-22;cat.vy=0;cat.grounded=true;cat.coyote=0.11;cat.jumps=0;cat.standing=landed;
   if(!wasGrounded)this.burst(cat.x,cat.y+22,'#ffffff',5);
   if(landed.type==='crumble'){
    landed.timer+=dt;
    if(landed.timer>0.55){landed.state=2;cat.grounded=false;cat.standing=null;this.burst(landed.x+landed.w/2,landed.y+8,'#c98a5a',12);}
   }
  }else{
   if(wasGrounded)cat.coyote=0.11;
   cat.standing=null;
  }
  for(const p of L.platforms)if(p.type==='crumble'&&p.state!==2&&p!==landed)p.timer=Math.max(0,p.timer-dt*0.5);
  // item
  for(const it of L.items){
   if(it.taken)continue;
   const dx=cat.x-it.x,dy=cat.y-it.y;
   if(dx*dx+dy*dy<1250){
    it.taken=true;
    if(it.type==='fish'){this.fish++;this.score+=150;sfx.fish();this.burst(it.x,it.y,'#2a9db8',14);}
    else{this.coins++;this.score+=50;sfx.coin();this.burst(it.x,it.y,'#f2b544',10);}
   }
  }
  // duri
  if(cat.hurt<=0)for(const hz of L.hazards){
   if(cat.x+14>hz.x&&cat.x-14<hz.x+hz.w&&cat.y+20>hz.y&&cat.y-18<hz.y+hz.h){this.damage('Kena duri!');break;}
  }
  // kamera hanya naik mengikuti, boleh turun sedikit
  const target=cat.y-430;
  this.camY+=(target-this.camY)*Math.min(1,dt*7);
  this.camY=Math.min(this.camY,-500);
  if(cat.y>this.camY+H+70)this.damage('Jatuh!');
  this.score=Math.max(this.score,Math.floor(clamp(-cat.y,0,L.height)/12)+this.coins*50+this.fish*150);
  this.particles=this.particles.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;return p.life>0;});
  this.shake=Math.max(0,this.shake-dt*2.4);
  this.hud();
 }
 damage(why){
  if(this.state!=='playing')return;
  this.lives--;sfx.hurt();this.shake=1;this.burst(this.cat.x,this.cat.y,'#e85d75',16);
  if(this.lives<=0){this.state='over';this.saveBest();sfx.lose();this.hud();return;}
  // respawn di platform aman terdekat di bawah posisi tertinggi
  const safe=this.level.platforms.filter(p=>p.state!==2&&p.y>this.cat.y-40).sort((a,b)=>a.y-b.y)[0]||this.level.platforms[0];
  this.cat.x=safe.x+safe.w/2;this.cat.y=safe.y-34;this.cat.vx=0;this.cat.vy=0;this.cat.hurt=1.4;this.cat.jumps=0;
  this.camY=Math.min(-500,this.cat.y-430);this.flash=why;this.hud();
 }
 win(){
  this.state='win';this.score+=500+this.lives*100;sfx.win();if(this.theme==='newyear')for(let i=0;i<5;i++)this.launchFirework();this.saveBest();
  this.unlocked=Math.max(this.unlocked,Math.min(2,this.levelIndex+1));
  localStorage.setItem('jumpcat_unlocked',String(this.unlocked));this.hud();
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
  const c=this.ctx,L=this.level,cat=this.cat;
  const ny=this.theme==='newyear';
  const grad=c.createLinearGradient(0,0,0,H);
  if(ny){grad.addColorStop(0,'#070b24');grad.addColorStop(0.55,'#1b1440');grad.addColorStop(1,'#3b1650');}
  else{grad.addColorStop(0,L.sky[0]);grad.addColorStop(0.55,L.sky[1]);grad.addColorStop(1,L.sky[2]);}
  c.fillStyle=grad;c.fillRect(0,0,W,H);
  // matahari/bulan + awan parallax
  c.fillStyle=this.levelIndex===2?'#fff3cf':'#fff8dc';
  c.beginPath();c.arc(352,86,34,0,6.29);c.fill();
  if(this.levelIndex===2){c.fillStyle=L.sky[0];c.beginPath();c.arc(366,76,29,0,6.29);c.fill();}
  c.fillStyle=ny?'rgba(180,170,230,.28)':'rgba(255,255,255,.72)';
  for(let i=0;i<7;i++){
   const cx=((i*97+this.time*(4+i))%(W+130))-65;
   const cy=70+((i*113-this.camY*0.16)%620+620)%620;
   c.beginPath();c.ellipse(cx,cy,38,15,0,0,6.29);c.ellipse(cx+24,cy+3,28,12,0,0,6.29);c.fill();
  }
  if(ny){
   c.fillStyle='#fff';
   for(let i=0;i<70;i++){const sx=(i*61)%W,sy=(i*97)%H;c.globalAlpha=0.35+0.6*Math.abs(Math.sin(this.time*1.6+i));c.fillRect(sx,sy,2,2);}
   c.globalAlpha=1;
   for(const f of this.fireworks){c.globalAlpha=Math.min(1,f.life*1.6);c.fillStyle=f.color;c.beginPath();c.arc(f.x,f.y,f.r,0,6.29);c.fill();}
   c.globalAlpha=1;
   // banner 2027
   c.fillStyle='rgba(11,16,38,.72)';c.beginPath();c.roundRect(118,58,184,34,17);c.fill();
   c.strokeStyle='#f2b544';c.lineWidth=1.6;c.stroke();
   c.fillStyle='#f2b544';c.font='900 17px system-ui';c.textAlign='center';
   c.fillText('🎆 2027 🎆',210,81);
   for(const p of this.confetti){c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.fillStyle=p.color;c.fillRect(-3,-1.6,6,3.2);c.restore();}
  }
  // siluet atap jauh
  c.fillStyle='rgba(38,50,56,.16)';
  for(let i=0;i<6;i++){const bx=i*78-10,bh=90+((i*53)%90);c.fillRect(bx,H-bh+((this.camY*0.08)%40),64,bh);}
  c.save();
  if(this.shake>0)c.translate((Math.random()-0.5)*8*this.shake,(Math.random()-0.5)*8*this.shake);
  c.translate(0,-this.camY);
  // platform
  for(const p of L.platforms){
   if(p.y<this.camY-60||p.y>this.camY+H+60||p.state===2)continue;
   const shakeX=p.type==='crumble'&&p.timer>0.15?(Math.random()-0.5)*3:0;
   c.save();c.translate(shakeX,0);
   if(p.type==='goal'){
    c.fillStyle=L.roof;c.fillRect(p.x,p.y,p.w,18);
    c.fillStyle=L.accent;c.beginPath();c.moveTo(p.x-8,p.y);c.lineTo(p.x+p.w/2,p.y-34);c.lineTo(p.x+p.w+8,p.y);c.closePath();c.fill();
    c.fillStyle='#fff';c.font='700 15px system-ui';c.textAlign='center';c.fillText(ny?'🎆 WARUNG IKAN 2027':'WARUNG IKAN',p.x+p.w/2,p.y-8);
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
  // duri
  c.fillStyle='#263238';
  for(const hz of L.hazards){
   if(hz.y<this.camY-40||hz.y>this.camY+H+40)continue;
   for(let i=0;i<3;i++){c.beginPath();c.moveTo(hz.x+i*8,hz.y+hz.h);c.lineTo(hz.x+i*8+4,hz.y);c.lineTo(hz.x+i*8+8,hz.y+hz.h);c.closePath();c.fill();}
  }
  // item
  for(const it of L.items){
   if(it.taken||it.y<this.camY-50||it.y>this.camY+H+50)continue;
   const bob=Math.sin(this.time*3.4+it.bob)*4;
   if(it.type==='fish')drawFish(c,it.x,it.y+bob,0.95);
   else{
    c.fillStyle='#f2b544';c.beginPath();c.arc(it.x,it.y+bob,10,0,6.29);c.fill();
    c.strokeStyle='#c9821e';c.lineWidth=2;c.stroke();
    c.fillStyle='#8a5a12';c.font='900 11px system-ui';c.textAlign='center';c.fillText('¢',it.x,it.y+bob+4);
   }
  }
  for(const p of this.particles){c.globalAlpha=Math.min(1,p.life*2);c.fillStyle=p.color;c.beginPath();c.arc(p.x,p.y,p.r,0,6.29);c.fill();}
  c.globalAlpha=1;
  drawCat(c,cat.x,cat.y,cat.dir,cat.vx,cat.vy,this.time,cat.grounded,cat.hurt>0,ny);
  c.restore();
  if(this.flash&&this.state==='playing'){
   c.fillStyle='rgba(38,50,56,.82)';c.beginPath();c.roundRect(120,92,180,38,19);c.fill();
   c.fillStyle='#fff';c.font='700 16px system-ui';c.textAlign='center';c.fillText(this.flash,210,116);
   if(this.cat.hurt<0.7)this.flash=null;
  }
 }
}
export { LEVELS };
