// node race_test.mjs [track]: whole races against the rivals with pretend players, from a beginner to the perfect robot.
// Nobody should need to be a robot to have a good race, and somebody who only holds the gas must not get a medal.
import fs from 'node:fs';
const T = new Function(fs.readFileSync(process.env.DRIVE ?? new URL('./drive.js', import.meta.url), 'utf8') + `; return { TRACKS, G0, DOWN, Circuit, makeCar, drive, think, makeRival, follow, bump, PIT, turn,
  skillOf: typeof skillOf === 'undefined' ? (i, n) => 0.985 - i * 0.013 - (5 - n) * 0.008 : skillOf, boostOf: typeof boostOf === 'undefined' ? lead => 1 + Math.max(-1, Math.min(1, lead / 450)) * (lead > 0 ? 0.035 : 0.07) : boostOf, coach: typeof coach === 'undefined' ? null : coach };`)();
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), dt = 1 / 120;
// aim: part of the corner's limit the player tries for; miss: how badly each corner is misjudged; late: seconds of reaction;
// wobble: how far from the line, metres; gas: never lifts.
const PLAYERS = { beginner: { aim: 0.86, miss: 0.2, late: 0.34, wobble: 2.2 }, person: { aim: 0.88, miss: 0.12, late: 0.25, wobble: 1.4 }, good: { aim: 0.93, miss: 0.06, late: 0.17, wobble: 0.8 }, 'gas only': { aim: 9, miss: 0, late: 0.25, wobble: 1.2 }, robot: { aim: 0.97, miss: 0, late: 0, wobble: 0 } };
function race(n, who, seed, help) {
  const spec = T.TRACKS[n], track = tracks[n], rnd = seeded(seed), gauss = () => (rnd() + rnd() + rnd() - 1.5) * 1.15, p = PLAYERS[who], total = spec.laps * track.length;
  const me = T.makeCar(track, -62, -2); me.v = me.vx = 42; me.vx = Math.cos(me.h) * 42; me.vz = Math.sin(me.h) * 42; me.dist = -62;
  const all = []; for (let i = 0; i < 7; i++) { const r = T.makeRival(track, -62 + (4 - i + (i > 3 ? -1 : 0)) * 14, 'proto', T.skillOf(i, n), i); r.d = i % 2 ? 2.2 : -2.2; r.box = i % 3; r.stops = [total * (0.36 + 0.28 * rnd())]; r.v = 42; all.push(r); }
  for (let i = 0; i < 6; i++) { const r = T.makeRival(track, 300 + (i + 0.3 * rnd()) * (track.length - 500) / 6, 'gt', 0.95 + 0.04 * rnd(), 'g'); r.dist = -1e6; r.v = 40; all.push(r); }
  const use = { fuel: 1 / (total * 0.64), tyres: 0.62 / (total * 0.64) }, field = [...all, me], past = []; let t = 0, off = 0, was = false, hits = 0, corner = -1, factor = p.aim, w = 0, wGoal = 0, near10 = 0, wish = 0;
  for (; me.dist < total && t < 900; t += dt) {
    const wet = spec.rain.length && me.dist / total > spec.rain[0] && me.dist / total < spec.rain[1] ? 0.9 : 0; me.wet = wet;
    const c = track.corner[(me.i + 40) % track.n]; if (c !== corner) { corner = c; if (c >= 0) factor = p.aim + gauss() * p.miss; wGoal = gauss() * p.wobble; } w += (wGoal - w) * dt * 1.2;
    let inn = T.think(me, track, { skill: factor, wish: 0 }), near = null; for (const r of all) { let g = r.s - me.s; if (g < -track.length / 2) g += track.length; if (g > track.length / 2) g -= track.length; if (!r.pit && g > -5 && g < 10 + Math.max(0, me.v - r.v) * 1.8 + me.v * 0.2 && (!near || g < near.g)) near = { r, g }; }
    let to = w; const line = track.sample(track.line, me.s + 12); if (near && Math.abs(near.r.d - line) < 2.9) { const s = [near.r.d - 3, near.r.d + 3].filter(x => Math.abs(x) < track.half - 0.9).sort((a, b) => Math.abs(a - me.d) - Math.abs(b - me.d)); if (s.length) to = s[0] - line; }
    const thirsty = me.fuel < use.fuel * (total - me.dist) * 1.02 && me.fuel < 0.42 && !me.pit, q = track.fromLine(me.s); me.box = thirsty; if (thirsty && q > T.PIT.from - 170 && q < T.PIT.from + 50) to = track.half - 1 - line;
    wish += (to - wish) * Math.min(1, 2.5 * dt); inn = T.think(me, track, { skill: factor, wish }); if (who === 'gas only') { inn.gas = 1; inn.brake = 0; }
    // Feet late, hands quicker: people look ahead.
    past.push(inn); if (past.length > p.late / dt + 1) past.shift(); let now = { ...past[0], steer: past[Math.max(0, past.length - 1 - Math.round(p.late * 0.3 / dt))].steer }; if (help && T.coach) now = T.coach(me, track, now, dt);
    let tow = 0; for (const r of all) { let g = r.s - me.s; if (g < -track.length / 2) g += track.length; if (g > 4 && g < 34 && Math.abs(r.d - me.d) < 1.5) tow = Math.max(tow, 1 - g / 38); } me.tow += (tow - me.tow) * 3 * dt;
    const o = T.drive(me, track, now, dt, use); if (o.hit) hits++; if (me.off > 0.5 && !was) off++; was = me.off > 0.5; let close = false;
    for (const r of all) { const lead = me.dist - r.dist; T.follow(r, track, field, dt, true, r.kind === 'gt' ? 1 : T.boostOf(lead, n), wet); T.bump(me, r, track); if (r.kind === 'proto' && Math.abs(lead) < 60) close = true; } if (close) near10 += dt;
  }
  const protos = all.filter(r => r.kind === 'proto'), best = Math.max(...protos.map(r => r.dist)); return { place: protos.filter(r => r.dist > me.dist).length + 1, t, off, hits, gap: me.dist - best, near: near10 / t };
}
const only = process.argv[2], tracks = T.TRACKS.map(s => new T.Circuit(s)), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
T.TRACKS.forEach((spec, n) => { if (only !== undefined && +only !== n) return; for (const who of Object.keys(PLAYERS)) { const R = [1, 2, 3, 4, 5].slice(0, who === 'robot' ? 1 : 5).map(s => race(n, who, s * 977, !process.env.NOHELP));
  console.log(`${spec.name.padEnd(12)} ${who.padEnd(9)} places ${R.map(r => r.place).join(' ').padEnd(10)} time ${mean(R.map(r => r.t)).toFixed(0)} s  to the best rival ${mean(R.map(r => r.gap)).toFixed(0).padStart(5)} m  off the road ${mean(R.map(r => r.off)).toFixed(1)}  walls ${mean(R.map(r => r.hits)).toFixed(1)}  close racing ${(mean(R.map(r => r.near)) * 100).toFixed(0)}%`); } });
