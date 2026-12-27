// Kota Jakarta versi mini original: grid jalan, gedung instanced, landmark low-poly.
export const WORLD = 620; // setengah ukuran dunia
export const ROAD_STEP = 124;
export const ROAD_W = 22;

export const LANDMARKS = [
  { id: 'monas', name: 'Monas', area: 'Gambir', x: 0, z: -124, color: '#f2c14e' },
  { id: 'sudirman', name: 'Sudirman', area: 'SCBD', x: -124, z: 124, color: '#1f6feb' },
  { id: 'thamrin', name: 'Thamrin', area: 'Bundaran HI', x: 124, z: -124, color: '#7c5cff' },
  { id: 'kotatua', name: 'Kota Tua', area: 'Jakarta Barat', x: -372, z: -372, color: '#b45309' },
  { id: 'blokm', name: 'Blok M', area: 'Jakarta Selatan', x: -248, z: 372, color: '#db2777' },
  { id: 'jiexpo', name: 'JIExpo Kemayoran', area: 'Kemayoran', x: 372, z: -372, color: '#0891b2' },
  { id: 'ancol', name: 'Ancol', area: 'Jakarta Utara', x: 248, z: -496, color: '#0ea5e9' },
  { id: 'gbk', name: 'GBK Senayan', area: 'Senayan', x: -372, z: 248, color: '#16a34a' },
  { id: 'kuningan', name: 'Kuningan', area: 'Jakarta Selatan', x: 248, z: 248, color: '#475569' },
  { id: 'cawang', name: 'Cawang', area: 'Jakarta Timur', x: 496, z: 372, color: '#9333ea' },
];

function seededRand(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function textSprite(THREE, text, bg = '#0b3b8f') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 112;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.beginPath(); x.roundRect(6, 14, 500, 84, 24); x.fill();
  x.fillStyle = '#fff'; x.font = '700 44px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 256, 58, 480);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(34, 7.4, 1);
  return sp;
}

