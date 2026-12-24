// Rendering: layered top-down valley, HUD, minimap and the full route map.
import { WORLD, LANDMARKS, ROUTE, ROADS, RIVER, HOUSES, QUESTS } from './world.js';

const TAU = Math.PI * 2;
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, fill = 'rgba(18,28,22,0.82)') {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  rr(ctx, x, y, w, h, 14); ctx.strokeStyle = 'rgba(255,220,150,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size = 16, color = '#fff7e6', weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(s, x + 1.5, y + 1.5);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function polyline(ctx, pts, sx, sy, zoom) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => { const px = sx(x), py = sy(y); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
}

export function drawGame(ctx, G, W, H) {
  const zoom = G.zoom;
  const camX = Math.max(W / zoom / 2, Math.min(WORLD.w - W / zoom / 2, G.player.x));
  const camY = Math.max(H / zoom / 2, Math.min(WORLD.h - H / zoom / 2, G.player.y));
  const sx = (x) => (x - camX) * zoom + W / 2;
  const sy = (y) => (y - camY) * zoom + H / 2;
  const view = { x0: camX - W / zoom / 2 - 160, x1: camX + W / zoom / 2 + 160, y0: camY - H / zoom / 2 - 160, y1: camY + H / zoom / 2 + 160 };
  const inView = (x, y, m = 0) => x > view.x0 - m && x < view.x1 + m && y > view.y0 - m && y < view.y1 + m;

  drawTerrain(ctx, G, W, H, sx, sy, zoom, inView);
  drawRoadsAndRiver(ctx, G, sx, sy, zoom);
  drawFieldsAndLake(ctx, G, sx, sy, zoom);
  drawNature(ctx, G, sx, sy, zoom, inView, false);
  drawBuildings(ctx, G, sx, sy, zoom, inView);
  drawPickups(ctx, G, sx, sy, zoom, inView);
  // Depth-sorted actors: sheep, NPCs, cart, player, then tree canopies over all.
  const actors = [];
  for (const s of G.nature.sheep) if (inView(s.x, s.y, 60)) actors.push({ y: s.y, fn: () => drawSheep(ctx, s, sx, sy, zoom, G.time) });
  for (const n of G.npcs) if (inView(n.x, n.y, 80)) actors.push({ y: n.y, fn: () => drawPerson(ctx, n.x, n.y, n.color, n.name, sx, sy, zoom, G.time + n.phase, false) });
  actors.push({ y: G.cart.y, fn: () => drawCart(ctx, G, sx, sy, zoom) });
  if (!G.player.inCart) actors.push({ y: G.player.y, fn: () => drawPlayer(ctx, G, sx, sy, zoom) });
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.fn());
  drawNature(ctx, G, sx, sy, zoom, inView, true);
  drawQuestBeacon(ctx, G, sx, sy, zoom);
  drawAtmosphere(ctx, G, W, H, sx, sy, zoom);
  if (G.mode === 'title') return drawTitle(ctx, G, W, H);
  drawHud(ctx, G, W, H);
  if (G.showMap) drawFullMap(ctx, G, W, H);
  if (G.mode === 'win') drawWin(ctx, G, W, H);
  if (G.dialogue) drawDialogue(ctx, G, W, H);
  if (G.toast && G.toastT > 0) {
    panel(ctx, W / 2 - 320, 106, 640, 48, 'rgba(58,38,12,0.9)');
    text(ctx, G.toast, W / 2, 130, 18.5, '#ffe9b0', 700, 'center');
  }
}

function drawTerrain(ctx, G, W, H, sx, sy, zoom, inView) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  const dusk = G.dayPhase;
  grad.addColorStop(0, dusk > 0.72 ? '#5d7a52' : '#79a85e');
  grad.addColorStop(0.55, '#8fbc67');
  grad.addColorStop(1, '#a8c66e');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // Region washes: frost north-east, pinewood north-west, warm south.
  const wash = (x, y, r, color) => {
    const g = ctx.createRadialGradient(sx(x), sy(y), 10, sx(x), sy(y), r * zoom);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(sx(x) - r * zoom, sy(y) - r * zoom, r * 2 * zoom, r * 2 * zoom);
  };
  wash(2620, 430, 780, 'rgba(225,238,248,0.85)');
  wash(760, 620, 760, 'rgba(38,92,52,0.55)');
  wash(1180, 1580, 620, 'rgba(246,205,84,0.5)');
  wash(520, 1840, 560, 'rgba(255,190,110,0.35)');
  wash(2520, 1620, 620, 'rgba(120,190,160,0.4)');
  // Frostpeak mountains.
  for (let i = 0; i < 14; i++) {
    const x = 2050 + i * 82 + ((i * 53) % 40), y = 150 + ((i * 97) % 260), s = (150 + ((i * 61) % 130)) * zoom;
    if (!inView(x, y, 260)) continue;
    ctx.beginPath();
    ctx.moveTo(sx(x) - s, sy(y) + s * 0.75); ctx.lineTo(sx(x), sy(y) - s); ctx.lineTo(sx(x) + s, sy(y) + s * 0.75); ctx.closePath();
    ctx.fillStyle = i % 2 ? '#8fa3b5' : '#7d93a8'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx(x) - s * 0.34, sy(y) - s * 0.42); ctx.lineTo(sx(x), sy(y) - s); ctx.lineTo(sx(x) + s * 0.34, sy(y) - s * 0.42);
    ctx.lineTo(sx(x) + s * 0.12, sy(y) - s * 0.3); ctx.lineTo(sx(x), sy(y) - s * 0.44); ctx.lineTo(sx(x) - s * 0.14, sy(y) - s * 0.28);
    ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
  }
  // Grass tufts and flowers.
  for (const g of G.nature.grass) {
    if (!inView(g.x, g.y, 20)) continue;
    ctx.strokeStyle = 'rgba(52,110,52,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = -1; k <= 1; k++) {
      ctx.moveTo(sx(g.x), sy(g.y));
      ctx.quadraticCurveTo(sx(g.x) + k * 4 * zoom, sy(g.y) - g.s * zoom * 0.6, sx(g.x) + (k * 7 + Math.sin(G.time * 2 + g.a) * 2) * zoom, sy(g.y) - g.s * zoom);
    }
    ctx.stroke();
  }
  for (const f of G.nature.flowers) {
    if (!inView(f.x, f.y, 16)) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(sx(f.x), sy(f.y), f.s * zoom, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(sx(f.x), sy(f.y), f.s * 0.4 * zoom, 0, TAU); ctx.fill();
  }
}

