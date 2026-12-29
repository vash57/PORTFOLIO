// The optional shell: the same portfolio, as commands.
import * as D from './data.js';

export function createShell(root, api) {
  const out = root.querySelector('.sh-out'), form = root.querySelector('form'), input = root.querySelector('input'), sug = root.querySelector('.sh-sug');
  const hist = []; let hi = 0;

  const k = t => ({ t, c: 'k' }), g = t => ({ t, c: 'g' }), m = t => ({ t, c: 'm' }), a = (t, href) => ({ t, href }), r = (cmd, t = cmd) => ({ t, cmd });
  function line(...segs) {
    const d = document.createElement('div'); d.className = 'ln';
    for (const s of segs) {
      if (typeof s === 'string') { d.append(s); continue; }
      let n;
      if (s.href) { n = document.createElement('a'); n.href = s.href; if (!s.href.startsWith('#')) { n.target = '_blank'; n.rel = 'noopener'; } }
      else if (s.cmd) { n = document.createElement('button'); n.type = 'button'; n.className = 'run'; n.dataset.cmd = s.cmd; }
      else { n = document.createElement('span'); n.className = s.c; }
      n.textContent = s.t; d.append(n);
    }
    out.append(d); return d;
  }
  const gap = () => line('');
  const head = t => line({ t: t.toUpperCase(), c: 'h' });
  const pad = (s, n) => s + ' '.repeat(Math.max(1, n - s.length));

  const findProject = q => {
    q = (q || '').toLowerCase().trim(); if (!q) return null;
    const n = parseInt(q, 10); if (String(n) === q && D.PROJECTS[n - 1]) return D.PROJECTS[n - 1];
    return D.PROJECTS.find(p => p.key === q) || D.PROJECTS.find(p => p.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes(q.replace(/[^a-z0-9]/g, '')));
  };
  const showProject = p => {
    head(p.name); line(m(D.TRACKS[p.track] + ' · ' + p.building)); line(p.one); gap();
    p.features.forEach(f => line(g('  + '), f));
    line(k('  stack  '), p.stack.join(', '));
    if (p.demo) line(k('  demo   '), a(p.demo, p.demo));
    if (p.repo) line(k('  repo   '), a(p.repo, p.repo));
    if (p.post) line(k('  post   '), a(p.post, p.post));
    line(m('  See it in the world: '), r('open ' + p.key));
  };

  const CMDS = {
    help: ['list every command', () => {
      head('Commands');
      for (const [name, [desc]] of Object.entries(CMDS)) if (desc) line('  ', r(name, pad(name, 12)), m(desc));
      gap(); line(m('Tab completes, ↑ ↓ recall, and every green word is clickable.'));
      line(m('Not a terminal person? '), r('world'), m(' takes you back to the visual world.'));
    }],
    about: ['who I am', () => { head(D.PROFILE.name); line(g(D.PROFILE.role)); gap(); D.PROFILE.about.forEach(t => line(t)); gap(); D.PROFILE.facts.forEach(([a1, b]) => line(k(pad('  ' + a1.toLowerCase(), 12)), b)); }],
    skills: ['my inventory (try: skills data)', arg => {
      const q = (arg || '').toLowerCase(), groups = D.SKILLS.filter(s => !q || s.group.toLowerCase().includes(q));
      if (!groups.length) return line('No group matches "' + arg + '". Groups: ', m(D.SKILLS.map(s => s.group).join(', ')));
      head('Inventory'); groups.forEach(s => line(k(pad('  ' + s.group, 26)), s.items.map(i => i[0]).join(' · ')));
    }],
    projects: ['all 11 builds', () => {
      head('Projects');
      D.PROJECTS.forEach((p, i) => line(m(pad('  ' + String(i + 1).padStart(2, '0'), 6)), r('project ' + (i + 1), innerWidth > 600 ? pad(p.name, 28) : p.name), innerWidth > 600 ? m(D.TRACKS[p.track]) : ''));
      gap(); line(m('Details: '), r('project 1'), m('  ·  fly there: '), r('open 1'));
    }],
    project: ['details of one build (project 3, project xray)', arg => {
      const p = findProject(arg); if (p) return showProject(p);
      line(arg ? `No project matches "${arg}". ` : 'Which one? ', m('Try '), r('projects'), m(' to see the list.'));
    }],
    journey: ['prizes, internships and write-ups', () => {
      head('Trophy hall'); D.PODIUMS.forEach(([rk, n, e, c]) => line(k('  ' + ['', '1st', '2nd', '3rd'][rk] + '  '), pad(n, 22), m(pad(e, 28)), r('cert ' + c, 'view')));
      gap(); head('Internships'); D.INTERNSHIPS.forEach(i => { line(g('  ' + i.role), ' · ' + i.org + ' ', m('(' + i.span + ')')); line('    ' + i.what); });
      gap(); head('Field notes'); D.NOTES.forEach(([d, t, u]) => line(m('  ' + d + '  '), a(t, u)));
    }],
    education: ['where I studied', () => { head('Education'); D.EDUCATION.forEach(e => { line(k(pad('  ' + e.score, 14)), e.what); line(m('              ' + e.where + ' · ' + e.when)); }); }],
    certs: ['every certificate (opens inside DEV.OS)', () => {
      head('Certificates'); CERT_IDS.forEach((id, i) => line(m(pad('  ' + String(i + 1).padStart(2, '0'), 6)), r('cert ' + (i + 1), D.CERTIFICATES[id].title), m('  ' + D.CERTIFICATES[id].issuer)));
      gap(); line(m('Open one with '), r('cert 1'), m('. Google Cloud badges live on '), a('Credly', D.CERTS.find(c => !c[1])[2]), m('.'));
    }],
    cert: ['open one certificate (cert 3)', arg => {
      const q = (arg || '').trim().toLowerCase(), n = parseInt(q, 10), id = CERT_IDS[n - 1] || CERT_IDS.find(x => x === q) || (q && CERT_IDS.find(x => D.CERTIFICATES[x].title.toLowerCase().includes(q)));
      if (!id) return line(q ? `No certificate matches "${arg}". ` : 'Which one? ', m('See the list with '), r('certs'), m('.'));
      line('Opening ', g(D.CERTIFICATES[id].title), ' …'); api.cert(id);
    }],
    contact: ['how to reach me', () => {
      head('Contact'); line(k('  email   '), a(D.PROFILE.email, 'mailto:' + D.PROFILE.email)); D.LINKS.forEach(([n, u]) => line(k(pad('  ' + n.toLowerCase(), 10)), a(u, u)));
      line(k('  résumé  '), a(D.PROFILE.resume, D.PROFILE.resume));
    }],
    resume: ['open my résumé', () => { line('Opening ', a(D.PROFILE.resume, D.PROFILE.resume), ' in a new tab.'); window.open(D.PROFILE.resume, '_blank', 'noopener'); }],
    open: ['fly to a place or project in the world (open skills, open 3)', arg => {
      const q = (arg || '').toLowerCase().trim(), place = D.PLACES.find(p => p.id === q || p.label.toLowerCase() === q), p = !place && findProject(q);
      if (!place && !p && q !== 'home') return line(q ? `Nowhere called "${arg}". ` : 'Open what? ', m('Places: home, ' + D.PLACES.map(x => x.id).join(', ') + ', or a project number.'));
      line('Flying to ', g(place ? place.label : p ? p.name : 'home'), ' …'); api.go(place ? place.id : p ? 'project/' + p.key : '');
    }],
    world: ['leave the shell, back to the visual world', () => api.close()],
    clear: ['clear the screen', () => { out.textContent = ''; }],
    whoami: [null, () => line('visitor ', m('(and very welcome)'))],
    ls: [null, () => line(['about', 'skills', 'projects', 'journey', 'education', 'certs', 'contact'].map(x => x + '/').join('   '))],
    sudo: [null, () => line(g('Permission granted.'), ' The fastest route to hiring Dev is ', r('contact'), '.')],
  };
  const ALIAS = { '?': 'help', man: 'help', whois: 'about', bio: 'about', experience: 'journey', wins: 'journey', achievements: 'journey', notes: 'journey', blog: 'journey', school: 'education', edu: 'education', certifications: 'certs', certificates: 'certs', certificate: 'cert', view: 'cert', email: 'contact', social: 'contact', links: 'contact', cv: 'resume', goto: 'open', cd: 'open', cat: 'open', exit: 'world', quit: 'world', gui: 'world', visual: 'world', cls: 'clear', work: 'projects', hi: 'about', hello: 'about' };
  const CERT_IDS = Object.keys(D.CERTIFICATES);
  const names = Object.keys(CMDS);

  const lev = (s, t) => { const d = Array.from({ length: s.length + 1 }, (_, i) => [i]); for (let j = 1; j <= t.length; j++) d[0][j] = j; for (let i = 1; i <= s.length; i++) for (let j = 1; j <= t.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (s[i - 1] !== t[j - 1])); return d[s.length][t.length]; };

  function run(raw) {
    const text = raw.trim(); if (!text) return;
    const [cmd, ...rest] = text.split(/\s+/), name = cmd.toLowerCase(), arg = rest.join(' ');
    const known = CMDS[name] || CMDS[ALIAS[name]];
    line({ t: 'dev@voxel', c: 'p1' }, { t: ':~$ ', c: 'p2' }, { t: cmd, c: known ? 'ok' : 'bad' }, arg ? { t: ' ' + arg, c: 'arg' } : '');
    hist.push(text); hi = hist.length;
    if (known) { try { known[1](arg); } catch (e) { line({ t: 'Something went wrong running that command. Try ', c: 'bad' }, r('help'), '.'); } }
    else {
      const all = [...names, ...Object.keys(ALIAS)], best = all.map(n => [lev(name, n), n]).sort((x, y) => x[0] - y[0])[0];
      const near = all.find(n => n.startsWith(name)) || (best[0] <= 2 ? best[1] : null);
      line({ t: `"${cmd}" is not a command here. `, c: 'bad' }, near ? 'Did you mean ' : 'Try ', r(near ? (near + (arg ? ' ' + arg : '')) : 'help'), near ? '?' : ' to see what works.');
    }
    if (name !== 'clear' && ALIAS[name] !== 'clear') gap();
    out.scrollTop = out.scrollHeight;
  }

  function suggest() {
    const v = input.value.trim().toLowerCase(), list = v ? names.filter(n => n.startsWith(v) && n !== v).slice(0, 6) : ['help', 'about', 'skills', 'projects', 'journey', 'contact', 'world'];
    sug.textContent = '';
    for (const n of list) { const b = document.createElement('button'); b.type = 'button'; b.className = 'run'; b.dataset.cmd = n; b.textContent = n; sug.append(b); }
  }
  form.addEventListener('submit', e => { e.preventDefault(); run(input.value); input.value = ''; suggest(); });
  input.addEventListener('input', suggest);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); input.value = hist[hi]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; }
    else if (e.key === 'Tab' && input.value.trim()) { const v = input.value.trim().toLowerCase(), hit = names.find(n => n.startsWith(v)); if (hit) { e.preventDefault(); input.value = hit + ' '; suggest(); } }
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('.run'); if (b) { run(b.dataset.cmd); input.value = ''; suggest(); if (matchMedia('(pointer:fine)').matches) input.focus(); return; }
    if (e.target.closest('.sh-out') && !getSelection().toString() && !e.target.closest('a')) input.focus({ preventScroll: true });
  });

  line({ t: 'Welcome to the shell side of the world.', c: 'g' });
  line('Type a command, or tap one below. ', m('Start with '), r('help'), m('. Prefer clicking around? '), r('world'), m(' takes you back.'));
  gap(); suggest();
  return { run, focus: () => input.focus({ preventScroll: true }) };
}
