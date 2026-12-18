// THE GAME — Scrapper. Shoot the rows, catch what falls, bolt it on.
// The play field is the XZ plane: x runs right, z runs towards the player. Everything that repeats is instanced,
// and every model is one merged geometry with its colour, glow and leg movement stored per vertex.
// =============================================================================
const DARK = PALETTE.mode === 'dark', TAU = Math.PI * 2;
const ARENA = 18.5, SHIP_Z = 8, LAND_Z = 5.2, SIZE = 0.82, CELL = 1.25 * SIZE, BIG = 1.42, HUGE = 1.45;   // SIZE, BIG, HUGE: our ship, an alien and the mothership against their models
const COLS = 4, FRONT = 2, BACK = -1, MAX_PARTS = 16;
const { clamp, lerp, damp, smoothstep } = THREE.MathUtils;
const hex = color => new THREE.Color(color);
const mix = (a, b, t) => hex(a).lerp(hex(b), t);
// Looks must not use up the round's own random numbers.
let _fxSeed = 7;
const fxr = (a = 0, b = 1) => { _fxSeed = (_fxSeed * 16807) % 2147483647; return a + (b - a) * (_fxSeed / 2147483647); };

const WHITE = hex('#ffffff'), BLACK = hex('#000000');
const C = {
  bg: hex(PALETTE.background), fg: hex(PALETTE.foreground), accent: hex(PALETTE.accent), muted: hex(PALETTE.muted),
  steel: DARK ? mix(PALETTE.foreground, '#ffffff', 0.25) : mix(PALETTE.foreground, '#ffffff', 0.55),
  iron: DARK ? mix(PALETTE.muted, PALETTE.background, 0.25) : mix(PALETTE.foreground, '#ffffff', 0.3),
  coal: DARK ? mix(PALETTE.background, '#000000', 0.45) : mix(PALETTE.foreground, '#000000', 0.2),
};
const TYPES = {
  gun: { color: hex(PALETTE.yellow), name: 'GUN' },
  laser: { color: hex(PALETTE.cyan), name: 'LASER' },
  rocket: { color: hex(PALETTE.orange), name: 'ROCKETS' },
  shield: { color: hex(PALETTE.green), name: 'ARMOUR' },
  cannon: { color: hex(PALETTE.magenta), name: 'GIANT CANNON' },
};
const ALIENS = {
  grunt: { hp: 1, points: 10, drops: 'gun' },
  eye: { hp: 2, points: 25, drops: 'laser' },
  hornet: { hp: 2, points: 30, drops: 'rocket' },
  beetle: { hp: 4, points: 40, drops: 'shield' },
};
const DANGER = hex(PALETTE.red);

// --- model kit ---------------------------------------------------------------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
class Kit {
  constructor() { this.position = []; this.normal = []; this.color = []; this.mat = []; }
  // glow: own light. limb: how far it swings as the thing walks. metal: 0 painted, 1 bare metal.
  add(geometry, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, glow = 0, limb = 0, metal = 0.6, mirror = false } = {}) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const size = Array.isArray(scale) ? scale : [scale, scale, scale];
    for (const side of mirror ? [1, -1] : [1]) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...size));
      if (side < 0) m.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
      const g = flat.clone().applyMatrix4(m), p = g.attributes.position, n = g.attributes.normal, flip = m.determinant() < 0;
      for (let i = 0; i < p.count; i += 3) for (const j of flip ? [0, 2, 1] : [0, 1, 2]) {
        const k = i + j;
        this.position.push(p.getX(k), p.getY(k), p.getZ(k));
        this.normal.push(n.getX(k), n.getY(k), n.getZ(k));
        this.color.push(color.r, color.g, color.b);
        this.mat.push(glow, limb * side, metal);
      }
    }
    return this;
  }
  done() {
    // Corners that are the same in every way are stored once, which is far less work for a small graphics chip.
    const lists = { position: this.position, normal: this.normal, color: this.color, aMat: this.mat }, seen = new Map(), index = [], kept = { position: [], normal: [], color: [], aMat: [] };
    for (let i = 0; i < this.position.length; i += 3) {
      const key = Object.values(lists).map(l => `${Math.round(l[i] * 2000)},${Math.round(l[i + 1] * 2000)},${Math.round(l[i + 2] * 2000)}`).join();
      let at = seen.get(key);
      if (at === undefined) { at = seen.size; seen.set(key, at); for (const name in lists) kept[name].push(lists[name][i], lists[name][i + 1], lists[name][i + 2]); }
      index.push(at);
    }
    const g = new THREE.BufferGeometry();
    for (const name in kept) g.setAttribute(name, new THREE.Float32BufferAttribute(kept[name], 3));
    g.setIndex(index);
    return g;
  }
}
const box = (w, h, d, b = 0.05) => {
  b = Math.min(b, w / 3, h / 3, d / 3);
  const x = w / 2 - b, y = h / 2 - b, s = new THREE.Shape([[-x, -y], [x, -y], [x, y], [-x, y]].map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 1 }).center();
};
const plate = (points, thick, b = 0.04) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(p => new THREE.Vector2(...p))), { depth: thick, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 }).rotateX(Math.PI / 2);
const cyl = (top, bottom, h, n = 12) => new THREE.CylinderGeometry(top, bottom, h, n);
const ball = (r, w = 14, h = 9) => new THREE.SphereGeometry(r, w, h);
const ring = (r, t, a = TAU, n = 18) => new THREE.TorusGeometry(r, t, 5, n, a);
const lathe = (points, n = 20) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), n);
const tube = (points, r, n = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), n, r, 5);
const FWD = [-Math.PI / 2, 0, 0], AFT = [Math.PI / 2, 0, 0];   // a lathe or cylinder pointing at the aliens, or at the player

// --- models ------------------------------------------------------------------
function coat(color, t = 0.28) { return DARK ? color.clone().lerp(BLACK, t) : color.clone().lerp(BLACK, t * 0.6); }
function lamp(color, t = 0.35) { return DARK ? color.clone().lerp(WHITE, t) : color.clone(); }

