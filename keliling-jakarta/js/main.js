import { buildCity, LANDMARKS, WORLD, ROAD_STEP, nearestRoadPoint } from './city.js';
import { VEHICLES, buildVehicle } from './vehicles.js';
import { GameAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BOT_NAMES = ['Raka (bot)', 'Sinta (bot)', 'Bima (bot)', 'Dewi (bot)', 'Fajar (bot)', 'Laras (bot)'];
const BOT_CHAT = [
  'Hati-hati di Sudirman, agak padat nih.',
  'Ada misi ke Ancol, poinnya lumayan!',
  'Klakson dong kalau mau nyalip, hehe.',
  'Monas lagi cerah, enak buat jalan.',
  'Jangan lupa rem di tikungan Blok M.',
  'Bus kota lewat, kasih jalan ya.',
];

const state = {
  started: false, vehicleIdx: 1, qualityChoice: 'auto', quality: 1,
  nickname: '', speed: 0, heading: Math.PI, steer: 0, damage: 0, fuel: 100,
  camera: 0, mission: null, missionTime: 0, pointsEarnedToday: 0,
  keys: {}, touch: {}, lastArea: '', fps: 0,
};
const audio = new GameAudio();
let THREE, renderer, scene, camera, colliders = [], player, playerParts, bots = [], checkpoint, sunLight;
let toastTimer = 0;

function pointsBalance() {
  const p = lsGet('chainly_points', null);
  return p && typeof p.balance === 'number' ? p.balance : 0;
}
function addPoints(n, label) {
  const p = lsGet('chainly_points', null) || { balance: 0, ledger: [] };
  if (typeof p.balance !== 'number') p.balance = 0;
  p.ledger = p.ledger || [];
  p.balance += n;
  p.ledger.unshift({ id: 'KJ' + Date.now(), type: 'keliling-jakarta', label, amount: n, at: new Date().toISOString() });
  p.ledger = p.ledger.slice(0, 200);
  lsSet('chainly_points', p);
  renderPoints();
}
function renderPoints() { $('points').textContent = '⭐ ' + pointsBalance().toLocaleString('id-ID') + ' poin'; }
function toast(msg, ms = 2600) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------- start screen ----------
function ssoName() {
  const prof = lsGet('chainlyid_profile', null);
  const acc = lsGet('chainlyid_account', null);
  const name = (prof && (prof.name || prof.displayName)) || (acc && acc.name) || '';
  return typeof name === 'string' ? name.split(' ')[0] : '';
}
function initStart() {
  const saved = lsGet('keliling_jakarta_save', {});
  state.vehicleIdx = clamp(saved.vehicleIdx ?? 1, 0, VEHICLES.length - 1);
  $('nickname').value = saved.nickname || ssoName() || '';
  const wrap = $('vehicles');
  VEHICLES.forEach((v, i) => {
    const b = document.createElement('button');
    b.className = 'veh' + (i === state.vehicleIdx ? ' sel' : '');
    b.innerHTML = `<span class="emo">${v.emoji}</span>${v.name}<small>${Math.round(v.top * 3.6)} km/jam</small>`;
    b.onclick = () => {
      state.vehicleIdx = i;
      wrap.querySelectorAll('.veh').forEach((el, j) => el.classList.toggle('sel', j === i));
    };
    wrap.appendChild(b);
  });
  $('quality').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      state.qualityChoice = b.dataset.q;
      $('quality').querySelectorAll('button').forEach((el) => el.classList.toggle('sel', el === b));
    };
  });
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('touch');
}

