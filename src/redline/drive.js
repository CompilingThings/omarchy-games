// --- the tracks and the driving -----------------------------------------------------------
// No pictures in here, so it can be tested by itself: node drive_test.mjs. Metres, seconds, radians.
// x and z lie flat, y is up. Heading 0 looks along +x, and turning right makes it grow. d = metres right of the middle of the road.
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const ease3 = (x, a, b) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Corners: [x, z, radius, height, name]. The start line is halfway between the last corner and the first. The pits are on the right.
// half: half the width of the road. wall: how far the walls stand from its edge. from, hours: the race's clock.
const TRACKS = [
  { name: 'LE MAINLINE', land: 'forest', laps: 4, from: 16, hours: 24, half: 6.5, wall: 11, rain: [], corners: [[430, 0, 75, 3, 'SUDO CORNER'], [560, 200, 70, 5, 'GRUB ESSES'], [460, 430, 90, 9, 'GRUB ESSES'], [640, 720, 55, 14, 'KERNEL CORNER'], [250, 1000, 26, 8, 'FORK() HAIRPIN'], [90, 700, 100, 4, 'TUX CURVES'], [-150, 780, 70, 2, 'TUX CURVES'], [-330, 470, 80, 3, 'THE PIPE'], [-590, 420, 45, 2, 'EXIT 0'], [-470, 0, 75, 2, 'MAIN()']] },
  { name: 'AUR CANYON', land: 'canyon', laps: 4, from: 14, hours: 10, half: 6.5, wall: 9, rain: [], corners: [[380, 0, 45, 0, 'MAKEPKG'], [430, 270, 50, 8, 'PKGBUILD BEND'], [660, 380, 45, 16, 'ORPHAN CORNER'], [560, 660, 70, 22, 'ORPHAN CORNER'], [250, 480, 50, 14, 'DEPENDENCY HELL'], [40, 690, 28, 10, '-SYU HAIRPIN'], [-190, 470, 60, 6, 'THE MIRROR'], [-470, 520, 50, 8, 'PACMAN CORNER'], [-520, 0, 70, 0, 'YAY!']] },
  { name: 'PORT 443', land: 'harbour', laps: 4, from: 17, hours: 12, half: 6.5, wall: 7, rain: [0.35, 0.75], corners: [[480, 0, 32, 1, 'HANDSHAKE'], [500, 260, 40, 2, 'TLS TURN'], [270, 330, 45, 3, 'TLS TURN'], [420, 590, 40, 4, 'FIREWALL'], [110, 690, 30, 3, 'TIMEOUT HAIRPIN'], [-40, 410, 55, 2, 'PING / PONG'], [-290, 640, 45, 2, 'PING / PONG'], [-600, 470, 60, 1, 'LOCALHOST'], [-480, 0, 55, 1, 'ACK']] },
  { name: 'TILING CITY', land: 'city', laps: 3, from: 20, hours: 9, half: 6, wall: 2.2, rain: [], corners: [[430, 0, 24, 0, 'SUPER + →'], [430, 250, 22, 0, 'SPLIT LEFT'], [170, 250, 22, 0, 'FULLSCREEN'], [170, 470, 22, 0, 'GAPS IN'], [520, 470, 26, 0, 'GAPS OUT'], [520, 730, 24, 0, 'WORKSPACE 4'], [-170, 730, 26, 0, 'WORKSPACE 5'], [-170, 490, 22, 0, 'FLOATING'], [-420, 490, 24, 0, 'SCRATCHPAD'], [-420, 0, 26, 0, 'SUPER + W']] },
  { name: 'MOUNT ROOT', land: 'alps', laps: 3, from: 11, hours: 12, half: 6, wall: 8, rain: [], corners: [[370, 0, 50, 0, 'FSTAB'], [590, 270, 60, 16, 'INODE RISE'], [430, 520, 34, 32, 'INODE RISE'], [590, 790, 36, 46, 'CHROOT'], [250, 960, 60, 56, '/DEV/NULL'], [90, 650, 45, 44, 'SYMLINK'], [-140, 860, 36, 48, 'SYMLINK'], [-390, 650, 60, 30, 'UMOUNT DROP'], [-280, 360, 50, 14, 'UMOUNT DROP'], [-540, 230, 45, 4, 'FSCK'], [-460, 0, 45, 0, 'SYNC']] },
  { name: 'COLD BOOT', land: 'polar', laps: 5, from: 15, hours: 18, half: 7, wall: 11, rain: [], corners: [[430, 0, 110, 2, 'POST'], [720, 330, 150, 6, 'BIOS BEND'], [430, 660, 100, 10, 'INITRAMFS'], [70, 500, 110, 8, 'PID 1'], [-150, 830, 60, 4, 'LOGIN:'], [-540, 720, 110, 3, 'DISPLAY 0'], [-640, 290, 130, 2, 'DAEMONS'], [-440, 0, 85, 2, 'READY.']] },
];
const GAP = 2, PIT = { from: -190, to: 190, box: 10, ramp: 70, speed: 26, stop: 4.2, open: 64 };
class Circuit {
  constructor(spec) {
    this.spec = spec; this.half = spec.half; const c = spec.corners, n = c.length, pts = [], start = [(c[n - 1][0] + c[0][0]) / 2, (c[n - 1][1] + c[0][1]) / 2, (c[n - 1][3] + c[0][3]) / 2]; this.tight = [];
    // Straights joined by arcs, then the joints are softened the way a real road is.
    const add = (x, z, y, i) => { const l = pts[pts.length - 1]; if (!l || Math.hypot(x - l[0], z - l[1]) > 1e-6) pts.push([x, z, y, i]); }; add(...start, -1);
    for (let i = 0; i < n; i++) {
      const p = c[i], a = c[(i + n - 1) % n], b = c[(i + 1) % n], ua = Math.atan2(p[1] - a[1], p[0] - a[0]), ub = Math.atan2(b[1] - p[1], b[0] - p[0]), by = turn(ub - ua), cut = p[2] * Math.tan(Math.abs(by) / 2), side = Math.sign(by);
      this.tight.push([i, cut, Math.hypot(p[0] - a[0], p[1] - a[1])]); const sx = p[0] - Math.cos(ua) * cut, sz = p[1] - Math.sin(ua) * cut, cx = sx - Math.sin(ua) * side * p[2], cz = sz + Math.cos(ua) * side * p[2], steps = Math.max(4, Math.ceil(Math.abs(by) * p[2] / 3));
      for (let k = 0; k <= steps; k++) { const t = ua + by * k / steps; add(cx + Math.sin(t) * side * p[2], cz - Math.cos(t) * side * p[2], p[3], i); }
    }
    pts.push([...start, -1]); let total = 0; const at = [0]; for (let i = 1; i < pts.length; i++) at.push(total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const N = this.n = Math.round(total / GAP); let X = [], Z = [], Y = []; this.corner = new Int16Array(N).fill(-1);
    for (let i = 0, j = 0; i < N; i++) { const s = i / N * total; while (at[j + 1] < s) j++; const t = (s - at[j]) / (at[j + 1] - at[j]), p = pts[j], q = pts[j + 1]; X.push(p[0] + (q[0] - p[0]) * t); Z.push(p[1] + (q[1] - p[1]) * t); Y.push(p[2] + (q[2] - p[2]) * t); if (p[3] === q[3]) this.corner[i] = p[3]; }
    const soft = (A, r, times) => { for (let k = 0; k < times; k++) { const B = new Array(N); let sum = 0; for (let i = -r; i <= r; i++) sum += A[(i + N) % N]; for (let i = 0; i < N; i++) { B[i] = sum / (2 * r + 1); sum += A[(i + r + 1) % N] - A[(i - r + N) % N]; } A = B; } return A; };
    X = soft(X, 3, 3); Z = soft(Z, 3, 3); Y = soft(Y, 26, 3); this.x = X; this.z = Z; this.y = Y; this.h = new Array(N); let k = new Array(N); this.s = new Array(N); total = 0;
    for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N; this.h[i] = Math.atan2(Z[b] - Z[a], X[b] - X[a]); }
    for (let i = 0; i < N; i++) { const b = (i + 1) % N; this.s[i] = total; total += Math.hypot(X[b] - X[i], Z[b] - Z[i]); } this.length = total; this.step = total / N;
    for (let i = 0; i < N; i++) k[i] = turn(this.h[(i + 2) % N] - this.h[(i + N - 2) % N]) / (4 * this.step); this.k = soft(k, 3, 2); this.bank = soft(this.k.map(k => lim(k * 4.5, -0.1, 0.1)), 12, 2);
    this.line = this.racingLine(); this.fast = this.limits(1, 88); this.slow = this.limits(0.62, 70);
  }
  // Pull a string tight between the edges of the road: that is nearly the fastest line.
  racingLine() {
    const N = this.n, d = new Float64Array(N), room = this.half - 1.35, hop = 6; const X = i => this.x[i] - Math.sin(this.h[i]) * d[i], Z = i => this.z[i] + Math.cos(this.h[i]) * d[i];
    for (const reach of [24, 12, hop]) for (let round = 0; round < 90; round++) for (let i = 0; i < N; i++) { const a = (i + N - reach) % N, b = (i + reach) % N, mx = (X(a) + X(b)) / 2 - this.x[i], mz = (Z(a) + Z(b)) / 2 - this.z[i]; d[i] = lim(d[i] + (-Math.sin(this.h[i]) * mx + Math.cos(this.h[i]) * mz - d[i]) * 0.6, -room, room); }
    const px = [], pz = []; for (let i = 0; i < N; i++) { px.push(X(i)); pz.push(Z(i)); }
    this.lineK = px.map((_, i) => { const a = (i + N - 5) % N, b = (i + 5) % N, h1 = Math.atan2(pz[i] - pz[a], px[i] - px[a]), h2 = Math.atan2(pz[b] - pz[i], px[b] - px[i]); return turn(h2 - h1) / (Math.hypot(px[b] - px[a], pz[b] - pz[a]) / 2); }); return d;
  }
  // The highest speed that still makes every corner: grip on the line, then braking backwards and pulling forwards.
  limits(grip, top) {
    const N = this.n, v = this.lineK.map(k => { const a = Math.abs(k), g = G0 * grip * 0.93, w = DOWN * grip * 0.93; return a <= w * 1.02 ? top : Math.min(top, Math.sqrt(g / (a - w))); });
    for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) { const n = v[(i + 1) % N]; v[i] = Math.min(v[i], Math.sqrt(n * n + 2 * this.step * (G0 + DOWN * n * n) * grip * 0.72)); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) { const p = v[(i + N - 1) % N]; v[i] = Math.min(v[i], Math.sqrt(p * p + 2 * this.step * Math.max(0.2, Math.min(11 * grip, POWER * (grip < 1 ? 0.8 : 1) / Math.max(p, 8)) - DRAG * p * p))); } return v;
  }
  wrap(s) { return ((s % this.length) + this.length) % this.length; }
  // Where a point is: searches near the last place, so the far side of a hairpin is never mistaken for this one.
  find(x, z, near = -1) {
    const N = this.n; let best = near, d2 = 1e18; const look = i => { const j = ((i % N) + N) % N, q = (this.x[j] - x) ** 2 + (this.z[j] - z) ** 2; if (q < d2) { d2 = q; best = j; } };
    if (near < 0) for (let i = 0; i < N; i++) look(i); else for (let i = near - 12; i <= near + 20; i++) look(i);
    const h = this.h[best], dx = x - this.x[best], dz = z - this.z[best], along = dx * Math.cos(h) + dz * Math.sin(h); return { i: best, s: this.wrap(this.s[best] + along), d: -dx * Math.sin(h) + dz * Math.cos(h) };
  }
  sample(list, s) { const f = this.wrap(s) / this.step, i = Math.floor(f) % this.n, a = list[i], b = list[(i + 1) % this.n]; return a + (b - a) * (f - Math.floor(f)); }
  heading(s) { const f = this.wrap(s) / this.step, i = Math.floor(f) % this.n, a = this.h[i]; return a + turn(this.h[(i + 1) % this.n] - a) * (f - Math.floor(f)); }
  place(s, d) { const h = this.heading(s); return { x: this.sample(this.x, s) - Math.sin(h) * d, z: this.sample(this.z, s) + Math.cos(h) * d, h }; }
  height(s, d) { return this.sample(this.y, s) - lim(d, -this.half - 3, this.half + 3) * this.sample(this.bank, s); }
  // Distance from the start line, also just before it: -190 .. +190 is the pit straight.
  fromLine(s) { s = this.wrap(s); return s > this.length / 2 ? s - this.length : s; }
  // The pit lane: how far right of the road's middle it runs, or 0 where there is none.
  lane(s) { const q = this.fromLine(s), out = this.half + 7.5; return q < PIT.from || q > PIT.to ? 0 : out * ease3(q, PIT.from, PIT.from + PIT.ramp) * (1 - ease3(q, PIT.to - PIT.ramp, PIT.to)); }
  wallAt(s, side) { const q = this.fromLine(s), tyres = this.tyres?.[Math.floor(this.wrap(s) / this.step) % this.n] === side ? 2.1 : 0; if (side > 0 && q > PIT.from + PIT.open && q < PIT.to - PIT.open) return this.half + 1.6; if (side < 0 && Math.abs(q) < 210) return this.half + 2.4; return this.half + this.spec.wall - tyres; }
}

