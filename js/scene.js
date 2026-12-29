// The live view: camera, input, hover highlight, and every small animation drawn over the pre-rendered world.
import { render, sprite, proj } from './voxel.js';
import { HOME, ISLE } from './world.js';

export function createScene(canvas, world, pins, cb) {
  const ctx = canvas.getContext('2d');
  let reduce = document.documentElement.classList.contains('calm');
  const U = Math.min(innerWidth, innerHeight) < 720 ? 16 : 22;
  const R = render(world.grid, U);
  const W = (x, y, z) => { const p = proj(x, y, z, U); return [p[0] + R.ox, p[1] + R.oy]; };
  const sites = world.sites.map(s => ({ ...s, spr: sprite(world.grid, U, s.tag, R.ox, R.oy), pin: W(s.cx + 0.5, s.cy + 0.5, s.zTop + 1.6), mid: W(s.cx + 0.5, s.cy + 0.5, (s.z0 + s.zTop) / 2) }));
  const byId = Object.fromEntries(sites.map(s => [s.id, s]));
  const front = [...sites].sort((a, b) => (b.cx + b.cy) - (a.cx + a.cy));
  const fx = Object.fromEntries(Object.entries(world.fx).map(([k, v]) => [k, W(...v)]));
  const region = o => { const c = W(o.cx, o.cy, o.top + 3), r = Math.hypot(o.rx, o.ry); return { x: c[0], y: c[1], w: r * 2 * U + 2 * U, h: r * U + 19 * U }; };
  const REG = { home: region(HOME), isle: region(ISLE) };
  // neighbouring glowing blocks share one glow, so big lamps do not burn out
  const lights = []; for (const l of R.lights) if (!lights.some(o => Math.hypot(o.x - l.x, o.y - l.y) < U * 2.1)) lights.push(l);

  let vw = 1, vh = 1, dpr = 1, dirty = true, hover = null, lit = null, glowA = 0, last = performance.now(), T = 2;
  const cam = { x: REG.home.x, y: REG.home.y, k: 0.5, cx: 0, cy: 0 }, tgt = { ...cam };
  let inset = { l: 0, t: 0, r: 0, b: 0 }, focus = 'home', snap = true;

  function aim() {
    const aw = Math.max(120, vw - inset.l - inset.r), ah = Math.max(120, vh - inset.t - inset.b);
    const s = byId[focus], r = s ? { x: s.mid[0], y: s.mid[1] - U, w: 36 * U, h: 30 * U } : REG[focus] || REG.home;
    tgt.k = Math.max(0.22, Math.min(s ? 1.25 : 1.5, Math.min(aw / r.w, ah / r.h)));
    tgt.x = r.x; tgt.y = r.y; tgt.cx = inset.l + aw / 2; tgt.cy = inset.t + ah / 2;
    if (snap || reduce) Object.assign(cam, tgt);
    snap = false; dirty = true;
  }
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1); vw = canvas.clientWidth; vh = canvas.clientHeight;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr); aim();
  }
  const toWorld = (sx, sy) => [(sx - cam.cx) / cam.k + cam.x, (sy - cam.cy) / cam.k + cam.y];
  function pick(sx, sy) {
    const [wx, wy] = toWorld(sx, sy);
    for (const s of front) {
      const p = s.spr; if (!p || wx < p.x || wy < p.y || wx >= p.x + p.w || wy >= p.y + p.h) continue;
      if (p.ctx.getImageData((wx - p.x) | 0, (wy - p.y) | 0, 1, 1).data[3] > 20) return s.id;
    }
    return null;
  }

  // ---------- input: drag to look around, wheel or pinch to zoom, click to open ----------
  const pts = new Map(); let moved = 0, pinch = 0;
  const clampCam = () => { tgt.x = Math.max(0, Math.min(R.canvas.width, tgt.x)); tgt.y = Math.max(0, Math.min(R.canvas.height, tgt.y)); tgt.k = Math.max(0.22, Math.min(2.2, tgt.k)); };
  function zoomAt(sx, sy, f) {
    const [wx, wy] = toWorld(sx, sy), k = Math.max(0.22, Math.min(2.2, tgt.k * f));
    tgt.k = k; tgt.x = wx - (sx - tgt.cx) / k; tgt.y = wy - (sy - tgt.cy) / k; clampCam();
    cam.k = tgt.k; cam.x = tgt.x; cam.y = tgt.y; dirty = true;
  }
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) { const id = pick(e.offsetX, e.offsetY); if (id !== hover) { hover = id; canvas.style.cursor = id ? 'pointer' : 'grab'; cb.onHover && cb.onHover(id); dirty = true; } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch);
      pinch = d; moved = 99; return;
    }
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 6) { tgt.x -= dx / cam.k; tgt.y -= dy / cam.k; clampCam(); cam.x = tgt.x; cam.y = tgt.y; dirty = true; canvas.style.cursor = 'grabbing'; }
  });
  const up = e => {
    const had = pts.delete(e.pointerId); pinch = 0; canvas.style.cursor = hover ? 'pointer' : 'grab';
    if (had && e.type === 'pointerup' && moved <= 6 && pts.size === 0) { const r = canvas.getBoundingClientRect(), id = pick(e.clientX - r.left, e.clientY - r.top); if (id) cb.onPick(id); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0014)); }, { passive: false });
  addEventListener('resize', () => running && resize());

  // ---------- pre-made bits for the animated layer ----------
  const glows = {};
  const glow = c => {
    if (glows[c]) return glows[c];
    const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    const rgb = `${(c >> 16) & 255},${(c >> 8) & 255},${c & 255}`;
    gr.addColorStop(0, `rgba(${rgb},.55)`); gr.addColorStop(0.4, `rgba(${rgb},.16)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (glows[c] = k);
  };
  const rnd = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const stars = Array.from({ length: 80 }, (_, i) => ({ x: rnd(i, 1), y: rnd(i, 2) * 0.62, s: 1 + (rnd(i, 3) > 0.8), p: rnd(i, 4) * 6 }));
  const clouds = Array.from({ length: 9 }, (_, i) => ({ x: rnd(i, 5), y: 0.5 + rnd(i, 6) * 0.5, w: 140 + rnd(i, 7) * 220, v: 4 + rnd(i, 8) * 9, a: 0.07 + rnd(i, 9) * 0.1 }));
  const flies = Array.from({ length: 30 }, (_, i) => { const o = i % 2 ? ISLE : HOME, c = W(o.cx + (rnd(i, 10) - 0.5) * o.rx * 1.5, o.cy + (rnd(i, 11) - 0.5) * o.ry * 1.5, o.top + 2 + rnd(i, 12) * 6); return { x: c[0], y: c[1], p: rnd(i, 13) * 6 }; });

  function draw(t) {
    const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, vw, vh);
    // sky: stars, a square sun low on the horizon, and blocky clouds below the islands
    for (const s of stars) { c.globalAlpha = 0.35 + 0.45 * Math.sin(t * 1.3 + s.p) ** 2; c.fillStyle = '#fff4df'; c.fillRect((s.x * vw) | 0, (s.y * vh) | 0, s.s, s.s); }
    c.globalAlpha = 1;
    const sunX = vw * 0.9 - (cam.x - REG.home.x) * 0.03, sunY = vh * 0.6, sz = Math.max(46, Math.min(90, vw * 0.07));
    c.globalAlpha = 0.5; c.drawImage(glow(0xffcf9a), sunX - sz * 3, sunY - sz * 3, sz * 6, sz * 6);
    c.globalAlpha = 0.95; c.fillStyle = '#ffe1b0'; c.fillRect(sunX - sz / 2, sunY - sz / 2, sz, sz);
    c.fillStyle = '#fff1d6'; c.fillRect(sunX - sz / 2 + sz * 0.14, sunY - sz / 2 + sz * 0.14, sz * 0.72, sz * 0.72);
    for (const cl of clouds) {
      const x = ((cl.x * (vw + 600) + t * cl.v - cam.x * 0.08) % (vw + 600) + vw + 600) % (vw + 600) - 300, y = cl.y * vh;
      c.globalAlpha = cl.a; c.fillStyle = '#ffd9cf';
      c.fillRect(x, y, cl.w, 18); c.fillRect(x + cl.w * 0.15, y - 14, cl.w * 0.55, 14); c.fillRect(x + cl.w * 0.3, y - 26, cl.w * 0.3, 12); c.fillRect(x - cl.w * 0.1, y + 18, cl.w * 0.8, 10);
    }
    c.globalAlpha = 1;

    // the world
    c.setTransform(dpr * cam.k, 0, 0, dpr * cam.k, dpr * (cam.cx - cam.x * cam.k), dpr * (cam.cy - cam.y * cam.k));
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (fx.falls) { // waterfall behind nothing: it leaves the island's front edge
      const [x, y] = fx.falls, gr = c.createLinearGradient(0, y, 0, y + U * 18);
      gr.addColorStop(0, 'rgba(120,200,240,.0)'); gr.addColorStop(0.04, 'rgba(96,180,232,.85)'); gr.addColorStop(1, 'rgba(200,235,255,0)');
      c.drawImage(R.canvas, 0, 0);
      c.fillStyle = gr; c.fillRect(x - U * 1.6, y, U * 1.3, U * 18);
      for (let i = 0; i < 9; i++) { const p = (t * 0.55 + i / 9) % 1; c.globalAlpha = (1 - p) * 0.8; c.fillStyle = '#eaf7ff'; c.fillRect(x - U * 1.4 + (i % 3) * U * 0.3, y + p * U * 17, U * 0.2, U * 0.9); }
      c.globalAlpha = 1;
    } else c.drawImage(R.canvas, 0, 0);

    const h = lit || hover; glowA += ((h ? 1 : 0) - glowA) * 0.2;
    if (h && byId[h] && byId[h].spr) { const p = byId[h].spr; c.globalAlpha = (reduce ? 1 : glowA) * (0.75 + 0.2 * Math.sin(t * 4)); c.drawImage(p.canvas, p.x, p.y); c.globalAlpha = 1; }

    c.globalCompositeOperation = 'lighter';
    for (const l of lights) { const s = U * (l.k === 3 ? 9 : l.k === 2 ? 6.5 : 4.4); c.globalAlpha = (l.k === 3 ? 0.9 : 0.5) + 0.14 * Math.sin(t * (l.k === 2 ? 9 : 2) + l.x); c.drawImage(glow(l.c), l.x - s / 2, l.y - s / 2, s, s); }
    if (fx.beam) { // lighthouse beam sweeping round
      const [x, y] = fx.beam; c.save(); c.translate(x, y); c.scale(1, 0.5); c.rotate(t * 0.45);
      for (const d of [0, Math.PI]) { const gr = c.createLinearGradient(0, 0, Math.cos(d) * U * 30, Math.sin(d) * U * 30); gr.addColorStop(0, 'rgba(255,240,184,.42)'); gr.addColorStop(1, 'rgba(255,240,184,0)'); c.fillStyle = gr; c.globalAlpha = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(d - 0.13) * U * 30, Math.sin(d - 0.13) * U * 30); c.lineTo(Math.cos(d + 0.13) * U * 30, Math.sin(d + 0.13) * U * 30); c.fill(); }
      c.restore();
    }
    for (const f of flies) { c.globalAlpha = 0.25 + 0.6 * Math.sin(t * 1.1 + f.p) ** 2; c.fillStyle = '#ffe9a0'; c.fillRect(f.x + Math.sin(t * 0.4 + f.p) * U * 2, f.y + Math.cos(t * 0.33 + f.p * 2) * U, U * 0.14, U * 0.14); }
    if (fx.fire) for (let i = 0; i < 6; i++) { const p = (t * 0.5 + i / 6) % 1; c.globalAlpha = (1 - p) * 0.9; c.fillStyle = '#ffb347'; c.fillRect(fx.fire[0] + Math.sin(i * 2.1 + p * 5) * U * 0.6, fx.fire[1] - p * U * 3.5, U * 0.16, U * 0.16); }
    if (fx.gate) for (let i = 0; i < 6; i++) { const a = t * 0.9 + i * 1.05; c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 2 + i); c.fillStyle = '#d9c2ff'; c.fillRect(fx.gate[0] + Math.cos(a) * U * 0.3 - Math.sin(a) * U * 1.1, fx.gate[1] + Math.cos(a) * U * 0.2 + Math.sin(a * 1.3) * U * 1.6, U * 0.16, U * 0.16); }
    c.globalCompositeOperation = 'source-over';
    if (fx.waves) for (let i = 0; i < 3; i++) { const p = (t * 0.35 + i / 3) % 1; c.globalAlpha = (1 - p) * 0.55; c.strokeStyle = '#ffb3a8'; c.lineWidth = U * 0.1; c.beginPath(); c.ellipse(fx.waves[0], fx.waves[1], p * U * 4.5, p * U * 2.2, 0, 0, Math.PI * 2); c.stroke(); }
    if (fx.smoke) for (let i = 0; i < 7; i++) { const p = (t * 0.16 + i / 7) % 1, s = U * (0.45 + p * 0.9); c.globalAlpha = (1 - p) * 0.5; c.fillStyle = '#e4dfea'; c.fillRect(fx.smoke[0] + Math.sin(p * 5 + i) * U * 0.5 + p * U * 2 - s / 2, fx.smoke[1] - p * U * 7 - s / 2, s, s); }
    if (fx.mill) { // windmill sails turning on the tower's front face
      c.globalAlpha = 1; c.lineCap = 'butt';
      for (let i = 0; i < 4; i++) { const a = t * 0.7 + i * Math.PI / 2, L = 3.7, ex = Math.cos(a) * U * L, ey = Math.cos(a) * U * L / 2 - Math.sin(a) * U * L; c.strokeStyle = '#6e4a2f'; c.lineWidth = U * 0.22; c.beginPath(); c.moveTo(fx.mill[0], fx.mill[1]); c.lineTo(fx.mill[0] + ex, fx.mill[1] + ey); c.stroke(); c.strokeStyle = '#efe4cc'; c.lineWidth = U * 0.7; c.beginPath(); c.moveTo(fx.mill[0] + ex * 0.28, fx.mill[1] + ey * 0.28); c.lineTo(fx.mill[0] + ex, fx.mill[1] + ey); c.stroke(); }
      c.fillStyle = '#4d3423'; c.fillRect(fx.mill[0] - U * 0.25, fx.mill[1] - U * 0.25, U * 0.5, U * 0.5);
    }
    c.globalAlpha = 1;

    // labels are real buttons, kept above their buildings
    for (const s of sites) {
      const el = pins[s.id]; if (!el) continue;
      const x = (s.pin[0] - cam.x) * cam.k + cam.cx, y = (s.pin[1] - cam.y) * cam.k + cam.cy, off = x < 30 || x > vw - 30 || y < 70 || y > vh - 40;
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      if (el.dataset.off !== String(off)) { el.dataset.off = off; el.tabIndex = off ? -1 : 0; }
    }
  }

  let running = true;
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduce) {
      T += dt; const f = 1 - Math.exp(-dt * 4.2);
      for (const k of ['x', 'y', 'k', 'cx', 'cy']) cam[k] += (tgt[k] - cam[k]) * f;
      draw(T);
    } else if (dirty) { dirty = false; draw(T); }
    requestAnimationFrame(loop);
  }
  resize(); canvas.style.cursor = 'grab'; requestAnimationFrame(loop);

  return {
    go(where, ins, instant) { focus = where; if (ins) inset = ins; snap = !!instant; aim(); },
    light(id) { lit = id; dirty = true; },
    motion(on) { reduce = !on; dirty = true; last = performance.now(); },
    pause() { running = false; },
    resume() { const was = running; running = true; last = performance.now(); snap = true; resize(); if (!was) requestAnimationFrame(loop); },
    resize,
  };
}
