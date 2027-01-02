import { MAP, MAP2, ITEMS, BATTERIES, WARDROBES, MIRROR, POOL, GATE, START, STAIRS, WAYPOINTS, WINDOWS, FURNITURE, roomName, solid } from './map.js';
import { VillaAudio } from './audio.js';
import { createVillaScene } from './scene3d.js';

const $ = id => document.getElementById(id);
const canvas = $('game');
if(new URLSearchParams(location.search).get('about')) $('aboutPanel')?.classList.remove('hidden');
const audio = new VillaAudio();
const SETTINGS = Object.assign({sound:true,volume:.9,sens:1,fullscreen:true},
  JSON.parse(localStorage.getItem('villaSettings')||'{}'));
function saveSettings(){ localStorage.setItem('villaSettings',JSON.stringify(SETTINGS)); }
audio.setVolume(SETTINGS.volume); audio.setMuted(!SETTINGS.sound);
let W=innerWidth,H=innerHeight;
function resize(){ W=innerWidth; H=innerHeight; villa3d?.resize(); }
addEventListener('resize',resize);
if(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0||'ontouchstart' in window) document.body.classList.add('touch');
addEventListener('orientationchange',()=>{resize();setTimeout(resize,120);setTimeout(resize,400);});
visualViewport?.addEventListener('resize',resize);

// ---------- state ----------
const S = {px:12.5,py:17.2,pa:-Math.PI/2,pitch:0,floor:1,ghostFloor:1,ghost:{x:12.5,y:7.5,state:'patrol',phase:0},items:[],batts:[],doors:new Set(),light:true,battery:100,crouch:false,jumpY:0,shake:0,mode:'menu'};
let villa3d=null;
function reset(){
  S.mode='menu'; S.t=0; S.clockMin=23*60; // 23:00 -> 03:00 = 240 menit game
  S.px=START.x; S.py=START.y; S.pa=START.a; S.pitch=0;
  S.stamina=100; S.battery=100; S.light=true; S.hidden=false; S.sprint=false;
  S.items=ITEMS.map(i=>({...i,got:false}));
  S.batts=BATTERIES.map(b=>({...b,got:false}));
  S.doors=new Set(); S.doorScareDone=false; S.mirrorScareDone=false; S.poolScareDone=false;
  S.ghost={x:12.5,y:7.5,wp:0,state:'patrol',loseT:0,phase:Math.random()*9};
  S.stepAcc=0; S.whisperT=18; S.heartT=0; S.shake=0; S.msg=''; S.msgT=0; S.endKind=null;
  S.joy={x:0,y:0}; S.keys={}; S.floor=1; S.ghostFloor=1; S.ghostStairT=0; S.jumpY=0; S.jumpV=0; S.crouch=false;
  updateHUD();
}
const mapRows1 = MAP.map(r=>r.split('')), mapRows2 = MAP2.map(r=>r.split(''));
const curMap=()=>S.floor===2?mapRows2:mapRows1;
function tile(x,y,floor=S.floor){ const rows=floor===2?mapRows2:mapRows1;
  const gx=Math.floor(x),gy=Math.floor(y);
  if(gy<0||gy>=rows.length||gx<0||gx>=rows[0].length) return '#';
  const ch=rows[gy][gx];
  if(ch==='D' && S.doors.has(gx+','+gy)) return '.';
  return ch; }
function blocked(x,y){ return solid(tile(x,y)) || tile(x,y)==='D'; }
function moveActor(a,dx,dy,r=.28){
  if(!blocked(a.x+dx+Math.sign(dx)*r,a.y) && !blocked(a.x+dx+Math.sign(dx)*r,a.y-r*.7) && !blocked(a.x+dx+Math.sign(dx)*r,a.y+r*.7)) a.x+=dx;
  if(!blocked(a.x,a.y+dy+Math.sign(dy)*r) && !blocked(a.x-r*.7,a.y+dy+Math.sign(dy)*r) && !blocked(a.x+r*.7,a.y+dy+Math.sign(dy)*r)) a.y+=dy;
}
function los(x1,y1,x2,y2,floor=S.floor){ const d=Math.hypot(x2-x1,y2-y1), n=Math.ceil(d*8);
  for(let i=1;i<n;i++){ const t=i/n; const c=tile(x1+(x2-x1)*t,y1+(y2-y1)*t,floor); if(solid(c)||c==='D') return false; }
  return true; }
