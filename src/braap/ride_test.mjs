// Rides every track without pictures: node ride_test.mjs. Shows how long each takes, and where robots crash.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('./ride.js', import.meta.url), 'utf8');
const { Track, TRACKS, makeBike, ride, think, setG, gravityOf, fuelFor, MEDAL_AT } = new Function(src + '; return { Track, TRACKS, makeBike, ride, think, gravityOf, fuelFor, MEDAL_AT, setG: g => { G_ = g; } };')();
const seeded = n => () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ (n >>> 15), n | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const endless = [1, 2, 3, 4, 5, 6].map(i => ({ name: 'endless ' + i, land: ['mesa', 'pines', 'coast', 'stadium', 'volcano', 'moon'][i - 1], seed: 1000 + i, gates: 0, mix: 'tdbcrwhs3oug', hard: 0.1 }));
// A person on a keyboard: late, fully left or right or nothing, and now and then misjudging the landing.
const keys = (inn, b, mind) => { if (b.ground) mind.slip = undefined; else mind.slip ??= mind.rnd() < 0.2 ? (mind.rnd() - 0.5) * 1.6 : 0; const l = inn.lean + (b.ground ? 0 : mind.slip); return { gas: 1, brake: 0, trick: -1, lean: Math.abs(l) > 0.35 ? Math.sign(l) : 0 }; };
for (const spec of [...TRACKS, ...endless]) {
  setG(gravityOf(spec.land)); let line = spec.name.padEnd(15);
  for (const [name, opt, rounds] of [['careful', { react: 0.1, trick: 0 }, 1], ['flips', { react: 0.1, trick: 0.7 }, 4], ['slow rival', { react: 0.1, trick: 0.3, top: 0.82 }, 3], ['rival', { react: 0.12, trick: 0.3, top: 0.89 }, 3], ['fast rival', { react: 0.16, trick: 0.3, top: 0.96 }, 3], ['show-off', { react: 0.1, trick: 0.4, flair: 0.9, top: 1 }, 3], ['person', { react: 0.17, trick: 0, keys: true }, 5], ['gas only', { react: 0, trick: 0, gasOnly: true }, 1]]) {
    let dries = [], late = 0, tricks = {}, crash = 0, fell = 0, flips = 0, airs = [], where = {}, times = [], long = 0;
    for (let r = 1; r <= rounds; r++) {
      const track = new Track(seeded(spec.seed), spec), b = makeBike(0, track), mind = { ...opt, rnd: seeded(r) }; b.top = opt.top ?? 1; let extra = 0, t = 0, marks = [], gate = 0, fuel = 0, dry = 0;
      for (; t < 260; t += 1 / 120) {
        track.grow(b.x + 250); const o = ride(b, track, opt.gasOnly ? { gas: 1, brake: 0, lean: 0 } : opt.keys ? keys(think(b, track, mind, 1 / 120), b, mind) : think(b, track, mind, 1 / 120), 1 / 120);
        if (o.landed?.late) late++; for (const k of o.landed?.tricks ?? []) tricks[k.i] = (tricks[k.i] ?? 0) + 1; if (o.landed?.air > 0.3) { airs.push(o.landed.air); const n = Math.abs(Math.round(o.landed.turned / 6.283)); flips += n; if (n && !o.crashed) b.boost = Math.min(3, b.boost + 1.2 * n); }
        if (!isFinite(b.x)) throw Error('lost the bike');
        if (o.crashed || o.fell) { const m = track.marks.filter(m => m.x < b.x + 2).at(-1)?.type ?? '-'; const k = m + (o.fell ? '(fell)' : ''); where[k] = (where[k] ?? 0) + 1; o.fell ? fell++ : crash++; const nb = makeBike(o.fell ? o.fell.b + 4 : b.x + 3, track); nb.top = b.top; nb.vx = 12; Object.assign(b, nb); extra += 1.6; }
        const h = track.gates.find(h => h.n === gate + 1); if (!gate && !fuel && h) fuel = fuelFor(spec, h.long, 1) + 4; if (h && b.x > h.x) { gate++; const q = track.gates.find(q => q.n === gate + 1); fuel = Math.min(60, fuel - (t + extra - (marks[0] ?? 0)) + fuelFor(spec, q?.long ?? 470, gate + 1)); marks[0] = t + extra; } if (h && fuel - (t + extra - (marks[0] ?? 0)) < 0 && !dry) dry = gate + 1; const g = track.gates.find(g => g.last); if (g && b.x > g.x) { long = g.x; break; }
      }
      times.push(t + extra); if (dry) dries.push(dry); long ||= b.x;
    }
    airs.sort((a, b) => a - b);
    line += ` | ${name} ${times.map(t => t.toFixed(0)).join(',')} s ${(long / times[0]).toFixed(1)} m/s` + (name.includes('rival') ? '' : ` air ${airs[airs.length >> 1]?.toFixed(1)}-${airs.at(-1)?.toFixed(1)}`) + (flips ? ` flips ${(flips / rounds).toFixed(0)}` : '') + (crash + fell ? ` crash ${crash} fell ${fell} ${JSON.stringify(where)}` : '');
    if (spec.gates) { const a = times.reduce((s, x) => s + x, 0) / times.length; line += ` {${['-','B','S','G'][a <= spec.gold ? 3 : a <= spec.gold * MEDAL_AT[2] ? 2 : a <= spec.gold * MEDAL_AT[1] ? 1 : 0]}${dries.length ? ' dry at ' + dries : ''}}`; }
    if (opt.flair) line += ` tricks ${JSON.stringify(tricks)} too late ${late}`;
  }
  console.log(line);
}
