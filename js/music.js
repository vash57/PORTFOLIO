// DEV.OS music: four original ambient pieces, synthesised live with the Web Audio API.
// There are no audio files, so nothing to license and nothing to download. Sound only ever starts from a visitor's click.
// Each piece is a warm pad, a soft bass, and a melody built from short phrases that repeat and answer each other,
// all played into a generated reverb so it sits in a room instead of sounding like bare beeps.
export const TRACKS = [
  { name: 'First Light', mood: 'Calm morning', bpm: 66, seed: 11, lead: 'bell', arp: 0, dens: 0.55, bright: 1500,
    chords: [[36, 55, 59, 62, 64], [33, 55, 59, 60, 64], [41, 52, 57, 60, 64], [43, 50, 57, 60, 62]], scale: [60, 62, 64, 67, 69, 72, 74, 76, 79] },
  { name: 'Lantern Walk', mood: 'Exploration', bpm: 80, seed: 23, lead: 'pluck', arp: 1, dens: 0.6, bright: 1700,
    chords: [[38, 53, 57, 60, 64], [43, 53, 57, 60, 62], [45, 52, 55, 60, 64], [38, 53, 57, 62, 65]], scale: [62, 65, 67, 69, 72, 74, 77, 79] },
  { name: 'Cloud Drift', mood: 'Floating', bpm: 54, seed: 37, lead: 'soft', arp: 0, dens: 0.4, bright: 1200,
    chords: [[41, 55, 57, 60, 64], [40, 55, 59, 60, 64], [38, 53, 57, 60, 64], [36, 55, 60, 62, 64]], scale: [64, 67, 69, 72, 74, 76, 79, 81] },
  { name: 'Night Workshop', mood: 'Late-night focus', bpm: 72, seed: 51, lead: 'bell', arp: 1, dens: 0.5, bright: 1300,
    chords: [[33, 52, 55, 59, 60], [41, 52, 57, 60, 64], [36, 52, 55, 59, 64], [40, 50, 55, 59, 62]], scale: [57, 60, 62, 64, 67, 69, 72, 74] },
];
const BARS = 36, FADE = 1.8;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const RHYTHMS = [[1, 0, 0, 1, 0, 0, 1, 0], [1, 0, 1, 0, 0, 1, 0, 0], [0, 0, 1, 0, 1, 0, 0, 1], [1, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, 0, 1, 0], [0, 1, 0, 1, 0, 0, 1, 0]];
const STEPS = [-2, -1, -1, 1, 1, 2, 0];
//           A  A  A  A' B  B  A  end, then the answer
const FORM = [0, 1, 0, 2, 3, 4, 0, 5, 0, 1, 3, 4, 0, 2, 0, 5];

// ---------- the shared sound path: dry + reverb + echo -> tone -> compressor ----------
function rig(ctx, dest) {
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.connect(dest);
  const boost = ctx.createGain(); boost.gain.value = 2.6; boost.connect(comp);
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 7200; tone.connect(boost);
  const master = ctx.createGain(); master.gain.value = 0; master.connect(tone);
  // a generated room: filtered noise that dies away over three and a half seconds
  const n = Math.floor(ctx.sampleRate * 3.5), buf = ctx.createBuffer(2, n, ctx.sampleRate), r = rng(7);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((r() * 2 - 1) * Math.pow(1 - t, 2.8) - lp) * 0.32; d[i] = lp * Math.min(1, i / (ctx.sampleRate * 0.012)); } }
  const room = ctx.createConvolver(); room.buffer = buf;
  const roomIn = ctx.createGain(), roomOut = ctx.createGain(); roomOut.gain.value = 1.5; roomIn.connect(room); room.connect(roomOut); roomOut.connect(master);
  const echo = ctx.createDelay(1.5), fb = ctx.createGain(), lp = ctx.createBiquadFilter(), echoIn = ctx.createGain();
  fb.gain.value = 0.34; lp.type = 'lowpass'; lp.frequency.value = 1900;
  echoIn.connect(echo); echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(master); lp.connect(roomIn);
  return { master, roomIn, echoIn, echo };
}
const panned = (ctx, to, x) => { if (!ctx.createStereoPanner) return to; const p = ctx.createStereoPanner(); p.pan.value = x; p.connect(to); return p; };
function tone(ctx, to, type, freq, t, peak, attack, decay, detune) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq; if (detune) o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  o.connect(g); g.connect(to); o.start(t); o.stop(t + attack + decay + 0.05);
}
const LEADS = {
  bell(ctx, to, f, t, v) { tone(ctx, to, 'sine', f, t, 0.085 * v, 0.008, 2.8); tone(ctx, to, 'sine', f * 2, t, 0.028 * v, 0.006, 1.7); tone(ctx, to, 'sine', f * 3.01, t, 0.011 * v, 0.004, 0.9); tone(ctx, to, 'sine', f * 4.2, t, 0.005 * v, 0.003, 0.4); },
  pluck(ctx, to, f, t, v) { tone(ctx, to, 'sine', f, t, 0.1 * v, 0.004, 1.5); tone(ctx, to, 'triangle', f, t, 0.03 * v, 0.004, 0.7); tone(ctx, to, 'sine', f * 3, t, 0.02 * v, 0.002, 0.14); },
  soft(ctx, to, f, t, v) { tone(ctx, to, 'sine', f, t, 0.09 * v, 0.07, 3.2); tone(ctx, to, 'triangle', f, t, 0.03 * v, 0.09, 2.4, 5); tone(ctx, to, 'sine', f * 2, t, 0.014 * v, 0.05, 1.6); },
};

