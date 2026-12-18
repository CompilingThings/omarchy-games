// --- THE RIDING ---------------------------------------------------------------------
// The track and the bikes, with no drawing in it, so it can also be tested without a picture (ride_test.mjs).
// x runs along the track, y is up, in metres. A bike is one stiff body on two sprung wheels.
let G_ = 15;                                                        // the Moon has less
const WHEEL = 0.36, TOP = 31, BOOST_TOP = 39;
const AXLE = [-0.7, 0.72], DROP = -0.5;                              // the wheels at full reach, from the middle of the bike
const PI2 = Math.PI * 2;
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const wrap = a => a - PI2 * Math.round(a / PI2);

// --- the tracks: each has its own land, its own shape and its own favourite pieces (more letters = more often) ------------
// t table  d double  b big drop  c canyon  r rollers  w whoops  h hill  s steps  3 triple  o cliff drop  u step up  g growing waves
const TRACKS = [
  { name: 'DUST BOWL', land: 'mesa', seed: 11, gates: 4, mix: 'ttrrbhsg', hard: 0.05, when: 0, gold: 94, pace: 20.9 },
  { name: 'SAWDUST', land: 'pines', seed: 22, gates: 4, mix: 'rrgghut3b', hard: 0.15, when: 0, gold: 112, pace: 17.4 },
  { name: 'HIGH TIDE', land: 'coast', seed: 33, gates: 4, mix: 'wwddtr3o', hard: 0.2, when: 0, gold: 106, pace: 18.2 },
  { name: 'FULL HOUSE', land: 'stadium', seed: 44, gates: 4, mix: '333ddwwsut', hard: 0.25, when: 0, gold: 110, pace: 17.6 },
  { name: 'HOT LAP', land: 'volcano', seed: 55, gates: 4, mix: 'cccbdhor', hard: 0.3, when: 0, gold: 87, pace: 21.5 },
  { name: 'ONE SMALL JUMP', land: 'moon', seed: 66, gates: 4, mix: 'ttbdcrg', hard: 0.2, when: 0, gold: 120, pace: 17.7 },
  { name: 'RATTLESNAKE', land: 'mesa', seed: 77, gates: 5, mix: 'wwwccgdob', hard: 0.5, when: 1, gold: 129, pace: 19.8 },
  { name: 'LOST AXE', land: 'pines', seed: 88, gates: 5, mix: 'ooubbch3d', hard: 0.5, when: 1, gold: 127, pace: 20.7 },
  { name: 'SHIPWRECK', land: 'coast', seed: 99, gates: 5, mix: 'ccddbsug', hard: 0.6, when: 1, gold: 131, pace: 19.5 },
  { name: 'LAST CALL', land: 'stadium', seed: 111, gates: 5, mix: '33wwddduss', hard: 0.7, when: 1, gold: 148, pace: 16.6 },
  { name: 'EMBER ROAD', land: 'volcano', seed: 122, gates: 5, mix: 'ccccobbdw', hard: 0.8, when: 1, gold: 116, pace: 21.8 },
  { name: 'DARK SIDE', land: 'moon', seed: 133, gates: 5, mix: 'cbbddoc3', hard: 0.7, when: 1, gold: 129, pace: 19.5 },
];
const PIECES = { t: 'table', d: 'double', b: 'big', c: 'canyon', r: 'rollers', w: 'whoops', h: 'climb', s: 'steps', 3: 'triple', o: 'drop', u: 'stepup', g: 'waves' };
// How much the bike levels itself in the air: a third on the first track, nothing from the middle of the list on.
const helpOf = spec => lim(0.34 - spec.hard * 0.9, 0, 0.5);
// How crooked a landing may be (radians) before it is a crash.
const limitOf = spec => lim(0.88 - spec.hard * 0.3, 0.64, 0.88);
// Seconds of fuel for a stretch, and what each medal asks for.
const fuelFor = (spec, long, n) => long / (spec.pace ?? 18.5) * (spec.gates ? 1.27 - 0.1 * (n - 1) / spec.gates - spec.hard * 0.08 : Math.max(0.98, 1.36 - n * 0.05));
const MEDAL_AT = [0, 1.15, 1.06, 1];
const gravityOf = land => land === 'moon' ? 6.5 : 15;

