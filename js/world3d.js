// The 3D view: the same voxel grid as the 2D view, turned into a mesh and drawn with plain WebGL.
// No libraries. Sunlight, block shadows and corner shading are worked out once and stored in the mesh,
// so every frame is a single cheap draw call plus a handful of moving extras.
import { hash } from './voxel.js';
import { HOME, ISLE } from './world.js';

const FOV = 34 * Math.PI / 180, TAN = Math.tan(FOV / 2), NEAR = 2, FAR = 2600, WATER = 0x4aa3d8;
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const SUN = norm([-0.4, 0.62, 0.55]); // grid coordinates: x, y across the ground, z up

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; }
}

const VS = `
attribute vec3 aPos; attribute vec4 aCol; attribute vec2 aInfo;
uniform mat4 uMVP; uniform vec2 uShift; uniform float uLit, uTime, uPulse;
varying vec3 vCol;
void main(){
  vec3 c = aCol.rgb;
  if (aInfo.y > 0.5 && aInfo.y < 1.5) c *= 0.9 + 0.12 * sin(uTime * 1.7 + aPos.x * 1.9 + aPos.z * 2.3);
  if (aInfo.y > 1.5) c *= 0.95 + 0.05 * sin(uTime * 3.0 + aPos.x + aPos.z);
  if (uLit > 0.5 && abs(aInfo.x - uLit) < 0.5) c = mix(c, vec3(1.0), uPulse);
  vCol = c;
  gl_Position = uMVP * vec4(aPos, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
}`;
const FS = `precision mediump float; varying vec3 vCol; void main(){ gl_FragColor = vec4(vCol, 1.0); }`;
const FX_VS = `
attribute vec3 aPos; attribute vec4 aCol; attribute float aSize;
uniform mat4 uMVP; uniform vec2 uShift; uniform float uPx, uMaxPt;
varying vec4 vCol; varying float vSoft;
void main(){
  vCol = aCol; vSoft = aSize > 0.0 ? 1.0 : 0.0;
  gl_Position = uMVP * vec4(aPos, 1.0);
  gl_Position.xy += uShift * gl_Position.w;
  gl_PointSize = clamp(abs(aSize) * uPx / gl_Position.w, 1.0, uMaxPt);
}`;
const FX_FS = `precision mediump float; uniform float uPoint; varying vec4 vCol; varying float vSoft;
void main(){
  float a = 1.0;
  if (uPoint > 0.5 && vSoft > 0.5) { float d = length(gl_PointCoord - 0.5) * 2.0; a = pow(max(0.0, 1.0 - d), 1.7); }
  gl_FragColor = vCol * a;
}`;

