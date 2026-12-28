// OjekKu Simulator — main loop, input, traffic bots, orders, HUD.
import { WORLD, ROADS_X, ROADS_Y, SPBU, ORDER_TYPES, makeOrder, nextPhase, payoutFor,
  UPGRADES, motorStats, formatRp, kmh, dist, mulberry32 } from './logic.js';
import { buildCity, drawCity, drawMinimap } from './city.js';
import { sfx, setSound, soundOn } from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const minimap = $('minimap'), mctx = minimap.getContext('2d');
const buildings = buildCity().filter((b) => !b.park);
const allBlocks = buildCity();
const rng = mulberry32((Date.now() % 1e9) | 0);
const SHIFT = 240; // 4-minute shift, morning -> night
const FUEL_PRICE = 15000;

let upgrades = { engine: 0, speed: 0, tank: 0 };
try { Object.assign(upgrades, JSON.parse(localStorage.getItem('ojekku-upgrades') || '{}')); } catch {}
let wallet = Number(localStorage.getItem('ojekku-wallet') || 0);

const S = {
  mode: 'menu', // menu | play | pause | over
  t: 0, shiftLeft: SHIFT, earnings: 0, done: 0, cancelled: 0, stars: [],
  fuel: 100, order: null, offerIn: 1.2, toastT: 0, shake: 0, arriveT: 0, crashCd: 0,
};
const player = { x: 860, y: 540, angle: -Math.PI / 2, speed: 0, r: 16 };
const keys = {};
let traffic = [];

function spawnTraffic() {
  traffic = [];
  const colors = ['#e8eef5', '#f2c14e', '#d95f4b', '#5b8dd9', '#7fb069', '#c9ced6', '#8e6cc8'];
  for (let i = 0; i < 26; i++) {
    const vertical = rng() < 0.5, dir = rng() < 0.5 ? 1 : -1;
    const motor = rng() < 0.45;
    traffic.push({
      vertical, dir, motor, color: colors[i % colors.length],
      x: vertical ? ROADS_X[i % ROADS_X.length] + dir * -22 : 120 + rng() * (WORLD.w - 240),
      y: vertical ? 120 + rng() * (WORLD.h - 240) : ROADS_Y[i % ROADS_Y.length] + dir * 22,
      speed: (motor ? 105 : 78) + rng() * 45,
    });
    const b = traffic[i];
    if (!vertical) b.y = ROADS_Y[i % ROADS_Y.length] + (dir > 0 ? 22 : -22);
    if (vertical) b.x = ROADS_X[i % ROADS_X.length] + (dir > 0 ? -22 : 22);
  }
}
spawnTraffic();

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

// ---------- input ----------
const KEYMAP = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'KeyH') sfx.horn();
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'KeyE') tryRefill();
  if (e.code === 'Enter' && S.mode === 'menu') startShift();
});
addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
document.querySelectorAll('#touch button').forEach((btn) => {
  const k = btn.dataset.k;
  const on = (e) => { e.preventDefault(); btn.classList.add('on'); if (k === 'horn') sfx.horn(); else keys[k] = true; };
  const off = (e) => { e.preventDefault(); btn.classList.remove('on'); if (k !== 'horn') keys[k] = false; };
  btn.addEventListener('pointerdown', on);
  btn.addEventListener('pointerup', off); btn.addEventListener('pointerleave', off); btn.addEventListener('pointercancel', off);
});

// ---------- helpers ----------
let toastTimer = null;
function toast(msg, ms = 2600) {
  const el = $('toast'); el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}
const targetOf = () => !S.order ? null : S.order.phase === 'toPickup' ? S.order.pickup : S.order.phase === 'toDropoff' ? S.order.dropoff : null;
const fmtTime = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

