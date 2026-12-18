// --- the pit stop: a crew of penguins, a fuel rig, signs and light ---------------------------------------
// Places are metres from the middle of the box: x forward, z to the right (the garages).
const CREW = [[1.45, -1, 1.5], [1.45, 1, 1.9], [-1.55, -1, -1.6], [-1.55, 1, -2.1]], box_ = { x: 0, y: 0, z: 0, h: 0, d: 0 };
function makeCrew() {
  const dark = mix(P.foreground, INK, 0.7), helmet = new Kit().add(new THREE.SphereGeometry(1.5, 12, 6, 0, TAU, 0, 1.45), WHITE, { at: [0, 4.95, 0], tint: 1 }).add(box(0.9, 0.3, 2.3, 0.08), dark, { at: [1.1, 5.2, 0] }), rig = new Kit();
  rig.add(box(1.1, 1.7, 1.1, 0.08), P.red, { at: [0, 0.95, 0] }).add(cyl(0.42, 0.42, 1.1, 14), PALE, { at: [0, 2.3, 0] }).add(box(0.16, 3.6, 0.16, 0.02), dark, { at: [0.4, 1.9, 0] }).add(box(0.14, 0.14, 2.3, 0.02), dark, { at: [0.4, 3.6, -1] }).add(box(0.04, 0.5, 0.8, 0.01), P.yellow, { at: [0.57, 1.1, 0], glow: 0.5 });
  const board_ = new Kit().add(cyl(0.05, 0.05, 2.5, 6), dark, { at: [0, 1.25, 0] }).add(cyl(0.48, 0.48, 0.07, 20), WHITE, { at: [0, 2.6, 0], rot: [0, 0, Math.PI / 2], tint: 1, glow: 0.8 });
  live.penguin = new Pool(PROPS.penguin(), 8, mats.model, { tint: true, shadow: true }); live.helmet = new Pool(helmet.done(), 8, mats.model, { tint: true, shadow: true }); live.rig = new Pool(rig.done(), 1, mats.model, { tint: true, shadow: true }); live.stopper = new Pool(board_.done(), 1, mats.model, { tint: true }); live.hose = new Pool(new Kit().add(cyl(0.055, 0.055, 1, 6), mix(INK, P.foreground, 0.15)).done(), 12, mats.model, { tint: true });
}
function buildPits(lamps, pool) {                                       // what stands still: signs on the way in, light over the lane
  const lane = track.half + 7.5, blue = mix(P.blue, INK, 0.35), sign = (w, h, paint) => litSign(bridgeTexture(w, h, 1024, paint)), whole = { cell: () => [0, 0, 1, 1] };
  const hang = (q, d, up, w, h, mat) => { const s = track.wrap(q), p = track.place(s, d), y = track.height(s, d), m = new Mesher(); board(m, whole, 0, [p.x - Math.cos(p.h) * 0.12, y + up, p.z - Math.sin(p.h) * 0.12], p.h + Math.PI / 2, w, h); m.done(mat, true); for (const e of [-1, 1]) thing('leg', p.x - Math.sin(p.h) * e * (w / 2 - 0.1), y, p.z + Math.cos(p.h) * e * (w / 2 - 0.1), p.h, (up + h / 2) / 5, null, 420, 5); };
  for (const far of [300, 150]) hang(PIT.from + 30 - far, track.half + spec.wall + 2.6, 3.6, 4.4, 2.2, sign(4.4, 2.2, g => { slab(g, 0, 0, 4.4, 2.2, PALE); slab(g, 0.09, 0.09, 4.22, 2.02, blue); words(g, 'PIT', 2.2, 0.72, 1.15, PALE, 'center', '900'); words(g, `${far} m`, 2.2, 1.62, 0.72, P.yellow, 'center'); }));
  hang(PIT.from + PIT.ramp + 4, lane, 5.6, 9.4, 1.9, sign(9.4, 1.9, g => { slab(g, 0, 0, 9.4, 1.9, PALE); slab(g, 0.09, 0.09, 9.22, 1.72, blue); checks(g, 1.55, 9.4, 0.13); stamp(g, 'ICON', 1.15, 0.8, 1.15, PALE); words(g, 'PIT LANE', 5.5, 0.85, 1.25, PALE, 'center', '900'); }));
  for (let q = PIT.from + 60; q < PIT.to - 50; q += 19) { const s = track.wrap(q), c = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => pool.v(...at3(track.wrap(s + u * 14), lane + v * 8, 0.07), WHITE, u, v)); pool.quad(...c); const p = track.place(s, lane + 7.6); lamps.push([p.x, track.height(s, lane) + 5, p.z]); }
}
function drawCrew(dt) {
  const s = track.wrap(PIT.box), gap = track.fromLine(me.s) - PIT.box; if (Math.abs(gap) > 170) return;
  if (box_.of !== track) { const p = track.place(s, track.lane(s)); Object.assign(box_, { of: track, x: p.x, z: p.z, h: p.h, y: track.height(s, track.lane(s)) }); }
  const c = Math.cos(box_.h), n = Math.sin(box_.h), t = me.pit?.at === 'stop' ? me.pit.time : -1, at = smoothstep(t, 0, 0.45) * (1 - smoothstep(t, PIT.stop - 0.4, PIT.stop - 0.05)), time = shared.uTime.value, W = (x, z) => [box_.x + c * x - n * z, box_.z + n * x + c * z];
  const tux = (x, z, face, y, lean, color) => { const [px, pz] = W(x, z); place(px, box_.y + y, pz, 0, -box_.h - face, lean, 0.245); live.penguin.put(_m, WHITE); live.helmet.put(_m, color); };
  // Wheels off and on again: they slide out, then back in.
  me.lift = smoothstep(t, 0.35, 0.6) * (1 - smoothstep(t, PIT.stop - 0.6, PIT.stop - 0.4)); me.out = t < 0 ? 0 : smoothstep(t, 0.8, 1.2) * (1 - smoothstep(t, PIT.stop - 1.7, PIT.stop - 1.2)); const gun = t > 0.5 && t < 0.95 || t > PIT.stop - 1.25 && t < PIT.stop - 0.65;
  CREW.forEach(([x, sg, wait], i) => { const jump = Math.abs(Math.sin(time * 5 + i)), from = sg > 0 ? 3.4 : 2.7, hop = at > 0.02 && at < 0.98 ? 0.35 * jump : 0.06 * jump * (t < 0 ? 1 : 0); tux(lerp(wait, x, at), sg * lerp(from, 1.85 + me.out * 0.55, at), -sg * Math.PI / 2, hop, -0.2 * at + (gun ? 0.05 * Math.sin(time * 60 + i) : 0), P.accent);
    if (gun && dt && Math.random() < 0.5) { const [px, pz] = W(x, sg * 1.05); spark(0, px, box_.y + 0.4, pz, fxr(-2, 2) - n * sg * 3, fxr(0.5, 3), fxr(-2, 2) + c * sg * 3, P.yellow, fxr(0.2, 0.45), fxr(0.04, 0.08)); } });
  const fx = lerp(-0.4, -0.15, at), fz = lerp(3.2, 2.0, at); tux(fx, fz, -Math.PI / 2, 0, 0, P.red); tux(3.9, lerp(2.7, 0, at), Math.PI, 0.05 * Math.abs(Math.sin(time * 4)), 0, P.yellow);
  { const [px, pz] = W(3.55, lerp(2.1, -0.55, at)); live.stopper.put(place(px, box_.y, pz, 0, -box_.h), t > PIT.stop - 0.4 || me.pit?.at === 'out' ? P.green : P.red); const [rx, rz] = W(-0.6, 5); live.rig.put(place(rx, box_.y, rz, 0, -box_.h), WHITE); }
  // The hose hangs from the arm and ends in the car, or in the penguin's flipper.
  const end = [lerp(fx + 0.1, -0.35, at), lerp(0.75, 0.82, at), lerp(fz - 0.5, 0.95, at)], top = [-0.2, 3.5, 2.95], bend = [(top[0] + end[0]) / 2, 0.3 + 0.5 * end[1], lerp(3.6, 2.3, at)]; let last = null; for (let k = 0; k <= 10; k++) { const u = k / 10, q = [0, 1, 2].map(j => (1 - u) ** 2 * top[j] + 2 * u * (1 - u) * bend[j] + u * u * end[j]), [px, pz] = W(q[0], q[2]), v = new THREE.Vector3(px, box_.y + q[1], pz); if (last) { const d = v.clone().sub(last), len = d.length(); live.hose.put(_m.compose(last.clone().add(v).multiplyScalar(0.5), _q.setFromUnitVectors(_up, d.normalize()), _s.set(1, len * 1.08, 1)), WHITE); } last = v; }
}
// The camera steps over to the pit wall to watch the crew, and back behind the car when it leaves.
function pitCamera(dt) {
  const at = me.pit?.at, want = at === 'stop' && me.pit.time < PIT.stop - 0.25 || at === 'in' && track.fromLine(me.s) > PIT.box - 9 ? 1 : 0; eye.pit = eye.fresh ? 0 : damp(eye.pit ?? 0, want, want ? 5 : 3.4, dt); if (eye.pit < 0.004) return 0;
  const k = eye.pit * eye.pit * (3 - 2 * eye.pit), c = Math.cos(me.h), n = Math.sin(me.h), x = 4.4 - 0.5 * (me.pit?.time ?? 0), z = -5.3; _a.set(me.x + c * x - n * z, me.y + 4.1, me.z + n * x + c * z); camera.position.lerp(_a, k); _b.set(me.x - n * 0.5, me.y + 0.45, me.z + c * 0.5); _to.lerp(_b, k); return k;
}