// Turn the grid into triangles. Only faces that touch air are kept.
function buildMesh(g, shadows) {
  const { X, Y, Z, c: col, e: em, t: tag } = g;
  const has = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z && col[x + X * (y + Y * z)] !== 0;
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  let faces = 0;
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
    if (!col[x + X * (y + Y * z)]) continue;
    for (const n of DIRS) if (!has(x + n[0], y + n[1], z + n[2])) faces++;
  }
  const buf = new ArrayBuffer(faces * 6 * 20), f32 = new Float32Array(buf), u8 = new Uint8Array(buf), lights = [];
  const AO = [0.56, 0.72, 0.87, 1], P = [[0, 0], [1, 0], [1, 1], [0, 1]], cp = new Float32Array(12), cb = new Float32Array(4), o = [0, 0, 0], q = [0, 0, 0];
  let v = 0;
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
    const i = x + X * (y + Y * z), c = col[i]; if (!c) continue;
    const e = em[i], nz0 = 1 + (hash(x, y, z) - 0.5) * (e ? 0.03 : 0.1);
    const r0 = ((c >> 16) & 255) * nz0, g0 = ((c >> 8) & 255) * nz0, b0 = (c & 255) * nz0;
    const kind = e ? 2 : (c & 0xffffff) === WATER ? 1 : 0;
    let open = false;
    for (let d = 0; d < 6; d++) {
      const n = DIRS[d]; if (has(x + n[0], y + n[1], z + n[2])) continue;
      open = true;
      const a = d >> 1, ua = (a + 1) % 3, va = (a + 2) % 3;
      let lam = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]);
      if (lam > 0 && shadows && !e) { // walk towards the sun: anything in the way puts this face in shadow
        let px = x + 0.5 + n[0] * 0.56, py = y + 0.5 + n[1] * 0.56, pz = z + 0.5 + n[2] * 0.56;
        for (let s = 0; s < 110; s++) {
          px += SUN[0] * 0.7; py += SUN[1] * 0.7; pz += SUN[2] * 0.7;
          const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
          if (ix < 0 || iy < 0 || iz < 0 || ix >= X || iy >= Y || iz >= Z) break;
          if (col[ix + X * (iy + Y * iz)]) { lam *= 0.2; break; }
        }
      }
      const amb = 0.6 * (n[2] > 0 ? 1 : n[2] < 0 ? 0.5 : 0.86), dif = 0.62 * lam;
      let fr = amb * 0.88 + dif * 1.12, fg = amb * 0.92 + dif, fb = amb * 1.1 + dif * 0.82; // cool shade, warm sun
      if (e) fr = fg = fb = 1.1;
      for (let k = 0; k < 4; k++) {
        const du = P[k][0], dv = P[k][1];
        o[0] = x; o[1] = y; o[2] = z; if (d % 2 === 0) o[a] += 1; o[ua] += du; o[va] += dv;
        cp[k * 3] = o[0]; cp[k * 3 + 1] = o[1]; cp[k * 3 + 2] = o[2];
        if (e) { cb[k] = 1; continue; }
        q[0] = x + n[0]; q[1] = y + n[1]; q[2] = z + n[2];
        q[ua] += du ? 1 : -1; const s1 = has(q[0], q[1], q[2]);
        q[va] += dv ? 1 : -1; const cc = has(q[0], q[1], q[2]);
        q[ua] -= du ? 1 : -1; const s2 = has(q[0], q[1], q[2]);
        cb[k] = AO[s1 && s2 ? 0 : 3 - (s1 + s2 + cc)];
      }
      const order = cb[0] + cb[2] > cb[1] + cb[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
      for (const k of order) {
        f32[v * 5] = cp[k * 3]; f32[v * 5 + 1] = cp[k * 3 + 2]; f32[v * 5 + 2] = cp[k * 3 + 1]; // grid (x, y, z) becomes world (x, up, y)
        const b = v * 20 + 12, m = cb[k];
        u8[b] = Math.min(255, r0 * fr * m); u8[b + 1] = Math.min(255, g0 * fg * m); u8[b + 2] = Math.min(255, b0 * fb * m); u8[b + 3] = 255;
        u8[b + 4] = tag[i]; u8[b + 5] = kind; v++;
      }
    }
    if (e && open) lights.push({ x: x + 0.5, y: y + 0.5, z: z + 0.5, c: c & 0xffffff, k: e });
  }
  return { data: buf, count: v, lights };
}

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Program: ' + gl.getProgramInfoLog(p));
  return p;
}