function showOrderCard() {
  const o = S.order, t = ORDER_TYPES[o.type];
  $('orderIcon').textContent = t.icon;
  $('orderTitle').textContent = `Order ${t.label} — ${o.customer}`;
  $('orderDetail').textContent = o.detail;
  $('orderFare').textContent = formatRp(o.fare);
  $('orderRoute').innerHTML = `📍 Jemput di <b>${o.pickup.name}</b> (${o.pickup.area}) → antar ke <b>${o.dropoff.name}</b> (${o.dropoff.area}) · ${o.tripKm.toFixed(1)} km`;
  $('orderCard').classList.remove('hidden');
  $('activeCard').classList.add('hidden');
  sfx.order();
}
function showActiveCard() {
  const o = S.order, t = ORDER_TYPES[o.type], toPickup = o.phase === 'toPickup';
  const dest = toPickup ? o.pickup : o.dropoff;
  $('orderCard').classList.add('hidden');
  $('activeCard').classList.remove('hidden');
  $('activeIcon').textContent = t.icon;
  $('activeTitle').textContent = toPickup ? `${t.verb}: ${o.customer}` : `Antar ke ${dest.name}`;
  $('activeSub').textContent = `${dest.name} · ${dest.area} · tarif ${formatRp(o.fare)}`;
  $('activeHint').textContent = toPickup ? 'Ikuti panah biru. Berhenti di titik jemput untuk naik.' : 'Ikuti panah biru. Berhenti di titik tujuan untuk menyelesaikan order.';
}
function newOffer() {
  S.order = makeOrder(rng, player);
  showOrderCard();
  toast('🔔 Order baru masuk!');
}
function endOrder(event) {
  const o = S.order; if (!o) return;
  const next = nextPhase(o, event);
  if (next) o.phase = next;
  if (o.phase === 'done') {
    const p = payoutFor(o);
    S.earnings += p.total; wallet += p.total; S.done++; S.stars.push(p.stars);
    localStorage.setItem('ojekku-wallet', wallet);
    toast(`✅ Order selesai! ${'★'.repeat(p.stars)}${'☆'.repeat(5 - p.stars)} +${formatRp(p.total)}${p.tip ? ` (termasuk tip ${formatRp(p.tip)})` : ''}`, 3600);
    sfx.done();
  } else if (o.phase === 'expired') {
    S.cancelled++; S.stars.push(1);
    toast('⏰ Order kedaluwarsa — pelanggan membatalkan. Rating turun.', 3200);
    sfx.expire();
  } else if (o.phase === 'cancelled') {
    S.cancelled++; toast('Order ditolak. Menunggu order berikutnya…');
  }
  if (['done', 'expired', 'cancelled'].includes(o.phase)) {
    S.order = null; S.offerIn = 2.5 + rng() * 3; S.arriveT = 0;
    $('orderCard').classList.add('hidden'); $('activeCard').classList.add('hidden');
  }
}
$('acceptBtn').onclick = () => { if (S.order?.phase === 'offer') { S.order.phase = nextPhase(S.order, 'accept'); sfx.accept(); showActiveCard(); } };
$('declineBtn').onclick = () => { if (S.order?.phase === 'offer') endOrder('decline'); };

function nearSPBU() { return SPBU.find((s) => dist(player, s) < 95); }
function tryRefill() {
  if (S.mode !== 'play' || !nearSPBU()) return;
  const stats = motorStats(upgrades);
  if (S.fuel > stats.tank - 5) { toast('Tangki sudah penuh.'); return; }
  if (wallet < FUEL_PRICE && S.earnings < FUEL_PRICE) { toast(`Butuh ${formatRp(FUEL_PRICE)} untuk isi bensin — selesaikan order dulu.`); return; }
  wallet = Math.max(0, wallet - FUEL_PRICE);
  localStorage.setItem('ojekku-wallet', wallet);
  S.fuel = stats.tank; sfx.fuel();
  toast(`⛽ Bensin penuh! -${formatRp(FUEL_PRICE)}`);
}
$('actionBtn').onclick = tryRefill;

