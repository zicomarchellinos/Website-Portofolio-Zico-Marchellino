import {follow} from './camera.js';
import {rowsFor} from './map.js?v=600';
import {tasks,floors,code} from './tower.js';
import {stage,goal,chart,missionHUD,panel,altar} from './mission.js?v=600';
import {sites} from './island.js?v=600';
import {cinema,frame} from './cinema.js?v=600';
import {drawStorm} from './storm.js?v=600';
import { PHONE, MAP, MAP2, ITEMS, BATTERIES, WARDROBES, MIRROR, POOL, GATE, START, ENTRANCE, CARS, STAIRS, WAYPOINTS, WINDOWS, FURNITURE, roomName, solid } from './map.js?v=600';
import { VillaAudio } from './audio.js?v=600';
import { createVillaScene } from './scene3d.js?v=600';

const $ = id => document.getElementById(id);
const canvas = $('game');
import { createLite } from './lite.js?v=600';
const audio = new VillaAudio();
const recordings=new Map();
let voice=null;
function stopVoice(){ if(voice){voice.pause();voice=null;} }
function playVoice(cue){
  stopVoice();
  if(!SETTINGS.sound||!recordings.has(cue)) return;
  voice=new Audio(recordings.get(cue));
  voice.volume=SETTINGS.volume;voice.play().catch(()=>{});
}
$('recordings').onchange=e=>{
  stopVoice();
  for(const file of e.target.files){
    const cue=file.name.split('.')[0].toLowerCase();
    if(!['arrival','seal','kemenyan','bunga','keris','echo','escape'].includes(cue))continue;
    if(recordings.has(cue))URL.revokeObjectURL(recordings.get(cue));
    recordings.set(cue,URL.createObjectURL(file));
  }
  $('voiceCount').textContent=recordings.size+' / 7 rekaman lokal';
};
const SETTINGS = Object.assign({sound:true,volume:.9,sens:1,fullscreen:true},
  JSON.parse(localStorage.getItem('villaSettings')||'{}'));
function saveSettings(){ if(voice){voice.muted=!SETTINGS.sound;voice.volume=SETTINGS.volume;} localStorage.setItem('villaSettings',JSON.stringify(SETTINGS)); }
audio.setVolume(SETTINGS.volume); audio.setMuted(!SETTINGS.sound);
let nextThunder=0,nextWhisper=0;
function soundLabel(){
  const active=SETTINGS.sound && audio.ctx?.state==='running';
  $('lobbySound').textContent=active?'◖))  Suara aktif':'◖  Aktifkan suara';
  $('lobbySound').setAttribute('aria-pressed',String(!!active));
}
function awaken(){
  if(!SETTINGS.sound) return;
  audio.ensure();
  if(audio.ctx) audio.ctx.onstatechange=soundLabel;
  soundLabel();
}
$('menu').addEventListener('click',e=>{
  if(e.target.closest('#lobbySound,#soundOff')) return;
  awaken();
},true);
$('lobbySound').onclick=()=>{
  SETTINGS.sound=!(SETTINGS.sound && audio.ctx?.state==='running');
  audio.setMuted(!SETTINGS.sound); awaken(); soundLabel(); syncSettingsUI(); saveSettings();
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) audio.ctx?.suspend();
  else if(SETTINGS.sound) audio.ctx?.resume().catch(()=>{});
});
function lobbyAudio(now){
  if(!SETTINGS.sound||audio.ctx?.state!=='running'||document.hidden)return;
  if(now>=nextThunder){audio.thunder();nextThunder=now+11000;}
  if(!nextWhisper)nextWhisper=now+4700;
  if(now>=nextWhisper){audio.whisper();nextWhisper=now+12500+Math.random()*5000;}
}
let W=innerWidth,H=innerHeight;
function resize(){ W=innerWidth; H=innerHeight; villa3d?.resize(); }
addEventListener('resize',resize);
if(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0||'ontouchstart' in window) document.body.classList.add('touch');
addEventListener('orientationchange',()=>{resize();setTimeout(resize,120);setTimeout(resize,400);});
visualViewport?.addEventListener('resize',resize);

// ---------- state ----------
const S = {px:START.x,py:START.y,pa:START.a,pitch:0,floor:1,ghostFloor:1,ghost:{x:12.5,y:7.5,state:'patrol',phase:0},items:[],batts:[],doors:new Set(),entranceOpen:false,light:true,battery:100,crouch:false,jumpY:0,shake:0,mode:'menu'};
let villa3d=null;
function reset(explore=false){
  S.explore=explore;S.side=0;S.rescue=false;
  S.third=localStorage.getItem('senjaCamera')!=='fpp';
  $('viewBtn').textContent=S.third?'TPP':'FPP';$('lift').classList.add('hidden');
  stopVoice();
  S.shotTime=null;S.photos=new Set();S.shot=null;S.waypoint=null;S.chapter=0; S.journal=[];
  $('callScreen').classList.add('hidden');
  S.power=explore; S.incense=false; S.breakers=2;
  $('breaker').classList.add('hidden');$('atlas').classList.add('hidden');
  S.phone=false; S.locked=false; S.hunted=false; S.slam=0;
  S.captionTime=0; S.entered=false; S.promptT=0;
  $('chapterText').hidden=true;
  $('hideOverlay').classList.add('hidden');
  $('hud').classList.remove('slam');
  showPrompt(null); S.mode='menu'; S.t=0; S.clockMin=23*60; // 23:00 -> 03:00 = 240 menit game
  S.px=START.x; S.py=START.y; S.pa=START.a; S.pitch=0;
  S.stamina=100; S.battery=100; S.light=true; S.hidden=false; S.sprint=false;
  S.items=ITEMS.map(i=>({...i,got:false}));
  S.batts=BATTERIES.map(b=>({...b,got:false}));
  S.doors=new Set(); S.entranceOpen=false; S.doorScareDone=false; S.mirrorScareDone=false; S.poolScareDone=false;
  S.ghost={x:12.5,y:7.5,state:'patrol',loseT:0,phase:Math.random()*9,path:null,patrolT:null,repathT:0}; S.ghostStuckT=0; S.ghostLastX=12.5; S.ghostLastY=7.5;
  S.stepAcc=0; S.whisperT=18; S.heartT=0; S.shake=0;   S.msg=explore?'🧭 Mode Explore — bebas keliling hotel, tanpa hantu & timer.':''; S.msgT=0; S.endKind=null;
  S.joy={x:0,y:0}; S.keys={}; S.floor=1; S.ghostFloor=1; S.ghostStairT=0; S.jumpY=0; S.jumpV=0; S.crouch=false;
  updateHUD();
}
const mapRows1 = MAP.map(r=>r.split('')), mapRows2 = MAP2.map(r=>r.split(''));
const curMap=()=>rowsFor(S.floor);
function tile(x,y,floor=S.floor){ const rows=rowsFor(floor);
  const gx=Math.floor(x),gy=Math.floor(y);
  if(gy<0||gy>=rows.length||gx<0||gx>=rows[0].length) return '#';
  const ch=rows[gy][gx];
  if(ch==='D' && S.doors.has(floor+","+gx+','+gy)) return '.';
  return ch; }
