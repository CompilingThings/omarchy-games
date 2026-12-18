// Test only: a robot that plays, and ways to jump to a moment. Never in the real game.
window.G = {
  get s() { return { state, stage, score: Math.round(score), z: Math.round(S.z), gap: +gap().toFixed(1), v: +S.v.toFixed(1), mode: S.mode, h: +S.h.toFixed(1), chain: chain.length, saved: saved_, crashes: S.crashes, why: S.why, quality }; },
  seed(n) { _seed = n; }, start() { startRound(); },
  // react: seconds between looks. flips: whether it tries them.
  player({ react = 0.2, flips = true } = {}) {
    let wait = 0; const bot = window.__bot = { left: false, right: false, action: false, tap: false };
    bot.think = dt => {
      bot.tap = false;
      if (S.mode === 'air') { const left = (S.vy + Math.sqrt(Math.max(0, S.vy ** 2 + 2 * GRAVITY * S.h))) / GRAVITY, rest = TAU - (Math.abs(S.rot) % TAU); bot.action = flips && S.air + left > 1.05 && (Math.abs(S.rot) % TAU > 0.7 ? rest > 1.0 : left > 0.95); } else bot.action = false;
      if ((wait -= dt) > 0) return; wait = react;
      let best = -1e9, go = 0, hop = false;
      for (const a of [0, -0.45, 0.45, -0.86, 0.86]) {
        let v = -Math.abs(a) * 5, x = S.x, z = S.z, jump = false, head = S.head;
        for (let t = 0; t < 1.5; t += 0.05) {
          head = lerp(head, a, 0.3); x += Math.sin(head) * S.v * 0.05; z += Math.cos(head) * S.v * 0.05;
          const over = Math.abs(x - centre(z)) - WIDE + 1; if (over > 0) v -= over * 1.5;
          for (const o of things) {
            const dz = Math.abs(o.z - z); if (dz > 2.4 && o.type !== 'crack') continue; const dx = Math.abs(o.x - x);
            if (o.type === 'penguin' && dx < 4) v += 3;
            if (o.type === 'kick' && dx < 3) v += 8;
            if (o.type === 'tree' && dx < 2.1) v -= 60 * (1.6 - t);
            if (o.type === 'rock' && dx < 2.6) { if (t < 0.5 && t > 0.2) jump = true; v -= 8 * (1.6 - t); }
            if (o.type === 'log' && dx < 5.6) { if (t < 0.42) jump = true; v -= 4; }
            if (o.type === 'crack' && z > o.z - 1 && z < o.z + 1 && t < 0.2) jump = true;
          }
          for (const b of balls) if (Math.hypot(b.x - x, b.z + b.v * t - z) < 3.6) v -= 60 * (1.6 - t);
        }
        if (v > best) { best = v; go = a; hop = jump; }
      }
      bot.left = S.head > go + 0.12; bot.right = S.head < go - 0.12; if (hop && S.mode === 'ski') bot.tap = true;
    };
  },
  run(sec) { const ears = snd; snd = null; _inStep = true; for (let i = 0; i < sec * 120 && state === 'playing'; i++) { window.__bot?.think(STEP); update(STEP); this.secs = i / 120; } _inStep = false; snd = ears; },
  stats(rounds, opts) { const out = []; for (let i = 1; i <= rounds; i++) { _seed = i * 77; startRound(); this.player(opts); this.run(900); out.push({ t: Math.round(path.length && S.z), stage, score: Math.round(score), saved: saved_, crashes: S.crashes, flips: S.flips, best: S.bestFlips }); state = 'title'; } return out; },
};
const _update = update; update = function (dt) { window.__bot?.think?.(dt); _update(dt); };
{ const go = launchParam('demo'); if (go) setTimeout(() => {
  const [sec, seed = 5, st = 1] = go.split(',').map(Number); _seed = seed; startRound(); G.player({ react: 0.1 });
  if (st > 1) { stage = st; moodTo = MOODS[(st - 1) % 6]; world.uMood.value.copy(moodTo); } G.run(sec); eye.fresh = true; scarf.fresh = true; if (launchParam('freeze')) { const f = +launchParam('freeze'); setTimeout(() => { window.__bot = null; show('paused'); $('paused').style.display = 'none'; }, f); }
}, 400); }
{ let n = 0, l = performance.now(); const f = () => { n++; const w = performance.now(); if (w - l > 2000) { document.title = 'FPS ' + (n * 1000 / (w - l)).toFixed(1) + ' q' + quality.toFixed(2) + ' ' + innerWidth + 'x' + innerHeight + '@' + devicePixelRatio + ' ' + state; n = 0; l = w; } requestAnimationFrame(f); }; f(); }
// #check=first,rounds,react: plays whole rounds (4 minutes at most) without drawing and reports how far each one got.
{ const c = launchParam('check'); if (c) { let [i, n, react = 0.2] = c.split(',').map(Number); const one = () => { _seed = i * 77; startRound(); G.player({ react }); G.run(240); const s = G.s; console.error(`seed ${i} react ${react}: ${G.secs.toFixed(0)} s, hut ${s.stage}, crashes ${s.crashes}, gap ${s.gap}, score ${s.score}`); state = 'title'; i++; if (--n > 0) setTimeout(one, 20); else console.error('CHECK DONE'); }; setTimeout(one, 300); } }
// #watch=react: the robot plays live, and starts again a few seconds after each end.
{ const w = launchParam('watch'); if (w) { const go = () => { _unlockSound(); startRound(); G.player({ react: +w }); }; _unlockSound(); setTimeout(go, 3000); setInterval(() => { if (state === 'over' && overAt > 5) go(); }, 500); } }