const dist=(x1,y1,x2,y2)=>Math.hypot(x2-x1,y2-y1);

// ---------- HUD / pesan ----------
function clockStr(){ const m=Math.floor(S.clockMin)%(24*60);
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); }
let hudCache={};
function setText(id,v){ if(hudCache[id]!==v){hudCache[id]=v;$(id).textContent=v;} }
function updateHUD(force){ const now=performance.now();
  if(!force && now-(hudCache.t||0)<160) return; hudCache.t=now;
  setText('clock',clockStr());
  for(const it of S.items) $('it-'+it.id).className=it.got?'got':'';
  const sw=Math.round(S.stamina)+'%', bw=Math.round(S.battery)+'%';
  if(hudCache.sw!==sw){hudCache.sw=sw;$('stamBar').style.width=sw;}
  if(hudCache.bw!==bw){hudCache.bw=bw;$('battBar').style.width=bw;}
  $('battBar').style.background=S.battery<25?'#ff6b5e':'#ffd76a';
  const n=S.items.filter(i=>i.got).length;
  setText('objective', n<3 ? `${roomName(S.floor,S.px,S.py)} · Benda ritual ${n}/3 — sebelum 03.00`
    : 'Segel terbuka! Pergi ke gerbang selatan dan buka sebelum 03.00');
  $('btnLight').classList.toggle('on',S.light);
  $('btnSprint').classList.toggle('on',S.sprint);
  $('btnHide').classList.toggle('on',S.hidden);
}
function showPrompt(t){ const p=$('prompt'); if(t){p.textContent=t;p.classList.remove('hidden');} else p.classList.add('hidden'); }

// ---------- jumpscare ----------
let scareTimer=null;
function jumpscare(){ if(S.mode!=='play') return;
  $('jumpscare').classList.remove('hidden'); audio.scream(); S.shake=1;
  clearTimeout(scareTimer); scareTimer=setTimeout(()=>$('jumpscare').classList.add('hidden'),850); }

// ---------- interaksi ----------
function nearestInteract(){
  if(S.hidden) return {label:'Keluar dari lemari', act:()=>toggleHide()};
  for(const it of S.items) if(!it.got && it.floor===S.floor && dist(S.px,S.py,it.x,it.y)<1.15)
    return {label:`Ambil ${it.ico} ${it.name}`, act:()=>{ it.got=true; audio.pickup();
      S.msg=`${it.ico} ${it.name} didapat! (${S.items.filter(i=>i.got).length}/3)`; S.msgT=3;
      if(S.items.every(i=>i.got)) { S.msg='Segel gerbang terbuka! Lari ke gerbang selatan!'; audio.gate(); }
      updateHUD(); }};
  for(const b of S.batts) if(S.floor===1 && !b.got && dist(S.px,S.py,b.x,b.y)<1.05)
    return {label:'Ambil 🔋 baterai', act:()=>{ b.got=true; S.battery=Math.min(100,S.battery+45); audio.battery(); S.msg='🔋 Baterai +45'; S.msgT=2; updateHUD(); }};
  // pintu di depan
  const fx=S.px+Math.cos(S.pa)*.95, fy=S.py+Math.sin(S.pa)*.95;
  if(tile(fx,fy)==='D') return {label:'Buka pintu 🚪', act:()=>{
    S.doors.add(Math.floor(fx)+','+Math.floor(fy)); audio.creak();
    if(!S.doorScareDone && Math.random()<.55){ S.doorScareDone=true; setTimeout(jumpscare,260); }
  }};
  if(S.floor===1 && dist(S.px,S.py,GATE.x,GATE.y)<1.7 && Math.cos(Math.atan2(GATE.y-S.py,GATE.x-S.px)-S.pa)>.25) return {label: S.items.every(i=>i.got)?'Buka gerbang! 🔓':'Gerbang tersegel 🔒 (butuh 3 benda ritual)',
    act:()=>{ if(S.items.every(i=>i.got)) endGame('escape'); else { audio.creak(); S.msg='Segel menolak. Kumpulkan tiga benda ritual dulu.'; S.msgT=3; } }};
  if(dist(S.px,S.py,STAIRS.x,STAIRS.y)<1.35) return {label:S.floor===1?'Naik tangga ke Lantai 2 🪜':'Turun tangga ke Lantai 1 🪜',
    act:()=>{ S.floor=S.floor===1?2:1; S.px=STAIRS.x-1.2; S.py=STAIRS.y; audio.creak();
      S.msg=S.floor===2?'🪜 Lantai 2 — kamar utama, balkon…':'🪜 Lantai 1'; S.msgT=2.5;
      S.ghostStairT=7; updateHUD(); }};
  for(const w of WARDROBES) if(S.floor===1 && dist(S.px,S.py,w.x,w.y)<1.25)
    return {label:'Bersembunyi di lemari 🚪', act:()=>toggleHide()};
  return null;
}
function toggleHide(){ S.hidden=!S.hidden; $('hideOverlay').classList.toggle('hidden',!S.hidden);
  if(S.hidden && S.ghost.state==='chase'){ S.ghost.state='search'; S.ghost.loseT=4; }
  updateHUD(); }
