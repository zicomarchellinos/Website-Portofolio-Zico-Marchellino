'use strict';
/* Chainly Arcade 8 — 7 game canvas + link Kampung Ojol 3D.
   Sprite: assets/*.svg orisinal CC0 (lihat README-ASSETS.md). */
const cv=document.getElementById('cv'),ctx=cv.getContext('2d'),W=420,H=560;
const $=id=>document.getElementById(id);
const GAMES=[
 {id:'rpgmini',ico:'🗡️',name:'RPG Mini',help:'Gerak D-pad/WASD. Kumpulkan 8 permata 💎, tekan B/Spasi buat menyerang slime.'},
 {id:'towerdef',ico:'🏰',name:'Tower Defense',help:'Ketuk petak rumput buat pasang menara (50 emas). Jangan biarkan musuh sampai ujung jalan!'},
 {id:'balapmotor',ico:'🏍️',name:'Balap Motor',help:'Geser ◀ ▶ menghindari mobil. Nyaris nabrak = bonus combo!'},
 {id:'mazemuncher',ico:'🟡',name:'Maze Muncher',help:'Makan semua titik, hindari hantu. Titik besar = bisa makan hantu!'},
 {id:'flappycat',ico:'🐱',name:'Flappy Cat',help:'Ketuk layar / tombol A / Spasi buat mengepak. Lewati celah pipa!'},
 {id:'platformhutan',ico:'🌲',name:'Platform Hutan',help:'Lari ◀ ▶, lompat A/Spasi. Ambil buah, capai bendera di ujung!'},
 {id:'zombietop',ico:'🧟',name:'Zombie Top-Down',help:'Gerak D-pad, tahan B/Spasi buat menembak zombie terdekat.'},
];
const IMG={};['hero','slime','gem','tower','enemy','motor','car','muncher','ghost','cat','tree','fruit','zombie'].forEach(n=>{const i=new Image();i.src='assets/'+n+'.svg';IMG[n]=i});
let mode='rpgmini',score=0,lives=3,over=false,won=false,t0=0,frame=0,rewarded=false,muted=false;
const keys={};
let S={};
const bestKey=()=>'arcade8Best_'+mode;
function snd(f,d=.09,type='square',v=.05){if(muted)return;try{const AC=snd.ac||(snd.ac=new(window.AudioContext||window.webkitAudioContext)());const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function hud(){$('score').textContent=score;$('lives').textContent=Math.max(0,lives);$('best').textContent=localStorage.getItem(bestKey())||0}
function setMsg(t){$('msg').innerHTML=t}
function endGame(win,text){if(over)return;over=true;won=win;snd(win?880:160,.35,'triangle',.08);
 const best=Number(localStorage.getItem(bestKey())||0);if(score>best)localStorage.setItem(bestKey(),score);
 let reward='';
 if(!rewarded&&score>0&&window.ChainlyWallet){rewarded=true;const r=ChainlyWallet.earn(mode,score,{durationSec:Math.max(4,(Date.now()-t0)/1000),sessionId:'a8-'+mode+'-'+t0});if(r&&r.amount)reward=`<br>💰 Reward demo masuk dompet: <b>Rp${r.amount.toLocaleString('id-ID')}</b> + ${r.points} poin.`}
 setMsg(`${win?'🏆':'💀'} <b>${text}</b><br>Skor akhir: <b>${score}</b>.${reward}<br>Tekan ▶ Mulai / Ulang buat main lagi.`);hud()}
function start(id){mode=id||mode;score=0;lives=3;over=false;won=false;rewarded=false;t0=Date.now();frame=0;
 const g=GAMES.find(x=>x.id===mode);$('title').textContent=g.ico+' '+g.name;setMsg(g.help);
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.id===mode));
 INIT[mode]();hud()}
