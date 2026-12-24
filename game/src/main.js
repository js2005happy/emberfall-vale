// Emberfall Vale — game state, input, quests, movement on foot and by cart.
import { WORLD, LANDMARKS, NPC_DEFS, QUESTS, HOUSES, generateNature, onRoad, inWater } from './world.js';
import { drawGame } from './render.js';
import { ValeSound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); resize();

const sound = new ValeSound();
const keys = new Set();
let clickTarget = null;

function freshGame() {
  const nature = generateNature();
  return {
    mode: 'title', time: 0, elapsed: 0, zoom: 0.92, showMap: false,
    player: { x: 545, y: 1975, angle: -0.6, moving: false, inCart: false, speed: 0 },
    cart: { x: 735, y: 1985, angle: -0.35, wheel: 0 },
    npcs: NPC_DEFS.map((n, i) => ({ ...n, homeX: n.x, homeY: n.y, phase: i * 1.7 })),
    nature, quest: 0, coins: 12, petals: 0, beaconsLit: 0, emberheart: false,
    hearts: 5, stamina: 100, dayPhase: 0.18, raining: false, rainTimer: 55,
    dialogue: null, toast: '', toastT: 0, prompt: '', region: '', regionT: 0, lastRegion: '',
    talkedMara: false, deliveredFlour: false, cartDriven: 0,
    questTarget() {
      if (this.mode === 'win') return null;
      if (this.quest === 0) { const m = this.npcs[0]; return { x: m.x, y: m.y }; }
      if (this.quest === 1) {
        const p = this.nature.petals.find((q) => !q.taken);
        return p ? { x: p.x, y: p.y } : LANDMARKS.find((l) => l.id === 'fields');
      }
      if (this.quest === 3) {
        const b = this.nature.beacons.find((q) => !q.lit);
        if (b) return { x: b.x, y: b.y };
      }
      const id = QUESTS[Math.min(this.quest, QUESTS.length - 1)].target;
      const lm = LANDMARKS.find((l) => l.id === id);
      return { x: lm.x, y: lm.y };
    },
    questProgressText() {
      switch (this.quest) {
        case 0: return 'Talk to Elder Mara by the purple-roof house  ·  follow the gold beacon';
        case 1: return `Gather sunpetals in the golden fields  ·  ${this.petals} / 5 gathered`;
        case 2: return this.player.inCart
          ? 'Drive the bramble cart north to the Old Bramble Windmill'
          : 'Press E by the bramble cart, then drive to the windmill';
        case 3: return `Light the shore beacons around Lake Miren (E)  ·  ${this.beaconsLit} / 3 lit`;
        case 4: return 'Cross the bridge, pass the ruins, climb to Frostpeak Shrine (E)';
        case 5: return 'Carry the Emberheart home to Emberfall Village';
        default: return 'The vale is lit.';
      }
    },
  };
}
let G = freshGame();

function toast(msg) { G.toast = msg; G.toastT = 3.6; statusEl.textContent = msg; }
function completeQuest(msg) {
  sound.quest();
  G.quest++;
  toast(msg);
  if (G.quest >= QUESTS.length) { G.mode = 'win'; sound.win(); }
}