function interact(){ const n=nearestInteract(); if(n) n.act(); }

// ---------- akhir game ----------
function endGame(kind){ if(S.mode==='end') return; S.mode='end'; S.endKind=kind;
  document.exitPointerLock?.();
  const n=S.items.filter(i=>i.got).length;
  const data={
    escape:{ico:'🌅',title:'Kamu Lolos!',text:'Gerbang terbuka sebelum pukul 03.00. Di belakangmu, villa kembali sunyi… untuk malam ini.',reward:15000},
    caught:{ico:'👻',title:'Tertangkap!',text:'Tangan dingin menyentuh bahumu. Villa tidak melepaskan tamunya.',reward:n*2000},
    time:{ico:'🕰️',title:'Pukul 03.00',text:'Lonceng berdentang tiga kali. Segel mengunci selamanya, dan kamu menjadi bagian dari villa.',reward:n*2000},
  }[kind];
  $('endIco').textContent=data.ico; $('endTitle').textContent=data.title; $('endText').textContent=data.text;
  $('endStats').textContent=`Benda ritual ${n}/3 · Waktu ${clockStr()} · Reward Chainly Games Rp${data.reward.toLocaleString('id-ID')}`;
  try{ const k='nyelipRaceProfile', p=JSON.parse(localStorage.getItem(k)||'{}');
    p.wallet=(p.wallet||0)+data.reward; localStorage.setItem(k,JSON.stringify(p)); }catch{}
  if(kind==='escape') audio.gate(); else audio.scream();
  $('hud').classList.add('hidden'); $('endScreen').classList.remove('hidden');
}

