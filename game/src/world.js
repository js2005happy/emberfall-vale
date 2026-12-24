// Emberfall Vale — world data: one hand-laid valley, 3200 x 2400 world units.
// Regions run village (south-west) -> sunpetal fields -> windmill -> stone
// bridge over the River Liss -> Lake Miren -> pinewood -> Frostpeak shrine.
export const WORLD = { w: 3200, h: 2400 };

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LANDMARKS = [
  { id: 'village', name: 'Emberfall Village', x: 520, y: 1820, icon: '⌂', color: '#ffb454' },
  { id: 'fields', name: 'Sunpetal Fields', x: 1180, y: 1580, icon: '✿', color: '#ffd94d' },
  { id: 'windmill', name: 'Old Bramble Windmill', x: 1520, y: 1120, icon: '✦', color: '#f2e3c6' },
  { id: 'bridge', name: 'Stone Bridge', x: 1980, y: 1330, icon: '⌒', color: '#cfd8dc' },
  { id: 'lake', name: 'Lake Miren', x: 2520, y: 1620, icon: '≈', color: '#7fd4ff' },
  { id: 'lighthouse', name: 'Miren Lighthouse', x: 2780, y: 1390, icon: '♜', color: '#ff8a7a' },
  { id: 'pinewood', name: 'Pinewood Hollow', x: 760, y: 620, icon: '♣', color: '#8fe3a8' },
  { id: 'shrine', name: 'Frostpeak Shrine', x: 2620, y: 430, icon: '◆', color: '#cfe8ff' },
  { id: 'market', name: 'Wayside Market', x: 1120, y: 1960, icon: '⚖', color: '#ffb0d9' },
  { id: 'ruins', name: 'Sunken Ruins', x: 2050, y: 760, icon: '▦', color: '#d8c9a3' },
];

// The golden route the quest chain follows, drawn on minimap and full map.
export const ROUTE = [
  [520, 1820], [900, 1760], [1180, 1580], [1360, 1330], [1520, 1120],
  [1740, 1220], [1980, 1330], [2260, 1460], [2520, 1620], [2780, 1390],
  [2680, 980], [2620, 430], [2050, 760], [1500, 900], [900, 1500], [520, 1820],
];

export const ROADS = [
  [[240, 2050], [520, 1820], [900, 1760], [1120, 1960], [1500, 2050], [2050, 1980], [2520, 1620]],
  [[520, 1820], [760, 1500], [1180, 1580], [1360, 1330], [1520, 1120], [1740, 1220], [1980, 1330], [2260, 1460], [2520, 1620], [2780, 1390]],
  [[760, 620], [900, 1000], [760, 1500], [520, 1820]],
  [[1520, 1120], [1750, 900], [2050, 760], [2380, 620], [2620, 430]],
  [[2780, 1390], [2680, 980], [2620, 430]],
  [[1120, 1960], [1180, 1580]],
];

export const RIVER = [
  [2050, -40], [1980, 420], [2100, 820], [1980, 1330], [2150, 1750], [2380, 2100], [2620, 2440],
];

export const HOUSES = [
  { x: 400, y: 1740, w: 130, h: 96, roof: '#b5502f', wall: '#f3dfba', label: 'Bakery' },
  { x: 640, y: 1720, w: 118, h: 90, roof: '#7a4a8c', wall: '#efe0f2', label: 'Elder Mara' },
  { x: 430, y: 1940, w: 140, h: 100, roof: '#2f6f6a', wall: '#e6f0d8', label: 'Inn' },
  { x: 730, y: 2070, w: 112, h: 86, roof: '#c98a2d', wall: '#f7ead0', label: 'Smithy' },
  { x: 1080, y: 1900, w: 120, h: 88, roof: '#a03d5c', wall: '#f6e3e3', label: 'Market' },
  { x: 1240, y: 2010, w: 104, h: 80, roof: '#3d6ea0', wall: '#e2ecf6', label: 'Stables' },
  { x: 2460, y: 1830, w: 116, h: 88, roof: '#2f6f6a', wall: '#eef3da', label: 'Fisher hut' },
  { x: 700, y: 560, w: 108, h: 84, roof: '#5c4a2d', wall: '#eadfc4', label: 'Woodcutter' },
];

export const QUESTS = [
  { title: 'A Lantern for the Vale', text: 'Talk to Elder Mara in Emberfall Village', target: 'village', reward: 'Village trust' },
  { title: 'Sunpetals for the Festival', text: 'Gather 5 sunpetals in the golden fields', target: 'fields', reward: '30 coins' },
  { title: 'Flour for the Windmill', text: 'Take the bramble cart (E) and drive to the windmill', target: 'windmill', reward: 'Cart licence' },
  { title: 'Three Shore Beacons', text: 'Light the 3 beacons around Lake Miren', target: 'lake', reward: 'Miren charm' },
  { title: 'The Emberheart', text: 'Climb to Frostpeak Shrine and claim the Emberheart', target: 'shrine', reward: 'Emberheart' },
  { title: 'Home Before Dark', text: 'Carry the Emberheart back to Emberfall Village', target: 'village', reward: 'Festival hero' },
];

