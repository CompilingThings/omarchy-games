// --- bridges over the road ---------------------------------------------------------------------------
// Everything is drawn in metres. A gantry carries one wide panel in front of its steel; an arch is printed all over.
const PANEL = [25.6, 3.4], ARCH = 11.6; let bridgeArt = [], clockArt = null, clockKey = '', clockAt = 0;
function bridgeTexture(w, h, wide, paint) { const c = document.createElement('canvas'), k = wide / w; c.width = wide; c.height = Math.round(h * k); const g = c.getContext('2d'); g.scale(k, k); paint(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const litSign = (t, side = THREE.FrontSide) => { const m = new THREE.MeshLambertMaterial({ map: t, emissive: WHITE, emissiveMap: t, emissiveIntensity: 0.1, side }); bridgeArt.push(m); return m; };
const slab = (g, x, y, w, h, c, a = 1) => { g.globalAlpha = a; g.fillStyle = css(c); g.fillRect(x, y, w, h); g.globalAlpha = 1; }, slant = (g, x, w, h, c, a = 1) => { g.globalAlpha = a; g.fillStyle = css(c); g.beginPath(); g.moveTo(x, h); g.lineTo(x + h * 0.45, 0); g.lineTo(x + w + h * 0.45, 0); g.lineTo(x + w, h); g.fill(); g.globalAlpha = 1; };
const words = (g, text, x, y, size, c, align = 'left', style = '800') => { g.save(); g.translate(x, y); g.scale(size / 100, size / 100); g.font = `${style} 100px ${MONO}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = css(c); g.fillText(text, 0, 5); g.restore(); };
const words_ = (g, text, size) => { g.save(); g.font = `800 100px ${MONO}`; const w = g.measureText(text).width * size / 100; g.restore(); return w; };
const checks = (g, y, w, size) => { slab(g, 0, y, w, size * 2, PALE); for (let i = 0; i * size < w; i++) slab(g, i * size, y + (i % 2) * size, size, size, INK); };
const PANELS = {
  start(g, W, T) {
    slab(g, 0, 0, W, T, P.accent); slant(g, -2, 8.3, T, NAVY()); slant(g, 6.5, 0.22, T, PALE); slant(g, 17.4, 12, T, INK); slant(g, 17.2, 0.22, T, PALE);
    stamp(g, 'LABZERO', 3.25, T / 2, 5.2, 'brand'); stamp(g, 'OMARCHY', 12.7, T / 2, 8.2, INK); checks(g, 0, W, 0.2); checks(g, T - 0.4, W, 0.2);
  },
  road(g, W, T, next) {                                                  // the next corners, as on a motorway
    slab(g, 0, 0, W, T, NAVY()); const w = W / 3;
    next.forEach(({ name, right, far }, i) => { const x = i * w + 0.16, b = w - 0.32, back = i ? mix(P.blue, INK, 0.45) : mix(P.green, INK, 0.5); g.fillStyle = css(PALE); g.beginPath(); g.roundRect(x, 0.16, b, T - 0.32, 0.34); g.fill(); g.fillStyle = css(back); g.beginPath(); g.roundRect(x + 0.09, 0.25, b - 0.18, T - 0.5, 0.27); g.fill();
      g.save(); g.translate(x + 1.25, T / 2 + 0.1); g.scale(right ? 1 : -1, 1); g.strokeStyle = g.fillStyle = css(PALE); g.lineWidth = 0.36; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-0.45, 1); g.lineTo(-0.45, -0.1); g.quadraticCurveTo(-0.45, -0.5, 0, -0.5); g.lineTo(0.15, -0.5); g.stroke(); g.beginPath(); g.moveTo(0.1, -1.02); g.lineTo(0.78, -0.5); g.lineTo(0.1, 0.02); g.fill(); g.restore();
      const size = Math.min(0.95, 0.95 * (b - 2.75) / words_(g, name, 0.95)); words(g, name, x + 2.35, T * 0.34, size, PALE); words(g, `${far} m`, x + 2.35, T * 0.69, 0.95, P.yellow); });
  },
  shell(g, W, T, [command, answer]) {                                    // a terminal window, a whole bridge wide
    slab(g, 0, 0, W, T, P.accent); slab(g, 0.13, 0.13, W - 0.26, T - 0.26, NAVY()); stamp(g, 'ICON', 2.3, T / 2, 2.3, P.accent);
    const size = Math.min(1.7, 1.7 * 18.4 / words_(g, '$ ' + command, 1.7)); words(g, '$', 4.6, T * 0.4, size, P.green); words(g, command, 4.6 + words_(g, '$ ', size), T * 0.4, size, PALE); slab(g, 4.6 + words_(g, '$ ' + command, size) + 0.2, T * 0.4 - size * 0.46, size * 0.5, size * 0.92, P.accent); words(g, answer, 4.65, T * 0.79, Math.min(0.85, 0.85 * 20.2 / words_(g, answer, 0.85)), P.yellow, 'left', '700');
  },
};
const SHELLS = [['sudo faster', '[sudo] password for driver: ********'], ['man brake', 'No manual entry for brake'], ['ping finish', '64 bytes from finish: time=soon'], ['btw I use Arch', 'bash: btw: command not found, but noted'], ['git push --force', 'Everything up-to-date. Except your tyres.'], ['systemctl start car', 'Active: active (running) since the green light']];
// The arch: an inner and an outer curve. t runs from -1 to 1 across.
const curve = (half, high, a) => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.72 * half, Math.abs(s) ** 0.72 * high]; };
const ARCHES = {
  OMARCHY: g => ({ back: P.accent, lines: [INK, PALE], logo: w => stamp(g, 'OMARCHY', 0, 0, w, PALE), wide: 15, side: (x, y) => stamp(g, 'ICON', x, y, 1.9, PALE) }),
  LABZERO: g => ({ back: NAVY(), lines: [P.accent, PALE], logo: w => stamp(g, 'LABZERO', 0, 0, w, 'brand'), wide: 11.8, side: (x, y) => stamp(g, 'ICON', x, y, 1.9, P.accent) }),
};
function buildArch(s, what) {
  const p = track.place(s, 0), y0 = track.height(s, 0), inner = Math.max(track.half + spec.wall + 1.4, 11.5), outer = inner + 2.9, low = ARCH - 4.5, deep = 1.5, N = 44, co = Math.cos(p.h), si = Math.sin(p.h), skin = new Mesher(), face = new Mesher(), at = (o, z, y) => [p.x + co * o - si * z, y0 + y - 0.3, p.z + si * o + co * z];
  const tex = bridgeTexture(outer * 2, ARCH, 2048, g => { const d = ARCHES[what](g); slab(g, 0, 0, outer * 2, ARCH, d.back); g.translate(outer, ARCH); const line = (k, w, c) => { g.beginPath(); for (let i = 0; i <= 80; i++) { const a = Math.PI * i / 80, u = curve(inner, low, a), v = curve(outer, ARCH, a); g.lineTo(lerp(u[0], v[0], k), -lerp(u[1], v[1], k)); } g.lineWidth = w; g.strokeStyle = css(c); g.stroke(); };
    line(0, 0.5, d.lines[1]); line(1, 0.5, d.lines[1]); line(0.13, 0.2, d.lines[0]); line(0.87, 0.2, d.lines[0]); g.save(); g.translate(0, -(low + ARCH) / 2); d.logo(Math.min(d.wide, outer)); g.restore(); for (const i of [0, 1]) { const a = i ? 0.62 : Math.PI - 0.62, u = curve(inner, low, a), v = curve(outer, ARCH, a); d.side((u[0] + v[0]) / 2, -(u[1] + v[1]) / 2); } });
  const edge = mix(PALE, INK, 0.12), under = mix(ARCHES[what]().back, INK, 0.35); let last = null;
  for (let i = 0; i <= N; i++) { const a = Math.PI * i / N, u = curve(inner, low, a), v = curve(outer, ARCH, a), put = (o, q, flip) => face.v(...at(o, q[0], q[1]), WHITE, 0.5 + flip * q[0] / outer / 2, q[1] / ARCH), now = { f: [put(-deep, u, 1), put(-deep, v, 1), put(deep, u, -1), put(deep, v, -1)], k: [skin.v(...at(-deep, ...u), under), skin.v(...at(deep, ...u), under), skin.v(...at(-deep, ...v), edge), skin.v(...at(deep, ...v), edge)] };
    if (last) { face.quad(last.f[0], last.f[1], now.f[0], now.f[1]); face.quad(last.f[3], last.f[2], now.f[3], now.f[2]); skin.quad(last.k[1], last.k[0], now.k[1], now.k[0]); skin.quad(last.k[2], last.k[3], now.k[2], now.k[3]); } last = now; }
  face.done(litSign(tex, THREE.DoubleSide), true).castShadow = true; skin.done(mats.arch).castShadow = true;
}
function buildGantry(s, front, back, data, span = null) {                // span: where the two feet stand, left and right of the road
  const [l, r] = span ?? [-1, 1].map(sg => sg * Math.max(track.half + spec.wall + 1.6, 13.8)), p = track.place(s, 0), m = track.place(s, (l + r) / 2), y = track.height(s, 0), co = Math.cos(p.h), si = Math.sin(p.h), frame = new Mesher(), dark = mix(P.foreground, INK, 0.75), [W, T] = PANEL, at = (o, z, up) => [p.x + co * o - si * z, y + 7.65 + up, p.z + si * o + co * z];
  thing('gantry', m.x, y, m.z, p.h, 1, null, 600, 20); items.at(-1).m.multiply(new THREE.Matrix4().makeScale(1, 1, (r - l) / 27.58));
  for (const [sg, name] of [[-1, front], [1, back]]) { const sign = new Mesher(), o = sg * 1.3, c = at(o, 0, 0), along = p.h - sg * Math.PI / 2, tex = { cell: () => [0, 0, 1, 1] }; board(sign, tex, 0, c, along, W, T); sign.done(litSign(bridgeTexture(W, T, 2048, g => PANELS[name](g, W, T, data))), true);
    if (name === 'start') { const led = new Mesher(); board(led, tex, 0, at(sg * 1.34, -sg * 8.9, 0), along, 5.9, 2.2); led.done(clockArt.material, true); }
    const a = W / 2 + 0.14, b = T / 2 + 0.14, f = sg * 1.28, k = sg * 1.0, v = (o, z, up) => frame.v(...at(o, z, up), dark), ring = [[-a, -b], [a, -b], [a, b], [-a, b]]; { const q = ring.map(([z, u]) => v(f, z, u)); frame.quad(q[0], q[1], q[3], q[2]); } ring.forEach(([z, u], i) => { const [z2, u2] = ring[(i + 1) % 4]; frame.quad(v(f, z, u), v(f, z2, u2), v(k, z, u), v(k, z2, u2)); }); }
  frame.done(mats.arch).castShadow = true;
}
function showClock() {                                                  // the clock over the line: the hour of the race and the lap
  if (!clockArt) { const c = document.createElement('canvas'); c.width = 590; c.height = 220; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; clockArt = { c, t, material: new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) }; }
  const at = Math.floor(hour * 6), key = `${at} ${S?.lap}`; const now_ = performance.now(); if (key === clockKey || clockKey && now_ - clockAt < 400) return; clockKey = key; clockAt = now_; const g = clockArt.c.getContext('2d'); g.setTransform(100, 0, 0, 100, 0, 0); slab(g, 0, 0, 5.9, 2.2, INK);
  words(g, `${String(Math.floor(at / 6) % 24).padStart(2, '0')}:${at % 6}0`, 2.95, 0.82, 1.6, P.yellow, 'center'); words(g, S && !S.demo ? `LAP ${S.lap}/${spec.laps}` : '24 HOURS', 2.95, 1.82, 0.52, P.red, 'center'); clockArt.t.needsUpdate = true;
}
function buildBridges(straight) {
  for (const m of bridgeArt) { m.map.dispose(); m.dispose(); } bridgeArt = []; clockKey = ''; mats.arch ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); showClock();
  const n = TRACKS.indexOf(spec), left = -(track.wallAt(6, -1) + 1.6); const over = track.wrap(-3); track.bridges = [over]; buildGantry(over, 'start', 'start', null, [left, track.half + 7.5 + 4.9]);
  const corners = track.gateways.filter((g, i, all) => g.name !== all[(i || all.length) - 1].name), kinds = n % 2 ? ['LABZERO', 'road', 'OMARCHY', 'shell'] : ['OMARCHY', 'road', 'LABZERO', 'shell'];
  kinds.forEach((kind, i) => { const s = straight.find(s => s >= track.length * [0.1, 0.34, 0.58, 0.8][i] && track.bridges.every(b => Math.abs(turnGap(b - s)) > 230) && track.gateways.every(g => Math.abs(g.s + 60 - s) > 28)); if (s === undefined) return; track.bridges.push(s);
    if (kind === 'shell') return buildGantry(s, 'shell', 'shell', SHELLS[n]); if (kind !== 'road') return buildArch(s, kind);
    const next = corners.map(g => ({ ...g, far: track.wrap(g.s + 60 - s) })).sort((a, b) => a.far - b.far).slice(0, 3).map(g => ({ ...g, far: Math.max(50, Math.round(g.far / 50) * 50) })); buildGantry(s, 'road', 'road', next); });
}
