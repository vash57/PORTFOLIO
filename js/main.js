// Wires everything together: routes, the dock, the project rail, the panel, the shell and the world.
import * as D from './data.js';
import { buildWorld } from './world.js';
import { createScene } from './scene.js';
import { panelFor, el, cube, art, chip } from './panels.js';
import { createShell } from './shell.js';

const $ = s => document.querySelector(s);
const body = document.body, hero = $('#hero'), panel = $('#panel'), rail = $('#rail'), shellEl = $('#shell'), pinsEl = $('#pins'), lb = $('#lb');
const PLACE = Object.fromEntries(D.PLACES.map(p => [p.id, p])), PROJ = Object.fromEntries(D.PROJECTS.map(p => [p.key, p]));
const DOCK_COL = { home: '#e9dcc3', about: '#c79a63', skills: '#d9763c', projects: '#b48cff', journey: '#f2c14e', education: '#6f8fc9', contact: '#e0655a' };
let scene = null, lastWorldHash = '', shell = null, current = { view: 'home' };

// ---------- static UI ----------
$('#hero-role').textContent = D.PROFILE.role;
$('#hero-tag').textContent = D.PROFILE.tagline;
const dock = $('#dock');
[{ id: 'home', label: 'Home' }, ...D.PLACES].forEach(p => dock.append(el('a', { href: '#' + (p.id === 'home' ? '' : p.id), 'data-id': p.id, title: p.hint || 'Back to the start' }, cube(DOCK_COL[p.id]), el('span', {}, p.label))));

const pins = {};
const addPin = (id, text, n, cls) => {
  const b = el('button', { class: 'pin ' + cls, type: 'button', 'data-off': 'true', 'aria-label': 'Open ' + text, onclick: () => nav(PROJ[id] ? 'project/' + id : id),
    onmouseenter: () => scene && scene.light(id), onmouseleave: () => scene && scene.light(null), onfocus: () => scene && scene.light(id), onblur: () => scene && scene.light(null) },
    el('span', { class: 'pin-in' }, n && el('b', {}, n), el('i', {}, text)));
  pins[id] = b; pinsEl.append(b);
};
D.PLACES.forEach(p => addPin(p.id, p.label, null, 'place'));
D.PROJECTS.forEach((p, i) => addPin(p.key, p.name, String(i + 1), 'proj'));

const railList = $('#rail-list');
D.PROJECTS.forEach((p, i) => railList.append(el('a', { class: 'pcard', href: '#project/' + p.key, onmouseenter: () => scene && scene.light(p.key), onmouseleave: () => scene && scene.light(null), onfocus: () => scene && scene.light(p.key), onblur: () => scene && scene.light(null) },
  art(p.key, 7), el('span', { class: 'pc-t' }, el('small', {}, String(i + 1).padStart(2, '0')), el('b', {}, p.name), chip(p.track)))));

function lightbox(src, title) {
  $('#lb-img').src = src; $('#lb-img').alt = 'Certificate: ' + title; $('#lb-title').textContent = title;
  lb.showModal ? lb.showModal() : window.open(src, '_blank', 'noopener');
}
$('#lb-close').onclick = () => lb.close();
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