function blocked(x,y){ const ch=tile(x,y);
  if(S.floor===1 && Math.abs(x-PHONE.x)<.7 && Math.abs(y-PHONE.y)<.61) return true;
  if(solid(ch)||ch==='D'||(ch==='E'&&!S.entranceOpen)) return true;
  if(S.floor===1) for(const c of CARS) if(Math.abs(x-c.x)<.72&&Math.abs(y-c.y)<1.32) return true; // mobil parkir
  return false; }
function moveActor(a,dx,dy,r=.28){
  if(!blocked(a.x+dx+Math.sign(dx)*r,a.y) && !blocked(a.x+dx+Math.sign(dx)*r,a.y-r*.7) && !blocked(a.x+dx+Math.sign(dx)*r,a.y+r*.7)) a.x+=dx;
  if(!blocked(a.x,a.y+dy+Math.sign(dy)*r) && !blocked(a.x-r*.7,a.y+dy+Math.sign(dy)*r) && !blocked(a.x+r*.7,a.y+dy+Math.sign(dy)*r)) a.y+=dy;
}
function los(x1,y1,x2,y2,floor=S.floor){ const d=Math.hypot(x2-x1,y2-y1), n=Math.ceil(d*8);
  for(let i=1;i<n;i++){ const t=i/n; const c=tile(x1+(x2-x1)*t,y1+(y2-y1)*t,floor); if(solid(c)||c==='D') return false; }
  return true; }
const dist=(x1,y1,x2,y2)=>Math.hypot(x2-x1,y2-y1);
// ---------- pathfinding hantu (BFS grid, anti-stuck) ----------
// Hantu bisa menembus pintu (D/E) tapi tidak menembus dinding/kolam/gerbang.
function ghostPassable(floor,x,y){ const rows=rowsFor(floor);
  if(y<0||y>=rows.length||x<0||x>=rows[0].length) return false;
  const ch=rows[y][x]; if(ch==='E' && S.locked) return false; return ch!=='#'&&ch!=='T'&&ch!=='P'&&ch!=='G'; }
function ghostPath(floor,sx,sy,tx,ty){
  const rows=rowsFor(floor), W=rows[0].length, H=rows.length;
  const start=[Math.floor(sx),Math.floor(sy)], goal=[Math.floor(tx),Math.floor(ty)];
  if(!ghostPassable(floor,goal[0],goal[1])) return null;
  const prev=new Map(), q=[start], seen=new Set([start.join(',')]);
  while(q.length){ const [x,y]=q.shift();
    if(x===goal[0]&&y===goal[1]){ const path=[]; let cur=[x,y];
      while(cur){ path.unshift({x:cur[0]+.5,y:cur[1]+.5}); cur=prev.get(cur.join(',')); }
      path.push({x:tx,y:ty}); return path.slice(1); }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx,ny=y+dy,k=nx+','+ny;
      if(!seen.has(k)&&ghostPassable(floor,nx,ny)){ seen.add(k); prev.set(k,[x,y]); q.push([nx,ny]); } } }
  return null; }
// Patroli seluruh villa: gerbang/parkiran, kolam, semua ruangan lantai 1 & 2.
const GHOST_PATROL=[...tasks.map(t=>({x:t.x,y:t.y,f:t.floor})),
  {x:12.5,y:17.5,f:1},{x:19.5,y:17.5,f:1},{x:4.5,y:13.5,f:1},{x:14,y:12.5,f:1},
  {x:13.5,y:6.5,f:1},{x:4.5,y:7.5,f:1},{x:4.5,y:2.5,f:1},{x:21.5,y:4.5,f:1},
  {x:21.5,y:7.5,f:1},{x:21.5,y:16.5,f:1},{x:4.5,y:16.5,f:1},
  {x:4.5,y:2.5,f:2},{x:13.5,y:3.5,f:2},{x:21.5,y:3.5,f:2},{x:17,y:7.5,f:2},
  {x:14,y:11.5,f:2},{x:4.5,y:11.5,f:2},{x:13,y:17.5,f:2},{x:22.5,y:11.5,f:2},
];
function ghostTeleportFar(){ // respawn jauh bila stuck: titik patroli terjauh dari pemain
  let best=GHOST_PATROL[0],bd=-1;
  for(const t of GHOST_PATROL){ const d=dist(t.x,t.y,S.px,S.py)+(t.f!==S.floor?6:0);
    if(d>bd){bd=d;best=t;} }
  S.ghost.x=best.x; S.ghost.y=best.y; S.ghostFloor=best.f;
  S.ghost.path=null; S.ghost.state='patrol'; S.ghostStuckT=0; audio.whisper(); }