function nearestNpc(maxD = 110) {
  let best = null, bd = maxD;
  for (const n of G.npcs) {
    const d = Math.hypot(n.x - G.player.x, n.y - G.player.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
function nearestBeacon(maxD = 130) {
  return G.nature.beacons.find((b) => !b.lit && Math.hypot(b.x - G.player.x, b.y - G.player.y) < maxD) || null;
}

function interact() {
  sound.ensure();
  if (G.dialogue) { G.dialogue = null; return; }
  if (G.mode === 'title') { G.mode = 'play'; toast('Quest 1: talk to Elder Mara — follow the gold beacon'); return; }
  if (G.mode === 'win') return;
  // Cart mount / dismount.
  const cartD = Math.hypot(G.cart.x - G.player.x, G.cart.y - G.player.y);
  if (G.player.inCart) {
    G.player.inCart = false;
    G.player.x = G.cart.x + Math.cos(G.cart.angle + Math.PI / 2) * 70;
    G.player.y = G.cart.y + Math.sin(G.cart.angle + Math.PI / 2) * 70;
    toast('You hop down from the bramble cart');
    return;
  }
  const npc = nearestNpc();
  if (npc) {
    G.dialogue = npc;
    if (npc.name === 'Elder Mara' && G.quest === 0) {
      G.talkedMara = true;
      setTimeout(() => { if (G.quest === 0) completeQuest('Quest complete: A Lantern for the Vale · next, gather 5 sunpetals'); }, 400);
    }
    return;
  }
  const beacon = nearestBeacon();
  if (beacon && G.quest === 3) {
    beacon.lit = true; G.beaconsLit++; sound.beacon();
    if (G.beaconsLit >= 3) completeQuest('Quest complete: Three Shore Beacons · the way north is lit');
    else toast(`${beacon.name} lit · ${G.beaconsLit} / 3 beacons`);
    return;
  }
  if (G.quest === 4 && Math.hypot(G.player.x - 2620, G.player.y - 430) < 190) {
    G.emberheart = true; sound.beacon();
    completeQuest('You claim the Emberheart · carry it home to the village');
    return;
  }
  if (cartD < 150) {
    G.player.inCart = true; sound.cart();
    toast('Riding the bramble cart — WASD drives, E hops down');
    return;
  }
  toast('Nothing to use here — follow the gold beacon');
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k); sound.ensure();
  if (k === 'enter' && G.mode === 'title') interact();
  else if (k === 'e' || k === ' ') interact();
  else if (k === 'm') G.showMap = !G.showMap;
  else if (k === 'escape') { G.showMap = false; G.dialogue = null; }
  else if (k === 'f') { G.dayPhase = G.dayPhase > 0.7 ? 0.18 : 0.82; toast(G.dayPhase > 0.7 ? 'Lantern dusk falls over the vale' : 'Morning light returns'); }
  else if (k === 'r') { const mode = G.mode; G = freshGame(); G.mode = mode === 'title' ? 'title' : 'play'; toast('A new morning in Emberfall Vale'); }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  sound.ensure();
  if (G.mode === 'title') { interact(); return; }
  if (G.showMap) { G.showMap = false; return; }
  const zoom = G.zoom;
  const camX = Math.max(W / zoom / 2, Math.min(WORLD.w - W / zoom / 2, G.player.x));
  const camY = Math.max(H / zoom / 2, Math.min(WORLD.h - H / zoom / 2, G.player.y));
  clickTarget = { x: camX + (e.clientX - W / 2) / zoom, y: camY + (e.clientY - H / 2) / zoom };
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  G.zoom = Math.max(0.5, Math.min(1.5, G.zoom - Math.sign(e.deltaY) * 0.09));
}, { passive: false });

function blocked(x, y) {
  if (x < 50 || y < 50 || x > WORLD.w - 50 || y > WORLD.h - 50) return true;
  if (inWater(x, y)) return true;
  for (const h of HOUSES) if (Math.abs(x - h.x) < h.w / 2 + 14 && Math.abs(y - h.y) < h.h / 2 + 10) return true;
  if (Math.hypot(x - 1520, y - 1120) < 66) return true;
  if (Math.hypot(x - 2780, y - 1390) < 52) return true;
  if (Math.hypot(x - 540, y - 1845) < 44) return true;
  return false;
}

function regionAt(x, y) {
  let best = null, bd = 1e9;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.x - x, lm.y - y);
    if (d < bd) { bd = d; best = lm; }
  }
  return bd < 430 ? best.name : 'The Open Vale';
}