function drawRoadsAndRiver(ctx, G, sx, sy, zoom) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // River Liss under the bridge.
  polyline(ctx, RIVER, sx, sy, zoom);
  ctx.strokeStyle = '#3d8fc4'; ctx.lineWidth = 92 * zoom; ctx.stroke();
  polyline(ctx, RIVER, sx, sy, zoom);
  ctx.strokeStyle = '#62b6dd'; ctx.lineWidth = 68 * zoom; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3 * zoom;
  ctx.setLineDash([26 * zoom, 34 * zoom]); ctx.lineDashOffset = -G.time * 46 * zoom;
  polyline(ctx, RIVER, sx, sy, zoom); ctx.stroke(); ctx.setLineDash([]);
  // Dirt roads with pale centre.
  for (const road of ROADS) {
    polyline(ctx, road, sx, sy, zoom); ctx.strokeStyle = '#a97e4f'; ctx.lineWidth = 58 * zoom; ctx.stroke();
    polyline(ctx, road, sx, sy, zoom); ctx.strokeStyle = '#c9a266'; ctx.lineWidth = 46 * zoom; ctx.stroke();
    polyline(ctx, road, sx, sy, zoom); ctx.strokeStyle = 'rgba(240,220,170,0.65)'; ctx.lineWidth = 5 * zoom;
    ctx.setLineDash([4 * zoom, 26 * zoom]); ctx.stroke(); ctx.setLineDash([]);
  }
  // Stone bridge deck and arches.
  ctx.save(); ctx.translate(sx(1980), sy(1330)); ctx.rotate(-0.12);
  rr(ctx, -150 * zoom, -44 * zoom, 300 * zoom, 88 * zoom, 18 * zoom);
  ctx.fillStyle = '#b8b2a4'; ctx.fill(); ctx.strokeStyle = '#7d7666'; ctx.lineWidth = 4 * zoom; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,84,70,0.6)'; ctx.lineWidth = 2 * zoom;
  for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(i * 27 * zoom, -44 * zoom); ctx.lineTo(i * 27 * zoom, 44 * zoom); ctx.stroke(); }
  ctx.fillStyle = '#8d8574';
  ctx.fillRect(-150 * zoom, -56 * zoom, 300 * zoom, 12 * zoom);
  ctx.fillRect(-150 * zoom, 44 * zoom, 300 * zoom, 12 * zoom);
  ctx.restore();
}