// quality: 0 ringan, 1 sedang, 2 berat
export function buildCity(THREE, scene, quality) {
  const colliders = []; // {minX,maxX,minZ,maxZ}
  const rand = seededRand(20261227);

  scene.background = new THREE.Color(0x9fd3f5);
  scene.fog = new THREE.Fog(0x9fd3f5, 260, quality === 0 ? 620 : 900);
  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x5b7a52, 1.05));
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.6);
  sun.position.set(220, 340, 140);
  if (quality === 2) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -160; sun.shadow.camera.right = 160;
    sun.shadow.camera.top = 160; sun.shadow.camera.bottom = -160;
  }
  scene.add(sun, sun.target);

  // tanah + taman kota
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD * 2 + 240, WORLD * 2 + 240),
    new THREE.MeshLambertMaterial({ color: 0x79a86b })
  );
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05;
  scene.add(ground);

  const roads = [];
  for (let v = -WORLD; v <= WORLD; v += ROAD_STEP) roads.push(v);
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x2e3440 });
  const walkMat = new THREE.MeshLambertMaterial({ color: 0xb8c2cf });
  for (const v of roads) {
    for (const horiz of [true, false]) {
      const walk = new THREE.Mesh(new THREE.PlaneGeometry(horiz ? WORLD * 2 : ROAD_W + 7, horiz ? ROAD_W + 7 : WORLD * 2), walkMat);
      walk.rotation.x = -Math.PI / 2;
      walk.position.set(horiz ? 0 : v, 0.0, horiz ? v : 0);
      scene.add(walk);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(horiz ? WORLD * 2 : ROAD_W, horiz ? ROAD_W : WORLD * 2), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(horiz ? 0 : v, 0.02, horiz ? v : 0);
      scene.add(road);
    }
  }
  // garis tengah jalan (instanced)
  const dashGeo = new THREE.PlaneGeometry(0.5, 4.4); dashGeo.rotateX(-Math.PI / 2);
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8e58c });
  const dashPos = [];
  for (const v of roads) for (let t = -WORLD + 8; t < WORLD; t += 16) {
    if (roads.some((r) => Math.abs(t - r) < ROAD_W * 0.8)) continue;
    dashPos.push([v, t, 0], [t, v, Math.PI / 2]);
  }
  const dashes = new THREE.InstancedMesh(dashGeo, dashMat, dashPos.length);
  const dummy = new THREE.Object3D();
  dashPos.forEach(([x, z, rot], i) => {
    dummy.position.set(x, 0.045, z);
    dummy.rotation.set(0, rot, 0);
    dummy.updateMatrix();
    dashes.setMatrixAt(i, dummy.matrix);
  });
  scene.add(dashes);

  // gedung per blok (instanced, warna variasi)
  const palette = [0xe8eef7, 0xd7e3f2, 0xf3e5cf, 0xcfe0d8, 0xe6d8ef, 0xf6d9d9, 0xbfd2e8, 0xffffff];
  const blocks = [];
  for (let bx = -WORLD; bx < WORLD; bx += ROAD_STEP)
    for (let bz = -WORLD; bz < WORLD; bz += ROAD_STEP) blocks.push([bx + ROAD_STEP / 2, bz + ROAD_STEP / 2]);
  const perBlock = quality === 0 ? 3 : quality === 1 ? 5 : 7;
  const total = blocks.length * perBlock;
  const facade = document.createElement('canvas'); facade.width = 128; facade.height = 256;
  const fx = facade.getContext('2d');
  fx.fillStyle = '#ffffff'; fx.fillRect(0, 0, 128, 256);
  for (let wy = 12; wy < 240; wy += 26) for (let wx = 10; wx < 112; wx += 26) {
    fx.fillStyle = (wx + wy) % 3 ? '#7fa6c9' : '#c8ddef';
    fx.fillRect(wx, wy, 16, 17);
  }
  const facadeTex = new THREE.CanvasTexture(facade);
  const buildings = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshLambertMaterial({ color: 0xffffff, map: facadeTex }),
    total
  );
  const col = new THREE.Color();
  let bi = 0;
  const nearLandmark = (x, z) => LANDMARKS.some((l) => Math.hypot(l.x - x, l.z - z) < 78);
  for (const [cx, cz] of blocks) {
    for (let i = 0; i < perBlock; i++) {
      const ox = (rand() - 0.5) * (ROAD_STEP - ROAD_W - 34);
      const oz = (rand() - 0.5) * (ROAD_STEP - ROAD_W - 34);
      const x = cx + ox, z = cz + oz;
      if (nearLandmark(x, z)) { // sisakan plaza landmark
        dummy.position.set(x, -60, z); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix(); buildings.setMatrixAt(bi, dummy.matrix);
        buildings.setColorAt(bi, col.setHex(0x79a86b)); bi++; continue;
      }
      const centerBoost = Math.max(0, 1 - Math.hypot(x, z) / 780);
      const w = 15 + rand() * 17, d = 15 + rand() * 17;
      const h = 14 + rand() * 34 + centerBoost * rand() * 78;
      dummy.position.set(x, h / 2, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      buildings.setMatrixAt(bi, dummy.matrix);
      buildings.setColorAt(bi, col.setHex(palette[Math.floor(rand() * palette.length)]));
      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
      bi++;
    }
  }
  if (quality === 2) buildings.castShadow = true;
  scene.add(buildings);

  // pohon (instanced kerucut + batang digabung sederhana: kerucut saja)
  const treeCount = quality === 0 ? 260 : quality === 1 ? 520 : 900;
  const trees = new THREE.InstancedMesh(
    new THREE.ConeGeometry(2.4, 7.5, 7),
    new THREE.MeshLambertMaterial({ color: 0x2e7d46 }),
    treeCount
  );
  for (let i = 0; i < treeCount; i++) {
    const onRoadX = roads[Math.floor(rand() * roads.length)];
    const along = (rand() - 0.5) * WORLD * 2;
    const side = (rand() > 0.5 ? 1 : -1) * (ROAD_W / 2 + 5.5);
    const horiz = rand() > 0.5;
    dummy.position.set(horiz ? along : onRoadX + side, 3.7, horiz ? onRoadX + side : along);
    const s = 0.8 + rand() * 0.7;
    dummy.scale.set(s, s, s); dummy.rotation.set(0, rand() * 3, 0);
    dummy.updateMatrix(); trees.setMatrixAt(i, dummy.matrix);
  }
  scene.add(trees);

  // landmark
  for (const lm of LANDMARKS) {
    const g = new THREE.Group();
    g.position.set(lm.x + 34, 0, lm.z + 34); // di sudut plaza, tidak menutup jalan
    const base = new THREE.Mesh(new THREE.CylinderGeometry(17, 19, 1.2, 24),
      new THREE.MeshLambertMaterial({ color: 0xdfe8f2 }));
    base.position.y = 0.6; g.add(base);
    if (lm.id === 'monas') {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 5.2, 58, 10),
        new THREE.MeshLambertMaterial({ color: 0xf1ead8 }));
      tower.position.y = 30; g.add(tower);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 3.2, 4.5, 12),
        new THREE.MeshLambertMaterial({ color: 0xe7ddc4 }));
      cup.position.y = 60; g.add(cup);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8, 10),
        new THREE.MeshLambertMaterial({ color: 0xf2b01e, emissive: 0x8a5a00 }));
      flame.position.y = 66; g.add(flame);
    } else if (lm.id === 'gbk') {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(30, 24, 11, 28, 1, true),
        new THREE.MeshLambertMaterial({ color: 0xe8eef7, side: THREE.DoubleSide }));
      bowl.position.y = 6; g.add(bowl);
      const pitch = new THREE.Mesh(new THREE.CircleGeometry(24, 28),
        new THREE.MeshLambertMaterial({ color: 0x3da35d }));
      pitch.rotation.x = -Math.PI / 2; pitch.position.y = 1.4; g.add(pitch);
    } else if (lm.id === 'ancol') {
      const sea = new THREE.Mesh(new THREE.CircleGeometry(34, 28),
        new THREE.MeshLambertMaterial({ color: 0x2aa7df }));
      sea.rotation.x = -Math.PI / 2; sea.position.y = 0.75; g.add(sea);
      const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(15, 0.8, 8, 36),
        new THREE.MeshLambertMaterial({ color: 0xffffff }));
      wheelRing.position.y = 18; g.add(wheelRing);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 18, 8),
        new THREE.MeshLambertMaterial({ color: 0x94a7bd }));
      leg.position.y = 9; g.add(leg);
    } else if (lm.id === 'jiexpo') {
      const hall = new THREE.Mesh(new THREE.BoxGeometry(42, 13, 30),
        new THREE.MeshLambertMaterial({ color: 0xeaf2fb }));
      hall.position.y = 7; g.add(hall);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 44, 14, 1, false, 0, Math.PI),
        new THREE.MeshLambertMaterial({ color: 0x1f6feb }));
      roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2;
      roof.position.y = 13.5; g.add(roof);
    } else if (lm.id === 'kotatua') {
      const museum = new THREE.Mesh(new THREE.BoxGeometry(34, 13, 18),
        new THREE.MeshLambertMaterial({ color: 0xf5efe0 }));
      museum.position.y = 7; g.add(museum);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(21, 8, 4),
        new THREE.MeshLambertMaterial({ color: 0x9a4a2f }));
      roof.rotation.y = Math.PI / 4; roof.position.y = 17.5; roof.scale.set(1.25, 1, 0.72); g.add(roof);
    } else {
      // menara kantor / gerbang kawasan
      const h = 44 + (lm.name.length % 5) * 9;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(17, h, 17),
        new THREE.MeshLambertMaterial({ color: new THREE.Color(lm.color).lerp(new THREE.Color(0xffffff), 0.72) }));
      tower.position.y = h / 2; g.add(tower);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(19, 3.4, 19),
        new THREE.MeshLambertMaterial({ color: lm.color }));
      crown.position.y = h + 1.7; g.add(crown);
    }
    const label = textSprite(THREE, lm.name, lm.color);
    label.position.y = lm.id === 'monas' ? 76 : 34;
    g.add(label);
    scene.add(g);
    colliders.push({ minX: lm.x + 34 - 15, maxX: lm.x + 34 + 15, minZ: lm.z + 34 - 15, maxZ: lm.z + 34 + 15 });
  }

  // awan sederhana
  if (quality > 0) {
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 22; i++) {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(16 + rand() * 22, 10, 7), cloudMat);
      cloud.scale.y = 0.32;
      cloud.position.set((rand() - 0.5) * 1600, 190 + rand() * 70, (rand() - 0.5) * 1600);
      scene.add(cloud);
    }
  }
  return { colliders, roads, sun };
}

export function nearestRoadPoint(x, z) {
  const snap = (v) => Math.max(-WORLD, Math.min(WORLD, Math.round(v / ROAD_STEP) * ROAD_STEP));
  const rx = snap(x), rz = snap(z);
  return Math.abs(x - rx) < Math.abs(z - rz) ? { x: rx + 5, z } : { x, z: rz + 5 };
}