// ---------- HUD / pesan ----------
function clockStr(){ const m=Math.floor(S.clockMin)%(24*60);
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); }
let hudCache={};
function setText(id,v){ if(hudCache[id]!==v){hudCache[id]=v;$(id).textContent=v;} }
function updateHUD(force){ const now=performance.now();
  if(!force && now-(hudCache.t||0)<160) return; hudCache.t=now;
  setText('clock',S.explore?'Explore':clockStr());
  for(const it of S.items) $('it-'+it.id).className=it.got?'got':'';
  const sw=Math.round(S.stamina)+'%', bw=Math.round(S.battery)+'%';
  if(hudCache.sw!==sw){hudCache.sw=sw;$('stamBar').style.width=sw;}
  if(hudCache.bw!==bw){hudCache.bw=bw;$('battBar').style.width=bw;}
  $('battBar').style.background=S.battery<25?'#ff6b5e':'#ffd76a';
  const n=S.items.filter(i=>i.got).length;
  $('itemsPill').classList.toggle('hidden',!S.explore&&!S.phone);
  missionHUD(S,$);
  $('btnLight').classList.toggle('on',S.light);
  $('btnSprint').classList.toggle('on',S.sprint);
  $('btnHide').classList.toggle('on',S.hidden);
}
function showPrompt(t){
  $('btnInteract').classList.toggle('ready',Boolean(t)&&S.msgT<=0); const p=$('prompt'); if(t){p.textContent=t;p.classList.remove('hidden');} else p.classList.add('hidden'); }

// ---------- jumpscare ----------
let scareTimer=null;
function jumpscare(){ if(S.mode!=='play'||S.explore) return;
  $('jumpscare').classList.remove('hidden'); audio.scream(); S.shake=1;
  clearTimeout(scareTimer); scareTimer=setTimeout(()=>$('jumpscare').classList.add('hidden'),850); }