// ---------- routing ----------
const nav = route => { if (location.hash.replace(/^#/, '') === route) apply(); else location.hash = route; };
function parse() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  if (h === 'shell') return { view: 'shell' };
  if (h.startsWith('project/') && PROJ[h.slice(8)]) return { view: 'project', key: h.slice(8) };
  if (PLACE[h]) return { view: h };
  return { view: 'home' };
}
const mobile = () => innerWidth < 860;
function insets(mode) {
  const w = innerWidth, h = innerHeight;
  if (mode === 'home') return mobile() ? { l: 0, t: Math.min(h * 0.56, hero.getBoundingClientRect().bottom + 34), r: 0, b: 84 } : { l: Math.min(w * 0.42, 600), t: 70, r: 16, b: 96 };
  if (mode === 'projects') return { l: 0, t: 66, r: 0, b: (mobile() ? 78 : 86) + rail.offsetHeight };
  return mobile() ? { l: 0, t: 58, r: 0, b: h * 0.66 } : { l: 0, t: 70, r: panel.offsetWidth + 24, b: 92 };
}
const show = (node, on) => { node.classList.toggle('open', on); node.inert = !on; };

function apply(instant) {
  const r = parse(), isShell = r.view === 'shell';
  if (!isShell) { current = r; lastWorldHash = location.hash; }
  const v = current.view, mode = v === 'home' ? 'home' : v === 'projects' ? 'projects' : 'panel';
  body.dataset.view = isShell ? 'shell' : mode;
  show(hero, mode === 'home' && !isShell); show(rail, mode === 'projects' && !isShell); show(panel, mode === 'panel' && !isShell); show(shellEl, isShell);
  $('#m-world').setAttribute('aria-pressed', String(!isShell)); $('#m-shell').setAttribute('aria-pressed', String(isShell));
  const active = v === 'project' ? 'projects' : v;
  dock.querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', a.dataset.id === active));
  Object.entries(pins).forEach(([id, b]) => b.classList.toggle('on', id === (current.key || v)));

  if (mode === 'panel' && !isShell) {
    const p = panelFor(v, current.key, { lightbox });
    $('#p-kicker').textContent = p.kicker; $('#p-title').textContent = p.title;
    const back = $('#p-back'); back.href = '#' + (p.back || ''); back.textContent = p.back ? '← All projects' : '← World';
    $('#p-close').href = '#' + (p.back || '');
    const bodyEl = $('#p-body'); bodyEl.textContent = ''; bodyEl.append(...p.body.flat(Infinity).filter(Boolean)); bodyEl.scrollTop = 0;
    document.title = `${p.title} · ${D.PROFILE.name}`;
    if (!instant) $('#p-title').focus({ preventScroll: true });
  } else document.title = isShell ? `Shell · ${D.PROFILE.name}` : mode === 'projects' ? `Projects · ${D.PROFILE.name}` : `${D.PROFILE.name} · ${D.PROFILE.role}`;

  if (isShell) { if (!shell) shell = createShell(shellEl, { go: route => nav(route), close: () => nav(lastWorldHash.replace(/^#/, '')) }); if (matchMedia('(pointer:fine)').matches) shell.focus(); }
  if (scene) requestAnimationFrame(() => scene.go(mode === 'home' ? 'home' : mode === 'projects' ? 'isle' : (current.key || v), insets(mode), instant));
}
addEventListener('hashchange', () => apply());
addEventListener('resize', () => apply(true));
$('#m-world').onclick = () => nav(lastWorldHash.replace(/^#/, ''));
$('#m-shell').onclick = () => nav('shell');
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !lb.open) { const v = parse().view; if (v === 'shell') nav(lastWorldHash.replace(/^#/, '')); else if (v === 'project') nav('projects'); else if (v !== 'home') nav(''); }
  if (e.key === '`' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); nav(parse().view === 'shell' ? lastWorldHash.replace(/^#/, '') : 'shell'); }
});

// ---------- boot ----------
function boot() {
  try {
    const world = buildWorld();
    scene = createScene($('#world'), world, pins, { onPick: id => nav(PROJ[id] ? 'project/' + id : id), onHover: id => Object.entries(pins).forEach(([k, b]) => b.classList.toggle('hot', k === id)) });
    body.classList.add('ready');
  } catch (err) {
    console.error(err); body.classList.add('ready', 'no-world');
    $('#world-error').hidden = false;
  }
  apply(true);
  $('#loader').classList.add('gone'); setTimeout(() => $('#loader').remove(), 700);
}
(document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]) : Promise.resolve()).then(() => requestAnimationFrame(boot));
