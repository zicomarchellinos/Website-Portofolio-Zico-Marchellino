// Kendaraan low-poly original, dibangun dari primitif Three.js.
export const VEHICLES = [
  { id: 'motor', name: 'Motor Matic', emoji: '🛵', top: 34, accel: 17, grip: 2.6, len: 2.1, wid: 0.8, color: 0x1f6feb },
  { id: 'mobil', name: 'Mobil Kota', emoji: '🚗', top: 44, accel: 19, grip: 2.1, len: 4.2, wid: 1.9, color: 0xe8eef7 },
  { id: 'suv', name: 'SUV Keluarga', emoji: '🚙', top: 47, accel: 18, grip: 1.8, len: 4.8, wid: 2.1, color: 0x123a6d },
  { id: 'bus', name: 'Bus Kota', emoji: '🚌', top: 36, accel: 12, grip: 1.35, len: 9.5, wid: 2.5, color: 0x2f9e6e },
  { id: 'truk', name: 'Truk Paket', emoji: '🚚', top: 38, accel: 13, grip: 1.45, len: 7.2, wid: 2.4, color: 0xf2a33c },
];

function box(THREE, w, h, d, color, x = 0, y = 0, z = 0, rough = 0.7) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color })
  );
  m.position.set(x, y, z);
  return m;
}
function wheel(THREE, r, w) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, w, 14),
    new THREE.MeshLambertMaterial({ color: 0x15181d })
  );
  tire.rotation.z = Math.PI / 2;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.45, r * 0.45, w + 0.02, 10),
    new THREE.MeshLambertMaterial({ color: 0xc9d4e3 })
  );
  hub.rotation.z = Math.PI / 2;
  g.add(tire, hub);
  return g;
}

// Menghadap -Z. Mengembalikan { group, wheels, frontWheels }
export function buildVehicle(THREE, spec, colorOverride) {
  const color = colorOverride ?? spec.color;
  const g = new THREE.Group();
  const wheels = [], frontWheels = [];
  const addWheel = (x, z, r, w, front) => {
    const wh = wheel(THREE, r, w);
    wh.position.set(x, r, z);
    g.add(wh); wheels.push(wh);
    if (front) frontWheels.push(wh);
  };
  if (spec.id === 'motor') {
    g.add(box(THREE, 0.42, 0.5, 1.7, color, 0, 0.62, 0.05));
    g.add(box(THREE, 0.5, 0.18, 0.8, 0x1b2430, 0, 0.92, 0.35)); // jok
    g.add(box(THREE, 0.46, 0.55, 0.14, color, 0, 0.95, -0.78)); // tameng depan
    g.add(box(THREE, 0.62, 0.08, 0.08, 0x2a3442, 0, 1.22, -0.72)); // setang
    const riderBody = box(THREE, 0.46, 0.72, 0.34, 0x0b5ed7, 0, 1.35, 0.32);
    riderBody.rotation.x = -0.18; g.add(riderBody);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10),
      new THREE.MeshLambertMaterial({ color: 0xffd23f }));
    helmet.position.set(0, 1.95, 0.22); g.add(helmet);
    g.add(box(THREE, 0.55, 0.5, 0.55, 0x16a34a, 0, 1.05, 0.95)); // box paket
    addWheel(0, -0.85, 0.32, 0.16, true);
    addWheel(0, 0.85, 0.32, 0.16, false);
  } else if (spec.id === 'bus') {
    g.add(box(THREE, 2.5, 2.5, 9.5, color, 0, 1.75, 0));
    g.add(box(THREE, 2.54, 0.85, 9.54, 0xffffff, 0, 1.05, 0));
    g.add(box(THREE, 2.3, 1.0, 0.1, 0x10233d, 0, 2.25, -4.76)); // kaca depan
    for (let i = 0; i < 5; i++) {
      g.add(box(THREE, 0.06, 0.8, 1.25, 0x10233d, -1.27, 2.25, -3.4 + i * 1.7));
      g.add(box(THREE, 0.06, 0.8, 1.25, 0x10233d, 1.27, 2.25, -3.4 + i * 1.7));
    }
    g.add(box(THREE, 2.2, 0.5, 0.08, 0xffd23f, 0, 3.05, -4.77)); // papan rute
    addWheel(-1.1, -3.3, 0.52, 0.4, true); addWheel(1.1, -3.3, 0.52, 0.4, true);
    addWheel(-1.1, 3.2, 0.52, 0.4, false); addWheel(1.1, 3.2, 0.52, 0.4, false);
  } else if (spec.id === 'truk') {
    g.add(box(THREE, 2.3, 1.9, 2.0, color, 0, 1.45, -2.6));
    g.add(box(THREE, 2.1, 0.85, 0.1, 0x10233d, 0, 1.95, -3.61));
    g.add(box(THREE, 2.45, 2.5, 4.6, 0xf4f7fb, 0, 1.85, 1.2));
    g.add(box(THREE, 2.47, 0.55, 4.62, 0x1f6feb, 0, 1.15, 1.2));
    addWheel(-1.05, -2.7, 0.5, 0.38, true); addWheel(1.05, -2.7, 0.5, 0.38, true);
    addWheel(-1.05, 2.3, 0.5, 0.38, false); addWheel(1.05, 2.3, 0.5, 0.38, false);
  } else {
    const suv = spec.id === 'suv';
    const L = spec.len, W = spec.wid;
    g.add(box(THREE, W, suv ? 0.85 : 0.62, L, color, 0, suv ? 0.78 : 0.62, 0));
    g.add(box(THREE, W * 0.88, suv ? 0.85 : 0.58, L * (suv ? 0.62 : 0.52), 0x10233d, 0, suv ? 1.55 : 1.18, suv ? 0.15 : 0.18));
    g.add(box(THREE, W * 0.9, 0.14, L * 0.5, color, 0, suv ? 2.02 : 1.5, suv ? 0.18 : 0.22));
    g.add(box(THREE, 0.42, 0.18, 0.08, 0xfff3b0, -W * 0.32, 0.72, -L / 2 - 0.02));
    g.add(box(THREE, 0.42, 0.18, 0.08, 0xfff3b0, W * 0.32, 0.72, -L / 2 - 0.02));
    g.add(box(THREE, 0.42, 0.16, 0.08, 0xd92d20, -W * 0.32, 0.72, L / 2 + 0.02));
    g.add(box(THREE, 0.42, 0.16, 0.08, 0xd92d20, W * 0.32, 0.72, L / 2 + 0.02));
    const r = suv ? 0.42 : 0.36;
    addWheel(-W / 2, -L * 0.34, r, 0.3, true); addWheel(W / 2, -L * 0.34, r, 0.3, true);
    addWheel(-W / 2, L * 0.34, r, 0.3, false); addWheel(W / 2, L * 0.34, r, 0.3, false);
  }
  // bayangan blob murah (pengganti shadow map di kualitas ringan)
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(Math.max(spec.len, spec.wid) * 0.58, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; blob.scale.set(spec.wid / spec.len + 0.35, 1, 1);
  g.add(blob);
  return { group: g, wheels, frontWheels };
}
