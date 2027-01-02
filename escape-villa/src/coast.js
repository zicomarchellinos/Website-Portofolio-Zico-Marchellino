import * as T from './vendor/three.module.min.js';
import {palms,huts,sites} from './island.js?v=500';

// Build once, then batch all fixed meshes with the existing hotel geometry.
export function coast(g,{box,cyl,sph,glowSprite,tex,M}){
  const matte=color=>new T.MeshLambertMaterial({color});
  const land=matte(0x486142),sand=matte(0xb09c73),bark=matte(0x6a4830);
  const stone=new T.MeshStandardMaterial({map:tex('path',2,6),color:0xd4cfbf,roughness:.53});
  const water=new T.MeshPhongMaterial({map:tex('pool',12,4),color:0x2c7f93,emissive:0x063244,shininess:85});
  box(g,50,.1,27,25,-.05,33.5,land);
  box(g,24,.1,20,38,-.05,10,land);
  box(g,50,.04,4,25,0,45,sand);
  box(g,100,.1,40,25,-.08,67,water);
  box(g,3,.22,8,22.5,.045,49,M.wood);
  for(let z=45;z<=53;z+=2)for(const x of [21.08,23.92]){
    cyl(g,.09,.12,.85,x,.33,z,bark);
    sph(g,.09,x,.78,z,M.lampGlow);
  }
  for(const [x,z,w,d] of [[12,27.5,4,15],[26,35,48,3],[22.5,40.5,3,9],[36.5,21,3,27],[31,17.5,11,3]]){
    box(g,w,.04,d,x,.012,z,stone);
  }
  for(const [x,z,w,d] of huts){
    const cx=x+w/2,cz=z+d/2;
    box(g,w,.14,d,cx,.055,cz,M.wood);
    box(g,w,2.8,1,cx,1.4,z+.5,M.brick);
    for(const side of [x+.5,x+w-.5])box(g,1,2.8,d,side,1.4,cz,M.woodDark);
    for(const sign of [-1,1]){
      box(g,w+1,.18,d*.64,cx,3.22,cz+sign*d*.27,M.woodDark).rotation.x=sign*.34;
      box(g,.9,1.25,.09,cx+sign*1.55,1.55,z+1.06,M.glassGlow);
    }
    box(g,w+.85,.16,.2,cx,3.79,cz,M.brass);
    sph(g,.16,cx,2.56,z+d,M.lampGlow);
    glowSprite(g,cx,2.5,z+d,0xff9933,1.9,.5);
  }
  // Palm leaves curve downward along the midrib, each tree shares the same mesh.
  const vertices=[];
  for(let j=0;j<9;j++){
    const angle=j*2.4,reach=1.65+.24*Math.cos(j*3);
    const edge=(i,side)=>{
      const u=i/6,r=u*reach,w=Math.sin(Math.PI*u)*.3*side;
      return [Math.cos(angle)*r-Math.sin(angle)*w,1.8*u-(2.5+.66*Math.sin(j))*u*u-.12*Math.abs(w),Math.sin(angle)*r+Math.cos(angle)*w];
    };
    for(let i=0;i<6;i++)vertices.push(...edge(i,-1),...edge(i,1),...edge(i+1,1),...edge(i,-1),...edge(i+1,1),...edge(i+1,-1));
  }
  const fronds=new T.BufferGeometry();
  fronds.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  fronds.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));
  fronds.computeVertexNormals();
  const leaf=matte(0x37723c);leaf.side=T.DoubleSide;
  for(const [x,z] of palms){
    const h=4+Math.sin(x+z);
    cyl(g,.11,.25,h,x,h/2,z,bark);
    const mesh=new T.Mesh(fronds,leaf);mesh.position.set(x,h,z);mesh.rotation.y=x+z;g.add(mesh);
  }
  for(const x of [9.8,14.8])for(let i=0;i<6;i++){
    box(g,1.4-i*.16,.62,1.4-i*.16,x,.31+i*.62,20.65,i%2?M.stone:M.brick);
  }
  for(const [x,z] of [[9,24],[15,29],[9,34],[26,33],[35,19],[38,27],[21,40]]){
    cyl(g,.035,.08,2.6,x,1.3,z,M.iron);
    cyl(g,.19,.17,.44,x,2.58,z,M.lampGlow);
    cyl(g,.07,.29,.15,x,2.88,z,M.iron);
    glowSprite(g,x,2.57,z,0xffb357,1.6,.62);
  }
  box(g,8,.04,11,21,.02,26.5,water);
  for(let i=0;i<29;i++)box(g,.34,.12,2,16.1+.35*i,.1,27,i%2?M.wood:M.woodDark);
  for(const z of [26,28]){
    for(let i=0;i<=5;i++)cyl(g,.06,.08,1,16.2+i*1.9,.53,z,M.woodDark);
    box(g,9.7,.085,.08,21,.9,z,M.wood);
  }
  for(let i=0;i<42;i++){
    const z=21.55+(i*1.61)%10;
    if(z<26||z>28)cyl(g,.24,.23,.022,17.55+(i*2.77)%7,.072,z,M.leaf);
  }
  // Visible rocky limits along the inland edges.
  for(let i=0;i<50;i+=2){
    for(const [x,z] of [[49.9,i],[i,0],[0,i]])if(z<47&&(x>25||z>=20))
      sph(g,1.22,x,.15,z,M.stone,1,1.4+.52*Math.sin(i),1);
  }
  const photos=sites.map(([x,z])=>{
    const photo=new T.Group();photo.position.set(x,0,z);photo.userData.dynamic=true;g.add(photo);
    box(photo,.46,.57,.06,0,1.12,0,M.white);
    box(photo,.39,.41,.08,0,1.16,0,M.glassGlow);
    glowSprite(photo,0,1.38,0,0x6feaff,1.2,.65);
    return photo;
  });
  const moonMat=new T.MeshBasicMaterial({color:0xe0faff,fog:false});
  const disc=sph(g,1.1,0,0,0,moonMat);disc.userData.dynamic=true;
  const light=new T.DirectionalLight(0x93c7ff,1.1);light.position.set(5,10,6);g.add(light);
  return (t,S,camera)=>{
    const outside=S.py>=16||S.px>=26;
    light.intensity=outside?1.15:.06;
    disc.visible=false;
    disc.position.copy(camera.position).add(new T.Vector3(15,14,-25));
    water.map.offset.y=t*.024%1;
    photos.forEach((p,i)=>{
      p.visible=!S.photos?.has(i);
      p.rotation.y=Math.atan2(camera.position.x-p.position.x,camera.position.z-p.position.z);
      p.position.y=.075*Math.sin(t*2+i);
    });
  };
}