// ---------- update ----------
function update(dt){
  if(S.mode!=='play') return;
  S.t+=dt; S.clockMin+=dt*(240/360); // 6 menit nyata = 23.00→03.00
  if(S.clockMin>=27*60){ endGame('time'); return; }
  if(S.msgT>0) S.msgT-=dt;
  // gerak pemain
  let mx=0,my=0;
  const k=S.keys;
  if(k.w||k.arrowup) my+=1; if(k.s||k.arrowdown) my-=1;
  if(k.a) mx-=1; if(k.d) mx+=1;
  if(k.arrowleft) S.pa-=2.2*dt; if(k.arrowright) S.pa+=2.2*dt;
  mx+=S.joy.x; my+=-S.joy.y;
  const mag=Math.hypot(mx,my);
  const wantSprint=(S.sprint||k.shift)&&mag>.1&&!S.hidden;
  if(wantSprint&&S.stamina>1){ S.stamina=Math.max(0,S.stamina-26*dt); }
  else S.stamina=Math.min(100,S.stamina+15*dt);
  const speed=(wantSprint&&S.stamina>1?3.7:2.25)*(S.crouch?.5:1);
  if(mag>.08&&!S.hidden){
    const nx=mx/Math.max(1,mag), ny=my/Math.max(1,mag);
    const ca=Math.cos(S.pa), sa=Math.sin(S.pa);
    const dx=(ca*ny - sa*nx)*speed*dt, dy=(sa*ny + ca*nx)*speed*dt;
    const a={x:S.px,y:S.py}; moveActor(a,dx,dy); S.px=a.x; S.py=a.y;
    S.stepAcc+=Math.hypot(dx,dy);
    if(S.stepAcc>(wantSprint?.85:.62)){ S.stepAcc=0; audio.step(wantSprint); }
  }
  if(S.jumpV!==0||S.jumpY>0){ S.jumpY+=S.jumpV*dt; S.jumpV-=9.5*dt;
    if(S.jumpY<=0){ S.jumpY=0; S.jumpV=0; audio.step(true); } }
  // baterai
  if(S.light){ S.battery=Math.max(0,S.battery-dt*(100/270)); if(S.battery<=0){S.light=false;S.msg='🔦 Baterai habis! Cari baterai cadangan.';S.msgT=3;} }
  // pemicu jumpscare cermin & kolam
  if(S.floor===1 && !S.mirrorScareDone && dist(S.px,S.py,MIRROR.x,MIRROR.y)<1.6 && los(S.px,S.py,MIRROR.x,MIRROR.y)){
    S.mirrorScareDone=true; jumpscare(); }
  if(S.floor===1 && !S.poolScareDone && dist(S.px,S.py,POOL.x,POOL.y)<2.1){
    S.poolScareDone=true; setTimeout(jumpscare,400); }
  // bisikan acak
  S.whisperT-=dt; if(S.whisperT<=0){ S.whisperT=16+Math.random()*22; audio.whisper(); }
  // ----- hantu AI -----
  const g=S.ghost; g.phase+=dt*3;
  const gd=dist(g.x,g.y,S.px,S.py);
  if(S.ghostFloor!==S.floor){ S.ghostStairT-=dt; if(S.ghostStairT<=0){ S.ghostFloor=S.floor; S.ghost.x=STAIRS.x; S.ghost.y=STAIRS.y; audio.whisper(); } }
  const canSee=S.ghostFloor===S.floor && !S.hidden && gd<(S.crouch?3.4:7.5) && los(g.x,g.y,S.px,S.py) && (S.light||gd<3.2);
  if(canSee) g.state='chase';
  let tx,ty,sp;
  if(g.state==='chase'){ tx=S.px; ty=S.py; sp=2.62;
    if(S.hidden||gd>10){ g.state='search'; g.loseT=4; } }
  else if(g.state==='search'){ tx=S.px; ty=S.py; sp=1.7; g.loseT-=dt;
    if(g.loseT<=0) g.state='patrol'; }
  else { const wp=WAYPOINTS[g.wp]; tx=wp.x; ty=wp.y; sp=1.25;
    if(dist(g.x,g.y,tx,ty)<.5) g.wp=(g.wp+1)%WAYPOINTS.length; }
  const ga=Math.atan2(ty-g.y,tx-g.x);
  const before={x:g.x,y:g.y};
  moveActor(g,Math.cos(ga)*sp*dt,Math.sin(ga)*sp*dt,.3);
  if(Math.hypot(g.x-before.x,g.y-before.y)<sp*dt*.25){ // tersangkut: geser menyamping / ganti waypoint
    moveActor(g,Math.cos(ga+Math.PI/2)*sp*dt,Math.sin(ga+Math.PI/2)*sp*dt,.3);
    if(g.state==='patrol') g.wp=(g.wp+1)%WAYPOINTS.length;
    if(g.state==='chase'&&gd>1.2){ /* hantu menembus pintu tertutup perlahan */ g.x+=Math.cos(ga)*sp*.55*dt; g.y+=Math.sin(ga)*sp*.55*dt; }
  }
  // detak jantung makin cepat saat dekat
  if(S.ghostFloor===S.floor && gd<6){ S.heartT-=dt; if(S.heartT<=0){ S.heartT=.45+gd*.11; audio.heartbeat(1-gd/6); } }
  if(S.ghostFloor===S.floor && !S.hidden && gd<.62){ jumpscare(); setTimeout(()=>endGame('caught'),700); S.mode='scare'; return; }
  if(S.shake>0) S.shake=Math.max(0,S.shake-dt*1.6);
  S.promptT=(S.promptT||0)-dt;
  if(S.promptT<=0){ S.promptT=.12; const n=nearestInteract();
    showPrompt(S.msgT>0?S.msg:(n?n.label:null)); }
  updateHUD();
}

