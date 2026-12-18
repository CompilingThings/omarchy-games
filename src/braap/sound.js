// --- THE SOUND ---------------------------------------------------------------------
// Everything is made here, nothing is loaded: the music, the engines and the effects meet in one limiter. The music is
// planned ahead on the sound card's own clock, so a slow picture never makes it stumble. makeSound takes any audio
// context, so a whole ride can also be rendered to a file and measured (sound_test.py).
const SONG = [                                                      // bass note, then the chord above it
  [[40, 59, 62, 66, 69], [45, 57, 61, 64, 67], [38, 57, 61, 64, 66], [43, 59, 62, 66, 69]],
  [[43, 59, 62, 66, 69], [42, 57, 61, 64, 69], [40, 59, 62, 67, 71], [45, 57, 60, 64, 67]],
];
const SCALE = [0, 3, 5, 7, 10], HOME = { mesa: 0, pines: -2, coast: 3, stadium: 5, volcano: -4, moon: 1 };
const hz = note => 440 * 2 ** ((note - 69) / 12);
function makeSound(A) {
  const STEP = 60 / 126 / 4, R = Math.random, now = () => A.currentTime;
  const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q, to) => { const n = A.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const limit = A.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 9; limit.attack.value = 0.003; limit.release.value = 0.16; limit.connect(A.destination);
  const master = gain(0, filter('highpass', 38, 0.6, limit));

  // A wide open place: an echo that gets darker as it dies.
  const room = A.createConvolver(), len = Math.floor(A.sampleRate * 1.6), ir = A.createBuffer(2, len, A.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < len; i++) { const k = i / len; low += ((R() * 2 - 1) - low) * (0.75 * (1 - k) ** 2 + 0.05); d[i] = low * (1 - k) ** 3.2; } }
  room.buffer = ir; room.connect(gain(0.42, master));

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
  const WHITE_ = loop('white'), PINK_ = loop('pink'), BROWN_ = loop('brown');

  // Music: instruments -> duck (the kick makes room for itself) -> hush (a filter that closes in the air) -> music.
  const music = gain(0, master), hush = filter('lowpass', 18000, 0.5, music), duck = gain(1, hush), drums = gain(1, hush), wet = gain(0.32, room);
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
  // Soft electric piano: the same idea, gentler, two of them a hair apart.
  const keys = (t, note, v, d, pan) => { for (const side of [-1, 1]) bell(t, hz(note) * (1 + side * 0.0016), v * 0.5, { d, bright: 0.75, ratio: 1, pan: pan + side * 0.35, out: duck }); bell(t, hz(note), v * 0.12, { d: 0.12, bright: 0.6, ratio: 7, pan, out: duck }); };
  const pad = (t, note, v, d) => { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(950, t + d * 0.6); f.frequency.linearRampToValueAtTime(420, t + d * 1.2);
    const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * 0.35); g.gain.setValueAtTime(v, t + d * 0.8); g.gain.linearRampToValueAtTime(0, t + d * 1.25); f.connect(g).connect(duck); for (const c of [-7, 6]) osc('sawtooth', hz(note) * 2 ** (c / 1200), t, t + d * 1.26, f); };
  const bass = (t, note, v, d) => { const g = env(t, 0.008, d, v, duck), f = filter('lowpass', 420, 1.2, g); f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(160, t + d); osc('triangle', hz(note), t, t + d + 0.03, f); osc('sawtooth', hz(note), t, t + d + 0.03, gain(0.35, f)); osc('sine', hz(note), t, t + d + 0.03, gain(0.7, g)); };
  const kick = (t, v) => { thump(t, v, 165, 46, 0.26, drums); air(t, { d: 0.012, v: v * 0.3, from: 3800, out: drums }); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.5, t); duck.gain.linearRampToValueAtTime(1, t + STEP * 2.2); };
  const snare = (t, v) => { air(t, { a: 0.001, d: 0.15, v, from: 1900, q: 0.5, out: [drums, wet] }); air(t, { a: 0.001, d: 0.05, v: v * 0.6, type: 'highpass', from: 5200, out: drums }); thump(t, v * 0.8, 240, 170, 0.09, drums); };
  const hat = (t, v, d) => air(t, { a: 0.002, d, v, type: 'highpass', from: 8600, pan: 0.18, out: drums });
  const shaker = (t, v) => air(t, { a: 0.018, d: 0.04, v, type: 'bandpass', from: 6200, q: 1.2, pan: -0.3, out: drums });

  // --- engines ---
  // Forty firings of one big cylinder, no two the same, in a loop. The speed of the loop is the engine speed.
  const beats = 40, per = Math.floor(A.sampleRate / 40), put = A.createBuffer(1, beats * per, A.sampleRate), pd = put.getChannelData(0); { let seed = 5; const rr = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    for (let b = 0; b < beats; b++) { const loud = 0.82 + 0.3 * rr(), late = Math.floor(rr() * per * 0.035), m = 0.94 + rr() * 0.12; for (let i = 0; i < per * 2.2; i++) { const t = i / A.sampleRate, at = (b * per + late + i) % pd.length; pd[at] += loud * (Math.exp(-t * 85) * Math.sin(TAU * 88 * m * t + 0.4) + 0.62 * Math.exp(-t * 130) * Math.sin(TAU * 196 * m * t) + 0.4 * Math.exp(-t * 190) * Math.sin(TAU * 415 * t) + 0.36 * Math.exp(-t * 320) * (rr() * 2 - 1)); } }
    let top = 0; for (const x of pd) top = Math.max(top, Math.abs(x)); for (let i = 0; i < pd.length; i++) pd[i] /= top; }
  const motor = level => {
    const s = A.createBufferSource(), drive = gain(1), bend = A.createWaveShaper(), curve = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 2.4 + 0.18) - Math.tanh(0.18); } bend.curve = curve; s.buffer = put; s.loop = true; s.connect(drive).connect(bend);
    const pan = A.createStereoPanner(), out = gain(0, pan), tone = filter('lowpass', 900, 0.7, out), nose = A.createBiquadFilter(); nose.type = 'peaking'; nose.frequency.value = 620; nose.Q.value = 1.1; nose.gain.value = 5; bend.connect(nose).connect(tone); const belly = filter('lowpass', 170, 0.8, gain(0.5, out)); bend.connect(belly); pan.connect(level); pan.connect(gain(0.22, room)); s.start(0, R()); return { rate: s.playbackRate, drive: drive.gain, tone: tone.frequency, vol: out.gain, pan: pan.pan };
  };
  const bikes = gain(0.5, master), mine = motor(bikes), theirs = motor(bikes);
  const lane = (buffer, type, f, q) => { const s = A.createBufferSource(), g = gain(0, bikes), k = filter(type, f, q, g); s.buffer = buffer; s.loop = true; s.connect(k); s.start(0, R() * 3); return { f: k.frequency, g: g.gain }; };
  const wind = lane(PINK_, 'bandpass', 500, 0.6), dirt = lane(WHITE_, 'bandpass', 1500, 0.6), crowd = lane(PINK_, 'bandpass', 900, 0.5);

  let step = 0, next = 0, bar = 0, key = 0, chord = SONG[0][0], mode = '', want = {};
  function plan(t, n) {
    const i = n % 16, playing = mode === 'playing', at = t + (n % 2 ? STEP * 0.16 : 0), { boost, low } = want;
    if (i === 0) { bar = Math.floor(n / 16); key = HOME[want.land] ?? 0; chord = SONG[Math.floor(bar / 8) % 2][bar % 4].map(x => x + key); for (const x of chord.slice(1)) pad(t, x, playing ? 0.013 : 0.02, STEP * 16); }
    if (!playing) { if ([0, 3, 6, 10].includes(i)) keys(at, chord[1 + (bar + i) % 4] + (i === 6 ? 12 : 0), 0.085, 1.3, 0); if (i === 0 || i === 10) bass(t, chord[0], 0.2, i ? 0.25 : 0.8); if (i === 4 || i === 12) snare(t, 0.06); if (i % 2 === 0) shaker(at, 0.03); return; }
    const fill = bar % 8 === 7 && i >= 12, full = bar > 1;
    // A broken beat: the kick never falls where a house track would put it.
    if ([0, 7, 10].includes(i) || (bar % 2 && i === 14)) kick(at, i === 0 ? 0.66 : 0.52); if (full && (i === 4 || i === 12)) snare(t, 0.27); if (full && [6, 9, 15].includes(i) && hash(i, bar) < 0.55) snare(at, 0.05); if (fill) snare(at, 0.07 + (i - 12) * 0.05);
    hat(at, i % 4 === 2 ? 0.075 : 0.026 + 0.014 * R(), i % 8 === 6 ? 0.13 : 0.03); if (n % 2) shaker(at, 0.028);
    const line = { 0: 0, 3: 12, 6: 0, 7: 10, 10: 0, 11: 7, 14: 12 }; if (i in line && !(i === 11 && bar % 2 === 0)) bass(at, chord[0] + line[i], i === 0 ? 0.36 : 0.29, i === 0 ? 0.22 : 0.1);
    if (full && [2, 5, 10, 13].includes(i) && !(i === 13 && bar % 4 !== 3)) chord.slice(1).forEach((x, k) => keys(at, x, 0.085, i === 10 ? 0.7 : 0.28, (k - 1.5) * 0.22));
    if (bar % 8 > 3 && hash(i, bar % 4 + 7) < 0.2) bell(at, hz(chord[1 + (i * 3 + bar) % 4] + 12), 0.03, { d: 0.5, bright: 0.8, ratio: 2, pan: i % 4 < 2 ? -0.45 : 0.45, out: [duck, echo] });
    if (boost && i % 2 === 0) bell(at, hz(chord[1 + (i / 2) % 4] + 24), 0.02, { d: 0.2, bright: 1.2, ratio: 1, pan: 0.3, out: [duck, echo] }); if (low && i % 4 === 0) bell(t, hz(chord[0] + 48), 0.05, { d: 0.09, bright: 2, ratio: 1.5 });
  }

  const self = {
    // Called every frame: what is going on right now. rpm and load 0..1.
    tick({ on, state, land, rpm = 0, load = 0, v = 0, ground = true, boost = false, low = false, slow = 1, other = null, cheer = 0 }) {
      const t = now(), set = (p, x, s = 0.06) => p.setTargetAtTime(x, t, s), playing = state === 'playing', quiet = playing ? 1 : state === 'title' ? 0.3 : 0.45; want = { boost, low, land };
      set(master.gain, on ? 0.95 : 0, 0.15); set(music.gain, playing ? 0.9 : 0.66, 0.4); set(hush.frequency, slow < 0.7 ? 500 : playing ? (ground ? 16000 : 5200) : 6000, slow < 0.7 ? 0.05 : 0.2);
      set(mine.rate, (0.55 + 2.35 * rpm) * (0.35 + 0.65 * slow), 0.035); set(mine.drive, 0.35 + 0.95 * load, 0.04); set(mine.tone, 420 + 1500 * rpm + 2100 * load * rpm, 0.05); set(mine.vol, rpm < 0.02 ? 0 : (0.2 + 0.24 * load + 0.06 * rpm) * quiet, 0.05);
      const o = other && on ? other : null; set(theirs.vol, o ? 0.2 * o.near * quiet : 0, 0.08); if (o) { set(theirs.rate, 0.8 + 1.9 * o.rpm, 0.05); set(theirs.tone, 500 + 2200 * o.near, 0.1); set(theirs.drive, 0.9); set(theirs.pan, o.pan, 0.08); }
      const fast = clamp(v / 32, 0, 1.2); set(wind.g, (0.02 + 0.13 * fast + (ground ? 0 : 0.08)) * quiet, 0.15); set(wind.f, 320 + 700 * fast + (ground ? 0 : 260), 0.2); set(dirt.g, ground && v > 2 ? 0.05 * fast * (0.5 + load) * quiet : 0, 0.05); set(dirt.f, 900 + 1500 * fast, 0.1); set(crowd.g, 0.16 * clamp(cheer, 0, 1), 0.4); set(crowd.f, 750 + 350 * clamp(cheer, 0, 2), 0.5);
      if (state !== mode && (playing && mode !== 'playing' || !mode)) { step = 0; next = t + 0.06; } mode = state;
      if (next < t - 0.05) next = t + 0.05; if (on) while (next < t + 0.4) { plan(next, step++); next += STEP; }
    },
    sleep() { master.gain.setTargetAtTime(0, now(), 0.12); },
    get voices() { return voices; }, limit,
    note(i) { return hz(64 + key + SCALE[i % 5] + 12 * Math.floor(i / 5)); },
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