// ---------- flow ----------
function startShift() {
  const stats = motorStats(upgrades);
  Object.assign(S, { mode: 'play', t: 0, shiftLeft: SHIFT, earnings: 0, done: 0, cancelled: 0, stars: [], fuel: stats.tank, order: null, offerIn: 1.0, shake: 0 });
  Object.assign(player, { x: 860, y: 540, angle: -Math.PI / 2, speed: 0 });
  spawnTraffic();
  $('overlay').classList.add('off');
  for (const id of ['hud', 'minimap', 'touch', 'speedo']) $(id).classList.remove('hidden');
  $('orderCard').classList.add('hidden'); $('activeCard').classList.add('hidden');
  toast('🛵 Shift dimulai! Tunggu order masuk…');
}
function togglePause() {
  if (S.mode === 'play') {
    S.mode = 'pause'; renderUpgrades();
    $('overlay').classList.remove('off');
    $('startPanel').classList.add('hidden'); $('endPanel').classList.add('hidden'); $('pausePanel').classList.remove('hidden');
  } else if (S.mode === 'pause') {
    S.mode = 'play'; $('overlay').classList.add('off');
  }
}
function endShift() {
  S.mode = 'over';
  const avg = S.stars.length ? (S.stars.reduce((a, b) => a + b, 0) / S.stars.length) : 0;
  const verdict = S.done >= 6 && avg >= 4.5 ? 'Driver Teladan! 🏆' : S.done >= 4 ? 'Shift yang solid. 💪' : S.done >= 1 ? 'Lumayan — besok gas lagi!' : 'Sepi order… coba lagi yuk.';
  $('summary').innerHTML = [
    ['Order selesai', S.done], ['Order batal / kedaluwarsa', S.cancelled],
    ['Rating rata-rata', avg ? `★ ${avg.toFixed(1)}` : '—'],
    ['Pendapatan shift ini', formatRp(S.earnings)], ['Saldo dompet', formatRp(wallet)],
    ['Penilaian', verdict],
  ].map(([k, v]) => `<div class="line"><span>${k}</span><b>${v}</b></div>`).join('');
  $('overlay').classList.remove('off');
  $('startPanel').classList.add('hidden'); $('pausePanel').classList.add('hidden'); $('endPanel').classList.remove('hidden');
  sfx.done();
}
function renderUpgrades() {
  $('walletVal').textContent = formatRp(wallet);
  $('upgradeList').innerHTML = Object.entries(UPGRADES).map(([key, u]) => {
    const lv = upgrades[key], maxed = lv >= u.max, cost = maxed ? 0 : u.cost(lv);
    return `<div class="upgrade"><div><strong>${u.label} <span class="pips">${'●'.repeat(lv)}${'○'.repeat(u.max - lv)}</span></strong>
      <small>${u.desc}</small></div>
      <button data-up="${key}" ${maxed || wallet < cost ? 'disabled' : ''}>${maxed ? 'MAX' : formatRp(cost)}</button></div>`;
  }).join('');
  $('upgradeList').querySelectorAll('button[data-up]').forEach((b) => b.onclick = () => {
    const key = b.dataset.up, cost = UPGRADES[key].cost(upgrades[key]);
    if (wallet < cost || upgrades[key] >= UPGRADES[key].max) return;
    wallet -= cost; upgrades[key]++;
    localStorage.setItem('ojekku-wallet', wallet);
    localStorage.setItem('ojekku-upgrades', JSON.stringify(upgrades));
    if (key === 'tank') S.fuel = motorStats(upgrades).tank;
    sfx.upgrade(); renderUpgrades(); toast(`🔧 ${UPGRADES[key].label} naik ke level ${upgrades[key]}!`);
  });
}
$('startBtn').onclick = startShift;
$('againBtn').onclick = startShift;
$('restartBtn').onclick = startShift;
$('resumeBtn').onclick = togglePause;
$('pauseBtn').onclick = togglePause;
$('soundBtn').onclick = () => { setSound(!soundOn()); $('soundBtn').textContent = soundOn() ? '🔊' : '🔇'; if (soundOn()) sfx.accept(); };

