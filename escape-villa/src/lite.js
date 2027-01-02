import {sites,palms} from './island.js?v=320';
// Canvas fallback for browsers without a GPU context. Share world state and controls.
import { ASSET_DATA } from './assets-data.js';
import { PHONE, FURNITURE, CARS, STAIRS, WARDROBES } from './map.js?v=320';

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
    const horizon=h/2+focal*S.pitch,eye=S.shot?.height??(1.5-(S.crouch ? .48 : 0)+S.jumpY);
    const outside=S.floor===1&&(S.py>=16||S.px>=26);
    const bg=ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,outside?'#13233a':'#171113');bg.addColorStop(.5,'#090e17');bg.addColorStop(1,outside?(S.py>=44?'#166477':'#485c43'):'#563b28');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    if(outside){
      const t=performance.now()*.001;
      const moon=Math.atan2(-25,15)-S.pa;
      if(Math.cos(moon)>.1){
        const x=w/2+focal*Math.tan(moon),y=horizon-h*.29;
        const glow=ctx.createRadialGradient(x,y,0,x,y,h*.19);
        glow.addColorStop(0,'#efffff');glow.addColorStop(.18,'#cce8f8');glow.addColorStop(.19,'#72a3cb55');glow.addColorStop(1,'#729ab800');
        ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
      }
      // Project ground strips using the same perspective as the wall rays.
      for(let row=Math.max(0,Math.floor(horizon)+1);row<h;row+=3){
        const d=eye*focal/(row-horizon);
        if(d>48)continue;
        for(let x=0;x<w;x+=5){
          const u=(x-w/2)/focal,px=S.px+d*(ca-u*sa),pz=S.py+d*(sa+u*ca);
          if(pz<19&&px<26)continue;
          const pier=px>=21&&px<24&&pz>45&&pz<53;
          const path=Math.abs(px-12)<2&&pz<35&&pz>=20||Math.abs(pz-35)<1.5||Math.abs(px-22.5)<1.5&&pz>35||Math.abs(px-36.5)<1.5&&pz<35||Math.abs(pz-17.5)<1.5;
          const seam=Math.floor(px*3+Math.floor(pz*3)*.5)%2===0;
          ctx.globalAlpha=Math.max(.1,1-d/34);
          ctx.fillStyle=pier?(Math.floor(pz*6)%2?'#715440':'#604536'):
            pz>=47?(Math.sin(t*2+pz*12+px*2)>.7?'#478490':'#135d6b'):
            pz>=43?'#817763':path?(seam?'#696662':'#625e59'):(seam?'#2a523f':'#284837');
          ctx.fillRect(x,row,5,3);
        }
      }
      ctx.globalAlpha=1;
    }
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
      if(outside && (gx===49||gy===55||gx===0||gy===0)) continue;
      const tex=images[ch==='#'&&(gx>=26||gy>=20)?'brick':ch==='G'?'irongate':ch==='#'?'wall':'door'];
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
    if(S.floor===1){
      for(const [x,y] of palms)objects.push({x,y,img:'tree',size:3.5});
      sites.forEach(([x,y],i)=>{if(!S.photos.has(i))objects.push({x,y,ico:'📷'});});
    }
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
    if(outside){
      ctx.strokeStyle='#b1ddff38';ctx.beginPath();
      for(let i=0;i<72;i++){
        const x=(i*91.7)%w,y=(i*138.3+performance.now()*.32)%h;
        ctx.moveTo(x,y);ctx.lineTo(x-1,y+9);
      }
      ctx.stroke();
    }
    const beam=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.56);
    beam.addColorStop(0,S.light?'#ffd88632':'#00051499');
    beam.addColorStop(1,'#02040aed');ctx.fillStyle=beam;ctx.fillRect(0,0,w,h);
  }
  return {resize,render,getQuality:()=>'lite',setQuality:()=>'lite',stats:()=>({quality:'lite'})};
}
