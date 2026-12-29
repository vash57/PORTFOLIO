// The world: two floating islands and every building on them, described block by block.
import { Grid, hash, render } from './voxel.js';

const C = {
  grass: [0x6fae5a, 0x79b862, 0x66a455], dirt: 0x8a6242, stone: [0x7a7f8c, 0x6b707d, 0x878c99],
  path: 0xd9c69a, water: 0x4aa3d8, log: 0x6e4a2f, plank: 0xc79a63, wood: 0x9b6b43, door: 0x4d3423,
  roof: 0xb5523f, roofBlue: 0x46618f, white: 0xece6da, cream: 0xe2d3b3, stoneL: 0xa9adb8, stoneD: 0x565b68,
  brick: 0x9a5a4a, dark: 0x2c3040, steel: 0x8b95a5, glow: 0xffd98a, beam: 0xfff0b8, fire: 0xff9a3c, fire2: 0xffd166,
  gold: 0xf2c14e, red: 0xc94f44, leaf: [0x4f9a52, 0x3f8748, 0x5aa85a], autumn: 0xe0914a,
  night: 0x3a3550, night2: 0x2b2740, purple: 0xb48cff, dome: 0xc9d3e0, cyan: 0x8fe8ff, glass: 0xa9dcec, glassG: 0xb4e2c4,
  amber: [0xf2c14e, 0xe9a93a, 0xf6d06e, 0xdd9a2e, 0xffd980], saffron: 0xf09a3c, sand: 0xdcc9a0, steelBlue: 0x6f86a6,
  crate: 0xa87848, canvas: 0xe6d8b8, skin: 0xe0b08a, hoodie: 0x2f9c8f, jeans: 0x34405e, screen: 0xbfe9ff,
};

export const HOME = { cx: 20, cy: 40, rx: 15, ry: 13, top: 18, depth: 13 };
export const ISLE = { cx: 52, cy: 16, rx: 19, ry: 14, top: 20, depth: 14 };

function island(g, o, seed) {
  const R = Math.ceil(Math.max(o.rx, o.ry)) + 1;
  for (let x = Math.floor(o.cx - R); x <= o.cx + R; x++) for (let y = Math.floor(o.cy - R); y <= o.cy + R; y++) {
    const dx = (x - o.cx) / o.rx, dy = (y - o.cy) / o.ry, a = Math.atan2(dy, dx);
    const n = Math.hypot(dx, dy) / (1 + 0.07 * Math.sin(a * 3 + seed) + 0.04 * Math.sin(a * 7 + seed * 2));
    if (n > 1) continue;
    const d = 1 - n, wob = Math.sin(x * 0.9 + seed) * Math.cos(y * 0.8 - seed) * 1.6 + hash(x, y, 7) * 2.2;
    const bottom = Math.max(0, o.top - Math.round(1 + Math.pow(d, 0.65) * o.depth + wob));
    for (let z = bottom; z <= o.top; z++) {
      const col = z === o.top ? C.grass[(hash(x, y, 1) * 3) | 0] : z >= o.top - 2 ? C.dirt : C.stone[(hash(x, y, z) * 3) | 0];
      g.set(x, y, z, col);
    }
  }
}

function tree(g, x, y, z, h, autumn) {
  const L = autumn ? [C.autumn, 0xd67f3c, 0xeaa35c] : C.leaf, pick = (a, b, c) => L[(hash(a, b, c) * 3) | 0];
  g.box(x, y, z, x, y, z + h - 1, C.log);
  for (let dz = 0; dz < 2; dz++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    if (dz === 1 && a && b && hash(x + a, y + b, 3) > 0.5) continue;
    g.set(x + a, y + b, z + h - 1 + dz, pick(x + a, y + b, dz));
  }
  g.set(x, y, z + h + 1, pick(x, y, 9));
}
const lamp = (g, x, y, z) => { g.box(x, y, z, x, y, z + 1, C.dark); g.set(x, y, z + 2, C.glow, 0, 1); };
function path(g, top, x0, y0, x1, y1) {
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) g.tint(x, y0, top, C.path);
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) g.tint(x1, y, top, C.path);
}

const at = (g, cx, cy, z, t) => ({
  b: (a, b, c, d, e, f, col, em = 0) => g.box(cx + a, cy + b, z + c, cx + d, cy + e, z + f, col, t, em),
  s: (a, b, c, col, em = 0) => g.set(cx + a, cy + b, z + c, col, t, em),
});