// ---------- render true 3D (Three.js) ----------
function render(dt){ villa3d?.render(dt); }

// ---------- loop ----------
let last=performance.now(), menuSkip=false;
function loop(now){ requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-last)/1000); last=now;
  if(S.mode==='play'||S.mode==='scare') update(dt);
  if(S.mode==='menu'){ menuSkip=!menuSkip; if(menuSkip) return; }
  render(dt); drawMinimap(dt);
}

// ---------- kontrol ----------
addEventListener('keydown',e=>{ const key=e.key.toLowerCase(); S.keys[key]=true;
  if(key==='shift') S.keys.shift=true;
  if(S.mode==='play'){ if(key==='e') interact();
    if(key==='f') toggleLight(); if(key==='c') toggleHideNear();
    if(key===' ') doJump(); if(key==='control') toggleCrouch();
    if(key==='escape'||key==='p') pauseGame(); }
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key)) e.preventDefault();
});
addEventListener('keyup',e=>{ const key=e.key.toLowerCase(); S.keys[key]=false; if(key==='shift') S.keys.shift=false; });
function toggleLight(){ if(S.battery<=0&&!S.light){S.msg='🔦 Baterai habis!';S.msgT=2;return;} S.light=!S.light; updateHUD(); }
function toggleHideNear(){ if(S.hidden){toggleHide();return;}
  for(const w of WARDROBES) if(dist(S.px,S.py,w.x,w.y)<1.4){toggleHide();return;}
  S.msg='Tidak ada lemari di dekat sini.'; S.msgT=2; }
// mouse: klik canvas = pointer lock, gerak = lihat
canvas.addEventListener('click',()=>{ if(S.mode==='play'&&matchMedia('(pointer:fine)').matches) canvas.requestPointerLock?.(); });
addEventListener('mousemove',e=>{ if(document.pointerLockElement===canvas&&S.mode==='play'){
  S.pa+=e.movementX*.0023*SETTINGS.sens; S.pitch=Math.max(-.32,Math.min(.32,S.pitch-e.movementY*.0016*SETTINGS.sens)); }});
// sentuh: joystick + swipe lihat
const joy=$('joy'), knob=$('joyKnob'); let joyId=null, lookId=null, lookLast=null;
joy.addEventListener('touchstart',e=>{ e.preventDefault(); joyId=e.changedTouches[0].identifier; joyMove(e.changedTouches[0]); },{passive:false});
addEventListener('touchmove',e=>{ for(const t of e.changedTouches){
  if(t.identifier===joyId) joyMove(t);
  else if(t.identifier===lookId&&lookLast){ S.pa+=(t.clientX-lookLast.x)*.005*SETTINGS.sens;
    S.pitch=Math.max(-.32,Math.min(.32,S.pitch-(t.clientY-lookLast.y)*.003*SETTINGS.sens)); lookLast={x:t.clientX,y:t.clientY}; }
}},{passive:true});
addEventListener('touchend',e=>{ for(const t of e.changedTouches){
  if(t.identifier===joyId){joyId=null;S.joy={x:0,y:0};knob.style.transform='translate(-50%,-50%)';}
  if(t.identifier===lookId){lookId=null;lookLast=null;} }});
