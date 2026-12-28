// Procedural top-down city: blocks, buildings, roads, landmarks, SPBU, minimap.
import { WORLD, ROADS_X, ROADS_Y, LANDMARKS, SPBU, mulberry32 } from './logic.js';

const ROOFS = ['#bcd4ee', '#a9c6e8', '#cfe0f2', '#b5cfe6', '#9fbfe0', '#dbe7f5', '#b9dcc8', '#eed9ae'];
export function buildCity(seed = 20261228) {
  const rng = mulberry32(seed);
  const buildings = [];
  const xEdges = [0, ...ROADS_X, WORLD.w], yEdges = [0, ...ROADS_Y, WORLD.h];
  for (let i = 0; i < xEdges.length - 1; i++) for (let j = 0; j < yEdges.length - 1; j++) {
    const bx = xEdges[i] + (i === 0 ? 14 : WORLD.roadW / 2 + 16);
    const by = yEdges[j] + (j === 0 ? 14 : WORLD.roadW / 2 + 16);
    const bw = xEdges[i + 1] - bx - (i === xEdges.length - 2 ? 14 : WORLD.roadW / 2 + 16);
    const bh = yEdges[j + 1] - by - (j === yEdges.length - 2 ? 14 : WORLD.roadW / 2 + 16);
    if (bw < 60 || bh < 60) continue;
    if (rng() < 0.12) { buildings.push({ x: bx, y: by, w: bw, h: bh, park: true }); continue; }
    const cols = bw > 170 ? 2 : 1, rows = bh > 170 ? 2 : 1;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const w = bw / cols - 14, h = bh / rows - 14;
      buildings.push({ x: bx + c * (bw / cols) + 7, y: by + r * (bh / rows) + 7, w, h,
        roof: ROOFS[Math.floor(rng() * ROOFS.length)], tall: rng() < 0.3, seed: rng() });
    }
  }
  return buildings;
}

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