function gruntModel() {
  const k = new Kit(), c = TYPES.gun.color, body = coat(c), light = lamp(C.accent, 0.25);
  k.add(ball(0.66, 18, 11), body, { scale: [1.08, 0.72, 0.95], metal: 0.35 });
  k.add(ring(0.64, 0.07), C.iron, { rot: [Math.PI / 2, 0, 0], scale: [1.1, 0.98, 1], metal: 1 });
  k.add(box(1.02, 0.17, 0.34), coat(c, 0.5), { at: [0, 0.4, 0.3], rot: [0.5, 0, 0], metal: 0.5 });
  k.add(ring(0.2, 0.06), C.iron, { at: [0.28, 0.3, 0.5], rot: [-0.7, 0.25, 0], mirror: true, metal: 1 });
  k.add(ball(0.17, 10, 7), light, { at: [0.28, 0.3, 0.5], glow: 1.5, mirror: true });
  k.add(box(0.6, 0.12, 0.12, 0.03), lamp(DANGER), { at: [0, -0.03, 0.62], glow: 1.5 });
  for (const x of [-0.2, 0, 0.2]) k.add(new THREE.ConeGeometry(0.06, 0.16, 6), C.steel, { at: [x, -0.02, 0.69], rot: [Math.PI, 0, 0], metal: 1 });
  k.add(tube([[0.5, 0, 0.2], [0.85, 0.16, 0.35], [0.95, -0.1, 0.62]], 0.085), C.iron, { limb: 1, mirror: true, metal: 1 });
  k.add(box(0.2, 0.26, 0.4), body, { at: [0.95, -0.12, 0.74], rot: [0.2, -0.3, 0], limb: 1, mirror: true });
  k.add(new THREE.ConeGeometry(0.09, 0.34, 8), C.steel, { at: [0.86, -0.12, 1.02], rot: [Math.PI / 2, 0, 0.2], limb: 1, mirror: true, metal: 1 });
  for (const [z, l] of [[-0.12, -0.8], [-0.45, 0.8]]) k.add(tube([[0.5, -0.1, z], [0.86, 0.1, z - 0.05], [1.02, -0.4, z - 0.1]], 0.065), C.iron, { limb: l, mirror: true, metal: 1 });
  k.add(tube([[0.2, 0.4, 0], [0.3, 0.75, -0.1], [0.42, 0.9, 0.05]], 0.03), C.iron, { limb: 0.4, mirror: true, metal: 1 });
  k.add(ball(0.07, 6, 4), lamp(c), { at: [0.42, 0.9, 0.05], glow: 2, limb: 0.4, mirror: true });
  k.add(box(0.5, 0.2, 0.36), C.iron, { at: [0, 0.42, -0.3], rot: [-0.45, 0, 0], metal: 1 });
  for (const x of [-0.14, 0, 0.14]) k.add(box(0.07, 0.06, 0.26, 0.02), lamp(c), { at: [x, 0.54, -0.33], rot: [-0.45, 0, 0], glow: 0.9 });
  return k.done();
}
function beetleModel() {
  const k = new Kit(), c = TYPES.shield.color, body = coat(c, 0.35), half = new THREE.SphereGeometry(0.78, 14, 12, -Math.PI / 2, Math.PI, 0, Math.PI / 2);
  k.add(half, body, { at: [0.045, -0.05, -0.12], scale: [0.98, 0.86, 1.12], mirror: true, metal: 0.75 });
  k.add(box(0.07, 0.1, 1.4, 0.02), lamp(c), { at: [0, 0.48, -0.15], rot: [0, 0, 0], glow: 1.6 });
  for (const z of [-0.6, -0.15, 0.3]) k.add(ring(0.72, 0.035, Math.PI), C.steel, { at: [0, -0.05, z - 0.05], scale: [Math.sqrt(1 - (z * z) / 0.85) * 1.1, Math.sqrt(1 - (z * z) / 0.85) * 0.95, 1], metal: 1 });
  k.add(box(0.74, 0.36, 0.44), C.iron, { at: [0, 0, 0.78], metal: 1 });
  k.add(box(0.18, 0.08, 0.1, 0.02), lamp(DANGER, 0.45), { at: [0.2, 0.12, 1.0], rot: [0, 0, 0.35], glow: 2.6, mirror: true });
  k.add(tube([[0, 0.16, 0.85], [0, 0.42, 1.2], [0, 0.75, 1.22]], 0.085), C.steel, { metal: 1 });
  k.add(tube([[0.24, -0.1, 0.95], [0.36, -0.12, 1.25], [0.1, -0.12, 1.42]], 0.06), C.steel, { limb: 0.4, mirror: true, metal: 1 });
  for (const [z, l] of [[0.42, 1], [-0.1, -1], [-0.6, 1]]) k.add(tube([[0.6, -0.1, z], [1.0, 0.1, z + 0.05], [1.14, -0.42, z + 0.1]], 0.08), C.iron, { limb: l, mirror: true, metal: 1 });
  for (const [x, z] of [[0.34, 0.2], [0.42, -0.35], [0.22, -0.75]]) k.add(ball(0.06, 6, 4), C.steel, { at: [x, 0.5 - x * 0.35, z], mirror: true, metal: 1 });
  return k.done();
}
function eyeModel() {
  const k = new Kit(), c = TYPES.laser.color, look = [0.75, 0, 0];
  k.add(ball(0.66, 18, 12), coat(c, 0.55), { metal: 0.5 });
  const face = (geometry, color, out, extra) => k.add(geometry, color, { at: [0, Math.sin(0.82) * out, Math.cos(0.82) * out], rot: [0.75, 0, 0], ...extra });
  face(cyl(0.5, 0.56, 0.2, 24), C.iron, 0.46, { metal: 1 });
  face(ball(0.46, 16, 9), C.steel, 0.34, { metal: 0.1, glow: DARK ? 0.12 : 0 });
  face(cyl(0.27, 0.3, 0.06, 20), lamp(c, 0.2), 0.78, { glow: 2.0 });
  face(cyl(0.12, 0.12, 0.08, 14), BLACK, 0.8, { metal: 0 });
  face(ring(0.37, 0.03), lamp(c), 0.72, { rot: [0.75 - Math.PI / 2, 0, 0], glow: 1.4 });
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.08 + i * 0.14), x = Math.cos(a), z = Math.sin(a);
    k.add(tube([[x * 0.5, -0.15, z * 0.5], [x * 0.85, -0.05, z * 0.85], [x * 1.0, -0.35, z * 1.05], [x * 1.25, -0.25, z * 1.3]], 0.07), coat(c, 0.4), { limb: i % 2 ? 1 : -1, metal: 0.4 });
    k.add(ball(0.075, 6, 4), lamp(c), { at: [x * 1.25, -0.25, z * 1.3], glow: 1.8, limb: i % 2 ? 1 : -1 });
  }
  k.add(new THREE.ConeGeometry(0.1, 0.4, 8), C.steel, { at: [0.62, 0.42, 0], rot: [0, 0, -0.9], mirror: true, metal: 1 });
  return k.done();
}
function hornetModel() {
  const k = new Kit(), c = TYPES.rocket.color, body = coat(c);
  k.add(lathe([[0, -0.95], [0.12, -0.8], [0.3, -0.45], [0.36, 0], [0.3, 0.4], [0.16, 0.7], [0, 0.85]]), body, { rot: AFT, scale: [1, 1, 0.85], metal: 0.6 });
  for (const z of [-0.5, -0.25, 0]) k.add(ring(0.35 - Math.abs(z) * 0.14, 0.035), C.coal, { at: [0, 0, z], metal: 0.9 });
  k.add(plate([[0.2, 0.3], [1.25, -0.55], [1.2, -0.85], [0.85, -0.7], [0.2, -0.45]], 0.06), body, { at: [0, 0.1, 0], scale: [1, 1, 1], rot: [0, 0, 0.18], limb: 0.5, mirror: true });
  k.add(box(0.8, 0.04, 0.08, 0.01), lamp(c), { at: [0.75, 0.27, -0.1], rot: [0, 0.68, 0.18], glow: 1.8, limb: 0.5, mirror: true });
  k.add(cyl(0.09, 0.11, 0.5, 10), C.iron, { at: [0.85, 0.06, -0.3], rot: AFT, limb: 0.5, mirror: true, metal: 1 });
  k.add(ball(0.08, 6, 4), lamp(DANGER), { at: [0.85, 0.06, 0], glow: 2.2, limb: 0.5, mirror: true });
  k.add(ball(0.15, 12, 8), lamp(DANGER, 0.5), { at: [0.17, 0.2, 0.5], scale: [0.8, 0.8, 1.3], rot: [0, 0.35, 0], glow: 2.2, mirror: true });
  k.add(plate([[0, 0], [0.42, -0.42], [0.36, -0.55], [0, -0.4]], 0.05), C.iron, { at: [0.08, 0.1, -0.45], rot: [0, 0, 0.9], mirror: true, metal: 1 });
  k.add(cyl(0.16, 0.2, 0.2, 12), C.iron, { at: [0, 0, -0.92], rot: AFT, metal: 1 });
  k.add(ball(0.14, 10, 8), lamp(c, 0.6), { at: [0, 0, -1.0], glow: 3 });
  k.add(new THREE.ConeGeometry(0.05, 0.4, 8), C.steel, { at: [0, -0.05, 1.0], rot: AFT, metal: 1 });
  return k.done();
}
function bossModel() {
  const k = new Kit(), c = TYPES.cannon.color, body = coat(c, 0.4), hot = lamp(DANGER, 0.45);
  k.add(lathe([[0, 1.15], [0.8, 1.1], [1.7, 0.75], [2.5, 0.2], [2.75, -0.15], [2.5, -0.45], [1.6, -0.7], [0, -0.8]], 40), body, { metal: 0.65 });
  k.add(ring(2.72, 0.16, TAU, 48), C.iron, { at: [0, -0.12, 0], rot: [Math.PI / 2, 0, 0], metal: 1 });
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; k.add(box(0.28, 0.12, 0.2, 0.03), lamp(c), { at: [Math.cos(a) * 2.62, 0.16, Math.sin(a) * 2.62], rot: [0, -a, 0], glow: i % 3 ? 0.5 : 2.4 }); }
  k.add(ring(1.3, 0.12, TAU, 36), C.steel, { at: [0, 0.94, 0], rot: [Math.PI / 2, 0, 0], metal: 1 });
  k.add(ball(0.98, 28, 16), C.coal, { at: [0, 0.75, 0.15], metal: 0.9 });
  k.add(cyl(0.6, 0.72, 0.16, 28), C.iron, { at: [0, 1.4, 0.75], rot: [0.75, 0, 0], metal: 1 });
  k.add(cyl(0.46, 0.5, 0.2, 28), hot, { at: [0, 1.43, 0.78], rot: [0.75, 0, 0], glow: 2.6 });
  k.add(cyl(0.2, 0.2, 0.26, 18), BLACK, { at: [0, 1.45, 0.8], rot: [0.75, 0, 0], metal: 0 });
  k.add(box(2.3, 0.42, 0.3), hot, { at: [0, -0.05, 2.45], glow: 2.0 });
  for (let i = -4; i <= 4; i++) k.add(new THREE.ConeGeometry(0.15, 0.55, 6), C.steel, { at: [i * 0.27, 0.12 - (i & 1) * 0.28, 2.66], rot: [i & 1 ? 0 : Math.PI, 0, 0], metal: 1 });
  k.add(tube([[2.2, 0, 0], [3.4, 0.7, 0.2], [4.4, 0.1, 0.8]], 0.3, 14), C.iron, { limb: 0.5, mirror: true, metal: 1 });
  for (const t of [0.25, 0.5, 0.75]) k.add(ring(0.34, 0.07), body, { at: [2.2 + 2.2 * t, 0.2 + Math.sin(t * 3) * 0.38, 0.2 + t * 0.4], rot: [0, Math.PI / 2 - 0.3, 0.2], limb: 0.5, mirror: true });
  k.add(box(1.5, 0.95, 1.5, 0.14), body, { at: [4.6, 0, 0.9], limb: 0.5, mirror: true });
  k.add(box(1.1, 0.14, 1.1, 0.05), C.iron, { at: [4.6, 0.52, 0.9], limb: 0.5, mirror: true, metal: 1 });
  k.add(cyl(0.36, 0.46, 1.5, 18), C.iron, { at: [4.6, 0, 2.1], rot: AFT, limb: 0.5, mirror: true, metal: 1 });
  k.add(ring(0.4, 0.1), C.steel, { at: [4.6, 0, 2.8], limb: 0.5, mirror: true, metal: 1 });
  k.add(ball(0.3, 14, 10), hot, { at: [4.6, 0, 2.76], glow: 3, limb: 0.5, mirror: true });
  for (const x of [4.2, 4.6, 5.0]) k.add(box(0.12, 0.08, 0.8, 0.02), lamp(c), { at: [x, 0.62, 0.9], glow: 1.3, limb: 0.5, mirror: true });
  for (const x of [0.7, 1.7]) {
    k.add(cyl(0.34, 0.46, 0.7, 14), C.iron, { at: [x, 0, -2.5 + x * 0.25], rot: AFT, mirror: true, metal: 1 });
    k.add(ball(0.33, 12, 8), lamp(c, 0.5), { at: [x, 0, -2.85 + x * 0.25], glow: 2.6, mirror: true });
  }
  k.add(tube([[0.9, 0.9, -0.6], [1.5, 1.9, -1.1], [2.3, 2.2, -0.5]], 0.1), C.steel, { mirror: true, metal: 1 });
  k.add(ball(0.17, 10, 8), lamp(c), { at: [2.3, 2.2, -0.5], glow: 2.6, mirror: true });
  return k.done();
}
// Every part sits on the same socket, so a grown ship reads as one machine.
function socket(k, c) {
  k.add(box(1.12, 0.36, 1.12, 0.07), C.iron, { metal: 1 });
  k.add(box(1.3, 0.16, 0.4, 0.03), C.coal, { metal: 0.9 });
  k.add(box(0.4, 0.16, 1.3, 0.03), C.coal, { metal: 0.9 });
  k.add(box(0.9, 0.12, 0.9, 0.04), coat(c, 0.2), { at: [0, 0.2, 0], metal: 0.5 });
  for (const z of [0.44, -0.44]) k.add(cyl(0.06, 0.06, 0.1, 8), C.steel, { at: [0.44, 0.2, z], mirror: true, metal: 1 });
  k.add(box(0.34, 0.06, 0.09, 0.015), lamp(c), { at: [0, 0.28, 0.4], glow: 1.8 });
  return k;
}
function gunModel() {
  const c = TYPES.gun.color, k = socket(new Kit(), c);
  k.add(box(0.62, 0.34, 0.6, 0.08), coat(c, 0.1), { at: [0, 0.38, 0.05] });
  k.add(cyl(0.1, 0.12, 1.1, 12), C.steel, { at: [0.17, 0.4, -0.62], rot: FWD, mirror: true, metal: 1 });
  k.add(ring(0.12, 0.04), C.iron, { at: [0.17, 0.4, -1.1], mirror: true, metal: 1 });
  k.add(ball(0.08, 6, 4), lamp(c), { at: [0.17, 0.4, -1.15], glow: 2, mirror: true });
  k.add(cyl(0.16, 0.16, 0.3, 12), C.iron, { at: [0.36, 0.36, 0.12], rot: [0, 0, Math.PI / 2], mirror: true, metal: 1 });
  return k.done();
}
function laserModel() {
  const c = TYPES.laser.color, k = socket(new Kit(), c);
  k.add(lathe([[0, 0], [0.34, 0], [0.4, 0.2], [0.28, 0.5], [0.2, 0.9], [0.24, 1.0], [0, 1.0]]), C.steel, { at: [0, 0.4, 0.3], rot: FWD, metal: 1 });
  for (const z of [0.0, -0.2, -0.4]) k.add(ring(0.34 - Math.abs(z) * 0.2, 0.045), lamp(c), { at: [0, 0.4, z], glow: 2.2 });
  k.add(new THREE.OctahedronGeometry(0.2), lamp(c, 0.5), { at: [0, 0.4, -0.78], scale: [0.8, 0.8, 1.6], glow: 3 });
  k.add(box(0.07, 0.3, 0.8, 0.02), coat(c, 0.1), { at: [0.38, 0.42, -0.1], rot: [0, 0.12, 0], mirror: true });
  return k.done();
}
function rocketModel() {
  const c = TYPES.rocket.color, k = socket(new Kit(), c);
  k.add(box(0.95, 0.52, 0.85, 0.07), coat(c, 0.1), { at: [0, 0.46, 0.02], rot: [0.08, 0, 0] });
  for (const x of [-0.24, 0.24]) for (const y of [0.34, 0.6]) {
    k.add(cyl(0.12, 0.12, 0.16, 12), C.coal, { at: [x, y, -0.42], rot: FWD, metal: 0.9 });
    k.add(new THREE.ConeGeometry(0.09, 0.26, 10), lamp(DANGER, 0.2), { at: [x, y, -0.54], rot: FWD, glow: 1 });
  }
  k.add(box(0.9, 0.06, 0.12, 0.02), lamp(c), { at: [0, 0.74, 0.1], glow: 1.3 });
  return k.done();
}
function shieldModel() {
  const c = TYPES.shield.color, k = socket(new Kit(), c);
  const wall = new THREE.CylinderGeometry(1.0, 1.1, 0.75, 18, 1, true, Math.PI - 0.62, 1.24), inner = new THREE.CylinderGeometry(0.88, 0.98, 0.75, 18, 1, true, Math.PI - 0.62, 1.24);
  k.add(wall, coat(c, 0.15), { at: [0, 0.42, 0.45], metal: 0.8 });
  k.add(inner, C.iron, { at: [0, 0.42, 0.45], metal: 1 });
  k.add(inner, C.iron, { at: [0, 0.42, 0.45], scale: [-1, 1, 1], metal: 1 });
  for (const y of [0.08, 0.79]) k.add(new THREE.TorusGeometry(y < 0.4 ? 1.1 : 0.98, 0.06, 8, 18, 1.24), C.steel, { at: [0, y, 0.45], rot: [Math.PI / 2, 0, Math.PI * 1.5 - 0.62 ], metal: 1 });
  for (const a of [-0.36, 0, 0.36]) k.add(box(0.12, 0.42, 0.06, 0.02), lamp(c), { at: [Math.sin(a) * 1.07, 0.43, 0.45 - Math.cos(a) * 1.07], rot: [0, -a, 0], glow: 1.6 });
  k.add(box(0.16, 0.5, 0.5), C.iron, { at: [0.3, 0.36, 0], mirror: true, metal: 1 });
  return k.done();
}
function cannonModel() {
  const c = TYPES.cannon.color, k = socket(new Kit(), c);
  k.add(box(1.05, 0.75, 1.0, 0.12), coat(c, 0.1), { at: [0, 0.55, 0.12] });
  k.add(cyl(0.34, 0.42, 1.9, 20), C.steel, { at: [0, 0.62, -0.95], rot: FWD, metal: 1 });
  for (const z of [-0.55, -1.0, -1.45]) k.add(ring(0.4, 0.07), lamp(c), { at: [0, 0.62, z], glow: 2.2 });
  k.add(ring(0.37, 0.11), C.iron, { at: [0, 0.62, -1.9], metal: 1 });
  k.add(ball(0.28, 14, 10), lamp(c, 0.5), { at: [0, 0.62, -1.82], glow: 3.2 });
  k.add(box(0.14, 0.5, 0.9), C.iron, { at: [0.56, 0.56, 0.1], mirror: true, metal: 1 });
  return k.done();
}
function coreModel() {
  const c = C.accent, k = new Kit(), hull = DARK ? mix(PALETTE.foreground, PALETTE.muted, 0.45) : C.steel;
  k.add(lathe([[0, -1.0], [0.3, -0.98], [0.42, -0.6], [0.44, 0], [0.36, 0.6], [0.2, 1.15], [0, 1.45]], 26), hull, { at: [0, 0.3, 0], rot: FWD, scale: [1.05, 1, 0.8], metal: 0.85 });
  k.add(ball(0.3, 20, 14), lamp(c, 0.3), { at: [0, 0.5, -0.35], scale: [0.85, 0.8, 1.8], glow: 1.5 });
  k.add(ring(0.31, 0.035), C.iron, { at: [0, 0.5, -0.3], scale: [0.9, 0.85, 1], metal: 1 });
  k.add(plate([[0.25, 0.75], [0.62, 0.25], [0.64, -0.75], [0.25, -0.95]], 0.14, 0.05), c.clone().lerp(BLACK, 0.12), { at: [0, 0.34, 0], mirror: true, metal: 0.5 });
  k.add(box(0.07, 0.06, 1.2, 0.02), lamp(c), { at: [0.6, 0.4, 0.2], glow: 2, mirror: true });
  k.add(plate([[0, 0], [0.5, -0.35], [0.5, -0.62], [0, -0.55]], 0.06), c.clone().lerp(BLACK, 0.12), { at: [0.2, 0.5, 0.55], rot: [0, 0, 1.15], mirror: true });
  k.add(cyl(0.21, 0.26, 0.6, 16), C.iron, { at: [0.32, 0.28, 0.92], rot: AFT, mirror: true, metal: 1 });
  k.add(ring(0.23, 0.05), C.steel, { at: [0.32, 0.28, 1.22], mirror: true, metal: 1 });
  k.add(ball(0.19, 12, 8), lamp(c, 0.6), { at: [0.32, 0.28, 1.18], glow: 3.5, mirror: true });
  k.add(cyl(0.07, 0.09, 0.7, 10), C.steel, { at: [0.28, 0.3, -1.15], rot: FWD, mirror: true, metal: 1 });
  return k.done();
}
// Three kinds of wreck, drifting below: a torn hull, a broken station ring and a length of girder.
function wreckModels() {
  const base = DARK ? mix(PALETTE.background, PALETTE.foreground, 0.14) : mix(PALETTE.background, PALETTE.foreground, 0.35), dark = base.clone().lerp(C.coal, 0.55);
  const windows = lamp(hex(PALETTE.yellow), 0.2), beacon = lamp(DANGER, 0.2), put = { metal: 0.3 };
  const a = new Kit();
  a.add(new THREE.CylinderGeometry(1, 1.15, 5, 22, 5, true, 0.4, 4.4), base, { rot: [0, 0, Math.PI / 2], ...put });
  a.add(new THREE.CylinderGeometry(0.93, 1.08, 4.9, 22, 1, true, 0.4, 4.4), dark, { rot: [0, 0, Math.PI / 2], ...put });
  for (let i = 0; i < 8; i++) a.add(ring(1.08 + i * 0.015, 0.06, 4.9 - (i % 3) * 0.5), dark, { at: [2.4 - i * 0.7, 0, 0], rot: [0, Math.PI / 2, 0.6], ...put });
  a.add(box(5.6, 0.12, 0.3), base, { at: [-0.3, 0.1, 0], ...put });
  a.add(box(1.5, 0.9, 1.1, 0.1), base, { at: [1.2, 1.25, 0.1], ...put });
  a.add(box(0.8, 0.5, 0.8, 0.08), dark, { at: [1.4, 1.9, 0.1], ...put });
  for (let i = 0; i < 9; i++) if (i % 4) a.add(box(0.1, 0.08, 0.05, 0.01), windows, { at: [0.6 + i * 0.14, 1.35, 0.67], glow: 1.5 });
  a.add(lathe([[0.3, 0], [0.45, 0.5], [0.85, 1.1]], 18), dark, { at: [2.5, 0, 0], rot: [0, 0, -Math.PI / 2], ...put });
  a.add(tube([[-2.4, 0.5, 0.3], [-3.1, 0.9, 0.1], [-3.4, 0.3, 0.7], [-4.1, 0.5, 0.5]], 0.05), dark, put);
  a.add(ball(0.07, 6, 4), beacon, { at: [1.4, 2.25, 0.1], glow: 4 });
  const b = new Kit();
  b.add(ring(2.6, 0.42, 4.4, 40), base, { rot: [Math.PI / 2, 0, 0], ...put });
  b.add(ring(1.7, 0.1, 5.2, 36), dark, { rot: [Math.PI / 2, 0, 0.5], ...put });
  for (let i = 0; i < 6; i++) { const t = -i * 0.78 - 0.2; b.add(box(2.4, 0.16, 0.2), dark, { at: [Math.cos(t) * 1.4, 0, -Math.sin(t) * 1.4], rot: [0, t, 0], ...put }); b.add(box(0.7, 1.0, 0.9, 0.1), base, { at: [Math.cos(t) * 2.6, 0, -Math.sin(t) * 2.6], rot: [0, t, 0], ...put }); }
  b.add(cyl(0.5, 0.5, 1.7, 20), base, put);
  b.add(ball(0.5, 16, 10), dark, { at: [0, 0.9, 0], ...put });
  for (let i = 0; i < 26; i++) { const t = i / 26 * 4.2 + 0.1; if (i % 5 > 1) b.add(box(0.12, 0.07, 0.07, 0.01), windows, { at: [Math.cos(t) * 2.85, 0.33, Math.sin(t) * 2.85], rot: [0, -t, 0], glow: 1.4 }); }
  b.add(ball(0.08, 6, 4), beacon, { at: [0, 1.45, 0], glow: 4 });
  const d = new Kit();
  for (const [y, z] of [[0.35, 0.35], [0.35, -0.35], [-0.35, 0.35], [-0.35, -0.35]]) d.add(box(6, 0.09, 0.09, 0.02), base, { at: [0, y, z], ...put });
  for (let i = 0; i < 9; i++) for (const s of [0.35, -0.35]) { d.add(box(0.9, 0.05, 0.05, 0.01), dark, { at: [-2.6 + i * 0.66, s, 0], rot: [0, i % 2 ? 0.85 : -0.85, 0], ...put }); d.add(box(0.9, 0.05, 0.05, 0.01), dark, { at: [-2.6 + i * 0.66, 0, s], rot: [0, 0, i % 2 ? 0.85 : -0.85], ...put }); }
  d.add(box(1.1, 0.9, 0.9, 0.08), base, { at: [2.6, 0, 0], ...put });
  d.add(plate([[-0.9, -1.5], [0.9, -1.5], [0.9, 1.5], [-0.9, 1.2]], 0.04), mix(PALETTE.background, PALETTE.blue, 0.35), { at: [-1.2, 0.1, 1.9], ...put });
  d.add(ball(0.06, 6, 4), beacon, { at: [2.6, 0.55, 0], glow: 4 });
  return [a.done(), b.done(), d.done()];
}

