import { MAP, MAP2, ITEMS, BATTERIES, WARDROBES, MIRROR, POOL, GATE, START, STAIRS, WAYPOINTS, WINDOWS, FURNITURE, roomName, solid } from './map.js';
import { VillaAudio } from './audio.js';
import { ASSET_DATA } from './assets-data.js';

const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const audio = new VillaAudio();
let W=0,H=0,DPR=1;
function resize(){ DPR=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight;
  canvas.width=W*DPR; canvas.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0); }
addEventListener('resize',resize); resize();
// Asset rumah CC0 (GitHub zuujis-cc0: Poly Haven/ambientCG) — lihat assets/LICENSES.md
const TEX={};
for(const n of ['wall','brick','floor','door','window','gate','pool','pooltiles','sofa','bed','coffeetable','cabinet','shelf','rockingchair','dining','mirror','statue','catstatue','planter','tree','plant','irongate']){
  const im=new Image(); im.src=ASSET_DATA[n]||`assets/${n}.jpg`; TEX[n]=im; }
const billiardImg=new Image(); billiardImg.src=ASSET_DATA.billiard; TEX.billiard=billiardImg;
const texReady=im=>im&&im.complete&&im.naturalWidth>0;

// ---------- state ----------
const S = {};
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
function updateHUD(){ $('clock').textContent=clockStr();
  for(const it of S.items) $('it-'+it.id).className=it.got?'got':'';
  $('stamBar').style.width=S.stamina+'%'; $('battBar').style.width=S.battery+'%';
  $('battBar').style.background=S.battery<25?'#ff6b5e':'#ffd76a';
  const n=S.items.filter(i=>i.got).length;
  $('objective').textContent = n<3 ? `${roomName(S.floor,S.px,S.py)} · Benda ritual ${n}/3 — sebelum 03.00`
    : 'Segel terbuka! Pergi ke gerbang selatan dan buka sebelum 03.00';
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
  const n=nearestInteract();
  showPrompt(S.msgT>0?S.msg:(n?n.label:null));
  updateHUD();
}