function drawFieldsAndLake(ctx, G, sx, sy, zoom) {
  // Sunpetal field rows.
  ctx.save(); ctx.translate(sx(1180), sy(1580)); ctx.rotate(-0.08);
  for (let r = 0; r < 7; r++) {
    ctx.fillStyle = r % 2 ? '#e8b93e' : '#f4cf57';
    rr(ctx, -330 * zoom, (-210 + r * 62) * zoom, 660 * zoom, 50 * zoom, 20 * zoom); ctx.fill();
    ctx.fillStyle = 'rgba(255,244,170,0.9)';
    for (let c = 0; c < 22; c++) {
      ctx.beginPath();
      ctx.arc((-310 + c * 29 + (r % 2) * 12) * zoom, (-186 + r * 62 + Math.sin(G.time * 2 + c) * 2) * zoom, 5.5 * zoom, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
  // Lake Miren with shore, sparkle and a jetty.
  const lx = sx(2520), ly = sy(1620);
  ctx.beginPath(); ctx.ellipse(lx, ly, 360 * zoom, 275 * zoom, -0.25, 0, TAU);
  ctx.fillStyle = '#e6d29a'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(lx, ly, 330 * zoom, 248 * zoom, -0.25, 0, TAU);
  const lg = ctx.createRadialGradient(lx - 80 * zoom, ly - 70 * zoom, 30, lx, ly, 340 * zoom);
  lg.addColorStop(0, '#8fd8f2'); lg.addColorStop(0.6, '#4aa8d8'); lg.addColorStop(1, '#2d7fb8');
  ctx.fillStyle = lg; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.5 * zoom;
  for (let i = 0; i < 9; i++) {
    const a = i * 0.9 + G.time * 0.25, r = (70 + i * 26) * zoom;
    ctx.beginPath(); ctx.arc(lx + Math.cos(a) * r * 0.7, ly + Math.sin(a) * r * 0.45, (18 + i * 3) * zoom, 0.2, 2.4); ctx.stroke();
  }
  ctx.save(); ctx.translate(sx(2320), sy(1660)); ctx.rotate(0.5);
  ctx.fillStyle = '#8a6238'; ctx.fillRect(-10 * zoom, -70 * zoom, 20 * zoom, 150 * zoom);
  ctx.strokeStyle = '#6d4c28'; ctx.lineWidth = 2 * zoom;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-10 * zoom, (-70 + i * 22) * zoom); ctx.lineTo(10 * zoom, (-70 + i * 22) * zoom); ctx.stroke(); }
  ctx.restore();
  // Ruins: broken columns.
  for (let i = 0; i < 6; i++) {
    const x = 1960 + i * 38, y = 730 + (i % 2) * 46, h = (46 + ((i * 37) % 60)) * zoom;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(sx(x) + 8 * zoom, sy(y) + 6 * zoom, 22 * zoom, 8 * zoom, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8cdb2'; ctx.fillRect(sx(x) - 13 * zoom, sy(y) - h, 26 * zoom, h);
    ctx.fillStyle = '#bdb096'; ctx.fillRect(sx(x) - 17 * zoom, sy(y) - h - 8 * zoom, 34 * zoom, 10 * zoom);
  }
}

function drawNature(ctx, G, sx, sy, zoom, inView, canopy) {
  if (!canopy) {
    for (const r of G.nature.rocks) {
      if (!inView(r.x, r.y, 60)) continue;
      ctx.save(); ctx.translate(sx(r.x), sy(r.y)); ctx.rotate(r.a);
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(6 * zoom, 8 * zoom, r.s * zoom, r.s * 0.45 * zoom, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#9aa3a0'; ctx.beginPath();
      ctx.moveTo(-r.s * zoom, r.s * 0.4 * zoom); ctx.lineTo(-r.s * 0.4 * zoom, -r.s * 0.7 * zoom);
      ctx.lineTo(r.s * 0.5 * zoom, -r.s * 0.5 * zoom); ctx.lineTo(r.s * zoom, r.s * 0.4 * zoom); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath();
      ctx.moveTo(-r.s * 0.4 * zoom, -r.s * 0.7 * zoom); ctx.lineTo(r.s * 0.5 * zoom, -r.s * 0.5 * zoom); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    return;
  }
  const trees = G.nature.trees.filter((t) => inView(t.x, t.y, 90)).sort((a, b) => a.y - b.y);
  for (const t of trees) {
    const x = sx(t.x), y = sy(t.y), s = t.s * zoom;
    const sway = Math.sin(G.time * 1.4 + t.x * 0.01) * 2.2 * zoom;
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x + 14 * s, y + 10 * s, 30 * s, 11 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6d4c28'; ctx.fillRect(x - 4 * s, y - 16 * s, 8 * s, 22 * s);
    if (t.pine) {
      for (let i = 0; i < 3; i++) {
        const w = (44 - i * 10) * s, top = y - (34 + i * 30) * s;
        ctx.beginPath(); ctx.moveTo(x - w / 2 + sway * i * 0.4, top + 40 * s); ctx.lineTo(x + sway * (i + 1) * 0.4, top); ctx.lineTo(x + w / 2 + sway * i * 0.4, top + 40 * s); ctx.closePath();
        ctx.fillStyle = ['#2e6b3e', '#35794a', '#3f8a54'][i]; ctx.fill();
      }
      if (t.y < 700) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(x - 9 * s + sway, y - 88 * s); ctx.lineTo(x + sway * 1.2, y - 108 * s); ctx.lineTo(x + 9 * s + sway, y - 88 * s); ctx.closePath(); ctx.fill(); }
    } else {
      const cols = t.hue > 0.8 ? ['#d97b36', '#e8944a', '#f2b25c'] : ['#4d8f45', '#5fa653', '#79bc62'];
      [[0, -52, 34], [-24, -34, 26], [24, -34, 26], [0, -28, 30]].forEach(([ox, oy, r], i) => {
        ctx.fillStyle = cols[i % 3];
        ctx.beginPath(); ctx.arc(x + ox * s + sway, y + oy * s, r * s, 0, TAU); ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,255,220,0.35)';
      ctx.beginPath(); ctx.arc(x - 12 * s + sway, y - 62 * s, 13 * s, 0, TAU); ctx.fill();
    }
  }
}

function drawBuildings(ctx, G, sx, sy, zoom, inView) {
  for (const h of HOUSES) {
    if (!inView(h.x, h.y, 240)) continue;
    const x = sx(h.x), y = sy(h.y), w = h.w * zoom, hh = h.h * zoom;
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(ctx, x - w / 2 + 12 * zoom, y - hh / 2 + 16 * zoom, w, hh, 10 * zoom); ctx.fill();
    ctx.fillStyle = h.wall; rr(ctx, x - w / 2, y - hh / 2, w, hh, 8 * zoom); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,0.5)'; ctx.lineWidth = 2 * zoom; ctx.stroke();
    // Roof: two slabs with a ridge, chimney and warm windows.
    ctx.fillStyle = h.roof;
    ctx.beginPath(); ctx.moveTo(x - w / 2 - 10 * zoom, y); ctx.lineTo(x, y - hh / 2 - 26 * zoom); ctx.lineTo(x + w / 2 + 10 * zoom, y); ctx.lineTo(x + w / 2, y + 12 * zoom); ctx.lineTo(x - w / 2, y + 12 * zoom); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2 * zoom;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * w / 7, y - hh / 2 - 20 * zoom + Math.abs(i) * 5 * zoom); ctx.lineTo(x + i * w / 6.4, y + 10 * zoom); ctx.stroke(); }
    ctx.fillStyle = '#8d8574'; ctx.fillRect(x + w * 0.24, y - hh / 2 - 34 * zoom, 16 * zoom, 30 * zoom);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + w * 0.24 + 8 * zoom + Math.sin(G.time + i) * 5 * zoom, y - hh / 2 - (44 + i * 16 + (G.time * 14 + i * 18) % 18) * zoom, (7 + i * 3) * zoom, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#5c3d1e'; rr(ctx, x - 13 * zoom, y + hh / 2 - 42 * zoom, 26 * zoom, 42 * zoom, 10 * zoom); ctx.fill();
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(x + 7 * zoom, y + hh / 2 - 20 * zoom, 3 * zoom, 0, TAU); ctx.fill();
    for (const ox of [-0.32, 0.32]) {
      ctx.fillStyle = G.dayPhase > 0.7 ? '#ffca6a' : '#bfe6f5';
      rr(ctx, x + ox * w - 13 * zoom, y + 8 * zoom, 26 * zoom, 24 * zoom, 4 * zoom); ctx.fill();
      ctx.strokeStyle = '#6d4c28'; ctx.lineWidth = 2.5 * zoom; ctx.stroke();
    }
    if (zoom > 0.55) text(ctx, h.label, x, y + hh / 2 + 20 * zoom, Math.max(11, 14 * zoom), '#fff7e6', 700, 'center');
  }
  drawWindmill(ctx, G, sx, sy, zoom);
  drawLighthouse(ctx, G, sx, sy, zoom);
  drawShrine(ctx, G, sx, sy, zoom);
  // Village well and festival bunting.
  const wx = sx(540), wy = sy(1845);
  ctx.fillStyle = '#9aa3a0'; ctx.beginPath(); ctx.arc(wx, wy, 30 * zoom, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3d8fc4'; ctx.beginPath(); ctx.arc(wx, wy, 21 * zoom, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#6d4c28'; ctx.lineWidth = 5 * zoom;
  ctx.beginPath(); ctx.moveTo(wx - 34 * zoom, wy); ctx.lineTo(wx, wy - 52 * zoom); ctx.lineTo(wx + 34 * zoom, wy); ctx.stroke();
  const buntCols = ['#ff8a7a', '#ffd94d', '#7fd4ff', '#8fe3a8', '#ffb0d9'];
  for (let sIdx = 0; sIdx < 3; sIdx++) {
    const ax = sx(400 + sIdx * 140), ay = sy(1690), bx = sx(540 + sIdx * 140), by = sy(1690);
    ctx.strokeStyle = 'rgba(80,55,25,0.7)'; ctx.lineWidth = 2 * zoom;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2, ay + 44 * zoom, bx, by); ctx.stroke();
    for (let i = 1; i < 8; i++) {
      const t = i / 8, px = ax + (bx - ax) * t, py = ay + Math.sin(t * Math.PI) * 40 * zoom;
      ctx.fillStyle = buntCols[(i + sIdx) % 5];
      ctx.beginPath(); ctx.moveTo(px - 8 * zoom, py); ctx.lineTo(px + 8 * zoom, py); ctx.lineTo(px, py + 18 * zoom); ctx.closePath(); ctx.fill();
    }
  }
}

function drawWindmill(ctx, G, sx, sy, zoom) {
  const x = sx(1520), y = sy(1120);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x + 30 * zoom, y + 78 * zoom, 90 * zoom, 24 * zoom, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 52 * zoom, y + 80 * zoom); ctx.lineTo(x - 30 * zoom, y - 90 * zoom); ctx.lineTo(x + 30 * zoom, y - 90 * zoom); ctx.lineTo(x + 52 * zoom, y + 80 * zoom); ctx.closePath();
  ctx.fillStyle = '#f2e3c6'; ctx.fill(); ctx.strokeStyle = 'rgba(120,90,50,0.6)'; ctx.lineWidth = 3 * zoom; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 42 * zoom, y - 88 * zoom); ctx.lineTo(x, y - 140 * zoom); ctx.lineTo(x + 42 * zoom, y - 88 * zoom); ctx.closePath();
  ctx.fillStyle = '#b5502f'; ctx.fill();
  ctx.fillStyle = '#5c3d1e'; rr(ctx, x - 16 * zoom, y + 34 * zoom, 32 * zoom, 46 * zoom, 12 * zoom); ctx.fill();
  ctx.fillStyle = '#ffca6a'; rr(ctx, x - 12 * zoom, y - 40 * zoom, 24 * zoom, 24 * zoom, 4 * zoom); ctx.fill();
  ctx.save(); ctx.translate(x, y - 96 * zoom); ctx.rotate(G.time * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(255,250,235,0.95)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16 * zoom, -118 * zoom); ctx.lineTo(44 * zoom, -118 * zoom); ctx.lineTo(10 * zoom, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3 * zoom; ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#6d4c28'; ctx.beginPath(); ctx.arc(x, y - 96 * zoom, 11 * zoom, 0, TAU); ctx.fill();
  text(ctx, 'Old Bramble Windmill', x, y + 108 * zoom, Math.max(12, 16 * zoom), '#fff7e6', 700, 'center');
}

