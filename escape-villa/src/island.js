// Shared outdoor grid. The villa occupies the northwest block.
export const sites=[
 [5.5,29.5,'Warung senja','Di balik struk ada tulisan Nara. “Dia bisa meniru suaraku.”'],
 [36.5,9.5,'Pelataran batu','Ukiran di batu menunjukkan dua saudara dihubungkan seutas benang.'],
 [41.5,32.5,'Kebun kelapa','Foto ini diambil kemarin. Di belakang Nara tampak mobilmu.'],
 [22.5,50.5,'Dermaga','Di foto terakhir, seseorang di dalam mobil menutup telinganya.']
];
export const huts=[[2,23,7,5],[27,24,8,6],[31,3,10,5],[6,39,7,5]];
export const palms=[];
export function island(villa){
  const cells=Array.from({length:56},(_,z)=>Array.from({length:50},(_,x)=>{
    if(z<20 && x<26)return villa[z][x];
    if(x===0||x===49||z===0||z===55)return '#';
    if(z>=47 && (x<21||x>23||z>52))return 'P';
    return '.';
  }));
  for(let x=10;x<=14;x++)cells[19][x]='.';
  for(let z=16;z<=18;z++)cells[z][25]='.';
  for(const [x,z,w,h] of huts){
    for(let i=0;i<w;i++)cells[z][x+i]='#';
    for(let i=0;i<h;i++)cells[z+i][x]=cells[z+i][x+w-1]='#';
  }
  // Garden pond with a pedestrian crossing, between the coast and the villa.
  for(let z=21;z<=31;z++)for(let x=17;x<=24;x++){
    if(z!==26&&z!==27)cells[z][x]='P';
  }
  for(let z=2;z<45;z+=3)for(let x=2;x<49;x+=3){
    if((x>=16&&x<=25&&z>=20&&z<=32)||(x<26&&z<21)||Math.abs(x-12)<3||Math.abs(z-18)<2||Math.abs(z-35)<2||
      Math.abs(x-22)<2||Math.abs(x-36)<2||Math.sin(x*32+z*7)<-.28||
      sites.some(([a,b])=>Math.hypot(a-x,b-z)<3)||
      huts.some(([a,b,w,h])=>x>=a-1&&x<=a+w&&z>=b-1&&z<=b+h))continue;
    cells[z][x]='T';palms.push([x+.5,z+.5]);
  }
  return cells.map(row=>row.join(''));
}
export function district(x,z){
  if(z>43)return 'Pantai · Dermaga';
  if(z<15)return 'Pelataran batu';
  if(x>34)return 'Kebun kelapa';
  if(x<10)return 'Warung senja';
  return 'Jalan pesisir';
}