// ---------- update ----------
function update(dt) {
  if (S.mode !== 'play') return;
  S.t += dt; S.shiftLeft -= dt; S.crashCd = Math.max(0, S.crashCd - dt);
  if (S.shiftLeft <= 0) { endShift(); return; }
  const stats = motorStats(upgrades);

  // riding physics (game-feel: accel curve, speed-scaled steering, lean)
  const empty = S.fuel <= 0;
  const maxF = empty ? 55 : stats.maxSpeed;
  if (keys.gas) player.speed += stats.accel * dt * (1 - Math.max(0, player.speed) / (maxF * 1.25));
  else if (keys.brake) player.speed -= (player.speed > 8 ? 340 : 130) * dt;
  else player.speed -= player.speed * 0.55 * dt; // engine braking / drag
  player.speed = Math.max(-85, Math.min(maxF, player.speed));
  const steer = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
  if (steer && Math.abs(player.speed) > 4)
    player.angle += steer * 2.35 * dt * Math.min(1, Math.abs(player.speed) / 130) * Math.sign(player.speed);
  player.x += Math.cos(player.angle) * player.speed * dt;
  player.y += Math.sin(player.angle) * player.speed * dt;
  player.x = Math.max(24, Math.min(WORLD.w - 24, player.x));
  player.y = Math.max(24, Math.min(WORLD.h - 24, player.y));
  // building collision: push out + thud
  for (const b of buildings) {
    const nx = Math.max(b.x, Math.min(player.x, b.x + b.w)), ny = Math.max(b.y, Math.min(player.y, b.y + b.h));
    const d = Math.hypot(player.x - nx, player.y - ny);
    if (d < player.r && d > 0) {
      player.x = nx + (player.x - nx) / d * player.r;
      player.y = ny + (player.y - ny) / d * player.r;
      if (Math.abs(player.speed) > 90 && S.crashCd === 0) { S.shake = 6; sfx.crash(); if (S.order) S.order.collisions++; S.crashCd = 0.8; }
      player.speed *= 0.45;
    }
  }
  // fuel
  S.fuel = Math.max(0, S.fuel - Math.abs(player.speed) * dt * 0.016 * (100 / stats.tank) * 2.2);
  if (empty && Math.abs(player.speed) > 5 && !S._emptyWarned) { S._emptyWarned = true; toast('⛽ Bensin habis! Jalan pelan ke SPBU terdekat (tanda hijau di peta).', 4000); }
  if (!empty) S._emptyWarned = false;

  // traffic bots (labeled in render)
  for (const b of traffic) {
    if (b.vertical) { b.y += b.dir * b.speed * dt; if (b.y < 40) b.y = WORLD.h - 40; if (b.y > WORLD.h - 40) b.y = 40; }
    else { b.x += b.dir * b.speed * dt; if (b.x < 40) b.x = WORLD.w - 40; if (b.x > WORLD.w - 40) b.x = 40; }
    if (dist(player, b) < (b.motor ? 26 : 38) && S.crashCd === 0) {
      S.shake = 8; sfx.crash(); S.crashCd = 0.9;
      if (S.order && S.order.phase !== 'offer') { S.order.collisions++; toast('💥 Nabrak kendaraan bot! Rating order ini turun.'); }
      player.speed *= 0.3;
      player.x += (player.x - b.x) * 0.6; player.y += (player.y - b.y) * 0.6;
    }
  }

  // orders
  if (!S.order) { S.offerIn -= dt; if (S.offerIn <= 0) newOffer(); }
  else if (S.order.phase !== 'offer') {
    S.order.timeLeft -= dt;
    if (S.order.timeLeft <= 0) endOrder('expire');
    else {
      const target = targetOf();
      if (target && dist(player, target) < 62 && Math.abs(player.speed) < 45) {
        S.arriveT += dt;
        if (S.arriveT > 0.7) {
          S.arriveT = 0;
          if (S.order.phase === 'toPickup') {
            S.order.phase = nextPhase(S.order, 'arrive'); sfx.pickup();
            toast(S.order.type === 'passenger' ? `🧑 ${S.order.customer} sudah naik. Gas ke ${S.order.dropoff.name}!` : `📦 ${S.order.detail} sudah diambil. Antar ke ${S.order.dropoff.name}!`);
            showActiveCard();
          } else endOrder('arrive');
        }
      } else S.arriveT = 0;
    }
  }
  S.shake = Math.max(0, S.shake - dt * 22);
  updateHUD();
}