// ---------- interaksi ----------
function caption(title,line,duration=6){
  S.journal.push(title+'\n'+line);
  $('chapterTitle').textContent=title;
  $('chapterLine').textContent=line;
  $('chapterText').hidden=false;
  S.captionTime=duration;
}
const clues=[
  ['kemenyan','Restoran · cari kemenyan','Pesan suara 01','“Bawa kemenyan itu ke altar di utara. Nyalakan sebelum dia mencium jejakmu.”'],
  ['bunga','Kolam · ambil bunga','Pesan suara 02','Di antara bunga terselip kartu Suite 207 dengan namamu. Di belakangnya, tulisan Nara. “Naik lift. Keris Ayah ada di kamarku.”'],
  ['keris','Suite 207 Lt 2 · cari keris','Pesan suara 03','Ada benang merah melilit gagang keris. Putuskan segel di pintu resepsionis. “Kalau aku menelepon lagi, jangan angkat. Aku sudah di mobil.”']
];
function takePhone(){
  S.phone=true; S.locked=true; S.entranceOpen=false;
  S.slam=1; S.shake=.85; S.msgT=0;
  S.ghost.x=4.5; S.ghost.y=3.5; S.ghostFloor=2;
  audio.tone(122,.32,'triangle',.46,32);
  audio.tone(790,.07,'square',.045,190,.22);
  audio.whisper();
  $('hud').classList.add('slam');
  caption('23.00  /  Pintu terkunci','Ponsel itu berdering. Suara Nara berbisik, “Pintunya disegel. Nyalakan panel di samping pintu. Waktumu sampai jam tiga.”',8);
  showPrompt(null); updateHUD(true);
  playVoice('seal');
  cinema(S,'seal',()=>{stopVoice();S.captionTime=2.2;S.shake=0;S.slam=0;$('hud').classList.remove('slam');});
}
function overlay(id,mode){
  S.mode=mode;S.keys={};S.joy={x:0,y:0};S.sprint=false;
  document.exitPointerLock?.();$('hud').classList.add('hidden');$(id).classList.remove('hidden');
}
function returnToPlay(id){
  $(id).classList.add('hidden');$('hud').classList.remove('hidden');
  S.mode='play';S.keys={};S.promptT=0;mmT=0;updateHUD(true);
}
function displayBreakers(){
  for(let i=0;i<3;i++){
    const on=!!(S.breakers&(1<<i));
    $('switch'+i).setAttribute('aria-pressed',String(on));
    $('switch'+i).textContent=['I','II','III'][i]+' · '+(on?'ON':'OFF');
  }
}
for(let i=0;i<3;i++)$('switch'+i).onclick=()=>{
  if(S.mode!=='breaker')return;
  S.breakers^=[3,7,6][i];audio.tone(240,.08,'triangle',.12,70);
  displayBreakers();
  if(S.breakers===7){
    S.power=true;audio.pickup();returnToPlay('breaker');
    caption('Listrik menyala','Dari restoran terdengar denting mangkuk. Ikuti rute emas dan cari kemenyan.',4);
  }
};
$('leavePanel').onclick=()=>returnToPlay('breaker');
$('viewBtn').onclick=()=>{
 if(S.mode!=='play')return;
 S.third=!S.third;localStorage.setItem('senjaCamera',S.third?'tpp':'fpp');
 $('viewBtn').textContent=S.third?'TPP':'FPP';
};
function lift(){
 overlay('lift','lift');
 $('deck').textContent=code(S.floor)+' · '+floors[S.floor];
 $('track').hidden=S.explore;
 $('track').textContent=S.rescue?'Ikuti cerita utama':'Evakuasi · '+tasks[S.side].text;
 $('track').onclick=()=>{S.rescue=!S.rescue;lift()};
 $('stops').replaceChildren();
 floors.forEach((name,f)=>{
  const b=document.createElement('button');b.innerHTML='<b>'+code(f)+'</b>'+name+(S.rescue&&tasks[S.side].floor===f?' ◆':'');
  b.disabled=f===S.floor;
  b.onclick=()=>{
   S.floor=f;S.px=22.6;S.py=11.5;S.pa=Math.PI;S.pitch=S.jumpV=S.jumpY=0;
   S.msg=name;S.msgT=1.4;S.ghostStairT=6;audio.tone(880,.42,'sine',.17,880);returnToPlay('lift');
  };
  $('stops').append(b);
 });
}
$('cancelLift').onclick=()=>returnToPlay('lift');
function nearestInteract(){
 const t=tasks[S.side];
 if(!S.explore&&S.rescue&&t.floor===S.floor&&dist(t.x,t.y,S.px,S.py)<1.55)return {label:t.text,act:()=>{
  if(S.side===4){endGame('air');return}
  S.side++;audio.pickup();caption(t.text,t.line,5);updateHUD(true);
 }};
  if(S.floor===1&&!S.hidden){
    const index=sites.findIndex(([x,y],i)=>!S.photos.has(i)&&dist(x,y,S.px,S.py)<1.6);
    if(index!==-1)return {label:'Periksa foto · '+sites[index][2],act:()=>{
      S.photos.add(index);S.waypoint=null;audio.pickup();
      caption(sites[index][2]+' · '+S.photos.size+'/4',sites[index][3],7);
      if(S.photos.size===sites.length){
        S.battery=100;S.msg='Album lengkap · senter lebih hemat'; S.msgT=3;
      }
    }};
  }
  if(S.hidden) return {label:'Keluar dari lemari', act:()=>toggleHide()};
  if(!S.explore&&S.floor===1){
    const near=(p,r)=>dist(S.px,S.py,p.x,p.y)<r;
    if(stage(S)===1&&near(panel,1.5)&&S.px>=10&&S.px<13)
      return {label:'Periksa panel listrik',act:()=>{overlay('breaker','breaker');displayBreakers();}};
    if(stage(S)===3&&near(altar,1.55))
      return {label:'Bakar kemenyan di altar',act:()=>{
        S.incense=true;audio.whisper();S.ghost.state='patrol';S.ghost.patrolT={x:4.5,y:2.5,f:1};S.ghost.path=null;
        caption('Asap mengarah ke timur','Ada bayangan di permukaan kolam. Ambil bunga sebelum penunggu kembali.',5);
      }};
    if(stage(S)===6&&near(ENTRANCE,1.58))
      return {label:'Potong segel dengan keris',act:()=>{
        S.locked=false;S.entranceOpen=true;audio.gate();
        caption('Segel terputus','Lari ke gerbang selatan. Ponsel Nara mulai berdering lagi.',4);
      }};
  }
  if(!S.explore && !S.phone && S.floor===1 && S.py<15 && dist(S.px,S.py,PHONE.x,PHONE.y)<1.48)
    return {label:'Ambil ponsel Nara',act:takePhone};
  for(const it of S.items) if((S.explore||(S.phone&&S.power&&stage(S)!==3&&it.id===clues[S.chapter]?.[0])) && !it.got && it.floor===S.floor && dist(S.px,S.py,it.x,it.y)<1.15)
    return {label:`Ambil ${it.ico} ${it.name}`, act:()=>{ it.got=true; audio.pickup();
      if(!S.explore){
        const [, ,title,line]=clues[S.chapter++];
        caption(title,line,7); playVoice(it.id);
      }
      S.msg=`${it.ico} ${it.name} didapat! (${S.items.filter(i=>i.got).length}/3)`; S.msgT=3;
      if(S.chapter===2) S.msg='Kartu Suite 207 didapat';
      if(S.chapter===3) S.msg='Kembali ke pintu resepsionis';
      updateHUD(); }};
  for(const b of S.batts) if(S.floor===1 && !b.got && dist(S.px,S.py,b.x,b.y)<1.05)
    return {label:'Ambil 🔋 baterai', act:()=>{ b.got=true; S.battery=Math.min(100,S.battery+45); audio.battery(); S.msg='🔋 Baterai +45'; S.msgT=2; updateHUD(); }};
  // pintu masuk utama: bisa dibuka & ditutup lagi
  if(S.floor===1 && dist(S.px,S.py,ENTRANCE.x,ENTRANCE.y)<1.6 && Math.cos(Math.atan2(ENTRANCE.y-S.py,ENTRANCE.x-S.px)-S.pa)>.15)
    return S.locked ? {label:'Terkunci · ikuti rute emas',act:()=>audio.creak()} :
      {label:S.entranceOpen?'Tutup pintu masuk 🚪':'Buka pintu masuk 🚪', act:()=>{
      if(Math.floor(S.py)===15) return;
      S.entranceOpen=!S.entranceOpen; audio.creak();
      S.msg=S.entranceOpen?'Masuk ke resepsionis':'Pintu masuk ditutup.'; S.msgT=.7;
      if(S.hunted&&S.entranceOpen&&!S.doorScareDone&&Math.random()<.4){ S.doorScareDone=true; setTimeout(jumpscare,350); } }};
  // pintu di depan
  const fx=S.px+Math.cos(S.pa)*.95, fy=S.py+Math.sin(S.pa)*.95;
  if(tile(fx,fy)==='D' && !S.explore && !S.power)
    return {label:S.phone?'Pulihkan listrik dahulu':'Ponsel Nara masih di meja',act:()=>audio.creak()};
  const suite=S.floor===2&&['4,5','9,2'].includes(Math.floor(fx)+','+Math.floor(fy));
  if(tile(fx,fy)==='D'&&suite&&!S.explore&&S.chapter<2)
    return {label:'Suite 207 · perlu kartu dari kolam',act:()=>audio.creak()};
  if(tile(fx,fy)==='D') return {label:suite&&!S.explore?'Tempel kartu Suite 207':'Buka pintu 🚪', act:()=>{
    S.doors.add(S.floor+","+Math.floor(fx)+','+Math.floor(fy)); audio.creak();
    if(S.hunted&&!S.doorScareDone && Math.random()<.55){ S.doorScareDone=true; setTimeout(jumpscare,260); }
  }};
  if(!S.explore&&!S.locked&&S.chapter===3&&S.floor===1&&dist(S.px,S.py,GATE.x,GATE.y)<2) return {label: S.items.every(i=>i.got)?'Buka gerbang! 🔓':'Gerbang tersegel 🔒 (butuh 3 benda ritual)',
    act:()=>{ if(S.explore){ audio.creak(); S.msg='🧭 Mode Explore — gerbang hanya untuk dilihat. Keliling saja sepuasnya!'; S.msgT=3; }
      else if(S.items.every(i=>i.got)){
        S.mode='call'; document.exitPointerLock?.();
        $('hud').classList.add('hidden'); $('callScreen').classList.remove('hidden');
        $('rejectCall').focus(); audio.tone(510,.45,'sine',.1,530);
      } else { audio.creak(); S.msg='Segel menolak. Kumpulkan tiga benda ritual dulu.'; S.msgT=3; } }};
  if(!S.power&&dist(S.px,S.py,STAIRS.x,STAIRS.y)<1.35) return {label:S.phone?'Lift mati · pulihkan listrik':'Periksa resepsionis dahulu',act:()=>audio.creak()};
  if(dist(S.px,S.py,STAIRS.x,STAIRS.y)<1.35) return {label:'Lift · pilih lantai',act:lift};
  for(const w of WARDROBES) if(S.floor===1 && dist(S.px,S.py,w.x,w.y)<1.25)
    return {label:'Bersembunyi di lemari 🚪', act:()=>toggleHide()};
  return null;
}
function toggleHide(){ S.hidden=!S.hidden; $('hideOverlay').classList.toggle('hidden',!S.hidden);
  if(S.hidden && S.ghost.state==='chase'){ S.ghost.state='search'; S.ghost.loseT=4; }
  updateHUD(); }
