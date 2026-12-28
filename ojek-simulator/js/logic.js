// Pure game logic for OjekKu Simulator — no DOM, unit-testable in Node.
export const WORLD = { w: 2600, h: 1900, roadGap: 320, roadW: 96 };
export const ROADS_X = [220, 540, 860, 1180, 1500, 1820, 2140, 2460];
export const ROADS_Y = [220, 540, 860, 1180, 1500, 1780];

export const LANDMARKS = [
  { name: 'Monas', area: 'Jakarta Pusat', x: 860, y: 220, icon: '🗼' },
  { name: 'Sudirman', area: 'Jakarta Selatan', x: 540, y: 540, icon: '🏢' },
  { name: 'Blok M', area: 'Jakarta Selatan', x: 540, y: 1180, icon: '🛍️' },
  { name: 'Ancol', area: 'Jakarta Utara', x: 1180, y: 220, icon: '🎡' },
  { name: 'Kemang', area: 'Jakarta Selatan', x: 860, y: 1500, icon: '☕' },
  { name: 'Tebet', area: 'Jakarta Selatan', x: 1180, y: 860, icon: '🌳' },
  { name: 'Kota Tua', area: 'Jakarta Barat', x: 220, y: 220, icon: '🏛️' },
  { name: 'Cikini', area: 'Jakarta Pusat', x: 1180, y: 540, icon: '🎭' },
  { name: 'Stasiun Bekasi', area: 'Kota Bekasi', x: 2140, y: 540, icon: '🚉' },
  { name: 'Summarecon Bekasi', area: 'Kota Bekasi', x: 2460, y: 860, icon: '🏬' },
  { name: 'Galaxy Bekasi', area: 'Kota Bekasi', x: 2140, y: 1500, icon: '🌆' },
  { name: 'Harapan Indah', area: 'Kota Bekasi', x: 1820, y: 220, icon: '🏘️' },
  { name: 'MM2100 Cikarang', area: 'Kab. Bekasi', x: 2460, y: 1780, icon: '🏭' },
  { name: 'Margonda Depok', area: 'Depok', x: 220, y: 1780, icon: '🎓' },
];
export const SPBU = [
  { name: 'SPBU Sudirman', x: 540, y: 860 },
  { name: 'SPBU Tebet', x: 1500, y: 1180 },
  { name: 'SPBU Bekasi Timur', x: 2140, y: 1180 },
  { name: 'SPBU Kemang', x: 860, y: 1780 },
];
export const ORDER_TYPES = {
  passenger: { label: 'Penumpang', icon: '🧑', base: 8000, perKm: 2200, verb: 'Jemput penumpang' },
  package: { label: 'Paket', icon: '📦', base: 10000, perKm: 2600, verb: 'Ambil paket' },
  food: { label: 'Makanan', icon: '🍜', base: 9000, perKm: 2400, verb: 'Ambil makanan' },
};
const NAMES = ['Rina', 'Budi', 'Sari', 'Agus', 'Dewi', 'Fajar', 'Putri', 'Rizky', 'Maya', 'Dimas', 'Intan', 'Yoga'];
const FOODS = ['Nasi Padang', 'Mie Ayam', 'Sate Ayam', 'Ayam Geprek', 'Bakso Sapi', 'Nasi Uduk'];
const PACKAGES = ['Dokumen kantor', 'Kotak sepatu', 'Sparepart motor', 'Buku paket', 'Kado ulang tahun'];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// World px -> game km (2600px ≈ 13 km across Jakarta–Bekasi)
export const pxToKm = (px) => px / 200;
export function fareFor(type, tripPx) {
  const t = ORDER_TYPES[type];
  const raw = t.base + pxToKm(tripPx) * t.perKm;
  return Math.round(raw / 500) * 500;
}
export function makeOrder(rng, player) {
  const types = Object.keys(ORDER_TYPES);
  const type = types[Math.floor(rng() * types.length)];
  // Pickup: prefer landmarks within reach, dropoff: a different, farther one.
  const sorted = [...LANDMARKS].sort((a, b) => dist(player, a) - dist(player, b));
  const pickup = sorted[Math.floor(rng() * Math.min(6, sorted.length))];
  let dropoff = pickup;
  for (let i = 0; i < 20 && (dropoff === pickup || dist(pickup, dropoff) < 500); i++)
    dropoff = LANDMARKS[Math.floor(rng() * LANDMARKS.length)];
  const tripPx = dist(pickup, dropoff);
  const customer = NAMES[Math.floor(rng() * NAMES.length)];
  const detail = type === 'food' ? FOODS[Math.floor(rng() * FOODS.length)]
    : type === 'package' ? PACKAGES[Math.floor(rng() * PACKAGES.length)] : `ke ${dropoff.area}`;
  return {
    id: Math.floor(rng() * 1e9), type, customer, detail, pickup, dropoff,
    fare: fareFor(type, tripPx), tripKm: pxToKm(tripPx),
    phase: 'offer', // offer -> toPickup -> toDropoff -> done | cancelled | expired
    // Generous but real deadline: pickup leg + trip at ~150px/s average + buffer.
    timeLeft: Math.round(35 + (dist(player, pickup) + tripPx) / 135),
    collisions: 0,
  };
}
// State machine guard: returns next phase or null if transition is illegal.
export function nextPhase(order, event) {
  const table = { offer: { accept: 'toPickup', decline: 'cancelled' },
    toPickup: { arrive: 'toDropoff', expire: 'expired', cancel: 'cancelled' },
    toDropoff: { arrive: 'done', expire: 'expired', cancel: 'cancelled' } };
  return table[order.phase]?.[event] ?? null;
}
export function starsFor(order) {
  let s = 5;
  if (order.timeLeft < 15) s -= 1;
  if (order.timeLeft < 0) s -= 1;
  s -= Math.min(2, order.collisions);
  return Math.max(1, Math.min(5, s));
}
export function payoutFor(order) {
  const stars = starsFor(order);
  const tip = stars === 5 ? Math.round(order.fare * 0.2 / 500) * 500 : stars === 4 ? Math.round(order.fare * 0.1 / 500) * 500 : 0;
  return { fare: order.fare, tip, total: order.fare + tip, stars };
}
export const UPGRADES = {
  engine: { label: 'Mesin', desc: 'Akselerasi lebih responsif', max: 5, cost: (lv) => 40000 * (lv + 1) },
  speed: { label: 'Top Speed', desc: 'Kecepatan maksimum naik', max: 5, cost: (lv) => 50000 * (lv + 1) },
  tank: { label: 'Tangki Bensin', desc: 'Kapasitas bensin lebih besar', max: 5, cost: (lv) => 30000 * (lv + 1) },
};
export function motorStats(up) {
  return {
    accel: 190 + up.engine * 38,          // px/s^2
    maxSpeed: 265 + up.speed * 34,         // px/s  (~53 km/h base display)
    tank: 100 + up.tank * 35,              // fuel units
  };
}
export const formatRp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
export const kmh = (pxPerSec) => Math.round(pxPerSec * 0.2);
