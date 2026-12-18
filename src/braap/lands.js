// --- THE LANDS ---------------------------------------------------------------------
// Six places to ride, each in two kinds of light. Every colour is mixed from the theme.
// when: 0 the first visit, 1 the second, later in the day. A land says how it looks, what grows there and how the ground lies.
const P = PALETTE, night = DARK ? hex(P.background).lerp(BLACK, 0.25) : null;
const pastel = c => (DARK ? hex(c) : hex(c).lerp(WHITE, 0.45));
const LANDS = {
  mesa: {
    soil: [mix(P.orange, P.red, 0.25).lerp(BLACK, 0.42), mix(P.orange, P.magenta, 0.45).lerp(BLACK, 0.5)], rock: mix(P.orange, P.red, 0.45).lerp(BLACK, 0.42), strata: mix(P.yellow, P.orange, 0.6).lerp(BLACK, 0.18), grass: mix(P.yellow, P.green, 0.35).lerp(BLACK, 0.45),
    top: [mix(P.blue, P.background, 0.5), mix(P.background, '#000000', 0.4)], low: [mix(P.orange, P.yellow, 0.5), mix(P.magenta, P.red, 0.35)], sun: [mix(P.yellow, '#ffffff', 0.35), mix(P.orange, P.red, 0.3)], sunAt: [0.2, 0.12], sunSize: [1, 1.5], stars: [0, 0.9], clouds: [0.8, 0.5], ridge: 0, hills: 9, rise: 0.05, tufts: 34, motes: 0,
  },
  pines: {
    soil: [mix(P.orange, P.green, 0.36).lerp(BLACK, 0.68), mix(P.orange, P.green, 0.25).lerp(BLACK, 0.72)], rock: mix(P.muted, P.foreground, 0.2), strata: mix(P.muted, P.orange, 0.3), grass: mix(P.green, '#000000', 0.5),
    top: [mix(P.blue, P.background, 0.35), mix(P.background, P.blue, 0.2)], low: [mix(P.yellow, '#ffffff', 0.3).lerp(hex(P.cyan), 0.18), mix(P.orange, P.yellow, 0.3).lerp(hex(P.magenta), 0.18)], sun: [mix(P.yellow, '#ffffff', 0.6), mix(P.orange, P.yellow, 0.3)], sunAt: [0.27, 0.1], sunSize: [0.7, 1.2], stars: [0, 0.5], clouds: [0.6, 0.8], ridge: 1, hills: 12, rise: 0.12, tufts: 260, motes: 1,
  },
  coast: {
    soil: [mix(P.yellow, P.foreground, 0.3).lerp(BLACK, 0.2), mix(P.yellow, P.red, 0.35).lerp(BLACK, 0.42)], rock: mix(P.muted, P.yellow, 0.4), strata: mix(P.yellow, '#ffffff', 0.3).lerp(BLACK, 0.2), grass: mix(P.green, P.yellow, 0.4).lerp(BLACK, 0.4),
    top: [mix(P.blue, P.cyan, 0.15).lerp(BLACK, 0.2), mix(P.magenta, P.background, 0.55)], low: [mix(P.cyan, '#ffffff', 0.42), mix(P.orange, P.yellow, 0.3)], sun: [mix(P.yellow, '#ffffff', 0.55), mix(P.orange, P.yellow, 0.4)], sunAt: [0.34, 0.07], sunSize: [0.7, 2], stars: [0, 0.4], clouds: [0.9, 0.8], ridge: 2, hills: 3, rise: 0, sea: 1, liquid: [mix(P.cyan, P.blue, 0.3).lerp(WHITE, 0.04), mix(P.blue, P.magenta, 0.5).lerp(BLACK, 0.4)], tufts: 70, motes: 0,
  },
  stadium: {
    soil: [mix(P.orange, P.yellow, 0.45).lerp(BLACK, 0.62), mix(P.orange, P.magenta, 0.4).lerp(BLACK, 0.66)], rock: mix(P.orange, '#000000', 0.6), strata: mix(P.orange, '#000000', 0.5), grass: mix(P.green, '#000000', 0.4),
    top: [mix(P.background, '#000000', 0.5), mix(P.background, '#000000', 0.6)], low: [mix(P.blue, P.background, 0.55), mix(P.magenta, P.background, 0.5)], sun: [mix(P.blue, '#ffffff', 0.8), mix(P.magenta, '#ffffff', 0.8)], sunAt: [0.55, 0.55], sunSize: [0, 0], stars: [0.5, 0.5], clouds: [0.15, 0.15], ridge: 3, hills: 0, rise: 0, tufts: 0, motes: 3, lights: 1,
  },
  volcano: {
    soil: [mix(P.muted, P.background, 0.35).lerp(hex(P.orange), 0.1), mix(P.muted, P.background, 0.5).lerp(hex(P.magenta), 0.08)], rock: mix(P.background, P.muted, 0.35), strata: mix(P.red, '#000000', 0.5), grass: mix(P.muted, P.orange, 0.3),
    top: [mix(P.background, '#000000', 0.45), mix(P.background, '#000000', 0.7)], low: [mix(P.red, P.orange, 0.6).lerp(hex(P.background), 0.62), mix(P.red, P.magenta, 0.4).lerp(hex(P.background), 0.6)], sun: [mix(P.orange, P.yellow, 0.4), mix(P.red, P.orange, 0.5)], sunAt: [0.16, 0.14], sunSize: [1, 1.2], stars: [0.3, 0.6], clouds: [1, 1], ridge: 4, hills: 10, rise: 0.06, lava: 1, liquid: [mix(P.orange, P.yellow, 0.35), mix(P.red, P.orange, 0.5)], tufts: 0, motes: 2,
  },
  moon: {
    soil: [mix(P.foreground, P.muted, 0.45).lerp(BLACK, 0.22), mix(P.foreground, P.blue, 0.35).lerp(BLACK, 0.5)], rock: mix(P.foreground, P.muted, 0.5).lerp(BLACK, 0.25), strata: mix(P.foreground, P.muted, 0.4).lerp(BLACK, 0.1), grass: hex(P.muted),
    top: [mix(P.background, '#000000', DARK ? 0.82 : 0.97), mix(P.background, '#000000', DARK ? 0.9 : 0.98)], low: [mix(P.background, '#000000', DARK ? 0.7 : 0.95), mix(P.background, '#000000', DARK ? 0.8 : 0.96)], sun: [hex('#ffffff'), mix(P.blue, '#ffffff', 0.55)], sunAt: [0.42, 0.3], sunSize: [0.5, 0.4], stars: [1.4, 1.6], clouds: [0, 0], ridge: 5, hills: 7, rise: 0.02, craters: 1, tufts: 0, motes: -1,
  },
};
const LANDNAMES = { mesa: 'DESERT', pines: 'PINE WOODS', coast: 'COAST', stadium: 'STADIUM', volcano: 'VOLCANO', moon: 'THE MOON' };
const LIQUID = -18;                                                  // the height of the sea, the river and the lava

