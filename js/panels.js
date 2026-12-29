// What each place shows when you open it. Everything is built from data.js.
import * as D from './data.js';
import { diorama } from './world.js';

export const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) n.append(c);
  return n;
};
const ext = (href, text, cls = 'btn') => el('a', { href, class: cls, target: '_blank', rel: 'noopener' }, text, el('span', { class: 'arr', 'aria-hidden': 'true' }, ' ↗'));
const go = (route, text, cls = 'btn') => el('a', { href: '#' + route, class: cls }, text);
// main.js plugs the certificate viewer in here
export const handlers = { cert() {} };
const view = (id, label = 'View certificate', cls = 'link') => el('button', { class: cls, type: 'button', onclick: e => handlers.cert(id, e.currentTarget) }, label);
const h3 = t => el('h3', { class: 'sec' }, t);

const shade = (hex, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
export const cube = hex => {
  const s = el('span', { class: 'cube', 'aria-hidden': 'true' });
  s.innerHTML = `<svg viewBox="0 0 20 20"><path d="M10 1.5 18 6 10 10.5 2 6z" fill="${hex}"/><path d="M2 6l8 4.5v8L2 14z" fill="${shade(hex, 0.78)}"/><path d="M18 6l-8 4.5v8l8-4.5z" fill="${shade(hex, 0.58)}"/></svg>`;
  return s;
};
export const art = (id, U = 13) => {
  const box = el('div', { class: 'art' });
  try { const c = diorama(id, U), copy = el('canvas', { width: c.width, height: c.height, role: 'img', 'aria-label': 'Voxel model of this place' }); copy.getContext('2d').drawImage(c, 0, 0); box.append(copy); } catch (e) { box.classList.add('art-off'); }
  return box;
};
const TRACK_COL = { fs: '#7fc46b', ml: '#8fd3ff', da: '#f6c453', ai: '#c9a8ff' };
export const chip = t => el('span', { class: 'track', style: `--c:${TRACK_COL[t]}` }, D.TRACKS[t]);

const PANELS = {
  about: () => ({
    kicker: 'Spawn House', title: 'About me',
    body: [
      art('about'),
      el('p', { class: 'lead' }, D.PROFILE.about[0]),
      D.PROFILE.about.slice(1).map(t => el('p', {}, t)),
      h3('Quick facts'),
      el('dl', { class: 'facts' }, D.PROFILE.facts.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v)))),
      el('div', { class: 'row' }, go('projects', 'See what I built', 'btn pri'), go('contact', 'Get in touch'), ext(D.PROFILE.resume, 'Résumé')),
    ],
  }),
  skills: () => ({
    kicker: 'Coding Tower', title: 'Skills inventory',
    body: [
      art('skills'),
      el('p', { class: 'lead' }, 'Every block here is a tool I have used in a real project, not a wish list.'),
      D.SKILLS.map(g => [h3(g.group), el('ul', { class: 'inv' }, g.items.map(([n, c]) => el('li', {}, cube(c), el('span', {}, n))))]),
    ],
  }),
  journey: () => ({
    kicker: 'Achievement Hall', title: 'Journey so far',
    body: [
      art('journey'),
      el('p', { class: 'lead' }, 'Six podium finishes at inter-college technical events, two internships, and the write-ups along the way.'),
      h3('Trophy hall'),
      el('ul', { class: 'pods' }, D.PODIUMS.map(([rank, name, event, cert]) => el('li', {},
        cube(['', '#f2c14e', '#cfd3da', '#c98a4b'][rank]),
        el('div', {}, el('b', {}, name), el('small', {}, `${['', '1st', '2nd', '3rd'][rank]} prize · ${event}`)),
        view(cert)))),
      el('p', { class: 'note' }, 'Also: Smart India Hackathon internal round runner-up with EcoLearn. ', view('sih-ecolearn')),
      h3('Internships'),
      D.INTERNSHIPS.map(i => el('div', { class: 'card' }, el('b', {}, `${i.role} · ${i.org}`), el('small', {}, i.span), el('p', {}, i.what), el('div', { class: 'row' }, view(i.cert), ext(i.code, 'Code', 'link')))),
      h3('Field notes'),
      el('p', {}, 'I write up what I build on DEV.'),
      el('ul', { class: 'notes' }, D.NOTES.map(([d, t, u]) => el('li', {}, el('time', {}, d), ext(u, t, 'link')))),
    ],
  }),
  education: () => ({
    kicker: 'Knowledge Library', title: 'Education',
    body: [
      art('education'),
      el('ol', { class: 'time' }, D.EDUCATION.map(e => el('li', {}, el('span', { class: 'score' }, e.score), el('b', {}, e.what), el('small', {}, `${e.where} · ${e.when}`)))),
      h3('Certifications'),
      el('ul', { class: 'notes' }, D.CERTS.map(([n, id, url]) => el('li', {}, el('span', {}, n), id ? view(id) : ext(url, 'Badge profile', 'link')))),
    ],
  }),
  contact: () => {
    const copy = el('button', { class: 'btn', type: 'button', onclick: async () => {
      try { await navigator.clipboard.writeText(D.PROFILE.email); copy.textContent = 'Copied'; } catch (e) { copy.textContent = 'Select and copy it above'; }
      setTimeout(() => { copy.textContent = 'Copy address'; }, 1800);
    } }, 'Copy address');
    return {
      kicker: 'Communication Hub', title: 'Say hello',
      body: [
        art('contact'),
        el('p', { class: 'lead' }, 'Internships, hackathon teams, freelance builds or just a good problem. Email is the fastest way to reach me.'),
        el('a', { class: 'mail', href: `mailto:${D.PROFILE.email}?subject=${encodeURIComponent('Hello Dev, I saw your portfolio')}` }, D.PROFILE.email),
        el('div', { class: 'row' }, copy, ext(D.PROFILE.resume, 'Résumé')),
        h3('Find me elsewhere'),
        el('div', { class: 'row' }, D.LINKS.map(([n, u]) => ext(u, n))),
        el('p', { class: 'note' }, `Based in ${D.PROFILE.location}.`),
      ],
    };
  },
};

export function project(key) {
  const i = D.PROJECTS.findIndex(p => p.key === key), p = D.PROJECTS[i], n = D.PROJECTS.length;
  const prev = D.PROJECTS[(i + n - 1) % n], next = D.PROJECTS[(i + 1) % n];
  return {
    kicker: `Project ${i + 1} of ${n} · ${p.building}`, title: p.name, back: 'projects',
    body: [
      art(key),
      el('div', { class: 'row' }, chip(p.track)),
      el('p', { class: 'lead' }, p.one),
      h3('Key features'), el('ul', { class: 'feat' }, p.features.map(f => el('li', {}, f))),
      h3('Built with'), el('div', { class: 'row' }, p.stack.map(s => el('span', { class: 'tech' }, s))),
      el('div', { class: 'row links' },
        p.demo && ext(p.demo, p.demoLabel, 'btn pri'), p.repo && ext(p.repo, 'GitHub repository', p.demo ? 'btn' : 'btn pri'),
        p.post && ext(p.post, 'Write-up'), p.extra && view(p.extra[1], p.extra[0], 'btn')),
      !p.repo && el('p', { class: 'note' }, 'The source for this one is not in a public repository.'),
      el('div', { class: 'pager' }, go('project/' + prev.key, '← ' + prev.name, 'link'), go('project/' + next.key, next.name + ' →', 'link')),
    ],
  };
}

export const panelFor = (view, key, ctx) => view === 'project' ? project(key) : PANELS[view](ctx);