export const NPC_DEFS = [
  { name: 'Elder Mara', x: 700, y: 1840, color: '#7a4a8c', line: 'The shrine flame went out, Wren. The vale needs its lantern back.' },
  { name: 'Baker Tobin', x: 470, y: 1860, color: '#b5502f', line: 'Sunpetals make the festival buns glow. Five should do!' },
  { name: 'Fisher June', x: 2330, y: 1810, color: '#2f6f6a', line: 'Light my three beacons and the lake will show you the way north.' },
  { name: 'Miller Bram', x: 1580, y: 1200, color: '#c98a2d', line: 'That cart of yours can cross the whole vale, mind the bridge stones.' },
  { name: 'Woodcutter Ash', x: 780, y: 700, color: '#3d6b35', line: 'Pinewood apples keep your stamina up. Help yourself.' },
  { name: 'Trader Sol', x: 1140, y: 1990, color: '#a03d5c', line: 'Coins in the grass, apples on trees — the vale provides.' },
];

export function generateNature() {
  const rnd = mulberry(20261224);
  const trees = [], flowers = [], rocks = [], grass = [], sheep = [], coins = [], apples = [];
  const nearRoad = (x, y, d) => ROADS.some((road) => road.some(([rx, ry]) => Math.hypot(rx - x, ry - y) < d));
  for (let i = 0; i < 900; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    const pineBias = y < 950 || x < 1050 ? 0.75 : 0.3;
    const inLake = Math.hypot(x - 2520, y - 1620) < 440;
    const inVillage = Math.hypot(x - 540, y - 1840) < 360;
    const inFields = Math.abs(x - 1180) < 400 && Math.abs(y - 1580) < 280;
    const nearLandmark = [[1520, 1120, 240], [2620, 430, 320], [2780, 1390, 200], [1980, 1330, 210], [2050, 760, 180]]
      .some(([lx, ly, r]) => Math.hypot(x - lx, y - ly) < r);
    if (inLake || inVillage || inFields || nearLandmark || nearRoad(x, y, 110)) continue;
    if (rnd() < 0.62) trees.push({ x, y, s: 0.58 + rnd() * 0.62, pine: rnd() < pineBias, hue: rnd() });
  }
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h;
    flowers.push({ x, y, c: ['#ffd94d', '#ff9ecb', '#ffffff', '#b79cff'][Math.floor(rnd() * 4)], s: 2 + rnd() * 3 });
    grass.push({ x: rnd() * WORLD.w, y: rnd() * WORLD.h, s: 6 + rnd() * 14, a: rnd() * 6.28 });
  }
  for (let i = 0; i < 130; i++) rocks.push({ x: rnd() * WORLD.w, y: 80 + rnd() * (WORLD.h - 160), s: 10 + rnd() * 30, a: rnd() * 6.28 });
  for (let i = 0; i < 16; i++) sheep.push({ x: 900 + rnd() * 900, y: 1450 + rnd() * 500, a: rnd() * 6.28, t: rnd() * 9 });
  for (let i = 0; i < 60 && coins.length < 42; i++) {
    const x = 300 + rnd() * 2600, y = 300 + rnd() * 1900;
    if (!inWater(x, y)) coins.push({ x, y, taken: false, bob: rnd() * 6.28 });
  }
  for (let i = 0; i < 40 && apples.length < 24; i++) {
    const x = 250 + rnd() * 2600, y = 250 + rnd() * 1900;
    if (!inWater(x, y)) apples.push({ x, y, taken: false });
  }
  const petals = [];
  for (let i = 0; i < 9; i++) petals.push({ x: 980 + rnd() * 460, y: 1400 + rnd() * 360, taken: false, bob: rnd() * 6.28 });
  const beacons = [
    { x: 2280, y: 1450, lit: false, name: 'West beacon' },
    { x: 2620, y: 1330, lit: false, name: 'North beacon' },
    { x: 2840, y: 1830, lit: false, name: 'South beacon' },
  ];
  return { trees, flowers, rocks, grass, sheep, coins, apples, petals, beacons };
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
export function onRoad(x, y) {
  return ROADS.some((road) => road.some((p, i) => i > 0 && distToSegment(x, y, road[i - 1][0], road[i - 1][1], p[0], p[1]) < 46));
}
export function inWater(x, y) {
  if (Math.hypot(x - 2520, y - 1620) < 300) return true;
  const bridge = Math.hypot(x - 1980, y - 1330) < 150;
  if (bridge) return false;
  return RIVER.some((p, i) => i > 0 && distToSegment(x, y, RIVER[i - 1][0], RIVER[i - 1][1], p[0], p[1]) < 52);
}