// --- the track: curves between knots. A knot may leave in another direction than it arrives: that is the lip of a jump.
class Track {
  constructor(rnd, spec) { this.rnd = rnd; this.spec = spec; this.far = Math.min(1.75, (15 / G_) ** 0.75); this.deep = spec.land === 'stadium' ? 5 : 34; this.end = 1e9; this.k = [{ x: -60, y: 0, a: 0, b: 0 }]; this.base = [{ x: -60, y: 0 }]; this.gates = []; this.marks = []; this.gaps = []; this.stage = 1; this.x = -60; this.y = 0; this.last = ''; this.from = 0; this.run(95); }
  to(dx, dy, inn, out = inn, base = true) { this.x += dx; this.y += dy; this.k.push({ x: this.x, y: this.y, a: inn, b: out }); if (base) this.level(); return this; }
  level(dx = 0, y = this.y) { this.base.push({ x: this.x + dx, y }); }
  mark(type, o = {}) { this.marks.push({ type, x: this.x, y: this.y, ...o }); }
  run(len, dy = 0) { return this.to(len, dy, 0); }

  find(list, x, hint) {
    let i = lim(hint, 0, list.length - 2);
    while (i > 0 && list[i].x > x) i--;
    while (i < list.length - 2 && list[i + 1].x <= x) i++;
    return i;
  }
  h(x) {
    const i = this.ih = this.find(this.k, x, this.ih ?? 0), p = this.k[i], q = this.k[i + 1], w = q.x - p.x, t = lim((x - p.x) / w, 0, 1), u = 1 - t;
    return p.y * u * u * (1 + 2 * t) + p.b * w * t * u * u + q.y * t * t * (3 - 2 * t) - q.a * w * t * t * u;
  }
  slope(x) { return (this.h(x + 0.15) - this.h(x - 0.15)) / 0.3; }
  // The land beside the track, without the jumps.
  land(x) { const i = this.ib = this.find(this.base, x, this.ib ?? 0), p = this.base[i], q = this.base[i + 1], t = lim((x - p.x) / (q.x - p.x), 0, 1); return p.y + (q.y - p.y) * t * t * (3 - 2 * t); }

