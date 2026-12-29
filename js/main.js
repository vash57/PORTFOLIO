// Wires everything together: routes, the dock, the project rail, the panel, the shell and the world.
import * as D from './data.js';
import { buildWorld } from './world.js';
import { createScene } from './scene.js';
import { panelFor, el, cube, art, chip, handlers } from './panels.js';
import { createViewer } from './viewer.js';
import { createMusic, TRACKS } from './music.js';
import { createShell } from './shell.js';

const $ = s => document.querySelector(s);
const body = document.body, hero = $('#hero'), panel = $('#panel'), rail = $('#rail'), shellEl = $('#shell'), pinsEl = $('#pins');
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

// ---------- certificates open inside the site ----------
const viewer = createViewer($('#viewer'), D.CERTIFICATES);
handlers.cert = (id, from) => viewer.open(id, from);

// ---------- music ----------
const player = $('#player'), musicBtn = $('#m-music'), vol = $('#pl-vol');
const music = createMusic(st => {
  const t = TRACKS[st.index];
  $('#pl-name').textContent = t.name; $('#pl-mood').textContent = st.supported ? t.mood + (st.playing ? ' · playing' : st.wanted ? ' · tap play to resume' : ' · paused') : 'Audio is not available in this browser';
  $('#pl-play').textContent = st.playing ? '❚❚' : '▶'; $('#pl-play').setAttribute('aria-label', st.playing ? 'Pause music' : 'Play music');
  $('#pl-mute').textContent = st.muted ? 'Muted' : 'Mute'; $('#pl-mute').setAttribute('aria-pressed', String(st.muted));
  vol.value = Math.round(st.volume * 100); musicBtn.classList.toggle('playing', st.playing);
  player.querySelectorAll('.pl-list button').forEach((b, i) => b.toggleAttribute('aria-current', i === st.index));
});
window.devos = { music, viewer }; // handy for debugging from the console
const plList = player.querySelector('.pl-list');
TRACKS.forEach((t, i) => plList.append(el('li', {}, el('button', { type: 'button', onclick: () => music.select(i) }, el('b', {}, String(i + 1).padStart(2, '0')), el('span', {}, t.name), el('small', {}, t.mood)))));
const showPlayer = on => { player.hidden = !on; musicBtn.setAttribute('aria-expanded', String(on)); };
musicBtn.onclick = () => showPlayer(player.hidden);
$('#pl-close').onclick = () => { showPlayer(false); musicBtn.focus(); };
$('#pl-play').onclick = () => music.toggle(); $('#pl-next').onclick = () => music.next(); $('#pl-prev').onclick = () => music.prev(); $('#pl-mute').onclick = () => music.mute();
vol.oninput = () => music.volume(vol.value / 100);
music.volume(music.state.volume);
// music that was playing earlier in this visit picks up again on the first tap or key press after a reload
if (music.state.wanted) { const again = e => { removeEventListener('pointerdown', again); removeEventListener('keydown', again); if (music.state.wanted && !(e.target.closest && e.target.closest('#player'))) music.play(); }; addEventListener('pointerdown', again); addEventListener('keydown', again); }
addEventListener('pointerdown', e => { if (!player.hidden && !e.target.closest('#player, #m-music')) showPlayer(false); });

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
    const p = panelFor(v, current.key, {});
    $('#p-kicker').textContent = p.kicker; $('#p-title').textContent = p.title;
    const back = $('#p-back'); back.href = '#' + (p.back || ''); back.textContent = p.back ? '← All projects' : '← World';
    $('#p-close').href = '#' + (p.back || '');
    const bodyEl = $('#p-body'); bodyEl.textContent = ''; bodyEl.append(...p.body.flat(Infinity).filter(Boolean)); bodyEl.scrollTop = 0;
    document.title = `${p.title} · ${D.PROFILE.name}`;
    if (!instant) $('#p-title').focus({ preventScroll: true });
  } else document.title = isShell ? `Shell · ${D.PROFILE.name}` : mode === 'projects' ? `Projects · ${D.PROFILE.name}` : `${D.PROFILE.name} · ${D.PROFILE.role}`;

  if (isShell) { if (!shell) shell = createShell(shellEl, { go: route => nav(route), close: () => nav(lastWorldHash.replace(/^#/, '')), cert: id => viewer.open(id) }); if (matchMedia('(pointer:fine)').matches) shell.focus(); }
  if (scene) requestAnimationFrame(() => scene.go(mode === 'home' ? 'home' : mode === 'projects' ? 'isle' : (current.key || v), insets(mode), instant));
}
addEventListener('hashchange', () => apply());
addEventListener('resize', () => apply(true));
$('#m-world').onclick = () => nav(lastWorldHash.replace(/^#/, ''));
$('#m-shell').onclick = () => nav('shell');
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !viewer.isOpen) { if (!player.hidden) return showPlayer(false); const v = parse().view; if (v === 'shell') nav(lastWorldHash.replace(/^#/, '')); else if (v === 'project') nav('projects'); else if (v !== 'home') nav(''); }
  if (e.key === '`' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); nav(parse().view === 'shell' ? lastWorldHash.replace(/^#/, '') : 'shell'); }
});

// ---------- boot: the DEV.OS startup ----------
const bootEl = $('#loader'), root = document.documentElement, calm = () => root.classList.contains('calm');
// Animation follows the device's reduced-motion setting by default; the visitor can override it either way.
const motionBtn = $('#m-motion');
const syncMotion = () => { motionBtn.setAttribute('aria-pressed', String(!calm())); motionBtn.querySelector('b').textContent = calm() ? 'Motion off' : 'Motion on'; };
motionBtn.onclick = () => { const on = calm(); root.classList.toggle('calm', !on); try { localStorage.setItem('devos-motion', on ? 'on' : 'off'); } catch (e) { /* private mode */ } if (scene) scene.motion(on); syncMotion(); };
syncMotion();
const session = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
let audio = null, started = false;
function beep(freq, dur = 0.05, vol = 0.035) { // tiny square-wave tick; silent unless the visitor turned sound on
  if (!audio) return;
  try { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'square'; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur); } catch (e) { /* no audio */ }
}
function startWorld() {
  if (started) return; started = true;
  try {
    const world = buildWorld();
    scene = createScene($('#world'), world, pins, { onPick: id => nav(PROJ[id] ? 'project/' + id : id), onHover: id => Object.entries(pins).forEach(([k, b]) => b.classList.toggle('hot', k === id)) });
  } catch (err) { console.error(err); body.classList.add('no-world'); $('#world-error').hidden = false; }
}
function finish() {
  startWorld(); apply(true); body.classList.add('ready'); session.set('devos-intro', '1');
  bootEl.classList.add('gone'); setTimeout(() => bootEl.remove(), 900);
}
async function intro() {
  const log = $('#boot-log'), bar = $('#boot-bar'), waiters = new Set(); let skip = false;
  const wait = ms => new Promise(r => { if (skip) return r(); const done = () => { clearTimeout(t); waiters.delete(done); r(); }, t = setTimeout(done, ms); waiters.add(done); });
  $('#boot-skip').onclick = () => { skip = true; [...waiters].forEach(f => f()); };
  const snd = $('#boot-sound');
  snd.onclick = () => {
    if (audio) { audio.close(); audio = null; } else { try { audio = new (window.AudioContext || window.webkitAudioContext)(); beep(660, 0.08); } catch (e) { audio = null; } }
    snd.setAttribute('aria-pressed', String(!!audio)); snd.textContent = 'Sound: ' + (audio ? 'on' : 'off');
  };
  if (calm() || session.get('devos-intro')) { bar.style.setProperty('--p', 1); return finish(); } // returning in this session, or reduced motion: no show
  const LINES = ['Initializing DEV.OS', 'Loading digital environment', 'Preparing workspace', 'Loading developer profile', 'System ready'];
  log.textContent = '';
  for (let i = 0; i < LINES.length && !skip; i++) {
    const text = el('span', { class: 'bl-t' }), status = el('span', { class: 'bl-s' });
    log.append(el('div', { class: 'bl' }, text, status));
    for (let j = 3; j < LINES[i].length + 3; j += 3) { text.textContent = LINES[i].slice(0, j); await wait(16); } // typed in small bites so it stays quick
    beep(i === LINES.length - 1 ? 880 : 440);
    if (i === 1) { await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); startWorld(); } // the real work happens here, behind its own line
    status.textContent = i === LINES.length - 1 ? '' : 'ok';
    bar.style.setProperty('--p', (i + 1) / LINES.length);
    await wait(i === LINES.length - 1 ? 320 : 110);
  }
  if (!skip) beep(1320, 0.12);
  finish();
}
const fontsReady = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]) : Promise.resolve();
fontsReady.then(() => intro()).catch(err => { console.error(err); finish(); });