const INIT={
 rpgmini(){S={p:{x:210,y:470},gems:[],slimes:[],cool:0,atk:0};
  for(let i=0;i<8;i++)S.gems.push({x:rnd(40,380),y:rnd(60,420)});
  for(let i=0;i<4;i++)S.slimes.push({x:rnd(40,380),y:rnd(60,300),hp:2})},
 towerdef(){lives=10;S={gold:150,wave:0,enemies:[],towers:[],bullets:[],spawn:0,toSpawn:0,path:[[0,90],[330,90],[330,230],[90,230],[90,370],[330,370],[330,500],[420,500]]};nextWave()},
 balapmotor(){lives=1;S={x:210,speed:5,cars:[],spawn:0,road:0}},
 mazemuncher(){S={};buildMaze()},
 flappycat(){lives=1;S={y:280,vy:0,pipes:[],spawn:0,started:false}},
 platformhutan(){S={p:{x:30,y:430,vy:0,ground:false},cam:0,fruits:[],plats:[[0,480,260],[300,430,150],[500,370,150],[700,430,160],[900,350,150],[1100,420,220]],trees:[]};
  [340,560,760,960,1180].forEach(x=>S.fruits.push({x,y:330,taken:false}));
  for(let x=20;x<1320;x+=90)S.trees.push(x)},
 zombietop(){S={p:{x:210,y:300},zombies:[],bullets:[],spawn:0,cool:0,shot:0}},
};
function nextWave(){S.wave++;S.toSpawn=4+S.wave*2;S.spawn=0;setMsg(`🏰 Gelombang <b>${S.wave}</b> datang! Emas: <b>${S.gold}</b>. Ketuk rumput buat menara (50).`)}
const MAZE=['#############','#.....#.....#','#.##..#..##.#','#o....#....o#','#.##.###.##.#','#...........#','#.##.#.#.##.#','#....#.#....#','#.####.####.#','#...........#','#############'];
function buildMaze(){S.pellets=new Set();S.p={x:6,y:9,dir:[0,0],want:[0,0]};S.ghosts=[{x:6,y:5,c:'#f472b6'},{x:5,y:5,c:'#38bdf8'},{x:7,y:5,c:'#fb923c'}];S.power=0;S.tick=0;
 MAZE.forEach((row,y)=>[...row].forEach((c,x)=>{if(c==='.'||c==='o')S.pellets.add(x+','+y+(c==='o'?',o':''))}))}
function moveVec(sp){let dx=(keys.right?1:0)-(keys.left?1:0),dy=(keys.down?1:0)-(keys.up?1:0);const m=Math.hypot(dx,dy)||1;return[dx/m*sp,dy/m*sp]}
function drawImg(name,x,y,s){const i=IMG[name];if(i&&i.complete&&i.naturalWidth)ctx.drawImage(i,x-s/2,y-s/2,s,s);else{ctx.font=s+'px serif';ctx.textAlign='center';ctx.fillText('⭐',x,y+s/3)}}
function bg(c1,c2){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,c1);g.addColorStop(1,c2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // kembang api Tahun Baru
 for(let i=0;i<24;i++){ctx.fillStyle=`hsla(${(i*47+frame)%360},90%,70%,.7)`;ctx.beginPath();ctx.arc((i*97)%W,(i*61+Math.sin(frame/30+i)*8)%180+20,2.2,0,7);ctx.fill()}}