  // --- the pieces ---
  lip(len, high, steep, base) { this.to(len * 0.45, high * 0.16, steep * 0.45, steep * 0.45, false); this.to(len * 0.55, high * 0.84, steep, 0, false); if (base !== undefined) this.level(0, base); }
  down(len, high, base) { this.to(len, -high, -0.02, 0, false); this.level(0, base ?? this.y); }
  table(size) { const y = this.y, high = 2 + size * 1.3; this.mark('table'); this.lip(8 + size * 2, high, 0.52 + size * 0.14, y); this.to((8 + size * 11) * this.far, 0, 0, -0.2, false); this.down(9 + size * 4, high, y); this.run(14); }
  double(size) { const y = this.y, high = 2.2 + size * 1.5, gap = (11 + size * 13) * this.far; this.mark('double', { gap }); this.lip(8 + size * 2.5, high, 0.56 + size * 0.14, y); this.to(1.6, -high * 0.8, -0.5, -0.3, false); this.to(gap * 0.5, 0, 0.1, 0.1, false); this.to(gap * 0.5 - 1.6, high * 0.8, 0.5, -0.12, false); this.down(11 + size * 4, high, y); this.run(15); }
  big(size) { const y = this.y, high = 3 + size * 1.5, fall = 7 + size * 6; this.mark('big'); this.lip(11 + size * 2, high, 0.6 + size * 0.14, y); this.to(1.6, -high, -0.6, -0.1, false); this.level(0, y); this.to(8, -0.6, -0.15); this.to((38 + size * 12) * this.far, -fall, -0.14, -0.14); this.to(16, -0.8, 0); this.run(10); }
  canyon(size) { const y = this.y, high = 2.6 + size * 0.6, gap = (15 + size * 11) * this.far, deep = this.deep; this.run(26); this.mark('canyon', { gap }); this.lip(10, high, 0.6); this.level(-0.6, y); const a = this.x + 0.35;
    this.to(0.7, -high - deep, -20, 0, false); this.level(1.4, y - deep); this.to(gap - 2.4, 0, 0, 0, false); this.level(-1.2, y - deep); this.to(1, deep + 0.4, 20, 0, false); this.gaps.push({ a, b: this.x - 0.2, y: y - 4, floor: y - deep }); this.level(0.8, y); this.to(7, -0.1, -0.06, -0.06, false); this.down(14, 0.3, y); this.run(16); }
  rollers(n, size) { for (let i = 0; i < n; i++) { const w = 9 + this.rnd() * 3, h = 0.7 + size * 0.7; this.to(w / 2, h, 0, 0, false); this.to(w / 2, -h, 0); } this.run(8); }
  whoops(n) { for (let i = 0; i < n; i++) { this.to(2.5, 0.42, 0, 0, false); this.to(2.5, -0.42, 0); } this.run(10); }
  climb(size) { const h = 4 + size * 4; this.to(14, 1.2, 0.22); this.to(22, h, 0.22 + size * 0.06); this.to(12, 1.2, 0); this.run(5); }
  triple(size) { const y = this.y, n = 3 + Math.floor(this.rnd() * 3); for (let i = 0; i < n; i++) { const h = 1.3 + size * 0.8 + (i % 2) * 0.5, w = (7.5 + size * 2.5) * Math.sqrt(this.far); this.mark('triple'); this.to(w * 0.5, h, 0.34, -0.05, false); this.to(w * 0.5, -h, 0, 0, false); this.level(0, y); } this.run(12); }
  drop(size) { const y = this.y, fall = 5 + size * 4; this.mark('drop'); this.run(16); this.to(6, 0.5, 0.14, 0, false); this.to(1.5, -fall * 0.55, -2.2, -0.7, false); this.level(0, this.y); this.to(16 * this.far, -fall * 0.45 - 3, -0.2, -0.2); this.to(18, -1.2, 0); this.run(8); }
  stepup(size) { const y = this.y, up = 2.5 + size * 2; this.mark('stepup'); this.lip(9, 2.4 + size, 0.6, y); this.to(1.4, -1.8 - size, -0.4, 0.1, false); this.to(7 * this.far, 1.2 + size * 0.5, 0.3, 0.3, false); this.to(6, up - 1.8 - size * 0.5 + 0.6 + size, 0, 0); this.run(16); }
  waves(size) { for (let i = 0; i < 5; i++) { const w = 8 + i * 1.7, h = 0.6 + i * (0.35 + size * 0.2); this.to(w / 2, h, 0, 0, false); this.to(w / 2, -h, 0); } this.run(10); }
  steps(size) { for (let i = 0; i < 3; i++) { const y = this.y; this.lip(8, 1.8 + size, 0.46, y); this.to(1, -0.3, -0.1, -0.1, false); this.to(13, 0.1, 0, 0); } this.to(34, -5 - size * 3, 0); this.run(8); }

  grow(to) {
    const { mix, hard, gates } = this.spec;
    while (this.x < to && this.end > 1e8) {
      const s = this.stage, rise = gates ? lim((s - 1) / gates, 0, 1) * 0.35 : lim((s - 1) / 7, 0, 0.9), size = lim(hard * 0.7 + rise + this.rnd() * 0.4, 0, 1);
      if (this.x - this.from > 370 + Math.min(s, 5) * 25) {              // the fuel gate, on a quiet stretch
        const last = s === gates; this.run(30); this.gates.push({ x: this.x, y: this.y, n: s, long: this.x - this.from, last }); this.from = this.x; this.stage++; this.run(last ? 260 : 45); if (last) this.end = this.x; continue;
      }
      let list = [...mix].filter(k => k !== this.last); if (this.y < -7) list = ['h', 'u', 'h']; if (this.y > 9) list = ['b', 'o'];
      if (!this.warm) { this.warm = 1; list = ['r']; }
      let k = list[Math.floor(this.rnd() * list.length)], n = this.rnd(); if ('bo'.includes(k) && this.y < 2 && this.last !== 'h') k = 'h'; this.last = k;
      if (k === 'r') this.rollers(3 + Math.floor(n * 3), size); else if (k === 'w') this.whoops(5 + Math.floor(n * 5)); else this[PIECES[k]](size);
    }
  }
  // Forget what lies far behind.
  trim(x) { for (const [list, name] of [[this.k, 'ih'], [this.base, 'ib']]) { let n = 0; while (n < list.length - 3 && list[n + 2].x < x) n++; if (n > 40) { list.splice(0, n); this[name] = 0; } } this.marks = this.marks.filter(m => m.x > x); this.gaps = this.gaps.filter(g => g.b > x); this.gates = this.gates.filter(g => g.x > x); }
}