function newTrack(ctx, R, i, turn = 0) {
  const T = TRACKS[i], rand = rng(T.seed + turn * 101), out = ctx.createGain(), toRoom = ctx.createGain(), lead = ctx.createGain(), toEcho = ctx.createGain();
  const pad = ctx.createBiquadFilter(); pad.type = 'lowpass'; pad.frequency.value = T.bright; pad.Q.value = 0.6;
  out.connect(R.master); out.connect(toRoom); toRoom.gain.value = 0.42; toRoom.connect(R.roomIn);
  pad.connect(out); lead.connect(out); lead.connect(toEcho); toEcho.gain.value = 0.3; toEcho.connect(R.echoIn);
  R.echo.delayTime.value = (60 / T.bpm) * 0.75; // a dotted-eighth echo, in time with the piece
  const pick = a => a[Math.floor(rand() * a.length)];
  const motif = () => { const rh = pick(RHYTHMS); return { rh, st: rh.map(() => pick(STEPS)) }; };
  const m = [motif(), motif(), null, motif(), motif()]; m[2] = { rh: m[1].rh, st: m[1].st.map((s, k) => k > 4 ? -s : s) }; // A' bends the ending of A
  return { i, T, out, pad, lead, rand, motifs: m, bar: 0, next: ctx.currentTime + 0.15, at: 3 };
}
function playBar(ctx, p) {
  const T = p.T, beat = 60 / T.bpm, len = beat * 4, t = p.next, ch = T.chords[p.bar % T.chords.length], R = p.rand;
  const fading = p.bar >= BARS - 2;
  // bass and pad
  tone(ctx, p.out, 'sine', hz(ch[0]), t, 0.15, 0.09, len * 1.05); tone(ctx, p.out, 'triangle', hz(ch[0] + 12), t, 0.018, 0.12, len * 0.8);
  p.pad.frequency.setTargetAtTime(T.bright * (0.75 + R() * 0.6), t, len * 0.4);
  for (const n of ch.slice(1)) for (const d of [-7, 7]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.021, t + 1.3); g.gain.setValueAtTime(0.021, t + len); g.gain.linearRampToValueAtTime(0, t + len + 2.1);
    o.connect(g); g.connect(p.pad); o.start(t); o.stop(t + len + 2.2);
  }
  if (T.arp && p.bar >= 4 && !fading) for (let k = 0; k < 8; k++) { // a quiet broken chord underneath
    const n = ch[1 + [0, 2, 1, 3, 2, 1, 3, 2][k] % (ch.length - 1)] + 12, at = t + k * beat / 2 + (R() - 0.5) * 0.01, to = panned(ctx, p.out, k % 2 ? 0.45 : -0.45);
    tone(ctx, to, 'sine', hz(n), at, 0.026, 0.01, 0.7); tone(ctx, to, 'triangle', hz(n), at, 0.008, 0.01, 0.4);
  }
  // melody: two quiet bars to open, then phrases that repeat and answer, then two bars to settle
  if (p.bar >= 2 && !fading) {
    const slot = FORM[(p.bar - 2) % FORM.length], S = T.scale, pcs = ch.map(n => n % 12), inChord = k => pcs.includes(S[k] % 12);
    const snap = k => { for (let d = 0; d < S.length; d++) for (const c of [k + d, k - d]) if (c >= 0 && c < S.length && inChord(c)) return c; return k; };
    const note = (k, at, v) => LEADS[T.lead](ctx, panned(ctx, p.lead, (R() - 0.5) * 0.6), hz(S[k]), Math.max(t, at + (R() - 0.5) * 0.014), v);
    if ((p.bar - 2) % 4 === 0) p.at = slot >= 3 ? S.length - 4 : 2 + Math.floor(R() * 2);
    if (slot === 5) note(p.at = snap(Math.min(p.at, 3)), t, 0.95); // one long note to close the phrase
    else {
      const mo = p.motifs[slot];
      for (let k = 0; k < 8; k++) {
        if (!mo.rh[k] || (k && R() > T.dens + 0.35)) continue;
        p.at = Math.max(0, Math.min(S.length - 1, p.at + mo.st[k])); if (k % 4 === 0) p.at = snap(p.at);
        note(p.at, t + k * beat / 2, (k % 4 === 0 ? 0.95 : 0.72) + R() * 0.12);
      }
    }
  }
  p.next += len; p.bar++;
}