function text(t,x,y,size=20,color='#fff',align='center'){ctx.fillStyle=color;ctx.font=`900 ${size}px sans-serif`;ctx.textAlign=align;ctx.fillText(t,x,y)}
/* ---------- UPDATE ---------- */
const UPDATE={
 rpgmini(){const[dx,dy]=moveVec(3.4);S.p.x=clamp(S.p.x+dx,24,396);S.p.y=clamp(S.p.y+dy,40,530);S.cool=Math.max(0,S.cool-1);S.atk=Math.max(0,S.atk-1);
  S.gems=S.gems.filter(g=>{if(dist(S.p,g)<34){score+=50;snd(990);return false}return true});
  if(keys.b||keys.a){if(S.atk===0){S.atk=14;snd(520,.07,'sawtooth');S.slimes.forEach(s=>{if(dist(S.p,s)<62)s.hp--});
    S.slimes=S.slimes.filter(s=>{if(s.hp<=0){score+=100;snd(300);return false}return true})}}
  S.slimes.forEach(s=>{const a=Math.atan2(S.p.y-s.y,S.p.x-s.x);s.x+=Math.cos(a)*1.15;s.y+=Math.sin(a)*1.15;
   if(dist(S.p,s)<36&&S.cool===0){lives--;S.cool=70;snd(140,.2);if(lives<=0)endGame(false,'Pahlawan tumbang oleh slime!')}});
  if(!S.gems.length)endGame(true,'Semua permata terkumpul, desa selamat!');hud()},
 towerdef(){frame++;
  if(S.toSpawn>0&&frame%55===0){S.toSpawn--;S.enemies.push({x:-20,y:90,seg:0,hp:26+S.wave*9,max:26+S.wave*9})}
  S.enemies.forEach(e=>{const t=S.path[e.seg+1];if(!t)return;const a=Math.atan2(t[1]-e.y,t[0]-e.x);e.x+=Math.cos(a)*1.25;e.y+=Math.sin(a)*1.25;
   if(Math.hypot(t[0]-e.x,t[1]-e.y)<6)e.seg++});
  S.enemies=S.enemies.filter(e=>{if(e.seg>=S.path.length-1){lives--;snd(130,.25);if(lives<=0)endGame(false,'Markas jebol!');hud();return false}return e.hp>0});
  S.towers.forEach(t=>{t.cd=Math.max(0,(t.cd||0)-1);const e=S.enemies.find(e=>dist(t,e)<118);
   if(e&&t.cd===0){t.cd=26;S.bullets.push({x:t.x,y:t.y-14,target:e});snd(700,.05)}});
  S.bullets=S.bullets.filter(b=>{if(!S.enemies.includes(b.target))return false;const a=Math.atan2(b.target.y-b.y,b.target.x-b.x);
   b.x+=Math.cos(a)*7;b.y+=Math.sin(a)*7;
   if(dist(b,b.target)<16){b.target.hp-=14;if(b.target.hp<=0){score+=40;S.gold+=18;snd(420)}return false}return true});
  if(!S.toSpawn&&!S.enemies.length&&!over){score+=100;S.gold+=60;if(S.wave>=5)endGame(true,'5 gelombang ditahan, markas aman!');else nextWave()}hud()},
 balapmotor(){S.road=(S.road+S.speed)%60;score+=1;S.speed=Math.min(11,5+score/900);
  if(keys.left)S.x-=5;if(keys.right)S.x+=5;S.x=clamp(S.x,70,350);
  if(++S.spawn>Math.max(34,70-score/60)){S.spawn=0;S.cars.push({x:[110,210,310][Math.floor(Math.random()*3)],y:-70,passed:false})}
  S.cars.forEach(c=>{c.y+=S.speed+2.4;
   if(!c.passed&&c.y>470){c.passed=true;score+=25;if(Math.abs(c.x-S.x)<92){score+=40;snd(880);setMsg('🔥 Nyaris! Bonus combo +40')}}
   if(Math.abs(c.x-S.x)<52&&Math.abs(c.y-470)<74)endGame(false,'Tabrakan! Motor masuk bengkel.')});
  S.cars=S.cars.filter(c=>c.y<640);hud()},
 mazemuncher(){S.tick++;if(keys.left)S.p.want=[-1,0];if(keys.right)S.p.want=[1,0];if(keys.up)S.p.want=[0,-1];if(keys.down)S.p.want=[0,1];
  if(S.tick%13)return;const wall=(x,y)=>MAZE[y]&&MAZE[y][x]==='#';
  if(!wall(S.p.x+S.p.want[0],S.p.y+S.p.want[1]))S.p.dir=S.p.want;
  if(!wall(S.p.x+S.p.dir[0],S.p.y+S.p.dir[1])){S.p.x+=S.p.dir[0];S.p.y+=S.p.dir[1]}
  for(const k of[...S.pellets]){const[x,y,o]=k.split(',');if(+x===S.p.x&&+y===S.p.y){S.pellets.delete(k);score+=o?50:10;if(o)S.power=45;snd(o?760:620,.05)}}
  S.power=Math.max(0,S.power-1);
  S.ghosts.forEach(g=>{const opts=[[1,0],[-1,0],[0,1],[0,-1]].filter(d=>!wall(g.x+d[0],g.y+d[1]));
   opts.sort((a,b)=>{const da=Math.abs(g.x+a[0]-S.p.x)+Math.abs(g.y+a[1]-S.p.y),db=Math.abs(g.x+b[0]-S.p.x)+Math.abs(g.y+b[1]-S.p.y);return S.power?db-da:da-db});
   const d=Math.random()<.75?opts[0]:opts[Math.floor(Math.random()*opts.length)];if(d){g.x+=d[0];g.y+=d[1]}
   if(g.x===S.p.x&&g.y===S.p.y){if(S.power){score+=200;g.x=6;g.y=5;snd(300)}else{lives--;snd(140,.25);
    if(lives<=0)endGame(false,'Ketangkap hantu!');else{S.p.x=6;S.p.y=9}}}});
  if(!S.pellets.size)endGame(true,'Labirin bersih, semua titik termakan!');hud()},
 flappycat(){if(keys.a||keys.b){if(!S.flapped){S.flapped=true;S.started=true;S.vy=-8.4;snd(660)}}else S.flapped=false;
  if(!S.started)return;S.vy+=.45;S.y+=S.vy;
  if(++S.spawn>92){S.spawn=0;S.pipes.push({x:440,gap:rnd(150,410),passed:false})}
  S.pipes.forEach(p=>{p.x-=3.1;if(!p.passed&&p.x<90){p.passed=true;score+=100;snd(990)}
   if(Math.abs(p.x-110)<46&&(S.y<p.gap-72||S.y>p.gap+72))endGame(false,'Kucing nabrak pipa!')});
  S.pipes=S.pipes.filter(p=>p.x>-60);
  if(S.y>540||S.y<10)endGame(false,'Kucing jatuh!');hud()},
 platformhutan(){const p=S.p;if(keys.left)p.x-=3.6;if(keys.right)p.x+=3.6;p.x=clamp(p.x,16,1300);
  if((keys.a||keys.b)&&p.ground){p.vy=-11.5;p.ground=false;snd(600)}
  p.vy+=.55;p.y+=p.vy;p.ground=false;
  S.plats.forEach(pl=>{if(p.x>pl[0]&&p.x<pl[0]+pl[2]&&p.y>pl[1]-42&&p.y<pl[1]+8&&p.vy>=0){p.y=pl[1]-42;p.vy=0;p.ground=true}});
  S.fruits.forEach(f=>{if(!f.taken&&Math.abs(f.x-p.x)<36&&Math.abs(f.y-p.y)<52){f.taken=true;score+=80;snd(920)}});
  S.cam=clamp(p.x-150,0,920);
  if(p.y>580){lives--;snd(140,.25);if(lives<=0)endGame(false,'Jatuh ke jurang hutan!');else{p.x=30;p.y=420;p.vy=0}}
  if(p.x>1260)endGame(true,'Sampai bendera finish hutan!');hud()},
 zombietop(){const[dx,dy]=moveVec(3.2);S.p.x=clamp(S.p.x+dx,26,394);S.p.y=clamp(S.p.y+dy,40,530);
  S.cool=Math.max(0,S.cool-1);S.shot=Math.max(0,S.shot-1);
  if(++S.spawn>Math.max(38,80-score/80)){S.spawn=0;const a=rnd(0,6.28);S.zombies.push({x:210+Math.cos(a)*260,y:300+Math.sin(a)*260,hp:2})}
  if((keys.b||keys.a)&&S.shot===0&&S.zombies.length){S.shot=13;const z=[...S.zombies].sort((a,b)=>dist(S.p,a)-dist(S.p,b))[0];
   S.bullets.push({x:S.p.x,y:S.p.y-10,target:z});snd(240,.06,'sawtooth')}
  S.bullets=S.bullets.filter(b=>{if(!S.zombies.includes(b.target))return false;const a=Math.atan2(b.target.y-b.y,b.target.x-b.x);
   b.x+=Math.cos(a)*9;b.y+=Math.sin(a)*9;
   if(dist(b,b.target)<24){b.target.hp--;if(b.target.hp<=0){score+=60;snd(360)}return false}return true});
  S.zombies=S.zombies.filter(z=>z.hp>0);
  S.zombies.forEach(z=>{const a=Math.atan2(S.p.y-z.y,S.p.x-z.x);z.x+=Math.cos(a)*1.35;z.y+=Math.sin(a)*1.35;
   if(dist(S.p,z)<38&&S.cool===0){lives--;S.cool=70;snd(120,.25);if(lives<=0)endGame(false,'Digigit zombie!')}});
  if(score>=1200)endGame(true,'Area bersih dari zombie!');hud()},
};
/* ---------- DRAW ---------- */
const DRAW={
 rpgmini(){bg('#14532d','#052e16');for(let i=0;i<14;i++)drawImg('tree',(i*83)%420,70+(i*97)%460,54);
  S.gems.forEach(g=>drawImg('gem',g.x,g.y+Math.sin(frame/12+g.x)*4,34));
  S.slimes.forEach(s=>drawImg('slime',s.x,s.y,52));drawImg('hero',S.p.x,S.p.y,58);
  if(S.atk>6){ctx.strokeStyle='#fde68a';ctx.lineWidth=5;ctx.beginPath();ctx.arc(S.p.x,S.p.y,48,-.6,1.2);ctx.stroke()}
  text(`💎 ${8-S.gems.length}/8`,210,32,22)},
 towerdef(){bg('#166534','#14532d');ctx.strokeStyle='#d6b25e';ctx.lineWidth=44;ctx.lineJoin='round';ctx.beginPath();
  S.path.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;for(let x=30;x<W;x+=60){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
  for(let y=30;y<H;y+=60){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
  S.towers.forEach(t=>{ctx.strokeStyle='rgba(250,204,21,.25)';ctx.beginPath();ctx.arc(t.x,t.y,118,0,7);ctx.stroke();drawImg('tower',t.x,t.y,54)});
  S.enemies.forEach(e=>{drawImg('enemy',e.x,e.y,44);ctx.fillStyle='#111';ctx.fillRect(e.x-20,e.y-32,40,6);ctx.fillStyle='#22c55e';ctx.fillRect(e.x-20,e.y-32,40*Math.max(0,e.hp/e.max),6)});
  ctx.fillStyle='#fde68a';S.bullets.forEach(b=>{ctx.beginPath();ctx.arc(b.x,b.y,5,0,7);ctx.fill()});
  text(`🏰 Gelombang ${S.wave} · 🪙 ${S.gold}`,210,32,21)},
 balapmotor(){bg('#1e293b','#0f172a');ctx.fillStyle='#334155';ctx.fillRect(50,0,320,H);
  ctx.fillStyle='#f8fafc';[160,260].forEach(x=>{for(let y=-60;y<H;y+=60)ctx.fillRect(x,y+S.road,8,34)});
  ctx.fillStyle='#facc15';ctx.fillRect(50,0,6,H);ctx.fillRect(364,0,6,H);
  S.cars.forEach(c=>drawImg('car',c.x,c.y,76));drawImg('motor',S.x,470,76);
  text(`🏍️ ${Math.floor(score/10)} m`,210,34,22)},
 mazemuncher(){bg('#020617','#1e1b4b');const cs=32,ox=2,oy=60;
  MAZE.forEach((row,y)=>[...row].forEach((c,x)=>{if(c==='#'){ctx.fillStyle='#1d4ed8';ctx.fillRect(ox+x*cs+1,oy+y*cs+1,cs-2,cs-2)}}));
  S.pellets.forEach(k=>{const[x,y,o]=k.split(',');ctx.fillStyle=o?'#fde68a':'#fff7ed';ctx.beginPath();ctx.arc(ox+x*cs+16,oy+y*cs+16,o?9:4,0,7);ctx.fill()});
  S.ghosts.forEach(g=>drawImg('ghost',ox+g.x*cs+16,oy+g.y*cs+16,34));
  drawImg('muncher',ox+S.p.x*cs+16,oy+S.p.y*cs+16,36);
  text(S.power?'⚡ MODE KUAT! Makan hantu!':'🟡 Maze Muncher',210,36,21,S.power?'#fde68a':'#fff')},
 flappycat(){bg('#38bdf8','#0c4a6e');ctx.fillStyle='rgba(255,255,255,.85)';
  for(let i=0;i<6;i++){ctx.beginPath();ctx.ellipse((i*110-frame*.6%660+660)%660-80,70+i*36,42,16,0,0,7);ctx.fill()}
  S.pipes.forEach(p=>{ctx.fillStyle='#16a34a';ctx.fillRect(p.x-34,0,68,p.gap-78);ctx.fillRect(p.x-34,p.gap+78,68,H);
   ctx.fillStyle='#15803d';ctx.fillRect(p.x-40,p.gap-104,80,26);ctx.fillRect(p.x-40,p.gap+78,80,26)});
  ctx.save();ctx.translate(110,S.y);ctx.rotate(clamp(S.vy/28,-.5,.8));drawImg('cat',0,0,62);ctx.restore();
  text(S.started?`🐱 ${score/100} pipa`:'Ketuk / A buat mulai!',210,44,24)},
 platformhutan(){bg('#7dd3fc','#14532d');ctx.save();ctx.translate(-S.cam,0);
  S.trees.forEach(x=>drawImg('tree',x,430,120));
  S.plats.forEach(pl=>{ctx.fillStyle='#92400e';ctx.fillRect(pl[0],pl[1],pl[2],26);ctx.fillStyle='#22c55e';ctx.fillRect(pl[0],pl[1],pl[2],12)});
  S.fruits.forEach(f=>{if(!f.taken)drawImg('fruit',f.x,f.y,42)});
  ctx.fillStyle='#fff';ctx.fillRect(1272,330,6,110);ctx.fillStyle='#ef4444';ctx.beginPath();ctx.moveTo(1278,330);ctx.lineTo(1320,346);ctx.lineTo(1278,362);ctx.fill();
  drawImg('hero',S.p.x,S.p.y,56);ctx.restore();text('🌲 Platform Hutan',210,34,22)},
 zombietop(){bg('#1a2e05','#052e16');for(let i=0;i<10;i++)drawImg('tree',(i*113)%420,60+(i*131)%480,58);
  S.zombies.forEach(z=>drawImg('zombie',z.x,z.y,54));drawImg('hero',S.p.x,S.p.y,58);
  ctx.fillStyle='#fde68a';S.bullets.forEach(b=>{ctx.beginPath();ctx.arc(b.x,b.y,5,0,7);ctx.fill()});
  text(`🧟 Skor target 1200`,210,32,21)},
};
function loop(){frame++;if(!over)UPDATE[mode]();DRAW[mode]();
 if(over){ctx.fillStyle='rgba(2,6,23,.62)';ctx.fillRect(0,0,W,H);text(won?'🏆 MENANG!':'💀 GAME OVER',210,260,38);text('Skor '+score,210,302,24);text('Tekan ▶ Mulai / Ulang',210,340,18,'#bfdbfe')}
 requestAnimationFrame(loop)}
/* ---------- INPUT ---------- */
const KEYMAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'b',KeyX:'a'};
addEventListener('keydown',e=>{const k=KEYMAP[e.code];if(k){keys[k]=true;e.preventDefault()}});
addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k)keys[k]=false});
document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;
 const on=e=>{e.preventDefault();keys[k]=true},off=e=>{e.preventDefault();keys[k]=false};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off)});
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;
 if(mode==='towerdef'&&!over){const gx=Math.round((x-30)/60)*60+30,gy=Math.round((y-30)/60)*60+30;
  const onPath=S.path.some((p,i)=>{const q=S.path[i+1];if(!q)return false;
   const d=Math.abs((q[1]-p[1])*gx-(q[0]-p[0])*gy+q[0]*p[1]-q[1]*p[0])/Math.hypot(q[1]-p[1],q[0]-p[0]);
   return d<34&&gx>=Math.min(p[0],q[0])-10&&gx<=Math.max(p[0],q[0])+10&&gy>=Math.min(p[1],q[1])-10&&gy<=Math.max(p[1],q[1])+10});
  if(S.gold>=50&&!onPath&&!S.towers.some(t=>Math.hypot(t.x-gx,t.y-gy)<40)){S.gold-=50;S.towers.push({x:gx,y:gy,cd:0});snd(520);setMsg(`🏰 Menara terpasang. Emas tersisa <b>${S.gold}</b>.`)}
  else{snd(160);setMsg(onPath?'⚠️ Tidak bisa pasang menara di jalan musuh.':S.gold<50?'⚠️ Emas kurang (butuh 50).':'⚠️ Petak sudah terisi.')}hud();return}
 keys.a=true;setTimeout(()=>keys.a=false,120)});
$('tabs').innerHTML=GAMES.map(g=>`<button type="button" data-id="${g.id}">${g.ico} ${g.name}</button>`).join('')
 +'<button type="button" data-id="kampung">🛵 Kampung Ojol 3D</button>';
document.querySelectorAll('#tabs button').forEach(b=>b.addEventListener('click',()=>{
 if(b.dataset.id==='kampung'){location.href='../../kampung-ojol/';return}
 location.hash=b.dataset.id;start(b.dataset.id)}));
$('start').addEventListener('click',()=>start(mode));
$('mute').addEventListener('click',()=>{muted=!muted;$('mute').textContent=muted?'🔇':'🔊'});
const fromHash=location.hash.replace('#','');
start(GAMES.some(g=>g.id===fromHash)?fromHash:'rpgmini');
window.__arcade8={start,get state(){return{mode,score,lives,over,S}},keys};
loop();