function interact(){ if(S.mode!=='play') return; const n=nearestInteract(); if(n) n.act(); }

// ---------- akhir game ----------
for(const [id,outcome] of [['rejectCall','escape'],['answerCall','echo']]){
  $(id).onclick=()=>{
    if(S.mode!=='call')return;
    $('callScreen').classList.add('hidden'); playVoice(outcome); cinema(S,outcome,()=>endGame(outcome));
  };
}
function endGame(kind){ if(S.mode==='end'||S.explore) return; S.mode='end'; S.endKind=kind;
  document.exitPointerLock?.();
  const n=S.items.filter(i=>i.got).length;
  const data={
    air:{ico:'🚁',title:'Penumpang kedua',text:'Helikopter mengangkatmu dari Grand Senja. Pilot bertanya apakah adikmu kedinginan. Kursi di sampingmu kosong, tapi sabuknya terpasang.',reward:15000},
    escape:{ico:'🌅',title:'Fajar pertama',text:'Kamu menolak panggilan itu. Nara tertidur di kursi belakang mobil, benang merah terputus di pergelangan tangannya. Untuk pertama kalinya dalam tujuh hari, adikmu membuka mata.',reward:15000},
    echo:{ico:'☎',title:'Suara di seberang',text:'“Kak, gantikan aku sebentar.” Di balik pagar, Nara berlari menuju mobil. Kamu masih di dalam hotel. Tujuh hari kemudian, jarimu mengetik pesan untuk orang berikutnya.',reward:0},
    caught:{ico:'👻',title:'Tertangkap!',text:'Tangan dingin menyentuh bahumu. Hotel tidak melepaskan tamunya.',reward:n*2000},
    time:{ico:'🕰️',title:'Pukul 03.00',text:'Lonceng berdentang tiga kali. Segel mengunci selamanya, dan kamu menjadi bagian dari hotel.',reward:n*2000},
  }[kind];
  $('endIco').textContent=data.ico; $('endTitle').textContent=data.title; $('endText').textContent=data.text;
  $('endStats').textContent=`Benda ritual ${n}/3 · Waktu ${clockStr()} · Reward Chainly Games Rp${data.reward.toLocaleString('id-ID')}`;
  try{ const k='nyelipRaceProfile', p=JSON.parse(localStorage.getItem(k)||'{}');
    p.wallet=(p.wallet||0)+data.reward; localStorage.setItem(k,JSON.stringify(p)); }catch{}
  if(kind==='escape'||kind==='air') audio.gate(); else audio.scream();
  $('hud').classList.add('hidden'); $('endScreen').classList.remove('hidden');
}