// Every builder draws one structure around (cx, cy) standing on height z.
export const BUILD = {
  about(g, cx, cy, z, t, fx) { // the cabin
    const { b, s } = at(g, cx, cy, z, t);
    b(-3, -2, 0, 2, 2, 3, C.plank);
    for (const [x, y] of [[-3, -2], [2, -2], [-3, 2], [2, 2]]) b(x, y, 0, x, y, 3, C.log);
    for (let i = 0; i <= 3; i++) b(-4, -3 + i, 4 + i, 3, 3 - i, 4 + i, i === 3 ? 0x9c4536 : C.roof);
    b(0, 2, 0, 0, 2, 1, C.door); s(-2, 2, 1, C.glow, 1); b(2, -1, 1, 2, 0, 2, C.glow, 1);
    b(-2, -1, 5, -2, -1, 8, C.stone[0]);
    fx.smoke = [cx - 1.5, cy - 0.5, z + 9.3];
  },
  skills(g, cx, cy, z, t) { // the Coding Tower: a workshop with a tower of lit screens
    const { b, s } = at(g, cx, cy, z, t);
    b(-3, -2, 0, 2, 2, 0, C.stoneD); b(-3, -2, 1, 2, -2, 4, C.brick); b(-3, -2, 1, -3, 2, 4, C.brick);
    b(2, 2, 1, 2, 2, 4, C.log); b(2, -2, 1, 2, -2, 4, C.log); b(-3, 2, 1, -3, 2, 4, C.log);
    b(-3, -2, 5, 2, 2, 5, C.wood); b(-2, -1, 6, 1, 1, 6, C.log);
    s(-2, -1, 1, C.fire, 2); s(-2, -1, 2, C.stoneD); s(0, 1, 1, C.dark); s(1, -1, 1, C.crate); s(1, -1, 2, C.gold);
    s(-2, 2, 1, 0x4d8fd1); s(-1, 2, 1, 0xe8c63a); s(-2, 2, 2, 0xd9763c); s(1, 2, 1, 0x6dbb5a);
    b(-3, -2, 6, -1, 0, 11, C.brick); b(-3, -2, 12, -1, 0, 12, C.stoneD); b(-3, -2, 13, -3, -2, 13, C.stoneD); s(-1, 0, 13, C.stoneD); s(-3, 0, 13, C.stoneD); s(-1, -2, 13, C.stoneD);
    s(-2, -1, 13, C.dark); s(-2, -1, 14, C.cyan, 1);
    s(-1, -1, 8, C.screen, 1); s(-1, -1, 10, C.screen, 1); s(-2, 0, 7, C.screen, 1); s(-2, 0, 9, C.screen, 1); s(-2, 0, 11, C.cyan, 1);
  },
  projects(g, cx, cy, z, t, fx) { // the gate to Project Isle
    const { b, s } = at(g, cx, cy, z, t);
    b(0, -2, 0, 0, -2, 5, C.stoneL); b(0, 2, 0, 0, 2, 5, C.stoneL); b(0, -2, 6, 0, 2, 6, C.stoneL);
    b(0, -1, 7, 0, 1, 7, C.stoneD); s(0, 0, 8, C.gold, 1); s(0, 0, 5, C.glow, 1);
    s(1, -2, 0, C.stoneD); s(1, 2, 0, C.stoneD); s(0, -2, 3, C.purple, 1); s(0, 2, 3, C.purple, 1);
    fx.gate = [cx + 0.5, cy + 0.5, z + 2.5];
  },
  journey(g, cx, cy, z, t) { // the monument
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, -2, 0, 2, 2, 0, C.stoneL); b(-1, -1, 1, 1, 1, 1, C.stoneL); b(0, 0, 2, 0, 0, 3, C.white);
    s(0, 0, 4, C.gold); b(-1, 0, 5, 1, 0, 6, C.gold); s(0, 0, 6, 0xffe08a, 1);
    s(-2, 2, 1, 0xcfd3da); s(2, 2, 1, 0xc98a4b); s(2, -2, 1, C.gold);
    b(-2, -2, 1, -2, -2, 6, C.log); b(-2, -1, 5, -2, 0, 6, C.red);
  },
  education(g, cx, cy, z, t) { // the academy
    const { b, s } = at(g, cx, cy, z, t);
    b(-3, -3, 0, 3, 2, 0, C.white); b(-3, -3, 1, 3, 0, 4, C.cream);
    for (const x of [-3, -1, 1, 3]) b(x, 2, 1, x, 2, 4, C.white);
    b(-3, -3, 5, 3, 2, 5, C.white);
    for (let i = 1; i <= 3; i++) b(-3 + i, -3, 5 + i, 3 - i, 2, 5 + i, C.roofBlue);
    b(0, 0, 1, 0, 0, 2, C.door); s(-2, 0, 2, C.glow, 1); s(2, 0, 2, C.glow, 1); s(3, -2, 2, C.glow, 1); s(3, -1, 3, C.glow, 1);
  },
  contact(g, cx, cy, z, t, fx) { // the lighthouse
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, -2, 0, 2, 2, 1, C.stone[0]);
    for (let k = 2; k <= 10; k++) b(-1, -1, k, 1, 1, k, ((k - 2) >> 1) % 2 ? C.red : C.white);
    s(0, 1, 2, C.door); s(1, 0, 6, C.glow, 1);
    b(-2, -2, 11, 2, 2, 11, C.dark); b(-1, -1, 12, 1, 1, 13, C.beam, 3); b(-1, -1, 14, 1, 1, 14, C.red); s(0, 0, 15, C.red);
    fx.beam = [cx + 0.5, cy + 0.5, z + 13];
  },
  phantom(g, cx, cy, z, t) { // the haunted tower
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, -2, 0, 2, 2, 0, C.night2); b(-1, -1, 1, 1, 1, 10, C.night);
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s(x, y, 11, C.night2);
    s(0, 0, 11, 0x5a4a86); s(0, 0, 12, 0x5a4a86);
    s(1, 0, 3, C.purple, 1); s(0, 1, 5, C.purple, 1); s(1, 0, 7, C.purple, 1); s(0, 1, 9, C.purple, 1);
  },
  deepfake(g, cx, cy, z, t) { // the observatory
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, -1, 0, 2, 1, 3, C.white); b(-1, -2, 0, 1, 2, 3, C.white);
    b(-2, -1, 4, 2, 1, 4, C.dome); b(-1, -2, 4, 1, 2, 4, C.dome); b(-1, -1, 5, 1, 1, 5, C.dome); s(0, 0, 6, C.dome);
    s(2, 0, 4, C.cyan, 1); s(1, 0, 5, C.cyan, 1); b(0, 2, 0, 0, 2, 1, C.door); s(2, 0, 2, C.cyan, 1);
  },
  audio(g, cx, cy, z, t, fx) { // the radio mast
    const { b, s } = at(g, cx, cy, z, t);
    b(-1, -1, 0, 1, 1, 1, C.stoneD); s(1, 1, 2, C.steel);
    for (let k = 2; k <= 12; k++) s(0, 0, k, k % 2 ? C.red : C.white);
    b(-1, 0, 8, 1, 0, 8, C.steel); b(0, -1, 11, 0, 1, 11, C.steel); s(0, 0, 13, 0xff6b5e, 1);
    fx.waves = [cx + 0.5, cy + 0.5, z + 13.5];
  },
  xray(g, cx, cy, z, t) { // the glass lab
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, -2, 0, 2, 2, 0, C.white); b(-2, -2, 1, 2, 2, 3, C.glass);
    for (const [x, y] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b(x, y, 1, x, y, 3, C.dark);
    b(-2, -2, 4, 2, 2, 4, C.white); s(0, 0, 5, 0xd9763c); s(0, 0, 6, 0xf3e7d6);
    s(2, 0, 2, C.cyan, 1); s(0, 2, 2, C.cyan, 1);
  },
  uidai(g, cx, cy, z, t) { // the bar-chart towers
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, -2, 0, 2, 2, 0, C.stoneL);
    [2, 3, 5, 4, 8].forEach((h, i) => b(i - 2, -1, 1, i - 2, 0, h, C.amber[i]));
    s(2, -1, 9, C.fire2, 1); s(-2, 2, 1, C.dark);
  },
  heritage(g, cx, cy, z, t) { // the pavilion
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, -2, 0, 2, 2, 0, C.sand);
    for (const [x, y] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b(x, y, 1, x, y, 3, C.white);
    b(-3, -3, 4, 3, 3, 4, C.saffron); b(-2, -2, 5, 2, 2, 5, C.red); b(-1, -1, 6, 1, 1, 6, C.saffron); s(0, 0, 7, C.gold, 1);
    s(0, 0, 1, C.glow, 1);
  },
  lazyfile(g, cx, cy, z, t) { // the warehouse
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, -2, 0, 2, 1, 3, C.steelBlue); b(-2, -2, 4, 2, 1, 4, C.dark); b(-1, 1, 0, 0, 1, 2, C.door);
    s(2, 0, 2, C.glow, 1);
    s(-2, 2, 0, C.crate); s(-2, 2, 1, 0xbd8a55); s(1, 2, 0, 0x4d8fd1); s(2, 2, 0, 0x6dbb5a); s(2, 2, 1, 0xe8c63a);
  },
  offline(g, cx, cy, z, t, fx) { // the windmill
    const { b, s } = at(g, cx, cy, z, t);
    b(-1, -1, 0, 1, 1, 6, C.cream); b(-1, -1, 7, 1, 1, 7, C.log); s(0, 0, 8, C.log); s(0, 1, 0, C.door); s(1, 0, 3, C.glow, 1);
    fx.mill = [cx + 0.5, cy + 2, z + 5.5];
  },
  eco(g, cx, cy, z, t) { // the greenhouse
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, -2, 0, 2, 2, 0, C.white); b(-2, -2, 1, 2, 2, 2, C.glassG);
    for (const [x, y] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b(x, y, 1, x, y, 2, C.white);
    b(-2, -1, 3, 2, 1, 3, C.glassG); b(-2, 0, 4, 2, 0, 4, C.white);
    s(-1, 2, 1, C.leaf[0]); s(1, 2, 1, C.leaf[2]); s(2, 0, 1, C.leaf[1]); s(0, 0, 5, C.leaf[0]); s(2, -1, 2, C.autumn);
  },
  abeyyaar(g, cx, cy, z, t, fx) { // the campfire
    const { b, s } = at(g, cx, cy, z, t);
    s(-1, 0, 0, C.log); s(1, 0, 0, C.log); s(0, -1, 0, C.log); s(0, 1, 0, C.log);
    s(0, 0, 0, C.fire, 2); s(0, 0, 1, C.fire2, 2);
    b(-2, -2, 0, 0, -2, 1, C.canvas); b(-2, -2, 2, 0, -2, 2, 0xd3c29c); s(-1, -2, 3, 0xd3c29c); s(-1, -2, 0, C.door);
    s(2, 2, 0, C.stone[1]); s(-2, 2, 0, C.wood); s(2, -1, 0, C.wood);
    fx.fire = [cx + 0.5, cy + 0.5, z + 2];
  },
  hustle(g, cx, cy, z, t) { // the market stall
    const { b, s } = at(g, cx, cy, z, t);
    b(-2, 0, 0, 2, 0, 0, C.plank); s(-2, 0, 1, 0xe0553a); s(0, 0, 1, C.gold, 1); s(2, 0, 1, 0x4d8fd1); s(-1, 0, 1, 0x6dbb5a);
    b(-2, -1, 0, -2, -1, 3, C.log); b(2, -1, 0, 2, -1, 3, C.log); b(-2, 1, 0, -2, 1, 2, C.log); b(2, 1, 0, 2, 1, 2, C.log);
    for (let x = -2; x <= 2; x++) { const col = x % 2 ? C.white : C.red; b(x, -1, 4, x, 0, 4, col); s(x, 1, 3, col); }
    s(1, -2, 0, C.crate); s(-1, -2, 0, C.crate);
  },
};

