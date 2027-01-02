import {tasks,floors,labels,code} from './tower.js';
import {rowsFor,STAIRS,ENTRANCE,PHONE,GATE,CARS,roomName,solid} from './map.js?v=600';
import {sites} from './island.js?v=600';
export const panel={x:10.09,y:14.4}, altar={x:4.5,y:2.1};
const marks=[
  ['Ambil ponsel Nara',PHONE],['Pulihkan listrik',panel],
  ['Restoran · cari kemenyan','kemenyan'],['Nyalakan dupa di altar',altar],
  ['Kolam · ambil bunga dan kartu','bunga'],['Suite 207 · cari keris','keris'],
  ['Putus benang di pintu',ENTRANCE],['Jawab panggilan di gerbang',GATE]
];
export function stage(s){
  return !s.phone?0:!s.power?1:s.chapter===0?2:!s.incense?3:s.chapter===1?4:s.chapter===2?5:s.locked?6:7;
}
export function goal(s){
  if(s.rescue&&s.side<tasks.length){
    const t=tasks[s.side];
    return t.floor===s.floor?t:{...STAIRS,text:'Lift '+code(t.floor)+' · '+floors[t.floor]};
  }
  if(s.floor!==1&&s.floor!==2)return {...STAIRS,text:'Kembali ke lift'};
  const i=stage(s);
  let [text,p]=marks[i];
  if(typeof p==='string')p=s.items.find(a=>a.id===p);
  if(!s.locked&&i===0&&s.waypoint!=null&&s.floor===1){
    const [x,y,name]=sites[s.waypoint];
    return {x,y,text:name};
  }
  if(s.explore && (s.py<16&&s.px<26||s.floor===2))return null;
  if(!i&&(s.py>=15||s.px>=26))return {...ENTRANCE,text:'Masuk ke Grand Senja'};
  if((p.floor||1)!==s.floor)return {...STAIRS,text:s.floor===1?'Naik lift ke Suite 207':'Turun ke lobi'};
  return {...p,text};
}
// Route through doors the player can open, avoiding parked cars and the counter.
export function route(s,goal){
  if(!goal)return [];
  const rows=rowsFor(s.floor),W=rows[0].length;
  const start=Math.floor(s.py)*W+Math.floor(s.px),end=Math.floor(goal.y)*W+Math.floor(goal.x);
  const prev=new Int32Array(rows.length*W).fill(-1),q=[start];
  prev[start]=start;
  for(let i=0;i<q.length;i++){
    const k=q[i];
    if(k===end){
      const path=[];
      for(let j=k;j!==start;j=prev[j])path.push([j%W+.5,Math.floor(j/W)+.5]);
      return path.reverse();
    }
    for(const n of [k+1,k-1,k+W,k-W]){
      if(prev[n]!==-1)continue;
      const x=n%W,y=Math.floor(n/W),ch=rows[y][x];
      if(solid(ch))continue;
      if(s.floor===1&&n!==end&&((ch==='E'&&s.locked)||(x===11&&y===12)||
        CARS.some(c=>Math.abs(c.x-x-.5)<1&&Math.abs(c.y-y-.5)<1.5)))continue;
      prev[n]=k;q.push(n);
    }
  }
  return [];
}
export function missionHUD(s,$){
  const p=goal(s),i=stage(s),room=roomName(s.floor,s.px,s.py).replace(/^[^a-zA-Z]+/,'');
  $('location').textContent=room;
  $('stepNo').textContent=s.rescue?'EVAKUASI  /  '+(s.side+1)+' DARI 5':s.explore?'JELAJAH  /  FOTO '+s.photos.size+' DARI 4':'BAB '+String(i+1).padStart(2,'0')+'  /  08';
  const d=p?Math.hypot(p.x-s.px,p.y-s.py):0;
  $('objective').textContent=p?p.text+(d>1.5?'  ·  '+Math.ceil(d)+' m':''):'Jelajahi hotel';
  $('progress').style.width=(s.rescue?(s.side+1)/5:s.explore?s.photos.size/4:(i+1)/8)*100+'%';
}
export function chart(canvas,s,large=false){
  const ctx=canvas.getContext('2d'),rows=rowsFor(s.floor);
  const w=canvas.width,h=canvas.height, inside=s.floor!==1||s.py<19&&s.px<25;
  const span=large?(inside?28:58):(inside?13:25);
  const u=Math.min(w,h)/span;
  const cx=large?(inside?13:25):s.px,cy=large?(inside?10:28):s.py;
  const X=x=>w/2+(x-cx)*u,Y=y=>h/2+(y-cy)*u;
  const rect=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(X(x),Y(y),a*u+.45,b*u+.45);};
  const dot=(x,y,r,c)=>{ctx.beginPath();ctx.arc(X(x),Y(y),r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();};
  ctx.fillStyle='#0b1c21';ctx.fillRect(0,0,w,h);
  rect(0,0,rows[0].length,rows.length,'#19372f');
  rect(0,0,26,20,'#1c282e');
  if(s.floor===1){
    for(const [x,y,a,b] of [[10,20,4,15],[1,33.5,48,3],[21,35,3,18],[35,8,3,27],[25,16,12,3]])rect(x,y,a,b,'#4b554e');
    for(const c of CARS)rect(c.x-.7,c.y-1.3,1.4,2.6,'#576362');
  }
  const colors={'#':'#74827f',P:'#18657b',E:'#ffd281',D:'#b18051',T:'#32624a'};
  for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){
    const color=colors[rows[y][x]];if(color)rect(x,y,1,1,color);
  }
  const p=goal(s),points=route(s,p);
  ctx.lineWidth=large?4:3;ctx.strokeStyle='#ffd288';ctx.beginPath();ctx.moveTo(X(s.px),Y(s.py));
  for(const [x,y] of points)ctx.lineTo(X(x),Y(y));
  ctx.stroke();
  if(s.floor===1)sites.forEach(([x,y],i)=>{if(!s.photos.has(i))dot(x,y,5,'#76efff')});
  if(s.hunted&&s.ghostFloor===s.floor)dot(s.ghost.x,s.ghost.y,6,'#ff6e60');
  dot(STAIRS.x,STAIRS.y,5,'#74bdff');
  if(large){
    ctx.font='600 16px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#102124';ctx.fillStyle='#e3e9dc';
    const names=labels[s.floor]?[...labels[s.floor],[22,12,'Lift']]:!inside?[[13,10,'GRAND SENJA'],...sites]:s.floor===2?[[5,3,'Suite 207'],[14,4,'Suite 208'],[21,3,'Perpustakaan'],[14,16,'Galeri'],[21,12,'Lift']]:[[5,3,'Altar'],[13,4,'Kolam'],[21,3,'Deluxe 108'],[5,8,'Restoran'],[14,7,'Lounge'],[5,13,'Biliar'],[19,12,'Lift'],[12,14,'Resepsi'],[12,18,'Parkir']];
    for(const [x,y,n] of names){ctx.strokeText(n,X(x),Y(y)-9);ctx.fillText(n,X(x),Y(y)-9);}
  }
  if(p){dot(p.x,p.y,9,'#151612');dot(p.x,p.y,6,'#ffc367');}
  ctx.save();ctx.translate(X(s.px),Y(s.py));ctx.rotate(s.pa);ctx.fillStyle='#fff';
  ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(-9,9);ctx.lineTo(-5,0);ctx.lineTo(-9,-9);ctx.closePath();ctx.fill();ctx.restore();
  ctx.fillStyle='#fff1cf';ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.fillText('U',w/2,23);
}