function joyMove(t){ const r=joy.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
  let dx=(t.clientX-cx)/(r.width/2), dy=(t.clientY-cy)/(r.height/2);
  const m=Math.hypot(dx,dy); if(m>1){dx/=m;dy/=m;}
  S.joy={x:dx,y:dy}; knob.style.transform=`translate(calc(-50% + ${dx*36}px),calc(-50% + ${dy*36}px))`; }
canvas.addEventListener('touchstart',e=>{ for(const t of e.changedTouches){
  if(t.clientX>W*.38&&lookId===null){ lookId=t.identifier; lookLast={x:t.clientX,y:t.clientY}; } }},{passive:true});
function bindBtn(id,fn){ const el=$(id);
  el.addEventListener('touchstart',e=>{e.preventDefault();fn();},{passive:false});
  el.addEventListener('click',e=>{e.preventDefault();fn();}); }
function doJump(){ if(S.mode!=='play'||S.hidden||S.jumpY>0) return;
  if(S.stamina<8){S.msg='Stamina habis!';S.msgT=1.5;return;}
  S.stamina-=8; S.jumpV=3.4; S.crouch=false; updateHUD(); }
function toggleCrouch(){ S.crouch=!S.crouch; $('btnCrouch').classList.toggle('on',S.crouch); updateHUD(); }
bindBtn('btnInteract',interact);
bindBtn('btnJump',doJump);
bindBtn('btnCrouch',toggleCrouch);
bindBtn('btnLight',toggleLight);
bindBtn('btnHide',toggleHideNear);
bindBtn('btnSprint',()=>{ S.sprint=!S.sprint; updateHUD(); });

// ---------- minimap ringan (gambar ulang 5x/detik, dinding pre-render) ----------
const mm=$('minimap'), mmCtx=mm.getContext('2d');
const mmBase={};
function mmPrerender(floor){ const rows=floor===2?MAP2:MAP, W=rows[0].length, H=rows.length;
  const cv=document.createElement('canvas'); cv.width=mm.width; cv.height=mm.height;
  const g=cv.getContext('2d'), sx=mm.width/W, sy=mm.height/H;
  g.fillStyle='rgba(10,14,24,.9)'; g.fillRect(0,0,mm.width,mm.height);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){ const ch=rows[y][x];
    if(ch==='#'){ g.fillStyle='#3d4a63'; g.fillRect(x*sx,y*sy,sx+.5,sy+.5); }
    else if(ch==='P'){ g.fillStyle='#1b7f74'; g.fillRect(x*sx,y*sy,sx+.5,sy+.5); }
    else if(ch==='D'){ g.fillStyle='#8a6a3a'; g.fillRect(x*sx,y*sy,sx+.5,sy+.5); } }
  mmBase[floor]=cv; }
mmPrerender(1); mmPrerender(2);
let mmT=0, mmOn=localStorage.getItem('villaMap')!=='0';
mm.classList.toggle('hidden',!mmOn);
function drawMinimap(dt){ if(!mmOn||S.mode==='menu') return;
  mmT-=dt; if(mmT>0) return; mmT=.2;
  const rows=S.floor===2?MAP2:MAP, sx=mm.width/rows[0].length, sy=mm.height/rows.length;
  mmCtx.drawImage(mmBase[S.floor],0,0);
  const dot=(x,y,color,r)=>{ mmCtx.fillStyle=color; mmCtx.beginPath(); mmCtx.arc(x*sx,y*sy,r,0,7); mmCtx.fill(); };
  dot(STAIRS.x,STAIRS.y,'#9fd8ff',3);
  if(S.floor===1) dot(GATE.x,GATE.y,'#57e389',3.5);
  for(const it of S.items) if(!it.got&&it.floor===S.floor) dot(it.x,it.y,'#ffd76a',3.5);
  if(S.ghostFloor===S.floor) dot(S.ghost.x,S.ghost.y,'#ff3b2f',3.5);
  // pemain: panah arah hadap
  mmCtx.save(); mmCtx.translate(S.px*sx,S.py*sy); mmCtx.rotate(S.pa);
  mmCtx.fillStyle='#fff'; mmCtx.beginPath(); mmCtx.moveTo(6,0); mmCtx.lineTo(-4,-4); mmCtx.lineTo(-4,4); mmCtx.closePath(); mmCtx.fill();
  mmCtx.restore();
  mmCtx.fillStyle='#fff'; mmCtx.font='bold 10px sans-serif';
  mmCtx.fillText('Lt '+S.floor,4,12);
}
$('mapBtn').addEventListener('click',()=>{ mmOn=!mmOn; mm.classList.toggle('hidden',!mmOn);
  localStorage.setItem('villaMap',mmOn?'1':'0'); mmT=0; });
