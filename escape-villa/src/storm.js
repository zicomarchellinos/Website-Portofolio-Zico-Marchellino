// Foreground rain and pool ripples, anchored to the cover-sized lobby illustration.
const canvas=document.getElementById('weather'), ctx=canvas.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const drops=Array.from({length:320},()=>[Math.random(),Math.random(),.35+Math.random()]);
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
  light(1470,75,940,'rgba(128,178,226,'+pulse*.32+')');
  for(const [x,y] of [[1286,309],[1125,457],[1035,595]]){
    light(x,y,115,'rgba(255,133,45,'+(.21+.075*Math.sin(5*t+x)+.04*Math.sin(t*11))+')');
  }
  ctx.strokeStyle='#badced';
  for(const [x,y,s] of drops){
    const py=((y*h+t*430*s)%(h+32))-16;
    const px=x*(w+55)-py*.055;
    ctx.globalAlpha=s*.13;
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-.8*s,py+14*s);ctx.stroke();
  }
  for(let i=0;i<65;i++){
    const [x,y,s]=drops[i],p=(t*s+i*.61)%1;
    ctx.globalAlpha=(1-p)*.27;
    ctx.beginPath();ctx.ellipse(left+k*(595+1060*x),top+k*(737+202*y),k*(2+p*31),k*(1+4*p),0,0,Math.PI*2);ctx.stroke();
  }
  ctx.globalAlpha=1;
}