const HOME_SITES = [['contact', 14, 34], ['education', 24, 34], ['projects', 30, 35], ['about', 12, 41], ['skills', 24, 42], ['journey', 17, 48]];
const ISLE_SITES = [['phantom', 45, 9], ['deepfake', 52, 9], ['audio', 59, 9], ['xray', 38, 16], ['uidai', 45, 16], ['heritage', 52, 16],
  ['lazyfile', 59, 16], ['offline', 66, 16], ['eco', 45, 23], ['abeyyaar', 52, 23], ['hustle', 59, 23]];

export function buildWorld() {
  const g = new Grid(78, 58, 46), fx = {}, sites = [];
  island(g, HOME, 1.3); island(g, ISLE, 4.1);
  island(g, { cx: 8, cy: 15, rx: 3.2, ry: 2.6, top: 27, depth: 5 }, 2.2); tree(g, 8, 15, 28, 3, true);
  island(g, { cx: 66, cy: 47, rx: 3.4, ry: 2.8, top: 11, depth: 5 }, 0.7); tree(g, 66, 47, 12, 4);
  island(g, { cx: 30, cy: 8, rx: 2.4, ry: 2, top: 30, depth: 4 }, 3.3);
  for (const [x, y, z] of [[32, 30, 18], [34, 28, 19], [36, 26, 20]]) { g.box(x, y, z - 1, x + 1, y + 1, z - 1, C.stone[1]); g.box(x, y, z, x + 1, y + 1, z, C.grass[0]); }

  // home island: plaza, paths, pond and waterfall
  const h = HOME.top, p = ISLE.top;
  g.box(16, 38, h, 20, 42, h, C.path);
  path(g, h, 18, 40, 14, 37); path(g, h, 18, 38, 24, 37); path(g, h, 20, 39, 29, 35); path(g, h, 16, 41, 13, 44); path(g, h, 20, 42, 22, 45); path(g, h, 17, 42, 17, 45);
  for (let x = 25; x <= 28; x++) for (let y = 47; y <= 49; y++) if (Math.hypot(x - 26.5, y - 48) < 1.9) g.tint(x, y, h, C.water);
  let fy = 49; while (g.has(27, fy + 1, h)) fy++;
  for (let y = 49; y <= fy; y++) g.tint(27, y, h, C.water);
  fx.falls = [27.5, fy + 1, h + 0.6];

  HOME_SITES.forEach(([id, cx, cy]) => { const tag = sites.length + 1; BUILD[id](g, cx, cy, h + 1, tag, fx); sites.push({ id, tag, cx, cy, z0: h + 1, zTop: g.tb[tag][5], isle: 'home' }); });
  for (const [x, y, hh, au] of [[18, 30, 4], [9, 36, 3], [29, 41, 4, 1], [11, 47, 3], [23, 49, 3], [8, 44, 2, 1], [28, 30, 3]]) tree(g, x, y, h + 1, hh, au);
  lamp(g, 20, 38, h + 1); lamp(g, 16, 43, h + 1);
  g.set(17, 40, h + 1, C.jeans); g.set(17, 40, h + 2, C.hoodie); g.set(17, 40, h + 3, C.skin); // the developer
  g.set(18, 41, h + 1, C.wood); g.set(18, 41, h + 2, C.screen, 0, 1);                           // and the desk

  // project isle
  path(g, p, 40, 13, 64, 13); path(g, p, 40, 20, 64, 20); path(g, p, 49, 13, 49, 20); path(g, p, 38, 20, 38, 23);
  ISLE_SITES.forEach(([id, cx, cy]) => { const tag = sites.length + 1; BUILD[id](g, cx, cy, p + 1, tag, fx); sites.push({ id, tag, cx, cy, z0: p + 1, zTop: g.tb[tag][5], isle: 'isle' }); });
  for (const [x, y, hh, au] of [[40, 10, 4], [64, 10, 3, 1], [39, 22, 3], [65, 22, 4], [48, 5, 3], [56, 5, 3, 1], [64, 26, 2]]) tree(g, x, y, p + 1, hh, au);
  for (const [x, y] of [[48, 13], [56, 13], [42, 20], [62, 20]]) lamp(g, x, y, p + 1);
  return { grid: g, sites, fx };
}

// A small stand-alone scene of one building on its own plot: used as the picture in panels and cards.
const cache = {};
export function diorama(id, U = 12) {
  const key = id + U; if (cache[key]) return cache[key];
  const g = new Grid(15, 15, 30), fx = {};
  island(g, { cx: 7, cy: 7, rx: 6.4, ry: 6.4, top: 6, depth: 5 }, id.length * 1.7);
  BUILD[id](g, 7, 7, 7, 1, fx);
  if (!['heritage', 'education'].includes(id)) tree(g, 2, 9, 7, 2, id.length % 2);
  return (cache[key] = render(g, U).canvas);
}