function update(dt) {
  G.time += dt;
  if (G.toastT > 0) G.toastT -= dt;
  if (G.regionT > 0) G.regionT -= dt;
  // NPCs amble around their homes.
  for (const n of G.npcs) {
    n.x = n.homeX + Math.sin(G.time * 0.24 + n.phase) * 56;
    n.y = n.homeY + Math.cos(G.time * 0.19 + n.phase * 1.3) * 34;
  }
  for (const s of G.nature.sheep) {
    s.t -= dt;
    if (s.t <= 0) { s.t = 2 + Math.random() * 4; s.a = Math.random() * Math.PI * 2; }
    s.x += Math.cos(s.a) * 14 * dt; s.y += Math.sin(s.a) * 14 * dt;
    s.x = Math.max(700, Math.min(1900, s.x)); s.y = Math.max(1350, Math.min(2050, s.y));
  }
  if (G.mode !== 'play') { sound.update(dt, false); return; }
  G.elapsed += dt;
  G.dayPhase = Math.min(0.92, G.dayPhase + dt / 720);
  G.rainTimer -= dt;
  if (G.rainTimer <= 0) { G.raining = !G.raining; G.rainTimer = G.raining ? 26 : 80; if (G.raining) toast('A soft rain crosses the vale'); }

  // Movement vector from keys or click-to-walk.
  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  if ((mx || my) && clickTarget) clickTarget = null;
  if (!mx && !my && clickTarget) {
    const dx = clickTarget.x - G.player.x, dy = clickTarget.y - G.player.y;
    if (Math.hypot(dx, dy) < 24) clickTarget = null;
    else { mx = dx; my = dy; }
  }
  const len = Math.hypot(mx, my);
  const running = (keys.has('shift')) && G.stamina > 2 && !G.player.inCart;
  G.player.moving = len > 0 && !G.dialogue && !G.showMap;
  if (G.player.moving) {
    mx /= len; my /= len;
    const roadBoost = onRoad(G.player.x, G.player.y) ? 1.22 : 1;
    const speed = G.player.inCart ? 430 * roadBoost : (running ? 330 : 215) * roadBoost;
    G.player.speed = speed;
    const nx = G.player.x + mx * speed * dt;
    const ny = G.player.y + my * speed * dt;
    // Slide along obstacles axis by axis; water splashes instead of entering.
    if (!blocked(nx, G.player.y)) G.player.x = nx;
    else if (inWater(nx, G.player.y) && Math.random() < dt * 2) sound.splash();
    if (!blocked(G.player.x, ny)) G.player.y = ny;
    G.player.angle = Math.atan2(my, mx);
    if (G.player.inCart) {
      const targetAngle = Math.atan2(my, mx);
      let diff = targetAngle - G.cart.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      G.cart.angle += diff * Math.min(1, dt * 5.5);
      G.cart.x = G.player.x; G.cart.y = G.player.y;
      G.cart.wheel += speed * dt / 19;
      G.cartDriven += speed * dt;
      if (Math.random() < dt * 1.4) sound.cart();
    }
    if (running) G.stamina = Math.max(0, G.stamina - dt * 22);
  } else {
    G.player.speed = 0;
    G.stamina = Math.min(100, G.stamina + dt * 13);
  }

  // Pickups.
  for (const c of G.nature.coins) {
    if (!c.taken && Math.hypot(c.x - G.player.x, c.y - G.player.y) < 46) {
      c.taken = true; G.coins += 5; sound.coin(); toast('+5 coins found in the grass');
    }
  }
  for (const a of G.nature.apples) {
    if (!a.taken && Math.hypot(a.x - G.player.x, a.y - G.player.y) < 46) {
      a.taken = true; G.stamina = 100; G.hearts = Math.min(5, G.hearts + 1); sound.pickup(); toast('Apple eaten · stamina restored');
    }
  }
  if (G.quest === 1) {
    for (const p of G.nature.petals) {
      if (!p.taken && Math.hypot(p.x - G.player.x, p.y - G.player.y) < 58) {
        p.taken = true; G.petals++; sound.pickup();
        if (G.petals >= 5) { G.coins += 30; completeQuest('Quest complete: Sunpetals for the Festival · +30 coins'); }
        else toast(`Sunpetal gathered · ${G.petals} / 5`);
      }
    }
  }
  // Quest arrivals.
  if (G.quest === 2 && Math.hypot(G.player.x - 1520, G.player.y - 1120) < 230 && G.cartDriven > 300) {
    G.deliveredFlour = true; G.coins += 20;
    completeQuest('Quest complete: Flour for the Windmill · +20 coins · now to Lake Miren');
  }
  if (G.quest === 5 && Math.hypot(G.player.x - 540, G.player.y - 1845) < 240) {
    completeQuest('The Emberheart is home');
  }
  // Region banner + interact prompt.
  const region = regionAt(G.player.x, G.player.y);
  if (region !== G.lastRegion) { G.lastRegion = region; G.region = region; G.regionT = 2.6; }
  const npc = nearestNpc();
  const beacon = nearestBeacon();
  if (G.dialogue) G.prompt = '';
  else if (npc) G.prompt = `E — talk to ${npc.name}`;
  else if (beacon && G.quest === 3) G.prompt = `E — light the ${beacon.name.toLowerCase()}`;
  else if (G.quest === 4 && Math.hypot(G.player.x - 2620, G.player.y - 430) < 190) G.prompt = 'E — claim the Emberheart';
  else if (!G.player.inCart && Math.hypot(G.cart.x - G.player.x, G.cart.y - G.player.y) < 150) G.prompt = 'E — ride the bramble cart';
  else if (G.player.inCart) G.prompt = 'Driving the bramble cart · E to hop down';
  else G.prompt = '';
  sound.update(dt, true);
}