// --- the car ---
const G0 = 17, DOWN = 0.0031, POWER = 520, DRAG = 0.00078, TOP = 88;
const makeCar = (track, s, d = 0) => { const p = track.place(s, d); return { x: p.x, z: p.z, h: p.h, vx: 0, vz: 0, r: 0, steer: 0, gas: 0, brake: 0, v: 0, s, d, i: Math.floor(track.wrap(s) / track.step) % track.n, slip: 0, spin: 0, squeal: 0, off: 0, kerb: 0, tyres: 1, fuel: 1, damage: 0, tow: 0, dist: track.fromLine(s), pit: null, y: 0, hit: 0, wet: 0 }; };
// One step. inn: gas, brake 0..1, steer -1..1. use: how much fuel and tyre a metre costs.
function drive(c, track, inn, dt, use = { fuel: 0, tyres: 0 }) {
  const out = {}; c.hit = Math.max(0, c.hit - dt * 3);
  if (c.pit) return pitDrive(c, track, dt, out);
  const u = Math.max(0.1, Math.hypot(c.vx, c.vz)), over = Math.abs(c.d) - track.half; c.kerb = over > -0.5 && over < 1.3 ? 1 : 0; c.off = ease(c.off, over > 1.3 ? 1 : 0, 14, dt);
  const tyre = 0.82 + 0.18 * Math.min(1, c.tyres * 1.6), grip = (G0 + DOWN * u * u) * (1 - 0.36 * c.off) * tyre * (1 - 0.2 * c.wet);
  c.gas = ease(c.gas, c.fuel > 0 ? inn.gas : inn.gas * 0.45, 12, dt); c.brake = ease(c.brake, inn.brake, 16, dt); c.steer = ease(c.steer, inn.steer, inn.steer * c.steer < 0 || Math.abs(inn.steer) < Math.abs(c.steer) ? 11 : 5.5, dt);
  // Steering asks for a turn a little tighter than the tyres can hold, so too much speed runs wide instead of spinning.
  const most = Math.min(0.12, grip * 1.1 / (u * u)), want = c.steer * most * u * lim(u / 3, 0, 1), beta = turn(Math.atan2(c.vz, c.vx) - c.h), slide = u > 2 ? beta : 0;
  const push = Math.max(0, c.gas - 0.75) * lim((34 - u) / 20, 0, 1) * Math.abs(c.steer) * Math.sign(c.steer) * 0.55;       // a heavy right foot in a slow corner swings the tail
  c.r = ease(c.r, want + push + lim(slide, -0.4, 0.4) * 2.4, 11, dt); c.h = turn(c.h + c.r * dt);
  let side = lim(-slide * u * 13, -grip, grip); const used = Math.abs(side) / grip, left = Math.sqrt(Math.max(0.1, 1 - used * used));
  const pull = Math.min(POWER * (1 - 0.12 * c.damage) / Math.max(u, 9), 13 * left) * c.gas, stop = Math.min(u / dt, grip * 0.92 * Math.max(0.42, left) * c.brake), air = DRAG * u * u * (1 - 0.34 * c.tow) + 0.25 + c.off * (3 + u * 0.1);
  const along = pull - stop - air, fx = Math.cos(c.h), fz = Math.sin(c.h), ang = Math.atan2(c.vz, c.vx) + side / u * dt, nu = Math.max(0, u + along * dt);
  if (u < 2) { c.vx = fx * nu; c.vz = fz * nu; } else { c.vx = Math.cos(ang) * nu; c.vz = Math.sin(ang) * nu; }
  c.x += c.vx * dt; c.z += c.vz * dt; c.v = nu; c.slip = slide; c.squeal = ease(c.squeal, lim((used - 0.86) * 7, 0, 1) * lim(u / 12, 0, 1) + (c.brake > 0.9 && u > 15 ? 0.25 : 0), 10, dt);
  c.fuel = Math.max(0, c.fuel - use.fuel * nu * dt * (0.45 + 0.75 * c.gas)); c.tyres = Math.max(0, c.tyres - use.tyres * nu * dt * (0.6 + used * 0.8 + c.squeal));
  settle(c, track, out, dt); return out;
}
// Finds the place on the track again after a move, counts the metres, and keeps the car between the walls.
function settle(c, track, out, dt) {
  const was = c.s, f = track.find(c.x, c.z, c.i); c.i = f.i; c.s = f.s; c.d = f.d; let go = c.s - was; if (go < -track.length / 2) { go += track.length; out.line = true; } else if (go > track.length / 2) go -= track.length; c.dist += go;
  for (const side of [1, -1]) {
    // At the pit entry the right wall is open.
    const w = track.wallAt(c.s, side) - 0.95; if (c.d * side > w) {
      const h = track.h[c.i], nx = -Math.sin(h) * side, nz = Math.cos(h) * side, into = c.vx * nx + c.vz * nz, back = c.d * side - w; c.x -= nx * back; c.z -= nz * back; c.d = w * side;
      if (into > 0) { c.vx -= nx * into * 1.25; c.vz -= nz * into * 1.25; const keep = 1 - lim(into * 0.02, 0.004, 0.4); c.vx *= keep; c.vz *= keep; c.h = turn(c.h + turn(h - c.h) * lim(into * 0.05, 0.02, 0.6)); c.r *= 0.4; if (into > 1.5 && c.hit <= 0) { out.hit = into; c.hit = 1; c.damage = Math.min(1, c.damage + into * 0.012); } }
    }
  }
  const q = track.fromLine(c.s); if (!c.pit && q > PIT.from && (q < PIT.from + 45 && c.box && c.d > track.half - 2.6 || q < PIT.from + 60 && c.d > track.half + 1.2)) { c.pit = { at: 'in', time: 0 }; out.pitIn = true; }
  c.y = track.height(c.s, c.d);
}
// In the pit lane the team's computer drives: down to the limit, stop at the box, full tank, new tyres, out again.
function pitDrive(c, track, dt, out) {
  const q = track.fromLine(c.s), p = c.pit; let want = PIT.speed;
  if (p.at === 'in') { want = Math.min(PIT.speed, Math.sqrt(Math.max(0, PIT.box - q) * 2 * 9) + 0.4); if (q >= PIT.box - 0.6) { p.at = 'stop'; p.time = 0; out.stopped = true; } }
  if (p.at === 'stop') { want = 0; c.v = 0; p.time += dt; const k = dt / PIT.stop; c.fuel = Math.min(1, c.fuel + k * 1.05); if (p.time > PIT.stop * 0.4) c.tyres = Math.min(1, c.tyres + k * 2.2); if (p.time > PIT.stop) { c.damage = 0; c.fuel = c.tyres = 1; p.at = 'out'; out.go = true; } }
  c.v += lim(want - c.v, -34 * dt, 13 * dt); const next = c.s + c.v * dt, lane = track.lane(next), beside_ = q > PIT.from + PIT.open - 3 && q < PIT.to - PIT.open ? track.half + 3 : -99, d = Math.max(beside_, ease(c.d, lane, 6, dt)), t = track.place(next, d), dir = c.v > 1 ? Math.atan2(t.z - c.z, t.x - c.x) : c.h;
  c.h = turn(c.h + turn(dir - c.h) * Math.min(1, dt * 9)); c.x = t.x; c.z = t.z; c.vx = Math.cos(c.h) * c.v; c.vz = Math.sin(c.h) * c.v; c.r = c.steer = c.slip = c.squeal = c.off = 0; c.gas = want > c.v ? 0.6 : 0; c.brake = want < c.v - 1 ? 0.6 : 0;
  // On rails here: the place is known, nothing to look up and no walls to hit.
  const was = c.s; c.s = track.wrap(next); c.d = d; c.dist += c.v * dt; c.i = Math.floor(c.s / track.step) % track.n; if (c.s < was - track.length / 2) out.line = true; c.y = track.height(c.s, c.d);
  if (p.at === 'out' && q > PIT.to - 18) { c.pit = null; out.free = true; } return out;
}
// Driving help (H turns it off): brakes when the next corner is coming too fast, and nudges the car back when it is about to leave
// the road. It never goes faster than you ask. Brake for the corners yourself and it only catches mistakes (care stays at 1); keep
// your foot down while it brakes, and it takes every corner like a careful aunt, so just holding the gas does not win.
const HELP = { lazy: 0.72, corner: 0.96, spare: 1.5, edge: 1.3, time: 0.6 };
function coach(c, track, inn, dt) {
  if (c.pit || c.v < 8) return inn; c.care ??= 1; const u = c.v, out = { ...inn };
  const goal = Math.min(track.sample(track.fast, c.s + u * 0.15), track.sample(track.fast, c.s + u * 0.4) + 3) * (HELP.lazy + (HELP.corner - HELP.lazy) * c.care) * (1 - 0.1 * c.wet) * (0.9 + 0.1 * Math.min(1, c.tyres * 1.6)) + HELP.spare, over = u - goal;
  c.care = lim(c.care + dt * (inn.brake > 0.15 || inn.gas < 0.3 ? 0.8 : over > 1 && goal < 78 ? -0.6 : 0.03), 0, 1);
  if (over > 0 && goal < 78) { out.gas = Math.min(out.gas, lim(1 - over / 2, 0, 1)); out.brake = Math.max(out.brake, lim((over - 1) / 6, 0, 1)); }
  // Where the car will be a moment from now if nothing changes.
  const T = HELP.time, way = Math.atan2(c.vz, c.vx) + c.r * T * 0.5, s = c.s + u * T, p = track.place(s, 0), x = c.x + Math.cos(way) * u * T, z = c.z + Math.sin(way) * u * T, d = -(x - p.x) * Math.sin(p.h) + (z - p.z) * Math.cos(p.h), wide = Math.abs(d) - (track.half - HELP.edge);
  const q = track.fromLine(c.s), pits = d > 0 && c.box && q > PIT.from - 220 && q < PIT.from + 60; if (wide > 0 && !pits) out.steer = lim(out.steer - Math.sign(d) * lim(wide * 0.4, 0, 0.9), -1, 1);
  return out;
}
// A robot at the wheel: looks ahead along the racing line, brakes for what is coming. mind: skill 0..1, wish: metres to the side of the line.
function think(c, track, mind) {
  const ahead = 7 + c.v * 0.42, s = c.s + ahead, t = track.place(s, lim(track.sample(track.line, s) + (mind.wish ?? 0), -track.half + 1.1, track.half - 1.1)), want = turn(Math.atan2(t.z - c.z, t.x - c.x) - c.h), k = 2 * Math.sin(want) / ahead, u = Math.max(5, c.v), most = Math.min(0.12, (G0 + DOWN * u * u) * 1.1 * (1 - 0.2 * c.wet) / (u * u));
  const goal = Math.min(track.sample(track.fast, c.s + c.v * 0.12), track.sample(track.fast, c.s + c.v * 0.3) + 3) * (mind.skill ?? 1) * (1 - 0.1 * c.wet);
  return { steer: lim(k / most, -1, 1), gas: c.v < goal - 0.4 ? 1 : c.v < goal + 0.6 ? 0.45 : 0, brake: c.v > goal + 1.2 ? lim((c.v - goal) / 5, 0.15, 1) : 0 };
}