export function createScene3D(canvas, world, pins, cb, opts = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }) || canvas.getContext('experimental-webgl');
  if (!gl) throw new Error('WebGL is not available');
  const g = world.grid, { X, Y, Z } = g;
  let quality = opts.quality || 'high', reduce = document.documentElement.classList.contains('calm');

  const prog = program(gl, VS, FS), fxProg = program(gl, FX_VS, FX_FS);
  const loc = (p, names, fn) => Object.fromEntries(names.map(n => [n, gl[fn](p, n)]));
  const A = loc(prog, ['aPos', 'aCol', 'aInfo'], 'getAttribLocation'), Un = loc(prog, ['uMVP', 'uShift', 'uLit', 'uTime', 'uPulse'], 'getUniformLocation');
  const FA = loc(fxProg, ['aPos', 'aCol', 'aSize'], 'getAttribLocation'), FU = loc(fxProg, ['uMVP', 'uShift', 'uPx', 'uMaxPt', 'uPoint'], 'getUniformLocation');
  const maxPt = Math.min(512, gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 64);
  const vbo = gl.createBuffer(), fxBuf = gl.createBuffer();
  let count = 0, lights = [];
  function remesh() {
    const m = buildMesh(g, quality === 'high');
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW);
    count = m.count; lights = [];
    for (const l of m.lights) if (!lights.some(p => Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z) < 2.1)) lights.push(l);
  }
  remesh();

  const sites = world.sites, byId = Object.fromEntries(sites.map(s => [s.id, s])), byTag = Object.fromEntries(sites.map(s => [s.tag, s.id]));
  const fx = world.fx;
  let vw = 1, vh = 1, dpr = 1, dirty = true, hover = null, lit = null, glowA = 0, last = performance.now(), T = 2, running = true, idleAt = 0, lost = false;
  const cam = { x: HOME.cx, y: HOME.cy, z: HOME.top + 2, yaw: Math.PI / 4, pitch: 0.56, dist: 90, sx: 0, sy: 0 }, tgt = { ...cam };
  let inset = { l: 0, t: 0, r: 0, b: 0 }, focus = 'home', snap = true;
  const mvp = new Float32Array(16); let eye = [0, 0, 0], F = [0, 0, 1], S = [1, 0, 0], Up = [0, 1, 0], sway = 0;

  function aim(keepAngle) {
    const aw = Math.max(120, vw - inset.l - inset.r), ah = Math.max(120, vh - inset.t - inset.b), s = byId[focus], o = focus === 'isle' ? ISLE : HOME;
    let R;
    if (s) { tgt.x = s.cx + 0.5; tgt.y = s.cy + 0.5; tgt.z = (s.z0 + s.zTop) / 2; R = Math.max(10.5, (s.zTop - s.z0) * 0.5 + 5.5); }
    else { tgt.x = o.cx; tgt.y = o.cy; tgt.z = o.top + 3; R = Math.max(o.rx, o.ry) + (focus === 'isle' ? 3 : 7); }
    tgt.dist = Math.max(12, Math.min(260, R / (TAN * Math.min(ah / vh, (vw / vh) * (aw / vw)))));
    if (!keepAngle) { tgt.yaw = Math.PI / 4; tgt.pitch = s ? 0.5 : 0.56; }
    tgt.sx = ((inset.l + aw / 2) / vw) * 2 - 1; tgt.sy = 1 - ((inset.t + ah / 2) / vh) * 2;
    if (snap || reduce) Object.assign(cam, tgt);
    snap = false; dirty = true;
  }
  function resize() {
    dpr = quality === 'high' ? Math.min(2, devicePixelRatio || 1) : 1; vw = canvas.clientWidth || 1; vh = canvas.clientHeight || 1;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr); aim(true);
  }

  function camera() {
    const cp = Math.cos(cam.pitch), yaw = cam.yaw + sway;
    const eg = [cam.x + cam.dist * cp * Math.cos(yaw), cam.y + cam.dist * cp * Math.sin(yaw), cam.z + cam.dist * Math.sin(cam.pitch)];
    eye = [eg[0], eg[2], eg[1]];
    F = norm([cam.x - eye[0], cam.z - eye[1], cam.y - eye[2]]); S = norm(cross(F, [0, 1, 0])); Up = cross(S, F);
    const f = 1 / TAN, asp = vw / vh, pa = (FAR + NEAR) / (NEAR - FAR), pb = 2 * FAR * NEAR / (NEAR - FAR);
    const V = [S[0], Up[0], -F[0], S[1], Up[1], -F[1], S[2], Up[2], -F[2], -dot(S, eye), -dot(Up, eye), dot(F, eye)]; // view matrix, column by column
    for (let c = 0; c < 4; c++) {
      const x = c < 3 ? V[c * 3] : V[9], y = c < 3 ? V[c * 3 + 1] : V[10], z = c < 3 ? V[c * 3 + 2] : V[11], w = c < 3 ? 0 : 1;
      mvp[c * 4] = f / asp * x; mvp[c * 4 + 1] = f * y; mvp[c * 4 + 2] = pa * z + pb * w; mvp[c * 4 + 3] = -z;
    }
  }
  // grid point -> screen pixel (or null when it is behind the camera)
  function screen(x, y, z) {
    const w = mvp[3] * x + mvp[7] * z + mvp[11] * y + mvp[15]; if (w <= 0.01) return null;
    const cx = (mvp[0] * x + mvp[4] * z + mvp[8] * y + mvp[12]) / w + cam.sx, cy = (mvp[1] * x + mvp[5] * z + mvp[9] * y + mvp[13]) / w + cam.sy;
    return [(cx * 0.5 + 0.5) * vw, (1 - (cy * 0.5 + 0.5)) * vh];
  }
  // Which building is under this pixel? Walk the ray through the grid one block at a time.
  function pick(sx, sy) {
    const nx = (sx / vw) * 2 - 1 - cam.sx, ny = 1 - (sy / vh) * 2 - cam.sy, a = TAN * vw / vh;
    const dw = [F[0] + S[0] * nx * a + Up[0] * ny * TAN, F[1] + S[1] * nx * a + Up[1] * ny * TAN, F[2] + S[2] * nx * a + Up[2] * ny * TAN];
    const d = norm([dw[0], dw[2], dw[1]]), o = [eye[0], eye[2], eye[1]], dim = [X, Y, Z];
    let t0 = 0, t1 = 1e9;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[k]) < 1e-9) { if (o[k] < 0 || o[k] >= dim[k]) return null; continue; }
      let a0 = -o[k] / d[k], a1 = (dim[k] - o[k]) / d[k]; if (a0 > a1) [a0, a1] = [a1, a0];
      t0 = Math.max(t0, a0); t1 = Math.min(t1, a1);
    }
    if (t0 > t1) return null;
    t0 += 1e-3;
    const p = [o[0] + d[0] * t0, o[1] + d[1] * t0, o[2] + d[2] * t0], ix = p.map((v, k) => Math.max(0, Math.min(dim[k] - 1, Math.floor(v))));
    const step = d.map(v => v > 0 ? 1 : -1), tM = d.map((v, k) => Math.abs(v) < 1e-9 ? Infinity : ((ix[k] + (v > 0 ? 1 : 0)) - p[k]) / v), tD = d.map(v => Math.abs(v) < 1e-9 ? Infinity : Math.abs(1 / v));
    for (let n = 0; n < 500; n++) {
      if (ix[0] < 0 || ix[1] < 0 || ix[2] < 0 || ix[0] >= X || ix[1] >= Y || ix[2] >= Z) return null;
      const i = ix[0] + X * (ix[1] + Y * ix[2]);
      if (g.c[i]) return byTag[g.t[i]] || null;
      const k = tM[0] < tM[1] ? (tM[0] < tM[2] ? 0 : 2) : (tM[1] < tM[2] ? 1 : 2);
      ix[k] += step[k]; tM[k] += tD[k];
    }
    return null;
  }

  // ---------- input: drag to orbit, right-drag or two fingers to slide, wheel or pinch to zoom, WASD to walk ----------
  const touched = () => { idleAt = performance.now() + 5000; dirty = true; };
  const clampT = () => {
    tgt.x = Math.max(-6, Math.min(X + 6, tgt.x)); tgt.y = Math.max(-6, Math.min(Y + 6, tgt.y)); tgt.z = Math.max(4, Math.min(Z, tgt.z));
    tgt.dist = Math.max(12, Math.min(260, tgt.dist)); tgt.pitch = Math.max(0.1, Math.min(1.45, tgt.pitch));
  };
  const slide = (right, fwd) => { const c = Math.cos(tgt.yaw), s = Math.sin(tgt.yaw); tgt.x += s * right - c * fwd; tgt.y += -c * right - s * fwd; clampT(); };
  const hard = () => { if (reduce) Object.assign(cam, tgt); };
  const pts = new Map(); let moved = 0, pinch = 0, panning = false;
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { moved = 0; panning = e.button === 2 || e.button === 1 || e.shiftKey; } pinch = 0; touched(); });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) { const id = pick(e.offsetX, e.offsetY); if (id !== hover) { hover = id; canvas.style.cursor = id ? 'pointer' : 'grab'; cb.onHover && cb.onHover(id); dirty = true; } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; touched();
    const unit = tgt.dist * 2 * TAN / vh;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) tgt.dist *= pinch / d;
      pinch = d; moved = 99; slide(-dx * unit * 0.5, dy * unit * 0.5 / Math.max(0.35, Math.sin(tgt.pitch))); hard(); return;
    }
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved <= 6) return;
    canvas.style.cursor = 'grabbing';
    if (panning) slide(-dx * unit, dy * unit / Math.max(0.35, Math.sin(tgt.pitch)));
    else { tgt.yaw += dx * 0.006; tgt.pitch += dy * 0.005; clampT(); }
    hard();
  });
  const up = e => {
    const had = pts.delete(e.pointerId); pinch = 0; canvas.style.cursor = hover ? 'pointer' : 'grab';
    if (had && e.type === 'pointerup' && moved <= 6 && pts.size === 0) { const r = canvas.getBoundingClientRect(), id = pick(e.clientX - r.left, e.clientY - r.top); if (id) cb.onPick(id); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); tgt.dist *= Math.exp(e.deltaY * 0.0012); clampT(); hard(); touched(); }, { passive: false });
  const keys = new Set(), MOVE = { w: 1, a: 1, s: 1, d: 1, q: 1, e: 1, arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1 };
  const onKey = e => {
    const k = e.key.toLowerCase(); if (!MOVE[k]) return;
    if (e.type === 'keyup') return void keys.delete(k);
    if (!running || e.ctrlKey || e.metaKey || e.altKey || (cb.keysOK && !cb.keysOK(e))) return;
    keys.add(k); touched(); if (k.startsWith('arrow')) e.preventDefault();
  };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey); addEventListener('blur', () => keys.clear());
  function walk(dt) {
    if (!keys.size) return false;
    const v = Math.max(9, tgt.dist * 0.55) * dt, has = (a, b) => keys.has(a) || keys.has(b);
    slide((has('d', 'arrowright') ? v : 0) - (has('a', 'arrowleft') ? v : 0), (has('w', 'arrowup') ? v : 0) - (has('s', 'arrowdown') ? v : 0));
    if (keys.has('q')) tgt.yaw -= dt * 1.3; if (keys.has('e')) tgt.yaw += dt * 1.3;
    idleAt = performance.now() + 5000; return true;
  }
  addEventListener('resize', () => running && resize());
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; running = false; cb.onFail && cb.onFail(); });

  // ---------- the moving extras: sails, clouds, waterfall, beam, sun, glows and sparks ----------
  const rnd = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const stars = Array.from({ length: 110 }, (_, i) => { const a = rnd(i, 1) * 6.283, h = rnd(i, 2) * 1.2 - 0.15, r = 900; return [X / 2 + Math.cos(a) * Math.cos(h) * r, Y / 2 + Math.sin(a) * Math.cos(h) * r, 20 + Math.sin(h) * r, rnd(i, 4) * 6, 1.6 + (rnd(i, 3) > 0.8 ? 1.4 : 0)]; });
  const clouds = Array.from({ length: 12 }, (_, i) => ({ x: rnd(i, 5) * 200, y: rnd(i, 6) * 150 - 45, z: -34 + rnd(i, 7) * 16, w: 16 + rnd(i, 8) * 22, v: 0.5 + rnd(i, 9) * 1.1, a: 0.07 + rnd(i, 10) * 0.07 }));
  const flies = Array.from({ length: 34 }, (_, i) => { const o = i % 2 ? ISLE : HOME; return [o.cx + (rnd(i, 10) - 0.5) * o.rx * 1.5, o.cy + (rnd(i, 11) - 0.5) * o.ry * 1.5, o.top + 2 + rnd(i, 12) * 6, rnd(i, 13) * 6]; });
  const fxData = new Float32Array(8 * 9000); let fn = 0;
  const put = (x, y, z, r, gg, b, a, size = 0) => { if (fn >= 9000) return; const o = fn++ * 8; fxData[o] = x; fxData[o + 1] = z; fxData[o + 2] = y; fxData[o + 3] = r; fxData[o + 4] = gg; fxData[o + 5] = b; fxData[o + 6] = a; fxData[o + 7] = size; };
  const quad = (p0, p1, p2, p3, c0, c1 = c0) => { for (const [p, c] of [[p0, c0], [p1, c0], [p2, c1], [p0, c0], [p2, c1], [p3, c1]]) put(p[0], p[1], p[2], c[0], c[1], c[2], c[3]); };
  const rgba = (hex, a, k = 1) => [((hex >> 16) & 255) / 255 * a * k, ((hex >> 8) & 255) / 255 * a * k, (hex & 255) / 255 * a * k, a];
  function slab(x0, y0, z0, x1, y1, z1, c) { // a see-through box without a floor
    const d = [c[0] * 0.8, c[1] * 0.8, c[2] * 0.86, c[3]];
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c);
    quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], d); quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], d);
    quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], d); quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], d);
  }
  function extras(t) {
    fn = 0;
    // 1. solid: windmill sails
    if (fx.mill) {
      const [mx, my, mz] = fx.mill, y = my + 0.18;
      for (let i = 0; i < 4; i++) {
        const a = (reduce ? 0.4 : t * 0.7) + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), L = 3.7, at = (r, w) => [mx + c * r - s * w, y, mz + s * r + c * w];
        quad(at(0, -0.12), at(L, -0.12), at(L, 0.12), at(0, 0.12), rgba(0x6e4a2f, 1));
        quad(at(L * 0.28, 0.12), at(L, 0.12), at(L, 0.8), at(L * 0.28, 0.8), rgba(0xefe4cc, 1));
      }
    }
    const solidEnd = fn;
    // 2. see-through shapes: sun, clouds, waterfall, lighthouse beam
    const sc = [X / 2 + SUN[0] * 1500, Y / 2 + SUN[1] * 1500, 20 + SUN[2] * 1500], sr = [S[0], S[2], S[1]], su = [Up[0], Up[2], Up[1]];
    for (const [k, c] of [[92, [1, 0.88, 0.69, 1]], [66, [1, 0.945, 0.84, 1]]]) quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [sc[0] + (sr[0] * a + su[0] * b) * k, sc[1] + (sr[1] * a + su[1] * b) * k, sc[2] + (sr[2] * a + su[2] * b) * k]), c);
    for (const cl of clouds) {
      const x = ((cl.x + t * cl.v) % 200 + 200) % 200 - 60, c = [1 * cl.a, 0.88 * cl.a, 0.84 * cl.a, cl.a * 0.9];
      slab(x, cl.y, cl.z, x + cl.w, cl.y + cl.w * 0.5, cl.z + 1.6, c); slab(x + cl.w * 0.2, cl.y + cl.w * 0.08, cl.z + 1.6, x + cl.w * 0.75, cl.y + cl.w * 0.4, cl.z + 3, c);
    }
    if (fx.falls) {
      const [wx, wy, wz] = fx.falls, x0 = wx - 0.5, x1 = wx + 0.5, y0 = wy, y1 = wy + 0.3, top = wz + 0.4, bot = wz - 19, a = [0.33, 0.62, 0.8, 0.86], z = [0, 0, 0, 0];
      quad([x0, y1, top], [x1, y1, top], [x1, y1, bot], [x0, y1, bot], a, z); quad([x1, y0, top], [x1, y1, top], [x1, y1, bot], [x1, y0, bot], a, z); quad([x0, y0, top], [x0, y1, top], [x0, y1, bot], [x0, y0, bot], a, z);
    }
    if (fx.beam) {
      const [bx, by, bz] = fx.beam, a0 = reduce ? 0.6 : t * 0.45, c = [0.42, 0.39, 0.3, 0.1], z = [0, 0, 0, 0];
      for (const d of [0, Math.PI]) { const a = a0 + d, R = 34; quad([bx, by, bz + 0.5], [bx, by, bz - 0.5], [bx + Math.cos(a + 0.12) * R, by + Math.sin(a + 0.12) * R, bz - 2.5], [bx + Math.cos(a - 0.12) * R, by + Math.sin(a - 0.12) * R, bz + 2.5], c, z); }
    }
    const shapeEnd = fn;
    // 3. points: stars, lamp glows, fireflies, sparks, smoke, spray
    for (const s of stars) { const a = reduce ? 0.6 : 0.35 + 0.5 * Math.sin(t * 1.3 + s[3]) ** 2; put(s[0], s[1], s[2], a, a * 0.96, a * 0.87, a, -s[4]); }
    put(sc[0], sc[1], sc[2], 0.5, 0.4, 0.28, 0.12, 620);
    for (const l of lights) { const a = (l.k === 3 ? 0.5 : 0.4) + (reduce ? 0 : 0.1 * Math.sin(t * (l.k === 2 ? 9 : 2) + l.x)), c = rgba(l.c, a); put(l.x, l.y, l.z, c[0], c[1], c[2], a * 0.25, l.k === 3 ? 9 : l.k === 2 ? 8 : 6); }
    if (!reduce) {
      for (const f of flies) { const a = 0.25 + 0.6 * Math.sin(t * 1.1 + f[3]) ** 2; put(f[0] + Math.sin(t * 0.4 + f[3]) * 2, f[1] + Math.cos(t * 0.33 + f[3] * 2) * 2, f[2] + Math.sin(t * 0.5 + f[3]) * 0.8, a, a * 0.91, a * 0.63, a * 0.5, -0.22); }
      if (fx.fire) for (let i = 0; i < 7; i++) { const p = (t * 0.5 + i / 7) % 1, a = (1 - p) * 0.9; put(fx.fire[0] + Math.sin(i * 2.1 + p * 5) * 0.5, fx.fire[1] + Math.cos(i * 1.7 + p * 4) * 0.5, fx.fire[2] + p * 3.5, a, a * 0.7, a * 0.28, a * 0.4, -0.2); }
      if (fx.gate) for (let i = 0; i < 8; i++) { const a = t * 0.9 + i * 0.8, al = 0.5 + 0.4 * Math.sin(t * 2 + i); put(fx.gate[0] + 0.6, fx.gate[1] + Math.sin(a) * 1.3, fx.gate[2] + Math.sin(a * 1.3) * 1.8, al * 0.85, al * 0.76, al, al * 0.5, -0.22); }
      if (fx.smoke) for (let i = 0; i < 7; i++) { const p = (t * 0.16 + i / 7) % 1, a = (1 - p) * 0.4; put(fx.smoke[0] + Math.sin(p * 5 + i) * 0.5 + p * 2, fx.smoke[1] + Math.cos(p * 4 + i) * 0.4, fx.smoke[2] + p * 7, a * 0.9, a * 0.87, a * 0.92, a, -(0.5 + p * 0.9)); }
      if (fx.waves) for (let i = 0; i < 3; i++) { const p = (t * 0.35 + i / 3) % 1, a = (1 - p) * 0.7; for (let j = 0; j < 16; j++) { const an = j / 16 * 6.283; put(fx.waves[0] + Math.cos(an) * p * 4.5, fx.waves[1] + Math.sin(an) * p * 4.5, fx.waves[2], a, a * 0.7, a * 0.66, a * 0.5, -0.2); } }
      if (fx.falls) for (let i = 0; i < 12; i++) { const p = (t * 0.55 + i / 12) % 1, a = (1 - p) * 0.8; put(fx.falls[0] - 0.35 + (i % 3) * 0.35, fx.falls[1] + 0.36, fx.falls[2] - p * 18, a * 0.92, a * 0.97, a, a * 0.7, -0.22); }
    }
    return [solidEnd, shapeEnd, fn];
  }

  function draw(t) {
    if (lost) return;
    camera();
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(A.aPos); gl.vertexAttribPointer(A.aPos, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(A.aCol); gl.vertexAttribPointer(A.aCol, 4, gl.UNSIGNED_BYTE, true, 20, 12);
    gl.enableVertexAttribArray(A.aInfo); gl.vertexAttribPointer(A.aInfo, 2, gl.UNSIGNED_BYTE, false, 20, 16);
    const h = lit || hover; glowA += ((h ? 1 : 0) - glowA) * 0.2;
    gl.uniformMatrix4fv(Un.uMVP, false, mvp); gl.uniform2f(Un.uShift, cam.sx, cam.sy); gl.uniform1f(Un.uTime, reduce ? 0 : t);
    gl.uniform1f(Un.uLit, h && byId[h] ? byId[h].tag : 0); gl.uniform1f(Un.uPulse, (reduce ? 1 : glowA) * (0.24 + 0.08 * Math.sin(t * 4)));
    gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.disableVertexAttribArray(A.aCol); gl.disableVertexAttribArray(A.aInfo);

    const [solidEnd, shapeEnd, end] = extras(t);
    gl.useProgram(fxProg); gl.bindBuffer(gl.ARRAY_BUFFER, fxBuf); gl.bufferData(gl.ARRAY_BUFFER, fxData.subarray(0, end * 8), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(FA.aPos); gl.vertexAttribPointer(FA.aPos, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(FA.aCol); gl.vertexAttribPointer(FA.aCol, 4, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(FA.aSize); gl.vertexAttribPointer(FA.aSize, 1, gl.FLOAT, false, 32, 28);
    gl.uniformMatrix4fv(FU.uMVP, false, mvp); gl.uniform2f(FU.uShift, cam.sx, cam.sy); gl.uniform1f(FU.uPx, canvas.height / (2 * TAN)); gl.uniform1f(FU.uMaxPt, maxPt); gl.uniform1f(FU.uPoint, 0);
    gl.drawArrays(gl.TRIANGLES, 0, solidEnd);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, solidEnd, shapeEnd - solidEnd);
    gl.uniform1f(FU.uPoint, 1); gl.drawArrays(gl.POINTS, shapeEnd, end - shapeEnd);
    gl.depthMask(true); gl.disableVertexAttribArray(FA.aCol); gl.disableVertexAttribArray(FA.aSize);

    for (const s of sites) { // labels are real buttons, kept above their buildings
      const el = pins[s.id]; if (!el) continue;
      const p = screen(s.cx + 0.5, s.cy + 0.5, s.zTop + 1.8), off = !p || p[0] < 30 || p[0] > vw - 30 || p[1] < 70 || p[1] > vh - 40;
      if (p) el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
      if (el.dataset.off !== String(off)) { el.dataset.off = off; el.tabIndex = off ? -1 : 0; }
    }
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const walking = walk(dt);
    if (!reduce) {
      T += dt; const f = 1 - Math.exp(-dt * 4.2);
      for (const k of ['x', 'y', 'z', 'pitch', 'dist', 'sx', 'sy']) cam[k] += (tgt[k] - cam[k]) * f;
      cam.yaw += (tgt.yaw - cam.yaw) * f;
      const idle = now > idleAt && !byId[focus] ? 1 : 0; sway += ((idle ? Math.sin(T * 0.22) * 0.16 : 0) - sway) * (1 - Math.exp(-dt * 1.2));
      draw(T);
    } else { if (walking) { Object.assign(cam, tgt); dirty = true; } sway = 0; if (dirty) { dirty = false; draw(T); } }
    requestAnimationFrame(loop);
  }
  resize(); canvas.style.cursor = 'grab'; requestAnimationFrame(loop);

  return {
    is3d: true,
    go(where, ins, instant) { focus = where; if (ins) inset = ins; snap = !!instant; idleAt = performance.now() + 2500; aim(); },
    light(id) { lit = id; dirty = true; },
    motion(on) { reduce = !on; dirty = true; last = performance.now(); },
    quality(q) { if (q === quality) return; quality = q; remesh(); resize(); },
    pause() { running = false; keys.clear(); },
    resume() { if (lost) return; const was = running; running = true; last = performance.now(); snap = true; resize(); if (!was) requestAnimationFrame(loop); },
    resize,
    debug: () => ({ count, lights: lights.length, cam: { ...cam }, tgt: { ...tgt }, quality, dpr, pick, screen }),
  };
}
