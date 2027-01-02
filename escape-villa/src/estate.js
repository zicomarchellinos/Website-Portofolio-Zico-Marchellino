import * as T from './vendor/three.module.min.js';
import {panel,altar} from './mission.js?v=400';

export function buildEstate(g,up,{box,cyl,sph,glowSprite,tex,M}){
  const roofMat=new T.MeshStandardMaterial({map:tex('brick',5,2),color:0x69798a,roughness:.55});
  const masonry=new T.MeshStandardMaterial({map:tex('brick',4,1),roughness:.65});
  const teak=new T.MeshStandardMaterial({map:tex('floor',2,1),color:0x965d41,roughness:.46});
  const skyMat=new T.MeshBasicMaterial({map:tex('sky',2,1),side:T.BackSide,fog:false,depthWrite:false,toneMapped:false});
  skyMat.map.wrapS=T.MirroredRepeatWrapping;
  const sky=new T.Mesh(new T.CylinderGeometry(35,35,36,64,1,true),skyMat);
  sky.userData.dynamic=true;sky.renderOrder=-5;g.add(sky);
  // Sloped roof planes with a short ridge, contrasting timber fascia and brass finials.
  function hip(x,y,z,w,d,h){
    const a=w/2,b=d/2,r=Math.max(.18,a-b*.77);
    const pts=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b],[-r,h,0],[r,h,0]];
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));
    geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,.27,.5,.73,.5],2));
    geo.setIndex([0,4,1,1,4,5,1,5,2,2,5,3,3,5,4,3,4,0]);
    geo.computeVertexNormals();
    const cap=new T.Mesh(geo,roofMat);cap.position.set(x,y,z);g.add(cap);
    box(g,w,.17,d,x,y-.08,z,M.woodDark);
    box(g,w+.06,.045,d+.06,x,y-.11,z,M.brass);
    box(g,2*r+.38,.19,.25,x,y+h,z,M.woodDark);
    for(const side of [-1,1])cyl(g,.012,.14,.49,x+side*r,y+h+.16,z,M.brass);
  }
  hip(12.5,6.18,14.2,27.8,6.6,2.2);
  hip(11.5,6.55,15,7.8,7,2.8);
  hip(11.5,3.5,16.48,4.4,2.6,1.03);
  hip(12.46,3.98,19.65,7.3,2.2,1.28);
  for(const x of [3.8,20.3])hip(x,6.38,14.6,7,6.5,2.24);
  for(let j=0;j<24;j++){
    const x=j+1;
    box(g,.09,.82,.09,x,3.89,16.85,M.woodDark);
    for(const d of [.27,.52,.77])box(g,.04,.71,.04,x+d,3.84,16.85,teak);
  }
  box(g,25,.12,.13,13,4.29,16.85,M.woodDark);
  box(g,25,.18,1.25,13,3.41,16.3,teak);
  for(const x of [1.2,5.8,9.4,13.6,17.5,21.5,24.6]){
    box(g,.18,2.6,.18,x,4.74,16.7,M.woodDark);
    box(g,.42,.29,.42,x,5.85,16.7,teak);
    box(g,.34,3.2,.35,x,1.62,16.24,masonry);
    box(g,.48,.45,.48,x,.22,16.24,M.stone);
    box(g,.46,.09,.46,x,2.8,16.24,M.brass);
    cyl(g,.13,.15,.44,x,2.38,16.57,M.lampGlow);
    for(const y of [2.15,2.62])cyl(g,.175,.175,.065,x,y,16.57,M.iron);
    glowSprite(g,x,2.39,16.72,0xff9735,1.45,.46);
  }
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
  // Reception screen, carving, floor runners and beam lights.
  box(g,2.74,1.94,.1,11.5,1.87,11.1,teak);
  for(let j=-10;j<=10;j++)box(g,.035,1.94,.045,11.5+j*.128,1.87,11.17,M.woodDark);
  for(let j=0;j<3;j++){
    const rim=new T.Mesh(new T.TorusGeometry(.28+j*.07,.014,6,40),M.brass);
    rim.position.set(11.5,2,11.22);g.add(rim);
  }
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    box(g,.04,.22,.04,11.5+.19*Math.sin(a),2+.19*Math.cos(a),11.23,M.brass).rotation.z=-a;
  }
  for(const [group,x,z,width] of [[g,11.5,13.69,2.6],[g,4.5,3.5,3.4],[g,14,7.5,4.4],[up,4.5,3.5,4.5]]){
    box(group,width,.016,2.5,x,.012,z,M.carpet);
    for(const a of [-1,1])box(group,width-.12,.008,.04,x,.024,z+1.16*a,M.carpetTrim);
    for(const a of [-1,1])box(group,.035,.008,2.35,x+a*(width/2-.09),.024,z,M.carpetTrim);
  }
  const green=new T.MeshBasicMaterial({color:0xd33919});
  box(g,.09,.75,.53,panel.x,1.45,panel.y,M.iron);
  for(let i=-1;i<=1;i++){
    box(g,.065,.12,.33,12.84,1.43+i*.19,panel.y,i===0?green:M.brass);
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