function dayNight() { // 0 = day, 1 = night; shift runs 07:00 -> 21:00
  const p = 1 - S.shiftLeft / SHIFT;
  return p < 0.55 ? 0 : Math.min(1, (p - 0.55) / 0.3);
}
function clockLabel() {
  const mins = 7 * 60 + (1 - S.shiftLeft / SHIFT) * 14 * 60;
  const hh = String(Math.floor(mins / 60)).padStart(2, '0'), mm = String(Math.floor(mins % 60)).padStart(2, '0');
  const phase = mins < 11 * 60 ? 'Pagi' : mins < 15 * 60 ? 'Siang' : mins < 18.5 * 60 ? 'Sore' : 'Malam';
  return `${hh}:${mm} · ${phase}`;
}
function updateHUD() {
  const stats = motorStats(upgrades);
  $('earnings').textContent = formatRp(S.earnings);
  $('doneCount').textContent = S.done;
  $('rating').textContent = S.stars.length ? `★ ${(S.stars.reduce((a, b) => a + b, 0) / S.stars.length).toFixed(1)}` : '★ —';
  const pct = Math.round(S.fuel / stats.tank * 100);
  $('fuelPct').textContent = pct + '%';
  const bar = $('fuelBar'); bar.style.width = pct + '%';
  bar.className = pct <= 12 ? 'crit' : pct <= 30 ? 'low' : '';
  $('shiftTimer').textContent = fmtTime(S.shiftLeft);
  $('clock').textContent = clockLabel();
  $('speedVal').textContent = kmh(Math.abs(player.speed));
  const target = targetOf();
  const arrow = $('navArrow');
  if (target) {
    arrow.classList.remove('hidden');
    const ang = Math.atan2(target.y - player.y, target.x - player.x);
    $('navArrowIcon').style.transform = `rotate(${ang}rad)`;
    $('navDist').textContent = (dist(player, target) / 200).toFixed(1) + ' km';
  } else arrow.classList.add('hidden');
  if (S.order && S.order.phase !== 'offer') {
    $('activeTimer').textContent = '⏱ ' + fmtTime(S.order.timeLeft);
    $('activeBar').style.width = Math.max(0, Math.min(100, S.order.timeLeft / 90 * 100)) + '%';
    $('activeBar').style.background = S.order.timeLeft < 20 ? '#ff3b30' : '#007aff';
  }
  $('actionBtn').classList.toggle('hidden', !(nearSPBU() && S.fuel < stats.tank - 5));
  $('actionBtn').textContent = `⛽ Isi Bensin (${formatRp(FUEL_PRICE)})`;
}

