import {follow} from './camera.js';
import {tasks,code} from './tower.js';
import {sites,palms} from './island.js?v=600';
// Canvas fallback for browsers without a GPU context. Share world state and controls.
import { ASSET_DATA } from './assets-data.js';
import { PHONE, FURNITURE, CARS, STAIRS, WARDROBES } from './map.js?v=600';

export function createLite(canvas,S,tile){
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  const images={};const back=new Image();back.src='assets/back.webp';
  for(const [key,url] of Object.entries(ASSET_DATA)){
    images[key]=new Image();
    images[key].src=url;
  }
  const maps={};
  for(const [key,file] of Object.entries({villa:'front',jade:'tile1',desk:'desk',rug:'tile3',sky:'sky',plaster:'tile0',stone:'tile1',carving:'tile2',paving:'tile3'})){
    images[key]=new Image();images[key].src=(['stone','paving','sky'].includes(key)?'assets/v4/':'assets/hotel/')+file+'.webp';
  }
  for(const key of ['floor','paving','stone','pool','plaster','rug']){
    const bake=()=>{
      const surface=document.createElement('canvas');surface.width=surface.height=256;
      const b=surface.getContext('2d');b.drawImage(images[key],0,0,256,256);
      maps[key]=b.getImageData(0,0,256,256).data;
    };
    if(images[key].naturalWidth)bake();else images[key].onload=bake;
  }
  // Cache decoded pixels. Avoid rescaling a full WebP hundreds of times per frame.
  const strips=new Map();
  for(const key of ['villa','carving','plaster','jade','desk','stone']){
    const img=images[key];
    const decode=()=>{
      const tex=document.createElement('canvas');
      tex.width=img.width;tex.height=img.height;
      const b=tex.getContext('2d');b.drawImage(img,0,0);
      strips.set(img,b.getImageData(0,0,img.width,img.height));
    };
    if(img.naturalWidth)decode();else img.addEventListener?.('load',decode);
  }
  images.ghost=new Image();
  const svg=document.getElementById('ghostFace').cloneNode(true);
  svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
  images.ghost.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.outerHTML);
  let w,h,focal,depth,ground;
  function resize(){
    const scale=Math.min(1,720/Math.max(innerWidth,innerHeight));
    w=canvas.width=Math.round(innerWidth*scale);
    h=canvas.height=Math.round(innerHeight*scale);
    focal=Math.max(w*.61,h*.64);
    depth=new Float32Array(w);ground=ctx.createImageData(w,h);
  }
  resize();
  function render(){
    const cam=follow(S),{px,py,pitch}=S;
    try{S.px=cam.x;S.py=cam.y;if(cam.d)S.pitch-=.12;draw();}
    finally{Object.assign(S,{px,py,pitch});}
    if(cam.d&&back.naturalWidth){
      const size=Math.min(h*1.5,focal*(S.crouch?1.3:1.74)/cam.d);
      ctx.save();ctx.filter='brightness(.72)';
      ctx.drawImage(back,w/2-size*.327,h*.38+focal*pitch+focal*(1.5-S.jumpY)/cam.d-size+Math.sin(S.stepAcc*8)*2,size*.654,size);
      ctx.restore();
    }
  }
  function draw(){
    const ca=Math.cos(S.pa),sa=Math.sin(S.pa);
    const horizon=h/2+focal*S.pitch,eye=S.shot?.height??(1.5-(S.crouch ? .48 : 0)+S.jumpY);
    const outside=S.floor===1&&(S.py>=16||S.px>=26);
    const bg=ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,outside?'#13233a':'#171113');bg.addColorStop(.5,'#090e17');bg.addColorStop(1,outside?(S.py>=44?'#166477':'#485c43'):'#563b28');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    const time=performance.now()*.001;
    if((outside||S.floor===6)&&images.sky.naturalWidth){
      const sw=Math.max(w,h*1.9);
      // Mirror alternate panels so both sides of every seam share their edge texels.
      const phase=S.pa/Math.PI+.5;
      const offset=(phase-Math.floor(phase))*sw;
      for(let i=0;i<=2;i++){
        const flip=(Math.floor(phase)+i)%2!==0;
        ctx.save();ctx.translate(Math.round(i*sw-offset)+(flip?Math.ceil(sw):0),0);
        if(flip)ctx.scale(-1,1);
        ctx.drawImage(images.sky,0,horizon-h*.77,Math.ceil(sw)+1,h*.83);
        ctx.restore();
      }
    }
    // Perspective texture sampling. Write one scanline at a time, then upload once.
    if(maps.floor&&maps.stone&&maps.pool&&maps.paving){
      const pixels=ground.data;
      const start=Math.max(0,Math.floor(horizon)+1);
      for(let row=start;row<h;row++){
        const d=eye*focal/(row-horizon);
        const dx=-sa*d/focal,dz=ca*d/focal;
        let px=S.px+ca*d-dx*w/2,pz=S.py+sa*d-dz*w/2;
        const lit=(S.light ? .95 : .42)*Math.min(1,6/(d+1));
        for(let x=0;x<w;x++,px+=dx,pz+=dz){
          let map=([2,4,5].includes(S.floor)?maps.rug:maps.plaster)||maps.floor,tint=0,repeat=100;
          if(S.floor===1&&(pz>=16||px>=26)){
            const pier=px>=21&&px<24&&pz>45&&pz<53;
            const pond=px>=17&&px<25&&pz>=21&&pz<32;
            const path=Math.abs(px-12)<2&&pz<35&&pz>=20||Math.abs(pz-35)<1.5||Math.abs(px-22.5)<1.5&&pz>35||Math.abs(px-36.5)<1.5&&pz<35||Math.abs(pz-17.5)<1.5;
            if(pier||pond&&pz>=26&&pz<28)map=maps.floor;
            else if(pond||pz>=47){map=maps.pool;tint=2;repeat=50;}
            else if(path||pz>=43){map=maps.paving;}
            else {map=maps.stone;tint=1;repeat=70;}
          }
          const tx=(px*repeat+(tint===2?time*13:0))&255,ty=(pz*repeat)&255;
          const p=(ty*256+tx)*4,i=(row*w+x)*4;
          pixels[i]=10+map[p]*lit*(tint ? .36 : .83);
          pixels[i+1]=20+map[p+1]*lit*(tint===1 ? .88 : .75);
          pixels[i+2]=27+map[p+2]*lit*(tint===2 ? .96 : .53);
          pixels[i+3]=255;
        }
      }
      if(start<h)ctx.putImageData(ground,0,0,0,start,w,h-start);
    }
    const buffer=ctx.getImageData(0,0,w,h),rgb=buffer.data;
    function strip(img,u,x,top,height,shade=0){
      const tex=strips.get(img);
      if(!tex||height<=0)return;
      const col=Math.min(tex.width-1,Math.max(0,Math.floor(u*tex.width)));
      const end=Math.min(h,Math.ceil(top+height)),inc=tex.height/height;
      const first=Math.max(0,Math.ceil(top)),light=1-shade;
      let idx=(first*w+x)*4;
      for(let y=first;y<end;y++,idx+=w*4){
        const k=(Math.floor((y-top)*inc)*tex.width+col)*4;
        if(tex.data[k+3]<90)continue;
        rgb[idx]=tex.data[k]*light+6*shade;
        rgb[idx+1]=tex.data[k+1]*light+12*shade;
        rgb[idx+2]=tex.data[k+2]*light+21*shade;
      }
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
      const facade=outside&&S.py>16&&dy<0&&gy>=15&&gx<26;
      const stone=outside||gx>=26||gy>=20;
      const tex=images[ch==='#'?(stone?'stone':'plaster'):'carving'];
      const offset=side?S.py+d*dy:S.px+d*dx;
      const wallH=S.floor===6&&(gx===0||gx===25||gy===0||gy===19)?1:outside&&gy===19?1.85:3;
      const top=horizon-(wallH-eye)*focal/d,height=wallH*focal/d;
      if(facade&&images.villa.naturalWidth){
        const plane=(16-S.py)/dy;
        const u=(S.px+dx*plane-11.5)/28+.5;
        if(u>=0&&u<1&&!(plane<4&&ch==="E")){
          strip(images.villa,u,x,horizon-(14-eye)*focal/plane,14*focal/plane);
          if(gy===15)continue;
        }
      }
      if(!outside&&S.floor===1&&gy===10&&gx>=10&&gx<14&&!side&&dy<0&&images.jade.naturalWidth&&images.desk.naturalWidth){
        const col=(offset-10)/4;
        strip(images.jade,offset%1,x,top,height);
        strip(images.desk,col,x,top+height*.13,height*.44);
        continue;
      }
      strip(tex,offset%1,x,top,height,Math.min(.88,.14+d*.042+(side ? .13 : 0)+(S.locked&&!S.power ? .29 : 0)));
    }
    ctx.putImageData(buffer,0,0);
    const objects=[...FURNITURE,...S.items,...S.batts.map(b=>({...b,ico:'🔋'})),
      ...WARDROBES.map(a=>({...a,img:'cabinet',size:1.9})),
      ...CARS.map(a=>({...a,ico:'🚘',size:1.2})),{...STAIRS,floor:S.floor,icon:'lift',size:2.5},
      {x:14,y:4,img:'pool',size:2.2}];
    if(!S.explore&&!S.phone)objects.push({...PHONE,y:PHONE.y+.14,ico:'📱'});
    if(S.hunted)objects.push({...S.ghost,floor:S.ghostFloor,img:'ghost',size:2.2});
    if(S.floor===1){
      for(const [x,y] of palms)objects.push({x,y,img:'tree',size:3.5});
      sites.forEach(([x,y],i)=>{if(!S.photos.has(i))objects.push({x,y,ico:'📷'});});
    }
    if(S.floor===1){
      if(S.locked&&!S.power)objects.push({x:12.84,y:14.4,icon:'panel',size:.65});
      if(S.locked&&S.chapter===3)objects.push({x:11.5,y:15.18,icon:'seal',size:1});
      if(S.incense)objects.push({x:4.5,y:1.8,icon:'lamp',size:.36});
      for(const x of [9.7,15.3])for(let y=21;y<35;y+=3)objects.push({x,y,icon:'lamp',size:.42});
    }
    const task=tasks.find(t=>t.floor===S.floor);
    if(task)objects.push({...task,ico:['⚙️','','','📺','🗝️','📻','Ⓗ'][S.floor],size:1});
    const visible=[];
    for(const obj of objects){
      if(obj.got||(obj.floor??1)!==S.floor)continue;
      const dx=obj.x-S.px,dy=obj.y-S.py,d=dx*ca+dy*sa;
      if(d>.14)visible.push({obj,d,x:w/2+focal*(dy*ca-dx*sa)/d});
    }
    for(const {obj,d,x} of visible.sort((a,b)=>b.d-a.d)){
      if(x<0||x>=w||d>depth[Math.floor(x)]+.02)continue;
      const size=(obj.size||.39)*focal/d;
      const y=horizon+focal*(eye-(obj.ico==='📱'?1.04:obj.size?0:.75))/d;
      const img=images[obj.img];
      if(obj.icon){
        const r=size*.33,cy=y-(obj.icon==='lamp'?1:1.4)*focal/d;
        ctx.save();ctx.translate(x,cy);
        if(obj.icon==='lift'){
          ctx.fillStyle='#d2ae6f';ctx.fillRect(-r,-r*1.5,2*r,3*r);
          ctx.fillStyle='#372a20';
          for(const side of [-1,1])ctx.fillRect(side*r*.47-r*.43,-r*1.08,r*.86,r*2.49);
          ctx.fillStyle='#23180e';ctx.font='bold '+r*.32+'px Georgia';ctx.textAlign='center';ctx.fillText('LIFT   '+code(S.floor),0,-1.17*r);
        }else if(obj.icon==='seal'){
          ctx.strokeStyle='#eb4034';ctx.lineWidth=3;
          for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(-r*1.5,side*r);ctx.lineTo(r*1.5,-side*r);ctx.stroke();}
        }else{
          ctx.fillStyle='#171d23';ctx.fillRect(-r,-r*1.5,2*r,3*r);
          ctx.fillStyle=obj.icon==='lamp'?'#ffe5a6':'#ef4d2d';ctx.shadowColor='#ff8128';ctx.shadowBlur=Math.min(55,size);
          ctx.fillRect(-r*.74,-r*.7,r*1.48,r*1.4);
          if(obj.icon==='lamp'){
            ctx.shadowBlur=0;ctx.fillStyle='#10191c';
            ctx.fillRect(-r*.5,r,r,y-cy-r);
            ctx.beginPath();ctx.moveTo(-r*1.6,-r*.93);ctx.lineTo(0,-r*2.1);ctx.lineTo(r*1.6,-r*.93);ctx.fill();
            ctx.fillRect(-.05*r,-r,.1*r,2*r);ctx.fillRect(-r*1.15,r*.82,2.3*r,r*.28);
          }
        }
        ctx.restore();continue;
      }
      if(obj.x===PHONE.x&&obj.y===PHONE.y&&images.jade.naturalWidth){
        ctx.drawImage(images.jade,x-size*.74,y-size*.88,size*1.48,size*.88);
        ctx.fillStyle='#cca35b';
        for(const f of [.04,.75,.91])ctx.fillRect(x-size*.76,y-size*f,size*1.52,size*.034);
        continue;
      }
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
    beam.addColorStop(0,S.light?'#ffd88614':'#00051466');
    beam.addColorStop(1,'#02040a90');ctx.fillStyle=beam;ctx.fillRect(0,0,w,h);
  }
  return {resize,render,getQuality:()=>'lite',setQuality:()=>'lite',stats:()=>({quality:'lite'})};
}