export function drawCity(ctx, cam, view, buildings, night) {
  const x0 = cam.x - view.w / 2, y0 = cam.y - view.h / 2;
  ctx.fillStyle = night > 0.5 ? '#22344a' : '#c9dcc0'; // ground / grass blocks base
  ctx.fillRect(x0, y0, view.w, view.h);
  // sidewalks + asphalt
  for (const x of ROADS_X) { ctx.fillStyle = '#9fb3c8'; ctx.fillRect(x - WORLD.roadW / 2 - 10, y0, WORLD.roadW + 20, view.h); }
  for (const y of ROADS_Y) { ctx.fillStyle = '#9fb3c8'; ctx.fillRect(x0, y - WORLD.roadW / 2 - 10, view.w, WORLD.roadW + 20); }
  for (const x of ROADS_X) { ctx.fillStyle = night > 0.5 ? '#2e3d52' : '#46586e'; ctx.fillRect(x - WORLD.roadW / 2, y0, WORLD.roadW, view.h); }
  for (const y of ROADS_Y) { ctx.fillStyle = night > 0.5 ? '#2e3d52' : '#46586e'; ctx.fillRect(x0, y - WORLD.roadW / 2, view.w, WORLD.roadW); }
  // lane dashes
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (const x of ROADS_X) for (let y = Math.floor(y0 / 56) * 56; y < y0 + view.h; y += 56) ctx.fillRect(x - 2, y, 4, 26);
  for (const y of ROADS_Y) for (let x = Math.floor(x0 / 56) * 56; x < x0 + view.w; x += 56) ctx.fillRect(x, y - 2, 26, 4);
  // buildings (isometric-ish: shadow + roof + side strip)
  for (const b of buildings) {
    if (b.x + b.w < x0 || b.y + b.h < y0 || b.x > x0 + view.w || b.y > y0 + view.h) continue;
    if (b.park) {
      ctx.fillStyle = night > 0.5 ? '#2c4a3a' : '#8fbf7f'; rr(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill();
      ctx.fillStyle = night > 0.5 ? '#35604a' : '#6da85e';
      const rng = mulberry32(Math.floor(b.x * 7 + b.y));
      for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(b.x + 16 + rng() * (b.w - 32), b.y + 16 + rng() * (b.h - 32), 9 + rng() * 8, 0, 7); ctx.fill(); }
      continue;
    }
    const lift = b.tall ? 16 : 8;
    ctx.fillStyle = 'rgba(20,40,70,.28)'; rr(ctx, b.x + lift, b.y + lift, b.w, b.h, 8); ctx.fill();
    ctx.fillStyle = night > 0.5 ? '#54708f' : '#a9c2da'; rr(ctx, b.x, b.y + lift * 0.55, b.w, b.h, 8); ctx.fill();
    ctx.fillStyle = night > 0.5 ? shade(b.roof, 0.55) : b.roof; rr(ctx, b.x, b.y, b.w, b.h - lift * 0.55, 8); ctx.fill();
    // roof details + lit windows at night
    const rng = mulberry32(Math.floor(b.seed * 1e6));
    ctx.fillStyle = night > 0.5 ? 'rgba(255,214,120,.9)' : 'rgba(90,130,170,.35)';
    const n = Math.floor(b.w * b.h / 2600);
    for (let i = 0; i < n; i++) ctx.fillRect(b.x + 8 + rng() * (b.w - 18), b.y + 8 + rng() * (b.h - 26), 7, 5);
  }
  // SPBU
  for (const s of SPBU) {
    ctx.fillStyle = '#fff'; rr(ctx, s.x + 58, s.y - 58, 74, 52, 8); ctx.fill();
    ctx.fillStyle = '#007aff'; rr(ctx, s.x + 58, s.y - 58, 74, 18, 8); ctx.fill();
    ctx.fillStyle = '#123'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('SPBU ⛽', s.x + 95, s.y - 18);
  }
  // landmarks
  ctx.textAlign = 'center';
  for (const l of LANDMARKS) {
    if (l.x < x0 - 120 || l.y < y0 - 120 || l.x > x0 + view.w + 120 || l.y > y0 + view.h + 120) continue;
    if (l.name === 'Monas') { // little obelisk on its plaza
      ctx.fillStyle = '#e8eef5'; ctx.beginPath(); ctx.arc(l.x + 78, l.y - 78, 34, 0, 7); ctx.fill();
      ctx.fillStyle = '#c8d6e6'; ctx.beginPath();
      ctx.moveTo(l.x + 70, l.y - 46); ctx.lineTo(l.x + 78, l.y - 118); ctx.lineTo(l.x + 86, l.y - 46); ctx.fill();
      ctx.fillStyle = '#f5b301'; ctx.beginPath(); ctx.arc(l.x + 78, l.y - 120, 6, 0, 7); ctx.fill();
    }
    ctx.font = '22px system-ui'; ctx.fillText(l.icon, l.x + 66, l.y - 62);
    ctx.font = '700 13px system-ui';
    const w = ctx.measureText(l.name).width + 16;
    ctx.fillStyle = 'rgba(255,255,255,.92)'; rr(ctx, l.x + 66 - w / 2, l.y - 56, w, 20, 10); ctx.fill();
    ctx.fillStyle = '#0b2a4a'; ctx.fillText(l.name, l.x + 66, l.y - 42);
  }
  // street lamps glow at night
  if (night > 0.15) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const x of ROADS_X) for (const y of ROADS_Y) {
      const g = ctx.createRadialGradient(x, y, 4, x, y, 90);
      g.addColorStop(0, `rgba(255,205,110,${0.34 * night})`); g.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 90, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${((n >> 16) & 255) * f | 0},${((n >> 8) & 255) * f | 0},${(n & 255) * f | 0})`;
}

export function drawMinimap(ctx, w, h, player, target, angle) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#dcebf7'; ctx.fillRect(0, 0, w, h);
  const sx = w / WORLD.w, sy = h / WORLD.h;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  for (const x of ROADS_X) { ctx.beginPath(); ctx.moveTo(x * sx, 0); ctx.lineTo(x * sx, h); ctx.stroke(); }
  for (const y of ROADS_Y) { ctx.beginPath(); ctx.moveTo(0, y * sy); ctx.lineTo(w, y * sy); ctx.stroke(); }
  ctx.fillStyle = '#7fb069';
  for (const s of SPBU) { ctx.fillRect(s.x * sx - 3, s.y * sy - 3, 6, 6); }
  if (target) {
    ctx.strokeStyle = '#007aff'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(player.x * sx, player.y * sy); ctx.lineTo(target.x * sx, target.y * sy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(target.x * sx, target.y * sy, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(target.x * sx, target.y * sy, 2, 0, 7); ctx.fill();
  }
  ctx.save(); ctx.translate(player.x * sx, player.y * sy); ctx.rotate(angle);
  ctx.fillStyle = '#007aff'; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -4.5); ctx.lineTo(-5, 4.5); ctx.fill();
  ctx.restore();
}
