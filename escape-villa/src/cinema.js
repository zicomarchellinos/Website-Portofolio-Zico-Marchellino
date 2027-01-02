// Each dolly shot has a duration, camera endpoints, gaze target and subtitle.
const sequences={
  arrival:[
    [4,[22.5,3,51.5],[22.5,1.85,47.2],[21,1.45,39],'Pesisir Bali   /   22.57','Sudah tujuh malam Nara menghilang.'],
    [5,[35.7,2.25,14],[36.7,1.6,10],[36.5,1.1,6],'Pesan baru   /   Nara','“Kak… ini aku. Tolong ambil ponselku di resepsionis.”'],
    [4.5,[12.6,2.4,27.5],[11.5,1.65,21.1],[11.5,1.65,15.6],'Panggilan terakhir','“Aku tunggu di mobil.”']
  ],
  seal:[
    [1.8,[11.4,1.5,12.98],[11.55,1.5,13.24],[11.5,1.34,15.65],'23.00   /   Resepsionis','Pintu terbanting. Gerendelnya bergerak sendiri.'],
    [3.9,[11.55,1.45,13.48],[11.18,1.42,13.28],[9.5,1.45,13.5],'Nara','“Panel di samping pintu, Kak. Cepat, nyalakan listriknya!”']
  ],
  escape:[[4,[11.5,1.7,18.3],[9.35,1.5,17.7],[6.2,1.1,17.5],'05.16   /   Parkiran','“Kak? Kita pulang, ya. Aku takut.”']],
  echo:[[4,[11.5,1.55,16.9],[11.5,1.55,14],[11.5,1.2,12.15],'Tujuh hari kemudian','“Kak… gantikan aku sebentar.”']]
};
const $=id=>document.getElementById(id);
let current;
export function cinema(S,sequence,done){
  current={sequence,done,index:0,time:0,pose:[S.px,S.py,S.pa,S.pitch,S.floor]};
  S.mode='cinema';S.floor=1;
  document.exitPointerLock?.();
  $('hud').classList.add('hidden');
  $('cinema').classList.remove('hidden');
  $('skipScene').onclick=()=>finish(S);
  frame(S,0);
}
function finish(S){
  if(!current)return;
  const {pose,done}=current;current=null;
  [S.px,S.py,S.pa,S.pitch,S.floor]=pose;
  S.shot=null;S.keys={};S.joy={x:0,y:0};
  $('cinema').classList.add('hidden');
  S.mode='play';$('hud').classList.remove('hidden');
  done();
}
export function frame(S,dt){
  if(!current)return;
  const shots=sequences[current.sequence];
  current.time+=dt;
  if(current.time>=shots[current.index][0]){
    current.time=0;current.index++;
    if(current.index===shots.length){finish(S);return;}
  }
  const [duration,a,b,[x,y,z],title,line]=shots[current.index];
  const t=current.time/duration;
  const blend=matchMedia('(prefers-reduced-motion: reduce)').matches ? .5 : t*t*(3-2*t);
  const [px,height,py]=a.map((v,i)=>v+(b[i]-v)*blend);
  S.px=px;S.py=py;S.pa=Math.atan2(z-py,x-px);S.pitch=(y-height)/Math.max(2,Math.hypot(z-py,x-px))*.35;
  S.shot={height,x,y,z};
  if($('shotTitle').textContent!==title){
    $('shotTitle').textContent=title;$('shotLine').textContent=line;
  }
  $('fadeShot').style.opacity=Math.max(0,1-Math.min(current.time,duration-current.time)*4);
}