// ---------- render raycasting ----------
const WALL_COLORS={ '#':[112,84,66], D:[122,72,36], G:[60,52,48], P:[16,92,72] }; // villa Bali: dinding hangat, kolam hijau
function render(){
  const horizon=H/2+S.pitch*H+(S.jumpY*H*.55)+(S.crouch?H*.09:0);
  const sky=ctx.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,'#070b18'); sky.addColorStop(1,'#141a2e');
  ctx.fillStyle=sky; ctx.fillRect(0,0,W,horizon);
  const fl=ctx.createLinearGradient(0,horizon,0,H);
  fl.addColorStop(0,'#171310'); fl.addColorStop(1,'#060504');
  ctx.fillStyle=fl; ctx.fillRect(0,horizon,W,H-horizon);
  // lantai kayu asset CC0: strip perspektif mengikuti gerak pemain
  if(texReady(TEX.floor)){ const fh=H-horizon;
    for(let y=0;y<fh;y+=3){ const t=y/fh, v=((S.py*0.7+1/(t+.06)*.14)%1+1)%1;
      ctx.globalAlpha=.16+.5*t; ctx.drawImage(TEX.floor,0,v*255,256,2, -((S.px*37)%128), horizon+y, W+256, 3); }
    ctx.globalAlpha=1; }
  // bulan & hujan ringan di area terbuka (selalu digambar samar di langit)
  ctx.fillStyle='rgba(240,238,220,.9)'; ctx.beginPath(); ctx.arc(W*.82,H*.14,26,0,7); ctx.fill();
  ctx.fillStyle='rgba(7,11,24,.85)'; ctx.beginPath(); ctx.arc(W*.82+12,H*.14-6,22,0,7); ctx.fill();
  const FOV=1.15, cols=Math.ceil(W/3), zbuf=new Float32Array(cols);
  const flicker = S.light && S.battery<25 ? (Math.random()<.25?.35:1) : 1;
  const gd=dist(S.ghost.x,S.ghost.y,S.px,S.py);
  const ghostFlicker = gd<3.5 && Math.random()<.3 ? .4 : 1;
  for(let i=0;i<cols;i++){
    const camX=(i/cols)*2-1, ang=S.pa+camX*FOV/2;
    const dx=Math.cos(ang), dy=Math.sin(ang);
    let gx=Math.floor(S.px), gy=Math.floor(S.py);
    const stepX=dx>0?1:-1, stepY=dy>0?1:-1;
    const ddx=Math.abs(1/(dx||1e-9)), ddy=Math.abs(1/(dy||1e-9));
    let sdx=(dx>0?(gx+1-S.px):(S.px-gx))*ddx, sdy=(dy>0?(gy+1-S.py):(S.py-gy))*ddy;
    let side=0, ch='#', guard=0;
    while(guard++<64){ if(sdx<sdy){sdx+=ddx;gx+=stepX;side=0;} else {sdy+=ddy;gy+=stepY;side=1;}
      ch=tile(gx+.5,gy+.5); if(solid(ch)||ch==='D') break; }
    const d=Math.max(.05,(side===0?sdx-ddx:sdy-ddy)*Math.cos(camX*FOV/2));
    zbuf[i]=d;
    const wh=H*1.05/d, y0=horizon-wh/2;
    const base=WALL_COLORS[ch]||WALL_COLORS['#'];
    const lightR=S.light?9.5*flicker*ghostFlicker:2.6;
    const bright=Math.max(.04,Math.min(1,lightR/(d*d*.34+d))) * (side?0.72:1);
    const hitX=S.px+dx*(side===0?sdx-ddx:sdy-ddy), hitY=S.py+dy*(side===0?sdx-ddx:sdy-ddy);
    const u=((side===0?hitY:hitX)%1+1)%1;
    const isWindow=ch==='#'&&WINDOWS[S.floor].has(gx+','+gy);
    let tex = ch==='D'?TEX.door : ch==='G'?TEX.gate : ch==='P'?TEX.pool : isWindow?TEX.window
      : (S.floor===1&&gy>=15?TEX.brick:TEX.wall);
    if(ch==='P'){ // kolam renang nyata: dinding rendah, ubin tepi, air refleksi beriak
      const ph=wh*.40, py=horizon+wh/2-ph;
      if(texReady(TEX.pooltiles)){ ctx.drawImage(TEX.pooltiles,u*255,0,2,256,i*3,py,3,ph*.22); }
      if(texReady(tex)){ const shimmer=Math.sin(S.t*2.2+u*14)*6;
        ctx.drawImage(tex,((u*255+shimmer)%256+256)%256,0,2,256,i*3,py+ph*.22,3,ph*.78); }
      ctx.fillStyle=`rgba(0,10,14,${1-bright*.85})`; ctx.fillRect(i*3,py,3,ph);
      ctx.fillStyle=`rgba(190,255,240,${.55*bright})`; ctx.fillRect(i*3,py,3,Math.max(1.5,ph*.045)); // garis ubin tepi berkilau
      ctx.fillStyle=`rgba(255,160,70,${.20*bright*(0.6+0.4*Math.sin(S.t*3+u*20))})`;
      ctx.fillRect(i*3,py+ph*.35,3,ph*.16); // refleksi lampu oranye di air
    } else if(texReady(tex)){
      ctx.drawImage(tex,u*255,0,2,256,i*3,y0,3,wh);
      ctx.fillStyle=`rgba(2,2,8,${1-bright})`; ctx.fillRect(i*3,y0,3,wh);
      if(isWindow){ ctx.fillStyle=`rgba(255,150,55,${.16*bright})`; ctx.fillRect(i*3,y0,3,wh); } // cahaya jendela
    } else {
      ctx.fillStyle=`rgb(${base[0]*bright|0},${base[1]*bright|0},${base[2]*bright|0})`;
      ctx.fillRect(i*3,y0,3,wh);
    }
  }
  // sprite: benda, baterai, lemari, cermin, hantu
  const sprites=[];
  for(const it of S.items) if(!it.got && it.floor===S.floor) sprites.push({x:it.x,y:it.y,ico:it.ico,size:.55,glow:'#ffd76a',bob:true});
  for(const b of S.batts) if(S.floor===1 && !b.got) sprites.push({x:b.x,y:b.y,ico:'🔋',size:.4,glow:'#9fe870'});
  for(const w of WARDROBES) if(S.floor===1) sprites.push({x:w.x,y:w.y,img:'cabinet',size:1.1});
  if(S.floor===1) sprites.push({x:MIRROR.x,y:MIRROR.y,img:'mirror',size:1.05,glow:'#bcd8ff'});
  sprites.push({x:STAIRS.x,y:STAIRS.y,ico:'🪜',size:1.05,glow:'#ffd76a'});
  // furniture asset rumah CC0 per ruangan (sofa, meja makan, billiard, bed, patung, pohon…)
  for(const f of FURNITURE) if(f.floor===S.floor) sprites.push({x:f.x,y:f.y,img:f.img,size:f.size});
  for(const d of (S.floor===1?[{x:11.5,y:1.5,ico:'🏮',size:.5,glow:'#ff9a3c'},{x:17.5,y:1.5,ico:'🏮',size:.5,glow:'#ff5a3c'},
    {x:6.5,y:16.5,ico:'⛩️',size:1.2,glow:'#ff9a3c'},{x:4.5,y:11.5,ico:'🏮',size:.5,glow:'#ff5a3c'}]:[]))
    sprites.push(d);
  if(S.floor===1) sprites.push({x:POOL.x,y:POOL.y,ico:'🏊',size:.8});
  if(S.floor===1) sprites.push({x:GATE.x,y:GATE.y,ico:S.items.every(i=>i.got)?'🔓':'🔒',size:.8,glow:'#ffd76a'});
  if(S.ghostFloor===S.floor) sprites.push({x:S.ghost.x,y:S.ghost.y,ico:'👻',size:1.15,ghost:true});
  sprites.sort((a,b)=>dist(S.px,S.py,b.x,b.y)-dist(S.px,S.py,a.x,a.y));
  for(const s of sprites){
    const dx=s.x-S.px, dy=s.y-S.py, d=Math.hypot(dx,dy);
    let rel=Math.atan2(dy,dx)-S.pa;
    while(rel>Math.PI)rel-=2*Math.PI; while(rel<-Math.PI)rel+=2*Math.PI;
    if(Math.abs(rel)>FOV*.75||d<.2) continue;
    const sx=(0.5+rel/FOV)*W, col=Math.floor(sx/3);
    if(col>=0&&col<cols&&zbuf[col]<d-.25) continue;
    let size=H*s.size/Math.max(.4,d);
    const bob=s.bob?Math.sin(S.t*3+s.x)*size*.05:(s.ghost?Math.sin(S.ghost.phase)*size*.06:0);
    const sy=horizon+size*.42+bob;
    const lightR=S.light?8:2.4, bright=Math.max(.12,Math.min(1,lightR/(d*d*.5+d)));
    ctx.save(); ctx.globalAlpha=s.ghost?Math.min(1,bright+.25):bright;
    if(s.glow){ ctx.shadowColor=s.glow; ctx.shadowBlur=24*bright; }
    if(s.ghost){ ctx.shadowColor='#cfe8ff'; ctx.shadowBlur=34; }
    if(s.img&&texReady(TEX[s.img])){ const im=TEX[s.img]; size*=.62; const iw=size*(im.naturalWidth/im.naturalHeight);
      ctx.drawImage(im,sx-iw/2,sy-size,iw,size);
      ctx.fillStyle=`rgba(2,2,8,${(1-bright)*.55})`; ctx.fillRect(sx-iw/2,sy-size,iw,size);
    } else { ctx.font=`${size}px serif`; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
      ctx.fillText(s.ico,sx,sy); }
    ctx.restore();
  }
  // kabut melayang + pendaran lampu oranye/merah khas villa Bali malam
  for(let i=0;i<5;i++){ const fy=H*(.38+i*.13)+Math.sin(S.t*.4+i*1.7)*14;
    const fog=ctx.createLinearGradient(0,fy-30,0,fy+30);
    fog.addColorStop(0,'rgba(220,225,235,0)'); fog.addColorStop(.5,'rgba(220,225,235,.10)'); fog.addColorStop(1,'rgba(220,225,235,0)');
    ctx.fillStyle=fog; ctx.fillRect(0,fy-30,W,60); }
  const poolGlow=ctx.createRadialGradient(W/2,H*.72,10,W/2,H*.72,H*.75);
  poolGlow.addColorStop(0,'rgba(255,122,40,.10)'); poolGlow.addColorStop(.55,'rgba(200,40,30,.05)'); poolGlow.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=poolGlow; ctx.fillRect(0,0,W,H);
  // hujan
  ctx.strokeStyle='rgba(170,200,255,.20)'; ctx.lineWidth=1; ctx.beginPath();
  for(let i=0;i<46;i++){ const x=((i*97+S.t*420)%W), y=((i*61+S.t*760)%H);
    ctx.moveTo(x,y); ctx.lineTo(x-4,y+13); }
  ctx.stroke();
  // kegelapan + kerucut senter
  const dark=ctx.createRadialGradient(W/2,H/2,H*.12,W/2,H/2,H*(S.light?.78:.34));
  dark.addColorStop(0,'rgba(0,0,0,0)');
  dark.addColorStop(1,S.light?'rgba(0,0,0,.82)':'rgba(0,0,0,.97)');
  ctx.fillStyle=dark; ctx.fillRect(0,0,W,H);
  if(S.shake>0){ ctx.fillStyle=`rgba(120,0,0,${S.shake*.28})`; ctx.fillRect(0,0,W,H); }
  if(gd<3&&!S.hidden){ ctx.fillStyle=`rgba(140,0,0,${(3-gd)*.07*(0.7+0.3*Math.sin(S.t*9))})`; ctx.fillRect(0,0,W,H); }
}