// --- the others: they follow the line on rails, at the speed their car can do, and move over for each other ---
const makeRival = (track, s, kind, skill, name) => ({ name, kind, skill, s: track.wrap(s), dist: track.fromLine(s), v: 0, d: track.sample(track.line, s) * 0.3, off: 0, want: 0, x: 0, z: 0, h: 0, y: 0, brake: 0, pit: null, stops: [], lean: 0, steer: 0 });
function follow(r, track, all, dt, go = true, boost = 1, wet = 0) {
  const gt = r.kind === 'gt', prof = gt ? track.slow : track.fast; let goal = go ? track.sample(prof, r.s + r.v * 0.1) * r.skill * boost * (1 - 0.1 * wet) : 0, line = track.sample(track.line, r.s + 6), q = track.fromLine(r.s);
  if (r.pit) {
    const p = r.pit; goal = p.at === 'in' ? Math.min(PIT.speed, Math.sqrt(Math.max(0, p.box - q) * 18) + 0.4) : p.at === 'stop' ? 0 : PIT.speed; if (p.at === 'in' && q >= p.box - 0.7) { p.at = 'stop'; p.time = PIT.stop + 0.6; } if (p.at === 'stop' && (p.time -= dt) < 0) p.at = 'out'; line = track.lane(r.s); if (p.at === 'out' && q > PIT.to - 10) r.pit = null; r.want = 0;
  } else {
    if (r.stops.length && r.dist > r.stops[0] && q > PIT.from - 120 && q < PIT.from) { line = track.half - 2; goal = Math.min(goal, PIT.speed + Math.max(0, PIT.from - q) * 0.4); if (q > PIT.from - 4) { r.stops.shift(); r.pit = { at: 'in', box: PIT.box + 14 + 12 * (r.box ?? 0) }; } }
    // Someone slower in front: choose the side with more room. Nobody there any more: back to the line.
    let near = null; for (const o of all) { if (o === r || o.pit) continue; let gap = o.s - r.s; if (gap < -track.length / 2) gap += track.length; if (gap > track.length / 2) gap -= track.length; if (gap > -4 && gap < 12 + Math.max(0, r.v - o.v) * 1.6 + r.v * 0.16 && (!near || gap < near.gap)) near = { o, gap }; }
    if (near && Math.abs(near.o.d - (line + r.want)) < 2.7) { const left = near.o.d + track.half, right = track.half - near.o.d; r.side ??= right > left ? 1 : -1; if (Math.min(left, right) < 2.6) r.side = right > left ? 1 : -1; r.want = near.o.d + r.side * 2.9 - line; if (near.gap > 4.5 && near.gap < 11 && Math.abs(near.o.d - r.d) < 2.1) goal = Math.min(goal, near.o.v * 0.99 + (near.gap - 6)); } else if (!near) { r.want = ease(r.want, 0, 0.9, dt); r.side = undefined; }
  }
  const power = gt ? 0.8 : 1, acc = Math.min(12, POWER * power / Math.max(r.v, 9)) - DRAG * r.v * r.v * 0.9; const dv = lim(goal - r.v, -30 * dt, acc * dt); r.brake = ease(r.brake, dv < -6 * dt ? 1 : 0, 12, dt); r.v = Math.max(0, r.v + dv);
  r.off = r.pit ? 0 : ease(r.off, r.want, 1.9, dt); const aim = r.pit ? line : lim(line + r.off, -track.half + 1.05, track.half - 1.05), od = r.d; r.d += lim(ease(r.d, aim, r.pit ? 6 : 2.6, dt) - r.d, -(1 + r.v * (r.pit ? 0.3 : 0.12)) * dt, (1 + r.v * (r.pit ? 0.3 : 0.12)) * dt);
  r.s = track.wrap(r.s + r.v * dt); r.dist += r.v * dt; const p = track.place(r.s, r.d); r.x = p.x; r.z = p.z; r.y = track.height(r.s, r.d); r.steer = track.sample(track.k, r.s + 4) * 12; r.h = p.h + (r.v > 2 ? Math.atan2((r.d - od) / dt, Math.max(8, r.v)) : 0);
}
// How good the rivals are: the part of a perfect lap that car i (0 = best) drives on track n. The first track is friendly, the last is not.
const PACE = [0.875, 0.9, 0.905, 0.905, 0.905, 0.87], skillOf = (i, n) => PACE[n] - i * 0.02;
// They push when you are in front and ease off when you are far behind, so there is always somebody to race.
const boostOf = (lead, n) => 1 + (lead > 0 ? 0.065 * Math.min(1, lead / 350) : -(0.13 - n * 0.01) * Math.min(1, -lead / 420));
// Two cars touching: both are 4.7 by 1.95. They slide off each other; the one behind loses speed.
function bump(c, r, track) {
  let gap = r.s - c.s; if (gap < -track.length / 2) gap += track.length; if (gap > track.length / 2) gap -= track.length; const side = r.d - c.d, dx = 4.65 - Math.abs(gap), dz = 1.95 - Math.abs(side); if (dx <= 0 || dz <= 0 || c.pit || r.pit) return 0;
  const hard = Math.abs(c.v - r.v), h = track.h[c.i];
  if (dz < dx * 0.6) { const s = Math.sign(side) || 1; r.d += s * dz * 0.6; r.off += s * dz; r.want += s * 0.6; c.x += Math.sin(h) * s * dz * 0.5; c.z -= Math.cos(h) * s * dz * 0.5; c.vx += Math.sin(h) * s * 1.1; c.vz -= Math.cos(h) * s * 1.1; return 0.8 + hard * 0.05; }
  if (gap > 0) { const v = Math.max(2, r.v * 0.94), k = Math.min(1, v / Math.max(c.v, 1)); c.vx *= k; c.vz *= k; c.x -= Math.cos(h) * dx; c.z -= Math.sin(h) * dx; r.v += hard * 0.35; } else { r.v = Math.min(r.v, c.v * 0.95); r.s = track.wrap(r.s - dx); r.dist -= dx; c.vx += Math.cos(h) * hard * 0.2; c.vz += Math.sin(h) * hard * 0.2; }
  return 1 + hard * 0.25;
}