// ---------- render ----------
function drawVehicle(x, y, angle, color, motor, label, passenger) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(11,42,74,.3)';
  ctx.beginPath(); ctx.ellipse(3, 5, motor ? 20 : 30, motor ? 10 : 15, 0, 0, 7); ctx.fill();
  if (motor) {
    ctx.fillStyle = '#1c2733';
    ctx.fillRect(12, -3, 11, 6); ctx.fillRect(-22, -3, 11, 6); // wheels
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-18, -7, 38, 14, 7); ctx.fill();
    ctx.fillStyle = '#0b2a4a'; ctx.beginPath(); ctx.roundRect(-12, -6, 14, 12, 5); ctx.fill(); // seat
    ctx.fillStyle = '#007aff'; ctx.beginPath(); ctx.arc(2, 0, 8, 0, 7); ctx.fill(); // driver jacket
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(4, 0, 5.5, 0, 7); ctx.fill(); // helmet
    ctx.fillStyle = '#007aff'; ctx.fillRect(6, -5, 3, 10);
    if (passenger) { ctx.fillStyle = '#ff9500'; ctx.beginPath(); ctx.arc(-10, 0, 6.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-9, 0, 4.5, 0, 7); ctx.fill(); }
  } else {
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-30, -15, 60, 30, 9); ctx.fill();
    ctx.fillStyle = 'rgba(20,45,75,.85)'; ctx.beginPath(); ctx.roundRect(-14, -12, 26, 24, 6); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(27, -12, 4, 7); ctx.fillRect(27, 5, 4, 7);
    ctx.fillStyle = '#ff5b4d'; ctx.fillRect(-31, -12, 3, 7); ctx.fillRect(-31, 5, 3, 7);
  }
  ctx.restore();
  if (label) {
    ctx.font = '700 10px system-ui'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.roundRect(x - 16, y - 34, 32, 15, 7); ctx.fill();
    ctx.fillStyle = '#5b7186'; ctx.fillText(label, x, y - 23);
  }
}
function render() {
  const view = { w: innerWidth, h: innerHeight };
  const cam = {
    x: Math.max(view.w / 2 - 60, Math.min(WORLD.w - view.w / 2 + 60, player.x)) + (S.shake ? (Math.random() - .5) * S.shake : 0),
    y: Math.max(view.h / 2 - 60, Math.min(WORLD.h - view.h / 2 + 60, player.y)) + (S.shake ? (Math.random() - .5) * S.shake : 0),
  };
  if (view.w > WORLD.w) cam.x = WORLD.w / 2;
  if (view.h > WORLD.h) cam.y = WORLD.h / 2;
  const night = S.mode === 'menu' ? 0 : dayNight();
  ctx.save();
  ctx.translate(view.w / 2 - cam.x, view.h / 2 - cam.y);
  drawCity(ctx, cam, view, allBlocks, night);

  // target beacon
  const target = targetOf();
  if (target) {
    const pulse = 26 + Math.sin(performance.now() / 220) * 7;
    ctx.strokeStyle = '#007aff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(target.x, target.y, pulse, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(target.x, target.y, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(target.x, target.y, 4.5, 0, 7); ctx.fill();
    ctx.font = '26px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(S.order.phase === 'toPickup' ? ORDER_TYPES[S.order.type].icon : '🏁', target.x, target.y - 34);
    if (S.arriveT > 0) {
      ctx.strokeStyle = '#34c759'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(target.x, target.y, 40, -Math.PI / 2, -Math.PI / 2 + S.arriveT / 0.7 * Math.PI * 2); ctx.stroke();
    }
    // dashed guide line from player
    ctx.strokeStyle = 'rgba(0,122,255,.45)'; ctx.lineWidth = 3; ctx.setLineDash([10, 9]);
    ctx.beginPath(); ctx.moveTo(player.x, player.y); ctx.lineTo(target.x, target.y); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const b of traffic) {
    if (Math.abs(b.x - cam.x) > view.w / 2 + 80 || Math.abs(b.y - cam.y) > view.h / 2 + 80) continue;
    const ang = b.vertical ? (b.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (b.dir > 0 ? 0 : Math.PI);
    drawVehicle(b.x, b.y, ang, b.color, b.motor, 'BOT', false);
  }
  // headlight cone at night
  if (night > 0.1) {
    ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(player.angle);
    const g = ctx.createRadialGradient(10, 0, 6, 90, 0, 150);
    g.addColorStop(0, `rgba(255,240,190,${0.5 * night})`); g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(8, 0); ctx.arc(8, 0, 155, -0.42, 0.42); ctx.fill();
    ctx.restore();
  }
  const carrying = S.order?.phase === 'toDropoff' && S.order.type === 'passenger';
  drawVehicle(player.x, player.y, player.angle, '#007aff', true, null, carrying);
  if (S.order?.phase === 'toDropoff' && S.order.type !== 'passenger') {
    ctx.font = '18px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(ORDER_TYPES[S.order.type].icon, player.x, player.y - 24);
  }
  ctx.restore();

  // night tint
  if (night > 0) { ctx.fillStyle = `rgba(8,20,48,${0.34 * night})`; ctx.fillRect(0, 0, view.w, view.h); }
  if (S.mode !== 'menu') drawMinimap(mctx, minimap.width, minimap.height, player, target, player.angle);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// expose for headless tests / debugging
window.__ojekku = { S, player, startShift, endOrder, newOffer, upgrades: () => upgrades };