// --- one material for all models ----------------------------------------------
const shared = { uWalk: { value: 0 } };
function modelMaterial({ panels = false, side = THREE.FrontSide } = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side });
  material.onBeforeCompile = shader => {
    shader.uniforms.uWalk = shared.uWalk;
    shader.uniforms.uRim = { value: C.accent.clone().lerp(WHITE, 0.2).multiplyScalar(DARK ? (panels ? 0.05 : 0.38) : 0) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMat; attribute float aFlash; varying vec3 vMat; varying float vFlash; varying vec3 vObj; uniform float uWalk;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMat = aMat; vFlash = aFlash; vObj = position;
        #ifdef USE_INSTANCING
          float walk = uWalk + instanceMatrix[3].x * 0.25;
        #else
          float walk = uWalk;
        #endif
        transformed.y += sin(walk) * aMat.y * 0.13; transformed.z += cos(walk) * aMat.y * 0.10;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMat; varying float vFlash; varying vec3 vObj; uniform vec3 uRim;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${panels ? `vec3 cell = vObj * 2.6, edge = abs(fract(cell) - 0.5), wide = fwidth(cell) * 1.2 + 0.02;
        vec3 id = floor(cell); float tone = fract(sin(dot(id, vec3(12.98, 78.23, 37.71))) * 43758.5);
        float line = max(max(smoothstep(0.5 - wide.x, 0.5, edge.x), smoothstep(0.5 - wide.y, 0.5, edge.y)), smoothstep(0.5 - wide.z, 0.5, edge.z));
        diffuseColor.rgb *= mix(0.72 + 0.5 * tone, 0.45, line * 0.8);` : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.5, 0.26, vMat.z);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.z;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
        totalEmissiveRadiance += vColor.rgb * vMat.x * ${DARK ? '1.0' : '0.45'} + uRim * rim + vec3(1.0, 0.95, 0.9) * vFlash;`);
  };
  material.customProgramCacheKey = () => `scrapper-${panels}`;
  return material;
}
class Pool {
  constructor(geometry, max, material, { tint = false } = {}) {
    this.mesh = new THREE.InstancedMesh(geometry, material, max);
    this.mesh.frustumCulled = false;
    this.max = max; this.n = 0;
    this.flash = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
    if (geometry.attributes.aMat) geometry.setAttribute('aFlash', this.flash);
    if (tint) { for (let i = 0; i < max; i++) this.mesh.setColorAt(i, WHITE); this.tint = true; }
    scene.add(this.mesh);
  }
  put(matrix, flash = 0, color = null) {
    if (this.n >= this.max) return;
    this.mesh.setMatrixAt(this.n, matrix);
    this.flash.array[this.n] = flash;
    if (color) this.mesh.setColorAt(this.n, color);
    this.n++;
  }
  end() {
    this.mesh.count = this.n; this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true; this.flash.needsUpdate = true;
    if (this.tint) this.mesh.instanceColor.needsUpdate = true;
    this.n = 0;
  }
}
const place = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

// A blast wave: a crisp front edge with light fading away behind it.
function blastWave() {
  const g = new THREE.RingGeometry(0, 1, 120, 4), p = g.attributes.position, steps = [[0.66, 0], [0.86, 0.16], [0.95, 0.5], [0.985, 1], [1, 0]], c = new Float32Array(p.count * 4).fill(1);
  for (let i = 0; i < p.count; i++) { const [radius, light] = steps[Math.floor(i / 121)], a = (i % 121) / 120 * TAU; p.setXYZ(i, Math.cos(a) * radius, Math.sin(a) * radius, 0); c[i * 4 + 3] = light; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4));
  return g.rotateX(-Math.PI / 2);
}

// --- effects -------------------------------------------------------------------
const SPARKS = 1800, RINGS = 20, CHUNKS = 260;
let sparks, sparkAt = 0, sparkDirty = false, fxTime = 0, chunks = [], rings = [], flashes = [], popAt = 0;
function buildEffects() {
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['aVel', 3], ['aCol', 3], ['aLife', 3]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(SPARKS * size).fill(name === 'aLife' ? -99 : 0), size).setUsage(THREE.DynamicDrawUsage));
  sparks = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 } }, transparent: true, depthWrite: false, blending: DARK ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute vec3 aVel, aCol, aLife; uniform float uTime, uScale; varying vec3 vCol; varying float vA;
      void main(){ float t = uTime - aLife.x, k = t / aLife.y; vA = (t < 0.0 || k > 1.0) ? 0.0 : 1.0 - k; vCol = aCol;
        vec3 p = position + aVel * (1.0 - exp(-2.6 * t)) / 2.6; vec4 v = modelViewMatrix * vec4(p, 1.0);
        gl_Position = vA > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = aLife.z * uScale * (0.35 + 0.65 * vA) / -v.z; }`,
    fragmentShader: `varying vec3 vCol; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); gl_FragColor = vec4(vCol * ${DARK ? '(1.0 + 2.5 * a * vA)' : '1.0'}, a * ${DARK ? 'a *' : ''} min(1.0, vA * 1.6)); }`,
  }));
  sparks.frustumCulled = false;
  scene.add(sparks);
  for (let i = 0; i < RINGS; i++) rings.push({ t: 9, life: 1, x: 0, z: 0, size: 1, color: new THREE.Color() });
  for (let i = 0; i < 2; i++) { const light = new THREE.PointLight('#ffffff', 0, 16, 1.6); scene.add(light); flashes.push({ light, power: 0 }); }
}
function spark(x, y, z, vx, vy, vz, color, life, size) {
  const a = sparks.geometry.attributes, i = sparkAt = (sparkAt + 1) % SPARKS;
  a.position.setXYZ(i, x, y, z); a.aVel.setXYZ(i, vx, vy, vz); a.aCol.setXYZ(i, color.r, color.g, color.b); a.aLife.setXYZ(i, fxTime, life, size);
  sparkDirty = true;
}
function burst(x, z, color, n, power, { size = 1, life = 0.7, y = 0.3 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = fxr(0, TAU), up = fxr(-0.25, 1), v = power * fxr(0.25, 1);
    spark(x, y, z, Math.cos(a) * v, up * v * 0.8, Math.sin(a) * v, i % 4 ? color : lamp(color, 0.7), life * fxr(0.5, 1.3), size * fxr(0.25, 0.75));
  }
}
function shockwave(x, z, color, size, life = 0.45) { const r = rings.find(r => r.t >= r.life) ?? rings[0]; Object.assign(r, { t: 0, life, x, z, size }); r.color.copy(color); }
function flare(x, z, color, power) { const f = flashes.reduce((a, b) => (a.power < b.power ? a : b)); f.light.position.set(x, 2.2, z); f.light.color.copy(color); f.power = power; }
function shatter(x, z, color, n, power = 7) {
  for (let i = 0; i < n; i++) {
    if (chunks.length >= CHUNKS) chunks.shift();
    const a = fxr(0, TAU), v = power * fxr(0.3, 1), s = fxr(0.12, 0.34);
    chunks.push({ x, y: 0.2, z, vx: Math.cos(a) * v, vy: fxr(-0.2, 1) * power * 0.7, vz: Math.sin(a) * v + 1.5, rx: fxr(0, 6), ry: fxr(0, 6), wx: fxr(-9, 9), wy: fxr(-9, 9), s, sy: s * fxr(0.3, 1), life: fxr(0.9, 2.2), color: i % 3 ? color : C.iron });
  }
}
const _last = {};
function play(name, gap, make) { const now = performance.now(); if (now - (_last[name] ?? -1e9) < gap) return; _last[name] = now; make(); }
function blast(x, z, color, big = 1) {
  burst(x, z, color, Math.round(26 * big), 9 * Math.sqrt(big), { size: 1.1 * Math.sqrt(big), life: 0.65 * Math.sqrt(big) });
  shockwave(x, z, lamp(color, 0.4), 2.1 * big, 0.35 + 0.1 * big);
  flare(x, z, color, 60 * big);
}

