import {decks,tasks} from './tower.js';
import {follow} from './camera.js';
import {buildEstate} from './estate.js?v=600';
import {coast} from './coast.js?v=600';
// Escape the Hotel v5 — true 3D (Three.js MIT) hotel mesh.
// Model dibangun prosedural (bukan model Sketchfab/Silent Hill).
// Tekstur CC0 dari assets-data (Poly Haven/ambientCG via GitHub zuujis-cc0).
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { Reflector } from './vendor/Reflector.js';
import * as THREE from './vendor/three.module.min.js';
import { VILLA, PHONE, MAP, MAP2, ITEMS, BATTERIES, WARDROBES, MIRROR, POOL, GATE, ENTRANCE, CARS, STAIRS, WINDOWS, FURNITURE } from './map.js?v=600';
import { ASSET_DATA } from './assets-data.js';

const FLOOR_Y = {0:-3.6,1:0,2:3.6,3:7.2,4:10.8,5:14.4,6:18};
const WALL_H = 3.2;

export function createVillaScene(canvas, S) {
  const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  let quality = localStorage.getItem('villaQuality') || (isTouch ? 'rendah' : 'sedang');
  if (!['rendah','sedang','tinggi'].includes(quality)) quality = 'rendah';
  const DPR_CAP = { rendah: 1, sedang: 1.35, tinggi: 1.65 };
  let dprScale = 1; // adaptif: turun otomatis saat FPS rendah
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'rendah' && !isTouch, powerPreference: 'high-performance', stencil: false, depth: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DPR_CAP[quality]));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060913);
  scene.fog = new THREE.FogExp2(0x152534, 0.031);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 44);

  // ---------- tekstur CC0 ----------
  const loader = new THREE.TextureLoader();
  function tex(name, rx = 1, ry = 1) {
    const files={wall:'tile0',brick:'tile1',door:'tile2',path:'tile3',sky:'sky'};
    const hotel={wall:'tile0',marble:'tile0',jade:'tile1',door:'tile2',rug:'tile3',desk:'desk'};
    const t = loader.load(hotel[name]?'assets/hotel/'+hotel[name]+'.webp':files[name] ? 'assets/v4/'+files[name]+'.webp' : ASSET_DATA[name] || `assets/${name}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = quality !== 'rendah' ? 2 : 1;
    return t;
  }
  const asset = file => new URL('../assets/v3/' + file, import.meta.url).href;
  const plants = [], lamps = [], mirrors = [];
  const M = {
    wall: new THREE.MeshStandardMaterial({ roughness: .84, map: tex('wall') }),
    wall2: new THREE.MeshStandardMaterial({ roughness: .84, map: tex('wall'), color: 0xcbb59a }),
    brick: new THREE.MeshLambertMaterial({ map: tex('brick') }),
    floor: new THREE.MeshStandardMaterial({ map: tex('marble', 9, 7), roughness: .28 }),
    floor2: new THREE.MeshStandardMaterial({ map: tex('rug', 12, 10), color: 0xffe3cb, roughness: .7 }),
    ceil: new THREE.MeshLambertMaterial({ color: 0x2a2118 }),
    wood: new THREE.MeshStandardMaterial({ roughness: .84, color: 0x5a3a20 }),
    woodDark: new THREE.MeshStandardMaterial({ roughness: .84, color: 0x38220f }),
    door: new THREE.MeshStandardMaterial({ map: tex('door'), roughness: .62 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd7ad62, metalness: .48, roughness: .32 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: .45 }),
    carpet: new THREE.MeshLambertMaterial({ color: 0xffffff, map:tex('rug',3,2) }),
    carpetTrim: new THREE.MeshLambertMaterial({ color: 0xc9a24d }),
    sofa: new THREE.MeshLambertMaterial({ color: 0x274b5c }),
    cushion: new THREE.MeshLambertMaterial({ color: 0x8a3324 }),
    white: new THREE.MeshLambertMaterial({ color: 0xe8e2d4 }),
    blanket: new THREE.MeshLambertMaterial({ color: 0x5c1f2e }),
    felt: new THREE.MeshLambertMaterial({ color: 0x14663c }),
    marble: new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: .35 }),
    stone: new THREE.MeshLambertMaterial({ color: 0x8d8578 }),
    leaf: new THREE.MeshLambertMaterial({ color: 0x1d4a26 }),
    leafRed: new THREE.MeshLambertMaterial({ color: 0x4a1a12 }),
    poolTile: new THREE.MeshStandardMaterial({ map: tex('pooltiles', 4, 1), roughness: .3 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xbdd6e8, roughness: .08 }),
    glassGlow: new THREE.MeshLambertMaterial({ map: tex('window'), emissive: 0xff8c3a, emissiveIntensity: .85, emissiveMap: tex('window') }),
    lampGlow: new THREE.MeshBasicMaterial({ color: 0xffb45e }),
    redGlow: new THREE.MeshBasicMaterial({ color: 0xff3b2f }),
  };
  for (const m of [M.wall,M.wall2]) {
    m.bumpMap = m.map;
    m.bumpScale = .014;
  }
  let grain;
  function updateTimber() {
    const size = quality === 'tinggi' ? 2048 : 512;
    if (grain?.userData.size === size) return;
    grain?.dispose();
    grain = loader.load(asset('grain'+size+'.webp'));
    grain.userData.size = size;
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    for (const m of [M.wood,M.woodDark,M.door]) {
      m.bumpMap = grain;
      m.roughnessMap = grain;
      m.roughness = m === M.floor || m === M.floor2 ? .78 : 1;
      m.bumpScale = .012;
      m.needsUpdate = true;
    }
  }
  updateTimber();
  // Shallow water. Calculate slopes in world space and reflect the four lanterns
  // analytically so mobile GPUs do not need a second scene render.
  const waterTime = { value: 0 };
  const waterMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { clock: waterTime, tiles: { value: tex('pooltiles', 3, 2) } },
    vertexShader: `
      varying vec3 world;
      void main(){
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      uniform sampler2D tiles;
      uniform float clock;
      float glint(vec3 ray, vec2 lamp){
        vec3 dir = normalize(vec3(lamp.x,.26,lamp.y) - vec3(world.x,0.,world.z));
        float d = max(0.,dot(ray,dir));
        return pow(d,95.) + .16*pow(d,15.);
      }
      void main(){
        vec2 p = world.xz - vec2(14.,3.5);
        float a = sin(dot(p,vec2(14.,21.))+clock*2.2);
        float b = sin(dot(p,vec2(-29.,12.))-clock*2.8+a*.75);
        float c = cos(dot(p,vec2(37.,56.))+clock*3.3+b);
        vec2 slope = vec2(.064*a-.046*b,.045*a+.067*b)+.027*c;
        vec3 eye = normalize(cameraPosition-world);
        vec3 n = normalize(vec3(slope.x,1.,slope.y));
        vec3 ray = reflect(-eye,n);
        float fresnel = pow(1.-clamp(dot(eye,n),0.,1.),4.);
        vec3 bed = texture2D(tiles,p*.33+slope*.22-eye.xz*.06).rgb;
        vec3 teal = (bed+.25)*vec3(.025,.39,.34)*(.83+.25*a*b+.12*c);
        float glow = glint(ray,vec2(11.4,1.6))+glint(ray,vec2(16.6,1.6))
                   + glint(ray,vec2(11.4,5.4))+glint(ray,vec2(16.6,5.4));
        vec3 sky = vec3(.12,.24,.39)*(.6+ray.y);
        gl_FragColor = vec4(mix(teal,sky,.09+.78*fresnel)+glow*vec3(2.,.65,.13),.93);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });

  // ---------- helper mesh ----------
  const boxGeoCache = new Map();
  function box(parent, w, h, d, x, y, z, mat, ry = 0) {
    const key = `${w}|${h}|${d}`;
    if (!boxGeoCache.has(key)) boxGeoCache.set(key, new THREE.BoxGeometry(w, h, d));
    const m = new THREE.Mesh(boxGeoCache.get(key), mat);
    m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
  }
  const geoCache = new Map();
  function cachedGeo(key, make) { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); }
  function cyl(parent, r1, r2, h, x, y, z, mat, seg = 8) {
    const m = new THREE.Mesh(cachedGeo(`c${r1}|${r2}|${h}|${seg}`, () => new THREE.CylinderGeometry(r1, r2, h, seg)), mat);
    m.position.set(x, y, z); parent.add(m); return m;
  }
  function sph(parent, r, x, y, z, mat, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Mesh(cachedGeo(`s${r}`, () => new THREE.SphereGeometry(r, 10, 8)), mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
  }
  let glowTex = null; const glowMatCache = new Map();
  function glowSprite(parent, x, y, z, color, scale = 1.2, opacity = .5) {
    if (!glowTex) { const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); glowTex = new THREE.CanvasTexture(c); }
    const key = color + '|' + opacity;
    if (!glowMatCache.has(key)) glowMatCache.set(key, new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false }));
    const sp = new THREE.Sprite(glowMatCache.get(key));
    sp.position.set(x, y, z); sp.scale.set(scale, scale, 1); parent.add(sp); return sp;
  }

  // ---------- cahaya ----------
  scene.add(new THREE.HemisphereLight(0x7697c4, 0x67472e, 1.1));
  const flash = new THREE.SpotLight(0xffe6b8, 0, 14, .59, .76, 1.45); scene.add(flash); scene.add(flash.target);
  renderer.shadowMap.type = THREE.PCFShadowMap;
  flash.shadow.mapSize.set(512, 512);
  flash.shadow.camera.near = .12;
  flash.shadow.bias = -.00035;
  flash.shadow.normalBias = .022;
  const pointLights = [];
  const moon = new THREE.PointLight(0x84baff, 0, 7, 2);
  moon.position.set(13.5,4.1,3.6);
  scene.add(moon);
  function point(x, y, z, color, intensity, dist = 9) {
    const p = new THREE.PointLight(color, intensity, dist, 1.6); p.position.set(x, y, z); scene.add(p); pointLights.push(p); return p;
  }
  // Hanya 2 point light: posisinya dipindah ke zona terdekat pemain tiap frame.
  const zoneLightA = point(14, 2.4, 3.5, 0x2ee6c8, 16, 11);
  const zoneLightB = point(14, 2.6, 12, 0xff9a3c, 14, 12);
  const ZONES = [
    [11.5,2.4,17,0xffad53,17],[12,2.6,26,0xffb469,14],[10,2.5,35,0xffad53,12],[36,3,26,0xff9646,14],[36,2.5,8,0xff9c43,13],[22,2.3,46,0x67c7ec,14],[5,2.5,27,0xffbb67,13],[11.5,2.55,12.65,0xffaf62,8],[14,2.4,3.5,0x2ee6c8,16],[14,2.6,12,0xff9a3c,14],[4.5,2.6,12.5,0xffb45e,10],
    [4.5,2.4,2.5,0xff3b2f,9],[21.5,2.6,4,0xff9a3c,10],[21.5,2.6,16.5,0xffb45e,10],
    [17,FLOOR_Y[2]+2.6,11.5,0xffa050,16],[4.5,FLOOR_Y[2]+2.6,7.5,0xff9a3c,11],
    [21.5,FLOOR_Y[2]+2.6,4,0xff9a3c,10],[13,2.6,17.5,0xffa050,12]];

  const doorPivots = new Map(); // "floor,x,y" -> {pivot, open01}
  const lanterns = [];

  function buildFloor(floor, rows) {
    const g = new THREE.Group(); const baseY = FLOOR_Y[floor]; g.position.y = baseY; scene.add(g);
    const W = rows[0].length, H = rows.length;
    // lantai + plafon + balok
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), floor===1?M.floor:floor===2?M.floor2:(floor===0||floor===6?M.floor:M.floor2).clone());
    fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2, 0, H / 2); g.add(fl);
    // Leave an open courtyard over the pool, with a timber frame.
    const roof = (x,z,w,h) => {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h), M.ceil);
      panel.rotation.x = Math.PI/2;
      panel.position.set(x+w/2,WALL_H,z+h/2);
      g.add(panel);
    };
    if (floor === 1) {
      roof(0,0,W,1.5); roof(0,5.5,W,10.5);
      roof(0,1.5,11,4); roof(17,1.5,W-17,4);
      for (const z of [1.5,5.5]) box(g,6.2,.27,.18,14,3.1,z,M.wood);
    } else if(floor!==6) roof(0,0,W,H);
    for (let x = 2; floor!==6 && x < W; x += 3) {
      if (floor === 1 && x === 14) {
        box(g,.18,.22,1.5,x,3.09,.75,M.woodDark);
        box(g,.18,.22,10.5,x,3.09,10.75,M.woodDark);
      } else {const length=floor===1?16:H; box(g,.18,.22,length,x,3.09,length/2,M.woodDark);}
    }
    // Bake contact shading once per floor. UVs of the floor span the entire map.
    const shade = document.createElement('canvas');
    shade.width = W*24; shade.height = H*24;
    const ctx = shade.getContext('2d');
    ctx.fillStyle = 'white'; ctx.fillRect(0,0,shade.width,shade.height);
    ctx.scale(24,24);
    ctx.fillStyle = '#111'; ctx.shadowColor = '#000'; ctx.shadowBlur = 12;
    rows.forEach((row,z) => [...row].forEach((cell,x) => {
      if (cell === '#') ctx.fillRect(x,z,1,1);
    }));
    ctx.shadowBlur = 0;
    for (const f of FURNITURE.filter(f => f.floor === floor)) {
      const r = f.size * 1.25;
      const grad = ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,r);
      grad.addColorStop(0,'rgba(0,0,0,.86)');
      grad.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle = grad; ctx.fillRect(f.x-r,f.y-r,2*r,2*r);
    }
    fl.material.aoMap = new THREE.CanvasTexture(shade);

    // dinding (instanced) + skirting/cornice
    const wallCells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rows[y][x] === '#') wallCells.push([x, y]);
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, WALL_H, 1), floor === 1 ? M.wall : M.wall2, wallCells.length);
    const mtx = new THREE.Matrix4();
    wallCells.forEach(([x, y], i) => { mtx.setPosition(x + .5, WALL_H / 2, y + .5); inst.setMatrixAt(i, mtx); });
    g.add(inst);
    // panel kayu bawah dinding (wainscot ala hotel) di sel dinding yang bersebelahan lantai
    const trimMat = new THREE.MeshStandardMaterial({map:tex('jade'),roughness:.28});
    for (const [x, y] of wallCells) {
      const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
      for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy;
        if (ny < 0 || ny >= H || nx < 0 || nx >= W) continue;
        const ch = rows[ny][nx];
        if (ch === '#' || ch === 'P') continue;
        const horiz = dy !== 0;
        box(g, horiz ? 1 : .06, .95, horiz ? .06 : 1, x + .5 + dx * .53, .48, y + .5 + dy * .53, trimMat);
        box(g, horiz ? 1 : .08, .07, horiz ? .08 : 1, x + .5 + dx * .53, .99, y + .5 + dy * .53, M.brass);
        box(g, horiz ? 1 : .08, .09, horiz ? .08 : 1, x + .5 + dx * .53, WALL_H - .16, y + .5 + dy * .53, M.wood);
      }
    }
    // jendela: bingkai + kaca bercahaya + mullion + sill, di muka dinding ke arah interior
    for (const key of WINDOWS[floor]||[]) {
      const [x, y] = key.split(',').map(Number);
      let dir = [0, 1];
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nx = x + dx, ny = y + dy;
        if (ny >= 0 && ny < H && nx >= 0 && nx < W && rows[ny][nx] !== '#') { dir = [dx, dy]; break; }
      }
      const horiz = dir[1] !== 0, fx = x + .5 + dir[0] * .52, fz = y + .5 + dir[1] * .52;
      const win = new THREE.Group(); win.position.set(fx, 1.85, fz); win.rotation.y = horiz ? (dir[1] > 0 ? 0 : Math.PI) : (dir[0] > 0 ? Math.PI / 2 : -Math.PI / 2); g.add(win);
      box(win, .92, 1.5, .07, 0, 0, 0, M.woodDark);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.38), M.glassGlow); glass.position.z = .045; win.add(glass);
      box(win, .05, 1.38, .03, 0, 0, .06, M.woodDark);
      box(win, .8, .05, .03, 0, .23, .06, M.woodDark); box(win, .8, .05, .03, 0, -.23, .06, M.woodDark);
      box(win, 1.02, .07, .16, 0, -.79, .03, M.marble);
      glowSprite(win, 0, 0, .25, 0xff9a3c, 1.7, .28);
    }
    // pintu: kusen + daun pintu berengsel + handle kuningan + nomor kamar (lantai 2)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rows[y][x] === 'D') {
      const wallLR = (rows[y][x - 1] === '#' || rows[y][x + 1] === '#');
      const alongX = wallLR; // dinding horizontal -> daun pintu sejajar X
      const grp = new THREE.Group(); grp.position.set(x + .5, 0, y + .5); grp.rotation.y = alongX ? 0 : Math.PI / 2; g.add(grp);
      box(grp, 1.04, WALL_H - 2.25, .3, 0, 2.25 + (WALL_H - 2.25) / 2, 0, floor === 1 ? M.wall : M.wall2); // lintel
      box(grp, .1, 2.25, .34, -.47, 1.12, 0, M.woodDark); box(grp, .1, 2.25, .34, .47, 1.12, 0, M.woodDark);
      box(grp, 1.04, .1, .34, 0, 2.28, 0, M.woodDark);
      const pivot = new THREE.Group(); pivot.position.set(-.42, 0, 0); pivot.userData.isDoorPivot = true; grp.add(pivot);
      const leaf = box(pivot, .84, 2.18, .07, .42, 1.09, 0, M.door);
      sph(pivot, .045, .74, 1.05, .09, M.brass); cyl(pivot, .018, .018, .1, .74, 1.05, .04, M.brass).rotation.x = Math.PI / 2;
      box(pivot, .05, .16, .02, .74, .88, .055, M.brass); // lubang kunci
      const num=floor===2?({'4,5':'207','9,2':'207','17,2':'208'})[x+','+y]:y===5&&x===22?'108':null;
      if(num){
        const plate=document.createElement('canvas');plate.width=256;plate.height=96;
        const pen=plate.getContext('2d');pen.fillStyle='#122522';pen.fillRect(0,0,256,96);
        pen.fillStyle='#f7d284';pen.font='bold 78px Georgia';pen.textAlign='center';pen.fillText(num,128,74);
        const enamel=new THREE.CanvasTexture(plate);enamel.colorSpace=THREE.SRGBColorSpace;
        box(grp,.52,.21,.04,0,2.55,.16,M.brass);
        box(grp,.48,.18,.02,0,2.55,.19,new THREE.MeshBasicMaterial({map:enamel}));
      }
      doorPivots.set(`${floor},${x},${y}`, { pivot, open01: 0 });
    }
    return g;
  }
  const g1 = buildFloor(1, VILLA), g2 = buildFloor(2, MAP2);

  const groups={1:g1,2:g2};
  const beacons=[];
  for(const task of tasks){
    const {floor:f,x,y:z}=task;
    const room=groups[f]=buildFloor(f,decks[f]);
    const color=[0xff5424,0,0,0x79eaff,0xffad54,0xffd694,0x8ebfff][f];
    for(const [a,b] of [[22,11],[x,z],[13,11],[5,16],[5,4]]){
      ZONES.push([a,FLOOR_Y[f]+2.5,b,color,18,f]);
      if(f!==6)box(room,1.15,.05,.16,a,3,b,M.lampGlow);
    }
    if(f===0){
      box(room,2,1.2,1.3,x,.6,z,M.iron);
      for(let j=-4;j<=4;j++)box(room,.07,.82,.09,x+j*.18,.65,z+.66,M.stone);
      for(const a of [12,17,22])box(room,.08,.02,7,a,.02,5,M.carpetTrim);
    }else if(f===3){
      const screen=new THREE.MeshBasicMaterial({color:0x65acbd});
      for(let i=-1;i<=1;i++)for(let j=0;j<=1;j++){
        box(room,1.35,.82,.16,x+i*1.42,1+j*.94,1.2,M.iron);
        box(room,1.23,.71,.04,x+i*1.42,1+j*.94,1.31,screen);
      }
    }else if(f===4){
      box(room,10,.23,3,x,.12,2.5,M.wood);
      for(let i=-10;i<=10;i++)cyl(room,.24,.24,3,x+i*.45,1.6,1.3,M.blanket);
      for(let i=0;i<20;i++)cyl(room,.06,.03,.46,x+Math.sin(i*Math.PI/10),2.7,10+Math.cos(i*Math.PI/10),M.lampGlow);
    }else if(f===5){
      box(room,1,.83,.6,x,.42,z,M.wood);box(room,.45,.3,.25,x,1,z,M.iron);cyl(room,.01,.01,.6,x+.18,1.36,z,M.brass);
    }else{
      const ring=new THREE.Mesh(new THREE.RingGeometry(4.6,4.85,64),M.white);
      ring.rotation.x=-Math.PI/2;ring.position.set(x,.03,z);room.add(ring);
      for(const i of [-1,1])box(room,.6,.04,5,x+i*1.4,.04,z,M.white);
      box(room,3,.04,.6,x,.04,z,M.white);
      for(let i=0;i<16;i++)sph(room,.11,x+5*Math.cos(i*Math.PI/8),.15,z+5*Math.sin(i*Math.PI/8),M.redGlow);
      cyl(room,.04,.21,8,22,4,3,M.iron);sph(room,.14,22,8,3,M.redGlow);
    }
    const b=glowSprite(room,x,1.5,z,0xffdf77,1.2,.92);beacons.push([b,task]);
  }
  const hero=new THREE.Sprite(new THREE.SpriteMaterial({map:loader.load('assets/back.webp',t=>t.colorSpace=THREE.SRGBColorSpace),transparent:true,depthWrite:false,alphaTest:.15}));
  scene.add(hero);
  const estate=buildEstate(g1,g2,{box,cyl,sph,glowSprite,tex,M});
  const updateCoast=coast(g1,{box,cyl,sph,glowSprite,tex,M});
  // Reception counter and a lit phone facing the entrance.
  const counter = new THREE.MeshStandardMaterial({map:tex('jade',2,1),roughness:.25});
  box(g1,1.34,.93,.66,PHONE.x,.465,PHONE.y,counter);
  box(g1,1.46,.08,.75,PHONE.x,.97,PHONE.y,M.marble);
  for(let i=-6;i<=6;i++) box(g1,.035,.84,.035,PHONE.x+i*.1,.47,PHONE.y+.34,M.woodDark);
  box(g1,1.37,.035,.035,PHONE.x,.82,PHONE.y+.36,M.brass);
  const phone=new THREE.Group();
  phone.position.set(PHONE.x,1.16,PHONE.y+.16);
  phone.rotation.x=-.32; phone.userData.dynamic=true; g1.add(phone);
  box(phone,.17,.31,.026,0,0,0,M.iron);
  const screenMat=new THREE.MeshBasicMaterial({color:0x82ecff});
  box(phone,.145,.264,.01,0,0,.016,screenMat);
  const halo=glowSprite(phone,0,0,.045,0x82ecff,.68,.63);
  box(g1,26,.018,3,13,.001,17.5,new THREE.MeshStandardMaterial({map:tex('path',10,1),color:0x777e87,roughness:.42}));
  // ---------- kolam renang nyata ----------
  {
    const g = g1;
    // dek + bibir kolam ubin + air beriak + refleksi lampu
    box(g, 4.6, .12, 3.4, 14, .06, 3.5, M.poolTile);
    box(g, 3.4, .5, .22, 14, .25, 2.05, M.poolTile); box(g, 3.4, .5, .22, 14, .25, 4.95, M.poolTile);
    box(g, .22, .5, 3.1, 12.35, .25, 3.5, M.poolTile); box(g, .22, .5, 3.1, 15.65, .25, 3.5, M.poolTile);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.7), waterMat);
    water.rotation.x = -Math.PI / 2; water.position.set(14, .42, 3.5); g.add(water);
    // tangga kolam + kursi santai + lentera + payung gazebo
    for (const dx of [-.18, .18]) cyl(g, .025, .025, .8, 15.45 + dx, .55, 2.35, M.iron);
    cyl(g, .025, .025, .36, 15.45, .9, 2.35, M.iron).rotation.z = Math.PI / 2;
    for (const [x, z, ry] of [[11.6, 4.6, .5], [16.6, 4.7, -.4]]) {
      const chair = new THREE.Group(); chair.position.set(x, 0, z); chair.rotation.y = ry; g.add(chair);
      box(chair, .55, .08, 1.15, 0, .32, 0, M.white); box(chair, .55, .08, .6, 0, .55, -.62, M.white).rotation.x = -.7;
      box(chair, .5, .3, .08, 0, .15, .45, M.wood); box(chair, .5, .3, .08, 0, .15, -.45, M.wood);
    }
    for (const [x, z] of [[11.4, 1.6], [16.6, 1.6], [11.4, 5.4], [16.6, 5.4]]) {
      cyl(g, .05, .07, .55, x, .28, z, M.stone); sph(g, .11, x, .68, z, M.lampGlow);
      glowSprite(g, x, .68, z, 0xff9a3c, 1.1, .5);
    }
  }

  // ---------- gerbang besi ----------
  {
    const g = g1;
    for (const x of [9.95,15.05]){
      box(g,.48,3.22,.55,x,1.61,19.5,M.brick);
      sph(g,.16,x,2.67,19.12,M.lampGlow);
    }
  }

  for(const group of Object.values(groups)){
    box(group,.12,2.87,2.56,24.81,1.44,11.5,M.iron);
    for(const side of [-1,1]){
      box(group,.1,2.42,1,24.68,1.22,11.5+side*.523,M.brass);
      box(group,.11,2.28,.86,24.66,1.22,11.5+side*.523,M.woodDark);
      for(const delta of [-.32,0,.32])box(group,.05,2.28,.025,24.58,1.22,11.5+side*.523+delta,M.brass);
    }
    box(group,.13,.16,.46,24.71,2.65,11.5,M.lampGlow);
    sph(group,.055,24.69,1.3,12.66,M.lampGlow);
    glowSprite(group,24.53,2.65,11.5,0xffd479,1.15,.4);
  }
  // ---------- hallway hotel lantai 2 (koridor karpet merah + sconce + lukisan) ----------
  {
    const g = g2;
    box(g, 14.5, .035, 1.5, 17.2, .02, 11.5, M.carpet);
    box(g, 14.5, .04, .1, 17.2, .025, 10.82, M.carpetTrim); box(g, 14.5, .04, .1, 17.2, .025, 12.18, M.carpetTrim);
    for (let i = 0; i < 7; i++) box(g, 1.4, .045, 1.1, 11 + i * 2.05, .03, 11.5, i % 2 ? M.carpetTrim : M.carpet);
    // sconce dinding + lukisan berbingkai di sisi koridor
    for (let i = 0; i < 6; i++) {
      const x = 11.5 + i * 2.3;
      cyl(g, .03, .05, .22, x, 2.25, 10.45, M.brass); sph(g, .09, x, 2.42, 10.45, M.lampGlow);
      lanterns.push(glowSprite(g, x, 2.42, 10.6, 0xffa050, 1.25, .5));
      const pic = new THREE.Group(); pic.position.set(x + 1.1, 1.95, 10.47); g.add(pic);
      box(pic, .78, 1.0, .05, 0, 0, 0, M.brass);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(.64, .86),
        new THREE.MeshLambertMaterial({ color: [0x2c3e50, 0x5c1f2e, 0x1d4a26, 0x3a2a4a, 0x6e4a1f, 0x243b4a][i], emissive: 0x111111 }));
      art.position.z = .035; pic.add(art);
    }
  }
  // karpet lobi + ruang tamu lantai 1
  box(g1, 5.5, .035, 3.2, 14, .02, 13.5, M.carpet);
  box(g1, 4.2, .035, 2.6, 14, .02, 7.8, new THREE.MeshLambertMaterial({ color: 0x243b4a }));

  // ---------- furniture 3D prosedural ----------
  function sofa(g, x, z, ry) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
    box(s, 1.9, .45, .85, 0, .38, 0, M.sofa); box(s, 1.9, .75, .22, 0, .85, -.36, M.sofa);
    box(s, .24, .62, .85, -.95, .62, 0, M.sofa); box(s, .24, .62, .85, .95, .62, 0, M.sofa);
    box(s, .8, .16, .68, -.45, .64, .05, M.cushion); box(s, .8, .16, .68, .45, .64, .05, M.cushion);
    box(s, .42, .42, .14, -.6, .85, -.18, M.carpetTrim).rotation.x = -.25;
    box(s, .42, .42, .14, .6, .85, -.18, M.blanket).rotation.x = -.25;
  }
  function bed(g, x, z, ry) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
    box(b, 1.6, .32, 2.2, 0, .28, 0, M.woodDark); box(b, 1.6, 1.15, .14, 0, .85, -1.1, M.woodDark);
    box(b, 1.5, .26, 2.05, 0, .56, 0, M.white); box(b, 1.52, .12, 1.35, 0, .66, .32, M.blanket);
    box(b, .62, .16, .4, -.38, .74, -.78, M.white); box(b, .62, .16, .4, .38, .74, -.78, M.white);
    for (const dx of [-.72, .72]) sph(b, .07, dx, 1.5, -1.1, M.brass);
  }
  function tableSet(g, x, z, ry) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t);
    box(t, 1.9, .09, 1.05, 0, .76, 0, M.wood);
    for (const dx of [-.85, .85]) for (const dz of [-.42, .42]) box(t, .09, .76, .09, dx, .38, dz, M.woodDark);
    for (let i = -1; i <= 1; i++) for (const side of [-1, 1]) {
      const c = new THREE.Group(); c.position.set(i * .62, 0, side * .85); c.rotation.y = side > 0 ? Math.PI : 0; t.add(c);
      box(c, .44, .07, .44, 0, .46, 0, M.wood); box(c, .44, .55, .07, 0, .78, -.2, M.wood);
      for (const dx of [-.18, .18]) box(c, .06, .46, .06, dx, .23, .16, M.woodDark);
    }
    cyl(t, .2, .26, .1, 0, .86, 0, M.marble); sph(t, .09, -.15, .95, .1, M.redGlow); sph(t, .09, .14, .95, -.08, M.carpetTrim);
    cyl(t, .03, .05, .3, -.6, .96, 0, M.brass); sph(t, .05, -.6, 1.16, 0, M.lampGlow);
  }
  function billiard(g, x, z, ry) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t);
    box(t, 2.5, .18, 1.35, 0, .78, 0, M.woodDark); box(t, 2.3, .07, 1.15, 0, .9, 0, M.felt);
    box(t, 2.5, .12, .12, 0, .95, -.66, M.wood); box(t, 2.5, .12, .12, 0, .95, .66, M.wood);
    box(t, .12, .12, 1.35, -1.25, .95, 0, M.wood); box(t, .12, .12, 1.35, 1.25, .95, 0, M.wood);
    for (const dx of [-1.15, 0, 1.15]) for (const dz of [-.58, .58]) cyl(t, .075, .075, .05, dx, .95, dz, M.iron);
    for (const dx of [-1.05, 1.05]) for (const dz of [-.5, .5]) box(t, .16, .72, .16, dx, .36, dz, M.woodDark);
    const ballCols = [0xffffff, 0xd23b2e, 0x2456c8, 0xf2c230, 0x1c1c1c, 0x7a2e8f];
    ballCols.forEach((c, i) => sph(t, .055, -.7 + (i % 3) * .35, .99, -.25 + Math.floor(i / 3) * .4,
      new THREE.MeshLambertMaterial({ color: c })));
    const cue = cyl(t, .018, .026, 1.5, .55, 1.02, .18, M.wood); cue.rotation.z = Math.PI / 2; cue.rotation.y = .35;
    // lampu gantung billiard
    cyl(t, .02, .02, 1.1, 0, 2.65, 0, M.iron);
    const shade = cyl(t, .16, .48, .34, 0, 2.0, 0, new THREE.MeshLambertMaterial({ color: 0x14663c, side: THREE.DoubleSide }));
    sph(t, .08, 0, 1.86, 0, M.lampGlow); glowSprite(t, 0, 1.82, 0, 0xffd9a0, 1.6, .45);
  }
  function shelf(g, x, z, ry) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
    box(s, 1.1, 2.1, .32, 0, 1.05, 0, M.woodDark);
    const cols = [0x8a3324, 0x274b5c, 0xc9a24d, 0x1d4a26, 0x5c1f2e, 0xe8e2d4];
    for (let r = 0; r < 4; r++) {
      box(s, 1.0, .05, .3, 0, .35 + r * .48, .04, M.wood);
      for (let i = 0; i < 7; i++) box(s, .09, .34, .2, -.42 + i * .14, .55 + r * .48, .05,
        new THREE.MeshLambertMaterial({ color: cols[(i + r * 2) % cols.length] }));
    }
  }
  function cabinet(g, x, z, ry) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
    box(c, 1.15, 2.25, .55, 0, 1.12, 0, M.woodDark);
    box(c, .5, 2.0, .05, -.27, 1.12, .29, M.door); box(c, .5, 2.0, .05, .27, 1.12, .29, M.door);
    sph(c, .04, -.06, 1.1, .35, M.brass); sph(c, .04, .06, 1.1, .35, M.brass);
    box(c, 1.25, .09, .62, 0, 2.3, 0, M.wood);
  }
  function statue(g, x, z, cat = false) {
    const s = new THREE.Group(); s.position.set(x, 0, z); g.add(s);
    box(s, .55, .75, .55, 0, .37, 0, M.stone);
    if (cat) {
      sph(s, .24, 0, 1.02, 0, M.stone, 1, 1.15, .9); sph(s, .17, 0, 1.38, 0, M.stone);
      const e1 = new THREE.Mesh(new THREE.ConeGeometry(.07, .18, 6), M.stone); e1.position.set(-.1, 1.56, 0); s.add(e1);
      const e2 = e1.clone(); e2.position.x = .1; s.add(e2);
      sph(s, .035, -.06, 1.42, .15, M.redGlow); sph(s, .035, .06, 1.42, .15, M.redGlow);
    } else {
      cyl(s, .13, .24, .85, 0, 1.18, 0, M.stone); sph(s, .17, 0, 1.82, 0, M.stone);
      cyl(s, .05, .05, .62, -.3, 1.35, 0, M.stone).rotation.z = .7;
      cyl(s, .05, .05, .62, .3, 1.35, 0, M.stone).rotation.z = -.7;
      sph(s, .035, -.06, 1.86, .15, M.redGlow); sph(s, .035, .06, 1.86, .15, M.redGlow);
    }
  }
  function tree(g, x, z, red = false) {
    const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t);
    cyl(t, .09, .16, 1.7, 0, .85, 0, M.woodDark);
    cyl(t, .04, .07, 1.0, .35, 1.8, 0, M.woodDark).rotation.z = -.7;
    cyl(t, .04, .07, 1.0, -.35, 1.9, .1, M.woodDark).rotation.z = .7;
    const lm = red ? M.leafRed : M.leaf;
    sph(t, .62, 0, 2.55, 0, lm, 1.25, .62, 1.25); sph(t, .44, .6, 2.3, .2, M.leaf,1.2,.65,1.2); sph(t, .44, -.6, 2.4, -.15, lm,1.2,.65,1.2);
    sph(t, .45, .1, 2.9, -.4, lm);
    for (let i = 0; i < 6; i++) sph(t, .045, Math.sin(i * 2.4) * .7, 2.3 + (i % 3) * .25, Math.cos(i * 2.4) * .7, M.white);
  }
  function plant(g, x, z) {
    cyl(g, .2, .26, .42, x, .21, z, new THREE.MeshLambertMaterial({ color: 0x8a4a2a }));
    const fallback = new THREE.Group();
    fallback.userData.dynamic = true;
    g.add(fallback);
    plants.push({g,x,z,fallback});
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(.09, .85, 6), M.leaf);
      leaf.position.set(x + Math.sin(i * .9) * .16, .78, z + Math.cos(i * .9) * .16);
      leaf.rotation.set(Math.cos(i * .9) * .5, 0, Math.sin(i * .9) * .5); fallback.add(leaf);
    }
  }
  function mirrorMesh(g, x, z, ry) {
    const m = new THREE.Group(); m.position.set(x, 0, z); m.rotation.y = ry; g.add(m);
    box(m, .95, 2.0, .09, 0, 1.25, 0, M.brass);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.85), M.mirror); glass.position.set(0, 1.25, .055); m.add(glass);
    glass.userData.dynamic = true;
    mirrors.push({glass,group:m,reflection:null});
    sph(m, .09, 0, 2.38, 0, M.brass);
    box(m, .7, .08, .3, 0, .12, .1, M.woodDark);
    glowSprite(m, 0, 1.5, .3, 0xbcd8ff, 1.1, .3);
  }
  function coffeeTable(g, x, z) {
    box(g, 1.15, .07, .6, x, .42, z, M.wood);
    for (const dx of [-.5, .5]) for (const dz of [-.22, .22]) box(g, .07, .42, .07, x + dx, .21, z + dz, M.woodDark);
    cyl(g, .14, .18, .16, x, .54, z, M.marble); sph(g, .07, x + .3, .52, z + .1, M.redGlow);
  }
  function rockingChair(g, x, z, ry) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
    box(c, .55, .07, .55, 0, .48, 0, M.wood); box(c, .55, .8, .07, 0, .95, -.27, M.wood).rotation.x = -.15;
    box(c, .07, .5, .5, -.3, .68, 0, M.woodDark); box(c, .07, .5, .5, .3, .68, 0, M.woodDark);
    box(c, .07, .06, .85, -.3, .06, 0, M.woodDark); box(c, .07, .06, .85, .3, .06, 0, M.woodDark);
  }
  const ROT = { sofa: 0, bed: 0, dining: 0, billiard: 0, shelf: 0, cabinet: 0, rockingchair: -.6, mirror: -Math.PI / 2 };
  for (const f of FURNITURE) {
    const g = groups[f.floor];
    if(f.x===PHONE.x && f.y===PHONE.y) continue;
    if (f.img === 'sofa') sofa(g, f.x, f.y, f.floor === 2 ? Math.PI / 2 : 0);
    else if (f.img === 'bed') bed(g, f.x, f.y, 0);
    else if (f.img === 'dining') tableSet(g, f.x, f.y, 0);
    else if (f.img === 'billiard') billiard(g, f.x, f.y, 0);
    else if (f.img === 'shelf') shelf(g, f.x, f.y, f.x < 5 ? Math.PI / 2 : 0);
    else if (f.img === 'cabinet') cabinet(g, f.x, f.y, Math.PI / 2);
    else if (f.img === 'coffeetable') coffeeTable(g, f.x, f.y);
    else if (f.img === 'rockingchair') rockingChair(g, f.x, f.y, ROT.rockingchair);
    else if (f.img === 'mirror') mirrorMesh(g, f.x, f.y, Math.PI);
    else if (f.img === 'statue') statue(g, f.x, f.y);
    else if (f.img === 'catstatue') statue(g, f.x, f.y, true);
    else if (f.img === 'tree') tree(g, f.x, f.y, true);
    else if (f.img === 'plant' || f.img === 'planter') plant(g, f.x, f.y);
  }
  // cermin kamar tidur lantai 1 + lemari sembunyi + altar ritual
  mirrorMesh(g1, MIRROR.x + .8, MIRROR.y, -Math.PI / 2);
  for (const w of WARDROBES) cabinet(g1, w.x, w.y, w.x < 5 ? Math.PI / 2 : -Math.PI / 2);
  {
    box(g1, 1.6, .8, .7, 4.5, .4, 1.6, M.stone); box(g1, 1.8, .09, .85, 4.5, .85, 1.6, M.woodDark);
    for (const dx of [-.6, 0, .6]) { cyl(g1, .045, .055, .28, 4.5 + dx, 1.03, 1.6, M.white); sph(g1, .045, 4.5 + dx, 1.22, 1.6, M.lampGlow); glowSprite(g1, 4.5 + dx, 1.22, 1.6, 0xff9a3c, .8, .5); }
    statue(g1, 2.2, 1.7); statue(g1, 6.8, 1.7);
  }
  // lentera gantung lobi & teras
  for (const [x, z] of [[14, 12], [14, 16.5], [4.5, 16.5], [21.5, 12]]) {
    cyl(g1, .015, .015, .7, x, 2.85, z, M.iron);
    lamps.push([x,z]); sph(g1, .09, x, 2.35, z, M.lampGlow);
    lanterns.push(glowSprite(g1, x, 2.35, z, 0xff9a3c, 1.35, .5));
  }
  tree(g1, 15.3, 18.4, true); tree(g1, 8.6, 17.4); plant(g1, 10.2, 16.5); plant(g1, 12.9, 16.5);


  // ---------- pintu masuk utama + papan Welcome to Villa + parkiran mobil ----------
  {
    const g = g1, ex = ENTRANCE.x, ez = ENTRANCE.y; // sel E (11,15), muka selatan z=16
    // dinding pengisi di atas/samping pintu masuk
    box(g, 1.0, WALL_H - 2.45, 1, ex, 2.45 + (WALL_H - 2.45) / 2, ez, M.wall);
    // kusen megah + daun pintu dobel berengsel (bisa dibuka-tutup)
    box(g, .16, 2.5, .5, ex - .58, 1.25, ez + .28, M.woodDark);
    box(g, .16, 2.5, .5, ex + .58, 1.25, ez + .28, M.woodDark);
    box(g, 1.32, .18, .5, ex, 2.52, ez + .28, M.woodDark);
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(ex + side * .5, 0, ez + .28); pivot.userData.isDoorPivot = true; g.add(pivot);
      const carved=M.door.clone();
      carved.map=M.door.map.clone(); carved.map.repeat.x=.5;carved.map.offset.x=side>0 ? .5 : 0;
      box(pivot, .5, 2.42, .09, -side * .25, 1.21, 0, carved);
      sph(pivot, .055, -side * .09, 1.08, .1, M.brass);
      cyl(pivot, .02, .02, .3, -side * .09, 1.08, .1, M.brass); // handle tarik kuningan
      doorPivots.set(`entrance,${side}`, { pivot, open01: 0, entrance: true, side });
    }
    // papan GRAND SENJA (tekstur canvas orisinal) di atas pintu
    const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 192;
    const s2 = sc.getContext('2d');
    s2.fillStyle = '#241407'; s2.fillRect(0, 0, 1024, 192);
    s2.strokeStyle = '#c9a24d'; s2.lineWidth = 8; s2.strokeRect(14, 14, 996, 164);
    s2.fillStyle = '#f3d98b'; s2.textAlign = 'center'; s2.textBaseline = 'middle';
    s2.font = '700 92px Georgia, "Times New Roman", serif';
    s2.shadowColor = 'rgba(255,170,60,.85)'; s2.shadowBlur = 26;
    s2.fillText('GRAND SENJA', 512, 100);
    const signTex = new THREE.CanvasTexture(sc); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 4;
    box(g, 3.1, .62, .12, ex, 2.92, ez + .56, M.woodDark);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.95, .55),
      new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(ex, 2.92, ez + .63); g.add(sign);
    glowSprite(g, ex, 2.92, ez + .95, 0xffb45e, 3.2, .32);
    box(g, 2.4, .12, .8, ex, .06, ez + .95, M.stone);
    box(g, 2.0, .12, .55, ex, .16, ez + .72, M.marble);
    box(g, 1.15, .035, 3.1, ex + .55, .025, ez + 2.35, M.carpet);
    box(g, .09, .04, 3.1, ex - .02, .03, ez + 2.35, M.carpetTrim);
    box(g, .09, .04, 3.1, ex + 1.12, .03, ez + 2.35, M.carpetTrim);
    // garis parkir halaman gerbang
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xd8d2c4 });
    for (const c of CARS) {
      box(g, .07, .02, 2.7, c.x - .85, .015, c.y, lineMat);
      box(g, .07, .02, 2.7, c.x + .85, .015, c.y, lineMat);
      box(g, 1.77, .02, .07, c.x, .015, c.y - 1.35, lineMat);
    }
    // mobil 3D ringan (prosedural, ikut merge statis: ~14 mesh/mobil)
    const carMats = new Map();
    const carMat = col => { if (!carMats.has(col)) carMats.set(col,
      new THREE.MeshLambertMaterial({ color: col })); return carMats.get(col); };
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x10161f, emissive: 0x1a2a3a, emissiveIntensity: .5 });
    for (const c of CARS) {
      const car = new THREE.Group(); car.position.set(c.x, 0, c.y); g.add(car);
      const body = carMat(c.color);
      box(car, 1.12, .42, 2.3, 0, .48, 0, body);                    // bodi bawah
      box(car, 1.16, .16, 2.34, 0, .3, 0, M.iron);                  // bumper/skirt
      box(car, .98, .4, 1.25, 0, .88, .12, glassMat);               // kabin kaca
      box(car, 1.02, .09, 1.32, 0, 1.11, .12, body);                // atap
      box(car, 1.0, .1, .5, 0, .72, -1.0, body);                    // kap mesin
      for (const dx of [-.52, .52]) for (const dz of [-.78, .78]) {
        const w = cyl(car, .27, .27, .16, dx, .27, dz, M.iron, 12); w.rotation.z = Math.PI / 2;
        const hub = cyl(car, .12, .12, .18, dx, .27, dz, M.marble, 8); hub.rotation.z = Math.PI / 2;
      }
      for (const dx of [-.36, .36]) {
        sph(car, .085, dx, .55, -1.17, M.lampGlow, 1.25, .8, .45); // lampu depan
        box(car, .24, .09, .04, dx, .58, 1.17, M.redGlow);         // lampu belakang
      }
      glowSprite(car, 0, .55, -1.35, 0xffd9a0, 1.15, .3);
      box(car, .44, .13, .03, 0, .38, 1.18, M.white);               // plat nomor
      box(car, .06, .14, .2, -.6, .86, -.42, body); box(car, .06, .14, .2, .6, .86, -.42, body); // spion
    }
  }

  // ---------- merge statis: gabung mesh diam per material ----------
  function mergeStatic(floorGroup) {
    floorGroup.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(floorGroup.matrixWorld).invert();
    const byMat = new Map(); const remove = [];
    floorGroup.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry) return;
      if (o.material.transparent) return;               // air/streak tetap sendiri
      let n = o, inDoor = false;
      while (n && n !== floorGroup) { if (n.userData.isDoorPivot || n.userData.dynamic) { inDoor = true; break; } n = n.parent; }
      if (inDoor) return;                               // daun pintu beranimasi
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      geo.applyMatrix4(m);
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(geo); remove.push(o);
    });
    for (const o of remove) o.parent.remove(o);
    for (const [mat, geos] of byMat) {
      let total = 0; for (const g of geos) total += g.attributes.position.count;
      const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
      let off = 0;
      for (const g of geos) {
        pos.set(g.attributes.position.array, off * 3);
        if (g.attributes.normal) nor.set(g.attributes.normal.array, off * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
        off += g.attributes.position.count;
      }
      const merged = new THREE.BufferGeometry();
      merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      merged.computeBoundingSphere();
      floorGroup.add(new THREE.Mesh(merged, mat));
    }
  }
  Object.values(groups).forEach(mergeStatic);

  // The GLB shares geometry across instances. Keep simple leaves on load failure.
  const foliage = [];
  new GLTFLoader().load(asset('villa.glb'), ({scene:model}) => {
    const palm = model.getObjectByName('Palm');
    const shade = model.getObjectByName('Rattan');
    for (const {g,x,z,fallback} of plants) {
      const leaves = palm.clone();
      leaves.position.set(x,.38,z);
      leaves.rotation.y = x;
      g.remove(fallback);
      g.add(leaves);
      foliage.push(leaves);
    }
    for (const [x,z] of lamps) {
      const pendant = shade.clone();
      pendant.position.set(x,2.35,z);
      g1.add(pendant);
    }
  }, undefined, err => console.warn('Villa detail unavailable',err));
  // Only the active floor is rendered. Keep the simple glass on low-end GPUs.
  const mirrorPosition = new THREE.Vector3();
  function updateMirrors() {
    for (const entry of mirrors) {
      const {glass,group} = entry;
      const near = quality === 'tinggi' && renderer.extensions.has('EXT_color_buffer_float')
        && glass.getWorldPosition(mirrorPosition).distanceToSquared(camera.position) < 25
        && Math.abs(mirrorPosition.y-camera.position.y)<2.4;
      if (near && !entry.reflection) {
        const reflection = new Reflector(glass.geometry,{
          textureWidth: 384, textureHeight: 384, multisample:0, clipBias:.003, color:0x949da3
        });
        reflection.position.copy(glass.position);
        group.add(reflection);
        entry.reflection = reflection;
      }
      glass.visible = !near;
      if (entry.reflection) entry.reflection.visible = near;
    }
  }

  // ---------- benda ritual, baterai ----------
  const itemMeshes = new Map();
  for (const it of ITEMS) {
    const g = new THREE.Group(); g.position.set(it.x, FLOOR_Y[it.floor], it.y); scene.add(g);
    // meja kayu: daun meja + 4 kaki + taplak merah, benda ritual di atasnya
    box(g, 1.15, .07, .72, 0, .78, 0, M.wood);
    box(g, 1.0, .03, .58, 0, .83, 0, M.carpet);
    for (const dx of [-.5, .5]) for (const dz of [-.28, .28]) box(g, .08, .78, .08, dx, .39, dz, M.woodDark);
    box(g, 1.0, .05, .56, 0, .18, 0, M.woodDark);
    const top = new THREE.Group(); top.position.y = .98; g.add(top);
    if (it.id === 'keris') {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(.07, .62, 4), new THREE.MeshLambertMaterial({ color: 0xd8dee8 }));
      blade.scale.z = .35; blade.rotation.z = .5; top.add(blade);
      cyl(top, .035, .045, .24, -.2, -.22, 0, M.woodDark).rotation.z = .5; sph(top, .05, -.28, -.32, 0, M.brass);
    } else if (it.id === 'kemenyan') {
      cyl(top, .16, .1, .12, 0, 0, 0, M.brass);
      sph(top, .07, 0, .1, 0, M.redGlow); glowSprite(top, 0, .3, 0, 0xff8c5a, .8, .55);
    } else {
      cyl(top, .03, .03, .3, 0, -.1, 0, M.leaf);
      for (let i = 0; i < 7; i++) sph(top, .075, Math.sin(i * .9) * .13, .08 + (i % 2) * .06, Math.cos(i * .9) * .13,
        new THREE.MeshLambertMaterial({ color: [0xff5a8a, 0xffd76a, 0xffffff, 0xb46ae8][i % 4] }));
    }
    glowSprite(top, 0, 0, 0, 0xffd76a, .8, .45);
    itemMeshes.set(it.id, { g, top });
  }
  const battMeshes = BATTERIES.map(b => {
    const g = new THREE.Group(); g.position.set(b.x, 0, b.y); scene.add(g);
    box(g, .3, .5, .3, 0, .25, 0, M.stone);
    box(g, .16, .26, .1, 0, .66, 0, new THREE.MeshLambertMaterial({ color: 0x1d4a26 }));
    box(g, .1, .05, .06, 0, .82, 0, M.brass);
    glowSprite(g, 0, .7, 0, 0x9fe870, .8, .5);
    return g;
  });

  // ---------- hantu 3D: blood-stained spirit (prosedural orisinal, ringan) ----------
  // Referensi mood saja: perempuan rambut hitam panjang + jubah putih noda darah.
  // Model Sketchfab-nya (197,9k segitiga) TIDAK disalin; versi ini <3k segitiga.
  const ghost = new THREE.Group(); scene.add(ghost);
  let ghostHair, ghostHead;
  {
    // tekstur jubah 256px digambar di canvas: kain putih kusam, lipatan, noda & cipratan darah
    const rc = document.createElement('canvas'); rc.width = rc.height = 256;
    const r = rc.getContext('2d');
    r.fillStyle = '#ddd6c8'; r.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) { const x = (i * 37) % 256; r.fillStyle = i % 2 ? 'rgba(120,112,96,.20)' : 'rgba(255,252,244,.22)'; r.fillRect(x, 0, 5 + (i % 4) * 3, 256); }
    const grad = r.createLinearGradient(0, 150, 0, 256); grad.addColorStop(0, 'rgba(60,48,36,0)'); grad.addColorStop(1, 'rgba(52,40,30,.55)');
    r.fillStyle = grad; r.fillRect(0, 150, 256, 106);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const blood = (x, y, rad, a) => { r.fillStyle = `rgba(122,8,14,${a})`; r.beginPath(); r.ellipse(x, y, rad, rad * (0.7 + rnd() * 0.9), rnd() * 3, 0, 7); r.fill(); };
    blood(128, 62, 30, .85); blood(112, 84, 20, .8); blood(146, 90, 16, .75); // noda besar di dada (depan, u~0.5)
    for (let i = 0; i < 9; i++) { const x = 104 + rnd() * 52; r.fillStyle = 'rgba(110,6,12,.75)'; r.fillRect(x, 78 + rnd() * 30, 2.5, 34 + rnd() * 70); } // tetesan
    for (let i = 0; i < 130; i++) blood(rnd() * 256, 26 + rnd() * 220, 1 + rnd() * 5, .35 + rnd() * .55); // cipratan
    for (let i = 0; i < 16; i++) blood(rnd() * 256, 196 + rnd() * 56, 4 + rnd() * 11, .5); // hem berdarah
    const robeTex = new THREE.CanvasTexture(rc); robeTex.colorSpace = THREE.SRGBColorSpace;
    robeTex.wrapS = THREE.RepeatWrapping;
    const robeMat = new THREE.MeshLambertMaterial({ map: robeTex, transparent: true, opacity: .94, emissive: 0x2c3444, emissiveIntensity: .5, side: THREE.DoubleSide });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xe9e2d4, emissive: 0x3a3a42, emissiveIntensity: .45 });
    const bloodMat = new THREE.MeshBasicMaterial({ color: 0x6e060d });

    // jubah melayang: badan ramping melebar ke bawah + hem compang-camping
    const robe = cyl(ghost, .21, .5, 1.62, 0, .92, 0, robeMat, 18);
    robe.scale.z = .82;
    sph(ghost, .27, 0, 1.66, 0, robeMat, 1.25, .62, .9); // bahu
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2;
      const t = new THREE.Mesh(cachedGeo('hem', () => new THREE.ConeGeometry(.11, .34, 5)), robeMat);
      t.position.set(Math.sin(a) * .44, .1, Math.cos(a) * .37); t.rotation.x = Math.PI; t.rotation.z = Math.sin(a) * .25; ghost.add(t); }

    // kepala pucat menunduk + rambut hitam panjang menutup wajah
    ghostHead = new THREE.Group(); ghostHead.position.set(0, 1.86, 0); ghostHead.rotation.x = .3; ghost.add(ghostHead);
    sph(ghostHead, .235, 0, 0, 0, skinMat, .88, 1.14, .94);
    const hc = document.createElement('canvas'); hc.width = 128; hc.height = 256;
    const h = hc.getContext('2d'); h.clearRect(0, 0, 128, 256);
    for (let i = 0; i < 90; i++) { const x = rnd() * 128, w = 1.5 + rnd() * 3.5, len = 165 + rnd() * 91;
      h.fillStyle = `rgba(${4 + rnd() * 14},${4 + rnd() * 10},${10 + rnd() * 16},.96)`;
      h.beginPath(); h.moveTo(x, 0); h.quadraticCurveTo(x + (rnd() - .5) * 14, len * .6, x + (rnd() - .5) * 20, len);
      h.lineTo(x + w, len * .92); h.quadraticCurveTo(x + w, len * .5, x + w, 0); h.fill(); }
    const hairTex = new THREE.CanvasTexture(hc); hairTex.colorSpace = THREE.SRGBColorSpace;
    const hairMat = new THREE.MeshLambertMaterial({ map: hairTex, transparent: true, alphaTest: .32, side: THREE.DoubleSide, color: 0xffffff });
    const hairSolid = new THREE.MeshLambertMaterial({ color: 0x07070c });
    sph(ghostHead, .255, 0, .05, .045, hairSolid, .95, 1.12, 1); // mahkota rambut
    ghostHair = new THREE.Group(); ghost.add(ghostHair);
    const curtain = (thetaStart, thetaLen, rad, hgt, y) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.22, hgt, 12, 1, true, thetaStart, thetaLen), hairMat);
      m.position.y = y; ghostHair.add(m); return m; };
    curtain(Math.PI - .92, 1.84, .265, 1.18, 1.36);   // tirai rambut depan menutup wajah, sampai dada
    curtain(-1.15, 2.3, .29, 1.42, 1.26);              // rambut belakang sampai pinggang
    curtain(Math.PI / 2 - .34, .68, .27, 1.3, 1.3);   // sisi kiri
    curtain(-Math.PI / 2 - .34, .68, .27, 1.3, 1.3);  // sisi kanan
    // mata hitam mengintip di balik rambut + mulut menganga + darah di dagu
    sph(ghost, .04, -.085, 1.9, -.255, new THREE.MeshBasicMaterial({ color: 0x050505 }), 1, 1.35, .5);
    sph(ghost, .04, .085, 1.9, -.255, new THREE.MeshBasicMaterial({ color: 0x050505 }), 1, 1.35, .5);
    sph(ghost, .013, -.085, 1.9, -.285, new THREE.MeshBasicMaterial({ color: 0xff2214 }));
    sph(ghost, .013, .085, 1.9, -.285, new THREE.MeshBasicMaterial({ color: 0xff2214 }));
    sph(ghost, .052, 0, 1.68, -.235, new THREE.MeshBasicMaterial({ color: 0x140303 }), .78, 1.65, .45);
    cyl(ghost, .012, .02, .2, .03, 1.5, -.2, bloodMat, 5);

    // lengan berjubah compang-camping, tangan pucat berjari panjang
    const makeArm = side => {
      const arm = new THREE.Group(); arm.position.set(.31 * side, 1.62, 0); arm.rotation.z = .5 * side; ghost.add(arm);
      cyl(arm, .085, .13, .78, 0, -.36, 0, robeMat, 10);                    // lengan lebar
      cyl(arm, .04, .055, .34, 0, -.86, -.02, skinMat, 8);                  // lengan bawah pucat
      sph(arm, .062, 0, -1.06, -.03, skinMat, .85, 1.5, .6);                // telapak
      for (let i = 0; i < 4; i++) { const f = cyl(arm, .008, .013, .17, (i - 1.5) * .028, -1.2, -.04, skinMat, 5);
        f.rotation.z = (i - 1.5) * .16; }
      sph(arm, .035, .02 * side, -.98, -.07, bloodMat, 1, 1.6, .5);         // darah di tangan
      return arm; };
    const armL = makeArm(-1), armR = makeArm(1);
    glowSprite(ghost, 0, 1.25, 0, 0xbcd4ff, 2.0, .3);
    glowSprite(ghost, 0, .35, 0, 0xff2a1a, 1.1, .14);
    ghost.userData = { armL, armR, robe, robeMat };
  }

  // Rain falls only through the courtyard opening.
  const rainGeo = new THREE.BufferGeometry();
  const RAIN_N = 220;
  const rainPos = new Float32Array(RAIN_N * 6);
  for (let i = 0; i < rainPos.length; i += 6) {
    rainPos[i] = 11.1 + Math.random()*5.8;
    rainPos[i+1] = Math.random()*5;
    rainPos[i+2] = 1.6 + Math.random()*3.8;
    rainPos[i+3] = rainPos[i]+.012;
    rainPos[i+5] = rainPos[i+2];
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos,3));
  const rain = new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({
    color: 0xb1d6ff, transparent:true, opacity:.23, depthWrite:false
  }));
  g1.add(rain);
  scene.background.setHex(0x162642);
  scene.traverse(o => {
    if (!o.isMesh || o.material.transparent || o.material.isMeshBasicMaterial) return;
    o.receiveShadow = true;
    o.castShadow = o.material !== M.floor && o.material !== M.floor2 && o.material !== M.ceil;
  });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let stride = 0, crouch = 0;
  const fwd = new THREE.Vector3();

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let bobT = 0, prevX = S.px, prevY = S.py, ghostPrev = { x: 0, y: 0 };
  let fpsEMA = 60, adaptT = 0, frameCount = 0;
  function applyDpr() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DPR_CAP[quality]) * dprScale); resize(); }
  function setQuality(q) {
    if (!Object.hasOwn(DPR_CAP,q)) return quality;
    quality = q; updateTimber(); localStorage.setItem('villaQuality', q); dprScale = 1; applyDpr(); return quality; }
  function render(dt = .016) {
    const t = performance.now() / 1000;
    const baseY = FLOOR_Y[S.floor];
    const moved = Math.hypot(S.px - prevX, S.py - prevY); prevX = S.px; prevY = S.py;
    const walking = S.mode === 'play' && !S.jumpY && moved < .65 && !reducedMotion.matches;
    const blend = 1-Math.exp(-dt*12);
    stride += ((walking ? Math.min(1,moved/Math.max(.001,dt*2.6)) : 0)-stride)*blend;
    crouch += ((S.crouch ? .48 : 0)-crouch)*blend;
    if (walking) bobT += moved*7.5;
    const bob = Math.sin(bobT)*.027*stride;
    if(S.shot){
      camera.position.set(S.px,S.shot.height,S.py);
      camera.lookAt(S.shot.x,S.shot.y,S.shot.z);
    } else if (S.mode === 'menu') {
      const drift = reducedMotion.matches ? 0 : Math.sin(t*.13)*.85;
      camera.position.set(14.4+drift,1.38,6.55);
      camera.lookAt(13.8,.92,3.2);
    } else {
      const eye = baseY + 1.62 - crouch + (S.jumpY || 0) + bob;
      const shake = (S.shake || 0) * .06;
      camera.position.set(S.px + (Math.random() - .5) * shake, eye + (Math.random() - .5) * shake, S.py);
      const pitch = (S.pitch || 0) * 1.4;
      camera.lookAt(S.px + Math.cos(S.pa), eye + Math.tan(pitch), S.py + Math.sin(S.pa));
    }
    const cam=follow(S);
    hero.visible=cam.d>0&&S.mode!=='menu';
    if(hero.visible){
      const h=1.74-crouch;
      hero.scale.set(1.14,h,1);
      hero.position.set(S.px,baseY+h/2+S.jumpY+bob,S.py);
      hero.material.rotation=stride*.028*Math.sin(bobT*.5);
      camera.position.set(cam.x,baseY+1.9-crouch+bob,cam.y);
      camera.lookAt(S.px+Math.cos(S.pa)*3,baseY+1.12-crouch+S.pitch*5,S.py+Math.sin(S.pa)*3);
    }
    // senter mengikuti kamera, berkedip saat baterai lemah / hantu dekat
    const gd = Math.hypot(S.ghost.x - S.px, S.ghost.y - S.py);
    const flicker = S.light && ((S.battery < 25 && Math.random() < .25) || (S.hunted && gd < 3.5 && S.ghostFloor === S.floor && Math.random() < .22)) ? .25 : 1;
    flash.intensity = S.light && !S.shot && S.mode !== 'menu' ? 18 * flicker : 0;
    flash.position.set(S.px,baseY+1.5-crouch+S.jumpY,S.py);
    renderer.shadowMap.enabled = flash.castShadow = quality !== 'rendah' && flash.intensity > 0;
    camera.getWorldDirection(fwd);
    flash.position.y -= .14;
    flash.position.x -= fwd.z*.12;
    flash.position.z += fwd.x*.12;
    flash.target.position.set(S.px+8*Math.cos(S.pa),baseY+1.45-crouch+S.jumpY+8*Math.tan(S.pitch*1.4),S.py+8*Math.sin(S.pa));
    // pintu membuka beranimasi
    for (const [key, d] of doorPivots) {
      if (d.entrance) { // pintu masuk dobel: buka ke dalam, bisa ditutup lagi
        const target = S.entranceOpen ? 1 : 0;
        d.open01 += (target - d.open01) * Math.min(1, dt * (S.locked ? 26 : 6));
        d.pivot.rotation.y = d.side * d.open01 * 1.75;
        continue;
      }
      const [fl, x, y] = key.split(',');
      const target = S.doors && S.doors.has(key) ? 1 : 0;
      d.open01 += (target - d.open01) * Math.min(1, dt * 3.2);
      d.pivot.rotation.y = -d.open01 * 1.85;
    }
    // benda ritual melayang, baterai hilang saat diambil
    for (const it of S.items) {
      const m = itemMeshes.get(it.id); if (!m) continue;
      m.g.visible = !it.got && it.floor===S.floor;
      m.top.position.y = .98 + Math.sin(t * 2.4 + it.x) * .04;
      m.top.rotation.y = t * 1.1;
    }
    S.batts.forEach((b, i) => { if (battMeshes[i]) battMeshes[i].visible = S.floor===1&&!b.got; });
    // hantu melayang mengejar
    const g = S.ghost;
    ghost.visible=S.hunted&&S.ghostFloor===S.floor;
    phone.visible = !S.explore&&!S.phone;
    halo.scale.setScalar(.61+.08*Math.sin(t*4));
    ghost.position.set(g.x, FLOOR_Y[S.ghostFloor] + .12 + Math.sin(g.phase) * .09, g.y);
    const gdx = g.x - ghostPrev.x, gdy = g.y - ghostPrev.y;
    if (Math.hypot(gdx, gdy) > .0005) ghost.rotation.y = Math.atan2(gdx, gdy) + Math.PI;
    ghostPrev = { x: g.x, y: g.y };
    const chase = g.state === 'chase';
    ghost.userData.armL.rotation.x = chase ? -1.45 + Math.sin(t * 7) * .3 : -.45 + Math.sin(t * 2) * .14;
    ghost.userData.armR.rotation.x = chase ? -1.45 + Math.cos(t * 7) * .3 : -.45 + Math.cos(t * 2) * .14;
    ghost.rotation.z = Math.sin(t * 1.7) * .045;
    if (ghostHair) { ghostHair.rotation.x = Math.sin(t * 2.3) * .05; ghostHair.rotation.z = Math.cos(t * 1.9) * .04; }
    if (ghostHead) ghostHead.rotation.z = chase ? Math.sin(t * 5.2) * .22 : Math.sin(t * .9) * .08;
    ghost.userData.robeMat.opacity = gd < 3.5 && Math.random() < .16 ? .4 : .94;
    // air kolam beriak + lentera berkedip + hujan turun
    waterTime.value = t;
    // A single slow pulse, suppressed when reduced motion is requested.
    const storm = reducedMotion.matches ? 0 : Math.max(0,1-Math.abs(t%23-12)*1.6);
    moon.intensity = (S.floor === 1 || S.mode === 'menu') ? 7+storm*storm*54 : 0;
    scene.background.setRGB(.008+storm*.24,.019+storm*.32,.052+storm*.45);
    lanterns.forEach(l => { l.material.opacity = .48 + .035*Math.sin(t*5.2)+.015*Math.sin(t*13); });
    if (S.floor === 1 || S.mode === 'menu') {
      const count = quality === 'rendah' ? 96 : RAIN_N;
      rainGeo.setDrawRange(0,count*2);
      for (let i=0; i<count*6; i+=6) {
        rainPos[i+1] = (rainPos[i+1]+5-dt*6)%5;
        rainPos[i+4] = rainPos[i+1]+.095;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    // culling per lantai: lantai lain tidak dirender sama sekali
    const activeFloor = S.mode === 'menu' ? 1 : S.floor;
    for(const [f,g] of Object.entries(groups))g.visible=+f===activeFloor;
    for(const [b,task] of beacons)b.visible=S.rescue&&task===tasks[S.side];
    // 2 point light mengikuti zona terdekat
    const py3 = camera.position.y;
    let best = null, second = null, bd = 1e9, sd = 1e9;
    for (const z of ZONES) { if ((z[5]??(z[1] > WALL_H ? 2 : 1)) !== activeFloor) continue;
      const d = (z[0]-camera.position.x)**2 + (z[1]-py3)**2 + (z[2]-camera.position.z)**2;
      if (d < bd) { second = best; sd = bd; best = z; bd = d; } else if (d < sd) { second = z; sd = d; } }
    // Fade out before relocating a light so it never sweeps through walls.
    function illuminate(light,zone,scale) {
      if (light.userData.zone !== zone && light.intensity > .1) {
        light.intensity *= Math.exp(-dt*18);
        return;
      }
      light.userData.zone = zone;
      light.position.set(zone[0],zone[1],zone[2]);
      light.color.setHex(zone[3]);
      light.intensity += (zone[4]*scale-light.intensity)*(1-Math.exp(-dt*10));
    }
    illuminate(zoneLightA,best,1);
    illuminate(zoneLightB,second,.8);
    const blackout=S.locked&&!S.power;
    if(blackout){zoneLightA.intensity*=.12;zoneLightB.intensity*=.12;}
    M.glassGlow.emissiveIntensity=blackout ? .05 : .85;
    M.lampGlow.color.setHex(blackout?0x39271d:0xffca8c);
    estate(S,t,camera);
    updateCoast(t,S,camera);
    updateMirrors();
    for (const plant of foliage) {
      plant.rotation.z = reducedMotion.matches ? 0 : .038*Math.sin(t*1.7+plant.position.x);
    }
    renderer.render(scene, camera);
    // adaptif: FPS rendah -> turunkan resolusi bertahap, pulih -> naik lagi
    if (dt > 0) fpsEMA = fpsEMA * .95 + (1 / Math.max(dt, .001)) * .05;
    adaptT += dt; frameCount++;
    if (adaptT > 2 && S.mode === 'play') { adaptT = 0;
      if (fpsEMA < 27 && dprScale > .62) { dprScale = Math.max(.62, dprScale - .16); applyDpr(); }
      else if (fpsEMA > 52 && dprScale < 1) { dprScale = Math.min(1, dprScale + .12); applyDpr(); } }
  }
  return { render, resize, renderer, scene, camera, setQuality,
    getQuality: () => quality, stats: () => ({ fps: Math.round(fpsEMA), dpr: renderer.getPixelRatio(),
      calls: renderer.info.render.calls, tris: renderer.info.render.triangles, quality, dprScale }) };
}

