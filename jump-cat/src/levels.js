export const LEVELS=[
 {name:'Atap Pasar Pagi',sub:'Naik ke atap warung ikan',height:2600,gap:104,move:0.08,crumble:0.05,spike:0.05,sky:['#ffe8c7','#ffd1a9','#fff7e8'],roof:'#8a4b32',accent:'#e86a33'},
 {name:'Gang Lampion',sub:'Lewati lampion dan jemuran',height:3400,gap:116,move:0.18,crumble:0.12,spike:0.1,sky:['#cdeffd','#8fd3e8','#fff3d6'],roof:'#315c63',accent:'#0e7c86'},
 {name:'Menara Bulan',sub:'Lompatan terakhir ke bulan',height:4300,gap:126,move:0.26,crumble:0.18,spike:0.15,sky:['#20264d','#4a4e7a','#f7c8a0'],roof:'#2b2f4a',accent:'#f2b544'}
];
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
export function buildLevel(index){
 const L=LEVELS[index],rand=rng(1234+index*777),platforms=[],items=[],hazards=[];
 platforms.push({x:110,y:0,w:200,h:18,type:'start'});
 let y=-120,x=160;
 while(y>-L.height+180){
  const w=92+rand()*58;
  x=Math.max(8,Math.min(420-w-8,x+(rand()-0.5)*230));
  const r=rand();
  const type=r<L.move?'moving':r<L.move+L.crumble?'crumble':'normal';
  const p={x,y,w,h:16,type,baseX:x,phase:rand()*6.28,range:34+rand()*42,state:0,timer:0};
  platforms.push(p);
  if(rand()<0.62)items.push({x:x+w/2,y:y-30,type:rand()<0.28?'fish':'coin',taken:false,bob:rand()*6.28});
  if(rand()<L.spike&&type==='normal')hazards.push({x:x+12+rand()*(w-36),y:y-13,w:24,h:13});
  y-=78+rand()*(L.gap-58);
 }
 platforms.push({x:105,y:-L.height,w:210,h:20,type:'goal'});
 items.push({x:210,y:-L.height-52,type:'fish',taken:false,bob:0,goal:true});
 return{...L,platforms,items,hazards};
}