async function loadThree() {
  try { return await import('./vendor/three.module.min.js'); }
  catch (e) { return await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'); }
}

function pickQuality() {
  if (state.qualityChoice !== 'auto') return Number(state.qualityChoice);
  const cores = navigator.hardwareConcurrency || 4;
  const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  if (mobile && cores <= 4) return 0;
  return mobile ? 1 : 1;
}

async function boot() {
  initStart();
  try {
    THREE = await loadThree();
  } catch (e) {
    clearTimeout(window.__kjBootTimer);
    const err = $('loadErr');
    err.classList.remove('hidden');
    err.innerHTML = 'Gagal memuat mesin 3D (Three.js) dari CDN. Cek koneksi lalu coba lagi.<br><button onclick="location.reload()">Muat ulang</button>';
    $('play').textContent = 'Mesin 3D gagal dimuat';
    return;
  }
  clearTimeout(window.__kjBootTimer);
  const play = $('play');
  play.disabled = false;
  play.textContent = '🚦 Mulai Nyetir';
  play.onclick = startGame;
  window.__kjReady = true;
}

function startGame() {
  state.nickname = ($('nickname').value.trim() || 'Pengemudi').slice(0, 18);
  state.quality = pickQuality();
  lsSet('keliling_jakarta_save', { nickname: state.nickname, vehicleIdx: state.vehicleIdx });
  $('start').classList.add('hidden');
  $('hud').classList.remove('hidden');
  initScene();
  state.started = true;
  newMission(true);
  renderPoints();
  toast(`Halo ${state.nickname}! Ikuti panah kuning ke tujuan misi.`);
  addChat('CS Jalanan (bot)', `Selamat datang di Keliling Jakarta, ${state.nickname}. Pengemudi lain di sini bot demo ya.`);
  requestAnimationFrame(loop);
}

function initScene() {
  renderer = new THREE.WebGLRenderer({ antialias: state.quality > 0, powerPreference: 'high-performance' });
  renderer.domElement.className = 'webgl';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, state.quality === 0 ? 1.25 : state.quality === 1 ? 1.75 : 2));
  renderer.setSize(innerWidth, innerHeight);
  if (state.quality === 2) renderer.shadowMap.enabled = true;
  $('game').appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 1600);
  const city = buildCity(THREE, scene, state.quality);
  colliders = city.colliders;
  sunLight = city.sun;
  spawnPlayer(state.vehicleIdx);
  spawnBots(state.quality === 0 ? 7 : state.quality === 1 ? 11 : 15);
  // checkpoint misi
  checkpoint = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11, 16, 28, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.position.y = 8;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(11, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.4, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.08;
  checkpoint.add(ring, disc);
  scene.add(checkpoint);
  addEventListener('resize', onResize);
}
function onResize() {
  if (!renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

function spawnPlayer(idx) {
  const keep = player ? { x: player.position.x, z: player.position.z, h: state.heading } : { x: 5, z: 40, h: Math.PI };
  if (player) scene.remove(player);
  state.vehicleIdx = idx;
  playerParts = buildVehicle(THREE, VEHICLES[idx]);
  player = playerParts.group;
  player.position.set(keep.x, 0, keep.z);
  state.heading = keep.h;
  player.rotation.y = state.heading;
  scene.add(player);
  lsSet('keliling_jakarta_save', { nickname: state.nickname, vehicleIdx: idx });
}

const BOT_COLORS = [0xd92d20, 0xf2a33c, 0x16a34a, 0x7c5cff, 0x0891b2, 0xdb2777, 0xe8eef7, 0x123a6d];
function nameSprite(text) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 80;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(8,34,66,.82)';
  x.beginPath(); x.roundRect(8, 10, 368, 58, 18); x.fill();
  x.fillStyle = '#fff'; x.font = '700 34px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 192, 41, 350);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sp.scale.set(13, 2.7, 1);
  return sp;
}
function spawnBots(n) {
  bots = [];
  for (let i = 0; i < n; i++) {
    const spec = VEHICLES[1 + (i % 4)];
    const parts = buildVehicle(THREE, spec, BOT_COLORS[i % BOT_COLORS.length]);
    const vertical = i % 2 === 0;
    const road = (Math.floor(Math.random() * 9) - 4) * ROAD_STEP;
    const along = (Math.random() - 0.5) * WORLD * 1.5;
    const dir = Math.random() > 0.5 ? 1 : -1;
    const lane = 5.2 * dir;
    parts.group.position.set(vertical ? road + lane : along, 0, vertical ? along : road - lane);
    const label = nameSprite(BOT_NAMES[i % BOT_NAMES.length]);
    label.position.y = 4.4;
    parts.group.add(label);
    scene.add(parts.group);
    bots.push({ ...parts, vertical, dir, speed: 9 + Math.random() * 7, name: BOT_NAMES[i % BOT_NAMES.length], spec });
  }
}

// ---------- misi ----------
function newMission(first = false) {
  const from = player ? player.position : { x: 0, z: 0 };
  let target = LANDMARKS[Math.floor(Math.random() * LANDMARKS.length)];
  if (!first && state.mission && target.id === state.mission.target.id)
    target = LANDMARKS[(LANDMARKS.indexOf(target) + 3) % LANDMARKS.length];
  const dist = Math.hypot(target.x - from.x, target.z - from.z);
  const kinds = [
    { verb: 'Antar penumpang ke', reward: 25 },
    { verb: 'Kirim paket ke', reward: 30 },
    { verb: 'Jemput tamu di', reward: 25 },
    { verb: 'Antar dokumen ke', reward: 35 },
  ];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  state.mission = { target, ...kind, reward: kind.reward + Math.floor(dist / 90) * 5 };
  state.missionTime = Math.max(75, Math.floor(dist / 7));
  if (checkpoint) checkpoint.position.set(target.x, 0, target.z);
  renderMission();
}
function renderMission() {
  const m = state.mission;
  if (!m) { $('mission').innerHTML = '<b>Jalan bebas</b><br>Tekan J buat misi baru'; return; }
  const d = player ? Math.round(Math.hypot(m.target.x - player.position.x, m.target.z - player.position.z)) : 0;
  $('mission').innerHTML =
    `<b>🎯 ${m.verb} ${m.target.name}</b> · ${m.target.area}<br>` +
    `<span class="dist">${d} m</span> · ⏱ ${Math.max(0, Math.ceil(state.missionTime))} dtk · hadiah ⭐ ${m.reward} poin`;
}
function completeMission() {
  const m = state.mission;
  const today = new Date().toDateString();
  const save = lsGet('keliling_jakarta_points', { day: today, earned: 0 });
  if (save.day !== today) { save.day = today; save.earned = 0; }
  const capped = Math.min(m.reward, Math.max(0, 300 - save.earned));
  if (capped > 0) { addPoints(capped, `Misi Keliling Jakarta: ${m.target.name}`); save.earned += capped; lsSet('keliling_jakarta_points', save); }
  audio.chime(true);
  toast(capped > 0 ? `✅ Misi selesai! +${capped} poin Chainly` : '✅ Misi selesai! Batas poin harian tercapai.', 3400);
  addChat('CS Jalanan (bot)', `Mantap ${state.nickname}, misi ke ${m.target.name} selesai.`);
  state.fuel = Math.min(100, state.fuel + 25);
  newMission();
}

// ---------- chat ----------
function addChat(who, text, me = false) {
  const log = $('chatLog');
  const div = document.createElement('div');
  div.className = me ? 'me' : 'bot';
  div.innerHTML = `<b></b> <span></span>`;
  div.querySelector('b').textContent = who + ':';
  div.querySelector('span').textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}
function sendChat() {
  const input = $('chatInput');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  addChat(state.nickname, text, true);
  setTimeout(() => {
    const bot = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
    addChat(bot, BOT_CHAT[Math.floor(Math.random() * BOT_CHAT.length)]);
  }, 700 + Math.random() * 900);
}

// ---------- kontrol ----------
const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hand',
};
addEventListener('keydown', (e) => {
  if (!state.started) return;
  const chatOpen = !$('chatOverlay').classList.contains('hidden');
  if (chatOpen) {
    if (e.code === 'Enter') sendChat();
    if (e.code === 'Escape') closeOverlay('chatOverlay');
    return;
  }
  if (e.code === 'Enter') { openOverlay('chatOverlay'); setTimeout(() => $('chatInput').focus(), 60); return; }
  if (KEYMAP[e.code]) { state.keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  else if (e.code === 'KeyH') audio.horn();
  else if (e.code === 'KeyC') cycleCamera();
  else if (e.code === 'KeyM') toggleMap();
  else if (e.code === 'KeyR') towRepair();
  else if (e.code === 'KeyG') cycleVehicle();
  else if (e.code === 'KeyJ') { newMission(); toast('🎯 Misi baru diambil'); }
  else if (e.code === 'KeyN') toggleSound();
  else if (e.code === 'Escape') closeOverlay('mapOverlay');
});
addEventListener('keyup', (e) => { if (KEYMAP[e.code]) state.keys[KEYMAP[e.code]] = false; });

function bindHold(id, key) {
  const el = $(id);
  const on = (e) => { e.preventDefault(); state.touch[key] = true; el.classList.add('on'); };
  const off = (e) => { e.preventDefault(); state.touch[key] = false; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
bindHold('btnGas', 'up'); bindHold('btnBrake', 'down');
bindHold('btnLeft', 'left'); bindHold('btnRight', 'right');
$('btnHorn').onclick = () => audio.horn();
$('btnCam').onclick = () => cycleCamera();
$('btnMap').onclick = () => toggleMap();
$('btnVehicle').onclick = () => cycleVehicle();
$('btnChat').onclick = () => openOverlay('chatOverlay');
$('btnSound').onclick = () => toggleSound();
$('closeMap').onclick = () => closeOverlay('mapOverlay');
$('closeChat').onclick = () => closeOverlay('chatOverlay');
$('chatSend').onclick = sendChat;

function openOverlay(id) { $(id).classList.remove('hidden'); if (id === 'mapOverlay') drawMap($('bigmap'), true); }
function closeOverlay(id) { $(id).classList.add('hidden'); }
function toggleMap() {
  const el = $('mapOverlay');
  el.classList.contains('hidden') ? openOverlay('mapOverlay') : closeOverlay('mapOverlay');
}
function cycleCamera() {
  state.camera = (state.camera + 1) % 3;
  toast(['📷 Kamera kejar', '📷 Kamera kap mesin', '📷 Kamera atas'][state.camera], 1400);
}
function cycleVehicle() {
  const next = (state.vehicleIdx + 1) % VEHICLES.length;
  spawnPlayer(next);
  toast(`${VEHICLES[next].emoji} Ganti kendaraan: ${VEHICLES[next].name}`);
}
function toggleSound() {
  const on = audio.toggle();
  $('btnSound').textContent = on ? '🔊' : '🔇';
  toast(on ? '🔊 Suara hidup' : '🔇 Suara mati', 1400);
}
function towRepair() {
  const p = nearestRoadPoint(player.position.x, player.position.z);
  player.position.set(p.x, 0, p.z);
  state.speed = 0; state.damage = 0; state.fuel = 100;
  toast('🛻 Derek datang: kendaraan diperbaiki, bahan bakar penuh.');
  audio.chime(true);
}

// ---------- peta ----------
function drawMap(canvas, labels) {
  const ctx = canvas.getContext('2d');
  const S = canvas.width, scale = S / (WORLD * 2 + 80);
  const px = (x) => (x + WORLD + 40) * scale;
  const pz = (z) => (z + WORLD + 40) * scale;
  ctx.fillStyle = '#cfe3c2'; ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(3, 20 * scale);
  for (let v = -WORLD; v <= WORLD; v += ROAD_STEP) {
    ctx.beginPath(); ctx.moveTo(px(v), 0); ctx.lineTo(px(v), S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, pz(v)); ctx.lineTo(S, pz(v)); ctx.stroke();
  }
  ctx.strokeStyle = '#9db8d2'; ctx.lineWidth = 1.5;
  for (let v = -WORLD; v <= WORLD; v += ROAD_STEP) {
    ctx.beginPath(); ctx.moveTo(px(v), 0); ctx.lineTo(px(v), S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, pz(v)); ctx.lineTo(S, pz(v)); ctx.stroke();
  }
  for (const lm of LANDMARKS) {
    const isTarget = state.mission && state.mission.target.id === lm.id;
    ctx.fillStyle = isTarget ? '#f2b01e' : lm.color;
    ctx.beginPath(); ctx.arc(px(lm.x), pz(lm.z), labels ? 9 : 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    if (labels) {
      ctx.fillStyle = '#12324f'; ctx.font = '700 19px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(lm.name, px(lm.x), pz(lm.z) - 14);
    }
  }
  for (const b of bots) {
    ctx.fillStyle = '#e0655a';
    ctx.beginPath(); ctx.arc(px(b.group.position.x), pz(b.group.position.z), labels ? 5 : 3, 0, 7); ctx.fill();
  }
  if (player) {
    const x = px(player.position.x), y = pz(player.position.z);
    ctx.save(); ctx.translate(x, y); ctx.rotate(-state.heading + Math.PI);
    ctx.fillStyle = '#0b5ed7';
    ctx.beginPath(); ctx.moveTo(0, labels ? -15 : -10); ctx.lineTo(labels ? 10 : 7, labels ? 12 : 8);
    ctx.lineTo(labels ? -10 : -7, labels ? 12 : 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
}

// ---------- loop ----------
let last = performance.now(), hudTick = 0, fpsFrames = 0, fpsTime = 0, qualityDropped = false;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = clamp((now - last) / 1000, 0.001, 0.05);
  last = now;
  fpsFrames++; fpsTime += dt;
  if (fpsTime >= 1) {
    state.fps = Math.round(fpsFrames / fpsTime);
    fpsFrames = 0; fpsTime = 0;
    if (state.qualityChoice === 'auto' && !qualityDropped && state.fps < 24 && renderer.getPixelRatio() > 1) {
      renderer.setPixelRatio(1); qualityDropped = true;
      toast('Kualitas diturunkan otomatis biar tetap lancar.', 2000);
    }
  }
  step(dt);
  renderer.render(scene, camera);
}

function input(name) { return !!(state.keys[name] || state.touch[name]); }

function step(dt) {
  const spec = VEHICLES[state.vehicleIdx];
  const up = input('up'), down = input('down'), hand = input('hand');
  const steerIn = (input('left') ? 1 : 0) - (input('right') ? 1 : 0);
  const fuelOk = state.fuel > 0;
  if (up && fuelOk) state.speed += spec.accel * dt * (1 - Math.max(0, state.speed) / (spec.top * 1.15));
  else if (down) state.speed -= (state.speed > 0.5 ? 30 : 11) * dt;
  else state.speed -= state.speed * 0.55 * dt; // engine braking / drag
  if (hand) state.speed -= state.speed * 2.4 * dt;
  state.speed = clamp(state.speed, -11, spec.top);
  if (Math.abs(state.speed) < 0.04 && !up && !down) state.speed = 0;
  state.fuel = clamp(state.fuel - Math.abs(state.speed) * dt * 0.055, 0, 100);
  if (state.fuel === 0 && up) toast('⛽ Bahan bakar habis. Tekan R buat derek dan isi ulang.', 2200);

  const steerTarget = steerIn * (hand ? 0.85 : 0.55);
  state.steer += (steerTarget - state.steer) * Math.min(1, dt * 9);
  const speedFactor = clamp(Math.abs(state.speed) / 9, 0, 1) * (1 - clamp(Math.abs(state.speed) / (spec.top * 1.7), 0, 0.55));
  state.heading += state.steer * spec.grip * speedFactor * Math.sign(state.speed || 1) * dt;

  const vx = -Math.sin(state.heading) * state.speed;
  const vz = -Math.cos(state.heading) * state.speed;
  let nx = clamp(player.position.x + vx * dt, -WORLD - 30, WORLD + 30);
  let nz = clamp(player.position.z + vz * dt, -WORLD - 30, WORLD + 30);
  // tabrakan gedung
  const r = Math.max(spec.wid, 1.2) * 0.72;
  for (const c of colliders) {
    if (nx > c.minX - r && nx < c.maxX + r && nz > c.minZ - r && nz < c.maxZ + r) {
      const pushL = nx - (c.minX - r), pushR = (c.maxX + r) - nx;
      const pushU = nz - (c.minZ - r), pushD = (c.maxZ + r) - nz;
      const m = Math.min(pushL, pushR, pushU, pushD);
      if (m === pushL) nx = c.minX - r; else if (m === pushR) nx = c.maxX + r;
      else if (m === pushU) nz = c.minZ - r; else nz = c.maxZ + r;
      if (Math.abs(state.speed) > 7) {
        state.damage = clamp(state.damage + Math.abs(state.speed) * 0.9, 0, 100);
        toast('💥 Nabrak! Tekan R buat derek/perbaiki.', 1600);
        audio.chime(false);
      }
      state.speed *= 0.35;
    }
  }
  player.position.x = nx; player.position.z = nz;
  player.rotation.y = state.heading;
  player.rotation.z = -state.steer * clamp(Math.abs(state.speed) / spec.top, 0, 1) * 0.05;
  for (const w of playerParts.wheels) w.rotation.x -= state.speed * dt * 2.2;
  for (const w of playerParts.frontWheels) w.rotation.y = state.steer * 0.55;

  // lalu lintas bot
  for (const b of bots) {
    const p = b.group.position;
    // pelan kalau pemain dekat di depan
    const dPlayer = Math.hypot(p.x - player.position.x, p.z - player.position.z);
    const targetSpeed = dPlayer < 17 ? 2.5 : b.speed;
    b.cur = (b.cur ?? b.speed) + clamp(targetSpeed - (b.cur ?? b.speed), -dt * 14, dt * 6);
    if (b.vertical) p.z += b.dir * b.cur * dt; else p.x += b.dir * b.cur * dt;
    if (Math.abs(p.x) > WORLD + 24 || Math.abs(p.z) > WORLD + 24) {
      // putar balik di ujung kota, pindah lajur
      b.dir *= -1;
      if (b.vertical) p.x += (b.dir > 0 ? 10.4 : -10.4); else p.z += (b.dir > 0 ? -10.4 : 10.4);
      p.x = clamp(p.x, -WORLD, WORLD); p.z = clamp(p.z, -WORLD, WORLD);
    }
    b.group.rotation.y = b.vertical ? (b.dir > 0 ? Math.PI : 0) : (b.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (const w of b.wheels) w.rotation.x -= b.cur * dt * 2.2;
    if (dPlayer < (spec.len + b.spec.len) * 0.42 && Math.abs(state.speed) > 6) {
      state.speed *= 0.4;
      state.damage = clamp(state.damage + 6, 0, 100);
      toast(`💥 Senggolan sama ${b.name}. Hati-hati!`, 1700);
    }
  }

  // misi
  if (state.mission) {
    state.missionTime -= dt;
    const d = Math.hypot(state.mission.target.x - player.position.x, state.mission.target.z - player.position.z);
    checkpoint.rotation.y += dt * 0.8;
    const bearing = Math.atan2(-(state.mission.target.x - player.position.x), -(state.mission.target.z - player.position.z));
    let rel = bearing - state.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    $('arrow').style.transform = `rotate(${-rel}rad)`;
    if (d < 13) completeMission();
    else if (state.missionTime <= 0) {
      toast('⏱ Waktu misi habis. Misi baru diambil.', 2600);
      audio.chime(false);
      newMission();
    }
  }

  // kawasan terdekat
  let nearest = null, nd = 1e9;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.x - player.position.x, lm.z - player.position.z);
    if (d < nd) { nd = d; nearest = lm; }
  }
  if (nearest && nd < 150 && nearest.id !== state.lastArea) {
    state.lastArea = nearest.id;
    const el = $('area');
    el.textContent = `📍 ${nearest.name} · ${nearest.area}`;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2800);
  }

  // kamera
  const back = new THREE.Vector3(Math.sin(state.heading), 0, Math.cos(state.heading));
  if (state.camera === 0) {
    const dist = 13 + Math.abs(state.speed) * 0.16;
    const desired = player.position.clone().add(back.multiplyScalar(dist)).add(new THREE.Vector3(0, 6.4, 0));
    camera.position.lerp(desired, Math.min(1, dt * 4.5));
    camera.lookAt(player.position.x - Math.sin(state.heading) * 9, 2.2, player.position.z - Math.cos(state.heading) * 9);
  } else if (state.camera === 1) {
    camera.position.set(
      player.position.x - Math.sin(state.heading) * (spec.len * 0.42),
      spec.id === 'bus' || spec.id === 'truk' ? 2.7 : 1.55,
      player.position.z - Math.cos(state.heading) * (spec.len * 0.42)
    );
    camera.lookAt(player.position.x - Math.sin(state.heading) * 40, 1.4, player.position.z - Math.cos(state.heading) * 40);
  } else {
    camera.position.lerp(new THREE.Vector3(player.position.x, 95, player.position.z + 26), Math.min(1, dt * 5));
    camera.lookAt(player.position.x, 0, player.position.z);
  }
  if (sunLight && state.quality === 2) {
    sunLight.position.set(player.position.x + 220, 340, player.position.z + 140);
    sunLight.target.position.copy(player.position);
  }
  audio.engine(Math.abs(state.speed) > 0.2 || up, clamp(Math.abs(state.speed) / spec.top, 0, 1));

  hudTick += dt;
  if (hudTick > 0.12) {
    hudTick = 0;
    $('speed').textContent = Math.round(Math.abs(state.speed) * 3.6);
    $('engine').textContent = state.fuel <= 0 ? '⛽ BENSIN HABIS (R)' :
      state.damage > 55 ? `🔧 RUSAK ${Math.round(state.damage)}% (R)` :
      `MESIN HIDUP · ⛽ ${Math.round(state.fuel)}%`;
    $('engine').style.color = state.fuel <= 0 || state.damage > 55 ? '#ffb3ab' : '#7ee2a8';
    renderMission();
    drawMap($('minimap'), false);
    if (!$('mapOverlay').classList.contains('hidden')) drawMap($('bigmap'), true);
  }
}

// hook buat smoke test headless
window.__kj = { state, newMission, towRepair, cycleVehicle, cycleCamera,
  get player() { return player; }, get bots() { return bots; } };
boot();