// --- backdrop, dust and the landing line -------------------------------------------
let backdrop, backdropScene, backdropCamera, dust, line, wreckPools, wrecks = [];
function buildWorld() {
  const tint = (a, t) => DARK ? mix(PALETTE.background, a, t) : mix(PALETTE.background, a, t * 0.45);
  backdropCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  backdropScene = new THREE.Scene();
  backdropScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, toneMapped: false,
    uniforms: {
      uAspect: { value: 1 }, uPixels: { value: 900 }, uBase: { value: DARK ? C.bg.clone().lerp(BLACK, 0.35) : C.bg }, uA: { value: tint(PALETTE.blue, 0.5) }, uB: { value: tint(PALETTE.magenta, 0.45) },
      uStar: { value: DARK ? mix(PALETTE.foreground, '#ffffff', 0.6) : C.bg }, uLand: { value: tint(PALETTE.blue, 0.35) }, uCloud: { value: DARK ? mix(PALETTE.blue, PALETTE.foreground, 0.6) : mix(PALETTE.background, '#ffffff', 0.5) },
      uAir: { value: DARK ? mix(PALETTE.blue, '#ffffff', 0.15) : mix(PALETTE.background, PALETTE.blue, 0.5) }, uDark: { value: DARK ? 1 : 0 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uAspect, uPixels, uDark; uniform vec3 uBase, uA, uB, uStar, uLand, uCloud, uAir;
      float h(vec2 p){ vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 7; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; } return s; }
      void main(){
        vec2 p = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);
        vec2 w = vec2(fbm(p * 0.9 + vec2(4.37, 2.81)), fbm(p * 0.9 + vec2(11.63, 7.19))); float a = fbm(p * 1.1 + w * 2.2), b = fbm(p * 1.4 - w * 1.8 + 20.0);
        vec3 col = uBase; col = mix(col, uA, smoothstep(0.42, 0.95, a) * 0.62); col = mix(col, uB, smoothstep(0.40, 0.95, b) * 0.7); col *= mix(0.75 + 0.5 * w.x, 0.5 + 0.55 * w.x, uDark);
        float stars = 0.0;
        for (int i = 0; i < 3; i++) { float s = uPixels / (9.0 + 16.0 * float(i)); vec2 g = (p * 0.5 + float(i) * 7.3) * s, c = floor(g); float r = h(c + float(i) * 31.0);
          if (r > 0.93) { vec2 o = vec2(h(c + 1.7), h(c + 9.1)) * 0.7 + 0.15; float d = length(fract(g) - o) * uPixels / s; stars += exp(-d * d * (0.9 - 0.25 * float(i))) * (r - 0.93) * 14.0 * (0.4 + 0.5 * float(i)); } }
        col += uStar * stars * (0.35 + 0.65 * (1.0 - smoothstep(0.4, 0.9, a))) * uDark;
        // The planet the wrecks circle, filling the lower right corner.
        vec2 q = p - vec2(uAspect * 0.95, -1.75); float R = 1.72, r = length(q);
        vec3 air = (uAir - col * (1.0 - uDark)) * 0.6 * smoothstep(-0.6, 0.8, dot(normalize(q), vec2(-0.75, 0.6)));
        col += air * exp(-max(0.0, r - R) * 13.0);
        if (r < R) {
          vec3 N = vec3(q / R, sqrt(1.0 - r * r / (R * R))); vec2 m = N.xy / (0.55 + N.z) * 2.4;
          float lit = smoothstep(-0.15, 0.95, dot(N, normalize(vec3(-0.75, 0.55, 0.32))));
          float land = smoothstep(0.45, 0.6, fbm(m * 1.5 + 7.0)), cloud = smoothstep(0.42, 0.85, fbm(m * 2.2 + vec2(fbm(m * 1.8), fbm(m * 2.0 + 5.0)) * 1.9));
          vec3 ground = mix(uLand * 0.55, uLand * 1.25, land); ground = mix(ground, uCloud, cloud * 0.75);
          vec3 body = mix(uBase * mix(1.0, 0.45, uDark), ground, mix(0.75 + 0.25 * lit, lit, uDark));
          float city = step(0.86, n(m * 70.0)) * land * (1.0 - smoothstep(0.0, 0.25, lit)) * uDark; body += uStar * city * 0.35;
          body = mix(body, uAir, pow(1.0 - N.z, 3.0) * (0.2 + 0.8 * lit));
          col = mix(col, body, smoothstep(R, R - 0.004, r));
        }
        col += (h(p * 911.7) - 0.5) / 255.0;
        gl_FragColor = vec4(col, 1.0);
      }`,
  })));

  const dustAt = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) dustAt.set([fxr(-40, 40), fxr(-18, 4), fxr(-40, 24)], i * 3);
  const dg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dustAt, 3));
  dust = new THREE.Points(dg, new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uColor: { value: DARK ? mix(PALETTE.foreground, '#ffffff', 0.3) : mix(PALETTE.background, PALETTE.foreground, 0.5) } }, transparent: true, depthWrite: false,
    vertexShader: 'uniform float uTime, uScale; varying float vA; void main(){ vec3 p = position; float s = 2.0 + fract(p.x * 7.7) * 3.0; p.z = mod(p.z + 40.0 + uTime * s, 64.0) - 40.0; vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, 0.16 * uScale / -v.z); vA = 0.2 + 0.5 * fract(p.x * 3.3); }',
    fragmentShader: 'uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uColor, vA * smoothstep(1.0, 0.2, d)); }',
  }));
  dust.frustumCulled = false;
  scene.add(dust);

  const wreckMaterial = modelMaterial({ panels: true, side: THREE.DoubleSide });
  wreckPools = wreckModels().map(g => new Pool(g, 6, wreckMaterial));
  for (let i = 0; i < 13; i++) wrecks.push({ kind: i % 3, x: (i % 2 ? 1 : -1) * fxr(3, 30), y: fxr(-17, -40), z: -52 + i * 7.2, rx: fxr(-0.6, 0.6), ry: fxr(0, TAU), rz: fxr(-0.5, 0.5), w: fxr(-0.05, 0.05), s: fxr(1.6, 3.2), v: fxr(0.7, 1.2) });

  line = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2 + 3, 0.5).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uColor: { value: C.accent.clone() }, uAlert: { value: 0 }, uTime: { value: 0 }, uDanger: { value: DANGER } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor, uDanger; uniform float uAlert, uTime; void main(){ float d = abs(vUv.y - 0.5) * 2.0, dash = smoothstep(0.42, 0.38, abs(fract(vUv.x * 46.0) - 0.5));
      float edge = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x), pulse = 0.65 + 0.35 * sin(uTime * 9.0);
      gl_FragColor = vec4(mix(uColor, uDanger * 2.0, uAlert), smoothstep(0.35, 0.1, d) * dash * edge * mix(0.28, 0.9 * pulse, uAlert)); }`,
  }));
  line.position.set(0, -0.3, LAND_Z + 0.9);
  scene.add(line);
}