// ---------- loop ----------
let last=performance.now();
function loop(now){ requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-last)/1000); last=now;
  if(S.mode==='play'||S.mode==='scare') update(dt);
  if(S.mode!=='menu') render();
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
  S.pa+=e.movementX*.0023; S.pitch=Math.max(-.32,Math.min(.32,S.pitch-e.movementY*.0016)); }});
// sentuh: joystick + swipe lihat
const joy=$('joy'), knob=$('joyKnob'); let joyId=null, lookId=null, lookLast=null;
joy.addEventListener('touchstart',e=>{ e.preventDefault(); joyId=e.changedTouches[0].identifier; joyMove(e.changedTouches[0]); },{passive:false});
addEventListener('touchmove',e=>{ for(const t of e.changedTouches){
  if(t.identifier===joyId) joyMove(t);
  else if(t.identifier===lookId&&lookLast){ S.pa+=(t.clientX-lookLast.x)*.005;
    S.pitch=Math.max(-.32,Math.min(.32,S.pitch-(t.clientY-lookLast.y)*.003)); lookLast={x:t.clientX,y:t.clientY}; }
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
document.addEventListener('fullscreenchange',resize);

// ---------- alur ----------
function startGame(){ reset(); S.mode='play'; audio.ensure();
  $('menu').classList.add('hidden'); $('endScreen').classList.add('hidden');
  $('pauseScreen').classList.add('hidden'); $('hud').classList.remove('hidden');
  goFullscreen(); updateHUD(); }
function pauseGame(){ if(S.mode!=='play')return; S.mode='pause'; $('pauseScreen').classList.remove('hidden'); document.exitPointerLock?.(); }
$('startBtn').addEventListener('click',startGame);
$('againBtn').addEventListener('click',startGame);
$('restartBtn').addEventListener('click',startGame);
$('resumeBtn').addEventListener('click',()=>{ S.mode='play'; $('pauseScreen').classList.add('hidden'); });
$('pauseBtn').addEventListener('click',pauseGame);
$('muteBtn').addEventListener('click',()=>{ audio.ensure(); audio.setMuted(!audio.muted);
  $('muteBtn').textContent=audio.muted?'🔇':'🔊'; });

reset(); S.mode='menu';
window.__villa={S,startGame,interact,endGame,jumpscare,toggleHide,
  teleport:(x,y,a)=>{S.px=x;S.py=y;if(a!==undefined)S.pa=a;},
  giveAll:()=>{S.items.forEach(i=>i.got=true);updateHUD();}};
requestAnimationFrame(loop);