// ---------- update ----------
function update(dt){
  if(S.mode!=='play') return;
  S.t+=dt;
  if(S.captionTime>0 && (S.captionTime-=dt)<=0) $('chapterText').hidden=true;
  if(S.slam>0 && (S.slam-=dt)<=0) $('hud').classList.remove('slam');
  if(S.phone && S.power && !S.hunted && S.captionTime<=0) S.hunted=true;
  if(S.hunted){ S.clockMin+=dt*(240/360); // 6 menit nyata = 23.00→03.00
    if(S.clockMin>=27*60){ endGame('time'); return; } }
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
  if(!S.entered&&!S.explore && S.py<15 && S.px<26){
    S.entered=true; S.msgT=0;
    caption('Resepsionis','Di layar ponsel itu ada namamu. Panggilan masuk, dari nomormu sendiri.',4);
  }
  // baterai
  if(S.light&&S.hunted){ S.battery=Math.max(0,S.battery-dt*(100/270)*(S.photos.size===sites.length ? .62 : 1)); if(S.battery<=0){S.light=false;S.msg='🔦 Baterai habis! Cari baterai cadangan.';S.msgT=3;} }
  // pemicu jumpscare cermin & kolam
  if(S.floor===1 && !S.mirrorScareDone && dist(S.px,S.py,MIRROR.x,MIRROR.y)<1.6 && los(S.px,S.py,MIRROR.x,MIRROR.y)){
    S.mirrorScareDone=true; jumpscare(); }
  if(S.floor===1 && !S.poolScareDone && dist(S.px,S.py,POOL.x,POOL.y)<2.1){
    S.poolScareDone=true; setTimeout(jumpscare,400); }
  // bisikan acak
  S.whisperT-=dt; if(S.hunted&&S.whisperT<=0){ S.whisperT=16+Math.random()*22; audio.whisper(); }
  // ----- hantu AI: pathfinding BFS, patroli seluruh hotel, anti-stuck -----
  if(S.hunted){
  const g=S.ghost; g.phase+=dt*3;
  const gd=dist(g.x,g.y,S.px,S.py);
  const canSee=S.ghostFloor===S.floor && !S.hidden && gd<(S.crouch?3.4:7.5) && los(g.x,g.y,S.px,S.py) && (S.light||gd<3.2);
  if(canSee) g.state='chase';
  // tentukan target & kecepatan
  let target, sp;
  if(g.state==='chase'){ sp=2.62;
    target=S.ghostFloor===S.floor?{x:S.px,y:S.py,f:S.floor}:{x:STAIRS.x-1.2,y:STAIRS.y,f:S.ghostFloor};
    if(S.hidden||gd>11){ g.state='search'; g.loseT=4; } }
  else if(g.state==='search'){ sp=1.85;
    target=S.ghostFloor===S.floor?{x:S.px,y:S.py,f:S.floor}:{x:STAIRS.x-1.2,y:STAIRS.y,f:S.ghostFloor};
    g.loseT-=dt; if(g.loseT<=0){ g.state='patrol'; g.path=null; } }
  else { sp=1.4; if(!g.patrolT) g.patrolT=GHOST_PATROL[Math.floor(Math.random()*GHOST_PATROL.length)];
    target=g.patrolT;
    if(S.ghostFloor===target.f && dist(g.x,g.y,target.x,target.y)<.6){
      // target berikutnya: pilih yang jauh agar hantu bergerak jauh keliling villa
      const far=GHOST_PATROL.filter(t=>dist(t.x,t.y,g.x,g.y)>7);
      g.patrolT=far.length?far[Math.floor(Math.random()*far.length)]
        :GHOST_PATROL[Math.floor(Math.random()*GHOST_PATROL.length)];
      target=g.patrolT; g.path=null; } }
  // beda lantai: jalan ke lift dulu, lalu pindah lantai
  let goal=target;
  if(S.ghostFloor!==target.f){
    if(dist(g.x,g.y,STAIRS.x-1.2,STAIRS.y)<.7){
      S.ghostFloor=target.f; g.x=STAIRS.x-1.2; g.y=STAIRS.y; g.path=null; audio.whisper();
    } else goal={x:STAIRS.x-1.2,y:STAIRS.y,f:S.ghostFloor};
  }
  // hitung ulang path berkala (chase lebih sering) / saat target berubah
  g.repathT=(g.repathT||0)-dt;
  const goalKey=goal.x.toFixed(1)+','+goal.y.toFixed(1)+','+S.ghostFloor;
  if(!g.path||!g.path.length||g.goalKey!==goalKey&&g.repathT<=0||g.state==='chase'&&g.repathT<=0){
    g.path=ghostPath(S.ghostFloor,g.x,g.y,goal.x,goal.y); g.goalKey=goalKey;
    g.repathT=g.state==='chase'?.7:2.5;
    if(!g.path){ if(g.state==='patrol'){ g.patrolT=null; } else ghostTeleportFar(); }
  }
  // ikuti path node demi node
  if(g.path&&g.path.length){
    const node=g.path[0];
    if(dist(g.x,g.y,node.x,node.y)<.22) g.path.shift();
    else { const ga=Math.atan2(node.y-g.y,node.x-g.x);
      g.x+=Math.cos(ga)*sp*dt; g.y+=Math.sin(ga)*sp*dt; }
  }
  // anti-stuck: nyaris tidak bergerak 2,2 detik padahal harusnya jalan -> teleport jauh
  S.ghostStuckT=(S.ghostStuckT||0)+dt;
  if(S.ghostStuckT>2.2){ const moved=dist(g.x,g.y,S.ghostLastX??g.x,S.ghostLastY??g.y);
    S.ghostLastX=g.x; S.ghostLastY=g.y; S.ghostStuckT=0;
    if(moved<.18 && S.mode==='play') ghostTeleportFar(); }
  // detak jantung makin cepat saat dekat
  if(S.ghostFloor===S.floor && gd<6){ S.heartT-=dt; if(S.heartT<=0){ S.heartT=.45+gd*.11; audio.heartbeat(1-gd/6); } }
  if(S.ghostFloor===S.floor && !S.hidden && gd<.62){ jumpscare(); setTimeout(()=>endGame('caught'),700); S.mode='scare'; return; }
  } // akhir blok hantu (nonaktif di Mode Explore)
  if(S.shake>0) S.shake=Math.max(0,S.shake-dt*1.6);
  S.promptT=(S.promptT||0)-dt;
  if(S.promptT<=0){ S.promptT=.12; const n=nearestInteract();
    showPrompt(S.msgT>0?S.msg:(n?n.label:null)); }
  updateHUD();
}

// ---------- render true 3D (Three.js) ----------
function render(dt){ const hand=$("torch");hand.hidden=S.mode!=="play"||S.hidden||follow(S).d>0;hand.classList.toggle("lit",S.light);hand.style.transform="translateY("+Math.sin(S.t*2)*2+"px) rotate("+S.stepAcc*3+"deg)";villa3d?.render(dt); }

// ---------- loop ----------
let last=performance.now();
function loop(now){ requestAnimationFrame(loop);
  const elapsed=Math.min(.25,(now-last)/1000),dt=Math.min(.05,elapsed); last=now;
  if(S.mode==='play'||S.mode==='scare'){
    let remaining=elapsed;
    while(remaining>0&&(S.mode==='play'||S.mode==='scare')){
      update(Math.min(.05,remaining));remaining-=.05;
    }
  }
  if(S.mode==='cinema'){
    frame(S,Math.min(.15,now*.001-(S.shotTime??now*.001)));
    S.shotTime=now*.001;render(dt);return;
  }
  S.shotTime=null;
  if(['lift','call','atlas','breaker','pause','end'].includes(S.mode)) return;
  if(S.mode==='menu'){ drawStorm(now); lobbyAudio(now); return; }
  render(dt); drawMinimap(dt);
}