function drawLighthouse(ctx, G, sx, sy, zoom) {
  const x = sx(2780), y = sy(1390);
  if (G.dayPhase > 0.62 || G.beaconsLit >= 3) {
    const a = G.time * 0.5;
    const grad = ctx.createRadialGradient(x, y - 120 * zoom, 10, x, y - 120 * zoom, 420 * zoom);
    grad.addColorStop(0, 'rgba(255,240,170,0.5)'); grad.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(x, y - 120 * zoom);
    ctx.arc(x, y - 120 * zoom, 420 * zoom, a - 0.16, a + 0.16); ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#f6f1e6' : '#d94f3d';
    const w = (64 - i * 7) * zoom;
    ctx.fillRect(x - w / 2, y - i * 34 * zoom - 34 * zoom, w, 34 * zoom);
  }
  ctx.fillStyle = '#33414f'; rr(ctx, x - 24 * zoom, y - 196 * zoom, 48 * zoom, 30 * zoom, 6 * zoom); ctx.fill();
  ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x, y - 181 * zoom, 13 * zoom, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 30 * zoom, y - 196 * zoom); ctx.lineTo(x, y - 228 * zoom); ctx.lineTo(x + 30 * zoom, y - 196 * zoom); ctx.closePath();
  ctx.fillStyle = '#26313d'; ctx.fill();
  text(ctx, 'Miren Lighthouse', x, y + 30 * zoom, Math.max(12, 16 * zoom), '#fff7e6', 700, 'center');
}

function drawShrine(ctx, G, sx, sy, zoom) {
  const x = sx(2620), y = sy(430);
  const lit = G.emberheart || G.mode === 'win';
  const glow = ctx.createRadialGradient(x, y - 40 * zoom, 8, x, y - 40 * zoom, 220 * zoom);
  glow.addColorStop(0, lit ? 'rgba(255,170,70,0.65)' : 'rgba(190,220,255,0.4)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - 220 * zoom, y - 260 * zoom, 440 * zoom, 440 * zoom);
  ctx.fillStyle = '#e8eef4'; ctx.beginPath(); ctx.ellipse(x, y + 46 * zoom, 130 * zoom, 42 * zoom, 0, 0, TAU); ctx.fill();
  for (const ox of [-78, -40, 40, 78]) {
    ctx.fillStyle = '#c9d4de'; ctx.fillRect(x + (ox - 11) * zoom, y - 92 * zoom, 22 * zoom, 138 * zoom);
    ctx.fillStyle = '#aebfcc'; ctx.fillRect(x + (ox - 15) * zoom, y - 104 * zoom, 30 * zoom, 14 * zoom);
  }
  ctx.fillStyle = '#8fa3b5'; rr(ctx, x - 105 * zoom, y - 132 * zoom, 210 * zoom, 26 * zoom, 8 * zoom); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 118 * zoom, y - 132 * zoom); ctx.lineTo(x, y - 190 * zoom); ctx.lineTo(x + 118 * zoom, y - 132 * zoom); ctx.closePath();
  ctx.fillStyle = '#5d7a96'; ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x - 40 * zoom, y - 168 * zoom); ctx.lineTo(x, y - 190 * zoom); ctx.lineTo(x + 40 * zoom, y - 168 * zoom); ctx.lineTo(x, y - 156 * zoom); ctx.closePath(); ctx.fill();
  // The Emberheart flame on its plinth.
  ctx.fillStyle = '#7d8b99'; rr(ctx, x - 26 * zoom, y - 8 * zoom, 52 * zoom, 54 * zoom, 6 * zoom); ctx.fill();
  const flick = 1 + Math.sin(G.time * 9) * 0.12;
  ctx.fillStyle = lit ? '#ff9a3d' : '#bcd8f2';
  ctx.beginPath(); ctx.moveTo(x, y - (78 * flick) * zoom);
  ctx.quadraticCurveTo(x + 26 * zoom, y - 38 * zoom, x + 12 * zoom, y - 12 * zoom);
  ctx.quadraticCurveTo(x, y - 2 * zoom, x - 12 * zoom, y - 12 * zoom);
  ctx.quadraticCurveTo(x - 26 * zoom, y - 38 * zoom, x, y - (78 * flick) * zoom); ctx.fill();
  ctx.fillStyle = lit ? '#ffe98a' : '#eaf5ff';
  ctx.beginPath(); ctx.arc(x, y - 30 * zoom, 10 * zoom * flick, 0, TAU); ctx.fill();
  text(ctx, 'Frostpeak Shrine', x, y + 86 * zoom, Math.max(12, 17 * zoom), '#ffffff', 700, 'center');
}

