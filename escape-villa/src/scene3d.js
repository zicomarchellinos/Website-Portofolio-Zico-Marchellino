// Escape the Villa v2 — true 3D (Three.js MIT) villa mesh.
// Model dibangun prosedural (bukan model Sketchfab/Silent Hill).
// Tekstur CC0 dari assets-data (Poly Haven/ambientCG via GitHub zuujis-cc0).
import * as THREE from './vendor/three.module.min.js';
import { MAP, MAP2, ITEMS, BATTERIES, WARDROBES, MIRROR, POOL, GATE, STAIRS, WINDOWS, FURNITURE } from './map.js';
import { ASSET_DATA } from './assets-data.js';

const FLOOR_Y = { 1: 0, 2: 3.6 };
const WALL_H = 3.2;

export function createVillaScene(canvas, S) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060913);
  scene.fog = new THREE.FogExp2(0x0a0e1a, 0.028);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 80);

  // ---------- tekstur CC0 ----------
  const loader = new THREE.TextureLoader();
  function tex(name, rx = 1, ry = 1) {
    const t = loader.load(ASSET_DATA[name] || `assets/${name}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const M = {
    wall: new THREE.MeshStandardMaterial({ map: tex('wall'), roughness: .92 }),
    wall2: new THREE.MeshStandardMaterial({ map: tex('wall'), color: 0xcbb59a, roughness: .92 }),
    brick: new THREE.MeshStandardMaterial({ map: tex('brick'), roughness: .95 }),
    floor: new THREE.MeshStandardMaterial({ map: tex('floor', 13, 10), roughness: .65 }),
    floor2: new THREE.MeshStandardMaterial({ map: tex('floor', 13, 10), color: 0xb99f83, roughness: .7 }),
    ceil: new THREE.MeshStandardMaterial({ color: 0x2a2118, roughness: .95 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: .72 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x38220f, roughness: .8 }),
    door: new THREE.MeshStandardMaterial({ map: tex('door'), roughness: .62 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a24d, metalness: .85, roughness: .3 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x1c1e24, metalness: .7, roughness: .45 }),
    carpet: new THREE.MeshStandardMaterial({ color: 0x6e1420, roughness: .98 }),
    carpetTrim: new THREE.MeshStandardMaterial({ color: 0xc9a24d, roughness: .9 }),
    sofa: new THREE.MeshStandardMaterial({ color: 0x274b5c, roughness: .95 }),
    cushion: new THREE.MeshStandardMaterial({ color: 0x8a3324, roughness: .95 }),
    white: new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: .9 }),
    blanket: new THREE.MeshStandardMaterial({ color: 0x5c1f2e, roughness: .95 }),
    felt: new THREE.MeshStandardMaterial({ color: 0x14663c, roughness: .95 }),
    marble: new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: .35 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x8d8578, roughness: .9 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x1d4a26, roughness: .95 }),
    leafRed: new THREE.MeshStandardMaterial({ color: 0x4a1a12, roughness: .95 }),
    poolTile: new THREE.MeshStandardMaterial({ map: tex('pooltiles', 4, 1), roughness: .3 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xbdd6e8, metalness: .95, roughness: .08 }),
    glassGlow: new THREE.MeshStandardMaterial({ map: tex('window'), emissive: 0xff8c3a, emissiveIntensity: .85, emissiveMap: tex('window'), roughness: .2 }),
    lampGlow: new THREE.MeshBasicMaterial({ color: 0xffb45e }),
    redGlow: new THREE.MeshBasicMaterial({ color: 0xff3b2f }),
  };
  const waterTex = tex('pool', 2, 2);
  const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0x37e0c8, transparent: true, opacity: .88, roughness: .12, metalness: .1, emissive: 0x063f3a, emissiveIntensity: .7 });

  // ---------- helper mesh ----------
  const boxGeoCache = new Map();
  function box(parent, w, h, d, x, y, z, mat, ry = 0) {
    const key = `${w}|${h}|${d}`;
    if (!boxGeoCache.has(key)) boxGeoCache.set(key, new THREE.BoxGeometry(w, h, d));
    const m = new THREE.Mesh(boxGeoCache.get(key), mat);
    m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
  }
  function cyl(parent, r1, r2, h, x, y, z, mat, seg = 10) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
    m.position.set(x, y, z); parent.add(m); return m;
  }
  function sph(parent, r, x, y, z, mat, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 11), mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
  }
  function glowSprite(parent, x, y, z, color, scale = 1.2, opacity = .5) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity, depthWrite: false }));
    sp.position.set(x, y, z); sp.scale.set(scale, scale, 1); parent.add(sp); return sp;
  }

  // ---------- cahaya ----------
  scene.add(new THREE.HemisphereLight(0x33415e, 0x1a120a, .55));
  scene.add(new THREE.AmbientLight(0x40382c, .5));
  const moon = new THREE.DirectionalLight(0x9db8e8, .35); moon.position.set(20, 30, -10); scene.add(moon);
  const flash = new THREE.SpotLight(0xffe6b8, 0, 16, .62, .45, 1.1); scene.add(flash); scene.add(flash.target);
  const pointLights = [];
  function point(x, y, z, color, intensity, dist = 9) {
    const p = new THREE.PointLight(color, intensity, dist, 1.6); p.position.set(x, y, z); scene.add(p); pointLights.push(p); return p;
  }
  point(14, 2.2, 3.5, 0x2ee6c8, 14, 10);      // kolam teal
  point(14, 2.6, 12, 0xff9a3c, 12, 11);       // lobi oranye
  point(4.5, 2.6, 12.5, 0xffb45e, 8, 9);      // billiard
  point(4.5, 2.4, 2.5, 0xff3b2f, 7, 8);       // ritual merah
  point(17, FLOOR_Y[2] + 2.6, 11.5, 0xffa050, 14, 13); // hallway lantai 2
  point(4.5, FLOOR_Y[2] + 2.6, 7.5, 0xff9a3c, 8, 10);

  const doorPivots = new Map(); // "floor,x,y" -> {pivot, open01}
  const lanterns = [];

  function buildFloor(floor, rows) {
    const g = new THREE.Group(); const baseY = FLOOR_Y[floor]; g.position.y = baseY; scene.add(g);
    const W = rows[0].length, H = rows.length;
    // lantai + plafon + balok
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), floor === 1 ? M.floor : M.floor2);
    fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2, 0, H / 2); g.add(fl);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, H), M.ceil);
    ce.rotation.x = Math.PI / 2; ce.position.set(W / 2, WALL_H, H / 2); g.add(ce);
    for (let x = 2; x < W; x += 3) box(g, .18, .22, H, x, WALL_H - .11, H / 2, M.woodDark);
    // dinding (instanced) + skirting/cornice
    const wallCells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rows[y][x] === '#') wallCells.push([x, y]);
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, WALL_H, 1), floor === 1 ? M.wall : M.wall2, wallCells.length);
    const mtx = new THREE.Matrix4();
    wallCells.forEach(([x, y], i) => { mtx.setPosition(x + .5, WALL_H / 2, y + .5); inst.setMatrixAt(i, mtx); });
    g.add(inst);
    // panel kayu bawah dinding (wainscot ala hotel) di sel dinding yang bersebelahan lantai
    const trimMat = M.woodDark;
    for (const [x, y] of wallCells) {
      const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
      for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy;
        if (ny < 0 || ny >= H || nx < 0 || nx >= W) continue;
        const ch = rows[ny][nx];
        if (ch === '#' || ch === 'P') continue;
        const horiz = dy !== 0;
        box(g, horiz ? 1 : .06, .95, horiz ? .06 : 1, x + .5 + dx * .53, .48, y + .5 + dy * .53, trimMat);
        box(g, horiz ? 1 : .08, .07, horiz ? .08 : 1, x + .5 + dx * .53, .99, y + .5 + dy * .53, M.wood);
        box(g, horiz ? 1 : .08, .09, horiz ? .08 : 1, x + .5 + dx * .53, WALL_H - .16, y + .5 + dy * .53, M.wood);
      }
    }
    // jendela: bingkai + kaca bercahaya + mullion + sill, di muka dinding ke arah interior
    for (const key of WINDOWS[floor]) {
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
      const pivot = new THREE.Group(); pivot.position.set(-.42, 0, 0); grp.add(pivot);
      const leaf = box(pivot, .84, 2.18, .07, .42, 1.09, 0, M.door);
      box(pivot, .6, .8, .03, .42, 1.55, .05, M.wood); box(pivot, .6, .7, .03, .42, .55, .05, M.wood);
      sph(pivot, .045, .74, 1.05, .09, M.brass); cyl(pivot, .018, .018, .1, .74, 1.05, .04, M.brass).rotation.x = Math.PI / 2;
      box(pivot, .05, .16, .02, .74, .88, .055, M.brass); // lubang kunci
      if (floor === 2) { const plate = box(grp, .3, .18, .03, 0, 1.95, .19, M.brass); plate.material = M.brass; }
      doorPivots.set(`${floor},${x},${y}`, { pivot, open01: 0 });
    }
    return g;
  }
  const g1 = buildFloor(1, MAP), g2 = buildFloor(2, MAP2);

  // ---------- kolam renang nyata ----------
  {
    const g = g1;
    // dek + bibir kolam ubin + air beriak + refleksi lampu
    box(g, 4.6, .12, 3.4, 14, .06, 3.5, M.poolTile);
    box(g, 3.4, .5, .22, 14, .25, 2.05, M.poolTile); box(g, 3.4, .5, .22, 14, .25, 4.95, M.poolTile);
    box(g, .22, .5, 3.1, 12.35, .25, 3.5, M.poolTile); box(g, .22, .5, 3.1, 15.65, .25, 3.5, M.poolTile);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.7), waterMat);
    water.rotation.x = -Math.PI / 2; water.position.set(14, .42, 3.5); g.add(water);
    for (let i = 0; i < 4; i++) {
      const streak = new THREE.Mesh(new THREE.PlaneGeometry(.16, 1.6 - i * .25),
        new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: .35 - i * .06, depthWrite: false }));
      streak.rotation.x = -Math.PI / 2; streak.position.set(13 + i * .65, .435, 3.6); g.add(streak); lanterns.push(streak);
    }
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
    for (const px of [11.7, 14.3]) { box(g, .45, 3.1, .45, px, 1.55, 19.5, M.brick); sph(g, .2, px, 3.25, 19.5, M.stone); sph(g, .1, px, 2.75, 19.2, M.lampGlow); glowSprite(g, px, 2.75, 19.2, 0xff9a3c, 1.2, .5); }
    for (let i = 0; i < 13; i++) { const x = 12.05 + i * .16; cyl(g, .028, .028, 2.5, x, 1.25, 19.5, M.iron); sph(g, .045, x, 2.56, 19.5, M.iron); }
    box(g, 2.2, .09, .06, 13, 2.3, 19.5, M.iron); box(g, 2.2, .09, .06, 13, .35, 19.5, M.iron);
    const lock = sph(g, .13, 13, 1.25, 19.38, M.brass); lock.name = 'gateLock';
    glowSprite(g, 13, 1.25, 19.3, 0xffd76a, .9, .55);
  }

  // ---------- tangga ke lantai 2 ----------
  {
    const g = g1; const sx = STAIRS.x + .6, sz = STAIRS.y;
    for (let i = 0; i < 12; i++) box(g, 1.15, .16, .42, sx, .15 + i * .29, sz + 1.6 - i * .3, i % 2 ? M.wood : M.woodDark);
    for (let i = 0; i < 6; i++) cyl(g, .03, .03, .95, sx - .62, .7 + i * .58, sz + 1.5 - i * .6, M.woodDark);
    const rail = cyl(g, .04, .04, 4.6, sx - .62, 2.1, sz - .1, M.wood); rail.rotation.x = Math.PI / 2 - .72;
    sph(g, .09, sx - .62, .95, sz + 1.65, M.brass);
    glowSprite(g, STAIRS.x, 1.6, STAIRS.y, 0xffd76a, 1.3, .4);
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
      glowSprite(g, x, 2.42, 10.6, 0xffa050, 1.25, .5); lanterns.push(glowSprite(g, x, 2.42, 10.6, 0xffa050, .7, .35));
      const pic = new THREE.Group(); pic.position.set(x + 1.1, 1.95, 10.47); g.add(pic);
      box(pic, .78, 1.0, .05, 0, 0, 0, M.brass);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(.64, .86),
        new THREE.MeshStandardMaterial({ color: [0x2c3e50, 0x5c1f2e, 0x1d4a26, 0x3a2a4a, 0x6e4a1f, 0x243b4a][i], roughness: .6, emissive: 0x111111 }));
      art.position.z = .035; pic.add(art);
    }
    // pintu-pintu kamar dekoratif sisi selatan koridor (ala hotel hallway)
    for (let i = 0; i < 4; i++) {
      const x = 12.5 + i * 3.1;
      const d = new THREE.Group(); d.position.set(x, 0, 12.62); d.rotation.y = Math.PI; g.add(d);
      box(d, 1.0, 2.3, .12, 0, 1.15, 0, M.woodDark);
      box(d, .84, 2.18, .07, 0, 1.09, .05, M.door);
      box(d, .3, .18, .03, 0, 1.95, .1, M.brass);
      sph(d, .045, .32, 1.05, .12, M.brass);
    }
    // meja konsol + vas di ujung koridor
    box(g, 1.4, .08, .45, 24.2, .85, 11.5, M.woodDark);
    for (const dx of [-.6, .6]) box(g, .08, .85, .4, 24.2 + dx, .42, 11.5, M.woodDark);
    cyl(g, .11, .16, .42, 24.2, 1.1, 11.5, M.marble); sph(g, .22, 24.2, 1.5, 11.5, M.leafRed, 1, .8, 1);
  }
  // karpet lobi + ruang tamu lantai 1
  box(g1, 5.5, .035, 3.2, 14, .02, 13.5, M.carpet);
  box(g1, 4.2, .035, 2.6, 14, .02, 7.8, new THREE.MeshStandardMaterial({ color: 0x243b4a, roughness: .98 }));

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
      new THREE.MeshStandardMaterial({ color: c, roughness: .25 })));
    const cue = cyl(t, .018, .026, 1.5, .55, 1.02, .18, M.wood); cue.rotation.z = Math.PI / 2; cue.rotation.y = .35;
    // lampu gantung billiard
    cyl(t, .02, .02, 1.1, 0, 2.65, 0, M.iron);
    const shade = cyl(t, .16, .48, .34, 0, 2.0, 0, new THREE.MeshStandardMaterial({ color: 0x14663c, roughness: .5, side: THREE.DoubleSide }));
    sph(t, .08, 0, 1.86, 0, M.lampGlow); glowSprite(t, 0, 1.82, 0, 0xffd9a0, 1.6, .45);
  }
  function shelf(g, x, z, ry) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
    box(s, 1.1, 2.1, .32, 0, 1.05, 0, M.woodDark);
    const cols = [0x8a3324, 0x274b5c, 0xc9a24d, 0x1d4a26, 0x5c1f2e, 0xe8e2d4];
    for (let r = 0; r < 4; r++) {
      box(s, 1.0, .05, .3, 0, .35 + r * .48, .04, M.wood);
      for (let i = 0; i < 7; i++) box(s, .09, .34, .2, -.42 + i * .14, .55 + r * .48, .05,
        new THREE.MeshStandardMaterial({ color: cols[(i + r * 2) % cols.length], roughness: .85 }));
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
    cyl(g, .2, .26, .42, x, .21, z, new THREE.MeshStandardMaterial({ color: 0x8a4a2a, roughness: .9 }));
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(.09, .85, 6), M.leaf);
      leaf.position.set(x + Math.sin(i * .9) * .16, .78, z + Math.cos(i * .9) * .16);
      leaf.rotation.set(Math.cos(i * .9) * .5, 0, Math.sin(i * .9) * .5); g.add(leaf);
    }
  }
  function mirrorMesh(g, x, z, ry) {
    const m = new THREE.Group(); m.position.set(x, 0, z); m.rotation.y = ry; g.add(m);
    box(m, .95, 2.0, .09, 0, 1.25, 0, M.brass);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.85), M.mirror); glass.position.set(0, 1.25, .055); m.add(glass);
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
    const g = f.floor === 2 ? g2 : g1;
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
    cyl(g1, .14, .2, .34, x, 2.35, z, M.iron); sph(g1, .09, x, 2.35, z, M.lampGlow);
    glowSprite(g1, x, 2.35, z, 0xff9a3c, 1.35, .5); lanterns.push(glowSprite(g1, x, 2.35, z, 0xff5a3c, .8, .3));
  }
  tree(g1, 17.6, 16.8, true); tree(g1, 8.6, 17.4); plant(g1, 11.2, 16.6); plant(g1, 16.8, 17.6);

  // ---------- benda ritual, baterai ----------
  const itemMeshes = new Map();
  for (const it of ITEMS) {
    const g = new THREE.Group(); g.position.set(it.x, FLOOR_Y[it.floor], it.y); scene.add(g);
    box(g, .55, .75, .55, 0, .37, 0, M.stone); box(g, .68, .07, .68, 0, .78, 0, M.woodDark);
    const top = new THREE.Group(); top.position.y = 1.05; g.add(top);
    if (it.id === 'keris') {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(.07, .62, 4), new THREE.MeshStandardMaterial({ color: 0xd8dee8, metalness: .9, roughness: .2 }));
      blade.scale.z = .35; blade.rotation.z = .5; top.add(blade);
      cyl(top, .035, .045, .24, -.2, -.22, 0, M.woodDark).rotation.z = .5; sph(top, .05, -.28, -.32, 0, M.brass);
    } else if (it.id === 'kemenyan') {
      cyl(top, .16, .1, .12, 0, 0, 0, M.brass);
      sph(top, .07, 0, .1, 0, M.redGlow); glowSprite(top, 0, .3, 0, 0xff8c5a, .8, .55);
    } else {
      cyl(top, .03, .03, .3, 0, -.1, 0, M.leaf);
      for (let i = 0; i < 7; i++) sph(top, .075, Math.sin(i * .9) * .13, .08 + (i % 2) * .06, Math.cos(i * .9) * .13,
        new THREE.MeshStandardMaterial({ color: [0xff5a8a, 0xffd76a, 0xffffff, 0xb46ae8][i % 4], roughness: .6 }));
    }
    glowSprite(top, 0, 0, 0, 0xffd76a, .8, .45);
    itemMeshes.set(it.id, { g, top });
  }
  const battMeshes = BATTERIES.map(b => {
    const g = new THREE.Group(); g.position.set(b.x, 0, b.y); scene.add(g);
    box(g, .3, .5, .3, 0, .25, 0, M.stone);
    box(g, .16, .26, .1, 0, .66, 0, new THREE.MeshStandardMaterial({ color: 0x1d4a26, roughness: .5 }));
    box(g, .1, .05, .06, 0, .82, 0, M.brass);
    glowSprite(g, 0, .7, 0, 0x9fe870, .8, .5);
    return g;
  });

  // ---------- hantu 3D ----------
  const ghost = new THREE.Group(); scene.add(ghost);
  {
    const robeMat = new THREE.MeshStandardMaterial({ color: 0xe8f0f8, transparent: true, opacity: .82, roughness: .9, emissive: 0x5a708c, emissiveIntensity: .55 });
    const robe = cyl(ghost, .26, .52, 1.55, 0, .85, 0, robeMat, 16);
    sph(ghost, .27, 0, 1.78, 0, new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: .85, emissive: 0x444455, emissiveIntensity: .4 }), .9, 1.12, .95);
    const hair = new THREE.Mesh(new THREE.ConeGeometry(.3, 1.15, 12), new THREE.MeshStandardMaterial({ color: 0x0a0a0e, roughness: .95 }));
    hair.position.set(0, 1.62, .1); hair.rotation.x = .28; ghost.add(hair);
    sph(ghost, .045, -.09, 1.82, -.24, new THREE.MeshBasicMaterial({ color: 0x000000 }));
    sph(ghost, .045, .09, 1.82, -.24, new THREE.MeshBasicMaterial({ color: 0x000000 }));
    const mouth = sph(ghost, .05, 0, 1.62, -.24, new THREE.MeshBasicMaterial({ color: 0x1a0505 }), .8, 1.5, .5);
    const armL = cyl(ghost, .055, .075, .95, -.42, 1.15, -.18, robeMat); armL.rotation.z = .55; armL.rotation.x = -.7;
    const armR = cyl(ghost, .055, .075, .95, .42, 1.15, -.18, robeMat); armR.rotation.z = -.55; armR.rotation.x = -.7;
    sph(ghost, .07, -.62, .82, -.48, robeMat); sph(ghost, .07, .62, .82, -.48, robeMat);
    glowSprite(ghost, 0, 1.2, 0, 0xcfe8ff, 2.1, .4);
    const gl = new THREE.PointLight(0xaaccee, 5, 6, 1.8); gl.position.y = 1.6; ghost.add(gl);
    ghost.userData = { armL, armR, robe };
  }

  // ---------- hujan + kabut partikel ----------
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) { rainPos[i * 3] = Math.random() * 26; rainPos[i * 3 + 1] = Math.random() * 7; rainPos[i * 3 + 2] = Math.random() * 20; }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0x9fc0e8, size: .035, transparent: true, opacity: .55 }));
  scene.add(rain);

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let bobT = 0, prevX = S.px, prevY = S.py, ghostPrev = { x: 0, y: 0 };
  function render(dt = .016) {
    const t = performance.now() / 1000;
    const baseY = FLOOR_Y[S.floor];
    const moved = Math.hypot(S.px - prevX, S.py - prevY); prevX = S.px; prevY = S.py;
    if (moved > .001 && S.mode === 'play') bobT += dt * 9;
    const bob = Math.sin(bobT) * .035;
    if (S.mode === 'menu') {
      // kamera menu: melayang di lobi menghadap kolam/hallway
      camera.position.set(13 + Math.sin(t * .12) * 1.6, 1.9, 16.8);
      camera.lookAt(13.5, 1.3, 6);
    } else {
      const eye = baseY + 1.62 - (S.crouch ? .48 : 0) + (S.jumpY || 0) + bob;
      const shake = (S.shake || 0) * .06;
      camera.position.set(S.px + (Math.random() - .5) * shake, eye + (Math.random() - .5) * shake, S.py);
      const pitch = (S.pitch || 0) * 1.4;
      camera.lookAt(S.px + Math.cos(S.pa), eye + Math.tan(pitch), S.py + Math.sin(S.pa));
    }
    // senter mengikuti kamera, berkedip saat baterai lemah / hantu dekat
    const gd = Math.hypot(S.ghost.x - S.px, S.ghost.y - S.py);
    const flicker = S.light && ((S.battery < 25 && Math.random() < .25) || (gd < 3.5 && S.ghostFloor === S.floor && Math.random() < .22)) ? .25 : 1;
    flash.intensity = S.light && S.mode !== 'menu' ? 26 * flicker : 0;
    flash.position.copy(camera.position);
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
    flash.target.position.copy(camera.position).add(fwd.multiplyScalar(8));
    // pintu membuka beranimasi
    for (const [key, d] of doorPivots) {
      const [fl, x, y] = key.split(',');
      const target = S.doors && S.doors.has(`${x},${y}`) && +fl === S.floor ? 1 : (d.open01 > 0 && +fl !== S.floor ? d.open01 : 0);
      d.open01 += (target - d.open01) * Math.min(1, dt * 3.2);
      d.pivot.rotation.y = -d.open01 * 1.85;
    }
    // benda ritual melayang, baterai hilang saat diambil
    for (const it of S.items) {
      const m = itemMeshes.get(it.id); if (!m) continue;
      m.g.visible = !it.got;
      m.top.position.y = 1.05 + Math.sin(t * 2.4 + it.x) * .07;
      m.top.rotation.y = t * 1.1;
    }
    S.batts.forEach((b, i) => { if (battMeshes[i]) battMeshes[i].visible = !b.got; });
    // hantu melayang mengejar
    const g = S.ghost;
    ghost.visible = true;
    ghost.position.set(g.x, FLOOR_Y[S.ghostFloor] + .12 + Math.sin(g.phase) * .09, g.y);
    const gdx = g.x - ghostPrev.x, gdy = g.y - ghostPrev.y;
    if (Math.hypot(gdx, gdy) > .0005) ghost.rotation.y = Math.atan2(gdx, gdy) + Math.PI;
    ghostPrev = { x: g.x, y: g.y };
    const chase = g.state === 'chase';
    ghost.userData.armL.rotation.x = chase ? -1.25 + Math.sin(t * 7) * .25 : -.7 + Math.sin(t * 2) * .12;
    ghost.userData.armR.rotation.x = chase ? -1.25 + Math.cos(t * 7) * .25 : -.7 + Math.cos(t * 2) * .12;
    ghost.userData.robe.material.opacity = gd < 3.5 && Math.random() < .18 ? .35 : .82;
    // air kolam beriak + lentera berkedip + hujan turun
    waterTex.offset.set((t * .015) % 1, (t * .022) % 1);
    waterMat.emissiveIntensity = .6 + Math.sin(t * 1.8) * .18;
    lanterns.forEach((l, i) => { if (l.material) l.material.opacity = (l.isSprite ? .3 : .28) + Math.sin(t * 3.1 + i * 1.7) * .1; });
    pointLights.forEach((p, i) => { p.intensity *= 1; }); // intensitas dasar tetap; kedip via sprite
    const pos = rainGeo.attributes.position;
    for (let i = 0; i < 700; i++) { let y = pos.getY(i) - dt * 7; if (y < 0) y = 7; pos.setY(i, y); }
    pos.needsUpdate = true;
    renderer.render(scene, camera);
  }
  return { render, resize, renderer, scene, camera };
}