// --- what stands there ---------------------------------------------------------------
const INK = DARK ? hex(P.background).lerp(BLACK, 0.5) : mix(P.foreground, '#000000', 0.5), PALE = DARK ? mix(P.foreground, '#ffffff', 0.65) : hex('#ffffff'), STEEL = DARK ? mix(P.muted, P.foreground, 0.45) : mix(P.foreground, '#ffffff', 0.45);
const LEAF = mix(P.green, '#000000', DARK ? 0.45 : 0.25), BARK = mix(P.orange, '#000000', 0.62), PLANK = mix(P.orange, P.yellow, 0.35).lerp(BLACK, 0.42), HOT = hex(P.yellow), TEAM = [P.red, P.cyan, P.magenta, P.green].map(hex);
const shadeUp = (from, to, dark = 0.45) => (c, p, n, i) => c.lerp(BLACK, (1 - smoothstep(p.getY(i), from, to)) * dark);
function lumpy(radius, detail, squash, seed, rough = 0.2) {
  const g = new THREE.IcosahedronGeometry(radius, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / radius, y = p.getY(i) / radius, z = p.getZ(i) / radius, k = 1 + rough * Math.sin(x * 3.1 + seed) * Math.cos(z * 3.4 + seed * 2) + rough * 0.6 * Math.sin(y * 6 + seed * 3 + x * 2); p.setXYZ(i, x * k * radius, y * k * squash * radius, z * k * radius); }
  g.computeVertexNormals(); return g;
}
const MODELS = {
  boulder: rock => seed => new Kit().add(lumpy(1.2, 2, 0.8, seed), rock, { at: [0, 0.5, 0], paint: shadeUp(-0.4, 1.4) }).add(lumpy(0.6, 2, 0.8, seed + 4), rock.clone().lerp(BLACK, 0.12), { at: [1.25, 0.2, 0.5], paint: shadeUp(-0.3, 0.8) }).add(lumpy(0.35, 1, 0.8, seed + 8), rock, { at: [-1.1, 0.1, 0.8] }).done(),
  cactus(kind) {
    const kit = new Kit(), green = mix(P.green, '#000000', 0.5), ribbed = (r, h) => { const g = new THREE.CapsuleGeometry(r, h, 6, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.12 * Math.cos(a * 10); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
    const rib = (c, p, n, i) => c.lerp(WHITE, 0.14 * Math.max(0, Math.cos(Math.atan2(n.getZ(i), n.getX(i)) * 10)));
    kit.add(ribbed(0.36, 4), green, { at: [0, 2.1, 0], paint: rib });
    for (const [side, y, up] of kind ? [[1, 2, 1.3], [-1, 1.4, 1.7]] : [[-1, 2.2, 1]]) { kit.add(ribbed(0.24, 0.7).rotateZ(Math.PI / 2), green, { at: [side * 0.7, y, 0], paint: rib }).add(ribbed(0.25, up), green, { at: [side * 1.12, y + up / 2 + 0.15, 0], paint: rib }); kit.add(ball(0.12, 6, 5), hex(P.magenta), { at: [side * 1.12, y + up + 0.55, 0], glow: 0.3 }); }
    for (let i = 0; i < 4; i++) kit.add(ball(0.11, 6, 5), i % 2 ? hex(P.magenta) : HOT, { at: [Math.cos(i * 1.6) * 0.2, 4.45, Math.sin(i * 1.6) * 0.2], glow: 0.3 });
    return kit.done();
  },
  butte(kind) {                                                      // the big flat-topped rocks on the horizon
    const L = LANDS.mesa, n = 26, kit = new Kit(), prof = [[1.75, 0], [1.4, 0.16], [1.18, 0.24], [1.02, 0.3], [0.98, 0.56], [0.9, 0.6], [0.87, 0.88], [0.8, 0.94], [0.76, 1], [0, 1.01]];
    const g = lathe(prof.map(([r, y]) => [r * 12, y * (kind ? 19 : 26)]), n), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.16 * Math.sin(a * 3 + kind * 2) + 0.07 * Math.sin(a * 9 + kind) + 0.04 * Math.sin(a * 17); p.setXYZ(i, p.getX(i) * k * (kind ? 2 : 0.9), p.getY(i), p.getZ(i) * k); }
    g.computeVertexNormals();
    return kit.add(g, L.rock, { paint: (c, q, m, i) => { const y = q.getY(i); return c.lerp(L.strata, 0.55 * (0.5 + 0.5 * Math.sin(y * 1.1 + Math.sin(y * 2.7)))).lerp(BLACK, 0.2 * (1 - clamp(y / 8, 0, 1))); } }).done();
  },
  balloon(kind) {
    const kit = new Kit(), g = new THREE.SphereGeometry(3, 24, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y < 0 ? 1 - (y / 3) ** 2 * 0.62 : 1; p.setXYZ(i, p.getX(i) * k, y < 0 ? y * 1.35 : y, p.getZ(i) * k); } g.computeVertexNormals();
    const a = hex([P.red, P.cyan, P.magenta][kind]), b = hex([P.yellow, P.foreground, P.orange][kind]);
    return kit.add(g, a, { at: [0, 6, 0], glow: 0.25, paint: (c, q, n, i) => (Math.floor((Math.atan2(n.getZ(i), n.getX(i)) / TAU + 0.5) * 12) % 2 ? c : c.copy(b)) }).add(box(1, 0.8, 1, 0.15), BARK, { at: [0, 0.4, 0] }).add(ball(0.3, 8, 6), HOT, { at: [0, 1.4, 0], glow: 2 }).done();
  },
  pine(kind) {
    const kit = new Kit(), tiers = 6 + kind, n = 13, pineC = mix(P.green, P.cyan, kind * 0.22).lerp(BLACK, DARK ? 0.52 : 0.3); kit.add(cyl(0.12, 0.34, 3 + tiers * 0.95, 8), BARK, { at: [0, 1.4 + tiers * 0.4, 0] });
    for (let i = 0; i < tiers; i++) {
      const k = i / (tiers - 1), r = lerp(2.1, 0.45, k ** 0.85), h = lerp(1.9, 1.5, k), y = 1.5 + i * 0.98, g = new THREE.ConeGeometry(r, h, n * 2, 3, true), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) { const a = Math.atan2(p.getZ(j), p.getX(j)), down = 0.5 - p.getY(j) / h, tip = Math.round(a / TAU * n * 2 + 40) % 2, reach = 1 + (tip ? 0.2 : -0.22) * down + 0.12 * Math.sin(a * 3 + i * 2 + kind) * down; p.setXYZ(j, p.getX(j) * reach, p.getY(j) - (tip ? 0.42 : 0.05) * down * down, p.getZ(j) * reach); }
      g.computeVertexNormals();
      kit.add(g, pineC, { at: [0, y + h / 2, 0], rot: [0, i * 1.1 + kind, 0], limb: 0.05 * k, paint: (c, q, m, v) => { const out = clamp(Math.hypot(q.getX(v), q.getZ(v)) / 2.1, 0, 1); return c.lerp(HOT, 0.16 * out * out).lerp(BLACK, 0.4 * (1 - out)); } });
      kit.add(new THREE.CircleGeometry(r * 0.85, n).rotateX(Math.PI / 2), pineC.clone().lerp(BLACK, 0.6), { at: [0, y + 0.22, 0] });
    }
    return kit.done();
  },
  birch() {
    const kit = new Kit().add(cyl(0.1, 0.2, 6, 9), PALE.clone().lerp(INK, 0.12), { at: [0, 3, 0], paint: (c, p, n, i) => (Math.sin(p.getY(i) * 9 + n.getX(i) * 4) > 0.8 ? c.lerp(INK, 0.8) : c) });
    for (let i = 0; i < 9; i++) kit.add(lumpy(0.95 - i * 0.04, 2, 0.75, i, 0.28), mix(P.yellow, P.green, 0.45 + 0.1 * (i % 3)).lerp(BLACK, 0.28), { at: [Math.cos(i * 2.4) * 1.0, 4.2 + i * 0.33, Math.sin(i * 2.4) * 1.0], limb: 0.12, paint: shadeUp(3.8, 7, 0.5) });
    return kit.done();
  },
  fern() { const kit = new Kit(), g = mix(P.green, P.yellow, 0.18).lerp(BLACK, 0.35); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, f = new THREE.PlaneGeometry(0.24, 1.2, 2, 5), p = f.attributes.position; for (let j = 0; j < p.count; j++) { const t = p.getY(j) / 1.2 + 0.5; p.setXYZ(j, p.getX(j) * (1.3 - t), Math.sin(t * 2.4) * 0.6, t * 1.1); } f.computeVertexNormals(); kit.add(f, g, { rot: [0, a, 0], limb: 0.15 }); kit.add(f.clone().scale(1, 1, 1).rotateY(0), g, { rot: [0, a, 0], scale: [-1, 1, 1], limb: 0.15 }); } return kit.done(); },
  log() { const kit = new Kit().add(cyl(0.42, 0.48, 5, 14).rotateZ(Math.PI / 2), BARK, { at: [0, 0.4, 0], paint: (c, p, n, i) => c.lerp(LEAF, smoothstep(n.getY(i), 0.3, 0.9) * 0.7) }); for (const s of [-1, 1]) kit.add(new THREE.CircleGeometry(0.43, 14).rotateY(s * Math.PI / 2), mix(P.orange, '#ffffff', 0.2), { at: [s * 2.52, 0.4, 0] }); return kit.done(); },
  palm(kind) {
    const kit = new Kit(), high = 6.5 + kind * 1.6, lean = 1.5 - kind * 2.6, curve = new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map(t => new THREE.Vector3(lean * t * t, high * t, 0)));
    kit.add(new THREE.TubeGeometry(curve, 16, 0.2, 9), mix(P.orange, P.yellow, 0.5).lerp(hex(P.muted), 0.35).lerp(BLACK, 0.38), { paint: (c, p, n, i) => c.lerp(BLACK, 0.3 * (0.5 + 0.5 * Math.sin(p.getY(i) * 9))) });
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * TAU + kind, drop = 0.7 + 0.5 * (i % 3), leaf = new THREE.PlaneGeometry(1.05, 3.5, 4, 10), p = leaf.attributes.position;
      for (let j = 0; j < p.count; j++) { const t = p.getY(j) / 3.5 + 0.5, w = Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI * 0.93) * (j % 2 ? 1 : 0.82); const x = p.getX(j) * w; p.setXYZ(j, x, Math.sin(t * 1.7) * 0.9 - t * t * drop * 1.6 - Math.abs(x) * 0.5, t * 3.3); }
      leaf.computeVertexNormals(); const c = mix(P.green, P.yellow, 0.12 + 0.12 * (i % 3)).lerp(BLACK, 0.38);
      for (const s of [1, -1]) kit.add(leaf, c, { at: [lean, high, 0], rot: [0, a, 0], scale: [s, 1, 1], limb: 0.2, paint: (k, q, n, v) => k.lerp(BLACK, 0.35 * (1 - clamp(Math.hypot(q.getX(v) - lean, q.getZ(v)) / 2.4, 0, 1))) });
    }
    for (let i = 0; i < 4; i++) kit.add(ball(0.19, 8, 6), BARK, { at: [lean + Math.cos(i * 1.6) * 0.26, high - 0.18, Math.sin(i * 1.6) * 0.26] });
    return kit.done();
  },
  parasol(kind) { const kit = new Kit().add(cyl(0.05, 0.05, 2.6, 6), PALE, { at: [0, 1.3, 0] }), a = TEAM[kind % 4]; kit.add(new THREE.ConeGeometry(1.5, 0.6, 16, 1, true), a, { at: [0, 2.6, 0], paint: (c, p, n, i) => (Math.floor((Math.atan2(n.getZ(i), n.getX(i)) / TAU + 1) * 8) % 2 ? c : c.copy(PALE)) }).add(new THREE.CircleGeometry(1.45, 16).rotateX(Math.PI / 2), a.clone().lerp(BLACK, 0.4), { at: [0, 2.32, 0] }); kit.add(box(0.9, 0.06, 2, 0.02), a, { at: [1.5, 0.12, 0.3], rot: [0, 0.3, 0] }).add(box(0.5, 0.1, 2.3, 0.04), HOT, { at: [-1.7, 1, -0.4], rot: [-1.4, 0.3, 0] }); return kit.done(); },
  boat(kind) { const kit = new Kit(), hull = new THREE.Shape(); hull.moveTo(-3, 1); hull.lineTo(3.6, 1.2); hull.quadraticCurveTo(2.6, 0, 1.4, -0.3); hull.lineTo(-2.5, -0.3); hull.lineTo(-3, 1); kit.add(new THREE.ExtrudeGeometry(hull, { depth: 1.2, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.4, bevelSegments: 2 }).translate(0, 0, -0.6), kind ? hex(P.red) : PALE).add(cyl(0.07, 0.07, 7, 6), BARK, { at: [0.2, 4.2, 0] }); const sail = (pts, c) => { for (const z of [0.04, -0.04]) { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q)))); if (z < 0) g.rotateY(Math.PI).scale(-1, 1, 1).scale(1, 1, 1); kit.add(g, c, { at: [0, 0, z], scale: [1, 1, 1], glow: 0.15 }); } }; sail([[0, 1.7], [-2.7, 1.8], [0, 7.5]], PALE); sail([[0.4, 1.8], [3, 1.6], [0.4, 6.6]], kind ? HOT : hex(P.orange)); return kit.done(); },
  stand() {                                                          // one 16 m piece of the grandstand
    const kit = new Kit(), c = DARK ? mix(P.background, P.muted, 0.5) : mix(P.muted, '#ffffff', 0.3); for (let i = 0; i < 13; i++) kit.add(box(16, 1.25, 1.8, 0.04), c.clone().lerp(BLACK, (i % 2) * 0.16), { at: [0, i * 1.15 + 0.4, -i * 1.75] });
    kit.add(box(16, 2, 0.3, 0.05), INK, { at: [0, 0.6, 1.1] }).add(box(16, 0.12, 0.34, 0.03), hex(P.accent), { at: [0, 1.66, 1.1], glow: 1.6 });
    for (const x of [-7.6]) for (let i = 0; i < 12; i++) kit.add(box(0.9, 0.2, 1.7, 0.03), HOT.clone().lerp(BLACK, 0.5), { at: [x, i * 1.15 + 1.1, -i * 1.75] });
    kit.add(box(16, 0.5, 9, 0.1), INK, { at: [0, 24, -18], rot: [0.12, 0, 0] }).add(box(16, 0.14, 0.2, 0.03), hex(P.accent), { at: [0, 23.5, -13.5], glow: 1.8 }); for (const x of [-7.7]) kit.add(cyl(0.22, 0.22, 11, 8), STEEL, { at: [x, 19, -21] });
    return kit.done();
  },
  tower() {                                                          // floodlights
    const kit = new Kit().add(cyl(0.22, 0.4, 25, 8), STEEL, { at: [0, 12.5, 0] }).add(box(6, 3.6, 0.5, 0.1), INK, { at: [0, 25.4, 0], rot: [0.35, 0, 0] });
    for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) kit.add(cyl(0.45, 0.35, 0.3, 12).rotateX(Math.PI / 2 + 0.35), mix(P.blue, '#ffffff', 0.85), { at: [(x - 2) * 1.12, 24.3 + y * 1.1, 0.75 - y * 0.35], glow: 2.6 });
    return kit.done();
  },
  tyres() { const kit = new Kit(); for (let i = 0; i < 4; i++) kit.add(ring(0.42, 0.17, 18).rotateX(Math.PI / 2), i === 3 ? hex(P.red) : i === 1 ? PALE : INK.clone().lerp(STEEL, 0.12), { at: [0.04 * Math.sin(i * 3), 0.18 + i * 0.33, 0.04 * Math.cos(i * 5)] }); return kit.done(); },
  hay() { return new Kit().add(box(1.9, 0.95, 1, 0.12), mix(P.yellow, P.orange, 0.3).lerp(BLACK, 0.22), { at: [0, 0.46, 0], paint: (c, p, n, i) => c.lerp(BLACK, 0.22 * hash(Math.round(p.getX(i) * 9), Math.round(p.getY(i) * 9 + p.getZ(i) * 5))) }).add(box(0.07, 1, 1.05, 0.01), hex(P.red), { at: [0.5, 0.46, 0], mirror: true }).done(); },
  spike(kind) { const kit = new Kit(), L = LANDS.volcano; for (let i = 0; i < 7; i++) { const h = 2 + hash(i, kind) * 4.5, a = i * 2.4, r = 0.35 + hash(i, kind + 5) * 0.4, g = new THREE.CylinderGeometry(r * 0.35, r * 1.15, h, 6, 7); kit.add(g, L.rock, { at: [Math.cos(a) * i * 0.28, h / 2 - 0.3, Math.sin(a) * i * 0.28], rot: [Math.sin(a) * 0.14, a, Math.cos(a) * 0.14], paint: (c, p, n, v) => c.lerp(hex(P.red), 0.65 * (1 - smoothstep(p.getY(v), -0.3, 0.9))).lerp(WHITE, 0.06 * Math.max(0, n.getY(v))) }); } return kit.done(); },
  deadtree() { const kit = new Kit(), c = INK.clone().lerp(STEEL, 0.14), limb = (from, dir, len, r, deep) => { const to = from.clone().addScaledVector(dir, len), mid = from.clone().lerp(to, 0.5), g = new THREE.CylinderGeometry(r * 0.6, r, len, 6), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), e = new THREE.Euler().setFromQuaternion(q); kit.add(g, c, { at: mid.toArray(), rot: [e.x, e.y, e.z] }); if (deep) for (let i = 0; i < 3; i++) { const d = dir.clone().add(new THREE.Vector3(hash(i, deep) - 0.5, 0.25, hash(i + 9, deep) - 0.5).multiplyScalar(1.7)).normalize(); limb(to, d, len * 0.68, r * 0.6, deep - 1); } }; limb(new THREE.Vector3(), new THREE.Vector3(0.08, 1, 0).normalize(), 2, 0.24, 3); return kit.done(); },
  cone() { const n = 40, g = lathe([[46, 0], [30, 9], [19, 20], [11, 32], [7.5, 38], [6, 37], [4.5, 33]], n), p = g.attributes.position, L = LANDS.volcano; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.08 * Math.sin(a * 7) + 0.05 * Math.sin(a * 15 + p.getY(i) * 0.2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); const kit = new Kit().add(g, L.rock); for (let s = 0; s < 4; s++) { const pts = []; for (let i = 0; i < 9; i++) { const t = i / 8, y = 37.5 - t * 34, r = lerp(6.9, 37, t ** 1.55), a = 1.2 + s * 0.5 + 0.22 * Math.sin(t * 7 + s * 2); pts.push(new THREE.Vector3(Math.cos(a) * r * 1.03, y, Math.sin(a) * r * 1.03)); } kit.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.75, 5), mix(P.orange, P.yellow, 0.3), { glow: 1.9 }); } kit.add(new THREE.CircleGeometry(6.4, 20).rotateX(-Math.PI / 2), HOT, { at: [0, 36.6, 0], glow: 2.2 }); return kit.done(); },
  lander() { const kit = new Kit(), gold = mix(P.yellow, P.orange, 0.35); kit.add(new THREE.CylinderGeometry(1.7, 1.7, 1.3, 8), gold, { at: [0, 1.9, 0], paint: (c, p, n, i) => c.lerp(BLACK, 0.35 * hash(Math.round(p.getX(i) * 7), Math.round(p.getZ(i) * 7))) }).add(lumpy(1.25, 1, 0.95, 2, 0.1), STEEL, { at: [0, 3.5, 0] }).add(cyl(0.5, 0.5, 0.4, 12).rotateX(Math.PI / 2), INK, { at: [0, 3.5, 1.25] }).add(new THREE.ConeGeometry(0.7, 0.8, 14, 1, true), STEEL, { at: [0, 0.95, 0] }).add(cyl(0.03, 0.03, 1.4, 5), PALE, { at: [0.6, 5, 0] }).add(ball(0.12, 8, 6), hex(P.red), { at: [0.6, 5.75, 0], glow: 2 }); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; kit.add(cyl(0.07, 0.07, 2.7, 6), gold, { at: [Math.cos(a) * 2, 1.2, Math.sin(a) * 2], rot: [Math.sin(a) * -0.65, 0, Math.cos(a) * 0.65] }).add(cyl(0.42, 0.42, 0.1, 12), STEEL, { at: [Math.cos(a) * 2.75, 0.08, Math.sin(a) * 2.75] }); } return kit.done(); },
  dome() { const kit = new Kit().add(new THREE.SphereGeometry(4, 24, 10, 0, TAU, 0, Math.PI / 2), PALE.clone().lerp(STEEL, 0.4)).add(ring(4.05, 0.16, 30).rotateX(Math.PI / 2), hex(P.accent), { at: [0, 0.25, 0], glow: 1.8 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; kit.add(box(0.9, 0.7, 0.2, 0.06), HOT, { at: [Math.cos(a) * 3.72, 1.6, Math.sin(a) * 3.72], rot: [0, Math.PI / 2 - a, 0], glow: 1.6 }); } return kit.add(cyl(1.1, 1.1, 5, 14).rotateZ(Math.PI / 2), STEEL, { at: [5.4, 0.9, 0] }).done(); },
  plank() { const kit = new Kit(); for (let i = 0; i < 3; i++) kit.add(box(0.52, 0.11, 2.75, 0.03), PLANK.clone().lerp(BLACK, 0.08 + i * 0.1), { at: [0, 0, (i - 1) * 2.8], paint: (c, p, n, v) => c.lerp(BLACK, 0.18 * (0.5 + 0.5 * Math.sin(p.getX(v) * 40 + i))) }); return kit.done(); },
  trestle() {
    const kit = new Kit(), w = 4.1, wood = PLANK.clone().lerp(BLACK, 0.2), dark = PLANK.clone().lerp(BLACK, 0.45); kit.add(box(0.3, 0.34, w * 2 + 0.6, 0.04), wood, { at: [0, -0.15, 0] });
    for (const z of [-w, 0, w]) kit.add(box(0.26, 13, 0.26, 0.03), wood, { at: [0, -6.5, z] }); for (let i = 0; i < 3; i++) { kit.add(box(0.2, 0.22, w * 2, 0.03), dark, { at: [0.12, -2.4 - i * 3.4, 0] }); for (const s of [-1, 1]) kit.add(box(0.14, 5.1, 0.2, 0.03), dark, { at: [0.16, -2.4 - i * 3.4 + 1.6, s * w / 2], rot: [s * 0.9, 0, 0] }); }
    return kit.done();
  },
  flag(color) { const g = new THREE.PlaneGeometry(0.95, 0.5, 5, 1).translate(-0.5, 0, 0), kit = new Kit().add(cyl(0.03, 0.04, 1.7, 5), PALE, { at: [0, 0.8, 0] }); for (const s of [1, -1]) { const f = g.clone(); if (s < 0) { const ix = f.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; f.computeVertexNormals(); } kit.add(f, color, { at: [0, 1.36, 0], limb: 0.5, glow: 0.12 }); } return kit.done(); },
  arch(color) {                                                      // the blow-up arch over a fuel gate
    const kit = new Kit(), pts = [[6.2, -0.5], [6.4, 3.6], [4.6, 6.2], [0, 6.9], [-4.6, 6.2], [-6.4, 3.6], [-6.2, -0.5]].map(([z, y]) => new THREE.Vector3(0, y, z - 1.3)), curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.TubeGeometry(curve, 44, 0.72, 12), uv = tube.attributes.uv; let at = 0;
    kit.add(tube, color, { paint: (c, p, n, i) => (Math.floor((Math.atan2(p.getY(i) - 1, p.getZ(i) + 1.3) / Math.PI + 1) * 9) % 2 ? c : c.copy(PALE)), glow: 0.18 });
    for (const z of [-7.4, 4.8]) kit.add(box(1.5, 0.6, 1.5, 0.15), INK, { at: [0, 0.1, z] });
    for (let i = 0; i < 15; i++) { const q = curve.getPoint(i / 14); kit.add(ball(0.16, 8, 6), HOT, { at: [-0.75, q.y, q.z], glow: 2 }); }
    return kit.done();
  },
  person() { return new Kit().add(cyl(0.2, 0.24, 0.85, 6), WHITE, { at: [0, 0.9, 0], tint: 1 }).add(new THREE.IcosahedronGeometry(0.17, 1), mix(P.orange, '#ffffff', 0.5).lerp(BLACK, 0.15), { at: [0, 1.5, 0] }).add(cyl(0.18, 0.13, 0.5, 5), INK, { at: [0, 0.25, 0] }).add(box(0.1, 0.62, 0.1, 0.02), WHITE, { at: [0.26, 1.5, 0], rot: [0, 0, -0.3], tint: 1, mirror: true }).done(); },
  tuft(color) { const kit = new Kit(); for (let i = 0; i < 7; i++) { const a = i * 2.4, h = 0.45 + 0.4 * hash(i, 3), r = 0.12 * Math.sqrt(i), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.045, 0, 0, 0.045, 0, 0, 0.02 + Math.cos(a) * 0.16, h, Math.sin(a) * 0.16], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); for (const flip of [0, 1]) { const f = g.clone(); if (flip) f.setIndex([1, 0, 2]); else f.setIndex([0, 1, 2]); kit.add(f, color, { at: [Math.cos(a) * r, 0, Math.sin(a) * r], rot: [0, a, 0], limb: 0.5, paint: (c, p, n, v) => c.lerp(BLACK, 0.5 * (1 - clamp(p.getY(v) / 0.5, 0, 1))).lerp(HOT, 0.1 * clamp(p.getY(v) / 0.8, 0, 1)) }); } } return kit.done(); },
};
// What grows where: [model, how many per 32 m, nearest z, furthest z, smallest, biggest, also in front of the track]
const GROWS = {
  mesa: [['cactus0', 1.6, -14, -60, 0.8, 1.3], ['cactus1', 1.2, -16, -70, 0.8, 1.4], ['rock0', 3, -9, -50, 0.3, 1.2, 1], ['rock1', 2, -20, -80, 0.6, 2.4], ['butte0', 0.3, -88, -185, 0.6, 1.5], ['butte1', 0.26, -80, -165, 0.6, 1.3], ['tuft', 10, -7, -40, 1, 1.8]],
  pines: [['pine0', 9, -11, -75, 0.8, 1.5], ['pine1', 8, -13, -80, 0.8, 1.6], ['birch', 2.4, -10, -30, 0.8, 1.2], ['fern', 14, -8, -20, 0.7, 1.4, 1], ['rock0', 2, -8, -30, 0.3, 0.9, 1], ['log', 0.7, -9, -16, 0.7, 1.1]],
  coast: [['palm0', 2.2, -10, -26, 0.8, 1.2], ['palm1', 1.8, -10, -28, 0.8, 1.25], ['rock0', 1.6, -9, -40, 0.3, 1.1, 1], ['parasol0', 0.7, -11, -22, 0.9, 1], ['parasol1', 0.6, -11, -22, 0.9, 1]],
  stadium: [['tyres', 2.5, -7.4, -9, 0.9, 1], ['hay', 2, -7.2, -9, 1, 1]],
  volcano: [['spike0', 3, -11, -60, 0.6, 1.6], ['spike1', 2.6, -12, -70, 0.7, 1.9], ['rock0', 3, -9, -40, 0.3, 1.3, 1], ['deadtree', 1.1, -10, -35, 0.7, 1.2]],
  moon: [['rock0', 5, -9, -70, 0.2, 1.4, 1], ['rock1', 2, -14, -90, 0.4, 2], ['lander', 0.09, -22, -45, 1, 1.3], ['dome', 0.12, -35, -70, 1, 1.6]],
};
// People: at the gates (person) and, in thousands, in the stadium (fan, so keep it light).
const personModel = () => new Kit().add(cyl(0.19, 0.24, 0.85, 7), WHITE, { at: [0, 0.92, 0], tint: 1, limb: -0.4 }).add(new THREE.IcosahedronGeometry(0.17, 1), mix(P.orange, '#ffffff', 0.5).lerp(BLACK, 0.15), { at: [0, 1.52, 0], limb: -0.4 }).add(cyl(0.18, 0.13, 0.55, 6), INK, { at: [0, 0.27, 0], limb: -0.4 }).add(box(0.1, 0.62, 0.1, 0.02), WHITE, { at: [0.28, 1.5, 0], rot: [0, 0, -0.35], tint: 1, mirror: true, limb: -0.4 }).done();
const fanModel = () => new Kit().add(new THREE.BoxGeometry(0.46, 0.85, 0.3), WHITE, { at: [0, 0.75, 0], tint: 1, limb: -0.5 }).add(new THREE.IcosahedronGeometry(0.2, 0), mix(P.orange, '#ffffff', 0.5).lerp(BLACK, 0.2), { at: [0, 1.38, 0], limb: -0.5 }).add(new THREE.BoxGeometry(0.1, 0.55, 0.1), WHITE, { at: [0.3, 1.35, 0], tint: 1, limb: -0.5 }).add(new THREE.BoxGeometry(0.1, 0.55, 0.1), WHITE, { at: [-0.3, 1.35, 0], tint: 1, limb: -0.5 }).done();
