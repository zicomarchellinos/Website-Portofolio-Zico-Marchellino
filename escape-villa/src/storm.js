// Drifting dust and chandelier glow, anchored to the cover-sized lobby illustration.
const canvas=document.getElementById('weather'), ctx=canvas.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const drops=Array.from({length:120},()=>[Math.random(),Math.random(),.35+Math.random()]);
let previous=-100, still=false;
export function drawStorm(now){
  if(now-previous<33) return;
  previous=now;
  if(reduce.matches){
    if(!still) ctx.clearRect(0,0,canvas.width,canvas.height);
    still=true; return;
  }
  still=false;
  const scale=Math.min(1,1440/innerWidth,950/innerHeight);
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const t=now*.001,k=Math.max(w/1672,h/941);
  const left=(w-1672*k)*(w/h <= .8 ? .76 : .5),top=(h-941*k)*.5;
  ctx.clearRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  const light=(x,y,r,color)=>{
    x=x*k+left;y=y*k+top;
    const grad=ctx.createRadialGradient(x,y,0,x,y,r*k);
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
    ctx.fillStyle=grad;ctx.fillRect(x-r*k,y-r*k,r*k*2,r*k*2);
  };
  const pulse=Math.pow(Math.max(0,Math.cos(.57*t)),90);
  light(1540,430,690,'rgba(128,178,226,'+pulse*.24+')');
  light(1270,150,320,'rgba(255,180,76,'+(.19+.045*Math.sin(3*t)+.029*Math.sin(t*13))+')');
  ctx.fillStyle='#ffe0a7';
  for(const [x,y,s] of drops){
    const py=((y*h+t*9*s)%(h+32))-16;
    const px=x*w+Math.sin(y*20+t*.45)*24;
    ctx.globalAlpha=s*(.18+.13*Math.cos(t*s+x*12));
    ctx.beginPath();ctx.arc(px,py,s*1.35,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
}
