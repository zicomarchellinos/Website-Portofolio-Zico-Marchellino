import * as T from './vendor/three.module.min.js';
import {panel,altar} from './mission.js?v=500';

export function buildEstate(g,up,{box,cyl,sph,glowSprite,tex,M}){
  const jade=new T.MeshStandardMaterial({map:tex('jade'),roughness:.24});
  const ivory=new T.MeshStandardMaterial({map:tex('marble',2,1),roughness:.36});
  const masonry=new T.MeshStandardMaterial({map:tex('brick',4,1),roughness:.65});
  const teak=new T.MeshStandardMaterial({map:tex('floor',2,1),color:0x965d41,roughness:.46});
  const skyMat=new T.MeshBasicMaterial({map:tex('sky',2,1),side:T.BackSide,fog:false,depthWrite:false,toneMapped:false});
  skyMat.map.wrapS=T.MirroredRepeatWrapping;
  const sky=new T.Mesh(new T.CylinderGeometry(35,35,36,64,1,true),skyMat);
  sky.userData.dynamic=true;sky.renderOrder=-5;g.add(sky);
  // Stepped guest wings, projecting cornices and a central illuminated atrium.
  for(let level=0;level<4;level++){
    const y=3.2+level*2.85;
    box(g,26,2.85,7,13,y+1.425,12.45,ivory);
    box(g,26.4,.22,7.6,13,y,12.5,jade);
    box(g,26.45,.055,.09,13,y+.11,16.31,M.brass);
    for(let i=0;i<10;i++){
      const x=1.3+2.6*i;
      box(g,1.93,2.42,.16,x,y+1.45,16,M.iron);
      box(g,1.74,2.24,.04,x,y+1.45,16.1,(i*7+level*3)%5===1?jade:M.glassGlow);
      box(g,.054,2.28,.07,x,y+1.45,16.13,M.brass);
      for(const h of [.77,2.16])box(g,1.85,.06,.08,x,y+h,16.14,M.brass);
      box(g,2.12,.12,.47,x,y+.26,16.12,ivory);
    }
  }
  box(g,26.5,.35,7.8,13,14.66,12.5,ivory);
  for(let i=0;i<=10;i++){
    const x=i*2.6;
    box(g,.39,14.95,.46,x,7.48,16.17,ivory);
    box(g,.065,12,.07,x,8.4,16.44,M.brass);
    for(const y of [2.23,13.53]){
      cyl(g,.09,.09,.64,x,y,16.52,M.lampGlow);
      glowSprite(g,x,y,16.61,0xffbb64,1.5,.4);
    }
  }
  for(let i=-3;i<=3;i++){
    const h=12.95-.53*Math.abs(i);
    box(g,.76,h,.6,11.5+i*.79,3.25+h/2,16.68,jade);
    box(g,.062,h,.045,11.5+i*.79,3.25+h/2,17,M.brass);
    box(g,.64,.15,.12,11.5+i*.79,3.2+h,17,M.lampGlow);
  }
  box(g,5.25,1.82,.1,11.5,11,17.12,new T.MeshBasicMaterial({map:tex('desk')}));
  box(g,6.65,.37,3.6,11.5,3.48,17.72,jade);
  for(const y of [3.32,3.64])box(g,6.72,.05,3.66,11.5,y,17.72,M.brass);
  for(const x of [8.6,14.4]){
    cyl(g,.21,.23,3.28,x,1.64,18.86,jade,20);
    for(const y of [.16,2.99,3.19])cyl(g,.28,.28,.12,x,y,18.86,M.brass,20);
  }
  for(let i=0;i<8;i++)cyl(g,.08,.08,.04,9+i*.72,3.28,19,M.lampGlow);
  // Gate terrace and a repeating lantern walk leading back to the coast.
  for(const x of [9.7,15.3]){
    box(g,.89,3.9,.95,x,1.95,19.55,masonry);
    for(const y of [.3,3.62])box(g,1.15,.33,1.2,x,y,19.55,M.stone);
    for(let z=21;z<35;z+=3){
      box(g,.42,.76,.42,x,.38,z,M.brick);
      box(g,.36,.29,.36,x,.9,z,M.lampGlow);
      box(g,.53,.09,.53,x,1.08,z,M.woodDark);
      glowSprite(g,x,1,z+.2,0xff9638,1.7,.4);
    }
  }
  // Backlit reception and tiered chandelier.
  box(g,3.88,2.93,.1,12,1.49,11.09,jade);
  box(g,3.75,1.25,.08,12,1.98,11.2,new T.MeshBasicMaterial({map:tex('desk')}));
  for(const y of [1.34,2.62])box(g,3.84,.028,.09,12,y,11.23,M.brass);
  for(let j=0;j<3;j++){
    const r=.77-.22*j,y=3.06-j*.21;
    cyl(g,r,r,.052,13,y,13.5,M.brass,36);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      cyl(g,.035,.017,.27,13+r*Math.sin(a),y-.16,13.5+r*Math.cos(a),M.lampGlow,6);
    }
  }
  glowSprite(g,13,2.65,13.5,0xffcc82,2.5,.36);
  for(const [group,x,z,width] of [[g,11.5,13.69,2.6],[g,4.5,3.5,3.4],[g,14,7.5,4.4],[up,4.5,3.5,4.5]]){
    box(group,width,.016,2.5,x,.012,z,M.carpet);
    for(const a of [-1,1])box(group,width-.12,.008,.04,x,.024,z+1.16*a,M.carpetTrim);
    for(const a of [-1,1])box(group,.035,.008,2.35,x+a*(width/2-.09),.024,z,M.carpetTrim);
  }
  const green=new T.MeshBasicMaterial({color:0xd33919});
  box(g,.09,.75,.53,panel.x,1.45,panel.y,M.iron);
  for(let i=-1;i<=1;i++){
    box(g,.065,.12,.33,10.16,1.43+i*.19,panel.y,i===0?green:M.brass);
  }
  const rope=new T.MeshBasicMaterial({color:0xff2a24});
  const seal=new T.Group();seal.userData.dynamic=true;g.add(seal);
  for(const r of [-.62,.62])box(seal,1.23,.038,.05,11.5,1.4,15.28,rope).rotation.z=r;
  const smoke=new T.Group();smoke.userData.dynamic=true;g.add(smoke);
  const smokePuffs=[];
  for(let i=0;i<7;i++)smokePuffs.push(glowSprite(smoke,altar.x,1,altar.y,0xffdbab,.28,.16));
  for(const x of [3.3,5.7]){
    box(g,.24,2.8,.24,x,1.4,1.42,M.woodDark);
    box(g,.31,.16,.31,x,2.58,1.42,M.brass);
  }
  box(g,2.95,.21,.45,4.5,2.78,1.42,teak);
  const motes=new Float32Array(330);
  for(let i=0;i<motes.length;i++)motes[i]=Math.random()*(i%3===1?2.9:14)- (i%3===1?0:7);
  const dust=new T.BufferGeometry();dust.setAttribute('position',new T.BufferAttribute(motes,3));
  const particles=new T.Points(dust,new T.PointsMaterial({color:0xffcd86,size:.024,transparent:true,opacity:.45,depthWrite:false}));
  g.add(particles);
  return (s,t,camera)=>{
    sky.position.copy(camera.position);sky.position.y+=9;
    green.color.setHex(s.power?0x76ffd4:0xff3810);
    seal.visible=s.locked;smoke.visible=s.incense;
    smokePuffs.forEach((p,i)=>{
      const u=(t*.4+i/7)%1;
      p.position.set(4.5+Math.sin(6*u+t)*u*.16,1.05+u,1.68);
      p.scale.setScalar(.22+u*.4);
    });
    particles.position.set(camera.position.x,.09*Math.sin(t),camera.position.z);
    particles.rotation.y=t*.035;
  };
}

