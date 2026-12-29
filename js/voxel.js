// A tiny voxel engine: a 3D grid of coloured blocks drawn in isometric projection on a 2D canvas.
// No dependencies. Viewer looks from +x, +y, +z, so the visible faces are top (+z), left (+y) and right (+x).

export const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const FILLED = 0x1000000;

export class Grid {
  constructor(X, Y, Z) {
    this.X = X; this.Y = Y; this.Z = Z;
    this.c = new Uint32Array(X * Y * Z); // colour | FILLED
    this.t = new Uint8Array(X * Y * Z);  // tag: which site a block belongs to
    this.e = new Uint8Array(X * Y * Z);  // emissive strength (0 = none)
    this.tb = {};                        // per-tag bounds [x0,y0,z0,x1,y1,z1]
  }
  idx(x, y, z) { return x + this.X * (y + this.Y * z); }
  inside(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.X && y < this.Y && z < this.Z; }
  has(x, y, z) { return this.inside(x, y, z) && this.c[this.idx(x, y, z)] !== 0; }
  set(x, y, z, col, tag = 0, em = 0) {
    if (!this.inside(x, y, z)) return;
    const i = this.idx(x, y, z);
    this.c[i] = (col & 0xffffff) | FILLED; this.t[i] = tag; this.e[i] = em;
    if (tag) {
      const b = this.tb[tag];
      if (!b) this.tb[tag] = [x, y, z, x, y, z];
      else { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z; if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z; }
    }
  }
  del(x, y, z) { if (this.inside(x, y, z)) { const i = this.idx(x, y, z); this.c[i] = 0; this.t[i] = 0; this.e[i] = 0; } }
  box(x0, y0, z0, x1, y1, z1, col, tag = 0, em = 0) {
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, z, col, tag, em);
  }
  tint(x, y, z, col) { if (this.has(x, y, z)) { const i = this.idx(x, y, z); if (!this.t[i]) this.c[i] = (col & 0xffffff) | FILLED; } }
}

export const proj = (x, y, z, U) => [(x - y) * U, (x + y) * U / 2 - z * U];

function quad(ctx, col, ax, ay, bx, by, cx, cy, dx, dy) {
  ctx.fillStyle = col; ctx.strokeStyle = col;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.lineTo(dx, dy); ctx.closePath();
  ctx.fill(); ctx.stroke();
}

function paint(ctx, g, U, ox, oy, range, tag, lift, lights) {
  const [x0, y0, z0, x1, y1, z1] = range, H = U / 2;
  ctx.lineWidth = 0.8; ctx.lineJoin = 'round';
  const rgb = (c, f) => {
    let r = ((c >> 16) & 255) * f, gr = ((c >> 8) & 255) * f, b = (c & 255) * f;
    if (lift) { r += (255 - r) * lift; gr += (255 - gr) * lift; b += (255 - b) * lift; }
    return `rgb(${Math.min(255, r) | 0},${Math.min(255, gr) | 0},${Math.min(255, b) | 0})`;
  };
  for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = g.idx(x, y, z), c = g.c[i];
    if (!c || (tag && g.t[i] !== tag)) continue;
    const top = !g.has(x, y, z + 1), left = !g.has(x, y + 1, z), right = !g.has(x + 1, y, z);
    if (!top && !left && !right) continue;
    const em = g.e[i], n = 1 + (hash(x, y, z) - 0.5) * (em ? 0.03 : 0.1);
    const sx = (x - y) * U + ox, sy = (x + y) * H - z * U + oy;
    if (top) {
      let f = em ? 1.08 : 1;
      if (!em && (g.has(x - 1, y, z + 1) || g.has(x, y - 1, z + 1))) f *= 0.84; // contact shadow from a wall behind
      quad(ctx, rgb(c, f * n), sx, sy - U, sx + U, sy - H, sx, sy, sx - U, sy - H);
    }
    if (left) {
      let f = em ? 0.97 : 0.8;
      if (!em && g.has(x, y + 1, z - 1)) f *= 0.9;
      quad(ctx, rgb(c, f * n), sx - U, sy - H, sx, sy, sx, sy + U, sx - U, sy + H);
    }
    if (right) {
      let f = em ? 0.9 : 0.62;
      if (!em && g.has(x + 1, y, z - 1)) f *= 0.9;
      quad(ctx, rgb(c, f * n), sx + U, sy - H, sx, sy, sx, sy + U, sx + U, sy + H);
    }
    if (em && lights) lights.push({ x: sx, y: sy, c: c & 0xffffff, k: em, t: g.t[i] });
  }
}

// Render the whole grid once into an offscreen canvas.
export function render(g, U) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (let z = 0; z < g.Z; z++) for (let y = 0; y < g.Y; y++) for (let x = 0; x < g.X; x++) {
    if (!g.c[g.idx(x, y, z)]) continue;
    const sx = (x - y) * U, sy = (x + y) * U / 2 - z * U;
    if (sx - U < a) a = sx - U; if (sx + U > c) c = sx + U; if (sy - U < b) b = sy - U; if (sy + U > d) d = sy + U;
  }
  const pad = 4, canvas = document.createElement('canvas');
  canvas.width = Math.ceil(c - a) + pad * 2; canvas.height = Math.ceil(d - b) + pad * 2;
  const ox = -a + pad, oy = -b + pad, lights = [];
  paint(canvas.getContext('2d'), g, U, ox, oy, [0, 0, 0, g.X - 1, g.Y - 1, g.Z - 1], 0, 0, lights);
  return { canvas, ox, oy, lights, U };
}

// Render only the blocks of one tag, brightened: used as the hover highlight and for hit testing.
export function sprite(g, U, tag, ox, oy, lift = 0.3) {
  const r = g.tb[tag]; if (!r) return null;
  const x = (r[0] - r[4] - 1) * U, y = (r[0] + r[1]) * U / 2 - (r[5] + 1) * U;
  const w = (r[3] + 1 - r[1]) * U - x, h = (r[3] + r[4] + 2) * U / 2 - r[2] * U - y;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w) + 4; canvas.height = Math.ceil(h) + 4;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  paint(ctx, g, U, -x + 2, -y + 2, r, tag, lift, null);
  return { canvas, ctx, x: x + ox - 2, y: y + oy - 2, w: canvas.width, h: canvas.height };
}
