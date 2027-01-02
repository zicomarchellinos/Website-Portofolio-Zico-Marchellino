// Canvas fallback for browsers without a GPU context. Share world state and controls.
import { ASSET_DATA } from './assets-data.js';
import { PHONE, FURNITURE, CARS, STAIRS, WARDROBES } from './map.js?v=310';

export function createLite(canvas,S,tile){
  const ctx=canvas.getContext('2d',{alpha:false});
  const images={};
  for(const [key,url] of Object.entries(ASSET_DATA)){
    images[key]=new Image();
    images[key].src=url;
  }
  images.ghost=new Image();
  const svg=document.getElementById('ghostFace').cloneNode(true);
  svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
  images.ghost.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.outerHTML);
  let w,h,focal,depth;
  function resize(){
    const scale=Math.min(1,720/Math.max(innerWidth,innerHeight));
    w=canvas.width=Math.round(innerWidth*scale);
    h=canvas.height=Math.round(innerHeight*scale);
    focal=Math.max(w*.61,h*.64);
    depth=new Float32Array(w);
  }
  resize();
  function render(){
    const ca=Math.cos(S.pa),sa=Math.sin(S.pa);
    const horizon=h/2+focal*S.pitch,eye=1.5-(S.crouch ? .48 : 0)+S.jumpY;
    const bg=ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#171113');bg.addColorStop(.5,'#090e17');bg.addColorStop(1,'#563b28');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    // Walk the map grid one cell at a time. Distances are along the camera axis.
    for(let x=0;x<w;x++){
      const u=(x-w/2)/focal,dx=ca-u*sa,dy=sa+u*ca;
      const sx=dx<0?-1:1,sy=dy<0?-1:1;
      let gx=Math.floor(S.px),gy=Math.floor(S.py);
      const ax=1/Math.max(.00001,Math.abs(dx)),ay=1/Math.max(.00001,Math.abs(dy));
      let tx=(sx>0?gx+1-S.px:S.px-gx)*ax,ty=(sy>0?gy+1-S.py:S.py-gy)*ay;
      let side,d,ch;
      for(let i=0;i<64;i++){
        side=tx<ty;
        if(side){gx+=sx;d=tx;tx+=ax;}else{gy+=sy;d=ty;ty+=ay;}
        ch=tile(gx,gy);
        if('#DG'.includes(ch)||(ch==='E'&&!S.entranceOpen)) break;
      }
      d=depth[x]=Math.max(.06,d);
      const tex=images[ch==='G'?'irongate':ch==='#'?'wall':'door'];
      const offset=side?S.py+d*dy:S.px+d*dx;
      const top=horizon-(3-eye)*focal/d,height=3*focal/d;
      if(tex.naturalWidth) ctx.drawImage(tex,Math.floor((offset%1)*tex.width),0,1,tex.height,x,top,1,height);
      ctx.fillStyle='rgba(6,12,21,'+Math.min(.95,.2+d*.069+(side ? .13 : 0))+')';
      ctx.fillRect(x,top,1,height);
    }
    const objects=[...FURNITURE,...S.items,...S.batts.map(b=>({...b,ico:'🔋'})),
      ...WARDROBES.map(a=>({...a,img:'cabinet',size:1.9})),
      ...CARS.map(a=>({...a,ico:'🚘',size:1.2})),{...STAIRS,floor:S.floor,ico:'🪜',size:1.6},
      {x:14,y:4,img:'pool',size:2.2}];
    if(!S.explore&&!S.phone)objects.push({...PHONE,y:PHONE.y+.14,ico:'📱'});
    if(S.hunted)objects.push({...S.ghost,floor:S.ghostFloor,img:'ghost',size:2.2});
    const visible=[];
    for(const obj of objects){
      if(obj.got||(obj.floor||1)!==S.floor)continue;
      const dx=obj.x-S.px,dy=obj.y-S.py,d=dx*ca+dy*sa;
      if(d>.14)visible.push({obj,d,x:w/2+focal*(dy*ca-dx*sa)/d});
    }
    for(const {obj,d,x} of visible.sort((a,b)=>b.d-a.d)){
      if(x<0||x>=w||d>depth[Math.floor(x)]+.02)continue;
      const size=(obj.size||.39)*focal/d;
      const y=horizon+focal*(eye-(obj.ico==='📱'?1.04:obj.size?0:.75))/d;
      const img=images[obj.img];
      if(img?.naturalWidth){
        const sh=obj.img==='pool'?size*.27:size;
        ctx.globalAlpha=obj.img==='ghost'?1:.76;
        ctx.drawImage(img,x-size/2,y-sh,size,sh);ctx.globalAlpha=1;
      }else if(obj.ico){
        ctx.fillStyle='#ffc983';ctx.textAlign='center';ctx.font=size+'px sans-serif';
        ctx.fillText(obj.ico,x,y);
      }
    }
    const beam=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.56);
    beam.addColorStop(0,S.light?'#ffd88632':'#00051499');
    beam.addColorStop(1,'#02040aed');ctx.fillStyle=beam;ctx.fillRect(0,0,w,h);
  }
  return {resize,render,getQuality:()=>'lite',setQuality:()=>'lite',stats:()=>({quality:'lite'})};
}
