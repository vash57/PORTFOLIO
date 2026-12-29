// The in-app document viewer: every certificate opens here, never in another tab.
// Certificates are stored as page images (PDFs were converted page by page), so one viewer handles both.
export function createViewer(dlg, CERTS) {
  const q = s => dlg.querySelector(s);
  const stage = q('.v-stage'), img = q('.v-img'), status = q('.v-status'), zoomLabel = q('.v-zoom'), pageLabel = q('.v-page'), pager = q('.v-pager');
  let cert = null, page = 0, zoom = 1, tx = 0, ty = 0, rot = 0, trigger = null, loaded = false;

  function layout() {
    if (!loaded) return;
    const r = stage.getBoundingClientRect(), side = rot % 180 !== 0, w = side ? img.naturalHeight : img.naturalWidth, h = side ? img.naturalWidth : img.naturalHeight;
    const fit = Math.min((r.width - 24) / w, (r.height - 24) / h), s = fit * zoom;
    const mx = Math.max(0, (w * s - r.width) / 2 + 12), my = Math.max(0, (h * s - r.height) / 2 + 12);
    tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
    img.style.transform = `translate(-50%,-50%) translate(${tx}px,${ty}px) rotate(${rot}deg) scale(${s})`;
    zoomLabel.textContent = Math.round(zoom * 100) + '%';
    stage.classList.toggle('can-pan', zoom > 1);
  }
  const setZoom = (z, keep) => { zoom = Math.max(1, Math.min(6, z)); if (zoom === 1 && !keep) { tx = ty = 0; } layout(); };
  const say = (text, kind) => { status.hidden = !text; status.className = 'v-status ' + (kind || ''); status.firstElementChild.textContent = text || ''; q('.v-retry').hidden = kind !== 'err'; };

  function load() {
    loaded = false; img.style.visibility = 'hidden'; zoom = 1; tx = ty = 0; rot = 0;
    say('Loading certificate…', 'busy');
    pageLabel.textContent = `${page + 1} / ${cert.pages.length}`; pager.hidden = cert.pages.length < 2;
    q('.v-prev').disabled = page === 0; q('.v-next').disabled = page === cert.pages.length - 1;
    const src = cert.pages[page];
    img.onload = () => { if (!img.src.endsWith(src)) return; loaded = true; say(''); img.style.visibility = ''; layout(); };
    img.onerror = () => { if (!img.src.endsWith(src)) return; say('This certificate could not be loaded. Check your connection and try again.', 'err'); };
    img.alt = `${cert.title}, ${cert.issuer}` + (cert.pages.length > 1 ? `, page ${page + 1}` : '');
    img.removeAttribute('src'); img.src = src;
  }
  function open(id, from) {
    cert = CERTS[id]; trigger = from || document.activeElement;
    q('.v-title').textContent = cert ? cert.title : 'Certificate'; q('.v-issuer').textContent = cert ? cert.issuer : '';
    if (dlg.showModal && !dlg.open) dlg.showModal(); else dlg.setAttribute('open', '');
    if (!cert) { pager.hidden = true; loaded = false; img.style.visibility = 'hidden'; return say('This certificate is not available yet.', 'err'); }
    page = 0; load();
  }
  function close() { if (document.fullscreenElement) document.exitFullscreen(); if (dlg.open && dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  dlg.addEventListener('close', () => { if (dlg.open) return; // already reopened on another certificate
    img.removeAttribute('src'); if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true }); });

  q('.v-close').onclick = close;
  q('.v-in').onclick = () => setZoom(zoom * 1.4, true);
  q('.v-out').onclick = () => setZoom(zoom / 1.4);
  q('.v-fit').onclick = () => { rot = rot; setZoom(1); };
  q('.v-rot').onclick = () => { rot = (rot + 90) % 360; tx = ty = 0; layout(); };
  q('.v-prev').onclick = () => { if (page > 0) { page--; load(); } };
  q('.v-next').onclick = () => { if (cert && page < cert.pages.length - 1) { page++; load(); } };
  q('.v-retry').onclick = () => cert && load();
  const fs = q('.v-full');
  if (!dlg.requestFullscreen) fs.hidden = true;
  fs.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else dlg.requestFullscreen().catch(() => { fs.hidden = true; }); };
  document.addEventListener('fullscreenchange', () => { fs.setAttribute('aria-pressed', String(!!document.fullscreenElement)); requestAnimationFrame(layout); });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.addEventListener('keydown', e => {
    if (e.key === '+' || e.key === '=') setZoom(zoom * 1.4, true); else if (e.key === '-') setZoom(zoom / 1.4); else if (e.key === '0') setZoom(1);
    else if (e.key === 'ArrowRight') q('.v-next').click(); else if (e.key === 'ArrowLeft') q('.v-prev').click(); else if (e.key.toLowerCase() === 'f' && !fs.hidden) fs.click();
  });

  // drag to move, wheel or pinch to zoom, double-click to jump in and out
  const pts = new Map(); let pinch = 0;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  stage.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setZoom(zoom * d / pinch, true); pinch = d; return; }
    if (zoom > 1) { tx += dx; ty += dy; layout(); }
  });
  const up = e => { pts.delete(e.pointerId); pinch = 0; };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.0016), true); }, { passive: false });
  stage.addEventListener('dblclick', () => setZoom(zoom > 1 ? 1 : 2.5, true));
  addEventListener('resize', layout);

  return { open, close, get isOpen() { return dlg.hasAttribute('open'); } };
}