// --- the bike -----------------------------------------------------------------------
// Tricks in the air, in the order of the buttons. reach: seconds to stretch all the way out. spin: a trick that must go all the way round.
const TRICKS = [{ name: 'NO-HANDER', worth: 100, reach: 0.24 }, { name: 'SUPERMAN', worth: 200, reach: 0.34 }, { name: 'NAC-NAC', worth: 130, reach: 0.26 }, { name: 'HEEL CLICKER', worth: 160, reach: 0.28 }, { name: 'TAILWHIP', worth: 260, spin: 0.9 }, { name: 'CLIFFHANGER', worth: 240, reach: 0.4 }];
let SPRING = 82, SINK = 7, RISE = 24;
const BACK_ON = 0.22;                                                // seconds to get back on the bike after letting go
// want: the trick whose button is held, or -1. b.ext: how far out the rider is, 0..1 (for a spin: how far round).
function stunt(b, want, dt) {
  if (b.ground) { b.ext = b.trick >= 0 && !TRICKS[b.trick].spin ? Math.max(0, b.ext - dt / BACK_ON) : 0; if (!b.ext) b.trick = -1; return; }
  if (b.trick < 0) { if (want < 0 || b.air < 0.06) return; b.trick = want; b.ext = 0; b.counted = false; }
  const T = TRICKS[b.trick];
  if (T.spin) { b.ext += dt / T.spin; if (b.ext >= 1) { b.done.push({ i: b.trick, held: 0 }); b.trick = -1; b.ext = 0; } return; }
  b.ext = lim(b.ext + (want === b.trick ? dt / T.reach : -dt / BACK_ON), 0, 1);
  if (b.ext > 0.9) { if (!b.counted) { b.counted = true; b.done.push({ i: b.trick, held: 0 }); } b.done[b.done.length - 1].held += dt; }
  if (!b.ext) b.trick = -1;
}
const offBike = b => b.trick >= 0 && (TRICKS[b.trick].spin ? b.ext > 0.1 && b.ext < 0.93 : b.ext > 0.55);
const makeBike = (x, track) => ({ trick: -1, ext: 0, counted: false, done: [], x, y: track.h(x) + WHEEL + 0.42, vx: 0, vy: 0, a: 0, w: 0, lean: 0, gas: 0, wheels: [0, 1].map(() => ({ c: 0, on: false, spin: 0, nx: 0, ny: 1, push: 0, x, y: 0 })), air: 0, turned: 0, ground: true, boost: 0, wheelie: 0, down: false, top: 1, speed: 0, safe: 0 });
const TOUCH = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].map(d => [d, Math.sqrt(WHEEL * WHEEL - d * d)]);
// One step. inn: gas 0..1, brake 0..1, lean -1 (back) .. 1 (forward). Returns what happened: landed, jumped, crashed, fell.
function ride(b, track, inn, dt) {
  stunt(b, inn.trick ?? -1, dt); const out = {}, c = Math.cos(b.a), s = Math.sin(b.a); let fx = 0, fy = -G_, spin = 0, touching = 0, steepest = 0;
  b.gas += (inn.gas - b.gas) * Math.min(1, dt * 14); b.lean += (inn.lean - b.lean) * Math.min(1, dt * 11);
  const fast = b.boost > 0, top = (fast ? BOOST_TOP : TOP) * b.top; if (fast) b.boost -= dt;
  for (let i = 0; i < 2; i++) {
    const w = b.wheels[i], rx = AXLE[i] * c - DROP * s, ry = AXLE[i] * s + DROP * c, wx = b.x + rx, wy = b.y + ry;
    let lift = -9, nx = 0, ny = 1;
    for (const [d, r] of TOUCH) { const l = track.h(wx + d) + r - wy; if (l > lift) { lift = l; nx = -d / WHEEL; ny = r / WHEEL; } }
    // The tyre is round, but the ground is mostly smooth: take the slope there, unless it is a step or a lip.
    const m = track.slope(wx), q = Math.hypot(1, m); if (Math.abs(-m / q - nx) < 0.35) { nx = -m / q; ny = 1 / q; }
    const deep = lift * ny, on = deep > 0; w.on = on; w.nx = nx; w.ny = ny; w.push = 0;
    if (on) {
      touching++; steepest = Math.max(steepest, deep);
      const px = rx - nx * (WHEEL - Math.min(deep, 0.3)), py = ry - ny * (WHEEL - Math.min(deep, 0.3)), vx = b.vx - b.w * py, vy = b.vy + b.w * px, vn = vx * nx + vy * ny;
      // Suspension: sinks quickly and deep, comes back slowly. The stop at the very end only takes speed away, it never throws the bike up.
      const push = Math.max(0, SPRING * deep + (deep > 0.24 ? (vn < 0 ? 900 : 40) * (deep - 0.24) : 0) - vn * (vn < 0 ? SINK + 30 * deep : RISE)); w.push = push;
      const tx = ny, ty = -nx, vt = vx * tx + vy * ty; let along = -vt * 0.035 - Math.sign(vt) * Math.min(0.25, Math.abs(vt));
      if (i === 0 && b.gas > 0.02) along += b.gas * Math.min(push * 2 + 5, (fast ? 30 : 22) * lim(1.15 - vt / top * 1.15, 0, 1));
      if (inn.brake > 0) along -= inn.brake * Math.sign(vt) * Math.min(push * 0.85, Math.abs(vt) * 8);
      const gx = push * nx + along * tx, gy = push * ny + along * ty; fx += gx; fy += gy; spin += px * gy - py * gx; w.spin = vt / WHEEL;
    } else if (i === 0) w.spin += (b.gas * 95 - w.spin) * dt * 2.5 * b.gas;
    w.c += ((on ? lim(deep, 0, 0.34) : 0) - w.c) * Math.min(1, dt * (on ? 60 : 14)); w.x = wx; w.y = wy;
  }
  const speed = Math.hypot(b.vx, b.vy); b.speed = speed; fx -= b.vx * speed * 0.0016; fy -= b.vy * speed * 0.0016;
  const I = 0.62, tilt = wrap(b.a - Math.atan(track.slope(b.x + b.vx * 0.05)));
  if (touching === 0) {
    // In the air: leaning turns the bike. Left alone it stops turning; on the easy tracks it also lines up with the landing a little.
    const want = -b.lean * 6.9;
    const help = track.help ??= helpOf(track.spec);
    if (Math.abs(b.lean) > 0.12) b.w += (want - b.w) * Math.min(1, dt * 5.5);
    else { const t = lim((b.vy + Math.sqrt(Math.max(0, b.vy ** 2 + 2 * G_ * Math.max(0, b.y - track.h(b.x) - 0.8)))) / G_, 0, 1.2), off = wrap(b.a - Math.atan(lim(track.slope(b.x + b.vx * t), -0.7, 0.7))); b.w += (-b.w * 3.4 - (Math.abs(off) < 1.15 ? off * 9 * help : 0)) * dt; }
    b.w += b.gas * 2.9 * dt;                                              // a spinning back wheel lifts the nose
    b.turned += b.w * dt;
  } else {
    spin += -b.lean * (touching === 2 ? 7.5 : 6.4); spin -= b.w * 1.5;
    if (!b.wheels[1].on && tilt > 0.5) spin -= (tilt - 0.5) * 26;         // holds a wheelie before it goes over
  }
  b.vx += fx * dt; b.vy += fy * dt; b.w = lim(b.w + spin / I * dt * (touching ? 1 : 0), -11, 11); b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;

  const was = b.ground; if (touching) { if (!was) { out.landed = { air: b.air, turned: b.turned, tilt: wrap(b.a - Math.atan(track.slope(b.x))), hard: Math.max(0, -(b.vx * b.wheels[0].nx + b.vy * b.wheels[0].ny)), tricks: b.done, late: offBike(b) }; b.done = []; b.ground = true; if (out.landed.late) out.crashed = true; } b.air = 0; b.turned = 0; }
  else { b.air += dt; if (was && b.air > 0.1) { b.ground = false; out.jumped = true; } }
  b.wheelie = b.wheels[0].on && !b.wheels[1].on && tilt > 0.2 ? b.wheelie + dt : b.wheels[1].on ? 0 : b.wheelie;

  // What must never touch the ground: the helmet and the rider's back.
  const head = (hx, hy, r) => { const x = b.x + hx * c - hy * s, y = b.y + hx * s + hy * c; return y - r < track.h(x) && !track.gaps.some(g => x > g.a && x < g.b); };
  const late = out.landed && out.landed.air > 0.3 && Math.abs(out.landed.tilt) > (out.landed.air > 0.6 ? track.limit ??= limitOf(track.spec) : 1);   // short hops are forgiven more
  // A crooked landing costs speed.
  if (out.landed && out.landed.air > 0.3) { const k = 1 - Math.min(0.3, Math.max(0, Math.abs(out.landed.tilt) - 0.22) * 0.7); b.vx *= k; out.landed.lost = 1 - k; }
  for (const g of track.gaps) if (b.x > g.a && b.x < g.b && b.y < g.y) out.fell = g;
  if (late || head(0.2, 1.12, 0.2) || head(-0.4, 0.75, 0.15)) out.crashed = true;
  if (b.x > 0 && steepest > 1.2) out.crashed = true;
  return out;
}