addEventListener('keydown',e=>{ if(e.key.toLowerCase()==='m') $('mapBtn').click(); });

// ---------- fullscreen ----------
async function goFullscreen(){ try{ const el=document.documentElement;
  if(!document.fullscreenElement&&el.requestFullscreen) await el.requestFullscreen({navigationUI:'hide'}).catch(()=>el.requestFullscreen());
  if(screen.orientation?.lock) await screen.orientation.lock('landscape').catch(()=>{});
}catch{} resize(); }
const fsBtn=document.createElement('button'); fsBtn.id='fsBtn'; fsBtn.textContent='⛶'; fsBtn.title='Fullscreen';
fsBtn.setAttribute('aria-label','Fullscreen');
fsBtn.style.cssText='position:absolute;top:calc(60px + env(safe-area-inset-top));right:10px;width:44px;height:44px;border-radius:50%;border:1px solid rgba(232,228,216,.3);background:rgba(10,12,20,.72);color:#fff;font-size:20px;z-index:25;pointer-events:auto';
document.getElementById('app').appendChild(fsBtn);
fsBtn.addEventListener('click',()=>{ if(document.fullscreenElement) document.exitFullscreen?.(); else goFullscreen(); });
document.addEventListener('fullscreenchange',()=>{resize();setTimeout(resize,120);setTimeout(resize,400);});

// ---------- alur ----------
function startGame(){ reset(); S.mode='play'; audio.ensure();
  $('menu').classList.add('hidden'); $('endScreen').classList.add('hidden');
  $('pauseScreen').classList.add('hidden'); $('hud').classList.remove('hidden');
  if(SETTINGS.fullscreen) goFullscreen(); updateHUD(); }
function pauseGame(){ if(S.mode!=='play')return; S.mode='pause'; $('pauseScreen').classList.remove('hidden'); document.exitPointerLock?.(); }
$('startBtn').addEventListener('click',startGame);
$('againBtn').addEventListener('click',startGame);
$('restartBtn').addEventListener('click',startGame);
$('resumeBtn').addEventListener('click',()=>{ S.mode='play'; $('pauseScreen').classList.add('hidden'); });
$('pauseBtn').addEventListener('click',pauseGame);
$('muteBtn').addEventListener('click',()=>{ audio.ensure(); SETTINGS.sound=!SETTINGS.sound;
  audio.setMuted(!SETTINGS.sound); saveSettings(); syncSettingsUI(); });

villa3d=createVillaScene(canvas,S);
function syncQualityBtns(){ const q=villa3d.getQuality();
  for(const id of ['qualityBtn','qualityBtn2']){ const el=$(id); if(el) el.textContent='⚙️ Kualitas: '+(q==='rendah'?'Rendah (ringan)':'Sedang'); } }
function toggleQuality(){ villa3d.setQuality(villa3d.getQuality()==='rendah'?'sedang':'rendah'); syncQualityBtns(); syncSettingsUI(); }
function syncSettingsUI(){ const q=villa3d.getQuality();
  $('qRendah')?.classList.toggle('on',q==='rendah'); $('qSedang')?.classList.toggle('on',q==='sedang');
  $('soundOn')?.classList.toggle('on',SETTINGS.sound); $('soundOff')?.classList.toggle('on',!SETTINGS.sound);
  $('fsOn')?.classList.toggle('on',SETTINGS.fullscreen); $('fsOff')?.classList.toggle('on',!SETTINGS.fullscreen);
  $('mmOnBtn')?.classList.toggle('on',mmOn); $('mmOffBtn')?.classList.toggle('on',!mmOn);
  if($('volRange')) $('volRange').value=Math.round(SETTINGS.volume*100);
  if($('sensRange')) $('sensRange').value=Math.round(SETTINGS.sens*100);
  $('muteBtn').textContent=SETTINGS.sound?'🔊':'🔇'; }
