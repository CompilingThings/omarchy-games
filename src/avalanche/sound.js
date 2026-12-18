// --- THE SOUND ---------------------------------------------------------------------
// Everything is made here, nothing is loaded. Three groups meet in one limiter: the music, the mountain (wind, skis,
// rumble) and the effects. The music is planned a little ahead on the sound card's own clock, so a slow picture never
// makes it stumble. makeSound takes any audio context, so a whole run can also be rendered to a file and measured.
const KEYS = [0, 3, -2, 5, 1, -4];                                   // each hut moves the music to a new key
const SONG = [                                                      // bass note, then the chord above it
  [[45, 60, 64, 67, 71], [41, 57, 60, 64, 67], [48, 59, 62, 64, 67], [43, 59, 62, 64, 69]],
  [[50, 57, 60, 64, 65], [52, 59, 62, 64, 67], [41, 57, 60, 64, 67], [43, 59, 62, 65, 69]],
];
const SCALE = [0, 3, 5, 7, 10];
const hz = note => 440 * 2 ** ((note - 69) / 12);
function makeSound(A) {
  const STEP = 60 / 120 / 4, R = Math.random, now = () => A.currentTime;
  const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q, to) => { const n = A.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const limit = A.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 9; limit.attack.value = 0.003; limit.release.value = 0.16; limit.connect(A.destination);
  const master = gain(0, filter('highpass', 38, 0.6, limit));

  // Two seconds of mountain: an echo that gets darker as it dies.
  const room = A.createConvolver(), len = Math.floor(A.sampleRate * 2.2), ir = A.createBuffer(2, len, A.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < len; i++) { const k = i / len; low += ((R() * 2 - 1) - low) * (0.75 * (1 - k) ** 2 + 0.05); d[i] = low * (1 - k) ** 3.2; } }
  room.buffer = ir; room.connect(gain(0.55, master));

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
  // Air and snow: a piece of noise through a moving filter.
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
  const kick = (t, v) => { thump(t, v, 155, 47, 0.3, drums); air(t, { d: 0.012, v: v * 0.25, from: 3500, out: drums }); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.42, t); duck.gain.linearRampToValueAtTime(1, t + STEP * 2.6); };
  const clap = (t, v) => { for (const k of [0, 0.011, 0.023]) air(t + k, { d: k ? 0.13 : 0.03, v: v * (k ? 1 : 0.6), from: 1500, q: 0.9, out: [drums, wet] }); };
  const hat = (t, v, d) => air(t, { a: 0.002, d, v, type: 'highpass', from: 8200, pan: 0.2, out: drums });

  // --- the mountain ---
  const outside = gain(0.45, master);                                // wind, skis and rumble together: a backdrop, under the music
  const lane = (buffer, type, f, q) => { const s = A.createBufferSource(), g = gain(0, outside), k = filter(type, f, q, g); s.buffer = buffer; s.loop = true; s.connect(k); s.start(0, R() * 3); return { f: k.frequency, g: g.gain }; };
  const wind = lane(PINK_, 'bandpass', 420, 0.7), whistle = lane(WHITE_, 'bandpass', 1300, 9), carve = lane(WHITE_, 'bandpass', 3400, 0.6), rumble = lane(BROWN_, 'lowpass', 90, 0.8), grit = lane(PINK_, 'bandpass', 500, 0.5);

  let step = 0, next = 0, bar = 0, key = 0, chord = SONG[0][0], mode = '', thud = 0, want = { near: 0, chain: 0, stage: 1 };
  function plan(t, n) {
    const i = n % 16, playing = mode === 'playing', swing = n % 2 ? STEP * 0.14 : 0, at = t + swing, { near, chain } = want;
    if (i === 0) { bar = Math.floor(n / 16); if (bar % 4 === 0) key = KEYS[(want.stage - 1) % KEYS.length]; chord = SONG[Math.floor(bar / 8) % 2][bar % 4].map(x => x + key); for (const x of chord.slice(1)) pad(t, x, playing ? 0.016 : 0.022, STEP * 16); }
    if (!playing) { if ([0, 6, 10].includes(i)) keys(t, chord[1 + (bar + i) % 4] + 12, 0.1, 1.6, 0); if (i === 0) bass(t, chord[0], 0.16, 1.2); return; }
    const fill = bar % 8 === 7 && i >= 12;
    if (i % 4 === 0 && !(fill && i === 12)) kick(t, 0.62);
    if (bar > 1 && i % 8 === 4) clap(t, 0.2);
    if (fill) clap(t, 0.05 + (i - 12) * 0.035);
    if (i % 4 === 2) hat(t, 0.085, 0.07); else hat(at, 0.02 + 0.03 * near + 0.012 * R(), 0.025);
    if ([2, 3, 6, 10, 11, 14].includes(i)) bass(at, chord[0] + (i === 11 ? 12 : i === 14 ? 7 : 0), 0.3, i % 4 === 2 ? 0.2 : 0.11);
    if (i === 3 || i === 6 || i === 11 && bar % 2) chord.slice(1).forEach((x, k) => keys(at, x, 0.1, 0.6, (k - 1.5) * 0.22));
    // The more penguins behind you, the fuller the bells on top.
    if (chain > 1 && hash(i, bar % 4 + 3) < 0.12 + Math.min(chain, 14) * 0.035) bell(at, hz(chord[1 + (i * 3 + bar) % 4] + (i % 3 ? 12 : 24)), 0.03, { d: 0.5, bright: 0.9, ratio: 2, pan: i % 4 < 2 ? -0.45 : 0.45, out: [duck, echo] });
    if (near > 0.5 && (i === 7 || i === 13 || i === 15)) thump(at, 0.3 * near, 105 - i, 60, 0.18, drums);   // drums of doom
  }

  const self = {
    // Called every frame: what is going on right now.
    tick({ on, state, near, v, inAir, edge, chain, stage, pan = 0 }) {
      const t = now(), set = (p, x, s = 0.1) => p.setTargetAtTime(x, t, s), playing = state === 'playing';
      want = { near, chain, stage };
      set(master.gain, on ? 0.95 : 0, 0.15);
      set(music.gain, playing ? 0.85 : state === 'over' ? 0.28 : 0.62, playing ? 0.3 : 0.9);
      set(hush.frequency, playing ? (inAir ? 2200 : 16000) : state === 'over' ? 900 : 5000, state === 'over' ? 0.8 : inAir ? 0.25 : 0.12);
      const gust = 0.7 + 0.3 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 2), fast = clamp(v / 32, 0, 1.2);
      set(wind.g, (playing ? 0.1 + 0.2 * fast + (inAir ? 0.16 : 0) : 0.13) * gust, 0.15); set(wind.f, 260 + 620 * fast + (inAir ? 350 : 0), 0.2);
      set(whistle.g, (playing ? 0.05 * fast : 0.02) * gust * gust + (inAir ? 0.05 : 0), 0.25); set(whistle.f, 900 + 700 * gust + 500 * fast, 0.4);
      set(carve.g, playing && !inAir && v > 3 ? 0.008 + 0.065 * Math.min(1, Math.abs(edge) * 1.2) * fast : 0, 0.04); set(carve.f, 2600 + 1900 * Math.abs(edge), 0.06);
      const close = state === 'title' ? 0.45 : state === 'over' ? 0.2 : near; set(rumble.g, 0.07 + 0.36 * close ** 1.6, state === 'over' ? 1.2 : 0.2); set(rumble.f, 70 + 150 * close, 0.2); set(grit.g, 0.2 * close ** 2.4, state === 'over' ? 0.8 : 0.2);
      // Blocks of snow landing inside the wall.
      if (on && t > thud && close > 0.25) { thud = t + lerp(0.8, 0.16, close) * (0.6 + R()); thump(t, 0.2 * close * close * (0.5 + R()), 70 + R() * 30, 30, 0.45, [fx, far]); }
      if (state !== mode && (playing || mode === 'playing' && state !== 'paused' || !mode)) { step = 0; next = t + 0.06; }
      mode = state === 'paused' ? mode : state;
      if (next < t - 0.05) next = t + 0.05;                             // the window was asleep: carry on from here
      if (on && state !== 'paused') while (next < t + 0.4) { plan(next, step++); next += STEP; }
    },
    // No picture is being drawn (another screen is in front): fade everything out instead of stopping dead.
    sleep() { master.gain.setTargetAtTime(0, now(), 0.12); },
    get voices() { return voices; }, limit,
    note(i) { const n = 69 + key + SCALE[i % 5] + 12 * Math.floor(i / 5); return hz(n); },
    caught(n, pan) { const t = now(), i = Math.min(n - 1, 11); bell(t, this.note(i), 0.2, { pan }); bell(t + 0.07, this.note(i + 2), 0.15, { pan }); this.chirp(t + 0.03, 1, pan); },
    chirp(t, v, pan, up = true) { const f = 780 + R() * 260, g = env(t, 0.012, 0.1, 0.055 * v, [fx, far], pan), k = filter('bandpass', f * 1.9, 2.5, g); osc('sawtooth', f, t, t + 0.12, k, up ? f * 1.5 : f * 0.45, 0.09); },
    lost(pan) { const t = now(); this.chirp(t, 2.2, pan, false); air(t, { d: 0.22, v: 0.16, type: 'lowpass', from: 1500, to: 300, pan }); },
    hop() { const t = now(); air(t, { a: 0.03, d: 0.16, v: 0.16, from: 700, to: 2600 }); thump(t, 0.16, 120, 190, 0.1); },
    ramp(v) { const t = now(); air(t, { a: 0.12, d: 0.6, v: 0.3, from: 400, to: 3200, q: 1.1 }); thump(t, 0.45, 95, 48, 0.28); bell(t, this.note(0), 0.07, { d: 1.2 }); bell(t + 0.06, this.note(3), 0.07, { d: 1.2 }); },
    whirl(n) { const t = now(); air(t, { a: 0.09, d: 0.2, v: 0.26, from: 500, to: 1900 + n * 400, q: 1.6, pan: n % 2 ? 0.4 : -0.4 }); bell(t + 0.05, this.note(4 + n * 2), 0.08, { d: 0.5 }); },
    land(air_, hard) { const t = now(), k = clamp(air_ / 1.6, 0.25, 1); thump(t, 0.75 * k, 125, 40, 0.3); air(t, { d: 0.12 + 0.25 * k, v: 0.34 * k, type: 'lowpass', from: 3800, to: 350 }); for (let i = 0; i < 5; i++) air(t + 0.02 + i * 0.022 * (1 + R()), { a: 0.002, d: 0.03, v: 0.13 * k, from: 1600 + R() * 2600, q: 2, pan: R() - 0.5 }); },
    trick(n) { const t = now(); [0, 2, 4, 5, 7, 9].slice(0, 3 + n).forEach((k, i) => bell(t + i * STEP * 0.5, this.note(k), 0.17, { d: 1.1, pan: (i % 2 - 0.5) * 0.5 })); },
    close(pan) { const t = now(); air(t, { a: 0.05, d: 0.2, v: 0.36, from: 3200, to: 600, q: 1.3, pan: pan * 0.9 }); bell(t + 0.03, this.note(7), 0.06, { d: 0.35, pan }); },
    crack(pan) { const t = now(); for (let i = 0; i < 4; i++) air(t + i * 0.018 * (1 + R()), { a: 0.001, d: 0.045, v: 0.3, from: 900 + R() * 1500, q: 3, pan }); thump(t, 0.3, 180, 70, 0.12); },
    snowball(pan) { const t = now(); air(t, { a: 0.15, d: 0.9, v: 0.5, type: 'lowpass', from: 120, to: 380, pan, from_: BROWN_ }); thump(t + 0.1, 0.5, 80, 34, 0.5, [fx, far]); },
    crash(tree) { const t = now(); thump(t, 0.95, 150, 36, 0.42, [fx, far]); air(t, { d: 0.5, v: 0.5, type: 'lowpass', from: 4200, to: 220 }); if (tree) this.crack(0); for (let i = 0; i < 7; i++) air(t + 0.08 + i * 0.07, { d: 0.07, v: 0.16 * (1 - i / 9), from: 500 + R() * 1200, q: 1, pan: R() - 0.5 }); osc('triangle', 330, t, t + 0.5, env(t, 0.01, 0.42, 0.12, [fx, far]), 92, 0.4); },
    hut(n) { const t = now(); [0, 2, 3, 5, 7, 8, 10].forEach((k, i) => { bell(t + i * STEP * 0.5, this.note(k), 0.16, { d: 1.7, pan: (i % 2 - 0.5) * 0.7 }); }); [0, 3, 5].forEach(k => bell(t + STEP * 4, this.note(k), 0.13, { d: 2.4, bright: 0.8, ratio: 2 })); for (let i = 0; i < Math.min(n, 14); i++) this.chirp(t + 0.2 + i * 0.06 + R() * 0.05, 0.9, R() * 1.4 - 0.7); },
    buried() { const t = now(); thump(t, 1, 95, 24, 1.6, [fx, far]); air(t, { a: 0.02, d: 2.6, v: 0.85, type: 'lowpass', from: 2600, to: 70, from_: PINK_ }); air(t, { a: 0.3, d: 2.4, v: 0.8, type: 'lowpass', from: 260, to: 50, from_: BROWN_ }); for (let i = 0; i < 6; i++) thump(t + 0.25 + i * 0.2 * (1 + R() * 0.5), 0.4 * (1 - i / 8), 80, 30, 0.4, [fx, far]); },
  };
  return self;
}