// Render a few seconds of a track without playing it and report how loud it is: used to check levels.
export async function preview(i, secs = 20, from = 0) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new C(2, 44100 * secs, 44100), R = rig(ctx, ctx.destination), p = newTrack(ctx, R, i);
  R.master.gain.value = 0.6 * 0.6 * 0.9; // the default volume
  p.bar = from; while (p.next < secs) playBar(ctx, p);
  const buf = await ctx.startRendering(), a = buf.getChannelData(0), b = buf.getChannelData(1), win = [];
  let peak = 0, sum = 0, clipped = 0;
  for (let s = 0; s < secs; s += 2) { let w = 0; for (let k = s * 44100; k < (s + 2) * 44100; k++) { const v = Math.max(Math.abs(a[k]), Math.abs(b[k])); if (v > peak) peak = v; if (v >= 0.999) clipped++; w += a[k] * a[k]; sum += a[k] * a[k]; } win.push(+Math.sqrt(w / 88200).toFixed(3)); }
  let diff = 0; for (let k = 0; k < a.length; k += 50) diff += Math.abs(a[k] - b[k]);
  return { track: TRACKS[i].name, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / a.length).toFixed(3), clipped, stereo: diff > 1, rmsEvery2s: win };
}

export function createMusic(onChange) {
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem('devos-music')) || {}; } catch (e) { return {}; } })();
  const st = { playing: false, index: saved.index || 0, volume: saved.volume == null ? 0.6 : saved.volume, muted: !!saved.muted, wanted: !!saved.on, supported: !!(window.AudioContext || window.webkitAudioContext) };
  let ctx = null, R = null, cur = null, timer = null, turn = 0;
  const save = () => { try { sessionStorage.setItem('devos-music', JSON.stringify({ on: st.playing || st.wanted, index: st.index, volume: st.volume, muted: st.muted })); } catch (e) { /* private mode */ } };
  const emit = () => { save(); onChange && onChange(st); };
  const level = () => st.muted ? 0 : st.volume * st.volume * 0.9;

  function tick() {
    if (!cur || !st.playing) return;
    while (cur.next < ctx.currentTime + 1.4) { if (cur.bar >= BARS) return start((st.index + 1) % TRACKS.length); playBar(ctx, cur); }
  }
  function drop(old) { old.gain.cancelScheduledValues(ctx.currentTime); old.gain.setTargetAtTime(0, ctx.currentTime, FADE / 4); setTimeout(() => old.disconnect(), FADE * 3000); }
  function start(i) {
    st.index = i;
    if (cur) drop(cur.out);
    cur = newTrack(ctx, R, i, turn++);
    cur.out.gain.value = 0; cur.out.gain.setTargetAtTime(1, ctx.currentTime, FADE / 4);
    tick(); emit();
  }
  async function play() {
    if (!st.supported) return;
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); R = rig(ctx, ctx.destination); }
      if (ctx.state !== 'running') await ctx.resume();
      st.playing = true; st.wanted = false;
      R.master.gain.cancelScheduledValues(ctx.currentTime); R.master.gain.setTargetAtTime(level(), ctx.currentTime, 0.25);
      if (!cur) start(st.index); else { cur.next = ctx.currentTime + 0.12; tick(); emit(); }
      clearInterval(timer); timer = setInterval(tick, 250);
    } catch (e) { console.warn(e); st.supported = false; st.playing = false; emit(); }
  }
  function pause() {
    if (!ctx) return;
    st.playing = false; clearInterval(timer);
    R.master.gain.cancelScheduledValues(ctx.currentTime); R.master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    setTimeout(() => { if (!st.playing && ctx.state === 'running') ctx.suspend(); }, 500);
    emit();
  }
  const jump = i => { st.index = (i + TRACKS.length) % TRACKS.length; if (st.playing) start(st.index); else { if (cur) { cur.out.disconnect(); cur = null; } emit(); } };
  const applyLevel = () => { if (ctx && st.playing) R.master.gain.setTargetAtTime(level(), ctx.currentTime, 0.05); emit(); };

  return {
    state: st,
    audio: () => ctx ? { state: ctx.state, time: ctx.currentTime, level: R.master.gain.value } : null,
    toggle: () => st.playing ? pause() : play(),
    play, pause,
    next: () => jump(st.index + 1), prev: () => jump(st.index - 1), select: i => { jump(i); if (!st.playing) play(); },
    volume: v => { st.volume = Math.max(0, Math.min(1, v)); if (st.volume > 0) st.muted = false; applyLevel(); },
    mute: () => { st.muted = !st.muted; applyLevel(); },
  };
}