// --- round state ---------------------------------------------------------------
let pools, glow, ship, aliens = [], falling = [], bolts = [], bombs = [], rockets = [], beams = [], form, boss = null;
let wave = 0, waveWait = 0, fireWait = 0, combo = 0, comboTime = 0, slow = 0, kills = 0, biggest = [], caught = 0, told = {}, overAt = 0, banner = 0, spawnedDrops = 0;
const DEMO = [['gun', -1, 0], ['gun', 1, 0], ['shield', 0, 1], ['laser', -2, 0], ['laser', 2, 0], ['rocket', -1, -1], ['rocket', 1, -1], ['shield', -1, 1], ['shield', 1, 1], ['cannon', -2, 1], ['cannon', 2, 1], ['gun', -3, 0], ['gun', 3, 0], ['rocket', -4, 0], ['rocket', 4, 0], ['gun', -2, -1]].map(([type, c, r]) => ({ type, c, r }));
const keyOf = (c, r) => c + ',' + r;
const isCore = (c, r) => c === 0 && (r === 0 || r === -1);

function build() {
  // Reflections for the metal: a small made-up sky in the theme's colours.
  const sky = new THREE.Scene(), gen = new THREE.PMREMGenerator(renderer);
  sky.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    uniforms: { a: { value: DARK ? mix(PALETTE.blue, PALETTE.foreground, 0.35) : mix(PALETTE.background, '#ffffff', 0.6) }, b: { value: DARK ? C.bg : mix(PALETTE.background, PALETTE.foreground, 0.35) }, c: { value: DARK ? mix(PALETTE.magenta, PALETTE.background, 0.35) : mix(PALETTE.background, PALETTE.magenta, 0.3) } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 d; uniform vec3 a, b, c; void main(){ vec3 n = normalize(d); gl_FragColor = vec4(mix(mix(b, c, smoothstep(0.1, -0.7, n.y)), a, smoothstep(-0.05, 0.9, n.y)), 1.0); }' })));
  for (const [x, y, z, s, p] of [[-20, 26, -12, 13, 9], [24, 18, 10, 8, 5], [0, 30, 22, 10, 4]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(s * 0.5, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(p, p, p) })); m.position.set(x, y, z); sky.add(m); }
  scene.environment = gen.fromScene(sky, 0.03).texture;
  scene.environmentIntensity = DARK ? 0.6 : 0.9;
  sun.castShadow = false;
  sun.position.set(-9, 14, -5);
  sun.intensity = DARK ? 2.0 : 2.2;
  const fill = new THREE.DirectionalLight(DARK ? mix(PALETTE.foreground, '#ffffff', 0.4) : '#ffffff', DARK ? 0.9 : 0.7);
  fill.position.set(6, 10, 14);
  scene.add(fill);
  scene.fog.color.copy(DARK ? C.bg.clone().lerp(hex(PALETTE.blue), 0.06) : C.bg);
  scene.fog.near = 34; scene.fog.far = 80;

  buildEffects();
  buildWorld();
  const metal = modelMaterial();
  pools = {
    grunt: new Pool(gruntModel(), 60, metal), eye: new Pool(eyeModel(), 40, metal), hornet: new Pool(hornetModel(), 40, metal), beetle: new Pool(beetleModel(), 40, metal), boss: new Pool(bossModel(), 1, metal),
    gun: new Pool(gunModel(), 150, metal), laser: new Pool(laserModel(), 150, metal), rocket: new Pool(rocketModel(), 150, metal), shield: new Pool(shieldModel(), 150, metal), cannon: new Pool(cannonModel(), 60, metal), core: new Pool(coreModel(), 2, metal),
    chunk: new Pool(new THREE.DodecahedronGeometry(1, 0), CHUNKS, new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.4, flatShading: true }), { tint: true }),
  };
  const bright = (opacity = 1) => new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, fog: false, blending: DARK ? THREE.AdditiveBlending : THREE.NormalBlending });
  const flame = new THREE.ConeGeometry(0.2, 1, 12, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  glow = {
    bolt: new Pool(new THREE.CapsuleGeometry(0.09, 0.75, 4, 8).rotateX(Math.PI / 2), 260, bright(), { tint: true }),
    orb: new Pool(new THREE.SphereGeometry(1, 14, 10), 160, bright(), { tint: true }),
    ring: new Pool(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), RINGS + 60, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: DARK ? THREE.AdditiveBlending : THREE.NormalBlending }), { tint: true }),
    wave: new Pool(blastWave(), RINGS, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: DARK ? THREE.AdditiveBlending : THREE.NormalBlending }), { tint: true }),
    beam: new Pool(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(Math.PI / 2), 60, bright(), { tint: true }),
    flame: new Pool(flame, 90, bright(DARK ? 0.55 : 0.8), { tint: true }),
  };
  buildComposer();
}