// Screenshot / demo states: ?shot=cover|map|cart|shrine|title|win
function applyShot(name) {
  if (!name) return;
  G.mode = 'play';
  if (name === 'title') { G.mode = 'title'; G.player.x = 760; G.player.y = 1760; G.zoom = 0.78; }
  if (name === 'cover') {
    G.quest = 2; G.petals = 5; G.coins = 47; G.dayPhase = 0.3; G.zoom = 0.84;
    G.player.x = 1240; G.player.y = 1440; G.player.inCart = true; G.player.moving = true;
    G.cart.x = 1240; G.cart.y = 1440; G.cart.angle = -0.62; G.cartDriven = 900;
    G.region = 'Sunpetal Fields'; G.regionT = 3;
    G.toast = 'Driving the bramble cart to the windmill — follow the gold route'; G.toastT = 9;
  }
  if (name === 'map') {
    G.quest = 3; G.petals = 5; G.coins = 67; G.beaconsLit = 1;
    G.nature.beacons[0].lit = true;
    G.player.x = 2260; G.player.y = 1460; G.cart.x = 2180; G.cart.y = 1520;
    G.showMap = true; G.dayPhase = 0.4;
  }
  if (name === 'lake') {
    G.quest = 3; G.petals = 5; G.coins = 72; G.beaconsLit = 2; G.dayPhase = 0.74; G.zoom = 0.74;
    G.nature.beacons[0].lit = true; G.nature.beacons[1].lit = true;
    G.player.x = 2420; G.player.y = 1405; G.player.moving = true;
    G.cart.x = 2280; G.cart.y = 1470; G.cart.angle = 0.18;
    G.region = 'Lake Miren'; G.regionT = 3;
    G.toast = 'Two beacons lit — one more on the south shore'; G.toastT = 9;
  }
  if (name === 'shrine') {
    G.quest = 5; G.petals = 5; G.coins = 92; G.beaconsLit = 3; G.emberheart = true;
    G.nature.beacons.forEach((b) => { b.lit = true; });
    G.dayPhase = 0.8; G.zoom = 0.78;
    G.player.x = 2620; G.player.y = 860; G.player.moving = true;
    G.cart.x = 2430; G.cart.y = 920; G.cart.angle = -0.55;
    G.region = 'Frostpeak Shrine'; G.regionT = 3;
    G.toast = 'Emberheart claimed — carry it home before dark'; G.toastT = 9;
  }
  if (name === 'win') {
    G.mode = 'win'; G.quest = 6; G.petals = 5; G.coins = 112; G.beaconsLit = 3; G.emberheart = true;
    G.elapsed = 754; G.dayPhase = 0.88; G.zoom = 0.86;
    G.player.x = 600; G.player.y = 1880; G.cart.x = 760; G.cart.y = 1970;
  }
  G.lastRegion = regionAt(G.player.x, G.player.y);
}
applyShot(new URLSearchParams(location.search).get('shot'));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawGame(ctx, G, W, H);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for headless play-tests; harmless in the browser.
window.__emberfall = { get game() { return G; }, interact, applyShot };