function drawPickups(ctx, G, sx, sy, zoom, inView) {
  for (const c of G.nature.coins) {
    if (c.taken || !inView(c.x, c.y, 40)) continue;
    const bob = Math.sin(G.time * 3 + c.bob) * 4 * zoom;
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(sx(c.x), sy(c.y) + 10 * zoom, 11 * zoom, 4 * zoom, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(sx(c.x), sy(c.y) + bob, 10 * zoom, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c98a2d'; ctx.lineWidth = 2.5 * zoom; ctx.stroke();
    text(ctx, '¢', sx(c.x), sy(c.y) + bob, 12 * zoom, '#8a5a12', 800, 'center');
  }
  for (const a of G.nature.apples) {
    if (a.taken || !inView(a.x, a.y, 40)) continue;
    ctx.fillStyle = '#d94f3d'; ctx.beginPath(); ctx.arc(sx(a.x), sy(a.y), 9 * zoom, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4d8f45'; ctx.beginPath(); ctx.ellipse(sx(a.x) + 6 * zoom, sy(a.y) - 9 * zoom, 7 * zoom, 4 * zoom, 0.6, 0, TAU); ctx.fill();
  }
  for (const p of G.nature.petals) {
    if (p.taken || !inView(p.x, p.y, 60)) continue;
    const bob = Math.sin(G.time * 2.6 + p.bob) * 5 * zoom;
    const glow = ctx.createRadialGradient(sx(p.x), sy(p.y) + bob, 2, sx(p.x), sy(p.y) + bob, 34 * zoom);
    glow.addColorStop(0, 'rgba(255,217,77,0.75)'); glow.addColorStop(1, 'rgba(255,217,77,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx(p.x) - 34 * zoom, sy(p.y) - 34 * zoom + bob, 68 * zoom, 68 * zoom);
    ctx.fillStyle = '#ffd94d';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + G.time * 0.8;
      ctx.beginPath(); ctx.ellipse(sx(p.x) + Math.cos(a) * 10 * zoom, sy(p.y) + bob + Math.sin(a) * 10 * zoom, 9 * zoom, 5 * zoom, a, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ff9a3d'; ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y) + bob, 6 * zoom, 0, TAU); ctx.fill();
  }
  for (const b of G.nature.beacons) {
    if (!inView(b.x, b.y, 160)) continue;
    const x = sx(b.x), y = sy(b.y);
    ctx.fillStyle = '#6d4c28'; ctx.fillRect(x - 5 * zoom, y - 54 * zoom, 10 * zoom, 58 * zoom);
    ctx.fillStyle = '#4a4238'; rr(ctx, x - 20 * zoom, y - 84 * zoom, 40 * zoom, 34 * zoom, 6 * zoom); ctx.fill();
    if (b.lit) {
      const glow = ctx.createRadialGradient(x, y - 68 * zoom, 4, x, y - 68 * zoom, 130 * zoom);
      glow.addColorStop(0, 'rgba(255,190,80,0.8)'); glow.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = glow; ctx.fillRect(x - 130 * zoom, y - 198 * zoom, 260 * zoom, 260 * zoom);
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath(); ctx.moveTo(x, y - 104 * zoom);
      ctx.quadraticCurveTo(x + 17 * zoom, y - 76 * zoom, x, y - 56 * zoom);
      ctx.quadraticCurveTo(x - 17 * zoom, y - 76 * zoom, x, y - 104 * zoom); ctx.fill();
      ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x, y - 72 * zoom, 7 * zoom, 0, TAU); ctx.fill();
    } else {
      text(ctx, 'unlit beacon', x, y - 100 * zoom, Math.max(11, 13 * zoom), '#ffffff', 700, 'center');
    }
  }
}

function drawSheep(ctx, s, sx, sy, zoom, time) {
  const x = sx(s.x), y = sy(s.y), flip = Math.cos(s.a) < 0 ? -1 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x + 6 * zoom, y + 12 * zoom, 26 * zoom, 9 * zoom, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f7f2e6';
  [[-16, -4, 16], [0, -10, 19], [16, -4, 16], [0, 2, 18]].forEach(([ox, oy, r]) => {
    ctx.beginPath(); ctx.arc(x + ox * zoom, y + (oy + Math.sin(time * 3 + s.t) * 1.5) * zoom, r * zoom, 0, TAU); ctx.fill();
  });
  ctx.fillStyle = '#4a4238'; ctx.beginPath(); ctx.ellipse(x + flip * 30 * zoom, y - 6 * zoom, 10 * zoom, 8 * zoom, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + flip * 33 * zoom, y - 8 * zoom, 2.4 * zoom, 0, TAU); ctx.fill();
}

function drawPerson(ctx, wx, wy, color, name, sx, sy, zoom, time, isPlayer) {
  const x = sx(wx), y = sy(wy);
  const bob = Math.abs(Math.sin(time * 7)) * 3 * zoom;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x + 5 * zoom, y + 20 * zoom, 17 * zoom, 6 * zoom, 0, 0, TAU); ctx.fill();
  // Cloak body, belt, head with hood, scarf.
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - 30 * zoom - bob);
  ctx.quadraticCurveTo(x + 19 * zoom, y - 8 * zoom - bob, x + 15 * zoom, y + 20 * zoom);
  ctx.quadraticCurveTo(x, y + 27 * zoom, x - 15 * zoom, y + 20 * zoom);
  ctx.quadraticCurveTo(x - 19 * zoom, y - 8 * zoom - bob, x, y - 30 * zoom - bob); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.moveTo(x, y - 30 * zoom - bob); ctx.quadraticCurveTo(x + 10 * zoom, y, x + 6 * zoom, y + 22 * zoom);
  ctx.quadraticCurveTo(x, y + 25 * zoom, x - 2 * zoom, y + 20 * zoom); ctx.quadraticCurveTo(x - 4 * zoom, y - 10 * zoom - bob, x, y - 30 * zoom - bob); ctx.fill();
  ctx.fillStyle = '#5c3d1e'; ctx.fillRect(x - 14 * zoom, y + 4 * zoom - bob, 28 * zoom, 6 * zoom);
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(x - 4 * zoom, y + 4 * zoom - bob, 8 * zoom, 6 * zoom);
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(x, y - 38 * zoom - bob, 13 * zoom, 0, TAU); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y - 42 * zoom - bob, 15 * zoom, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 15 * zoom, y - 42 * zoom - bob); ctx.lineTo(x, y - 62 * zoom - bob); ctx.lineTo(x + 15 * zoom, y - 42 * zoom - bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#33241a';
  ctx.beginPath(); ctx.arc(x - 4.5 * zoom, y - 38 * zoom - bob, 1.9 * zoom, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 4.5 * zoom, y - 38 * zoom - bob, 1.9 * zoom, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#a05a3a'; ctx.lineWidth = 1.8 * zoom;
  ctx.beginPath(); ctx.arc(x, y - 33 * zoom - bob, 5 * zoom, 0.25, Math.PI - 0.25); ctx.stroke();
  if (name) {
    const w = ctx.measureText(name).width;
    panel(ctx, x - Math.max(44, w / 2 + 14) * zoom, y - 96 * zoom, Math.max(88, w + 28) * zoom, 24 * zoom, 'rgba(18,28,22,0.66)');
    text(ctx, name, x, y - 84 * zoom, Math.max(11, 13 * zoom), isPlayer ? '#ffe9b0' : '#fff7e6', 700, 'center');
  }
}

function drawPlayer(ctx, G, sx, sy, zoom) {
  const p = G.player;
  drawPerson(ctx, p.x, p.y, '#c94f30', 'Wren · you', sx, sy, zoom, p.moving ? G.time : 0, true);
  // Lantern in hand, brighter as dusk falls.
  const x = sx(p.x) + 24 * zoom, y = sy(p.y) + 2 * zoom;
  const glowR = (46 + G.dayPhase * 90) * zoom;
  const glow = ctx.createRadialGradient(x, y, 3, x, y, glowR);
  glow.addColorStop(0, 'rgba(255,205,100,0.75)'); glow.addColorStop(1, 'rgba(255,205,100,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
  ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 3 * zoom;
  ctx.strokeRect(x - 7 * zoom, y - 10 * zoom, 14 * zoom, 20 * zoom);
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(x - 5 * zoom, y - 7 * zoom, 10 * zoom, 14 * zoom);
  if (G.emberheart) {
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y) - 76 * zoom + Math.sin(G.time * 4) * 4 * zoom, 9 * zoom, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y) - 76 * zoom + Math.sin(G.time * 4) * 4 * zoom, 4.5 * zoom, 0, TAU); ctx.fill();
  }
}

function drawCart(ctx, G, sx, sy, zoom) {
  const c = G.cart, x = sx(c.x), y = sy(c.y);
  ctx.save(); ctx.translate(x, y); ctx.rotate(c.angle);
  ctx.scale(zoom, zoom);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(4, 26, 86, 22, 0, 0, TAU); ctx.fill();
  // Horse ahead of the cart.
  const gallop = G.player.inCart && G.player.moving ? Math.sin(G.time * 11) * 6 : 0;
  ctx.strokeStyle = '#6d4c28'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const [lx, ph] of [[58, 0], [58, Math.PI], [92, Math.PI], [92, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, 8); ctx.lineTo(lx + Math.sin(G.time * 11 + ph) * (G.player.inCart && G.player.moving ? 12 : 2), 30); ctx.stroke();
  }
  ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(76, -4 + gallop * 0.3, 38, 19, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7a4e2c'; ctx.beginPath(); ctx.ellipse(112, -18 + gallop * 0.3, 20, 11, -0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a3520';
  ctx.beginPath(); ctx.moveTo(44, -14); ctx.quadraticCurveTo(28, 4, 38, 24); ctx.quadraticCurveTo(50, 8, 52, -10); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(92, -24); ctx.quadraticCurveTo(104, -34, 112, -30); ctx.quadraticCurveTo(102, -18, 96, -14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(116, -20 + gallop * 0.3, 3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2b1d12'; ctx.beginPath(); ctx.arc(117, -20 + gallop * 0.3, 1.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5c3d1e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(38, -6); ctx.lineTo(6, -12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(38, 8); ctx.lineTo(6, 14); ctx.stroke();
  // Cart bed, canopy, sacks and lanterns.
  ctx.fillStyle = '#a06a38'; rr(ctx, -78, -34, 92, 68, 10); ctx.fill();
  ctx.strokeStyle = '#6d4c28'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,30,0.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-78, -34 + i * 13.6); ctx.lineTo(14, -34 + i * 13.6); ctx.stroke(); }
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.moveTo(-72, -30); ctx.quadraticCurveTo(-32, -66, 10, -30); ctx.quadraticCurveTo(-32, -44, -72, -30); ctx.fill();
  ctx.strokeStyle = '#b5502f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-72, -30); ctx.quadraticCurveTo(-32, -66, 10, -30); ctx.stroke();
  ctx.fillStyle = '#d9c49a';
  [[-58, 12, 17], [-34, 16, 15], [-48, -6, 14]].forEach(([ox, oy, r]) => { ctx.beginPath(); ctx.arc(ox, oy, r, 0, TAU); ctx.fill(); });
  ctx.fillStyle = '#b5502f'; ctx.beginPath(); ctx.arc(-12, 14, 13, 0, TAU); ctx.fill();
  for (const wy of [-40, 40]) {
    ctx.fillStyle = '#5c3d1e'; ctx.beginPath(); ctx.arc(-34, wy, 19, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c9a266'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = c.wheel + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(-34, wy); ctx.lineTo(-34 + Math.cos(a) * 16, wy + Math.sin(a) * 16); ctx.stroke();
    }
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(-34, wy, 4.5, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(16, -30, 6, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(16, 30, 6, 0, TAU); ctx.fill();
  ctx.restore();
  if (G.player.inCart) {
    // Wren riding on the bench.
    drawPerson(ctx, c.x - Math.cos(c.angle) * 6, c.y - Math.sin(c.angle) * 6 - 18, '#c94f30', 'Wren · driving', sx, sy, zoom * 0.92, 0, true);
  } else if (Math.hypot(G.player.x - c.x, G.player.y - c.y) < 260) {
    panel(ctx, x - 118 * zoom, y - 118 * zoom, 236 * zoom, 34 * zoom, 'rgba(18,28,22,0.78)');
    text(ctx, 'Bramble cart — press E to ride', x, y - 101 * zoom, Math.max(12, 15 * zoom), '#ffe9b0', 700, 'center');
  }
}

function drawQuestBeacon(ctx, G, sx, sy, zoom) {
  const target = G.questTarget();
  if (!target || G.mode !== 'play') return;
  const x = sx(target.x), y = sy(target.y);
  const pulse = 1 + Math.sin(G.time * 4) * 0.14;
  const grad = ctx.createLinearGradient(x, y - 260 * zoom, x, y);
  grad.addColorStop(0, 'rgba(255,217,77,0)'); grad.addColorStop(1, 'rgba(255,217,77,0.55)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(x - 16 * zoom, y); ctx.lineTo(x, y - 260 * zoom); ctx.lineTo(x + 16 * zoom, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4 * zoom;
  ctx.beginPath(); ctx.ellipse(x, y, 52 * zoom * pulse, 20 * zoom * pulse, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  const bobY = y - 118 * zoom + Math.sin(G.time * 4) * 8 * zoom;
  ctx.beginPath(); ctx.moveTo(x, bobY + 22 * zoom); ctx.lineTo(x - 15 * zoom, bobY); ctx.lineTo(x + 15 * zoom, bobY); ctx.closePath(); ctx.fill();
  text(ctx, '!', x, bobY - 16 * zoom, 30 * zoom, '#ffd94d', 800, 'center');
  // Direction arrow at screen edge of player when target is far.
  const d = Math.hypot(target.x - G.player.x, target.y - G.player.y);
  if (d > 520) {
    const a = Math.atan2(target.y - G.player.y, target.x - G.player.x);
    const px = sx(G.player.x) + Math.cos(a) * 96 * zoom, py = sy(G.player.y) + Math.sin(a) * 96 * zoom;
    ctx.save(); ctx.translate(px, py); ctx.rotate(a);
    ctx.fillStyle = 'rgba(255,217,77,0.95)';
    ctx.beginPath(); ctx.moveTo(20 * zoom, 0); ctx.lineTo(-12 * zoom, -12 * zoom); ctx.lineTo(-6 * zoom, 0); ctx.lineTo(-12 * zoom, 12 * zoom); ctx.closePath(); ctx.fill();
    ctx.restore();
    text(ctx, `${Math.round(d / 10)}m`, px, py + 30 * zoom, 14 * zoom, '#ffe9b0', 700, 'center');
  }
}

function drawAtmosphere(ctx, G, W, H, sx, sy, zoom) {
  // Birds.
  ctx.strokeStyle = 'rgba(40,50,60,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 331 + G.time * (26 + i * 4)) % (W + 160)) - 80;
    const by = 70 + i * 34 + Math.sin(G.time * 2 + i * 2) * 10;
    const flap = Math.sin(G.time * 9 + i * 2.4) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
  }
  // Fireflies / drifting motes.
  for (let i = 0; i < 42; i++) {
    const fx = (i * 197 + Math.sin(G.time * 0.7 + i) * 40 + W) % W;
    const fy = (i * 131 + Math.cos(G.time * 0.5 + i * 1.7) * 30 + H) % H;
    ctx.fillStyle = `rgba(255,240,170,${0.25 + G.dayPhase * 0.6})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, TAU); ctx.fill();
  }
  if (G.raining) {
    ctx.strokeStyle = 'rgba(190,225,255,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = (i * 173 + G.time * 420) % W, ry = (i * 211 + G.time * 760) % H;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,90,120,0.16)'; ctx.fillRect(0, 0, W, H);
  }
  // Dusk wash + vignette.
  if (G.dayPhase > 0.45) {
    ctx.fillStyle = `rgba(38,30,80,${(G.dayPhase - 0.45) * 0.5})`;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(255,140,60,${Math.max(0, 0.22 - Math.abs(G.dayPhase - 0.72) * 0.5)})`;
    ctx.fillRect(0, 0, W, H);
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,18,12,0.38)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

function drawHud(ctx, G, W, H) {
  // Top-left: title, hearts, stamina, coins, clock.
  panel(ctx, 16, 14, 330, 104);
  text(ctx, 'EMBERFALL VALE', 34, 38, 21, '#ffe9b0', 800);
  for (let i = 0; i < 5; i++) {
    const x = 46 + i * 30, y = 72;
    ctx.fillStyle = i < G.hearts ? '#ff6b5e' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(x, y + 9);
    ctx.bezierCurveTo(x - 13, y - 3, x - 7, y - 13, x, y - 5);
    ctx.bezierCurveTo(x + 7, y - 13, x + 13, y - 3, x, y + 9);
    ctx.fill();
  }
  rr(ctx, 34, 92, 180, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  rr(ctx, 34, 92, 180 * Math.max(0, Math.min(1, G.stamina / 100)), 12, 6); ctx.fillStyle = '#8fe3a8'; ctx.fill();
  text(ctx, `◉ ${G.coins} coins`, 232, 72, 17, '#ffd94d', 700);
  const hour = 8 + G.dayPhase * 11;
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
  text(ctx, `${G.raining ? '☂ rain' : G.dayPhase > 0.72 ? '☾ dusk' : '☀ day'}  ${hh}:${String(mm).padStart(2, '0')}`, 232, 98, 15, '#cfe8ff', 600);
  // Quest tracker, top centre-right.
  const q = QUESTS[Math.min(G.quest, QUESTS.length - 1)];
  panel(ctx, W / 2 - 265, 14, 530, 84, 'rgba(48,34,12,0.86)');
  text(ctx, `◆ QUEST ${Math.min(G.quest + 1, 6)}/6 — ${G.mode === 'win' ? 'Festival Night' : q.title}`, W / 2, 38, 19, '#ffd94d', 800, 'center');
  text(ctx, G.mode === 'win' ? 'The Emberheart burns again. The vale is lit.' : G.questProgressText(), W / 2, 68, 16.5, '#fff7e6', 600, 'center');
  drawMinimap(ctx, G, W, H);
  // Bottom controls bar.
  panel(ctx, W / 2 - 430, H - 52, 860, 40, 'rgba(18,28,22,0.78)');
  text(ctx, 'WASD / arrows move · Shift run · E talk / ride cart · Click walk-to · Wheel zoom · M map · F lantern · R restart', W / 2, H - 32, 15.5, '#e8f2df', 600, 'center');
  // Region banner.
  if (G.regionT > 0) {
    ctx.globalAlpha = Math.min(1, G.regionT);
    text(ctx, G.region, W / 2, 186, 32, '#ffffff', 800, 'center');
    ctx.globalAlpha = 1;
  }
  // Interact prompt.
  if (G.prompt) {
    panel(ctx, W / 2 - 230, H - 112, 460, 44, 'rgba(58,38,12,0.9)');
    text(ctx, G.prompt, W / 2, H - 90, 17, '#ffe9b0', 700, 'center');
  }
}

function mapTransform(x, y, w, h) {
  return [x + 18, y + 34, w - 36, h - 52];
}
function drawMapContents(ctx, G, mx, my, mw, mh, detailed) {
  const px = (x) => mx + (x / WORLD.w) * mw;
  const py = (y) => my + (y / WORLD.h) * mh;
  const bg = ctx.createLinearGradient(mx, my, mx, my + mh);
  bg.addColorStop(0, '#dcecf2'); bg.addColorStop(0.35, '#9cc47e'); bg.addColorStop(1, '#b7d184');
  rr(ctx, mx, my, mw, mh, 10); ctx.fillStyle = bg; ctx.fill();
  ctx.save(); rr(ctx, mx, my, mw, mh, 10); ctx.clip();
  // Lake + river.
  ctx.fillStyle = '#4aa8d8';
  ctx.beginPath(); ctx.ellipse(px(2520), py(1620), mw * 0.1, mh * 0.1, -0.25, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#62b6dd'; ctx.lineWidth = detailed ? 9 : 5; ctx.lineCap = 'round';
  ctx.beginPath(); RIVER.forEach(([x, y], i) => i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))); ctx.stroke();
  // Roads.
  ctx.strokeStyle = 'rgba(169,126,79,0.9)'; ctx.lineWidth = detailed ? 5 : 3;
  for (const road of ROADS) {
    ctx.beginPath(); road.forEach(([x, y], i) => i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))); ctx.stroke();
  }
  // Golden quest route, dashed and animated.
  ctx.strokeStyle = '#ffcf3d'; ctx.lineWidth = detailed ? 5 : 3.5;
  ctx.setLineDash([10, 8]); ctx.lineDashOffset = -G.time * 30;
  ctx.beginPath(); ROUTE.forEach(([x, y], i) => i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))); ctx.stroke();
  ctx.setLineDash([]);
  // Forest + peaks hints.
  ctx.fillStyle = 'rgba(46,107,62,0.8)';
  for (let i = 0; i < (detailed ? 90 : 36); i++) {
    const x = 250 + ((i * 173) % 1100), y = 220 + ((i * 131) % 800);
    ctx.beginPath(); ctx.moveTo(px(x), py(y) - (detailed ? 9 : 6)); ctx.lineTo(px(x) - 6, py(y) + 6); ctx.lineTo(px(x) + 6, py(y) + 6); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) {
    const x = 2150 + i * 105, y = 240 + (i % 3) * 90;
    ctx.beginPath(); ctx.moveTo(px(x), py(y) - (detailed ? 20 : 12)); ctx.lineTo(px(x) - 16, py(y) + 12); ctx.lineTo(px(x) + 16, py(y) + 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,150,175,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  // Landmarks.
  for (const lm of LANDMARKS) {
    const isTarget = G.questTarget() && Math.hypot(lm.x - G.questTarget().x, lm.y - G.questTarget().y) < 60;
    ctx.fillStyle = lm.color;
    ctx.beginPath(); ctx.arc(px(lm.x), py(lm.y), detailed ? 13 : 8, 0, TAU); ctx.fill();
    ctx.strokeStyle = isTarget ? '#ffcf3d' : 'rgba(40,50,35,0.7)';
    ctx.lineWidth = isTarget ? 4 : 2; ctx.stroke();
    text(ctx, lm.icon, px(lm.x), py(lm.y) + 1, detailed ? 15 : 10, '#26313d', 800, 'center');
    if (detailed) text(ctx, lm.name, px(lm.x), py(lm.y) - 24, 15, '#26313d', 800, 'center');
  }
  // Cart + player markers.
  ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.arc(px(G.cart.x), py(G.cart.y), detailed ? 8 : 5, 0, TAU); ctx.fill();
  text(ctx, '🐴', px(G.cart.x), py(G.cart.y) - (detailed ? 16 : 11), detailed ? 16 : 11, '#26313d', 700, 'center');
  const pulse = 1 + Math.sin(G.time * 5) * 0.25;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px(G.player.x), py(G.player.y), (detailed ? 13 : 9) * pulse, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#c94f30'; ctx.beginPath(); ctx.arc(px(G.player.x), py(G.player.y), detailed ? 9 : 6.5, 0, TAU); ctx.fill();
  text(ctx, 'Wren', px(G.player.x), py(G.player.y) + (detailed ? 26 : 18), detailed ? 15 : 11, '#7a2410', 800, 'center');
  ctx.restore();
  rr(ctx, mx, my, mw, mh, 10); ctx.strokeStyle = 'rgba(255,220,150,0.7)'; ctx.lineWidth = 2; ctx.stroke();
}

function drawMinimap(ctx, G, W, H) {
  const w = 252, h = 218, x = W - w - 16, y = 14;
  panel(ctx, x, y, w, h);
  text(ctx, 'VALE MAP · M', x + w / 2, y + 18, 14, '#ffe9b0', 800, 'center');
  const [mx, my, mw, mh] = mapTransform(x, y, w, h);
  drawMapContents(ctx, G, mx, my, mw, mh, false);
}

function drawFullMap(ctx, G, W, H) {
  ctx.fillStyle = 'rgba(10,18,14,0.72)'; ctx.fillRect(0, 0, W, H);
  const w = Math.min(1040, W - 70), h = Math.min(660, H - 70);
  const x = (W - w) / 2, y = (H - h) / 2;
  panel(ctx, x, y, w, h, 'rgba(24,36,28,0.96)');
  text(ctx, '🗺  EMBERFALL VALE — the golden route', W / 2, y + 30, 26, '#ffe9b0', 800, 'center');
  drawMapContents(ctx, G, x + 26, y + 58, w - 320, h - 130, true);
  // Quest list beside the map.
  const lx = x + w - 272;
  text(ctx, 'QUEST CHAIN', lx + 118, y + 82, 17, '#ffd94d', 800, 'center');
  QUESTS.forEach((q, i) => {
    const yy = y + 122 + i * 72;
    const done = i < G.quest || G.mode === 'win';
    const active = i === G.quest && G.mode !== 'win';
    panel(ctx, lx, yy - 30, 238, 62, active ? 'rgba(88,60,16,0.95)' : 'rgba(255,255,255,0.07)');
    text(ctx, `${done ? '✓' : active ? '◆' : '○'} ${i + 1}. ${q.title}`, lx + 14, yy - 12, 14.5, done ? '#8fe3a8' : active ? '#ffd94d' : '#cfe0cc', 800);
    text(ctx, q.reward, lx + 14, yy + 13, 13, '#e8f2df', 600);
  });
  text(ctx, 'Press M or Esc to close · gold dashes = your route', W / 2, y + h - 28, 15, '#cfe8ff', 600, 'center');
}

function drawDialogue(ctx, G, W, H) {
  panel(ctx, W / 2 - 430, H - 196, 860, 128, 'rgba(24,32,26,0.94)');
  ctx.fillStyle = G.dialogue.color; ctx.beginPath(); ctx.arc(W / 2 - 372, H - 132, 30, 0, TAU); ctx.fill();
  text(ctx, G.dialogue.name[0], W / 2 - 372, H - 130, 28, '#ffffff', 800, 'center');
  text(ctx, G.dialogue.name, W / 2 - 322, H - 162, 20, '#ffd94d', 800);
  // Simple word wrap.
  const words = G.dialogue.line.split(' ');
  let line = '', ly = H - 126;
  ctx.font = "600 19px Georgia, serif";
  for (const word of words) {
    if (ctx.measureText(line + word).width > 690) { text(ctx, line, W / 2 - 322, ly, 19, '#fff7e6', 600); ly += 28; line = ''; }
    line += word + ' ';
  }
  text(ctx, line, W / 2 - 322, ly, 19, '#fff7e6', 600);
  text(ctx, 'E / Space to continue', W / 2 + 400, H - 86, 14, '#cfe8ff', 600, 'right');
}

function drawTitle(ctx, G, W, H) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(20,34,52,0.25)'); grad.addColorStop(0.6, 'rgba(20,34,28,0.45)'); grad.addColorStop(1, 'rgba(12,22,16,0.82)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  text(ctx, '✦  EMBERFALL VALE  ✦', W / 2, 118, 64, '#ffe9b0', 800, 'center');
  text(ctx, 'An open-world errand: one valley, one cart, one lantern to relight', W / 2, 172, 23, '#ffffff', 600, 'center');
  panel(ctx, W / 2 - 470, 216, 940, 196, 'rgba(18,28,22,0.82)');
  const lines = [
    'Explore on foot or by bramble cart — village, sunpetal fields, windmill,',
    'stone bridge, Lake Miren, pinewood and the Frostpeak Shrine.',
    'Follow the golden route through 6 quests: gather, deliver, light beacons,',
    'claim the Emberheart and bring it home before dark.',
    '',
    'WASD move · Shift run · E talk / ride · Click walk-to · M map · Wheel zoom',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 252 + i * 29, 19, i === 5 ? '#ffd94d' : '#f2ecd8', 600, 'center'));
  const pulse = 1 + Math.sin(G.time * 4) * 0.04;
  ctx.save(); ctx.translate(W / 2, 486); ctx.scale(pulse, pulse);
  panel(ctx, -190, -34, 380, 68, 'rgba(150,74,28,0.95)');
  text(ctx, '▶  PRESS ENTER TO EXPLORE', 0, 2, 23, '#ffffff', 800, 'center');
  ctx.restore();
  drawMinimap(ctx, G, W, H);
}

function drawWin(ctx, G, W, H) {
  ctx.fillStyle = 'rgba(24,18,48,0.45)'; ctx.fillRect(0, 0, W, H);
  // Fireworks.
  for (let f = 0; f < 5; f++) {
    const cx = W * (0.18 + f * 0.16), cy = 120 + (f % 3) * 70;
    const phase = (G.time * 0.7 + f * 0.37) % 1;
    const cols = ['#ffd94d', '#ff8a7a', '#7fd4ff', '#8fe3a8', '#ffb0d9'];
    ctx.strokeStyle = cols[f]; ctx.lineWidth = 3; ctx.globalAlpha = 1 - phase;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * phase * 70, cy + Math.sin(a) * phase * 70);
      ctx.lineTo(cx + Math.cos(a) * (phase * 96 + 12), cy + Math.sin(a) * (phase * 96 + 12));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  panel(ctx, W / 2 - 430, H / 2 - 168, 860, 300, 'rgba(28,24,52,0.92)');
  text(ctx, '🏮  FESTIVAL NIGHT  🏮', W / 2, H / 2 - 112, 44, '#ffe9b0', 800, 'center');
  text(ctx, 'The Emberheart burns in the village lantern again.', W / 2, H / 2 - 58, 22, '#ffffff', 600, 'center');
  text(ctx, `Quests 6/6 · Coins ${G.coins} · Sunpetals ${G.petals} · Beacons ${G.beaconsLit}/3 · Time ${Math.floor(G.elapsed / 60)}:${String(Math.floor(G.elapsed % 60)).padStart(2, '0')}`, W / 2, H / 2 - 6, 20, '#ffd94d', 700, 'center');
  text(ctx, 'The whole vale — fields, lake, pinewood and Frostpeak — is lit tonight.', W / 2, H / 2 + 38, 18, '#cfe8ff', 600, 'center');
  text(ctx, 'Press R to explore again · M for the route map', W / 2, H / 2 + 88, 18, '#8fe3a8', 700, 'center');
}