// ---------- kontrol ----------
addEventListener('keydown',e=>{ const key=e.key.toLowerCase(); S.keys[key]=true;
  if(key==='shift') S.keys.shift=true;
  if(key==='escape'&&['atlas','breaker','lift'].includes(S.mode)){returnToPlay(S.mode);return;}
  if(S.mode==='cinema' && key==='escape') $('skipScene').click();
  if(S.mode==='play'){ if(key==='e'&&!e.repeat) interact();
    if(key==='v'&&!e.repeat)$('viewBtn').click(); if(key==='f') toggleLight(); if(key==='c') toggleHideNear();
    if(key===' ') doJump(); if(key==='control') toggleCrouch();
    if(key==='escape'||key==='p') pauseGame(); }
  if(S.mode==='play'&&['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key)) e.preventDefault();
});
addEventListener('keyup',e=>{ const key=e.key.toLowerCase(); S.keys[key]=false; if(key==='shift') S.keys.shift=false; });
function toggleLight(){ if(S.battery<=0&&!S.light){S.msg='🔦 Baterai habis!';S.msgT=2;return;} S.light=!S.light; updateHUD(); }
function toggleHideNear(){ if(S.hidden){toggleHide();return;}
  for(const w of WARDROBES) if(S.floor===1&&dist(S.px,S.py,w.x,w.y)<1.4){toggleHide();return;}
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
const mm=$('minimap');
let mmT=0, mmOn=localStorage.getItem('villaMap')!=='0';
function setMini(on){
  mmOn=on;mm.classList.toggle('hidden',!on);localStorage.setItem('villaMap',on?'1':'0');mmT=0;
}
setMini(mmOn);
function drawMinimap(dt){
  if(!mmOn||S.mode!=='play')return;
  mmT-=dt;if(mmT>0)return;mmT=.18;
  chart(mm,S);
}
function openMap(){
  if(S.mode==='atlas'){returnToPlay('atlas');return;}
  if(S.mode!=='play')return;
  overlay('atlas','atlas');chart($('worldChart'),S,true);
  $('atlasName').textContent=S.floor!==1?floors[S.floor]:S.py<19&&S.px<25?'Hotel · Lt 1':'Pesisir Senja';
  $('atlasGoal').textContent=goal(S)?.text||'Jelajahi hotel';
  $('atlasSteps').textContent=S.explore?'Foto '+S.photos.size+' / 4':'Misi '+(stage(S)+1)+' / 8';
}
$('mapBtn').onclick=openMap;mm.onclick=openMap;
$('closeAtlas').onclick=()=>returnToPlay('atlas');
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='m'&&!e.repeat)openMap();});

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
function startGame(explore=false){ reset(explore); S.mode='play'; audio.ensure();
  $('menu').classList.add('hidden'); $('endScreen').classList.add('hidden');
  $('pauseScreen').classList.add('hidden'); $('hud').classList.remove('hidden');
  if(!explore){
    playVoice('arrival');
    cinema(S,'arrival',()=>{
      stopVoice();
      caption('Panggilan terakhir  /  23.00','Ikuti rute emas ke Grand Senja. Ketuk peta untuk melihat tujuan. Foto biru menyimpan petunjuk tambahan.',5);
    });
  }
  if(SETTINGS.fullscreen) goFullscreen(); updateHUD(true); }
function pauseGame(){ if(S.mode!=='play')return; S.mode='pause';voice?.pause();
  $('routes').innerHTML='';
  $('routes').hidden=S.floor!==1||S.locked;
  for(const [i,label] of ['Hotel',...sites.map(p=>p[2])].entries()){
    const button=document.createElement('button');
    button.textContent=(S.photos.has(i-1)?'✓ ':'')+label;
    button.onclick=()=>{S.waypoint=i===0?null:i-1;$('resumeBtn').click();};
    $('routes').appendChild(button);
  }
  $('journal').hidden=!S.journal.length;
  $('journalText').textContent=S.journal.join('\n\n');
  $('journal').open=false; $('pauseScreen').classList.remove('hidden'); document.exitPointerLock?.(); }
const panels = {startBtn:'modePanel',settingsBtn:'settingsPanel',aboutBtn:'aboutPanel'};
let lastButton = 'startBtn';
function lobbyPanel(button) {
  const open = Boolean(button);
  if (open) lastButton = button;
  $('lobbyHome').classList.toggle('hidden',open);
  $('lobbyOverlay').classList.toggle('hidden',!open);
  for (const id of Object.values(panels)) $(id).classList.toggle('hidden',panels[button]!==id);
  if (button === 'settingsBtn') syncSettingsUI();
  document.querySelector('.lobbyCard').scrollTop = 0;
  $(open ? 'modeBackBtn' : lastButton).focus({preventScroll:true});
}
for (const button of Object.keys(panels)) $(button).onclick = () => lobbyPanel(button);
$('modeBackBtn').onclick = () => lobbyPanel();
addEventListener('keydown',e=>{
  if (S.mode==='menu' && e.key==='Escape') lobbyPanel();
});
for(const button of document.querySelectorAll('.backLobby')) button.onclick = () => {
  document.exitPointerLock?.();
  reset();
  for (const id of ['pauseScreen','hud','endScreen','jumpscare']) $(id).classList.add('hidden');
  $('menu').classList.remove('hidden');
  lobbyPanel();
};
$('survivalBtn')?.addEventListener('click',()=>startGame(false));
$('exploreBtn')?.addEventListener('click',()=>startGame(true));
$('againBtn').addEventListener('click',()=>startGame(S.explore));
$('restartBtn').addEventListener('click',()=>startGame(S.explore));
$('resumeBtn').addEventListener('click',()=>{ S.mode='play'; if(voice&&SETTINGS.sound)voice.play().catch(()=>{}); $('pauseScreen').classList.add('hidden'); });
$('pauseBtn').addEventListener('click',pauseGame);
$('muteBtn').addEventListener('click',()=>{ audio.ensure(); SETTINGS.sound=!SETTINGS.sound;
  audio.setMuted(!SETTINGS.sound); saveSettings(); syncSettingsUI(); });

