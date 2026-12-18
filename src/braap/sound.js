// --- THE SOUND ---------------------------------------------------------------------
// Everything is made here, nothing is loaded: the music, the engines and the effects meet in one limiter. The music is
// planned ahead on the sound card's own clock, so a slow picture never makes it stumble. makeSound takes any audio
// context, so a whole ride can also be rendered to a file and measured (sound_test.py).
// BAND (only song.py uses this: it plays the song once, and the recording, song.ogg, goes into the game)
// The music is fast rock, 164 beats a minute, in E minor. Riffs: one sign is a sixteenth. m = a short muted chug, a number = a
// power chord that many half notes up (A = 10), - = let it ring, . = quiet.
const RIFFS = [['m.mmm.mmm.3-5---', 'm.mmm.mm7-5-3---'], ['0-mm3-mm5-mm3-mm', '0-mm3-mm6-5-3---'], ['0--0--0-m.mm3-5-', '0--0--0-m.mmA-7-']];
// Choruses: four chords, and a tune over them (e f g a b c d, then the same an octave up in capitals).
const CHORUS = [
  { roots: [0, -4, 3, -2], tune: ['B--B--A-G---E---', 'G--G--A-G---E---', 'B--B--D-B---A---', 'A---F---A---F-d-'] },
  { roots: [-4, -2, 0, 0], tune: ['E--G--E-G---A---', 'F--A--F-A---B---', 'B-----A-G-A-B---', 'B-A-G-F-E-------'] },
  { roots: [0, 3, -2, 5], tune: ['E-E-E-G---F-E---', 'd-d-d-G---F-d---', 'd-d-d-F---E-d---', 'E---A---G---F---'] },
];
const TUNE = { e: 64, f: 66, g: 67, a: 69, b: 71, c: 72, d: 74, E: 76, F: 78, G: 79, A: 81, B: 83, C: 84, D: 86 };
// END BAND
const SCALE = [0, 3, 5, 7, 10];
const hz = note => 440 * 2 ** ((note - 69) / 12);
// The band is too much work to play live while the pictures are drawn, so the game plays a recording of it (song.py makes that
// with makeSound(card, true), which is the same band without the motors).
function makeSound(A, taping = false) {
  const STEP = 60 / 164 / 4, R = Math.random, now = () => A.currentTime;
  const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q, to) => { const n = A.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const limit = A.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 9; limit.attack.value = 0.003; limit.release.value = 0.16; if (!taping) limit.connect(A.destination);
  const master = taping ? gain(1, A.destination) : gain(0, filter('highpass', 38, 0.6, limit));

  // A wide open place: an echo that gets darker as it dies.
  const room = A.createConvolver(); { const len = Math.floor(A.sampleRate * 1.6), ir = A.createBuffer(2, len, A.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < len; i++) { const k = i / len; low += ((R() * 2 - 1) - low) * (0.75 * (1 - k) ** 2 + 0.05); d[i] = low * (1 - k) ** 3.2; } } room.buffer = ir; }
  room.connect(gain(0.42, master));

  // Long loops of noise, left and right different, with the ends faded into each other.
  const loop = kind => {
    const n = Math.floor(A.sampleRate * 4), fade = Math.floor(A.sampleRate * 0.25), b = A.createBuffer(2, n, A.sampleRate);
    for (let c = 0; c < 2; c++) {
      const raw = new Float32Array(n + fade), d = b.getChannelData(c); let a = 0, e = 0, top = 0;
      for (let i = 0; i < raw.length; i++) { const w = R() * 2 - 1; if (kind === 'white') raw[i] = w; else if (kind === 'pink') { a = 0.97 * a + 0.12 * w; e = 0.7 * e + 0.3 * w; raw[i] = a + e * 0.5; } else { a = 0.997 * a + 0.05 * w; raw[i] = a; } }
      for (let i = 0; i < n; i++) { const k = i < fade ? i / fade : 1; d[i] = raw[i] * Math.sqrt(k) + (i < fade ? raw[n + i] * Math.sqrt(1 - k) : 0); top = Math.max(top, Math.abs(d[i])); }
      for (let i = 0; i < n; i++) d[i] /= top;
    }
    return b;
  };
  const WHITE_ = loop('white'), PINK_ = loop('pink');

  // Music: instruments -> duck (the kick makes room for itself) -> hush (a filter that closes in the air) -> music.
  const music = gain(taping ? 1 : 0, master), hush = filter('lowpass', 18000, 0.5, music), duck = gain(1, hush), drums = gain(1, hush), wet = gain(0.12, room);
  duck.connect(wet);
  const echo = A.createDelay(1), back = gain(0.38); echo.delayTime.value = STEP * 3; const echoTone = filter('lowpass', 2600, 0.4, gain(0.5, duck)); echo.connect(echoTone); echo.connect(back); back.connect(echo);
  const fx = gain(0.9, master), far = gain(0.5, room);              // effects, and their way into the echo

  let voices = 0;
  const env = (t, a, d, v, to, pan = 0) => { const g = A.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); if (pan) { const p = A.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); for (const o of [].concat(to)) p.connect(o); } else for (const o of [].concat(to)) g.connect(o); return g; };
  const osc = (type, f, t, end, to, slide, glide) => { const o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + glide); o.connect(to); o.start(t); o.stop(end); voices++; o.onended = () => voices--; return o; };
  // Air and dirt: a piece of noise through a moving filter.
  const air = (t, { a = 0.005, d = 0.2, v = 0.2, type = 'bandpass', from = 1000, to = from, q = 0.8, pan = 0, out = [fx, far], from_ = WHITE_ } = {}) => {
    const s = A.createBufferSource(); s.buffer = from_; s.loop = true; const f = A.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + a + d);
    s.connect(f); f.connect(env(t, a, d, v, out, pan)); s.start(t, R() * 3); s.stop(t + a + d + 0.02);
  };
  const thump = (t, v, from = 130, to = 42, d = 0.3, out = fx) => osc('sine', from, t, t + d + 0.03, env(t, 0.003, d, v, out), to, d * 0.45);
  // A struck bell: one sine bending another, brightest at the hit.
  const bell = (t, f, v, { d = 0.9, bright = 1.6, ratio = 3.01, pan = 0, out = [fx, far] } = {}) => {
    const c = A.createOscillator(), m = A.createOscillator(), k = A.createGain(); c.frequency.value = f; m.frequency.value = f * ratio;
    k.gain.setValueAtTime(f * bright, t); k.gain.exponentialRampToValueAtTime(f * 0.02 + 0.01, t + d * 0.5); m.connect(k).connect(c.frequency);
    c.connect(env(t, 0.003, d, v, out, pan)); c.start(t); m.start(t); c.stop(t + d + 0.03); m.stop(t + d + 0.03);
  };
  const shape = (hard, lean = 0) => { const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * hard + lean) - Math.tanh(lean); const n = A.createWaveShaper(); n.curve = c; n.oversample = '2x'; return n; };
  const peak = (f, q, db, to) => { const n = filter('peaking', f, q, to); n.gain.value = db; return n; };
  // BAND
  // Plucked strings worked out once: a power chord (root, fifth, octave), ringing and muted, two takes of each, one per ear.
  const strings = (ring, secs, seed) => {
    const n = Math.floor(A.sampleRate * secs), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let top = 0;
    for (const [f, v] of [[82.41, 1], [123.47, 0.8], [164.81, 0.6]]) {
      const size = Math.round(A.sampleRate / (f * (1 + (hash(seed, f) - 0.5) * 0.003))), line = new Float32Array(size), keep = ring ? 0.9975 : 0.93; let low = 0, last = 0;
      for (let i = 0; i < size; i++) { low += (hash(i, seed + f) * 2 - 1 - low) * (ring ? 0.6 : 0.42); line[i] = low; }
      const pick = Math.floor(size * 0.13), raw = line.slice(); for (let i = 0; i < size; i++) line[i] = raw[i] - raw[(i + pick) % size];
      for (let i = 0, k = 0; i < n; i++) { const y = line[k]; d[i] += y * v; line[k] = (y * 0.62 + last * 0.38) * keep; last = y; k = k + 1 < size ? k + 1 : 0; }
    }
    for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] = d[i] / top * Math.min(1, i / 40, (n - i) / 400); return b;
  };
  const RING = [strings(true, 2.4, 1), strings(true, 2.4, 2)], MUTE = [strings(false, 0.3, 3), strings(false, 0.3, 4)];
  // An amplifier turned up too far, and its speaker box.
  const amps = [-0.8, 0.8].map(side => { const p = A.createStereoPanner(); p.pan.value = side; p.connect(duck); const box = filter('highpass', 95, 0.7, peak(520, 0.7, 6, peak(2600, 0.8, -3, filter('lowpass', 3500, 0.7, filter('lowpass', 5200, 0.6, gain(0.13, p)))))), tube = shape(7, 0.15); tube.connect(box); return filter('highpass', 120, 0.6, tube); });
  const chord = (t, semis, long, v) => amps.forEach((amp, i) => { const s = A.createBufferSource(), g = A.createGain(), end = t + (long ? long * STEP * 0.96 : 0.2); s.buffer = (long ? RING : MUTE)[i]; s.playbackRate.value = 2 ** ((semis + (R() - 0.5) * 0.08) / 12); g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, end - 0.03); g.gain.linearRampToValueAtTime(0, end); s.connect(g).connect(amp); s.start(t + i * 0.004 + R() * 0.003); s.stop(end + 0.02); });
  const growl = shape(2.6, 0.2); growl.connect(filter('lowpass', 1500, 0.7, gain(0.34, duck)));
  const bass = (t, note, v, d) => { const g = env(t, 0.004, d, v, growl); osc('sawtooth', hz(note), t, t + d + 0.03, filter('lowpass', 900, 0.9, g)); osc('sine', hz(note), t, t + d + 0.03, env(t, 0.004, d, v * 0.55, duck)); };
  // The tune: three saws a hair apart, with a little shake on long notes.
  const leadTone = filter('lowpass', 4200, 0.8, gain(1, duck)); leadTone.connect(echo);
  const lead = (t, note, d, v) => { const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.setTargetAtTime(v * 0.7, t + 0.03, 0.1); g.gain.setValueAtTime(v * 0.7, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.05); g.connect(leadTone); const wob = A.createOscillator(), deep = A.createGain(); wob.frequency.value = 5.6; deep.gain.setValueAtTime(0, t); deep.gain.linearRampToValueAtTime(d > 0.3 ? 14 : 0, t + 0.35); wob.connect(deep); wob.start(t); wob.stop(t + d + 0.06); for (const c of [-9, 0, 8]) deep.connect(osc(c ? 'sawtooth' : 'square', hz(note) * 2 ** (c / 1200), t, t + d + 0.06, g).detune); };
  const CRASH = (() => { const n = Math.floor(A.sampleRate * 1.8), b = A.createBuffer(2, n, A.sampleRate), f = [317, 423, 561, 787, 1033, 1409]; for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let a = 0; for (let i = 0; i < n; i++) { const t = i / A.sampleRate, w = R() * 2 - 1; let m = 0; for (const x of f) m += (t * x * 5.3 * (1 + c * 0.004)) % 1 > 0.5 ? 1 : -1; const y = w * 0.75 + m * 0.07; a += (y - a) * 0.5; d[i] = (y - a) * (Math.exp(-t * 2.6) * 0.7 + Math.exp(-t * 22) * 0.5) * Math.min(1, (n - i) / 4000); } } return b; })();
  const crash = (t, v, long = 1.6) => { const s = A.createBufferSource(), g = A.createGain(); s.buffer = CRASH; s.playbackRate.value = 0.94 + R() * 0.1; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + long * 0.5, long * 0.2); s.connect(g).connect(drums); s.start(t); s.stop(t + long + 0.2); };
  const tom = (t, v, f, pan) => { osc('sine', f * 1.7, t, t + 0.36, env(t, 0.002, 0.32, v, [drums, wet], pan), f, 0.09); air(t, { d: 0.03, v: v * 0.25, from: 2400, out: drums, pan }); };
  const kick = (t, v) => { thump(t, v, 190, 52, 0.2, drums); air(t, { a: 0.001, d: 0.02, v: v * 0.55, from: 3200, q: 0.7, out: drums }); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.72, t); duck.gain.linearRampToValueAtTime(1, t + STEP * 1.2); };
  const snare = (t, v) => { air(t, { a: 0.001, d: 0.17, v: v * 1.1, from: 2300, q: 0.45, out: [drums, wet] }); air(t, { a: 0.001, d: 0.09, v: v * 0.7, type: 'highpass', from: 4800, out: drums }); thump(t, v * 1.1, 330, 190, 0.12, drums); };
  const hat = (t, v, d) => air(t, { a: 0.002, d, v, type: 'highpass', from: 7800, pan: 0.25, out: drums });

  const ring = (line, i) => { let n = 1; while (line[i + n] === '-') n++; return n; };
  // A song of 40 bars: riff, chorus, second riff, a break that builds up, and the chorus again. Every time round it picks other ones.
  function score(t, n, playing) {
    const i = n % 16, b8 = i % 2 === 0, bar = Math.floor(n / 16);
    const round = Math.floor(bar / 40), at = bar % 40, part = !playing ? 'idle' : at < 8 ? 'riff' : at < 16 ? 'chorus' : at < 24 ? 'riff2' : at < 32 ? 'break' : 'chorus', last = (at + 1) % 8 === 0;
    const song = CHORUS[(round + (at >= 32 ? 1 : 0)) % 3], riff = RIFFS[(round + (part === 'riff2' || part === 'break' ? 1 : 0)) % 3][bar % 2], root = part === 'chorus' ? song.roots[bar % 4] : 0;
    const line = part === 'chorus' ? '0---0-0---0-0-0-' : part === 'break' ? (at < 28 ? '0-------------mm' : '0-0-0-0-0-0-0-0-') : riff, c = line[i];
    if (c !== '-' && c !== '.') { const semis = c === 'm' ? 0 : parseInt(c, 16), long = c === 'm' ? 0 : ring(line, i); chord(t, root + semis, long, (c === 'm' ? 0.8 : 1) * (playing ? 1 : 0.55)); bass(t, 28 + ((root + semis + 12) % 12), 0.5, long ? long * STEP * 0.8 : STEP * 0.8); }
    if (!playing) { if (i === 0 || i === 8) kick(t, 0.4); if (i % 4 === 0) hat(t, 0.05, 0.04); return; }
    const fill = last && i >= 8;
    if (part === 'break') {
      const build = at >= 30; if (i === 0 || i === 10) kick(t, 0.8); if (!build && i === 8) snare(t, 0.42); if (build && (at === 31 || b8)) snare(t, 0.1 + 0.3 * ((at - 30) * 16 + i) / 32); if (!build && [3, 6, 11, 14].includes(i)) tom(t, 0.32, [165, 130, 100, 82][(i >> 2) % 4], (i / 8 - 1) * 0.6); if (i === 0 && at % 4 === 0) crash(t, 0.3);
    } else {
      const loud = part === 'chorus'; if ((loud ? [0, 2, 6, 8, 10, 14] : [0, 3, 6, 10]).includes(i) && !(fill && i > 10)) kick(t, 0.8); if ((i === 4 || i === 12) && !fill) snare(t, 0.42);
      if (fill) { if (i < 12 || b8) snare(t, 0.2 + i * 0.014); else tom(t, 0.4, i === 13 ? 140 : 95, i === 13 ? -0.4 : 0.4); if (i === 12) tom(t, 0.4, 170, 0); }
      if (i === 0 && bar % (loud ? 4 : 8) === 0) crash(t, 0.4); if (loud ? i % 4 === 0 : false) crash(t, 0.13, 0.5); if (b8) hat(t, i % 4 ? 0.06 : 0.1, loud ? 0.12 : 0.035);
    }
    if (part === 'chorus') { const k = song.tune[bar % 4], x = TUNE[k[i]]; if (x) lead(t, x, ring(k, i) * STEP * 0.92, 0.05); }
  }
  if (taping) return { record(bars, first, playing) {          // the notes of half a bar at a time: waiting notes cost time too
    const some = k => { for (let n = k * 8; n < k * 8 + 8; n++) score(n * STEP, first * 16 + n, playing); }; some(0);
    for (let k = 1; k < bars * 2; k++) A.suspend(k * 8 * STEP - 0.03).then(() => { some(k); A.resume(); }); return A.startRendering();
  } };
  // END BAND

  // --- the song --- one recording: eight quiet bars for the menus, then two rounds of forty bars, each with its echo after it.
  const BAR = 16 * STEP, TAIL = 1.6, REEL = [{ at: 0, bars: 8 }, { at: 8 * BAR + TAIL, bars: 40 }, { at: 48 * BAR + 2 * TAIL, bars: 40 }], SECOND = ['pines', 'stadium', 'moon'];
  let reel = null, now_ = null, step = 0, next = 0, mode = '', want = {}, pulled = 0, popAt = 0, round = 0;
  { const raw = atob(SONG_OGG), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i); A.decodeAudioData(bytes.buffer).then(b => { reel = b; }); }
  const fadeOut = (t, s) => { if (now_) { now_.g.gain.setTargetAtTime(0, t, s); now_.s.stop(t + s * 6); now_ = null; } };
  function plan(t, n) {
    const i = n % 16, playing = mode === 'playing', long = playing ? 640 : 128;
    if (n % long === 0) { if (!reel) return false; const r = REEL[playing ? 1 + (round++ + (SECOND.includes(want.land) ? 1 : 0)) % 2 : 0], s = A.createBufferSource(), g = gain(1.56, hush); s.buffer = reel; s.connect(g); s.start(t, r.at, r.bars * BAR + TAIL); now_ = { s, g }; }
    if (playing && want.boost && i % 2 === 0) bell(t, hz([76, 83, 88, 91][(i / 2) % 4]), 0.03, { d: 0.16, bright: 1.6, ratio: 1, pan: 0.3, out: [duck, echo] }); if (playing && want.low && i % 4 === 0) bell(t, hz(88), 0.06, { d: 0.09, bright: 2, ratio: 1.5 });
    return true;
  }

  // --- engines ---
  // Forty-eight bangs of one big cylinder in a loop, no two the same: a sharp push of gas, a rip of noise, and the pull back.
  // The loop's speed is the engine's speed. The exhaust pipe comes after it and stays the same size, so revving makes the
  // bangs come faster without making the bike sound smaller.
  const beats = 48, per = Math.floor(A.sampleRate / 40), put = A.createBuffer(1, beats * per, A.sampleRate), pd = put.getChannelData(0); { let seed = 5; const rr = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    for (let b = 0; b < beats; b++) { const loud = 0.75 + 0.4 * rr(), late = Math.floor(rr() * per * 0.05), rip = 0.35 + 0.35 * rr(); for (let i = 0; i < per * 1.6; i++) { const t = i / A.sampleRate, u = t - 0.0075, at = (b * per + late + i) % pd.length; pd[at] += loud * ((1 - Math.exp(-t * 9000)) * Math.exp(-t * 520) - (u > 0 ? 0.42 * (1 - Math.exp(-u * 3000)) * Math.exp(-u * 380) : 0) + rip * Math.exp(-t * 210) * (rr() * 2 - 1)); } }
    let top = 0, mean = 0; for (const x of pd) mean += x / pd.length; for (let i = 0; i < pd.length; i++) { pd[i] -= mean; top = Math.max(top, Math.abs(pd[i])); } for (let i = 0; i < pd.length; i++) pd[i] /= top; }
  const PIPE = [[135, 1.2, 0.3], [265, 2, 0.75], [430, 2.2, 1.9], [790, 2.2, 1.9], [1450, 1.8, 2.3], [2500, 1.5, 1.5], [4500, 1.2, 0.8]];
  const motor = level => {
    const s = A.createBufferSource(), drive = gain(1), bend = shape(2.8, 0.25), pan = A.createStereoPanner(), out = gain(0, pan), tone = filter('lowpass', 2500, 0.5, out); s.buffer = put; s.loop = true;
    for (const [f, q, v] of PIPE) s.connect(filter('bandpass', f, q, gain(v, drive))); drive.connect(bend).connect(filter('highpass', 165, 0.7, peak(430, 0.9, 6, peak(1500, 0.7, 7, tone)))); pan.connect(level); pan.connect(gain(0.14, room)); s.start(0, R()); return { rate: s.playbackRate, drive: drive.gain, tone: tone.frequency, vol: out.gain, pan: pan.pan };
  };
  const bikes = gain(0.5, master), mine = motor(bikes), theirs = motor(bikes);
  const lane = (buffer, type, f, q) => { const s = A.createBufferSource(), g = gain(0, bikes), k = filter(type, f, q, g); s.buffer = buffer; s.loop = true; s.connect(k); s.start(0, R() * 3); return { f: k.frequency, g: g.gain }; };
  const wind = lane(PINK_, 'bandpass', 500, 0.6), dirt = lane(WHITE_, 'bandpass', 1500, 0.6), crowd = lane(PINK_, 'bandpass', 900, 0.5);

  const self = {
    // Called every frame: what is going on right now. rpm and load 0..1.
    tick({ on, state, land, rpm = 0, load = 0, v = 0, ground = true, boost = false, low = false, slow = 1, other = null, cheer = 0 }) {
      const t = now(), set = (p, x, s = 0.06) => p.setTargetAtTime(x, t, s), playing = state === 'playing', quiet = playing ? 1 : state === 'title' ? 0.3 : 0.45; want = { boost, low, land };
      set(master.gain, on ? 0.95 : 0, 0.15); set(music.gain, playing ? 0.74 : 0.66, 0.4); set(hush.frequency, slow < 0.7 ? 500 : playing ? (ground ? 16000 : 5200) : 6000, slow < 0.7 ? 0.05 : 0.2);
      // Gas opens the throat: louder, rougher and brighter at once. Off the gas it goes hollow, and pops when you let go at high revs.
      set(mine.rate, (0.4 + 2 * rpm) * (0.985 + 0.03 * R()) * (0.35 + 0.65 * slow), 0.03); set(mine.drive, 0.5 + 1.5 * load, 0.025); set(mine.tone, (900 + 1400 * rpm + 4200 * load) * (0.3 + 0.7 * slow), 0.03); set(mine.vol, rpm < 0.02 ? 0 : (0.16 + 0.17 * load + 0.06 * rpm) * quiet, 0.03);
      if (playing && pulled > 0.6 && load < 0.15 && rpm > 0.4 && t > popAt) { popAt = t + 1; for (let i = 0, k = t + 0.07; i < 2 + R() * 3; i++, k += 0.05 + R() * 0.11) { air(k, { a: 0.001, d: 0.045, v: 0.2 + R() * 0.16, type: 'lowpass', from: 2600, to: 500, out: [bikes, far] }); thump(k, 0.22, 210, 90, 0.05, bikes); } } pulled = load > 0.6 ? load : damp(pulled, load, 6, 1 / 60);
      const o = other && on ? other : null; set(theirs.vol, o ? 0.13 * o.near * quiet : 0, 0.08); if (o) { set(theirs.rate, 0.5 + 1.8 * o.rpm, 0.05); set(theirs.tone, 700 + 3800 * o.near, 0.1); set(theirs.drive, 1.6); set(theirs.pan, o.pan, 0.08); }
      const fast = clamp(v / 32, 0, 1.2); set(wind.g, (0.02 + 0.13 * fast + (ground ? 0 : 0.08)) * quiet, 0.15); set(wind.f, 320 + 700 * fast + (ground ? 0 : 260), 0.2); set(dirt.g, ground && v > 2 ? 0.05 * fast * (0.5 + load) * quiet : 0, 0.05); set(dirt.f, 900 + 1500 * fast, 0.1); set(crowd.g, 0.16 * clamp(cheer, 0, 1), 0.4); set(crowd.f, 750 + 350 * clamp(cheer, 0, 2), 0.5);
if (state !== mode && (playing && mode !== 'playing' || mode === 'playing' && state !== 'paused' && state !== 'help' || !mode)) { fadeOut(t, playing ? 0.03 : 0.3); step = round = 0; next = t + (playing || !mode ? 0.06 : 1.2); } if (state !== 'paused' && state !== 'help') mode = state;
      if (next < t - 0.05) { next = t + 0.05; step = Math.ceil(step / (mode === 'playing' ? 640 : 128)) * (mode === 'playing' ? 640 : 128); } if (on) while (next < t + 0.4) { if (!plan(next, step)) { next = t + 0.1; break; } step++; next += STEP; }
    },
    get ready() { return !!reel; },
    sleep() { master.gain.setTargetAtTime(0, now(), 0.12); },
    get voices() { return voices; }, limit,
    note(i) { return hz(64 + SCALE[i % 5] + 12 * Math.floor(i / 5)); },
    tick1() { const t = now(); bell(t, this.note(5), 0.1, { d: 0.2 }); air(t, { d: 0.05, v: 0.1, from: 2600 }); },
    jump(v) { const t = now(); air(t, { a: 0.08, d: 0.45, v: 0.12 + v * 0.004, from: 380, to: 2400, q: 1 }); thump(t, 0.2, 120, 60, 0.14); },
    land(k) { const t = now(); thump(t, 0.35 + 0.45 * k, 120, 40, 0.2 + 0.12 * k); air(t, { d: 0.1 + 0.16 * k, v: 0.12 + 0.22 * k, type: 'lowpass', from: 2600, to: 300 }); air(t + 0.02, { d: 0.05, v: 0.07 * k, from: 3600, q: 3 }); },
    pose(n) { const t = now(); air(t, { a: 0.05, d: 0.25, v: 0.13, from: 700, to: 2600, q: 1.1 }); bell(t + 0.04, this.note(4 + 2 * n), 0.12, { d: 0.5 }); },
    smooth() { const t = now(); [3, 5].forEach((k, i) => bell(t + i * 0.06, this.note(k), 0.11, { d: 0.5 })); },
    trick(n) { const t = now(); [0, 2, 3, 5, 7, 8].slice(0, 3 + n).forEach((k, i) => bell(t + i * STEP * 0.5, this.note(k), 0.16, { d: 1, pan: (i % 2 - 0.5) * 0.5 })); air(t, { a: 0.1, d: 0.5, v: 0.2, from: 500, to: 4200, q: 1.2 }); },
    pass() { const t = now(); air(t, { a: 0.06, d: 0.22, v: 0.22, from: 2400, to: 700, q: 1.2, pan: -0.5 }); bell(t + 0.04, this.note(5), 0.12, { d: 0.4 }); bell(t + 0.12, this.note(7), 0.12, { d: 0.6 }); },
    gate(n) { const t = now(); [0, 2, 3, 5, 7, 10].forEach((k, i) => bell(t + i * STEP * 0.5, this.note(k + n % 3), 0.15, { d: 1.4, pan: (i % 2 - 0.5) * 0.7 })); air(t, { a: 0.02, d: 0.9, v: 0.2, type: 'highpass', from: 5000, to: 9000 }); for (let i = 0; i < 3; i++) thump(t + i * 0.09, 0.22, 320 - i * 40, 180, 0.09); },
    low() { const t = now(); for (const k of [0, 0.16]) bell(t + k, hz(76), 0.13, { d: 0.12, bright: 1.2, ratio: 1 }); },
    dry() { const t = now(); osc('sawtooth', 150, t, t + 0.9, env(t, 0.01, 0.85, 0.1, [fx, far]), 38, 0.85); for (let i = 0; i < 4; i++) thump(t + i * 0.13 * (1 + i * 0.2), 0.3, 90, 50, 0.08); },
    thud(pan = 0) { const t = now(); thump(t, 0.4, 130, 45, 0.25); air(t, { d: 0.25, v: 0.2, type: 'lowpass', from: 2200, to: 250, pan }); },
    crash(fell) { const t = now(); thump(t, 0.9, 150, 36, 0.4, [fx, far]); air(t, { d: 0.45, v: 0.42, type: 'lowpass', from: 4200, to: 220 }); for (let i = 0; i < 6; i++) { const at = t + 0.03 + i * 0.075 * (1 + R() * 0.6); bell(at, 420 + R() * 1300, 0.07 * (1 - i / 8), { d: 0.16, bright: 2.4, ratio: 2.76, pan: R() - 0.5 }); air(at, { d: 0.07, v: 0.14 * (1 - i / 8), from: 700 + R() * 1600, q: 1.4, pan: R() - 0.5 }); } if (fell) air(t + 0.1, { a: 0.04, d: 1.1, v: 0.34, type: 'lowpass', from: 3200, to: 200 }); },
    win() { const t = now(); [0, 3, 5, 7, 8, 10, 12].forEach((k, i) => bell(t + i * STEP, this.note(k), 0.17, { d: 1.8, pan: (i % 2 - 0.5) * 0.7 })); [0, 3, 5, 8].forEach(k => bell(t + STEP * 8, this.note(k + 5), 0.11, { d: 2.6, bright: 0.8, ratio: 2 })); },
    lose() { const t = now(); [7, 5, 3, 0].forEach((k, i) => bell(t + i * STEP * 2, this.note(k), 0.13, { d: 1.2, bright: 0.8 })); },
  };
  return self;
}
