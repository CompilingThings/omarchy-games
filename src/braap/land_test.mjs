// How a landing feels, in numbers: node land_test.mjs. Drops the bike from a height onto flat ground and onto a down slope.
import fs from 'node:fs';
const { makeBike, ride, WHEEL, DROP, set } = new Function(fs.readFileSync(new URL('./ride.js', import.meta.url), 'utf8') + '; return { makeBike, ride, WHEEL, DROP, set: (a, b, c) => { SPRING = a; SINK = b; RISE = c; } };')();
if (process.argv[2]) set(...process.argv.slice(2).map(Number));   // try: spring, damping down, damping up
for (const [name, m] of [['flat', 0], ['down 20 deg', -0.36]]) for (const high of [1, 3, 6]) for (const tilt of [0, 0.25]) {
  const track = { h: x => m * x, slope: () => m, gaps: [], marks: [] }, b = makeBike(0, track); b.y += high; b.vx = 20; b.ground = false; b.air = 0.5; b.a = Math.atan(m) + tilt;
  let first = 0, deep = 0, hop = 0, off = 0, up = 0, crash = false, swing = [0, 0], settle = 0;
  for (let t = 0; t < 4; t += 1 / 120) {
    const o = ride(b, track, { gas: 0.6, brake: 0, lean: 0 }, 1 / 120), on = b.wheels.some(w => w.on), gap = b.y - track.h(b.x) - WHEEL + DROP; if (o.crashed) crash = true;
    if (on && !first) first = t; if (!first) continue;
    const c = Math.max(b.wheels[0].c, b.wheels[1].c); deep = Math.max(deep, c); if (!on) { off += 1 / 120; hop = Math.max(hop, b.wheels[0].y - track.h(b.wheels[0].x) - WHEEL); }
    up = Math.max(up, (b.vy - m * b.vx)); const a = b.a - Math.atan(m); swing = [Math.min(swing[0], a), Math.max(swing[1], a)]; if (Math.abs(b.vy - m * b.vx) > 0.25 || Math.abs(b.w) > 0.25) settle = t - first;
  }
  console.log(`${name.padEnd(12)} from ${high} m, nose up ${tilt}: sinks ${(deep * 100).toFixed(0)} cm | shoots up at ${up.toFixed(1)} m/s | back in the air ${off.toFixed(2)} s, ${(hop * 100).toFixed(0)} cm high | rocks ${swing.map(x => (x * 57).toFixed(0)).join('..')} deg | calm after ${settle.toFixed(2)} s${crash ? ' | CRASH' : ''}`);
}