const glOptions = {antialias: !matchMedia('(pointer:coarse)').matches, powerPreference:'high-performance'};
const gl = canvas.getContext('webgl2',glOptions) || canvas.getContext('webgl',glOptions);
if(gl) villa3d = createVillaScene(canvas,S);
else {
  villa3d = createLite(canvas,S,tile);
  $('renderLabel').textContent='MODE RINGAN · CANVAS';
  $('qualityNote').textContent='WebGL tidak tersedia. Mode ringan aktif otomatis.';
  document.querySelector('.qualityRow').classList.add('hidden');
  $('qualityBtn2').classList.add('hidden');
}
const presets = {rendah:'Rendah', sedang:'Sedang', tinggi:'Tinggi'};
function syncQualityBtns(){
  $('qualityBtn2').textContent='Grafis · '+(presets[villa3d.getQuality()] || 'Ringan');
}
function toggleQuality(){
  const keys=Object.keys(presets);
  villa3d.setQuality(keys[(keys.indexOf(villa3d.getQuality())+1)%keys.length]);
  syncQualityBtns(); syncSettingsUI();
}
function syncSettingsUI(){
  soundLabel();
  for (const [key,label] of Object.entries(presets)) $('q'+label).classList.toggle('on',key===villa3d.getQuality());
  $('soundOn')?.classList.toggle('on',SETTINGS.sound); $('soundOff')?.classList.toggle('on',!SETTINGS.sound);
  $('fsOn')?.classList.toggle('on',SETTINGS.fullscreen); $('fsOff')?.classList.toggle('on',!SETTINGS.fullscreen);
  $('mmOnBtn')?.classList.toggle('on',mmOn); $('mmOffBtn')?.classList.toggle('on',!mmOn);
  if($('volRange')) $('volRange').value=Math.round(SETTINGS.volume*100);
  if($('sensRange')) $('sensRange').value=Math.round(SETTINGS.sens*100);
  $('muteBtn').classList.toggle('silent',!SETTINGS.sound); }
for(const [key,label] of Object.entries(presets)) $('q'+label).onclick=()=>{
  villa3d.setQuality(key); syncQualityBtns(); syncSettingsUI();
};
$('soundOn')?.addEventListener('click',()=>{ SETTINGS.sound=true; awaken(); audio.setMuted(false); saveSettings(); syncSettingsUI(); });
$('soundOff')?.addEventListener('click',()=>{ SETTINGS.sound=false; audio.setMuted(true); saveSettings(); syncSettingsUI(); });
$('volRange')?.addEventListener('input',e=>{ SETTINGS.volume=e.target.value/100; audio.setVolume(SETTINGS.volume); saveSettings(); });
$('sensRange')?.addEventListener('input',e=>{ SETTINGS.sens=e.target.value/100; saveSettings(); });
$('fsOn')?.addEventListener('click',()=>{ SETTINGS.fullscreen=true; saveSettings(); syncSettingsUI(); goFullscreen(); });
$('fsOff')?.addEventListener('click',()=>{ SETTINGS.fullscreen=false; saveSettings(); syncSettingsUI();
  if(document.fullscreenElement) document.exitFullscreen?.(); });
$('mmOnBtn')?.addEventListener('click',()=>{ setMini(true); syncSettingsUI(); });
$('mmOffBtn')?.addEventListener('click',()=>{ setMini(false); syncSettingsUI(); });
syncSettingsUI();

$('qualityBtn2')?.addEventListener('click',toggleQuality);
syncQualityBtns();
reset(); S.mode='menu'; resize();
if(new URLSearchParams(location.search).get('about')) lobbyPanel('aboutBtn');
window.__villa={version:'6.0.0',stats:()=>villa3d.stats(),setQuality:q=>{villa3d.setQuality(q);syncQualityBtns();},S,startGame,interact,endGame,jumpscare,toggleHide,
  teleport:(x,y,a)=>{S.px=x;S.py=y;if(a!==undefined)S.pa=a;},
  giveAll:()=>{S.items.forEach(i=>i.got=true);S.chapter=3;S.power=S.incense=S.phone=true;S.locked=false;S.entranceOpen=true;updateHUD();}};
requestAnimationFrame(loop);

// Hook screenshot/QA: ?shot=hallway|pool|billiard|bedroom|gate|ghost|lobby
const shotPos={lobby:[11.5,14.7,-Math.PI/2,1],entrance:[11.5,18.2,-Math.PI/2,1],parking:[15,17.5,0,1],pool:[17.2,3.5,Math.PI,1],billiard:[4.5,15.2,-Math.PI/2,1],
 bedroom:[7.9,4.6,Math.PI,2],hallway:[10.6,11.5,0,2],gate:[12.5,16.6,Math.PI/2,1],ghost:[13,13.5,-Math.PI/2,1],scare:[13,13.5,-Math.PI/2,1]};
const shot=new URLSearchParams(location.search).get('shot');
if(shot&&shotPos[shot]){ startGame(new URLSearchParams(location.search).get('explore')==='1'); if(S.mode==='cinema')$('skipScene').click(); const [x,y,a,fl]=shotPos[shot];
  S.floor=fl; S.px=x; S.py=y; S.pa=a; S.ghost.x=20; S.ghost.y=17;
  if(shot==='ghost'){ S.ghost.x=13; S.ghost.y=10.8; S.ghost.state='chase'; }
  if(shot==='scare'){ setTimeout(()=>{ jumpscare(); setInterval(()=>$('jumpscare').classList.remove('hidden'),200); },350); } }

