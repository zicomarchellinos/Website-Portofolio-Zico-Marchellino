import {rowsFor,tileAt} from './map.js?v=600';
export function follow(s){
 const dx=Math.cos(s.pa),dy=Math.sin(s.pa),rows=rowsFor(s.floor);
 let d=0;
 if(s.third&&!s.shot&&!s.hidden){
  for(let i=1;i<=24;i++){
   const x=s.px-i*.1*dx,y=s.py-i*.1*dy;
   const blocked=[-.16,.16].some(k=>{
    const a=x-k*dy,b=y+k*dx,c=tileAt(rows,a,b);
    return '#GT'.includes(c)||c==='E'&&!s.entranceOpen||c==='D'&&!s.doors.has([s.floor,Math.floor(a),Math.floor(b)].join(','));
   });
   if(blocked)break;
   d=i*.1;
  }
 }
 if(d<.86)d=0;
 return {x:s.px-d*dx,y:s.py-d*dy,d};
}