// --- a rider who is not you. trick: how often a big jump becomes a flip.
function think(b, track, mind, dt) {
  const inn = mind.inn ??= { gas: 1, brake: 0, lean: 0 };
  if ((mind.wait = (mind.wait ?? 0) - dt) > 0) return inn; mind.wait = mind.react ?? 0.05;
  inn.gas = 1; inn.brake = 0; inn.lean = 0; inn.trick = -1;
  if (b.ground) { mind.flip = mind.show = undefined; const tilt = wrap(b.a - Math.atan(track.slope(b.x))); if (tilt > 0.3) { inn.gas = 0.3; inn.lean = 0.6; } return inn; }
  let t = 0; const top = () => b.y + b.vy * t - G_ / 2 * t * t; while (t < 4 && top() > track.h(b.x + b.vx * t) + 0.75) t += 0.05;
  const off = wrap(b.a - Math.atan(lim(track.slope(b.x + b.vx * t), -0.8, 0.8))); inn.gas = t < 0.12 ? 1 : 0;
  // A show-off picks a trick on most big jumps, and is back on the bike in time.
  if (mind.flair && mind.show === undefined && b.air > 0.1) { const k = Math.floor(mind.rnd() * 6); mind.show = mind.rnd() < mind.flair && t > (TRICKS[k].spin ? 1.35 : 1) ? k : -1; }
  if (mind.show >= 0) { if (TRICKS[mind.show].spin ? b.trick !== mind.show && !b.done.length && t > 1.25 : t > 0.5) inn.trick = mind.show; else if (TRICKS[mind.show].spin && b.done.length) mind.show = -1; }
  if (mind.flip === undefined && b.air > 0.1) mind.flip = t > 1.25 && mind.rnd() < mind.trick ? (mind.rnd() < 0.8 ? 1 : -1) * (t > 2.35 ? 2 : 1) : 0;
  if (mind.flip) { const left = Math.abs(mind.flip) * PI2 - b.turned * Math.sign(mind.flip); if (left > 0.75) { inn.lean = -Math.sign(mind.flip); return inn; } mind.flip = 0; }
  if (Math.abs(off) > 0.12) inn.lean = lim(off * 1.6 + b.w * 0.25, -1, 1);
  return inn;
}
