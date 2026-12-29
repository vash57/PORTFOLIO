// DEV.OS music: four original ambient pieces, synthesised live with the Web Audio API.
// There are no audio files, so nothing to license and nothing to download. Sound only ever starts from a visitor's click.
export const TRACKS = [
  { name: 'First Light', mood: 'Calm morning', bpm: 66, lead: 'triangle', dens: 0.42, seed: 11,
    chords: [[36, 55, 64, 67], [33, 52, 60, 64], [41, 53, 57, 60], [43, 50, 59, 62]], scale: [60, 62, 64, 67, 69, 72, 74, 76] },
  { name: 'Lantern Walk', mood: 'Exploration', bpm: 78, lead: 'sine', dens: 0.5, seed: 23,
    chords: [[38, 57, 65, 72], [43, 55, 59, 62], [45, 52, 60, 64], [38, 57, 65, 69]], scale: [62, 64, 65, 67, 69, 71, 72, 74, 76] },
  { name: 'Cloud Drift', mood: 'Floating', bpm: 52, lead: 'sine', dens: 0.24, seed: 37,
    chords: [[41, 57, 60, 64], [43, 59, 62, 64], [45, 57, 60, 64], [41, 55, 60, 65]], scale: [65, 67, 69, 71, 72, 76, 77, 79] },
  { name: 'Night Workshop', mood: 'Late-night focus', bpm: 70, lead: 'triangle', dens: 0.36, seed: 51,
    chords: [[33, 52, 60, 64], [41, 53, 57, 60], [36, 55, 64, 67], [43, 50, 59, 62]], scale: [57, 60, 62, 64, 67, 69, 72] },
];
const BARS = 36, FADE = 1.6;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function createMusic(onChange) {
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem('devos-music')) || {}; } catch (e) { return {}; } })();
  const st = { playing: false, index: saved.index || 0, volume: saved.volume == null ? 0.6 : saved.volume, muted: !!saved.muted, wanted: !!saved.on, supported: !!(window.AudioContext || window.webkitAudioContext) };
  let ctx = null, master = null, send = null, cur = null, timer = null;
  const save = () => { try { sessionStorage.setItem('devos-music', JSON.stringify({ on: st.playing || st.wanted, index: st.index, volume: st.volume, muted: st.muted })); } catch (e) { /* private mode */ } };
  const emit = () => { save(); onChange && onChange(st); };
  const level = () => st.muted ? 0 : st.volume * st.volume * 0.9;

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0; master.connect(comp);
    const delay = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(); // a soft echo for space
    delay.delayTime.value = 0.42; fb.gain.value = 0.36; lp.type = 'lowpass'; lp.frequency.value = 1700;
    send = ctx.createGain(); send.gain.value = 0.5; send.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(master);
  }
  function voice(out, midi, t, dur, type, peak, attack, echo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz(midi);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); if (echo) g.connect(send);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function bar(p) {
    const T = TRACKS[p.i], beat = 60 / T.bpm, len = beat * 4, t = p.next, ch = T.chords[p.bar % T.chords.length];
    voice(p.out, ch[0], t, len * 0.95, 'sine', 0.11, 0.06);
    for (const n of ch.slice(1)) { voice(p.out, n, t, len + 1.4, 'sine', 0.045, 1.1); voice(p.out, n + 0.06, t, len + 1.4, 'triangle', 0.016, 1.4); }
    if (p.bar % 8 !== 7) for (let k = 0; k < 8; k++) { // a wandering melody, resting on every eighth bar
      if (p.rand() > T.dens) continue;
      p.at = Math.max(0, Math.min(T.scale.length - 1, p.at + Math.round((p.rand() - 0.5) * 4)));
      voice(p.out, T.scale[p.at], t + k * beat / 2, 1.7, T.lead, 0.06, 0.012, true);
    }
    p.next += len; p.bar++;
  }
  function tick() {
    if (!cur || !st.playing) return;
    while (cur.next < ctx.currentTime + 1.4) { if (cur.bar >= BARS) return start((st.index + 1) % TRACKS.length); bar(cur); }
  }
  function start(i) {
    st.index = i;
    if (cur) { const old = cur.out; old.gain.cancelScheduledValues(ctx.currentTime); old.gain.setTargetAtTime(0, ctx.currentTime, FADE / 4); setTimeout(() => old.disconnect(), FADE * 3000); }
    const out = ctx.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(1, ctx.currentTime, FADE / 4); out.connect(master);
    cur = { i, out, bar: 0, next: ctx.currentTime + 0.12, rand: rng(TRACKS[i].seed), at: 3 };
    tick(); emit();
  }
  async function play() {
    if (!st.supported) return;
    try {
      if (!ctx) setup();
      if (ctx.state !== 'running') await ctx.resume();
      st.playing = true; st.wanted = false;
      master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(level(), ctx.currentTime, 0.25);
      if (!cur) start(st.index); else { cur.next = ctx.currentTime + 0.12; tick(); emit(); }
      clearInterval(timer); timer = setInterval(tick, 250);
    } catch (e) { st.supported = false; st.playing = false; emit(); }
  }
  function pause() {
    if (!ctx) return;
    st.playing = false; clearInterval(timer);
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    setTimeout(() => { if (!st.playing && ctx.state === 'running') ctx.suspend(); }, 500);
    emit();
  }
  const jump = i => { st.index = (i + TRACKS.length) % TRACKS.length; if (st.playing) start(st.index); else { if (cur) { cur.out.disconnect(); cur = null; } emit(); } };
  const applyLevel = () => { if (ctx && st.playing) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.05); emit(); };

  return {
    state: st,
    audio: () => ctx ? { state: ctx.state, time: ctx.currentTime, level: master.gain.value } : null,
    toggle: () => st.playing ? pause() : play(),
    play, pause,
    next: () => jump(st.index + 1), prev: () => jump(st.index - 1), select: i => { jump(i); if (!st.playing) play(); },
    volume: v => { st.volume = Math.max(0, Math.min(1, v)); if (st.volume > 0) st.muted = false; applyLevel(); },
    mute: () => { st.muted = !st.muted; applyLevel(); },
  };
}