// --- drawing at the size this computer can keep up with ------------------------------
let composer = null, bloom = null, quality = Math.min(1, saved.get('quality', 0.9) * 1.08), _slowFrames = { n: 0, sum: 0, last: 0, skip: 90 };
function buildComposer() {
  renderer.toneMapping = THREE.NeutralToneMapping;
  if (!DARK) return;
  composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType }));
  composer.addPass(new THREE.RenderPass(scene, camera));
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.42, 0.5, 0.9);
  // Glow is soft, so it can be worked out smaller than the picture.
  const full = bloom.setSize; bloom.setSize = function (w, h) { full.call(this, w / 1.4, h / 1.4); };
  composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());
  composer.addPass(smoothEdges());
}
// Smooths jagged edges in the finished picture (the FXAA idea: blur along an edge, never across it).
// The usual way, four samples a pixel, took half of every frame on a laptop chip.
function smoothEdges() {
  const uniforms = { tMap: { value: null }, uPixel: { value: new THREE.Vector2() } };
  const quadScene = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPixel;
      float l(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); } vec3 at(vec2 o){ return texture2D(tMap, vUv + o * uPixel).rgb; }
      void main(){
        vec3 m = at(vec2(0.0)); float M = l(m), a = l(at(vec2(-1.0, -1.0))), b = l(at(vec2(1.0, -1.0))), c = l(at(vec2(-1.0, 1.0))), d = l(at(vec2(1.0, 1.0)));
        float lo = min(M, min(min(a, b), min(c, d))), hi = max(M, max(max(a, b), max(c, d)));
        if (hi - lo < max(0.035, hi * 0.11)) { gl_FragColor = vec4(m, 1.0); return; }
        vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
        dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03125, 0.0078)), -8.0, 8.0);
        vec3 near = 0.5 * (at(dir * -0.1667) + at(dir * 0.1667)), far = near * 0.5 + 0.25 * (at(dir * -0.5) + at(dir * 0.5)); float f = l(far);
        gl_FragColor = vec4(f < lo || f > hi ? near : far, 1.0);
      }`,
  })));
  return { enabled: true, needsSwap: false, clear: false, renderToScreen: false, dispose() {},
    setSize(w, h) { uniforms.uPixel.value.set(1 / w, 1 / h); },
    render(r, write, read) { uniforms.tMap.value = read.texture; r.setRenderTarget(this.renderToScreen ? null : write); r.render(quadScene, eye); } };
}
function renderScene() { if (composer) composer.render(); else renderer.render(scene, camera); }
function watchSpeed() {
  const now = performance.now(), took = now - _slowFrames.last;
  _slowFrames.last = now;
  if (document.hidden || took > 250 || state === 'paused') return;
  if (_slowFrames.skip-- > 0) return;
  _slowFrames.sum += took;
  if (++_slowFrames.n < 50) return;
  const mean = _slowFrames.sum / _slowFrames.n;
  _slowFrames.n = _slowFrames.sum = 0;
  if (mean > 18.5 && quality > 0.5) { quality = Math.max(0.5, quality * clamp(Math.sqrt(16.7 / mean), 0.7, 0.94)); if (!FIXED_SEED) saved.set('quality', quality); resized(); _slowFrames.skip = 20; }
}

const view = { x: 0, y: 0, z: 0, quaternion: new THREE.Quaternion() };
function resized() {
  fitCamera(ARENA * 2 + 1, 25.5, { tilt: 0.98, target: [0, 0, -1.9], margin: 0.96 });
  view.x = camera.position.x; view.y = camera.position.y; view.z = camera.position.z; view.quaternion.copy(camera.quaternion);
  const ratio = Math.min(devicePixelRatio, 2) * quality;
  renderer.setPixelRatio(ratio);
  composer?.setPixelRatio(ratio);
  composer?.setSize(innerWidth, innerHeight);
  const pixels = innerHeight * ratio, u = backdropScene.children[0].material.uniforms;
  sparks.material.uniforms.uScale.value = dust.material.uniforms.uScale.value = pixels / (2 * Math.tan(camera.fov * Math.PI / 360));
  backdrop?.dispose();
  backdrop = new THREE.WebGLRenderTarget(Math.round(innerWidth * ratio), Math.round(pixels), { type: THREE.HalfFloatType });
  u.uAspect.value = innerWidth / innerHeight; u.uPixels.value = pixels;
  renderer.setRenderTarget(backdrop); renderer.render(backdropScene, backdropCamera); renderer.setRenderTarget(null);
  scene.background = backdrop.texture;
}

function reset() {
  aliens = []; falling = []; bolts = []; bombs = []; rockets = []; beams = []; boss = null; biggest = [];
  wave = 0; waveWait = 0.2; combo = comboTime = slow = kills = caught = overAt = spawnedDrops = 0; told = {}; score = 0;
  ship = { x: 0, vx: 0, parts: new Map(), coreWait: 0, safe: 0, kick: 0 };
  for (const c of [-1, 1]) ship.parts.set(keyOf(c, 0), { c, r: 0, type: 'gun', hp: 1, wait: c > 0 ? 0.25 : 0, anim: 0, flash: 0 });
  form = { x: 0, z: 0, fromX: 0, fromZ: 0, beat: 0, beatT: 0, gap: 0.6, dir: 1, enter: 0 };
  fireWait = 2;
  keepBiggest();
  if (state === 'title') { spawnWave(1); form.enter = 1; }
}

// --- waves ---------------------------------------------------------------------
function say(text, small = '', seconds = 1.8, minor = false) { $('banner').classList.toggle('minor', minor); $('banner').innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = text; b.textContent = small; $('banner').append(a, b); $('banner').classList.add('show'); banner = seconds; }
function spawnWave(n) {
  form = { x: 0, z: 0, fromX: 0, fromZ: 0, beat: 0, beatT: 0, gap: 0.6, dir: n % 2 ? 1 : -1, enter: 0 };
  if (n % 5 === 0) {
    const hp = Math.round((90 + 9 * ship.parts.size) * (0.6 + 0.4 * n / 5));
    boss = { x: 0, z: -26, hp, max: hp, t: 0, flash: 0, shot: 2, volley: 4, dying: 0 };
    return;
  }
  const rows = Math.min(5, 3 + Math.floor(n / 3)), cols = Math.min(10, 7 + Math.floor(n / 2));
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    let type = 'grunt';
    if (row === 0) type = n >= 3 && col % 3 === 1 ? 'beetle' : 'eye';
    else if (row === 1 && n >= 2) type = (col + n) % 2 ? 'hornet' : 'grunt';
    else if (row === 2 && n >= 4) type = col % 2 ? 'beetle' : 'grunt';
    if (row === 0 && n === 1 && col % 2) type = 'grunt';
    if (n % 5 === 3 && row === rows - 1 && Math.abs(col - (cols - 1) / 2) < 1.6) type = 'beetle';
    const hp = Math.round(ALIENS[type].hp * (1 + (n - 1) * 0.16 + Math.max(0, n - 7) * 0.1));
    aliens.push({ type, hp, sx: (col - (cols - 1) / 2) * 2.95, sz: -11.2 + row * 2.45, x: 0, z: -40, flash: 0, mode: 'row', t: 0, vx: 0, vz: 0, roll: 0, seed: random() * 6 });
  }
}

// --- the ship ------------------------------------------------------------------
const partX = p => ship.x + p.c * CELL, partZ = p => SHIP_Z - p.r * CELL;
function keepBiggest() { if (ship.parts.size > biggest.length) biggest = [...ship.parts.values()].map(({ c, r, type }) => ({ c, r, type })); }
function reach() { let l = 0, r = 0; for (const p of ship.parts.values()) { l = Math.min(l, p.c); r = Math.max(r, p.c); } return [-ARENA - l * CELL * 0.85, ARENA - r * CELL * 0.85]; }
function openCells() {
  const open = new Map();
  for (const [c, r] of [[0, 0], [0, -1], ...[...ship.parts.values()].map(p => [p.c, p.r])]) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const a = c + dc, b = r + dr, k = keyOf(a, b);
    if (Math.abs(a) > COLS || b > FRONT || b < BACK || (a === 0 && b < 0) || isCore(a, b) || ship.parts.has(k)) continue;
    open.set(k, [a, b]);
  }
  return open;
}
function bolt(f) {
  let pick = null, least = Infinity;
  for (const [c, r] of openCells().values()) { const d = (ship.x + c * CELL - f.x) ** 2 + (SHIP_Z - r * CELL - f.z) ** 2 + 0.25 * r * r; if (d < least) { least = d; pick = [c, r]; } }
  // A giant cannon always finds room: on a full ship it takes the place of the nearest gun (or rocket, laser, armour).
  if (f.type === 'cannon' && ship.parts.size >= MAX_PARTS) {
    const rank = { gun: 0, rocket: 1, laser: 2, shield: 3 }, worth = p => rank[p.type] * 100 + Math.hypot(partX(p) - f.x, partZ(p) - f.z);
    const old = [...ship.parts.values()].filter(p => p.type !== 'cannon').sort((a, b) => worth(a) - worth(b))[0];
    if (old) { ship.parts.delete(keyOf(old.c, old.r)); pick = [old.c, old.r]; shatter(partX(old), partZ(old), coat(TYPES[old.type].color), 5); }
  }
  if (!pick || ship.parts.size >= MAX_PARTS) {
    // A full ship takes the part as points, and mends its armour with it.
    score += 50; caught++;
    for (const p of ship.parts.values()) if (p.type === 'shield') { p.hp = 3; p.flash = 0.6; }
    burst(f.x, f.z, TYPES[f.type].color, 16, 6, { life: 0.4 }); shockwave(f.x, f.z, lamp(TYPES[f.type].color), 1.4, 0.3);
    play('full', 60, () => { sound(880, 0.1, 'triangle', 1320, 0.09); });
    if (!told.full) { told.full = true; say('SHIP IS FULL', 'extra parts give points and mend your armour', 2, true); }
    return;
  }
  const [c, r] = pick;
  ship.parts.set(keyOf(c, r), { c, r, type: f.type, hp: f.type === 'shield' ? 3 : f.type === 'cannon' ? 2 : 1, wait: 0.3 + random() * 0.4, anim: 1, fx: f.x - ship.x - c * CELL, fz: f.z - SHIP_Z + r * CELL, flash: 1 });
  caught++;
  score += 5;
  keepBiggest();
  const x = ship.x + c * CELL, z = SHIP_Z - r * CELL;
  burst(x, z, TYPES[f.type].color, 16, 6, { size: 0.8, life: 0.4 });
  shockwave(x, z, lamp(TYPES[f.type].color), 1.5, 0.3);
  noise(0.09, 0.3, 2600); sound(190, 0.1, 'square', 90, 0.12); sound(520 + ship.parts.size * 18, 0.12, 'triangle', 780 + ship.parts.size * 18, 0.09);
  if (!told[f.type]) { told[f.type] = true; say(TYPES[f.type].name, f.type === 'shield' ? 'takes three hits' : f.type === 'cannon' ? 'oh yes' : 'bolted on', 1.3, true); }
}
function drop(type, x, z, vx = 0, vz = 4.2, lock = 0) { falling.push({ type, x: clamp(x, -ARENA, ARENA), z, vx, vz, lock, spin: random() * 6, turn: random() < 0.5 ? -1 : 1 }); }
function loosen() {
  const joined = new Set(), queue = [[0, 0], [0, -1]];
  while (queue.length) { const [c, r] = queue.pop(); for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = keyOf(c + dc, r + dr); if (ship.parts.has(k) && !joined.has(k)) { joined.add(k); queue.push([c + dc, r + dr]); } } }
  for (const [k, p] of ship.parts) if (!joined.has(k)) { ship.parts.delete(k); drop(p.type, partX(p), partZ(p), (random() * 2 - 1) * 3 + Math.sign(p.c) * 2, -9 - random() * 3, 0.45); }
}
function hitPart(p) {
  p.flash = 1;
  if (--p.hp > 0) { play('clang', 40, () => { noise(0.08, 0.25, 5000); sound(1400, 0.08, 'triangle', 700, 0.1); }); burst(partX(p), partZ(p) - 0.5, TYPES[p.type].color, 10, 6, { life: 0.35 }); return; }
  ship.parts.delete(keyOf(p.c, p.r));
  blast(partX(p), partZ(p), TYPES[p.type].color, 0.9);
  shatter(partX(p), partZ(p), coat(TYPES[p.type].color), 7);
  shake = Math.max(shake, 0.35);
  noise(0.35, 0.32, 1100); sound(220, 0.3, 'sawtooth', 50, 0.12);
  loosen();
}
// Takes a hit at a point; true when something was there.
function strike(x, z, radius) {
  if (Math.abs(x - ship.x) > (COLS + 1) * CELL + radius || z < SHIP_Z - (FRONT + 1) * CELL - radius) return false;
  for (const p of ship.parts.values()) { if (p.hp > 0 && Math.abs(partX(p) - x) < 0.47 + radius && Math.abs(partZ(p) - z) < 0.47 + radius) { hitPart(p); return true; } }
  if (Math.abs(ship.x - x) < 0.42 + radius && z > SHIP_Z - 0.9 - radius && z < SHIP_Z + 1.5 + radius) {
    if (ship.safe > 0) return true;
    ship.safe = 1.1;
    let near = null, d = Infinity;
    for (const p of ship.parts.values()) { const e = p.c * p.c + p.r * p.r + random() * 0.1; if (e < d) { d = e; near = p; } }
    if (near) { near.hp = 1; hitPart(near); shake = 0.6; } else lose('Nothing left to take the hit');
    return true;
  }
  return false;
}
function lose(why) {
  if (state !== 'playing') return;
  blast(ship.x, SHIP_Z, C.accent, 3.5); blast(ship.x, SHIP_Z, DANGER, 2.4);
  for (const p of ship.parts.values()) { blast(partX(p), partZ(p), TYPES[p.type].color, 0.8); shatter(partX(p), partZ(p), coat(TYPES[p.type].color), 5, 11); }
  shatter(ship.x, SHIP_Z, C.steel, 22, 13);
  ship.parts.clear(); ship.gone = true;
  shake = 1.1; overAt = 0;
  noise(1.3, 0.5, 700); noise(0.5, 0.35, 3000); sound(160, 1.1, 'sawtooth', 28, 0.22);
  const n = biggest.length;
  endRound(false, { title: 'SCRAPPED', detail: `${why} · wave ${wave} · ${kills} aliens · your biggest ship had ${n} part${n === 1 ? '' : 's'}` });
}

// --- fighting ------------------------------------------------------------------
function fireAll(dt) {
  const firing = isHeld('action');
  ship.coreWait -= dt;
  if (firing && ship.coreWait <= 0) { ship.coreWait = 0.26; shoot(ship.x - 0.23, SHIP_Z - 1.3, C.accent); shoot(ship.x + 0.23, SHIP_Z - 1.3, C.accent); play('core', 60, () => sound(760, 0.07, 'square', 260, 0.05)); }
  for (const p of ship.parts.values()) {
    p.wait -= dt;
    p.flash = Math.max(0, p.flash - dt * 4);
    if (p.anim > 0) p.anim = Math.max(0, p.anim - dt * 6);
    if (!firing || p.wait > 0 || p.type === 'shield') continue;
    const x = partX(p), z = partZ(p), color = TYPES[p.type].color;
    if (p.type === 'gun') { p.wait = 0.5; shoot(x, z - 1, color); play('gun', 70, () => sound(600, 0.06, 'square', 200, 0.035)); }
    else if (p.type === 'laser') {
      p.wait = 1.45;
      beams.push({ x, z: z - 0.8, t: 0, color });
      for (const a of aliens) if (Math.abs(a.x - x) < 1.25 && a.z < z) hurt(a, 2);
      if (boss && !boss.dying && Math.abs(boss.x - x) < 7.8) hurtBoss(2, x, boss.z + 2.4);
      play('laser', 80, () => { sound(1700, 0.22, 'sawtooth', 320, 0.045); sound(2400, 0.12, 'sine', 900, 0.05); });
    } else if (p.type === 'rocket') { p.wait = 2.1; rockets.push({ x, z: z - 0.8, vx: (random() * 2 - 1) * 5, vz: -7, life: 3.2 }); play('rocket', 90, () => noise(0.35, 0.14, 900)); }
    else if (p.type === 'cannon') { p.wait = 1.25; bolts.push({ x, z: z - 2, vz: -20, power: 5, r: 0.95, color, big: true, hit: new Set() }); ship.kick = 0.35; shake = Math.max(shake, 0.12); play('cannon', 90, () => { noise(0.3, 0.3, 500); sound(130, 0.3, 'sawtooth', 45, 0.14); }); flare(x, z - 2, color, 35); }
  }
}
function shoot(x, z, color) { bolts.push({ x, z, vz: -30, power: 1, r: 0.12, color }); }
function hurt(a, power) {
  if (a.hp <= 0) return;
  a.hp -= power; a.flash = 1;
  if (a.hp > 0) { play('tick', 45, () => sound(900, 0.04, 'triangle', 500, 0.06)); return; }
  const info = ALIENS[a.type], color = TYPES[info.drops].color;
  kills++; combo = Math.min(combo + 1, 40); comboTime = 1.4;
  score += info.points * (1 + Math.floor(combo / 5)) * (a.mode === 'dive' ? 2 : 1);
  blast(a.x, a.z, color, a.type === 'beetle' ? 1.3 : 1);
  shatter(a.x, a.z, coat(color), a.type === 'beetle' ? 8 : 5);
  play('boom', 35, () => { noise(0.28, 0.24, 1500); sound(300 + combo * 14, 0.16, 'square', 70, 0.08); });
  // The first one always gives a part, so the idea of the game shows at once.
  const chance = wave === 1 ? 0.28 : Math.max(0.07, 0.22 - ship.parts.size * 0.006);
  if (++spawnedDrops === 1 || random() < chance) { drop(info.drops, a.x, a.z); if (!told.catch) { told.catch = true; say('CATCH THE PARTS', 'a bigger ship hits harder, and is easier to hit', 3); } }
}
function hurtBoss(power, x, z) {
  boss.hp -= power; boss.flash = Math.min(0.16, boss.flash + 0.08);
  burst(x, z, lamp(TYPES.cannon.color), 5, 6, { life: 0.3, size: 0.8 });
  play('bosshit', 50, () => sound(240, 0.06, 'square', 120, 0.06));
  if (boss.hp <= 0 && !boss.dying) { boss.dying = 0.001; slow = 1.0; bombs = []; shake = 0.8; noise(1, 0.4, 900); }
}
function bomb(x, z, vx, vz, size = 0.26) { bombs.push({ x, z, vx, vz, r: size }); }

function updateBoss(dt) {
  boss.t += dt; boss.flash = Math.max(0, boss.flash - dt * 4);
  if (boss.dying) {
    boss.dying += dt;
    if (random() < dt * 22) { const x = boss.x + (random() * 2 - 1) * 7, z = boss.z + (random() * 2 - 1) * 3; blast(x, z, random() < 0.5 ? DANGER : TYPES.cannon.color, 1.3); shatter(x, z, coat(TYPES.cannon.color), 4, 9); shake = Math.max(shake, 0.4); play('boom', 60, () => noise(0.3, 0.3, 900)); }
    if (boss.dying > 1.9) {
      blast(boss.x, boss.z, TYPES.cannon.color, 5); blast(boss.x, boss.z, WHITE, 3); shatter(boss.x, boss.z, coat(TYPES.cannon.color), 60, 17);
      shake = 1.2; noise(1.6, 0.55, 600); sound(120, 1.4, 'sawtooth', 24, 0.22); for (const [i, f] of [523, 659, 784, 1047].entries()) sound(f, 0.5 + i * 0.12, 'triangle', f, 0.07);
      drop('cannon', boss.x - 3.5, boss.z, -0.6, 3); drop('cannon', boss.x + 3.5, boss.z, 0.6, 3);
      for (const [i, t] of ['shield', 'rocket', 'laser', 'gun', 'shield'].entries()) drop(t, boss.x + (i - 2) * 2.2, boss.z - 1, (i - 2) * 0.5, 3.6);
      score += 500 * Math.ceil(wave / 5); kills++; boss = null;
    }
    return;
  }
  boss.z = boss.t < 3 ? lerp(-28, -7.6, smoothstep(boss.t, 0, 3)) : boss.z + dt * 0.09;
  boss.x = Math.sin(Math.max(0, boss.t - 2.5) * 0.55) * 8;
  if (boss.t < 3) return;
  const angry = boss.hp < boss.max * 0.45, level = wave / 5;
  if ((boss.shot -= dt) <= 0) {
    boss.shot = angry ? 0.75 : 1.15;
    for (const s of [-6.7, 6.7]) { const dx = ship.x - boss.x - s, dz = SHIP_Z - boss.z - 4, d = Math.hypot(dx, dz), v = 8 + level; bomb(boss.x + s, boss.z + 4, dx / d * v, dz / d * v, 0.34); }
    play('bossgun', 50, () => sound(180, 0.2, 'sawtooth', 80, 0.09));
  }
  if ((boss.volley -= dt) <= 0) {
    boss.volley = angry ? 3.2 : 4.6;
    const n = angry ? 9 : 7, gap = Math.floor(random() * n);   // a fan with one opening
    for (let i = 0; i < n; i++) if (i !== gap) { const a = (i - (n - 1) / 2) * 0.19; bomb(boss.x, boss.z + 3.6, Math.sin(a) * 7, Math.cos(a) * 7, 0.3); }
    noise(0.4, 0.25, 700);
  }
  if (boss.z + 3.5 > LAND_Z) lose('It got past you');
}

function update(step) {
  const dt = step * (slow > 0 ? 0.28 : 1);
  slow = Math.max(0, slow - step);
  comboTime -= dt; if (comboTime <= 0) combo = 0;

  // Moving: quick off the mark, a little heavier with every part.
  const heavy = 1 + ship.parts.size * 0.012, move = steering(), [low, high] = reach();
  ship.vx = damp(ship.vx, move * 15.5 / heavy, move ? 16 : 13, dt);
  ship.x = clamp(ship.x + ship.vx * dt, low, high);
  if (ship.x === low || ship.x === high) ship.vx = 0;
  ship.safe = Math.max(0, ship.safe - dt);
  fireAll(dt);

  // Waves.
  if (!aliens.length && !boss) {
    waveWait -= dt;
    if (waveWait <= 0) {
      if (wave) { score += 10 * ship.parts.size; }
      spawnWave(++wave); waveWait = 2.2;
      say(wave % 5 ? `WAVE ${wave}` : 'THE MOTHERSHIP', wave === 1 ? 'shoot them before they land' : wave % 5 ? '' : 'break it and take its guns');
      for (const f of wave % 5 ? [392, 523] : [98, 104, 98]) sound(f, 0.35, wave % 5 ? 'triangle' : 'sawtooth', f, 0.1);
    }
  }

  // The march: the whole block steps on the beat, and the beat quickens as it thins out.
  const rowAliens = aliens.filter(a => a.mode === 'row');
  if (aliens.length) {
    form.enter = Math.min(1, form.enter + dt / 1.5);
    form.total = Math.max(form.total ?? 0, aliens.length);
    form.gap = lerp(0.13, Math.max(0.34, 0.66 - wave * 0.025), Math.pow(aliens.length / form.total, 0.85));
    form.beatT += dt;
    if (form.enter >= 1 && form.beatT >= form.gap) {
      form.beatT = 0; form.beat++; form.fromX = form.x; form.fromZ = form.z;
      let min = Infinity, max = -Infinity;
      for (const a of aliens) { min = Math.min(min, a.sx); max = Math.max(max, a.sx); }
      const next = form.x + form.dir * 0.62;
      if (next + max > ARENA - 0.8 || next + min < -ARENA + 0.8) { form.dir *= -1; form.z += 0.95; } else form.x = next;
      const note = [98, 87.3, 77.8, 73.4][form.beat % 4];
      play('march', 60, () => { sound(note, 0.16, 'triangle', note * 0.9, 0.28); sound(note * 2, 0.07, 'square', note * 1.8, 0.04); noise(0.04, 0.05, 6000); });
    }
  }
  const stride = smoothstep(form.beatT, 0, Math.min(0.2, form.gap * 0.75)), fx = lerp(form.fromX, form.x, stride), fz = lerp(form.fromZ, form.z, stride) - 22 * Math.pow(1 - form.enter, 2);
  let lowest = -99;
  for (const a of aliens) {
    a.flash = Math.max(0, a.flash - dt * 7); a.t += dt;
    const hx = fx + a.sx, hz = fz + a.sz;
    if (a.mode === 'row') { a.x = hx; a.z = hz; a.roll = 0; lowest = Math.max(lowest, a.z); }
    else if (a.mode === 'dive') {
      const want = clamp((ship.x - a.x) * 1.6, -7, 7) * (a.z < SHIP_Z - 5 ? 1 : 0) + Math.sin(a.t * 5 + a.seed) * 3.5;
      a.vx = damp(a.vx, want, 3, dt); a.vz = damp(a.vz, 8 + wave * 0.3, 2.5, dt);
      a.x = clamp(a.x + a.vx * dt, -ARENA, ARENA); a.z += a.vz * dt; a.roll = -a.vx * 0.09;
      if (!a.shot && a.z > -4) { a.shot = true; bomb(a.x, a.z + 1, 0, 10); }
      if (a.z > 15) { a.mode = 'back'; a.x = hx; a.z = -24; }
    } else { a.x = damp(a.x, hx, 3, dt); a.z = damp(a.z, hz, 2.2, dt); a.roll = 0; if (Math.abs(a.z - hz) < 0.15) { a.mode = 'row'; a.shot = false; } }
    if (a.z > 0 && a.hp > 0 && strike(a.x, a.z, 0.75)) { a.hp = 1; hurt(a, 9); }
  }
  aliens = aliens.filter(a => a.hp > 0);
  if (state !== 'playing') return;
  form.lowest = lowest;
  if (lowest > LAND_Z) return lose('They landed');

  // Their fire, and from wave two the hornets leave the block and dive.
  if (rowAliens.length && form.enter >= 1 && (fireWait -= dt) <= 0) {
    fireWait = Math.max(0.16, 1.5 * Math.pow(0.87, wave - 1)) * (0.6 + random() * 0.8);
    if (bombs.length < 4 + Math.round(wave * 1.4)) {
      const front = new Map();
      for (const a of rowAliens) if (a.hp > 0 && (!front.has(a.sx) || front.get(a.sx).sz < a.sz)) front.set(a.sx, a);
      const choices = [...front.values()];
      const from = choices.length && (random() < 0.4 ? choices.reduce((p, q) => (Math.abs(p.x - ship.x) < Math.abs(q.x - ship.x) ? p : q)) : choices[Math.floor(random() * choices.length)]);
      if (from) { bomb(from.x, from.z + 1.4, from.type === 'eye' ? clamp((ship.x - from.x) * 0.25, -3, 3) : 0, Math.min(13.5, 6.8 + wave * 0.45)); play('drop', 60, () => sound(340, 0.16, 'sine', 150, 0.07)); }
    }
    if (wave >= 2 && random() < 0.2) { const h = rowAliens.filter(a => a.type === 'hornet' && a.hp > 0); if (h.length) { const a = h[Math.floor(random() * h.length)]; Object.assign(a, { mode: 'dive', t: 0, vx: 0, vz: -4, shot: false }); play('dive', 100, () => sound(900, 0.7, 'sawtooth', 220, 0.05)); } }
  }
  if (boss) updateBoss(dt);
  if (state !== 'playing') return;

  // Our fire.
  for (const b of bolts) {
    b.z += b.vz * dt;
    for (const a of aliens) if (a.hp > 0 && Math.abs(a.x - b.x) < 1.15 + b.r && Math.abs(a.z - b.z) < 0.95 + b.r) {
      if (b.big) { if (!b.hit.has(a)) { b.hit.add(a); hurt(a, b.power); } } else { burst(b.x, b.z, b.color, 5, 5, { life: 0.25, size: 0.7 }); hurt(a, b.power); b.dead = true; break; }
    }
    if (boss && !boss.dying && !b.dead) {
      const dx = Math.abs(b.x - boss.x), edge = dx < 3.9 ? boss.z + 2.8 : dx > 5.3 && dx < 8 ? boss.z + 3.6 : null;
      if (edge !== null && b.z < edge) { hurtBoss(b.big ? 10 : b.power, b.x, edge); b.dead = true; }
    }
    if (b.z < -22) b.dead = true;
  }
  bolts = bolts.filter(b => !b.dead);
  for (const r of rockets) {
    r.life -= dt;
    let target = null, d = Infinity;
    for (const a of aliens) { const e = (a.x - r.x) ** 2 + (a.z - r.z) ** 2; if (a.hp > 0 && e < d) { d = e; target = a; } }
    if (boss && !boss.dying) target = boss;
    if (target) { const dx = target.x - r.x, dz = target.z - r.z, l = Math.hypot(dx, dz) || 1; r.vx = damp(r.vx, dx / l * 17, 4.5, dt); r.vz = damp(r.vz, dz / l * 17, 4.5, dt); } else r.vz = damp(r.vz, -17, 4, dt);
    r.x += r.vx * dt; r.z += r.vz * dt;
    r.puff = (r.puff ?? 0) - dt;
    if (r.puff <= 0) { r.puff = 0.025; spark(r.x, 0.4, r.z + 0.4, fxr(-0.6, 0.6), fxr(-0.4, 0.8), 2, TYPES.rocket.color, 0.45, 0.5); }
    const near = target && (target === boss ? Math.abs(target.x - r.x) < 4 && r.z < boss.z + 3 : (target.x - r.x) ** 2 + (target.z - r.z) ** 2 < 1.3);
    if (near || r.life <= 0) {
      r.dead = true; blast(r.x, r.z, TYPES.rocket.color, 1.2); play('boom2', 50, () => noise(0.35, 0.25, 800));
      if (target === boss && near) hurtBoss(4, r.x, r.z);
      for (const a of aliens) { const e = Math.hypot(a.x - r.x, a.z - r.z); if (e < 2.8) hurt(a, e < 1 ? 3 : 1); }
    }
  }
  rockets = rockets.filter(r => !r.dead);
  aliens = aliens.filter(a => a.hp > 0);

  for (const b of bombs) { b.x += b.vx * dt; b.z += b.vz * dt; if (strike(b.x, b.z, b.r * 0.6)) { b.dead = true; burst(b.x, b.z, DANGER, 10, 6, { life: 0.35 }); } else if (b.z > 16) b.dead = true; if (state !== 'playing') return; }
  bombs = bombs.filter(b => !b.dead);

  // Falling parts lean towards a ship that comes close, and bolt on where they touch.
  const solid = [[0, 0], [0, -1], ...[...ship.parts.values()].map(p => [p.c, p.r])];
  for (const f of falling) {
    f.lock -= dt; f.spin += dt * 2.2 * f.turn;
    f.vz = damp(f.vz, 4.4, 1.5, dt); f.vx = damp(f.vx, 0, 1.2, dt);
    let d = Infinity, nx = 0, nz = 0;
    for (const [c, r] of solid) { const x = ship.x + c * CELL - f.x, z = SHIP_Z - r * CELL - f.z, e = x * x + z * z; if (e < d) { d = e; nx = x; nz = z; } }
    d = Math.sqrt(d);
    if (f.lock <= 0 && d < 2.9) { f.vx += nx / d * 34 * dt; f.vz += nz / d * 20 * dt; }
    f.x = clamp(f.x + f.vx * dt, -ARENA, ARENA); f.z += f.vz * dt;
    if (f.lock <= 0 && d < CELL * 1.08) { f.dead = true; bolt(f); solid.push(...[...ship.parts.values()].slice(-1).map(p => [p.c, p.r])); }
    else if (f.z > 15) f.dead = true;
  }
  falling = falling.filter(f => !f.dead);
}

// On the end screen the first moments belong to the explosion, so a hammered Space does not skip it.
function screenInput(code) { return state === 'over' && overAt < 1.1 && code !== 'Escape'; }

// --- drawing -------------------------------------------------------------------
const _ship = new THREE.Matrix4(), _part = new THREE.Matrix4(), _tint = new THREE.Color(), _pos = new THREE.Vector3();
const hot = (color, power) => _tint.copy(color).multiplyScalar(DARK ? power : 1);
function putShip(parts, matrix, flashCore, flames) {
  pools.core.put(_part.copy(matrix).multiply(place(0, 0, CELL * 0.5, 0, 0, 0, SIZE)), flashCore);
  for (const p of parts) {
    const a = p.anim ?? 0, pop = 1 + Math.sin(Math.min(1, a) * Math.PI) * 0.25, kick = p.wait > 0 && p.type !== 'shield' ? Math.max(0, p.wait - (p.type === 'gun' ? 0.4 : p.type === 'cannon' ? 1.05 : 1.3)) : 0;
    pools[p.type].put(_part.copy(matrix).multiply(place(p.c * CELL + (p.fx ?? 0) * a * a, a * 0.8, -p.r * CELL + (p.fz ?? 0) * a * a + kick * 1.6, 0, 0, 0, pop * SIZE)), (p.flash ?? 0) * 0.7);
  }
  if (flames) for (const x of [-0.32, 0.32]) for (const [w, l, power] of [[1.1, 1.9, 1.1], [0.55, 1.2, 3]]) glow.flame.put(_part.copy(matrix).multiply(place(x * SIZE, 0.28 * SIZE, CELL * 0.5 + 1.2 * SIZE, 0, 0, 0, w * SIZE, w * SIZE, l * SIZE * flames * fxr(0.85, 1.15))), 0, hot(power > 2 ? lamp(C.accent, 0.6) : C.accent, power));
}
function draw(real) {
  watchSpeed();
  const still = state === 'paused' || state === 'help', dt = still ? 0 : real * (slow > 0 && state === 'playing' ? 0.28 : 1), over = state === 'over';
  fxTime += dt; if (over) overAt += dt;
  shared.uWalk.value += dt * (form.gap ? 2.2 / Math.max(0.16, form.gap) : 4);
  sparks.material.uniforms.uTime.value = dust.material.uniforms.uTime.value = line.material.uniforms.uTime.value = fxTime;
  const leave = over ? overAt * overAt * 9 : 0;
  if (over) { for (const b of bolts) b.z += b.vz * dt; for (const r of rockets) { r.x += r.vx * dt; r.z += r.vz * 2 * dt; } for (const f of falling) f.z += 9 * dt; }

  for (const a of aliens) {
    const bob = Math.sin(fxTime * 3 + a.sx) * 0.08, y = bob + (a.mode !== 'row' ? 0.5 : 0);
    if (state === 'title') { a.x = a.sx; a.z = a.sz; }
    pools[a.type].put(place(a.x, y, a.z - leave, a.mode === 'dive' ? 0.2 : 0, Math.sin(fxTime * 1.3 + a.seed) * 0.1, a.roll, BIG), a.flash);
  }
  if (boss) pools.boss.put(place(boss.x + (boss.dying ? fxr(-0.15, 0.15) : 0), 0, boss.z - leave, boss.dying * 0.12, Math.sin(fxTime * 0.8) * 0.08, Math.cos(boss.t * 0.55) * -0.07 + boss.dying * 0.12, HUGE), boss.flash + (boss.dying ? fxr(0, 0.5) : 0));

  ship.kick = Math.max(0, ship.kick - dt * 1.6);
  if (state === 'playing' || still) {
    _ship.copy(place(ship.x, Math.sin(fxTime * 2) * 0.06, SHIP_Z + ship.kick, 0, -ship.vx * 0.006, -ship.vx * 0.016));
    if (!(ship.safe > 0 && Math.sin(fxTime * 45) > 0.55)) putShip(ship.parts.values(), _ship, ship.safe > 0 ? 0.35 : 0, 1 + Math.abs(ship.vx) * 0.02);
    else putShip(ship.parts.values(), _ship, 1.2, 1);
  }
  // The ship on show: a fine one on the title, your own biggest at the end.
  if (state === 'title' || (over && overAt > 0.9)) {
    const parts = over ? biggest : DEMO, arrive = over ? smoothstep(overAt, 0.9, 1.9) : 1;
    let l = 1, u = 1.2, d = 1.4; for (const p of parts) { l = Math.max(l, Math.abs(p.c) + 0.6); u = Math.max(u, p.r + 0.9); d = Math.max(d, -p.r + 0.9); }
    const size = Math.min(2.5, 7.4 / (l * CELL), 4.6 / ((u + d) / 2 * CELL)) * lerp(0.2, 1, arrive);
    _ship.copy(place(0, 7.5, 2.6, 0.22 + Math.sin(fxTime * 0.7) * 0.06, Math.sin(fxTime * 0.5 + 0.4) * 0.42 + (1 - arrive) * 5, Math.sin(fxTime * 0.6) * 0.12, size));
    _ship.multiply(new THREE.Matrix4().makeTranslation(0, 0, (u - d) / 2 * CELL));
    putShip(parts, _ship, (1 - arrive) * 0.8, 1.3);
  }

  for (const f of falling) {
    const color = TYPES[f.type].color, pulse = 0.5 + 0.5 * Math.sin(fxTime * 9 + f.x);
    pools[f.type].put(place(f.x, 0.1, f.z, Math.sin(f.spin) * 0.35, f.spin, Math.cos(f.spin) * 0.25, SIZE), 0.1 + pulse * 0.12);
    glow.ring.put(place(f.x, -0.1, f.z, 0, 0, 0, 0.95 + pulse * 0.13), 0, hot(color, 1.1 + pulse));
  }
  for (const b of bolts) {
    if (b.big) { glow.orb.put(place(b.x, 0.5, b.z, 0, 0, 0, 0.5, 0.5, 0.62), 0, hot(lamp(b.color, 0.5), 2.6)); glow.orb.put(place(b.x, 0.5, b.z, 0, 0, 0, 0.82, 0.82, 0.95), 0, hot(b.color, 0.4)); for (const [w, l, h] of [[4, 3.6 + fxr(0, 0.6), 0.8], [2.3, 2.3 + fxr(0, 0.5), 1.8]]) glow.flame.put(place(b.x, 0.5, b.z + 0.1, 0, 0, 0, w, w, l), 0, hot(b.color, h)); }
    else glow.bolt.put(place(b.x, 0.4, b.z), 0, hot(lamp(b.color, 0.3), 2.6));
  }
  for (const b of bombs) {
    const p = 1 + Math.sin(fxTime * 18 + b.x) * 0.16;
    glow.orb.put(place(b.x, 0.35, b.z - leave, 0, 0, 0, b.r * 1.75 * p), 0, hot(DANGER, 0.75)); glow.orb.put(place(b.x, 0.35, b.z - leave, 0, 0, 0, b.r), 0, hot(lamp(DANGER, 0.55), 2.8));
    glow.flame.put(place(b.x, 0.35, b.z - leave - 0.1, 0, Math.PI + Math.atan2(b.vx, b.vz), 0, b.r * 4, b.r * 4, 1.5), 0, hot(DANGER, 0.9));
  }
  for (const r of rockets) { const a = Math.atan2(-r.vx, -r.vz); glow.bolt.put(place(r.x, 0.4, r.z, 0, a, 0, 1.7, 1.7, 1), 0, hot(lamp(TYPES.rocket.color, 0.4), 1.8)); glow.flame.put(place(r.x, 0.4, r.z, 0, a, 0, 0.8, 0.8, 1.3), 0, hot(TYPES.rocket.color, 2)); }
  for (const b of beams) { b.t += dt; const k = 1 - b.t / 0.26; if (k <= 0) continue; const len = b.z + 24; for (const [w, power] of [[0.05, 4], [0.17, 1.1], [0.36, 0.28]]) glow.beam.put(place(b.x, 0.4, b.z - len / 2, 0, 0, 0, w * (0.3 + k), w * (0.3 + k), len), 0, hot(w < 0.1 ? lamp(b.color, 0.7) : b.color, power * k)); }
  beams = beams.filter(b => b.t < 0.26);

  for (const c of chunks) {
    c.life -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.vy -= 3 * dt; c.rx += c.wx * dt; c.ry += c.wy * dt;
    const s = Math.min(1, c.life * 2.5); if (c.life > 0) pools.chunk.put(place(c.x, c.y, c.z, c.rx, c.ry, 0, c.s * s, c.sy * s, c.s * s), 0, c.color);
  }
  chunks = chunks.filter(c => c.life > 0);
  for (const r of rings) if (r.t < r.life) { r.t += dt; const k = Math.min(1, r.t / r.life); glow.wave.put(place(r.x, 0.2, r.z, 0, 0, 0, r.size * (0.25 + 1.5 * (1 - (1 - k) ** 3))), 0, DARK ? hot(r.color, 2.2 * (1 - k) ** 1.5) : _tint.copy(r.color).lerp(C.bg, k)); }
  for (const f of flashes) { f.power = damp(f.power, 0, 9, dt); f.light.intensity = DARK ? f.power : f.power * 0.4; }
  for (const w of wrecks) {
    w.z += w.v * dt; if (w.z > 46) { w.z -= 98; w.x = (w.x > 0 ? -1 : 1) * fxr(3, 30); } w.ry += w.w * dt;
    wreckPools[w.kind].put(place(w.x, w.y, w.z, w.rx, w.ry, w.rz, w.s));
  }
  for (const p of [...Object.values(pools), ...Object.values(glow), ...wreckPools]) p.end();
  if (sparkDirty) { for (const a of Object.values(sparks.geometry.attributes)) a.needsUpdate = true; sparkDirty = false; }

  const u = line.material.uniforms; line.visible = state === 'playing' || still;
  u.uAlert.value = damp(u.uAlert.value, (form.lowest ?? -99) > LAND_Z - 4.5 && state === 'playing' ? 1 : 0, 5, dt);

  // The camera leans after the ship; the stars behind it move less.
  const lean = state === 'playing' || still ? ship.x : Math.sin(fxTime * 0.2) * 4;
  camera.position.set(damp(camera.position.x, view.x + lean * 0.09, 4, real), view.y, view.z);
  camera.quaternion.copy(view.quaternion);
  scene.background.repeat.set(0.94, 0.94); scene.background.offset.set(0.03 + camera.position.x * 0.008, 0.03);

  if (banner > 0 && (banner -= real) <= 0) $('banner').classList.remove('show');
  if (state !== 'playing' && state !== 'paused' && banner > 0) { banner = 0; $('banner').classList.remove('show'); }
  $('parts').textContent = state === 'title' ? '' : ship.parts.size; $('partsof').textContent = ship.parts.size >= MAX_PARTS ? 'PARTS · FULL' : 'PARTS';
  $('wave').textContent = state === 'title' ? '' : `WAVE ${Math.max(1, wave)}`;
  $('combo').textContent = combo >= 5 && state === 'playing' ? `×${1 + Math.floor(combo / 5)}` : '';
  $('bossbar').style.display = boss && state === 'playing' ? 'block' : 'none';
  if (boss) $('bossfill').style.width = `${Math.max(0, boss.hp / boss.max * 100)}%`;
  document.body.dataset.state = state;
}

// =============================================================================