$('settingsBtn')?.addEventListener('click',()=>{ $('aboutPanel')?.classList.add('hidden'); $('settingsPanel').classList.toggle('hidden'); syncSettingsUI(); });
$('aboutBtn')?.addEventListener('click',()=>{ $('settingsPanel')?.classList.add('hidden'); $('aboutPanel')?.classList.toggle('hidden'); });
$('qRendah')?.addEventListener('click',()=>{ villa3d.setQuality('rendah'); syncQualityBtns(); syncSettingsUI(); });
$('qSedang')?.addEventListener('click',()=>{ villa3d.setQuality('sedang'); syncQualityBtns(); syncSettingsUI(); });
$('soundOn')?.addEventListener('click',()=>{ SETTINGS.sound=true; audio.ensure(); audio.setMuted(false); saveSettings(); syncSettingsUI(); });
$('soundOff')?.addEventListener('click',()=>{ SETTINGS.sound=false; audio.setMuted(true); saveSettings(); syncSettingsUI(); });
$('volRange')?.addEventListener('input',e=>{ SETTINGS.volume=e.target.value/100; audio.setVolume(SETTINGS.volume); saveSettings(); });
$('sensRange')?.addEventListener('input',e=>{ SETTINGS.sens=e.target.value/100; saveSettings(); });
$('fsOn')?.addEventListener('click',()=>{ SETTINGS.fullscreen=true; saveSettings(); syncSettingsUI(); goFullscreen(); });
$('fsOff')?.addEventListener('click',()=>{ SETTINGS.fullscreen=false; saveSettings(); syncSettingsUI();
  if(document.fullscreenElement) document.exitFullscreen?.(); });
$('mmOnBtn')?.addEventListener('click',()=>{ if(!mmOn) $('mapBtn').click(); syncSettingsUI(); });
$('mmOffBtn')?.addEventListener('click',()=>{ if(mmOn) $('mapBtn').click(); syncSettingsUI(); });
syncSettingsUI();
$('qualityBtn')?.addEventListener('click',toggleQuality);
$('qualityBtn2')?.addEventListener('click',toggleQuality);
syncQualityBtns();
reset(); S.mode='menu'; resize();
window.__villa={version:'2.2.0-blood-spirit',stats:()=>villa3d.stats(),setQuality:q=>{villa3d.setQuality(q);syncQualityBtns();},S,startGame,interact,endGame,jumpscare,toggleHide,
  teleport:(x,y,a)=>{S.px=x;S.py=y;if(a!==undefined)S.pa=a;},
  giveAll:()=>{S.items.forEach(i=>i.got=true);updateHUD();}};
requestAnimationFrame(loop);

// Hook screenshot/QA: ?shot=hallway|pool|billiard|bedroom|gate|ghost|lobby
const shotPos={lobby:[13,16.4,-Math.PI/2,1],pool:[17.2,3.5,Math.PI,1],billiard:[4.5,15.2,-Math.PI/2,1],
 bedroom:[7.9,4.6,Math.PI,2],hallway:[10.6,11.5,0,2],gate:[13,16.4,Math.PI/2,1],ghost:[13,13.5,-Math.PI/2,1],scare:[13,13.5,-Math.PI/2,1]};
const shot=new URLSearchParams(location.search).get('shot');
if(shot&&shotPos[shot]){ startGame(); const [x,y,a,fl]=shotPos[shot];
  S.floor=fl; S.px=x; S.py=y; S.pa=a; S.ghost.x=20; S.ghost.y=17;
  if(shot==='ghost'){ S.ghost.x=13; S.ghost.y=10.8; S.ghost.state='chase'; }
  if(shot==='scare'){ setTimeout(()=>{ jumpscare(); setInterval(()=>$('jumpscare').classList.remove('hidden'),200); },350); } }
